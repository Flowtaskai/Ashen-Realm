import {
  chapters,
  names,
  type Mob,
  type Prop,
  type Stage,
  type Point,
  type PropKind,
} from '../contracts';

export interface Chapter {
  title: string;
  numeral: string;
  ruler: Mob;
  seal: string;
  weather: string;
  inscription: string;
  victory: string;
  entry: string;
  tint: string;
  patrols: Patrol[];
}
export interface Patrol extends Point {
  kind: Mob;
  roam: number;
  group: number;
}
function patrol(
  kind: Mob,
  x: number,
  z: number,
  group: number,
  roam = 1.8,
): Patrol {
  return { kind, x, z, group, roam };
}
export const journey: Chapter[] = [
  {
    title: chapters[0],
    numeral: 'I',
    ruler: 'warden',
    seal: 'Sun Seal',
    weather: 'Last light',
    inscription:
      'When the towers fell, Aldren shut the gates against the fire. The bells have rung for him ever since.',
    entry: 'Beyond the nave, the last Warden guards the path north.',
    victory: 'The bell falls silent. A cold wind spills through the arch.',
    tint: '#f0c06e',
    patrols: [
      patrol('husk', -1, 7, 1),
      patrol('husk', -9, 4, 2),
      patrol('archer', 10, 1, 3, 1),
      patrol('husk', 4, -1, 3),
      patrol('hound', -2, -5, 4, 3),
      patrol('husk', -9, -10, 5),
      patrol('archer', -13, -13, 5),
      patrol('knight', 3, -11, 6),
      patrol('husk', 9, -17, 6),
      patrol('warden', 0, -21, 7, 0),
    ],
  },
  {
    title: chapters[1],
    numeral: 'II',
    ruler: 'oracle',
    seal: 'Frost Seal',
    weather: 'Blue hour',
    inscription:
      'Isolde saw the city burn a hundred times. To forestall the last vision, she stopped the river in its bed.',
    entry: 'Cut through the frostbound guard to reach the Oracle.',
    victory: 'The ice breaks. Beneath the water lies a staircase of black glass.',
    tint: '#9fdefc',
    patrols: [
      patrol('hound', 3, 7, 1, 3),
      patrol('hound', -3, 5, 1, 3),
      patrol('mage', -10, 7, 2, 1),
      patrol('archer', 11, 3, 3, 2.5),
      patrol('knight', -1, -1, 4, 1.4),
      patrol('husk', -10, -4, 5),
      patrol('mage', -12, -12, 5),
      patrol('hound', 4, -10, 6),
      patrol('knight', 10, -15, 6, 1),
      patrol('archer', -6, -19, 7),
      patrol('oracle', 0, -22, 8, 0),
    ],
  },
  {
    title: chapters[2],
    numeral: 'III',
    ruler: 'king',
    seal: 'Ember Crown',
    weather: 'Long night',
    inscription:
      'The king traded a thousand names for one more dawn. There is room for one last name on his crown.',
    entry: 'Find the throne and break the reign of ash.',
    victory: 'For the first time in a thousand nights, the ash turns to rain.',
    tint: '#ff8757',
    patrols: [
      patrol('knight', -2, 7, 1),
      patrol('archer', 6, 3, 1, 1),
      patrol('mage', -12, 8, 2),
      patrol('hound', -5, 0, 3, 2.5),
      patrol('hound', -9, -2, 3, 2.5),
      patrol('husk', 11, 0, 4),
      patrol('mage', 13, -7, 4),
      patrol('knight', -2, -7, 5),
      patrol('archer', -11, -14, 6),
      patrol('knight', 9, -16, 7),
      patrol('mage', 4, -14, 7),
      patrol('king', 0, -22, 8, 0),
    ],
  },
];

export const places: Record<PropKind, string> = {
  chest: 'Open reliquary',
  lore: 'Read inscription',
  shrine: 'Rest at shrine',
  ore: 'Mine iron',
  herb: 'Gather herbs',
  portal: 'Enter the gate',
};
export function propsFor(stage: Stage, used: string[] = []) {
  const result: Prop[] = [];
  function add(kind: PropKind, x: number, z: number) {
    const index = result.filter((p) => p.kind === kind).length;
    const id = [stage, kind, index].join('-');
    result.push({ kind, x, z, id, used: used.includes(id) });
  }
  add('chest', -8, 12);
  add('chest', 10, -8);
  add('lore', 7, 12);
  add('lore', -10, -20);
  add('shrine', -6, -10);
  add('ore', -11, 1);
  add('ore', 13, -18);
  add('herb', 5, 6);
  add('herb', -7, -5);
  add('portal', 0, -28);
  return result;
}
export function objective(stage: Stage, clear: boolean) {
  if (clear)
    return stage === 2 ? 'Claim the Ember Crown' : 'Cross the northern gate';
  return 'Defeat ' + names[journey[stage].ruler].split(',')[0];
}
export const modes = {
  story: {
    title: 'Story',
    damage: 0.65,
    hp: 0.8,
    tempo: 1.2,
    description:
      'Explore the ruins with gentler battles and slower enemy attacks.',
  },
  standard: {
    title: 'Knight',
    damage: 1,
    hp: 1,
    tempo: 1,
    description: 'Measured swordplay. Read the enemy and time your guard.',
  },
  veteran: {
    title: 'Exile',
    damage: 1.38,
    hp: 1.2,
    tempo: 0.9,
    description: 'Faster attacks and punishing damage. Every opening matters.',
  },
};
export type Difficulty = keyof typeof modes;
