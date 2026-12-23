import { equipment } from './catalog';
import { slots } from './schema';
import { placed } from './runes';
import {
  directions,
  focuses,
  outfitReport,
  suggestions,
  benchmark,
  type Focus,
} from './loadouts';
import {
  saves,
  presetKeys,
  sameOutfit,
  type Outfit,
  type Saved,
} from './outfit-save';
import {
  action,
  actions,
  art,
  blank,
  bonuses,
  button,
  caption,
  copy,
  div,
  explanation,
  panel,
  pill,
  row,
  state,
  text,
  title,
  type Session,
} from './widgets';

function equipmentRows(ctx: Session, outfit: Outfit) {
  const data = ctx.rpg.data;
  return slots.map((slot) => {
    const key = outfit[slot];
    const item = equipment(key);
    const rank = data.ranks[key] || 0;
    const name = item.name + (rank ? ' +' + rank : '');
    const stone = placed(data, key);
    const label = stone ? stone.name + ' ' + data.gems[stone.id] : 'Empty socket';
    const unchanged = key === data.worn[slot];
    const b = button(
      'inspect-' + key,
      'ar-option',
      () => ctx.visit('gear', key, 'all'),
      art(item, 'ar-small'),
      div('ar-main-label', text(name, 'ar-item'), text(label, 'ar-note')),
      unchanged ? pill('Worn') : null,
    );
    b.title = 'Inspect ' + name;
    return b;
  });
}

function scoreLabel(direction: Focus, score: number) {
  return Math.round(score * 10) / 10 + (direction === 'pursuit' ? '%' : '');
}
function changeMeter(direction: Focus, before: number, after: number) {
  const ratio = after / Math.max(before, after, 0.01);
  const previous = before / Math.max(before, after, 0.01);
  const currentFill = div('ar-eval-bar');
  const previewFill = div('ar-eval-bar ar-preview');
  currentFill.style.width = previous * 100 + '%';
  previewFill.style.width = ratio * 100 + '%';
  return div(
    'ar-eval',
    caption(directions[direction].metric),
    row('Equipped', scoreLabel(direction, before)),
    currentFill,
    row('Suggested', scoreLabel(direction, after), 'ar-positive'),
    previewFill,
  );
}

function quickPlanner(ctx: Session, active: string, total: number) {
  const options = focuses.map((key) => {
    const goal = directions[key];
    const b = button(
      'goal-' + key,
      'ar-option ar-goal',
      () => ctx.select(key),
      div(
        'ar-main-label',
        text(goal.name, 'ar-item'),
        text(goal.intent, 'ar-note'),
      ),
    );
    return state(b, active === key);
  });
  const saved = presetKeys.map((key) => {
    const preset = ctx.rpg.data.outfits[key];
    const label = preset ? equipment(preset.weapon).name : 'Empty';
    const b = button(
      'saved-' + key,
      'ar-option ar-goal',
      () => ctx.select(key),
      div('ar-main-label', text(saves[key], 'ar-item'), text(label, 'ar-note')),
    );
    return state(b, active === key);
  });
  return panel(
    'outfit',
    'ar-character ar-planner',
    title('Outfits'),
    action(
      'Back to inventory',
      () => ctx.visit('gear', undefined, 'all'),
      '',
      true,
    ),
    explanation('Suggestions', text(total + ' combinations checked', 'ar-note')),
    ...options,
    explanation('Saved outfits'),
    ...saved,
  );
}

