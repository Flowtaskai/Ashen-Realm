import { Group, type SkinnedMesh } from 'three';
import type { BuildActor, Pose } from '../contracts';
import { Forge, actorMaterial } from './forge';
import { fighter } from './fighter';
import { hound } from './hound';
import type { Kind } from './rig';

const sizes: Record<Kind, [number, number, number]> = {
  hero: [1, 1, 1],
  husk: [0.87, 0.96, 0.86],
  knight: [1.22, 1.1, 1.17],
  archer: [0.85, 0.96, 0.88],
  hound: [1, 1, 1],
  mage: [0.98, 1.06, 1],
  warden: [1.93, 1.61, 1.68],
  oracle: [1.44, 1.53, 1.46],
  king: [1.83, 1.68, 1.79],
};

export const buildActor: BuildActor = (kind, stage) => {
  const root = new Group();
  root.name = kind;
  const material = actorMaterial();
  let model: SkinnedMesh | undefined;
  let animate: (pose: Pose) => void;
  let blade = -1;
  let plate = -1;
  let disposed = false;
  let last: Pose = {
    motion: 'idle',
    progress: 0,
    time: 0,
    speed: 0,
    combo: 0,
    flash: 0,
  };
  function clear() {
    if (!model) return;
    root.remove(model);
    model.geometry.dispose();
    model.skeleton.dispose();
    model = undefined;
  }
  function equip(weapon: number, armor: number) {
    const w = Math.min(3, Math.max(0, weapon | 0));
    const a = Math.min(3, Math.max(0, armor | 0));
    if (disposed || (model && (kind !== 'hero' || (w === blade && a === plate))))
      return;
    const f = new Forge();
    const motion =
      kind === 'hound' ? hound(f, stage) : fighter(f, kind, stage, w, a);
    const mesh = f.build(material);
    mesh.scale.set(...sizes[kind]);
    clear();
    model = mesh;
    blade = w;
    plate = a;
    animate = motion;
    root.add(model);
    animate(last);
  }
  equip(0, 0);
  return {
    root,
    equip,
    animate(pose) {
      if (disposed) return;
      last = pose;
      animate(pose);
      const flash = Math.max(0, Math.min(1, pose.flash));
      material.emissive.setRGB(flash * 1.6, flash * 0.43, flash * 0.21);
    },
    dispose() {
      disposed = true;
      clear();
      material.dispose();
      root.removeFromParent();
    },
  };
};
