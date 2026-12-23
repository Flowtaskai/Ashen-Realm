import {
  AdditiveBlending,
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  OctahedronGeometry,
  RingGeometry,
  Scene,
  SphereGeometry,
  Vector3,
} from 'three';
import type { Point } from '../contracts';
import type { Battle } from '../game/battle';
import { Enemy, type Impact, type Missile, type Feedback } from '../game/model';
import { strike } from '../game/moves';
import { clamp } from '../game/math';

interface Mote {
  origin: Vector3;
  velocity: Vector3;
  rotation: number;
  spin: number;
  scale: number;
  born: number;
  span: number;
  gravity: number;
  color: Color;
}
const styles: Record<
  Impact,
  {
    color: number;
    gravity: number;
    speed: number;
    spread: number;
    count: number;
    span: number;
  }
> = {
  sword: {
    color: 0xffd177,
    gravity: 3,
    speed: 2,
    spread: 1.2,
    count: 11,
    span: 0.26,
  },
  blood: {
    color: 0xff7f39,
    gravity: 10,
    speed: 4,
    spread: 0.4,
    count: 23,
    span: 0.4,
  },
  parry: {
    color: 0xffffbf,
    gravity: 6,
    speed: 6,
    spread: 0.35,
    count: 43,
    span: 0.5,
  },
  heal: {
    color: 0x60ffc3,
    gravity: -2,
    speed: 1.2,
    spread: 0.85,
    count: 29,
    span: 0.93,
  },
  magic: {
    color: 0xffce5e,
    gravity: 3,
    speed: 8,
    spread: 1.4,
    count: 90,
    span: 0.57,
  },
  frost: {
    color: 0x84e8ff,
    gravity: 9,
    speed: 3,
    spread: 1,
    count: 24,
    span: 0.84,
  },
  embers: {
    color: 0xff6941,
    gravity: -1,
    speed: 2,
    spread: 0.8,
    count: 17,
    span: 0.68,
  },
  gold: {
    color: 0xfbd587,
    gravity: -1,
    speed: 1.3,
    spread: 1,
    count: 31,
    span: 1.1,
  },
  guard: {
    color: 0xe5f9ff,
    gravity: 9,
    speed: 3.5,
    spread: 0.27,
    count: 15,
    span: 0.43,
  },
  death: {
    color: 0xf0883a,
    gravity: -1.2,
    speed: 1.9,
    spread: 0.55,
    count: 42,
    span: 1.6,
  },
  roll: {
    color: 0xcca671,
    gravity: 4,
    speed: 1.7,
    spread: 0.75,
    count: 9,
    span: 0.53,
  },
  rage: {
    color: 0xff4432,
    gravity: -4,
    speed: 2.6,
    spread: 1.7,
    count: 66,
    span: 0.75,
  },
  level: {
    color: 0xffdf76,
    gravity: -6,
    speed: 1.6,
    spread: 1.4,
    count: 76,
    span: 1.22,
  },
  shock: {
    color: 0xff603f,
    gravity: 4.4,
    speed: 6,
    spread: 2,
    count: 65,
    span: 0.58,
  },
};

