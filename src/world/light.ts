import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  ShaderMaterial,
  type Vector3,
} from 'three';
import { point, section } from './stone';
import type { Site } from './palette';
import type { LightKit } from './embers';

interface Shaft {
  foot: Vector3;
  head: Vector3;
  thickness: number;
  strength: number;
  drift: number;
}

const cloisterLight: Shaft[] = [
  {
    foot: point(-3.6, -0.24, 11.4),
    head: point(10.3, 12.1, 3.68),
    thickness: 1.82,
    strength: 0.181,
    drift: 0.44,
  },
  {
    foot: point(-5.1, -0.34, 10.4),
    head: point(8.59, 12.91, 2.01),
    thickness: 0.49,
    strength: 0.149,
    drift: 0.24,
  },
  {
    foot: point(-1.04, -0.45, 11.07),
    head: point(12.79, 12.9, 1.87),
    thickness: 0.34,
    strength: 0.107,
    drift: 0.29,
  },
  {
    foot: point(1.8, -0.21, 4.31),
    head: point(17.37, 12.13, -4.14),
    thickness: 2.13,
    strength: 0.127,
    drift: 0.4,
  },
  {
    foot: point(3.81, -0.41, 4.04),
    head: point(17.82, 11.89, -3.32),
    thickness: 0.69,
    strength: 0.111,
    drift: 0.27,
  },
  {
    foot: point(-7.21, -0.17, -3.23),
    head: point(7.56, 13.03, -12.67),
    thickness: 2.84,
    strength: 0.154,
    drift: 0.56,
  },
  {
    foot: point(-4.27, -0.27, -2.18),
    head: point(10.52, 12.1, -11.23),
    thickness: 0.71,
    strength: 0.094,
    drift: 0.29,
  },
  {
    foot: point(-2.61, -0.37, -17.81),
    head: point(9.06, 13.67, -26.71),
    thickness: 3.91,
    strength: 0.143,
    drift: 0.39,
  },
  {
    foot: point(-6.87, -0.37, -17.81),
    head: point(5.01, 12.87, -27.27),
    thickness: 0.69,
    strength: 0.118,
    drift: 0.39,
  },
  {
    foot: point(9.37, -0.21, 21.27),
    head: point(17.8, 9.13, 12.18),
    thickness: 2.84,
    strength: 0.106,
    drift: 0.53,
  },
  {
    foot: point(-13.71, -0.19, 19.74),
    head: point(-4.73, 10.31, 9.46),
    thickness: 2.71,
    strength: 0.127,
    drift: 0.48,
  },
];

const winterLight: Shaft[] = [
  {
    foot: point(11.4, -0.21, 7.11),
    head: point(8.17, 17.71, 2.69),
    thickness: 3.81,
    strength: 0.087,
    drift: 0.69,
  },
  {
    foot: point(-8.31, -0.21, 6.33),
    head: point(-12.41, 18.24, 0.27),
    thickness: 2.17,
    strength: 0.092,
    drift: 0.47,
  },
  {
    foot: point(-4.1, -0.35, -10),
    head: point(-7.27, 18.75, -16.21),
    thickness: 4.62,
    strength: 0.079,
    drift: 0.58,
  },
  {
    foot: point(1.44, -0.16, -12.1),
    head: point(-1.28, 18.11, -18.34),
    thickness: 1.11,
    strength: 0.071,
    drift: 0.52,
  },
  {
    foot: point(6.1, -0.18, -22.78),
    head: point(4.64, 19.72, -27.48),
    thickness: 3.21,
    strength: 0.111,
    drift: 0.82,
  },
];

