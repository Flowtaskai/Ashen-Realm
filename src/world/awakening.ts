import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  LineSegments,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  type Group,
} from 'three';
import type { Site } from './palette';
import { point, radial, section, tint } from './stone';
import type { LightKit } from './embers';

export class SealTransition {
  open = false;
  elapsed = 0;
  settled = 0;
  private initialized = false;
  sync(open: boolean) {
    if (!this.initialized) {
      this.open = open;
      this.elapsed = open ? 8 : 0;
      this.settled = open ? 1 : 0;
      this.initialized = true;
      return;
    }
    if (this.open === open) return;
    this.elapsed = 0;
    this.settled = 0;
    this.open = open;
  }
  step(dt: number) {
    if (!this.open) return;
    this.elapsed += Math.max(0, dt);
    const t = Math.min(this.elapsed / 3.94, 1);
    this.settled = t * t * (3 - 2 * t);
  }
}

const floorVertex = `
 varying vec2 local;
 void main(){
  local=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const floorFragment = `
 uniform float age;
 uniform float time;
 uniform vec3 gold;
 uniform vec3 heart;
 varying vec2 local;
 void main(){
  float r=length(local);
  float theta=atan(local.y,local.x);
  float opening=age*7.;
  if(r>opening+1.)discard;
  float after=1.-smoothstep(.0,1.,abs(r-opening));
  float ring=1.-smoothstep(.025,.081,abs(r-4.61));
  float inner=1.-smoothstep(.018,.063,abs(r-2.01));
  float outer=1.-smoothstep(.026,.073,abs(r-6.98));
  float pulse=.54+.19*cos(theta*8.+time*2.);
  float crest=pow(max(0.,cos(theta*8.)),57.);
  float crestBand=1.-smoothstep(.0,.591,abs(r-3.55));
  float shape=ring+inner+outer+crest*crestBand;
  float edge=clamp(after*.61+shape*pulse,0.,1.);
  vec3 color=mix(gold,heart,after);
  gl_FragColor=vec4(color,edge);
  #include <colorspace_fragment>
 }
`;

function court(site: Site, root: Group) {
  const geometry = new PlaneGeometry(15.2, 15.2);
  const uniforms = {
    age: { value: 0 },
    time: { value: 0 },
    gold: { value: new Color(site.p.crest) },
    heart: { value: new Color(site.p.core) },
  };
  const material = new ShaderMaterial({
    uniforms,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
    side: DoubleSide,
    forceSinglePass: true,
    vertexShader: floorVertex,
    fragmentShader: floorFragment,
  });
  const seal = new Mesh(geometry, material);
  seal.rotation.x = -Math.PI * 0.5;
  seal.position.set(0, 0.089, -20);
  root.add(seal);
  site.effects.push((time) => {
    uniforms.age.value = site.seal.elapsed;
    uniforms.time.value = time;
  });
}

const pathVertex = `
 attribute float offset;
 varying vec2 local;
 varying float light;
 uniform float age;
 uniform float now;
 void main(){
  local=uv;
  light=smoothstep(.0,.68,age-offset*.083);
  float drift=cos(offset*.69-now*3.);
  light*=.64+.27*drift;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const pathFragment = `
 uniform vec3 color;
 varying vec2 local;
 varying float light;
 void main(){
   float u=abs(local.x-.5)*2.;
   float d=abs(local.y-(.78-.53*u));
   float alpha=(1.-smoothstep(.046,.119,d))*light;
   float edge=1.-smoothstep(.61,1.,u);
   gl_FragColor=vec4(color,alpha*edge);
   #include <colorspace_fragment>
 }
`;
function waymarks(site: Site, root: Group) {
  const positions: number[] = [];
  const uv: number[] = [];
  const offsets: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < 19; i++) {
    const z = -7.8 - i * 1.042;
    const width = i < 11 ? 1.272 : 1.86;
    const depth = 0.637;
    const index = i * 4;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      positions.push((u - 0.5) * width, 0.093, z - (v - 0.5) * depth);
      uv.push(u, v);
      offsets.push(i);
    }
    indices.push(index, index + 1, index + 2, index, index + 2, index + 3);
  }
  const path = new BufferGeometry();
  path.setAttribute('position', new Float32BufferAttribute(positions, 3));
  path.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  path.setAttribute('offset', new Float32BufferAttribute(offsets, 1));
  path.setIndex(indices);
  const material = new ShaderMaterial({
    uniforms: {
      color: { value: new Color(site.p.crest) },
      age: { value: 0 },
      now: { value: 0 },
    },
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
    vertexShader: pathVertex,
    fragmentShader: pathFragment,
  });
  const directions = new Mesh(path, material);
  root.add(directions);
  site.effects.push((t) => {
    material.uniforms.age.value = site.seal.elapsed;
    material.uniforms.now.value = t;
  });
}

