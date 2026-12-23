import type { Circle, Mob, Point, Motion, Stage } from '../contracts';
import type { Difficulty, Patrol } from './chapters';
import { modes } from './chapters';
import { species, scale, type Move } from './moves';
export interface Body extends Circle {
  id: string;
  yaw: number;
  hp: number;
  maxHp: number;
  speed: number;
  flash: number;
  motion: Motion;
  progress: number;
  combo: number;
}
export interface Intent {
  side: number;
  forward: number;
  view: number;
  guard: boolean;
  sprint: boolean;
  light: boolean;
  press: Set<Command>;
}
export type Command =
  | 'attack'
  | 'heavy'
  | 'cast'
  | 'dodge'
  | 'potion'
  | 'interact'
  | 'focus';
export function blank(): Intent {
  return {
    side: 0,
    forward: 0,
    view: 0,
    guard: false,
    sprint: false,
    light: false,
    press: new Set(),
  };
}
export type HeroMove = 'attack' | 'heavy' | 'dodge' | 'cast' | 'hurt' | 'death';
export interface HeroAction {
  move: HeroMove;
  elapsed: number;
  duration: number;
  landed: boolean;
  direction: number;
}
export class Player implements Body {
  id = 'hero';
  x = 0;
  z = 17;
  radius = 0.4;
  yaw = 0;
  hp = 100;
  maxHp = 100;
  stamina = 100;
  speed = 0;
  flash = 0;
  motion: Motion = 'idle';
  progress = 0;
  combo = 0;
  chain = 0;
  action: HeroAction | null = null;
  guardTime = 0;
  parryLock = 0;
  recover = 0;
  immune = 0;
  spell = 0;
  healing = 0;
  burn = 0;
  burnTick = 0;
  slow = 0;
  dodgeRewarded = false;
  target: string | null = null;
  queue: Command | null = null;
  buffer = 0;
}
export type Phase =
  | 'patrol'
  | 'pursue'
  | 'windup'
  | 'dash'
  | 'recover'
  | 'stagger'
  | 'return'
  | 'dead';
export class Enemy implements Body {
  id: string;
  x: number;
  z: number;
  yaw = Math.PI;
  radius: number;
  hp: number;
  maxHp: number;
  damage: number;
  speed = 0;
  flash = 0;
  motion: Motion = 'idle';
  progress = 0;
  combo = 0;
  phase: Phase = 'patrol';
  timer = 0;
  duration = 0;
  move: Move = 'slash';
  marks: Point[] = [];
  cooldown = 0;
  hits = 0;
  poised = 0;
  sequence = 0;
  enraged = false;
  kind: Mob;
  path: Point | null = null;
  planAt = 0;
  lastSeen = 0;
  constructor(
    public home: Patrol,
    public index: number,
    stage: Stage,
    mode: Difficulty,
    cycle: number,
  ) {
    const entity = species[home.kind];
    const multiplier = scale(stage, cycle);
    this.id = stage + '-' + index;
    this.x = home.x;
    this.z = home.z;
    this.kind = home.kind;
    this.radius = entity.radius;
    this.hp = this.maxHp = Math.round(
      entity.hp * multiplier.health * modes[mode].hp,
    );
    this.damage = Math.round(
      entity.damage * multiplier.damage * modes[mode].damage,
    );
  }
  get boss() {
    return species[this.kind].boss;
  }
  get alive() {
    return this.hp > 0;
  }
  get engaged() {
    return this.phase !== 'patrol' && this.phase !== 'return' && this.alive;
  }
  switch(phase: Phase, duration = 0) {
    this.phase = phase;
    this.timer = this.duration = duration;
    this.progress = phase === 'recover' || phase === 'dash' ? 0.52 : 0;
    this.speed = 0;
  }
}
export interface Missile extends Point {
  id: number;
  source: Enemy;
  move: Move;
  yaw: number;
  lifetime: number;
  speed: number;
  reflected: boolean;
}
export interface RecordBook {
  total: number;
  slain: number;
  falls: number;
  chests: number;
  spells: number;
  deflected: number;
  evaded: number;
  hardest: number;
  inflicted: number;
  taken: number;
  bestChain: number;
  time: number;
  bosses: number;
  heals: number;
}
export function newRecords(): RecordBook {
  return {
    total: 0,
    slain: 0,
    falls: 0,
    chests: 0,
    spells: 0,
    deflected: 0,
    evaded: 0,
    hardest: 0,
    inflicted: 0,
    taken: 0,
    bestChain: 0,
    time: 0,
    bosses: 0,
    heals: 0,
  };
}
export type Impact =
  | 'sword'
  | 'blood'
  | 'parry'
  | 'heal'
  | 'magic'
  | 'frost'
  | 'embers'
  | 'gold'
  | 'guard'
  | 'death'
  | 'roll'
  | 'rage'
  | 'level'
  | 'shock';
export type Feedback =
  | { type: 'spark'; effect: Impact; at: Point; yaw: number; size: number }
  | {
      type: 'number';
      at: Point;
      value: string;
      tone: 'good' | 'bad' | 'gold' | 'neutral';
    }
  | { type: 'message'; text: string }
  | { type: 'announce'; title: string; detail: string }
  | { type: 'save' | 'next' | 'lost' | 'won' | 'sync' };
export interface Progress {
  version: 1;
  stage: Stage;
  mode: Difficulty;
  cycle: number;
  hp: number;
  location: Point;
  used: string[];
  kills: string[];
  character: unknown;
  records: RecordBook;
  completed: boolean;
  date: number;
}
