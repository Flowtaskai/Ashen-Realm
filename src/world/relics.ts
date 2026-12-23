import type { Prop } from '../contracts';
import {
  Batch,
  point,
  tint,
  radial,
  along,
  tau,
  section,
  mix,
  type Ink,
  Dice,
} from './stone';
import { LightKit } from './embers';
import { roundel } from './arches';
import type { Site } from './palette';
import { type Group, Mesh, TorusGeometry, MeshBasicMaterial } from 'three';

type Sync = (used: boolean) => void;
interface Workbench {
  site: Site;
  lights: LightKit;
  root: Group;
  rng: Dice;
}

function tracer(
  { site, lights, root, rng }: Workbench,
  height: number,
  color: Ink,
  scale = 1,
) {
  const mark = section(root, 'Unclaimed relic');
  mark.position.y = height;
  mark.scale.setScalar(scale);
  const rune = new Batch();
  for (let i = 0; i < 4; i++) {
    const theta = (tau * i) / 4;
    const foot = point(0, -0.19, 0);
    const edge = radial(point(), theta, 0.101);
    const tip = point(0, 0.18, 0);
    rune.beam(foot, edge, 0.013, 0.016, color, 4);
    rune.beam(edge, tip, 0.016, 0.013, color, 4);
  }
  rune.post(0, -0.074, 0, 0, 0.048, 0.078, color, 4);
  rune.post(0, 0.004, 0, 0.048, 0, 0.089, color, 4);
  rune.build(mark, site.bright, false, false);
  lights.aura(mark, point(), color, 0.86, 0.62);
  const phase = rng.angle();
  site.effects.push((t) => {
    mark.rotation.y = t * 1.56 + phase;
    mark.position.y = height + 0.089 * Math.sin(t * 2.4 + phase);
  });
  return mark;
}

function lidArcs(
  batch: Batch,
  x: number,
  width: number,
  radius: number,
  color: Ink,
) {
  const divisions = 10;
  for (let i = 0; i < divisions; i++) {
    const a = (i * Math.PI) / divisions;
    const c = ((i + 1) * Math.PI) / divisions;
    function path(u: number) {
      return [
        point(u, 0, 0.36),
        point(u, Math.sin(a) * radius, 0.36 + Math.cos(a) * radius),
        point(u, Math.sin(c) * radius, 0.36 + Math.cos(c) * radius),
      ];
    }
    batch.prism(path(x - width / 2), path(x + width / 2), color);
  }
}

