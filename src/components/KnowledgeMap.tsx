import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronRight, Compass, MapPin, Orbit, Play, Search, X } from 'lucide-react';
import { MODEL_CATALOG } from '../patterns/catalog';
import { MODEL_CATEGORIES, PATTERN_ORDER } from '../patterns/categories';
import { bridge, connections, connectionCount, knowledgePath, routeTour } from '../patterns/knowledgeGraph';
import { PALETTES, PATTERN_MAP, type PatternId } from '../patterns/types';
import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { worldFor } from '../patterns/worlds';
import { MapGlyph } from './MapGlyph';
import './knowledgeMap.css';

interface Props {
  start: PatternId;
  onClose: () => void;
  onOpen: (id: PatternId) => void;
  onTour: (tour: GuidedTour, index?: number) => void;
}

const label = (id: PatternId) => PATTERN_MAP[id].shortLabel;
const color = (id: PatternId) => PALETTES[worldFor(id).paletteId].accentHex;
const tint = (id: PatternId) => ({ '--node': color(id) } as CSSProperties);
const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
const terms = new Map(PATTERN_ORDER.map(id => [id, normalize([
  MODEL_CATALOG[id].searchText, ...connections(id).map(link => link.reason),
].join(' '))]));

function Destination({ onChoose }: { onChoose: (id: PatternId) => void }) {
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const keywords = normalize(query.trim()).split(/\s+/);
  const groups = MODEL_CATEGORIES.map(c => ({
    ...c, ids: c.ids.filter(id => keywords.every(k => terms.get(id)!.includes(k))),
  })).filter(c => c.ids.length);
  const matches = groups.flatMap(c => c.ids);
  const name = normalize(query.trim());
  const first = matches.find(id => normalize(label(id)) === name)
    ?? matches.find(id => normalize(label(id)).startsWith(name)) ?? matches[0];

  function choose(id: PatternId) {
    setExpanded(false);
    setQuery('');
    onChoose(id);
  }

  return <div className="atlas-finder" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false);
  }} onKeyDown={e => {
    if (e.key === 'Escape' && expanded) {
      e.preventDefault();
      input.current?.focus();
      setExpanded(false);
    }
  }}>
    <Search size={17} aria-hidden="true"/>
    <input type="search" ref={input} placeholder="Ziel oder Thema suchen" aria-label="Ziel oder Thema suchen"
      aria-expanded={expanded} aria-controls="map-results" value={query} autoComplete="off"
      onChange={e => { setQuery(e.target.value); setExpanded(true); }}
      onFocus={() => setExpanded(true)} onClick={() => setExpanded(true)}
      onKeyDown={e => {
        if (e.key === 'Enter' && first) choose(first);
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          document.querySelector<HTMLButtonElement>('#map-results button')?.focus();
        }
      }}/>
    {expanded && <div id="map-results" key={query} className="atlas-results">
      {!groups.length && <p role="status">Kein Treffer. Versuche ein anderes Stichwort.</p>}
      {groups.map(c => <section key={c.world}>
        <h3>{c.label}</h3>
        {c.ids.map(id => <button type="button" key={id} onMouseDown={e => e.preventDefault()}
          onClick={() => choose(id)} style={tint(id)}><i/>{label(id)}<ChevronRight size={14}/></button>)}
      </section>)}
    </div>}
  </div>;
}

function nodePosition(i: number, count: number) {
  const angle = 2 * Math.PI * i / count - Math.PI / 2 + (count === 2 ? Math.PI / 3 : 0);
  return { x: 50 + 33 * Math.cos(angle), y: 46 + 33 * Math.sin(angle) };
}

const stars = Array.from({ length: 170 }, (_, i) =>
  <circle key={i} cx={(i * 193.87) % 600} cy={(i * i * 19.33 + i * 83.5) % 500}
    r={i % 7 === 0 ? 1.15 : 0.62} fill="#b9dfff" opacity={0.17 + i % 5 * 0.1}/>);

