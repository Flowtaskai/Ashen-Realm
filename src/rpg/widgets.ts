import type { Difficulty } from '../game/chapters';
import type { Book } from '../contracts';
import { Adventure, describeGrant } from './adventure';
import { icon, type Picture } from './art';
import { currency, balance, costs } from './forge';
import type { Art, Bonus, BonusKey, Change, Cost, Grant } from './schema';
import { display, statKeys, statNames } from './state';

export interface Session {
  rpg: Adventure;
  mode: Difficulty;
  tab: Book;
  picked: Partial<Record<Book, string>>;
  filters: Partial<Record<Book, string>>;
  select: (key: string) => void;
  filter: (group: string) => void;
  visit: (tab: Book, key?: string, filter?: string) => void;
  change: (result: Change) => void;
}
type Content = HTMLElement | string | undefined | null | false;
type Attributes = keyof HTMLElementTagNameMap;

export function node<K extends Attributes>(
  tag: K,
  cls: string,
  ...parts: Content[]
) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  for (const part of parts) if (part) el.append(part);
  return el;
}
export function div(cls: string, ...parts: Content[]) {
  return node('div', cls, ...parts);
}
export function text(value: string, cls = '') {
  return node('span', cls, value);
}
export function caption(value: string) {
  return text(value, 'ar-caption');
}
export function heading(value: string) {
  return node('h3', 'ar-heading', value);
}
export function copy(value: string) {
  return node('p', 'ar-copy', value);
}
export function counter(value: number) {
  return text(String(value), 'ar-count');
}
export function scrollable(key: string, cls: string, ...parts: Content[]) {
  const wrap = div('ar-scroll ' + cls, ...parts);
  wrap.dataset.zone = key;
  return wrap;
}
export function button(
  id: string,
  cls: string,
  action: () => void,
  ...parts: Content[]
) {
  const b = node('button', cls, ...parts);
  b.type = 'button';
  b.dataset.key = id;
  b.addEventListener('click', action);
  return b;
}
export function action(
  name: string,
  cb: () => void,
  reason = '',
  secondary = false,
) {
  const b = button(
    name,
    secondary ? 'ar-secondary' : 'ar-primary',
    cb,
    reason || name,
  );
  if (reason) {
    b.disabled = true;
    b.title = reason;
  }
  return b;
}
export function state(button: HTMLButtonElement, active: boolean) {
  button.setAttribute('aria-pressed', String(active));
  button.classList.toggle('is-active', active);
  return button;
}
export function title(value: string, extra?: Content) {
  return div('ar-title', heading(value), extra);
}
export function row(label: string, value: string, style = '') {
  return div('ar-row', text(label), text(value, style));
}
export function illustration(picture: Picture, color: string, cls = '') {
  const frame = div('ar-picture ' + cls);
  // Only trusted, locally drawn SVG paths are inserted here.
  frame.innerHTML = icon(picture);
  frame.style.color = color;
  return frame;
}
export function art(item: Art, cls = '') {
  return illustration(item.picture, item.color, cls);
}
export function progress(n: number, max: number, name: string) {
  const inner = div('ar-fill');
  const meter = div('ar-meter', inner);
  meter.setAttribute('role', 'progressbar');
  meter.setAttribute('aria-label', name);
  meter.setAttribute('aria-valuenow', String(n));
  meter.setAttribute('aria-valuemin', '0');
  meter.setAttribute('aria-valuemax', String(max));
  inner.style.width = Math.max(0, Math.min(100, (n / max) * 100)) + '%';
  return meter;
}
export function pill(label: string) {
  return text(label, 'ar-pill');
}
export function filters(
  ctx: Session,
  groups: Record<string, string>,
  active: string,
) {
  const block = div('ar-filters');
  for (const [id, label] of Object.entries(groups)) {
    const chip = button('filter-' + id, 'ar-filter', () => ctx.filter(id), label);
    block.append(state(chip, id === active));
  }
  return block;
}
export function signStyle(key: BonusKey, value: number) {
  return (key === 'cooldown' ? value < 0 : value > 0)
    ? 'ar-positive'
    : 'ar-negative';
}
export function bonuses(values: Bonus, deltas = false) {
  const list = div('ar-rows');
  for (const key of statKeys) {
    const value = values[key];
    if (!value) continue;
    const cls = deltas ? signStyle(key, value) : 'ar-bright';
    list.append(row(statNames[key], display(key, value, true), cls));
  }
  return list;
}
export function actions(...parts: Content[]) {
  return div('ar-actions', ...parts);
}
export function panel(key: string, cls: string, ...parts: Content[]) {
  return scrollable(key, 'ar-panel ' + cls, ...parts);
}
export function detail(item: Art, label: string, tag?: string) {
  return div(
    'ar-detail-head',
    art(item, 'ar-large'),
    div('ar-item-name', caption(label), heading(item.name), tag && pill(tag)),
  );
}
export function costRows(ctx: Session, cost: Cost) {
  const d = div('ar-rows');
  for (const [id, n] of costs(cost)) {
    const have = balance(ctx.rpg.data, id);
    d.append(
      row(
        currency(id),
        have + ' / ' + n,
        have < n ? 'ar-negative' : 'ar-positive',
      ),
    );
  }
  return d;
}
export function rewards(prize: Grant) {
  return div('ar-rewards', ...describeGrant(prize).map(pill));
}
export function option(
  ctx: Session,
  id: string,
  active: boolean,
  item: Art,
  subtitle: string,
  after?: Content,
) {
  const b = button(
    'pick-' + id,
    'ar-option',
    () => ctx.select(id),
    art(item, 'ar-small'),
    div('ar-main-label', text(item.name, 'ar-item'), text(subtitle, 'ar-note')),
    after,
  );
  return state(b, active);
}

export function blank(title: string, description: string, extra?: Content) {
  return div('ar-blank', heading(title), copy(description), extra);
}
export function explanation(name: string, ...content: Content[]) {
  return div('ar-section', caption(name), ...content);
}
