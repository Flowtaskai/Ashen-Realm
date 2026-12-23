import type { Mob, Stage } from '../contracts';

interface Strike {
  label: string;
  shape: 'arc' | 'shot' | 'nova' | 'mark' | 'charge';
  windup: number;
  recovery: number;
  reach: number;
  power: number;
  halfAngle: number;
  tracking: number;
  projectiles?: number;
  spread?: number;
  velocity?: number;
  unblockable?: boolean;
  stagger?: number;
  slow?: number;
  burn?: number;
}
export const moves = {
  slash: {
    label: 'Rust cut',
    shape: 'arc',
    windup: 0.64,
    recovery: 0.78,
    reach: 2.18,
    power: 1,
    halfAngle: 1.12,
    tracking: 0.65,
  },
  stab: {
    label: 'Thrust',
    shape: 'arc',
    windup: 0.5,
    recovery: 0.69,
    reach: 2.58,
    power: 0.88,
    halfAngle: 0.58,
    tracking: 0.72,
  },
  pounce: {
    label: 'Pounce',
    shape: 'charge',
    windup: 0.6,
    recovery: 0.76,
    reach: 4.7,
    power: 1.12,
    halfAngle: 0.66,
    tracking: 0.59,
  },
  bite: {
    label: 'Fang',
    shape: 'arc',
    windup: 0.38,
    recovery: 0.59,
    reach: 1.84,
    power: 0.9,
    halfAngle: 1.24,
    tracking: 0.78,
  },
  arrow: {
    label: 'Briar shot',
    shape: 'shot',
    windup: 0.88,
    recovery: 0.96,
    reach: 13,
    power: 1,
    halfAngle: 0.1,
    tracking: 0.77,
    velocity: 11,
  },
  rain: {
    label: 'Split thorn',
    shape: 'shot',
    windup: 1.11,
    recovery: 1.23,
    reach: 12,
    power: 0.9,
    halfAngle: 0.38,
    tracking: 0.68,
    velocity: 10,
    projectiles: 3,
    spread: 0.24,
  },
  bash: {
    label: 'Shield rush',
    shape: 'charge',
    windup: 0.78,
    recovery: 1.05,
    reach: 4.3,
    power: 1.27,
    halfAngle: 0.65,
    tracking: 0.63,
    stagger: 0.48,
  },
  cleave: {
    label: 'Sundering blow',
    shape: 'arc',
    windup: 1.12,
    recovery: 1.1,
    reach: 3.14,
    power: 1.33,
    halfAngle: 1.37,
    tracking: 0.68,
    unblockable: true,
  },
  flare: {
    label: 'Cinder bolt',
    shape: 'shot',
    windup: 0.95,
    recovery: 1.09,
    reach: 12,
    power: 1.15,
    halfAngle: 0.17,
    tracking: 0.66,
    velocity: 8,
    burn: 2,
  },
  sigil: {
    label: 'Brand of ruin',
    shape: 'mark',
    windup: 1.5,
    recovery: 0.92,
    reach: 2.85,
    power: 1.23,
    halfAngle: Math.PI,
    tracking: 0,
    unblockable: true,
  },
  swing: {
    label: 'Sunbreaker',
    shape: 'arc',
    windup: 0.86,
    recovery: 0.83,
    reach: 3.65,
    power: 1.03,
    halfAngle: 1.48,
    tracking: 0.68,
  },
  radiant: {
    label: 'Daybreak',
    shape: 'nova',
    windup: 1.5,
    recovery: 1.34,
    reach: 5.4,
    power: 1.37,
    halfAngle: Math.PI,
    tracking: 0,
    unblockable: true,
  },
  joust: {
    label: 'Gilded lance',
    shape: 'charge',
    windup: 0.95,
    recovery: 1.23,
    reach: 8,
    power: 1.17,
    halfAngle: 0.51,
    tracking: 0.61,
    stagger: 0.4,
  },
  shards: {
    label: 'Shard volley',
    shape: 'shot',
    windup: 1.1,
    recovery: 1,
    reach: 15,
    power: 0.84,
    halfAngle: 0.55,
    tracking: 0.72,
    velocity: 9.4,
    projectiles: 5,
    spread: 0.23,
    slow: 1.6,
  },
  glacier: {
    label: 'Frozen grave',
    shape: 'mark',
    windup: 1.55,
    recovery: 0.9,
    reach: 3.72,
    power: 1.14,
    halfAngle: Math.PI,
    tracking: 0,
    unblockable: true,
    slow: 2.3,
  },
  blizzard: {
    label: 'Winter crown',
    shape: 'nova',
    windup: 1.45,
    recovery: 1.13,
    reach: 5.2,
    power: 1.24,
    halfAngle: Math.PI,
    tracking: 0,
    slow: 2.8,
    unblockable: true,
  },
  lance: {
    label: 'Frost spear',
    shape: 'shot',
    windup: 0.69,
    recovery: 0.6,
    reach: 16,
    power: 1.04,
    halfAngle: 0.09,
    tracking: 0.6,
    velocity: 13,
    slow: 1,
  },
  scourge: {
    label: 'Royal scythe',
    shape: 'arc',
    windup: 0.76,
    recovery: 0.65,
    reach: 4.15,
    power: 1.12,
    halfAngle: 1.75,
    tracking: 0.69,
  },
  inferno: {
    label: 'Funeral pyre',
    shape: 'mark',
    windup: 1.38,
    recovery: 0.78,
    reach: 3.35,
    power: 1.13,
    halfAngle: Math.PI,
    tracking: 0,
    unblockable: true,
    burn: 3,
  },
  tempest: {
    label: 'Crown of embers',
    shape: 'shot',
    windup: 1.18,
    recovery: 1.1,
    reach: 16,
    power: 0.89,
    halfAngle: 1.4,
    tracking: 0.64,
    velocity: 8.6,
    projectiles: 9,
    spread: 0.31,
    burn: 1.5,
  },
  decree: {
    label: 'Final decree',
    shape: 'nova',
    windup: 1.74,
    recovery: 1.52,
    reach: 6.4,
    power: 1.57,
    halfAngle: Math.PI,
    tracking: 0,
    unblockable: true,
    burn: 2,
  },
} satisfies Record<string, Strike>;
export type Move = keyof typeof moves;
export function strike(move: Move): Strike {
  return moves[move];
}

