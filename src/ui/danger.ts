import type { Point } from '../contracts';
import { distance, delta, heading } from '../game/math';
import type { Battle } from '../game/battle';
import { strike } from '../game/moves';
import type { FollowCamera } from '../view/camera';

interface Direction {
  bearing: number;
  urgency: number;
  blockable: boolean;
  meters: number;
}
function contacts(game: Battle, camera: FollowCamera) {
  const threats: Direction[] = [];
  const player = game.player;
  const add = (point: Point, time: number, blockable: boolean) => {
    const bearing = delta(heading(player, point), camera.yaw);
    const meters = distance(player, point);
    if (Math.abs(bearing) < Math.PI * 0.35 && camera.project(point, 1)) return;
    const urgency = time < 0.28 ? 3 : time < 1 ? 2 : 1;
    const lane = threats.findIndex(
      (t) => Math.abs(delta(t.bearing, bearing)) < 0.4,
    );
    const threat = { bearing, urgency, blockable, meters };
    if (lane === -1) threats.push(threat);
    else if (
      urgency > threats[lane].urgency ||
      (urgency === threats[lane].urgency && meters < threats[lane].meters)
    )
      threats[lane] = threat;
  };
  for (const enemy of game.enemies) {
    if (!enemy.engaged || enemy.phase === 'stagger') continue;
    const range = distance(player, enemy);
    if (range > 13) continue;
    if (enemy.phase === 'dash') add(enemy, 0, true);
    else if (enemy.phase === 'windup') {
      const attack = strike(enemy.move);
      const flight =
        attack.shape === 'shot' ? range / (attack.velocity || 10) : 0;
      add(enemy, enemy.timer + flight, !attack.unblockable);
    } else if (range < 6 && enemy.phase === 'pursue') add(enemy, 2, true);
  }
  for (const bolt of game.missiles) {
    if (bolt.reflected) continue;
    const line = heading(bolt, player);
    const range = distance(bolt, player);
    const offset = Math.abs(delta(line, bolt.yaw));
    if (offset < Math.PI / 2 && range * Math.sin(offset) < 1.2)
      add(bolt, range / bolt.speed, true);
  }
  return threats
    .sort((a, b) => b.urgency - a.urgency || a.meters - b.meters)
    .slice(0, 4);
}
export class Warnings {
  private entries: HTMLElement[] = [];
  constructor(parent: HTMLElement) {
    for (let i = 0; i < 4; i++) {
      const item = document.createElement('div');
      item.className = 'threat';
      item.setAttribute('aria-hidden', 'true');
      item.innerHTML =
        '<svg viewBox="0 0 50 20" fill="currentColor"><path d="M0 18 25 3 50 18 25 13Z"/></svg><span></span>';
      item.hidden = true;
      parent.append(item);
      this.entries.push(item);
    }
  }
  update(game: Battle, camera: FollowCamera) {
    const hints = contacts(game, camera);
    for (let i = 0; i < this.entries.length; i++) {
      const el = this.entries[i];
      const hint = hints[i];
      el.hidden = !hint;
      if (!hint) continue;
      const radius = Math.min(innerHeight * 0.24, innerWidth * 0.31);
      const x = Math.sin(hint.bearing) * radius;
      const y = -Math.cos(hint.bearing) * radius;
      el.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
      el.firstElementChild!.setAttribute(
        'style',
        `transform:rotate(${hint.bearing}rad)`,
      );
      el.dataset.risk = String(hint.urgency);
      const title = hint.urgency > 1 ? (hint.blockable ? 'Guard' : 'Roll') : '';
      if (el.lastElementChild!.textContent !== title)
        el.lastElementChild!.textContent = title;
    }
  }
}
