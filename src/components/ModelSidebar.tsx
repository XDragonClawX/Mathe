import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { ChevronDown, Compass, Keyboard, Play, Search, Star, X } from 'lucide-react';
import { categoryOf, MODEL_CATEGORIES } from '../patterns/categories';
import { GUIDED_TOURS, GuidedTour } from '../patterns/tours';
import {
  PaletteConfig,
  PATTERN_MAP,
  PATTERNS,
  PatternId,
} from '../patterns/types';

interface ModelSidebarProps {
  open: boolean;
  activePatternId: PatternId;
  activeTourId?: string | null;
  palette: PaletteConfig;
  favorites: PatternId[];
  onToggleFavorite: (id: PatternId) => void;
  onClose: () => void;
  onShowShortcuts: () => void;
  onSelectPattern: (id: PatternId) => void;
  onStartTour: (tour: GuidedTour) => void;
}

export const ModelSidebar: React.FC<ModelSidebarProps> = ({
  open,
  activePatternId,
  activeTourId,
  palette,
  favorites,
  onToggleFavorite,
  onClose,
  onShowShortcuts,
  onSelectPattern,
  onStartTour,
}) => {
  const [tab, setTab] = useState<'models' | 'tours'>('models');
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);
  const [openCategory, setOpenCategory] = useState<string | null>(() =>
    categoryOf(activePatternId)
  );

  // Follow the active model (previous/next buttons, browser back)
  useEffect(() => {
    setOpenCategory(categoryOf(activePatternId));
  }, [activePatternId]);

  // Hand focus back to the model switcher when the drawer closes around it
  useLayoutEffect(() => {
    if (!open && drawerRef.current?.contains(document.activeElement)) {
      document.getElementById('phi-model-switcher')?.focus();
    }
  }, [open]);

  const handleChoose = (id: PatternId) => {
    onSelectPattern(id);
    // The values of the chosen model take over the column
    onClose();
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
      {/* Scrim behind the bottom sheet on small screens */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[2px] phi-fade-scrim sm:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Model Drawer: left column on desktop, bottom sheet on phones */}
      <aside
        ref={drawerRef}
        id="phi-model-drawer"
        aria-label="Modellauswahl"
        inert={!open}
        className={`fixed z-40 flex flex-col phi-glass-surface transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.22,1.24,0.36,1)] inset-x-0 bottom-0 max-h-[75dvh] rounded-t-2xl sm:inset-x-auto sm:left-5 sm:top-[84px] sm:bottom-[calc(var(--dock-h)+28px)] sm:max-h-none sm:w-[272px] sm:rounded-2xl ${
          open
            ? 'translate-x-0 translate-y-0 opacity-100 pointer-events-auto'
            : 'translate-y-6 sm:translate-y-0 sm:-translate-x-6 opacity-0 pointer-events-none'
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
            onClick={onClose}
            title="Modellauswahl schließen (L)"
            aria-label="Modellauswahl schließen"
            className="inline-flex items-center justify-center w-11 h-11 -my-2 -mr-2 sm:w-7 sm:h-7 sm:my-0 sm:mr-0 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Drawer Tab Switcher: Alle Modelle vs. Themen-Touren */}
        <div className="px-3 pt-2.5 pb-2 border-b border-white/[0.07] space-y-2 shrink-0">
          <div
            role="tablist"
            aria-label="Ansicht im Modellmenü"
            className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'models'}
              onClick={() => setTab('models')}
              className={`h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                tab === 'models'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              Alle Modelle
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'tours'}
              onClick={() => setTab('tours')}
              className={`inline-flex items-center justify-center gap-1 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                tab === 'tours'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-neutral-400 hover:text-white'
              }`}
            >
              <Compass
                className="w-3 h-3"
                style={tab === 'tours' ? { color: palette.accentHex } : undefined}
                aria-hidden="true"
              />
              <span>Touren</span>
            </button>
          </div>

          {tab === 'models' && (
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
          )}
        </div>

        {/* Categorized & Filtered Model List OR Guided Tours */}
        {tab === 'tours' ? (
          <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5 no-scrollbar">
            <p className="text-[11px] leading-relaxed text-neutral-400 px-0.5">
              Geführte Einsteiger-Touren wählen automatisch passende Modelle, Parameter und Kamerawinkel.
            </p>
            {GUIDED_TOURS.map((tour) => {
              const isActive = activeTourId === tour.id;
              return (
                <div
                  key={tour.id}
                  className={`rounded-xl border p-3 transition-colors ${
                    isActive
                      ? 'bg-white/[0.08] border-white/25'
                      : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                  }`}
                  style={
                    isActive
                      ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}44` }
                      : undefined
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="text-[10px] font-medium uppercase tracking-wider"
                      style={{ color: palette.accentHex }}
                    >
                      {tour.level}
                    </span>
                  </div>
                  <h3 className="font-display mt-0.5 text-xs font-medium text-white">
                    {tour.title}
                  </h3>
                  <p className="mt-1 text-[11px] leading-relaxed text-neutral-400">
                    {tour.subtitle}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onStartTour(tour);
                      onClose();
                    }}
                    className="mt-2.5 w-full h-8 inline-flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-white bg-white/[0.08] hover:bg-white/[0.14] transition-colors cursor-pointer"
                    style={{
                      boxShadow: `inset 0 0 0 1px ${palette.accentHex}44`,
                    }}
                  >
                    <Play className="w-3 h-3" aria-hidden="true" />
                    <span>{isActive ? 'Tour fortsetzen' : 'Tour starten'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
        <nav
          aria-label="Mathematische Modelle nach Kategorie"
          className="flex-1 overflow-y-auto px-2.5 py-2 space-y-1 no-scrollbar"
        >
          {!normalizedQuery && favorites.length > 0 && (
            <div className="mb-2 pb-1.5 border-b border-white/[0.07]">
              <div className="flex items-center gap-1.5 px-2 py-1 text-[11px] font-medium text-neutral-400">
                <Star
                  className="w-3 h-3"
                  style={{ color: palette.accentHex, fill: palette.accentHex }}
                  aria-hidden="true"
                />
                <span className="flex-1">Favoriten</span>
                <span className="font-mono-math text-[10px] text-neutral-500">
                  {favorites.length}
                </span>
              </div>
              <ul className="space-y-0.5">
                {favorites.map((id) => {
                  const pattern = PATTERN_MAP[id];
                  if (!pattern) return null;
                  const isActive = id === activePatternId;
                  return (
                    <li key={`fav-${id}`} className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => handleChoose(id)}
                        title={pattern.title}
                        aria-current={isActive ? 'true' : undefined}
                        className={`flex-1 min-w-0 min-h-10 sm:min-h-8 text-left pl-6 pr-2 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-white/[0.1]'
                            : 'text-neutral-300 hover:bg-white/[0.05] hover:text-white'
                        }`}
                        style={
                          isActive
                            ? {
                                color: palette.accentHex,
                                boxShadow: `inset 0 0 0 1px ${palette.accentHex}55`,
                              }
                            : undefined
                        }
                      >
                        {pattern.shortLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(id)}
                        aria-label={`${pattern.shortLabel} aus Favoriten entfernen`}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.06] shrink-0 cursor-pointer"
                      >
                        <Star
                          className="w-3 h-3"
                          style={{
                            color: palette.accentHex,
                            fill: palette.accentHex,
                          }}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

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
            filteredCategories.map((category) => {
              const expanded =
                Boolean(normalizedQuery) || openCategory === category.label;
              const hasActive = category.ids.includes(activePatternId);
              return (
                <div key={category.label}>
                  <h3>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      onClick={() =>
                        setOpenCategory(expanded ? null : category.label)
                      }
                      disabled={Boolean(normalizedQuery)}
                      className="w-full min-h-11 sm:min-h-8 flex items-center gap-2 px-2 rounded-lg text-[11px] font-medium text-neutral-400 enabled:hover:text-white enabled:hover:bg-white/[0.05] enabled:cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
                      style={
                        hasActive && !expanded
                          ? { color: palette.accentHex }
                          : undefined
                      }
                    >
                      <ChevronDown
                        className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                          expanded ? '' : '-rotate-90'
                        }`}
                        aria-hidden="true"
                      />
                      <span className="flex-1 text-left truncate">
                        {category.label}
                      </span>
                      <span className="font-mono-math text-[10px] text-neutral-500 shrink-0">
                        {category.ids.length}
                      </span>
                    </button>
                  </h3>
                  {expanded && (
                    <ul className="phi-spring-section mt-0.5 mb-1 space-y-0.5">
                      {category.ids.map((id) => {
                        const pattern = PATTERN_MAP[id];
                        const isActive = id === activePatternId;
                        const isFav = favorites.includes(id);
                        return (
                          <li key={id} className="group flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => handleChoose(id)}
                              title={pattern.title}
                              aria-current={isActive ? 'true' : undefined}
                              className={`flex-1 min-w-0 min-h-11 sm:min-h-8 text-left pl-7 pr-2 rounded-lg text-xs font-medium truncate transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-1px] focus-visible:outline-white/40 ${
                                isActive
                                  ? 'bg-white/[0.1]'
                                  : 'text-neutral-300 hover:bg-white/[0.05] hover:text-white'
                              }`}
                              style={
                                isActive
                                  ? {
                                      color: palette.accentHex,
                                      boxShadow: `inset 0 0 0 1px ${palette.accentHex}55`,
                                    }
                                  : undefined
                              }
                            >
                              {pattern.shortLabel}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(id)}
                              aria-label={
                                isFav
                                  ? `${pattern.shortLabel} aus Favoriten entfernen`
                                  : `${pattern.shortLabel} als Favorit anheften`
                              }
                              title={isFav ? 'Favorit entfernen' : 'Als Favorit anheften'}
                              className={`inline-flex items-center justify-center w-8 h-8 rounded-lg transition-opacity shrink-0 cursor-pointer ${
                                isFav
                                  ? 'opacity-100 text-neutral-300 hover:bg-white/[0.06]'
                                  : 'opacity-40 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 text-neutral-500 hover:text-white hover:bg-white/[0.06]'
                              }`}
                            >
                              <Star
                                className="w-3 h-3"
                                style={
                                  isFav
                                    ? {
                                        color: palette.accentHex,
                                        fill: palette.accentHex,
                                      }
                                    : undefined
                                }
                                aria-hidden="true"
                              />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })
          )}
        </nav>
        )}

        <div className="px-3 py-1.5 border-t border-white/[0.07] shrink-0 hidden sm:block">
          <button
            type="button"
            onClick={onShowShortcuts}
            className="w-full min-h-8 flex items-center gap-2 px-2 rounded-lg text-[11px] text-neutral-400 hover:text-white hover:bg-white/[0.05] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Tastenkürzel (?)</span>
          </button>
        </div>
      </aside>
    </>
  );
};
