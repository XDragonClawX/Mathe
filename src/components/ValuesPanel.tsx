import React, { useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronLeft,
  Footprints,
  Plus,
  Repeat,
  Redo2,
  RotateCcw,
  SlidersHorizontal,
  Undo2,
  Sprout,
  Trash2,
} from 'lucide-react';
import {
  FOURIER_OVERTONE_KEYS,
  FOURIER_PRESETS,
  FourierPreset,
  PALETTES,
  PaletteId,
  PatternDef,
} from '../patterns/types';
import {
  ParamBookmark,
  summarizeBookmarkValues,
  valuesMatchBookmark,
} from '../utils/bookmarks';
import { NumericParamControl } from './NumericParamControl';
import { FibonacciExplainControls } from './FibonacciExplainControls';
import type { SpiralMode } from '../patterns/phyllotaxis';
import { SpiralControls, SpiralSettings } from './SpiralControls';
import { PrimeFilterControls } from './PrimeFilterControls';
import { supportsSpiralGuide } from '../patterns/categories';
import { supportsPrimeFilter } from '../patterns/primeFilter';
import { SonificationMode } from '../audio/AmbientSynth';

const VALUES_OPEN_ID = 'phi-values-open';
const VALUES_CLOSE_ID = 'phi-values-close';

const iconButtonClass =
  'inline-flex items-center justify-center gap-1 h-11 min-w-11 sm:h-8 sm:min-w-8 px-1 rounded-lg hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

interface ValuesPanelProps {
  activePattern: PatternDef;
  formula: string;
  values: Record<string, number>;
  /** Sliders currently moved by the microphone */
  lockedKeys?: readonly string[];
  /** Microphone controls for models that support them */
  micSlot?: React.ReactNode;
  paletteId: PaletteId;
  open: boolean;
  /** The model list uses the same column while it is open */
  hidden: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  soundReadout: string;
  sonificationMode: SonificationMode;
  bloomProgress: number;
  bloomLoop: boolean;
  bloomSpeed: number;
  bookmarks: ParamBookmark[];
  onSaveBookmark: (name: string) => void;
  onLoadBookmark: (bookmark: ParamBookmark) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  spiralVisible: boolean;
  spiralSettings: SpiralSettings;
  onToggleSpiral: () => void;
  onChangeSpiralSettings: (next: SpiralSettings) => void;
  onChangeValue: (key: string, value: number) => void;
  onApplyFourierPreset: (preset: FourierPreset) => void;
  onResetValues: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  animatedKeys: ReadonlySet<string>;
  onToggleAnimate: (key: string) => void;
  onResetPi: () => void;
  onToggleOpen: () => void;
  onChangeVolume: (volume: number) => void;
  onChangeSonificationMode: (mode: SonificationMode) => void;
  onChangeBloomProgress: (progress: number) => void;
  onReplayBloom: () => void;
  onToggleBloomLoop: () => void;
  onChangeBloomSpeed: (speed: number) => void;
  spiralMode: SpiralMode;
  onChangeSpiralMode: (mode: SpiralMode) => void;
  stepActive: boolean;
  canWalk: boolean;
  onStartStep: () => void;
}

