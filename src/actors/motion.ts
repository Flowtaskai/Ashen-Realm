import { Bone, Euler, Quaternion, Vector3 } from 'three';
import type { Pose } from '../contracts';
import type { Kind, Rig } from './rig';
import {
  crossCut,
  deflect,
  glyphCast,
  returnCut,
  sundering,
  thrust,
  type Channel,
  type Clip,
  type Frame,
} from './clips';
import { collapse, drawBow, stagger, tumble } from './reactions';

import { daybreak, gildedLance, royalScythe, winterCrown } from './royal';

const radians = Math.PI / 180;
const up = new Vector3(0, 1, 0);
const orientation = new Quaternion();
const basis = new Quaternion();
const twist = new Quaternion();
const axes = new Euler();

function ease(a: number, b: number, t: number) {
  const q = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return q * q * (3 - 2 * q);
}

function select(kind: Kind, p: Pose): Clip | null {
  switch (p.motion) {
    case 'death':
      return collapse;
    case 'hurt':
      return stagger;
    case 'dodge':
      return tumble;
    case 'guard':
      return deflect;
    case 'attack':
    case 'heavy':
    case 'cast':
      if (kind === 'archer') return p.motion === 'cast' ? drawBow : thrust;
      if (kind === 'warden') {
        if (p.motion === 'cast') return daybreak;
        if (p.motion === 'heavy') return gildedLance;
        return p.combo === 1 ? crossCut : returnCut;
      }
      if (kind === 'oracle' && p.motion === 'cast') return winterCrown;
      if (kind === 'king' && p.motion === 'heavy') return royalScythe;
      if (kind === 'mage' || kind === 'oracle' || p.motion === 'cast')
        return glyphCast;
      if (p.motion === 'heavy') return sundering;
      if (p.combo === 1) return returnCut;
      if (p.combo === 2) return thrust;
      return crossCut;
    default:
      return null;
  }
}

/** Time-continuous interpolation with restrained tangents near the impact. */
class Sample {
  private start: Frame = { at: 0 };
  private end: Frame = { at: 1 };
  private before: Frame = this.start;
  private after: Frame = this.end;
  private t = 0;

  from(clip: Clip | null, phase: number) {
    if (!clip) {
      this.start = this.end = this.before = this.after = empty;
      this.t = 0;
      return;
    }
    let i = 1;
    while (i < clip.length - 1 && phase > clip[i].at) i++;
    this.start = clip[i - 1];
    this.end = clip[i];
    this.before = clip[Math.max(0, i - 2)];
    this.after = clip[Math.min(clip.length - 1, i + 1)];
    this.t = (phase - this.start.at) / (this.end.at - this.start.at);
  }

  get(field: Channel, rest = 0) {
    const a = this.start[field] ?? rest;
    const b = this.end[field] ?? rest;
    const c = this.before[field] ?? rest;
    const d = this.after[field] ?? rest;
    const t = this.t;
    const t2 = t * t;
    const t3 = t2 * t;
    const duration = this.end.at - this.start.at;
    const lead =
      (b - a) * (a - c) > 0
        ? ((b - c) * duration) / (this.end.at - this.before.at)
        : 0;
    const tail =
      (b - a) * (d - b) > 0
        ? ((d - a) * duration) / (this.after.at - this.start.at)
        : 0;
    return (
      (2 * t3 - 3 * t2 + 1) * a +
      (t3 - 2 * t2 + t) * lead +
      (3 * t2 - 2 * t3) * b +
      (t3 - t2) * tail
    );
  }
}
const empty = { at: 0 };

function aim(grip: Bone, pitch: number, yaw: number, roll: number, spin = 0) {
  orientation.setFromEuler(
    axes.set(pitch * radians, yaw * radians, roll * radians, 'YXZ'),
  );
  if (spin) orientation.multiply(twist.setFromAxisAngle(up, spin * radians));
  basis.identity();
  let joint = grip.parent;
  while (joint instanceof Bone) {
    basis.premultiply(joint.quaternion);
    joint = joint.parent;
  }
  grip.quaternion.copy(basis.invert().multiply(orientation));
}

