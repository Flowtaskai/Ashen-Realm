import type { Stats } from '../contracts';
import { gear, heraldry } from './catalog';
import { slots, type Progress, type Slot, type Bonus } from './schema';
import { calculate, setCounts, statKeys } from './state';
import { activeAccord } from './runes';

import type { Outfit } from './outfit-save';
export type Focus = 'strike' | 'guard' | 'sunburst' | 'pursuit';
interface FocusInfo {
  name: string;
  intent: string;
  metric: string;
  note: string;
  score: (stats: Stats) => number;
}

/** A neutral target can take all three hits, with a separate critical roll on each. */
export function expectedChain(stats: Stats) {
  return [1, 1.09, 1.53].reduce((total, factor) => {
    const raw = stats.attack * factor;
    const hit = Math.round(raw);
    const crit = Math.round(raw * 1.65);
    return total + hit + (crit - hit) * stats.crit;
  }, 0);
}
export function expectedBurst(stats: Stats) {
  return Math.round(stats.attack * 1.72 * stats.spell);
}
export function reuse(stats: Stats) {
  return 7 * stats.cooldown;
}
export function survival(stats: Stats) {
  const impact = Math.max(3, 30 - stats.defense);
  return stats.maxHp / impact;
}
function steps(stats: Stats) {
  return Math.floor(stats.maxStamina / 22);
}
export const directions: Record<Focus, FocusInfo> = {
  strike: {
    name: 'Swordmaster',
    intent: 'Maximum damage from a full chain of three light attacks.',
    metric: 'Average chain damage',
    note: 'Assumes all three swings hit an unstaggered target. Includes the chance of a critical hit.',
    score: expectedChain,
  },
  guard: {
    name: 'Sentinel',
    intent: 'Maximum endurance against sustained heavy blows.',
    metric: 'Blows to fall',
    note: 'Estimates how many unguarded 30 damage hits it takes to empty your full health bar. Ignores healing.',
    score: survival,
  },
  sunburst: {
    name: 'Spellbinder',
    intent: 'Maximum Sunburst damage over time.',
    metric: 'Sunburst damage per second',
    note: 'Assumes one target struck each time Sunburst is ready. Casting also requires 15 stamina.',
    score: (stats) => expectedBurst(stats) / reuse(stats),
  },
  pursuit: {
    name: 'Scout',
    intent: 'Maximum travel speed during a pursuit.',
    metric: 'Movement speed',
    note: 'Movement relative to a new pilgrim. Equal speeds favor more dodges from a full stamina bar.',
    score: (stats) => stats.speed * 100,
  },
};
export const focuses = Object.keys(directions) as Focus[];
interface Candidate {
  worn: Outfit;
  stats: Stats;
  changes: number;
}
function assemble(data: Progress, worn: Outfit): Candidate {
  return {
    worn,
    stats: calculate({ ...data, worn }),
    changes: slots.filter((slot) => data.worn[slot] !== worn[slot]).length,
  };
}
function itemsFor(data: Progress, slot: Slot) {
  return gear
    .filter((item) => item.slot === slot && data.owned.includes(item.id))
    .map((item) => item.id);
}
function prefer(goal: Focus, next: Candidate, current: Candidate) {
  const score = directions[goal].score;
  const improvement = score(next.stats) - score(current.stats);
  if (Math.abs(improvement) > 0.00001) return improvement > 0;
  if (goal === 'pursuit') {
    const extra = steps(next.stats) - steps(current.stats);
    if (extra !== 0) return extra > 0;
  }
  if (goal !== 'guard') {
    const sturdier = survival(next.stats) - survival(current.stats);
    if (sturdier !== 0) return sturdier > 0;
  } else {
    const stronger = expectedChain(next.stats) - expectedChain(current.stats);
    if (stronger !== 0) return stronger > 0;
  }
  return next.changes < current.changes;
}

/** Evaluate complete combinations because removing one item can break a set or resonance. */
export function suggestions(data: Progress) {
  const weapons = itemsFor(data, 'weapon');
  const armorOptions = itemsFor(data, 'armor');
  const charms = itemsFor(data, 'talisman');
  const initial = assemble(data, data.worn);
  const best: Record<Focus, Candidate> = {
    strike: initial,
    guard: initial,
    sunburst: initial,
    pursuit: initial,
  };
  let considered = 0;
  for (const weapon of weapons) {
    for (const armor of armorOptions) {
      for (const talisman of charms) {
        const next = assemble(data, { weapon, armor, talisman });
        considered++;
        for (const goal of focuses) {
          if (prefer(goal, next, best[goal])) best[goal] = next;
        }
      }
    }
  }
  return { considered, best };
}
export function outfitReport(data: Progress, worn: Outfit) {
  const before = calculate(data);
  const preview = { ...data, worn };
  const after = calculate(preview);
  const deltas: Bonus = {};
  for (const key of statKeys) {
    const value = Number((after[key] - before[key]).toFixed(4));
    if (value) deltas[key] = value;
  }
  const active = Object.entries(setCounts(worn))
    .filter(([, n]) => n >= 2)
    .map(([id]) => heraldry[id]);
  const accord = activeAccord(preview);
  return { before, after, deltas, active, accord };
}
export function benchmark(stats: Stats) {
  return {
    opening: stats.attack,
    heavy: Math.round(stats.attack * 2.08),
    average: expectedChain(stats),
    burst: expectedBurst(stats),
    cooldown: reuse(stats),
    dodge: steps(stats),
  };
}
