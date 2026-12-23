import { Color, DoubleSide, MeshPhongMaterial } from 'three';
import type { Site } from './palette';
import type { LightKit } from './embers';
import {
  Batch,
  point,
  radial,
  tau,
  tint,
  along,
  section,
  type V,
  type Dice,
} from './stone';
import { roundel } from './arches';

interface Crystal {
  origin: V;
  height: number;
  radius: number;
  lean: number;
  direction: number;
}

function shard(glass: Batch, rng: Dice, blade: Crystal) {
  const { origin, height, radius, lean, direction } = blade;
  const seat = radial(origin, direction, height * lean * 0.74, height * 0.79);
  const tip = radial(origin, direction, height * lean, height);
  const n = 6;
  const phase = rng.angle();
  const base = Array.from({ length: n }, (_, i) =>
    radial(origin, phase + (tau * i) / n, radius * 0.86),
  );
  const crown = Array.from({ length: n }, (_, i) =>
    radial(seat, phase + (tau * i) / n, radius, rng.range(-0.118, 0.09) * height),
  );
  const low = new Color(0x2d527f);
  const band = new Color(0x77d6ed);
  const high = new Color(0xd9ffff);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const shine = rng.range(0.52, 1.16);
    const shade = tint(low, shine);
    const shoulder = tint(band, shine);
    const gleam = tint(high, shine);
    glass.quad(base[i], base[j], crown[j], crown[i], [
      shade,
      shade,
      shoulder,
      shoulder,
    ]);
    glass.tri(crown[i], crown[j], tip, [shoulder, gleam, high]);
    if (shine < 0.86) continue;
    const from = along(base[i], crown[i], rng.range(0.08, 0.37));
    const to = along(crown[i], tip, 0.36);
    const seam = along(crown[i], crown[j], 0.052);
    glass.tri(from, crown[i], seam, high);
    glass.tri(to, crown[i], seam, high);
  }
}

function pillar(
  site: Site,
  b: Batch,
  frost: Batch,
  veins: Batch,
  side: number,
  z: number,
  rng: Dice,
) {
  const x = side * 6.5;
  const { p } = site;
  const height = z === 8.5 ? 6.63 : z === -2 ? 9.41 : 7.86;
  const center = point(x, 0, z);
  b.post(x, 0, z, 1.13, 1.13, 0.241, p.worn, 6);
  b.post(x, 0.239, z, 1.15, 0.953, 0.347, p.granite, 6);
  b.post(x, 0.574, z, 0.98, 1.01, 0.12, p.trim, 6);
  b.post(x, 0.682, z, 0.83, 0.87, 0.246, p.worn, 6);
  b.post(x, 0.928, z, 0.84, 0.68, 1.21, p.granite, 6);
  b.post(x, 2.138, z, 0.72, 0.92, 0.279, p.trim, 6);
  b.post(x, 2.399, z, 0.96, 0.96, 0.131, p.brass, 6);
  veins.post(x, 2.53, z, 0.91, 0.91, 0.118, p.crest, 6);
  b.post(x, 2.643, z, 0.94, 0.92, 0.171, p.trim, 6);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    const root = radial(center, a, 0.682, 2.781);
    const elbow = radial(center, a, 1.12, 3.87);
    const end = radial(center, a, 1.139, 4.82);
    b.beam(root, elbow, 0.139, 0.108, p.brass, 6, p.trim);
    b.beam(elbow, end, 0.118, 0.023, p.trim, 6, p.high);
    veins.beam(
      radial(elbow, a, 0.079),
      radial(end, a, 0.057, -0.21),
      0.035,
      0.026,
      p.crest,
      5,
    );
    if (i % 2 === 1) continue;
    shard(frost, rng, {
      origin: radial(center, a, 0.66, 0.02),
      radius: 0.194,
      direction: a,
      lean: 0.34,
      height: rng.range(1.35, 2.22),
    });
  }
  shard(frost, rng, {
    origin: point(x, 2.76, z),
    height: height - 2.76,
    radius: 0.69,
    lean: 0.035,
    direction: side * 1.57,
  });
  for (const i of [-1, 1]) {
    shard(frost, rng, {
      origin: point(x + i * 0.29, 2.811, z - 0.26),
      height: rng.range(2.72, 3.9),
      radius: 0.36,
      lean: 0.36,
      direction: i * 1.57,
    });
  }
  const orbital = section(site.root, 'Floating crown');
  orbital.position.set(x, height + 0.82, z);
  const ring = new Batch();
  const span = { x: 0, y: 0, z: 0, width: 0, rise: 0, yaw: 0 };
  roundel(ring, span, 1.17, 0.059, 0.042, p.crest, 24);
  roundel(ring, span, 0.861, 0.028, 0.061, p.high, 24);
  for (let i = 0; i < 6; i++) {
    const theta = (tau * i) / 6;
    const u = Math.cos(theta);
    const v = Math.sin(theta);
    ring.beam(
      point(0.83 * u, 0.83 * v, 0),
      point(1.53 * u, 1.53 * v, 0),
      0.081,
      0,
      p.crest,
      4,
    );
  }
  ring.build(orbital, site.bright, false, false);
  site.effects.push((t) => {
    orbital.rotation.x = 1.21 + 0.254 * Math.sin(t * 0.73 + side);
    orbital.rotation.z = t * 0.32 * side + z;
    orbital.position.y = height + 0.47 + 0.183 * Math.cos(t * 0.92 + z);
  });
  site.collide(x, z, 1.11);
}

