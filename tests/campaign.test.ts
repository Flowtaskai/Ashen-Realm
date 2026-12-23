import assert from 'node:assert/strict';
import test from 'node:test';
import { Battle } from '../src/game/battle';
import { Campaign } from '../src/game/campaign';
import { journey, modes, propsFor } from '../src/game/chapters';
import { blank } from '../src/game/model';
import { distance, heading, clear } from '../src/game/math';
import { strike } from '../src/game/moves';
import { Adventure } from '../src/rpg/adventure';
import { equipment } from '../src/rpg/catalog';
import type { Circle, Point, Prop, Stage } from '../src/contracts';

const dt = 1 / 60;

// Mirror the pillars, trees and relics without initializing WebGL in Node.
function chapterTerrain(props: Prop[]) {
  const walls: Circle[] = [];
  for (const sign of [-1, 1]) {
    for (const z of [8.5, -2, -15])
      walls.push({ x: sign * 6.5, z, radius: 1.11 });
    walls.push({ x: sign * 4.9, z: -28, radius: 1.48 });
    for (const z of [15, -5, -24]) walls.push({ x: sign * 14, z, radius: 1.37 });
  }
  const radii = {
    chest: 0.7,
    lore: 0.51,
    shrine: 0.69,
    ore: 0,
    herb: 0,
    portal: 0,
  };
  for (const item of props) {
    const radius = radii[item.kind];
    if (radius) walls.push({ x: item.x, z: item.z, radius });
  }
  return walls;
}

function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function nearest<T extends Point>(from: Point, targets: T[]) {
  return targets.reduce<T | undefined>(
    (best, next) =>
      !best || distance(next, from) < distance(best, from) ? next : best,
    undefined,
  );
}

function decide(game: Battle) {
  const input = blank();
  const p = game.player;
  const enemies = game.enemies.filter((e) => e.alive);
  const enemy = nearest(p, enemies);
  const prop = nearest(
    p,
    game.props.filter((x) => !x.used && x.kind !== 'portal'),
  );
  const gate = game.props.find((x) => x.kind === 'portal')!;
  const collect =
    prop && (!enemy || (distance(p, enemy) > 5 && distance(p, prop) < 4));
  const goal = collect ? prop : (enemy ?? gate);
  const near = game.nearest;
  const gap = distance(p, goal);
  const fighting = goal === enemy;
  const direct = clear(p, goal, game.obstacles, 0.39);
  const approach = direct || !fighting ? goal : game.routes.next(p, goal);
  input.view = heading(p, approach);
  if (p.action) return input;
  if (p.hp < 0.56 * p.maxHp && game.stats.potions && !p.healing) {
    input.press.add('potion');
  } else if (near && near.kind !== 'portal' && !fighting) {
    input.press.add('interact');
  } else if (!enemy && !prop && near === gate) {
    input.press.add('interact');
  } else if (
    fighting &&
    enemy.phase === 'windup' &&
    enemy.timer < 0.19 &&
    gap < 4 &&
    p.stamina >= 22
  ) {
    if (strike(enemy.move).unblockable) {
      input.side = 1;
      input.press.add('dodge');
    } else input.guard = true;
  } else if (
    fighting &&
    gap < 5.9 &&
    p.spell === 0 &&
    p.stamina >= 15 &&
    clear(p, goal, game.obstacles)
  ) {
    input.press.add('cast');
  } else if (fighting && gap < 2.44 && clear(p, goal, game.obstacles)) {
    input.light = true;
  } else {
    input.forward = 1;
  }
  return input;
}

function atCamp(game: Battle, rpg: Adventure) {
  for (const q of rpg.available()) {
    assert.ok(rpg.claim(q.id).ok);
  }
  for (const id of ['edge', 'edge', 'raven', 'blood', 'breach']) {
    if (!rpg.stats().points) break;
    rpg.learn(id);
  }
  for (const item of rpg.data.owned) {
    const candidate = equipment(item);
    const worn = equipment(rpg.data.worn[candidate.slot]);
    if (candidate.grade > worn.grade) assert.ok(rpg.equip(item).ok);
  }
  game.refresh();
}

