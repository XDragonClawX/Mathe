import { MODEL_CATALOG } from '../patterns/catalog';
import { LIBRARY_SECTIONS, type LibrarySection } from './librarySections';
import React from 'react';
import {
  GraduationCap,
  Orbit,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  BookMarked,
  BookOpen,
  ArrowUpRight,
  Search,
  Share2,
} from 'lucide-react';
import { adjacentPattern } from '../patterns/categories';
import { PaletteConfig, PatternDef, PatternId } from '../patterns/types';
import { MenuPanel, SHARE_MENU_TRIGGER_ID } from './MenuPanel';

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
  desktop: boolean;
  patternId: PatternId;
  activePattern: PatternDef;
  activePalette: PaletteConfig;
  section: LibrarySection;
  hideIntro: boolean;
  modelMenuOpen: boolean;
  openMenu: HeaderMenuId | null;
  onSelectPattern: (id: PatternId) => void;
  onOpenSection: (tab: LibrarySection) => void;
  onOpenMap: () => void;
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
  desktop,
  patternId,
  activePattern,
  activePalette,
  section,
  hideIntro,
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onOpenSection,
  onOpenMap,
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
        <nav className="museum-links" aria-label="Entdecken">
          {desktop && <button type="button" id="phi-studio" aria-haspopup="dialog" aria-label="Lernstudio"
            onClick={onStudio} title="Lernstudio öffnen"><GraduationCap size={18}/><span>Lernstudio</span></button>}
          {desktop && <button type="button" id="phi-learn" aria-label="Lernkonzept öffnen" aria-haspopup="dialog"
            onClick={onOpenLearn} title="Lernkonzept: Pfade, Wissens-Check, Begriffe & Notizen (E)">
            <BookMarked size={17} aria-hidden="true" /><span>Lernpfade</span>
          </button>}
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
          {desktop && <button type="button" id="phi-film" aria-label="Film: Vom Punkt zur Galaxie"
            onClick={onOpenFilm} title="Film: Vom Punkt zur Galaxie"><Clapperboard size={18} aria-hidden="true"/><span>Film</span></button>}
          {desktop ? <button type="button" id="phi-map" aria-label="Wissenskarte" aria-haspopup="dialog"
            onClick={onOpenMap} title="Wissenskarte"><Orbit size={19} aria-hidden="true"/><span>Wissenskarte</span></button> :
            <button type="button" id="phi-learning-trigger" aria-expanded={openMenu === 'learning'}
              aria-controls="phi-learning-menu" onClick={() => onToggleMenu('learning')}>
              <BookOpen size={17} aria-hidden="true"/>Lernen
            </button>}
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
          {desktop && <button type="button" id="phi-info-button" aria-label="Über dieses Muster"
            aria-expanded={openMenu === 'info'} title="Erklärung und Herleitung" onClick={() => onToggleMenu('info')}>
            <BookOpen size={17} aria-hidden="true" /><span>Erklärung</span>
          </button>}
        </div>
      </header>

      {openMenu === 'learning' && (
        <MenuPanel id="phi-learning-menu" title="Lernen" triggerId="phi-learning-trigger"
          onClose={onCloseMenu}>
          <button type="button" onClick={() => onToggleMenu('info')}>
            <BookOpen aria-hidden="true" size={19}/><span>Modell verstehen<small>{activePattern.shortLabel} · Erklärung und Herleitung</small></span>
          </button>
          <button type="button" onClick={onStudio}><BookOpen size={19}/>Lernstudio</button>
          <button type="button" onClick={onOpenLearn}>
            <BookMarked aria-hidden="true" size={19}/><span>Lernpfade<small>Wissens-Check, Begriffe und Notizen</small></span>
          </button>
          <button type="button" onClick={() => { onCloseMenu(); onOpenMap(); }}>
            <Orbit aria-hidden="true" size={19}/><span>Wissenskarte<small>Verbindungen zwischen Modellen erkunden</small></span>
          </button>
          <button type="button" onClick={onOpenFilm}>
            <Clapperboard aria-hidden="true" size={19}/><span>Film<small>Vom Punkt zur Galaxie · 2½ Minuten</small></span>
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
