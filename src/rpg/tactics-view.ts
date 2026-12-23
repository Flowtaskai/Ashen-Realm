import { chapters, type Mob, type Stage } from '../contracts';
import { modes } from '../game/chapters';
import { species } from '../game/moves';
import {
  advice,
  attacksFor,
  chooseHabitat,
  duelProfile,
  habitats,
  mostDangerous,
  patrolCount,
  threat,
  type Encounter,
  type Threat,
} from './tactics';
import {
  action,
  actions,
  button,
  caption,
  copy,
  div,
  explanation,
  node,
  pill,
  progress,
  row,
  state,
  text,
  type Session,
} from './widgets';

const topics = {
  notes: 'Field notes',
  duel: 'Matchup',
  moves: 'Attack guide',
};
type Topic = keyof typeof topics;
export function currentStudy(ctx: Session, kind: Mob) {
  const tokens = ctx.picked.bestiary?.split(':') || [];
  const selected = tokens[0] === kind;
  const topic =
    selected && Object.hasOwn(topics, tokens[1]) ? (tokens[1] as Topic) : 'notes';
  const stage =
    selected && habitats(kind).includes(Number(tokens[2]) as Stage)
      ? (Number(tokens[2]) as Stage)
      : chooseHabitat(kind, ctx.rpg.data.chapter);
  const hard = selected && tokens[3] === 'rage' && species[kind].boss;
  const encounter: Encounter = {
    kind,
    stage,
    mode: ctx.mode,
    cycle: ctx.rpg.data.cycle,
  };
  return { topic, encounter, hard };
}

function phaseButton(
  ctx: Session,
  kind: Mob,
  active: boolean,
  label: string,
  key: string,
) {
  return state(
    button(
      'phase-' + kind + '-' + key,
      'ar-filter',
      () => ctx.select(key),
      label,
    ),
    active,
  );
}

export function studyTabs(ctx: Session, kind: Mob) {
  const { topic, encounter, hard } = currentStudy(ctx, kind);
  const tabs = div('ar-filters ar-study');
  const phase = hard ? 'rage' : 'normal';
  for (const [name, label] of Object.entries(topics)) {
    const key = [kind, name, encounter.stage, phase].join(':');
    tabs.append(phaseButton(ctx, kind, name === topic, label, key));
  }
  return tabs;
}

function chapterPicker(
  ctx: Session,
  encounter: Encounter,
  topic: Topic,
  hard: boolean,
) {
  const { kind, stage, mode, cycle } = encounter;
  const label = modes[mode].title + ' / Journey ' + (cycle + 1);
  const choices = habitats(kind);
  const area = div(
    'ar-match-info',
    div('ar-location-line', caption(chapters[stage]), pill(label)),
  );
  if (choices.length > 1) {
    const tabs = div('ar-filters');
    for (const index of choices) {
      const key = [kind, topic, index, 'normal'].join(':');
      tabs.append(
        phaseButton(ctx, kind, index === stage, 'Chapter ' + (index + 1), key),
      );
    }
    area.append(tabs);
  }
  if (species[kind].boss && topic === 'moves') {
    const stem = [kind, topic, stage].join(':');
    area.append(
      div(
        'ar-filters',
        phaseButton(ctx, kind, !hard, 'Opening', stem + ':normal'),
        phaseButton(ctx, kind, hard, 'At half health', stem + ':rage'),
      ),
    );
  }
  return area;
}
function timing(value: number) {
  return value.toFixed(2) + ' s';
}
function estimate(label: string, damage: number, hits: number, hp: number) {
  const part = Math.min(100, (100 * damage) / hp);
  return div(
    'ar-estimate',
    row(label, damage.toFixed(1) + ' damage', 'ar-bright'),
    progress(part, 100, label + ' share of enemy health'),
    text(
      hits === 1 ? 'One would be lethal' : hits + ' needed from full health',
      'ar-note',
    ),
  );
}
function duel(ctx: Session, encounter: Encounter) {
  const stats = ctx.rpg.stats();
  const model = duelProfile(encounter, stats);
  const nature = species[encounter.kind];
  const worst = mostDangerous(encounter, stats);
  const swap = () => ctx.visit('gear', 'guard', 'outfits');
  const moves = () =>
    ctx.select([encounter.kind, 'moves', encounter.stage].join(':'));
  const guardDescription =
    worst.cost === null
      ? 'Roll or reposition.'
      : worst.blockable
        ? 'Keep ' + worst.cost + ' stamina to block it.'
        : 'A full stamina bar cannot block it. Parry or evade.';
  return div(
    'ar-match',
    div(
      'ar-rows',
      row('Enemies in realm', String(patrolCount(encounter))),
      row('Health', String(model.hp), 'ar-bright'),
      row('Sight range', nature.sight + ' units'),
      row('Poise', String(nature.poise)),
    ),
    explanation(
      'Your damage',
      estimate('Light chain', model.chain, model.fullChains, model.hp),
      estimate('Heavy strike', model.heavy, model.heavyHits, model.hp),
      estimate('Sunburst', model.magic, model.burstHits, model.hp),
      text(
        'A light chain includes all three hits and averages critical damage. Heavy hits exclude criticals. All estimates assume a neutral target.',
        'ar-note',
      ),
    ),
    explanation(
      'Break their guard',
      copy(
        (model.breakable
          ? 'One heavy strike or Sunburst can stagger this foe.'
          : model.hitsToBreak +
            ' heavy hits can stagger this foe. Keep gaps below 2.8 seconds.') +
          ' The opening lasts ' +
          timing(model.stagger) +
          '. A heavy strike during stagger deals ' +
          model.staggered +
          ' damage before criticals.',
      ),
    ),
    explanation(
      'Strongest opening hit',
      copy(
        worst.name +
          ' takes ' +
          worst.damage +
          ' health through your current armor, before any lingering effects. ' +
          guardDescription,
      ),
    ),
    actions(
      action('Study attacks', moves),
      action('Compare armor', swap, '', true),
    ),
  );
}

