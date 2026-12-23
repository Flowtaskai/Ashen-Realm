import assert from 'node:assert/strict';
import test from 'node:test';
import {
  Color,
  Fog,
  LineSegments,
  Mesh,
  Object3D,
  Points,
  Scene,
  ShaderMaterial,
  Sprite,
  Texture,
  type BufferGeometry,
  type Material,
} from 'three';
import { buildWorld } from '../src/world';
import { SealTransition } from '../src/world/awakening';
import { StrideTracker } from '../src/world/footfall';
import { curvePoint, curveTangent } from '../src/world/flock';
import { Batch, Dice, point } from '../src/world/stone';
import { journey, propsFor } from '../src/game/chapters';
import { clear, distance } from '../src/game/math';

// Node has no Canvas2D. Supply the drawing surface only, retaining the real
// Three.js object graph, shader uniforms, mesh builders and lifecycle.
function withCanvas(run: () => void) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'document');
  const noop = () => {};
  function createElement(name: string) {
    assert.equal(name, 'canvas');
    const drawing = {
      arc: noop,
      beginPath: noop,
      clip: noop,
      closePath: noop,
      createRadialGradient: () => ({ addColorStop: noop }),
      fill: noop,
      fillRect: noop,
      lineTo: noop,
      moveTo: noop,
      quadraticCurveTo: noop,
      restore: noop,
      rotate: noop,
      save: noop,
      scale: noop,
      stroke: noop,
      translate: noop,
    };
    return { width: 0, height: 0, getContext: () => drawing };
  }
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement },
  });
  try {
    run();
  } finally {
    if (previous) Object.defineProperty(globalThis, 'document', previous);
    else Reflect.deleteProperty(globalThis, 'document');
  }
}

function inspect(root: Object3D) {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const textures = new Set<Texture>();
  root.traverse((node) => {
    if (
      !(
        node instanceof Mesh ||
        node instanceof Points ||
        node instanceof LineSegments ||
        node instanceof Sprite
      )
    )
      return;
    if (!(node instanceof Sprite)) geometries.add(node.geometry);
    const layers = Array.isArray(node.material) ? node.material : [node.material];
    for (const layer of layers) materials.add(layer);
  });
  for (const material of materials) {
    for (const v of Object.values(material)) {
      if (v instanceof Texture) textures.add(v);
    }
    if (material instanceof ShaderMaterial) {
      for (const uniform of Object.values(material.uniforms)) {
        if (uniform.value instanceof Texture) textures.add(uniform.value);
      }
    }
  }
  return { geometries, materials, textures };
}

for (const stage of [0, 1, 2] as const) {
  const chapter = journey[stage];
  test(chapter.title + ' keeps the road and patrol starts clear', () => {
    withCanvas(() => {
      const scene = new Scene();
      const props = propsFor(stage);
      const world = buildWorld(scene, stage, props);
      assert.equal(world.obstacles.length, 19);
      const player = { x: 0, z: 17 };
      const gate = props.find((p) => p.kind === 'portal')!;
      assert.ok(clear(player, gate, world.obstacles, 3));
      for (const enemy of chapter.patrols) {
        assert.ok(
          clear(enemy, enemy, world.obstacles, 0.57),
          enemy.kind + ' blocked at ' + enemy.x + ',' + enemy.z,
        );
      }
      for (const solid of world.obstacles) {
        assert.ok(solid.radius > 0);
        assert.ok(distance(solid, { x: 0, z: -20 }) > solid.radius + 6.5);
      }
      const resources = inspect(scene);
      for (const geometry of resources.geometries) {
        const positions = geometry.getAttribute('position');
        assert.ok(positions.count > 0);
        assert.ok(positions.array.every(Number.isFinite));
        if (geometry.index) {
          assert.ok(
            geometry.index.array.every((i) => i >= 0 && i < positions.count),
          );
        }
        const colors = geometry.getAttribute('color');
        if (colors) assert.equal(colors.count, positions.count);
      }
      world.dispose();
    });
  });
  test(
    chapter.title + ' restores relics, moves the gate and releases GPU resources',
    () => {
      withCanvas(() => {
        const scene = new Scene();
        const priorFog = new Fog(0x191e24, 2, 31);
        const priorSky = new Color(0x6c502f);
        scene.fog = priorFog;
        scene.background = priorSky;
        const hero = new Object3D();
        scene.add(hero);
        const props = propsFor(stage, [stage + '-chest-0']);
        const world = buildWorld(scene, stage, props);
        world.sync(props, false);
        const gate = scene.getObjectByName('Unbound gate')!;
        const lock = scene.getObjectByName('Locked gate')!;
        const chest = scene.getObjectByName(stage + '-chest-0')!;
        const hinge = chest.getObjectByName('Lid hinge')!;
        const chest2 = scene.getObjectByName(stage + '-chest-1')!;
        const hinge2 = chest2.getObjectByName('Lid hinge')!;
        assert.equal(hinge.rotation.x, -1.52);
        assert.equal(hinge2.rotation.x, 0);
        assert.equal(gate.visible, false);
        assert.equal(lock.visible, true);
        const allClaimed = props.map((p) => ({ ...p, used: true }));
        world.sync(allClaimed, true);
        for (let frame = 0; frame < 150; frame++) {
          world.update(frame / 30, 1 / 30, { x: -4.6, z: 16 - frame * 0.22 });
        }
        assert.ok(Math.abs(hinge2.rotation.x + 1.52) < 0.0001);
        assert.equal(gate.visible, true);
        assert.equal(lock.visible, false);
        assert.equal(scene.getObjectByName('Restored covenant')?.visible, true);
        const { geometries, materials, textures } = inspect(scene);
        const resources = [...geometries, ...materials, ...textures];
        let freed = 0;
        for (const resource of resources) {
          resource.addEventListener('dispose', () => {
            freed++;
          });
        }
        world.dispose();
        world.dispose();
        assert.equal(freed, resources.length);
        assert.equal(scene.background, priorSky);
        assert.equal(scene.fog, priorFog);
        assert.deepEqual(scene.children, [hero]);
        world.update(7, 0.02, { x: 0, z: 17 });
        world.sync(props, false);
        assert.equal(gate.visible, true);
      });
    },
  );
}

