import { useCallback, useSyncExternalStore } from 'react';

/** Schalter „Aufgaben“: gilt für die ganze App und wird als Anzeige-Einstellung gemerkt. */
const KEY = 'phiraum.tasks';
const listeners = new Set<() => void>();

function read(): boolean {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
}

export function useTasksEnabled() {
  const enabled = useSyncExternalStore(cb => { listeners.add(cb); return () => listeners.delete(cb); }, read);
  const toggle = useCallback(() => {
    try { localStorage.setItem(KEY, read() ? 'off' : 'on'); } catch { /* privat */ }
    listeners.forEach(l => l());
  }, []);
  return { enabled, toggle };
}

/** Unterrichtslink: Aufgaben sicher einschalten, ohne den Schalter umzudrehen. */
export function enableTasks() {
  try { localStorage.setItem(KEY, 'on'); } catch { /* privat */ }
  listeners.forEach(l => l());
}