export class Sparks {
  private particles: Mote[] = [];
  private readonly temp = new Object3D();
  private readonly color = new Color();
  private mesh = new InstancedMesh(
    new OctahedronGeometry(1),
    new MeshBasicMaterial({
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    540,
  );
  constructor(scene: Scene) {
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.renderOrder = 3;
    scene.add(this.mesh);
  }
  emit(type: Impact, location: Point, yaw: number, time: number) {
    const style = styles[type];
    const blade = type === 'sword';
    for (let i = 0; i < style.count; i++) {
      const angle = blade
        ? yaw + (Math.random() - 0.5) * 2.6
        : Math.random() * Math.PI * 2;
      const radius = blade ? 2.15 : Math.random() * style.spread;
      const dx = -Math.sin(angle);
      const dz = -Math.cos(angle);
      const y =
        type === 'roll'
          ? 0.05
          : type === 'shock' || type === 'magic'
            ? 0.12
            : type === 'death'
              ? Math.random() * 1.8
              : 0.96;
      const speed = (0.2 + Math.random() * 0.8) * style.speed;
      this.particles.push({
        origin: new Vector3(
          location.x + dx * radius,
          y,
          location.z + dz * radius,
        ),
        velocity: new Vector3(
          dx * speed,
          (Math.random() - 0.23) * speed + 0.53,
          dz * speed,
        ),
        rotation: Math.random() * Math.PI,
        spin: Math.random() * 4 - 2,
        scale: 0.025 + Math.random() * 0.042,
        born: time,
        gravity: style.gravity,
        span: style.span * (0.68 + Math.random() * 0.6),
        color: new Color(style.color).lerp(
          new Color(0xfff9e4),
          Math.random() * 0.26,
        ),
      });
    }
    if (this.particles.length > 540)
      this.particles.splice(0, this.particles.length - 540);
  }
  update(time: number) {
    let n = 0;
    const temp = this.temp;
    for (const p of this.particles) {
      const age = time - p.born;
      if (age > p.span) continue;
      const fraction = 1 - age / p.span;
      this.particles[n] = p;
      temp.position.copy(p.origin).addScaledVector(p.velocity, age);
      temp.position.y -= 0.5 * p.gravity * age * age;
      temp.rotation.set(p.rotation + p.spin * age, p.rotation * 2, p.rotation);
      const size = p.scale * fraction;
      temp.scale.set(size, size * 2.64, size);
      temp.updateMatrix();
      this.mesh.setMatrixAt(n, temp.matrix);
      this.mesh.setColorAt(
        n,
        this.color.copy(p.color).multiplyScalar(1.9 * fraction),
      );
      n++;
    }
    this.particles.length = n;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  clear() {
    this.particles = [];
    this.mesh.count = 0;
  }
}

function translucent(color: number, opacity: number, glow = false) {
  return new MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: DoubleSide,
    blending: glow ? AdditiveBlending : NormalBlending,
  });
}
type Surface = Mesh<BufferGeometry, MeshBasicMaterial>;
interface Flare {
  surface: Surface;
  born: number;
  life: number;
  radius: number;
  blade: boolean;
  yaw: number;
}
function release(surface: Surface) {
  surface.removeFromParent();
  surface.geometry.dispose();
  surface.material.dispose();
}
function slashGeometry() {
  const coords: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const width = Math.sin(t * Math.PI) * 0.53;
    const a = (t - 0.5) * 2.68;
    for (const r of [2.25, 2.25 - width]) {
      coords.push(-Math.sin(a) * r, (t - 0.5) * 0.66, -Math.cos(a) * r);
    }
    const v = i * 2;
    if (i) idx.push(v - 2, v - 1, v, v, v - 1, v + 1);
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(coords), 3));
  geo.setIndex(idx);
  return geo;
}

