import { blank, type Command, type Intent } from '../game/model';
import type { Preferences } from './storage';
import type { FollowCamera } from '../view/camera';
import { clamp } from '../game/math';

const commands: Record<string, Command> = {
  Space: 'dodge',
  KeyQ: 'cast',
  KeyR: 'potion',
  KeyJ: 'attack',
  KeyK: 'heavy',
  KeyE: 'interact',
  KeyF: 'focus',
};
export type MenuKey = 'gear' | 'skills' | 'journal' | 'pause' | 'map' | 'help';
const menus: Record<string, MenuKey> = {
  Escape: 'pause',
  KeyP: 'pause',
  KeyI: 'gear',
  KeyU: 'skills',
  KeyO: 'journal',
  KeyM: 'map',
  KeyH: 'help',
};
export interface InputHooks {
  active: () => boolean;
  menu: (key: MenuKey) => void;
  time: () => number;
  blur: () => void;
}
export class Controls {
  private held = new Set<string>();
  private pressed = new Set<Command>();
  private buttons = new Set<string>();
  private axis = { x: 0, y: 0 };
  private drag?: { x: number; y: number; id: number };
  private stickId?: number;
  private padKeys: boolean[] = [];
  private gamepad = false;
  constructor(
    private canvas: HTMLCanvasElement,
    private camera: FollowCamera,
    private config: Preferences,
    private hooks: InputHooks,
  ) {
    window.addEventListener('blur', () => {
      this.reset();
      this.hooks.blur();
    });
    window.addEventListener('keydown', this.down);
    window.addEventListener('keyup', (ev) => this.held.delete(ev.code));
    canvas.addEventListener('pointerdown', this.mouseDown);
    canvas.addEventListener('pointermove', this.mouseMove);
    window.addEventListener('pointerup', this.release);
    window.addEventListener('pointercancel', this.release);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.hooks.active()) return;
        e.preventDefault();
        this.camera.zoom = clamp(this.camera.zoom + e.deltaY * 0.004, 3.1, 7.2);
      },
      { passive: false },
    );
  }
  private down = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !this.hooks.active()) return;
    if (e.code in menus) {
      e.preventDefault();
      if (!e.repeat) this.hooks.menu(menus[e.code]);
      return;
    }
    if (e.code.startsWith('Arrow') || e.code in commands || e.code === 'Tab')
      e.preventDefault();
    this.held.add(e.code);
    if (!e.repeat && commands[e.code]) this.pressed.add(commands[e.code]);
  };
  private mouseDown = (e: PointerEvent) => {
    if (!this.hooks.active()) return;
    this.canvas.setPointerCapture(e.pointerId);
    if (
      e.pointerType === 'touch' ||
      e.button === 1 ||
      (e.shiftKey && e.button === 0)
    ) {
      this.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    } else if (e.button === 0) {
      this.pressed.add('attack');
      this.held.add('mouse');
    } else if (e.button === 2) this.held.add('right');
  };
  private turn(dx: number, dy: number) {
    this.camera.rotate(
      dx * this.config.sensitivity,
      dy * this.config.sensitivity * (this.config.invert ? -1 : 1),
      this.hooks.time(),
    );
  }
  private mouseMove = (e: PointerEvent) => {
    if (!this.hooks.active()) return;
    if (this.drag && e.pointerId === this.drag.id) {
      this.turn(e.clientX - this.drag.x, e.clientY - this.drag.y);
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    } else if (e.pointerType === 'mouse' && e.buttons & 2)
      this.turn(e.movementX, e.movementY);
  };
  private release = (e: PointerEvent) => {
    if (e.pointerId === this.drag?.id) this.drag = undefined;
    if (e.pointerType === 'mouse') {
      this.held.delete('right');
      this.held.delete('mouse');
    }
  };
  attach(root: HTMLElement) {
    for (const key of root.querySelectorAll<HTMLButtonElement>(
      '[data-control]',
    )) {
      const name = key.dataset.control!;
      const stop = () => this.buttons.delete(name);
      key.addEventListener('pointerdown', (e) => {
        if (!this.hooks.active()) return;
        e.preventDefault();
        key.setPointerCapture(e.pointerId);
        this.buttons.add(name);
        if (name !== 'guard' && name !== 'sprint')
          this.pressed.add(name as Command);
      });
      key.addEventListener('pointerup', stop);
      key.addEventListener('pointercancel', stop);
      key.addEventListener('lostpointercapture', stop);
      key.addEventListener('click', (e) => {
        if (
          e.detail === 0 &&
          this.hooks.active() &&
          name !== 'guard' &&
          name !== 'sprint'
        )
          this.pressed.add(name as Command);
      });
    }
    const stick = root.querySelector<HTMLElement>('.joystick')!;
    const knob = stick.querySelector('span')!;
    const move = (e: PointerEvent) => {
      if (this.stickId !== e.pointerId) return;
      const box = stick.getBoundingClientRect();
      const x = e.clientX - box.left - box.width / 2;
      const y = e.clientY - box.top - box.height / 2;
      const r = box.width * 0.35;
      const scale = Math.max(r, Math.hypot(x, y));
      this.axis = { x: x / scale, y: -y / scale };
      knob.style.transform =
        'translate(' + (x * r) / scale + 'px,' + (y * r) / scale + 'px)';
    };
    const release = (e: PointerEvent) => {
      if (this.stickId !== e.pointerId) return;
      this.axis = { x: 0, y: 0 };
      this.stickId = undefined;
      knob.style.transform = '';
    };
    stick.addEventListener('pointerdown', (ev) => {
      stick.setPointerCapture(ev.pointerId);
      this.stickId = ev.pointerId;
      move(ev);
    });
    stick.addEventListener('pointermove', move);
    stick.addEventListener('pointerup', release);
    stick.addEventListener('pointercancel', release);
    stick.addEventListener('lostpointercapture', release);
  }
  reset() {
    this.held.clear();
    this.pressed.clear();
    this.buttons.clear();
    this.axis = { x: 0, y: 0 };
    this.drag = undefined;
    this.stickId = undefined;
  }
  private pad(intent: Intent, dt: number) {
    const pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard');
    if (!pad) {
      if (this.gamepad) this.padKeys = [];
      this.gamepad = false;
      return;
    }
    this.gamepad = true;
    const axis = (i: number) => {
      const v = pad.axes[i] ?? 0;
      return Math.abs(v) < 0.16
        ? 0
        : ((Math.abs(v) - 0.16) / 0.84) * Math.sign(v);
    };
    const held = (i: number) => !!pad.buttons[i]?.pressed;
    const tapped = (i: number) => held(i) && !this.padKeys[i];
    intent.side += axis(0);
    intent.forward -= axis(1);
    this.turn(axis(2) * dt * 510, axis(3) * dt * 420);
    intent.guard ||= held(6) || held(4);
    intent.sprint ||= held(10);
    intent.light ||= held(7) || held(2);
    if (tapped(7) || tapped(2)) this.pressed.add('attack');
    if (tapped(0)) this.pressed.add('interact');
    if (tapped(1)) this.pressed.add('dodge');
    if (tapped(3)) this.pressed.add('heavy');
    if (tapped(5)) this.pressed.add('cast');
    if (tapped(12)) this.pressed.add('potion');
    if (tapped(11)) this.pressed.add('focus');
    if (tapped(9)) this.hooks.menu('pause');
    if (tapped(8)) this.hooks.menu('gear');
    this.padKeys = pad.buttons.map((b) => b.pressed);
  }
  intent(dt: number) {
    const intent = blank();
    const on = (key: string) => Number(this.held.has(key));
    const turn = on('ArrowRight') - on('ArrowLeft');
    const tilt = on('ArrowDown') - on('ArrowUp');
    if (turn || tilt) this.turn(turn * dt * 460, tilt * dt * 350);
    intent.side = on('KeyD') - on('KeyA') + this.axis.x;
    intent.forward = on('KeyW') - on('KeyS') + this.axis.y;
    intent.guard = !!(on('right') || on('KeyL') || this.buttons.has('guard'));
    intent.sprint = !!(
      on('ShiftLeft') ||
      on('ShiftRight') ||
      this.buttons.has('sprint')
    );
    intent.light = !!(on('mouse') || on('KeyJ') || this.buttons.has('attack'));
    this.pad(intent, dt);
    intent.view = this.camera.yaw;
    intent.press = this.pressed;
    this.pressed = new Set();
    return intent;
  }
}
