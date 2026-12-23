import type { Stage } from '../contracts';
import type { Bonus, BonusKey, Cost, Progress, Slot } from './schema';
import { slots } from './schema';
import { balance, costs, currency, spend } from './forge';
import { equipment } from './catalog';

export type Stone = 'garnet' | 'sapphire' | 'amber';

export interface Rune {
  id: string;
  name: string;
  stone: Stone;
  maker: string;
  grade: Stage;
  cost: Cost;
  inscription: string;
  glyph: string;
  powers: Record<Slot, Bonus>;
}

interface Accord {
  name: string;
  color: string;
  description: string;
  bonus: Bonus;
}

export const accords: Record<Stone | 'concord', Accord> = {
  garnet: {
    name: 'Crimson tide',
    color: '#ff8262',
    description: 'Two garnets draw strength from a wounded foe.',
    bonus: { lifesteal: 0.015, attack: 1 },
  },
  sapphire: {
    name: 'Winter sky',
    color: '#82c7ff',
    description: 'Two sapphires shorten the wait between spells.',
    bonus: { spell: 0.1, cooldown: -0.04 },
  },
  amber: {
    name: 'Honeycomb',
    color: '#f6c460',
    description: 'Two pieces of amber reinforce the body.',
    bonus: { defense: 1, maxHp: 7 },
  },
  concord: {
    name: 'Concord',
    color: '#abe5b2',
    description: 'Wear one of each color to move with the wind.',
    bonus: { speed: 0.04, crit: 0.045, regen: 1 },
  },
};

export const runes: Rune[] = [
  {
    id: 'fang',
    name: 'Fang',
    maker: 'Abbey hunters',
    stone: 'garnet',
    grade: 0,
    cost: { gold: 16, iron: 1, shard: 1 },
    inscription: 'Be quick to strike, slow to judge.',
    glyph: 'M21 13L27 32L32 49L42 14L32 28L21 13ZM28 18L32 24L36 18',
    powers: {
      weapon: { attack: 1 },
      armor: { maxStamina: 4 },
      talisman: { crit: 0.018 },
    },
  },
  {
    id: 'mist',
    name: 'Mist',
    maker: 'Northern pilgrims',
    stone: 'sapphire',
    grade: 0,
    cost: { gold: 15, leaf: 1, shard: 1 },
    inscription: 'Follow the river when the road disappears.',
    glyph:
      'M17 28L26 20L38 26L47 19M17 36L26 28L38 34L47 27M17 44L26 36L38 42L47 35',
    powers: {
      weapon: { spell: 0.05 },
      armor: { regen: 1 },
      talisman: { cooldown: -0.025 },
    },
  },
  {
    id: 'spire',
    name: 'Spire',
    maker: 'Masons of the nave',
    stone: 'amber',
    grade: 0,
    cost: { gold: 16, iron: 2 },
    inscription: 'Raise the first stone for the ones beneath.',
    glyph: 'M22 44V26L32 12L42 26V44H22ZM32 20V42M17 35L32 30L47 35',
    powers: {
      weapon: { regen: 1 },
      armor: { maxHp: 6 },
      talisman: { maxStamina: 5 },
    },
  },
  {
    id: 'heartfire',
    name: 'Heartfire',
    maker: 'The west gate watch',
    stone: 'garnet',
    grade: 1,
    cost: { gold: 28, ember: 1, shard: 1 },
    inscription: 'In the night, keep one coal alive.',
    glyph: 'M32 48L17 30L21 19L32 25L43 19L47 30L32 48ZM32 38V15L27 22',
    powers: {
      weapon: { lifesteal: 0.012 },
      armor: { maxHp: 4, crit: 0.01 },
      talisman: { attack: 1 },
    },
  },
  {
    id: 'isle',
    name: 'Lost isle',
    maker: 'The glass choir',
    stone: 'sapphire',
    grade: 1,
    cost: { gold: 26, iron: 2, shard: 2 },
    inscription: 'Return our voices to the sea.',
    glyph: 'M17 41L32 15L47 41H17ZM21 26H43L32 46L21 26Z',
    powers: {
      weapon: { spell: 0.06 },
      armor: { cooldown: -0.025 },
      talisman: { spell: 0.04, regen: 1 },
    },
  },
  {
    id: 'lantern',
    name: 'Lantern',
    maker: 'Ferry guild',
    stone: 'amber',
    grade: 1,
    cost: { gold: 24, leaf: 2, shard: 1 },
    inscription: 'Leave the light burning until the last boat comes.',
    glyph:
      'M32 12V18M20 25L32 18L44 25L39 42L32 49L25 42L20 25ZM19 25H45M32 30V40',
    powers: {
      weapon: { crit: 0.025 },
      armor: { maxHp: 7 },
      talisman: { speed: 0.018 },
    },
  },
  {
    id: 'crown',
    name: 'Red crown',
    maker: 'Royal smiths',
    stone: 'garnet',
    grade: 2,
    cost: { gold: 39, iron: 2, ember: 2 },
    inscription: 'This debt comes due at dawn.',
    glyph:
      'M17 21L25 30L32 15L39 30L47 21L43 40L32 45L21 40L17 21ZM25 36L32 39L39 36',
    powers: {
      weapon: { attack: 2, maxStamina: -3 },
      armor: { crit: 0.025, maxHp: 3 },
      talisman: { lifesteal: 0.013 },
    },
  },
  {
    id: 'nightfall',
    name: 'Nightfall',
    maker: 'The late court',
    stone: 'sapphire',
    grade: 2,
    cost: { gold: 35, shard: 2, ember: 1 },
    inscription: 'Count a star for every soul that still looks up.',
    glyph:
      'M32 13L36 27L48 32L36 37L32 51L28 37L16 32L28 27ZM21 17L25 22M39 41L43 46',
    powers: {
      weapon: { attack: 1, spell: 0.035 },
      armor: { maxStamina: 5, regen: 1 },
      talisman: { spell: 0.08, maxHp: -3 },
    },
  },
  {
    id: 'key',
    name: 'Last key',
    maker: 'Prisoners of the palace',
    stone: 'amber',
    grade: 2,
    cost: { gold: 36, iron: 2, ember: 1, leaf: 1 },
    inscription: 'A door is a promise to open.',
    glyph: 'M32 13L42 23L32 33L22 23L32 13ZM32 33V49L39 47M33 39H42',
    powers: {
      weapon: { speed: 0.02, regen: 1 },
      armor: { defense: 1, speed: -0.01 },
      talisman: { maxHp: 5, maxStamina: 4 },
    },
  },
];

