import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { MODEL_CATALOG } from '../patterns/catalog';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Compass, Footprints, Orbit, X } from 'lucide-react';
import Knowledge, { type KnowledgeTab } from './Knowledge';
import { RELATED_PATTERNS } from '../patterns/related';
import { PATTERN_MAP, type PatternDef, type PatternId } from '../patterns/types';

const tabs = [
  ['intro', 'Einstieg'],
  ['observe', 'Am Modell'],
  ['math', 'Herleitung'],
] as const;

interface InfoDrawerProps {
  pattern: PatternDef;
  formula: string;
  values: Record<string, number>;
  onChangeValue?: (key: string, value: number) => void;
  initialTab: KnowledgeTab;
  onExperiment?: () => void;
  labOpen: boolean;
  onStartTour: (tour: GuidedTour, index: number) => void;
  onOpenMap: () => void;
  onWalk?: () => void;
  onClose: () => void;
  onSelectPattern: (id: PatternId) => void;
}

export function InfoDrawer({
  pattern, formula, values, initialTab, onExperiment, onChangeValue, labOpen, onStartTour, onOpenMap, onWalk, onClose, onSelectPattern,
}: InfoDrawerProps) {
  const [tab, setTab] = useState(initialTab);
  const [step, setStep] = useState(0);
  const starting = useRef(values);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stops = MODEL_CATALOG[pattern.id].stops;
  const related = RELATED_PATTERNS[pattern.id];
  useLayoutEffect(() => {
    const origin = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (origin instanceof HTMLElement && origin.isConnected) origin.focus({ preventScroll: true });
    };
  }, []);
  const select = (next: KnowledgeTab) => {
    setTab(next);
    document.getElementById('read-' + next)?.focus({ preventScroll: true });
  };

  return (
    <aside aria-label="Erklärung zum Modell" className="exhibit-info reading"
      onKeyDown={event => {
        if (event.key === 'Escape' && event.target instanceof HTMLInputElement) onClose();
      }}>
      <header>
        <div>
          <div><small>{pattern.shortLabel} · Erklärung</small><h2>{pattern.title}</h2></div>
          <button type="button" ref={closeRef} onClick={onClose} aria-label="Schließen"><X size={18}/></button>
        </div>
        <div role="tablist" aria-label="Erklärungsebenen">
          {tabs.map(([id, name], i) => (
            <button type="button" role="tab" id={'read-' + id} key={id}
              tabIndex={tab === id ? 0 : -1} aria-selected={tab === id} aria-controls="reading-panel"
              onClick={() => select(id)}
              onKeyDown={e => {
                const n = tabs.length;
                const index = { ArrowRight: (i+1)%n, ArrowLeft: (i+n-1)%n, Home: 0, End: n-1 }[e.key];
                if (typeof index === 'number') { e.preventDefault(); select(tabs[index][0]); }
              }}>{name}</button>
          ))}
        </div>
      </header>
      <div key={tab} role="tabpanel" id="reading-panel" tabIndex={0} aria-labelledby={'read-' + tab}>
        {onWalk && tab === 'intro' && (
          <button type="button" className="walk-start" onClick={onWalk}>
            <Footprints size={16} aria-hidden="true"/>
            {pattern.id === 'fibonacci' ? 'Samen für Samen erklären' : 'Schritt für Schritt am Modell'}
          </button>
        )}
        <Knowledge id={pattern.id} values={values} formula={formula} tab={tab} onTab={select}
          starting={starting.current} onChangeValue={onChangeValue}
          step={step} onStep={setStep} onExperiment={onExperiment} labOpen={labOpen}/>

        {stops.map(({ tourId, index }) => {
          const tour = GUIDED_TOURS.find((item) => item.id === tourId);
          if (!tour) return null;
          return (
            <button type="button" className="journey-link" key={tourId + index}
              onClick={() => onStartTour(tour, index)}>
              <Compass size={18} aria-hidden="true" />
              <span><small>Reise ab Station {index + 1} von {tour.stops.length}</small>{tour.title}</span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          );
        })}
        <button type="button" className="journey-link" aria-haspopup="dialog" onClick={onOpenMap}>
          <Orbit size={19} aria-hidden="true"/>
          <span><small>Verbindungen erkunden</small>Wissenskarte öffnen</span>
          <ArrowRight size={16} aria-hidden="true"/>
        </button>
        {related.length > 0 && (
          <nav
            aria-label="Verwandte Modelle"
            className="pt-2.5 border-t border-white/[0.08]"
          >
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
              Verwandte Modelle
            </h3>
            <ul className="space-y-1">
              {related.map((r) => (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => onSelectPattern(r.id)}
                    className="group w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-xs font-medium text-white">
                        {PATTERN_MAP[r.id].shortLabel}
                      </span>
                      <span className="block text-[11px] leading-snug text-neutral-400">
                        {r.reason}
                      </span>
                    </span>
                    <ArrowRight
                      className="w-3.5 h-3.5 shrink-0 text-neutral-500 group-hover:text-white transition-colors"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>

    </aside>
  );
}
