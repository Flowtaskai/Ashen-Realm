import {
  BackSide,
  Color,
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Scene,
  DataTexture,
  RepeatWrapping,
  LinearFilter,
  RedFormat,
  UnsignedByteType,
} from 'three';
import {
  Batch,
  Dice,
  point,
  tau,
  tint,
  mix,
  radial,
  section,
  along,
} from './stone';
import type { Site } from './palette';

function vaporNoise(rng: Dice) {
  const n = 128;
  const field = new Uint8Array(n * n);
  for (let i = 0; i < field.length; i++) field[i] = rng.int(0, 255);
  const texture = new DataTexture(field, n, n, RedFormat, UnsignedByteType);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

const skyVertex = `
varying vec3 direction;
void main() {
 direction=position;
 vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
 gl_Position=p.xyww;
}`;
const skyFragment = `
uniform vec3 sun;
uniform vec3 toward;
uniform vec3 horizon;
uniform vec3 zenith;
uniform vec3 fog;
uniform sampler2D noiseMap;
uniform float clock;
uniform int chapter;
varying vec3 direction;
float noise(vec2 p){
 return texture2D(noiseMap,p).r;
}
float clouds(vec2 p) {
 vec2 wind=vec2(clock*.002,0.);
 return noise(p*.7+wind)*.52
   +noise(p*2.1+wind)*.25
   +noise(p*5.+wind*2.)*.13
   +noise(p*9.+wind*3.)*.07
   +noise(p*21.+wind*4.)*.03;
}
void main(){
 vec3 ray=normalize(direction);
 float h=max(0.,ray.y);
 float dist=length(ray-toward);
 vec3 color=mix(horizon,zenith,pow(smoothstep(-.06,.7,h),.56));
 float haze=1.-smoothstep(-.02,.24,h);
 vec2 pos=ray.xz/(h+.13)*.072;
 float v=clouds(pos);
 float cloud=smoothstep(.4,.68,v);
 if(chapter==1) {
   float stars=pow(noise(ray.xz*3.),38.);
   color+=stars*max(0.,ray.y)*3.;
   float curtain=sin(ray.x*6.+clock*.09+v*.5)*.11+.33;
   float band=exp(-17.*abs(ray.y-curtain));
   color+=vec3(.03,.44,.28)*band*(.6+noise(vec2(ray.x,clock*.002)));
   cloud*=.38;
 }
 vec3 cloudColor=mix(horizon,sun,.52);
 if(chapter==2) cloudColor=mix(zenith,horizon,.14);
 color=mix(color,cloudColor,cloud*.65);
 float halo=exp(-dist*6.);
 color+=sun*(halo*.97+exp(-dist*16.)*1.16);
 float size=chapter==1?.059:.041;
 float disc=1.-smoothstep(size-.002,size,dist);
 vec3 base=chapter==2?vec3(.07,.01,.02):sun*3.12;
 color=mix(color,base,disc);
 color=mix(color,fog,haze*.72);
 gl_FragColor=vec4(color,1.);
 #include <colorspace_fragment>
}
`;
function dome(site: Site) {
  const { p, stage } = site;
  const shader = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    depthTest: true,
    uniforms: {
      sun: { value: new Color(p.sun) },
      horizon: { value: new Color(p.horizon) },
      zenith: { value: new Color(p.zenith) },
      fog: { value: new Color(p.fog) },
      toward: {
        value: point(
          stage === 0 ? 0.103 : 0.33,
          stage === 0 ? 0.414 : 0.2,
          -1,
        ).normalize(),
      },
      noiseMap: { value: vaporNoise(site.seed(9)) },
      clock: { value: 0 },
      chapter: { value: stage },
    },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
  });
  const sky = new Mesh(new SphereGeometry(5, 24, 12), shader);
  sky.frustumCulled = false;
  sky.renderOrder = 999;
  site.root.add(sky);
  site.effects.push((time) => {
    shader.uniforms.clock.value = time;
  });
}

