import './ui/base.css';
import './ui/hud.css';
import './ui/awards.css';
import './rpg/style.css';
import { Battle } from './game/battle';
import { type Difficulty, modes } from './game/chapters';
import type { Progress } from './game/model';
import { createRpg, openBook } from './rpg';
import { StageView } from './view/stage';
import { Controls, type MenuKey } from './system/input';
import { Navigation } from './system/navigation';
import { defaults, preferences, saveSettings, Saves } from './system/storage';
import { Sound } from './system/sound';
import { Screens, type Page } from './ui/screens';
import { Atlas } from './ui/map';
import { Hud } from './ui/hud';
import type { Book } from './contracts';

const element = (id: string) => document.getElementById(id)!;
const timestep = 1 / 60;
class Application {
  readonly options = preferences();
  readonly audio = new Sound(this.options);
  readonly saves = new Saves();
  readonly canvas = element('realm') as HTMLCanvasElement;
  readonly view = new StageView(this.canvas, this.options);
  readonly hud = new Hud(element('hud'), this.options, (key) =>
    this.dispatch(key),
  );
  readonly screens = new Screens(element('screen'), this.options, (key) =>
    this.dispatch(key),
  );
  readonly atlas = new Atlas();
  readonly navigation = new Navigation(this.screens.root, {
    onBack: () => this.back(),
    activate: () => this.activate(),
  });
  readonly controls = new Controls(this.canvas, this.view.camera, this.options, {
    active: () => this.page === 'play',
    menu: (key) => this.menu(key),
    time: () => this.game.time,
    blur: () => {
      if (this.page === 'play' && this.game.player.hp > 0) this.menu('pause');
    },
  });
  game = new Battle(createRpg(), 'standard');
  page: Page = 'title';
  private stack: Page[] = [];
  private pending: Progress | null = null;
  private mode: Difficulty = 'standard';
  private preview = true;
  private lastFrame = 0;
  private lastDraw = 0;
  private remaining = 0;
  private saveAt = 0;
  private marker = '';
  private notice = 0;
  private dirty = true;
  private savingError = false;
  constructor() {
    this.controls.attach(this.hud.root);
    this.view.mount(this.game, true);
    this.screens.root.addEventListener('input', this.setting);
    this.screens.root.addEventListener('change', this.chooseSave);
    window.addEventListener('keydown', this.key);
    window.addEventListener('pagehide', () => this.autosave());
    window.addEventListener('focus', () => {
      this.lastFrame = 0;
    });
    window.addEventListener('resize', () => {
      this.dirty = true;
    });
    document.addEventListener('visibilitychange', () => {
      this.audio.background(document.hidden);
      if (document.hidden) this.autosave();
      this.lastFrame = 0;
    });
    this.canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.autosave();
      this.toast('Graphics paused. Waiting for the browser to recover.', 10000);
    });
    this.canvas.addEventListener('webglcontextrestored', () => location.reload());
    this.show('title');
    this.view.draw(this.game, 0, true);
    element('loading').hidden = true;
    requestAnimationFrame(this.frame);
  }
  private toast(text: string, duration = 3300) {
    const box = element('toast');
    box.textContent = text;
    clearTimeout(this.notice);
    this.notice = window.setTimeout(() => (box.textContent = ''), duration);
  }
  private setting = (event: Event) => {
    const field = event.target;
    if (
      !(field instanceof HTMLInputElement || field instanceof HTMLSelectElement)
    )
      return;
    const key = field.dataset.key as keyof typeof this.options;
    if (!key || !Object.hasOwn(this.options, key)) return;
    const value =
      field instanceof HTMLSelectElement
        ? field.value
        : field.type === 'checkbox'
          ? field.checked
          : Number(field.value);
    Object.assign(this.options, { [key]: value });
    this.apply(key === 'quality' || key === 'shadows');
  };
  private apply(graphics = true) {
    if (graphics) {
      this.view.apply();
      this.dirty = true;
    }
    this.audio.configure();
    saveSettings(this.options);
  }
  private chooseSave = async (event: Event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.id !== 'choose-save')
      return;
    const file = input.files?.[0];
    if (!file) return;
    input.value = '';
    const result = await this.saves.load(file);
    if (this.page !== 'load') return;
    if (!result) {
      this.toast('This file is not a valid Ashen Realms save.');
      return;
    }
    this.pending = result;
    this.push('import');
  };
  private key = (ev: KeyboardEvent) => {
    if (
      this.page === 'play' ||
      this.page === 'book' ||
      ev.defaultPrevented ||
      ev.ctrlKey ||
      ev.altKey ||
      ev.metaKey
    )
      return;
    if (
      ev.code === 'Escape' ||
      (this.page === 'map' && ev.code === 'KeyM') ||
      (this.page === 'pause' && ev.code === 'KeyP')
    ) {
      ev.preventDefault();
      this.back();
    } else if (
      ev.code === 'Enter' &&
      !(document.activeElement instanceof HTMLButtonElement) &&
      !(document.activeElement instanceof HTMLSelectElement)
    ) {
      ev.preventDefault();
      this.navigation.accept();
    } else if (
      ev.code.startsWith('Arrow') &&
      !(document.activeElement instanceof HTMLSelectElement)
    ) {
      ev.preventDefault();
      const dx = ev.code === 'ArrowLeft' ? -1 : ev.code === 'ArrowRight' ? 1 : 0;
      const dy = ev.code === 'ArrowDown' ? 1 : ev.code === 'ArrowUp' ? -1 : 0;
      this.navigation.move(dx, dy);
    }
  };
  private activate() {
    const primary =
      this.screens.root.querySelector<HTMLButtonElement>('.primary');
    primary?.click();
  }
  private show(page: Page) {
    this.page = page;
    this.controls.reset();
    this.hud.root.hidden = page !== 'play';
    this.screens.show(
      page,
      this.game,
      this.saves.latest,
      this.mode,
      this.pending,
    );
    if (page === 'map')
      this.atlas.draw(
        this.game,
        this.screens.root,
        this.marker,
        this.view.camera.yaw,
      );
    this.dirty = true;
    this.lastFrame = 0;
    this.remaining = 0;
  }
  private push(next: Page) {
    this.stack.push(this.page);
    this.show(next);
  }
  private back() {
    if (
      this.page === 'play' ||
      this.page === 'book' ||
      this.page === 'lost' ||
      this.page === 'won' ||
      this.page === 'title'
    )
      return;
    this.show(this.stack.pop() ?? (this.preview ? 'title' : 'play'));
  }
  private book(tab: Book) {
    const last = this.page;
    this.show('book');
    openBook(
      element('book'),
      this.game.rpg,
      tab,
      () => {
        this.game.refresh();
        this.view.sync(this.game);
        this.show(last);
        this.save();
      },
      this.game.mode,
    );
  }
  private menu(key: MenuKey) {
    if (this.game.player.hp <= 0) return;
    if (key === 'gear' || key === 'skills' || key === 'journal') this.book(key);
    else {
      this.save();
      this.push(key);
    }
  }
  private save() {
    if (this.preview || this.game.player.hp <= 0) return;
    if (!this.saves.store(this.game.snapshot()) && !this.savingError) {
      this.savingError = true;
      this.toast(
        'Browser storage is unavailable. Export your save before closing.',
        6000,
      );
    }
    this.saveAt = this.game.time + 15;
  }
  private autosave() {
    if (this.page === 'play' || this.page === 'book' || this.page === 'pause')
      this.save();
  }
  private home() {
    this.stack = [];
    this.preview = true;
    this.game = new Battle(createRpg(), 'standard');
    this.view.mount(this.game, true);
    this.hud.reset();
    this.show('title');
  }
  private enter() {
    this.stack = [];
    this.marker = '';
    this.preview = false;
    this.view.mount(this.game);
    this.hud.reset();
    this.show(this.game.completed ? 'won' : 'play');
    this.save();
  }
  private dispatch(key: string) {
    void this.audio.start();
    if (key.startsWith('pin-')) {
      this.marker = key.slice(4);
      this.show('map');
      return;
    }
    if (key.startsWith('mode-')) {
      const choice = key.slice(5) as Difficulty;
      if (Object.hasOwn(modes, choice)) {
        this.mode = choice;
        this.show('setup');
        this.screens.root
          .querySelector<HTMLButtonElement>('[aria-pressed="true"]')
          ?.focus();
      }
      return;
    }
    switch (key) {
      case 'new':
        this.push('setup');
        break;
      case 'help':
      case 'options':
      case 'load':
      case 'honors':
      case 'stats':
      case 'map':
        this.push(key);
        break;
      case 'gear':
      case 'skills':
      case 'journal':
        this.menu(key);
        break;
      case 'pause':
        this.menu('pause');
        break;
      case 'back':
        this.back();
        break;
      case 'home':
        this.home();
        break;
      case 'leave':
        if (this.page === 'lost') this.game.respawn();
        this.save();
        this.home();
        break;
      case 'resume':
        this.stack = [];
        this.show('play');
        break;
      case 'start':
        if (this.saves.latest) {
          this.push('replace');
          break;
        }
        this.start();
        break;
      case 'fresh':
        this.start();
        break;
      case 'plus':
        this.push('confirm');
        break;
      case 'restart': {
        const old = this.game;
        this.game = new Battle(createRpg(old.rpg.save()), old.mode);
        this.game.cycle = old.cycle + 1;
        this.game.begin();
        this.enter();
        break;
      }
      case 'continue':
        if (this.saves.latest) this.restore(this.saves.latest);
        break;
      case 'respawn':
        this.game.respawn();
        this.enter();
        break;
      case 'export':
        this.saves.export();
        break;
      case 'pick':
        element('choose-save').click();
        break;
      case 'accept':
        if (this.pending) {
          this.restore(this.pending);
          this.pending = null;
        }
        break;
      case 'unpin':
        this.marker = '';
        this.show('map');
        break;
      case 'reset':
        Object.assign(this.options, defaults);
        this.apply();
        this.show('options');
        break;
      case 'mute':
        this.options.muted = !this.options.muted;
        this.apply(false);
        this.show('title');
        break;
      case 'full':
        void (
          document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()
        ).catch(() => this.toast('Full screen is unavailable here.'));
        break;
    }
  }
  private start() {
    this.game = new Battle(createRpg(), this.mode);
    this.enter();
  }
  private restore(save: Progress) {
    this.game = new Battle(createRpg(save.character), save.mode, save);
    this.enter();
  }
  private events() {
    for (const cue of this.game.cues.splice(0)) {
      switch (cue.type) {
        case 'spark':
          this.audio.impact(cue.effect);
          this.view.impact(cue);
          break;
        case 'sync':
          this.view.sync(this.game);
          break;
        case 'save':
          this.save();
          break;
        case 'lost':
          this.stack = [];
          this.show('lost');
          break;
        case 'won':
          this.stack = [];
          this.show('won');
          break;
        case 'next':
          if (this.game.advance()) {
            this.enter();
            this.hud.banner(
              this.game.chapter.title,
              this.game.chapter.entry,
              'Chapter ' + this.game.chapter.numeral,
            );
          }
          break;
        default:
          this.hud.event(cue);
      }
    }
  }
  private frame = (now: number) => {
    const real = this.lastFrame ? (now - this.lastFrame) / 1000 : 0;
    this.lastFrame = now;
    const dt = Math.min(0.12, real);
    this.navigation.poll(this.page !== 'play' && this.page !== 'book', now);
    if (this.page === 'play') {
      this.remaining += dt;
      while (this.remaining >= timestep && this.page === 'play') {
        this.remaining -= timestep;
        const intent = this.controls.intent(timestep);
        if (this.page !== 'play') break;
        this.game.tick(timestep, intent);
        this.events();
      }
      if (this.game.time >= this.saveAt && !this.game.danger) this.save();
    }
    if (
      (this.page === 'title' || this.page === 'play' || this.dirty) &&
      (this.dirty || this.view.ready())
    ) {
      const activeView = this.page === 'title' || this.page === 'play';
      const interval =
        this.dirty || !this.lastDraw ? 0 : (now - this.lastDraw) / 1000;
      const visualStep = activeView ? Math.min(0.18, interval) : 0;
      this.lastDraw = now;
      this.view.draw(this.game, visualStep, this.preview);
      if (this.page === 'play')
        this.hud.update(this.game, this.view.camera, visualStep, this.marker);
      if (activeView) this.view.sample(interval);
      this.dirty = false;
    }
    requestAnimationFrame(this.frame);
  };
}

function boot() {
  try {
    const app = new Application();
    if (__TEST__) Object.assign(window, { ashenTest: app });
  } catch (error) {
    console.error(error);
    const overlay = element('loading');
    overlay.hidden = false;
    overlay.querySelector('progress')?.remove();
    overlay.querySelector('span')!.textContent =
      'Unable to start. Use a browser with WebGL 2 and hardware acceleration enabled.';
  }
}
requestAnimationFrame(boot);
