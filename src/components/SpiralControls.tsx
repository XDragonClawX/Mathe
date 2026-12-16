import React, { CSSProperties } from 'react';
import { FlipHorizontal2, RotateCw, Target } from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

export interface SpiralSettings {
  rotationDeg: number;
  mirrored: boolean;
  centerMode: 'pole' | 'frame';
  showSubdivision: boolean;
  showGoldenRays: boolean;
  scalePct: number;
  opacityPct: number;
}

export const DEFAULT_SPIRAL_SETTINGS: SpiralSettings = {
  rotationDeg: 0,
  mirrored: false,
  centerMode: 'frame',
  showSubdivision: true,
  showGoldenRays: false,
  scalePct: 92,
  opacityPct: 72,
};

interface SpiralControlsProps {
  visible: boolean;
  settings: SpiralSettings;
  palette: PaletteConfig;
  onToggleVisible: () => void;
  onChange: (next: SpiralSettings) => void;
}

const chipClass = (active: boolean) =>
  `inline-flex items-center gap-1 min-h-11 sm:min-h-7 px-2 rounded-md text-[11px] transition-colors cursor-pointer whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
    active
      ? 'bg-white/[0.12] text-white'
      : 'text-neutral-400 hover:bg-white/[0.08] hover:text-white'
  }`;

/** φ spiral toggle plus its calibration controls. */
export const SpiralControls: React.FC<SpiralControlsProps> = ({
  visible,
  settings,
  palette,
  onToggleVisible,
  onChange,
}) => {
  const update = (patch: Partial<SpiralSettings>) =>
    onChange({ ...settings, ...patch });

  const slider = (
    label: string,
    key: 'scalePct' | 'opacityPct',
    min: number,
    max: number
  ) => (
    <label className="w-full flex items-center gap-2.5 text-[11px] text-neutral-400 whitespace-nowrap">
      <span className="w-14 shrink-0">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={1}
        value={settings[key]}
        onChange={(e) => update({ [key]: Number(e.target.value) })}
        aria-label={`${label} der Goldenen Spirale`}
        className="phi-slider flex-1 min-w-0"
        style={
          {
            '--slider-accent': palette.accentHex,
            '--slider-progress': `${((settings[key] - min) / (max - min)) * 100}%`,
          } as CSSProperties
        }
      />
    </label>
  );

  return (
    <div
      role="group"
      aria-label="Goldene Spirale"
      className="pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center gap-x-2 gap-y-1.5"
    >
      <button
        type="button"
        aria-pressed={visible}
        onClick={onToggleVisible}
        title={visible ? 'Goldene Spirale ausblenden (G)' : 'Goldene Spirale einblenden (G)'}
        className={chipClass(visible)}
        style={
          visible
            ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}66` }
            : undefined
        }
      >
        <svg
          viewBox="0 0 16 16"
          className="w-3.5 h-3.5"
          fill="none"
          stroke={palette.accentHex}
          strokeWidth={1.5}
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M2 13.5 C2 6.8 6.8 2 13.5 2 C13.5 8 9.2 12.2 4.5 12.2 C2.8 12.2 2 10.7 2 9.2 C2 6.4 4.4 4.5 7 4.5 C9.2 4.5 10.5 6 10.5 7.8 C10.5 9.2 9.4 10 8.2 10 C7.3 10 6.8 9.3 6.8 8.6" />
        </svg>
        <span>φ-Spirale</span>
      </button>

      {visible && (
        <>
          <button
            type="button"
            onClick={() => update({ rotationDeg: (settings.rotationDeg + 90) % 360 })}
            title="Um 90° drehen"
            aria-label={`Um 90 Grad drehen (aktuell ${settings.rotationDeg} Grad)`}
            className={chipClass(false)}
          >
            <RotateCw className="w-3 h-3" aria-hidden="true" />
            <span className="font-mono-math">{settings.rotationDeg}°</span>
          </button>
          <button
            type="button"
            aria-pressed={settings.mirrored}
            onClick={() => update({ mirrored: !settings.mirrored })}
            title="Horizontal spiegeln"
            className={chipClass(settings.mirrored)}
          >
            <FlipHorizontal2 className="w-3 h-3" aria-hidden="true" />
            <span>Spiegeln</span>
          </button>
          <button
            type="button"
            onClick={() =>
              update({ centerMode: settings.centerMode === 'frame' ? 'pole' : 'frame' })
            }
            title="Zentrierung zwischen Goldenem Auge und Rechteck wechseln"
            className={chipClass(settings.centerMode === 'pole')}
          >
            <Target className="w-3 h-3" aria-hidden="true" />
            <span>{settings.centerMode === 'pole' ? 'Auge' : 'Rechteck'}</span>
          </button>
          <button
            type="button"
            aria-pressed={settings.showSubdivision}
            onClick={() => update({ showSubdivision: !settings.showSubdivision })}
            title="Goldenes Rechteck ein-/ausblenden"
            className={chipClass(settings.showSubdivision)}
          >
            Quadrate
          </button>
          <button
            type="button"
            aria-pressed={settings.showGoldenRays}
            onClick={() => update({ showGoldenRays: !settings.showGoldenRays })}
            title="137,508° Strahlen & φ-Ringe ein-/ausblenden"
            className={chipClass(settings.showGoldenRays)}
          >
            137,5°
          </button>
          {slider('Größe', 'scalePct', 45, 145)}
          {slider('Deckkraft', 'opacityPct', 25, 100)}
        </>
      )}
    </div>
  );
};
