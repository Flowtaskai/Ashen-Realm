import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Material,
  Mesh,
  Vector3,
  Group,
  MeshLambertMaterial,
  DoubleSide,
} from 'three';

export type V = Vector3;
export function point(x = 0, y = 0, z = 0) {
  return new Vector3(x, y, z);
}
export const tau = Math.PI * 2;
export class Dice {
  constructor(private state: number) {}
  next() {
    this.state = (Math.imul(this.state, 1664525) + 1013904223) >>> 0;
    return this.state / 4294967296;
  }
  range(low: number, high: number) {
    return low + this.next() * (high - low);
  }
  int(low: number, high: number) {
    return Math.floor(this.range(low, high + 1));
  }
  pick<T>(items: readonly T[]) {
    return items[this.int(0, items.length - 1)];
  }
  sign() {
    return this.next() < 0.5 ? -1 : 1;
  }
  angle() {
    return this.next() * tau;
  }
}
const colors = new Map<number, Color>();
export type Ink = number | Color;
export function tint(ink: Ink, brightness = 1) {
  if (typeof ink === 'number') {
    if (!colors.has(ink)) colors.set(ink, new Color(ink));
    ink = colors.get(ink)!;
  }
  return ink.clone().multiplyScalar(brightness);
}
export function mix(a: Ink, b: Ink, t: number) {
  return tint(a).lerp(tint(b), t);
}
export function radial(center: V, angle: number, radius: number, height = 0) {
  return point(
    center.x + Math.sin(angle) * radius,
    center.y + height,
    center.z + Math.cos(angle) * radius,
  );
}
export function along(a: V, b: V, t: number) {
  return a.clone().lerp(b, t);
}

type Shade = Ink | Ink[];
function shade(i: number, color: Shade): Ink {
  return Array.isArray(color) ? color[i % color.length] : color;
}

// Expand flat faces directly. This avoids creating a scene node per leaf or brick.
export class Batch {
  private vertices: number[] = [];
  private colors: number[] = [];
  private push(v: V, ink: Ink) {
    const c = typeof ink === 'number' ? tint(ink) : ink;
    this.vertices.push(v.x, v.y, v.z);
    this.colors.push(c.r, c.g, c.b);
  }
  tri(a: V, b: V, c: V, color: Shade) {
    this.push(a, shade(0, color));
    this.push(b, shade(1, color));
    this.push(c, shade(2, color));
  }
  quad(a: V, b: V, c: V, d: V, color: Shade) {
    this.tri(a, b, c, color);
    this.push(a, shade(0, color));
    this.push(c, shade(2, color));
    this.push(d, shade(3, color));
  }