function reliquary(bench: Workbench): Sync {
  const { site, lights, root, rng } = bench;
  const { p } = site;
  const chest = new Batch();
  const hinge = section(root, 'Lid hinge');
  const lid = new Batch();
  hinge.position.set(0, 0.59, -0.36);
  const wood = tint(p.oak, 1.15);
  const buckles = mix(p.brass, p.trim, 0.5);
  chest.block(0, 0.138, 0, 1.34, 0.141, 0.79, p.iron, 0, 0.056);
  for (const side of [-1, 1]) {
    for (let row = 0; row < 3; row++) {
      const h = 0.244 + row * 0.129;
      const stain = tint(wood, rng.range(0.91, 1.2));
      chest.block(0, h, 0.334 * side, 1.246, 0.121, 0.068, stain, 0, 0.022);
      chest.block(0.61 * side, h, 0, 0.075, 0.121, 0.711, stain, 0, 0.022);
    }
    chest.block(0, 0.558, side * 0.354, 1.32, 0.07, 0.082, buckles, 0, 0.012);
    chest.block(0.617 * side, 0.558, 0, 0.094, 0.07, 0.756, buckles, 0, 0.014);
    for (const edge of [-1, 1]) {
      chest.block(
        side * 0.52,
        0.36,
        0.37 * edge,
        0.117,
        0.49,
        0.072,
        p.iron,
        0,
        0.012,
      );
      for (const y of [0.23, 0.377, 0.502]) {
        chest.beam(
          point(0.52 * side, y, 0.391 * edge),
          point(0.52 * side, y, 0.422 * edge),
          0.036,
          0.031,
          p.trim,
          6,
        );
      }
      chest.block(
        side * 0.58,
        0.103,
        edge * 0.32,
        0.15,
        0.19,
        0.134,
        p.brass,
        0,
        0.034,
      );
    }
    chest.block(side * 0.659, 0.339, 0, 0.056, 0.14, 0.26, p.brass, 0, 0.014);
  }
  lidArcs(lid, 0, 1.31, 0.364, wood);
  for (const x of [-0.52, 0, 0.52]) {
    lidArcs(lid, x, 0.129, 0.391, p.iron);
    for (const edge of [-1, 1]) {
      lidArcs(lid, x + edge * 0.056, 0.019, 0.395, p.trim);
    }
  }
  lid.block(0, 0.05, 0.742, 0.195, 0.197, 0.042, p.trim, 0, 0.024);
  lid.block(0, 0.051, 0.768, 0.062, 0.098, 0.036, p.iron, 0, 0.009);
  chest.build(root, site.lit, true, true);
  lid.build(hinge, site.lit, true, true);
  const sparkle = tracer(bench, 1.39, 0xffd469);
  const glint = lights.aura(root, point(0, 0.38, 0.48), 0xffb94e, 1.69, 0.52);
  const light = lights.stain(root, 0, 0, 2.75, 0.56, 0xffb64e, true);
  lights.stain(root, 0, 0, 2.32, 0.73, 0x130d0c);
  const facets = new Batch();
  for (let i = 0; i < 41; i++) {
    const x = rng.range(-0.49, 0.49);
    const z = rng.range(-0.243, 0.243);
    const y = rng.range(0.33, 0.52);
    facets.post(
      x,
      y,
      z,
      0.083,
      0.087,
      0.032,
      tint(p.trim, rng.range(0.74, 1.32)),
      8,
    );
  }
  const stash = facets.build(root, site.lit, false, true);
  let target = 0;
  let initialized = false;
  site.effects.push((_t, dt) => {
    hinge.rotation.x += (target - hinge.rotation.x) * (1 - Math.exp(-dt * 8.1));
  });
  return (used) => {
    target = used ? -1.52 : 0;
    if (!initialized) {
      initialized = true;
      hinge.rotation.x = target;
    }
    sparkle.visible = !used;
    glint.visible = !used;
    light.visible = !used;
    stash.visible = !used;
  };
}

function tablet(bench: Workbench): Sync {
  const { site, lights, root, rng } = bench;
  const { p } = site;
  const stone = new Batch();
  const ink = new Batch();
  stone.block(0, 0.132, 0, 1.06, 0.28, 0.79, p.worn, 0, 0.112);
  stone.block(0, 0.314, 0, 0.91, 0.115, 0.68, p.granite, 0, 0.09);
  stone.block(0, 0.87, 0, 0.824, 1.14, 0.443, p.paving, 0, 0.071);
  stone.block(0, 0.87, 0.225, 0.606, 0.812, 0.052, p.worn, 0, 0.041);
  const contour = [
    [-0.49, 1.347],
    [0.49, 1.347],
    [0.49, 1.499],
    [0, 1.842],
    [-0.49, 1.499],
  ];
  stone.prism(
    contour.map(([u, v]) => point(u, v, -0.296)),
    contour.map(([u, v]) => point(u, v, 0.296)),
    p.granite,
    p.paving,
  );
  for (const side of [-1, 1]) {
    stone.post(side * 0.381, 0.326, 0.253, 0.063, 0.064, 1.02, p.brass, 6);
    stone.beam(
      point(side * 0.472, 1.47, 0.31),
      point(0, 1.785, 0.31),
      0.033,
      0.031,
      p.trim,
      5,
    );
  }
  roundel(
    stone,
    {
      x: 0,
      y: 1.486,
      z: 0.304,
      rise: 0,
      width: 0,
      yaw: 0,
    },
    0.084,
    0.036,
    0.03,
    p.trim,
    10,
  );
  for (let row = 0; row < 5; row++) {
    const n = row === 4 ? 3 : 5;
    for (let col = 0; col < n; col++) {
      const x = (col - 2) * 0.089;
      const y = 1.137 - row * 0.139;
      const stem = point(x, y, 0.264);
      const tip = point(x + rng.range(-0.012, 0.019), y - 0.077, 0.264);
      const tangent = point(x + rng.sign() * 0.035, y - 0.021, 0.264);
      ink.beam(stem, tip, 0.008, 0.011, 0xb9f3ff, 3);
      ink.beam(tangent, along(stem, tip, 0.57), 0.008, 0.008, 0xd4f8ff, 3);
    }
  }
  stone.build(root, site.stone, true, true);
  const glyphs = ink.build(root, site.bright, false, false);
  const sparkle = tracer(bench, 2.114, 0xa4eeff);
  const flare = lights.aura(root, point(0, 0.934, 0.337), 0x73cbff, 1.31, 0.48);
  lights.stain(root, 0, 0, 1.83, 0.65, 0x130e0b);
  return (used) => {
    sparkle.visible = !used;
    flare.visible = !used;
    glyphs.material = used ? site.lit : site.bright;
  };
}

