import type { Art, Bonus, Equipment, Material } from './schema';
import { chapters } from '../contracts';
export const resources: Record<Material, Art> = {
  iron: {
    name: 'Iron',
    picture: 'ore',
    color: '#97b5c4',
    detail:
      'Mine iron on the road or take it from fallen soldiers. The smith can temper a blade, a charm or a cuirass with it.',
  },
  leaf: {
    name: 'Bloodleaf',
    picture: 'sprig',
    color: '#aaca7b',
    detail:
      'A small plant with a bitter root. Pick the red fruit by hand, then brew it at the forge to replace spent potions.',
  },
  shard: {
    name: 'Veil shard',
    picture: 'geode',
    color: '#7bcfe7',
    detail:
      'Hard blue glass scattered by Veilcallers. Also found in locked chests and old inscriptions. Used in spells bound to metal.',
  },
  ember: {
    name: 'Ember',
    picture: 'cinder',
    color: '#ffa134',
    detail:
      'A coal that never cools. Guardians and Oathbreakers carry these next to their hearts. Needed for the highest grade of relics.',
  },
};
export const flask: Art = {
  name: 'Crimson draught',
  picture: 'vial',
  color: '#eb4734',
  detail:
    'Use R in the field to restore 42 health. Brew more in the forge with bloodleaf. A shrine restores two charges.',
};
export const heraldry: Record<string, { name: string; bonus: Bonus }> = {
  sun: { name: 'Sun court', bonus: { maxHp: 12, regen: 2 } },
  winter: { name: 'Winter choir', bonus: { spell: 0.16, cooldown: -0.05 } },
  pyre: { name: 'Pyre guard', bonus: { lifesteal: 0.025, attack: 2 } },
  hunter: { name: 'Wild hunt', bonus: { crit: 0.08, speed: 0.055 } },
  watch: { name: 'Night watch', bonus: { defense: 2, maxStamina: 14 } },
  ritual: { name: 'Veil oath', bonus: { spell: 0.2, crit: 0.04 } },
};

