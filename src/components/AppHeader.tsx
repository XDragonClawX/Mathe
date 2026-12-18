import React from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Info,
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
  | 'camera';

interface AppHeaderProps {
  patternId: PatternId;
  activePattern: PatternDef;
  activePalette: PaletteConfig;
  formula: string;
  modelMenuOpen: boolean;
  openMenu: HeaderMenuId | null;
  onSelectPattern: (id: PatternId) => void;
  onToggleModelMenu: () => void;
  onToggleMenu: (id: HeaderMenuId) => void;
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
  modelMenuOpen,
  openMenu,
  onSelectPattern,
  onToggleModelMenu,
  onToggleMenu,
}) => (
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
      <p
        className="font-mono-math mt-1 text-[11px] sm:text-xs truncate"
        style={{ color: activePalette.accentHex }}
      >
        {formula}
      </p>
    </div>

    <div className="pointer-events-auto flex items-center gap-1 shrink-0">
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
