import type { PropKind, Point } from '../contracts';
import { names } from '../contracts';
import type { Battle } from '../game/battle';
import { distance } from '../game/math';
import { objective } from '../game/chapters';
import { action, iconButton } from './icons';
export const key: Record<
  PropKind,
  { label: string; tint: string; path: string }
> = {
  chest: {
    label: 'Reliquary',
    tint: '#f6c269',
    path: 'M-6-4H6V5H-6Z M-6 0H6M0-2V2',
  },
  shrine: { label: 'Shrine', tint: '#63f7d4', path: 'M0-8 5 0 0 8-5 0Z M-8 7H8' },
  lore: {
    label: 'Inscription',
    tint: '#8ee4ff',
    path: 'M-6-5 0-3 6-5V5L0 7-6 5Z M0-3V7',
  },
  herb: {
    label: 'Herbs',
    tint: '#acdf7c',
    path: 'M-4 4Q-8-4 6-6Q7 5-4 4M-5 7 2-2',
  },
  ore: {
    label: 'Ore',
    tint: '#cec5fc',
    path: 'M-7 2-2-5 4-4 7 1 3 6-4 6Z M-4 6 0 0 5-3',
  },
  portal: {
    label: 'Gate',
    tint: '#ffd788',
    path: 'M-7 7V-1Q0-15 7-1V7M-4 7V-1Q0-8 4-1V7',
  },
};
export function pinTitle(id: string, game: Battle) {
  const object = game.props.find((p) => p.id === id);
  const foe = game.enemies.find((e) => e.id === id);
  if (object) return key[object.kind].label;
  return foe ? names[foe.kind] : '';
}
export function pinned(game: Battle, id: string) {
  return (
    game.props.find((p) => p.id === id && !p.used) ??
    game.enemies.find((e) => e.id === id && e.alive)
  );
}
export class Atlas {
  private x = (x: number) => 180 + 8 * x;
  private y = (z: number) => 270 + 8 * z;
  point(p: Point) {
    return `translate(${this.x(p.x)} ${this.y(p.z)})`;
  }
  private crossRoad() {
    let svg = '';
    for (let i = 0; i < 9; i++) svg += `<path d="M${36 + 36 * i} 30v432" />`;
    for (let i = 0; i < 13; i++) svg += `<path d="M36 ${30 + i * 36}h288" />`;
    return `<g stroke="#e6d291" opacity="0.09">${svg}</g>`;
  }
  private court(game: Battle) {
    const tint = game.chapter.tint;
    return `<g stroke="${tint}" stroke-width="1" fill="none">
 <path d="M36 66L72 30H288L324 66V426L288 462H72L36 426Z" fill="#0b161a" stroke-opacity=".63"/>
 <path d="M42 68L74 36H286L318 68V424L286 456H74L42 424Z" opacity=".29"/>
 <path d="M147 454V171Q86 98 152 52H208Q274 98 213 171V454" opacity=".13" fill="${tint}"/>
 <circle cx="180" cy="106" r="68" opacity=".22"/>
 <circle cx="180" cy="106" r="60" opacity=".26"/>
 <circle cx="180" cy="106" r="40" opacity=".23" stroke-dasharray="4 7"/>
 <path d="M180 44l18 44 36 18-36 18-18 44-18-44-36-18 36-18Z" opacity=".27"/>
 <path d="M154 176v280m52 0V176M116 178h128M116 236h128M116 310h128M116 372h128" opacity=".35"/>
 ${game.obstacles
   .filter((o) => o.radius >= 1)
   .map(
     (o) =>
       `<g transform="${this.point(o)}"><circle r="${o.radius * 8}" opacity=".5" fill="#434d48"/><circle r="${o.radius * 6}" opacity=".4"/></g>`,
   )
   .join('')}
 </g>`;
  }
  private label(
    id: string,
    name: string,
    at: Point,
    selected: boolean,
    content: string,
  ) {
    return `<g class="map-pin" data-action="pin-${id}" role="button" aria-label="Track ${name}" tabindex="0" transform="${this.point(at)}">
 <title>${name}</title>
 <circle r="12" fill="#121e23" stroke="${selected ? '#ffde89' : '#b9baa233'}" stroke-width="1.3" />
 ${selected ? '<circle r="16" fill="none" stroke="#ffde89" stroke-dasharray="4 2"/>' : ''}
 ${content}</g>`;
  }
  draw(game: Battle, root: HTMLElement, id: string, angle: number) {
    const goal = pinned(game, id);
    const p = game.player;
    let body = this.court(game) + this.crossRoad();
    for (const prop of game.props) {
      if (prop.used) continue;
      const info = key[prop.kind];
      body += this.label(
        prop.id,
        info.label,
        prop,
        prop.id === id,
        `<path d="${info.path}" stroke="${info.tint}" fill="none" stroke-width="1.65" stroke-linejoin="round"/>`,
      );
    }
    for (const foe of game.enemies) {
      if (!foe.alive) continue;
      const detail = foe.boss
        ? '<path d="M-7-5-3 0 0-6 3 0 7-5 5 5H-5Z" fill="#fc9064"/>'
        : '<path d="M0-4 4 0 0 4-4 0Z" fill="#fb7661"/>';
      body += this.label(foe.id, names[foe.kind], foe, foe.id === id, detail);
    }
    if (goal) {
      body += `<path d="M${this.x(p.x)} ${this.y(p.z)}L${this.x(goal.x)} ${this.y(goal.z)}" stroke="#fff0a4" stroke-width="1.5" fill="none" stroke-dasharray="3 4" pointer-events="none"/>`;
    }
    body += `<g pointer-events="none" transform="${this.point(p)} rotate(${(-angle * 180) / Math.PI})"><path d="M0 0-21-32Q0-42 21-32Z" fill="#fffbde" opacity=".13"/><path d="M0-10 7 8 0 5-7 8Z" stroke="#262116" fill="#fff5cb"/></g>`;
    const propList = (Object.keys(key) as PropKind[])
      .map((k) => {
        const info = key[k];
        const all = game.props.filter((a) => a.kind === k);
        const remaining = all
          .filter((a) => !a.used)
          .sort((a, b) => distance(p, a) - distance(p, b));
        return `<button class="legend" ${remaining.length ? 'data-action="pin-' + remaining[0].id + '"' : 'disabled'}>
 <svg width="22" height="22" viewBox="-10 -10 20 20" fill="none" stroke="${info.tint}" stroke-width="1.5"><path d="${info.path}"/></svg>
 ${info.label}<b>${k === 'portal' ? (game.cleared ? 'Open' : 'Sealed') : all.length - remaining.length + ' / ' + all.length}</b></button>`;
      })
      .join('');
    root.hidden = false;
    root.innerHTML = `<div class="veil"><section class="dialog wide atlas">
 ${iconButton('back', 'Close map', 'close')}
 <svg class="chart" viewBox="0 0 360 488" role="group" aria-label="Area map">
 <text x="180" y="19" font-size="13" fill="${game.chapter.tint}" text-anchor="middle">N</text>${body}
 </svg>
 <aside>
 <div class="overline">Chapter ${game.chapter.numeral}</div>
 <h2>${game.chapter.title}</h2>
 <p>${objective(game.stage, game.cleared)}. ${game.chapter.inscription}</p>
 ${propList}
 <div class="pair">Foes remaining<b>${game.enemies.filter((e) => e.alive).length}</b></div>
 <div class="pin-info">${goal ? pinTitle(id, game) + ' / ' + Math.round(distance(goal, p)) + ' m' : 'Choose an icon to track it on the compass.'}</div>
 ${goal ? action('unpin', 'Clear marker') : ''}${action('resume', 'Return to realm', true)}
 </aside>
 </section></div>`;
  }
}
