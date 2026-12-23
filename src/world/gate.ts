import {
  Color,
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
} from 'three';
import { Batch, radial, tau, tint, point, section, along } from './stone';
import type { Site } from './palette';
import { LightKit } from './embers';
import { roundel } from './arches';

const openingVertex = `
varying vec2 vGate;
void main(){
 vGate=uv*2.-1.;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;

const openingFragment = `
uniform float now;
uniform vec3 base;
uniform vec3 light;
uniform float strength;
varying vec2 vGate;

float ripple(vec2 v, float phase){
 return sin(v.x+sin(v.y*1.3+phase))*cos(v.y+cos(v.x*.73-phase));
}
void main(){
 float r=length(vGate);
 float t=now*.75;
 float a=atan(vGate.y,vGate.x);
 float swirl=sin(a*3.-r*12.+t);
 float ridges=ripple(vGate*5.+vec2(swirl,0.),t*.4);
 float flow=ripple(vGate*12.+ridges*1.8,t);
 float arc=sin(r*39.-flow*2.-ridges+t*3.);
 float edge=pow(max(r,0.),5.);
 float mist=.46+.19*ridges+.24*flow+.11*arc;
 float aura=max(0.,1.-r*1.2);
 vec3 color=mix(base,light,clamp(edge+.29*mist,0.,1.));
 color+=light*(mist*mist*.71+aura*aura*1.23);
 float border=smoothstep(.0,.043,1.-r);
 gl_FragColor=vec4(color,strength*border);
 #include <colorspace_fragment>
}`;
function curtain(site: Site, parent: Group) {
  const glow = new Color(site.p.crest);
  const material = new ShaderMaterial({
    uniforms: {
      now: { value: 0 },
      base: { value: new Color(site.p.fog).multiplyScalar(0.43) },
      light: { value: glow },
      strength: { value: 0.88 },
    },
    depthWrite: false,
    transparent: true,
    side: DoubleSide,
    vertexShader: openingVertex,
    fragmentShader: openingFragment,
  });
  const disc = new Mesh(new CircleGeometry(2.83, 64), material);
  parent.add(disc);
  site.effects.push((t) => {
    material.uniforms.now.value = t;
  });
}

function sigils(site: Site, parent: Group) {
  const { p } = site;
  const inner = section(parent, 'Inner runes');
  const ring = new Batch();
  const seed = site.seed(178);
  const count = 32;
  const span = { x: 0, y: 0, z: 0.02, width: 0, rise: 0, yaw: 0 };
  roundel(ring, span, 2.27, 0.028, 0.035, p.crest, 48);
  roundel(ring, span, 2.62, 0.017, 0.035, p.core, 48);
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count;
    const middle = point(0, 0, 0.074);
    const dir = point(Math.cos(a), Math.sin(a), 0);
    const tangent = point(-dir.y, dir.x, 0);
    const ink = tint(p.crest, seed.range(0.74, 1.4));
    function knot(distance: number, x: number) {
      return middle
        .clone()
        .addScaledVector(dir, distance)
        .addScaledVector(tangent, x);
    }
    if (i % 4 === 0) {
      ring.quad(
        knot(2.13, 0),
        knot(2.41, 0.097),
        knot(2.89, 0),
        knot(2.41, -0.097),
        p.core,
      );
      continue;
    }
    ring.beam(knot(2.34, 0), knot(2.57, 0), 0.017, 0.018, ink, 4);
    const sign = seed.sign();
    ring.beam(knot(2.38, 0), knot(2.526, 0.087 * sign), 0.013, 0.013, ink, 4);
    if (seed.next() < 0.52) {
      ring.beam(knot(2.57, 0), knot(2.47, -0.068 * sign), 0.014, 0.014, ink, 4);
    }
  }
  ring.build(inner, site.bright, false, false);
  site.effects.push((t) => {
    inner.rotation.z = t * 0.18;
  });
}

function starLock(site: Site, group: Group) {
  const { p } = site;
  const steel = new Batch();
  const light = new Batch();
  const face = { x: 0, y: 0, z: 0.01, width: 0, rise: 0, yaw: 0 };
  // The chains meet behind the brass lock, leaving the runes in front readable.
  for (const side of [-1, 1]) {
    for (const offset of [-1, 1]) {
      const start = point(0, 0, -0.23);
      const end = point(side * 3.66, offset * 2.64, -0.21);
      for (let i = 0; i < 15; i++) {
        const a = along(start, end, i / 15);
        const b = along(start, end, (i + 1) / 15);
        const mid = along(a, b, 0.5);
        const v =
          i % 2 === 0
            ? point(-offset * 0.061, side * 0.083, 0)
            : point(0, 0, 0.093);
        const c = mid.clone().add(v);
        const d = mid.clone().sub(v);
        const ink = i % 3 === 0 ? p.brass : p.iron;
        steel.beam(a, c, 0.047, 0.048, ink, 5);
        steel.beam(c, b, 0.047, 0.048, ink, 5);
        steel.beam(b, d, 0.047, 0.048, ink, 5);
        steel.beam(d, a, 0.047, 0.048, ink, 5);
      }
    }
  }
  steel.beam(point(0, 0, -0.29), point(0, 0, 0), 0.921, 0.93, p.iron, 16);
  roundel(steel, face, 0.74, 0.137, 0.143, p.brass, 24);
  roundel(light, { ...face, z: 0.094 }, 0.79, 0.036, 0.041, p.crest, 24);
  for (let i = 0; i < 8; i++) {
    const angle = (tau * i) / 8;
    function ray(length: number, w: number) {
      return point(
        Math.cos(angle) * length + Math.sin(angle) * w,
        Math.sin(angle) * length - Math.cos(angle) * w,
        0.138,
      );
    }
    steel.quad(
      ray(0.13, 0),
      ray(0.33, -0.117),
      ray(0.68, 0),
      ray(0.33, 0.117),
      p.trim,
    );
  }
  light.beam(point(0, 0, 0.113), point(0, 0, 0.27), 0.19, 0.02, p.core, 6);
  steel.build(group, site.lit, false, true);
  light.build(group, site.bright, false, false);
}

function crown(site: Site, group: Group) {
  const ornament = section(group, 'Ember Crown');
  const { p } = site;
  const hoop = new Batch();
  const gems = new Batch();
  hoop.post(0, -0.38, 0, 0.584, 0.594, 0.243, p.brass, 12);
  hoop.post(0, -0.41, 0, 0.618, 0.618, 0.076, p.trim, 12);
  hoop.post(0, -0.176, 0, 0.628, 0.628, 0.074, p.trim, 12);
  for (let i = 0; i < 12; i++) {
    const angle = (tau * i) / 12;
    const a = radial(point(0, -0.15, 0), angle, 0.594);
    const b = radial(point(0, -0.15, 0), angle + tau / 12, 0.594);
    const h = i % 2 === 0 ? 0.617 : 0.278;
    const tip = radial(point(0, h, 0), angle + tau / 24, 0.777);
    const ridge = radial(point(0, 0.011, 0), angle + tau / 24, 0.681);
    hoop.tri(a, ridge, tip, p.trim);
    hoop.tri(ridge, b, tip, p.brass);
    const socket = radial(point(0, -0.262, 0), angle + tau / 24, 0.582);
    const gem = radial(point(0, -0.262, 0), angle + tau / 24, 0.691);
    gems.beam(socket, gem, 0.079, 0.033, p.core, 6, p.fire);
  }
  hoop.build(ornament, site.lit, false, true);
  gems.build(ornament, site.bright, false, false);
  ornament.position.z = 0.73;
  site.effects.push((t) => {
    ornament.rotation.y = t * 0.79;
    ornament.rotation.x = 0.23 * Math.sin(t * 0.9);
    ornament.position.y = 0.16 * Math.sin(t * 1.51);
  });
}

export function gate(site: Site, lights: LightKit) {
  const root = section(site.root, 'The northern gate');
  root.position.set(0, 2.85, -28);
  const { p } = site;
  const ring = new Batch();
  const glow = new Batch();
  const span = { x: 0, y: 0, z: 0, width: 0, rise: 0, yaw: 0 };
  roundel(ring, span, 2.74, 0.37, 0.36, p.worn, 44);
  roundel(ring, { ...span, z: 0.21 }, 2.73, 0.12, 0.189, p.brass, 44);
  roundel(ring, { ...span, z: 0.23 }, 3.04, 0.09, 0.169, p.trim, 44);
  roundel(glow, { ...span, z: 0.27 }, 2.91, 0.06, 0.05, p.crest, 44);
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16;
    const dir = point(Math.cos(a), Math.sin(a), 0);
    const inner = dir.clone().multiplyScalar(2.78);
    const outer = dir.clone().multiplyScalar(3.38);
    inner.z = outer.z = 0.279;
    ring.beam(inner, outer, 0.143, 0.08, p.brass, 5);
    const middle = dir.clone().multiplyScalar(2.954);
    middle.z = 0.41;
    glow.beam(
      middle,
      middle.clone().add(point(0, 0, 0.112)),
      0.081,
      0,
      p.core,
      5,
    );
  }
  ring.build(root, site.stone, false, true);
  glow.build(root, site.bright, false, false);
  const open = section(root, 'Unbound gate');
  const closed = section(root, 'Locked gate');
  starLock(site, closed);
  curtain(site, open);
  sigils(site, open);
  if (site.stage === 2) crown(site, open);
  const pulse = lights.aura(open, point(0, 0, 0.24), p.crest, 9.53, 0.58);
  lights.stain(root, 0, 0, 8.77, 0.37, p.fire, true).position.y = -2.76;
  site.effects.push((t) => {
    pulse.material.opacity = 0.64 + Math.sin(t * 1.6) * 0.103;
  });
  open.visible = false;
  return (unsealed: boolean) => {
    open.visible = unsealed;
    closed.visible = !unsealed;
  };
}
