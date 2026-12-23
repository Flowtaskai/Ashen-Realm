import {
  copyOutfit,
  presetKeys,
  sameOutfit,
  saves,
  validOutfit,
  type Outfit,
  type Saved,
} from './outfit-save';
import { cutRune, socketRune } from './runes';
import type { Rpg, RewardEvent, Stage, Stats } from '../contracts';
import { equipment, gear, resources } from './catalog';
import { notes, profile, quests, ready } from './chronicle';
import { blocked, plans, spend } from './forge';
import { materials, type Change, type Grant, type Progress } from './schema';
import { calculate, potionHeal, restore, xpStatus } from './state';
import { missingSkill, talent, talents } from './talents';

export function describeGrant(grant: Grant) {
  const rows: string[] = [];
  if (grant.gear) rows.push(equipment(grant.gear).name);
  if (grant.xp) rows.push(grant.xp + ' XP');
  if (grant.gold) rows.push(grant.gold + ' gold');
  if (grant.potions)
    rows.push(grant.potions + (grant.potions === 1 ? ' potion' : ' potions'));
  for (const key of materials) {
    const n = grant.items?.[key];
    if (n) rows.push(n + ' ' + resources[key].name);
  }
  return rows;
}

function collectChapter(
  chapter: Stage,
  kind: 'chest' | 'lore' | 'herb' | 'ore' | 'shrine',
  id: string,
): Grant {
  switch (kind) {
    case 'chest': {
      const slot = id.endsWith('-1') ? 'armor' : 'weapon';
      const item = gear.find(
        (g) => g.chapter === chapter && g.slot === slot && g.source === 'chest',
      );
      return {
        gold: 12 + chapter * 6,
        gear: item?.id,
        xp: 10,
        items: { shard: 1 },
      };
    }
    case 'lore':
      return { xp: 12, items: { shard: 1 } };
    case 'herb':
      return { xp: 5, items: { leaf: 2 } };
    case 'ore':
      return { xp: 5, items: { iron: 3 } };
    case 'shrine':
      return { xp: 8, potions: 2 };
  }
}

function refusal(message: string): Change {
  return { ok: false, message };
}

export class Adventure implements Rpg {
  readonly data: Progress;
  private computed?: Stats;

  constructor(input?: unknown) {
    this.data = restore(input);
  }

  stats(): Stats {
    return (this.computed ??= Object.freeze(calculate(this.data)));
  }

  save(): Progress {
    return structuredClone(this.data);
  }

  available() {
    return quests.filter((quest) => ready(this.data, quest));
  }

  private grant(prize: Grant) {
    const data = this.data;
    data.gold += prize.gold || 0;
    data.xp += prize.xp || 0;
    data.potions += prize.potions || 0;
    if (prize.gear && !data.owned.includes(prize.gear))
      data.owned.push(prize.gear);
    for (const key of materials) data.stock[key] += prize.items?.[key] || 0;
    this.computed = undefined;
  }

  private after(message: string): Change {
    this.computed = undefined;
    return { ok: true, message };
  }

  reward(event: RewardEvent) {
    const before = this.available();
    const { data } = this;
    const oldLevel = this.stats().level;
    const feedback: string[] = [];
    const stage = event.stage;
    if (stage > data.chapter) data.chapter = stage;
    let prize: Grant = {};
    switch (event.type) {
      case 'enter':
        if (stage === 0 && data.cleared.includes(2)) {
          data.cycle++;
          data.chapter = 0;
          data.collected = [];
          data.cleared = [];
          const mainIds = quests.filter((q) => q.main).map((q) => q.id);
          data.claimed = data.claimed.filter((id) => !mainIds.includes(id));
          this.refill();
          feedback.push('Journey ' + (data.cycle + 1) + ' begins');
        }
        break;
      case 'clear':
        if (data.cleared.includes(stage)) return [];
        data.cleared.push(stage);
        prize = { gold: 12 + stage * 5, xp: 18 };
        break;
      case 'kill': {
        const enemy = profile(event.kind);
        data.kills[event.kind]++;
        data.tallies.kill++;
        prize = {
          ...enemy.drops,
          xp: (enemy.drops.xp || 0) + stage * 4,
          gold: (enemy.drops.gold || 0) + stage * 2,
        };
        break;
      }
      case 'chest':
      case 'lore':
      case 'ore':
      case 'herb':
      case 'shrine':
        if (data.collected.includes(event.id)) return [];
        data.collected.push(event.id);
        data.tallies[event.type]++;
        prize = collectChapter(stage, event.type, event.id);
        if (event.type === 'lore') {
          if (!data.library.includes(event.id)) data.library.push(event.id);
          const note = notes.find((entry) => entry.id === event.id);
          if (note) feedback.push(note.name + ' recorded in journal');
        }
        break;
      case 'dodge':
      case 'cast':
      case 'combo':
      case 'parry':
        data.tallies[event.type]++;
        break;
    }
    if (prize.gear && data.owned.includes(prize.gear)) {
      prize.gear = undefined;
      prize.items = { ...prize.items, iron: 3, shard: 1 };
      feedback.push('Duplicate relic salvaged');
    }
    this.grant(prize);
    const ledger = describeGrant(prize);
    if (prize.gear) feedback.push(ledger.shift() + ' acquired');
    if (ledger.length) feedback.push('+' + ledger.join('   +'));
    if (this.stats().level > oldLevel)
      feedback.push('Level ' + this.stats().level + '   Skill point earned');
    for (const quest of this.available()) {
      if (!before.includes(quest))
        feedback.push(quest.name + '   Claim in journal');
    }
    return feedback;
  }

