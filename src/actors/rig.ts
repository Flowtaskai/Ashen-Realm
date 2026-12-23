import type { Bone } from 'three';
import type { Mob, Stage } from '../contracts';
import {
  amber,
  blue,
  brass,
  bronze,
  dye,
  gilt,
  iron,
  pearl,
  ruby,
  shade,
  silver,
  soot,
  velvet,
  type Forge,
  type Surface,
} from './forge';

export type Kind = Mob | 'hero';
export interface Livery {
  plate: Surface;
  ridge: Surface;
  edge: Surface;
  trim: Surface;
  high: Surface;
  cloth: Surface;
  lining: Surface;
  glow: Surface;
  eye: Surface;
  sword: Surface;
  rune: Surface;
  rank: number;
  weapon: number;
}

export function livery(kind: Kind, stage: Stage, weapon = 0, armor = 0): Livery {
  const steel = [
    iron,
    dye(0x4e5366, 0.61, 0.38),
    dye(0x346187, 0.57, 0.28),
    dye(0x332837, 0.57, 0.25),
  ];
  const capes = [velvet, dye(0x991735), dye(0x165278), dye(0x741432)];
  const blades = [
    silver,
    dye(0xffdea0, 0.62, 0.28),
    dye(0x94eaff, 0.52, 0.25),
    dye(0xe39379, 0.58, 0.29),
  ];
  const gem = [pearl, amber, blue, ruby];
  const colors = {
    hero: [steel[armor], armor === 2 ? silver : brass, capes[armor], gem[weapon]],
    warden: [dye(0x9e682e, 0.64, 0.34), gilt, dye(0x22384a), amber],
    oracle: [dye(0x578aa4, 0.41, 0.28), silver, dye(0x24427e), blue],
    king: [
      dye(0x39242c, 0.61, 0.32),
      dye(0xe8883b, 0.53, 0.32),
      dye(0x7a1012),
      ruby,
    ],
    knight: [shade(steel[stage], 0.6), bronze, dye(0x4c2631), ruby],
    mage: [
      iron,
      dye(0xbfa3db, 0.46, 0.42),
      dye(0x492160),
      dye(0xe697ff, 0, 0.3, 2),
    ],
    husk: [dye(0x665248, 0.37, 0.6), bronze, dye(0x60312b), ruby],
    archer: [
      dye(0x334340, 0.3, 0.56),
      brass,
      dye(0x294439),
      dye(0xc4ff52, 0, 0.4, 1.7),
    ],
    hound: [soot, bronze, dye(0x742512), ruby],
  };
  const [plate, trim, cloth, glow] = colors[kind];
  const warrior = kind === 'hero';
  const eye = warrior ? amber : glow;
  return {
    plate,
    ridge: shade(plate, 1.77),
    edge: shade(plate, 2.85),
    trim,
    high: shade(trim, 1.58),
    cloth,
    lining: shade(cloth, 0.41),
    glow,
    eye,
    sword: warrior ? blades[weapon] : shade(plate, 2.23),
    rune: warrior ? gem[weapon] : glow,
    rank: warrior ? armor : kind === 'husk' ? 0 : kind === 'knight' ? 1 : 3,
    weapon: warrior ? weapon : 2,
  };
}

export const sides = [-1, 1] as const;
export type Side = (typeof sides)[number];
export interface Arm {
  upper: Bone;
  lower: Bone;
  hand: Bone;
  side: Side;
}
export interface Leg {
  upper: Bone;
  lower: Bone;
  foot: Bone;
  side: Side;
}
export interface Rig {
  root: Bone;
  chest: Bone;
  head: Bone;
  primary: Bone;
  secondary: Bone;
  right: Arm;
  left: Arm;
  legs: Leg[];
  cape: Bone[];
  crown: Bone;
  halo: Bone;
}

export function knightRig(f: Forge): Rig {
  const root = f.base;
  const chest = f.joint(root, 'chest', [0, 0.105, 0]);
  const head = f.joint(chest, 'neck', [0, 0.535, 0]);
  const crown = f.joint(head, 'crest', [0, 0.289, 0.01]);
  const halo = f.joint(chest, 'sigil', [0, 0.54, 0.24]);
  const arm = (side: Side): Arm => {
    const label = side === 1 ? 'right' : 'left';
    const upper = f.joint(chest, label + ' arm', [0.259 * side, 0.42, 0]);
    const lower = f.joint(upper, label + ' elbow', [0, -0.318, 0]);
    const hand = f.joint(lower, label + ' wrist', [0, -0.288, 0]);
    return { upper, lower, hand, side };
  };
  const legs = sides.map((side) => {
    const label = side === 1 ? 'right' : 'left';
    const upper = f.joint(root, label + ' hip', [0.127 * side, -0.018, 0]);
    const lower = f.joint(upper, label + ' knee', [0, -0.422, 0]);
    const foot = f.joint(lower, label + ' ankle', [0, -0.399, 0]);
    return { upper, lower, foot, side };
  });
  const cape = [f.joint(chest, 'mantle', [0, 0.476, 0.146])];
  for (let i = 1; i <= 6; i++) {
    cape.push(f.joint(cape[i - 1], 'cloak ' + i, [0, -0.174, 0.036]));
  }
  const right = arm(1);
  const left = arm(-1);
  return {
    primary: f.joint(right.hand, 'main grip', [0, -0.077, 0]),
    secondary: f.joint(left.hand, 'off hand', [0, -0.077, 0]),
    root,
    chest,
    head,
    crown,
    halo,
    right,
    left,
    legs,
    cape,
  };
}
