import type { Note, Profile, Progress, Quest, Target } from './schema';
import type { Mob } from '../contracts';

export const notes: Note[] = [
  {
    id: '0-lore-0',
    chapter: 0,
    name: 'The bell keeper',
    author: 'Scored into the abbey steps',
    text: 'Aldren gave me a sun cut from a brass plate and told me to sit under the bell. If the trees began to burn I was to ring it once. I thought he was joking. The forest was still green when he locked the doors.',
  },
  {
    id: '0-lore-1',
    chapter: 0,
    name: 'Last vespers',
    author: 'Inside the west cloister',
    text: 'We heard the tower bell at midnight, yet no one pulled the rope. The Warden stood by the gate, reaching through the bars for a small hand. I smuggled the girl north in a cart of empty barrels. She wore a brass sun at her throat.',
  },
  {
    id: '1-lore-0',
    chapter: 1,
    name: 'A winter in minutes',
    author: 'A pilgrim’s frozen tablet',
    text: 'Nine barges passed under the bridge this morning. At noon the river stopped moving. A wave hung over the bank, high as a house, with a fish inside it. From the tower above us a woman cried out with relief.',
  },
  {
    id: '1-lore-1',
    chapter: 1,
    name: 'Instructions for the thaw',
    author: 'Isolde’s letter to the ferryman',
    text: 'I have seen every version of the city burning. There is one way left. Break the ice beneath my feet and follow the black stairs down to his throne. If I refuse to let you pass, remember that I have asked this of you.',
  },
  {
    id: '2-lore-0',
    chapter: 2,
    name: 'A thousand names',
    author: 'The last royal ledger',
    text: 'The court clerk arrived at my forge with a child’s crown and a list of names. Each name had to fit on the inner band. A day of sunlight for each, he said. By the fourth night I had to carve the letters smaller than grains of sand.',
  },
  {
    id: '2-lore-1',
    chapter: 2,
    name: 'The empty space',
    author: 'Inside the throne room',
    text: 'He sent for me to mark the last place on the crown. All my life I have worn my father’s brass sun. Tonight I set it to the coals and forged a tiny chisel. When the king leans forward I shall ask him how to spell his name.',
  },
];
export const bestiary: Profile[] = [
  {
    kind: 'husk',
    title: 'The last company',
    chapter: 0,
    story:
      'The king promised these footmen a place among the honored dead. Their empty armor still marches at the bell.',
    tell: 'A short approach followed by a close strike.',
    tactic:
      'Wait just outside sword reach. Attack as the soldier finishes its cut, or raise your guard at the last moment.',
    drops: { gold: 6, xp: 12, items: { iron: 1 } },
  },
  {
    kind: 'archer',
    title: 'Keeper of the briars',
    chapter: 0,
    story:
      'The king’s hunters once cleared the forest paths. Now the barbs of their arrows take root wherever they land.',
    tell: 'The archer stops moving to line up a shot.',
    tactic:
      'Move across the line of fire. Close the gap between shots before fighting the slower guards.',
    drops: { gold: 8, xp: 15, items: { leaf: 1 } },
  },
  {
    kind: 'hound',
    title: 'Smoke on the wind',
    chapter: 0,
    story:
      'They followed a scent from the forest into the royal furnace and came back with coals between their teeth.',
    tell: 'A brief pause before a sudden rush.',
    tactic:
      'Roll across the rush instead of backing away. Keep both hounds in view when hunting a pair.',
    drops: { gold: 6, xp: 14, items: { leaf: 1 } },
  },
  {
    kind: 'knight',
    title: 'The broken watch',
    chapter: 0,
    story:
      'The watch had one order. Hold the west gate until dawn. When the morning failed to come, they turned on the city.',
    tell: 'A deliberate windup for a punishing melee blow.',
    tactic:
      'Save stamina to dodge. Use a heavy strike after the knight commits and avoid trading hits.',
    drops: { gold: 12, xp: 20, items: { ember: 1 } },
  },
  {
    kind: 'mage',
    title: 'Voice beyond the glass',
    chapter: 1,
    story:
      'The choir too near Isolde heard the river freeze. Each singer took a shard of its silence into battle.',
    tell: 'Ranged spell from a distance.',
    tactic:
      'Move sideways and watch for other threats while closing in. A spell of your own can interrupt a crowded fight.',
    drops: { gold: 10, xp: 18, items: { shard: 1 } },
  },
  {
    kind: 'warden',
    title: 'Bearer of the Sun Seal',
    chapter: 0,
    story:
      'Aldren stood guard while the abbey sank into the roots. He will hear no petition until the bells fall silent.',
    tell: 'A broad reach and a heavy impact near the gate.',
    tactic:
      'Eliminate nearby archers first. Save a roll for the heavy blow, then take a short opening before retreating.',
    drops: { gold: 30, xp: 46, gear: 'amber-mark', items: { ember: 1 } },
  },
  {
    kind: 'oracle',
    title: 'Bearer of the Frost Seal',
    chapter: 1,
    story:
      'Isolde stopped time on the river to spare a city. A thousand people are still waiting to reach the far bank.',
    tell: 'The Oracle can threaten distant targets with magic.',
    tactic:
      'Stay mobile and leave a clear path to either side. Watch the ground and close in after the spell passes.',
    drops: { gold: 45, xp: 60, gear: 'frost-mark', items: { ember: 1 } },
  },
  {
    kind: 'king',
    title: 'Bearer of the Ember Crown',
    chapter: 2,
    story:
      'The boy king traded his subjects for a longer reign. He learned too late that no one was left to see the sun rise.',
    tell: 'The king threatens foes both near and far.',
    tactic:
      'Keep a clear lane to retreat. Break off a combo early if you need stamina to roll, and heal only when the way is clear.',
    drops: { gold: 90, xp: 95, gear: 'pyre-mark', items: { ember: 3 } },
  },
];
export function profile(kind: Mob) {
  return bestiary.find((enemy) => enemy.kind === kind)!;
}

