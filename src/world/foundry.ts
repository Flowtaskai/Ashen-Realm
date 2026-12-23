import {
  AdditiveBlending,
  DoubleSide,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import {
  Batch,
  type V,
  type Dice,
  point,
  along,
  radial,
  tau,
  section,
} from './stone';
import { roundel, planePoint, type Span } from './arches';
import type { Site } from './palette';
import type { LightKit } from './embers';

function chain(
  site: Site,
  metal: Batch,
  a: V,
  b: V,
  count: number,
  slack: number,
  size: number,
) {
  const { p } = site;
  const vector = b.clone().sub(a);
  const cross = point()
    .crossVectors(vector, point(0, 1, 0))
    .normalize();
  const down = point().crossVectors(cross, vector).normalize();
  function hook(f: number) {
    return along(a, b, f).add(point(0, -Math.sin(f * Math.PI) * slack, 0));
  }
  for (let i = 0; i < count; i++) {
    const start = hook((i - 0.11) / count);
    const end = hook((i + 1.11) / count);
    const u = hook((i + 0.24) / count);
    const v = hook((i + 0.76) / count);
    const offset = i % 2 === 0 ? cross : down;
    const ink = i % 4 === 0 ? p.brass : p.iron;
    const width = size * 0.34;
    for (const side of [-1, 1]) {
      const s = u.clone().addScaledVector(offset, size * side);
      const t = v.clone().addScaledVector(offset, size * side);
      metal.beam(start, s, width, width, ink, 4);
      metal.beam(s, t, width, width, ink, 4);
      metal.beam(t, end, width, width, ink, 4);
    }
  }
}

function spike(metal: Batch, a: V, b: V, radius: number, bend: V, site: Site) {
  const { p } = site;
  const root = along(a, b, 0.24).addScaledVector(bend, 0.37);
  const tip = along(a, b, 0.6).addScaledVector(bend, 0.61);
  metal.beam(a, root, radius, radius * 0.83, p.iron, 6, p.worn);
  metal.beam(root, tip, radius * 0.84, radius * 0.47, p.worn, 6, p.granite);
  metal.beam(tip, b, radius * 0.49, 0.008, p.granite, 6, p.trim);
}

function forgePylon(site: Site, metal: Batch, fire: Batch, x: number, z: number) {
  const { p } = site;
  const height = z === 8.5 ? 4.66 : z === -2 ? 5.51 : 4.9;
  metal.block(x, 0.196, z, 2.08, 0.45, 2.08, p.iron, 0, 0.28);
  metal.block(x, 0.51, z, 1.89, 0.21, 1.89, p.brass, 0, 0.164);
  metal.post(x, 0.611, z, 1.04, 0.86, 1.63, p.worn, 6);
  metal.post(x, 2.219, z, 1.01, 1.08, 0.24, p.iron, 6);
  metal.post(x, 2.44, z, 0.98, 1.01, 0.149, p.brass, 6);
  fire.post(x, 2.56, z, 0.614, 0.679, height - 2.56, p.fire, 8, p.core);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    const foot = radial(point(x, 2.52, z), a, 0.83);
    const tip = radial(point(x, height, z), a, 0.77);
    metal.beam(foot, tip, 0.198, 0.197, p.iron, 5, p.granite);
    const nail = radial(point(x, 2.243, z), a, 0.947);
    const end = radial(point(x, 2.33, z), a, 1.28);
    metal.beam(nail, end, 0.092, 0, p.trim, 4);
  }
  for (let i = 0; i < 3; i++) {
    const h = 2.841 + ((height - 3.181) * i) / 2;
    metal.post(x, h, z, 0.951, 0.951, 0.127, p.iron, 8);
  }
  metal.post(x, height, z, 1.08, 1.01, 0.214, p.iron, 6);
  metal.post(x, height + 0.21, z, 0.92, 0.88, 0.09, p.brass, 6);
  metal.post(x, height + 0.29, z, 0.88, 0.41, 0.49, p.granite, 6);
  metal.post(x, height + 0.78, z, 0.436, 0.229, 0.96, p.iron, 6);
  metal.post(x, height + 1.73, z, 0.32, 0, 1.62, p.trim, 6);
  for (const side of [-1, 1]) {
    spike(
      metal,
      point(x + side * 0.61, height + 0.1, z),
      point(x + side * 1.297, height + 2.32, z),
      0.279,
      point(side * 0.39, 0, 0),
      site,
    );
  }
  site.collide(x, z, 1.11);
}

