import { equipment, flask, gear, resources } from './catalog';
import type { Art, Cost, Equipment, Grant, Material, Progress } from './schema';
import type { Stage } from '../contracts';
import { maxRank } from './schema';

export interface Plan extends Art {
  id: string;
  category: 'supplies' | 'gear' | 'temper';
  cost: Cost;
  grant: Grant;
  stage: Stage;
  gearId?: string;
}
const provisions: Plan[] = [
  {
    ...flask,
    id: 'brew',
    category: 'supplies',
    stage: 0,
    cost: { leaf: 2 },
    grant: { potions: 1 },
  },
  {
    ...resources.iron,
    name: 'Smelt iron',
    detail:
      'Break down a shard in the forge. Its silver frame yields three bars of iron.',
    id: 'melt',
    category: 'supplies',
    stage: 0,
    cost: { gold: 8, shard: 1 },
    grant: { items: { iron: 3 } },
  },
  {
    ...resources.leaf,
    name: 'Herbalist’s pouch',
    detail:
      'Spend gold on a pair of dried leaves. Their color returns in boiling water.',
    id: 'pouch',
    category: 'supplies',
    stage: 0,
    cost: { gold: 32 },
    grant: { items: { leaf: 2 } },
  },
  {
    ...resources.shard,
    name: 'Cut a shard',
    detail:
      'Fuse iron filings into a new core, then split the crystal while it is hot.',
    id: 'cut',
    category: 'supplies',
    stage: 1,
    cost: { iron: 4, gold: 12 },
    grant: { items: { shard: 1 } },
  },
  {
    ...resources.ember,
    name: 'Kindle an ember',
    detail:
      'Focus the heat of the forge through a pair of shards until the fire burns white.',
    id: 'kindle',
    category: 'supplies',
    stage: 1,
    cost: { shard: 2, gold: 18 },
    grant: { items: { ember: 1 } },
  },
];
function makeGear(item: Equipment): Plan {
  return {
    ...item,
    category: 'gear',
    gearId: item.id,
    grant: { gear: item.id },
    stage: item.chapter,
    cost: item.cost!,
  };
}
function temper(data: Progress, id: string): Plan {
  const item = equipment(id);
  const rank = data.ranks[id] || 0;
  const cost: Cost = {
    iron: 1 + rank + item.grade,
    gold: 10 + rank * 12 + item.grade * 7,
  };
  if (rank === 1) cost.shard = 1;
  if (item.grade === 3 && rank === 1) cost.ember = 1;
  return {
    ...item,
    id: 'temper-' + id,
    gearId: id,
    stage: item.chapter,
    category: 'temper',
    grant: {},
    cost,
    detail:
      'Reinforce this item permanently. Tempering stays with the item even when you change gear.',
  };
}
export function plans(data: Progress) {
  return [
    ...provisions,
    ...gear.filter((item) => item.source === 'forge').map(makeGear),
    ...data.owned.map((id) => temper(data, id)),
  ];
}

export type Currency = Material | 'gold';
export function costs(cost: Cost) {
  return Object.entries(cost) as [Currency, number][];
}
export function balance(data: Progress, key: Currency) {
  return key === 'gold' ? data.gold : data.stock[key];
}
export function currency(key: Currency) {
  return key === 'gold' ? 'Gold' : resources[key].name;
}
export function blocked(data: Progress, plan: Plan) {
  if (data.chapter < plan.stage) return 'Unlock chapter ' + (plan.stage + 1);
  if (plan.category === 'gear' && data.owned.includes(plan.gearId!))
    return 'Already owned';
  if (plan.category === 'temper' && (data.ranks[plan.gearId!] || 0) >= maxRank)
    return 'Fully tempered';
  const missing = costs(plan.cost).filter(([key, n]) => balance(data, key) < n);
  if (missing.length === 0) return '';
  return (
    'Need ' +
    missing
      .map(([key, n]) => n - balance(data, key) + ' ' + currency(key))
      .join(', ')
  );
}
export function spend(data: Progress, cost: Cost) {
  for (const [key, n] of costs(cost)) {
    if (key === 'gold') data.gold -= n;
    else data.stock[key] -= n;
  }
}