export function fighterMotion(r: Rig, kind: Kind) {
  const caster = kind === 'mage' || kind === 'oracle';
  const bow = kind === 'archer';
  const heavy = kind === 'warden' || kind === 'king' || kind === 'knight';
  const husk = kind === 'husk';
  const oracle = kind === 'oracle';
  const keys = new Sample();
  const stride = heavy ? 1.67 : caster ? 1.87 : 1.43;
  let time = 0;
  let phase = 0;
  let speed = 0;

  return (p: Pose) => {
    const { time: now } = p;
    const dt = Math.min(0.1, Math.max(0, now - time));
    time = now;
    const moving = p.motion === 'run' || p.motion === 'guard';
    const target = moving ? Math.min(1.26, Math.abs(p.speed) / 4.25) : 0;
    speed += (target - speed) * (1 - Math.exp(-dt * 18));
    phase = (phase + (dt * (4.6 + speed * 8.2)) / stride) % (2 * Math.PI);
    const progress = Math.min(1, Math.max(0, p.progress));
    const dead = p.motion === 'death' ? progress : 0;
    const rolling = p.motion === 'dodge' ? progress : 0;
    const guard = p.motion === 'guard';
    const clip = select(kind, p);
    keys.from(clip, guard && !progress ? 1 : progress);

    const wind = Math.sin(now * 1.83);
    const breath = Math.sin(now * (heavy ? 1.83 : 2.65)) * (dead ? 0 : 1);
    const walk = guard ? speed * 0.85 : speed;
    const swing = Math.sin(phase) * walk;
    const lift = Math.cos(phase * 2) * walk;
    const transfer = guard ? 0 : swing * 23;
    const fall = ease(0.32, 0.89, dead);
    const roll = ease(0.08, 0.87, rolling);
    const tuck = rolling ? Math.sin(Math.PI * rolling) : 0;
    const float = oracle ? (1 - fall) * (0.128 + 0.052 * Math.cos(now * 2.3)) : 0;
    const shift = keys.get('shift');
    const drop = keys.get('drop');
    const advance = keys.get('advance');
    const turn = keys.get('turn', -5 + swing * 8);
    const bend = keys.get('bend', (husk ? -17 : -4) - 8 * walk + breath * 1.5);
    const tilt = keys.get('tilt', -1 + Math.sin(phase) * walk * 3);
    const stepping = keys.get('step', 3);
    const crouch = keys.get('crouch', 4 + walk * 5);
    // Raise the pelvis over the shoulder during a roll and over the planted
    // heel during a fall. Mantle joints tuck away from the ground below.
    const vault =
      0.513 * ease(0.198, 0.344, rolling) * (1 - ease(0.41, 0.532, rolling));
    const recover =
      0.054 * ease(0.72, 0.82, rolling) * (1 - ease(0.88, 0.985, rolling));
    const heelPivot =
      0.274 * ease(0.365, 0.559, dead) * (1 - ease(0.613, 0.833, dead));
    r.root.position.set(
      shift * 0.01 + swing * 0.025,
      0.947 +
        vault +
        recover +
        heelPivot +
        ease(0.742, 0.85, dead) * 0.085 -
        drop * 0.01 +
        float +
        breath * 0.004 -
        0.055 * walk +
        0.046 * lift,
      -advance * 0.01,
    );
    r.root.rotation.set(
      fall * Math.PI * 0.501 - roll * Math.PI * 2,
      (turn * 0.19 - swing * 5) * radians,
      (tilt * 0.15 + walk * Math.cos(phase) * 2) * radians,
      'YXZ',
    );
    r.chest.rotation.set(
      bend * radians,
      turn * 0.81 * radians,
      tilt * 0.84 * radians,
      'YXZ',
    );
    r.chest.position.y = 0.105 + breath * 0.008;
    r.head.rotation.set(
      keys.get('gaze', -bend * 0.81 + breath * 1.38) * radians,
      keys.get('glance', -turn * 0.79 + Math.sin(now * 0.72) * 4) * radians,
      (-tilt * 0.62 + wind * 1.8) * radians,
      'YXZ',
    );
    r.halo.rotation.z = now * (oracle ? -0.38 : 0.241);
    r.halo.position.y = 0.54 + 0.014 * Math.sin(now * 2.3);
    r.crown.rotation.set(
      -0.14 * walk + 0.041 * Math.sin(now * 4.83) + lift * 0.09,
      0.07 * Math.sin(now * 3.3),
      0.106 * Math.sin(now * 4.1) + swing * 0.15,
    );
    r.right.upper.rotation.set(
      keys.get('right', (caster ? 11 : -4) + transfer + breath * 1.25) * radians,
      keys.get('reach', caster ? -19 : -12) * radians,
      keys.get('flare', heavy ? 21 : 16) * radians,
      'YXZ',
    );
    r.right.lower.rotation.set(
      keys.get('elbow', (caster ? 57 : 38) + walk * 11) * radians,
      0.062,
      -0.051,
    );
    r.right.hand.rotation.x = 0.053 - 0.123 * walk;
    r.left.upper.rotation.set(
      keys.get('left', (bow ? 21 : 7) - transfer) * radians,
      keys.get('draw', bow ? 21 : 15) * radians,
      keys.get('spread', caster ? -31 : -17) * radians,
      'YXZ',
    );
    r.left.lower.rotation.set(
      keys.get('brace', (bow ? 39 : 32) + walk * 14) * radians,
      -0.069,
      0.037,
    );
    r.left.hand.rotation.set(0.05, -0.013, 0);

    for (const leg of r.legs) {
      const side = leg.side;
      const t = phase + (side === 1 ? Math.PI : 0);
      const drive = Math.sin(t);
      const heel = Math.max(0, Math.cos(t)) * walk;
      const spring = heel * (0.54 + 0.32 * walk);
      const lead = stepping * side;
      const knee = -(crouch * 1.62 + 8) * radians - spring;
      const hip =
        drive * walk * 0.54 +
        (lead + crouch * 0.88 + 8) * radians +
        spring * 0.42 +
        tuck * 0.64 +
        fall * 0.13;
      const ankle = -hip - knee - 0.098 - heel * 0.31 + float * 2.1;
      leg.upper.rotation.set(
        hip,
        side * -0.09,
        side * (0.061 + 0.052 * tuck) - shift * 0.007,
        'YXZ',
      );
      leg.lower.rotation.set(knee, 0, 0);
      leg.foot.rotation.set(ankle, -side * 0.09, 0);
    }

    const drag = keys.get('drag', walk * 0.56) + tuck * 0.15;
    const fold = ease(0.451, 0.574, rolling) * (1 - ease(0.683, 0.808, rolling));
    for (let i = 0; i < r.cape.length; i++) {
      const k = i / (r.cape.length - 1);
      const wave = Math.sin(now * 3.56 - i * 0.82);
      const flutter = Math.sin(now * 6.21 - i * 1.17);
      const gust = wave * 0.041 + flutter * 0.017;
      const pitch =
        i === 0
          ? -bend * radians - drag * 0.82 - 0.12 - 0.12 * tuck
          : drag * (0.038 - 0.086 * k) + gust + 0.013 * lift;
      r.cape[i].rotation.set(
        pitch * (1 - fall) + (i === 0 ? fall * 0.324 + fold * 0.42 : 0),

        0.026 * wave + 0.021 * wind + turn * radians * 0.025,
        0.042 * wave +
          0.016 * flutter +
          walk * 0.036 * Math.sin(phase - i * 0.37) -
          0.019,
      );
    }

    if (clip === winterCrown) {
      aim(
        r.primary,
        keys.get('blade', -9),
        keys.get('sweep', -12),
        keys.get('spin', -7),
      );
      const summon = Math.sin(progress * Math.PI);
      r.halo.rotation.z -= summon * 1.65;
      r.halo.scale.setScalar(1 + 0.281 * summon);
    } else if (caster) {
      r.halo.scale.setScalar(1);
      const casting = clip === glyphCast;
      const charge = casting ? Math.sin(progress * Math.PI) : 0;
      const burst = casting ? Math.exp(-Math.pow((progress - 0.58) * 9, 2)) : 0;
      aim(
        r.primary,
        -9 + breath * 1.6 + charge * 29 - burst * 86 + fall * 94,
        -12 - 11 * charge,
        -7 - 8 * charge + fall * 46,
      );
    } else if (bow) {
      const aiming =
        clip === drawBow || clip === thrust ? Math.sin(progress * Math.PI) : 0;
      aim(r.primary, (-57 + walk * 13) * (1 - aiming), -12 * (1 - aiming), 0);
    } else {
      aim(
        r.primary,
        keys.get(
          'blade',
          (kind === 'warden' ? -101 : -112) +
            walk * 24 +
            breath * 2.2 +
            transfer * 0.31,
        ),
        keys.get('sweep', -54 - walk * 13 + swing * 11),
        0,
        keys.get('spin', -48 + transfer * 0.3),
      );
    }
    aim(
      r.secondary,
      keys.get('shield', bow ? 7 : 3 + 5 * swing),
      keys.get('facing', bow ? 26 : 69 + 8 * swing),
      keys.get('cant', bow ? 39 : -17 - swing * 6),
    );
  };
}
