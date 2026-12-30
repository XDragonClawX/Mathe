import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Keyboard, Orbit, Play, Search, Shuffle, Star, X } from 'lucide-react';
import { MODEL_CATALOG } from '../patterns/catalog';
import { areaOf, MODEL_AREAS, PATTERN_ORDER, type ModelArea } from '../patterns/categories';
import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { PATTERN_MAP, type PatternId } from '../patterns/types';
import { LIBRARY_SECTIONS, type LibrarySection } from './librarySections';
import { MapGlyph } from './MapGlyph';
import './explore.css';

interface Props {
  desktop: boolean;
  tab: LibrarySection;
  setTab: (tab: LibrarySection) => void;
  activePatternId: PatternId;
  activeTourId?: string | null;
  favorites: PatternId[];
  onToggleFavorite: (id: PatternId) => void;
  onClose: () => void;
  onOpenMap: () => void;
  onShowShortcuts: () => void;
  onSelectPattern: (id: PatternId) => void;
  onStartTour: (tour: GuidedTour) => void;
}

const tint = (area: ModelArea) => ({ '--area': area.color } as CSSProperties);
const sizeOf = (area: ModelArea) => area.categories.reduce((sum, c) => sum + c.ids.length, 0);
/** Ein Zeichen, das den ganzen Bereich vertritt */
const AREA_GLYPHS: Record<string, PatternId> = {
  numbers: 'pi', forms: 'torusknot', nature: 'fibonacci', space: 'saturnrings', matter: 'orbitals',
};
const glyphOf = (area: ModelArea) => AREA_GLYPHS[area.id] ?? area.categories[0].ids[0];

/** „Entdecken“: alle Modelle nach fünf Bereichen, als Fragen oder als Reisen.
 *  Am Computer liegen Bereiche und Modelle nebeneinander, am Handy hintereinander. */
