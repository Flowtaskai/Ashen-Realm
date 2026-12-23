import {
  DoubleSide,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Color,
} from 'three';
import type { Site } from './palette';
import {
  Batch,
  point,
  radial,
  tau,
  tint,
  mix,
  section,
  type Dice,
} from './stone';
import { arch, planePoint, type Span } from './arches';

const lakeVertex = `
 varying vec2 tile;
 #include <fog_pars_vertex>
 void main(){
  tile=position.xy;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }
`;
const lakeFragment = `
 uniform float time;
 uniform vec3 shallow;
 uniform vec3 glimmer;
 uniform vec3 deep;
 varying vec2 tile;
 #include <fog_pars_fragment>
 void main(){
   vec2 p=tile*vec2(.57,1.41);
   float x=sin(p.x+time*.32+sin(p.y*.61+time*.69));
   float y=cos(p.y*1.72+cos(p.x*1.87+time*.67));
   float swell=sin(p.y*2.78+time*.63+y);
   float sparkle=pow(max(0.,cos(4.17*p.y+x+y)),11.);
   vec3 water=mix(deep,shallow,.33+.19*x+.13*swell);
   water+=glimmer*sparkle*max(0.,x)*.34;
   gl_FragColor=vec4(water,1.);
   #include <colorspace_fragment>
   #include <fog_fragment>
 }
`;

function flood(site: Site) {
  const { p } = site;
  const uniforms = {
    ...UniformsUtils.clone(UniformsLib.fog),
    time: { value: 0 },
    shallow: { value: new Color(p.shallow) },
    glimmer: { value: new Color(p.sun) },
    deep: { value: new Color(p.river).multiplyScalar(0.64) },
  };
  const water = new Mesh(
    new PlaneGeometry(134, 134),
    new ShaderMaterial({
      uniforms,
      vertexShader: lakeVertex,
      fragmentShader: lakeFragment,
      side: DoubleSide,
      fog: true,
    }),
  );
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(0, -1.187, -4);
  site.root.add(water);
  site.effects.push((t) => {
    uniforms.time.value = t;
  });
}

function stairs(site: Site, b: Batch, front: Span, width: number, rng: Dice) {
  const { p } = site;
  for (let row = 0; row < 7; row++) {
    const count = Math.ceil(width / 1.3);
    const w = width / count;
    for (let i = 0; i < count; i++) {
      const at = planePoint(
        front,
        (i - (count - 1) * 0.5) * w,
        -0.137 - row * 0.173,
        -0.46 - row * 0.457,
      );
      b.block(
        at.x,
        at.y - 0.12,
        at.z,
        w - 0.022,
        0.36,
        0.529,
        tint(p.granite, rng.range(0.74, 1.14)),
        front.yaw,
        0.051,
        rng.range(-0.047, 0.041),
      );
    }
  }
}

function quay(site: Site, b: Batch, rng: Dice) {
  const { p } = site;
  const edges: Span[] = [
    {
      x: 18.61,
      y: 0,
      z: -3,
      width: 55.34,
      rise: 1,
      yaw: -Math.PI / 2,
    },
    {
      x: -18.61,
      y: 0,
      z: -3,
      width: 55.34,
      rise: 1,
      yaw: Math.PI / 2,
    },
    {
      x: 0,
      y: 0,
      z: 24.59,
      width: 37.91,
      rise: 1,
      yaw: Math.PI,
    },
    {
      x: 0,
      y: 0,
      z: -30.66,
      width: 37.91,
      rise: 1,
      yaw: 0,
    },
  ];
  for (const edge of edges) {
    const n = Math.floor(edge.width / 2.07);
    const width = edge.width / n;
    const front = edge.z === -3;
    b.block(edge.x, -0.9, edge.z, edge.width, 1.65, 1.74, p.worn, edge.yaw, 0.03);
    for (let i = 0; i < n; i++) {
      const offset = (i - (n - 1) / 2) * width;
      const at = planePoint(edge, offset, 0);
      const broken = rng.next() < 0.31;
      if (front && Math.abs(offset) < 4.18) continue;
      if (!front && Math.abs(offset) < 3.19) continue;
      const ink = tint(p.granite, rng.range(0.68, 1.14));
      b.block(at.x, 0.064, at.z, width - 0.042, 0.29, 1.21, ink, edge.yaw, 0.085);
      if (broken) {
        const u = planePoint(edge, offset + rng.range(-0.3, 0.3), 0.21, -0.15);
        b.boulder(rng, u.x, u.y, u.z, 0.61, 0.32, 0.49, ink, 6);
        continue;
      }
      const ledge = planePoint(edge, offset, 0.362, -0.109);
      b.block(
        ledge.x,
        ledge.y,
        ledge.z,
        width - 0.053,
        0.327,
        0.87,
        ink,
        edge.yaw,
        0.072,
      );
      b.block(
        ledge.x,
        0.572,
        ledge.z,
        width - 0.043,
        0.127,
        0.91,
        p.paving,
        edge.yaw,
        0.052,
      );
      if (i % 3 === 1) {
        b.post(ledge.x, 0.638, ledge.z, 0.341, 0.289, 0.431, p.worn, 6);
        b.post(ledge.x, 1.068, ledge.z, 0.367, 0.319, 0.084, p.brass, 6);
      }
    }
    if (front) stairs(site, b, edge, 8.29, rng);
    if (!front) stairs(site, b, edge, 6.33, rng);
  }
}

