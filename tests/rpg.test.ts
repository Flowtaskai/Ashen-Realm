import test from 'node:test';
import assert from 'node:assert/strict';
import { names, type Stage } from '../src/contracts';
import { journey, propsFor } from '../src/game/chapters';
import { Adventure } from '../src/rpg/adventure';
import { equipment, gear, heraldry } from '../src/rpg/catalog';
import { bestiary, notes, quests, ready } from '../src/rpg/chronicle';
import { balance, blocked, costs, plans } from '../src/rpg/forge';
import { createRpg } from '../src/rpg/index';
import {
  benchmark,
  directions,
  expectedChain,
  focuses,
  outfitReport,
  suggestions,
} from '../src/rpg/loadouts';
import { sameOutfit, validOutfit } from '../src/rpg/outfit-save';
import {
  accords,
  activeAccord,
  holder,
  nextCut,
  runeById,
  runes,
} from '../src/rpg/runes';
import { materials, slots, type Progress } from '../src/rpg/schema';
import {
  calculate,
  display,
  levelCap,
  maxRank,
  potionHeal,
  startState,
  statKeys,
  tryOn,
  xpStatus,
} from '../src/rpg/state';
import { disciplines, talents } from '../src/rpg/talents';

function supplied(overrides: Partial<Progress> = {}) {
  return new Adventure({
    ...startState(),
    chapter: 2,
    xp: 9000,
    gold: 5000,
    stock: { iron: 500, leaf: 500, shard: 500, ember: 500 },
    ...overrides,
  });
}

function playStage(game: Adventure, stage: Stage) {
  game.reward({ type: 'enter', stage });
  for (const prop of propsFor(stage)) {
    if (prop.kind === 'portal') continue;
    game.reward({ type: prop.kind, stage, id: prop.id });
  }
  for (const enemy of journey[stage].patrols) {
    game.reward({ type: 'kill', stage, kind: enemy.kind });
  }
  game.reward({ type: 'clear', stage });
}

test('public contract starts with a fully equipped knight', () => {
  const game = createRpg();
  assert.deepEqual(game.stats(), {
    attack: 20,
    defense: 4,
    maxHp: 100,
    maxStamina: 100,
    crit: 0.05,
    regen: 22,
    lifesteal: 0,
    speed: 1,
    cooldown: 1,
    spell: 1,
    level: 1,
    xp: 0,
    nextXp: 80,
    points: 1,
    potions: 3,
    gold: 12,
    weapon: 0,
    armor: 0,
  });
  assert.ok(Object.isFrozen(game.stats()));
});

test('potions consume exactly one charge and refill never destroys a surplus', () => {
  const game = new Adventure();
  for (let i = 0; i < 3; i++) {
    assert.equal(game.drink(), potionHeal);
    assert.equal(game.stats().potions, 2 - i);
  }
  assert.equal(game.drink(), 0);
  assert.equal(game.data.tallies.drink, 3);
  game.refill();
  game.reward({ type: 'shrine', stage: 0, id: '0-shrine-0' });
  game.refill();
  assert.equal(game.stats().potions, 5);
});

test('experience carries at each threshold and is capped without division by zero', () => {
  let total = 0;
  for (let level = 1; level < levelCap; level++) {
    const required = 80 + (level - 1) * 20;
    assert.deepEqual(xpStatus(total), { level, xp: 0, nextXp: required });
    assert.equal(xpStatus(total + required - 1).xp, required - 1);
    total += required;
  }
  assert.equal(xpStatus(total).level, levelCap);
  const max = xpStatus(total + 1000);
  assert.equal(max.level, levelCap);
  assert.equal(max.xp, max.nextXp);
  assert.ok(max.xp > 0);
});

