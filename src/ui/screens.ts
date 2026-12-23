import { action, bind, crest, icon, iconButton } from './icons';
import type { Battle } from '../game/battle';
import type { Progress, RecordBook } from '../game/model';
import { trophyCase } from './awards';
import { modes, type Difficulty } from '../game/chapters';
import type { Preferences } from '../system/storage';
import { chapters } from '../contracts';
export type Page =
  | 'title'
  | 'pause'
  | 'setup'
  | 'lost'
  | 'won'
  | 'options'
  | 'help'
  | 'stats'
  | 'honors'
  | 'load'
  | 'import'
  | 'replace'
  | 'confirm'
  | 'map'
  | 'play'
  | 'book';
export function elapsed(seconds: number) {
  const t = Math.floor(seconds);
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
}
function pane(
  kicker: string,
  title: string,
  body: string,
  close = true,
  wide = false,
) {
  return `<div class="veil"><section class="dialog ${wide ? 'wide' : ''}" role="dialog" aria-label="${title}">
 ${close ? iconButton('back', 'Back', 'close') : ''}
 <div class="overline">${kicker}</div>
 <h2>${title}</h2>
 <div class="ornament"></div>
 ${body}
 </section></div>`;
}
function pair(title: string, value: string | number) {
  return `<div class="pair"><span>${title}</span><b>${value}</b></div>`;
}
const bindings = [
  ['Move', 'W A S D', 'Left stick'],
  ['Sprint', 'Hold Shift', 'L3'],
  ['Turn camera', 'Arrow keys or middle drag', 'Right stick'],
  ['Zoom', 'Mouse wheel', ''],
  ['Lock target', 'F', 'R3'],
  ['Sword combo', 'J or left click', 'X or RT'],
  ['Heavy attack', 'K', 'Y'],
  ['Guard or parry', 'L or right click', 'LT'],
  ['Dodge roll', 'Space', 'B'],
  ['Sunburst', 'Q', 'RB'],
  ['Drink potion', 'R', 'D-pad up'],
  ['Interact', 'E', 'A'],
  ['Inventory', 'I', 'View'],
  ['Skills and journal', 'U and O', ''],
  ['Area map', 'M', ''],
  ['Pause', 'Esc or P', 'Menu'],
];
function help() {
  return pane(
    'Field guide',
    'How to play',
    `<div class="manual">
 <div class="bindings"><div class="tablehead"><span>Action</span><span>Keyboard</span><span>Gamepad</span></div>
 ${bindings.map(([label, key, pad]) => `<div><span>${label}</span><b>${key}</b><span>${pad}</span></div>`).join('')}</div>
 <aside>
 <h3>Break the seals</h3>
 <p>Hunt the guardian at the north end of each ruin. Defeat it to open the gate, then approach the arch and interact.</p>
 <h3>Read the ground</h3>
 <p>Gold warns of a strike. Guard just before impact to parry. A red area breaks through shields. Roll out or time a dodge.</p>
 <h3>Master the blade</h3>
 <p>Hold attack to chain three cuts. A heavy blow breaks poise. Sunburst shatters nearby projectiles. Potions cleanse frost and burning.</p>
 <h3>Travel prepared</h3>
 <p>Collect gear and ingredients on both sides of the road. Equip items, forge upgrades and claim completed quests in the journal.</p>
 <h3>Touch controls</h3>
 <p>Move with the left stick. Drag the view to turn and use the right buttons to fight. Landscape gives the widest view.</p>
 </aside>
 </div>${action('back', 'Return', true)}`,
    true,
    true,
  );
}
function ledger(stats: RecordBook) {
  return pane(
    'Journey record',
    'Chronicle',
    `<div class="ledger">
 ${pair('Time in the realms', elapsed(stats.time))}
 ${pair('Foes defeated', stats.slain)}
 ${pair('Guardians slain', stats.bosses)}
 ${pair('Reliquaries opened', stats.chests)}
 ${pair('Deaths', stats.falls)}
 ${pair('Strongest hit', stats.hardest)}
 ${pair('Longest hit streak', stats.bestChain)}
 ${pair('Parries', stats.deflected)}
 ${pair('Perfect rolls', stats.evaded)}
 ${pair('Sunbursts', stats.spells)}
 ${pair('Damage dealt', stats.inflicted)}
 ${pair('Damage taken', stats.taken)}
 ${pair('Potions used', stats.heals)}
 </div>${action('honors', 'View honors')}${action('back', 'Return', true)}`,
  );
}
function difficulty(mode: Difficulty, saved: boolean) {
  return pane(
    'New journey',
    'Choose your path',
    `<div class="paths">
 ${(Object.keys(modes) as Difficulty[])
   .map(
     (
       key,
       i,
     ) => `<button data-action="mode-${key}" aria-pressed="${mode === key}">
 ${icon(i === 0 ? 'book' : i === 1 ? 'helm' : 'crown', 30)}<div><h3>${modes[key].title}</h3><p>${modes[key].description}</p></div></button>`,
   )
   .join('')}
 </div>${saved ? '<p class="note">A new journey replaces your current autosave.</p>' : ''}${action('start', 'Begin journey', true)}`,
  );
}
function options(prefs: Preferences) {
  function slider(key: keyof Preferences, name: string, max = 1, min = 0) {
    return `<label class="setting"><span>${name}</span><input type="range" min="${min}" max="${max}" step="0.05" data-key="${key}" value="${prefs[key]}"></label>`;
  }
  function toggle(key: keyof Preferences, name: string) {
    return `<label class="setting"><span>${name}</span><input type="checkbox" data-key="${key}" ${prefs[key] ? 'checked' : ''}></label>`;
  }
  return pane(
    'System',
    'Settings',
    `<div class="options">
 <section><h3>Sound and input</h3>
 ${slider('music', 'Music')}
 ${slider('effects', 'Effects')}
 ${toggle('muted', 'Mute all')}
 ${slider('sensitivity', 'Camera speed', 2, 0.3)}
 ${toggle('invert', 'Invert vertical look')}
 ${toggle('assist', 'Camera assist')}
 </section>
 <section><h3>Display</h3>
 <label class="setting">Quality<select data-key="quality">${['low', 'balanced', 'high'].map((q) => `<option ${prefs.quality === q ? 'selected' : ''} value="${q}">${q[0].toUpperCase() + q.slice(1)}</option>`).join('')}</select></label>
 ${toggle('shadows', 'Dynamic shadows')}
 ${toggle('particles', 'Combat sparks')}
 ${toggle('shake', 'Camera shake')}
 ${toggle('numbers', 'Damage numbers')}
 ${toggle('hints', 'Control tips')}
 </section>
 </div>
 <p class="note">Low quality disables dynamic shadows. Balanced adapts to frame rate.</p>
 <div class="row">${action('reset', 'Defaults')}${action('back', 'Done', true)}</div>`,
    true,
    true,
  );
}
function saveCard(save: Progress) {
  return `<div class="save-card"><small>Journey ${save.cycle + 1} / ${modes[save.mode].title}</small><h3>${chapters[save.stage]}</h3><p>${save.completed ? 'Crown reclaimed' : elapsed(save.records.time)} &middot; ${new Date(save.date).toLocaleDateString()}</p></div>`;
}
export class Screens {
  constructor(
    public root: HTMLElement,
    private prefs: Preferences,
    onAction: (key: string) => void,
  ) {
    bind(root, onAction);
  }
  private home(save: Progress | null) {
    const muted = this.prefs.muted;
    return `<section class="home">
 <div class="utility">${iconButton('mute', muted ? 'Enable sound' : 'Mute sound', muted ? 'mute' : 'sound')}
 ${document.fullscreenEnabled ? iconButton('full', 'Full screen', 'expand') : ''}</div>
 <div class="start-block">
 ${crest()}
 <h1><span>Ashen</span><span>Realms</span></h1>
 <div class="subtitle"><i></i>Rise of the Fallen<i></i></div>
 <nav>
 ${save ? action('continue', save.completed ? 'Epilogue' : 'Continue', true) : ''}
 ${action('new', 'New game', !save)}
 ${action('help', 'How to play')}
 ${action('options', 'Settings')}
 </nav>
 </div>
 <footer><button data-action="load">${icon('book', 17)} Save files</button><span>v1.0.0</span></footer>
 </section>`;
  }
  show(
    page: Page,
    game: Battle,
    save: Progress | null,
    mode: Difficulty,
    pending: Progress | null,
  ) {
    this.root.hidden = page === 'play' || page === 'book';
    let html = '';
    switch (page) {
      case 'title':
        html = this.home(save);
        break;
      case 'setup':
        html = difficulty(mode, !!save);
        break;
      case 'options':
        html = options(this.prefs);
        break;
      case 'help':
        html = help();
        break;
      case 'honors':
        html = pane(
          'Journey record',
          'Honors',
          trophyCase(game) + action('back', 'Return', true),
          true,
          true,
        );
        break;
      case 'stats':
        html = ledger(game.records);
        break;
      case 'load':
        html = pane(
          'Local progress',
          'Save files',
          `
 ${save ? saveCard(save) : '<p>No journey saved on this device.</p>'}
 ${save ? action('export', 'Export save') : ''}
 ${action('pick', 'Import save')}
 <input hidden id="choose-save" type="file" accept=".json,application/json">
 <p class="note">Keep an exported copy before moving this game to another device or browser.</p>
 ${action('back', 'Return', true)}`,
        );
        break;
      case 'import':
        html = pane(
          'Import journey',
          'Restore save?',
          saveCard(pending!) +
            '<p>Restoring this journey replaces the current autosave.</p>' +
            action('accept', 'Restore journey', true) +
            action('back', 'Cancel'),
        );
        break;
      case 'pause':
        html = pane(
          'Chapter ' + game.chapter.numeral,
          'Paused',
          `
 <p>${game.chapter.title} &middot; ${modes[game.mode].title}</p>
 ${action('resume', 'Resume', true)}
 <div class="row">${action('gear', 'Inventory')}${action('map', 'Map')}</div>
 <div class="row">${action('stats', 'Chronicle')}${action('help', 'Controls')}</div>
 <div class="row">${action('options', 'Settings')}${action('load', 'Save files')}</div>
 ${action('leave', 'Save and quit')}
 `,
        );
        break;
      case 'lost':
        html = pane(
          game.chapter.title,
          'Fallen',
          `
 <p>${game.checkpoint ? 'The shrine calls you back.' : 'Your journey resumes at the entrance.'} Your gear, experience and victories remain.</p>
 ${action('respawn', 'Rise again', true)}
 ${action('leave', 'Return to title')}`,
          false,
        );
        break;
      case 'won':
        html = pane(
          'The Ember Crown',
          'Dawn returns',
          `
 ${icon('crown', 46)}
 <p>At the foot of the throne you find a brass sun and a chisel. One final name glows inside the crown. Across the valley, the abbey bells begin to ring.</p>
 <div class="ledger">${pair('Guardians defeated', game.records.bosses)}${pair('Journey time', elapsed(game.records.time))}${pair('Level', game.stats.level)}</div>
 ${action('plus', 'New game +', true)}
 <div class="row">${action('stats', 'Chronicle')}${action('honors', 'Honors')}</div>
 ${action('home', 'Return to title')}`,
          false,
        );
        break;
      case 'confirm':
        html = pane(
          'New game +',
          'Walk again?',
          `<p>Keep equipment, talents and levels. The three realms reset with stronger foes. Your completed autosave will be replaced.</p>
 ${action('restart', 'Begin journey ' + (game.cycle + 2), true)}
 ${action('back', 'Cancel')}`,
        );
        break;
      case 'replace':
        html = pane(
          'New journey',
          'Replace save?',
          `<p>Starting over erases the previous local journey. You can export it from Save files first.</p>
 ${action('fresh', 'Start over', true)}${action('back', 'Cancel')}`,
        );
        break;
    }
    this.root.innerHTML = html;
  }
}
