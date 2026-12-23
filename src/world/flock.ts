import {
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
} from 'three';
import type { Point } from '../contracts';
import type { Site } from './palette';
import { point, tau, tint, type V } from './stone';

interface Nest extends Point {
  size: number;
  depth: number;
  scattering: number;
}
interface FlightPath {
  origin: V;
  lift: V;
  approach: V;
  destination: V;
  duration: number;
}
interface Bird {
  phase: number;
  delay: number;
  span: number;
  flaps: number;
  wing: Color;
  breast: Color;
  path: FlightPath;
}
interface Family {
  nest: Nest;
  flight: Bird[];
  time: number;
}

const roosts: Nest[] = [
  { x: -4.91, z: 6.37, size: 4, depth: 1.19, scattering: 0.77 },
  { x: 8.91, z: 0.78, size: 3, depth: 1.12, scattering: 0.74 },
  { x: -10.5, z: -12.82, size: 5, depth: 1.75, scattering: 0.91 },
  { x: 5.3, z: -12.11, size: 3, depth: 1.46, scattering: 0.96 },
];

function hatch(site: Site, nest: Nest, id: number): Family {
  const rng = site.seed(487 + id);
  const side = Math.sign(nest.x);
  const flight: Bird[] = [];
  const shade = [0x302827, 0x242844, 0x231824][site.stage];
  const plumage = [0x887159, 0xb0d3e8, 0x85372a][site.stage];
  for (let i = 0; i < nest.size; i++) {
    const u = i / (nest.size - 1);
    const y = site.stage === 0 ? 0.148 : 0.137;
    const origin = point(
      nest.x + (u - 0.5) * nest.depth,
      y,
      nest.z + rng.range(-0.61, 0.59),
    );
    const lift = point(
      origin.x + side * rng.range(0.72, 1.97),
      rng.range(2.1, 3.84),
      origin.z - rng.range(1.78, 3.21),
    );
    const approach = point(
      side * rng.range(8.95, 16.42),
      rng.range(5.37, 8.67),
      nest.z - rng.range(6.16, 9.25),
    );
    const destination = point(
      side * rng.range(17.38, 23.67),
      rng.range(12.17, 18.6),
      nest.z - rng.range(12.43, 18.82),
    );
    flight.push({
      phase: rng.angle(),
      delay: rng.range(0.02, 0.38) * nest.scattering,
      span: rng.range(0.264, 0.38),
      flaps: rng.range(4.62, 6.53),
      wing: tint(shade, rng.range(0.84, 1.31)),
      breast: tint(plumage, rng.range(0.62, 1.16)),
      path: {
        origin,
        lift,
        approach,
        destination,
        duration: rng.range(3.63, 5.51),
      },
    });
  }
  return { nest, flight, time: -1 };
}

export function curvePoint(path: FlightPath, t: number, target: V) {
  const u = 1 - t;
  target.copy(path.origin).multiplyScalar(u * u * u);
  target.addScaledVector(path.lift, 3 * u * u * t);
  target.addScaledVector(path.approach, 3 * u * t * t);
  target.addScaledVector(path.destination, t * t * t);
  return target;
}

export function curveTangent(path: FlightPath, t: number, target: V) {
  const u = 1 - t;
  target.copy(path.origin).multiplyScalar(-u * u);
  target.addScaledVector(path.lift, u * u - 2 * u * t);
  target.addScaledVector(path.approach, 2 * u * t - t * t);
  target.addScaledVector(path.destination, t * t);
  return target.normalize();
}

class WingRig {
  readonly pivot = point();
  readonly heading = point();
  readonly sideways = point();
  readonly normal = point();
  readonly beak = point();
  readonly chest = point();
  readonly rump = point();
  readonly pinion = point();
  readonly point = point();
  readonly shoulder = point();
  readonly tail = point();
  readonly brow = point();
  readonly bill = point();
  readonly axis = point(0, 1, 0);
  private scale = 1;
  private stretch = 1;
  private beat = 0;
  private bend = 0;
  private hidden = false;

  pose(bird: Bird, clock: number, time: number) {
    const { path, phase, flaps, delay, span } = bird;
    const duration = path.duration;
    const age = Math.max(0, time - delay);
    const ratio = Math.min(1, age / duration);
    this.hidden = ratio >= 1;
    const lift = Math.min(1, age / 0.234);
    const bob = 0.069 * Math.sin(clock * 4.11 + phase);
    this.scale = span * (1 - Math.max(0, ratio - 0.77) / 0.23);
    curvePoint(path, ratio, this.pivot);
    curveTangent(path, ratio, this.heading);
    this.heading.y *= lift;
    this.heading.normalize();
    this.sideways.crossVectors(this.heading, this.axis).normalize();
    this.normal.crossVectors(this.sideways, this.heading).normalize();
    const angle = phase + tau * flaps * age;
    const flutter = (0.638 + 0.16 * Math.sin(phase + age * 4.84)) * lift;
    this.beat = Math.cos(angle) * flutter;
    this.bend = Math.cos(angle - 0.86) * flutter;
    this.stretch = 0.202 + lift * 0.798;
    this.pivot.y += lift * 0.037 * Math.sin(angle - 0.62);
    this.vertex(this.beak, 0, 0.36, 0.151 + bob);
    this.vertex(this.brow, 0, 0.186, 0.254 + bob);
    this.vertex(this.bill, 0, 0.51, 0.111 + bob);
    this.vertex(this.chest, 0, 0.116, -0.046);
    this.vertex(this.rump, 0, -0.373, 0.069);
  }

