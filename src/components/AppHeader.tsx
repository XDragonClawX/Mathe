import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
  RotateCcw,
  Search,
  Share2,
} from 'lucide-react';
import {
  adjacentPattern,
  supportsCustomFormula,
} from '../patterns/categories';
import { PaletteConfig, PatternDef, PatternId } from '../patterns/types';
import {
  EXPONENTIAL_FORMULA_PRESETS,
  LINEAR_FORMULA_PRESETS,
} from '../utils/formulaParser';
import { SHARE_MENU_TRIGGER_ID } from './ShareMenu';

export type HeaderMenuId =
  | 'share'
  | 'info'
  | 'view'
  | 'look'
  | 'show'
  | 'clip'
  | 'camera';

interface AppHeaderProps {
  patternId: PatternId;
  activePattern: PatternDef;
  activePalette: PaletteConfig;
  formula: string;
  formulaInput?: string;
  formulaError?: string | null;
  onChangeFormula?: (expr: string) => void;
  onSelectFormulaPreset?: (expr: string) => void;
  onResetGrowth?: () => void;
  modelMenuOpen: boolean;
  openMenu: HeaderMenuId | null;
  onSelectPattern: (id: PatternId) => void;
  onToggleModelMenu: () => void;
  onToggleMenu: (id: HeaderMenuId) => void;
  onOpenSearch?: () => void;
}

const headerButtonClass =
  'inline-flex items-center justify-center gap-1.5 h-11 min-w-11 sm:h-8 sm:min-w-8 px-2.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40';
const headerIdleClass = 'phi-glass-control text-neutral-300 hover:text-white';
const headerActiveClass = 'phi-glass-control phi-glass-control-active text-white';
const stepButtonClass =
  'inline-flex items-center justify-center w-11 h-11 sm:w-7 sm:h-8 shrink-0 text-neutral-400 hover:text-white cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

