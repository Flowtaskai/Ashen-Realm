import { renderRunes } from './rune-view';
import { equipment, resources } from './catalog';
import { blocked, plans, type Plan } from './forge';
import { setInfo } from './gear-view';
import { materials, qualities } from './schema';
import { itemBonus, maxRank, tryOn } from './state';
import {
  action,
  actions,
  art,
  blank,
  bonuses,
  copy,
  costRows,
  detail,
  div,
  explanation,
  filters,
  option,
  panel,
  pill,
  rewards,
  text,
  title,
  type Session,
} from './widgets';

const sections = {
  supplies: 'Supplies',
  gear: 'Equipment',
  temper: 'Tempering',
  runes: 'Runes',
};
function materialsPanel(ctx: Session) {
  const { data } = ctx.rpg;
  const stock = materials.map((key) => {
    const item = resources[key];
    return div(
      'ar-resource',
      art(item, 'ar-small'),
      text(item.name),
      text(String(data.stock[key]), 'ar-value'),
    );
  });
  return panel(
    'materials',
    'ar-materials',
    title('Materials'),
    ...stock,
    explanation(
      'Field notes',
      copy(
        'Gather iron and bloodleaf in each realm. Read inscriptions or open reliquaries for shards. Oathbreakers and guardians carry embers.',
      ),
    ),
    action('View inventory', () => ctx.visit('gear'), '', true),
  );
}
function tierLabel(ctx: Session, plan: Plan) {
  const { data } = ctx.rpg;
  if (!plan.gearId) return 'Craft';
  const item = equipment(plan.gearId);
  const rank = data.ranks[item.id] || 0;
  if (plan.category === 'temper') {
    if (rank >= maxRank) return 'Fully tempered';
    return 'Temper to +' + (rank + 1);
  }
  return qualities[item.grade] + ' ' + item.slot;
}
function planDescription(ctx: Session, plan: Plan) {
  const { data } = ctx.rpg;
  const item = plan.gearId ? equipment(plan.gearId) : undefined;
  const upgrade = plan.category === 'temper';
  const finished = !!item && upgrade && data.ranks[item.id] >= maxRank;
  const owned = !!item && data.owned.includes(item.id);
  const equipped = !!item && data.worn[item.slot] === item.id;
  const rank = item ? data.ranks[item.id] || 0 : 0;
  const reason = blocked(data, plan);
  const submit = () => ctx.change(ctx.rpg.craft(plan.id));
  const view = item && (() => ctx.visit('gear', item.id, 'all'));
  return panel(
    'inspect',
    'ar-inspect' + (item ? ' grade-' + item.grade : ''),
    detail(plan, tierLabel(ctx, plan), equipped ? 'Equipped' : ''),
    item ? bonuses(itemBonus(item, rank)) : rewards(plan.grant),
    item &&
      upgrade &&
      !finished &&
      explanation('Next improvement', bonuses(item.upgrade, true)),
    item &&
      !upgrade &&
      !owned &&
      explanation('If equipped', bonuses(tryOn(data, item).deltas, true)),
    !finished &&
      (!owned || upgrade) &&
      explanation('Available / required', costRows(ctx, plan.cost)),
    actions(
      action(upgrade ? 'Temper' : 'Craft', submit, reason),
      owned && view && action('Inspect item', view, '', true),
    ),
    item && setInfo(ctx, item),
    copy(plan.detail),
  );
}
export function renderForge(ctx: Session) {
  const category = ctx.filters.forge || 'supplies';
  if (category === 'runes') return renderRunes(ctx, sections);
  const data = ctx.rpg.data;
  const filtered = plans(data).filter((plan) => plan.category === category);
  const selected =
    filtered.find((plan) => plan.id === ctx.picked.forge) || filtered[0];
  const rows = filtered.map((plan) => {
    const reason = blocked(data, plan);
    const label = reason || tierLabel(ctx, plan);
    const b = option(
      ctx,
      plan.id,
      plan === selected,
      plan,
      label,
      !reason && pill('Ready'),
    );
    if (reason) b.classList.add('is-muted');
    return b;
  });
  const planPanel = panel(
    'plans',
    'ar-plans',
    title('Forge'),
    filters(ctx, sections, category),
    div('ar-options', ...rows),
  );
  return div(
    'ar-columns ar-forge-view',
    materialsPanel(ctx),
    planPanel,
    selected
      ? planDescription(ctx, selected)
      : blank('No plans', 'Visit a new realm to unlock plans.'),
  );
}
