import {
  MeshLambertMaterial,
  CanvasTexture,
  DoubleSide,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  SRGBColorSpace,
  Color,
  type Group,
} from 'three';
import { Batch, point, tau, section } from './stone';
import type { Site } from './palette';
type Ctx = CanvasRenderingContext2D;

function outline(ctx: Ctx, pairs: number[][], close = false) {
  ctx.beginPath();
  for (let i = 0; i < pairs.length; i++) {
    const [u, v] = pairs[i];
    if (i === 0) ctx.moveTo(u, v);
    else ctx.lineTo(u, v);
  }
  if (close) ctx.closePath();
  ctx.stroke();
}

function circle(ctx: Ctx, x: number, y: number, r: number, fill = false) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  if (fill) ctx.fill();
  else ctx.stroke();
}

function radialLace(
  ctx: Ctx,
  radius: number,
  sides: number,
  start: number,
  width: number,
  height: number,
) {
  ctx.save();
  ctx.rotate(start);
  for (let i = 0; i < sides; i++) {
    ctx.beginPath();
    ctx.moveTo(-width, radius);
    ctx.lineTo(0, radius + height);
    ctx.lineTo(width, radius);
    ctx.lineTo(0, radius - height * 0.27);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(tau / sides);
  }
  ctx.restore();
}

function solarEmblem(ctx: Ctx) {
  ctx.lineWidth = 4;
  circle(ctx, 0, 0, 58);
  circle(ctx, 0, 0, 45);
  radialLace(ctx, 70, 8, 0, 9, 23);
  radialLace(ctx, 66, 8, tau / 16, 5, 13);
  ctx.lineWidth = 7;
  outline(
    ctx,
    [
      [0, -34],
      [21, -1],
      [0, 34],
      [-21, -1],
    ],
    true,
  );
  circle(ctx, 0, 0, 7, true);
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    outline(ctx, [
      [17, 74],
      [64, 135],
      [86, 135],
    ]);
    outline(ctx, [
      [17, -74],
      [64, -135],
      [86, -135],
    ]);
    ctx.restore();
  }
}

function snowEmblem(ctx: Ctx) {
  ctx.lineWidth = 4;
  ctx.save();
  for (let i = 0; i < 6; i++) {
    ctx.rotate(tau / 6);
    outline(ctx, [
      [0, -13],
      [0, -112],
    ]);
    outline(ctx, [
      [-24, -83],
      [0, -63],
      [24, -83],
    ]);
    outline(ctx, [
      [-15, -95],
      [0, -78],
      [15, -95],
    ]);
    outline(ctx, [
      [-19, -38],
      [0, -21],
      [19, -38],
    ]);
    circle(ctx, 0, -120, 5, true);
  }
  ctx.restore();
  circle(ctx, 0, 0, 12);
  circle(ctx, 0, 0, 48);
  radialLace(ctx, 51, 6, tau / 12, 5, 11);
}

function infernalEmblem(ctx: Ctx) {
  ctx.lineWidth = 6;
  outline(
    ctx,
    [
      [0, -92],
      [37, -7],
      [0, 114],
      [-37, -7],
    ],
    true,
  );
  ctx.save();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    outline(ctx, [
      [34, 66],
      [76, -14],
      [78, -96],
      [49, -36],
    ]);
    outline(ctx, [
      [60, 67],
      [88, 7],
    ]);
    outline(ctx, [
      [0, 145],
      [45, 79],
    ]);
    ctx.restore();
  }
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(0, -41);
  ctx.lineTo(19, -5);
  ctx.lineTo(0, 50);
  ctx.lineTo(-19, -5);
  ctx.closePath();
  ctx.fill();
}

