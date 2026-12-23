import {
  Bone,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
  ShapeUtils,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector2,
  Vector3,
} from 'three';

export type Point = [x: number, y: number, z: number];
export type Profile = [
  height: number,
  width: number,
  depth: number,
  z?: number,
  x?: number,
];
export type Outline = [number, number][];
export interface Surface {
  tint: Color;
  metal: number;
  roughness: number;
  light: number;
}

export function dye(hex: number, metal = 0, roughness = 0.7, light = 0): Surface {
  return { tint: new Color(hex), metal, roughness, light };
}

export function shade(source: Surface, intensity: number): Surface {
  return { ...source, tint: source.tint.clone().multiplyScalar(intensity) };
}

export const iron = dye(0x364653, 0.56, 0.37);
export const silver = dye(0xc7d4dc, 0.58, 0.29);
export const brass = dye(0xd29950, 0.57, 0.38);
export const gilt = dye(0xffce79, 0.48, 0.25);
export const bronze = dye(0x8d572e, 0.53, 0.41);
export const soot = dye(0x181b22, 0.14, 0.8);
export const charcoal = dye(0x273135, 0.1, 0.95);
export const hide = dye(0x492c22, 0.08, 0.75);
export const russet = dye(0x81503a, 0.12, 0.71);
export const ivory = dye(0xdcc298, 0.06, 0.6);
export const bone = dye(0xa58d72, 0.03, 0.78);
export const wine = dye(0x680d1b, 0.02, 0.89);
export const velvet = dye(0xab1929, 0.02, 0.8);
export const scarlet = dye(0xe73626, 0.03, 0.7);
export const amber = dye(0xffb329, 0.11, 0.29, 1.6);
export const blue = dye(0x53e9ff, 0.12, 0.26, 1.8);
export const ruby = dye(0xff3114, 0.07, 0.31, 1.9);
export const pearl = dye(0xffebac, 0.15, 0.23, 1.65);

interface Joint {
  index: number;
  origin: Vector3;
  parent: number;
}

const TAU = Math.PI * 2;

/**
 * Model each piece in the coordinate system of its joint. Bind positions are
 * accumulated just once, so all bones share a single skinned draw.
 */
export class Forge {
  private points: number[] = [];
  private color: number[] = [];
  private finish: number[] = [];
  private indices: number[] = [];
  private joints: number[] = [];
  private weights: number[] = [];
  private skeleton: Bone[] = [];
  private frames = new Map<Bone, Joint>();
  private frame: Joint = { index: 0, origin: new Vector3(), parent: 0 };
  private blend = 0;
  private local = new Vector3();
  private mirror = 1;
  readonly base = this.joint(null, 'pelvis', [0, 0.94, 0]);

  joint(parent: Bone | null, name: string, position: Point): Bone {
    const joint = new Bone();
    joint.name = name;
    joint.position.set(...position);
    const origin = joint.position.clone();
    const anchor = parent ? this.frames.get(parent) : undefined;
    if (parent && anchor) {
      origin.add(anchor.origin);
      parent.add(joint);
    }
    this.frames.set(joint, {
      index: this.skeleton.length,
      origin,
      parent: anchor?.index ?? 0,
    });
    this.skeleton.push(joint);
    return joint;
  }

  on(bone: Bone) {
    const frame = this.frames.get(bone);
    if (!frame) throw new Error('Cannot model geometry on another skeleton');
    this.frame = frame;
    this.blend = 0;
    this.mirror = 1;
    this.local.set(0, 0, 0);
    return this;
  }

  offset(x = 0, y = 0, z = 0) {
    this.local.set(x, y, z);
    return this;
  }

  reflect(side: number) {
    this.mirror = side;
    return this;
  }

  parentWeight(amount: number) {
    this.blend = amount;
    return this;
  }

  vertex(p: Point, s: Surface, brightness = 1) {
    const v = this.points.length / 3;
    const { origin, index, parent } = this.frame;
    this.points.push(
      origin.x + this.local.x + p[0] * this.mirror,
      origin.y + this.local.y + p[1],
      origin.z + this.local.z + p[2],
    );
    this.color.push(
      s.tint.r * brightness,
      s.tint.g * brightness,
      s.tint.b * brightness,
    );
    this.finish.push(s.metal, s.roughness, s.light);
    this.joints.push(index, parent, 0, 0);
    this.weights.push(1 - this.blend, this.blend, 0, 0);
    return v;
  }

  face(i: number, j: number, k: number) {
    if (this.mirror === 1) this.indices.push(i, j, k);
    else this.indices.push(i, k, j);
  }

  tri(a: Point, b: Point, c: Point, s: Surface) {
    this.face(this.vertex(a, s), this.vertex(b, s), this.vertex(c, s));
  }