function altar(bench: Workbench): Sync {
  const { site, lights, root } = bench;
  const { p } = site;
  const base = new Batch();
  const amber = new Batch();
  base.post(0, 0.023, 0, 0.942, 0.861, 0.164, p.worn, 10);
  base.post(0, 0.187, 0, 0.723, 0.723, 0.134, p.granite, 10);
  base.post(0, 0.321, 0, 0.672, 0.54, 0.19, p.paving, 10);
  base.post(0, 0.511, 0, 0.48, 0.42, 0.443, p.granite, 10);
  base.post(0, 0.877, 0, 0.486, 0.486, 0.111, p.brass, 10);
  base.post(0, 0.988, 0, 0.44, 0.699, 0.216, p.paving, 10);
  base.post(0, 1.2, 0, 0.723, 0.731, 0.099, p.brass, 10);
  amber.post(0, 1.295, 0, 0.606, 0.616, 0.021, 0xa1ffce, 24);
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    const start = radial(point(0, 0.341, 0), a, 0.519);
    const tip = radial(point(0, 1.18, 0), a, 0.429);
    base.beam(start, tip, 0.079, 0.054, p.paving, 5);
    const at = radial(point(0, 0.225, 0), a, 0.744);
    base.post(at.x, at.y, at.z, 0.069, 0.062, 0.223, p.high, 6);
    amber.post(at.x, at.y + 0.223, at.z, 0.047, 0, 0.145, p.core, 5);
  }
  base.build(root, site.stone, true, true);
  amber.build(root, site.bright, false, false);
  const ring = section(root, 'Healing seal');
  ring.position.y = 1.98;
  for (let i = 0; i < 2; i++) {
    const orbit = new Mesh(
      new TorusGeometry(0.46 + i * 0.19, 0.021, 5, 28),
      new MeshBasicMaterial({ color: i === 0 ? 0x92ffdd : 0xffd69c }),
    );
    orbit.rotation.x = 0.437 + i * 0.73;
    ring.add(orbit);
    site.effects.push((t) => {
      orbit.rotation.y = t * (i === 0 ? 1.36 : -0.9);
    });
  }
  const gem = new Batch();
  gem.post(0, -0.387, 0, 0, 0.18, 0.372, 0x29987e, 6, 0xc5ffe8);
  gem.post(0, -0.016, 0, 0.18, 0, 0.308, 0xc5ffe8, 6, 0x53e7ca);
  gem.build(ring, site.bright, false, false);
  const halo = lights.aura(root, point(0, 1.95, 0), 0x4affa9, 3.12, 0.69);
  lights.stain(root, 0, 0, 2.83, 0.64, 0x130e0b);
  const light = lights.stain(root, 0, 0, 4.15, 0.83, 0x40d99b, true);
  const mark = tracer(bench, 2.944, 0xc1ffe9);
  site.effects.push((t) => {
    ring.position.y = 1.97 + 0.112 * Math.sin(t * 2.15);
    ring.rotation.y = t * 0.67;
  });
  return (used) => {
    mark.visible = !used;
    halo.material.opacity = used ? 0.26 : 0.69;
    light.material.opacity = used ? 0.44 : 0.83;
    ring.scale.setScalar(used ? 0.68 : 1);
  };
}

