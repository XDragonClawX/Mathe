import {
  FOURIER_OVERTONE_KEYS,
  PATTERN_MAP,
  PatternDef,
  PatternId,
  sanitizePatternValues,
} from '../patterns/types';

export interface ParamBookmark {
  id: string;
  patternId: PatternId;
  name: string;
  values: Record<string, number>;
  createdAt: number;
}

const STORAGE_KEY = 'phiraum-param-bookmarks-v1';

export type BookmarkStore = Partial<Record<PatternId, ParamBookmark[]>>;

export function loadBookmarks(): BookmarkStore {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    // Gespeicherte Daten können aus älteren Versionen stammen oder beschädigt
    // sein: unbekannte Modelle verwerfen, Werte prüfen.
    const store: BookmarkStore = {};
    for (const [pid, list] of Object.entries(parsed as Record<string, unknown>)) {
      if (!(pid in PATTERN_MAP) || !Array.isArray(list)) continue;
      const id = pid as PatternId;
      store[id] = list
        .filter(
          (b): b is ParamBookmark =>
            !!b && typeof b === 'object' && typeof (b as ParamBookmark).id === 'string'
        )
        .map((b) => ({
          ...b,
          patternId: id,
          name: typeof b.name === 'string' ? b.name : 'Lesezeichen',
          values: sanitizePatternValues(id, b.values),
        }));
    }
    return store;
  } catch {
    return {};
  }
}

export function saveBookmarks(store: BookmarkStore): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function createBookmarkId(): string {
  return `bm-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function valuesMatchBookmark(
  pattern: PatternDef,
  current: Record<string, number>,
  saved: Record<string, number>
): boolean {
  const keys = pattern.params.map((p) => p.key);
  if (pattern.id === 'fourier') {
    keys.push(...FOURIER_OVERTONE_KEYS);
  }
  for (const key of keys) {
    const a = current[key];
    const b = saved[key];
    if (typeof a !== 'number' || typeof b !== 'number') continue;
    if (Math.abs(a - b) > 1e-3) return false;
  }
  return true;
}

export function summarizeBookmarkValues(
  pattern: PatternDef,
  values: Record<string, number>
): string {
  return pattern.params
    .map((p) => {
      const v = values[p.key] ?? p.defaultValue;
      const dec = p.decimals ?? 0;
      const formatted = v.toFixed(dec).replace('.', ',');
      return `${formatted}${p.unit ?? ''}`;
    })
    .join(' · ');
}
