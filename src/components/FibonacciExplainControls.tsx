import React from 'react';
import { Footprints, RotateCcw, RotateCw } from 'lucide-react';
import { SpiralMode, spiralFamilies } from '../patterns/phyllotaxis';

interface FibonacciExplainControlsProps {
  count: number;
  angle: number;
  accentHex: string;
  spiralMode: SpiralMode;
  onChangeSpiralMode: (mode: SpiralMode) => void;
  stepActive: boolean;
  onStartStep: () => void;
}

const segmentClass = (active: boolean) =>
  `inline-flex items-center justify-center gap-1 min-h-9 px-2.5 text-[12px] font-medium rounded-md transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
    active
      ? 'bg-white/[0.14] text-white'
      : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.06]'
  }`;

/** Spiralen zählen und den Erklärmodus „Samen für Samen“ starten. */
export const FibonacciExplainControls: React.FC<FibonacciExplainControlsProps> = ({
  count,
  angle,
  accentHex,
  spiralMode,
  onChangeSpiralMode,
  stepActive,
  onStartStep,
}) => {
  const families = spiralFamilies(count, angle);
  const chosen = spiralMode > 0 ? families[spiralMode - 1] : null;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={onStartStep}
        disabled={stepActive}
        className="w-full inline-flex items-center justify-center gap-2 min-h-10 px-3 text-xs font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-neutral-100 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-default focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
      >
        <Footprints className="w-3.5 h-3.5" aria-hidden="true" style={{ color: accentHex }} />
        {stepActive ? 'Erklärung läuft …' : 'Samen für Samen erklären'}
      </button>

      <div className="flex items-center justify-between gap-2">
        <span id="fib-spiral-label" className="text-[12px] font-medium text-neutral-300">
          Spiralen zählen
        </span>
        <div
          role="radiogroup"
          aria-labelledby="fib-spiral-label"
          className="flex items-center gap-0.5 rounded-lg bg-white/[0.04] p-0.5"
        >
          <button
            type="button"
            role="radio"
            aria-checked={spiralMode === 0}
            onClick={() => onChangeSpiralMode(0)}
            className={segmentClass(spiralMode === 0)}
          >
            Aus
          </button>
          {families.map((fam, idx) => {
            const mode = (idx + 1) as SpiralMode;
            const Icon = fam.clockwise ? RotateCw : RotateCcw;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={spiralMode === mode}
                aria-label={`${fam.step} Spiralen ${fam.clockwise ? 'im' : 'gegen den'} Uhrzeigersinn`}
                onClick={() => onChangeSpiralMode(mode)}
                className={segmentClass(spiralMode === mode)}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                <span className="font-mono-math">{fam.step}</span>
              </button>
            );
          })}
        </div>
      </div>

      {chosen && (
        <p className="text-[12px] leading-relaxed text-neutral-400">
          {chosen.step} Arme, von oben gesehen{' '}
          {chosen.clockwise ? 'im' : 'gegen den'} Uhrzeigersinn.{' '}
          {families[0].clockwise !== families[1].clockwise
            ? `In die andere Richtung laufen ${families[spiralMode === 1 ? 1 : 0].step}. Beides sind Fibonacci-Zahlen.`
            : 'Weicht der Winkel vom goldenen ab, zerfallen die Arme in gerade Speichen.'}
        </p>
      )}
    </div>
  );
};
