import { renderOutfits } from './loadout-view';
import { socketInfo, equippedStone } from './rune-view';
import { activeAccord } from './runes';
import { equipment, flask, gear, heraldry, resources, source } from './catalog';
import {
  materials,
  qualities,
  slots,
  type Equipment,
  type Material,
} from './schema';
import {
  display,
  itemBonus,
  maxRank,
  setCounts,
  statKeys,
  statNames,
  tryOn,
} from './state';
import {
  action,
  actions,
  art,
  blank,
  bonuses,
  button,
  copy,
  counter,
  detail,
  div,
  explanation,
  filters,
  option,
  panel,
  pill,
  row,
  signStyle,
  state,
  text,
  title,
  type Session,
} from './widgets';

const categories = {
  all: 'All',
  weapon: 'Blades',
  armor: 'Armor',
  talisman: 'Charms',
  supply: 'Supplies',
};
const slotLabel = {
  weapon: 'Weapon',
  armor: 'Armor',
  talisman: 'Talisman',
};
function normalizedName(item: Equipment, rank: number) {
  return item.name + (rank ? ' +' + rank : '');
}

function statPanel(ctx: Session, selection?: Equipment) {
  const stats = ctx.rpg.stats();
  const { data } = ctx.rpg;
  const statsBlock = div('ar-stats');
  const diff = selection ? tryOn(data, selection).deltas : {};
  for (const key of statKeys) {
    const delta = diff[key];
    const value = text(display(key, stats[key]), 'ar-value');
    if (delta) {
      value.append(text(display(key, delta, true), signStyle(key, delta)));
    }
    statsBlock.append(div('ar-stat', text(statNames[key]), value));
  }
  const equipped = div('ar-equipped');
  for (const slot of slots) {
    const id = data.worn[slot];
    const item = equipment(id);
    const rank = data.ranks[id] || 0;
    const choice = option(
      ctx,
      id,
      selection?.id === id,
      { ...item, name: normalizedName(item, rank) },
      slotLabel[slot],
    );
    choice.addEventListener('click', () => {
      if (
        ctx.filters.gear &&
        ctx.filters.gear !== 'all' &&
        ctx.filters.gear !== slot
      ) {
        ctx.visit('gear', id, 'all');
      }
    });
    choice.classList.add('grade-' + item.grade);
    equipped.append(choice);
  }
  return panel(
    'outfit',
    'ar-character',
    title('Equipped'),
    equipped,
    explanation('Attributes', statsBlock),
  );
}
export function setInfo(ctx: Session, item: Equipment) {
  if (!item.set) return;
  const record = heraldry[item.set];
  const count = setCounts(ctx.rpg.data.worn)[item.set] || 0;
  return div(
    'ar-set',
    div(
      'ar-title',
      text(record.name),
      text(count + ' / 3 worn', count >= 2 ? 'ar-positive' : ''),
    ),
    text('Equip two pieces for this bonus', 'ar-note'),
    bonuses(record.bonus),
  );
}

function equipmentInfo(ctx: Session, item: Equipment) {
  const { data } = ctx.rpg;
  const rank = data.ranks[item.id] || 0;
  const live = data.worn[item.slot] === item.id;
  const comparison = tryOn(data, item);
  const replace = () => ctx.change(ctx.rpg.equip(item.id));
  const temper = () => ctx.visit('forge', 'temper-' + item.id, 'temper');
  return panel(
    'inspect',
    'ar-inspect grade-' + item.grade,
    detail(
      { ...item, name: normalizedName(item, rank) },
      qualities[item.grade] + ' ' + slotLabel[item.slot],
      live ? 'Equipped' : '',
    ),
    bonuses(itemBonus(item, rank)),
    !live &&
      explanation(
        'Compared with ' + comparison.current.name,
        bonuses(comparison.deltas, true),
      ),
    actions(
      !live && action('Equip', replace),
      action('Temper', temper, rank >= maxRank ? 'Fully tempered' : '', !live),
    ),
    socketInfo(ctx, item),
    setInfo(ctx, item),
    copy(item.detail),
    text(source(item), 'ar-note'),
  );
}

