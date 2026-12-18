import React from 'react';
import { PATTERN_MAP, PatternId } from '../patterns/types';
import type { SceneStatus } from '../hooks/useSceneStatus';

interface SceneNoticesProps {
  patternId: PatternId;
  status: SceneStatus;
  /** Aktuelles Modell neu laden */
  onRetry: () => void;
}

/** Hinweise über der 3D-Ansicht: defektes Modell, verlorener Kontext, kein WebGL. */
export const SceneNotices: React.FC<SceneNoticesProps> = ({
  patternId,
  status,
  onRetry,
}) => {
  const { patternError, setPatternError, webglError, contextLost, contextLostLong } = status;
  return (
    <>
      {/* Hinweis, wenn ein einzelnes Modell nicht lädt oder abstürzt */}
      {patternError && patternError.id === patternId && !webglError && !contextLost && (
        <div
          role="alert"
          className="absolute left-1/2 top-20 z-30 w-[min(92vw,26rem)] -translate-x-1/2 rounded-xl border border-white/10 bg-[#0d1119]/95 p-4 text-sm text-neutral-300 shadow-xl backdrop-blur"
        >
          <p className="font-medium text-white">
            {patternError.kind === 'load'
              ? `„${PATTERN_MAP[patternError.id]?.shortLabel ?? patternError.id}“ konnte nicht geladen werden.`
              : `„${PATTERN_MAP[patternError.id]?.shortLabel ?? patternError.id}“ ist auf einen Fehler gestoßen.`}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            {patternError.kind === 'load'
              ? 'Prüfe die Internetverbindung und versuche es erneut.'
              : 'Die übrige App läuft weiter. Du kannst es erneut versuchen oder ein anderes Modell wählen.'}
          </p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              onClick={() => {
                setPatternError(null);
                onRetry();
              }}
              className="rounded-lg bg-white/15 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/25"
            >
              Erneut versuchen
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg px-3 py-1.5 text-xs text-neutral-300 hover:bg-white/10"
            >
              Seite neu laden
            </button>
            <button
              type="button"
              onClick={() => setPatternError(null)}
              aria-label="Hinweis schließen"
              className="ml-auto rounded-lg px-2 py-1.5 text-xs text-neutral-400 hover:bg-white/10"
            >
              Schließen
            </button>
          </div>
        </div>
      )}

      {/* WebGL Fallback / Context Lost Notice */}
      {(webglError || contextLost) && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#07090e]/95 px-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-display text-xl font-medium text-white">
              3D-Ansicht derzeit nicht verfügbar
            </h2>
            <p className="text-sm text-neutral-400">
              {contextLost
                ? contextLostLong
                  ? 'Die Grafikkarte hat die 3D-Ansicht nicht zurückgegeben. Lade die Seite neu, um weiterzumachen.'
                  : 'Der Grafik-Kontext wurde unterbrochen. Einen Moment, die Ansicht wird wiederhergestellt …'
                : 'Dein Browser unterstützt die benötigte WebGL-Darstellung nicht.'}
            </p>
            {contextLostLong && (
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-2 rounded-lg border border-white/15 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20"
              >
                Seite neu laden
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
