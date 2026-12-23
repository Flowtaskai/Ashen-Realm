import { glacier, foundry } from './ground';
import { type Site } from './palette';
import {
  Batch,
  Dice,
  type V,
  type Ink,
  tau,
  point,
  tint,
  mix,
  radial,
  section,
} from './stone';

// Horizontal curb stones, laid with small differences in yaw, height and weathering.
function cobbles(site: Site, flags: Batch) {
  const { p } = site;
  const rng = site.seed(212);
  const depth = 1.27;
  for (let row = 0; row < 45; row++) {
    const z = -30 + depth * row;
    const width = row % 3 === 0 ? 1.76 : 1.38;
    const offset = row % 2 ? 0.33 : 0;
    const n = 3;
    for (let col = -n; col <= n; col++) {
      const x = (col + offset) * width;
      const rough = Math.abs(x) / 5;
      const edge = rough > 0.68;
      if (edge && rng.next() < 0.59) continue;
      if (Math.hypot(x, z + 20) < 6.4) continue;
      const tone = tint(
        mix(p.paving, p.worn, 0.13 + rough * 0.43),
        rng.range(0.72, 1.21),
      );
      flags.block(
        x,
        -0.141 + rng.range(-0.028, 0.012),
        z,
        width - rng.range(0.045, 0.105),
        0.29,
        depth - rng.range(0.044, 0.11),
        tone,
        rng.range(-0.05, 0.05),
        rng.range(0.075, 0.245),
        rng.range(-0.026, 0.026),
      );
      if (!edge && rng.next() < 0.23) {
        const corner = point(x - width * 0.35, 0.026, z - depth * 0.35);
        const middle = point(x + rng.range(-0.18, 0.17), 0.026, z);
        const end = point(x + width * 0.24, 0.026, z + depth * 0.402);
        flags.tri(corner, middle, middle.clone().add(point(0.028, 0, 0)), p.worn);
        flags.tri(middle, end, middle.clone().add(point(0.028, 0, 0)), p.worn);
      }
    }
  }
  for (const side of [1, -1]) {
    for (let row = 0; row <= 51; row++) {
      const z = -29 + row * 1.04;
      if (z < -14 && z > -27) continue;
      if (rng.next() > 0.9) continue;
      flags.block(
        3.57 * side,
        -0.077,
        z,
        0.31,
        0.26,
        0.984,
        tint(p.worn, rng.range(0.8, 1.35)),
        rng.range(-0.05, 0.05),
        0.052,
      );
      flags.block(
        3.57 * side,
        0.057,
        z,
        0.07,
        0.014,
        0.87,
        tint(p.brass, rng.range(0.67, 1.12)),
        0,
        0.015,
      );
    }
  }
}

function tiledSides(site: Site, batch: Batch) {
  const { p } = site;
  const rng = site.seed(45);
  for (const side of [1, -1]) {
    for (let lane = 0; lane < 7; lane++) {
      const x = side * (5.74 + lane * 1.92);
      for (let step = 0; step < 36; step++) {
        const z = -29.7 + step * 1.52 + (lane % 2) * 0.68;
        if (Math.hypot(x, z + 20) < 7.8) continue;
        const ruined = site.stage === 0 ? 0.47 : 0.25;
        if (rng.next() < ruined) continue;
        batch.block(
          x,
          -0.151 + rng.range(-0.042, 0.014),
          z,
          rng.range(1.67, 1.86),
          0.3,
          rng.range(1.22, 1.44),
          tint(mix(p.earth, p.granite, rng.next()), rng.range(0.73, 1.14)),
          rng.range(-0.062, 0.062),
          rng.range(0.05, 0.23),
          rng.range(-0.044, 0.044),
        );
      }
    }
  }
}

function masonryRing(
  batch: Batch,
  center: V,
  radius: number,
  width: number,
  length: number,
  depth: number,
  color: Ink,
  rng: Dice,
) {
  const segments = Math.ceil((tau * radius) / length);
  const step = tau / segments;
  for (let i = 0; i < segments; i++) {
    const from = i * step + 0.013 / radius;
    const to = (i + 1) * step - 0.013 / radius;
    function edge(y: number) {
      return [
        radial(center, from, radius, y),
        radial(center, from, radius + width, y),
        radial(center, to, radius + width, y),
        radial(center, to, radius, y),
      ];
    }
    const h = rng.range(-0.006, 0.005);
    batch.prism(
      edge(-0.2),
      edge(depth + h),
      tint(color, rng.range(0.81, 1.18)),
      tint(color, 0.55),
    );
  }
}