export interface Nature {
  hp: number;
  damage: number;
  sight: number;
  pace: number;
  poise: number;
  keepAway: number;
  radius: number;
  boss: boolean;
  cycle: Move[];
  rage?: Move[];
  far: Move[];
}
export const species: Record<Mob, Nature> = {
  husk: {
    hp: 49,
    damage: 15,
    sight: 7.4,
    pace: 2.15,
    poise: 2,
    keepAway: 0,
    radius: 0.41,
    boss: false,
    cycle: ['slash', 'stab', 'slash'],
    far: [],
  },
  archer: {
    hp: 39,
    damage: 14,
    sight: 10.5,
    pace: 2.4,
    poise: 1,
    keepAway: 5.6,
    radius: 0.4,
    boss: false,
    cycle: ['stab'],
    far: ['arrow', 'arrow', 'rain'],
  },
  hound: {
    hp: 41,
    damage: 12,
    sight: 8.5,
    pace: 3.6,
    poise: 1,
    keepAway: 0,
    radius: 0.44,
    boss: false,
    cycle: ['bite', 'bite', 'pounce'],
    far: ['pounce'],
  },
  mage: {
    hp: 57,
    damage: 15,
    sight: 10.8,
    pace: 2.05,
    poise: 2,
    keepAway: 4.3,
    radius: 0.45,
    boss: false,
    cycle: ['sigil', 'flare'],
    far: ['flare', 'sigil', 'flare'],
  },
  knight: {
    hp: 93,
    damage: 18,
    sight: 8.3,
    pace: 2.24,
    poise: 4,
    keepAway: 0,
    radius: 0.54,
    boss: false,
    cycle: ['slash', 'cleave', 'stab', 'bash'],
    far: ['bash'],
  },
  warden: {
    hp: 390,
    damage: 21,
    sight: 10.7,
    pace: 2.5,
    poise: 8,
    keepAway: 0,
    radius: 0.8,
    boss: true,
    cycle: ['swing', 'swing', 'radiant', 'joust'],
    far: ['joust'],
    rage: ['radiant', 'swing', 'joust', 'swing', 'swing'],
  },
  oracle: {
    hp: 365,
    damage: 19,
    sight: 13.5,
    pace: 2.6,
    poise: 6,
    keepAway: 4.5,
    radius: 0.7,
    boss: true,
    cycle: ['blizzard', 'swing', 'glacier'],
    far: ['shards', 'lance', 'glacier'],
    rage: ['glacier', 'shards', 'blizzard', 'lance'],
  },
  king: {
    hp: 426,
    damage: 20,
    sight: 13,
    pace: 2.8,
    poise: 10,
    keepAway: 0,
    radius: 0.92,
    boss: true,
    cycle: ['scourge', 'inferno', 'scourge', 'decree'],
    far: ['tempest', 'joust', 'inferno'],
    rage: ['decree', 'scourge', 'scourge', 'tempest', 'inferno', 'joust'],
  },
};
export function selectStrike(
  kind: Mob,
  sequence: number,
  range: number,
  enraged: boolean,
): Move | null {
  const n = species[kind];
  const cycle = enraged && n.rage ? n.rage : n.cycle;
  const move = cycle[sequence % cycle.length];
  if (
    range < 3.1 &&
    (range < strike(move).reach - 0.14 || strike(move).shape === 'mark')
  )
    return move;
  if (n.far.length) {
    const far = n.far[sequence % n.far.length],
      spec = strike(far);
    if (range < (spec.shape === 'mark' ? 12 : spec.reach - 0.14)) return far;
  }
  if (range < strike(move).reach - 0.14) return move;
  return null;
}
export function scale(stage: Stage, cycle: number) {
  return {
    health: [1, 1.39, 1.84][stage] * (1 + cycle * 0.62),
    damage: [1, 1.43, 1.92][stage] * (1 + cycle * 0.4),
  };
}
