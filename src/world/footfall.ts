import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Mesh,
  Points,
  ShaderMaterial,
} from 'three';
import type { Point } from '../contracts';
import type { Site } from './palette';
import { tau, section, type Dice } from './stone';

interface Footprint extends Point {
  angle: number;
  foot: number;
  speed: number;
}

export class StrideTracker {
  private last?: Point;
  private phase = 0;
  private foot = -1;
  reset() {
    this.last = undefined;
    this.phase = 0;
    this.foot = -1;
  }
  walk(player: Point, dt: number, emit: (step: Footprint) => void) {
    const before = this.last;
    this.last = { x: player.x, z: player.z };
    if (!before || dt <= 0) return;
    const dx = player.x - before.x;
    const dz = player.z - before.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 2.7) {
      this.phase = 0;
      return;
    }
    if (distance < 0.001) return;
    const speed = distance / dt;
    const stride = Math.min(1.07, 0.53 + 0.083 * speed);
    const rate = distance / stride;
    const heading = Math.atan2(dx, dz);
    const step = (1 - this.phase) / rate;
    for (let f = step; f <= 1; f += 1 / rate) {
      const lateral = this.foot * 0.128;
      emit({
        x: before.x + dx * f + (dz / distance) * lateral,
        z: before.z + dz * f - (dx / distance) * lateral,
        foot: this.foot,
        angle: heading,
        speed,
      });
      this.foot *= -1;
    }
    this.phase = (this.phase + rate) % 1;
  }
}

const printVertex = `
 attribute float birth;
 uniform float now;
 uniform float duration;
 varying float fade;
 varying vec2 local;
 void main(){
  local=uv;
  fade=1.-smoothstep(.22,1.,(now-birth)/duration);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const printFragment = `
 uniform vec3 shadow;
 uniform vec3 ridge;
 varying float fade;
 varying vec2 local;
 void main(){
  float across=abs(local.x-.5);
  float height=local.y;
  float width=.338+.072*smoothstep(.21,.51,height);
  float top=length((local-vec2(.5,.67))*vec2(1.,1.62));
  float shoe=max(top-.419,across-width);
  float heel=max(abs(height-.235)-.122,across-.312);
  float edge=min(shoe,heel);
  float contour=1.-smoothstep(-.035,.04,edge);
  vec3 color=mix(shadow,ridge,smoothstep(-.099,.04,edge));
  gl_FragColor=vec4(color,.46*contour*fade);
  #include <colorspace_fragment>
 }
`;

const puffVertex = `
 attribute vec3 velocity;
 attribute vec3 variety;
 attribute float birth;
 uniform float now;
 varying float fade;
 varying vec3 pigment;
 void main(){
  float age=max(0.,now-birth);
  float t=age/variety.x;
  vec3 p=position+velocity*(1.-exp(-age*4.))*.27;
  p.y-=.27*age*age;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((1.+t*1.69)*variety.y/max(.41,-eye.z),1.,26.);
  pigment=color;
  fade=variety.z*(1.-smoothstep(.04,1.,t));
  if(t>=1.) gl_Position=vec4(-2.,-2.,-2.,1.);
 }
`;
const puffFragment = `
 varying float fade;
 varying vec3 pigment;
 void main() {
  float d=length(gl_PointCoord-.5);
  float v=1.-smoothstep(.09,.5,d);
  gl_FragColor=vec4(pigment,v*fade);
  #include <colorspace_fragment>
 }