function comparison(ctx: Session, outfit: Outfit) {
  const report = outfitReport(ctx.rpg.data, outfit);
  const preview = benchmark(report.after);
  return panel(
    'inspect',
    'ar-inspect',
    title('Preview'),
    Object.keys(report.deltas).length
      ? explanation('Change to attributes', bonuses(report.deltas, true))
      : text('No change to your attributes.', 'ar-note'),
    report.accord &&
      explanation(
        'Rune resonance',
        text(report.accord.name, 'ar-item'),
        bonuses(report.accord.bonus),
      ),
    ...report.active.map((record) =>
      explanation(record.name, bonuses(record.bonus)),
    ),
    explanation(
      'Combat estimates',
      div(
        'ar-rows',
        row('Opening hit', String(preview.opening)),
        row('Heavy hit', String(preview.heavy)),
        row('Average light chain', preview.average.toFixed(1)),
        row('Sunburst', String(preview.burst)),
        row('Sunburst cooldown', preview.cooldown.toFixed(2) + ' s'),
        row('Consecutive dodges', String(preview.dodge)),
      ),
      text(
        'Single hits exclude critical and stagger bonuses. The full chain includes critical chance. Dodges assume a full stamina bar with no recovery.',
        'ar-note',
      ),
    ),
  );
}

function saveAction(ctx: Session, key: Saved, occupied: boolean) {
  const name = occupied ? 'Replace with current outfit' : 'Save current outfit';
  const save = () => ctx.change(ctx.rpg.remember(key));
  const b = action(name, save, '', occupied);
  if (!occupied) return b;
  let confirming = false;
  const reset = () => {
    confirming = false;
    b.textContent = name;
    b.classList.remove('ar-overwrite');
  };
  b.addEventListener(
    'click',
    (event) => {
      if (confirming) return;
      event.stopImmediatePropagation();
      confirming = true;
      b.textContent = 'Confirm replacement';
      b.classList.add('ar-overwrite');
    },
    { capture: true },
  );
  b.addEventListener('blur', reset);
  return b;
}

function savedOutfit(ctx: Session, key: Saved) {
  const data = ctx.rpg.data;
  const worn = data.outfits[key];
  if (!worn) {
    return panel(
      'inventory',
      'ar-pack ar-outfit',
      title(saves[key]),
      blank(
        'Empty outfit',
        'Save your current weapon, armor and talisman here. Skills and runes remain independent.',
      ),
      ...equipmentRows(ctx, data.worn),
      actions(saveAction(ctx, key, false)),
    );
  }
  const already = sameOutfit(data.worn, worn);
  return panel(
    'inventory',
    'ar-pack ar-outfit',
    title(saves[key]),
    ...equipmentRows(ctx, worn),
    actions(
      action(
        'Equip outfit',
        () => ctx.change(ctx.rpg.changeOutfit(worn)),
        already ? 'Already equipped' : '',
      ),
      !already && saveAction(ctx, key, true),
    ),
    copy(
      'An outfit remembers the three items you wore. Runes and tempering remain attached to their items.',
    ),
  );
}

function proposed(ctx: Session, focus: Focus, outfit: Outfit) {
  const { data } = ctx.rpg;
  const { before, after } = outfitReport(data, outfit);
  const plan = directions[focus];
  const equipped = sameOutfit(outfit, data.worn);
  const swap = () => ctx.change(ctx.rpg.changeOutfit(outfit));
  return panel(
    'inventory',
    'ar-pack ar-outfit',
    title(plan.name),
    ...equipmentRows(ctx, outfit),
    actions(action('Equip outfit', swap, equipped ? 'Already equipped' : '')),
    changeMeter(focus, plan.score(before), plan.score(after)),
    copy(plan.note),
    text(
      'Only owned equipment is considered. Preview includes active skills, tempering, sets and rune bonuses.',
      'ar-note',
    ),
  );
}
export function renderOutfits(ctx: Session) {
  const data = ctx.rpg.data;
  const results = suggestions(data);
  const current = ctx.picked.gear;
  const saved = presetKeys.find((key) => key === current);
  const focus = focuses.find((key) => key === current) || 'strike';
  const choice = saved
    ? data.outfits[saved] || data.worn
    : results.best[focus].worn;
  return div(
    'ar-columns ar-gear-view',
    quickPlanner(ctx, saved || focus, results.considered),
    saved ? savedOutfit(ctx, saved) : proposed(ctx, focus, choice),
    comparison(ctx, choice),
  );
}