  stitch(a: number, b: number, c: number, d: number) {
    this.face(a, b, c);
    this.face(a, c, d);
  }

  quad(a: Point, b: Point, c: Point, d: Point, s: Surface) {
    this.stitch(
      this.vertex(a, s),
      this.vertex(b, s),
      this.vertex(c, s),
      this.vertex(d, s),
    );
  }

  private bridge(lower: number[], upper: number[], reversed = false) {
    for (let n = 0; n < lower.length; n++) {
      const next = (n + 1) % lower.length;
      if (reversed) this.stitch(lower[n], lower[next], upper[next], upper[n]);
      else this.stitch(lower[n], upper[n], upper[next], lower[next]);
    }
  }

  /** Elliptical rings from bottom to top. Caps have their own hard normals. */
  loft(s: Surface, rings: Profile[], sides = 10, closed = true, angle = 0) {
    let prev: number[] = [];
    const ring = (row: Profile, brightness: number) => {
      const [y, rx, rz, z = 0, x = 0] = row;
      const vertices: number[] = [];
      for (let i = 0; i < sides; i++) {
        const t = angle + (TAU * i) / sides;
        vertices.push(
          this.vertex(
            [x + rx * Math.cos(t), y, z + rz * Math.sin(t)],
            s,
            brightness,
          ),
        );
      }
      return vertices;
    };
    for (const [j, row] of rings.entries()) {
      const current = ring(row, 0.84 + (0.16 * j) / (rings.length - 1));
      if (j > 0) this.bridge(prev, current);
      prev = current;
    }
    if (!closed) return;
    const bottom = ring(rings[0], 0.73);
    const top = ring(rings[rings.length - 1], 1);
    for (let i = 1; i < sides - 1; i++) {
      this.face(bottom[0], bottom[i], bottom[i + 1]);
      this.face(top[0], top[i + 1], top[i]);
    }
  }

  band(
    s: Surface,
    y: number,
    rx: number,
    rz: number,
    h: number,
    z = 0,
    x = 0,
    sides = 12,
  ) {
    this.loft(
      s,
      [
        [y - h / 2, rx * 0.96, rz * 0.96, z, x],
        [y - h * 0.28, rx, rz, z, x],
        [y + h * 0.29, rx, rz, z, x],
        [y + h / 2, rx * 0.95, rz * 0.95, z, x],
      ],
      sides,
    );
  }

  orb(s: Surface, [x, y, z]: Point, [rx, ry, rz]: Point, sides = 10, rows = 6) {
    const rings: Profile[] = [];
    for (let j = 0; j <= rows; j++) {
      const lat = Math.PI * (j / rows - 0.5);
      const r = Math.max(0.005, Math.cos(lat));
      rings.push([y + ry * Math.sin(lat), rx * r, rz * r, z, x]);
    }
    this.loft(s, rings, sides, false);
  }

