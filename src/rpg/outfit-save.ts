import { equipment } from './catalog';
import { slots, type Progress } from './schema';
export type Outfit = Progress['worn'];
export type Saved = 'first' | 'second' | 'third';
export type Presets = Partial<Record<Saved, Outfit>>;
export const saves: Record<Saved, string> = {
  first: 'First outfit',
  second: 'Second outfit',
  third: 'Third outfit',
};
export const presetKeys = Object.keys(saves) as Saved[];

export function validOutfit(data: Progress, value: unknown): value is Outfit {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  return slots.every((slot) => {
    const item = candidate[slot];
    return (
      typeof item === 'string' &&
      data.owned.includes(item) &&
      equipment(item).slot === slot
    );
  });
}
export function sameOutfit(a: Outfit, b: Outfit) {
  return slots.every((slot) => a[slot] === b[slot]);
}
export function copyOutfit({ weapon, armor, talisman }: Outfit): Outfit {
  return { weapon, armor, talisman };
}
export function readOutfits(data: Progress, input: unknown): Presets {
  const presets: Presets = {};
  if (input && typeof input === 'object') {
    for (const key of presetKeys) {
      const saved = (input as Record<string, unknown>)[key];
      if (validOutfit(data, saved)) presets[key] = copyOutfit(saved);
    }
  }
  return presets;
}
