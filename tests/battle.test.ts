import assert from 'node:assert/strict';
import test from 'node:test';
import type { Mob } from '../src/contracts';
import { Battle } from '../src/game/battle';
import { type Command, type Intent, Enemy, blank } from '../src/game/model';
import { heading, distance, clear, Routes, slide } from '../src/game/math';
import { strike, selectStrike } from '../src/game/moves';
import { Adventure } from '../src/rpg/adventure';

const dt = 1 / 60;

function arena(kind: Mob = 'husk', gap = 1.9) {
  const rpg = new Adventure();
  const game = new Battle(rpg, 'standard');
  const origin = game.player;
  const enemy = new Enemy(
    {
      kind,
      x: origin.x,
      z: origin.z - gap,
      roam: 0,
      group: 0,
    },
    0,
    0,
    'standard',
    0,
  );
  game.enemies = [enemy];
  game.player.immune = 0;
  game.rng = () => 0.5;
  return { game, rpg, enemy, player: game.player };
}

function press(command: Command): Intent {
  const input = blank();
  input.press.add(command);
  return input;
}

function step(game: Battle, frames: number, control: Partial<Intent> = {}) {
  const input = { ...blank(), ...control };
  for (let frame = 0; frame < frames; frame++) game.tick(dt, input);
}

function until(game: Battle, predicate: () => boolean, limit = 240) {
  for (let frame = 0; frame < limit; frame++) {
    if (predicate()) return;
    game.tick(dt, blank());
  }
  assert.fail(
    'Simulation did not reach the expected state after ' + limit + ' frames',
  );
}

function windup(game: Battle, enemy: Enemy, remaining: number) {
  until(game, () => enemy.phase === 'windup' && enemy.timer <= remaining);
}

test('light attack applies damage only at the hit frame and ends after recovery', () => {
  const { game, enemy, player } = arena();
  const hp = enemy.hp;
  const stamina = player.stamina;
  game.tick(dt, press('attack'));
  assert.equal(player.motion, 'attack');
  assert.equal(player.stamina, stamina - 10);
  step(game, 12);
  assert.ok(player.progress < 0.52);
  assert.equal(enemy.hp, hp);
  step(game, 1);
  assert.ok(player.progress >= 0.52);
  assert.equal(enemy.hp, hp - Math.round(game.stats.attack));
  const remaining = enemy.hp;
  until(game, () => !player.action);
  assert.equal(enemy.hp, remaining);
  assert.equal(game.records.inflicted, hp - remaining);
  assert.equal(game.records.hardest, hp - remaining);
  assert.equal(game.records.bestChain, 1);
});

test('held attack plays all three beats and grants one combo credit', () => {
  const { game, player, rpg, enemy } = arena('warden');
  const sequence: number[] = [];
  for (let i = 0; i < 130; i++) {
    step(game, 1, { light: true });
    if (player.motion === 'attack' && player.combo !== sequence.at(-1))
      sequence.push(player.combo);
    if (rpg.data.tallies.combo > 0) break;
  }
  assert.deepEqual(sequence, [0, 1, 2]);
  assert.equal(rpg.data.tallies.combo, 1);
  assert.equal(game.records.bestChain, 3);
  assert.ok(game.records.inflicted > game.stats.attack * 3);
  assert.equal(enemy.hp, enemy.maxHp - game.records.inflicted);
});

test('sword range and facing are blocked by solid pillars', () => {
  const { game, enemy, player } = arena('husk', 3.1);
  const stone = { x: 0, z: player.z - 1.5, radius: 0.71 };
  game.setTerrain([stone]);
  game.tick(dt, press('heavy'));
  step(game, 60);
  assert.equal(enemy.hp, enemy.maxHp);
  assert.equal(game.records.inflicted, 0);
  assert.equal(enemy.phase, 'patrol');
  assert.ok(distance(stone, player) >= stone.radius + player.radius - 1e-6);
});

test('an exhausted hero cannot start a heavy attack and recovers over time', () => {
  const { game, player } = arena('husk', 17);
  player.stamina = 7;
  game.tick(dt, press('heavy'));
  assert.equal(player.action, null);
  assert.ok(
    game.cues.some((c) => c.type === 'number' && c.value === 'Exhausted'),
  );
  step(game, 90);
  const costStart = player.stamina;
  assert.ok(costStart >= 26);
  game.tick(dt, press('heavy'));
  assert.equal(player.stamina, costStart - 26);
  assert.equal(player.motion, 'heavy');
  assert.ok(player.recover > 0);
});

