export const selector = 'button:not(:disabled), summary';
type Direction = 'left' | 'right' | 'up' | 'down';

function controls(root: Element) {
  return Array.from(root.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => el.getClientRects().length > 0,
  );
}

function reveal(button: HTMLElement) {
  button.focus({ preventScroll: true });
  button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function currentControl(shell: HTMLElement) {
  const active = document.activeElement;
  return active instanceof HTMLElement &&
    active.matches(selector) &&
    shell.contains(active)
    ? active
    : null;
}

function panelOf(el: HTMLElement) {
  return el.closest('.ar-scroll, .ar-header');
}

function nextPanel(shell: HTMLElement, current: HTMLElement, direction: number) {
  const group = panelOf(current);
  const areas = Array.from(shell.querySelectorAll('.ar-header,.ar-scroll'));
  if (!group) return;
  const index = areas.indexOf(group);
  for (let offset = 1; offset < areas.length; offset++) {
    const next = (index + direction * offset + areas.length) % areas.length;
    const buttons = controls(areas[next]);
    if (buttons.length) {
      reveal(
        buttons.find((b) => b.getAttribute('aria-pressed') === 'true') ||
          buttons[0],
      );
      return;
    }
  }
}

function distanceScore(from: DOMRect, to: DOMRect, direction: Direction) {
  const dx = to.x + to.width / 2 - from.x - from.width / 2;
  const dy = to.y + to.height / 2 - from.y - from.height / 2;
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const along = sign * (horizontal ? dx : dy);
  if (along < 3) return Infinity;
  const across = Math.abs(horizontal ? dy : dx);
  return along + across * 2.5;
}

export function moveFocus(shell: HTMLElement, direction: Direction) {
  const current = currentControl(shell);
  if (!current) {
    const first = controls(shell);
    const initial =
      first.find(
        (button) =>
          button.classList.contains('ar-tile') ||
          button.classList.contains('ar-option'),
      ) || first[0];
    if (initial) reveal(initial);
    return;
  }
  const bounds = current.getBoundingClientRect();
  const horizontal = direction === 'left' || direction === 'right';
  const section = panelOf(current);
  const candidates = controls(shell);
  let winner: HTMLElement | undefined;
  let best = Infinity;
  for (const button of candidates) {
    if (current === button) continue;
    const area = panelOf(button);
    const rect = button.getBoundingClientRect();
    if (section !== area && area) {
      const viewport = area.getBoundingClientRect();
      if (rect.bottom <= viewport.top || rect.top >= viewport.bottom) continue;
    }
    const distance = distanceScore(bounds, rect, direction);
    if (distance < best) {
      winner = button;
      best = distance;
    }
  }
  if (winner) reveal(winner);
  else if (horizontal) nextPanel(shell, current, direction === 'left' ? -1 : 1);
}

function standardPad() {
  try {
    return navigator.getGamepads?.().find((p) => p?.mapping === 'standard');
  } catch {
    return null;
  }
}
export function watchController(
  shell: HTMLElement,
  signal: AbortSignal,
  previous: () => void,
  next: () => void,
  quit: () => void,
) {
  let keys: boolean[] = [];
  let identity: string | undefined;
  let closePending = false;
  let lastTime = 0;
  let frame = 0;
  const poll = (time: number) => {
    if (signal.aborted || !shell.isConnected) return;
    frame = requestAnimationFrame(poll);
    const pad = standardPad();
    const elapsed = time - lastTime;
    lastTime = time;
    if (!pad || !document.hasFocus()) {
      identity = undefined;
      closePending = false;
      return;
    }
    const pressed = pad.buttons.map((button) => button.pressed);
    if (identity !== pad.id) {
      identity = pad.id;
      keys = pressed;
      return;
    }
    const tapped = (n: number) => !!pressed[n] && !keys[n];
    const active = currentControl(shell);
    if (tapped(1) || tapped(8)) closePending = true;
    // Close on release so the same controller press cannot trigger a roll in combat.
    if (closePending && !pressed[1] && !pressed[8]) {
      quit();
      return;
    }
    if (tapped(4)) previous();
    if (tapped(5)) next();
    if (tapped(12)) moveFocus(shell, 'up');
    if (tapped(13)) moveFocus(shell, 'down');
    if (tapped(14)) moveFocus(shell, 'left');
    if (tapped(15)) moveFocus(shell, 'right');
    if (tapped(0)) {
      if (active) active.click();
      else moveFocus(shell, 'down');
    }
    if (tapped(2) && active) nextPanel(shell, active, 1);
    const scroll = pad.axes[3] || 0;
    if (Math.abs(scroll) > 0.2) {
      const target = shell.querySelector<HTMLElement>('[data-zone="inspect"]');
      if (target) target.scrollTop += scroll * Math.min(elapsed, 50) * 0.65;
    }
    keys = pressed;
  };
  frame = requestAnimationFrame(poll);
  signal.addEventListener('abort', () => cancelAnimationFrame(frame), {
    once: true,
  });
}
