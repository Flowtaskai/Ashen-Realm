import type { Difficulty } from '../game/chapters';
import { moveFocus, selector, watchController } from './navigation';
import { chapters, type Book, type CreateRpg, type OpenBook } from '../contracts';
import { Adventure } from './adventure';
import { renderGear } from './gear-view';
import { renderForge } from './forge-view';
import { renderSkills } from './skills-view';
import { renderJournal } from './journal-view';
import { renderBestiary } from './bestiary-view';
import { levelCap } from './state';
import type { Change } from './schema';
import {
  button,
  caption,
  counter,
  div,
  illustration,
  node,
  progress,
  state,
  text,
  type Session,
} from './widgets';

export const createRpg: CreateRpg = (data) => new Adventure(data);

const tabs: Record<
  Book,
  { name: string; render: (ctx: Session) => HTMLElement }
> = {
  gear: { name: 'Inventory', render: renderGear },
  forge: { name: 'Forge', render: renderForge },
  skills: { name: 'Skills', render: renderSkills },
  journal: { name: 'Journal', render: renderJournal },
  bestiary: { name: 'Bestiary', render: renderBestiary },
};
const order = Object.keys(tabs) as Book[];
const shortcuts: Record<string, Book> = {
  KeyI: 'gear',
  KeyU: 'skills',
  KeyO: 'journal',
};
class Journal implements Session {
  picked: Session['picked'] = {};
  filters: Session['filters'] = {};
  private background = div('ar-backdrop');
  private shell = div('ar-book');
  private status = div('ar-status');
  private parentFocus = document.activeElement;
  private timer?: number;
  private controller = new AbortController();

  constructor(
    private root: HTMLElement,
    public rpg: Adventure,
    public tab: Book,
    private close: () => void,
    public mode: Difficulty,
  ) {
    this.shell.setAttribute('role', 'dialog');
    this.shell.setAttribute('aria-modal', 'true');
    this.shell.setAttribute('aria-label', 'Adventurer’s journal');
    this.shell.tabIndex = -1;
    this.status.setAttribute('role', 'status');
    this.status.setAttribute('aria-live', 'polite');
    this.background.append(this.shell, this.status);
    this.background.addEventListener('click', (event) => {
      if (event.target === this.background) this.dismiss();
    });
    window.addEventListener('keydown', this.keyboard, {
      capture: true,
      signal: this.controller.signal,
    });
    this.root.replaceChildren(this.background);
    this.render(false);
    this.shell.focus({ preventScroll: true });
    watchController(
      this.shell,
      this.controller.signal,
      () => this.cycle(-1),
      () => this.cycle(1),
      this.dismiss,
    );
  }
  private dismiss = () => {
    this.controller.abort();
    window.clearTimeout(this.timer);
    this.background.remove();
    if (this.parentFocus instanceof HTMLElement)
      this.parentFocus.focus({ preventScroll: true });
    this.close();
  };
  select = (key: string) => {
    this.picked[this.tab] = key;
    this.render(true);
    const view = this.shell.querySelector<HTMLElement>('[data-zone="inspect"]');
    if (view) view.scrollTop = 0;
  };
  filter = (group: string) => {
    this.filters[this.tab] = group;
    this.picked[this.tab] = undefined;
    this.render(false);
  };
  visit = (tab: Book, key?: string, group?: string) => {
    this.tab = tab;
    if (group) this.filters[tab] = group;
    if (key || group) this.picked[tab] = key;
    this.render(false);
  };
  change = (result: Change) => {
    this.status.textContent = result.message;
    this.status.classList.toggle('ar-denied', !result.ok);
    this.status.classList.add('is-visible');
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(
      () => this.status.classList.remove('is-visible'),
      2500,
    );
    if (result.ok) this.render(true);
  };

  private keyboard = (event: KeyboardEvent) => {
    if (!this.background.isConnected) {
      this.controller.abort();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tab = shortcuts[event.code];
    if (event.key === 'Escape' || tab) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (event.repeat) return;
      if (!tab || this.tab === tab) this.dismiss();
      else this.visit(tab);
    } else if (event.key === 'Tab') {
      const controls = this.shell.querySelectorAll<HTMLElement>(selector);
      const first = controls[0],
        last = controls[controls.length - 1];
      const focused = document.activeElement;
      if (event.shiftKey && (focused === first || focused === this.shell)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && focused === last) {
        event.preventDefault();
        first.focus();
      }
    } else if (
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight') &&
      document.activeElement?.classList.contains('ar-tab')
    ) {
      event.preventDefault();
      this.cycle(event.key === 'ArrowRight' ? 1 : -1);
    } else if (
      ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)
    ) {
      event.preventDefault();
      const direction = event.key.slice(5).toLowerCase() as Parameters<
        typeof moveFocus
      >[1];
      moveFocus(this.shell, direction);
    }
  };
  private cycle(direction: number) {
    const target =
      order[(order.indexOf(this.tab) + order.length + direction) % order.length];
    this.visit(target);
    this.shell.querySelector<HTMLElement>('.ar-tab.is-active')?.focus();
  }
  private navigation() {
    const nav = node('nav', 'ar-nav');
    nav.setAttribute('aria-label', 'Journal sections');
    for (const id of order) {
      const n =
        id === 'skills'
          ? this.rpg.stats().points
          : id === 'journal'
            ? this.rpg.available().length
            : 0;
      const item = button(
        'tab-' + id,
        'ar-tab',
        () => this.visit(id),
        text(tabs[id].name),
        n > 0 && counter(n),
      );
      nav.append(state(item, this.tab === id));
    }
    const quit = button(
      'close',
      'ar-close',
      this.dismiss,
      text('Esc'),
      div('ar-x'),
    );
    quit.setAttribute('aria-label', 'Close journal');
    return div(
      'ar-header',
      div(
        'ar-location',
        illustration('seal', '#ca8e38', 'ar-small'),
        caption(chapters[this.rpg.data.chapter]),
      ),
      nav,
      quit,
    );
  }

  private footer() {
    const stats = this.rpg.stats();
    const label =
      stats.level >= levelCap
        ? 'Mastered'
        : stats.xp + ' / ' + stats.nextXp + ' XP';
    return div(
      'ar-footer',
      div(
        'ar-level',
        text('Level ' + stats.level, 'ar-level-name'),
        progress(stats.xp, stats.nextXp, 'Experience'),
        text(label, 'ar-note'),
      ),
      div('ar-wealth', div('ar-coin'), text(stats.gold + ' gold')),
    );
  }
  private render(keepScroll: boolean) {
    const positions = new Map<string, number>();
    const last =
      document.activeElement instanceof HTMLElement
        ? document.activeElement.dataset.key
        : undefined;
    if (keepScroll) {
      for (const box of this.shell.querySelectorAll<HTMLElement>('[data-zone]')) {
        positions.set(box.dataset.zone!, box.scrollTop);
      }
    }
    this.shell.replaceChildren(
      this.navigation(),
      tabs[this.tab].render(this),
      this.footer(),
    );
    for (const box of this.shell.querySelectorAll<HTMLElement>('[data-zone]')) {
      box.scrollTop = positions.get(box.dataset.zone!) || 0;
    }
    const controls = this.shell.querySelectorAll<HTMLElement>(selector);
    const next =
      last && Array.from(controls).find((item) => item.dataset.key === last);
    (next || this.shell).focus({ preventScroll: true });
  }
}

export const openBook: OpenBook = (root, rpg, tab, close, mode = 'standard') => {
  if (!(rpg instanceof Adventure))
    throw new TypeError('Open a journal with the active campaign character.');
  new Journal(root, rpg, tab, close, mode);
};
