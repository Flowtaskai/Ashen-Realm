import { readOutfits } from './outfit-save';
import { activeAccord, placed, restoreSockets, runePower } from './runes';
import type { Mob, Stage, Stats } from '../contracts';
import { gear, equipment, heraldry } from './catalog';
import { quests } from './chronicle';
import { talents, restoreSkills } from './talents';
import {
  activities,
  materials,
  slots,
  type Activity,
  type Bonus,
  type BonusKey,
  type Equipment,
  type Material,
  type Progress,
  type Slot,
} from './schema';

import { maxRank } from './schema';
export { maxRank };
export const levelCap = 15;
export const potionHeal = 42;
export const statNames: Record<BonusKey, string> = {
  maxHp: 'Health',
  maxStamina: 'Stamina',
  attack: 'Attack',
  defense: 'Defense',
  crit: 'Critical chance',
  speed: 'Move speed',
  regen: 'Stamina recovery',
  lifesteal: 'Life steal',
  cooldown: 'Spell cooldown',
  spell: 'Spell power',
};
export const statKeys = Object.keys(statNames) as BonusKey[];
const percentages = new Set<BonusKey>([
  'crit',
  'speed',
  'spell',
  'cooldown',
  'lifesteal',
]);

export function display(key: BonusKey, value: number, signed = false) {
  const actual = percentages.has(key) ? value * 100 : value;
  const rounded = Math.round(actual * 10) / 10;
  const unit = percentages.has(key) ? '%' : key === 'regen' ? '/s' : '';
  return (signed && rounded > 0 ? '+' : '') + rounded + unit;
}

export function xpStatus(total: number) {
  let level = 1;
  let nextXp = 80;
  let xp = total;
  while (xp >= nextXp && level < levelCap) {
    xp -= nextXp;
    level++;
    nextXp += 20;
  }
  if (level === levelCap) xp = nextXp;
  return { level, xp, nextXp };
}

export function combine(target: Bonus, source: Bonus, scale = 1) {
  for (const key of statKeys) {
    const value = source[key];
    if (value)
      target[key] = Number(((target[key] || 0) + scale * value).toFixed(4));
  }
  return target;
}

export function itemBonus(item: Equipment, rank: number) {
  return combine({ ...item.bonus }, item.upgrade, rank);
}

export function setCounts(worn: Progress['worn']) {
  const counts: Record<string, number> = {};
  for (const slot of slots) {
    const { set } = equipment(worn[slot]);
    if (set) counts[set] = (counts[set] || 0) + 1;
  }
  return counts;
}

export function calculate(data: Progress): Stats {
  const current = xpStatus(data.xp);
  const levels = current.level - 1;
  const stats: Stats = {
    ...current,
    maxHp: 100 + levels * 7,
    maxStamina: 95 + levels * 2,
    attack: 15 + levels,
    defense: 2 + Math.floor(levels / 4),
    crit: 0.05,
    speed: 1,
    regen: 22,
    lifesteal: 0,
    cooldown: 1,
    spell: 1,
    gold: data.gold,
    points: current.level,
    weapon: equipment(data.worn.weapon).grade,
    armor: equipment(data.worn.armor).grade,
    potions: data.potions,
  };
  for (const id of Object.values(data.worn)) {
    combine(stats, itemBonus(equipment(id), data.ranks[id] || 0));
  }
  for (const slot of slots) {
    const item = placed(data, data.worn[slot]);
    if (item) combine(stats, runePower(item, slot, data.gems[item.id]));
  }
  const accord = activeAccord(data);
  if (accord) combine(stats, accord.bonus);
  for (const [set, count] of Object.entries(setCounts(data.worn))) {
    if (count >= 2) combine(stats, heraldry[set].bonus);
  }
  for (const t of talents) {
    const rank = data.talents[t.id];
    if (!rank) continue;
    combine(stats, t.bonus, rank);
    stats.points -= rank;
  }
  stats.cooldown = Math.max(0.42, stats.cooldown);
  stats.lifesteal = Math.min(0.16, stats.lifesteal);
  stats.speed = Math.min(1.3, stats.speed);
  return stats;
}