// A decal is built at the beginning of a windup, then rotated with the attacker.
class Signal {
  root = new Group();
  private plates: Surface[] = [];
  constructor(public enemy: Enemy) {
    const spec = strike(enemy.move);
    const color = spec.unblockable ? 0xff3b23 : 0xff9d36;
    switch (spec.shape) {
      case 'mark':
        for (const spot of enemy.marks)
          this.disc(spot, spec.reach, Math.PI, color);
        break;
      case 'nova':
        this.disc({ x: 0, z: 0 }, spec.reach, Math.PI, color);
        break;
      case 'arc':
        this.disc({ x: 0, z: 0 }, spec.reach, spec.halfAngle, color);
        break;
      case 'shot': {
        const count = spec.projectiles ?? 1;
        for (let i = 0; i < count; i++)
          this.lane(
            spec.reach,
            0.075,
            (i - (count - 1) / 2) * (spec.spread ?? 0),
            color,
          );
        break;
      }
      case 'charge':
        this.lane(spec.reach, enemy.radius + 0.42, 0, color);
        break;
    }
  }
  private add(geometry: BufferGeometry, color: number) {
    const mesh = new Mesh(geometry, translucent(color, 0.25));
    this.root.add(mesh);
    this.plates.push(mesh);
    return mesh;
  }
  private lane(length: number, width: number, yaw: number, color: number) {
    const geometry = new BufferGeometry();
    geometry.setAttribute(
      'position',
      new BufferAttribute(
        new Float32Array([
          -width,
          0,
          0,
          width,
          0,
          0,
          -width,
          0,
          -length,
          width,
          0,
          -length,
        ]),
        3,
      ),
    );
    geometry.setIndex([0, 1, 2, 2, 1, 3]);
    const lane = this.add(geometry, color);
    lane.rotation.y = yaw;
    lane.position.y = 0.093;
  }
  private disc(at: Point, radius: number, half: number, color: number) {
    for (const inner of [0, radius - 0.085]) {
      const layer = this.add(
        new RingGeometry(inner, radius, 56, 1, Math.PI / 2 - half, half * 2),
        color,
      );
      layer.rotation.x = -Math.PI / 2;
      layer.position.set(at.x, 0.083 + (inner ? 0.01 : 0), at.z);
    }
  }
  update() {
    const e = this.enemy;
    if (strike(e.move).shape !== 'mark') {
      this.root.position.set(e.x, 0, e.z);
      this.root.rotation.y = e.yaw;
    }
    const f = clamp(e.progress / 0.52, 0, 1);
    for (let i = 0; i < this.plates.length; i++) {
      this.plates[i].material.opacity =
        i % 2 ? 0.7 + f * 0.3 : 0.13 + f * f * 0.32;
    }
  }
  dispose() {
    this.root.removeFromParent();
    this.plates.forEach(release);
  }
}
export class Effects {
  private signals = new Map<Enemy, Signal>();
  private flares: Flare[] = [];
  private bolts = new Map<Missile, Group>();
  private bead = new SphereGeometry(0.135, 8, 6);
  private tail = new OctahedronGeometry(0.13);
  private core = translucent(0xfff8db, 0.99, true);
  private warm = translucent(0xff5925, 0.87, true);
  private cool = translucent(0x58bbff, 0.89, true);
  private friendly = translucent(0xffce66, 0.92, true);
  private particles: Sparks;
  constructor(private scene: Scene) {
    this.particles = new Sparks(scene);
  }
  event(
    event: Extract<Feedback, { type: 'spark' }>,
    time: number,
    extra: boolean,
  ) {
    const { effect, at, yaw, size } = event;
    if (extra) this.particles.emit(effect, at, yaw, time);
    const blade = effect === 'sword';
    if (
      !blade &&
      !['shock', 'magic', 'heal', 'parry', 'level', 'rage'].includes(effect)
    )
      return;
    const geometry = blade ? slashGeometry() : new RingGeometry(0.913, 1, 72);
    const surface = new Mesh(
      geometry,
      translucent(styles[effect].color, 0.8, true),
    );
    surface.position.set(at.x, blade ? 1.05 : 0.135, at.z);
    if (!blade) surface.rotation.x = -Math.PI / 2;
    surface.renderOrder = 2;
    this.scene.add(surface);
    this.flares.push({
      surface,
      born: time,
      life: blade ? 0.21 : 0.55,
      radius: size,
      blade,
      yaw,
    });
  }
  private missile(m: Missile, frost: boolean) {
    const group = new Group();
    const material = m.reflected ? this.friendly : frost ? this.cool : this.warm;
    const center = new Mesh(this.bead, this.core);
    group.add(center);
    const shell = new Mesh(this.tail, material);
    shell.scale.set(1.58, 1.58, 5);
    shell.position.z = 0.26;
    group.add(shell);
    this.scene.add(group);
    this.bolts.set(m, group);
    return group;
  }
  update(game: Battle, time: number) {
    this.particles.update(time);
    this.flares = this.flares.filter((f) => {
      const t = (time - f.born) / f.life;
      const mesh = f.surface;
      if (t >= 1) {
        release(mesh);
        return false;
      }
      mesh.material.opacity = 0.87 * (1 - t * t);
      if (f.blade) {
        mesh.rotation.y = f.yaw + 0.62 - t * 1.24;
        mesh.scale.setScalar(f.radius * (0.85 + t * 0.26));
      } else mesh.scale.setScalar(f.radius * (1 - Math.pow(1 - t, 3)));
      return true;
    });
    for (const [e, signal] of this.signals) {
      if (e.phase !== 'windup') {
        signal.dispose();
        this.signals.delete(e);
      }
    }
    for (const e of game.enemies) {
      if (e.phase !== 'windup') continue;
      if (!this.signals.has(e)) {
        const signal = new Signal(e);
        this.signals.set(e, signal);
        this.scene.add(signal.root);
      }
      this.signals.get(e)!.update();
    }
    for (const [m, obj] of this.bolts) {
      if (!game.missiles.includes(m)) {
        obj.removeFromParent();
        this.bolts.delete(m);
      }
    }
    for (const m of game.missiles) {
      const obj = this.bolts.get(m) ?? this.missile(m, game.stage === 1);
      obj.position.set(m.x, 1, m.z);
      obj.rotation.y = m.yaw;
      if (m.reflected) (obj.children[1] as Mesh).material = this.friendly;
    }
  }
  clear() {
    this.particles.clear();
    this.flares.forEach((f) => release(f.surface));
    this.flares = [];
    for (const signal of this.signals.values()) signal.dispose();
    this.signals.clear();
    for (const bolt of this.bolts.values()) bolt.removeFromParent();
    this.bolts.clear();
  }
}
