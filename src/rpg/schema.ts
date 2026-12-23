import type { Stage, Stats, Mob } from '../contracts';
import type { Picture } from './art';

export const maxRank = 2;
export const slots = ['weapon', 'armor', 'talisman'] as const;
export type Slot = (typeof slots)[number];
export const materials = ['iron', 'leaf', 'shard', 'ember'] as const;
export type Material = (typeof materials)[number];
export const qualities = ['Worn', 'Fine', 'Rare', 'Relic'] as const;
export type Grade = 0 | 1 | 2 | 3;
export type BonusKey = keyof Pick<
  Stats,
  | 'maxHp'
  | 'maxStamina'
  | 'attack'
  | 'defense'
  | 'crit'
  | 'speed'
  | 'regen'
  | 'lifesteal'
  | 'cooldown'
  | 'spell'
>;
export type Bonus = Partial<Record<BonusKey, number>>;
export type Cost = Partial<Record<Material | 'gold', number>>;

export interface Art {
  name: string;
  picture: Picture;
  color: string;
  detail: string;
}
export interface Equipment extends Art {
  id: string;
  slot: Slot;
  grade: Grade;
  bonus: Bonus;
  upgrade: Bonus;
  chapter: Stage;
  source: 'start' | 'chest' | 'boss' | 'forge' | 'quest';
  cost?: Cost;
  set?: string;
}

export type Path = 'blade' | 'bastion' | 'veil';

export interface Talent extends Art {
  id: string;
  path: Path;
  requires?: string;
  bonus: Bonus;
  cap: number;
  depth: number;
}
export const activities = [
  'kill',
  'chest',
  'shrine',
  'lore',
  'herb',
  'ore',
  'parry',
  'dodge',
  'cast',
  'combo',
  'temper',
  'craft',
  'drink',
  'equip',
] as const;
export type Activity = (typeof activities)[number];
export interface Progress {
  version: 1;
  chapter: Stage;
  cleared: Stage[];
  gold: number;
  xp: number;
  potions: number;
  stock: Record<Material, number>;
  owned: string[];
  worn: Record<Slot, string>;
  outfits: Partial<Record<'first' | 'second' | 'third', Record<Slot, string>>>;
  ranks: Record<string, number>;
  gems: Record<string, number>;
  sockets: Record<string, string>;
  talents: Record<string, number>;
  tallies: Record<Activity, number>;
  kills: Record<Mob, number>;
  collected: string[];
  library: string[];
  cycle: number;
  claimed: string[];
}

export interface Grant {
  xp?: number;
  gold?: number;
  items?: Partial<Record<Material, number>>;
  gear?: string;
  potions?: number;
}
export interface Target {
  kind: Activity | Mob;
  count: number;
  action: string;
}
export interface Quest {
  id: string;
  name: string;
  chapter: Stage;
  main?: boolean;
  story: string;
  targets: Target[];
  prize: Grant;
}
export interface Note {
  id: string;
  chapter: Stage;
  name: string;
  author: string;
  text: string;
}
export interface Profile {
  kind: Mob;
  title: string;
  chapter: Stage;
  story: string;
  tactic: string;
  tell: string;
  drops: Grant;
}
export interface Change {
  ok: boolean;
  message: string;
}
