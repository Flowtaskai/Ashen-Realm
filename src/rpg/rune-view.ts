import { equipment } from './catalog';
import { calculate, statKeys } from './state';
import { slots, type Equipment, type Bonus, type Progress } from './schema';
import {
  accords,
  activeAccord,
  cutBlock,
  holder,
  maxRuneRank,
  nextCut,
  placed,
  runePower,
  runes,
  socketsAfter,
  type Rune,
} from './runes';
import {
  action,
  actions,
  art,
  bonuses,
  button,
  caption,
  copy,
  costRows,
  div,
  explanation,
  filters,
  heading,
  panel,
  pill,
  state,
  text,
  title,
  type Session,
} from './widgets';

function sigil(item: Rune, size = '') {
  const frame = div('ar-crystal ' + size);
  frame.style.setProperty('--gem', accords[item.stone].color);
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  svg.setAttribute('aria-hidden', 'true');
  function path(d: string, style: string) {
    const part = document.createElementNS(ns, 'path');
    part.setAttribute('d', d);
    part.setAttribute('class', style);
    svg.append(part);
  }
  path('M32 2L56 18V46L32 62L8 46V18Z', 'ar-facet');
  path('M32 8L50 21V43L32 56L14 43V21Z', 'ar-cut');
  path(
    'M32 2V8M56 18L50 21M56 46L50 43M32 62V56M8 46L14 43M8 18L14 21',
    'ar-join',
  );
  path(item.glyph, 'ar-mark');
  frame.append(svg);
  return frame;
}
export function equippedStone(data: Progress, id: string) {
  const item = placed(data, id);
  if (!item) return;
  const mark = div('ar-socket-marker');
  mark.style.color = accords[item.stone].color;
  mark.title = item.name;
  return mark;
}
export function socketInfo(ctx: Session, gear: Equipment) {
  const { data } = ctx.rpg;
  const rune = placed(data, gear.id);
  const rank = rune ? data.gems[rune.id] : 0;
  const focus = rune || runes[0];
  const show = () => ctx.visit('forge', gear.id + ':' + focus.id, 'runes');
  const b = button(
    'socket-' + gear.id,
    'ar-slot-link',
    show,
    rune ? sigil(rune, 'ar-mini') : div('ar-empty-stone'),
    div(
      'ar-main-label',
      text(rune ? rune.name + ' ' + rank : 'Empty socket', 'ar-item'),
      text(rune ? 'Manage rune' : 'Cut or set a rune', 'ar-note'),
    ),
    text('Runes', 'ar-caption'),
  );
  return div('ar-socket', b, rune && bonuses(runePower(rune, gear.slot, rank)));
}

function destinations(ctx: Session, target: Equipment, item: Rune) {
  const data = ctx.rpg.data;
  const buttons = slots.map((slot) => {
    const equipped = equipment(data.worn[slot]);
    const rune = placed(data, equipped.id);
    const b = button(
      'target-' + slot,
      'ar-option',
      () => ctx.select(equipped.id + ':' + item.id),
      art(equipped, 'ar-small'),
      div(
        'ar-main-label',
        text(equipped.name, 'ar-item'),
        text(
          rune ? rune.name + ' ' + data.gems[rune.id] : 'Empty socket',
          'ar-note',
        ),
      ),
      rune && sigil(rune, 'ar-mini'),
    );
    return state(b, equipped === target);
  });
  const banked = data.worn[target.slot] !== target.id;
  const accord = activeAccord(data);
  return panel(
    'materials',
    'ar-materials ar-rune-targets',
    title('Socket target'),
    ...buttons,
    banked &&
      div(
        'ar-target-preview',
        caption('In your pack'),
        text(target.name, 'ar-item'),
      ),
    accord &&
      explanation(
        'Active resonance',
        text(accord.name, 'ar-item'),
        bonuses(accord.bonus),
      ),
    explanation(
      'Resonance',
      copy(
        'Match two rune colors across your equipped items, or wear one of each for Concord.',
      ),
    ),
    action('Inspect target', () => ctx.visit('gear', target.id, 'all'), '', true),
  );
}
function stones(
  ctx: Session,
  sections: Record<string, string>,
  target: Equipment,
  item: Rune,
) {
  const data = ctx.rpg.data;
  const list = runes.map((entry) => {
    const n = data.gems[entry.id] || 0;
    const badge = holder(data, entry);
    const label = badge ? badge.name : n ? 'In pack' : 'Uncut';
    const key = target.id + ':' + entry.id;
    const b = button(
      'gem-' + entry.id,
      'ar-stone',
      () => ctx.select(key),
      sigil(entry),
      text(entry.name, 'ar-item'),
      text(label, 'ar-note'),
      n > 0 && text('Rank ' + n, 'ar-gem-rank'),
    );
    return state(b, item === entry);
  });
  const accord = accords[item.stone];
  return panel(
    'plans',
    'ar-plans',
    title('Forge'),
    filters(ctx, sections, 'runes'),
    div('ar-stone-grid', ...list),
    explanation(accord.name, copy(accord.description), bonuses(accord.bonus)),
  );
}