const shaftVertex = `
  uniform float t;
  attribute vec2 exposure;
  varying vec2 band;
  varying float strength;
  void main() {
   vec3 p=position;
   float phase=t*exposure.y;
   p.x+=exposure.y*uv.y*sin(phase);
   p.z+=exposure.y*uv.y*cos(phase*.7);
   vec4 view=modelViewMatrix*vec4(p,1.);
   band=uv;
   strength=exposure.x*(.88+.12*sin(phase*2.));
   gl_Position=projectionMatrix*view;
  }
`;
const shaftFragment = `
  uniform float t;
  uniform vec3 tint;
  varying vec2 band;
  varying float strength;
  void main(){
    float u=band.x;
    float v=band.y;
    float range=smoothstep(.0,.08,v)*(1.-smoothstep(.57,1.,v));
    float x=abs(2.*u-1.);
    float profile=(1.-smoothstep(.06,.96,x));
    float distanceFade=smoothstep(1.31,4.4,gl_FragCoord.z/gl_FragCoord.w);
    float streaks=.9+.09*sin(37.*u+.3*sin(t*.34))+.05*sin(13.*u);
    float amount=profile*range*strength*distanceFade*streaks;
    gl_FragColor=vec4(tint,amount);
    #include <colorspace_fragment>
  }
`;

function beams(site: Site, lights: LightKit, group: Group, layout: Shaft[]) {
  const color = site.stage === 0 ? 0xffda76 : 0x92e4ff;
  const geometry = new BufferGeometry();
  const positions: number[] = [];
  const uvs: number[] = [];
  const exposures: number[] = [];
  const faces: number[] = [];
  for (const ray of layout) {
    const { head, foot, thickness, strength, drift } = ray;
    const horizontal = point(1, 0, 0.46);
    const start = positions.length / 3;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const spread = (u * 2 - 1) * thickness * (v === 0 ? 1.62 : 0.68);
      const p = (v === 0 ? foot : head)
        .clone()
        .addScaledVector(horizontal, spread);
      positions.push(p.x, p.y, p.z);
      uvs.push(u, v);
      exposures.push(strength * 0.69, drift);
    }
    faces.push(start, start + 1, start + 2, start, start + 2, start + 3);
    if (thickness < 1.37) continue;
    const pool = lights.stain(
      group,
      foot.x,
      foot.z,
      thickness * 4.81,
      strength * 2.19,
      color,
      true,
    );
    pool.scale.y = 0.47;
    pool.rotation.z = 0.57;
  }
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('exposure', new Float32BufferAttribute(exposures, 2));
  geometry.setIndex(faces);
  const material = new ShaderMaterial({
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    forceSinglePass: true,
    vertexShader: shaftVertex,
    fragmentShader: shaftFragment,
    uniforms: {
      t: { value: 0 },
      tint: { value: new Color(color) },
    },
  });
  const mesh = new Mesh(geometry, material);
  group.add(mesh);
  site.effects.push((t) => {
    material.uniforms.t.value = t;
  });
}

function haze(site: Site, lights: LightKit, group: Group) {
  const height = site.stage === 1 ? 2.41 : 1.37;
  const color =
    site.stage === 0 ? 0xffdd9c : site.stage === 1 ? 0xa2c7e3 : 0xf9935b;
  const rings = [
    [-11, 4, 18.7],
    [12, -1, 14.2],
    [-4, -11, 15.34],
    [6, -26, 19.2],
    [-13, 22, 16.79],
    [13, 18, 17.46],
    [2, -31, 28.44],
  ];
  for (const [x, z, width] of rings) {
    const sprite = lights.aura(group, point(x, height, z), color, width, 0.19);
    sprite.scale.y = width * 0.31;
    site.effects.push((t) => {
      sprite.position.x = x + Math.sin(t * 0.17 + z) * 2.44;
      sprite.material.opacity = 0.099 + 0.024 * Math.sin(t * 0.76 + x);
    });
  }
}

export function lightWells(site: Site, lights: LightKit) {
  const group = section(site.root, 'Light wells');
  haze(site, lights, group);
  if (site.stage === 2) return;
  beams(site, lights, group, site.stage === 0 ? cloisterLight : winterLight);
}