export const quests: Quest[] = [
  {
    id: 'vespers',
    name: 'Silence the bell',
    main: true,
    chapter: 0,
    story:
      'Aldren has barred the northern arch. Face the Warden beyond the nave and take the Sun Seal.',
    targets: [{ kind: 'warden', count: 1, action: 'Defeat Aldren' }],
    prize: { gold: 16, xp: 26, potions: 1 },
  },
  {
    id: 'thaw',
    name: 'Break the ice',
    main: true,
    chapter: 1,
    story:
      'Follow the frozen river to Isolde. Only her Frost Seal can open the path beneath the spire.',
    targets: [{ kind: 'oracle', count: 1, action: 'Defeat Isolde' }],
    prize: { gold: 25, xp: 35, potions: 1 },
  },
  {
    id: 'reign',
    name: 'An end to ash',
    main: true,
    chapter: 2,
    story:
      'A staircase of black glass leads to Veyr. Break his reign and claim the Ember Crown at the gate.',
    targets: [{ kind: 'king', count: 1, action: 'Defeat Veyr' }],
    prize: { gold: 50, xp: 80 },
  },
  {
    id: 'hunt',
    name: 'The long chase',
    chapter: 0,
    story:
      'The abbey hunters have taken sides. Catch their scouts and put an end to their hounds.',
    targets: [
      { kind: 'archer', count: 1, action: 'Hunt a Thorn Archer' },
      { kind: 'hound', count: 1, action: 'Slay an Ash Hound' },
    ],
    prize: { gear: 'talon', xp: 20 },
  },
  {
    id: 'pilgrim',
    name: 'A pilgrim’s pack',
    chapter: 0,
    story:
      'The north road has no inns. Take what the forest offers and make your own supplies.',
    targets: [
      { kind: 'herb', count: 1, action: 'Gather bloodleaf' },
      { kind: 'ore', count: 1, action: 'Mine iron' },
      { kind: 'craft', count: 1, action: 'Craft any item' },
    ],
    prize: { items: { iron: 2, leaf: 1 }, xp: 18, gold: 12 },
  },
  {
    id: 'vaults',
    name: 'Keeper of relics',
    chapter: 0,
    story:
      'A reliquary holds arms from the fallen kingdom. Give a lost blade or breastplate a second purpose.',
    targets: [
      { kind: 'chest', count: 2, action: 'Open reliquaries' },
      { kind: 'equip', count: 1, action: 'Change equipment' },
    ],
    prize: { items: { shard: 1 }, xp: 12, gold: 10 },
  },
  {
    id: 'measure',
    name: 'A measured hand',
    chapter: 0,
    story:
      'The first lesson of the watch is patience. Catch an attack on your guard in the instant before it lands.',
    targets: [{ kind: 'parry', count: 3, action: 'Parry attacks' }],
    prize: { gold: 22, xp: 26, items: { ember: 1 } },
  },
  {
    id: 'shards',
    name: 'A broken choir',
    chapter: 1,
    story:
      'Silence the singers who guard Isolde. Learn to wield the Veil against them.',
    targets: [
      { kind: 'mage', count: 2, action: 'Defeat Veilcallers' },
      { kind: 'cast', count: 4, action: 'Cast spells' },
    ],
    prize: { gold: 28, xp: 32, items: { shard: 2 } },
  },
  {
    id: 'balance',
    name: 'Footwork',
    chapter: 1,
    story:
      'The watch drilled in the snow, tracing circles through the drifts. Practice their attack and retreat.',
    targets: [
      { kind: 'dodge', count: 8, action: 'Evade incoming hits' },
      { kind: 'combo', count: 4, action: 'Land combo finishers' },
    ],
    prize: { gold: 20, xp: 30, items: { iron: 2 } },
  },
  {
    id: 'smith',
    name: 'Master of the forge',
    chapter: 1,
    story:
      'The smith of the west gate made even its hinges into armor. Practice the old craft.',
    targets: [
      { kind: 'temper', count: 3, action: 'Temper equipment' },
      { kind: 'craft', count: 2, action: 'Craft items' },
    ],
    prize: { gold: 30, xp: 30, items: { ember: 2 } },
  },
  {
    id: 'inscriptions',
    name: 'Words in stone',
    chapter: 1,
    story:
      'Piece together the story of the bell keeper by seeking inscriptions throughout the realms.',
    targets: [{ kind: 'lore', count: 4, action: 'Read inscriptions' }],
    prize: { gold: 18, xp: 38, items: { shard: 3 } },
  },
  {
    id: 'vigil',
    name: 'The last watch',
    chapter: 2,
    story:
      'Release the guards who held the western wall. Let them rest with their captain.',
    targets: [
      { kind: 'knight', count: 4, action: 'Defeat Oathbreakers' },
      { kind: 'kill', count: 18, action: 'Fell enemies' },
    ],
    prize: { gold: 35, xp: 45, potions: 2 },
  },
  {
    id: 'embers',
    name: 'Three small fires',
    chapter: 2,
    story:
      'Enter the king’s hall under the protection of the old shrines. Seek a fire in every realm.',
    targets: [{ kind: 'shrine', count: 3, action: 'Rest at shrines' }],
    prize: { gold: 40, xp: 45, items: { ember: 2 } },
  },
];
export function tally(data: Progress, target: Target): number {
  if (
    target.kind === 'warden' ||
    target.kind === 'oracle' ||
    target.kind === 'king'
  ) {
    return data.cleared.includes(profile(target.kind).chapter) ? 1 : 0;
  }
  const current =
    target.kind in data.kills
      ? data.kills[target.kind as Mob]
      : data.tallies[target.kind as keyof Progress['tallies']];
  return Math.min(current, target.count);
}
export function ready(data: Progress, quest: Quest) {
  return (
    data.chapter >= quest.chapter &&
    !data.claimed.includes(quest.id) &&
    quest.targets.every((target) => tally(data, target) >= target.count)
  );
}