for (const mode of ['story', 'standard', 'veteran'] as const) {
  test(
    modes[mode].title +
      ' can be completed using legal controls, progression and collision boundaries',
    () => {
      const rpg = new Adventure();
      const game = new Battle(rpg, mode);
      game.rng = random(407);
      const chapters: Stage[] = [];
      const signals: string[] = [];
      const defeated = new Set<string>();
      for (let frame = 0; frame < 60 * 480 && !game.completed; frame++) {
        if (chapters.at(-1) !== game.stage) {
          chapters.push(game.stage);
          game.setTerrain(chapterTerrain(game.props));
          atCamp(game, rpg);
        }
        const intent = decide(game);
        assert.ok(Math.hypot(intent.forward, intent.side) <= 1);
        assert.ok(Number.isFinite(intent.view));
        game.tick(dt, intent);
        assert.ok(game.player.hp >= 0 && game.player.hp <= game.stats.maxHp);
        assert.ok(
          game.player.stamina >= 0 &&
            game.player.stamina <= game.stats.maxStamina,
        );
        for (const e of game.enemies) if (!e.alive) defeated.add(e.id);
        for (const cue of game.cues.splice(0)) {
          if (cue.type === 'next' || cue.type === 'won' || cue.type === 'lost')
            signals.push(cue.type);
        }
        if (game.waiting && !game.completed) {
          if (signals.at(-1) === 'lost') {
            game.respawn();
            game.setTerrain(chapterTerrain(game.props));
          } else {
            assert.equal(signals.at(-1), 'next');
            assert.ok(game.cleared);
            assert.ok(game.advance());
          }
        }
      }
      const diagnostic = JSON.stringify({
        stage: game.stage,
        hero: game.player,
        results: game.records,
        remaining: game.enemies.filter((e) => e.alive).map((e) => e.kind),
        props: game.props.filter((x) => !x.used),
        signals,
      });
      assert.ok(game.completed, diagnostic);
      assert.deepEqual(chapters, [0, 1, 2]);
      assert.deepEqual(
        signals.filter((s) => s !== 'lost'),
        ['next', 'next', 'won'],
      );
      assert.equal(
        game.records.slain,
        journey.reduce((n, ch) => n + ch.patrols.length, 0),
      );
      assert.equal(game.records.slain, defeated.size);
      assert.equal(game.records.bosses, 3);
      assert.equal(game.records.chests, 6);
      assert.ok(game.records.spells > 0);
      assert.ok(game.stats.level > 1);
      assert.ok(game.stats.weapon > 0);
      assert.deepEqual(rpg.data.cleared, [0, 1, 2]);
      assert.equal(rpg.data.library.length, 6);
      assert.equal(rpg.data.collected.length, 27);
      assert.equal(
        game.records.falls,
        signals.filter((s) => s === 'lost').length,
      );
      assert.equal(game.advance(), false);
      const finished = game.snapshot();
      const restored = new Battle(
        new Adventure(finished.character),
        'standard',
        finished,
      );
      assert.equal(restored.completed, true);
      assert.equal(restored.mode, mode);
      assert.equal(restored.cleared, true);
      assert.deepEqual(restored.records, game.records);
      assert.deepEqual(restored.stats, game.stats);
      restored.tick(dt, blank());
      assert.equal(restored.time, 0);
    },
  );
}

test('each chapter has one guardian and a unique persistent ID per pickup', () => {
  const ids = new Set<string>();
  for (const stage of [0, 1, 2] as const) {
    const chapter = journey[stage];
    assert.equal(
      chapter.patrols.filter((x) => x.kind === chapter.ruler).length,
      1,
    );
    const props = propsFor(stage);
    assert.equal(props.filter((x) => x.kind === 'portal').length, 1);
    assert.equal(props.filter((x) => x.kind === 'shrine').length, 1);
    for (const prop of props) {
      assert.ok(!ids.has(prop.id));
      ids.add(prop.id);
      assert.equal(prop.used, false);
    }
  }
});

test('an unclaimed seal prevents both gate interaction and accidental chapter advance', () => {
  const game = new Campaign(new Adventure(), 'standard');
  const gate = game.props.find((x) => x.kind === 'portal')!;
  Object.assign(game.player, { x: gate.x, z: gate.z + 1 });
  assert.equal(game.nearest, gate);
  game.interact();
  assert.equal(gate.used, false);
  assert.equal(game.waiting, false);
  assert.equal(game.completed, false);
  assert.equal(game.advance(), false);
  assert.equal(game.stage, 0);
  assert.ok(
    game.cues.some((c) => c.type === 'message' && c.text.includes('bound')),
  );
});

test('resting, drinking and reloading do not duplicate one-time rewards', () => {
  const rpg = new Adventure();
  const game = new Campaign(rpg, 'veteran');
  const attach = (kind: Prop['kind']) => {
    const prop = game.props.find((x) => x.kind === kind)!;
    game.player.x = prop.x;
    game.player.z = prop.z + 1;
    assert.equal(game.nearest, prop);
    game.interact();
    assert.equal(prop.used, true);
    return prop;
  };
  const chest = attach('chest');
  const withChest = rpg.save();
  game.interact();
  assert.deepEqual(rpg.save(), withChest);
  assert.equal(game.records.chests, 1);
  const full = game.stats.potions;
  game.potion();
  assert.equal(game.stats.potions, full);
  game.player.hp = 7;
  game.player.burn = 4;
  game.player.slow = 3;
  game.potion();
  assert.equal(game.stats.potions, full - 1);
  assert.equal(game.records.heals, 1);
  assert.equal(game.player.burn, 0);
  assert.equal(game.player.slow, 0);
  game.potion();
  assert.equal(game.stats.potions, full - 1);
  const shrine = attach('shrine');
  assert.equal(game.player.hp, game.stats.maxHp);
  assert.equal(game.checkpoint, shrine);
  const note = attach('lore');
  const save = JSON.parse(JSON.stringify(game.snapshot()));
  const loaded = new Campaign(new Adventure(save.character), 'standard', save);
  assert.deepEqual(loaded.stats, game.stats);
  assert.equal(loaded.mode, 'veteran');
  assert.equal(loaded.checkpoint?.id, shrine.id);
  assert.deepEqual(
    new Set(loaded.snapshot().used),
    new Set([shrine.id, note.id, chest.id]),
  );
  loaded.respawn();
  assert.equal(loaded.player.x, shrine.x);
  assert.equal(loaded.player.z, shrine.z + 1.65);
  assert.equal(loaded.player.hp, loaded.stats.maxHp);
  assert.equal(loaded.player.immune, 3);
  assert.ok(loaded.stats.potions >= 3);
  assert.equal(loaded.records.chests, 1);
  assert.equal(loaded.nearest, undefined);
});

test('snapshots isolate mutable RPG, location and record state', () => {
  const rpg = new Adventure();
  const game = new Campaign(rpg, 'standard');
  const saved = game.snapshot();
  const start = rpg.save();
  game.player.x = 3;
  game.records.heals++;
  game.props[0].used = true;
  rpg.reward({ type: 'kill', stage: 0, kind: 'husk' });
  assert.deepEqual(saved.character, start);
  assert.equal(saved.records.heals, 0);
  assert.equal(saved.location.x, 0);
  assert.deepEqual(saved.used, []);
});