test('campaign content links every enemy, lore page and reward to a known definition', () => {
  const keys = (items: { id: string }[]) =>
    new Set(items.map((entry) => entry.id)).size;
  for (const group of [gear, quests, talents, notes, runes]) {
    assert.equal(keys(group), group.length);
  }
  assert.deepEqual(
    bestiary.map((item) => item.kind).sort(),
    Object.keys(names).sort(),
  );
  for (const item of gear) {
    if (item.source === 'forge') assert.ok(item.cost);
    if (item.set) assert.ok(heraldry[item.set]);
  }
  for (const grant of [
    ...quests.map((q) => q.prize),
    ...bestiary.map((e) => e.drops),
  ]) {
    if (grant.gear) assert.equal(equipment(grant.gear).id, grant.gear);
  }
  for (const note of notes) {
    const prop = propsFor(note.chapter).find((p) => p.id === note.id);
    assert.equal(prop?.kind, 'lore');
  }
});

test('chapter rewards are unique and remain so after a JSON round trip', () => {
  const game = new Adventure();
  playStage(game, 0);
  const saved = game.save();
  const resumed = new Adventure(JSON.parse(JSON.stringify(saved)));
  for (const prop of propsFor(0)) {
    if (prop.kind === 'portal') continue;
    assert.deepEqual(
      resumed.reward({ type: prop.kind, stage: 0, id: prop.id }),
      [],
    );
  }
  assert.deepEqual(resumed.reward({ type: 'clear', stage: 0 }), []);
  assert.deepEqual(resumed.save(), saved);
  assert.deepEqual(resumed.stats(), game.stats());
});

test('checkpoint state is independent of later mutations to a returned snapshot', () => {
  const game = new Adventure();
  const data = game.save();
  data.worn.armor = 'frost-plate';
  data.owned.length = 0;
  data.tallies.kill = 9;
  data.talents.edge = 2;
  assert.deepEqual(game.save(), startState());
});

test('restoration rejects unknown IDs, invalid slots, duplicate sockets and malformed balances', () => {
  const game = new Adventure({
    version: 1,
    xp: Infinity,
    chapter: 500,
    stock: { leaf: -4, iron: 0.5, shard: 3 },
    worn: { weapon: 'iron-plate', armor: 'missing' },
    owned: ['bogus', 'iron-plate', 'iron-plate'],
    gems: { fang: 22, mist: -1, missing: 1 },
    sockets: {
      'iron-sword': 'fang',
      'iron-mark': 'fang',
      'iron-plate': 'missing',
    },
    ranks: { 'iron-mark': 50, 'pyre-sword': 1 },
    talents: { edge: 22, heart: 2, echo: 1 },
    claimed: ['no-quest'],
    collected: ['<tag>', '0-lore-0', '1-ore-1', '1-ore-1'],
    outfits: { first: { weapon: 'iron-plate' } },
  });
  assert.equal(game.data.xp, 0);
  assert.deepEqual(game.data.owned, startState().owned);
  assert.deepEqual(game.data.worn, startState().worn);
  assert.deepEqual(game.data.gems, { fang: 3 });
  assert.deepEqual(game.data.sockets, { 'iron-sword': 'fang' });
  assert.deepEqual(game.data.ranks, { 'iron-mark': maxRank });
  assert.deepEqual(game.data.talents, { edge: 1 });
  assert.deepEqual(game.data.stock, { leaf: 0, iron: 0, shard: 3, ember: 0 });
  assert.deepEqual(game.data.claimed, []);
  assert.deepEqual(game.data.collected, ['0-lore-0', '1-ore-1']);
  assert.deepEqual(game.data.outfits, {});
  for (const value of Object.values(game.stats()))
    assert.ok(Number.isFinite(value));
});

test('unknown save versions and non-record values fall back to fresh characters', () => {
  for (const value of [null, undefined, [], true, '1', { version: 2 }]) {
    assert.deepEqual(new Adventure(value).save(), startState());
  }
});

test('all forge transactions check each balance and never mutate on failure', () => {
  const game = new Adventure();
  const original = game.save();
  for (const plan of plans(game.data)) {
    assert.ok(blocked(game.data, plan));
    assert.equal(game.craft(plan.id).ok, false);
    assert.deepEqual(game.save(), original);
  }
  assert.equal(game.craft('not-a-plan').ok, false);
  assert.deepEqual(game.save(), original);
});