function sealRays(site: Site, tiles: Batch, center: V) {
  const { p } = site;
  const count = site.stage === 1 ? 6 : 8;
  for (let i = 0; i < count; i++) {
    const angle = (tau * i) / count;
    const left = radial(center, angle - 0.049, 3.45, 0.049);
    const right = radial(center, angle + 0.049, 3.45, 0.049);
    const inner = radial(center, angle, 2.42, 0.049);
    const outer = radial(center, angle, 4.38, 0.049);
    tiles.quad(inner, left, outer, right, p.brass);
    const tangent = angle + (tau / count) * 0.5;
    const first = radial(center, tangent, 3.76, 0.048);
    const next = radial(center, tangent, 4.48, 0.048);
    const a = radial(center, tangent - 0.026, 4.4, 0.048);
    const b = radial(center, tangent + 0.026, 4.4, 0.048);
    tiles.tri(first, a, b, p.trim);
    tiles.tri(next, a, b, p.trim);
    const diamond = radial(center, angle, 1.69, 0.054);
    tiles.block(
      diamond.x,
      diamond.y,
      diamond.z,
      0.28,
      0.02,
      0.28,
      p.trim,
      angle + Math.PI / 4,
      0.055,
    );
  }
}

function battleCourt(site: Site, floor: Batch) {
  const rng = site.seed(412);
  const { p } = site;
  const center = point(0, 0, -20);
  floor.post(0, -0.1, -20, 1.34, 1.34, 0.13, p.granite, 24);
  masonryRing(floor, center, 0.82, 0.09, 0.61, 0.045, p.trim, rng);
  masonryRing(floor, center, 1.27, 0.12, 0.62, 0.048, p.brass, rng);
  masonryRing(floor, center, 1.4, 0.56, 0.58, 0.024, p.worn, rng);
  masonryRing(floor, center, 1.96, 0.1, 0.86, 0.045, p.trim, rng);
  masonryRing(floor, center, 2.06, 1.07, 1.05, 0.016, p.paving, rng);
  masonryRing(floor, center, 3.13, 1.35, 1.25, 0.012, p.paving, rng);
  masonryRing(floor, center, 4.48, 0.26, 0.72, 0.042, p.brass, rng);
  masonryRing(floor, center, 4.74, 1.09, 1.32, 0.02, p.granite, rng);
  masonryRing(floor, center, 5.83, 1.1, 1.46, 0.025, p.worn, rng);
  masonryRing(floor, center, 6.93, 0.12, 0.95, 0.045, p.trim, rng);
  masonryRing(floor, center, 7.05, 0.33, 1.14, 0.018, p.granite, rng);
  sealRays(site, floor, center);
}

function sunkenEarth(site: Site, batch: Batch) {
  const { p } = site;
  const rng = site.seed(129);
  const n = 27;
  const m = 38;
  const grid = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      const x = (i - 13) * 1.58 + rng.range(-0.32, 0.32);
      const z = (j - 18) * 1.59 - 4 + rng.range(-0.39, 0.39);
      const verge = Math.abs(x) > 3.3;
      const y = verge ? rng.range(-0.071, 0.018) : -0.074;
      const moss = 0.25 + 0.4 * Math.cos(x * 0.58 + z * 0.65);
      const ink = mix(p.earth, p.shrubs[0], verge ? Math.max(0, moss) : 0.03);
      const color = tint(ink, rng.range(0.76, 1.08));
      return { v: point(x, y, z), color };
    }),
  );
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < m - 1; j++) {
      const a = grid[i][j];
      const b = grid[i][j + 1];
      const c = grid[i + 1][j + 1];
      const d = grid[i + 1][j];
      batch.quad(a.v, b.v, c.v, d.v, [a.color, b.color, c.color, d.color]);
    }
  }
}

