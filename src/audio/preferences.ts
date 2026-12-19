import type { SonificationMode } from './synthUtils';

export interface Mix {
  mode: SonificationMode;
  atmosphere: number;
  warmth: number;
  melody: boolean;
}

export const presets: Record<string, Mix> = {
  Entdecken: { mode: 'ambient', atmosphere: .65, warmth: 0, melody: true },
  Ruhe: { mode: 'ambient', atmosphere: .35, warmth: .8, melody: false },
  Analyse: { mode: 'direct', atmosphere: 0, warmth: 0, melody: false },
  Konzert: { mode: 'harmony', atmosphere: .8, warmth: .2, melody: true },
  'Mein Klang': { mode: 'ambient', atmosphere: .5, warmth: .4, melody: true },
};

export interface Preferences {
  selected: string;
  volume: number;
  mixes: Record<string, Mix>;
}
export interface ProfileControls {
  prefs: Preferences;
  change: (next: Preferences) => void;
  storageError: boolean;
}

export const storageKey = 'phiraum.sound.v1';

function level(n: unknown, fallback: number) {
  return typeof n === 'number' && n >= 0 && n <= 1 ? n : fallback;
}

export function loadSound(): Preferences {
  let data;
  try { data = JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { /* use defaults */ }
  const mixes: Record<string, Mix> = {};
  for (const [key, base] of Object.entries(presets)) {
    const m = data?.mixes?.[key];
    mixes[key] = {
      mode: ['ambient','direct','harmony'].includes(m?.mode) ? m.mode : base.mode,
      atmosphere: level(m?.atmosphere, base.atmosphere),
      warmth: level(m?.warmth, base.warmth),
      melody: typeof m?.melody === 'boolean' ? m.melody : base.melody,
    };
  }
  return {
    selected: Object.keys(presets).includes(data?.selected) ? data.selected : 'Entdecken',
    volume: level(data?.volume, .55), mixes,
  };
}
