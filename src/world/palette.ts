import { SealTransition } from './awakening';
import { MeshBasicMaterial, MeshLambertMaterial, Group, DoubleSide } from 'three';
import type { Circle, Stage, Point } from '../contracts';
import { Dice, stoneMaterial } from './stone';

const palettes = [
  {
    sun: 0xffdf9b,
    zenith: 0x538999,
    horizon: 0xffd892,
    fog: 0x91b2af,
    bounce: 0xad876c,
    sky: 0xb2ddff,
    paving: 0xada283,
    earth: 0x584a31,
    granite: 0x82796b,
    worn: 0x534433,
    trim: 0xd7a44e,
    brass: 0xb5803a,
    iron: 0x37353a,
    oak: 0x584133,
    foliage: [0xfba624, 0xffc455, 0xffe28b, 0xc75211, 0xe87d14],
    shrubs: [0x456332, 0x768338, 0xa3a544, 0xbd9b30],
    cloth: 0x8e1f26,
    stitch: 0xf5bb5a,
    fire: 0xff9231,
    core: 0xfff6b2,
    crest: 0xffdc74,
    mist: 0xfff6d9,
    peaks: 0x43595a,
    grain: 0xf7bc55,
    high: 0xd9ded1,
    river: 0x437f78,
    shallow: 0x81a993,
    ambient: 1.5,
    key: 2.68,
    density: 0.024,
    seed: 618203,
  },
  {
    sun: 0xb6e3ff,
    zenith: 0x0b143b,
    horizon: 0x89e1ea,
    fog: 0x677faa,
    bounce: 0x696f84,
    sky: 0xb1c8ff,
    paving: 0x9fbad3,
    earth: 0x708eaf,
    granite: 0x61759a,
    worn: 0x485476,
    trim: 0xadbfd2,
    brass: 0x7b8fb8,
    iron: 0x263250,
    oak: 0x3e394b,
    foliage: [0xe7f2ff, 0xc6e1ee, 0x9cb7dc, 0x72a3bd, 0x516f8e],
    shrubs: [0x51699a, 0x6294b1, 0x96bece, 0xd6e7eb],
    cloth: 0x36326f,
    stitch: 0x8ceafb,
    fire: 0x33d8ff,
    core: 0xeffaff,
    crest: 0x84fff7,
    mist: 0xc4edff,
    peaks: 0x212d47,
    grain: 0xeffbff,
    high: 0xeaffff,
    river: 0x205486,
    shallow: 0x65cbf1,
    ambient: 1.44,
    key: 1.93,
    density: 0.027,
    seed: 851063,
  },
  {
    sun: 0xff7836,
    zenith: 0x211328,
    horizon: 0xff8437,
    fog: 0xa05247,
    bounce: 0xdc674d,
    sky: 0xac99c6,
    paving: 0x7b6367,
    earth: 0x403437,
    granite: 0x493942,
    worn: 0x33282f,
    trim: 0xd99559,
    brass: 0x8c5131,
    iron: 0x241c25,
    oak: 0x372932,
    foliage: [0xc6471b, 0xad261b, 0xff7721, 0x823332, 0x4d2133],
    shrubs: [0x6c4440, 0x964c3c, 0xae4930, 0xd35d2b],
    cloth: 0x260e1e,
    stitch: 0xe46430,
    fire: 0xff5109,
    core: 0xffdf8a,
    crest: 0xff9950,
    mist: 0xffb679,
    peaks: 0x3c2331,
    grain: 0xff8a38,
    high: 0x9a6661,
    river: 0xf94900,
    shallow: 0xffb428,
    ambient: 1.44,
    key: 2.2,
    density: 0.029,
    seed: 667289,
  },
];
export type Palette = (typeof palettes)[number];
export type Tick = (time: number, delta: number, player: Point) => void;
export class Site {
  readonly seal = new SealTransition();
  readonly root = new Group();
  readonly p: Palette;
  readonly stone = stoneMaterial();
  readonly lit = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  readonly bright = new MeshBasicMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  readonly obstacles: Circle[] = [];
  readonly effects: Tick[] = [];
  constructor(readonly stage: Stage) {
    this.root.name = 'Scenery';
    this.p = palettes[stage];
  }
  seed(offset: number) {
    return new Dice(this.p.seed + offset);
  }
  collide(x: number, z: number, radius: number) {
    this.obstacles.push({ x, z, radius });
  }
}
