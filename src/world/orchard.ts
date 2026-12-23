import {
  BufferGeometry,
  CanvasTexture,
  SRGBColorSpace,
  Float32BufferAttribute,
  MeshLambertMaterial,
  DoubleSide,
  Mesh,
  type Group,
} from 'three';
import {
  Batch,
  Dice,
  point,
  tint,
  radial,
  tau,
  along,
  section,
  type V,
  type Ink,
} from './stone';
import type { Site } from './palette';

function leafStencil(site: Site) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext('2d')!;
  const rng = site.seed(1994);
  for (let i = 0; i < 392; i++) {
    const angle = rng.angle();
    const length = rng.range(5, 16);
    const breadth = length * rng.range(0.27, 0.57);
    const distance = Math.sqrt(rng.next()) * 79;
    const x = 96 + Math.sin(angle) * distance;
    const y = 96 + Math.cos(angle) * distance;
    const light = rng.int(147, 255);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + rng.range(-0.97, 0.97));
    ctx.fillStyle = 'rgb(' + light + ',' + light + ',' + light + ')';
    ctx.beginPath();
    ctx.moveTo(0, -length);
    ctx.quadraticCurveTo(breadth * 1.7, 0, 0, length);
    ctx.quadraticCurveTo(-breadth * 1.74, 0, 0, -length);
    ctx.fill();
    ctx.restore();
  }
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  return map;
}

