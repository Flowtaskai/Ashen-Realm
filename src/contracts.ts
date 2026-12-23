import type { Group, Scene } from 'three';

export type Stage = 0 | 1 | 2;
export type Mob =
  | 'husk'
  | 'archer'
  | 'hound'
  | 'mage'
  | 'knight'
  | 'warden'
  | 'oracle'
  | 'king';
export type Point = { x: number; z: number };
export type Circle = Point & { radius: number };
export const chapters = [
  'The Sunken Abbey',
  'Frostveil Spire',
  'The Cinder Throne',
];
export const names: Record<Mob, string> = {
  husk: 'Hollow Soldier',
  archer: 'Thorn Archer',
  hound: 'Ash Hound',
  mage: 'Veilcaller',
  knight: 'Oathbreaker',
  warden: 'Aldren, the Gilded Warden',
  oracle: 'Isolde, Oracle of Frost',
  king: 'Veyr, the Ashen King',
};
export type PropKind = 'chest' | 'shrine' | 'lore' | 'portal' | 'herb' | 'ore';
export type Prop = Point & { id: string; kind: PropKind; used: boolean };
export interface Realm {
  obstacles: Circle[];
  update(time: number, dt: number, player: Point): void;
  sync(props: Prop[], portalOpen: boolean): void;
  dispose(): void;
}
export type BuildWorld = (scene: Scene, stage: Stage, props: Prop[]) => Realm;

export type Motion =
  | 'idle'
  | 'run'
  | 'attack'
  | 'heavy'
  | 'dodge'
  | 'hurt'
  | 'death'
  | 'cast'
  | 'guard';
export interface Pose {
  motion: Motion;
  progress: number; // normalized 0 to 1
  time: number; // seconds
  speed: number; // world units per second
  combo: number; // 0,1,2
  flash: number; // hit intensity 0 to 1
}
export interface Actor {
  root: Group;
  animate(pose: Pose): void;
  equip(weapon: number, armor: number): void; // visual tiers 0 to 3
  dispose(): void;
}
export type BuildActor = (kind: 'hero' | Mob, stage: Stage) => Actor;

export interface Stats {
  maxHp: number;
  maxStamina: number;
  attack: number;
  defense: number;
  crit: number; // 0 to 1
  speed: number; // default 1, movement multiplier
  regen: number; // stamina/sec default 22
  lifesteal: number; // fraction of damage
  cooldown: number; // cooldown multiplier default 1
  spell: number; // spell damage multiplier default 1
  level: number;
  xp: number;
  nextXp: number;
  gold: number;
  points: number;
  weapon: number;
  armor: number; // visual tiers 0 to 3
  potions: number;
}
export type RewardEvent =
  | { type: 'kill'; kind: Mob; stage: Stage }
  | {
      type: 'chest' | 'lore' | 'herb' | 'ore' | 'shrine';
      stage: Stage;
      id: string;
    }
  | { type: 'enter' | 'clear'; stage: Stage }
  | { type: 'parry' | 'dodge' | 'cast' | 'combo'; stage: Stage };
export interface Rpg {
  stats(): Stats;
  reward(event: RewardEvent): string[]; // lines of feedback
  drink(): number; // spend one potion; return amount of HP restored or 0
  refill(): void; // called at respawn, restore min potions
  save(): unknown; // json serializable
}
export type Book = 'gear' | 'skills' | 'journal' | 'forge' | 'bestiary';
export type CreateRpg = (data?: unknown) => Rpg;
export type OpenBook = (
  root: HTMLElement,
  rpg: Rpg,
  tab: Book,
  close: () => void,
  mode?: 'story' | 'standard' | 'veteran',
) => void;