export default function KnowledgeMap({ start, onOpen, onTour, onClose }: Props) {
  const [history, setHistory] = useState([start]);
  const [hover, setHover] = useState<PatternId | null>(null);
  const focus = history[history.length - 1];
  const info = MODEL_CATALOG[focus];
  const path = useMemo(() => knowledgePath(start, focus), [start, focus]);
  const nearby = connections(focus);
  const previous = history[history.length - 2];
  const lastBridge = previous && bridge(previous, focus);
  const panel = useRef<HTMLElement>(null);
  const graph = useRef<HTMLDivElement>(null);
  const center = useRef<HTMLButtonElement>(null);
  const tours = GUIDED_TOURS.filter(t => t.stops.some(s => s.patternId === focus));

  function move(next: PatternId[]) {
    setHistory(next);
    setHover(null);
    if (panel.current) panel.current.scrollTop = 0;
    if (graph.current) graph.current.scrollTop = 0;
    center.current?.focus({ preventScroll: true });
  }
  function visit(id: PatternId) {
    move(id === focus ? history : [...history, id]);
  }
  function feedback(id: PatternId) {
    return {
      onFocus: () => setHover(id), onBlur: () => setHover(null),
      onMouseEnter: () => setHover(id), onMouseLeave: () => setHover(null),
    };
  }

  return <div className="atlas" style={tint(focus)}>
    <header className="atlas-head">
      <Orbit size={29} aria-hidden="true"/>
      <div><h2 id="map-title">Wissenskarte</h2>
        <small>{PATTERN_ORDER.length} Modelle · {connectionCount} Verbindungen</small>
      </div>
      <Destination onChoose={visit}/>
      <button type="button" className="atlas-close" aria-label="Wissenskarte schließen" onClick={onClose}><X size={21}/></button>
    </header>
    <div className="atlas-body" ref={graph}>
      <section className="atlas-sky" aria-label="Verbundene Modelle">
        <div className="atlas-tools">
          <button type="button" disabled={history.length < 2} onClick={() => move(history.slice(0, -1))}>
            <ArrowLeft size={15}/> Zurück
          </button>
          <button type="button" onClick={() => move([start])} title="Zum Ausgangsmodell" disabled={focus === start}>
            <MapPin size={14}/> {label(start)}
          </button>
        </div>
        <div className="atlas-orbit">
          <svg className="atlas-lines" viewBox="0 0 600 500" preserveAspectRatio="none" aria-hidden="true">
            {stars}
            <g stroke="#c6dfff" fill="none" opacity=".16">
              <ellipse cx="300" cy="230" rx="198" ry="165" strokeDasharray="2 6"/>
              <ellipse cx="300" cy="230" rx="116" ry="97" opacity=".55"/>
              <ellipse cx="300" cy="230" rx="260" ry="216" opacity=".43"/>
            </g>
            {nearby.map(({ id }, i) => {
              const { x, y } = nodePosition(i, nearby.length);
              const dx = x * 6 - 300, dy = y * 5 - 230;
              const mx = 300 + dx / 2 - dy * 0.19, my = 230 + dy / 2 + dx * 0.19;
              return <g key={id} stroke={color(id)} opacity={hover && hover !== id ? 0.22 : 0.88}>
                <path d={`M300 230 Q${mx} ${my} ${x * 6} ${y * 5}`} fill="none"
                  strokeWidth={hover === id ? 2.4 : 1.25} vectorEffect="non-scaling-stroke"/>
                <circle cx={300 + dx / 2 - dy * 0.095} cy={230 + dy / 2 + dx * 0.095} r="2.6" fill={color(id)}/>
              </g>;
            })}
          </svg>
          <button type="button" ref={center} className="atlas-node atlas-center" onClick={() => onOpen(focus)}
            aria-label={label(focus) + ' öffnen'}><span><MapGlyph id={focus}/></span><b>{label(focus)}</b></button>
          {nearby.map(({ id, reason }, i) => {
            const { x, y } = nodePosition(i, nearby.length);
            return <button type="button" className="atlas-node" key={id} data-lit={hover === id}
              style={{ ...tint(id), left: x + '%', top: y + '%' }} aria-label={label(id) + ' erkunden'}
              aria-description={reason} onClick={() => visit(id)} {...feedback(id)}>
              <span><MapGlyph id={id}/></span><b>{label(id)}</b>
            </button>;
          })}
        </div>
        <p className="atlas-hint">
          {(hover && bridge(focus, hover)) || (lastBridge && <><strong>{label(previous)}</strong> · {lastBridge}</>)
            || 'Wähle ein Modell am Rand, um seine Verbindungen zu sehen.'}
        </p>
      </section>
      <aside className="atlas-info" ref={panel} aria-label="Modell und Reise">
        <div aria-live="polite">
          <small>{info.category}</small>
          <h3>{label(focus)}</h3>
          <p>{info.question}</p>
        </div>
        <button type="button" className="atlas-open" onClick={() => onOpen(focus)}>
          {focus === start ? 'Zurück zum Modell' : 'Modell öffnen'}<ArrowUpRight size={17}/>
        </button>
        {path.length > 1 && <section className="atlas-route">
          <h4>Kürzester Weg · {path.length} Stationen</h4>
          <button type="button" className="atlas-go" onClick={() => onTour(routeTour(path))}>
            <Play size={15}/> Als Reise starten
          </button>
          <ol>{path.map((id, i) => <li key={id} style={tint(id)}>
            {i > 0 && <span>{bridge(path[i-1], id)}</span>}
            <button type="button" onClick={() => visit(id)} disabled={focus === id}><i/>{label(id)}</button>
          </li>)}</ol>
        </section>}
        <section>
          <h4>Was verbindet die Modelle?</h4>
          {nearby.map(({ id, reason }) => <button type="button" key={id} style={tint(id)}
            className="atlas-link" onClick={() => visit(id)} {...feedback(id)}>
            <i/><span>{label(id)}<small>{reason}</small></span><ChevronRight size={15}/>
          </button>)}
        </section>
        {tours.length > 0 && <section>
          <h4>Geführte Reisen</h4>
          {tours.map(t => <button type="button" key={t.id} className="atlas-link" onClick={() => onTour(t)}>
            <Compass size={17}/><span>{t.title}<small>{t.level}</small></span><ChevronRight size={15}/>
          </button>)}
        </section>}
      </aside>
    </div>
  </div>;
}