function dial(site: Site, lights: LightKit) {
  const { p } = site;
  const center = section(site.root, 'Clock of the Oracle');
  center.position.set(0, 9.63, -30.28);
  const still = new Batch();
  const span = { x: 0, y: 0, z: 0, width: 0, rise: 0, yaw: 0 };
  roundel(still, span, 5.02, 0.344, 0.443, p.granite, 44);
  roundel(still, span, 5.38, 0.071, 0.479, p.trim, 44);
  roundel(still, span, 4.83, 0.213, 0.69, p.brass, 44);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    const u = Math.cos(a);
    const v = Math.sin(a);
    const end = point(u * 5.94, v * 5.94, 0);
    const start = point(u * 4.87, v * 4.87, 0);
    still.beam(start, end, 0.211, 0, p.trim, 5);
  }
  still.build(center, site.lit, false, false);
  const wheel = section(center, 'Stellar dial');
  const moving = new Batch();
  roundel(moving, span, 4.09, 0.071, 0.089, p.crest, 32);
  roundel(moving, span, 2.983, 0.042, 0.056, p.high, 32);
  roundel(moving, span, 0.822, 0.116, 0.161, p.shallow, 16);
  for (let i = 0; i < 6; i++) {
    const theta = (tau * i) / 6;
    const u = Math.cos(theta);
    const v = Math.sin(theta);
    function pin(r: number, d: number) {
      return point(r * u - d * v, r * v + d * u, 0.09);
    }
    moving.beam(pin(0.95, 0), pin(4.65, 0), 0.077, 0.028, p.crest, 5);
    for (const dir of [-1, 1]) {
      moving.beam(pin(1.64, 0), pin(2.31, 0.66 * dir), 0.046, 0.083, p.core, 5);
      moving.beam(pin(3.19, 0), pin(3.71, 0.51 * dir), 0.054, 0.031, p.high, 4);
      moving.beam(
        pin(1.8, dir * 0.68),
        pin(2.88, dir * 0.091),
        0.067,
        0.023,
        p.crest,
        4,
      );
    }
    moving.quad(
      pin(2.57, 0.91),
      pin(2.3, 1.24),
      pin(2.23, 1.83),
      pin(2.57, 1.46),
      p.high,
    );
  }
  moving.build(wheel, site.bright, false, false);
  const flare = lights.aura(center, point(), p.crest, 8.77, 0.73);
  site.effects.push((t) => {
    wheel.rotation.z = t * 0.076;
    const release = site.seal.settled;
    const phase = 1 + release * 0.245;
    wheel.scale.setScalar(phase);
    wheel.position.z = release * 0.73;
    wheel.rotation.x = 0.93 * release;
    center.position.y = 9.63 + release * 2.31;
    center.rotation.y = 0.31 * release;
    flare.material.opacity = 0.59 + 0.129 * Math.cos(t * 1.86);
  });
}

function frozenGate(site: Site, b: Batch, frost: Batch, rng: Dice) {
  const { p } = site;
  const z = -28;
  for (const side of [-1, 1]) {
    const x = side * 4.9;
    b.post(x, 0, z, 1.57, 1.44, 0.35, p.worn, 8);
    b.post(x, 0.35, z, 1.34, 1.09, 0.72, p.granite, 8);
    b.post(x, 0.96, z, 1.27, 1.18, 0.22, p.brass, 8);
    b.post(x, 1.18, z, 1.18, 0.83, 5.51, p.granite, 8);
    b.post(x, 6.63, z, 0.93, 1.21, 0.44, p.paving, 8);
    b.post(x, 7.05, z, 1.21, 1.23, 0.18, p.trim, 8);
    b.post(x, 7.23, z, 1.14, 1.02, 0.29, p.brass, 8);
    shard(frost, rng, {
      origin: point(x, 7.28, z),
      height: 10.1,
      radius: 0.95,
      lean: 0.12,
      direction: side * 1.57,
    });
    for (let i = 0; i < 4; i++) {
      const y = i * 1.69 + 1.69;
      b.post(x, y, z, 1.29 - i * 0.1, 1.3 - i * 0.1, 0.127, p.trim, 8);
    }
    for (let i = 0; i < 6; i++) {
      const a = (tau * i) / 6;
      const base = radial(point(x, 0.42, z), a, 0.97);
      const top = radial(point(x, 7.13, z), a, 0.714);
      b.beam(base, top, 0.147, 0.11, p.brass, 6);
      shard(frost, rng, {
        origin: top,
        height: rng.range(3.18, 7.22),
        radius: 0.44,
        lean: rng.range(0.18, 0.36),
        direction: a,
      });
    }
    for (let i = 0; i < 5; i++) {
      const pos = point((6.15 + i * 1.6) * side, -0.56, -31.62);
      shard(frost, rng, {
        origin: pos,
        height: rng.range(5, 12),
        radius: 1.39,
        lean: rng.range(0.15, 0.57),
        direction: 1.57 * side,
      });
    }
    site.collide(x, z, 1.48);
  }
}

