import { MODEL_CATALOG } from '../patterns/catalog';
import type { LibrarySection } from './librarySections';
import React from 'react';
import {
  GraduationCap,
  Compass,
  LayoutGrid,
  MonitorPlay,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  BookMarked,
  BookOpen,
  ArrowUpRight,
  Search,
} from 'lucide-react';
import { adjacentPattern } from '../patterns/categories';
import { PaletteConfig, PatternDef, PatternId } from '../patterns/types';
import { MenuPanel } from './MenuPanel';
import { SHOW_MENU_TRIGGER_ID } from './ViewBar';

export type HeaderMenuId =
  | 'learning'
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
  modelMenuOpen: boolean;
  openMenu: HeaderMenuId | null;
  onSelectPattern: (id: PatternId) => void;
  onOpenSection: (tab: LibrarySection) => void;
  onOpenFilm: () => void;
  /** Gesetzt, solange das Modell aus dem Film heraus geöffnet ist */
  onReturnToFilm?: () => void;
  onStudio: () => void;
  onOpenLearn: () => void;
  onCloseMenu: () => void;
  onToggleMenu: (id: HeaderMenuId) => void;
  onOpenSearch?: () => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  patternId,
  activePattern,
  activePalette,
  section,
  hideIntro,
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onOpenSection,
  onOpenFilm,
  onReturnToFilm,
  onStudio,
  onOpenLearn,
  onToggleMenu,
  onCloseMenu,
  onOpenSearch,
}) => {

  return (
    <>
      <header className="museum-header">
        <button type="button" className="museum-brand" aria-label="PhiRaum Lernstudio öffnen" title="Lernstudio öffnen" onClick={onStudio}>
          <svg width="35" height="35" viewBox="-20 -20 40 40" fill="none" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => (
              <ellipse key={i} cx="0" cy="-7.6" rx="5.6" ry="10.6"
                stroke="currentColor" strokeWidth="1.25" transform={`rotate(${i * 360 / 13})`} />
            ))}
            <circle r="2.1" fill="currentColor" />
          </svg>
          <span>PhiRaum</span>
        </button>
        <nav className="museum-links" aria-label="Hauptmenü">
          <button type="button" id="phi-model-switcher" aria-expanded={modelMenuOpen && section !== 'tours'}
            aria-controls="phi-model-drawer" title="Modelle, Fragen und Wissenskarte (L)"
            onClick={() => onOpenSection(section === 'questions' ? 'questions' : 'models')}>
            <LayoutGrid size={17} aria-hidden="true" /><span>Entdecken</span><ChevronDown size={14} aria-hidden="true" />
          </button>
          <button type="button" id="phi-learning-trigger" aria-expanded={openMenu === 'learning' || (modelMenuOpen && section === 'tours')}
            aria-controls="phi-learning-menu" title="Erklärung, Lernstudio, Lernpfade, Reisen und Filme" onClick={() => onToggleMenu('learning')}>
            <BookOpen size={17} aria-hidden="true" /><span>Lernen</span><ChevronDown size={14} aria-hidden="true" />
          </button>
          <button type="button" id={SHOW_MENU_TRIGGER_ID} aria-expanded={openMenu === 'show' || openMenu === 'share'}
            aria-controls="phi-show-menu" title="Vorführung, Beamer, Link und Bild" onClick={() => onToggleMenu('show')}>
            <MonitorPlay size={17} aria-hidden="true" /><span>Vorführen</span><ChevronDown size={14} aria-hidden="true" />
          </button>
        </nav>
        <div className="museum-tools">
          <button type="button" onClick={onOpenSearch} aria-label="Schnellsuche öffnen" title="Schnellsuche (Strg+K)">
            <Search size={17} aria-hidden="true" /><span>Modell, Frage oder Befehl</span>
            <kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? '⌘ K' : 'Strg K'}</kbd>
          </button>
        </div>
      </header>

      {openMenu === 'learning' && (
        <MenuPanel id="phi-learning-menu" title="Lernen" triggerId="phi-learning-trigger"
          onClose={onCloseMenu}>
          <button type="button" className="door-item" onClick={() => onToggleMenu('info')}>
            <BookOpen aria-hidden="true" size={19}/><span>Modell verstehen<small>{activePattern.shortLabel} · Erklärung und Herleitung</small></span>
          </button>
          <button type="button" className="door-item" onClick={onStudio}>
            <GraduationCap aria-hidden="true" size={19}/><span>Lernstudio<small>Vermuten, ausprobieren, erklären</small></span>
          </button>
          <button type="button" className="door-item" onClick={onOpenLearn}>
            <BookMarked aria-hidden="true" size={19}/><span>Lernpfade<small>Wissens-Check, Begriffe und Notizen</small></span>
          </button>
          <button type="button" className="door-item" onClick={() => onOpenSection('tours')}>
            <Compass aria-hidden="true" size={19}/><span>Reisen<small>Mit einer Frage von Modell zu Modell</small></span>
          </button>
          <button type="button" className="door-item" onClick={onOpenFilm}>
            <Clapperboard aria-hidden="true" size={19}/><span>Filme<small>Mathematik in Bewegung</small></span>
          </button>
        </MenuPanel>
      )}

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
          {onReturnToFilm ? (
            <button type="button" id="phi-film-return" className="film-return" onClick={onReturnToFilm}>
              <Clapperboard size={18} aria-hidden="true" />Zurück zum Film
            </button>
          ) : <button type="button" className="exhibit-question" onClick={() => onToggleMenu('info')}
            aria-expanded={openMenu === 'info'}>
            <span>{MODEL_CATALOG[patternId].question}</span><ArrowUpRight size={16} aria-hidden="true" />
          </button>}
        </section>
      )}
    </>
  );
};
