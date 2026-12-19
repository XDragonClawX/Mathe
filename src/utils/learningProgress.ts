import { PATTERN_MAP, type PatternId } from '../patterns/types';

export const EXPLORED_STORAGE_KEY = 'phiraum.explored.v1';
export const DISCOVERIES_STORAGE_KEY = 'phiraum.discoveries.v1';
export const QUIZ_STORAGE_KEY = 'phiraum.quiz.v1';
export const NOTES_STORAGE_KEY = 'phiraum.notes.v1';

export type LearningNotes = Partial<Record<PatternId, string>>;

function readStorageArray(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

function writeStorage(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota or restricted-iframe storage errors
  }
}

export function loadExploredModels(initialId: PatternId): Set<PatternId> {
  const result = new Set<PatternId>([initialId]);
  for (const item of readStorageArray(EXPLORED_STORAGE_KEY)) {
    if (item in PATTERN_MAP) result.add(item as PatternId);
  }
  return result;
}

export function saveExploredModels(ids: ReadonlySet<PatternId>): void {
  writeStorage(EXPLORED_STORAGE_KEY, [...ids]);
}

export function loadDiscoveries(): Set<PatternId> {
  const result = new Set<PatternId>();
  for (const item of readStorageArray(DISCOVERIES_STORAGE_KEY)) {
    if (item in PATTERN_MAP) result.add(item as PatternId);
  }
  return result;
}

export function saveDiscoveries(ids: ReadonlySet<PatternId>): void {
  writeStorage(DISCOVERIES_STORAGE_KEY, [...ids]);
}

export function loadSolvedQuiz(validIds: ReadonlySet<string>): Set<string> {
  const result = new Set<string>();
  for (const item of readStorageArray(QUIZ_STORAGE_KEY)) {
    if (validIds.has(item)) result.add(item);
  }
  return result;
}

export function saveSolvedQuiz(ids: ReadonlySet<string>): void {
  writeStorage(QUIZ_STORAGE_KEY, [...ids]);
}

export function loadLearningNotes(): LearningNotes {
  const result: LearningNotes = {};
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return result;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed)) {
        if (k in PATTERN_MAP && typeof v === 'string' && v.trim().length > 0) {
          result[k as PatternId] = v;
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return result;
}

export function saveLearningNotes(notes: LearningNotes): void {
  writeStorage(NOTES_STORAGE_KEY, notes);
}

export function clearLearningStorage(): void {
  try {
    window.localStorage.removeItem(EXPLORED_STORAGE_KEY);
    window.localStorage.removeItem(DISCOVERIES_STORAGE_KEY);
    window.localStorage.removeItem(QUIZ_STORAGE_KEY);
    window.localStorage.removeItem(NOTES_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