export const gear: Equipment[] = [
  {
    id: 'iron-sword',
    name: 'Pilgrim sword',
    detail:
      'The old roads were safe once. This blade was made to cut a path through brambles.',
    slot: 'weapon',
    picture: 'sword',
    color: '#94bac8',
    chapter: 0,
    grade: 0,
    source: 'start',
    bonus: { attack: 5 },
    upgrade: { attack: 2 },
  },
  {
    id: 'iron-plate',
    name: 'Pilgrim mail',
    detail:
      'The faded red mantle is a sign of sanctuary. Its owner has long since forgotten the words of the vow.',
    slot: 'armor',
    picture: 'plate',
    color: '#b6473f',
    chapter: 0,
    grade: 0,
    source: 'start',
    bonus: { defense: 2 },
    upgrade: { maxHp: 6, defense: 1 },
  },
  {
    id: 'iron-mark',
    name: 'Wayfarer seal',
    detail:
      'A coin punched at the center, proof of a toll paid on the last bridge across the kingdom.',
    slot: 'talisman',
    picture: 'seal',
    color: '#889caa',
    chapter: 0,
    grade: 0,
    source: 'start',
    bonus: { maxStamina: 5 },
    upgrade: { regen: 2 },
  },
  {
    id: 'amber-sword',
    name: 'Autumn edge',
    detail:
      'Sunlight through yellow leaves gave the smith a pattern to follow. It still shines when the sky is black.',
    slot: 'weapon',
    picture: 'sword',
    color: '#ffb338',
    chapter: 0,
    grade: 1,
    source: 'chest',
    bonus: { attack: 9, crit: 0.04 },
    upgrade: { attack: 2, crit: 0.01 },
    set: 'sun',
  },
  {
    id: 'amber-plate',
    name: 'Vesper cuirass',
    detail:
      'A small bell is sewn in the lining. The lay brothers used to listen for its sound on the steps after dark.',
    slot: 'armor',
    picture: 'brass',
    color: '#ffd65e',
    chapter: 0,
    grade: 1,
    source: 'chest',
    bonus: { defense: 3, maxStamina: 10 },
    upgrade: { defense: 1, maxHp: 4 },
    set: 'sun',
  },
  {
    id: 'amber-mark',
    name: 'Aldren’s sun',
    detail:
      'The Warden gave away his fine sword and all his silver. The last thing he kept was a brass sun from his daughter.',
    slot: 'talisman',
    picture: 'pendant',
    color: '#ffaf34',
    chapter: 0,
    grade: 1,
    source: 'boss',
    bonus: { maxHp: 12, maxStamina: 7 },
    upgrade: { regen: 1, crit: 0.02 },
    set: 'sun',
  },
  {
    id: 'bramble',
    name: 'Thorn of May',
    detail:
      'A curve at the tip catches on mail rings. The hunters test it on the irons of a prison door.',
    slot: 'weapon',
    picture: 'sabre',
    color: '#9ccd72',
    chapter: 0,
    grade: 1,
    source: 'forge',
    cost: { gold: 28, iron: 3, leaf: 1 },
    bonus: { attack: 7, crit: 0.09, regen: 2 },
    upgrade: { attack: 2, speed: 0.01 },
    set: 'hunter',
  },
  {
    id: 'hart',
    name: 'Great hart harness',
    detail:
      'A light and quiet coat for the long chase. Rows of small plates hide the scars of the harvest hunt.',
    slot: 'armor',
    picture: 'plate',
    color: '#9ae2a8',
    chapter: 0,
    grade: 1,
    source: 'forge',
    cost: { gold: 24, iron: 2, shard: 1 },
    bonus: { defense: 2, maxStamina: 20, speed: 0.06 },
    upgrade: { maxHp: 7, maxStamina: 5 },
    set: 'hunter',
  },
  {
    id: 'talon',
    name: 'Kite talon',
    detail:
      'The abbey hunters saw portents in the flight of kites. A rising bird meant a clear road ahead.',
    slot: 'talisman',
    picture: 'wing',
    color: '#b3df9c',
    chapter: 0,
    grade: 1,
    source: 'quest',
    bonus: { crit: 0.06, regen: 2 },
    upgrade: { speed: 0.02 },
    set: 'hunter',
  },
  {
    id: 'frost-sword',
    name: 'Glass psalm',
    detail:
      'Cut from a single pane of the spire window. Hold it to the sky and a woman with a crown of stars appears in the blade.',
    slot: 'weapon',
    picture: 'sabre',
    color: '#91e2ff',
    chapter: 1,
    grade: 2,
    source: 'chest',
    bonus: { attack: 14, spell: 0.14 },
    upgrade: { attack: 2, spell: 0.04 },
    set: 'winter',
  },
  {
    id: 'frost-plate',
    name: 'Tide of bells',
    detail:
      'Every plate has been tuned to a different pitch. A handful of snow falls from the nave when the bearer kneels.',
    slot: 'armor',
    picture: 'aegis',
    color: '#71dffe',
    chapter: 1,
    grade: 2,
    source: 'chest',
    bonus: { defense: 5, maxHp: 10, cooldown: -0.06 },
    upgrade: { maxHp: 7, defense: 1 },
    set: 'winter',
  },
  {
    id: 'frost-mark',
    name: 'Mirror of Isolde',
    detail:
      'One face shows the first snowfall in the valley. The other shows a door standing open to the sun.',
    slot: 'talisman',
    picture: 'pendant',
    color: '#5bcef3',
    chapter: 1,
    grade: 2,
    source: 'boss',
    bonus: { spell: 0.21, regen: 4, maxStamina: 8 },
    upgrade: { cooldown: -0.04 },
    set: 'winter',
  },
  {
    id: 'midnight',
    name: 'Night watch',
    detail:
      'Too heavy to wear at the waist. The guards set it upright between their feet to sleep against the pommel.',
    slot: 'weapon',
    picture: 'greatsword',
    color: '#89a9ef',
    chapter: 1,
    grade: 2,
    source: 'forge',
    cost: { gold: 55, iron: 4, shard: 2 },
    bonus: { attack: 15, maxHp: 12, crit: 0.02 },
    upgrade: { attack: 2, maxHp: 5 },
    set: 'watch',
  },
  {
    id: 'bastille',
    name: 'City wall',
    detail:
      'The smith beat the west gate flat and cut ten harnesses from its hinges. Nine still stand at their posts.',
    slot: 'armor',
    picture: 'brass',
    color: '#648cef',
    chapter: 1,
    grade: 2,
    source: 'forge',
    cost: { gold: 52, iron: 4, ember: 1 },
    bonus: { defense: 6, maxHp: 22, speed: -0.03 },
    upgrade: { defense: 1, maxStamina: 8 },
    set: 'watch',
  },
  {
    id: 'keeper',
    name: 'Keeper’s key',
    detail:
      'On the longest night the gate opened inward. The captain saw a child waiting for him, barefoot in the snow.',
    slot: 'talisman',
    picture: 'shield',
    color: '#91b4eb',
    chapter: 1,
    grade: 2,
    source: 'forge',
    cost: { gold: 46, iron: 2, shard: 3 },
    bonus: { defense: 1, maxHp: 18, regen: 2 },
    upgrade: { maxHp: 9, maxStamina: 4 },
    set: 'watch',
  },
  {
    id: 'pyre-sword',
    name: 'King’s ransom',
    detail:
      'When the tribute of gold ran out, the king drew this blade. That night the fires climbed the palace walls.',
    slot: 'weapon',
    picture: 'greatsword',
    color: '#f75521',
    chapter: 2,
    grade: 3,
    source: 'chest',
    bonus: { attack: 21, lifesteal: 0.025 },
    upgrade: { attack: 2, lifesteal: 0.005 },
    set: 'pyre',
  },
  {
    id: 'pyre-plate',
    name: 'Burning mantle',
    detail:
      'A scale jerkin dipped into the last furnace. The scales open like pine cones at the touch of flame.',
    slot: 'armor',
    picture: 'aegis',
    color: '#ff692d',
    chapter: 2,
    grade: 3,
    source: 'chest',
    bonus: { defense: 7, maxHp: 18, crit: 0.06 },
    upgrade: { defense: 1, crit: 0.02 },
    set: 'pyre',
  },
  {
    id: 'pyre-mark',
    name: 'Crown of Veyr',
    detail:
      'Small enough for a boy’s head. The smith never saw his sovereign again, and never had cause to size it up.',
    slot: 'talisman',
    picture: 'crown',
    color: '#e94022',
    chapter: 2,
    grade: 3,
    source: 'boss',
    bonus: { attack: 4, maxHp: 24, spell: 0.22 },
    upgrade: { regen: 2, lifesteal: 0.01 },
    set: 'pyre',
  },
  {
    id: 'whisper',
    name: 'Ending word',
    detail:
      'The king outlawed the last verse of the oath. A rebel smith copied it in silver across the blade.',
    slot: 'weapon',
    picture: 'sabre',
    color: '#ba8bff',
    chapter: 2,
    grade: 3,
    source: 'forge',
    cost: { gold: 84, iron: 5, ember: 2, shard: 2 },
    bonus: { attack: 18, crit: 0.12, spell: 0.2 },
    upgrade: { attack: 2, crit: 0.025 },
    set: 'ritual',
  },
  {
    id: 'vestment',
    name: 'Violet vestment',
    detail:
      'The last of the Veilcallers sewed their promises into the seams and wore it inside out to hide the words.',
    slot: 'armor',
    picture: 'plate',
    color: '#df9dff',
    chapter: 2,
    grade: 3,
    source: 'forge',
    cost: { gold: 75, iron: 4, ember: 2, leaf: 2 },
    bonus: { defense: 6, maxStamina: 26, speed: 0.07, cooldown: -0.1 },
    upgrade: { defense: 1, regen: 2 },
    set: 'ritual',
  },
  {
    id: 'dusk',
    name: 'Dusk astrolabe',
    detail:
      'One ring turns for each lost soul. The sound of them all turning is like rain on a far roof.',
    slot: 'talisman',
    picture: 'seal',
    color: '#c77bff',
    chapter: 2,
    grade: 3,
    source: 'forge',
    cost: { gold: 70, iron: 2, shard: 4, ember: 1 },
    bonus: { cooldown: -0.13, crit: 0.07, lifesteal: 0.02 },
    upgrade: { spell: 0.06 },
    set: 'ritual',
  },
];
const equipmentById = new Map(gear.map((item) => [item.id, item]));

export function equipment(id: string) {
  const item = equipmentById.get(id);
  if (!item) throw new Error('Unknown gear ' + id);
  return item;
}

export function source(item: Equipment) {
  switch (item.source) {
    case 'start':
      return 'Pilgrim’s starting kit';
    case 'chest':
      return 'Chest in ' + chapters[item.chapter];
    case 'boss':
      return 'Guardian of ' + chapters[item.chapter];
    case 'quest':
      return 'Reward for The long chase';
    case 'forge':
      return 'Forged by hand';
  }
}
