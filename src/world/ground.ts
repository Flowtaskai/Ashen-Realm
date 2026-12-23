import {
  DoubleSide,
  MeshPhongMaterial,
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UniformsUtils,
  UniformsLib,
} from 'three';
import { Batch, point, radial, tau, tint, mix, type V, type Dice } from './stone';
import type { Site } from './palette';

function splinter(
  rng: Dice,
  web: Batch,
  cursor: V,
  angle: number,
  count: number,
  width: number,
  depth: number,
) {
  for (let i = 0; i < count; i++) {
    const bend = angle + rng.range(-0.46, 0.46);
    const length = rng.range(0.19, 1.09);
    const next = radial(cursor, bend, length);
    if (Math.abs(next.x) > 18 || next.z < -30 || next.z > 24) break;
    const d = (width * (count - i)) / count;
    const edge = radial(cursor, bend + 1.57, d);
    const lip = radial(next, bend + 1.57, d * 0.79);
    const shade = depth === 0 ? 0xb4e1ed : 0x7dbddf;
    web.quad(cursor, edge, lip, next, [0x618cae, shade, shade, 0x46739b]);
    if (depth < 2 && rng.next() < 0.28) {
      splinter(
        rng,
        web,
        next,
        bend + rng.sign() * 0.73,
        rng.int(2, 6),
        d * 0.59,
        depth + 1,
      );
    }
    cursor = next;
  }
}

function lake(site: Site, group: Group) {
  const { p } = site;
  const rng = site.seed(814);
  const water = new Batch();
  const web = new Batch();
  const n = 31;
  const m = 43;
  const grid = Array.from({ length: n }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      const x = (i - 15) * 1.36 + rng.range(-0.28, 0.28);
      const z = (j - 21) * 1.39 - 3.5 + rng.range(-0.33, 0.33);
      const y = rng.range(-0.107, -0.036);
      const drift = Math.min(1, (Math.abs(x) / 15) ** 2);
      const deep = mix(p.river, p.shallow, rng.range(0.17, 0.51));
      return {
        point: point(x, y, z),
        color: mix(deep, p.paving, drift * 0.85),
      };
    }),
  );
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < m - 1; j++) {
      const a = grid[i][j];
      const b = grid[i][j + 1];
      const c = grid[i + 1][j + 1];
      const d = grid[i + 1][j];
      water.quad(a.point, b.point, c.point, d.point, [
        a.color,
        b.color,
        c.color,
        d.color,
      ]);
    }
  }
  const mirror = new MeshPhongMaterial({
    side: DoubleSide,
    vertexColors: true,
    shininess: 52,
    specular: 0xa4f3ff,
    emissive: 0x112d45,
  });
  const time = { value: 0 };
  mirror.onBeforeCompile = (program) => {
    program.uniforms.iceTime = time;
    program.vertexShader =
      'varying vec2 shore;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nshore=position.xz;',
      );
    program.fragmentShader =
      'varying vec2 shore; uniform float iceTime;\n' +
      program.fragmentShader.replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    float v=shore.x*1.67+shore.y*.41;
    float h=sin(shore.y*.91+iceTime*.21)*1.6;
    float glint=pow(max(0.,cos(v+h+iceTime*.33)),12.);
    float thin=pow(max(0.,sin(shore.x*2.47-shore.y*.84+h)),13.);
    diffuseColor.rgb+=vec3(.062,.21,.26)*glint*thin;
   `,
      );
  };
  water.build(group, mirror, false, true);
  site.effects.push((t) => {
    time.value = t;
  });
  for (let i = 0; i < 35; i++) {
    const center = point(rng.range(-16, 16), -0.031, rng.range(-28, 22));
    const n = rng.int(2, 6);
    const phase = rng.angle();
    for (let j = 0; j < n; j++) {
      splinter(
        rng,
        web,
        center,
        phase + (tau * j) / n,
        rng.int(5, 13),
        rng.range(0.019, 0.045),
        0,
      );
    }
  }
  web.build(group, site.lit, false, true);
}

function floes(site: Site, group: Group) {
  const rng = site.seed(350);
  const { p } = site;
  const field = new Batch();
  for (let i = 0; i < 690; i++) {
    const x = rng.range(-19, 19);
    const z = rng.range(-30, 24);
    if (Math.hypot(x, z + 20) < 7.2) continue;
    const lane = Math.abs(x) < 3.61;
    if (lane && rng.next() < 0.83) continue;
    const center = point(x, rng.range(-0.026, 0.028), z);
    const size = lane ? rng.range(0.21, 0.61) : rng.range(0.41, 1.56);
    const sides = rng.int(5, 8);
    const phase = rng.angle();
    const angles = Array.from(
      { length: sides },
      (_, j) => phase + (tau * j) / sides,
    );
    const low = angles.map((a) => radial(center, a, size, -0.114));
    const high = angles.map((a) =>
      radial(center, a, size * rng.range(0.71, 0.93), 0.057),
    );
    field.prism(low, high, tint(p.high, rng.range(0.68, 1.04)), p.shallow);
  }
  field.build(group, site.lit, false, true);
}

export function glacier(site: Site, group: Group) {
  lake(site, group);
  floes(site, group);
}

const magmaVertex = `
 varying vec2 lavaPosition;
 #include <fog_pars_vertex>
 void main(){
  lavaPosition=position.xy;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }
