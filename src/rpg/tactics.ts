import type { Mob, Stage, Stats } from '../contracts';
import { journey, modes, type Difficulty } from '../game/chapters';
import { Enemy } from '../game/model';
import { species, strike, type Move } from '../game/moves';
import { expectedBurst, expectedChain } from './loadouts';

export interface Encounter {
  kind: Mob;
  mode: Difficulty;
  stage: Stage;
  cycle: number;
}
export function habitats(kind: Mob) {
  return ([0, 1, 2] as Stage[]).filter((stage) =>
    journey[stage].patrols.some((unit) => unit.kind === kind),
  );
}
export function chooseHabitat(kind: Mob, current: Stage) {
  const options = habitats(kind);
  return options.includes(current) ? current : options[0];
}

/** Construct the same combatant the campaign would spawn, including difficulty and journey scaling. */
export function opponent(encounter: Encounter) {
  const { stage, kind, mode, cycle } = encounter;
  const chapter = journey[stage];
  const i = chapter.patrols.findIndex((spawn) => spawn.kind === kind);
  if (i < 0) throw new RangeError('No ' + kind + ' encounter in this realm');
  return new Enemy(chapter.patrols[i], i, stage, mode, cycle);
}

export function patrolCount(encounter: Encounter) {
  const units = journey[encounter.stage].patrols;
  return units.filter((p) => p.kind === encounter.kind).length;
}
export function attacksFor(kind: Mob) {
  const behavior = species[kind];
  return Array.from(
    new Set<Move>([...behavior.cycle, ...behavior.far, ...(behavior.rage || [])]),
  );
}
export function duelProfile(encounter: Encounter, stats: Stats) {
  const enemy = opponent(encounter);
  const behavior = species[encounter.kind];
  const chain = expectedChain(stats);
  const heavy = Math.round(stats.attack * 2.08);
  const magic = expectedBurst(stats);
  const staggered = Math.round(stats.attack * 2.08 * 1.22);
  return {
    hp: enemy.maxHp,
    chain,
    heavy,
    magic,
    staggered,
    fullChains: Math.ceil(enemy.maxHp / chain),
    heavyHits: Math.ceil(enemy.maxHp / heavy),
    burstHits: Math.ceil(enemy.maxHp / magic),
    hitsToBreak: Math.ceil(behavior.poise / 3),
    stagger: behavior.boss ? 0.86 : 0.57,
    breakable: behavior.poise <= 3,
  };
}
export function threat(
  encounter: Encounter,
  move: Move,
  stats: Stats,
  furious = false,
) {
  const enemy = opponent(encounter);
  const s = strike(move);
  const hard = enemy.boss && furious;
  const raw = enemy.damage * s.power * (hard ? 1.1 : 1);
  const cost = s.unblockable ? null : Math.ceil(raw * 1.14);
  const damage = Math.max(3, Math.round(raw - stats.defense));
  const windup = s.windup * modes[encounter.mode].tempo * (hard ? 0.86 : 1);
  const recovery = s.recovery * (hard && s.shape !== 'charge' ? 0.82 : 1);
  const lockAt = windup * s.tracking;
  const tracked = s.shape === 'arc' || s.shape === 'shot' || s.shape === 'charge';
  const shot = s.shape === 'shot';
  return {
    move,
    name: s.label,
    shape: s.shape,
    windup,
    recovery,
    lockAt: tracked ? lockAt : undefined,
    damage,
    cost,
    survivable: Math.floor((stats.maxHp - 1) / damage),
    blockable: cost !== null && cost <= stats.maxStamina,
    parryDamage: s.unblockable
      ? null
      : Math.round(stats.attack * (shot ? 1.65 : 0.68)),
    canCounter: recovery >= 0.84,
    lingering: s.burn
      ? 'Burns for ' + s.burn + ' s'
      : s.slow
        ? 'Slows for ' + s.slow + ' s'
        : '',
  };
}

export type Threat = ReturnType<typeof threat>;
export function advice(report: Threat, hard: boolean) {
  const s = strike(report.move);
  switch (s.shape) {
    case 'charge':
      return (
        'Step out of the line once the charge direction is fixed. It covers up to ' +
        s.reach +
        ' units. A wall will stop it early.'
      );
    case 'shot': {
      const count = s.projectiles || 1;
      return (
        (count > 1 ? 'This volley spreads ' + count + ' shots. ' : '') +
        'Strafe across the flight path. Parry just before contact to reflect a shot, or use Sunburst to clear nearby projectiles.'
      );
    }
    case 'mark':
      return (
        (hard
          ? 'Two circles appear. Move out of both. '
          : 'Move away from the marked ground. ') +
        'The danger extends ' +
        s.reach +
        ' units from the center, even behind cover.'
      );
    case 'nova':
      return (
        'Clear the ' +
        s.reach +
        ' unit radius, break line of sight behind solid cover, or roll as the pulse lands.'
      );
    case 'arc':
      return s.unblockable
        ? 'The swing cuts through a shield. Slip behind the attacker after it stops turning.'
        : 'Face the attack to block or parry. To evade, move behind the attacker as its aim locks.';
  }
}

export function mostDangerous(encounter: Encounter, stats: Stats) {
  const attacks = attacksFor(encounter.kind);
  const incoming = attacks.map((move) => threat(encounter, move, stats));
  return incoming.sort((a, b) => b.damage - a.damage)[0];
}
