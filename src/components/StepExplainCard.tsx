import React from 'react';
import { Footprints, Pause, Play, RotateCcw, Spline, X } from 'lucide-react';
import { PaletteConfig } from '../patterns/types';
import { seedTurn } from '../patterns/phyllotaxis';

interface StepExplainCardProps {
  seed: number;
  count: number;
  done: boolean;
  angle: number;
  playing: boolean;
  palette: PaletteConfig;
  shiftX: number;
  bottom: number;
  onTogglePlaying: () => void;
  onRestart: () => void;
  onShowSpirals: () => void;
  onExit: () => void;
}

const fmt = (v: number, d = 1) =>
  v.toLocaleString('de-DE', { minimumFractionDigits: 0, maximumFractionDigits: d });

const buttonClass =
  'inline-flex items-center gap-1.5 min-h-10 px-3 text-xs font-medium rounded-lg transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40';

/** Erklärkarte zum Modus „Samen für Samen“ im Fibonacci-Modell. */
export const StepExplainCard: React.FC<StepExplainCardProps> = ({
  seed,
  count,
  done,
  angle,
  playing,
  palette,
  shiftX,
  bottom,
  onTogglePlaying,
  onRestart,
  onShowSpirals,
  onExit,
}) => {
  // Samen 1 liegt bei 0°, jeder weitere ist um den Winkel weitergedreht
  const turns = seedTurn(seed - 1, angle);
  const early = seed <= 34;

  let body: React.ReactNode;
  if (done) {
    body = (
      <p>
        Alle {count} Samen liegen nach derselben Regel. Bei {fmt(angle, 2)}° pro Schritt
        entstehen charakteristische Reihen. Vergleiche 135° mit 137,5° und zähle
        die Richtungen, in denen sich die Samen anordnen.
      </p>
    );
  } else if (seed === 1) {
    body = <p>Der erste Samen sitzt nahe der Mitte. Gleich dreht sich der Arm weiter.</p>;
  } else if (early) {
    body = (
      <>
        <p className="font-mono-math text-[14px] text-neutral-100">
          {seed - 1} × {fmt(angle, 2)}° = {fmt(turns.total)}°
          {turns.turns > 0 && (
            <>
              {' '}= {turns.turns} {turns.turns === 1 ? 'Drehung' : 'Drehungen'} +{' '}
              {fmt(turns.rest)}°
            </>
          )}
        </p>
        <p>
          Nach jeder Drehung geht es ein Stück nach außen. Der Abstand zur Mitte
          ist hier proportional zu √{fmt(seed - 0.5)}.
        </p>
      </>
    );
  } else {
    body = (
      <p>
        Jetzt geht es schneller, die Regel bleibt dieselbe. Achte darauf, wie
        aus einzelnen Samen Spiralen werden.
      </p>
    );
  }

  return (
    <div
      className="pointer-events-none fixed z-20 left-1/2 w-[calc(100vw-24px)] max-w-md"
      style={{ bottom, transform: `translateX(calc(-50% + ${shiftX}px))` }}
    >
      <section
        aria-label="Erklärung: Samen für Samen"
        className="pointer-events-auto phi-glass-surface rounded-2xl px-4 py-3 text-left"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Footprints
              className="w-3.5 h-3.5 shrink-0"
              aria-hidden="true"
              style={{ color: palette.accentHex }}
            />
            <span
              className="text-[12px] font-medium uppercase tracking-wider"
              style={{ color: palette.accentHex }}
            >
              Samen für Samen
            </span>
          </div>
          <span className="font-mono-math text-[12px] text-neutral-400">
            {seed} / {count}
          </span>
        </div>

        <h2 className="mt-1.5 font-display text-lg font-semibold text-white">
          {done ? 'Die Blume ist fertig' : `Samen ${seed}`}
        </h2>
        <p className="sr-only" aria-live="polite">
          {done ? 'Die Blume ist fertig.' : seed === 1 ? 'Erklärung gestartet.' : ''}
        </p>
        <div className="mt-1 space-y-1 text-[14px] leading-relaxed text-neutral-300">
          {body}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {done ? (
            <>
              <button
                type="button"
                onClick={onShowSpirals}
                className={`${buttonClass} bg-white/[0.12] hover:bg-white/[0.2] text-white`}
              >
                <Spline className="w-3.5 h-3.5" aria-hidden="true" />
                Spiralen zählen
              </button>
              <button
                type="button"
                onClick={onRestart}
                className={`${buttonClass} text-neutral-300 hover:bg-white/[0.08]`}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Nochmal
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onTogglePlaying}
              className={`${buttonClass} bg-white/[0.12] hover:bg-white/[0.2] text-white`}
            >
              {playing ? (
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              {playing ? 'Anhalten' : 'Weiter'}
            </button>
          )}
          <button
            type="button"
            onClick={onExit}
            className={`${buttonClass} ml-auto text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.08]`}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            Beenden
          </button>
        </div>
      </section>
    </div>
  );
};
