import React from 'react';
import { BarChart3, Crosshair, Music, Sparkles, Volume2, X } from 'lucide-react';
import type { PaletteConfig } from '../patterns/types';
import type { PickedItem } from '../engine/pickInspector';
import type { FactorOverlayMode } from '../engine/factor3DOverlay';

interface PointInspectorProps {
  item: PickedItem;
  palette: PaletteConfig;
  lastPlayedReadout?: string;
  show3DChart: boolean;
  chartMode: FactorOverlayMode;
  onToggle3DChart: () => void;
  onChangeChartMode: (mode: FactorOverlayMode) => void;
  onPlaySound: (item: PickedItem) => void;
  onSetProbe?: (n: number) => void;
  onClose: () => void;
}

export const PointInspector: React.FC<PointInspectorProps> = ({
  item,
  palette,
  lastPlayedReadout,
  show3DChart,
  chartMode,
  onToggle3DChart,
  onChangeChartMode,
  onPlaySound,
  onSetProbe,
  onClose,
}) => {
  const accent =
    item.kind === 'prime' && item.isPrime ? '#ffd166' : palette.accentHex;
  const canShowFactorChart =
    item.numericValue !== undefined && item.numericValue >= 2;

  return (
    <aside
      aria-label="Detail-Inspektor für 3D-Auswahl"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-30 w-[308px] sm:w-[344px] rounded-xl phi-glass-surface border border-white/[0.12] text-neutral-100 shadow-2xl overflow-hidden"
    >
      {/* Subtle optical corner L-brackets matching PhiRaum charts */}
      <span
        className="pointer-events-none absolute top-1.5 left-1.5 h-2.5 w-2.5 border-t border-l"
        style={{ borderColor: `${accent}88` }}
      />
      <span
        className="pointer-events-none absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t border-r"
        style={{ borderColor: `${accent}88` }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l"
        style={{ borderColor: `${accent}88` }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b border-r"
        style={{ borderColor: `${accent}88` }}
      />

      <div className="px-3.5 py-2.5 space-y-2.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {item.kind === 'prime' && item.isPrime ? (
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#ffd166]" aria-hidden="true" />
              ) : (
                <Crosshair className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
              )}
              <h3 className="text-[14px] font-semibold tracking-tight text-white tabular-nums truncate">
                {item.title}
              </h3>
              <span className="text-[12px] font-mono-math text-neutral-400 truncate">
                · {item.subtitle}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Inspektor schließen"
            className="rounded-md p-1 text-neutral-400 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Metrics grid */}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-white/[0.08] pt-2">
          {item.metrics.map((m) => (
            <div key={m.label} className="min-w-0">
              <div className="text-[12px] uppercase tracking-wider text-neutral-400 truncate">
                {m.label}
              </div>
              <div
                className="text-[12px] font-mono-math font-medium tabular-nums truncate"
                style={m.accent ? { color: accent } : { color: '#f1f5f9' }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Divisors list for prime models */}
        {item.divisorsText && (
          <div className="border-t border-white/[0.08] pt-1.5">
            <div className="text-[12px] uppercase tracking-wider text-neutral-400">
              Teiler
            </div>
            <div className="text-[12px] font-mono-math text-neutral-200 tabular-nums break-words leading-snug">
              {item.divisorsText}
            </div>
          </div>
        )}

        {/* 3D Floating Factor / Divisor Bar Chart Option */}
        {canShowFactorChart && (
          <div className="rounded-lg bg-white/[0.04] border border-white/[0.08] p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[12px] font-medium text-neutral-200">
                <BarChart3 className="h-3.5 w-3.5 shrink-0" style={{ color: accent }} aria-hidden="true" />
                <span>3D-Säulen über Punkt</span>
              </div>
              <button
                type="button"
                aria-pressed={show3DChart}
                onClick={onToggle3DChart}
                className={`rounded-md px-2 py-0.5 text-[12px] font-medium border transition-colors cursor-pointer ${
                  show3DChart
                    ? 'bg-white/[0.16] text-white'
                    : 'bg-transparent text-neutral-400 border-white/[0.12] hover:text-neutral-200'
                }`}
                style={
                  show3DChart
                    ? { borderColor: `${accent}88` }
                    : undefined
                }
              >
                {show3DChart ? 'Aktiv' : 'Einblenden'}
              </button>
            </div>
            {show3DChart && (
              <div className="space-y-1">
                <div className="flex items-center gap-1 rounded-md bg-black/25 p-0.5 border border-white/[0.07]">
                  {(
                    [
                      ['factors', 'Primfaktoren'],
                      ['divisors', 'Teiler'],
                    ] as const
                  ).map(([mode, label]) => {
                    const active = chartMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeChartMode(mode)}
                        className={`flex-1 py-0.5 px-1.5 rounded text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-white/[0.15] text-white'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
                <div className="text-[12px] text-neutral-400">
                  Klicke auf eine 3D-Säule, um ihren Ton zu hören.
                </div>
              </div>
            )}
          </div>
        )}

        {/* Harmonic chord readout */}
        <div className="rounded-lg bg-white/[0.04] border border-white/[0.08] px-2.5 py-1.5 space-y-0.5">
          <div className="flex items-center gap-1.5 text-[12px] uppercase tracking-wider text-neutral-400">
            <Music className="h-3 w-3 shrink-0" style={{ color: accent }} aria-hidden="true" />
            <span>Harmonische Übersetzung</span>
          </div>
          <div className="text-[12px] font-mono-math text-neutral-100 leading-snug">
            {item.chordLabel}
          </div>
          {lastPlayedReadout && (
            <div
              className="text-[12px] font-mono-math truncate"
              style={{ color: accent }}
            >
              {lastPlayedReadout}
            </div>
          )}
        </div>

        {item.note && (
          <p className="text-[12px] text-neutral-400 leading-snug">
            {item.note}
          </p>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => onPlaySound(item)}
            className="flex-1 flex items-center justify-center gap-1.5 rounded-lg py-1.5 px-2.5 text-[12px] font-medium text-neutral-950 transition-opacity hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: accent }}
          >
            <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{item.isPrime ? 'Reinen Kern hören' : 'Akkord hören'}</span>
          </button>
          {item.patternId === 'primeCount' &&
            item.numericValue !== undefined &&
            onSetProbe && (
              <button
                type="button"
                onClick={() => onSetProbe(item.numericValue!)}
                className="rounded-lg border border-white/[0.14] bg-white/[0.06] py-1.5 px-2.5 text-[12px] font-medium text-neutral-200 hover:bg-white/[0.12] transition-colors cursor-pointer whitespace-nowrap"
              >
                Sonde = {item.numericValue}
              </button>
            )}
        </div>
      </div>
    </aside>
  );
};