function rubble(site: Site, batch: Batch) {
  const { p } = site;
  const rng = site.seed(307);
  for (let i = 0; i < 1750; i++) {
    const z = rng.range(-29, 24);
    const x = rng.range(-18, 18);
    const court = Math.hypot(x, z + 20) < 7;
    const walk = Math.abs(x) < 3;
    if (court || walk) {
      if (rng.next() < 0.87) continue;
    }
    const w = rng.range(0.036, 0.21);
    const h = (walk || court ? 0.42 : 0.83) * w;
    const depth = rng.range(0.65, 1.46) * w;
    const ink = tint(
      rng.pick([p.worn, p.granite, p.earth]),
      rng.range(0.55, 1.3),
    );
    batch.boulder(rng, x, 0.003, z, w, h, depth, ink, 4);
  }
  for (let i = 0; i < 57; i++) {
    const x = rng.range(8.5, 18) * rng.sign();
    const z = rng.range(-30, 24);
    const count = rng.int(2, 7);
    for (let k = 0; k < count; k++) {
      const w = rng.range(0.25, 0.78);
      batch.block(
        x + rng.range(-0.77, 0.77),
        rng.range(-0.08, 0.066),
        z + rng.range(-0.98, 0.98),
        w,
        w * 0.5,
        w * 0.85,
        tint(p.granite, rng.range(0.62, 1.22)),
        rng.angle(),
        0.046,
        rng.range(-0.45, 0.45),
      );
    }
  }
}

function grass(site: Site) {
  const patches = new Batch();
  const rng = site.seed(100);
  const { p } = site;
  for (let i = 0; i < 1560; i++) {
    const center = point(rng.range(3.83, 19) * rng.sign(), 0, rng.range(-30, 24));
    if (Math.hypot(center.x, center.z + 20) < 7.4) continue;
    const h = rng.range(0.15, 0.56);
    const count = rng.int(5, 13);
    const tone = rng.pick(p.shrubs);
    const tip = mix(tone, p.sun, 0.32);
    for (let k = 0; k < count; k++) {
      const angle = rng.angle();
      const start = radial(center, rng.angle(), rng.range(0.07, 0.5), -0.067);
      const end = radial(
        start,
        angle,
        h * rng.range(0.22, 0.68),
        h * rng.range(0.58, 1.16),
      );
      const left = radial(start, angle + Math.PI * 0.5, 0.049);
      const right = radial(start, angle - Math.PI * 0.5, 0.049);
      patches.tri(left, right, end, [tint(tone, 0.28), tint(tone, 0.46), tip]);
      if (k === 0 && rng.next() < 0.54) {
        const stalk = point(end.x, end.y + h * 0.25, end.z);
        patches.tri(
          radial(end, angle, 0.04),
          radial(end, angle + Math.PI, 0.04),
          stalk,
          mix(tip, p.grain, 0.43),
        );
      }
    }
  }
  const shader = site.lit.clone();
  const time = { value: 0 };
  shader.onBeforeCompile = (program) => {
    program.uniforms.tGrass = time;
    program.vertexShader =
      'uniform float tGrass;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float gust=sin(position.x*.69+position.z*.4+tGrass*1.8);
     float wind=sin(position.x*2.7+tGrass*4.5);
     transformed.x+=(gust*.23+wind*.067)*max(position.y,0.);
    `,
      );
  };
  patches.build(site.root, shader, false, true);
  site.effects.push((t) => {
    time.value = t;
  });
}

function groundCover(site: Site, sweep: Batch) {
  const rng = site.seed(931);
  const { p } = site;
  for (let i = 0; i < 168; i++) {
    const z = rng.range(-26, 23);
    const x = rng.range(1.55, 16) * rng.sign();
    if (Math.hypot(x, z + 20) < 6.55) continue;
    const center = point(x, 0.057, z);
    const n = rng.int(8, 29);
    const pigment = rng.pick(p.foliage);
    for (let j = 0; j < n; j++) {
      const angle = rng.angle();
      const at = radial(
        center,
        rng.angle(),
        rng.next() * 1.8,
        rng.range(-0.028, 0.012),
      );
      const length = rng.range(0.049, 0.17);
      const ink = tint(pigment, rng.range(0.51, 1.13));
      sweep.quad(
        radial(at, angle, length, 0.015),
        radial(at, angle + 1.57, length * 0.47),
        radial(at, angle + 3.14, length * 0.79, 0.006),
        radial(at, angle + 4.71, length * 0.48),
        ink,
      );
    }
  }
}

export function causeway(site: Site) {
  const group = section(site.root, 'Pilgrim road');
  const tiles = new Batch();
  if (site.stage === 0) {
    sunkenEarth(site, tiles);
    cobbles(site, tiles);
    tiledSides(site, tiles);
  } else if (site.stage === 1) {
    glacier(site, group);
  } else {
    foundry(site, group);
  }
  battleCourt(site, tiles);
  tiles.build(group, site.stone, false, true);
  const sweep = new Batch();
  rubble(site, sweep);
  if (site.stage === 0) groundCover(site, sweep);
  sweep.build(group, site.lit, false, true);
  if (site.stage === 0) grass(site);
}
