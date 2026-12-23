import type { Point } from '../contracts';
import { Campaign } from './campaign';
import {
  clamp,
  clear,
  delta,
  distance,
  heading,
  rotate,
  slide,
  translate,
} from './math';
import { strike, species, type Move } from './moves';
import { type Command, Enemy, type HeroMove, type Intent } from './model';

export class Duel extends Campaign {
  rng = Math.random;
  streak = 0;
  expireStreak = 0;
  hitPause = 0;
  private lastNotice = -1;
  private targetInRange(range: number, view: number, full = false) {
    let score = Infinity;
    let chosen: Enemy | undefined;
    const p = this.player;
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue;
      const d = distance(enemy, p);
      if (d > range + enemy.radius) continue;
      const angle = Math.abs(delta(view, heading(p, enemy)));
      if (!full && angle > 2.05 && d > 2.15) continue;
      if (!clear(enemy, p, this.obstacles)) continue;
      const weight =
        d + angle * (full ? 1.6 : 0.65) - (enemy.id === p.target ? 1.8 : 0);
      if (weight < score) {
        score = weight;
        chosen = enemy;
      }
    }
    return chosen;
  }
  private act(move: HeroMove, duration: number, direction: number) {
    const p = this.player;
    p.action = { move, duration, direction, elapsed: 0, landed: false };
    p.motion = move;
    p.progress = 0;
    p.speed = 0;
    p.guardTime = 0;
  }
  private spend(cost: number) {
    const p = this.player;
    if (p.stamina < cost) {
      if (this.time - this.lastNotice > 1) {
        this.lastNotice = this.time;
        this.number(p, 'Exhausted', 'neutral');
      }
      return false;
    }
    p.stamina -= cost;
    p.recover = 0.43;
    return true;
  }
  private attempt(move: Command, view: number, travel: number, moving: boolean) {
    const p = this.player;
    const target = this.targetInRange(4.2, moving ? travel : view);
    const aim = target ? heading(p, target) : moving ? travel : view;
    switch (move) {
      case 'attack':
      case 'heavy': {
        const heavy = move === 'heavy';
        if (!this.spend(heavy ? 26 : 10)) return;
        p.combo = heavy ? 0 : p.chain > 0 ? (p.combo + 1) % 3 : 0;
        p.chain = heavy ? 0 : 1.05;
        p.yaw = aim;
        this.act(move, heavy ? 0.84 : p.combo === 2 ? 0.57 : 0.43, aim);
        break;
      }
      case 'cast': {
        if (p.spell > 0) {
          this.say('Sunburst is recharging.');
          return;
        }
        if (!this.spend(15)) return;
        p.spell = 7 * this.stats.cooldown;
        this.act('cast', 0.62, aim);
        p.yaw = aim;
        p.immune = Math.max(p.immune, 0.24);
        break;
      }
      case 'dodge': {
        if (!this.spend(22)) return;
        p.dodgeRewarded = false;
        const direction = moving ? travel : this.focused ? p.yaw + Math.PI : view;
        this.act('dodge', 0.5, direction);
        p.yaw = direction;
        this.spark('roll', p, 1, direction);
        break;
      }
      case 'interact':
        this.interact();
        break;
      case 'potion':
        this.potion();
        break;
      default:
        break;
    }
  }
  private runAction(dt: number) {
    const p = this.player,
      action = p.action!;
    action.elapsed += dt;
    const t = (p.progress = clamp(action.elapsed / action.duration, 0, 1));
    p.motion = action.move;
    if (action.move === 'dodge') {
      const speed =
        ((3.96 * Math.PI) / (2 * action.duration)) * Math.sin(t * Math.PI);
      slide(p, action.direction, speed * dt, this.obstacles);
    }
    if ((action.move === 'heavy' || action.move === 'attack') && t < 0.56) {
      const d = action.move === 'heavy' ? 1.42 : 0.8;
      const target = this.targetInRange(3.7, p.yaw);
      if (!target || distance(target, p) > 1.23 + target.radius)
        slide(p, p.yaw, (d * dt) / (action.duration * 0.56), this.obstacles);
    }
    if (!action.landed && t >= 0.52) {
      action.landed = true;
      if (action.move === 'attack' || action.move === 'heavy')
        this.sword(action.move === 'heavy');
      if (action.move === 'cast') this.burst();
    }
    if (t === 1) {
      if (action.move === 'death') {
        this.waiting = true;
        this.cues.push({ type: 'lost' });
      } else {
        p.action = null;
        p.motion = 'idle';
        p.progress = 0;
      }
    }
  }
  protected updatePlayer(dt: number, input: Intent) {
    const p = this.player;
    if (p.hp <= 0) {
      if (p.action) this.runAction(dt);
      return;
    }
    this.expireStreak -= dt;
    if (this.expireStreak <= 0) this.streak = 0;
    p.immune = Math.max(0, p.immune - dt);
    p.flash = Math.max(0, p.flash - 5 * dt);
    p.spell = Math.max(0, p.spell - dt);
    p.healing = Math.max(0, p.healing - dt);
    p.recover = Math.max(0, p.recover - dt);
    p.slow = Math.max(0, p.slow - dt);
    p.parryLock = Math.max(0, p.parryLock - dt);
    p.chain = Math.max(0, p.chain - dt);
    if (p.burn > 0) {
      p.burn -= dt;
      p.burnTick -= dt;
      if (p.burnTick <= 0) {
        p.burnTick = 0.85;
        this.damagePlayer(Math.max(1, Math.round(p.maxHp * 0.025)), 0, false);
        this.spark('embers', p, 0.6);
        if (p.hp <= 0) return;
      }
    }
    const mag = Math.min(1, Math.hypot(input.side, input.forward));
    const moving = mag > 0.05;
    const travel = input.view + Math.atan2(-input.side, input.forward);
    if (input.press.has('focus')) {
      if (p.target) p.target = null;
      else {
        p.target = this.targetInRange(16, input.view, true)?.id ?? null;
        if (!p.target) this.say('No target nearby.');
      }
    }
    if (this.focused && distance(p, this.focused) > 19) p.target = null;
    if (p.buffer > 0) p.buffer -= dt;
    else p.queue = null;
    const next: Command[] = [
      'dodge',
      'interact',
      'potion',
      'cast',
      'heavy',
      'attack',
    ];
    const command = next.find((key) => input.press.has(key));
    if (command) {
      p.queue = command;
      p.buffer = 0.23;
    }
    if (
      p.queue === 'dodge' &&
      p.action?.landed &&
      (p.action.move === 'attack' || p.action.move === 'heavy') &&
      p.stamina >= 22
    )
      p.action = null;
    if (!p.action) {
      if (p.queue) {
        this.attempt(p.queue, input.view, travel, moving);
        p.queue = null;
      } else if (input.light && !input.guard && p.stamina >= 10) {
        this.attempt('attack', input.view, travel, moving);
      }
    }
    if (this.waiting) return;
    if (p.action) this.runAction(dt);
    else {
      const guard = input.guard && p.stamina >= 2;
      const sprint = moving && input.sprint && !guard && p.stamina > 3;
      const speed =
        (guard ? 2.35 : sprint ? 7.5 : 4.75) *
        this.stats.speed *
        (p.slow > 0 ? 0.66 : 1);
      p.speed = mag * speed;
      p.motion = guard ? 'guard' : moving ? 'run' : 'idle';
      p.guardTime = guard ? p.guardTime + dt : 0;
      if (sprint) {
        p.stamina = Math.max(0, p.stamina - 10 * dt);
        p.recover = 0.38;
      }
      const target =
        this.focused ??
        (guard ? this.targetInRange(5, input.view, true) : undefined);
      const facing = target
        ? heading(p, target)
        : moving
          ? travel
          : guard
            ? input.view
            : p.yaw;
      p.yaw = rotate(p.yaw, facing, dt * 14);
      if (moving) slide(p, travel, p.speed * dt, this.obstacles);
    }
    if (!p.recover)
      p.stamina = Math.min(
        this.stats.maxStamina,
        p.stamina + dt * this.stats.regen * (p.guardTime > 0 ? 0.46 : 1),
      );
  }
  private sword(heavy: boolean) {
    const p = this.player;
    const finisher = p.combo === 2;
    this.spark('sword', p, heavy ? 1.42 : finisher ? 1.2 : 1, p.yaw);
    let landed = false;
    for (const e of this.enemies) {
      if (!e.alive || distance(p, e) > (heavy ? 3.06 : 2.55) + e.radius) continue;
      const diff = Math.abs(delta(p.yaw, heading(p, e)));
      if (
        diff > (heavy ? 1.62 : finisher ? 1.95 : 1.28) ||
        !clear(e, p, this.obstacles)
      )
        continue;
      const crit = this.rng() < this.stats.crit;
      const base = heavy ? 2.08 : finisher ? 1.53 : p.combo === 1 ? 1.09 : 1;
      const weak = e.phase === 'stagger' ? 1.22 : 1;
      this.wound(
        e,
        this.stats.attack * base * (crit ? 1.65 : 1) * weak,
        heavy ? 3 : finisher ? 2 : 1,
        crit,
      );
      landed = true;
    }
    if (landed) {
      this.hitPause = heavy ? 0.068 : 0.036;
      if (finisher) this.reward({ type: 'combo', stage: this.stage });
    }
  }
  private burst() {
    this.records.spells++;
    this.reward({ type: 'cast', stage: this.stage });
    const p = this.player;
    this.spark('magic', p, 6.25);
    this.missiles = this.missiles.filter(
      (m) => distance(p, m) > 6.25 || m.reflected,
    );
    for (const e of this.enemies) {
      if (
        !e.alive ||
        distance(p, e) > 6.25 + e.radius ||
        !clear(p, e, this.obstacles)
      )
        continue;
      this.wound(e, this.stats.attack * 1.72 * this.stats.spell, 3, false);
    }
  }
  protected wound(e: Enemy, amount: number, poise: number, critical: boolean) {
    if (!e.alive) return;
    const dmg = Math.min(e.hp, Math.max(1, Math.round(amount)));
    e.hp -= dmg;
    e.flash = 1;
    this.number(
      e,
      '' + dmg + (critical ? '!' : ''),
      critical ? 'gold' : 'neutral',
    );
    this.spark('blood', e, critical ? 1.5 : 1, heading(this.player, e));
    this.records.hardest = Math.max(this.records.hardest, dmg);
    this.records.inflicted += dmg;
    this.streak++;
    this.expireStreak = 3.4;
    this.records.bestChain = Math.max(this.streak, this.records.bestChain);
    this.heal(dmg * this.stats.lifesteal);
    if (e.hp <= 0) {
      this.killed(e);
      return;
    }
    if (!e.engaged) e.switch('pursue');
    e.lastSeen = this.time;
    e.hits += poise;
    e.poised = 2.8;
    if (e.hits >= species[e.kind].poise && e.phase !== 'stagger') {
      e.hits = 0;
      e.switch('stagger', e.boss ? 0.86 : 0.57);
      e.motion = 'hurt';
      if (e.boss) this.number(e, 'Staggered', 'gold');
    }
    if (!e.boss) slide(e, heading(this.player, e), poise * 0.14, this.obstacles);
    if (e.boss && !e.enraged && e.hp <= e.maxHp * 0.5) {
      e.enraged = true;
      e.sequence = 0;
      this.spark('rage', e, 2.3);
      this.say('The guardian quickens its attacks.');
    }
  }
  protected receive(e: Enemy, move: Move, source: Point = e, ranged = false) {
    const p = this.player;
    if (p.hp <= 0 || p.immune > 0) return 'miss';
    if (p.action?.move === 'dodge' && p.progress <= 0.78) {
      if (!p.dodgeRewarded) {
        p.dodgeRewarded = true;
        this.records.evaded++;
        this.reward({ type: 'dodge', stage: this.stage });
        this.number(p, 'Evaded', 'gold');
      }
      return 'miss';
    }
    const spec = strike(move);
    const facing = Math.abs(delta(p.yaw, heading(p, source))) < 1.64;
    const guard = p.guardTime > 0 && !spec.unblockable && facing;
    if (guard && p.guardTime < 0.235 && p.parryLock <= 0) {
      this.records.deflected++;
      p.stamina = Math.min(this.stats.maxStamina, p.stamina + 19);
      p.parryLock = 0.5;
      p.immune = 0.29;
      this.reward({ type: 'parry', stage: this.stage });
      this.spark('parry', p, 1.35, p.yaw);
      this.number(p, ranged ? 'Reflected' : 'Parried', 'gold');
      if (!ranged) {
        e.switch('stagger', e.boss ? 1 : 1.25);
        e.motion = 'hurt';
        this.wound(e, this.stats.attack * 0.68, 1, false);
      }
      this.hitPause = 0.065;
      return 'parry';
    }
    const raw = e.damage * spec.power * (e.enraged ? 1.1 : 1);
    if (guard) {
      p.recover = 0.55;
      if (p.stamina >= raw * 1.14) {
        p.stamina -= raw * 1.14;
        this.spark('guard', p, 1, p.yaw);
        this.number(p, 'Blocked', 'neutral');
        return 'block';
      }
      p.stamina = 0;
      this.number(p, 'Guard broken', 'bad');
    }
    const damage = Math.max(3, Math.round(raw - this.stats.defense));
    if (spec.slow) p.slow = spec.slow;
    if (spec.burn) {
      p.burn = spec.burn;
      p.burnTick = 0.7;
    }
    this.damagePlayer(damage, guard ? 0.68 : (spec.stagger ?? 0.25), true);
    if (p.hp > 0) slide(p, heading(source, p), 0.34, this.obstacles);
    return 'hit';
  }
  private damagePlayer(value: number, stun: number, interrupt: boolean) {
    const p = this.player;
    this.streak = 0;
    this.records.taken += Math.min(value, p.hp);
    p.hp = Math.max(0, p.hp - value);
    p.flash = 1;
    this.number(p, '-' + value, 'bad');
    if (p.hp <= 0) {
      this.act('death', 1.35, p.yaw);
      this.records.falls++;
      this.spark('death', p, 1.3);
    } else if (interrupt) {
      p.immune = 0.53;
      this.spark('blood', p, 1);
      if (p.action?.move !== 'heavy') this.act('hurt', stun, p.yaw);
    }
  }
}