function tapestry(site: Site) {
  const { p } = site;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 768;
  const ctx = canvas.getContext('2d')!;
  const rng = site.seed(185);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.lineTo(256, 619);
  for (let x = 255; x >= 0; x -= 3) {
    const y = 752 - Math.abs(x - 128) * 1.07;
    const tear = rng.next() > 0.94 ? rng.range(11, 76) : rng.range(0, 11);
    ctx.lineTo(x, y - tear);
  }
  ctx.closePath();
  ctx.clip();
  ctx.fillStyle = new Color(p.cloth).getStyle();
  ctx.fillRect(0, 0, 256, 768);
  ctx.fillStyle = ctx.strokeStyle = new Color(p.stitch).getStyle();
  ctx.lineWidth = 8;
  outline(ctx, [
    [11, 0],
    [11, 608],
    [128, 727],
    [245, 608],
    [245, 0],
  ]);
  ctx.lineWidth = 2;
  outline(ctx, [
    [24, 0],
    [24, 594],
    [128, 701],
    [233, 594],
    [233, 0],
  ]);
  for (let i = 0; i < 13; i++) {
    circle(ctx, 17, i * 48 + 30, 2.1, true);
    circle(ctx, 239, i * 48 + 30, 2.1, true);
  }
  ctx.save();
  ctx.translate(128, 278);
  switch (site.stage) {
    case 0:
      solarEmblem(ctx);
      break;
    case 1:
      snowEmblem(ctx);
      break;
    case 2:
      infernalEmblem(ctx);
      break;
  }
  ctx.restore();
  ctx.lineWidth = 5;
  outline(ctx, [
    [128, 0],
    [128, 94],
  ]);
  outline(ctx, [
    [128, 463],
    [128, 628],
  ]);
  ctx.lineWidth = 3;
  outline(
    ctx,
    [
      [128, 87],
      [157, 117],
      [128, 147],
      [99, 117],
    ],
    true,
  );
  outline(
    ctx,
    [
      [128, 431],
      [164, 467],
      [128, 503],
      [92, 467],
    ],
    true,
  );
  outline(ctx, [
    [93, 529],
    [93, 603],
    [128, 640],
    [163, 603],
    [163, 529],
  ]);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(12,10,10,.175)' : 'rgba(255,240,200,.082)';
    ctx.fillRect(rng.int(0, 255), rng.int(0, 767), 1, rng.int(1, 18));
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function windMaterial(site: Site) {
  const fabric = new MeshLambertMaterial({
    side: DoubleSide,
    map: tapestry(site),
    alphaTest: 0.46,
    emissive: site.p.cloth,
    emissiveIntensity: 0.16,
  });
  const wind = { value: 0 };
  fabric.onBeforeCompile = (program) => {
    program.uniforms.wind = wind;
    program.vertexShader =
      'uniform float wind;\n' +
      program.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float f=1.-uv.y;
    float phase=position.x*1.7+position.z*.9;
    float billow=sin(wind*2.7+phase-f*8.)*.117;
    float ripple=cos(wind*3.4+phase*3.-f*5.6)*.091;
    transformed.z+=f*(billow+ripple+.24);
    transformed.x+=f*f*(.44+.23*cos(wind*1.94-f*8.+position.z));
    transformed.y+=f*abs(billow);
   `,
      );
  };
  site.effects.push((t) => {
    wind.value = t;
  });
  return fabric;
}

interface Hanging {
  x: number;
  z: number;
  y: number;
  width: number;
  length: number;
  side: number;
}

function silk(site: Site, group: Group, anchors: Hanging[]) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const columns = 9;
  const rows = 17;
  const rods = new Batch();
  const { p } = site;
  for (const { x, y, z, width, length, side } of anchors) {
    const offset = positions.length / 3;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      for (let i = 0; i <= columns; i++) {
        const u = i / columns;
        const fold =
          0.056 * Math.cos(u * 15) + 0.094 * Math.sin(u * 5.6 + v * 2.5);
        positions.push(x + (u - 0.5) * width, y - v * length, z + fold);
        uvs.push(u, 1 - v);
        if (j === rows || i === columns) continue;
        const a = offset + i + j * (columns + 1);
        const b = a + columns + 1;
        indices.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
    const foot = point(x + side * width * 0.94, y, z);
    const tip = point(x - side * width * 0.72, y, z);
    rods.beam(foot, tip, 0.066, 0.054, p.iron, 8);
    rods.beam(
      foot.clone().add(point(0, -0.89, 0)),
      point(x, y, z),
      0.056,
      0.04,
      p.brass,
      6,
    );
    rods.beam(
      tip,
      tip.clone().add(point(-side * 0.23, 0, 0)),
      0.127,
      0,
      p.trim,
      6,
    );
    for (const d of [-0.41, -0.08, 0.36]) {
      const u = x + width * d;
      rods.beam(
        point(u - 0.058, y, z),
        point(u + 0.058, y, z),
        0.081,
        0.081,
        p.brass,
        8,
      );
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const cloth = new Mesh(geometry, windMaterial(site));
  cloth.receiveShadow = true;
  group.add(cloth);
  rods.build(group, site.lit, false, true);
}

export function banners(site: Site) {
  const group = section(site.root, 'Processional standards');
  const flags: Hanging[] = [];
  for (const side of [-1, 1]) {
    if (site.stage === 0)
      for (const z of [8.5, -2, -15]) {
        flags.push({
          x: side * 4.82,
          y: 6.13,
          z: z + 0.91,
          width: 1.45,
          length: 3.93,
          side,
        });
      }
    flags.push({
      x: side * [6.9, 6.83, 8.12][site.stage],
      y: [8.81, 6.88, 7.25][site.stage],
      z: [-27.4, -27.35, -28.2][site.stage],
      width: 2.02,
      length: [5.79, 4.48, 4.97][site.stage],
      side: -side,
    });
  }
  silk(site, group, flags);
}