export const AppHeader: React.FC<AppHeaderProps> = ({
  patternId,
  activePattern,
  activePalette,
  formula,
  formulaInput,
  formulaError,
  onChangeFormula,
  onSelectFormulaPreset,
  onResetGrowth,
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onToggleModelMenu,
  onToggleMenu,
  onOpenSearch,
}) => {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const presetBoxRef = useRef<HTMLDivElement | null>(null);
  const canEditFormula = supportsCustomFormula(patternId);
  const presets =
    patternId === 'exponential2d'
      ? EXPONENTIAL_FORMULA_PRESETS
      : LINEAR_FORMULA_PRESETS;

  useEffect(() => {
    setPresetsOpen(false);
  }, [patternId]);

  useEffect(() => {
    if (!presetsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        presetBoxRef.current &&
        !presetBoxRef.current.contains(e.target as Node)
      ) {
        setPresetsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresetsOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [presetsOpen]);

  return (
    <header className="phi-spring-header pointer-events-none fixed top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-5 z-20 flex items-start justify-between gap-3">
      <div className="min-w-0 max-w-2xl">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="sr-only sm:not-sr-only font-display text-lg font-medium tracking-tight text-white whitespace-nowrap shrink-0">
            PhiRaum
          </h1>
          <span className="hidden sm:inline text-neutral-600" aria-hidden="true">
            /
          </span>
          <nav
            aria-label="Modell wechseln"
            className={`pointer-events-auto flex items-center min-w-0 rounded-lg phi-glass-control ${
              modelMenuOpen ? 'phi-glass-control-active' : ''
            }`}
          >
            <button
              type="button"
              onClick={() => onSelectPattern(adjacentPattern(patternId, -1))}
              aria-label="Vorheriges Modell"
              title="Vorheriges Modell"
              className={stepButtonClass}
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              id="phi-model-switcher"
              type="button"
              onClick={onToggleModelMenu}
              aria-expanded={modelMenuOpen}
              aria-controls="phi-model-drawer"
              title="Modellauswahl (L)"
              className="inline-flex items-center gap-1.5 min-w-0 h-11 sm:h-8 px-1 text-sm font-medium text-white cursor-pointer rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
            >
              <span className="truncate">{activePattern.shortLabel}</span>
              <ChevronDown
                className="w-3.5 h-3.5 shrink-0"
                style={{ color: activePalette.accentHex }}
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => onSelectPattern(adjacentPattern(patternId, 1))}
              aria-label="Nächstes Modell"
              title="Nächstes Modell"
              className={stepButtonClass}
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </nav>
          <p className="hidden lg:block text-sm text-neutral-400 truncate">
            {activePattern.title}
          </p>
        </div>

        {canEditFormula ? (
          <div className="pointer-events-auto mt-1.5 relative">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors max-w-full phi-glass-control ${
                formulaError
                  ? 'border-red-400/70'
                  : 'border-white/15 focus-within:border-white/35'
              }`}
            >
              <label
                htmlFor="phi-header-formula"
                className="font-mono-math text-[11px] sm:text-xs text-neutral-400 whitespace-nowrap shrink-0 select-none"
              >
                f(x) =
              </label>
              <input
                id="phi-header-formula"
                type="text"
                value={formulaInput ?? ''}
                onChange={(e) => onChangeFormula?.(e.target.value)}
                spellCheck={false}
                autoComplete="off"
                aria-label="Mathematische Formel eingeben"
                aria-invalid={Boolean(formulaError)}
                placeholder={
                  patternId === 'exponential2d'
                    ? '0.6*exp(0.32*x)'
                    : '0.75*x + 1'
                }
                className="font-mono-math w-44 sm:w-56 bg-transparent text-[11px] sm:text-xs font-medium focus:outline-none placeholder:text-neutral-600"
                style={{
                  color: formulaError ? '#fca5a5' : activePalette.accentHex,
                }}
              />
              <div ref={presetBoxRef} className="relative flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setPresetsOpen((prev) => !prev)}
                  aria-expanded={presetsOpen}
                  title="Formel-Vorlagen wählen"
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Vorlagen</span>
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                </button>
                {presetsOpen && (
                  <div
                    role="menu"
                    aria-label="Formel-Vorlagen"
                    className="phi-glass-surface phi-spring-menu-header absolute left-0 top-full mt-2 w-64 rounded-lg p-1.5 z-30 shadow-2xl"
                  >
                    {presets.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onSelectFormulaPreset?.(p.expr);
                          setPresetsOpen(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-md text-xs text-neutral-200 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer flex flex-col gap-0.5"
                      >
                        <span className="font-medium">{p.label.split(' (')[0]}</span>
                        <span
                          className="font-mono-math text-[11px]"
                          style={{ color: activePalette.accentHex }}
                        >
                          f(x) = {p.expr}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={onResetGrowth}
                title="Wachstum und Kamera-Zoom neu starten (t = 0)"
                aria-label="Wachstum neu starten"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-medium text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">t = 0</span>
              </button>
            </div>
            {formulaError && (
              <p
                role="alert"
                className="mt-1 inline-flex items-center gap-1 text-[11px] text-red-300 bg-[#0b101b]/90 px-2 py-0.5 rounded border border-red-400/40"
              >
                <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{formulaError}</span>
              </p>
            )}
          </div>
        ) : (
          <p
            className="font-mono-math mt-1 text-[11px] sm:text-xs truncate"
            style={{ color: activePalette.accentHex }}
          >
            {formula}
          </p>
        )}
      </div>

      <div className="pointer-events-auto flex items-center gap-1 shrink-0">
        {onOpenSearch && (
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Schnellsuche öffnen"
            title="Schnellsuche (Strg+K)"
            className={`${headerButtonClass} ${headerIdleClass}`}
          >
            <Search className="w-4 h-4" aria-hidden="true" />
            <span className="hidden md:inline">Suche</span>
            <kbd className="hidden lg:inline font-mono-math text-[10px] text-neutral-400">
              ⌘K
            </kbd>
          </button>
        )}
        <button
          id={SHARE_MENU_TRIGGER_ID}
          type="button"
          onClick={() => onToggleMenu('share')}
          aria-expanded={openMenu === 'share'}
          aria-controls="phi-share-menu"
          aria-label="Teilen"
          title="Link kopieren oder Bild speichern"
          className={`${headerButtonClass} ${
            openMenu === 'share' ? headerActiveClass : headerIdleClass
          }`}
        >
          <Share2 className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Teilen</span>
        </button>
        <button
          type="button"
          onClick={() => onToggleMenu('info')}
          aria-expanded={openMenu === 'info'}
          aria-label="Über dieses Muster"
          title="Über dieses Muster"
          className={`${headerButtonClass} ${
            openMenu === 'info' ? headerActiveClass : headerIdleClass
          }`}
        >
          <Info className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">Info</span>
        </button>
      </div>
    </header>
  );
};