function colonnade(
  site: Site,
  stone: Batch,
  rng: Dice,
  origin: Span,
  count: number,
) {
  const { p } = site;
  const half = count * 0.5;
  const w = origin.width / count;
  const h = origin.rise;
  for (let i = 0; i <= count; i++) {
    const start = planePoint(origin, w * (i - half), 0);
    stone.block(
      start.x,
      h * 0.5 - 1.07,
      start.z,
      1.41,
      h + 2.14,
      1.62,
      p.worn,
      origin.yaw,
      0.17,
    );
    stone.block(
      start.x,
      h + 0.187,
      start.z,
      1.74,
      0.397,
      1.95,
      p.granite,
      origin.yaw,
      0.114,
    );
    if (i === count) continue;
    const at = planePoint(origin, w * (i - half + 0.5), h + 0.37);
    const collapsed = rng.next() < 0.31;
    const opening = {
      x: at.x,
      y: at.y,
      z: at.z,
      width: w - 1.37,
      rise: w * 0.46,
      yaw: origin.yaw,
    };
    arch(stone, rng, {
      opening,
      divisions: 5,
      ribs: [
        { inner: 0, outer: 0.119, thickness: 1.28, ink: p.paving },
        { inner: 0.119, outer: 0.71, thickness: 1.09, ink: p.granite },
      ],
      damage: collapsed ? [0.47, 0.69] : [1, 1],
    });
    if (collapsed) continue;
    const top = at.y + opening.rise + 0.54;
    stone.block(at.x, top, at.z, w, 0.446, 1.63, p.worn, origin.yaw, 0.03);
    stone.block(
      at.x,
      top + 0.29,
      at.z,
      w - 0.031,
      0.147,
      1.71,
      p.paving,
      origin.yaw,
      0.046,
    );
    for (let j = 0; j < 3; j++) {
      const notch = planePoint(
        origin,
        w * (i - half + 0.16 + j / 3),
        top + 0.764,
      );
      stone.block(
        notch.x,
        notch.y,
        notch.z,
        1.02,
        0.83,
        1.34,
        p.granite,
        origin.yaw,
        0.072,
      );
    }
  }
}

