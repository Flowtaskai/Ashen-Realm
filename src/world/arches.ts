import { Batch, Dice, point, tint, mix, tau, type Ink } from './stone';
import type { Site } from './palette';

export interface Span {
  x: number;
  y: number;
  z: number;
  width: number;
  rise: number;
  yaw: number;
}
export function planePoint(span: Span, u: number, v: number, w = 0) {
  return point(
    span.x + Math.cos(span.yaw) * u + Math.sin(span.yaw) * w,
    span.y + v,
    span.z + Math.cos(span.yaw) * w - Math.sin(span.yaw) * u,
  );
}

function rim(span: Span, angle: number, offset: number, w: number) {
  const half = span.width * 0.5;
  const r = (span.rise ** 2 + half ** 2) / (2 * half);
  const limit = Math.asin(Math.min(1, span.rise / r));
  const side = angle < 0 ? -1 : 1;
  const theta = (1 - Math.abs(angle)) * limit;
  return planePoint(
    span,
    side * ((r + offset) * Math.cos(theta) + half - r),
    (r + offset) * Math.sin(theta),
    w,
  );
}

interface Rib {
  inner: number;
  outer: number;
  thickness: number;
  ink: Ink;
}
export interface Arch {
  opening: Span;
  ribs: Rib[];
  divisions: number;
  damage?: [number, number];
  layer?: number;
}
// A pointed arch uses two intersecting circular profiles. Split exactly at the
// crown so that no stone passes across the axis with an inverted face.
export function arch(b: Batch, rng: Dice, details: Arch) {
  const { opening, ribs, divisions, damage = [1, 1], layer = 0 } = details;
  for (const side of [-1, 1]) {
    const count = Math.floor(divisions * damage[side === -1 ? 0 : 1]);
    for (let i = 0; i < count; i++) {
      const a = side * (1 - (i + 0.006) / divisions);
      const c = side * (1 - (i + 0.994) / divisions);
      const weathering = rng.range(0.83, 1.12);
      for (const { inner, outer, thickness, ink } of ribs) {
        function corners(w: number) {
          return [
            rim(opening, a, inner, w),
            rim(opening, a, outer, w),
            rim(opening, c, outer, w),
            rim(opening, c, inner, w),
          ];
        }
        const d = thickness * 0.5;
        const face = tint(ink, weathering);
        b.prism(corners(layer - d), corners(layer + d), face, tint(face, 0.76));
      }
    }
  }
}

export function roundel(
  b: Batch,
  span: Span,
  r: number,
  trim: number,
  depth: number,
  color: Ink,
  count = 28,
) {
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    const c = (tau * (i + 1)) / count;
    function edge(w: number) {
      return [
        planePoint(span, r * Math.cos(a), r * Math.sin(a), w),
        planePoint(span, (r + trim) * Math.cos(a), (r + trim) * Math.sin(a), w),
        planePoint(span, (r + trim) * Math.cos(c), (r + trim) * Math.sin(c), w),
        planePoint(span, r * Math.cos(c), r * Math.sin(c), w),
      ];
    }
    b.prism(edge(-depth * 0.5), edge(depth * 0.5), color);
  }
}