function pillars(site: Site, metal: Batch, fire: Batch, lights: LightKit) {
  const links = new Batch();
  for (const side of [-1, 1]) {
    const x = side * 6.5;
    for (const z of [8.5, -2, -15]) {
      forgePylon(site, metal, fire, x, z);
      const top = z === 8.5 ? 4.66 : z === -2 ? 5.51 : 4.9;
      const level = top + 0.33;
      chain(
        site,
        links,
        point(x, level, z),
        point(side * 22, 8.7, z - 2.1),
        18,
        2.15,
        0.17,
      );
      if (z !== -15) {
        chain(
          site,
          links,
          point(x, level, z),
          point(x, z === 8.5 ? 5.84 : 5.23, z === 8.5 ? -2 : -15),
          17,
          1.47,
          0.149,
        );
      }
      const glow = lights.aura(
        site.root,
        point(x, 3.45, z + 0.54),
        site.p.fire,
        5.61,
        0.57,
      );
      site.effects.push((t) => {
        glow.material.opacity = 0.46 + 0.079 * Math.sin(t * 3.61 + side + z);
      });
    }
  }
  chain(
    site,
    links,
    point(-6.5, 6.61, -2),
    point(6.5, 6.61, -2),
    18,
    1.49,
    0.181,
  );
  links.build(site.root, site.lit, false, true);
}

function blade(
  site: Site,
  metal: Batch,
  fire: Batch,
  angle: number,
  center: V,
  length: number,
  width: number,
) {
  const { p } = site;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  function tip(u: number, v: number, w = 0) {
    return point(
      center.x + u * cos + v * sin,
      center.y + v * cos - u * sin,
      center.z + w,
    );
  }
  const tang = tip(0, 0, 0.07);
  const left = tip(-width, length * 0.77);
  const right = tip(width, length * 0.77);
  const apex = tip(0, length);
  const pommel = tip(0, -length * 0.35);
  const ridge = tip(0, length * 0.763, 0.42);
  metal.quad(tang, left, apex, ridge, p.worn);
  metal.quad(tang, ridge, apex, right, p.granite);
  metal.tri(tang, left, right, p.iron);
  metal.beam(tang, pommel, width * 0.23, width * 0.18, p.iron, 6);
  metal.beam(
    tip(-width * 1.55, 0),
    tip(width * 1.55, 0),
    width * 0.27,
    width * 0.27,
    p.brass,
    6,
  );
  for (const side of [-1, 1]) {
    const edge = tip(side * width * 1.55, 0);
    const hook = tip(side * width * 2.05, -length * 0.113);
    metal.beam(edge, hook, width * 0.28, 0, p.trim, 6);
    const line = tip(side * width * 0.13, length * 0.68, 0.419);
    fire.tri(tip(0, 0.26, 0.11), line, tip(0, length * 0.91, 0.21), p.fire);
  }
  const seal = tip(0, 0, 0.27);
  fire.beam(
    seal,
    seal.clone().add(point(0, 0, 0.21)),
    width * 0.41,
    0.058,
    p.core,
    6,
  );
}

function throne(site: Site, metal: Batch, fire: Batch) {
  const { p } = site;
  for (const side of [-1, 1]) {
    const x = side * 4.9;
    const z = -28;
    metal.block(x, 0.313, z, 2.91, 0.71, 2.91, p.worn, 0, 0.37);
    metal.block(x, 0.817, z, 2.51, 0.321, 2.51, p.iron, 0, 0.27);
    metal.block(x, 1.522, z, 2.29, 1.16, 2.29, p.granite, 0, 0.24);
    metal.block(x, 2.31, z, 2.45, 0.423, 2.45, p.iron, 0, 0.19);
    metal.block(x, 2.59, z, 2.29, 0.142, 2.29, p.brass, 0, 0.12);
    spike(
      metal,
      point(x, 2.651, z),
      point(side * 8.79, 13.29, z - 0.86),
      1.25,
      point(side * 1.58, 0, 0),
      site,
    );
    spike(
      metal,
      point(x + side * 0.38, 2.56, z),
      point(side * 10.04, 8.41, z - 0.61),
      0.83,
      point(side * 1.41, -1.27, 0),
      site,
    );
    spike(
      metal,
      point(x - side * 0.44, 2.63, z),
      point(side * 3.12, 6.03, z - 0.24),
      0.69,
      point(-side * 0.51, 0, 0),
      site,
    );
    const center = point(x, 1.32, z - 3.292);
    blade(site, metal, fire, side * 0.335, center, 12, 0.83);
    site.collide(x, z, 1.48);
  }
  for (let i = -2; i <= 2; i++) {
    const x = 1.71 * i;
    const angle = i * 0.071;
    blade(
      site,
      metal,
      fire,
      angle,
      point(x, 2.79, -31.426),
      14.269 - 1.38 * Math.abs(i),
      0.98,
    );
  }
  const backdrop = {
    x: 0,
    y: 7.67,
    z: -32.41,
    width: 10.5,
    rise: 8.7,
    yaw: 0,
  };
  roundel(metal, backdrop, 5.88, 0.292, 0.48, p.iron, 32);
  roundel(fire, backdrop, 5.695, 0.16, 0.146, p.fire, 32);
  roundel(metal, backdrop, 5.34, 0.33, 0.27, p.brass, 32);
  for (let i = 0; i < 28; i++) {
    const angle = (tau * i) / 28;
    const from = planePoint(
      backdrop,
      5.92 * Math.cos(angle),
      5.92 * Math.sin(angle),
    );
    const r = i % 2 === 0 ? 6.41 : 7.23;
    const to = planePoint(backdrop, r * Math.cos(angle), r * Math.sin(angle));
    metal.beam(from, to, 0.23, 0, p.trim, 4);
  }
}