export const maxRuneRank = 3;
const byId = new Map(runes.map((entry) => [entry.id, entry]));

export function runeById(id: string) {
  const item = byId.get(id);
  if (!item) throw new Error('Unknown rune ' + id);
  return item;
}

export function placed(data: Progress, target: string) {
  const key = data.sockets[target];
  return key ? byId.get(key) : undefined;
}

export function holder(data: Progress, rune: Rune) {
  const pair = Object.entries(data.sockets).find(
    ([, value]) => value === rune.id,
  );
  return pair ? equipment(pair[0]) : undefined;
}

export function activeAccord(data: Progress) {
  const stones = new Set<Stone>();
  for (const slot of slots) {
    const item = placed(data, data.worn[slot]);
    if (!item) continue;
    if (stones.has(item.stone)) return accords[item.stone];
    stones.add(item.stone);
  }
  return stones.size === 3 ? accords.concord : undefined;
}

export function runePower(item: Rune, slot: Slot, rank: number) {
  const result: Bonus = {};
  const base = item.powers[slot];
  for (const key of Object.keys(base) as BonusKey[]) {
    result[key] = Number((base[key]! * rank).toFixed(4));
  }
  return result;
}

export function socketsAfter(data: Progress, item: Rune, target: string) {
  const previous = holder(data, item);
  const sockets = { ...data.sockets };
  if (previous) delete sockets[previous.id];
  if (previous?.id !== target) sockets[target] = item.id;
  return sockets;
}

export function nextCut(data: Progress, item: Rune): Cost {
  const rank = data.gems[item.id] || 0;
  if (!rank) return item.cost;
  if (rank === 1)
    return {
      gold: 18 + 8 * item.grade,
      shard: 1 + item.grade,
      iron: 1,
    };
  return {
    gold: 34 + 10 * item.grade,
    ember: 1 + item.grade,
    shard: 1,
  };
}

export function cutBlock(data: Progress, item: Rune) {
  const current = data.gems[item.id] || 0;
  if (current >= maxRuneRank) return 'Finest cut';
  const required = Math.max(current, item.grade);
  if (required > data.chapter && data.cycle === 0)
    return 'Unlock chapter ' + (required + 1);
  const needed = costs(nextCut(data, item)).filter(
    ([key, n]) => balance(data, key) < n,
  );
  if (!needed.length) return '';
  return (
    'Need ' +
    needed.map(([id, n]) => n - balance(data, id) + ' ' + currency(id)).join(', ')
  );
}

export function cutRune(data: Progress, id: string) {
  const item = byId.get(id);
  if (!item) return { ok: false, message: 'Unknown rune' };
  const reason = cutBlock(data, item);
  if (reason) return { ok: false, message: reason };
  spend(data, nextCut(data, item));
  const rank = (data.gems[id] || 0) + 1;
  data.gems[id] = rank;
  data.tallies.craft++;
  return { ok: true, message: item.name + ' cut to rank ' + rank };
}

export function socketRune(data: Progress, id: string, target: string) {
  const item = byId.get(id);
  if (!item || !data.gems[id])
    return { ok: false, message: 'Cut this rune first' };
  if (!data.owned.includes(target))
    return { ok: false, message: 'Missing equipment' };
  const previous = holder(data, item);
  const remove = previous?.id === target;
  const worn = equipment(target);
  data.sockets = socketsAfter(data, item, target);
  const message =
    item.name + (remove ? ' removed from ' : ' set into ') + worn.name;
  return { ok: true, message };
}

export function restoreSockets(
  data: Progress,
  gems: Record<string, unknown>,
  sockets: Record<string, unknown>,
) {
  for (const item of runes) {
    const value = gems[item.id];
    if (typeof value !== 'number' || value < 1 || !Number.isSafeInteger(value))
      continue;
    data.gems[item.id] = Math.min(maxRuneRank, value);
    const found = data.owned.find((key) => sockets[key] === item.id);
    if (found) data.sockets[found] = item.id;
  }
}