export function ModelSidebar({
  desktop, tab, setTab, activePatternId, activeTourId, favorites,
  onToggleFavorite, onClose, onOpenMap, onShowShortcuts, onSelectPattern, onStartTour,
}: Props) {
  const tours = tab === 'tours';
  const [area, setArea] = useState(() => areaOf(activePatternId));
  /** Handy: Liste eines Bereichs statt der Übersicht */
  const [inside, setInside] = useState(false);
  const [query, setQuery] = useState('');
  const panel = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const searching = terms.length > 0;

  const groups = useMemo(() => {
    if (!searching) return area.categories.map(c => ({ ...c, area }));
    return MODEL_AREAS.flatMap(a => a.categories.map(c => ({
      ...c, area: a,
      ids: c.ids.filter(id => terms.every(term => MODEL_CATALOG[id].searchText.includes(term))),
    }))).filter(c => c.ids.length);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, query]);
  const hits = groups.reduce((sum, c) => sum + c.ids.length, 0);

  // Zeiger und Tastatur landen beim Öffnen dort, wo man gerade ist
  useEffect(() => {
    const trigger = document.getElementById(tours ? 'phi-learning-trigger' : 'phi-model-switcher');
    const box = panel.current;
    const current = ['.explore-model[aria-current]', '.explore-area[aria-current]', '.explore-close']
      .map(selector => box?.querySelector<HTMLElement>(selector)).find(Boolean);
    current?.focus({ preventScroll: true });
    current?.scrollIntoView({ block: 'nearest' });
    return () => {
      if (box?.contains(document.activeElement) || document.activeElement === document.body) trigger?.focus({ preventScroll: true });
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const outside = (event: PointerEvent) => {
      const target = event.target as Element;
      if (!panel.current?.contains(target) && !target.closest('.museum-header')) onClose();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      onClose();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [onClose]);

  const choose = (id: PatternId) => { onSelectPattern(id); onClose(); };
  const enter = (next: ModelArea) => {
    setArea(next);
    setQuery('');
    setInside(true);
    if (!desktop) requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('.explore-back')?.focus());
  };
  const back = () => {
    setInside(false);
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('.explore-area[aria-current]')?.focus());
  };
  const surprise = () => {
    const others = PATTERN_ORDER.filter(id => id !== activePatternId);
    choose(others[Math.floor(Math.random() * others.length)]);
  };

  const showAreas = desktop || (!inside && !searching);
  const showList = desktop || inside || searching;
  const title = tours ? 'Reisen' : !desktop && inside && !searching ? area.label : 'Entdecken';

  const model = (id: PatternId) => {
    const favorite = favorites.includes(id);
    const name = PATTERN_MAP[id].shortLabel;
    return (
      <li key={id}>
        <button type="button" className="explore-model" onClick={() => choose(id)} title={MODEL_CATALOG[id].question}
          aria-current={id === activePatternId ? 'true' : undefined}>
          <MapGlyph id={id} /><span>{name}{searching && <small>{MODEL_CATALOG[id].question}</small>}</span>
        </button>
        <button type="button" className="explore-star" aria-pressed={favorite} onClick={() => onToggleFavorite(id)}
          aria-label={`${name} als Favorit`} title={favorite ? 'Favorit entfernen' : 'Als Favorit anheften'}>
          <Star size={15} aria-hidden="true" />
        </button>
      </li>
    );
  };

  return (
    <>
      <div className="library-scrim" aria-hidden="true" />
      <aside ref={panel} id="phi-model-drawer" className="explore phi-glass-surface" data-tab={tab} aria-label={tours ? 'Reisen' : 'Entdecken'}>
        <header className="explore-head">
          {!desktop && inside && !searching && !tours && (
            <button type="button" className="explore-back" onClick={back} aria-label="Zurück zu den Bereichen"><ChevronLeft size={20} /></button>
          )}
          <h2>{title}</h2>
          {!tours && <label className="library-search">
            <Search size={16} aria-hidden="true" />
            <input ref={search} type="search" value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Modell oder Thema suchen" aria-label="Modelle durchsuchen"
              onKeyDown={e => {
                if (e.key === 'Escape' && query) { e.preventDefault(); setQuery(''); }
                else if (e.key === 'Enter' && searching && hits === 1) choose(groups[0].ids[0]);
              }} />
            {query && <button type="button" onClick={() => { setQuery(''); search.current?.focus(); }} aria-label="Suche leeren"><X size={16} /></button>}
          </label>}
          <button type="button" className="explore-close" onClick={onClose} aria-label={`${tours ? 'Reisen' : 'Entdecken'} schließen`} title="Schließen (Esc)"><X size={19} /></button>
          <span className="sr-only" role="status">{searching ? `${hits} Treffer` : ''}</span>
        </header>

        {tours ? (
          <div className="explore-tours">
            <p>Folge einer Frage von Modell zu Modell. Du bestimmst das Tempo und kannst an jeder Station experimentieren.</p>
            <ul>
              {GUIDED_TOURS.map(tour => (
                <li key={tour.id}>
                  <h3>{tour.title}</h3>
                  <p>{tour.subtitle}</p>
                  <small>{tour.level}</small>
                  <button type="button" onClick={() => { if (activeTourId !== tour.id) onStartTour(tour); onClose(); }}>
                    <Play size={14} aria-hidden="true" />{activeTourId === tour.id ? 'Reise fortsetzen' : 'Reise starten'}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <div className="explore-body">
            {showAreas && (
              <nav className="explore-areas" aria-label="Bereiche">
                {MODEL_AREAS.map(a => (
                  <button type="button" key={a.id} className="explore-area" style={tint(a)} onClick={() => enter(a)}
                    aria-current={!searching && a === area ? 'true' : undefined}>
                    <MapGlyph id={glyphOf(a)} /><span>{a.label}<small>{sizeOf(a)} Modelle</small></span>
                    {!desktop && <ChevronRight size={18} aria-hidden="true" />}
                  </button>
                ))}
              </nav>
            )}

            {showList && (
              <div className="explore-list" key={searching ? 'search' : area.id}>
                <div className="explore-mode">
                  <h3>{searching ? (hits === 1 ? '1 Treffer' : `${hits} Treffer`) : desktop ? area.label : `${sizeOf(area)} Modelle`}</h3>
                  <div role="group" aria-label="Liste zeigt">
                    {LIBRARY_SECTIONS.map(({ id, label }) => (
                      <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>
                    ))}
                  </div>
                </div>
                {!hits && <p className="explore-empty">Kein Modell für „{query}“ gefunden.
                  <button type="button" onClick={() => { setQuery(''); search.current?.focus(); }}>Suche zurücksetzen</button></p>}
                {groups.map(group => (
                  <section key={group.label} style={tint(group.area)}>
                    <h4>{group.label}</h4>
                    {tab === 'questions' ? (
                      <ul className="explore-questions">
                        {group.ids.map(id => (
                          <li key={id}><button type="button" className="explore-model" onClick={() => choose(id)}
                            aria-current={id === activePatternId ? 'true' : undefined}>
                            <span>{MODEL_CATALOG[id].question}<small>{PATTERN_MAP[id].shortLabel}</small></span>
                            <ArrowUpRight size={16} aria-hidden="true" />
                          </button></li>
                        ))}
                      </ul>
                    ) : <ul className="explore-grid" data-hits={searching || undefined}>{group.ids.map(model)}</ul>}
                  </section>
                ))}
              </div>
            )}

            {showAreas && (
              <div className="explore-more">
                {favorites.length > 0 && <>
                  <h3>Favoriten</h3>
                  <ul className="explore-favorites">
                    {favorites.filter(id => PATTERN_MAP[id]).map(id => (
                      <li key={id}><button type="button" style={tint(areaOf(id))} onClick={() => choose(id)}
                        aria-current={id === activePatternId ? 'true' : undefined}>
                        <MapGlyph id={id} />{PATTERN_MAP[id].shortLabel}</button></li>
                    ))}
                  </ul>
                </>}
                <h3>Oder anders suchen</h3>
                <button type="button" className="door-item" onClick={() => { onClose(); onOpenMap(); }}>
                  <Orbit size={20} aria-hidden="true" /><span>Wissenskarte<small>Was hängt womit zusammen?</small></span></button>
                <button type="button" className="door-item" onClick={surprise}>
                  <Shuffle size={20} aria-hidden="true" /><span>Zufälliges Modell<small>Lass dich überraschen</small></span></button>
                {desktop && <button type="button" className="door-item" onClick={() => { onClose(); onShowShortcuts(); }}>
                  <Keyboard size={20} aria-hidden="true" /><span>Tastenkürzel<small>Alle Tasten im Überblick</small></span></button>}
              </div>
            )}
          </div>
        )}
      </aside>
    </>
  );
}