function changedStats(before: Progress, after: Progress) {
  const previous = calculate(before);
  const next = calculate(after);
  const deltas: Bonus = {};
  for (const key of statKeys) {
    const delta = Number((next[key] - previous[key]).toFixed(4));
    if (delta) deltas[key] = delta;
  }
  return deltas;
}
function prediction(ctx: Session, item: Rune, target: Equipment) {
  const data = ctx.rpg.data;
  const after = {
    ...data,
    sockets: socketsAfter(data, item, target.id),
    gems: { ...data.gems, [item.id]: data.gems[item.id] || 1 },
  };
  const deltas = changedStats(data, after);
  const accord = activeAccord(data);
  const next = activeAccord(after);
  const changed = accord !== next;
  return explanation(
    'Change to equipped stats',
    Object.keys(deltas).length
      ? bonuses(deltas, true)
      : text('No change', 'ar-note'),
    changed && next && text('Activate ' + next.name, 'ar-positive'),
    changed && accord && text('Lose ' + accord.name, 'ar-negative'),
  );
}
function runeDetail(ctx: Session, item: Rune, target: Equipment) {
  const { data } = ctx.rpg;
  const rank = data.gems[item.id] || 0;
  const occupant = placed(data, target.id);
  const prior = holder(data, item);
  const remove = occupant === item;
  const actionName = remove ? 'Remove rune' : prior ? 'Move here' : 'Set rune';
  const blocked = cutBlock(data, item);
  const cut = () => ctx.change(ctx.rpg.cut(item.id));
  const set = () => ctx.change(ctx.rpg.socket(item.id, target.id));
  const cutName = rank ? 'Improve to ' + (rank + 1) : 'Cut rune';
  return panel(
    'inspect',
    'ar-inspect ar-rune-detail',
    div(
      'ar-detail-head',
      sigil(item, 'ar-major'),
      div(
        'ar-item-name',
        caption(item.stone),
        heading(item.name),
        pill(rank ? 'Rank ' + rank : 'Uncut'),
      ),
    ),
    explanation(
      'Effect on ' + target.name,
      bonuses(runePower(item, target.slot, rank || 1), true),
      !remove &&
        occupant &&
        text(occupant.name + ' will return to the pack.', 'ar-note'),
      !remove && prior && text('Move from ' + prior.name + '.', 'ar-note'),
    ),
    rank > 0 && actions(action(actionName, set)),
    prediction(ctx, item, target),
    rank < maxRuneRank &&
      explanation(
        rank ? 'Improve this rune' : 'Cut this rune',
        rank > 0 && bonuses(runePower(item, target.slot, rank + 1)),
        costRows(ctx, nextCut(data, item)),
        actions(action(cutName, cut, blocked, rank > 0)),
      ),
    copy(item.inscription),
    text(item.maker, 'ar-note'),
  );
}

export function renderRunes(ctx: Session, sections: Record<string, string>) {
  const data = ctx.rpg.data;
  const [id, key] = (ctx.picked.forge || '').split(':');
  const target = equipment(data.owned.includes(id) ? id : data.worn.weapon);
  const rune =
    runes.find((entry) => entry.id === key) ||
    placed(data, target.id) ||
    runes[0];
  return div(
    'ar-columns ar-forge-view',
    destinations(ctx, target, rune),
    stones(ctx, sections, target, rune),
    runeDetail(ctx, rune, target),
  );
}
