import { useCallback, useEffect, useRef, useState } from 'react';
import { PresentationSettings } from '../components/Presentation';
import { MODEL_CATEGORIES, PATTERN_ORDER } from '../patterns/categories';
import { PatternId } from '../patterns/types';

interface Options {
  patternIdRef: React.MutableRefObject<PatternId>;
  selectPatternRef: React.MutableRefObject<(id: PatternId, updateUrl?: boolean) => void>;
  /** Menüs schließen, bevor die Vorführung beginnt */
  onStart: () => void;
}

/** Vollbild und Vorführmodus (automatisch wechselnde Modelle). */
export function usePresentation({ patternIdRef, selectPatternRef, onStart }: Options) {
  const [fullscreen, setFullscreen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  const [presentation, setPresentation] = useState<PresentationSettings>({
    group: '',
    seconds: 20,
    flight: true,
  });
  // Whether the presentation opened fullscreen itself and has to close it
  const ownFullscreenRef = useRef(false);
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  const toggleFullscreen = useCallback(() => {
    ownFullscreenRef.current = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen?.().catch(() => {});
  }, []);

  const endPresentation = useCallback(() => {
    setPresenting(false);
    if (ownFullscreenRef.current && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    ownFullscreenRef.current = false;
  }, []);

  const stepPresentation = useCallback(
    (step: 1 | -1) => {
      const ids =
        MODEL_CATEGORIES.find((c) => c.label === presentation.group)?.ids ??
        PATTERN_ORDER;
      const index = ids.indexOf(patternIdRef.current);
      const next = index < 0 ? 0 : (index + step + ids.length) % ids.length;
      // No history entries, otherwise Back would replay the whole show
      selectPatternRef.current(ids[next], false);
    },
    [presentation.group, patternIdRef, selectPatternRef]
  );

  const startPresentation = useCallback(() => {
    onStartRef.current();
    setPresenting(true);
    const group = MODEL_CATEGORIES.find((c) => c.label === presentation.group);
    if (group && !group.ids.includes(patternIdRef.current)) stepPresentation(1);
    // iPhones have no fullscreen for web pages, the show runs anyway
    if (!document.fullscreenElement && document.fullscreenEnabled) {
      ownFullscreenRef.current = true;
      document.documentElement.requestFullscreen().catch(() => {
        ownFullscreenRef.current = false;
      });
    }
  }, [presentation.group, patternIdRef, stepPresentation]);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = document.fullscreenElement !== null;
      setFullscreen(active);
      // Esc leaves fullscreen without a key event
      if (!active && ownFullscreenRef.current) {
        ownFullscreenRef.current = false;
        setPresenting(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () =>
      document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  return {
    fullscreen,
    presenting,
    presentation,
    setPresentation,
    toggleFullscreen,
    startPresentation,
    endPresentation,
    stepPresentation,
  };
}