function peaks(site: Site) {
  const { p } = site;
  const rng = site.seed(432);
  const group = section(site.root, 'Mountain horizon');
  const crags = new Batch();
  // The silhouettes are lit independently so the skyline stays legible in fog.
  for (let row = 0; row < 3; row++) {
    const n = [34, 29, 37][row];
    const distance = 86 - row * 15;
    for (let i = 0; i < n; i++) {
      const angle = (tau * (i + row * 0.3 + rng.range(-0.16, 0.16))) / n;
      const center = radial(point(0, -6, -4), angle, distance);
      const size = rng.range(0.6, 1.72);
      const height = (24 - row * 7) * size * (site.stage === 0 ? 0.77 : 1);
      const radius = rng.range(13, 27);
      const summit = center
        .clone()
        .add(point(rng.range(-7, 7), height, rng.range(-6, 6)));
      const baseInk = mix(p.peaks, p.fog, 0.82 - row * 0.14);
      const rock = mix(p.peaks, p.fog, 0.69 - row * 0.13);
      const snow = mix(p.high, p.fog, 0.47);
      const count = 13;
      const base = Array.from({ length: count }, (_, i) =>
        radial(center, (tau * i) / count, radius * rng.range(0.7, 1.12)),
      );
      const ridge = base.map((v) => along(v, summit, rng.range(0.3, 0.6)));
      const cap = ridge.map((v) => along(v, summit, rng.range(0.26, 0.64)));
      for (let k = 0; k < count; k++) {
        const next = (k + 1) % count;
        const light = 0.97 + Math.sin((k * tau) / count) * 0.13;
        const low = tint(rock, light);
        const high = tint(height > 24 ? snow : rock, light);
        crags.quad(base[k], base[next], ridge[next], ridge[k], [
          baseInk,
          baseInk,
          low,
          low,
        ]);
        crags.quad(
          ridge[k],
          ridge[next],
          cap[next],
          cap[k],
          tint(rock, light * rng.range(0.87, 1.09)),
        );
        crags.tri(cap[k], cap[next], summit, high);
      }
    }
  }
  const unlit = site.bright.clone();
  unlit.fog = false;
  crags.build(group, unlit, false, false);
}

function skyline(site: Site) {
  const { p } = site;
  const city = new Batch();
  const glow = new Batch();
  const rng = site.seed(83);
  const towers = [
    [-14, -42, 20],
    [-11, -43, 15],
    [-16, -46, 12],
    [12, -49, 29],
    [17, -48, 20],
    [7, -52, 19],
    [29, -31, 15],
    [34, -4, 13],
    [-37, -25, 19],
    [-36, 3, 16],
    [30, 21, 12],
    [-27, 31, 15],
    [13, 38, 17],
    [-14, 41, 18],
  ];
  for (const [x, z, h] of towers) {
    const w = h * 0.122;
    const ink = tint(p.peaks, rng.range(0.8, 1.2));
    city.post(x, -3, z, w * 1.28, w, h + 3, ink, 8);
    city.post(x, h, z, w * 1.23, w * 1.16, 1.5, ink, 8);
    city.post(x, h + 1.5, z, w * 1.16, 0.08, h * 0.46, ink, 8);
    city.post(x, h * 1.46, z, 0.085, 0.05, 3.2, p.iron, 5);
    for (let i = 0; i < 8; i++) {
      const theta = (tau * i) / 8;
      const rib = radial(point(x, 0, z), theta, w);
      city.post(rib.x, 0, rib.z, 0.45, 0.33, h + 1, ink, 6);
      city.post(rib.x, h + 1, rib.z, 0.52, 0, 3.6, ink, 6);
      const light = radial(point(x, 0, z), theta + tau / 16, w * 1.02);
      for (let j = 0; j < 3; j++) {
        if (rng.next() < 0.42) continue;
        glow.block(
          light.x,
          h * (0.84 - j * 0.2),
          light.z,
          0.16,
          1.4,
          0.16,
          p.crest,
          theta,
        );
      }
    }
  }
  city.build(site.root, site.lit, false, false);
  glow.build(site.root, site.bright, false, false);
}

export function horizon(scene: Scene, site: Site) {
  const { p } = site;
  scene.fog = new FogExp2(p.fog, p.density);
  scene.background = new Color(p.fog);
  const hemi = new HemisphereLight(p.sky, p.bounce, p.ambient);
  const key = new DirectionalLight(p.sun, p.key);
  key.position.set(23, site.stage === 0 ? 19 : 29, -23);
  key.castShadow = true;
  Object.assign(key.shadow.camera, {
    left: -26,
    right: 26,
    top: 27,
    bottom: -27,
    near: 0.5,
    far: 87,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.normalBias = 0.022;
  key.shadow.bias = -0.00019;
  key.shadow.radius = 2;
  const fill = new DirectionalLight(p.sky, 0.55);
  fill.position.set(-11, 19, 20);
  site.root.add(hemi, key, key.target, fill);
  dome(site);
  peaks(site);
  skyline(site);
}