class Leaves {
  private coords: number[] = [];
  private uv: number[] = [];
  private light: number[] = [];
  private indices: number[] = [];
  card(center: V, yaw: number, radius: number, incline: number, tone: Ink) {
    const across = point(Math.cos(yaw), 0, Math.sin(yaw));
    const up = point(
      -Math.sin(yaw) * Math.sin(incline),
      Math.cos(incline),
      Math.cos(yaw) * Math.sin(incline),
    );
    const id = this.coords.length / 3;
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const v = center
        .clone()
        .addScaledVector(across, radius * a)
        .addScaledVector(up, radius * b * 0.75);
      const c = tint(tone, b < 0 ? 0.74 : 1.1);
      this.coords.push(v.x, v.y, v.z);
      this.uv.push((a + 1) * 0.5, (b + 1) * 0.5);
      this.light.push(c.r, c.g, c.b);
    }
    this.indices.push(id, id + 1, id + 2, id, id + 2, id + 3);
  }
  cluster(rng: Dice, center: V, scale: number, color: Ink) {
    const phase = rng.angle();
    for (let i = 0; i < 5; i++) {
      const angle = phase + (tau * i) / 5;
      const location = radial(
        center,
        angle,
        scale * 0.33,
        rng.range(-0.28, 0.28) * scale,
      );
      this.card(
        location,
        angle,
        rng.range(0.89, 1.14) * scale,
        rng.range(0.13, 1.42),
        tint(color, rng.range(0.91, 1.21)),
      );
    }
  }
  build(site: Site, group: Group) {
    if (!this.indices.length) return;
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.coords, 3));
    geometry.setAttribute('color', new Float32BufferAttribute(this.light, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uv, 2));
    geometry.setIndex(this.indices);
    geometry.computeVertexNormals();
    const material = new MeshLambertMaterial({
      vertexColors: true,
      map: leafStencil(site),
      alphaTest: 0.36,
      side: DoubleSide,
      emissive: site.p.foliage[1],
      emissiveIntensity: 0.095,
    });
    const wind = { value: 0 };
    material.onBeforeCompile = (shader) => {
      shader.uniforms.leafTime = wind;
      shader.vertexShader =
        'uniform float leafTime;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
       #include <begin_vertex>
       float phase=position.x*.88+position.z*.7+leafTime*1.13;
       transformed.x+=.095*sin(phase);
       transformed.y+=.059*sin(phase*1.8+position.y);
      `,
        );
    };
    site.effects.push((time) => {
      wind.value = time;
    });
    const mesh = new Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
}

interface Tree {
  x: number;
  z: number;
  height: number;
  radius: number;
  yaw: number;
  lean: number;
}
function bark(site: Site, rng: Dice, wood: Batch, tree: Tree) {
  const { p } = site;
  const { x, z, height, radius, yaw, lean } = tree;
  const root = point(x, -0.16, z);
  const knee = radial(root, yaw, lean * 0.32, height * 0.22);
  const elbow = radial(root, yaw + 0.17, lean * 0.53, height * 0.39);
  const stem = radial(root, yaw - 0.23, lean * 0.78, height * 0.65);
  const crown = radial(root, yaw, lean, height * 0.92);
  const rough = tint(p.oak, 0.63);
  const light = tint(p.oak, 1.19);
  wood.beam(root, knee, radius * 1.32, radius * 0.86, rough, 9, p.oak);
  wood.beam(knee, elbow, radius * 0.91, radius * 0.73, p.oak, 8, light);
  wood.beam(elbow, stem, radius * 0.78, radius * 0.48, light, 7, p.oak);
  wood.beam(stem, crown, radius * 0.51, radius * 0.12, p.oak, 6, rough);
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + rng.range(-0.19, 0.23);
    const low = radial(root, a, radius * rng.range(1.02, 1.48), 0.39);
    const end = radial(root, a + 0.21, radius * rng.range(2.2, 3.71), 0.085);
    const high = along(root, knee, rng.range(0.44, 0.86));
    wood.beam(high, low, radius * 0.26, radius * 0.46, p.oak, 5, rough);
    wood.beam(low, end, radius * 0.46, radius * 0.08, rough, 5, p.oak);
  }
  return { knee, elbow, stem, crown };
}

function deciduous(
  site: Site,
  rng: Dice,
  wood: Batch,
  leaves: Leaves,
  tree: Tree,
) {
  const { p } = site;
  const { height, radius, yaw } = tree;
  const { elbow, stem, crown } = bark(site, rng, wood, tree);
  const fall = site.stage === 0;
  const count = fall ? 9 : 7;
  for (let i = 0; i < count; i++) {
    const r = (i + 0.15) / count;
    const start =
      r < 0.5 ? along(elbow, stem, r * 2) : along(stem, crown, (r - 0.5) * 2);
    const angle = yaw + i * 2.4;
    const length = height * rng.range(0.27, 0.43) * (1 - r * 0.39);
    const fork = radial(
      start,
      angle,
      length * 0.61,
      rng.range(0.37, 0.67) * length,
    );
    const tip = radial(fork, angle + 0.32, length * 0.57, length * 0.39);
    const thick = radius * (1 - 0.58 * r) * 0.49;
    wood.beam(start, fork, thick, thick * 0.54, p.oak, 6);
    wood.beam(fork, tip, thick * 0.59, thick * 0.13, p.oak, 5);
    const pigment = rng.pick(p.foliage);
    for (let j = -1; j <= 1; j++) {
      const anchor = j === 0 ? tip : fork;
      const l = length * rng.range(0.43, 0.68);
      const spread = angle + j * 1.04;
      const bud = radial(anchor, spread, l, rng.range(0.31, 0.88) * l);
      wood.beam(anchor, bud, thick * (j === 0 ? 0.26 : 0.44), 0.017, p.oak, 5);
      const thorn = along(anchor, bud, 0.62);
      const spur = radial(thorn, spread + 1.2, l * 0.55, l * 0.46);
      wood.beam(thorn, spur, thick * 0.17, 0.02, p.oak, 4);
      if (fall) {
        leaves.cluster(
          rng,
          bud,
          rng.range(0.145, 0.22) * height,
          tint(pigment, rng.range(0.84, 1.17)),
        );
        if (j === 0) {
          leaves.cluster(
            rng,
            spur,
            rng.range(0.11, 0.16) * height,
            rng.pick(p.foliage),
          );
        }
      } else if (rng.next() < 0.12) {
        leaves.cluster(
          rng,
          tip,
          rng.range(0.062, 0.099) * height,
          rng.pick(p.foliage),
        );
      }
    }
  }
}

function pine(site: Site, rng: Dice, wood: Batch, leaves: Leaves, tree: Tree) {
  const { p } = site;
  const { x, z, height, radius } = tree;
  const foot = point(x, -0.14, z);
  const tip = point(x, height, z);
  wood.beam(foot, tip, radius, 0.064, p.oak, 7);
  for (let i = 0; i < 7; i++) {
    const h = 0.26 + i * 0.106;
    const center = along(foot, tip, h);
    const l = height * (0.33 - h * 0.255);
    const pigment = p.foliage[Math.max(1, 4 - Math.floor(i * 0.48))];
    const snowline = center.clone().add(point(0, l * 0.75, 0));
    for (let j = 0; j < 7; j++) {
      const angle = ((j + i * 0.47) * tau) / 7;
      const end = radial(center, angle, l * rng.range(0.69, 1.2), -l * 0.18);
      const side = radial(center, angle + 0.88, l * 0.95);
      const ridge = radial(center, angle + 0.44, l * 0.8, l * 0.18);
      const snow = tint(pigment, rng.range(0.84, 1.22));
      wood.tri(center, end, side, p.shrubs[0]);
      wood.tri(end, ridge, snowline, [pigment, snow, p.high]);
      wood.tri(ridge, side, snowline, [snow, pigment, p.high]);
      wood.tri(end, ridge, side, pigment);
      leaves.card(end, angle, l * 0.37, rng.range(0.6, 1.16), tint(pigment, 1.4));
    }
  }
}

function ivy(site: Site, rng: Dice, wood: Batch, leaves: Leaves) {
  const { p } = site;

  for (const x of [-6.5, 6.5]) {
    for (const z of [8.5, -2, -15]) {
      for (let i = 0; i < 6; i++) {
        const a = rng.angle();
        const top = radial(point(x, 6.61, z), a, 0.97);
        const n = rng.int(3, 13);
        let last = top;
        for (let j = 1; j <= n; j++) {
          const next = radial(
            point(x, 6.61 - j * 0.32, z),
            a + Math.sin(j * 0.68) * 0.23,
            0.89,
          );
          wood.beam(last, next, 0.031, 0.026, p.oak, 3);
          leaves.card(
            next,
            a + rng.range(-0.58, 0.66),
            rng.range(0.21, 0.38),
            rng.range(-0.38, 0.33),
            tint(rng.pick(p.shrubs), 1.18),
          );
          last = next;
        }
      }
    }
  }
}

function undergrowth(site: Site, rng: Dice, wood: Batch, leaves: Leaves) {
  const { p } = site;
  for (let j = 0; j < 218; j++) {
    const center = point(
      rng.range(4.67, 18) * rng.sign(),
      0.021,
      rng.range(-30, 24),
    );
    if (Math.hypot(center.x, center.z + 20) < 7.15) continue;
    const n = rng.int(4, 8);
    const length = rng.range(0.19, 0.58);
    const start = rng.angle();
    for (let i = 0; i < n; i++) {
      const angle = start + (i * tau) / n;
      const mid = radial(center, angle, length * 0.34, length * 0.63);
      const tip = radial(center, angle, length, length * rng.range(0.24, 1.06));
      const across = length * rng.range(0.074, 0.23);
      const edgeA = radial(mid, angle + 1.57, across);
      const edgeB = radial(mid, angle - 1.57, across);
      const ink = rng.pick(p.shrubs);
      const low = tint(ink, 0.38);
      const high = tint(ink, 1.27);
      wood.quad(center, edgeA, tip, edgeB, [low, ink, high, ink]);
      if (i === 0) {
        leaves.card(tip, angle, length * 0.6, 0.49, high);
      }
    }
  }
}

export function orchard(site: Site) {
  const rng = site.seed(83);
  const group = section(site.root, 'Garden and climbing vines');
  const wood = new Batch();
  const leaves = new Leaves();
  for (const side of [-1, 1]) {
    for (const z of [15, -5, -24]) {
      const x = side * 14;
      const tree = {
        x,
        z,
        height: rng.range(8.3, 12.7),
        radius: rng.range(0.62, 0.82),
        yaw: -side * 1.46,
        lean: rng.range(1.8, 3.66),
      };
      if (site.stage === 1) pine(site, rng, wood, leaves, tree);
      else deciduous(site, rng, wood, leaves, tree);
      site.collide(x, z, 1.37);
    }
  }
  if (site.stage === 0) ivy(site, rng, wood, leaves);
  wood.build(group, site.lit, true, true);
  const herbs = new Batch();
  if (site.stage === 0) {
    undergrowth(site, rng, herbs, leaves);
    herbs.build(group, site.lit, false, true);
  }
  leaves.build(site, group);
}
