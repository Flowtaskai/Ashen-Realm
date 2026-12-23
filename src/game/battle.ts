import type { Point } from '../contracts';
import { Duel } from './duel';
import { Enemy, type Intent, type Missile } from './model';
import { modes } from './chapters';
import { species, selectStrike, strike, type Move } from './moves';
import {
  clamp,
  clear,
  delta,
  heading,
  distance,
  resolve,
  rotate,
  slide,
  translate,
} from './math';

export class Battle extends Duel {
  private missileId = 0;
  private activeAttackers = 0;

  tick(dt: number, input: Intent) {
    if (this.waiting || this.completed) return;
    if (this.hitPause > 0 && input.press.size === 0) {
      this.hitPause -= dt;
      return;
    }
    this.time += dt;
    this.records.time += dt;
    this.updatePlayer(dt, input);
    if (this.waiting || this.player.hp <= 0) return;
    this.activeAttackers = this.enemies.filter(
      (e) => e.phase === 'windup' || e.phase === 'dash',
    ).length;
    for (const e of this.enemies) {
      this.think(e, dt);
      if (this.player.hp <= 0) return;
    }
    this.collide();
    const live = (m: Missile) => !m.source.boss || m.source.alive;
    this.missiles = this.missiles
      .filter((m) => live(m) && this.travel(m, dt))
      .filter(live);
  }
  private collide() {
    const units = this.enemies.filter((e) => e.alive);
    const bodies =
      this.player.motion === 'dodge' ? units : [this.player, ...units];
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const gap = distance(a, b);
        const overlap = a.radius + b.radius + 0.06 - gap;
        if (overlap <= 0) continue;
        const angle = gap < 0.001 ? (j + 1) * 2.39 : heading(a, b);
        const portion = (overlap * b.radius) / (a.radius + b.radius);
        Object.assign(a, translate(a, angle, -portion));
        Object.assign(b, translate(b, angle, overlap - portion));
      }
    }
    for (const b of bodies) resolve(b, this.obstacles);
  }
  private think(e: Enemy, dt: number) {
    e.timer = Math.max(0, e.timer - dt);
    e.cooldown = Math.max(0, e.cooldown - dt);
    e.flash = Math.max(0, e.flash - dt * 5);
    e.poised -= dt;
    if (e.poised <= 0) e.hits = 0;
    e.progress = e.duration > 0 ? clamp(1 - e.timer / e.duration, 0, 1) : 0;
    e.speed = 0;
    if (!e.alive) {
      e.motion = 'death';
      return;
    }
    const p = this.player;
    const nature = species[e.kind];
    const gap = distance(e, p);
    const sees = gap <= nature.sight && clear(e, p, this.obstacles);
    if (sees) e.lastSeen = this.time;
    switch (e.phase) {
      case 'dead':
        return;
      case 'stagger':
        e.motion = 'hurt';
        if (!e.timer) {
          e.switch('pursue');
          e.cooldown = 0.15;
        }
        return;
      case 'windup':
        this.windup(e, dt);
        return;
      case 'recover':
        e.progress = 0.52 + 0.48 * e.progress;
        if (!e.timer) {
          e.switch('pursue');
          e.motion = 'idle';
          e.cooldown = e.enraged ? 0.16 : 0.28;
        }
        return;
      case 'dash':
        this.charge(e, dt);
        return;
      case 'patrol':
        if (sees) {
          this.alert(e);
          return;
        }
        this.patrol(e, dt);
        return;
      case 'return':
        if (sees) {
          this.alert(e);
          return;
        }
        if (distance(e, e.home) < 0.45) {
          e.switch('patrol');
          e.hits = 0;
          e.motion = 'idle';
          return;
        }
        this.walk(e, e.home, nature.pace, dt);
        return;
    }
    if (
      (gap > nature.sight + 5 && this.time - e.lastSeen > 3) ||
      distance(e, e.home) > (e.boss ? 19 : 24)
    ) {
      e.switch('return');
      e.path = null;
      return;
    }
    const move = selectStrike(e.kind, e.sequence, gap, e.enraged);
    const canSee = clear(e, p, this.obstacles, 0.08);
    if (
      move &&
      canSee &&
      e.cooldown <= 0 &&
      (this.activeAttackers < 3 || e.boss)
    ) {
      this.startStrike(e, move);
      return;
    }
    const near = nature.keepAway || 1.7;
    if (gap > near + 0.45 || !canSee) {
      this.walk(e, p, nature.pace * (e.enraged ? 1.23 : 1), dt);
    } else {
      e.yaw = rotate(e.yaw, heading(e, p), dt * 6);
      if (nature.keepAway && gap < nature.keepAway - 0.4 && e.cooldown > 0) {
        e.speed = nature.pace * 0.85;
        slide(e, e.yaw, -e.speed * dt, this.obstacles);
        e.motion = 'run';
      } else if (gap > 2.2) {
        const drift = e.index % 2 ? 1 : -1;
        e.speed = nature.pace * 0.5;
        slide(e, e.yaw + (drift * Math.PI) / 2, e.speed * dt, this.obstacles);
        e.motion = 'run';
      } else e.motion = 'idle';
    }
  }
  private patrol(e: Enemy, dt: number) {
    if (e.home.roam <= 0) {
      e.motion = 'idle';
      e.yaw = Math.PI;
      return;
    }
    const phase = this.time * 0.42 + e.index * 2.37;
    const waypoint = {
      x: e.home.x + Math.sin(phase) * e.home.roam,
      z: e.home.z + Math.cos(phase * 0.78) * e.home.roam * 0.5,
    };
    if (distance(e, waypoint) < 0.3) {
      e.motion = 'idle';
      return;
    }
    e.yaw = rotate(e.yaw, heading(e, waypoint), dt * 2.2);
    e.speed = 0.82;
    e.motion = 'run';
    slide(e, e.yaw, e.speed * dt, this.obstacles);
  }
  private alert(e: Enemy) {
    for (const comrade of this.enemies) {
      if (
        comrade.home.group !== e.home.group ||
        !comrade.alive ||
        comrade.engaged
      )
        continue;
      comrade.switch('pursue');
      comrade.lastSeen = this.time;
      comrade.cooldown = comrade === e ? 0.36 : 0.72;
      comrade.path = null;
    }
    if (e.boss) this.spark('rage', e, 1.3);
  }
  private walk(e: Enemy, goal: Point, speed: number, dt: number) {
    if (clear(e, goal, this.obstacles, e.radius - 0.02)) e.path = null;
    else if (!e.path || e.planAt <= this.time || distance(e, e.path) < 0.26) {
      const planner = e.boss ? this.largeRoutes : this.routes;
      e.path = planner.next(e, goal);
      e.planAt = this.time + 0.64;
    }
    const to = e.path ?? goal;
    const direction = heading(e, to);
    e.yaw = rotate(e.yaw, direction, dt * 7.3);
    e.motion = 'run';
    e.speed = speed;
    slide(e, direction, Math.min(distance(e, to), speed * dt), this.obstacles);
  }
  private startStrike(e: Enemy, move: Move) {
    const p = this.player,
      s = strike(move);
    e.move = move;
    e.sequence++;
    e.combo = e.sequence % 3;
    e.switch(
      'windup',
      s.windup * modes[this.mode].tempo * (e.enraged ? 0.86 : 1),
    );
    e.yaw = heading(e, p);
    e.motion =
      s.shape === 'shot' || s.shape === 'mark' || s.shape === 'nova'
        ? 'cast'
        : s.power > 1.1
          ? 'heavy'
          : 'attack';
    e.marks = [];
    if (s.shape === 'mark') {
      e.marks = [{ x: p.x, z: p.z }];
      if (e.enraged) {
        const side = e.sequence % 2 === 0 ? 1 : -1;
        e.marks.push(translate(p, e.yaw + side * 1.57, s.reach * 1.46));
      }
    }
    this.activeAttackers++;
  }
  private windup(e: Enemy, dt: number) {
    const s = strike(e.move),
      p = this.player;
    if (e.progress < s.tracking) e.yaw = rotate(e.yaw, heading(e, p), dt * 4.2);
    e.progress *= 0.52;
    if (e.timer > 0) return;
    if (s.shape === 'charge') {
      e.switch('dash', s.reach / 13);
      return;
    }
    e.switch('recover', s.recovery * (e.enraged ? 0.82 : 1));
    const element = this.stage === 1 ? 'frost' : 'embers';
    switch (s.shape) {
      case 'arc':
        this.spark('sword', e, e.boss ? 1.45 : 0.9, e.yaw);
        if (
          distance(p, e) < s.reach + p.radius &&
          Math.abs(delta(e.yaw, heading(e, p))) < s.halfAngle &&
          clear(e, p, this.obstacles)
        ) {
          this.receive(e, e.move);
        }
        break;
      case 'nova':
        this.spark('shock', e, s.reach);
        if (distance(e, p) < s.reach && clear(e, p, this.obstacles))
          this.receive(e, e.move);
        break;
      case 'mark':
        for (const mark of e.marks) {
          this.spark('shock', mark, s.reach);
          this.spark(element, mark, 1.7);
          if (distance(mark, p) < s.reach) this.receive(e, e.move, mark);
        }
        break;
      case 'shot': {
        const count = s.projectiles ?? 1;
        for (let i = 0; i < count; i++) {
          const yaw = e.yaw + (i - (count - 1) / 2) * (s.spread ?? 0);
          this.missiles.push({
            id: this.missileId++,
            source: e,
            move: e.move,
            yaw,
            x: e.x,
            z: e.z,
            lifetime: 2.6,
            speed: s.velocity ?? 10,
            reflected: false,
          });
        }
        this.spark(element, e, 0.58, e.yaw);
        break;
      }
    }
  }
  private charge(e: Enemy, dt: number) {
    const start = { x: e.x, z: e.z };
    e.speed = 13;
    e.motion = 'heavy';
    e.progress = 0.52;
    slide(e, e.yaw, dt * e.speed, this.obstacles);
    if (
      distance(e, this.player) <= e.radius + 0.87 &&
      clear(e, this.player, this.obstacles)
    ) {
      e.switch('recover', strike(e.move).recovery);
      this.receive(e, e.move);
    } else if (e.timer === 0 || distance(start, e) < dt * 5) {
      e.switch('recover', strike(e.move).recovery);
      this.spark('roll', e, 1, e.yaw);
    }
  }
  private travel(m: Missile, dt: number) {
    m.lifetime -= dt;
    if (m.lifetime <= 0) return false;
    const next = translate(m, m.yaw, m.speed * dt);
    if (
      !clear(m, next, this.obstacles, 0.1) ||
      Math.abs(next.x) > 18 ||
      next.z > 24 ||
      next.z < -30
    ) {
      this.spark('guard', m, 0.45);
      return false;
    }
    Object.assign(m, next);
    if (m.reflected) {
      const hit = this.enemies.find(
        (e) => e.alive && distance(m, e) < e.radius + 0.27,
      );
      if (!hit) return true;
      this.wound(hit, this.stats.attack * 1.65, 2, true);
      return false;
    }
    if (distance(this.player, m) > 0.69) return true;
    const source = translate(m, m.yaw, -1);
    if (this.receive(m.source, m.move, source, true) === 'parry') {
      m.reflected = true;
      m.lifetime = 2.3;
      m.yaw = heading(m, m.source);
      m.speed *= 1.34;
      return true;
    }
    return false;
  }
}
