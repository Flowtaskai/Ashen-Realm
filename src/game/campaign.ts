import type {
  Point,
  Prop,
  RewardEvent,
  Rpg,
  Stats,
  Stage,
  Circle,
} from '../contracts';
import { names } from '../contracts';
import { journey, propsFor, type Difficulty } from './chapters';
import { clamp, distance, resolve, Routes } from './math';
import {
  Enemy,
  Player,
  newRecords,
  type RecordBook,
  type Progress,
  type Missile,
  type Impact,
  type Feedback,
} from './model';

export class Campaign {
  player = new Player();
  enemies: Enemy[] = [];
  props: Prop[] = [];
  obstacles: Circle[] = [];
  missiles: Missile[] = [];
  routes = new Routes([], 0.5);
  largeRoutes = new Routes([], 0.94);
  cues: Feedback[] = [];
  stage: Stage = 0;
  cycle = 0;
  time = 0;
  stats: Stats;
  records: RecordBook = newRecords();
  completed = false;
  waiting = false;
  constructor(
    public rpg: Rpg,
    public mode: Difficulty,
    save?: Progress,
  ) {
    this.stats = rpg.stats();
    if (save) {
      this.stage = save.stage;
      this.cycle = save.cycle;
      this.mode = save.mode;
      this.completed = save.completed;
      this.records = { ...save.records };
    }
    this.begin(save);
  }
  get chapter() {
    return journey[this.stage];
  }
  get cleared() {
    return !this.enemies.some((e) => e.boss && e.alive);
  }
  get boss() {
    return this.enemies.find((e) => e.boss && e.engaged);
  }
  get focused() {
    return this.enemies.find((e) => e.alive && e.id === this.player.target);
  }
  get checkpoint() {
    return this.props.find((p) => p.kind === 'shrine' && p.used);
  }
  get nearest() {
    let best: Prop | undefined;
    let d = Infinity;
    for (const prop of this.props) {
      if (prop.used) continue;
      const gap = distance(prop, this.player);
      if (gap < d && gap < (prop.kind === 'portal' ? 3.8 : 2.55)) {
        best = prop;
        d = gap;
      }
    }
    return best;
  }
  get danger() {
    return this.enemies.some((e) => e.engaged && distance(e, this.player) < 11);
  }
  setTerrain(rocks: Circle[]) {
    this.obstacles = rocks;
    this.routes = new Routes(rocks, 0.54);
    this.largeRoutes = new Routes(rocks, 0.93);
    resolve(this.player, rocks);
    for (const enemy of this.enemies) resolve(enemy, rocks);
  }
  begin(save?: Progress) {
    this.waiting = false;
    this.time = 0;
    this.player = new Player();
    this.missiles = [];
    this.props = propsFor(this.stage, save?.used);
    this.enemies = this.chapter.patrols.map(
      (p, i) => new Enemy(p, i, this.stage, this.mode, this.cycle),
    );
    if (save) {
      for (const e of this.enemies)
        if (save.kills.includes(e.id)) {
          e.hp = 0;
          e.switch('dead');
        }
      this.player.x = save.location.x;
      this.player.z = save.location.z;
    } else {
      this.reward({ type: 'enter', stage: this.stage });
    }
    this.refresh();
    this.player.hp = save
      ? clamp(save.hp, 1, this.stats.maxHp)
      : this.stats.maxHp;
    this.player.stamina = this.stats.maxStamina;
    this.player.immune = 1;
  }
  advance() {
    if (!this.cleared || this.stage === 2) return false;
    this.stage = (this.stage + 1) as Stage;
    this.rpg.refill();
    this.begin();
    this.cues.push({ type: 'save' });
    return true;
  }
  respawn() {
    const snapshot = this.snapshot();
    const shrine = this.checkpoint;
    snapshot.location = shrine
      ? { x: shrine.x, z: shrine.z + 1.65 }
      : { x: 0, z: 17 };
    snapshot.hp = this.stats.maxHp;
    this.rpg.refill();
    this.begin(snapshot);
    this.player.immune = 3;
    this.cues = [{ type: 'save' }, { type: 'sync' }];
  }
  snapshot(): Progress {
    const p = this.player;
    return {
      version: 1,
      stage: this.stage,
      mode: this.mode,
      cycle: this.cycle,
      hp: Math.max(1, p.hp),
      location: { x: p.x, z: p.z },
      used: this.props.filter((p) => p.used).map((p) => p.id),
      kills: this.enemies.filter((e) => !e.alive).map((e) => e.id),
      character: this.rpg.save(),
      records: { ...this.records },
      completed: this.completed,
      date: Date.now(),
    };
  }
  refresh() {
    const old = this.stats;
    this.stats = this.rpg.stats();
    const p = this.player;
    p.maxHp = this.stats.maxHp;
    p.hp = Math.min(p.maxHp, p.hp);
    p.stamina = Math.min(this.stats.maxStamina, p.stamina);
    if (this.stats.level > old.level && p.hp > 0) {
      p.hp = p.maxHp;
      p.stamina = this.stats.maxStamina;
      this.spark('level', p, 2);
      this.cues.push({
        type: 'announce',
        title: 'Level ' + this.stats.level,
        detail: 'A skill point awaits. Open Skills to spend it.',
      });
    }
  }
  reward(event: RewardEvent) {
    const reports = this.rpg.reward(event);
    for (const text of reports) this.say(text);
    this.refresh();
  }
  spark(effect: Impact, at: Point, size = 1, yaw = 0) {
    this.cues.push({
      type: 'spark',
      effect,
      at: { x: at.x, z: at.z },
      size,
      yaw,
    });
  }
  number(at: Point, value: string, tone: 'good' | 'bad' | 'gold' | 'neutral') {
    this.cues.push({ type: 'number', at: { x: at.x, z: at.z }, value, tone });
  }
  say(text: string) {
    this.cues.push({ type: 'message', text });
  }
  interact() {
    const prop = this.nearest;
    if (!prop) {
      this.say('Move closer to a marked object.');
      return;
    }
    if (prop.kind === 'portal') {
      if (!this.cleared) {
        this.say(
          'The gate is bound to ' + names[this.chapter.ruler].split(',')[0] + '.',
        );
        return;
      }
      this.waiting = true;
      if (this.stage === 2) {
        this.completed = true;
        this.cues.push({ type: 'save' }, { type: 'won' });
      } else {
        this.cues.push({ type: 'next' });
      }
      return;
    }
    prop.used = true;
    if (prop.kind === 'shrine') {
      this.player.hp = this.stats.maxHp;
      this.player.stamina = this.stats.maxStamina;
      this.player.burn = 0;
      this.player.slow = 0;
      this.rpg.refill();
      this.say('Shrine kindled. You will return here if you fall.');
    }
    if (prop.kind === 'chest') this.records.chests++;
    this.reward({ type: prop.kind, id: prop.id, stage: this.stage });
    this.spark('gold', prop, 1.5);
    this.cues.push({ type: 'sync' }, { type: 'save' });
  }
  potion() {
    const p = this.player;
    if (p.healing > 0) return;
    if (p.hp >= p.maxHp && p.burn <= 0 && p.slow <= 0) {
      this.say('Health is full.');
      return;
    }
    const amount = this.rpg.drink();
    if (!amount) {
      this.say('No potions left. Gather herbs to brew more in the forge.');
      return;
    }
    this.refresh();
    p.burn = 0;
    p.slow = 0;
    p.healing = 1.5;
    this.records.heals++;
    this.heal(amount);
    this.spark('heal', p, 1.4);
  }
  heal(amount: number) {
    const p = this.player;
    const gain = Math.min(Math.round(amount), p.maxHp - p.hp);
    if (gain > 0 && p.hp > 0) {
      p.hp += gain;
      this.number(p, '+' + gain, 'good');
    }
  }
  killed(e: Enemy) {
    const p = this.player;
    if (e.id === p.target) p.target = null;
    e.switch('dead', 1.4);
    e.motion = 'death';
    this.records.slain++;
    this.reward({ type: 'kill', kind: e.kind, stage: this.stage });
    this.spark('death', e, e.boss ? 2 : 1);
    if (e.boss) {
      this.records.bosses++;
      this.reward({ type: 'clear', stage: this.stage });
      this.missiles = this.missiles.filter((m) => m.source !== e);
      this.cues.push(
        {
          type: 'announce',
          title: this.chapter.seal + ' reclaimed',
          detail: this.chapter.victory,
        },
        { type: 'sync' },
      );
    }
    this.cues.push({ type: 'save' });
  }
}