test('a buffered roll cancels a landed attack and preserves its hit', () => {
  const { game, player, enemy } = arena('knight');
  game.tick(dt, press('attack'));
  until(game, () => player.action?.landed === true);
  const hp = enemy.hp;
  const input = press('dodge');
  input.side = 1;
  game.tick(dt, input);
  assert.equal(player.motion, 'dodge');
  assert.equal(enemy.hp, hp);
  assert.ok(player.action);
  assert.equal(player.action.move, 'dodge');
  step(game, 37);
  assert.ok(player.x > 3.75 && player.x < 4.05);
  assert.equal(player.action, null);
});

test('a timed guard staggers the attacker and restores stamina', () => {
  const { game, enemy, player, rpg } = arena();
  windup(game, enemy, 0.14);
  player.stamina = 33;
  const hp = player.hp;
  step(game, 12, { guard: true });
  assert.equal(player.hp, hp);
  assert.ok(player.stamina > 48);
  assert.equal(enemy.phase, 'stagger');
  assert.ok(enemy.hp < enemy.maxHp);
  assert.equal(game.records.deflected, 1);
  assert.equal(rpg.data.tallies.parry, 1);
  assert.equal(game.records.taken, 0);
  assert.ok(game.cues.some((c) => c.type === 'spark' && c.effect === 'parry'));
});

test('holding guard too early blocks safely at a stamina cost', () => {
  const { game, enemy, player } = arena();
  windup(game, enemy, 0.49);
  step(game, 35, { guard: true });
  assert.equal(player.hp, player.maxHp);
  assert.ok(player.stamina < game.stats.maxStamina);
  assert.equal(game.records.deflected, 0);
  assert.ok(game.cues.some((c) => c.type === 'number' && c.value === 'Blocked'));
});

test('a broken guard depletes stamina and leaves a longer stagger', () => {
  const { game, enemy, player } = arena();
  windup(game, enemy, 0.09);
  player.guardTime = 0.53;
  player.stamina = 4;
  player.recover = 1;
  step(game, 8, { guard: true });
  assert.equal(player.stamina, 0);
  assert.ok(player.hp < player.maxHp);
  assert.equal(player.action?.move, 'hurt');
  assert.ok((player.action?.duration ?? 0) > 0.5);
  assert.ok(
    game.cues.some((c) => c.type === 'number' && c.value === 'Guard broken'),
  );
});

test('an unblockable area strike pierces even a freshly raised shield', () => {
  const { game, enemy, player } = arena('warden');
  enemy.move = 'radiant';
  enemy.switch('windup', 0.08);
  step(game, 7, { guard: true });
  assert.equal(game.records.deflected, 0);
  assert.ok(game.records.taken > 0);
  assert.ok(player.hp < player.maxHp);
  assert.equal(enemy.phase, 'recover');
  assert.ok(enemy.progress >= 0.52);
});

test('dodging through an area strike evades damage and records the timing', () => {
  const { game, enemy, player, rpg } = arena('warden');
  enemy.move = 'radiant';
  enemy.switch('windup', 0.11);
  game.tick(dt, press('dodge'));
  step(game, 10);
  assert.equal(game.records.evaded, 1);
  assert.equal(rpg.data.tallies.dodge, 1);
  assert.equal(game.records.taken, 0);
  assert.equal(player.hp, player.maxHp);
});

test('reflected projectiles travel back and wound their source', () => {
  const { game, enemy, player } = arena('archer', 8);
  until(game, () => game.missiles.some((m) => distance(m, player) < 1.8));
  step(game, 9, { guard: true });
  assert.equal(game.records.deflected, 1);
  assert.ok(game.missiles.some((m) => m.reflected));
  until(game, () => enemy.hp < enemy.maxHp);
  assert.equal(player.hp, player.maxHp);
  assert.ok(game.records.inflicted > 0);
  assert.equal(game.missiles.length, 0);
});

test('the last reflection dispels the fallen guardian’s remaining projectiles', () => {
  const { game, enemy } = arena('oracle', 9);
  enemy.hp = 1;
  const incoming = {
    id: 17,
    x: enemy.x,
    z: enemy.z + 2,
    yaw: Math.PI,
    speed: 8,
    lifetime: 2,
    reflected: false,
    source: enemy,
    move: 'shards' as const,
  };
  game.missiles = [
    incoming,
    { ...incoming, id: 18, z: enemy.z + 0.3, reflected: true, yaw: 0 },
  ];
  step(game, 1);
  assert.equal(enemy.alive, false);
  assert.equal(game.records.bosses, 1);
  assert.equal(game.missiles.length, 0);
});