test('new gear requires a matching chapter and charges the full quoted price once', () => {
  const early = supplied({ chapter: 0 });
  assert.equal(early.craft('midnight').ok, false);
  const game = supplied();
  for (const entry of gear.filter((item) => item.source === 'forge')) {
    const before = game.save();
    assert.equal(game.craft(entry.id).ok, true);
    assert.ok(game.data.owned.includes(entry.id));
    for (const [key, n] of costs(entry.cost!)) {
      assert.equal(balance(game.data, key), balance(before, key) - n);
    }
    const after = game.save();
    assert.equal(game.craft(entry.id).ok, false);
    assert.deepEqual(game.save(), after);
  }
});

test('brewing consumes bloodleaf while trading can replace a missed material', () => {
  const game = supplied();
  const initial = game.save();
  assert.ok(game.craft('brew').ok);
  assert.equal(game.stats().potions, initial.potions + 1);
  assert.equal(game.data.stock.leaf, initial.stock.leaf - 2);
  assert.ok(game.craft('pouch').ok);
  assert.equal(game.data.stock.leaf, initial.stock.leaf);
  assert.ok(game.craft('melt').ok);
  assert.equal(game.data.stock.iron, initial.stock.iron + 3);
  assert.ok(game.craft('cut').ok);
  assert.equal(game.data.stock.shard, initial.stock.shard);
  assert.ok(game.craft('kindle').ok);
  assert.equal(game.data.stock.ember, initial.stock.ember + 1);
  assert.ok(game.data.gold < initial.gold);
});

test('tempering is permanent, item-specific, and capped at two ranks', () => {
  const game = supplied();
  const original = game.stats().attack;
  for (let rank = 1; rank <= maxRank; rank++) {
    assert.ok(game.craft('temper-iron-sword').ok);
    assert.equal(game.stats().attack, original + rank * 2);
  }
  const after = game.save();
  assert.equal(game.craft('temper-iron-sword').ok, false);
  assert.deepEqual(game.save(), after);
  game.craft('bramble');
  game.equip('bramble');
  assert.equal(game.stats().attack, original + 2);
  game.equip('iron-sword');
  assert.equal(game.stats().attack, original + 4);
});

test('equipment comparison includes changes from passing two pieces of a set', () => {
  const game = new Adventure();
  playStage(game, 0);
  assert.ok(game.equip('amber-sword').ok);
  const first = game.stats();
  const preview = tryOn(game.data, equipment('amber-plate'));
  assert.equal(preview.deltas.maxHp, 12);
  assert.equal(preview.deltas.regen, 2);
  assert.ok(game.equip('amber-plate').ok);
  assert.deepEqual(game.stats(), preview.result);
  assert.ok(game.equip('amber-mark').ok);
  assert.equal(game.stats().maxHp, first.maxHp + 24);
  game.equip('iron-sword');
  assert.equal(game.stats().regen, first.regen + 2);
  game.equip('iron-plate');
  assert.equal(game.stats().regen, first.regen);
  assert.equal(game.equip('pyre-sword').ok, false);
});

test('each skill tree can be completed, saved and refunded in reverse order', () => {
  for (const path of disciplines) {
    const game = supplied();
    const original = game.stats();
    const nodes = talents.filter((item) => item.path === path.id);
    assert.equal(game.learn(nodes.at(-1)!.id).ok, false);
    for (const skill of nodes) {
      for (let i = 0; i < skill.cap; i++) {
        assert.ok(game.learn(skill.id).ok, skill.name);
      }
      assert.equal(game.learn(skill.id).ok, false);
    }
    assert.ok(game.refund(nodes[0].id).ok);
    assert.equal(game.refund(nodes[0].id).ok, false);
    const reload = new Adventure(game.save());
    assert.deepEqual(reload.stats(), game.stats());
    for (const skill of nodes.reverse()) {
      while (reload.data.talents[skill.id]) assert.ok(reload.refund(skill.id).ok);
    }
    assert.deepEqual(reload.stats(), original);
  }
});

