import { useCallback, useSyncExternalStore } from 'react';

/** Helle Oberfläche (Beamer) oder dunkel. Gespeichert wird nur diese Anzeige-Einstellung. */
export type UiTheme = 'dark' | 'light';
const KEY = 'phiraum.uiTheme';
const listeners = new Set<() => void>();

function read(): UiTheme {
  try { return localStorage.getItem(KEY) === 'light' ? 'light' : 'dark'; } catch { return 'dark'; }
}

export function applyUiTheme(theme: UiTheme = read()) {
  document.documentElement.dataset.theme = theme;
}

export function useUiTheme() {
  const theme = useSyncExternalStore(
    cb => { listeners.add(cb); return () => listeners.delete(cb); },
    () => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark') as UiTheme,
  );
  const toggle = useCallback(() => {
    const next: UiTheme = theme === 'light' ? 'dark' : 'light';
    try { localStorage.setItem(KEY, next); } catch { /* privat */ }
    applyUiTheme(next);
    listeners.forEach(l => l());
  }, [theme]);
  return { theme, toggle };
}
