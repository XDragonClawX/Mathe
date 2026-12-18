import { useEffect, useState } from 'react';
import { PatternId } from '../patterns/types';

export interface PatternErrorState {
  id: PatternId;
  kind: 'load' | 'runtime';
}

/** Zustand der 3D-Ansicht: WebGL fehlt, Kontext verloren, Modell defekt. */
export function useSceneStatus() {
  const [contextLost, setContextLost] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [patternError, setPatternError] = useState<PatternErrorState | null>(null);
  // Nach 5 s ohne Wiederherstellung den Knopf „Neu laden“ zeigen
  const [contextLostLong, setContextLostLong] = useState(false);

  useEffect(() => {
    if (!contextLost) {
      setContextLostLong(false);
      return;
    }
    const t = window.setTimeout(() => setContextLostLong(true), 5000);
    return () => window.clearTimeout(t);
  }, [contextLost]);

  return {
    contextLost,
    contextLostLong,
    webglError,
    patternError,
    setContextLost,
    setWebglError,
    setPatternError,
  };
}

export type SceneStatus = ReturnType<typeof useSceneStatus>;
