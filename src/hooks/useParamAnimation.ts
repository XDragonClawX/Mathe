import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ParamDef, PatternId } from '../patterns/types';

import { advanceMotions, startMotion, type Motion } from '../patterns/parameterMotion';

/** Höchstens so oft je Sekunde neu bauen lassen (schont schwere Modelle) */
const MAX_UPDATES_PER_S = 20;

/**
 * Lässt Regler automatisch zwischen Minimum und Maximum pendeln, damit man
 * sieht, wie sich eine Form verwandelt. Beginnt beim aktuellen Wert.
 */
export function useParamAnimation(
  patternId: PatternId,
  params: ParamDef[],
  valuesRef: React.MutableRefObject<Record<string, number>>,
  onChange: (changes: Record<string, number>) => void
) {
  const [animated, setAnimated] = useState<ReadonlySet<string>>(() => new Set());
  const running = useRef<Map<string, Motion>>(new Map());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Beim Modellwechsel alles anhalten
  useLayoutEffect(() => {
    if (!running.current.size) return;
    running.current.clear();
    setAnimated(new Set());
  }, [patternId]);

  const toggle = useCallback(
    (key: string) => {
      const param = paramsRef.current.find((p) => p.key === key);
      if (!param || param.max <= param.min) return;
      if (running.current.has(key)) {
        running.current.delete(key);
      } else {
        // Phase so wählen, dass die Bewegung beim aktuellen Wert beginnt
        const v = valuesRef.current[key] ?? param.defaultValue;
        running.current.set(key, startMotion(param, v, performance.now()));
      }
      setAnimated(new Set(running.current.keys()));
    },
    [valuesRef]
  );

  const stop = useCallback((key: string) => {
    if (!running.current.delete(key)) return;
    setAnimated(new Set(running.current.keys()));
  }, []);

  useEffect(() => {
    if (animated.size === 0) return;
    let frame = 0;
    let lastEmit = 0;
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - lastEmit < 1000 / MAX_UPDATES_PER_S) return;
      lastEmit = now;
      const changes = advanceMotions(paramsRef.current, running.current, now);
      if (changes) onChangeRef.current(changes);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [animated]);

  const stopAll = useCallback(() => {
    if (running.current.size === 0) return;
    running.current.clear();
    setAnimated(new Set());
  }, []);

  return { animated, toggle, stop, stopAll };
}
