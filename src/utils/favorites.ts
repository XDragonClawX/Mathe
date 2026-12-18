import { PATTERN_MAP, PatternId } from '../patterns/types';

const FAVORITES_KEY = 'phiraum-favorites-v1';

export function loadFavorites(): PatternId[] {
  try {
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (id): id is PatternId =>
        typeof id === 'string' &&
        Object.prototype.hasOwnProperty.call(PATTERN_MAP, id)
    );
  } catch {
    return [];
  }
}

export function saveFavorites(ids: PatternId[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage quota errors
  }
}

export function toggleFavoriteId(
  current: PatternId[],
  id: PatternId
): PatternId[] {
  const next = current.includes(id)
    ? current.filter((item) => item !== id)
    : [id, ...current];
  saveFavorites(next);
  return next;
}
