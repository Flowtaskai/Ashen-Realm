import type { Path, Talent } from './schema';
import { combine } from './state';
import { disciplines, missingSkill, pathSpend, talents } from './talents';
import {
  action,
  actions,
  art,
  bonuses,
  button,
  copy,
  detail,
  div,
  explanation,
  heading,
  panel,
  pill,
  scrollable,
  state,
  text,
  title,
  type Session,
} from './widgets';

function rankLabel(t: Talent, rank: number) {
  return 'Rank ' + rank + ' / ' + t.cap;
}
function sigil(ctx: Session, t: Talent, selected: Talent) {
  const { data } = ctx.rpg;
  const rank = data.talents[t.id] || 0;
  const style = rank
    ? ' is-invested'
    : missingSkill(t, data.talents)
      ? ' is-locked'
      : '';
  const node = button(
    'skill-' + t.id,
    'ar-skill' + style,
    () => ctx.select(t.id),
    div('ar-gem', art(t)),
    text(t.name, 'ar-skill-name'),
    div(
      'ar-ranks',
      ...Array.from({ length: t.cap }, (_, i) =>
        div('ar-pip' + (i < rank ? ' is-full' : '')),
      ),
    ),
  );
  node.setAttribute('aria-label', t.name + ', ' + rankLabel(t, rank));
  node.title = t.name + '   ' + rankLabel(t, rank);
  node.dataset.depth = String(t.depth);
  return state(node, selected === t);
}
function pathView(ctx: Session, path: Path, selected: Talent) {
  const discipline = disciplines.find((d) => d.id === path)!;
  const skills = talents.filter((t) => t.path === path);
  const spent = pathSpend(ctx.rpg.data.talents, path);
  const stem = skills.find((t) => t.depth === 0)!;
  const branches = skills.filter((t) => t.depth === 1);
  const fork = branches.map((t) => {
    const child = skills.find((candidate) => candidate.requires === t.id)!;
    return div('ar-branch', sigil(ctx, t, selected), sigil(ctx, child, selected));
  });
  return div(
    'ar-tree ar-' + path,
    div(
      'ar-path-heading',
      heading(discipline.name),
      text(discipline.summary, 'ar-note'),
    ),
    div('ar-tree-body', sigil(ctx, stem, selected), div('ar-fork', ...fork)),
    text(spent + ' invested', 'ar-note'),
  );
}
function preview(ctx: Session, t: Talent) {
  const rank = ctx.rpg.data.talents[t.id] || 0;
  const discipline = disciplines.find((d) => d.id === t.path)!;
  const reason =
    missingSkill(t, ctx.rpg.data.talents) ||
    (ctx.rpg.stats().points ? '' : 'Gain a level first');
  const spend = () => ctx.change(ctx.rpg.learn(t.id));
  const refund = () => ctx.change(ctx.rpg.refund(t.id));
  return panel(
    'inspect',
    'ar-inspect ar-skill-detail ar-' + t.path,
    detail(t, discipline.name, rankLabel(t, rank)),
    copy(t.detail),
    rank > 0 && explanation('Active bonus', bonuses(combine({}, t.bonus, rank))),
    rank < t.cap && explanation('Next rank adds', bonuses(t.bonus, true)),
    actions(
      action('Spend 1 point', spend, reason),
      rank > 0 && action('Refund 1 point', refund, '', true),
    ),
    explanation(
      'Mastery',
      copy(
        'Gain one point per level. Each branch requires its parent skill. Refund outer skills first to change your path at no cost.',
      ),
    ),
  );
}
export function renderSkills(ctx: Session) {
  const stats = ctx.rpg.stats();
  const selected = talents.find((t) => t.id === ctx.picked.skills) || talents[0];
  const tree = scrollable(
    'tree',
    'ar-tree-panel',
    title(
      'Skills',
      pill(
        stats.points +
          (stats.points === 1 ? ' point available' : ' points available'),
      ),
    ),
    div(
      'ar-trees',
      ...disciplines.map((path) => pathView(ctx, path.id, selected)),
    ),
  );
  return div('ar-columns ar-skills-view', tree, preview(ctx, selected));
}
