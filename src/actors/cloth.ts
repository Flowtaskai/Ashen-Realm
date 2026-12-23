import type { Bone } from 'three';
import { type Forge, type Surface, type Point, shade, soot } from './forge';
import { type Rig, type Livery, sides } from './rig';

const span = 7;
const drop = 0.174;

/** Map UV coordinates on the cloak to a pleated sheet. The embroidery uses
 * the same skin weights as the cloth, keeping stitches attached in motion. */
function drape(
  f: Forge,
  joints: Bone[],
  u: number,
  v: number,
  s: Surface,
  offset = 0,
) {
  const section = Math.max(0.001, Math.min(6.999, v * span));
  const index = Math.min(6, Math.ceil(section));
  const weight = Math.max(0, index - section);
  const fold = (u * 0.5 + 0.5) * Math.PI * 10 + 0.3 * Math.sin(v * 6);
  const pleat = Math.cos(fold);
  const swell = Math.sin(Math.min(1, v * 2) * Math.PI * 0.5);
  const spread = 0.215 + 0.2 * v + 0.037 * swell;
  const edge = Math.pow(Math.abs(u), 3);
  const hem = Math.pow(Math.max(0, v), 8);
  const y =
    (index - section) * drop +
    hem * (edge * 0.15 + 0.017 * Math.cos(u * 14)) +
    0.058 * edge * (1 - swell);
  const z =
    (section - index) * 0.036 +
    (0.012 + 0.024 * swell) * pleat +
    0.069 * swell -
    0.09 * edge +
    offset;
  return f
    .on(joints[index])
    .parentWeight(weight)
    .vertex(
      [u * spread, y, z],
      s,
      (0.84 + 0.14 * pleat) *
        (0.98 - 0.21 * Math.sin(v * Math.PI) + 0.05 * Math.cos(u * 18)),
    );
}

export function mantle(
  f: Forge,
  rig: Rig,
  l: Livery,
  rich: boolean,
  torn = false,
) {
  const columns = rich ? 54 : 22;
  const rows = rich ? 42 : 21;
  const hem = torn ? 0.83 : 1;
  let prev: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const current: number[] = [];
    for (let i = 0; i <= columns; i++) {
      const u = (2 * i) / columns - 1;
      const rip = torn
        ? 0.104 * (0.5 + 0.5 * Math.cos(i * 4.1))
        : 0.009 * (0.5 + 0.5 * Math.cos(i * 3.7));
      const v = (j / rows) * hem - rip * Math.pow(j / rows, 12);
      const surface =
        i < 2 || i > columns - 2 || j >= rows - 2 ? l.lining : l.cloth;
      current.push(drape(f, rig.cape, u, v, surface));
      if (i && j) f.stitch(prev[i - 1], current[i - 1], current[i], prev[i]);
    }
    prev = current;
  }
  const stitch = (
    u1: number,
    v1: number,
    u2: number,
    v2: number,
    width: number,
    s: Surface,
    offset = 0.009,
  ) => {
    const n = Math.max(
      2,
      Math.ceil(Math.max(Math.abs(u2 - u1) * 28, Math.abs(v2 - v1) * 38)),
    );
    const len = Math.hypot(u2 - u1, (v2 - v1) * 3);
    if (!len) return;
    const x = (width * (v2 - v1) * 3) / len;
    const y = (-width * (u2 - u1)) / (len * 3);
    let a = 0,
      b = 0;
    for (let i = 0; i <= n; i++) {
      const u = u1 + ((u2 - u1) * i) / n;
      const v = v1 + ((v2 - v1) * i) / n;
      const c = drape(f, rig.cape, u + x, v + y, s, offset);
      const d = drape(f, rig.cape, u - x, v - y, s, offset);
      if (i) f.stitch(a, b, d, c);
      a = c;
      b = d;
    }
  };
  for (const side of sides) {
    stitch(0.933 * side, 0.035, 0.933 * side, hem - 0.08, 0.014, l.trim);
    if (!rich) continue;
    stitch(0.885 * side, 0.05, 0.885 * side, 0.943, 0.007, l.high);
    stitch(0.94 * side, 0.925, 0.55 * side, 0.94, 0.013, l.trim);
    stitch(0.55 * side, 0.94, 0, 0.97, 0.011, l.trim);
    stitch(0.914 * side, 0.827, 0.735 * side, 0.888, 0.013, l.high);
    stitch(0.735 * side, 0.888, 0.915 * side, 0.946, 0.013, l.high);
    stitch(0.756 * side, 0.874, 0.609 * side, 0.912, 0.007, l.high);
    stitch(0.609 * side, 0.912, 0.812 * side, 0.901, 0.007, l.high);
    for (let i = 0; i < 5; i++) {
      stitch(
        side * (0.22 + i * 0.115),
        0.955 - i * 0.004,
        side * (0.24 + i * 0.115),
        0.975 - i * 0.005,
        0.01,
        l.trim,
      );
    }
  }
  if (!rich) return;
  const center = 0.363;
  const ring = (r: number, width: number, s: Surface) => {
    const n = 48;
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n;
      const b = ((i + 1) * 2 * Math.PI) / n;
      stitch(
        r * Math.cos(a),
        center + r * 0.25 * Math.sin(a),
        r * Math.cos(b),
        center + r * 0.25 * Math.sin(b),
        width,
        s,
        0.008,
      );
    }
  };
  ring(0.318, 0.02, l.trim);
  ring(0.37, 0.008, l.high);
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6;
    const r = i % 3 === 0 ? 0.66 : i % 2 === 0 ? 0.504 : 0.463;
    for (const side of sides) {
      const b = a + side * 0.124;
      stitch(
        0.354 * Math.cos(b),
        center + 0.09 * Math.sin(b),
        r * Math.cos(a),
        center + r * 0.25 * Math.sin(a),
        0.013,
        l.trim,
      );
    }
  }
  for (const side of sides) {
    stitch(0, 0.234, 0.132 * side, center, 0.024, l.high, 0.012);
    stitch(0.132 * side, center, 0, 0.49, 0.025, l.trim, 0.012);
    stitch(0.012 * side, 0.15, 0.016 * side, 0.656, 0.019, l.high, 0.013);
    stitch(0.016 * side, 0.66, 0.103 * side, 0.573, 0.013, l.trim);
    stitch(0.103 * side, 0.573, 0.018 * side, 0.543, 0.012, l.trim);
    stitch(0, 0.716, 0.06 * side, 0.678, 0.011, l.high);
    stitch(0.06 * side, 0.678, 0, 0.648, 0.011, l.high);
  }
}

