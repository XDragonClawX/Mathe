import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  SlidersHorizontal,
  Sprout,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  FOURIER_OVERTONE_KEYS,
  FOURIER_PRESETS,
  FourierPreset,
  PALETTE_LIST,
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

interface ControlDockProps {
  activePattern: PatternDef;
  values: Record<string, number>;
  paletteId: PaletteId;
  playing: boolean;
  /** Whether the active model's value sliders are currently minimized */
  slidersMinimized: boolean;
  /** Whether the left model drawer is expanded (shifts dock cleanly on desktop) */
  sidebarOpen: boolean;
  soundEnabled: boolean;
  soundVolume: number;
  soundReadout: string;
  bloomProgress: number;
  bloomLoop: boolean;
  bloomSpeed: number;
  bookmarks: ParamBookmark[];
  onSaveBookmark: (name: string) => void;
  onLoadBookmark: (bookmark: ParamBookmark) => void;
  onDeleteBookmark: (bookmarkId: string) => void;
  onOpenModelMenu: () => void;
  onChangeValue: (key: string, value: number) => void;
  onApplyFourierPreset: (preset: FourierPreset) => void;
  onResetValues: () => void;
  onResetPi: () => void;
  onSelectPalette: (id: PaletteId) => void;
  onTogglePlaying: () => void;
  onToggleSlidersMinimized: () => void;
  onToggleSound: () => void;
  onChangeVolume: (volume: number) => void;
  onChangeBloomProgress: (progress: number) => void;
  onReplayBloom: () => void;
  onToggleBloomLoop: () => void;
  onChangeBloomSpeed: (speed: number) => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  activePattern,
  values,
  paletteId,
  playing,
  slidersMinimized,
  sidebarOpen,
  soundEnabled,
  soundVolume,
  soundReadout,
  bloomProgress,
  bloomLoop,
  bloomSpeed,
  bookmarks,
  onSaveBookmark,
  onLoadBookmark,
  onDeleteBookmark,
  onOpenModelMenu,
  onChangeValue,
  onApplyFourierPreset,
  onResetValues,
  onResetPi,
  onSelectPalette,
  onTogglePlaying,
  onToggleSlidersMinimized,
  onToggleSound,
  onChangeVolume,
  onChangeBloomProgress,
  onReplayBloom,
  onToggleBloomLoop,
  onChangeBloomSpeed,
}) => {
  const palette = PALETTES[paletteId];
  const paramCount = activePattern.params.length;

  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [bookmarkName, setBookmarkName] = useState('');
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const bookmarkBtnRef = useRef<HTMLButtonElement | null>(null);
  const palettePopoverRef = useRef<HTMLDivElement | null>(null);
  const paletteBtnRef = useRef<HTMLButtonElement | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const hasActiveMatch = bookmarks.some((bm) =>
    valuesMatchBookmark(activePattern, values, bm.values)
  );

  // Close popovers on outside click or Escape
  useEffect(() => {
    if (!bookmarksOpen && !paletteOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        bookmarksOpen &&
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        bookmarkBtnRef.current &&
        !bookmarkBtnRef.current.contains(target)
      ) {
        setBookmarksOpen(false);
      }
      if (
        paletteOpen &&
        palettePopoverRef.current &&
        !palettePopoverRef.current.contains(target) &&
        paletteBtnRef.current &&
        !paletteBtnRef.current.contains(target)
      ) {
        setPaletteOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBookmarksOpen(false);
        setPaletteOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [bookmarksOpen, paletteOpen]);

  const handleSaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackName = `Favorit ${bookmarks.length + 1}`;
    onSaveBookmark(bookmarkName.trim() || fallbackName);
    setBookmarkName('');
  };

  return (
    <div
      className={`fixed bottom-4 z-20 -translate-x-1/2 pointer-events-none flex flex-col items-center transition-all duration-200 ease-out ${
        sidebarOpen
          ? 'left-1/2 w-[calc(100vw-24px)] max-w-[820px] lg:left-[calc(50%+136px)] lg:w-[min(820px,calc(100vw-304px))]'
          : 'left-1/2 w-[calc(100vw-24px)] max-w-[840px]'
      }`}
      style={
        {
          '--slider-accent': palette.accentHex,
        } as React.CSSProperties
      }
    >
      {/* Anchored Quick-Access Bookmarks Popover */}
      {bookmarksOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`Lesezeichen für ${activePattern.shortLabel}`}
          className="pointer-events-auto self-end mb-2 w-[min(320px,calc(100vw-24px))] rounded-2xl bg-[#0b0e15]/96 border border-white/14 p-3.5 text-left"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h3 className="font-display text-xs font-medium text-white truncate">
                Lesezeichen
              </h3>
              <span className="text-neutral-600" aria-hidden="true">
                ·
              </span>
              <span
                className="text-[11px] truncate"
                style={{ color: palette.accentHex }}
              >
                {activePattern.shortLabel}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBookmarksOpen(false)}
              aria-label="Schließen"
              className="p-0.5 rounded-md text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Save Current Configuration Form */}
          <form onSubmit={handleSaveSubmit} className="mt-2.5 flex items-center gap-1.5">
            <input
              ref={nameInputRef}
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
        </div>
      )}

      {/* Anchored Color Palette Picker Popover */}
      {paletteOpen && (
        <div
          ref={palettePopoverRef}
          role="dialog"
          aria-label="Farbstimmung auswählen"
          className="pointer-events-auto self-end mb-2 w-[min(320px,calc(100vw-24px))] rounded-2xl bg-[#0b0e15]/96 border border-white/14 p-3.5 text-left"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <h3 className="font-display text-xs font-medium text-white truncate">
                Farbstimmung
              </h3>
              <span className="text-neutral-600" aria-hidden="true">
                ·
              </span>
              <span
                className="text-[11px] truncate"
                style={{ color: palette.accentHex }}
              >
                {palette.label}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setPaletteOpen(false)}
              aria-label="Schließen"
              className="p-0.5 rounded-md text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className="mt-2.5 grid grid-cols-3 gap-1.5"
            role="group"
            aria-label="Verfügbare Farbstimmungen"
          >
            {PALETTE_LIST.map((item) => {
              const selected = item.id === paletteId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelectPalette(item.id)}
                  className={`group flex flex-col gap-1.5 rounded-xl p-2 text-left transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50 ${
                    selected
                      ? 'bg-white/[0.11]'
                      : 'bg-white/[0.03] hover:bg-white/[0.07]'
                  }`}
                  style={
                    selected
                      ? { boxShadow: `inset 0 0 0 1px ${item.accentHex}88` }
                      : { boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.06)' }
                  }
                >
                  <span
                    className="w-full h-3.5 rounded-md block"
                    style={{
                      background: `linear-gradient(135deg, ${item.outer} 0%, ${item.mid} 55%, ${item.core} 100%)`,
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className={`text-[11px] leading-none truncate transition-colors ${
                      selected
                        ? 'font-medium text-white'
                        : 'text-neutral-300 group-hover:text-white'
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Compact Dock Surface */}
      <div className="pointer-events-auto w-full rounded-2xl bg-[#0b0e15]/93 border border-white/11 overflow-hidden">
        {/* Compact Persistent Header Bar (Active Model + Minimize Toggle + Core Actions) */}
        <div
          className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-3 gap-y-2 px-3.5 py-2.5 sm:px-4 ${
            !slidersMinimized ? 'border-b border-white/[0.08]' : ''
          }`}
        >
          {/* Left: Active Model Name & Individual Parameter Minimize/Expand Toggle */}
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onOpenModelMenu}
              title="Modellauswahl öffnen (L)"
              className="text-left min-w-0 px-1.5 py-0.5 rounded-md hover:bg-white/[0.06] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
            >
              <span className="text-xs font-medium text-white truncate block max-w-[140px] sm:max-w-[180px]">
                {activePattern.shortLabel}
              </span>
            </button>

            <span className="h-3.5 w-px bg-white/10 shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={onToggleSlidersMinimized}
              aria-expanded={!slidersMinimized}
              aria-label={
                slidersMinimized
                  ? `Werte für ${activePattern.shortLabel} einblenden`
                  : `Werte für ${activePattern.shortLabel} minimieren`
              }
              title={
                slidersMinimized
                  ? 'Schieberegler einblenden (H)'
                  : 'Schieberegler minimieren (H)'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                slidersMinimized
                  ? 'bg-white/[0.07] border-white/14 text-neutral-100 hover:bg-white/[0.12]'
                  : 'bg-white/[0.03] border-white/[0.08] text-neutral-300 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <SlidersHorizontal
                className="w-3 h-3"
                aria-hidden="true"
                style={{ color: palette.accentHex }}
              />
              <span>
                {slidersMinimized
                  ? `Werte (${paramCount})`
                  : 'Minimieren'}
              </span>
              {slidersMinimized ? (
                <ChevronUp className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Right: Color Mood Picker Trigger + Sound / Play / Reset */}
          <div className="flex items-center gap-2.5 shrink-0 ml-auto">
            <button
              ref={paletteBtnRef}
              type="button"
              onClick={() => {
                setBookmarksOpen(false);
                setPaletteOpen((prev) => !prev);
              }}
              aria-expanded={paletteOpen}
              aria-label={`Farbstimmung ${palette.label} ändern`}
              title="Farbstimmung wählen"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                paletteOpen
                  ? 'bg-white/[0.14] text-white'
                  : 'bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white'
              }`}
              style={
                paletteOpen
                  ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}66` }
                  : undefined
              }
            >
              <span
                className="w-3 h-3 rounded-full block shrink-0 ring-1 ring-white/25"
                style={{
                  background: `linear-gradient(135deg, ${palette.outer} 0%, ${palette.mid} 55%, ${palette.core} 100%)`,
                }}
                aria-hidden="true"
              />
              <span className="hidden sm:inline">{palette.label}</span>
            </button>

            <span className="h-3.5 w-px bg-white/10" aria-hidden="true" />

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleSound}
                aria-pressed={soundEnabled}
                aria-label={soundEnabled ? 'Klang ausschalten' : 'Klang einschalten'}
                title={soundEnabled ? 'Klang ausschalten (M)' : 'Klang einschalten (M)'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                  soundEnabled
                    ? 'bg-white/[0.14] text-white'
                    : 'bg-white/[0.06] text-neutral-300 hover:bg-white/[0.12] hover:text-white'
                }`}
                style={
                  soundEnabled
                    ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}66` }
                    : undefined
                }
              >
                {soundEnabled ? (
                  <Volume2
                    className="w-3.5 h-3.5"
                    aria-hidden="true"
                    style={{ color: palette.accentHex }}
                  />
                ) : (
                  <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span className="hidden sm:inline">Klang</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlaying}
                aria-label={playing ? 'Animation pausieren' : 'Animation starten'}
                title={playing ? 'Pause (Leertaste)' : 'Abspielen (Leertaste)'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg text-neutral-200 bg-white/[0.06] hover:bg-white/[0.12] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
              >
                {playing ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Start</span>
                  </>
                )}
              </button>

              <button
                ref={bookmarkBtnRef}
                type="button"
                onClick={() => {
                  setPaletteOpen(false);
                  setBookmarksOpen((prev) => !prev);
                }}
                aria-expanded={bookmarksOpen}
                aria-label="Lesezeichen für aktuelle Parameter"
                title="Favoriten speichern & laden"
                className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
                  bookmarksOpen || hasActiveMatch
                    ? 'bg-white/[0.12] text-white'
                    : 'text-neutral-400 hover:text-white hover:bg-white/[0.08]'
                }`}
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
                  <span className="font-mono-math text-[10px]">
                    {bookmarks.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onResetValues}
                aria-label={`Werte für ${activePattern.shortLabel} zurücksetzen`}
                title="Werte zurücksetzen"
                className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {/* Minimizable Per-Model Parameter Area */}
        {!slidersMinimized && (
          <div className="px-4 py-3 sm:px-5 sm:py-3.5 space-y-3">
            {/* Core Individual Parameter Sliders with Direct Keyboard Input */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-5 gap-y-2.5">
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
                    onChange={(next) => onChangeValue(param.key, next)}
                  />
                );
              })}
            </div>

            {/* Fibonacci-Specific Bloom Phase & Speed Controls */}
            {activePattern.id === 'fibonacci' && (
              <div className="pt-2.5 border-t border-white/[0.08] flex flex-wrap sm:flex-nowrap items-center gap-3">
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onReplayBloom}
                    title="Spiralförmiges Aufblühen abspielen"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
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
                    <span className="hidden sm:inline">Schleife</span>
                  </button>
                </div>

                <div className="flex-1 min-w-[165px]">
                  <NumericParamControl
                    id="slider-fibonacci-bloom"
                    label="Wachstum"
                    layout="inline"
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

                <span
                  className="hidden sm:inline-block h-4 w-px bg-white/10 shrink-0"
                  aria-hidden="true"
                />

                <div className="w-full sm:w-[205px] shrink-0">
                  <NumericParamControl
                    id="slider-fibonacci-bloom-speed"
                    label="Blühtempo"
                    title="Geschwindigkeit des Aufblühens"
                    layout="inline"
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
                    className="flex items-center gap-1"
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
                          className={`px-2 py-0.5 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40 ${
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

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-x-2.5 gap-y-2">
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
                      onChange={(next) => onChangeValue(key, next)}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Pi-Specific Sampling Action */}
            {activePattern.id === 'pi' && (
              <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                <p className="text-[11px] text-neutral-400 truncate">
                  Werte direkt anklicken, um exakte Zahlen per Tastatur einzugeben.
                </p>
                <button
                  type="button"
                  onClick={onResetPi}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-white/40"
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

            {/* Subtle Ambient Audio Strip when Enabled */}
            {soundEnabled && (
              <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-[11px] text-neutral-400 min-w-0">
                  <span className="whitespace-nowrap shrink-0">
                    Ambient-Synthesizer
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className="font-mono-math truncate"
                    style={{ color: palette.accentHex }}
                  >
                    {soundReadout || 'Aktiv'}
                  </span>
                </div>

                <div className="shrink-0 w-40 sm:w-48">
                  <NumericParamControl
                    id="slider-ambient-volume"
                    label="Pegel"
                    layout="inline"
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
        )}
      </div>
    </div>
  );
};
