import test from 'node:test';
import assert from 'node:assert/strict';
import { Battle } from '../src/game/battle';
import { journey } from '../src/game/chapters';
import { heading } from '../src/game/math';
import type { Enemy } from '../src/game/model';
import { species, type Move } from '../src/game/moves';
import { Adventure } from '../src/rpg/adventure';
import { bestiary } from '../src/rpg/chronicle';
import {
  advice,
  attacksFor,
  chooseHabitat,
  duelProfile,
  habitats,
  mostDangerous,
  opponent,
  patrolCount,
  threat,
} from '../src/rpg/tactics';

class DuelProbe extends Battle {
  defend(enemy: Enemy, move: Move, guard: boolean, stamina: number) {
    const p = this.player;
    p.immune = 0;
    p.action = null;
    p.hp = this.stats.maxHp;
    p.yaw = heading(p, enemy);
    p.stamina = stamina;
    p.guardTime = guard ? 1 : 0;
    p.burn = 0;
    p.slow = 0;
    return this.receive(enemy, move);
  }
}

test('the field guide covers every patrol in each chapter without invented encounters', () => {
  for (const stage of [0, 1, 2] as const) {
    let count = 0;
    for (const { kind } of bestiary) {
      const encounter = { kind, stage, mode: 'standard', cycle: 0 } as const;
      const n = patrolCount(encounter);
      count += n;
      if (n) {
        assert.ok(habitats(kind).includes(stage));
        assert.equal(chooseHabitat(kind, stage), stage);
        assert.equal(opponent(encounter).kind, kind);
      } else {
        assert.throws(() => opponent(encounter), RangeError);
        assert.notEqual(chooseHabitat(kind, stage), stage);
      }
    }
    assert.equal(count, journey[stage].patrols.length);
  }
});

test('attack guide damage and stamina breakpoints agree with combat across modes and phases', () => {
  for (const mode of ['story', 'standard', 'veteran'] as const) {
    const duel = new DuelProbe(new Adventure(), mode);
    for (const { kind } of bestiary) {
      for (const stage of habitats(kind)) {
        for (const cycle of [0, 1]) {
          const encounter = { kind, mode, stage, cycle };
          const enemy = opponent(encounter);
          const study = duelProfile(encounter, duel.stats);
          assert.equal(study.hp, enemy.hp);
          assert.ok(study.fullChains > 0);
          assert.ok(study.burstHits > 0);
          const strongest = mostDangerous(encounter, duel.stats);
          const phases = species[kind].boss ? [false, true] : [false];
          for (const hard of phases) {
            enemy.enraged = hard;
            for (const move of attacksFor(kind)) {
              const report = threat(encounter, move, duel.stats, hard);
              assert.equal(duel.defend(enemy, move, false, 0), 'hit');
              assert.equal(
                duel.player.hp,
                Math.max(0, duel.stats.maxHp - report.damage),
              );
              if (!hard) assert.ok(strongest.damage >= report.damage);
              assert.ok(report.windup > 0 && report.recovery > 0);
              assert.ok(advice(report, hard).length > 0);
              if (report.cost === null) {
                assert.equal(duel.defend(enemy, move, true, 1000), 'hit');
              } else {
                assert.equal(
                  duel.defend(enemy, move, true, report.cost),
                  'block',
                );
                assert.equal(
                  duel.defend(enemy, move, true, report.cost - 1),
                  'hit',
                );
              }
            }
          }
        }
      }
    }
  }
});

test('enraged guardians recover faster except after a charge', () => {
  const stats = new Adventure().stats();
  const encounter = {
    kind: 'king',
    mode: 'veteran',
    stage: 2,
    cycle: 0,
  } as const;
  for (const move of attacksFor('king')) {
    const normal = threat(encounter, move, stats);
    const rage = threat(encounter, move, stats, true);
    assert.ok(rage.damage >= normal.damage);
    assert.ok(rage.windup < normal.windup);
    if (rage.shape === 'charge') assert.equal(rage.recovery, normal.recovery);
    else assert.ok(rage.recovery < normal.recovery);
  }
});