  drink() {
    if (this.data.potions <= 0) return 0;
    this.data.potions--;
    this.data.tallies.drink++;
    this.computed = undefined;
    return potionHeal;
  }
  refill() {
    this.data.potions = Math.max(3, this.data.potions);
    this.computed = undefined;
  }

  cut(id: string) {
    const result = cutRune(this.data, id);
    if (result.ok) this.computed = undefined;
    return result;
  }
  socket(id: string, target: string) {
    const result = socketRune(this.data, id, target);
    if (result.ok) this.computed = undefined;
    return result;
  }
  remember(key: Saved): Change {
    if (!presetKeys.includes(key)) return refusal('Unknown outfit');
    this.data.outfits[key] = copyOutfit(this.data.worn);
    return this.after(saves[key] + ' saved');
  }
  changeOutfit(outfit: Outfit): Change {
    if (!validOutfit(this.data, outfit)) return refusal('Missing equipment');
    if (sameOutfit(outfit, this.data.worn))
      return refusal('Already wearing this outfit');
    this.data.worn = copyOutfit(outfit);
    this.data.tallies.equip++;
    return this.after('Outfit equipped');
  }
  equip(id: string): Change {
    if (!this.data.owned.includes(id)) return refusal('Item is missing');
    const item = equipment(id);
    if (this.data.worn[item.slot] === id) return refusal('Already equipped');
    this.data.worn[item.slot] = id;
    this.data.tallies.equip++;
    return this.after('Equipped ' + item.name);
  }
  craft(id: string): Change {
    const plan = plans(this.data).find((candidate) => candidate.id === id);
    if (!plan) return refusal('Unknown plan');
    const reason = blocked(this.data, plan);
    if (reason) return refusal(reason);
    spend(this.data, plan.cost);
    if (plan.category === 'temper') {
      const key = plan.gearId!;
      this.data.tallies.temper++;
      const rank = (this.data.ranks[key] || 0) + 1;
      this.data.ranks[key] = rank;
      return this.after(plan.name + ' improved to +' + rank);
    }
    this.grant(plan.grant);
    this.data.tallies.craft++;
    return this.after('Made ' + describeGrant(plan.grant).join(', '));
  }

  learn(id: string): Change {
    const item = talents.find((candidate) => candidate.id === id);
    if (!item) return refusal('Unknown skill');
    const reason = missingSkill(item, this.data.talents);
    if (reason) return refusal(reason);
    if (this.stats().points < 1)
      return refusal('Gain a level to earn another point');
    this.data.talents[id] = (this.data.talents[id] || 0) + 1;
    return this.after(item.name + ' learned');
  }

  refund(id: string): Change {
    if (!talents.some((item) => item.id === id) || !this.data.talents[id])
      return refusal('No points invested');
    const target = talent(id);
    const ranks = { ...this.data.talents };
    ranks[id]--;
    if (!ranks[id]) delete ranks[id];
    // Replay unlocks from the root to ensure invested ranks do not satisfy their own prerequisites.
    const replayed: Record<string, number> = {};
    for (const node of talents) {
      if (!ranks[node.id]) continue;
      if (missingSkill(node, replayed))
        return refusal('Refund ' + node.name + ' first');
      replayed[node.id] = ranks[node.id];
    }
    this.data.talents = ranks;
    return this.after(target.name + ' refunded');
  }
  claim(id: string): Change {
    const q = quests.find((entry) => entry.id === id);
    if (!q || !ready(this.data, q)) return refusal('No reward available');
    const previous = this.stats().level;
    this.grant(q.prize);
    this.data.claimed.push(id);
    const message = 'Received ' + describeGrant(q.prize).join(', ');
    const level = xpStatus(this.data.xp).level;
    return this.after(message + (level > previous ? '   Level ' + level : ''));
  }
}
