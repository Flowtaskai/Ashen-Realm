import type { Point, Circle } from '../contracts';

export const clamp = (x: number, min: number, max: number) =>
  Math.max(min, Math.min(max, x));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export function heading(from: Point, to: Point) {
  return Math.atan2(from.x - to.x, from.z - to.z);
}
export function delta(from: number, to: number) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
export function rotate(from: number, to: number, amount: number) {
  return from + clamp(delta(from, to), -amount, amount);
}
export function polar(yaw: number, length = 1): Point {
  return { x: -Math.sin(yaw) * length, z: -Math.cos(yaw) * length };
}
export function translate(at: Point, yaw: number, d: number): Point {
  const v = polar(yaw, d);
  return { x: at.x + v.x, z: at.z + v.z };
}
export function segmentDist(a: Point, b: Point, c: Point) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  const t = clamp(
    ((c.x - a.x) * dx + (c.z - a.z) * dz) / (dx * dx + dz * dz || 1),
    0,
    1,
  );
  return Math.hypot(a.x + t * dx - c.x, a.z + t * dz - c.z);
}
export function clear(a: Point, b: Point, rocks: Circle[], padding = 0) {
  return !rocks.some((p) => segmentDist(a, b, p) < p.radius + padding);
}
export function resolve(mover: Circle, terrain: Circle[]) {
  for (let pass = 0; pass < 3; pass++) {
    let moved = false;
    for (const solid of terrain) {
      const dx = mover.x - solid.x,
        dz = mover.z - solid.z;
      const total = mover.radius + solid.radius;
      if (dx * dx + dz * dz >= total * total) continue;
      moved = true;
      const d = Math.hypot(dx, dz);
      mover.x = solid.x + (d ? dx / d : 1) * total;
      mover.z = solid.z + (d ? dz / d : 0) * total;
    }
    mover.x = clamp(mover.x, -18 + mover.radius, 18 - mover.radius);
    mover.z = clamp(mover.z, -30 + mover.radius, 24 - mover.radius);
    if (!moved) break;
  }
}
export function slide(
  body: Circle,
  angle: number,
  step: number,
  obstacles: Circle[],
) {
  const n = Math.max(1, Math.ceil(Math.abs(step) / 0.25));
  for (let s = 0; s < n; s++) {
    Object.assign(body, translate(body, angle, step / n));
    resolve(body, obstacles);
  }
}

// Reuse a visibility graph for pathfinding around the broken columns.
export class Routes {
  private nodes: Point[] = [];
  private edges: { to: number; cost: number }[][] = [];
  constructor(
    private rocks: Circle[],
    private radius: number,
  ) {
    for (const rock of rocks) {
      for (let side = 0; side < 8; side++) {
        const p = translate(
          rock,
          (side * Math.PI) / 4,
          (rock.radius + radius + 0.12) / Math.cos(Math.PI / 8),
        );
        if (
          Math.abs(p.x) > 18 - radius ||
          p.z < -30 + radius ||
          p.z > 24 - radius
        )
          continue;
        if (clear(p, p, rocks, radius)) this.nodes.push(p);
      }
    }
    this.edges = this.nodes.map(() => []);
    for (let i = 0; i < this.nodes.length; i++)
      for (let j = 0; j < i; j++) {
        const a = this.nodes[i],
          b = this.nodes[j];
        const cost = distance(a, b);
        if (cost > 17 || !clear(a, b, rocks, radius)) continue;
        this.edges[i].push({ to: j, cost });
        this.edges[j].push({ to: i, cost });
      }
  }
  next(start: Point, goal: Point): Point {
    const r = this.radius - 0.02;
    if (clear(start, goal, this.rocks, r)) return goal;
    const costs = this.nodes.map((p) =>
      clear(start, p, this.rocks, r) ? distance(start, p) : Infinity,
    );
    const first = this.nodes.map((_, i) => i);
    const seen = new Set<number>();
    while (seen.size < this.nodes.length) {
      let index = -1,
        best = Infinity;
      for (let j = 0; j < this.nodes.length; j++) {
        if (seen.has(j)) continue;
        const estimate = costs[j] + distance(this.nodes[j], goal);
        if (estimate < best) {
          best = estimate;
          index = j;
        }
      }
      if (index < 0) break;
      seen.add(index);
      const n = this.nodes[index];
      if (clear(n, goal, this.rocks, r)) return this.nodes[first[index]];
      for (const e of this.edges[index]) {
        if (costs[index] + e.cost >= costs[e.to]) continue;
        costs[e.to] = costs[index] + e.cost;
        first[e.to] = first[index];
      }
    }
    return goal;
  }
}