function ore(bench: Workbench): Sync {
  const { site, lights, root, rng } = bench;
  const { p } = site;
  const pile = new Batch();
  for (let i = 0; i < 7; i++) {
    const rock = radial(point(), (tau * i) / 7, 0.316);
    pile.boulder(
      rng,
      rock.x,
      0.022,
      rock.z,
      rng.range(0.16, 0.35),
      rng.range(0.12, 0.35),
      rng.range(0.15, 0.26),
      tint(p.granite, rng.range(0.6, 1.04)),
      5,
    );
  }
  pile.boulder(rng, 0, 0.053, 0, 0.36, 0.24, 0.335, p.worn, 6);
  pile.build(root, site.stone, false, true);
  const crystal = new Batch();
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6;
    const root = radial(point(), a, 0.12);
    const tip = radial(root, a, rng.range(0.14, 0.31), rng.range(0.51, 0.811));
    const waist = along(root, tip, 0.77);
    const thickness = rng.range(0.076, 0.123);
    crystal.beam(root, waist, thickness * 0.73, thickness, 0x5d5487, 6, 0xc8a4ff);
    crystal.beam(waist, tip, thickness, 0, 0xc8a4ff, 6, 0xf2e9ff);
  }
  const shards = crystal.build(root, site.bright, false, false);
  const sparkle = tracer(bench, 1.157, 0xe2baff, 0.77);
  const bloom = lights.aura(root, point(0, 0.45, 0), 0xc195ff, 1.8, 0.68);
  lights.stain(root, 0, 0, 1.98, 0.61, 0x251b2e);
  return (used) => {
    shards.visible = !used;
    sparkle.visible = !used;
    bloom.visible = !used;
  };
}

function herb(bench: Workbench): Sync {
  const { site, root, rng, lights } = bench;
  const plant = new Batch();
  const flowers = new Batch();
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14;
    const base = point(0, 0.061, 0);
    const center = radial(base, a, rng.range(0.11, 0.249), rng.range(0.21, 0.41));
    const tip = radial(base, a, rng.range(0.29, 0.536), rng.range(0.11, 0.316));
    plant.quad(
      base,
      radial(center, a + 1.57, 0.079),
      tip,
      radial(center, a - 1.57, 0.079),
      [0x1a4d2b, 0x68b365, 0xaaeb78, 0x37745c],
    );
  }
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5;
    const bloom = radial(point(), a, 0.23, rng.range(0.49, 0.7));
    plant.beam(point(), bloom, 0.026, 0.012, 0x316141, 4, 0x8cbe65);
    for (let j = 0; j < 6; j++) {
      const theta = (tau * j) / 6;
      const outer = radial(bloom, theta, 0.125, 0.043);
      flowers.quad(
        bloom,
        radial(bloom, theta + 0.59, 0.083, 0.079),
        outer,
        radial(bloom, theta - 0.59, 0.083, 0.079),
        [0xe95836, 0xef8463, 0xffdfa7, 0xf79e74],
      );
    }
    flowers.post(bloom.x, bloom.y, bloom.z, 0.045, 0.018, 0.099, 0xffd45e, 5);
  }
  const stalk = plant.build(root, site.lit, false, true);
  const petals = flowers.build(root, site.bright, false, false);
  const sparkle = tracer(bench, 1.077, 0xafff8a, 0.83);
  const bloom = lights.aura(root, point(0, 0.38, 0), 0x82ff78, 1.731, 0.63);
  return (used) => {
    petals.visible = !used;
    sparkle.visible = !used;
    bloom.visible = !used;
    stalk.scale.y = used ? 0.31 : 1;
  };
}

const builders = {
  chest: reliquary,
  lore: tablet,
  shrine: altar,
  ore,
  herb,
};
const sizes = {
  chest: 0.7,
  lore: 0.51,
  shrine: 0.69,
  ore: 0,
  herb: 0,
};

export function relics(site: Site, lights: LightKit, props: Prop[]) {
  const states = new Map<string, Sync>();
  const rng = site.seed(611);
  const group = section(site.root, 'Pilgrim relics');
  for (const prop of props) {
    if (prop.kind === 'portal') continue;
    const root = section(group, prop.id);
    root.position.set(prop.x, 0, prop.z);
    root.rotation.y = prop.x > 0 ? -0.52 : 0.52;
    const radius = sizes[prop.kind];
    if (radius) site.collide(prop.x, prop.z, radius);
    const use = builders[prop.kind]({ site, root, rng, lights });
    let spent = prop.used;
    states.set(prop.id, (next) => {
      if (next === spent) return;
      spent = next;
      use(next);
    });
    use(prop.used);
  }
  return (changes: Prop[]) => {
    for (const prop of changes) {
      states.get(prop.id)?.(prop.used);
    }
  };
}
