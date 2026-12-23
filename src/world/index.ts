import { wildlife } from './flock';
import { awakening } from './awakening';
import { tracks } from './footfall';
import { cloister } from './cloister';
import { lightWells } from './light';
import { citadelOfAsh } from './foundry';
import { iceCitadel } from './frost';
import {
  DirectionalLight,
  Material,
  LineSegments,
  Mesh,
  Points,
  ShaderMaterial,
  Sprite,
  Texture,
} from 'three';
import type { BuildWorld } from '../contracts';
import { Site } from './palette';
import { Batch } from './stone';
import { horizon } from './sky';
import { causeway } from './causeway';
import { processional, cathedral } from './arches';
import { banners } from './banners';
import { orchard } from './orchard';
import { braziers, weather, LightKit } from './embers';
import { relics } from './relics';
import { gate } from './gate';

function recycle(site: Site) {
  const textures = new Set<Texture>();
  const materials = new Set<Material>();
  site.root.traverse((node) => {
    if (node instanceof DirectionalLight) node.shadow.dispose();
    if (
      node instanceof Mesh ||
      node instanceof LineSegments ||
      node instanceof Points ||
      node instanceof Sprite
    ) {
      if (!(node instanceof Sprite)) node.geometry.dispose();
      const group = Array.isArray(node.material)
        ? node.material
        : [node.material];
      for (const material of group) materials.add(material);
    }
  });
  for (const material of materials) {
    for (const value of Object.values(material)) {
      if (value instanceof Texture) textures.add(value);
    }
    if (material instanceof ShaderMaterial) {
      for (const { value } of Object.values(material.uniforms)) {
        if (value instanceof Texture) textures.add(value);
      }
    }
    material.dispose();
  }
  for (const texture of textures) texture.dispose();
  site.effects.length = 0;
  site.root.removeFromParent();
  site.root.clear();
}

export const buildWorld: BuildWorld = (scene, stage, props) => {
  const ids = new Set<string>();
  for (const prop of props) {
    if (ids.has(prop.id)) {
      throw new Error('Duplicate world prop: ' + prop.id);
    }
    if (!Number.isFinite(prop.x) || !Number.isFinite(prop.z)) {
      throw new RangeError('Invalid world position: ' + prop.id);
    }
    ids.add(prop.id);
  }
  const site = new Site(stage);
  const lights = new LightKit();

  const previousFog = scene.fog;
  const previousBackground = scene.background;
  horizon(scene, site);
  const fog = scene.fog;
  const background = scene.background;
  causeway(site);
  if (stage === 1) {
    iceCitadel(site, lights);
  } else if (stage === 2) {
    citadelOfAsh(site, lights);
  } else {
    const stone = new Batch();
    const inlay = new Batch();
    processional(site, stone, inlay);
    cathedral(site, stone, inlay);
    stone.build(site.root, site.stone, true, true);
    inlay.build(site.root, site.bright, false, false);
    cloister(site);
  }
  banners(site);
  orchard(site);
  braziers(site, lights);
  weather(site, lights);
  lightWells(site, lights);
  tracks(site);
  wildlife(site);
  awakening(site, lights);
  const changeRelics = relics(site, lights, props);
  const unlock = gate(site, lights);
  scene.add(site.root);
  let alive = true;
  return {
    obstacles: site.obstacles,
    update(time, dt, player) {
      if (!alive) return;
      site.seal.step(dt);
      for (const effect of site.effects) effect(time, dt, player);
    },
    sync(props, portalOpen) {
      if (!alive) return;
      changeRelics(props);
      unlock(portalOpen);
      site.seal.sync(portalOpen);
    },
    dispose() {
      if (!alive) return;
      alive = false;
      recycle(site);
      if (scene.fog === fog) scene.fog = previousFog;
      if (scene.background === background) scene.background = previousBackground;
    },
  };
};
