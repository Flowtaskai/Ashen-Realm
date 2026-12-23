import type { Stage } from '../contracts';
import { belt, cuirass, gauntlet, greaves, shoulder, tassets } from './armor';
import { mantle, scarf, skirts } from './cloth';
import { diadem, helm, hood, horned, plume, skull } from './head';
import { bow, halo, robe, staff, tatteredMail } from './relics';
import { cleaver, greatAxe, shield, sword } from './weapons';
import { knightRig, livery, type Kind } from './rig';
import type { Forge } from './forge';
import { fighterMotion } from './motion';

export function fighter(
  f: Forge,
  kind: Kind,
  stage: Stage,
  weapon: number,
  armor: number,
) {
  const r = knightRig(f);
  const l = livery(kind, stage, weapon, armor);
  const royal = kind === 'king' || kind === 'warden';
  const caster = kind === 'mage' || kind === 'oracle';
  const armored = royal || kind === 'hero' || kind === 'knight';

  for (const leg of r.legs) {
    greaves(f, leg, l, armored);
  }
  for (const arm of [r.left, r.right]) {
    gauntlet(f, arm, l, armored);
    if (!caster && (armored || arm.side === -1)) {
      const spikes = royal
        ? 4
        : kind === 'knight'
          ? 2
          : kind === 'hero' && armor > 0
            ? armor
            : 0;
      shoulder(f, arm, l, spikes, royal);
    }
  }

  if (armored) cuirass(f, r, l, royal);
  else if (caster) robe(f, r, l);
  else tatteredMail(f, r, l);
  belt(f, r, l, kind === 'hero');
  if (armored) tassets(f, r, l);
  else skirts(f, r, l, caster);
  scarf(f, r, l);

  switch (kind) {
    case 'hero':
      helm(f, r, l, true);
      plume(f, r, l);
      mantle(f, r, l, true);
      sword(f, r, l);
      shield(f, r, l, armor === 3);
      break;
    case 'husk':
      skull(f, r, l, false);
      cleaver(f, r, l);
      break;
    case 'knight':
      helm(f, r, l, false);
      horned(f, r, l, false);
      mantle(f, r, l, false, true);
      sword(f, r, l);
      shield(f, r, l);
      break;
    case 'warden':
      helm(f, r, l, true);
      diadem(f, r, l, false);
      mantle(f, r, l, true);
      greatAxe(f, r, l);
      shield(f, r, l, true);
      break;
    case 'king':
      skull(f, r, l, true);
      horned(f, r, l, true);
      diadem(f, r, l, false);
      mantle(f, r, l, true);
      halo(f, r, l, false);
      sword(f, r, l);
      break;
    case 'mage':
      skull(f, r, l, true);
      hood(f, r, l);
      mantle(f, r, l, false, true);
      staff(f, r, l, false);
      break;
    case 'oracle':
      helm(f, r, l, false);
      diadem(f, r, l, true);
      halo(f, r, l, true);
      mantle(f, r, l, true);
      staff(f, r, l, true);
      break;
    case 'archer':
      skull(f, r, l, false);
      hood(f, r, l);
      bow(f, r, l);
      break;
  }
  return fighterMotion(r, kind);
}
