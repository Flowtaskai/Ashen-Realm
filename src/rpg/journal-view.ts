import { chapters } from '../contracts';
import { notes, quests, ready, tally } from './chronicle';
import type { Art, Note, Progress, Quest } from './schema';
import {
  action,
  actions,
  blank,
  caption,
  copy,
  detail,
  div,
  explanation,
  filters,
  heading,
  option,
  panel,
  pill,
  progress,
  rewards,
  row,
  text,
  title,
  type Session,
} from './widgets';

const groups = {
  quests: 'Quests',
  lore: 'Inscriptions',
  record: 'Records',
};
function questPlate(q: Quest): Art {
  return {
    name: q.name,
    picture: q.main ? 'crown' : 'scroll',
    color: q.main ? '#d85834' : '#dcaf69',
    detail: q.story,
  };
}
function notePlate(n: Note, known: boolean): Art {
  return {
    name: known ? n.name : 'Lost inscription',
    picture: 'scroll',
    color: '#d4b67e',
    detail: n.text,
  };
}

function questDetail(ctx: Session, q: Quest) {
  const { data } = ctx.rpg;
  const objectiveRows = q.targets.map((t) => {
    const n = tally(data, t);
    return div(
      'ar-objective',
      row(t.action, n + ' / ' + t.count, n >= t.count ? 'ar-positive' : ''),
      progress(n, t.count, t.action),
    );
  });
  const claimed = data.claimed.includes(q.id);
  const label = claimed ? 'Reward claimed' : ready(data, q) ? '' : 'In progress';
  return panel(
    'inspect',
    'ar-inspect ar-reading',
    detail(
      questPlate(q),
      chapters[q.chapter],
      q.main ? 'Main quest' : 'Side quest',
    ),
    copy(q.story),
    explanation('Objectives', ...objectiveRows),
    explanation('Reward', rewards(q.prize)),
    actions(action('Claim reward', () => ctx.change(ctx.rpg.claim(q.id)), label)),
  );
}
function questOptions(ctx: Session) {
  const { data } = ctx.rpg;
  const available = quests.filter((q) => q.chapter <= data.chapter);
  const complete = available.filter((q) => data.claimed.includes(q.id));
  const pending = available.filter(
    (q) => !complete.includes(q) && !ready(data, q),
  );
  const groups = [
    { label: 'Ready to claim', items: ctx.rpg.available() },
    { label: 'Main quest', items: pending.filter((q) => q.main) },
    { label: 'Side quests', items: pending.filter((q) => !q.main) },
    { label: 'Completed', items: complete },
  ];
  const ordered = groups.flatMap((g) => g.items);
  const selected = ordered.find((q) => q.id === ctx.picked.journal) || ordered[0];
  const list = div('ar-quest-list');
  for (const g of groups) {
    if (!g.items.length) continue;
    list.append(caption(g.label));
    for (const q of g.items) {
      const count = q.targets.filter((t) => tally(data, t) >= t.count).length;
      const tag = ready(data, q)
        ? pill('Claim')
        : text(count + ' / ' + q.targets.length, 'ar-note');
      list.append(
        option(
          ctx,
          q.id,
          q === selected,
          questPlate(q),
          chapters[q.chapter],
          tag,
        ),
      );
    }
  }
  return { list, detail: questDetail(ctx, selected) };
}
function loreOptions(ctx: Session) {
  const { data } = ctx.rpg;
  const selected =
    notes.find((n) => n.id === ctx.picked.journal) ||
    notes.find((n) => data.library.includes(n.id)) ||
    notes[0];
  const list = div('ar-note-list');
  list.append(
    caption(data.library.length + ' / ' + notes.length + ' discovered'),
  );
  for (const note of notes) {
    const known = data.library.includes(note.id);
    const b = option(
      ctx,
      note.id,
      note === selected,
      notePlate(note, known),
      chapters[note.chapter],
    );
    if (!known) b.classList.add('is-muted');
    list.append(b);
  }
  const found = data.library.includes(selected.id);
  const page = found
    ? div(
        'ar-letter',
        caption(chapters[selected.chapter]),
        heading(selected.name),
        copy(selected.text),
        text(selected.author, 'ar-note'),
      )
    : blank(
        'Lost inscription',
        'Find this tablet in ' +
          chapters[selected.chapter] +
          '. Each realm contains two.',
      );
  return { list, detail: panel('inspect', 'ar-inspect ar-reading', page) };
}

function ledger(data: Progress) {
  const { tallies: t } = data;
  const ledger = [
    ['Enemies defeated', t.kill],
    ['Parries', t.parry],
    ['Dodges', t.dodge],
    ['Spells cast', t.cast],
    ['Complete combos', t.combo],
    ['Potions used', t.drink],
    ['Items crafted', t.craft],
    ['Items tempered', t.temper],
    ['Reliquaries opened', t.chest],
    ['Iron deposits mined', t.ore],
    ['Bloodleaf gathered', t.herb],
    ['Shrines visited', t.shrine],
    ['Inscriptions read', t.lore],
  ] as const;
  return div(
    'ar-rows',
    ...ledger.map(([name, n]) => row(name, String(n), 'ar-bright')),
  );
}

function records(ctx: Session) {
  const data = ctx.rpg.data;
  const checks = chapters.map((name, index) => {
    const reached = data.chapter >= index;
    const count = data.collected.filter((id) =>
      id.startsWith(index + '-'),
    ).length;
    const done = data.cleared.some((stage) => stage === index);
    return div(
      'ar-chapter-record',
      heading(name),
      text(
        done ? 'Guardian defeated' : reached ? 'In progress' : 'Unvisited',
        'ar-note',
      ),
      row('Sites visited', count + ' / 9'),
      progress(count, 9, name),
    );
  });
  return {
    list: div('ar-options', caption('Journey ' + (data.cycle + 1)), ...checks),
    detail: panel(
      'inspect',
      'ar-inspect',
      title('Lifetime records'),
      ledger(data),
    ),
  };
}
export function renderJournal(ctx: Session) {
  const filter = ctx.filters.journal || 'quests';
  const page =
    filter === 'lore'
      ? loreOptions(ctx)
      : filter === 'record'
        ? records(ctx)
        : questOptions(ctx);
  const list = panel(
    'journal',
    'ar-journal',
    title('Journal'),
    filters(ctx, groups, filter),
    page.list,
  );
  return div('ar-columns ar-journal-view', list, page.detail);
}
