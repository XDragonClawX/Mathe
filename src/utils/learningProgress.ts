import { REVIEW_KEY } from './reviews';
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
    if (Object.prototype.hasOwnProperty.call(PATTERN_MAP, item)) result.add(item as PatternId);
  }
  return result;
}

export function saveExploredModels(ids: ReadonlySet<PatternId>): void {
  writeStorage(EXPLORED_STORAGE_KEY, [...ids]);
}

export function loadDiscoveries(): Set<PatternId> {
  const result = new Set<PatternId>();
  for (const item of readStorageArray(DISCOVERIES_STORAGE_KEY)) {
    if (Object.prototype.hasOwnProperty.call(PATTERN_MAP, item)) result.add(item as PatternId);
  }
  return result;
}

export function saveDiscoveries(ids: ReadonlySet<PatternId>): void {
  writeStorage(DISCOVERIES_STORAGE_KEY, [...ids]);
}

export function loadSolvedQuiz(): Set<string> {
  return new Set(readStorageArray(QUIZ_STORAGE_KEY));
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
        if (Object.prototype.hasOwnProperty.call(PATTERN_MAP, k) && typeof v === 'string' && v.trim().length > 0) {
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

const RESEARCH_KEY = 'phiraum.research.v1';
export function loadResearch(): Set<string> {
  return new Set(readStorageArray(RESEARCH_KEY));
}
export function saveResearch(results: ReadonlySet<string>): boolean {
  try {
    window.localStorage.setItem(RESEARCH_KEY, JSON.stringify([...results]));
    return true;
  } catch { return false; }
}

export function clearLearningStorage(): void {
  try {
    window.localStorage.removeItem(REVIEW_KEY);
    window.localStorage.removeItem(RESEARCH_KEY);
    window.localStorage.removeItem(EXPLORED_STORAGE_KEY);
    window.localStorage.removeItem(DISCOVERIES_STORAGE_KEY);
    window.localStorage.removeItem(QUIZ_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}
