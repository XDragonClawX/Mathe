import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Palette,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { MODEL_CATALOG } from '../patterns/catalog';
import { GUIDED_TOURS, GuidedTour } from '../patterns/tours';
import {
  PALETTE_GROUP_LABELS,
  PALETTE_LIST,
  PaletteConfig,
  PaletteId,
  PATTERNS,
  PatternId,
} from '../patterns/types';

export interface CommandAction {
  id: string;
  label: string;
  detail: string;
  shortcut?: string;
  keywords: string;
  run: () => void;
}

interface CommandPaletteProps {
  open: boolean;
  activePatternId: PatternId;
  activePalette: PaletteConfig;
  favorites: PatternId[];
  actions: CommandAction[];
  onToggleFavorite: (id: PatternId) => void;
  onSelectPattern: (id: PatternId) => void;
  onSelectPalette: (id: PaletteId) => void;
  onStartTour: (tour: GuidedTour) => void;
  onClose: () => void;
}

type PaletteEntry =
  | {
      kind: 'model';
      key: string;
      group: string;
      patternId: PatternId;
      title: string;
      subtitle: string;
      isFavorite: boolean;
      searchBlob: string;
    }
  | {
      kind: 'tour';
      key: string;
      group: string;
      tour: GuidedTour;
      title: string;
      subtitle: string;
      searchBlob: string;
    }
  | {
      kind: 'action';
      key: string;
      group: string;
      action: CommandAction;
      title: string;
      subtitle: string;
      searchBlob: string;
    }
  | {
      kind: 'palette';
      key: string;
      group: string;
      paletteId: PaletteId;
      swatch: string;
      title: string;
      subtitle: string;
      searchBlob: string;
    };

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  activePatternId,
  activePalette,
  favorites,
  actions,
  onToggleFavorite,
  onSelectPattern,
  onSelectPalette,
  onStartTour,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = window.setTimeout(() => inputRef.current?.focus(), 10);
    return () => window.clearTimeout(id);
  }, [open]);

  const allEntries = useMemo<PaletteEntry[]>(() => {
    if (!open) return [];
    const favSet = new Set(favorites);
    const favEntries: PaletteEntry[] = [];
    const modelEntries: PaletteEntry[] = [];

    for (const p of PATTERNS) {
      const { category: cat, searchText } = MODEL_CATALOG[p.id];
      const isFav = favSet.has(p.id);
      const entry: PaletteEntry = {
        kind: 'model',
        key: `${isFav ? 'fav' : 'mod'}:${p.id}`,
        group: isFav ? 'Favoriten' : 'Modelle',
        patternId: p.id,
        title: p.shortLabel,
        subtitle: `${cat} · ${p.title}`,
        isFavorite: isFav,
        searchBlob: searchText,
      };
      if (isFav) favEntries.push(entry);
      else modelEntries.push(entry);
    }

    const tourEntries: PaletteEntry[] = GUIDED_TOURS.map((tour) => ({
      kind: 'tour',
      key: `tour:${tour.id}`,
      group: 'Themen-Touren',
      tour,
      title: tour.title,
      subtitle: `${tour.level} · ${tour.stops.length} Stationen`,
      searchBlob: `tour ${tour.title} ${tour.subtitle} ${tour.level}`.toLowerCase(),
    }));

    const actionEntries: PaletteEntry[] = actions.map((action) => ({
      kind: 'action',
      key: `act:${action.id}`,
      group: 'Schnellbefehle',
      action,
      title: action.label,
      subtitle: action.detail,
      searchBlob: `${action.label} ${action.detail} ${action.keywords}`.toLowerCase(),
    }));

    const paletteEntries: PaletteEntry[] = PALETTE_LIST.map((pal) => {
      const groupLabel = PALETTE_GROUP_LABELS[pal.group];
      return {
        kind: 'palette',
        key: `pal:${pal.id}`,
        group: 'Farbstimmungen',
        paletteId: pal.id,
        swatch: `linear-gradient(135deg, ${pal.outer} 0%, ${pal.mid} 55%, ${pal.core} 100%)`,
        title: `Farbe: ${pal.label}`,
        subtitle: `${groupLabel} · Auf Szene und Glow anwenden`,
        searchBlob: `farbe palette ${groupLabel} ${pal.group} ${pal.label} ${pal.id}`.toLowerCase(),
      };
    });

    return [
      ...favEntries,
      ...actionEntries,
      ...modelEntries,
      ...tourEntries,
      ...paletteEntries,
    ];
  }, [actions, favorites, open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      // Without query, keep Favoriten, Schnellbefehle, and first 18 Modelle + Touren concise and fast
      const favs = allEntries.filter((e) => e.group === 'Favoriten');
      const acts = allEntries.filter((e) => e.group === 'Schnellbefehle').slice(0, 6);
      const mods = allEntries.filter((e) => e.group === 'Modelle').slice(0, 14);
      const tours = allEntries.filter((e) => e.group === 'Themen-Touren');
      return [...favs, ...acts, ...mods, ...tours];
    }
    const terms = q.split(/\s+/).filter(Boolean);
    return allEntries.filter((entry) =>
      terms.every((t) => entry.searchBlob.includes(t))
    );
  }, [allEntries, query]);

  useEffect(() => {
    setActiveIndex((idx) =>
      filtered.length === 0 ? 0 : Math.min(idx, filtered.length - 1)
    );
  }, [filtered.length]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-cp-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  if (!open) return null;

  const executeEntry = (entry: PaletteEntry) => {
    if (entry.kind === 'model') {
      onSelectPattern(entry.patternId);
      onClose();
    } else if (entry.kind === 'tour') {
      onStartTour(entry.tour);
      onClose();
    } else if (entry.kind === 'action') {
      entry.action.run();
      onClose();
    } else if (entry.kind === 'palette') {
      onSelectPalette(entry.paletteId);
      onClose();
    }
  };

  let lastGroup = '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-3 sm:px-4 bg-black/60 backdrop-blur-xs phi-fade-scrim"
      role="dialog"
      aria-modal="true"
      aria-label="Schnellsuche und Befehle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl phi-glass-surface phi-spring-modal overflow-hidden shadow-2xl">
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-white/[0.08]">
          <Search
            className="w-4 h-4 shrink-0"
            style={{ color: activePalette.accentHex }}
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filtered.length === 0 ? 0 : (prev + 1) % filtered.length
                );
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActiveIndex((prev) =>
                  filtered.length === 0
                    ? 0
                    : (prev - 1 + filtered.length) % filtered.length
                );
              } else if (e.key === 'Enter' && filtered[activeIndex]) {
                e.preventDefault();
                executeEntry(filtered[activeIndex]);
              }
            }}
            placeholder="Modell, Formel, Tour oder Befehl suchen …"
            aria-label="Schnellsuche"
            className="flex-1 min-w-0 bg-transparent text-sm text-white placeholder:text-neutral-500 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Eingabe leeren"
              className="p-1 text-neutral-400 hover:text-white rounded-md cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/[0.08] font-mono-math text-[10px] text-neutral-300 hover:text-white cursor-pointer"
          >
            Esc
          </button>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="max-h-[58vh] overflow-y-auto px-2 py-2 space-y-0.5 no-scrollbar"
        >
          {filtered.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-xs text-neutral-400">
                Keine Treffer für „{query}“.
              </p>
            </div>
          ) : (
            filtered.map((entry, idx) => {
              const showHeader = entry.group !== lastGroup;
              lastGroup = entry.group;
              const isSelected = idx === activeIndex;
              const isCurrentModel =
                entry.kind === 'model' && entry.patternId === activePatternId;

              return (
                <React.Fragment key={entry.key}>
                  {showHeader && (
                    <div className="px-2.5 pt-2 pb-1 text-[11px] font-medium text-neutral-500 select-none">
                      {entry.group}
                    </div>
                  )}
                  <div
                    data-cp-index={idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => executeEntry(entry)}
                    role="button"
                    tabIndex={-1}
                    className={`flex items-center gap-2.5 px-2.5 py-2 rounded-xl cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-white/[0.11] text-white'
                        : 'text-neutral-300 hover:bg-white/[0.06]'
                    }`}
                  >
                    {entry.kind === 'model' && (
                      <Sparkles
                        className="w-3.5 h-3.5 shrink-0"
                        style={
                          isCurrentModel
                            ? { color: activePalette.accentHex }
                            : undefined
                        }
                        aria-hidden="true"
                      />
                    )}
                    {entry.kind === 'tour' && (
                      <Compass
                        className="w-3.5 h-3.5 shrink-0 text-neutral-400"
                        aria-hidden="true"
                      />
                    )}
                    {entry.kind === 'action' && (
                      <Search
                        className="w-3.5 h-3.5 shrink-0 text-neutral-400"
                        aria-hidden="true"
                      />
                    )}
                    {entry.kind === 'palette' && (
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/20"
                        style={{ background: entry.swatch }}
                        aria-hidden="true"
                      />
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="text-xs font-medium truncate"
                          style={
                            isCurrentModel
                              ? { color: activePalette.accentHex }
                              : undefined
                          }
                        >
                          {entry.title}
                        </span>
                        {isCurrentModel && (
                          <span className="text-[10px] text-neutral-400 shrink-0">
                            · Aktiv
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-neutral-500 truncate">
                        {entry.subtitle}
                      </p>
                    </div>

                    {entry.kind === 'model' && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(entry.patternId);
                        }}
                        aria-label={
                          entry.isFavorite
                            ? `${entry.title} aus Favoriten entfernen`
                            : `${entry.title} als Favorit anheften`
                        }
                        title={
                          entry.isFavorite
                            ? 'Aus Favoriten entfernen'
                            : 'Als Favorit anheften'
                        }
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-500 hover:text-white hover:bg-white/[0.08] transition-colors shrink-0 cursor-pointer"
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          style={
                            entry.isFavorite
                              ? {
                                  color: activePalette.accentHex,
                                  fill: activePalette.accentHex,
                                }
                              : undefined
                          }
                          aria-hidden="true"
                        />
                      </button>
                    )}

                    {entry.kind === 'action' && entry.action.shortcut && (
                      <kbd className="font-mono-math rounded bg-white/[0.08] px-1.5 py-0.5 text-[10px] text-neutral-300 shrink-0">
                        {entry.action.shortcut}
                      </kbd>
                    )}
                    {entry.kind === 'palette' && (
                      <Palette
                        className="w-3.5 h-3.5 text-neutral-500 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Quiet Footer Hint */}
        <div className="flex items-center justify-between gap-3 px-4 py-2 border-t border-white/[0.07] text-[11px] text-neutral-500">
          <span>↑↓ Auswählen · Eingabe Öffnen · Stern Favorit</span>
          <span className="font-mono-math hidden sm:inline">
            {PATTERNS.length} Modelle
          </span>
        </div>
      </div>
    </div>
  );
};
