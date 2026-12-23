import type { Path, Talent } from './schema';

export const disciplines: { id: Path; name: string; summary: string }[] = [
  { id: 'blade', name: 'The Blade', summary: 'Attack and critical hits' },
  { id: 'bastion', name: 'The Bastion', summary: 'Vitality and endurance' },
  { id: 'veil', name: 'The Veil', summary: 'Spell power and recovery' },
];

export const talents: Talent[] = [
  {
    id: 'edge',
    path: 'blade',
    name: 'Keen edge',
    detail: 'Strike through a gap in the mail.',
    picture: 'sword',
    color: '#eaa453',
    bonus: { attack: 2 },
    cap: 2,
    depth: 0,
  },
  {
    id: 'raven',
    path: 'blade',
    name: 'Raven’s eye',
    detail: 'Read the turn of a foe’s shoulder.',
    picture: 'wing',
    color: '#ff8c38',
    bonus: { crit: 0.06 },
    cap: 2,
    depth: 1,
    requires: 'edge',
  },
  {
    id: 'breach',
    path: 'blade',
    name: 'Break ranks',
    detail: 'Close the gap before the line forms.',
    picture: 'greatsword',
    color: '#fba34a',
    bonus: { speed: 0.045, maxStamina: 7 },
    cap: 2,
    depth: 1,
    requires: 'edge',
  },
  {
    id: 'blood',
    path: 'blade',
    name: 'Blood price',
    detail: 'Recover a share of the damage you deal.',
    picture: 'vial',
    color: '#ed3b21',
    bonus: { lifesteal: 0.03 },
    cap: 2,
    depth: 2,
    requires: 'raven',
  },
  {
    id: 'scythe',
    path: 'blade',
    name: 'Red harvest',
    detail: 'Put the full weight of your armor behind the next cut.',
    picture: 'sabre',
    color: '#ff8463',
    bonus: { attack: 4, crit: 0.04 },
    cap: 1,
    depth: 3,
    requires: 'breach',
  },
  {
    id: 'heart',
    path: 'bastion',
    name: 'Oak heart',
    detail: 'Stand as long as the roots hold.',
    picture: 'sprig',
    color: '#acc86f',
    bonus: { maxHp: 14 },
    cap: 2,
    depth: 0,
  },
  {
    id: 'stone',
    path: 'bastion',
    name: 'Stone skin',
    detail: 'Brace against the force of a blow.',
    picture: 'shield',
    color: '#b7d29a',
    bonus: { defense: 1 },
    cap: 2,
    depth: 1,
    requires: 'heart',
  },
  {
    id: 'gale',
    path: 'bastion',
    name: 'Crosswind',
    detail: 'Breathe steady against the wind.',
    picture: 'wing',
    color: '#9dca9a',
    bonus: { regen: 3 },
    cap: 2,
    depth: 1,
    requires: 'heart',
  },
  {
    id: 'reserve',
    path: 'bastion',
    name: 'Last reserve',
    detail: 'Find room for one final swing.',
    picture: 'seal',
    color: '#95dc9e',
    bonus: { maxStamina: 15, maxHp: 5 },
    cap: 2,
    depth: 2,
    requires: 'gale',
  },
  {
    id: 'iron',
    path: 'bastion',
    name: 'Iron will',
    detail: 'Shoulder the burden of an entire watch.',
    picture: 'aegis',
    color: '#74cc8e',
    bonus: { defense: 1, maxHp: 22, regen: 2 },
    cap: 1,
    depth: 3,
    requires: 'stone',
  },
  {
    id: 'echo',
    path: 'veil',
    name: 'Echo',
    detail: 'Call from the far side of the Veil.',
    picture: 'geode',
    color: '#8dc3ef',
    bonus: { spell: 0.14 },
    cap: 2,
    depth: 0,
  },
  {
    id: 'hour',
    path: 'veil',
    name: 'Still hour',
    detail: 'Steal a moment from the hands of the clock.',
    picture: 'pendant',
    color: '#68bcf0',
    bonus: { cooldown: -0.08 },
    cap: 2,
    depth: 1,
    requires: 'echo',
  },
  {
    id: 'drift',
    path: 'veil',
    name: 'Snowdrift',
    detail: 'Move as quietly as the falling snow.',
    picture: 'wing',
    color: '#a8d6fb',
    bonus: { speed: 0.04, regen: 2 },
    cap: 2,
    depth: 1,
    requires: 'echo',
  },
  {
    id: 'covenant',
    path: 'veil',
    name: 'Covenant',
    detail: 'Bind a promise to your blade.',
    picture: 'sword',
    color: '#bfafff',
    bonus: { attack: 2, spell: 0.07 },
    cap: 2,
    depth: 2,
    requires: 'drift',
  },
  {
    id: 'eclipse',
    path: 'veil',
    name: 'Eclipse',
    detail: 'Hold the two halves of the sky together.',
    picture: 'cinder',
    color: '#bd85fb',
    bonus: { spell: 0.32, cooldown: -0.05, crit: 0.04 },
    cap: 1,
    depth: 3,
    requires: 'hour',
  },
];
export function talent(id: string) {
  const record = talents.find((entry) => entry.id === id);
  if (!record) throw new Error('Unknown skill ' + id);
  return record;
}
export function pathSpend(ranks: Record<string, number>, path: Path) {
  return talents.reduce(
    (sum, item) => (item.path === path ? sum + (ranks[item.id] || 0) : sum),
    0,
  );
}

export function missingSkill(t: Talent, ranks: Record<string, number>) {
  if ((ranks[t.id] || 0) >= t.cap) return 'Mastered';
  if (t.requires && !ranks[t.requires])
    return 'Requires ' + talent(t.requires).name;
  const required = [0, 1, 3, 5][t.depth];
  const missing = required - pathSpend(ranks, t.path);
  if (missing > 0) return 'Spend ' + missing + ' more in this path';
  return '';
}

/** Restore ranks in prerequisite order so a damaged save cannot grant a free capstone. */
export function restoreSkills(incoming: Record<string, number>, points: number) {
  const result: Record<string, number> = {};
  for (const item of talents) {
    const allowed = Math.min(incoming[item.id] || 0, points, item.cap);
    if (allowed > 0 && !missingSkill(item, result)) {
      result[item.id] = allowed;
      points -= allowed;
    }
  }
  return result;
}
