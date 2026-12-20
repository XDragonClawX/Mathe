/**
 * Lernfortschritt (Wiederholungen, gelöste Aufgaben, Entdeckungen, Notizen) gilt nur
 * für die laufende Sitzung. Nach dem Neuladen beginnt jede Person frisch; im Browser
 * wird nichts davon gespeichert.
 */
const memory = new Map<string, string>();

export const sessionMemory = {
  getItem: (key: string): string | null => memory.get(key) ?? null,
  setItem: (key: string, value: string): void => { memory.set(key, value); },
  removeItem: (key: string): void => { memory.delete(key); },
};

/** Schlüssel, unter denen frühere Versionen Lernfortschritt dauerhaft gespeichert haben. */
const STORED_PROGRESS_KEYS = [
  'phiraum.review.v1',
  'phiraum.research.v1',
  'phiraum.explored.v1',
  'phiraum.discoveries.v1',
  'phiraum.quiz.v1',
  'phiraum.notes.v1',
];

/** Entfernt alten, dauerhaft gespeicherten Lernfortschritt aus dem Browser. */
export function purgeStoredProgress(): void {
  try {
    for (const key of STORED_PROGRESS_KEYS) window.localStorage.removeItem(key);
  } catch { /* Speicher nicht verfügbar */ }
}
