import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { MODEL_CATALOG } from '../patterns/catalog';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, FunctionSquare, Compass, X } from 'lucide-react';
import type { PatternDerivation } from '../patterns/derivations';
import { RELATED_PATTERNS } from '../patterns/related';
import { PaletteConfig, PATTERN_MAP, PatternDef, PatternId } from '../patterns/types';

interface InfoDrawerProps {
  pattern: PatternDef;
  formula: string;
  palette: PaletteConfig;
  onStartTour: (tour: GuidedTour, index: number) => void;
  onClose: () => void;
  /** Wechselt zu einem verwandten Modell */
  onSelectPattern: (id: PatternId) => void;
}

export const InfoDrawer: React.FC<InfoDrawerProps> = ({
  pattern,
  formula,
  palette,
  onStartTour,
  onClose,
  onSelectPattern,
}) => {
  const [tab, setTab] = useState<'overview' | 'derivation'>('overview');
  const closeRef = useRef<HTMLButtonElement>(null);
  const stops = MODEL_CATALOG[pattern.id].stops;
  useLayoutEffect(() => {
    const origin = document.activeElement;
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      if (origin instanceof HTMLElement && origin.isConnected) origin.focus({ preventScroll: true });
    };
  }, []);
  const [library, setLibrary] = useState<Record<PatternId, PatternDerivation> | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (tab !== 'derivation' || library || failed) return;
    let active = true;
    import('../patterns/derivations').then(
      (module) => { if (active) setLibrary(module.PATTERN_DERIVATIONS); },
      () => { if (active) setFailed(true); }
    );
    return () => { active = false; };
  }, [attempt, tab, library, failed]);
  const deriv = library?.[pattern.id];
  const related = (RELATED_PATTERNS[pattern.id] ?? []).filter(
    (r) => PATTERN_MAP[r.id]
  );

  return (
    <aside
      aria-label="Erläuterung und Herleitung zum Muster"
      className="exhibit-info fixed top-[68px] right-3 sm:top-16 sm:right-5 z-30 flex flex-col w-[calc(100vw-24px)] max-w-md max-h-[calc(100dvh-100px)] rounded-2xl phi-glass-surface phi-spring-menu-header text-left overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.08] shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-medium text-white">
              {pattern.title}
            </h2>
            <p
              className="font-mono-math mt-1 text-[11px] truncate"
              style={{ color: palette.accentHex }}
              title={formula}
            >
              {formula}
            </p>
          </div>
          <button
            type="button"
            ref={closeRef}
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 rounded-lg hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-tab switcher */}
        <div
          role="tablist"
          aria-label="Info-Ansichten"
          className="mt-3 grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            onClick={() => setTab('overview')}
            className={`inline-flex items-center justify-center gap-1.5 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'overview'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <BookOpen
              className="w-3.5 h-3.5"
              style={tab === 'overview' ? { color: palette.accentHex } : undefined}
              aria-hidden="true"
            />
            <span>Überblick</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tab === 'derivation'}
            onClick={() => setTab('derivation')}
            className={`inline-flex items-center justify-center gap-1.5 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'derivation'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <FunctionSquare
              className="w-3.5 h-3.5"
              style={tab === 'derivation' ? { color: palette.accentHex } : undefined}
              aria-hidden="true"
            />
            <span>Herleitung</span>
          </button>
        </div>
      </div>

      {/* Scrollable body */}
      <div key={tab} className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5">
        {tab === 'derivation' && !deriv ? (
          <div className="text-sm text-neutral-300" role="status">
            {failed ? (
              <>
                <p>Die Herleitung konnte nicht geladen werden.</p>
                <button type="button" className="mt-2 underline"
                  onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>
                  Erneut versuchen
                </button>
              </>
            ) : 'Herleitung wird geladen …'}
          </div>
        ) : tab === 'derivation' && deriv ? (
          <>
            <div
              className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3"
              style={{
                boxShadow: `inset 2px 0 0 0 ${palette.accentHex}`,
              }}
            >
              <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                {deriv.principle}
              </div>
              <div className="font-mono-math mt-1.5 text-xs leading-relaxed text-white break-words">
                {deriv.keyEquation}
              </div>
            </div>

            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-2">
                Schrittweise Herleitung
              </h3>
              <ol className="space-y-2">
                {deriv.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-200"
                  >
                    <span
                      className="font-mono-math shrink-0 mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-semibold bg-white/[0.07]"
                      style={{ color: palette.accentHex }}
                    >
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {deriv.symbols.length > 0 && (
              <div className="pt-2.5 border-t border-white/[0.08]">
                <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
                  Größen &amp; Symbole
                </h3>
                <dl className="space-y-1.5">
                  {deriv.symbols.map((s) => (
                    <div
                      key={s.sym}
                      className="flex items-baseline gap-2.5 text-xs"
                    >
                      <dt
                        className="font-mono-math shrink-0 min-w-[52px] font-medium"
                        style={{ color: palette.accentHex }}
                      >
                        {s.sym}
                      </dt>
                      <dd className="text-neutral-300 leading-snug">
                        {s.meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <h3 className="font-display text-lg leading-snug text-white mb-2">
                {MODEL_CATALOG[pattern.id].question}
              </h3>
              <p className="text-xs leading-relaxed text-neutral-200">
                {pattern.natureNote}
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                Beispiele aus Natur &amp; Technik
              </h3>
              <p className="text-xs leading-relaxed text-neutral-300">
                {pattern.natureExamples}
              </p>
            </div>
          </>
        )}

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
        {related.length > 0 && (
          <nav
            aria-label="Verwandte Modelle"
            className="pt-2.5 border-t border-white/[0.08]"
          >
            <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
              Gleiche Mathematik in …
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
};