  get visible() {
    return !this.hidden;
  }

  private vertex(target: V, u: number, v: number, h: number) {
    target.copy(this.pivot);
    target.addScaledVector(this.sideways, u * this.scale);
    target.addScaledVector(this.heading, v * this.scale);
    target.addScaledVector(this.normal, h * this.scale);
  }

  extend(side: number) {
    const reach = this.stretch;
    const tucked = 1 - reach;
    const pinionSpan = 0.42 * reach * Math.cos(this.beat);
    const wingSpan = pinionSpan + 0.53 * reach * Math.cos(this.bend);
    const height = 0.441 * Math.sin(this.beat);
    this.vertex(this.shoulder, side * 0.126, 0.128, 0.098);
    this.vertex(
      this.pinion,
      side * (pinionSpan + tucked * 0.15),
      0.22 - tucked * 0.41,
      0.098 + height,
    );
    this.vertex(
      this.point,
      side * (wingSpan + tucked * 0.13),
      -0.229 - tucked * 0.41,
      0.098 + height + 0.48 * Math.sin(this.bend),
    );
    this.vertex(this.tail, side * 0.179, -0.733, 0.161);
  }
}

const facesPerBird = 14;
class FlightMesh {
  private cursor = 0;
  private positions: Float32BufferAttribute;
  private colors: Float32BufferAttribute;
  private geometry = new BufferGeometry();
  private rig = new WingRig();
  private gold = new Color(0xf2ba68);
  private flock: Mesh;
  constructor(site: Site, count: number) {
    const elements = count * facesPerBird * 3;
    this.positions = new Float32BufferAttribute(
      new Float32Array(elements * 3),
      3,
    );
    this.colors = new Float32BufferAttribute(new Float32Array(elements * 3), 3);
    this.positions.setUsage(DynamicDrawUsage);
    this.colors.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute('position', this.positions);
    this.geometry.setAttribute('color', this.colors);
    this.flock = new Mesh(this.geometry, site.bright);
    this.flock.name = 'Scattered birds';
    this.flock.frustumCulled = false;
    this.flock.visible = false;
    site.root.add(this.flock);
  }
  private vertex(v: V, color: Color) {
    const i = this.cursor++;
    this.positions.setXYZ(i, v.x, v.y, v.z);
    this.colors.setXYZ(i, color.r, color.g, color.b);
  }
  private triangle(a: V, b: V, c: V, color: Color) {
    this.vertex(a, color);
    this.vertex(b, color);
    this.vertex(c, color);
  }
  draw(bird: Bird, clock: number, time: number) {
    const r = this.rig;
    r.pose(bird, clock, time);
    if (!r.visible) return;
    const { breast, wing } = bird;
    for (const side of [-1, 1]) {
      r.extend(side);
      this.triangle(r.beak, r.brow, r.shoulder, wing);
      this.triangle(r.shoulder, r.chest, r.beak, breast);
      this.triangle(r.shoulder, r.chest, r.rump, breast);
      this.triangle(r.shoulder, r.pinion, r.rump, wing);
      this.triangle(r.pinion, r.rump, r.point, wing);
      this.triangle(r.rump, r.shoulder, r.tail, wing);
      this.triangle(r.bill, r.beak, r.shoulder, this.gold);
    }
  }
  finish() {
    this.flock.visible = this.cursor > 0;
    this.geometry.setDrawRange(0, this.cursor);
    if (this.cursor) {
      this.positions.needsUpdate = true;
      this.colors.needsUpdate = true;
    }
    this.cursor = 0;
  }
}

function awake(nest: Nest, player: Point) {
  const distance = Math.hypot(player.x - nest.x, player.z - nest.z);
  return distance < 3.45;
}

export function wildlife(site: Site) {
  const nests = roosts.map((nest, i) => hatch(site, nest, i));
  const count = nests.reduce((sum, family) => sum + family.flight.length, 0);
  const birds = new FlightMesh(site, count);
  let lastX = 0;
  let lastZ = 17;
  site.effects.push((time, dt, player) => {
    const teleport = Math.hypot(lastX - player.x, lastZ - player.z) > 8;
    lastX = player.x;
    lastZ = player.z;
    for (const family of nests) {
      if (teleport && !site.seal.open) family.time = -1;
      if (family.time < 0) {
        if (awake(family.nest, player) || site.seal.open) {
          family.time = 0;
        }
      } else {
        family.time += dt;
      }
      if (family.time > 6.04) continue;
      for (const bird of family.flight) {
        birds.draw(bird, time, family.time);
      }
    }
    birds.finish();
  });
}
