import { chapters, names, type Mob } from '../contracts';
import { species } from '../game/moves';
import { currentStudy, renderStudy, studyTabs } from './tactics-view';
import { bestiary } from './chronicle';
import type { Art, Profile } from './schema';
import {
  copy,
  detail,
  div,
  explanation,
  filters,
  option,
  panel,
  pill,
  rewards,
  title,
  type Session,
} from './widgets';

const filtersByKind = {
  all: 'All',
  enemies: 'Foes',
  bosses: 'Guardians',
};
const emblems: Record<Mob, Pick<Art, 'picture' | 'color'>> = {
  husk: { picture: 'skull', color: '#df8e4f' },
  knight: { picture: 'aegis', color: '#b03629' },
  archer: { picture: 'wing', color: '#b8d874' },
  hound: { picture: 'cinder', color: '#ff9832' },
  mage: { picture: 'geode', color: '#d691ef' },
  warden: { picture: 'shield', color: '#f8b22d' },
  oracle: { picture: 'pendant', color: '#55d9ff' },
  king: { picture: 'crown', color: '#ff5524' },
};
function plate(entry: Profile): Art {
  return {
    name: names[entry.kind],
    ...emblems[entry.kind],
    detail: entry.story,
  };
}
function report(ctx: Session, entry: Profile) {
  const kind = entry.kind;
  const { topic } = currentStudy(ctx, kind);
  const kills = ctx.rpg.data.kills[kind];
  return panel(
    'inspect',
    'ar-inspect ar-reading',
    detail(plate(entry), entry.title, kills + ' slain'),
    studyTabs(ctx, kind),
    topic === 'notes'
      ? div(
          'ar-profile',
          copy(entry.story),
          explanation('Watch for', copy(entry.tell)),
          explanation('Field advice', copy(entry.tactic)),
          explanation('Base reward', rewards(entry.drops)),
        )
      : renderStudy(ctx, kind),
  );
}
export function renderBestiary(ctx: Session) {
  const { data } = ctx.rpg;
  const filter = ctx.filters.bestiary || 'all';
  const filtered = bestiary.filter(
    (entry) =>
      filter === 'all' || (filter === 'bosses') === species[entry.kind].boss,
  );
  const selected =
    filtered.find((entry) => entry.kind === ctx.picked.bestiary?.split(':')[0]) ||
    filtered[0];
  const defeated = bestiary.filter((entry) => data.kills[entry.kind] > 0).length;
  const options = filtered.map((entry) => {
    const count = data.kills[entry.kind];
    const item = plate(entry);
    return option(
      ctx,
      entry.kind,
      entry === selected,
      { ...item, name: item.name.split(',')[0] },
      chapters[entry.chapter],
      count ? pill(String(count)) : '',
    );
  });
  const list = panel(
    'bestiary',
    'ar-bestiary',
    title('Bestiary', pill(defeated + ' / ' + bestiary.length)),
    filters(ctx, filtersByKind, filter),
    div('ar-options', ...options),
  );
  return div('ar-columns ar-bestiary-view', list, report(ctx, selected));
}
