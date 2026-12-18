import { useCallback, useEffect, useRef, useState } from 'react';
import { ParamDef, PatternId } from '../patterns/types';

/** Dauer für einmal hin und zurück über den ganzen Reglerbereich */
const PERIOD_S = 12;
/** Höchstens so oft je Sekunde neu bauen lassen (schont schwere Modelle) */
const MAX_UPDATES_PER_S = 20;

interface Running {
  start: number;
  phase: number;
  last: number;
}

/**
 * Lässt Regler automatisch zwischen Minimum und Maximum pendeln, damit man
 * sieht, wie sich eine Form verwandelt. Beginnt beim aktuellen Wert.
 */
export function useParamAnimation(
  patternId: PatternId,
  params: ParamDef[],
  valuesRef: React.MutableRefObject<Record<string, number>>,
  onChange: (key: string, value: number) => void
) {
  const [animated, setAnimated] = useState<ReadonlySet<string>>(() => new Set());
  const running = useRef<Map<string, Running>>(new Map());
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const paramsRef = useRef(params);
  paramsRef.current = params;

  // Beim Modellwechsel alles anhalten
  useEffect(() => {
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
        const u = Math.min(1, Math.max(0, (v - param.min) / (param.max - param.min)));
        running.current.set(key, {
          start: performance.now(),
          phase: Math.acos(1 - 2 * u),
          last: v,
        });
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
      for (const [key, run] of running.current) {
        const param = paramsRef.current.find((p) => p.key === key);
        if (!param) continue;
        const angle = run.phase + ((now - run.start) / 1000 / PERIOD_S) * Math.PI * 2;
        const u = 0.5 - 0.5 * Math.cos(angle);
        let v = param.min + (param.max - param.min) * u;
        if (param.step > 0) {
          v = param.min + Math.round((v - param.min) / param.step) * param.step;
        }
        v = Math.min(param.max, Math.max(param.min, Number(v.toFixed(6))));
        if (v !== run.last) {
          run.last = v;
          onChangeRef.current(key, v);
        }
      }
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
