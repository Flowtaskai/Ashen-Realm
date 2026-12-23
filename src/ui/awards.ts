import type { Battle } from '../game/battle';
import type { RecordBook } from '../game/model';
import { icon, type Icon } from './icons';
import { clamp } from '../game/math';
import { modes } from '../game/chapters';

interface Honor {
  id: string;
  name: string;
  text: string;
  crest: Icon;
  goal: number;
  progress: (stats: RecordBook, game: Battle) => number;
}
export const honors: Honor[] = [
  {
    id: 'unbroken',
    name: 'Unbroken',
    text: 'Land ten hits in one streak.',
    crest: 'cross',
    progress: (stats) => stats.bestChain,
    goal: 10,
  },
  {
    id: 'mirror',
    name: 'Mirror guard',
    text: 'Parry five incoming blows or projectiles.',
    crest: 'guard',
    progress: (stats) => stats.deflected,
    goal: 5,
  },
  {
    id: 'feather',
    name: 'Lightfoot',
    text: 'Dodge eight attacks during the roll window.',
    crest: 'roll',
    progress: (stats) => stats.evaded,
    goal: 8,
  },
  {
    id: 'forge',
    name: 'Sunsplitter',
    text: 'Deal at least 75 damage with one hit.',
    crest: 'heavy',
    progress: (stats) => stats.hardest,
    goal: 75,
  },
  {
    id: 'collector',
    name: 'Key keeper',
    text: 'Open every reliquary across all three realms.',
    crest: 'bag',
    progress: (stats) => stats.chests,
    goal: 6,
  },
  {
    id: 'lastwatch',
    name: 'Last watch',
    text: 'Defeat all 33 enemies in one journey.',
    crest: 'sword',
    progress: (stats) => stats.slain,
    goal: 33,
  },
  {
    id: 'sun',
    name: 'Dawnbringer',
    text: 'Use Sunburst twelve times.',
    crest: 'magic',
    progress: (stats) => stats.spells,
    goal: 12,
  },
  {
    id: 'crowns',
    name: 'Crown breaker',
    text: 'End the reign of the three guardians.',
    crest: 'crown',
    progress: (stats) => stats.bosses,
    goal: 3,
  },
  {
    id: 'iron',
    name: 'Iron oath',
    text: 'Reclaim the crown without falling.',
    crest: 'helm',
    progress: (stats, g) => Number(g.completed && stats.falls === 0),
    goal: 1,
  },
  {
    id: 'vow',
    name: 'Pilgrim’s vow',
    text: 'Finish a journey without drinking a potion.',
    crest: 'potion',
    progress: (stats, g) => Number(g.completed && stats.heals === 0),
    goal: 1,
  },
  {
    id: 'hour',
    name: 'Before sunrise',
    text: 'Finish in under eight minutes of active play.',
    crest: 'clock',
    progress: (stats, g) => Number(g.completed && stats.time < 480),
    goal: 1,
  },
  {
    id: 'exile',
    name: 'The exile returns',
    text: 'Survive a complete journey on Exile.',
    crest: 'camp',
    progress: (_, game) => Number(game.completed && game.mode === 'veteran'),
    goal: 1,
  },
];
export function attained(game: Battle) {
  return honors.filter((h) => h.progress(game.records, game) >= h.goal);
}
export function trophyCase(game: Battle) {
  const unlocked = attained(game);
  const cards = honors
    .map((h) => {
      const value = clamp(h.progress(game.records, game), 0, h.goal);
      const achieved = value === h.goal;
      const fraction = value / h.goal;
      let counter = achieved
        ? 'Earned'
        : h.goal === 1
          ? 'Pending'
          : value + ' / ' + h.goal;
      if (!achieved) {
        if (
          game.completed ||
          (h.id === 'vow' && game.records.heals > 0) ||
          (h.id === 'iron' && game.records.falls > 0) ||
          (h.id === 'hour' && game.records.time >= 480)
        )
          counter = 'Next journey';
        else if (h.id === 'exile' && game.mode !== 'veteran')
          counter = 'Exile only';
      }
      return `<article class="honor ${achieved ? 'earned' : ''}">
 <div class="sigil">${icon(h.crest, 26)}</div>
 <div class="insignia">
 <h3>${h.name}</h3>
 <p>${h.text}</p>
 <div class="progress-info">
 <progress aria-label="${h.name}" value="${fraction}" max="1"></progress>
 <span>${counter}</span>
 </div>
 </div>
 </article>`;
    })
    .join('');
  return `<div class="honor-summary">Journey ${game.cycle + 1} &middot; ${modes[game.mode].title} &middot; ${unlocked.length} of ${honors.length} earned</div>
 <div class="honors">${cards}</div>
 <p class="note">Honors belong to this journey. Export your completed save to keep its record.</p>`;
}
