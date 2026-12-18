import { useCallback, useEffect, useRef, useState } from 'react';
import { PatternId } from '../patterns/types';

type Values = Record<string, number>;

interface Stacks {
  undo: Values[];
  redo: Values[];
}

/** Änderungen, die schneller aufeinander folgen, zählen als ein Schritt (Regler ziehen). */
const GROUP_MS = 600;
const MAX_STEPS = 60;

function sameValues(a: Values, b: Values): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((k) => a[k] === b[k]);
}

/**
 * Rückgängig und Wiederholen für die Reglerwerte, getrennt je Modell.
 * Beobachtet die Werte, statt jede Änderungsquelle einzeln anzubinden: Regler,
 * Zurücksetzen, Lesezeichen, Touren und Ziehen im Modell landen alle hier.
 */
export function useValueHistory(
  patternId: PatternId,
  values: Values,
  applyValues: (id: PatternId, target: Values) => void,
  /** Läuft eine Regler-Animation, zählt sie als ein einziger Schritt */
  continuous = false
) {
  const stacks = useRef<Partial<Record<PatternId, Stacks>>>({});
  const prev = useRef<{ id: PatternId; values: Values }>({ id: patternId, values });
  const lastChange = useRef(-Infinity);
  const ignoreUntil = useRef(0);
  const [, setVersion] = useState(0);
  const continuousPushed = useRef(false);
  if (!continuous) continuousPushed.current = false;

  const stackFor = (id: PatternId): Stacks =>
    (stacks.current[id] ??= { undo: [], redo: [] });

  useEffect(() => {
    const before = prev.current;
    prev.current = { id: patternId, values };
    if (before.id !== patternId) {
      lastChange.current = -Infinity;
      ignoreUntil.current = 0;
      continuousPushed.current = false;
      return;
    }
    if (before.values === values) return;
    if (sameValues(before.values, values)) return;
    const now = performance.now();
    // Eigene Rückgängig-Animation nicht als neue Änderung zählen
    if (now < ignoreUntil.current) return;
    const startsGroup = continuous
      ? !continuousPushed.current
      : now - lastChange.current > GROUP_MS;
    if (continuous) continuousPushed.current = true;
    if (startsGroup) {
      const st = stackFor(patternId);
      st.undo.push(before.values);
      if (st.undo.length > MAX_STEPS) st.undo.shift();
      st.redo = [];
      setVersion((v) => v + 1);
    }
    lastChange.current = now;
  }, [patternId, values, continuous]);

  const step = useCallback(
    (from: 'undo' | 'redo') => {
      const st = stackFor(patternId);
      const target = st[from].pop();
      if (!target) return;
      (from === 'undo' ? st.redo : st.undo).push(prev.current.values);
      ignoreUntil.current = performance.now() + 450;
      lastChange.current = -Infinity;
      applyValues(patternId, target);
      setVersion((v) => v + 1);
    },
    // stackFor liest nur die Ref
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [patternId, applyValues]
  );

  const current = stacks.current[patternId];
  return {
    canUndo: (current?.undo.length ?? 0) > 0,
    canRedo: (current?.redo.length ?? 0) > 0,
    undo: useCallback(() => step('undo'), [step]),
    redo: useCallback(() => step('redo'), [step]),
  };
}