function defense(site: Site, rng: Dice) {
  const { p } = site;
  const shore = new Batch();
  const hot = new Batch();
  for (let i = 0; i < 108; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const lateral = i < 64;
    const x = lateral ? side * rng.range(19.51, 21.24) : rng.range(-19, 19);
    const z = lateral
      ? rng.range(-31, 24)
      : side > 0
        ? rng.range(25.57, 28.63)
        : rng.range(-34, -31.51);
    const h = rng.range(0.249, 0.88);
    const radius = rng.range(0.64, 1.522);
    shore.post(x, -0.37, z, radius, radius, h, p.iron, 6, p.worn);
    hot.post(x, h - 0.37, z, radius * 0.95, radius * 0.95, 0.083, p.fire, 6);
    shore.post(
      x,
      h - 0.29,
      z,
      radius * 0.978,
      radius * 0.891,
      rng.range(0.12, 0.87),
      p.granite,
      6,
    );
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const x = side * rng.range(29.11, 38.94);
      const z = rng.range(-41, 38);
      const high = rng.range(3.11, 17.72);
      const radius = rng.range(1.28, 3.77);
      const a = point(x, -0.37, z);
      const b = point(
        x - side * rng.range(0.13, 3.41),
        high,
        z + rng.range(-1.39, 1.66),
      );
      shore.beam(a, b, radius, radius * 0.87, p.worn, 6, p.granite);
      const c = b.clone().add(point(side * 0.53, 0.33, 0));
      hot.beam(b, c, radius * 0.81, radius * 0.81, p.fire, 6);
      shore.beam(
        c,
        b.clone().add(point(0, high * 0.45, 0)),
        radius * 0.88,
        0.053,
        p.worn,
        6,
        p.peaks,
      );
    }
  }
  shore.build(site.root, site.lit, false, false);
  hot.build(site.root, site.bright, false, false);
}

const waterfallVertex = `
 varying vec2 flow;
 void main(){
  flow=uv;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const waterfallFragment = `
 uniform float now;
 varying vec2 flow;
 void main(){
  float h=flow.y+now*.37;
  float ridge=sin(flow.x*17.+sin(h*4.1));
  float river=sin(flow.x*38.+cos(h*12.+flow.x*7.74));
  float glint=sin(h*31.+flow.x*16.7+river);
  float heat=.51+.27*ridge+.18*river+.14*glint;
  float edge=smoothstep(.0,.19,min(flow.x,1.-flow.x));
  vec3 color=mix(vec3(.89,.031,.004),vec3(1.,.77,.05),heat);
  gl_FragColor=vec4(color,.74*edge);
  #include <colorspace_fragment>
 }
`;
function slagFalls(site: Site, lights: LightKit) {
  const stream = section(site.root, 'Falls of slag');
  const material = new ShaderMaterial({
    vertexShader: waterfallVertex,
    fragmentShader: waterfallFragment,
    uniforms: { now: { value: 0 } },
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
  const support = new Batch();
  for (const side of [-1, 1]) {
    for (const z of [-35, -21, -6, 8, 25]) {
      const x = side * (z === -35 ? 10.96 : 26.06);
      const height = 7.41 + Math.cos(z * 1.173) * 1.96;
      const yaw = z === -35 ? 0 : -side * 1.57;
      const plane = new Mesh(new PlaneGeometry(2.78, height + 0.62), material);
      plane.rotation.y = yaw;
      plane.position.set(x, height * 0.5 - 0.17, z);
      stream.add(plane);
      const brace: Span = { x, y: height, z, width: 2.46, yaw, rise: 1 };
      const head = planePoint(brace, 0, 0.19, -1.58);
      support.block(
        head.x,
        head.y,
        head.z,
        3.73,
        0.481,
        4.49,
        site.p.iron,
        yaw,
        0.178,
      );
      for (const margin of [-1, 1]) {
        const pier = planePoint(brace, 1.69 * margin, 0, -0.92);
        support.post(
          pier.x,
          -0.41,
          pier.z,
          0.73,
          0.66,
          height + 0.52,
          site.p.granite,
          6,
        );
        const rib = planePoint(brace, 1.69 * margin, 0.49, -0.69);
        support.post(rib.x, rib.y, rib.z, 0.73, 0, 2.31, site.p.iron, 6);
      }
      lights.aura(stream, point(x, 0.49, z), site.p.fire, 6.89, 0.72);
    }
  }
  support.build(stream, site.stone, false, false);
  site.effects.push((t) => {
    material.uniforms.now.value = t;
  });
}

export function citadelOfAsh(site: Site, lights: LightKit) {
  const steel = new Batch();
  const glow = new Batch();
  pillars(site, steel, glow, lights);
  throne(site, steel, glow);
  steel.build(site.root, site.stone);
  glow.build(site.root, site.bright, false, false);
  defense(site, site.seed(156));
  slagFalls(site, lights);
}