test('Sunburst clears hostile missiles while dealing one hit per nearby foe', () => {
  const { game, enemy, player } = arena('archer', 5);
  game.missiles.push({
    id: 1,
    x: 1,
    z: player.z - 4,
    source: enemy,
    move: 'arrow',
    speed: 1,
    lifetime: 2,
    reflected: false,
    yaw: Math.PI,
  });
  game.tick(dt, press('cast'));
  step(game, 40);
  assert.ok(player.spell > 0);
  assert.equal(game.records.spells, 1);
  assert.equal(game.missiles.length, 0);
  assert.ok(enemy.hp < enemy.maxHp);
  game.tick(dt, press('cast'));
  assert.equal(game.records.spells, 1);
  assert.ok(
    game.cues.some((c) => c.type === 'message' && c.text.includes('recharging')),
  );
});

test('an interrupted player may still die from burn and receives only one loss event', () => {
  const { game, player } = arena('husk', 15);
  player.hp = 1;
  player.burn = 2;
  player.burnTick = 0.01;
  step(game, 1);
  assert.equal(player.hp, 0);
  assert.equal(player.motion, 'death');
  assert.equal(game.records.falls, 1);
  step(game, 120, { light: true });
  assert.equal(game.waiting, true);
  assert.equal(game.cues.filter((c) => c.type === 'lost').length, 1);
  game.respawn();
  assert.equal(game.waiting, false);
  assert.equal(game.player.hp, game.stats.maxHp);
  assert.equal(game.player.burn, 0);
  assert.equal(game.player.action, null);
  assert.equal(game.records.falls, 1);
});

test('focus follows a visible target and releases on death without duplicate rewards', () => {
  const { game, enemy, player, rpg } = arena();
  game.tick(dt, press('focus'));
  assert.equal(game.focused, enemy);
  step(game, 150, { light: true });
  assert.equal(enemy.alive, false);
  assert.equal(player.target, null);
  assert.equal(game.records.slain, 1);
  assert.equal(rpg.data.kills.husk, 1);
  assert.equal(game.records.inflicted, enemy.maxHp);
  const save = game.snapshot();
  const restore = new Battle(new Adventure(save.character), 'story', save);
  assert.equal(restore.enemies[0].alive, false);
  assert.equal(restore.records.slain, 1);
  assert.equal(restore.mode, 'standard');
});

test('the visibility graph steers a melee fighter around a blocked route', () => {
  const columns = [{ x: 0, z: 0, radius: 1.24 }];
  const route = new Routes(columns, 0.5);
  const body = { x: 0, z: 5, radius: 0.4 };
  const goal = { x: 0, z: -5 };
  assert.equal(clear(body, goal, columns, body.radius), false);
  for (let step = 0; step < 100 && distance(body, goal) > 0.1; step++) {
    const point = route.next(body, goal);
    assert.ok(clear(body, point, columns, body.radius));
    slide(
      body,
      heading(body, point),
      Math.min(0.2, distance(body, point)),
      columns,
    );
    assert.ok(distance(body, columns[0]) >= body.radius + columns[0].radius);
  }
  assert.ok(distance(body, goal) < 0.1);
});

test('long movement cannot cross pillars or leave the arena bounds', () => {
  const column = { x: 0, z: 3, radius: 0.95 };
  const body = { x: 0, z: 14, radius: 0.4 };
  slide(body, 0, 40, [column]);
  assert.ok(body.z >= column.z + column.radius + body.radius - 1e-6);
  slide(body, -Math.PI / 2, 100, [column]);
  assert.ok(body.x <= 18 - body.radius);
  slide(body, Math.PI, 100, [column]);
  assert.ok(body.z <= 24 - body.radius);
});

test('ability selection respects range, ranged fallback and rage cycles', () => {
  assert.equal(selectStrike('husk', 0, 7, false), null);
  assert.equal(selectStrike('archer', 0, 8, false), 'arrow');
  assert.equal(selectStrike('archer', 2, 8, false), 'rain');
  assert.equal(selectStrike('king', 0, 2, true), 'decree');
  assert.equal(selectStrike('king', 0, 2, false), 'scourge');
  assert.equal(strike('decree').unblockable, true);
  assert.ok((strike('tempest').projectiles ?? 0) > 1);
});