export function scarf(f: Forge, rig: Rig, l: Livery) {
  f.on(rig.chest);
  f.loft(
    l.lining,
    [
      [0.388, 0.179, 0.162],
      [0.446, 0.225, 0.181],
      [0.495, 0.196, 0.144],
      [0.545, 0.143, 0.136],
    ],
    18,
  );
  for (let i = 0; i < 4; i++) {
    const band: Point[] = [];
    for (let j = 0; j <= 18; j++) {
      const t = (j * Math.PI) / 9;
      const x = (0.229 - i * 0.019) * Math.cos(t);
      const z = (0.169 - i * 0.009) * Math.sin(t);
      const y =
        0.395 +
        i * 0.035 +
        0.048 * Math.abs(Math.cos(t)) +
        0.018 * Math.sin(t * 2 + i * 1.3);
      band.push([x, y, z]);
    }
    f.sweep(
      i % 2 ? l.cloth : shade(l.cloth, 0.72),
      band,
      [0.037 - i * 0.003],
      7,
      false,
    );
  }
  for (const side of sides) {
    f.reflect(side);
    f.orb(l.trim, [0.191, 0.46, -0.147], [0.047, 0.046, 0.015], 10, 5);
    f.orb(soot, [0.191, 0.46, -0.161], [0.033, 0.033, 0.012], 9, 5);
    f.gem(l.high, [0.191, 0.46, -0.171], 0.018, 0.029, 0.013);
  }
}

/** Curved segmented fabric panels leave room for the knees while running. */
export function skirts(f: Forge, rig: Rig, l: Livery, long = false) {
  for (const leg of rig.legs) {
    f.on(leg.upper).reflect(leg.side);
    const len = long ? 0.74 : 0.28;
    const count = long ? 9 : 5;
    const cols = 12;
    let prev: number[] = [];
    for (let j = 0; j <= count; j++) {
      const row: number[] = [];
      for (let i = 0; i <= cols; i++) {
        const t = i / cols;
        const a = (t - 0.5) * Math.PI * 1.21;
        const v = j / count;
        const width = 0.146 + v * (long ? 0.078 : 0.021);
        const flute = 0.01 * Math.cos(a * 9);
        const x = (width + flute) * Math.cos(a) - 0.022;
        const y = 0.059 - len * v + 0.053 * Math.sin(t * Math.PI) * v;
        const z = (width + 0.023 + flute) * Math.sin(a);
        const surface = j === count ? l.trim : i === 0 ? l.ridge : l.lining;
        f.parentWeight(Math.max(0, 1 - v * 3));
        row.push(f.vertex([x, y, z], surface, 0.93 + flute * 17));
        if (j && i) f.stitch(prev[i - 1], prev[i], row[i], row[i - 1]);
      }
      prev = row;
    }
  }
}
