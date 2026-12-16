import React from 'react';
import { Mic, MicOff } from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

interface MicControlsProps {
  status: 'off' | 'starting' | 'on';
  error: string;
  level: number; // 0..1
  frequency: number | null; // Hz
  hint: string; // what the microphone controls in this model
  palette: PaletteConfig;
  onStart: () => void;
  onStop: () => void;
}

const chipClass = (active: boolean) =>
  `inline-flex items-center gap-1 min-h-11 sm:min-h-7 px-2 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
    active
      ? 'bg-white/[0.12] text-white'
      : 'text-neutral-400 hover:bg-white/[0.08] hover:text-white'
  }`;

/** Microphone toggle with live level and pitch readout. */
export const MicControls: React.FC<MicControlsProps> = ({
  status,
  error,
  level,
  frequency,
  hint,
  palette,
  onStart,
  onStop,
}) => {
  const on = status === 'on';
  const label =
    status === 'on' ? 'Mikrofon aus' : status === 'starting' ? 'Warte auf Freigabe …' : 'Mikrofon';
  const Icon = on ? MicOff : Mic;
  const clamped = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0));

  return (
    <div
      role="group"
      aria-label="Mikrofon"
      className="pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-x-2 gap-y-1.5"
    >
      <button
        type="button"
        aria-pressed={on}
        onClick={status === 'off' ? onStart : onStop}
        className={chipClass(on)}
        style={on ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}66` } : undefined}
      >
        <Icon className="w-3.5 h-3.5" style={{ color: palette.accentHex }} aria-hidden="true" />
        <span>{label}</span>
      </button>

      {on && (
        <>
          <div
            aria-hidden="true"
            className="w-20 h-1.5 rounded bg-white/[0.12] overflow-hidden"
          >
            <div
              className="h-full w-full origin-left rounded"
              style={{
                backgroundColor: palette.accentHex,
                transform: `scaleX(${clamped})`,
              }}
            />
          </div>
          <span className="font-mono-math text-[11px] text-neutral-300 min-w-[6ch] text-right">
            {frequency === null ? 'leise' : `${Math.round(frequency)} Hz`}
          </span>
        </>
      )}

      <p className="w-full text-[11px] text-neutral-400">
        {hint} Wird nur im Browser ausgewertet, nichts wird gespeichert oder gesendet.
      </p>

      {error !== '' && (
        <p role="alert" className="w-full text-[11px] text-red-300">
          {error}
        </p>
      )}
    </div>
  );
};
