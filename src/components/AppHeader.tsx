import { MODEL_CATALOG } from '../patterns/catalog';
import { LIBRARY_SECTIONS, type LibrarySection } from './librarySections';
import React from 'react';
import {
  Orbit,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  BookMarked,
  BookOpen,
  ArrowUpRight,
  Search,
  Share2,
} from 'lucide-react';
import { adjacentPattern } from '../patterns/categories';
import { PaletteConfig, PatternDef, PatternId } from '../patterns/types';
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
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onOpenSection,
  onOpenMap,
  onOpenLearn,
  onToggleMenu,
  onOpenSearch,
}) => {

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
        </section>
      )}
    </>
  );
};
