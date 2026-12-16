import React, { useMemo, useRef, useState } from 'react';
import { ChevronLeft, PanelLeftOpen, Search, X } from 'lucide-react';
import {
  PaletteConfig,
  PATTERN_MAP,
  PATTERNS,
  PatternId,
} from '../patterns/types';

interface ModelCategory {
  label: string;
  ids: PatternId[];
}

const MODEL_CATEGORIES: ModelCategory[] = [
  {
    label: 'Wachstum & Funktionen',
    ids: ['fibonacci', 'growth'],
  },
  {
    label: 'Zahlenfolgen & Konstanten',
    ids: ['pi', 'ulam'],
  },
  {
    label: 'Chaos & Dynamik',
    ids: ['lorenz', 'rossler', 'aizawa', 'pendulum'],
  },
  {
    label: 'Fraktale & Rekursion',
    ids: ['lsystem', 'barnsley', 'mandelbrot'],
  },
  {
    label: 'Spiralen & Kurven',
    ids: ['nautilus', 'rose', 'lissajous', 'spirograph'],
  },
  {
    label: 'Wellen & Schwingungen',
    ids: ['wave', 'fourier', 'chladni'],
  },
  {
    label: '3D-Körper & Flächen',
    ids: [
      'torusknot',
      'mobius',
      'klein',
      'tesseract',
      'helix',
      'hyperboloid',
      'superformula',
      'platonic',
    ],
  },
];

interface ModelSidebarProps {
  open: boolean;
  activePatternId: PatternId;
  palette: PaletteConfig;
  onToggleOpen: () => void;
  onSelectPattern: (id: PatternId) => void;
}

export const ModelSidebar: React.FC<ModelSidebarProps> = ({
  open,
  activePatternId,
  palette,
  onToggleOpen,
  onSelectPattern,
}) => {
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const activePattern = PATTERN_MAP[activePatternId];

  const handleChoose = (id: PatternId) => {
    onSelectPattern(id);
    if (window.innerWidth < 1024) {
      onToggleOpen();
    }
  };

  const normalizedQuery = query.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!normalizedQuery) return MODEL_CATEGORIES;
    return MODEL_CATEGORIES.map((category) => {
      const catMatches = category.label.toLowerCase().includes(normalizedQuery);
      const ids = category.ids.filter((id) => {
        if (catMatches) return true;
        const p = PATTERN_MAP[id];
        return (
          p.shortLabel.toLowerCase().includes(normalizedQuery) ||
          p.title.toLowerCase().includes(normalizedQuery) ||
          p.subtitle.toLowerCase().includes(normalizedQuery) ||
          p.natureExamples.toLowerCase().includes(normalizedQuery)
        );
      });
      return { ...category, ids };
    }).filter((cat) => cat.ids.length > 0);
  }, [normalizedQuery]);

  const matchCount = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.ids.length, 0),
    [filteredCategories]
  );

  return (
    <>
      {/* Collapsed left-edge toggle handle */}
      <button
        type="button"
        onClick={onToggleOpen}
        aria-expanded={open}
        aria-controls="phi-model-drawer"
        title={open ? 'Modellauswahl schließen (L)' : 'Modelle auswählen (L)'}
        className={`fixed top-[72px] left-5 z-20 inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border transition-all duration-200 ease-out cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/40 ${
          open
            ? 'opacity-0 pointer-events-none -translate-x-2'
            : 'opacity-100 translate-x-0 bg-[#0c0f16]/90 border-white/12 text-neutral-200 hover:text-white hover:border-white/25'
        }`}
      >
        <PanelLeftOpen
          className="w-3.5 h-3.5"
          aria-hidden="true"
          style={{ color: palette.accentHex }}
        />
        <span>Modelle</span>
        <span className="text-neutral-600" aria-hidden="true">
          ·
        </span>
        <span className="text-neutral-400 font-normal">
          {activePattern.shortLabel}
        </span>
      </button>

      {/* Collapsible Left Model Drawer */}
      <aside
        id="phi-model-drawer"
        aria-label="Modellauswahl"
        aria-hidden={!open}
        className={`fixed top-[70px] left-4 bottom-5 z-30 w-[264px] max-w-[calc(100vw-32px)] flex flex-col rounded-2xl bg-[#0b0e15]/95 border border-white/12 transition-all duration-200 ease-out origin-left ${
          open
            ? 'translate-x-0 opacity-100 pointer-events-auto'
            : '-translate-x-6 opacity-0 pointer-events-none'
        }`}
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-white/[0.08] shrink-0">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="font-display text-sm font-medium text-white">
              Modelle
            </h2>
            <span className="font-mono-math text-[11px] text-neutral-500">
              {normalizedQuery ? `${matchCount}/${PATTERNS.length}` : PATTERNS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleOpen}
            title="Modellauswahl einklappen (L)"
            aria-label="Modellauswahl einklappen"
            className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Live Search Field */}
        <div className="px-3 pt-2.5 pb-2 border-b border-white/[0.07] shrink-0">
          <div className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-neutral-500 absolute left-2.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (query) {
                    e.stopPropagation();
                    setQuery('');
                  }
                }
              }}
              placeholder="Modell suchen …"
              aria-label="Modelle durchsuchen"
              className="w-full rounded-lg bg-white/[0.05] border border-white/[0.08] pl-8 pr-7 py-1.5 text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-white/25 focus:bg-white/[0.08] transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  searchRef.current?.focus();
                }}
                aria-label="Suche leeren"
                className="absolute right-2 p-0.5 text-neutral-400 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Categorized & Filtered Model List */}
        <nav
          aria-label="Mathematische Modelle nach Kategorie"
          className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 no-scrollbar"
        >
          {filteredCategories.length === 0 ? (
            <div className="px-3 py-8 text-center">
              <p className="text-xs text-neutral-400">
                Kein Modell für „{query}“ gefunden.
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-2 text-[11px] font-medium hover:underline cursor-pointer"
                style={{ color: palette.accentHex }}
              >
                Suche zurücksetzen
              </button>
            </div>
          ) : (
            filteredCategories.map((category) => (
              <div key={category.label}>
                <h3 className="px-2 mb-1.5 text-[11px] font-medium text-neutral-500 flex items-center justify-between">
                  <span className="truncate">{category.label}</span>
                  <span className="font-mono-math text-[10px] text-neutral-600 ml-2 shrink-0">
                    {category.ids.length}
                  </span>
                </h3>
                <ul className="space-y-0.5">
                  {category.ids.map((id) => {
                    const pattern = PATTERN_MAP[id];
                    const isActive = id === activePatternId;
                    return (
                      <li key={id}>
                        <button
                          type="button"
                          onClick={() => handleChoose(id)}
                          aria-current={isActive ? 'true' : undefined}
                          className={`w-full text-left px-2.5 py-2 rounded-xl transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-white/40 ${
                            isActive
                              ? 'bg-white/[0.1] text-white'
                              : 'text-neutral-300 hover:bg-white/[0.05] hover:text-white'
                          }`}
                          style={
                            isActive
                              ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}55` }
                              : undefined
                          }
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-medium truncate"
                              style={isActive ? { color: palette.accentHex } : undefined}
                            >
                              {pattern.shortLabel}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[10px] text-neutral-500 truncate">
                            {pattern.title}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))
          )}
        </nav>

        {/* Quiet Shortcut Hint Footer */}
        <div className="px-4 py-2.5 border-t border-white/[0.07] shrink-0 text-[10px] text-neutral-500">
          L Menü · H Werte · B Glow · Werte anklicken zum Tippen
        </div>
      </aside>
    </>
  );
};