function supplyInfo(ctx: Session, key: Material | 'potions') {
  const data = ctx.rpg.data;
  const potion = key === 'potions';
  const count = potion ? data.potions : data.stock[key];
  const item = potion ? flask : resources[key];
  const craft = () => ctx.visit('forge', potion ? 'brew' : undefined, 'supplies');
  return panel(
    'inspect',
    'ar-inspect',
    detail(item, potion ? 'Consumable' : 'Material'),
    row('In pack', String(count), 'ar-bright'),
    copy(item.detail),
    actions(action(potion ? 'Brew draught' : 'Visit forge', craft)),
  );
}

function tile(
  ctx: Session,
  key: string,
  selected: string,
  entry: typeof flask,
  grade: number,
  count?: number,
  rank?: number,
) {
  const active = Object.values(ctx.rpg.data.worn).includes(key);
  const b = button(
    'tile-' + key,
    'ar-tile grade-' + grade,
    () => ctx.select(key),
    art(entry),
    equippedStone(ctx.rpg.data, key),
    active && text('E', 'ar-worn'),
    count !== undefined && counter(count),
    rank ? text('+' + rank, 'ar-rank') : null,
  );
  b.setAttribute('aria-label', entry.name + (active ? ', equipped' : ''));
  b.title = entry.name;
  return state(b, key === selected);
}

export function renderGear(ctx: Session) {
  const data = ctx.rpg.data;
  const filter = ctx.filters.gear || 'all';
  if (filter === 'outfits') return renderOutfits(ctx);
  const inventory = gear
    .filter(
      (item) =>
        data.owned.includes(item.id) &&
        (filter === 'all' || item.slot === filter),
    )
    .sort(
      (a, b) =>
        b.grade - a.grade || slots.indexOf(a.slot) - slots.indexOf(b.slot),
    );
  const supplies: (Material | 'potions')[] =
    filter === 'all' || filter === 'supply' ? ['potions', ...materials] : [];
  const keys = [...inventory.map((item) => item.id), ...supplies];
  const selected = keys.find((key) => key === ctx.picked.gear) || keys[0];
  const item = inventory.find((entry) => entry.id === selected);
  const supply = supplies.find((key) => key === selected);
  const tiles = div('ar-tiles');
  for (const owned of inventory) {
    tiles.append(
      tile(
        ctx,
        owned.id,
        selected,
        owned,
        owned.grade,
        undefined,
        data.ranks[owned.id],
      ),
    );
  }
  for (const key of supplies) {
    const potion = key === 'potions';
    const entry = potion ? flask : resources[key];
    const count = potion ? data.potions : data.stock[key];
    tiles.append(tile(ctx, key, selected, entry, 0, count));
  }
  const sets = Object.entries(setCounts(data.worn)).filter(([, n]) => n >= 2);
  const resonance = activeAccord(data);
  const center = panel(
    'inventory',
    'ar-pack',
    title('Inventory', pill(data.owned.length + ' items')),
    filters(ctx, categories, filter),
    tiles,
    div('ar-legend', text('E', 'ar-label-e'), text('Equipped', 'ar-note')),
    resonance &&
      explanation(
        'Rune resonance',
        text(resonance.name, 'ar-item'),
        bonuses(resonance.bonus),
      ),
    sets.length > 0 &&
      explanation(
        'Active sets',
        ...sets.map(([id]) =>
          div(
            'ar-passive',
            text(heraldry[id].name, 'ar-item'),
            bonuses(heraldry[id].bonus),
          ),
        ),
      ),
    actions(
      action(
        'Plan outfits',
        () => ctx.visit('gear', 'strike', 'outfits'),
        '',
        true,
      ),
      action('Open forge', () => ctx.visit('forge'), '', true),
    ),
  );
  const info = item
    ? equipmentInfo(ctx, item)
    : supply
      ? supplyInfo(ctx, supply)
      : blank('No gear', 'Choose another category.');
  return div('ar-columns ar-gear-view', statPanel(ctx, item), center, info);
}