export function startState(): Progress {
  const tallies = {} as Record<Activity, number>;
  for (const key of activities) tallies[key] = 0;
  return {
    version: 1,
    chapter: 0,
    cleared: [],
    gold: 12,
    xp: 0,
    potions: 3,
    stock: { iron: 0, leaf: 1, shard: 0, ember: 0 },
    owned: ['iron-sword', 'iron-plate', 'iron-mark'],
    worn: { weapon: 'iron-sword', armor: 'iron-plate', talisman: 'iron-mark' },
    outfits: {},
    ranks: {},
    gems: {},
    sockets: {},
    talents: {},
    tallies,
    kills: {
      husk: 0,
      archer: 0,
      hound: 0,
      knight: 0,
      mage: 0,
      warden: 0,
      oracle: 0,
      king: 0,
    },
    collected: [],
    library: [],
    cycle: 0,
    claimed: [],
  };
}

function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}
function natural(value: unknown, fallback = 0, max = 999999) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) return fallback;
  return Math.max(0, Math.min(value, max));
}
function list(value: unknown) {
  return new Set(Array.isArray(value) ? value : []);
}
function numbers<K extends string>(
  target: Record<K, number>,
  input: unknown,
  keys: readonly K[],
) {
  const incoming = object(input);
  for (const key of keys) target[key] = natural(incoming[key], target[key]);
}

function restoreEquipment(data: Progress, raw: Record<string, unknown>) {
  const owned = list(raw.owned);
  const worn = object(raw.worn);
  const ranks = object(raw.ranks);
  for (const item of gear) {
    if (item.source !== 'start' && !owned.has(item.id)) continue;
    if (!data.owned.includes(item.id)) data.owned.push(item.id);
    if (worn[item.slot] === item.id) data.worn[item.slot] = item.id;
    const rank = natural(ranks[item.id], 0, maxRank);
    if (rank) data.ranks[item.id] = rank;
  }
}

/** Reconstruct known fields only. A stale or corrupted record must not break a future visit to the journal. */
export function restore(input: unknown): Progress {
  const data = startState();
  const raw = object(input);
  if (raw.version !== 1) return data;
  data.cycle = natural(raw.cycle);
  data.library = Array.from(list(raw.library || raw.collected)).filter(
    (id) => typeof id === 'string' && /^[0-2]-lore-[01]$/.test(id),
  );
  data.chapter = natural(raw.chapter, 0, 2) as Stage;
  data.gold = natural(raw.gold, data.gold);
  data.potions = natural(raw.potions, data.potions);
  data.xp = natural(raw.xp);
  const cleared = list(raw.cleared);
  const claimed = list(raw.claimed);
  const collected = list(raw.collected);
  data.cleared = ([0, 1, 2] as Stage[]).filter((stage) => cleared.has(stage));
  data.claimed = quests.filter((q) => claimed.has(q.id)).map((q) => q.id);
  data.collected = Array.from(collected).filter(
    (id) =>
      typeof id === 'string' &&
      /^[0-2]-(herb|ore|chest|lore|shrine)-[01]$/.test(id),
  );
  numbers<Activity>(data.tallies, raw.tallies, activities);
  numbers<Material>(data.stock, raw.stock, materials);
  numbers<Mob>(data.kills, raw.kills, Object.keys(data.kills) as Mob[]);
  restoreEquipment(data, raw);
  data.outfits = readOutfits(data, raw.outfits);
  restoreSockets(data, object(raw.gems), object(raw.sockets));
  const unlocked: Record<string, number> = {};
  numbers(
    unlocked,
    raw.talents,
    talents.map((t) => t.id),
  );
  data.talents = restoreSkills(unlocked, xpStatus(data.xp).level);
  return data;
}

export function tryOn(data: Progress, item: Equipment) {
  const current = data.worn[item.slot];
  const selected = equipment(item.id);
  const worn: Record<Slot, string> = {
    ...data.worn,
    [selected.slot]: selected.id,
  };
  const result = calculate({ ...data, worn });
  const before = calculate(data);
  const deltas: Bonus = {};
  for (const key of statKeys) {
    const diff = Number((result[key] - before[key]).toFixed(4));
    if (diff) deltas[key] = diff;
  }
  return { current: equipment(current), deltas, result };
}
