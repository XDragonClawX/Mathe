import React from 'react';
import { RotateCcw, X } from 'lucide-react';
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

interface BloomPanelProps {
  open: boolean;
  config: BloomConfig;
  palette: PaletteConfig;
  onChange: (next: BloomConfig) => void;
  onClose: () => void;
}

export const BloomPanel: React.FC<BloomPanelProps> = ({
  open,
  config,
  palette,
  onChange,
  onClose,
}) => {
  if (!open) return null;

  const update = (patch: Partial<BloomConfig>) => {
    onChange({ ...config, ...patch });
  };

  return (
    <aside
      aria-label="Glow und Bloom Einstellungen"
      className="fixed top-16 right-5 z-30 w-[calc(100vw-40px)] max-w-[288px] rounded-2xl bg-[#0b0e15]/95 border border-white/12 p-4"
      style={
        {
          '--slider-accent': palette.accentHex,
        } as React.CSSProperties
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
        <h2 className="font-display text-sm font-medium text-white">
          Glow &amp; Bloom
        </h2>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_BLOOM_CONFIG, enabled: config.enabled })}
            title="Auf Standardwerte zurücksetzen"
            aria-label="Glow-Werte zurücksetzen"
            className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 rounded-md text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Active Switch + Presets */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => update({ enabled: !config.enabled })}
          aria-pressed={config.enabled}
          className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
            config.enabled
              ? 'bg-white/[0.12] border-white/22 text-white'
              : 'bg-white/[0.03] border-white/10 text-neutral-400 hover:text-neutral-200'
          }`}
          style={
            config.enabled
              ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}44` }
              : undefined
          }
        >
          {config.enabled ? 'Aktiv' : 'Aus'}
        </button>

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
                className={`px-2 py-1 text-[10px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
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
        className={`mt-3.5 space-y-2.5 transition-opacity ${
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

      <p className="mt-3 pt-2.5 border-t border-white/[0.07] text-[10px] leading-relaxed text-neutral-500">
        Taste B schaltet den Effekt ein oder aus. Niedriger Schwellwert lässt mehr Linien und Knoten leuchten.
      </p>
    </aside>
  );
};
