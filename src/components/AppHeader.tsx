import { MODEL_CATALOG } from '../patterns/catalog';
import { LIBRARY_SECTIONS, type LibrarySection } from './librarySections';
import React, { useEffect, useRef, useState } from 'react';
import {
  Orbit,
  AlertCircle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookMarked,
  BookOpen,
  ArrowUpRight,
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
  PARABOLA_FORMULA_PRESETS,
  PLOTTER_FORMULA_PRESETS,
} from '../utils/formulaParser';
import { SHARE_MENU_TRIGGER_ID } from './ShareMenu';

export type HeaderMenuId =
  | 'share'
  | 'info'
  | 'view'
  | 'look'
  | 'show'
  | 'clip'
  | 'camera'
  | 'tangent';

interface AppHeaderProps {
  patternId: PatternId;
  activePattern: PatternDef;
  activePalette: PaletteConfig;
  section: LibrarySection;
  hideIntro: boolean;
  formulaInput?: string;
  formulaError?: string | null;
  onChangeFormula?: (expr: string) => void;
  onSelectFormulaPreset?: (expr: string) => void;
  onResetGrowth?: () => void;
  modelMenuOpen: boolean;
  openMenu: HeaderMenuId | null;
  onSelectPattern: (id: PatternId) => void;
  onOpenSection: (tab: LibrarySection) => void;
  onOpenMap: () => void;
  onOpenLearn: () => void;
  onToggleMenu: (id: HeaderMenuId) => void;
  onOpenSearch?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  patternId,
  activePattern,
  activePalette,
  section,
  hideIntro,
  formulaInput,
  formulaError,
  onChangeFormula,
  onSelectFormulaPreset,
  onResetGrowth,
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onOpenSection,
  onOpenMap,
  onOpenLearn,
  onToggleMenu,
  onOpenSearch,
}) => {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const presetBoxRef = useRef<HTMLDivElement | null>(null);
  const canEditFormula = supportsCustomFormula(patternId);
  const presets =
    patternId === 'exponential2d'
      ? EXPONENTIAL_FORMULA_PRESETS
      : patternId === 'parabola2d'
        ? PARABOLA_FORMULA_PRESETS
        : patternId === 'plotter2d'
          ? PLOTTER_FORMULA_PRESETS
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
    <>
      <header className="museum-header">
        <div className="museum-brand" aria-label="PhiRaum">
          <svg width="35" height="35" viewBox="-20 -20 40 40" fill="none" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => (
              <ellipse key={i} cx="0" cy="-7.6" rx="5.6" ry="10.6"
                stroke="currentColor" strokeWidth="1.25" transform={`rotate(${i * 360 / 13})`} />
            ))}
            <circle r="2.1" fill="currentColor" />
          </svg>
          <span>PhiRaum</span>
        </div>
        <nav className="museum-links" aria-label="Entdecken">
          <button type="button" id="phi-learn" aria-label="Lernkonzept öffnen" aria-haspopup="dialog"
            onClick={onOpenLearn} title="Lernkonzept: Pfade, Wissens-Check, Begriffe & Notizen (E)">
            <BookMarked size={17} aria-hidden="true" /><span>Einstieg</span>
          </button>
          {/* Fragen und Reisen liegen als Ansichten in der Modell-Bibliothek */}
          {LIBRARY_SECTIONS.filter(({ id }) => id === 'models').map(({ id, label, icon: Icon }) => (
            <button type="button" key={id}
              id={id === 'models' ? 'phi-model-switcher' : 'phi-nav-' + id}
              aria-expanded={modelMenuOpen && section === id}
              aria-controls="phi-model-drawer"
              onClick={() => onOpenSection(id)}>
              <Icon size={17} aria-hidden="true" />
              <span>{label}</span>
              {id === 'models' && <ChevronDown size={14} aria-hidden="true" />}
            </button>
          ))}
          <button type="button" id="phi-map" aria-label="Wissenskarte" aria-haspopup="dialog"
            onClick={onOpenMap} title="Wissenskarte"><Orbit size={19} aria-hidden="true"/><span>Wissenskarte</span></button>
        </nav>
        <div className="museum-tools">
          <button type="button" onClick={onOpenSearch} aria-label="Schnellsuche öffnen" title="Schnellsuche (Strg+K)">
            <Search size={17} aria-hidden="true" /><span>Suche</span>
            <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Strg K'}</kbd>
          </button>
          <button type="button" id={SHARE_MENU_TRIGGER_ID} onClick={() => onToggleMenu('share')}
            aria-expanded={openMenu === 'share'} aria-controls="phi-share-menu" aria-label="Teilen" title="Link kopieren oder Bild speichern">
            <Share2 size={17} aria-hidden="true" /><span>Teilen</span>
          </button>
          <button type="button" id="phi-info-button" aria-label="Über dieses Muster"
            aria-expanded={openMenu === 'info'} title="Erklärung und Herleitung" onClick={() => onToggleMenu('info')}>
            <BookOpen size={17} aria-hidden="true" /><span>Erklärung</span>
          </button>
        </div>
      </header>

      {!hideIntro && (
        <section className="exhibit-heading" aria-label="Aktuelles Modell">
          <button className="exhibit-category" onClick={() => onOpenSection('models')}
            title="Zur Modellauswahl" type="button">{MODEL_CATALOG[patternId].category}</button>
          <div className="exhibit-title">
            <button type="button" onClick={() => onSelectPattern(adjacentPattern(patternId, -1))}
              aria-label="Vorheriges Modell" title="Vorheriges Modell"><ChevronLeft size={19} /></button>
            <h1 aria-live="polite" aria-atomic="true">{activePattern.shortLabel}</h1>
            <button type="button" onClick={() => onSelectPattern(adjacentPattern(patternId, 1))}
              aria-label="Nächstes Modell" title="Nächstes Modell"><ChevronRight size={19} /></button>
          </div>
          <button type="button" className="exhibit-question" onClick={() => onToggleMenu('info')}
            aria-expanded={openMenu === 'info'}>
            <span>{MODEL_CATALOG[patternId].question}</span><ArrowUpRight size={16} aria-hidden="true" />
          </button>
          {canEditFormula && (


          <div className="formula-editor pointer-events-auto mt-1.5 relative">
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 border transition-colors max-w-full phi-glass-control ${
                formulaError
                  ? 'border-red-400/70'
                  : 'border-white/15 focus-within:border-white/35'
              }`}
            >
              <label
                htmlFor="phi-header-formula"
                className="font-mono-math text-[12px] sm:text-xs text-neutral-400 whitespace-nowrap shrink-0 select-none"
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
                    : patternId === 'parabola2d'
                      ? '0.35*(x - 1)^2 - 1.5'
                      : patternId === 'plotter2d'
                        ? '0.2*x^3 - 1.2*x + 0.5'
                        : '0.75*x + 1'
                }
                className="font-mono-math w-44 sm:w-56 bg-transparent text-[12px] sm:text-xs font-medium focus:outline-none placeholder:text-neutral-600"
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
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[12px] font-medium text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>Vorlagen</span>
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                </button>
                {presetsOpen && (
                  <div
                    role="menu"
                    aria-label="Formel-Vorlagen"
                    className="phi-glass-surface phi-spring-menu-header absolute right-0 top-full mt-2 w-64 rounded-lg p-1.5 z-30 shadow-2xl"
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
                          className="font-mono-math text-[12px]"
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
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[12px] font-medium text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span className="hidden sm:inline">t = 0</span>
              </button>
            </div>
            {formulaError && (
              <p
                role="alert"
                className="mt-1 inline-flex items-center gap-1 text-[12px] text-red-300 bg-[#0b101b]/90 px-2 py-0.5 rounded border border-red-400/40"
              >
                <AlertCircle className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span>{formulaError}</span>
              </p>
            )}
          </div>
          )}
        </section>
      )}
    </>
  );
};
