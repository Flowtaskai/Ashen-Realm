import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Sprite,
  SpriteMaterial,
} from 'three';
import {
  Batch,
  point,
  tint,
  mix,
  tau,
  radial,
  section,
  type V,
  type Ink,
} from './stone';
import type { Site } from './palette';

type GradientStop = [number, number];
function softGradient(stops: GradientStop[]) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
  for (const [at, alpha] of stops) {
    g.addColorStop(at, 'rgba(255,255,255,' + alpha + ')');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 96, 96);
  return new CanvasTexture(canvas);
}

export class LightKit {
  readonly glow = softGradient([
    [0, 1],
    [0.16, 0.65],
    [0.33, 0.28],
    [0.61, 0.093],
    [1, 0],
  ]);
  readonly smudge = softGradient([
    [0, 0.94],
    [0.36, 0.78],
    [0.62, 0.35],
    [1, 0],
  ]);
  readonly point = softGradient([
    [0, 1],
    [0.3, 0.9],
    [0.54, 0.24],
    [1, 0],
  ]);
  aura(group: Group, at: V, ink: Ink, diameter: number, strength: number) {
    const material = new SpriteMaterial({
      map: this.glow,
      color: ink,
      transparent: true,
      opacity: strength,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const spark = new Sprite(material);
    spark.position.copy(at);
    spark.scale.setScalar(diameter);
    group.add(spark);
    return spark;
  }
  stain(
    group: Group,
    x: number,
    z: number,
    size: number,
    alpha: number,
    ink: Ink,
    light = false,
  ) {
    const material = new MeshBasicMaterial({
      map: light ? this.glow : this.smudge,
      color: ink,
      opacity: alpha,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    if (light) material.blending = AdditiveBlending;
    const plane = new Mesh(new PlaneGeometry(size, size), material);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, light ? 0.09 : 0.078, z);
    group.add(plane);
    return plane;
  }
}

function shaderTongues(site: Site, lanterns: V[], group: Group) {
  const flames = new Batch();
  const { p } = site;
  const rng = site.seed(500);
  for (const at of lanterns) {
    const core = at.clone().add(point(0, -0.056, 0));
    for (let i = 0; i < 11; i++) {
      const angle = (i * tau) / 11;
      const root = radial(core, angle, rng.range(0.025, 0.176));
      const top = radial(
        root,
        angle,
        rng.range(-0.176, 0.09),
        rng.range(0.35, 0.95),
      );
      const waist = root.clone().lerp(top, 0.33);
      const base = tint(p.core, 1.8);
      const middle = mix(p.fire, p.core, 0.32);
      flames.beam(root, waist, 0.095, 0.13, base, 4, middle);
      flames.beam(waist, top, 0.137, 0.007, middle, 4, p.fire);
    }
  }
  const sheen = site.bright.clone();
  const time = { value: 0 };
  sheen.onBeforeCompile = (program) => {
    program.uniforms.fireTime = time;
    program.vertexShader =
      'uniform float fireTime;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float phase=position.z*4.+position.x*7.-position.y*3.;
     float h=clamp(position.y-1.58,0.,1.);
     float flicker=cos(phase+fireTime*8.);
     transformed.y+=.239*h*sin(fireTime*12.-phase);
     transformed.x+=h*(.14+.125*flicker);
     transformed.z+=h*.046*sin(phase+fireTime*6.);
    `,
      );
  };
  flames.build(group, sheen, false, false);
  site.effects.push((t) => {
    time.value = t;
  });
}

function bracket(site: Site, mount: Batch, x: number, z: number) {
  const { p } = site;
  mount.block(x, 1.21, z - 0.41, 0.42, 0.79, 0.15, p.iron, 0, 0.051);
  mount.beam(point(x, 1.01, z - 0.41), point(x, 1.36, z), 0.075, 0.09, p.iron, 6);
  mount.post(x, 1.18, z, 0.089, 0.107, 0.24, p.iron, 8);
  mount.post(x, 1.34, z, 0.119, 0.297, 0.235, p.brass, 8);
  mount.post(x, 1.46, z, 0.238, 0.255, 0.094, p.iron, 8);
  mount.post(x, 1.55, z, 0.329, 0.329, 0.07, p.trim, 8);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    const foot = radial(point(x, 1.51, z), a, 0.24);
    const tip = radial(point(x, 1.87, z), a, 0.342);
    mount.beam(foot, tip, 0.061, 0, p.iron, 4);
  }
}

function driftingSparks(
  site: Site,
  group: Group,
  lights: LightKit,
  lanterns: V[],
) {
  const rng = site.seed(213);
  const coords: number[] = [];
  const colors: number[] = [];
  const phases: number[] = [];
  for (const at of lanterns) {
    for (let i = 0; i < 23; i++) {
      const ink = tint(
        rng.pick([site.p.core, site.p.fire]),
        rng.range(0.62, 1.37),
      );
      coords.push(
        at.x + rng.range(-0.19, 0.19),
        at.y,
        at.z + rng.range(-0.19, 0.19),
      );
      colors.push(ink.r, ink.g, ink.b);
      phases.push(rng.next(), rng.range(0.4, 0.91), rng.range(0.58, 1.53));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(coords, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setAttribute('motion', new Float32BufferAttribute(phases, 3));
  const material = new PointsMaterial({
    vertexColors: true,
    map: lights.point,
    blending: AdditiveBlending,
    size: 0.137,
    transparent: true,
    depthWrite: false,
  });
  const time = { value: 0 };
  material.onBeforeCompile = (program) => {
    program.uniforms.emberTime = time;
    program.vertexShader =
      'attribute vec3 motion;uniform float emberTime;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float age=fract(motion.x+motion.y*emberTime);
    transformed.y+=age*1.72*motion.z;
    transformed.x+=age*(.41+.24*sin(motion.z*34.+emberTime*2.));
    transformed.z+=age*.19*cos(motion.x*12.+emberTime*4.);
    vColor*=min(1.,(1.-age)*3.);
   `,
      );
  };
  const sparks = new Points(geometry, material);
  sparks.frustumCulled = false;
  group.add(sparks);
  site.effects.push((timeElapsed) => {
    time.value = timeElapsed;
  });
}

export function braziers(site: Site, lights: LightKit) {
  const group = section(site.root, 'Votive fire');
  const metal = new Batch();
  const lanterns: V[] = [];
  const { p } = site;
  for (const side of [-1, 1]) {
    for (const z of [8.5, -2, -15, -28]) {
      const x = (z === -28 ? 4.9 : 6.5) * side;
      const forward = z + (z === -28 ? 1.62 : 1.26);
      bracket(site, metal, x, forward);
      const at = point(x, 1.63, forward);
      lanterns.push(at);
      lights.stain(group, x, z, z === -28 ? 4.52 : 3.84, 0.72, 0x19100e);
      lights.stain(group, x, forward, 4.44, 0.64, p.fire, true);
      const corona = lights.aura(
        group,
        at.clone().add(point(0, 0.296, 0.22)),
        p.fire,
        4.28,
        0.77,
      );
      const halo = lights.aura(
        group,
        at.clone().add(point(0, 0.18, 0.25)),
        p.core,
        1.45,
        0.53,
      );
      site.effects.push((time) => {
        const fade =
          0.07 * Math.sin(time * 9.1 + x * 18 + z) +
          0.037 * Math.sin(time * 5.62 + x);
        corona.material.opacity = 0.73 + fade;
        halo.material.opacity = 0.49 + fade;
      });
    }
    for (const z of [15, -5, -24]) {
      lights.stain(group, side * 14, z, 5.61, 0.7, 0x160e0d);
    }
  }
  metal.build(group, site.lit, false, true);
  shaderTongues(site, lanterns, group);
  driftingSparks(site, group, lights, lanterns);
}

function dust(site: Site, lights: LightKit) {
  const group = section(site.root, 'Veil of motes');
  const rng = site.seed(277);
  const points: number[] = [];
  const colors: number[] = [];
  const motion: number[] = [];
  const { p } = site;
  const count = [680, 1760, 925][site.stage];
  for (let i = 0; i < count; i++) {
    const pigment = rng.pick([p.grain, p.crest, p.mist]);
    const c = tint(pigment, rng.range(0.52, 1.42));
    colors.push(c.r, c.g, c.b);
    points.push(rng.range(-22, 22), rng.range(0.09, 14), rng.range(-31, 29));
    motion.push(rng.angle(), rng.range(0.26, 1.18), rng.range(0.66, 1.4));
  }
  const field = new BufferGeometry();
  field.setAttribute('position', new Float32BufferAttribute(points, 3));
  field.setAttribute('color', new Float32BufferAttribute(colors, 3));
  field.setAttribute('motion', new Float32BufferAttribute(motion, 3));
  const material = new PointsMaterial({
    size: [0.096, 0.152, 0.107][site.stage],
    vertexColors: true,
    map: lights.point,
    depthWrite: false,
    transparent: true,
    blending: AdditiveBlending,
    opacity: [0.78, 0.8, 0.93][site.stage],
  });
  const normalOpacity = material.opacity;
  const direction = { value: [-0.47, -1.38, 1.54][site.stage] };
  const time = { value: 0 };
  material.onBeforeCompile = (program) => {
    program.uniforms.elapsed = time;
    program.uniforms.fall = direction;
    program.vertexShader =
      `
    uniform float elapsed;
    uniform float fall;
    attribute vec3 motion;
    ` +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float age=elapsed*motion.y;
     transformed.y=mod(position.y+age*fall,14.);
     transformed.x+=sin(motion.x+age*.83)*motion.z*1.82;
     transformed.z+=cos(motion.x+age*.97)*motion.z*.57;
     float blink=.78+.22*cos(age*4.+motion.x);
     vColor*=blink*smoothstep(.0,.67,transformed.y);
    `,
      );
  };
  group.add(new Points(field, material));
  site.effects.push((t) => {
    time.value = t;
    if (site.stage === 2)
      material.opacity = normalOpacity * (1 - site.seal.settled);
  });
}

function leaves(site: Site) {
  if (site.stage !== 0) return;
  const fall = new Batch();
  const rng = site.seed(811);
  const { p } = site;
  for (let i = 0; i < 167; i++) {
    const a = point(rng.range(-18, 18), rng.range(0, 15), rng.range(-26, 22));
    const ink = rng.pick(p.foliage);
    const w = rng.range(0.055, 0.139);
    fall.quad(
      a.clone().add(point(-w, 0, 0)),
      a.clone().add(point(0, w * 0.5, -w * 0.39)),
      a.clone().add(point(w, 0, 0)),
      a.clone().add(point(0, -w * 0.5, w * 0.44)),
      ink,
    );
  }
  const g = fall.geometry();
  const origins: number[] = [];
  const positions = g.getAttribute('position');
  for (let i = 0; i < positions.count; i += 6) {
    const center = point();
    for (let j = 0; j < 6; j++)
      center.add(point().fromBufferAttribute(positions, i + j));
    center.divideScalar(6);
    for (let j = 0; j < 6; j++) origins.push(center.x, center.y, center.z);
  }
  g.setAttribute('origin', new Float32BufferAttribute(origins, 3));
  const material = site.bright.clone();
  const elapsed = { value: 0 };
  material.onBeforeCompile = (program) => {
    program.uniforms.now = elapsed;
    program.vertexShader =
      'uniform float now;attribute vec3 origin;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
     #include <begin_vertex>
     float phase=origin.x+origin.z;
     float t=now*(.81+.19*cos(phase));
     float a=phase+t*2.7;
     float c=cos(a),s=sin(a);
     vec3 p=position-origin;
     p.xy=mat2(c,-s,s,c)*p.xy;
     p.xz=mat2(s,-c,c,s)*p.xz;
     transformed=origin+p;
     transformed.y+=mod(origin.y-t*1.17,15.)-origin.y;
     transformed.x+=1.6*sin(phase+t*.72)+.23*c;
     transformed.z+=.68*cos(phase+t*1.81);
    `,
      );
  };
  site.root.add(new Mesh(g, material));
  site.effects.push((t) => {
    elapsed.value = t;
  });
}

export function weather(site: Site, lights: LightKit) {
  dust(site, lights);
  leaves(site);
}
