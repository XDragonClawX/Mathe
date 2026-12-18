import { useCallback, useRef, useState } from 'react';
import { MathSceneController } from '../engine/MathSceneController';
import { GuidedTour } from '../patterns/tours';
import {
  AllPatternValues,
  PaletteId,
  PatternId,
  sanitizePatternValues,
} from '../patterns/types';

interface ActiveTour {
  tour: GuidedTour;
  stepIndex: number;
  autoAdvance: boolean;
}

interface Options {
  allValuesRef: React.MutableRefObject<AllPatternValues>;
  setAllValues: (values: AllPatternValues) => void;
  controllerRef: React.MutableRefObject<MathSceneController | null>;
  selectPatternRef: React.MutableRefObject<
    (id: PatternId, updateUrl?: boolean, clearTour?: boolean) => void
  >;
  selectPaletteRef: React.MutableRefObject<(id: PaletteId) => void>;
  /** Menü schließen, wenn eine Tour startet */
  onStart: () => void;
}

/** Geführte Touren: Stationen mit Modell, Werten, Farbe und Kamera. */
export function useTours({
  allValuesRef,
  setAllValues,
  controllerRef,
  selectPatternRef,
  selectPaletteRef,
  onStart,
}: Options) {
  const [activeTour, setActiveTour] = useState<ActiveTour | null>(null);
  const activeTourRef = useRef(activeTour);
  activeTourRef.current = activeTour;
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  const applyTourStop = useCallback(
    (tour: GuidedTour, idx: number) => {
      const stop = tour.stops[idx];
      if (!stop) return;
      if (stop.paletteId) {
        selectPaletteRef.current(stop.paletteId);
      }
      if (stop.values) {
        const merged = sanitizePatternValues(stop.patternId, {
          ...allValuesRef.current[stop.patternId],
          ...stop.values,
        });
        allValuesRef.current = {
          ...allValuesRef.current,
          [stop.patternId]: merged,
        };
        setAllValues(allValuesRef.current);
      }
      selectPatternRef.current(stop.patternId, false, false);
      if (stop.cameraPreset && stop.cameraPreset !== 'default') {
        const preset = stop.cameraPreset;
        requestAnimationFrame(() => {
          controllerRef.current?.applyCameraPreset(preset);
        });
      }
    },
    [allValuesRef, setAllValues, controllerRef, selectPatternRef, selectPaletteRef]
  );

  const handleStartTour = useCallback(
    (tour: GuidedTour, startIndex = 0) => {
      if (!tour.stops[startIndex]) return;
      onStartRef.current();
      setActiveTour({ tour, stepIndex: startIndex, autoAdvance: false });
      applyTourStop(tour, startIndex);
    },
    [applyTourStop]
  );

  const handleStepTour = useCallback(
    (delta: -1 | 1) => {
      const cur = activeTourRef.current;
      if (!cur) return;
      const len = cur.tour.stops.length;
      const nextIdx = (cur.stepIndex + delta + len) % len;
      setActiveTour({ ...cur, stepIndex: nextIdx });
      applyTourStop(cur.tour, nextIdx);
    },
    [applyTourStop]
  );

  const handleJumpTour = useCallback(
    (idx: number) => {
      const cur = activeTourRef.current;
      if (!cur) return;
      const clamped = Math.max(0, Math.min(cur.tour.stops.length - 1, idx));
      setActiveTour({ ...cur, stepIndex: clamped });
      applyTourStop(cur.tour, clamped);
    },
    [applyTourStop]
  );

  const handleToggleTourAutoAdvance = useCallback(() => {
    setActiveTour((prev) =>
      prev ? { ...prev, autoAdvance: !prev.autoAdvance } : null
    );
  }, []);

  const handleExitTour = useCallback(() => setActiveTour(null), []);

  return {
    activeTour,
    setActiveTour,
    handleStartTour,
    handleStepTour,
    handleJumpTour,
    handleToggleTourAutoAdvance,
    handleExitTour,
  };
}