test('a skill without a valid parent cannot be recovered from a damaged save', () => {
  const game = supplied({ talents: { raven: 2, blood: 2, eclipse: 1, echo: 1 } });
  assert.deepEqual(game.data.talents, { echo: 1 });
  assert.equal(game.stats().points, levelCap - 1);
});

test('quest claims are atomic, gated by progress, and side quests persist on replay', () => {
  const game = new Adventure();
  assert.equal(game.claim('hunt').ok, false);
  playStage(game, 0);
  assert.ok(game.available().some((q) => q.id === 'hunt'));
  assert.ok(game.claim('hunt').ok);
  assert.ok(game.claim('vespers').ok);
  assert.ok(game.data.owned.includes('talon'));
  const after = game.save();
  assert.equal(game.claim('hunt').ok, false);
  assert.deepEqual(game.save(), after);
  playStage(game, 1);
  playStage(game, 2);
  game.equip('pyre-sword');
  game.learn('edge');
  game.reward({ type: 'enter', stage: 0 });
  assert.equal(game.data.cycle, 1);
  assert.equal(game.data.worn.weapon, 'pyre-sword');
  assert.equal(game.data.talents.edge, 1);
  assert.equal(game.data.library.length, 6);
  assert.equal(game.data.collected.length, 0);
  assert.deepEqual(game.data.claimed, ['hunt']);
  assert.equal(game.claim('vespers').ok, false);
  playStage(game, 0);
  assert.ok(game.claim('vespers').ok);
  assert.equal(game.claim('hunt').ok, false);
});

test('every journal objective is attainable within one campaign', () => {
  const game = new Adventure();
  for (const stage of [0, 1, 2] as const) {
    playStage(game, stage);
    game.equip(['amber-sword', 'frost-sword', 'pyre-sword'][stage]);
    assert.ok(game.craft('brew').ok);
    assert.ok(game.craft('temper-' + game.data.worn.weapon).ok);
    for (const type of ['parry', 'dodge', 'combo', 'cast'] as const) {
      for (let i = 0; i < 3; i++) game.reward({ type, stage });
    }
  }
  for (const quest of quests) {
    assert.ok(ready(game.data, quest), quest.name);
    assert.ok(game.claim(quest.id).ok);
  }
  assert.equal(game.available().length, 0);
  assert.equal(game.data.tallies.kill, 33);
  assert.equal(game.data.claimed.length, quests.length);
  assert.ok(game.stats().level >= 8);
  assert.equal(game.data.library.length, notes.length);
});

test('each gem has three cuts, movable power, and full recovery from a save', () => {
  for (const rune of runes) {
    const game = supplied();
    assert.equal(game.socket(rune.id, 'iron-plate').ok, false);
    for (let i = 1; i <= 3; i++) {
      const cost = nextCut(game.data, rune);
      const before = game.save();
      assert.ok(game.cut(rune.id).ok);
      for (const [key, n] of costs(cost))
        assert.equal(balance(game.data, key), balance(before, key) - n);
      assert.equal(game.data.gems[rune.id], i);
    }
    assert.equal(game.cut(rune.id).ok, false);
    assert.equal(game.socket(rune.id, 'missing').ok, false);
    for (const slot of slots) {
      const target = game.data.worn[slot];
      assert.ok(game.socket(rune.id, target).ok);
      assert.equal(holder(game.data, rune)?.id, target);
      assert.equal(Object.keys(game.data.sockets).length, 1);
      const restored = new Adventure(game.save());
      assert.deepEqual(restored.stats(), game.stats());
      assert.deepEqual(restored.data.sockets, game.data.sockets);
    }
  }
});

test('one gem of each color yields Concord, a matching pair replaces it', () => {
  const game = supplied();
  for (const id of ['fang', 'mist', 'spire', 'heartfire'])
    assert.ok(game.cut(id).ok);
  game.socket('fang', 'iron-sword');
  game.socket('mist', 'iron-plate');
  assert.equal(activeAccord(game.data), undefined);
  game.socket('spire', 'iron-mark');
  assert.equal(activeAccord(game.data), accords.concord);
  game.socket('heartfire', 'iron-mark');
  assert.equal(activeAccord(game.data), accords.garnet);
  assert.equal(holder(game.data, runeById('spire')), undefined);
  assert.equal(game.data.gems.spire, 1);
  game.socket('heartfire', 'iron-mark');
  assert.equal(activeAccord(game.data), undefined);
});

