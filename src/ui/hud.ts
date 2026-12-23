import { Warnings } from './danger';
import { attained } from './awards';
import type { Point } from '../contracts';
import { names } from '../contracts';
import { objective, places } from '../game/chapters';
import type { Battle } from '../game/battle';
import { clamp, delta, distance, heading } from '../game/math';
import type { Feedback } from '../game/model';
import { strike } from '../game/moves';
import type { Preferences } from '../system/storage';
import type { FollowCamera } from '../view/camera';
import { bind, icon, iconButton, type Icon } from './icons';
import { pinned, pinTitle } from './map';

function control(
  id: string,
  symbol: Icon,
  label: string,
  key: string,
  extra = '',
) {
  return `<button type="button" aria-label="${label}" data-control="${id}" title="${label} (${key})" class="slot ${extra}">${icon(symbol, 28)}<kbd>${key}</kbd><b></b></button>`;
}
function gauge(id: string) {
  return `<div class="gauge ${id}"><i></i><span></span></div>`;
}
function layout() {
  return `<div class="vignette"></div>
 <div class="compass"><div class="strip"></div><i class="north"></i><b class="waypoint"></b><small></small></div>
 <div class="vitals">
 <button class="medallion" data-action="skills" title="Skills (U)" aria-label="Skills">${icon('helm', 36)}<span></span></button>
 <div class="bars">${gauge('health')}${gauge('stamina')}${gauge('level')}<div class="condition"></div></div>
 </div>
 <div class="task"><div class="chapter"></div><span></span></div>
 <div class="hud-nav">
 ${iconButton('map', 'Map (M)', 'map')}
 ${iconButton('journal', 'Journal (O)', 'book')}
 ${iconButton('gear', 'Inventory (I)', 'bag')}
 ${iconButton('pause', 'Pause (Esc)', 'pause')}
 </div>
 <div class="coins">${icon('gold', 18)}<b></b></div>
 <button class="unspent" data-action="skills"></button>
 <div class="drops"></div><div class="floating"></div>
 <div class="boss"><span></span>${gauge('bossLife')}<small></small></div>
 <div class="announce"><small></small><strong></strong><span></span></div>
 <button class="near" data-control="interact"><kbd>E</kbd><span></span></button>
 <div class="streak"></div>
 <div class="actions">${control('potion', 'potion', 'Drink potion', 'R')}${control('cast', 'magic', 'Sunburst', 'Q')}${control('focus', 'aim', 'Lock on', 'F')}</div>
 <div class="tips"></div>
 <div class="shortcuts"><span><kbd>I</kbd> Inventory</span><span><kbd>U</kbd> Skills</span><span><kbd>M</kbd> Map</span></div>
 <div class="touch-only"><div class="joystick"><span></span></div>
 ${control('sprint', 'arrow', 'Sprint', 'Shift')}
 ${control('guard', 'guard', 'Guard', 'L')}
 ${control('heavy', 'heavy', 'Heavy strike', 'K')}
 ${control('dodge', 'roll', 'Roll', 'Space')}
 ${control('attack', 'sword', 'Strike', 'J')}
 </div>`;
}
interface Popup {
  at: Point;
  element: HTMLElement;
  born: number;
}
export class Hud {
  private elements = new Map<string, HTMLElement>();
  private popups: Popup[] = [];
  private labels = new Map<string, HTMLElement>();
  private notes: { message: string; until: number }[] = [];
  private warnings: Warnings;
  private awarded?: Set<string>;
  private nextCheck = 0;
  private clock = 0;
  private until = 0;
  private strip: HTMLElement[] = [];
  private lastTip = '';
  private chapter = -1;
  private hurt = 0;
  private lastHealth = 0;
  constructor(
    public root: HTMLElement,
    private prefs: Preferences,
    listener: (action: string) => void,
  ) {
    root.innerHTML = layout();
    this.warnings = new Warnings(root);
    bind(root, listener);
    const compass = this.get('.strip');
    for (let i = 0; i < 32; i++) {
      const mark = document.createElement('span');
      mark.textContent = i % 8 === 0 ? ['N', 'W', 'S', 'E'][i / 8] : '';
      mark.className = i % 8 === 0 ? 'cardinal' : i % 4 === 0 ? 'major' : 'minor';
      compass.append(mark);
      this.strip.push(mark);
    }
  }
  get(selector: string): HTMLElement {
    let elem = this.elements.get(selector);
    if (!elem) {
      elem = this.root.querySelector<HTMLElement>(selector)!;
      this.elements.set(selector, elem);
    }
    return elem;
  }
  private write(selector: string, text: string) {
    const node = this.get(selector);
    if (node.textContent !== text) node.textContent = text;
  }
  reset() {
    this.get('.floating').replaceChildren();
    this.labels.clear();
    this.awarded = undefined;
    this.nextCheck = 0;
    this.popups = [];
    this.notes = [];
    this.until = 0;
    this.lastTip = '';
    this.chapter = -1;
    this.hurt = 0;
    this.lastHealth = 0;
  }
  event(cue: Feedback) {
    switch (cue.type) {
      case 'number': {
        if (!this.prefs.numbers) return;
        const element = document.createElement('span');
        element.hidden = true;
        element.className = 'value ' + cue.tone;
        element.textContent = cue.value;
        this.get('.floating').appendChild(element);
        this.popups.push({ at: cue.at, born: this.clock, element });
        break;
      }
      case 'message': {
        if (this.notes.at(-1)?.message === cue.text) break;
        this.notes.push({ message: cue.text, until: this.clock + 3.45 });
        if (this.notes.length > 4) this.notes.shift();
        break;
      }
      case 'announce':
        this.banner(cue.title, cue.detail);
        break;
    }
  }
  banner(title: string, detail: string, kicker = '') {
    this.until = this.clock + 3.45;
    this.write('.announce small', kicker);
    this.write('.announce strong', title);
    this.write('.announce span', detail);
  }
  private numbers(camera: FollowCamera) {
    this.popups = this.popups.filter(({ at, element, born }) => {
      const age = this.clock - born;
      if (age >= 0.94) {
        element.remove();
        return false;
      }
      const loc = camera.project(at, 1.72);
      element.hidden = !loc;
      if (loc) {
        element.style.transform = `translate(-50%,-50%) translate(${loc.x}px,${loc.y - 66 * age}px) scale(${1 + 0.25 * Math.exp(-age * 8)})`;
        element.style.opacity = String(clamp(2.8 - 3 * age, 0, 1));
      }
      return true;
    });
  }
  private targets(game: Battle, camera: FollowCamera) {
    const boss = game.boss;
    this.get('.boss').hidden = !boss;
    if (boss) {
      this.write('.boss>span', names[boss.kind]);
      const move = strike(boss.move);
      this.write(
        '.boss small',
        boss.phase === 'windup'
          ? (move.unblockable ? 'Dodge / ' : '') + move.label
          : boss.phase === 'stagger'
            ? 'Staggered'
            : boss.enraged
              ? 'Enraged'
              : '',
      );
      this.bar('bossLife', boss.hp, boss.maxHp);
    }
    for (const foe of game.enemies) {
      const focus = game.focused === foe;
      const visible =
        foe.alive && (foe.engaged || focus || distance(foe, game.player) < 7);
      const position = visible
        ? camera.project(
            foe,
            foe.boss ? 3.65 : foe.kind === 'hound' ? 1.48 : 2.34,
          )
        : null;
      let badge = this.labels.get(foe.id);
      if (!position || (foe.boss && !focus)) {
        if (badge) badge.hidden = true;
        continue;
      }
      if (!badge) {
        badge = document.createElement('div');
        badge.className = 'tag';
        badge.innerHTML = `<b></b><span><i></i></span>${icon('focus', 20)}`;
        this.labels.set(foe.id, badge);
        this.get('.floating').append(badge);
      }
      badge.hidden = false;
      badge.style.transform = `translate(-50%,-100%) translate(${position.x}px,${position.y}px)`;
      badge.classList.toggle('selected', focus);
      badge.classList.toggle('bossTag', foe.boss);
      badge.classList.toggle('attackTell', foe.phase === 'windup');
      const label = badge.querySelector('b')!;
      const name =
        foe.phase === 'windup' ? strike(foe.move).label : names[foe.kind];
      if (label.textContent !== name) label.textContent = name;
      badge.querySelector('i')!.style.transform =
        'scaleX(' + foe.hp / foe.maxHp + ')';
    }
  }
  private compass(game: Battle, camera: FollowCamera, id: string) {
    for (let i = 0; i < this.strip.length; i++) {
      const step = delta((i * Math.PI) / 16, camera.yaw) / 1.38;
      const mark = this.strip[i];
      mark.hidden = Math.abs(step) > 1;
      if (!mark.hidden) mark.style.left = 50 + step * 49 + '%';
    }
    const target = pinned(game, id);
    const goal =
      target ??
      game.enemies.find((e) => e.boss && e.alive) ??
      game.props.find((p) => p.kind === 'portal')!;
    const diff = delta(heading(game.player, goal), camera.yaw);
    const waypoint = this.get('.waypoint');
    waypoint.style.left = 50 + clamp(diff / 1.38, -1, 1) * 48 + '%';
    waypoint.classList.toggle('outside', Math.abs(diff) > 1.38);
    const d = Math.round(distance(goal, game.player));
    this.write(
      '.compass small',
      (target ? pinTitle(id, game) + ' / ' : '') + d + ' m',
    );
  }
  private bar(id: string, current: number, max: number, display = false) {
    this.get('.' + id + ' i').style.transform =
      'scaleX(' + clamp(current / Math.max(1, max), 0, 1) + ')';
    if (display) this.write('.' + id + ' span', Math.ceil(current) + ' / ' + max);
  }
  private help(game: Battle) {
    const engaged = game.danger;
    const tips = this.get('.tips');
    tips.hidden = !this.prefs.hints || game.time > 48;
    if (tips.hidden) return;
    const hint = engaged
      ? 'combat'
      : game.time < 12
        ? 'travel'
        : game.time < 23
          ? 'items'
          : 'guard';
    if (hint === this.lastTip) return;
    this.lastTip = hint;
    switch (hint) {
      case 'combat':
        tips.innerHTML =
          '<kbd>J</kbd> Attack <kbd>K</kbd> Heavy <kbd>L</kbd> Guard <kbd>Space</kbd> Dodge';
        break;
      case 'travel':
        tips.innerHTML =
          '<kbd>W A S D</kbd> Move <kbd>Arrows</kbd> Look <kbd>H</kbd> Controls';
        break;
      case 'items':
        tips.innerHTML =
          '<kbd>E</kbd> Interact <kbd>O</kbd> Quests <kbd>R</kbd> Heal';
        break;
      case 'guard':
        tips.innerHTML =
          'Guard just before impact to parry. Roll out of red zones.';
        break;
    }
  }
  update(game: Battle, camera: FollowCamera, dt: number, marker: string) {
    this.clock += dt;
    const p = game.player,
      s = game.stats;
    if (this.chapter !== game.stage) {
      this.chapter = game.stage;
      this.write('.chapter', game.chapter.title);
    }
    if (p.hp < this.lastHealth) this.hurt = 1;
    this.lastHealth = p.hp;
    this.hurt = Math.max(0, this.hurt - dt * 1.8);
    this.get('.vignette').style.opacity = String(
      Math.max(this.hurt, p.hp < p.maxHp * 0.3 ? 0.6 : 0),
    );
    this.bar('health', p.hp, s.maxHp, true);
    this.bar('stamina', p.stamina, s.maxStamina);
    this.bar('level', s.xp, s.nextXp);
    this.write('.medallion span', String(s.level));
    this.write(
      '.condition',
      p.burn > 0
        ? 'Burning'
        : p.slow > 0
          ? 'Chilled'
          : p.guardTime > 0
            ? 'Guarding'
            : '',
    );
    this.write('.coins b', String(s.gold));
    this.write('.task span', objective(game.stage, game.cleared));
    this.get('.unspent').hidden = !s.points;
    this.write(
      '.unspent',
      s.points + ' skill point' + (s.points > 1 ? 's' : '') + ' available',
    );
    this.write('.actions [data-control=potion] b', String(s.potions));
    this.write(
      '.actions [data-control=cast] b',
      p.spell > 0 ? String(Math.ceil(p.spell)) : '',
    );
    this.get('.actions [data-control=cast]').classList.toggle(
      'charging',
      p.spell > 0,
    );
    this.get('.actions [data-control=focus]').classList.toggle(
      'locked',
      !!game.focused,
    );
    this.write('.streak', game.streak >= 3 ? game.streak + ' hit streak' : '');
    const near = game.nearest;
    this.get('.near').hidden = !near;
    if (near)
      this.write(
        '.near span',
        near.kind === 'portal' && !game.cleared
          ? 'Gate sealed'
          : places[near.kind],
      );
    this.numbers(camera);
    this.targets(game, camera);
    this.compass(game, camera, marker);
    this.get('.announce').hidden = this.clock > this.until || !!game.boss;
    this.notes = this.notes.filter((n) => n.until > this.clock);
    this.write('.drops', this.notes.map((n) => n.message).join('\n'));
    this.help(game);
    this.warnings.update(game, camera);
    if (this.clock >= this.nextCheck) {
      const earned = attained(game);
      if (this.awarded)
        for (const award of earned) {
          if (!this.awarded.has(award.id))
            this.event({ type: 'message', text: 'Honor earned / ' + award.name });
        }
      this.awarded = new Set(earned.map((h) => h.id));
      this.nextCheck = this.clock + 0.5;
    }
  }
}
