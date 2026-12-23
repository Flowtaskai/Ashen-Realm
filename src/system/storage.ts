import type { Progress } from '../game/model';
import { newRecords } from '../game/model';
import { clamp } from '../game/math';
import { journey, propsFor } from '../game/chapters';

export interface Preferences {
  music: number;
  effects: number;
  muted: boolean;
  sensitivity: number;
  shake: boolean;
  invert: boolean;
  particles: boolean;
  shadows: boolean;
  quality: 'balanced' | 'high' | 'low';
  assist: boolean;
  hints: boolean;
  numbers: boolean;
}
export const defaults: Preferences = {
  music: 0.55,
  effects: 0.8,
  muted: false,
  sensitivity: 1,
  shake: true,
  invert: false,
  particles: true,
  shadows: true,
  quality: 'balanced',
  assist: true,
  hints: true,
  numbers: true,
};
const configKey = 'ashen.settings.1';
const saveKey = 'ashen.chronicle.1';
function read(key: string) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
export function preferences(): Preferences {
  const data = read(configKey);
  const prefs = { ...defaults };
  if (data && typeof data === 'object') {
    for (const key of Object.keys(defaults) as (keyof Preferences)[]) {
      if (typeof data[key] === typeof defaults[key])
        Object.assign(prefs, { [key]: data[key] });
    }
    prefs.music = clamp(prefs.music, 0, 1);
    prefs.effects = clamp(prefs.effects, 0, 1);
    prefs.sensitivity = clamp(prefs.sensitivity, 0.3, 2);
    if (!['low', 'balanced', 'high'].includes(prefs.quality))
      prefs.quality = 'balanced';
  }
  return prefs;
}
export function saveSettings(options: Preferences) {
  try {
    localStorage.setItem(configKey, JSON.stringify(options));
    return true;
  } catch {
    return false;
  }
}
function validNumber(value: unknown): value is number {
  return (
    typeof value === 'number' && Number.isFinite(value) && Math.abs(value) < 1e9
  );
}
export function parseSave(raw: unknown): Progress | null {
  if (!raw || typeof raw !== 'object') return null;
  const v = raw as Progress;
  if (
    v.version !== 1 ||
    ![0, 1, 2].includes(v.stage) ||
    !['story', 'standard', 'veteran'].includes(v.mode)
  )
    return null;
  if (!Number.isSafeInteger(v.cycle) || v.cycle < 0 || v.cycle > 9999)
    return null;
  if (
    !v.character ||
    typeof v.character !== 'object' ||
    Array.isArray(v.character) ||
    !('version' in v.character) ||
    v.character.version !== 1 ||
    !('chapter' in v.character) ||
    v.character.chapter !== v.stage
  )
    return null;
  if (
    !v.location ||
    !validNumber(v.location.x) ||
    !validNumber(v.location.z) ||
    !validNumber(v.hp)
  )
    return null;
  if (!Array.isArray(v.kills) || !Array.isArray(v.used) || !v.records)
    return null;
  if (typeof v.completed !== 'boolean' || !Number.isSafeInteger(v.date))
    return null;
  const validIds = journey[v.stage].patrols.map((_, i) => v.stage + '-' + i);
  const props = propsFor(v.stage).filter((p) => p.kind !== 'portal');
  const records = newRecords();
  for (const key of Object.keys(records) as (keyof typeof records)[]) {
    const n = v.records[key];
    if (validNumber(n) && n >= 0) records[key] = n;
  }
  const kills = validIds.filter((id) => v.kills.includes(id));
  if (v.completed && (v.stage !== 2 || !kills.includes(validIds.at(-1)!)))
    return null;
  return {
    version: 1,
    mode: v.mode,
    cycle: v.cycle,
    stage: v.stage,
    character: v.character,
    date: v.date,
    completed: v.completed,
    records,
    kills,
    hp: v.hp,
    location: {
      x: clamp(v.location.x, -17.6, 17.6),
      z: clamp(v.location.z, -29.6, 23.6),
    },
    used: props.filter((p) => v.used.includes(p.id)).map((p) => p.id),
  };
}
export class Saves {
  latest: Progress | null = parseSave(read(saveKey));
  persistent = true;
  store(state: Progress) {
    this.latest = state;
    try {
      localStorage.setItem(saveKey, JSON.stringify(state));
      this.persistent = true;
    } catch {
      this.persistent = false;
    }
    return this.persistent;
  }
  export() {
    if (!this.latest) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(this.latest, null, 2)], {
        type: 'application/json',
      }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Ashen-Realms-Save.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }
  async load(file: File) {
    if (file.size > 200000) return null;
    try {
      return parseSave(JSON.parse(await file.text()));
    } catch {
      return null;
    }
  }
}