interface BellTower {
  x: number;
  z: number;
  height: number;
  scale: number;
  tilt: number;
}
function bronzeBell(site: Site, tower: BellTower) {
  const { p } = site;
  const { x, z, height: h, scale: s } = tower;
  const pivot = section(site.root, 'Bell of the drowned');
  pivot.position.set(x, h + 4.13 * s, z);
  pivot.scale.setScalar(s);
  const cast = new Batch();
  const lip = mix(p.brass, p.granite, 0.39);
  cast.post(0, -0.623, 0, 0.174, 0.136, 0.644, p.iron, 6);
  cast.post(0, -0.773, 0, 0.48, 0.28, 0.232, p.trim, 12);
  cast.post(0, -1.08, 0, 0.801, 0.511, 0.329, p.brass, 12);
  cast.post(0, -1.758, 0, 0.866, 0.789, 0.696, lip, 12);
  cast.post(0, -2.062, 0, 1.012, 0.854, 0.311, p.brass, 12);
  cast.post(0, -2.172, 0, 1.073, 1.041, 0.132, p.trim, 12);
  cast.post(0, -2.476, 0, 0.114, 0.114, 0.304, p.iron, 6);
  cast.post(0, -2.684, 0, 0.103, 0.239, 0.218, p.iron, 8);
  cast.post(0, -2.477, 0, 0.237, 0.112, 0.183, p.iron, 8);
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    const top = radial(point(0, -1.19, 0), a, 0.811);
    const mid = radial(point(0, -1.482, 0), a, 0.87);
    const low = radial(point(0, -1.714, 0), a, 0.88);
    cast.beam(top, mid, 0.012, 0.097, p.trim, 4);
    cast.beam(mid, low, 0.097, 0.012, p.trim, 4);
  }
  cast.build(pivot, site.lit, false, false);
  site.effects.push((t) => {
    pivot.rotation.z =
      (1 - site.seal.settled) * (0.317 * Math.sin(t * 2.33 + x) + tower.tilt);
  });
}

function belfry(site: Site, stone: Batch, tower: BellTower) {
  const { p } = site;
  const { x, z, height: h, scale: s } = tower;
  const w = s * 4.41;
  stone.block(x, h * 0.5 - 1, z, w, h + 2, w, p.worn, 0, s * 0.34);
  stone.block(
    x,
    h + 0.21 * s,
    z,
    w * 1.13,
    s * 0.49,
    w * 1.13,
    p.granite,
    0,
    s * 0.21,
  );
  stone.block(
    x,
    h + 0.524 * s,
    z,
    w * 1.053,
    s * 0.19,
    w * 1.053,
    p.paving,
    0,
    s * 0.18,
  );
  for (const dx of [-1, 1]) {
    for (const dz of [-1, 1]) {
      const u = x + dx * 1.733 * s;
      const v = z + dz * 1.733 * s;
      stone.post(u, h + 0.62 * s, v, 0.54 * s, 0.432 * s, 3.69 * s, p.granite, 8);
      stone.post(u, h + 4.31 * s, v, 0.45 * s, 0.647 * s, 0.467 * s, p.paving, 8);
    }
  }
  stone.block(
    x,
    h + 4.82 * s,
    z,
    w * 1.184,
    s * 0.498,
    w * 1.184,
    p.granite,
    0,
    s * 0.26,
  );
  stone.post(x, h + 5.063 * s, z, s * 3.16, s * 1.277, s * 2.244, p.worn, 4);
  stone.post(x, h + 7.294 * s, z, s * 1.261, 0, s * 4.16, p.brass, 4, p.trim);
  bronzeBell(site, tower);
}

function aqueducts(site: Site, rng: Dice) {
  const stone = new Batch();
  for (const side of [-1, 1]) {
    colonnade(
      site,
      stone,
      rng,
      {
        x: 31 * side,
        y: 0,
        z: -2.71,
        width: 61.23,
        rise: side === 1 ? 2.31 : 3.72,
        yaw: 1.57,
      },
      8,
    );
    belfry(site, stone, {
      x: side * 31,
      z: side === 1 ? -12.17 : 11.37,
      height: side === 1 ? 9.27 : 11.49,
      scale: side === 1 ? 1.28 : 1.119,
      tilt: 0.06 * side,
    });
  }
  colonnade(
    site,
    stone,
    rng,
    {
      x: 0,
      y: 0,
      z: 35.66,
      width: 58.34,
      rise: 3.52,
      yaw: 0,
    },
    7,
  );
  colonnade(
    site,
    stone,
    rng,
    {
      x: 0,
      y: 0,
      z: -39.17,
      width: 51.71,
      rise: 1.51,
      yaw: 0,
    },
    7,
  );
  belfry(site, stone, {
    x: 1.21,
    z: 34.82,
    height: 8.29,
    scale: 1.53,
    tilt: -0.11,
  });
  stone.build(site.root, site.lit, false, false);
}

export function cloister(site: Site) {
  const rng = site.seed(377);
  const edge = new Batch();
  flood(site);
  quay(site, edge, rng);
  edge.build(site.root, site.stone, false, true);
  aqueducts(site, rng);
}