function glacis(site: Site, frost: Batch, rng: Dice) {
  const { p } = site;
  const cliffs = new Batch();
  for (const side of [-1, 1]) {
    for (let i = 0; i < 31; i++) {
      const x = 20.12 * side;
      const z = -32 + i * 1.98;
      const h = rng.range(0.28, 2.16);
      cliffs.boulder(
        rng,
        x,
        -0.67,
        z,
        rng.range(1.37, 2.172),
        0.89 + h * 0.39,
        1.63,
        p.paving,
        7,
      );
      const bank = point(x + side * rng.range(6.3, 9.1), -0.64, z);
      const count = rng.int(1, 4);
      for (let j = 0; j < count; j++) {
        const scale = rng.range(0.6, 1.22);
        shard(frost, rng, {
          origin: radial(bank, rng.angle(), rng.range(0.28, 1.09)),
          radius: scale * 1.2,
          height: scale * rng.range(3.27, 12.47),
          lean: rng.range(0.11, 0.47),
          direction: side * 1.57 + rng.range(-0.92, 0.92),
        });
      }
    }
  }
  for (let i = 0; i < 23; i++) {
    const x = -21 + i * 1.96;
    const z = rng.range(31.24, 34.62);
    cliffs.boulder(
      rng,
      x,
      -0.58,
      z,
      2.82,
      rng.range(2.22, 5.15),
      1.61,
      p.paving,
      6,
    );
    shard(frost, rng, {
      origin: point(x, -0.33, z + 1.62),
      height: rng.range(3.28, 10.21),
      radius: rng.range(0.73, 1.72),
      direction: 0,
      lean: rng.range(0.11, 0.66),
    });
  }
  cliffs.build(site.root, site.stone, false, true);
}

function floatingGardens(site: Site, rng: Dice) {
  const { p } = site;
  const islands = [
    [-19, 8, -37, 3.14],
    [15, 7.5, -44, 4.22],
    [6, 5.2, -49, 2.47],
    [-8, 6.2, -51, 2.11],
    [29, 11, -9, 2.56],
    [-31, 13, -5, 3.42],
    [9, 9, 33, 3.16],
    [-24, 8, 36, 3.81],
  ];
  const sky = section(site.root, 'The unmoored gardens');
  for (const [x, y, z, size] of islands) {
    const stone = new Batch();
    const root = section(sky, 'Drifting isle');
    root.position.set(x, y, z);
    stone.post(0, -size * 1.13, 0, 0.13, size, size * 1.1, p.peaks, 8, p.granite);
    stone.post(0, -0.04, 0, size, size * 0.92, 0.31, p.high, 8);
    const spire = size * rng.range(1.4, 2.8);
    stone.post(0, 0.23, 0, size * 0.48, size * 0.31, spire, p.paving, 8, p.trim);
    stone.post(
      0,
      0.22 + spire,
      0,
      size * 0.37,
      0.01,
      size * 1.11,
      p.brass,
      8,
      p.high,
    );
    for (let i = 0; i < 6; i++) {
      const at = radial(point(), (i * tau) / 6, size * 0.77);
      const h = rng.range(0.54, 1.74) * size;
      stone.post(at.x, 0.227, at.z, 0.245, 0.14, h, p.granite, 6);
      stone.post(at.x, 0.227 + h, at.z, 0.191, 0, 0.93, p.paving, 6);
      stone.post(at.x, -h, at.z, 0.021, 0.329, h, p.shallow, 5, p.paving);
    }
    stone.build(root, site.lit, false, false);
    site.effects.push((t) => {
      root.position.y = y + 0.71 * Math.sin(t * 0.38 + x);
      root.rotation.y = 0.043 * t * Math.sin(z);
    });
  }
}

export function iceCitadel(site: Site, lights: LightKit) {
  const rng = site.seed(71);
  const stone = new Batch();
  const frost = new Batch();
  const veins = new Batch();
  for (const side of [-1, 1]) {
    for (const z of [8.5, -2, -15]) {
      pillar(site, stone, frost, veins, side, z, rng);
    }
  }
  frozenGate(site, stone, frost, rng);
  glacis(site, frost, rng);
  floatingGardens(site, rng);
  dial(site, lights);
  const ice = new MeshPhongMaterial({
    side: DoubleSide,
    vertexColors: true,
    emissive: 0x173451,
    specular: 0x9ceefc,
    shininess: 48,
  });
  stone.build(site.root, site.stone);
  frost.build(site.root, ice, false, true);
  veins.build(site.root, site.bright, false, false);
}