test('Malformed relics fail before the world changes an existing scene', () => {
  const props = propsFor(0);
  const scene = new Scene();
  assert.throws(
    () => buildWorld(scene, 0, [props[0], props[0]]),
    /Duplicate world prop/,
  );
  assert.throws(
    () => buildWorld(scene, 1, [{ ...props[1], x: NaN }]),
    /Invalid world position/,
  );
  assert.equal(scene.children.length, 0);
  assert.equal(scene.background, null);
});

test('A persisted seal appears settled while a newly won seal transitions exactly once', () => {
  const state = new SealTransition();
  state.sync(true);
  assert.equal(state.settled, 1);
  state.sync(false);
  state.sync(true);
  assert.equal(state.elapsed, 0);
  state.step(1.97);
  state.sync(true);
  assert.equal(state.settled, 0.5);
  state.step(1.97);
  assert.equal(state.settled, 1);
  state.sync(false);
  state.step(5);
  assert.equal(state.settled, 0);
});

test('Footsteps alternate and remain at the same world distances at 30 and 120 fps', () => {
  function run(fps: number) {
    const tracker = new StrideTracker();
    const marks: { x: number; z: number; foot: number }[] = [];
    for (let i = 0; i <= fps * 3; i++) {
      tracker.walk({ x: 0, z: (5 * i) / fps }, 1 / fps, (s) => marks.push(s));
    }
    return marks;
  }
  const a = run(30);
  const b = run(120);
  assert.ok(a.length > 10);
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    assert.ok(Math.abs(a[i].z - b[i].z) < 0.00001);
    assert.equal(a[i].foot, b[i].foot);
    if (i > 0) assert.equal(a[i].foot, -a[i - 1].foot);
  }
});

test('Stride tracker does not place tracks across a chapter reset or teleport', () => {
  const tracker = new StrideTracker();
  const emit = () => assert.fail('Unexpected print');
  tracker.walk({ x: 0, z: 17 }, 0.016, emit);
  tracker.walk({ x: 0, z: -28 }, 0.016, emit);
  tracker.reset();
  tracker.walk({ x: 2, z: -28 }, 0.016, emit);
  tracker.walk({ x: 2, z: -28 }, 0.016, emit);
});

test('Flight curve begins and ends at authored anchors and follows its tangent', () => {
  const path = {
    origin: point(-6, 0.13, 8),
    lift: point(-8, 3.2, 5),
    approach: point(-10, 7, -1),
    destination: point(-18, 12, -5),
    duration: 4,
  };
  assert.deepEqual(curvePoint(path, 0, point()), path.origin);
  assert.deepEqual(curvePoint(path, 1, point()), path.destination);
  for (const t of [0.11, 0.33, 0.5, 0.78, 0.91]) {
    const slope = curvePoint(path, t + 0.0001, point())
      .sub(curvePoint(path, t - 0.0001, point()))
      .normalize();
    assert.ok(curveTangent(path, t, point()).dot(slope) > 0.99999);
  }
});

test('Seeded masonry is stable and capped beams have valid triangle normals', () => {
  function build(seed: number) {
    const b = new Batch();
    const rng = new Dice(seed);
    b.boulder(rng, 0, 0, 0, 1, 2, 1.3, 0x456754);
    b.beam(point(1, 0, 0), point(1, 2, 0), 0.67, 0, 0x446271, 6);
    b.beam(point(0, 0, 0), point(1, 0, 0), 0.33, 0.5, 0x552314, 5);
    return b.geometry();
  }
  const first = build(21);
  assert.deepEqual(
    first.attributes.position.array,
    build(21).attributes.position.array,
  );
  assert.notDeepEqual(
    first.attributes.position.array,
    build(22).attributes.position.array,
  );
  const normal = first.getAttribute('normal');
  for (let i = 0; i < normal.count; i++) {
    assert.ok(
      Math.abs(point().fromBufferAttribute(normal, i).length() - 1) < 0.00001,
    );
  }
});