`;
const magmaFragment = `
 uniform float now;
 varying vec2 lavaPosition;
 #include <fog_pars_fragment>
 void main(){
  vec2 p=lavaPosition;
  p.y+=now*.24;
  float ripple=sin(p.x*1.94+sin(p.y*1.75+now*.76));
  float flow=cos(5.16*p.x+sin(p.y*2.31)+ripple*.86);
  float crust=cos(p.y*8.+ripple+flow*.61);
  float heat=.46+.21*ripple+.27*flow+.16*crust;
  vec3 red=vec3(.76,.022,.003);
  vec3 yellow=vec3(1.24,.61,.057);
  vec3 lava=mix(red,yellow,smoothstep(.21,.97,heat));
  gl_FragColor=vec4(lava,1.);
  #include <colorspace_fragment>
  #include <fog_fragment>
 }
`;

function magma(site: Site, group: Group) {
  const uniforms = { ...UniformsUtils.clone(UniformsLib.fog), now: { value: 0 } };
  const glow = new ShaderMaterial({
    vertexShader: magmaVertex,
    fragmentShader: magmaFragment,
    fog: true,
    uniforms,
  });
  const pool = new Mesh(new PlaneGeometry(96, 102), glow);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -0.179;
  group.add(pool);
  site.effects.push((time) => {
    uniforms.now.value = time;
  });
}

function basalt(site: Site, group: Group) {
  const { p } = site;
  const rng = site.seed(369);
  const slab = new Batch();
  const r = 0.977;
  const width = Math.sqrt(3) * r;
  const depth = 1.5 * r;
  for (let row = -21; row <= 17; row++) {
    for (let col = -12; col <= 12; col++) {
      const x = (col + (row % 2) * 0.5) * width;
      const z = row * depth;
      const elbow = rng.range(-0.07, 0.055);
      const y = Math.hypot(x, z + 20) < 7.15 ? -0.019 : elbow;
      const radius = r * rng.range(0.909, 0.992);
      const center = point(x, y, z);
      const phase = rng.range(-0.075, 0.075);
      const base: V[] = [];
      const edge: V[] = [];
      const upper: V[] = [];
      const ink = tint(mix(p.worn, p.granite, rng.next()), rng.range(0.91, 1.29));
      for (let i = 0; i < 6; i++) {
        const a = phase + (tau * i) / 6;
        base.push(radial(center, a, radius, -0.39));
        edge.push(radial(center, a, radius, -0.071));
        upper.push(radial(center, a, radius - 0.081));
      }
      for (let i = 0; i < 6; i++) {
        const j = (i + 1) % 6;
        const heat = tint(p.fire, rng.range(0.78, 1.14));
        const crust = tint(ink, 0.79);
        slab.quad(base[i], base[j], edge[j], edge[i], [heat, heat, crust, crust]);
        slab.quad(edge[i], edge[j], upper[j], upper[i], [crust, crust, ink, ink]);
        slab.tri(upper[i], upper[j], center, ink);
      }
    }
  }
  slab.build(group, site.stone, false, true);
}

function procession(site: Site, group: Group) {
  const rng = site.seed(791);
  const { p } = site;
  const causeway = new Batch();
  const trim = new Batch();
  for (let row = 0; row < 27; row++) {
    const z = 24 - row * 1.41;
    for (const side of [-1, 1]) {
      const x = 1.72 * side;
      const ink = tint(p.granite, rng.range(0.69, 1.18));
      causeway.block(
        x,
        -0.076,
        z,
        3.34,
        0.287,
        1.324,
        ink,
        rng.range(-0.021, 0.021),
        0.167,
      );
      causeway.block(side * 3.48, -0.048, z, 0.17, 0.22, 1.19, p.brass, 0, 0.045);
      trim.block(side * 3.48, 0.068, z, 0.061, 0.017, 1.13, p.fire);
      if (row % 3 !== 1) continue;
      const mark = point(side * 0.841, 0.074, z + 0.32);
      const end = point(side * 2.71, 0.074, z - 0.34);
      const tip = point(side * 2.89, 0.074, z - 0.36);
      causeway.tri(mark, end, end.clone().add(point(0, 0, 0.27)), p.brass);
      trim.tri(tip, end, end.clone().add(point(0, 0, 0.27)), p.fire);
    }
  }
  causeway.build(group, site.stone, false, true);
  trim.build(group, site.bright, false, false);
}

export function foundry(site: Site, group: Group) {
  magma(site, group);
  basalt(site, group);
  procession(site, group);
}
