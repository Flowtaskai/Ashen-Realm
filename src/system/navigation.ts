import { clamp } from '../game/math';

interface Bindings {
  onBack: () => void;
  activate: () => void;
}
function candidates(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not(:disabled),input:not([hidden]),select,[tabindex="0"]',
    ),
  ).filter((e) => e.getClientRects().length);
}
function center(node: HTMLElement) {
  const box = node.getBoundingClientRect();
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}
export class Navigation {
  private previous: boolean[] = [];
  private repeat = 0;
  private axis = 0;
  constructor(
    private root: HTMLElement,
    private bindings: Bindings,
  ) {}
  private focus(target: HTMLElement) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'nearest' });
  }
  move(dx: number, dy: number) {
    const all = candidates(this.root);
    if (!all.length) return;
    const current = document.activeElement as HTMLElement;
    if (!all.includes(current)) {
      this.focus(this.root.querySelector<HTMLElement>('.primary') ?? all[0]);
      return;
    }
    if (dx && current instanceof HTMLInputElement && current.type === 'range') {
      current.value = String(
        clamp(+current.value + dx * +current.step, +current.min, +current.max),
      );
      current.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    if (dx && current instanceof HTMLSelectElement) {
      current.selectedIndex = clamp(
        current.selectedIndex + dx,
        0,
        current.length - 1,
      );
      current.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const origin = center(current);
    let best = Infinity;
    let pick: HTMLElement | undefined;
    for (const next of all) {
      if (next === current) continue;
      const point = center(next);
      const x = point.x - origin.x;
      const y = point.y - origin.y;
      const along = x * dx + y * dy;
      if (along < 4) continue;
      const side = Math.abs(dx * y - dy * x);
      const cost = along + side * 1.6 + (side > along ? 40 : 0);
      if (cost < best) {
        best = cost;
        pick = next;
      }
    }
    if (pick) this.focus(pick);
  }
  accept() {
    const active = document.activeElement;
    if (active instanceof HTMLElement && this.root.contains(active))
      active.click();
    else if (active instanceof SVGElement && this.root.contains(active))
      active.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    else this.bindings.activate();
  }
  poll(enabled: boolean, now: number) {
    const pad = navigator.getGamepads?.().find((p) => p?.mapping === 'standard');
    if (!pad) {
      this.previous = [];
      return;
    }
    const held = (n: number) => !!pad.buttons[n]?.pressed;
    const press = (n: number) => held(n) && !this.previous[n];
    if (enabled) {
      const x = pad.axes[0] || 0,
        y = pad.axes[1] || 0;
      const sign =
        held(12) || y < -0.52
          ? -1
          : held(13) || y > 0.52
            ? 1
            : held(14) || x < -0.52
              ? -2
              : held(15) || x > 0.52
                ? 2
                : 0;
      if (sign && (this.axis !== sign || now > this.repeat)) {
        this.move(
          Math.abs(sign) === 2 ? Math.sign(sign) : 0,
          Math.abs(sign) === 1 ? sign : 0,
        );
        this.repeat = now + (this.axis === sign ? 160 : 340);
      }
      this.axis = sign;
      if (press(1) || press(9)) this.bindings.onBack();
      else if (press(0)) this.accept();
    }
    this.previous = pad.buttons.map((b) => b.pressed);
  }
}