  /** Draw a capped cylinder along a line. The two rings may differ in size and color. */
  beam(
    a: V,
    b: V,
    r0: number,
    r1: number,
    color: Ink,
    sides = 7,
    tip: Ink = color,
    phase = 0,
  ) {
    const dir = b.clone().sub(a).normalize();
    const tangent = Math.abs(dir.y) > 0.998 ? point(1, 0, 0) : point(0, 1, 0);
    tangent.cross(dir).normalize();
    const normal = dir.clone().cross(tangent);
    const dirs = Array.from({ length: sides }, (_, i) => {
      const theta = phase + (tau * i) / sides;
      return tangent
        .clone()
        .multiplyScalar(Math.cos(theta))
        .addScaledVector(normal, Math.sin(theta));
    });
    const lower = dirs.map((d) => a.clone().addScaledVector(d, r0));
    const upper = dirs.map((d) => b.clone().addScaledVector(d, r1));
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      if (r0 > 0) this.tri(lower[i], lower[j], upper[j], [color, color, tip]);
      if (r1 > 0) this.tri(upper[j], upper[i], lower[i], [tip, tip, color]);
      if (i > 0 && j !== 0) {
        if (r0 > 0) this.tri(lower[0], lower[j], lower[i], color);
        if (r1 > 0) this.tri(upper[0], upper[i], upper[j], tip);
      }
    }
  }
  post(
    x: number,
    y: number,
    z: number,
    base: number,
    top: number,
    h: number,
    ink: Ink,
    sides = 8,
    tip: Ink = ink,
  ) {
    this.beam(
      point(x, y, z),
      point(x, y + h, z),
      base,
      top,
      ink,
      sides,
      tip,
      Math.PI / sides,
    );
  }

  // Contours are ordered counterclockwise from the outward-facing end.
  prism(back: V[], front: V[], color: Ink, sides: Ink = color) {
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length;
      if (i > 0 && j !== 0) {
        this.tri(front[0], front[i], front[j], color);
        this.tri(back[0], back[j], back[i], color);
      }
      this.quad(back[i], back[j], front[j], front[i], sides);
    }
  }
  block(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    ink: Ink,
    yaw = 0,
    bevel = 0,
    lean = 0,
  ) {
    const w = width / 2;
    const d = depth / 2;
    const k = Math.min(w * 0.8, d * 0.8, bevel);
    const contour =
      k > 0
        ? [
            [-w + k, d],
            [w - k, d],
            [w, d - k],
            [w, -d + k],
            [w - k, -d],
            [-w + k, -d],
            [-w, -d + k],
            [-w, d - k],
          ]
        : [
            [-w, d],
            [w, d],
            [w, -d],
            [-w, -d],
          ];
    const project = (h: number) =>
      contour.map(([u, v]) =>
        point(
          x + u * Math.cos(yaw) + v * Math.sin(yaw),
          y + h + u * lean,
          z + v * Math.cos(yaw) - u * Math.sin(yaw),
        ),
      );
    this.prism(project(-height / 2), project(height / 2), ink, tint(ink, 0.92));
  }
  boulder(
    rng: Dice,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ink: Ink,
    sides = 6,
  ) {
    const phase = rng.angle();
    const lean = rng.range(-0.4, 0.4);
    const rotate = (f: number) =>
      Array.from({ length: sides }, (_, i) => {
        const theta = phase + (tau * i) / sides;
        const radius = (1 - 0.4 * f) * rng.range(0.78, 1.18);
        return point(
          x + (Math.cos(theta) * radius + lean * f) * w,
          y + (f + rng.range(-0.19, 0.19)) * h,
          z + Math.sin(theta) * d * radius,
        );
      });
    const base = rotate(-0.2);
    const ledge = rotate(0.52);
    const crown = point(x + w * lean, y + h, z);
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      const dark = tint(ink, 0.42);
      const light = tint(ink, rng.range(0.84, 1.09));
      this.quad(base[i], ledge[i], ledge[j], base[j], [dark, light, light, dark]);
      this.tri(ledge[i], crown, ledge[j], light);
    }
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.vertices, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    this.vertices = [];
    this.colors = [];
    return g;
  }
  build(
    group: Group,
    material: Material,
    castShadow = true,
    receiveShadow = true,
  ) {
    const mesh = new Mesh(this.geometry(), material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    return mesh;
  }
}

export function stoneMaterial() {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 stoneCoord;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nstoneCoord = (modelMatrix * vec4(position, 1.0)).xyz;',
      );
    shader.fragmentShader =
      `
 varying vec3 stoneCoord;
 float grit(vec2 uv) {
   vec3 p = fract(vec3(uv.xyx)*vec3(.1031, .1030, .0973));
   p += dot(p,p.yzx+33.33);
   return fract((p.x+p.y)*p.z);
 }
 float vein(vec2 uv) {
   vec2 i=floor(uv);
   vec2 f=fract(uv);
   f=f*f*(3.0-2.0*f);
   return mix(
    mix(grit(i),grit(i+vec2(1.,0.)),f.x),
    mix(grit(i+vec2(0.,1.)),grit(i+vec2(1.,1.)),f.x),
    f.y);
 }
 ` +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec2 uvStone=stoneCoord.xz+stoneCoord.y*vec2(.61,.73);
 float erosion=vein(uvStone*2.5)*.31+vein(uvStone*11.)*.19;
 float grain=(grit(floor(uvStone*84.))-.5)*.22;
 diffuseColor.rgb *= .75 + erosion + grain;
 `,
      );
  };
  return material;
}

export function section(root: Group, name: string) {
  const group = new Group();
  group.name = name;
  root.add(group);
  return group;
}