export function carvedPier(
  site: Site,
  b: Batch,
  rng: Dice,
  x: number,
  z: number,
  h: number,
  scale = 1,
) {
  const { p } = site;
  const shaft = tint(p.granite, rng.range(0.86, 1.19));
  const s = scale;
  const lip = mix(p.granite, p.paving, 0.36);
  const lower = mix(p.worn, p.granite, 0.28);
  b.block(x, 0.21 * s, z, 2.26 * s, 0.48 * s, 2.26 * s, lower, 0, 0.29 * s);
  b.block(x, 0.56 * s, z, 2.03 * s, 0.23 * s, 2.03 * s, shaft, 0, 0.25 * s);
  b.post(x, 0.67 * s, z, 1.05 * s, 0.83 * s, 0.39 * s, lip, 8);
  b.post(x, 1.04 * s, z, 0.78 * s, 0.78 * s, 0.23 * s, p.worn, 8);
  b.post(x, 1.16 * s, z, 0.86 * s, 0.86 * s, 0.095 * s, p.brass, 8);
  const count = Math.max(1, Math.round((h - s * 2.08) / (1.25 * s)));
  const length = (h - 2.08 * s) / count;
  const radius = 0.756 * s;
  for (let i = 0; i < count; i++) {
    const height = s * 1.25 + i * length;
    b.post(
      x,
      height,
      z,
      radius,
      radius,
      length - 0.027,
      tint(shaft, rng.range(0.8, 1.1)),
      8,
    );
  }
  for (let i = 0; i < 4; i++) {
    const a = (Math.PI / 2) * i;
    const u = x + Math.cos(a) * radius * 0.93;
    const v = z + Math.sin(a) * radius * 0.93;
    b.post(u, s * 1.22, v, 0.143 * s, 0.143 * s, h - s * 2.02, lip, 6);
    b.post(u, s * 1.2, v, 0.227 * s, 0.149 * s, 0.23 * s, lower, 6);
    b.post(u, h - 1.06 * s, v, 0.139 * s, 0.21 * s, 0.28 * s, p.brass, 6);
  }
  b.post(x, h - 0.94 * s, z, 0.91 * s, 0.91 * s, 0.16 * s, p.worn, 8);
  b.post(x, h - 0.78 * s, z, 0.92 * s, 0.92 * s, 0.087 * s, p.brass, 8);
  b.post(x, h - 0.695 * s, z, 0.81 * s, 1.13 * s, 0.44 * s, lip, 8);
  b.block(x, h - 0.128 * s, z, 2.18 * s, 0.258 * s, 2.18 * s, shaft, 0, 0.17 * s);
}

function finial(
  site: Site,
  b: Batch,
  x: number,
  y: number,
  z: number,
  height: number,
  radius: number,
) {
  const { p } = site;
  b.post(x, y, z, radius, radius * 0.82, height * 0.32, p.granite, 8);
  b.post(
    x,
    y + height * 0.32,
    z,
    radius * 0.97,
    radius * 0.97,
    height * 0.055,
    p.brass,
    8,
  );
  b.post(
    x,
    y + height * 0.375,
    z,
    radius * 0.75,
    radius * 0.23,
    height * 0.47,
    p.worn,
    8,
    p.granite,
  );
  b.post(x, y + height * 0.845, z, radius * 0.3, 0, height * 0.155, p.trim, 6);
}

export function processional(site: Site, b: Batch, shine: Batch) {
  const rng = site.seed(151);
  const { p } = site;
  const colonnade = [8.5, -2, -15];
  const cross = [
    [0.34, 0.45],
    [1, 1],
    [0.67, 0.24],
  ];
  for (const side of [-1, 1]) {
    const x = side * 6.5;
    for (let j = 0; j < colonnade.length; j++) {
      const z = colonnade[j];
      carvedPier(site, b, rng, x, z, 6.55);
      site.collide(x, z, 1.11);
      const front = {
        x,
        y: 3.9,
        z: z + 0.81,
        width: 0.98,
        rise: 0.72,
        yaw: 0,
      };
      roundel(b, front, 0.315, 0.088, 0.155, p.brass, 12);
      roundel(
        shine,
        { ...front, z: z + 0.095 },
        0.271,
        0.031,
        0.026,
        p.crest,
        12,
      );
      b.block(x, 3.9, z + 0.842, 0.23, 0.23, 0.17, p.brass, Math.PI / 4, 0.028);
      finial(site, b, x, 6.53, z, rng.range(3.5, 6.9), 0.66);
      if (j === colonnade.length - 1) continue;
      const next = colonnade[j + 1];
      const width = z - next - 1.6;
      const opening = {
        x,
        y: 6.54,
        z: (z + next) / 2,
        width,
        rise: width * 0.67,
        yaw: Math.PI / 2,
      };
      arch(b, rng, {
        opening,
        divisions: 8,
        damage: j === 1 && side === 1 ? [0.4, 0.6] : [1, 1],
        ribs: [
          { inner: 0, outer: 0.18, thickness: 1.07, ink: p.worn },
          { inner: 0.18, outer: 0.89, thickness: 1.38, ink: p.granite },
          { inner: 0.89, outer: 1.07, thickness: 1.6, ink: p.paving },
        ],
      });
    }
  }

  for (let i = 0; i < colonnade.length; i++) {
    const z = colonnade[i];
    const opening = {
      x: 0,
      y: 6.54,
      z,
      width: 11.1,
      rise: 6.8,
      yaw: 0,
    };
    const [left, right] = cross[i];
    arch(b, rng, {
      opening,
      damage: [left, right],
      divisions: 12,
      ribs: [
        { inner: 0, outer: 0.17, thickness: 1.12, ink: p.worn },
        { inner: 0.17, outer: 0.24, thickness: 1.28, ink: p.brass },
        { inner: 0.24, outer: 1.04, thickness: 1.48, ink: p.granite },
        { inner: 1.04, outer: 1.27, thickness: 1.64, ink: p.paving },
      ],
    });
  }
}