const covenantVertex = `
 attribute vec3 destination;
 attribute vec3 motion;
 uniform float age;
 varying float glow;
 varying vec3 energy;
 void main(){
  float t=clamp((age-motion.x)/motion.y,0.,1.);
  float u=t*t*(3.-2.*t);
  float lift=sin(t*3.14159);
  vec3 p=mix(position,destination,u);
  p.y+=lift*motion.z;
  p.x+=lift*sin(t*7.+position.x)*1.29;
  vec4 view=modelViewMatrix*vec4(p,1.);
  glow=smoothstep(.0,.17,t)*(1.-smoothstep(.69,1.,t));
  energy=color;
  gl_Position=projectionMatrix*view;
  gl_PointSize=clamp(88./max(1.,-view.z),2.,26.);
 }
`;
const covenantFragment = `
 varying float glow;
 varying vec3 energy;
 void main(){
  float d=length(gl_PointCoord-.5);
  float halo=(1.-smoothstep(.0,.49,d))*.7;
  float core=(1.-smoothstep(.0,.164,d));
  gl_FragColor=vec4(energy,(halo+core)*glow);
  #include <colorspace_fragment>
 }
`;

function ascent(site: Site, root: Group) {
  const rng = site.seed(667);
  const positions: number[] = [];
  const colors: number[] = [];
  const targets: number[] = [];
  const motion: number[] = [];
  for (let i = 0; i < 167; i++) {
    const theta = rng.angle();
    const seed = radial(point(0, 0.106, -20), theta, rng.range(0.29, 6.83));
    const destination = rng.angle();
    const radius = rng.range(2.33, 2.73);
    const c = tint(rng.pick([site.p.crest, site.p.core, site.p.fire]), 1.21);
    positions.push(seed.x, seed.y, seed.z);
    colors.push(c.r, c.g, c.b);
    targets.push(
      radius * Math.cos(destination),
      2.85 + radius * Math.sin(destination),
      -27.86,
    );
    motion.push(rng.range(0, 0.91), rng.range(1.19, 2.53), rng.range(0.71, 3.77));
  }
  const motes = new BufferGeometry();
  motes.setAttribute('position', new Float32BufferAttribute(positions, 3));
  motes.setAttribute('destination', new Float32BufferAttribute(targets, 3));
  motes.setAttribute('motion', new Float32BufferAttribute(motion, 3));
  motes.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const spark = new ShaderMaterial({
    uniforms: { age: { value: 0 } },
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: covenantVertex,
    fragmentShader: covenantFragment,
  });
  const points = new Points(motes, spark);
  points.frustumCulled = false;
  root.add(points);
  site.effects.push(() => {
    points.visible = site.seal.elapsed < 3.55;
    spark.uniforms.age.value = site.seal.elapsed;
  });
}

const rainVertex = `
 attribute vec3 drift;
 uniform float now;
 uniform float strength;
 varying float light;
 void main(){
  vec3 p=position;
  float h=mod(p.y-now*drift.x,14.);
  p.y=h+drift.y;
  p.x+=.086*h+drift.y*.108;
  light=strength*drift.z*smoothstep(.0,.67,h);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }
`;
const rainFragment = `
 varying float light;
 void main(){
  gl_FragColor=vec4(.69,.83,1.,light);
  #include <colorspace_fragment>
 }
`;

function releaseRain(site: Site, root: Group) {
  const rng = site.seed(762);
  const positions: number[] = [];
  const drift: number[] = [];
  for (let i = 0; i < 1443; i++) {
    const x = rng.range(-20, 20);
    const y = rng.range(0.031, 14);
    const z = rng.range(-31, 25);
    const length = rng.range(0.136, 0.529);
    const speed = rng.range(8.7, 13.64);
    positions.push(x, y, z, x, y, z);
    drift.push(speed, 0, 0.38, speed, length, 0.046);
  }
  const rain = new BufferGeometry();
  rain.setAttribute('position', new Float32BufferAttribute(positions, 3));
  rain.setAttribute('drift', new Float32BufferAttribute(drift, 3));
  const material = new ShaderMaterial({
    uniforms: {
      strength: { value: 0 },
      now: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    vertexShader: rainVertex,
    fragmentShader: rainFragment,
  });
  const lines = new LineSegments(rain, material);
  lines.frustumCulled = false;
  root.add(lines);
  site.effects.push((t) => {
    material.uniforms.strength.value = site.seal.settled;
    material.uniforms.now.value = t;
  });
}

export function awakening(site: Site, lights: LightKit) {
  const root = section(site.root, 'Restored covenant');
  root.visible = false;
  const halo = lights.aura(root, point(0, 0.422, -20), site.p.crest, 6.28, 0.2);
  site.effects.push(() => {
    root.visible = site.seal.open;
    const ratio = site.seal.elapsed / 1.22;
    halo.visible = ratio < 1;
    halo.scale.setScalar(4 + ratio * 11.74);
    halo.material.opacity = 0.29 * Math.sin(Math.min(1, ratio) * Math.PI);
  });
  court(site, root);
  waymarks(site, root);
  ascent(site, root);
  if (site.stage === 2) releaseRain(site, root);
}
