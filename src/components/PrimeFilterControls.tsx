import React, { useMemo } from 'react';
import { Filter, RotateCcw } from 'lucide-react';
import type { PaletteConfig, PatternId } from '../patterns/types';
import {
  PRIME_FILTER_FACTORS,
  PRIME_FILTER_MODES,
  TWIN_GOLD_HEX,
  formatTwinSummary,
  listTwinPairs,
  primeFactorHex,
  primeLimitFor,
  readPrimeFilter,
  type PrimeFilterFactor,
  type PrimeFilterMode,
} from '../patterns/primeFilter';

interface PrimeFilterControlsProps {
  patternId: PatternId;
  values: Record<string, number>;
  palette: PaletteConfig;
  onChangeValue: (key: string, value: number) => void;
}

export const PrimeFilterControls: React.FC<PrimeFilterControlsProps> = ({
  patternId,
  values,
  palette,
  onChangeValue,
}) => {
  const { mode, factor } = readPrimeFilter(values);
  const limit = primeLimitFor(patternId, values);

  const multipleCount = useMemo(() => Math.floor(limit / factor), [limit, factor]);

  const twinPairs = useMemo(
    () => (mode === 2 ? listTwinPairs(limit) : []),
    [mode, limit]
  );

  const factorColor = primeFactorHex(factor);
  const activeAccent =
    mode === 1 ? factorColor : mode === 2 ? TWIN_GOLD_HEX : palette.accentHex;

  const setMode = (next: PrimeFilterMode) => {
    onChangeValue('filterMode', next);
  };

  const setFactor = (p: PrimeFilterFactor) => {
    onChangeValue('filterFactor', p);
    if (mode !== 1) onChangeValue('filterMode', 1);
  };

  return (
    <section
      aria-label="Primzahlen-Filter"
      className="pt-2.5 border-t border-white/[0.08] space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-neutral-200">
          <Filter
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: activeAccent }}
            aria-hidden="true"
          />
          <span>Filter</span>
        </div>
        {mode !== 0 ? (
          <button
            type="button"
            onClick={() => setMode(0)}
            className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Alle zeigen</span>
          </button>
        ) : (
          <span className="font-mono-math text-[10px] text-neutral-500">
            n ≤ {limit}
          </span>
        )}
      </div>

      {/* Mode segmented control */}
      <div
        role="group"
        aria-label="Filtermodus wählen"
        className="grid grid-cols-3 gap-1 rounded-lg bg-white/[0.04] p-0.5 border border-white/[0.08]"
      >
        {PRIME_FILTER_MODES.map((item) => {
          const isActive = mode === item.mode;
          const tint =
            item.mode === 1
              ? factorColor
              : item.mode === 2
                ? TWIN_GOLD_HEX
                : palette.accentHex;
          return (
            <button
              key={item.mode}
              type="button"
              aria-pressed={isActive}
              onClick={() => setMode(item.mode)}
              className={`min-h-8 px-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-white/[0.14] text-white'
                  : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.05]'
              }`}
              style={
                isActive
                  ? { boxShadow: `inset 0 0 0 1px ${tint}66`, color: tint }
                  : undefined
              }
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Prime factor selector grid */}
      {mode === 1 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Primfaktor p</span>
            <span className="font-mono-math" style={{ color: factorColor }}>
              {multipleCount} Treffer
            </span>
          </div>
          <div
            role="group"
            aria-label="Primfaktor auswählen"
            className="grid grid-cols-4 gap-1"
          >
            {PRIME_FILTER_FACTORS.map((p) => {
              const hex = primeFactorHex(p);
              const selected = factor === p;
              return (
                <button
                  key={p}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFactor(p)}
                  className={`min-h-8 rounded-md font-mono-math text-xs font-medium transition-colors cursor-pointer ${
                    selected
                      ? 'bg-white/[0.16] text-white'
                      : 'bg-white/[0.04] text-neutral-300 hover:bg-white/[0.09] hover:text-white'
                  }`}
                  style={
                    selected
                      ? { boxShadow: `inset 0 0 0 1.5px ${hex}`, color: hex }
                      : { boxShadow: `inset 0 -2px 0 ${hex}66` }
                  }
                >
                  {p}
                </button>
              );
            })}
          </div>
          <p className="text-[11px] leading-snug text-neutral-400">
            {patternId === 'ulam'
              ? `Zeigt alle Vielfachen von ${factor} im Spiralgitter – Primzahlen meiden genau diese Linien.`
              : `Hebt ${factor} und alle durch ${factor} teilbaren Zahlen (${factor}, ${2 * factor}, ${3 * factor}, …) hervor.`}
          </p>
        </div>
      )}

      {/* Twin primes summary */}
      {mode === 2 && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-neutral-400">
            <span>Paare (p, p + 2)</span>
            <span className="font-mono-math" style={{ color: TWIN_GOLD_HEX }}>
              {twinPairs.length} {twinPairs.length === 1 ? 'Paar' : 'Paare'}
            </span>
          </div>
          <p className="font-mono-math text-[10.5px] leading-relaxed text-neutral-300 break-words">
            {formatTwinSummary(twinPairs, patternId === 'ulam' ? 5 : 6)}
          </p>
          <p className="text-[11px] leading-snug text-neutral-400">
            Goldene Brücken verbinden jedes Primzahlpaar im Abstand 2.
          </p>
        </div>
      )}
    </section>
  );
};