`;

function dynamic(count: number, size: number) {
  const attribute = new Float32BufferAttribute(
    new Float32Array(count * size),
    size,
  );
  attribute.setUsage(DynamicDrawUsage);
  return attribute;
}

class Footprints {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private next = 0;
  private capacity = 22;
  private vertices = dynamic(this.capacity * 4, 3);
  private births = dynamic(this.capacity * 4, 1);
  private lifetime: number;
  private last = -Infinity;
  constructor(site: Site) {
    const geometry = new BufferGeometry();
    const indices: number[] = [];
    const uvs: number[] = [];
    for (let i = 0; i < this.capacity; i++) {
      const n = i * 4;
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('position', this.vertices);
    geometry.setAttribute('birth', this.births);
    geometry.setIndex(indices);
    this.lifetime = [2.21, 7.42, 3.52][site.stage];
    const shade = [0x423526, 0x385e82, 0x160f12][site.stage];
    const edge = [0x886546, 0xd1edf9, 0xb64127][site.stage];
    this.mesh = new Mesh(
      geometry,
      new ShaderMaterial({
        uniforms: {
          now: { value: 0 },
          duration: { value: this.lifetime },
          shadow: { value: new Color(shade) },
          ridge: { value: new Color(edge) },
        },
        vertexShader: printVertex,
        fragmentShader: printFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        forceSinglePass: true,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  place(step: Footprint, t: number) {
    const n = this.next * 4;
    const angle = step.angle + step.foot * 0.067;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    for (let i = 0; i < 4; i++) {
      const u = (i === 0 || i === 3 ? -1 : 1) * 0.097;
      const v = (i < 2 ? -1 : 1) * 0.204;
      this.vertices.setXYZ(
        n + i,
        step.x + c * u + s * v,
        0.084,
        step.z - s * u + c * v,
      );
      this.births.setX(n + i, t);
    }
    this.next = (this.next + 1) % this.capacity;
    this.vertices.needsUpdate = true;
    this.births.needsUpdate = true;
    this.last = t;
  }
  update(t: number) {
    this.mesh.visible = t - this.last < this.lifetime;
    this.mesh.material.uniforms.now.value = t;
  }
}

class Dust {
  readonly mesh: Points<BufferGeometry, ShaderMaterial>;
  private next = 0;
  private capacity = 79;
  private positions = dynamic(this.capacity, 3);
  private colors = dynamic(this.capacity, 3);
  private velocities = dynamic(this.capacity, 3);
  private births = dynamic(this.capacity, 1);
  private variety = dynamic(this.capacity, 3);
  private last = -Infinity;
  private rng: Dice;
  private pigment: Color;
  constructor(site: Site) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', this.positions);
    geometry.setAttribute('color', this.colors);
    geometry.setAttribute('velocity', this.velocities);
    geometry.setAttribute('birth', this.births);
    geometry.setAttribute('variety', this.variety);
    this.pigment = new Color([0xd2af7a, 0xcdf3ff, 0xf89361][site.stage]);
    this.rng = site.seed(772);
    this.mesh = new Points(
      geometry,
      new ShaderMaterial({
        uniforms: { now: { value: 0 } },
        vertexShader: puffVertex,
        fragmentShader: puffFragment,
        transparent: true,
        vertexColors: true,
        depthWrite: false,
      }),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    for (let i = 0; i < this.capacity; i++) {
      this.variety.setXYZ(i, 1, 1, 0);
    }
  }
  burst(step: Footprint, time: number) {
    const { rng, pigment } = this;
    const count = step.speed > 6 ? 11 : 6;
    for (let i = 0; i < count; i++) {
      const n = this.next;
      const theta = step.angle + tau * 0.5 + rng.range(-1.49, 1.49);
      const speed = rng.range(0.38, 1.73);
      this.positions.setXYZ(
        n,
        step.x + rng.range(-0.11, 0.114),
        0.118,
        step.z + rng.range(-0.076, 0.081),
      );
      this.velocities.setXYZ(
        n,
        speed * Math.sin(theta),
        rng.range(0.48, 1.28),
        speed * Math.cos(theta),
      );
      this.births.setX(n, time);
      this.variety.setXYZ(
        n,
        rng.range(0.27, 0.66),
        rng.range(11, 43),
        rng.range(0.14, 0.32),
      );
      const light = rng.range(0.58, 1.117);
      this.colors.setXYZ(
        n,
        pigment.r * light,
        pigment.g * light,
        pigment.b * light,
      );
      this.next = (n + 1) % this.capacity;
    }
    this.positions.needsUpdate = true;
    this.velocities.needsUpdate = true;
    this.colors.needsUpdate = true;
    this.variety.needsUpdate = true;
    this.births.needsUpdate = true;
    this.last = time;
  }
  update(time: number) {
    this.mesh.visible = time - this.last < 0.68;
    this.mesh.material.uniforms.now.value = time;
  }
}

export function tracks(site: Site) {
  const group = section(site.root, 'Pilgrim tracks');
  const prints = new Footprints(site);
  const puffs = new Dust(site);
  const stride = new StrideTracker();
  group.add(prints.mesh, puffs.mesh);
  site.effects.push((t, dt, player) => {
    stride.walk(player, dt, (step) => {
      prints.place(step, t);
      puffs.burst(step, t);
    });
    prints.update(t);
    puffs.update(t);
  });
}