/** Every value of the active model: left column on desktop, sheet on phones. */
export const ValuesPanel: React.FC<ValuesPanelProps> = ({
  activePattern,
  formula,
  values,
  lockedKeys = [],
  micSlot,
  paletteId,
  open,
  hidden,
  soundEnabled,
  soundVolume,
  soundReadout,
  sonificationMode,
  bloomProgress,
  bloomLoop,
  bloomSpeed,
  spiralMode,
  onChangeSpiralMode,
  stepActive,
  canWalk,
  onStartStep,
  bookmarks,
  onSaveBookmark,
  onLoadBookmark,
  onDeleteBookmark,
  spiralVisible,
  spiralSettings,
  onToggleSpiral,
  onChangeSpiralSettings,
  onChangeValue,
  onApplyFourierPreset,
  onResetValues,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  animatedKeys,
  onToggleAnimate,
  onResetPi,
  onToggleOpen,
  onChangeVolume,
  onChangeSonificationMode,
  onChangeBloomProgress,
  onReplayBloom,
  onToggleBloomLoop,
  onChangeBloomSpeed,
}) => {
  const palette = PALETTES[paletteId];

  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [bookmarkName, setBookmarkName] = useState('');

  const hasActiveMatch = bookmarks.some((bm) =>
    valuesMatchBookmark(activePattern, values, bm.values)
  );

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = `Favorit ${bookmarks.length + 1}`;
    onSaveBookmark(bookmarkName.trim() || fallbackName);
    setBookmarkName('');
  };

  // Keep keyboard focus in the column when it folds or unfolds
  const toggleWithFocus = () => {
    const next = open ? VALUES_OPEN_ID : VALUES_CLOSE_ID;
    onToggleOpen();
    window.setTimeout(() => {
      const button = document.getElementById(next);
      (button?.offsetWidth ? button : document.getElementById('phi-compact-controls'))?.focus();
    }, 0);
  };

  if (hidden) return null;

  if (!open) {
    // Phones open the values from the bottom bar instead
    return (
      <button
        id={VALUES_OPEN_ID}
        type="button"
        onClick={toggleWithFocus}
        aria-expanded={false}
        title="Parameter einblenden (H)"
        className="hidden min-[480px]:inline-flex fixed left-3 sm:left-5 top-[84px] z-20 items-center gap-2 h-9 px-3 rounded-lg phi-glass-control phi-spring-left text-xs font-medium text-neutral-200 hover:text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
      >
        <SlidersHorizontal
          className="w-3.5 h-3.5"
          style={{ color: palette.accentHex }}
          aria-hidden="true"
        />
        Parameter
      </button>
    );
  }

  return (
    <aside
      aria-label={`Werte für ${activePattern.shortLabel}`}
      className="parameter-panel fixed z-20 flex flex-col rounded-2xl phi-glass-surface phi-spring-panel-left inset-x-3 bottom-[calc(var(--dock-h)+24px)] max-h-[45dvh] min-[480px]:right-auto min-[480px]:bottom-auto min-[480px]:left-3 min-[480px]:top-[84px] min-[480px]:w-[220px] min-[480px]:max-h-[calc(100dvh-var(--dock-h)-112px)] sm:left-5 sm:w-[272px]"
      style={{ '--slider-accent': palette.accentHex } as React.CSSProperties}
    >
      <div className="flex items-center gap-0.5 pl-4 pr-2 py-1.5 border-b border-white/[0.08] shrink-0">
        <h2 className="flex-1 font-display text-sm font-medium text-white">Parameter</h2>
        <button
          type="button"
          onClick={() => setBookmarksOpen((prev) => !prev)}
          aria-expanded={bookmarksOpen}
          aria-label="Favoriten"
          title="Favoriten speichern und laden"
          className={`${iconButtonClass} ${
            bookmarksOpen || hasActiveMatch ? 'text-white' : 'text-neutral-400'
          } ${bookmarksOpen ? 'bg-white/[0.1]' : ''}`}
        >
          <Bookmark
            className="w-3.5 h-3.5"
            aria-hidden="true"
            fill={hasActiveMatch ? palette.accentHex : 'none'}
            style={
              hasActiveMatch || bookmarksOpen
                ? { color: palette.accentHex }
                : undefined
            }
          />
          {bookmarks.length > 0 && (
            <span className="font-mono-math text-[10px]">{bookmarks.length}</span>
          )}
        </button>
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          aria-label="Letzte Wertänderung rückgängig machen"
          title="Rückgängig (Strg+Z)"
          className={`${iconButtonClass} text-neutral-400 disabled:opacity-35 disabled:pointer-events-none`}
        >
          <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          aria-label="Wertänderung wiederholen"
          title="Wiederholen (Strg+Y)"
          className={`${iconButtonClass} text-neutral-400 disabled:opacity-35 disabled:pointer-events-none`}
        >
          <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onResetValues}
          aria-label={`Werte für ${activePattern.shortLabel} zurücksetzen`}
          title="Werte zurücksetzen"
          className={`${iconButtonClass} text-neutral-400`}
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
        <button
          id={VALUES_CLOSE_ID}
          type="button"
          onClick={toggleWithFocus}
          aria-expanded={true}
          aria-label="Parameter ausblenden"
          title="Parameter ausblenden (H)"
          className={`${iconButtonClass} text-neutral-400`}
        >
          <ChevronLeft className="hidden min-[480px]:block w-4 h-4" aria-hidden="true" />
          <ChevronDown className="min-[480px]:hidden w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="min-h-0 overflow-y-auto px-4 py-3 space-y-3">
        {bookmarksOpen && (
          <section
            aria-label={`Favoriten für ${activePattern.shortLabel}`}
            className="phi-spring-section pb-3 border-b border-white/[0.08]"
          >
            {/* Save Current Configuration Form */}
            <form onSubmit={handleSaveSubmit} className="flex items-center gap-1.5">
              <input
                type="text"
                value={bookmarkName}
                onChange={(e) => setBookmarkName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.stopPropagation();
                    setBookmarksOpen(false);
                  }
                }}
                placeholder={`Favorit ${bookmarks.length + 1} …`}
                maxLength={40}
                aria-label="Name für neue Konfiguration"
                className="flex-1 min-w-0 rounded-lg bg-white/[0.05] border border-white/[0.1] px-2.5 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-white/25 focus:bg-white/[0.08] transition-colors"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium rounded-lg bg-white/[0.12] hover:bg-white/[0.2] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
                style={{ boxShadow: `inset 0 0 0 1px ${palette.accentHex}55` }}
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Speichern</span>
              </button>
            </form>

            {/* Saved Bookmarks List */}
            <div className="mt-2.5 max-h-[210px] overflow-y-auto space-y-1 no-scrollbar">
              {bookmarks.length === 0 ? (
                <p className="py-4 text-center text-[11px] text-neutral-500">
                  Noch keine Favoriten für {activePattern.shortLabel}.
                </p>
              ) : (
                bookmarks.map((bm) => {
                  const isActive = valuesMatchBookmark(activePattern, values, bm.values);
                  return (
                    <div
                      key={bm.id}
                      className={`flex items-center gap-1.5 rounded-xl px-2 py-1.5 transition-colors ${
                        isActive
                          ? 'bg-white/[0.1]'
                          : 'hover:bg-white/[0.05]'
                      }`}
                      style={
                        isActive
                          ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}55` }
                          : undefined
                      }
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onLoadBookmark(bm);
                        }}
                        className="flex-1 min-w-0 text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 rounded-md"
                      >
                        <div
                          className="text-xs font-medium truncate"
                          style={isActive ? { color: palette.accentHex } : { color: '#f3f4f6' }}
                        >
                          {bm.name}
                        </div>
                        <div className="font-mono-math text-[10px] text-neutral-500 truncate mt-0.5">
                          {summarizeBookmarkValues(activePattern, bm.values)}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteBookmark(bm.id);
                        }}
                        title="Lesezeichen löschen"
                        aria-label={`Lesezeichen ${bm.name} löschen`}
                        className="p-1 rounded-md text-neutral-500 hover:text-red-300 hover:bg-white/[0.06] transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        )}

        <div className="live-formula"><span>Formel</span><code>{formula}</code></div>
        {activePattern.id !== 'fibonacci' && canWalk && (
          <button type="button" className="walk-start" onClick={onStartStep}>
            <Footprints size={16} aria-hidden="true"/> Schritt für Schritt
          </button>
        )}
        {/* Core Individual Parameter Sliders with Direct Keyboard Input */}
        <div className="grid grid-cols-2 min-[480px]:grid-cols-1 gap-x-5 gap-y-3">
          {activePattern.params.map((param) => {
            const val = values[param.key] ?? param.defaultValue;
            const inputId = `slider-${activePattern.id}-${param.key}`;
            return (
              <NumericParamControl
                key={inputId}
                id={inputId}
                label={param.label}
                value={val}
                min={param.min}
                max={param.max}
                step={param.step}
                decimals={param.decimals ?? 0}
                unit={param.unit ?? ''}
                accentHex={palette.accentHex}
                disabled={lockedKeys.includes(param.key)}
                animating={animatedKeys.has(param.key)}
                onToggleAnimate={() => onToggleAnimate(param.key)}
                onChange={(next) => onChangeValue(param.key, next)}
              />
            );
          })}
        </div>

        {/* Fibonacci-Specific Bloom Phase & Speed Controls */}
        {activePattern.id === 'fibonacci' && (
          <div className="pt-2.5 border-t border-white/[0.08] space-y-2.5">
            {(canWalk || stepActive) && <FibonacciExplainControls
              count={values.count ?? 520}
              angle={values.angle ?? 137.5}
              accentHex={palette.accentHex}
              spiralMode={spiralMode}
              onChangeSpiralMode={onChangeSpiralMode}
              stepActive={stepActive}
              onStartStep={onStartStep}
            />}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onReplayBloom}
                title="Spiralförmiges Aufblühen abspielen"
                className="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
              >
                <Sprout
                  className="w-3.5 h-3.5"
                  aria-hidden="true"
                  style={{ color: palette.accentHex }}
                />
                <span>Aufblühen</span>
              </button>

              <button
                type="button"
                onClick={onToggleBloomLoop}
                aria-pressed={bloomLoop}
                title={
                  bloomLoop
                    ? 'Wachstumsschleife deaktivieren'
                    : 'Wachstumsschleife aktivieren'
                }
                aria-label="Wachstumsschleife umschalten"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                  bloomLoop
                    ? 'bg-white/[0.14] text-white'
                    : 'text-neutral-400 hover:text-neutral-200 hover:bg-white/[0.06]'
                }`}
              >
                <Repeat className="w-3 h-3" aria-hidden="true" />
                <span>Schleife</span>
              </button>
            </div>

            <div>
              <NumericParamControl
                id="slider-fibonacci-bloom"
                label="Wachstum"
                value={bloomProgress}
                min={0}
                max={1}
                step={0.005}
                decimals={0}
                displayScale={100}
                allowExactDecimals={false}
                unit="%"
                accentHex={palette.accentHex}
                onChange={onChangeBloomProgress}
              />
            </div>

            <div>
              <NumericParamControl
                id="slider-fibonacci-bloom-speed"
                label="Blühtempo"
                title="Geschwindigkeit des Aufblühens"
                value={bloomSpeed}
                min={0.2}
                max={3.0}
                step={0.05}
                decimals={1}
                unit="×"
                accentHex={palette.accentHex}
                onChange={onChangeBloomSpeed}
              />
            </div>
          </div>
        )}

        {/* Fourier-Specific Overtone Spectrum (f1–f8) & Waveform Presets */}
        {activePattern.id === 'fourier' && (
          <div className="pt-2.5 border-t border-white/[0.08] flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-neutral-300">
                Obertöne (f₁ – f₈)
              </span>
              <div
                role="group"
                aria-label="Wellenform-Vorlagen"
                className="flex flex-wrap items-center gap-1 -mx-2"
              >
                {FOURIER_PRESETS.map((preset) => {
                  const isMatch = FOURIER_OVERTONE_KEYS.every(
                    (k, idx) =>
                      Math.abs((values[k] ?? 0) - preset.harmonics[idx]) < 0.025
                  );
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onApplyFourierPreset(preset)}
                      aria-pressed={isMatch}
                      disabled={lockedKeys.length > 0}
                      className={`disabled:opacity-50 disabled:pointer-events-none px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                        isMatch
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

            <div className="grid grid-cols-4 min-[480px]:grid-cols-2 gap-x-4 gap-y-2">
              {FOURIER_OVERTONE_KEYS.map((key, idx) => (
                <NumericParamControl
                  key={key}
                  id={`slider-fourier-${key}`}
                  label={`${idx + 1}f₀`}
                  value={values[key] ?? 0}
                  min={0}
                  max={1}
                  step={0.01}
                  decimals={2}
                  compact
                  accentHex={palette.accentHex}
                  disabled={lockedKeys.includes(key)}
                  onChange={(next) => onChangeValue(key, next)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Pi-Specific Sampling Action */}
        {activePattern.id === 'pi' && (
          <div className="pt-2.5 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={onResetPi}
              className="inline-flex items-center justify-center gap-1.5 min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
            >
              <RotateCcw
                className="w-3 h-3"
                aria-hidden="true"
                style={{ color: palette.accentHex }}
              />
              <span>Stichprobe neu starten</span>
            </button>
          </div>
        )}

        {/* Interactive Prime Filter (Prime Factors & Twin Primes) */}
        {supportsPrimeFilter(activePattern.id) && (
          <PrimeFilterControls
            patternId={activePattern.id}
            values={values}
            palette={palette}
            onChangeValue={onChangeValue}
          />
        )}

        {micSlot}

        {supportsSpiralGuide(activePattern.id) && (
          <SpiralControls
            visible={spiralVisible}
            settings={spiralSettings}
            palette={palette}
            onToggleVisible={onToggleSpiral}
            onChange={onChangeSpiralSettings}
          />
        )}

        {/* Subtle Ambient Audio Strip when Enabled */}
        {soundEnabled && (
          <div className="pt-2.5 border-t border-white/[0.08] space-y-2">
            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-neutral-400 min-w-0">
                <span className="whitespace-nowrap shrink-0">Klang</span>
                <span aria-hidden="true">·</span>
                <span
                  className="font-mono-math truncate"
                  style={{ color: palette.accentHex }}
                >
                  {soundReadout || 'Aktiv'}
                </span>
              </div>
              {sonificationMode === 'harmony' && (
                <div className="text-[10px] font-mono-math text-neutral-400 leading-tight truncate">
                  Primfaktoren → Klangfarbe · Δ → Akkordstufe
                </div>
              )}
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] p-0.5 border border-white/[0.08]">
              {(
                [
                  ['ambient', 'Ambient', 'Ruhige Klangflächen passend zum Modell'],
                  ['direct', 'Daten', 'Direkte Daten-Sonifikation der Messwerte'],
                  [
                    'harmony',
                    'Akkorde',
                    'Übersetzt Primfaktoren und Abstände harmonisch in Akkordfolgen',
                  ],
                ] as const
              ).map(([mode, label, tip]) => {
                const active = sonificationMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={active}
                    title={tip}
                    onClick={() => onChangeSonificationMode(mode)}
                    className={`flex-1 py-1 px-1.5 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/[0.14] text-white'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                    style={
                      active
                        ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}55` }
                        : undefined
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div>
              <NumericParamControl
                id="slider-ambient-volume"
                label="Lautstärke"
                value={soundVolume}
                min={0}
                max={1}
                step={0.01}
                decimals={0}
                displayScale={100}
                allowExactDecimals={false}
                unit="%"
                accentHex={palette.accentHex}
                onChange={onChangeVolume}
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