function guardGuidance(report: Threat) {
  if (report.cost === null) return text('Unblockable', 'ar-negative');
  if (!report.blockable) return text('Would break guard', 'ar-negative');
  return text(report.cost + ' stamina to block', 'ar-positive');
}
function attackDetails(
  report: Threat,
  hard: boolean,
  maxHp: number,
  expanded: boolean,
) {
  const details = node('details', 'ar-move ar-threat');
  details.open = expanded;
  const fraction = Math.min(100, Math.round((report.damage / maxHp) * 100));
  const summary = node(
    'summary',
    'ar-threat-title',
    div(
      'ar-threat-summary',
      div('ar-main-label', text(report.name, 'ar-item'), guardGuidance(report)),
      text(report.damage + ' HP', 'ar-danger-cost'),
    ),
  );
  const survival =
    report.survivable === 0
      ? 'Lethal from full health'
      : report.survivable + 1 + ' clean hits to fall';
  details.append(
    summary,
    div(
      'ar-attack-report',
      progress(fraction, 100, 'Health at risk'),
      text(survival, 'ar-note'),
      row('Windup', timing(report.windup)),
      report.lockAt !== undefined &&
        row('Stops tracking after', timing(report.lockAt)),
      row('Recovery', timing(report.recovery)),
      report.parryDamage !== null &&
        row(
          report.shape === 'shot' ? 'Reflected hit' : 'Parry counter',
          String(report.parryDamage),
        ),
      report.lingering && row('Condition', report.lingering, 'ar-negative'),
      copy(advice(report, hard)),
      text(
        report.canCounter
          ? 'Recovery is long enough for a heavy attack if you are already in reach.'
          : 'Use a quick cut during recovery or save stamina for the next attack.',
        'ar-note',
      ),
    ),
  );
  return details;
}
function moves(ctx: Session, encounter: Encounter, hard: boolean) {
  const stats = ctx.rpg.stats();
  const attacks = attacksFor(encounter.kind);
  const reports = attacks.map((move) => threat(encounter, move, stats, hard));
  const sorted = reports.sort((a, b) => b.damage - a.damage);
  return div(
    'ar-attacks',
    text(
      'Direct damage per hit with your current armor. Timings start at the warning and exclude projectile travel. Expand a move for counters.',
      'ar-note',
    ),
    ...sorted.map((report, i) =>
      attackDetails(report, hard, stats.maxHp, i === 0),
    ),
    explanation(
      'Defensive timing',
      copy(
        'Face a blockable attack and raise your guard less than 0.235 seconds before impact. A parry restores up to 19 stamina and has a half-second cooldown.',
      ),
      copy(
        'A roll costs 22 stamina. Evade during its first 0.39 seconds. A single roll can carry you past multiple attacks.',
      ),
    ),
  );
}
export function renderStudy(ctx: Session, kind: Mob) {
  const { topic, encounter, hard } = currentStudy(ctx, kind);
  return div(
    'ar-study-panel',
    chapterPicker(ctx, encounter, topic, hard),
    topic === 'duel' ? duel(ctx, encounter) : moves(ctx, encounter, hard),
  );
}