test('failed rune transactions leave resources and equipment intact', () => {
  const game = new Adventure();
  const before = game.save();
  assert.equal(game.cut('fang').ok, false);
  assert.equal(game.cut('crown').ok, false);
  assert.equal(game.cut('unknown').ok, false);
  assert.equal(game.socket('missing', 'iron-plate').ok, false);
  assert.deepEqual(game.save(), before);
});

test('outfits compare all owned options and preserve gear, runes and skill assignments', () => {
  const game = supplied({ owned: gear.map((item) => item.id) });
  game.learn('edge');
  game.cut('mist');
  game.socket('mist', 'iron-mark');
  const initial = game.save();
  const { best, considered } = suggestions(game.data);
  assert.equal(considered, 343);
  assert.deepEqual(game.save(), initial);
  for (const goal of focuses) {
    const plan = best[goal];
    assert.ok(validOutfit(game.data, plan.worn));
    assert.ok(
      directions[goal].score(plan.stats) >= directions[goal].score(game.stats()),
    );
    const report = outfitReport(game.data, plan.worn);
    assert.deepEqual(report.after, plan.stats);
    assert.deepEqual(report.before, game.stats());
  }
  game.remember('first');
  const change = game.changeOutfit(best.strike.worn);
  assert.ok(change.ok);
  assert.deepEqual(game.stats(), best.strike.stats);
  assert.equal(game.changeOutfit(best.strike.worn).ok, false);
  assert.equal(
    game.changeOutfit({ ...best.strike.worn, armor: 'iron-mark' }).ok,
    false,
  );
  const restored = new Adventure(game.save());
  assert.ok(sameOutfit(initial.worn, restored.data.outfits.first!));
  assert.ok(restored.changeOutfit(restored.data.outfits.first!).ok);
  assert.deepEqual(restored.stats(), calculate(initial));
  assert.deepEqual(restored.data.sockets, initial.sockets);
  assert.deepEqual(restored.data.talents, initial.talents);
});

test('outfit forecasts mirror a neutral duel, including critical-hit rounding', () => {
  const stats = new Adventure().stats();
  const report = benchmark(stats);
  assert.equal(report.heavy, 42);
  assert.equal(report.burst, 34);
  assert.equal(report.dodge, 4);
  assert.equal(report.cooldown, 7);
  assert.equal(expectedChain({ ...stats, crit: 0 }), 73);
  assert.equal(expectedChain({ ...stats, crit: 1 }), 119);
  assert.equal(display('crit', 0.025, true), '+2.5%');
  assert.equal(display('regen', 4, true), '+4/s');
});

test('economy and combat stats stay finite across a long mix of successful and rejected commands', () => {
  const game = supplied({ owned: gear.map((item) => item.id) });
  let seed = 14753;
  function choose<T>(items: readonly T[]) {
    seed = (seed * 48271) % 2147483647;
    return items[seed % items.length];
  }
  for (let i = 0; i < 400; i++) {
    const item = choose(gear);
    const gem = choose(runes);
    const skill = choose(talents);
    const action = choose([
      () => game.equip(item.id),
      () => game.learn(skill.id),
      () => game.refund(skill.id),
      () => game.cut(gem.id),
      () => game.socket(gem.id, item.id),
      () => game.craft('temper-' + item.id),
      () => game.craft(choose(plans(game.data)).id),
    ]);
    action();
    const stats = game.stats();
    for (const key of statKeys) assert.ok(Number.isFinite(stats[key]));
    for (const key of materials) assert.ok(game.data.stock[key] >= 0);
    assert.ok(stats.gold >= 0 && stats.points >= 0);
    assert.ok(stats.speed > 0 && stats.speed <= 1.3);
    assert.ok(stats.cooldown >= 0.42);
    assert.deepEqual(new Adventure(game.save()).stats(), stats);
  }
});