export function cathedral(site: Site, stone: Batch, light: Batch) {
  const { p } = site;
  const rng = site.seed(97);
  const z = -28;
  const opening = {
    x: 0,
    y: 5.45,
    z,
    width: 7.23,
    rise: 5.78,
    yaw: 0,
  };
  for (const side of [-1, 1]) {
    const x = side * 4.9;
    carvedPier(site, stone, rng, x, z, 5.46, 1.39);
    site.collide(x, z, 1.48);
    stone.block(x, 8.57, z - 0.66, 2.45, 6.25, 2.37, p.worn, 0, 0.32);
    for (let i = 0; i < 3; i++) {
      const height = site.stage === 0 && side < 0 ? 4.77 : 9.8;
      const at = x + (i - 1) * 0.76;
      const low = i === 1 ? height : height * 0.68;
      finial(site, stone, at, 8.53, z + 0.28, low, 0.46);
    }
    for (const dx of [-0.52, 0.52]) {
      stone.post(x + dx, 5.45, z + 0.72, 0.24, 0.21, 6.4, p.granite, 8);
      stone.post(x + dx, 11.85, z + 0.72, 0.31, 0.06, 2.12, p.brass, 6);
    }
    const lamp = { ...opening, x, y: 9.39, z: z + 0.72 };
    roundel(stone, lamp, 0.56, 0.21, 0.185, p.trim, 18);
    roundel(light, { ...lamp, z: z + 0.83 }, 0.47, 0.049, 0.044, p.crest, 18);
  }
  arch(stone, rng, {
    opening,
    divisions: 11,
    ribs: [
      { inner: 0, outer: 0.165, thickness: 1.78, ink: p.brass },
      { inner: 0.165, outer: 0.31, thickness: 1.42, ink: p.worn },
      { inner: 0.31, outer: 0.64, thickness: 1.88, ink: p.paving },
      { inner: 0.64, outer: 1.18, thickness: 2.06, ink: p.granite },
      { inner: 1.18, outer: 1.26, thickness: 2.18, ink: p.brass },
      { inner: 1.26, outer: 1.54, thickness: 2.26, ink: p.granite },
    ],
  });
  arch(light, rng, {
    opening,
    divisions: 13,
    layer: 0.941,
    ribs: [{ inner: 0.05, outer: 0.115, thickness: 0.08, ink: p.crest }],
  });
  for (const side of [-1, 1]) {
    const a = point(6.2 * side, 9.68, z - 1.62);
    const b = point(0, 18.9, z - 1.62);
    stone.beam(a, b, 0.69, 0.61, p.granite, 8);
    stone.beam(
      a.add(point(0, 0.58, 0)),
      b.add(point(0, 0.58, 0)),
      0.23,
      0.19,
      p.trim,
      6,
    );
    const c = point(3.68 * side, 7.88, z - 1.57);
    const d = point(0, 15.7, z - 1.57);
    stone.beam(c, d, 0.32, 0.24, p.worn, 6);
  }
  const round = { ...opening, y: 14.12, z: z - 1.32 };
  roundel(stone, round, 2.19, 0.43, 0.92, p.granite, 32);
  roundel(light, { ...round, z: z - 0.82 }, 2.23, 0.08, 0.035, p.crest, 32);
  roundel(stone, round, 0.46, 0.19, 0.44, p.trim, 12);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    const u = Math.cos(a);
    const v = Math.sin(a);
    const petal = { ...round, x: 1.44 * u, y: round.y + 1.44 * v };
    roundel(stone, petal, 0.46, 0.119, 0.35, p.brass, 12);
    const direction = a + tau / 16;
    stone.beam(
      planePoint(round, 0.62 * Math.cos(direction), 0.62 * Math.sin(direction)),
      planePoint(round, 2.2 * Math.cos(direction), 2.2 * Math.sin(direction)),
      0.09,
      0.125,
      p.granite,
      6,
    );
  }
  finial(site, stone, 0, 19.1, z - 1.62, 3.7, 0.38);
}