  /** A tapered tube with parallel-transported frames, also used for horns. */
  sweep(s: Surface, path: Point[], radii: number[], sides = 6, close = true) {
    const points = path.map((p) => new Vector3(...p));
    let normal = new Vector3(1, 0, 0);
    let bottom: number[] = [];
    let prev: number[] = [];
    for (let j = 0; j < points.length; j++) {
      const p = points[j];
      const a = points[Math.max(0, j - 1)];
      const b = points[Math.min(j + 1, points.length - 1)];
      const axis = new Vector3().subVectors(b, a).normalize();
      if (Math.abs(normal.dot(axis)) > 0.997) {
        normal =
          Math.abs(axis.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(0, 0, 1);
      }
      const binormal = new Vector3().crossVectors(axis, normal).normalize();
      normal.crossVectors(binormal, axis).normalize();
      const radius = radii[Math.min(j, radii.length - 1)];
      const ring: number[] = [];
      for (let i = 0; i < sides; i++) {
        const angle = (TAU * i) / sides;
        const v = p
          .clone()
          .addScaledVector(normal, radius * Math.cos(angle))
          .addScaledVector(binormal, radius * Math.sin(angle));
        ring.push(
          this.vertex(
            [v.x, v.y, v.z],
            s,
            0.83 + (0.17 * j) / (points.length - 1),
          ),
        );
      }
      if (j > 0) this.bridge(prev, ring, true);
      else bottom = ring;
      prev = ring;
    }
    if (close) {
      for (let i = 1; i < sides - 1; i++) {
        this.face(bottom[0], bottom[i + 1], bottom[i]);
        this.face(prev[0], prev[i], prev[i + 1]);
      }
    }
  }

  rod(s: Surface, a: Point, b: Point, r: number, tip = r, sides = 7) {
    this.sweep(s, [a, b], [r, tip], sides);
  }

  /** A bevelled slab, traced on the XY plane, front facing -Z. */
  relief(s: Surface, points: Outline, z: number, depth: number, bevel = 0.07) {
    const poly = points.map(([x, y]) => new Vector2(x, y));
    const center = new Vector2();
    for (const p of poly) center.add(p);
    center.multiplyScalar(1 / poly.length);
    if (ShapeUtils.isClockWise(poly)) poly.reverse();
    const ring = (inset: number, height: number, k: number) =>
      poly.map((p) =>
        this.vertex(
          [
            p.x + (center.x - p.x) * inset,
            p.y + (center.y - p.y) * inset,
            height,
          ],
          s,
          k,
        ),
      );
    const front = ring(bevel, z, 1);
    const back = ring(0, z + depth, 0.78);
    for (const [a, b, c] of ShapeUtils.triangulateShape(poly, [])) {
      this.face(front[c], front[b], front[a]);
      this.face(back[a], back[b], back[c]);
    }
    const lower = ring(bevel, z, 1.21);
    const upper = ring(0, z + depth * 0.29, 1.03);
    this.bridge(lower, upper, true);
    this.bridge(ring(0, z + depth * 0.29, 0.83), ring(0, z + depth, 0.71), true);
  }

  gem(s: Surface, [x, y, z]: Point, rx: number, ry: number, depth: number) {
    const tip = this.vertex([x, y, z - depth], s, 1.5);
    const right = this.vertex([x + rx, y, z], s, 0.85);
    const left = this.vertex([x - rx, y, z], s, 0.73);
    const top = this.vertex([x, y + ry, z], s, 1.4);
    const bottom = this.vertex([x, y - ry, z], s, 0.65);
    this.face(tip, top, right);
    this.face(tip, right, bottom);
    this.face(tip, bottom, left);
    this.face(tip, left, top);
  }

  rivet(s: Surface, x: number, y: number, z: number, r = 0.012) {
    this.orb(s, [x, y, z], [r, r, r], 6, 4);
  }

  build(material: MeshStandardMaterial) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.points, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.color, 3));
    geometry.setAttribute('finish', new Float32BufferAttribute(this.finish, 3));
    geometry.setAttribute('skinIndex', new Uint16BufferAttribute(this.joints, 4));
    geometry.setAttribute(
      'skinWeight',
      new Float32BufferAttribute(this.weights, 4),
    );
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingBox();
    const model = new SkinnedMesh(geometry, material);
    model.add(this.base);
    model.updateMatrixWorld(true);
    model.bind(new Skeleton(this.skeleton));
    model.castShadow = true;
    model.receiveShadow = true;
    // Include the largest attack arc and fluttering cape in one cheap bound.
    geometry.computeBoundingSphere();
    model.boundingSphere = geometry.boundingSphere!.clone();
    model.boundingSphere.radius = Math.max(3, model.boundingSphere.radius);
    return model;
  }
}

/**
 * An authored broad sky reflection keeps metal readable even in levels
 * lit only by hemisphere and sun. Finish channels are metal, roughness, glow.
 */
export function actorMaterial() {
  const m = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 1,
    side: DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `
        #include <common>
        attribute vec3 finish;
        varying vec3 vFinish;
      `,
      )
      .replace(
        '#include <color_vertex>',
        `
        #include <color_vertex>
        vFinish=finish;
      `,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
        #include <common>
        varying vec3 vFinish;
      `,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `
        #include <metalnessmap_fragment>
        roughnessFactor=vFinish.g;
        metalnessFactor=vFinish.r;
        totalEmissiveRadiance+=diffuseColor.rgb*vFinish.b;
      `,
      )
      .replace(
        '#include <lights_fragment_end>',
        `
        #include <lights_fragment_end>
        vec3 viewDir=normalize(vViewPosition);
        vec3 reflected=reflect(-viewDir,normal);
        vec3 envDir=inverseTransformDirection(reflected,viewMatrix);
        float sky=smoothstep(-.2,.25,envDir.y);
        float glint=pow(max(0.,dot(envDir,normalize(vec3(-.5,.27,.7)))),18.);
        float rim=pow(1.-clamp(dot(normal,viewDir),0.,1.),3.);
        vec3 env=mix(vec3(.11,.073,.05),vec3(.57,.72,.95),sky);
        env+=vec3(1.,.88,.65)*(glint*2.2+rim*.45);
        reflectedLight.indirectSpecular+=metalnessFactor*diffuseColor.rgb*env;
        reflectedLight.indirectSpecular+=rim*vec3(.032,.047,.068);
      `,
      );
  };
  return m;
}
