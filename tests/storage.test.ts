import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/game/battle';
import { Adventure } from '../src/rpg/adventure';
import { parseSave } from '../src/system/storage';
import { attained } from '../src/ui/awards';

function setup() {
  return new Battle(new Adventure(), 'standard');
}
test('a JSON round trip preserves a snapshot and does not reissue rewards', () => {
  const game = setup();
  const chest = game.props.find((prop) => prop.kind === 'chest')!;
  Object.assign(game.player, { x: chest.x, z: chest.z + 1 });
  game.interact();
  const original = game.snapshot();
  const save = parseSave(JSON.parse(JSON.stringify(original)));
  assert.deepEqual(save, original);
  const restored = new Battle(new Adventure(save!.character), save!.mode, save!);
  const gold = restored.stats.gold;
  restored.interact();
  assert.equal(restored.stats.gold, gold);
  assert.equal(restored.records.chests, 1);
});
test('reject incompatible and incomplete save files before replacing a journey', () => {
  const save = setup().snapshot();
  for (const bad of [
    undefined,
    null,
    42,
    {},
    [],
    { ...save, version: 2 },
    { ...save, character: {} },
    { ...save, location: { x: 0, z: Infinity } },
    { ...save, stage: 1 },
    { ...save, cycle: -1 },
    { ...save, mode: 'test' },
    { ...save, completed: true },
    { ...save, kills: 'none' },
    { ...save, date: NaN },
    { ...save, hp: '100' },
  ])
    assert.equal(parseSave(bad), null);
});
test('sanitize unknown entities and constrain restored coordinates to the field', () => {
  const raw = setup().snapshot();
  raw.kills = ['0-3', '0-3', '1-0', 'invalid'];
  raw.used = ['0-portal-0', '0-herb-1', '0-herb-1'];
  raw.location = { x: -200, z: 400 };
  raw.records.taken = -100;
  const result = parseSave(raw)!;
  assert.deepEqual(result.kills, ['0-3']);
  assert.deepEqual(result.used, ['0-herb-1']);
  assert.deepEqual(result.location, { x: -17.6, z: 23.6 });
  assert.equal(result.records.taken, 0);
});
test('conditional honors depend on final outcomes, not partial progress', () => {
  const game = setup();
  assert.equal(attained(game).length, 0);
  game.records.bestChain = 10;
  assert.deepEqual(
    attained(game).map((x) => x.id),
    ['unbroken'],
  );
  game.completed = true;
  const titles = () => attained(game).map((x) => x.id);
  assert.ok(titles().includes('iron'));
  assert.ok(titles().includes('vow'));
  assert.ok(titles().includes('hour'));
  game.records.falls = 1;
  game.records.heals = 1;
  game.records.time = 480;
  assert.deepEqual(titles(), ['unbroken']);
});
