import React from 'react';
import { RotateCcw } from 'lucide-react';
import { BloomConfig, DEFAULT_BLOOM_CONFIG } from '../engine/MathSceneController';
import { PaletteConfig } from '../patterns/types';
import { NumericParamControl } from './NumericParamControl';

interface BloomPreset {
  id: string;
  label: string;
  config: Omit<BloomConfig, 'enabled'>;
}

const BLOOM_PRESETS: BloomPreset[] = [
  {
    id: 'subtle',
    label: 'Dezent',
    config: { strength: 0.42, radius: 0.36, threshold: 0.56, exposure: 1.1 },
  },
  {
    id: 'balanced',
    label: 'Ausgewogen',
    config: {
      strength: DEFAULT_BLOOM_CONFIG.strength,
      radius: DEFAULT_BLOOM_CONFIG.radius,
      threshold: DEFAULT_BLOOM_CONFIG.threshold,
      exposure: DEFAULT_BLOOM_CONFIG.exposure,
    },
  },
  {
    id: 'intense',
    label: 'Intensiv',
    config: { strength: 1.35, radius: 0.72, threshold: 0.22, exposure: 1.24 },
  },
];

interface BloomSettingsProps {
  config: BloomConfig;
  palette: PaletteConfig;
  onChange: (next: BloomConfig) => void;
}

/** Glow presets and sliders, embedded in the view menu. */
export const BloomSettings: React.FC<BloomSettingsProps> = ({
  config,
  palette,
  onChange,
}) => {
  const update = (patch: Partial<BloomConfig>) => {
    onChange({ ...config, ...patch });
  };

  return (
    <div
      className="rounded-xl bg-white/[0.03] p-2.5"
      style={{ '--slider-accent': palette.accentHex } as React.CSSProperties}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Glow-Vorlagen"
          className="flex items-center gap-1"
        >
          {BLOOM_PRESETS.map((preset) => {
            const isMatch =
              Math.abs(config.strength - preset.config.strength) < 0.02 &&
              Math.abs(config.radius - preset.config.radius) < 0.02 &&
              Math.abs(config.threshold - preset.config.threshold) < 0.02;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ enabled: true, ...preset.config })}
                aria-pressed={isMatch && config.enabled}
                className={`px-2 py-1 text-[12px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
                  isMatch && config.enabled
                    ? 'bg-white/[0.14] text-white'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.06]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct-Manipulation Post-Processing Parameters (with Keyboard Entry) */}
      <div
        className={`mt-3 space-y-2.5 transition-opacity ${
          config.enabled ? 'opacity-100' : 'opacity-45'
        }`}
      >
        <NumericParamControl
          id="slider-bloom-strength"
          label="Intensität"
          value={config.strength}
          min={0}
          max={2.5}
          step={0.05}
          decimals={2}
          accentHex={palette.accentHex}
          onChange={(strength) => update({ strength, enabled: true })}
        />

        <NumericParamControl
          id="slider-bloom-radius"
          label="Streuung (Radius)"
          value={config.radius}
          min={0}
          max={1.2}
          step={0.02}
          decimals={2}
          accentHex={palette.accentHex}
          onChange={(radius) => update({ radius, enabled: true })}
        />

        <NumericParamControl
          id="slider-bloom-threshold"
          label="Schwellwert"
          value={config.threshold}
          min={0}
          max={1}
          step={0.02}
          decimals={2}
          accentHex={palette.accentHex}
          onChange={(threshold) => update({ threshold, enabled: true })}
        />

        <NumericParamControl
          id="slider-bloom-exposure"
          label="Belichtung"
          value={config.exposure}
          min={0.6}
          max={1.8}
          step={0.02}
          decimals={2}
          accentHex={palette.accentHex}
          onChange={(exposure) => update({ exposure })}
        />
      </div>

      <div className="mt-2.5 flex justify-end">
        <button
          type="button"
          onClick={() =>
            onChange({ ...DEFAULT_BLOOM_CONFIG, enabled: config.enabled })
          }
          className="inline-flex items-center gap-1.5 min-h-7 px-2 rounded-md text-[12px] text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          Standardwerte
        </button>
      </div>
    </div>
  );
};
