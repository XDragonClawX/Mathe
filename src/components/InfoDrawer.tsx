import { QuizFeedback } from './QuizFeedback';
import { recordReview } from '../utils/reviews';
import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { MODEL_CATALOG } from '../patterns/catalog';
import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, BookMarked, Check, ChevronDown, Compass, FlaskConical, Orbit, X } from 'lucide-react';
import Knowledge, { type KnowledgeTab } from './Knowledge';
import { RELATED_PATTERNS } from '../patterns/related';
import {
  featuredModelById,
  natureSpotlightsForModel,
  quizQuestionsForModel,
  tracksForModel,
} from '../patterns/learningEntry';
import { PATTERN_MAP, type PatternDef, type PatternId } from '../patterns/types';

import { levels as tabs, loadPreference, preferenceKey, recommendedLevel, type Preference } from '../patterns/readingLevels';

const CurveStudy = lazy(() => import('./CurveStudy'));

import type { LessonScene } from './LessonMarkers';

interface InfoDrawerProps extends LessonScene {
  curve?: {
    initial: boolean;
    tangent: boolean;
    animateTangent: boolean;
    tangentSpeed: number;
    integral: boolean;
    onTangent: () => void;
    onToggleAnimateTangent: () => void;
    onChangeTangentSpeed: (next: number) => void;
    onIntegral: () => void;
  };
  pattern: PatternDef;
  formula: string;
  values: Record<string, number>;
  onCompare?: (values: Record<string, number>) => void;
  onChangeValue?: (key: string, value: number) => void;
  onExperiment?: () => void;
  labOpen: boolean;
  onStartTour: (tour: GuidedTour, index: number) => void;
  onOpenMap: () => void;
  onOpenLearn?: () => void;
  onWalk?: () => void;
  experimentSolved?: boolean;
  quizSolved?: ReadonlySet<string>;
  onMarkQuizSolved?: (questionId: string) => void;
  note?: string;
  onSaveNote?: (text: string) => void;
  onClose: () => void;
  onSelectPattern: (id: PatternId) => void;
}

export function InfoDrawer({
  scene, viewport, curve, pattern, formula, values, onExperiment, onCompare, onChangeValue, labOpen, onStartTour, onOpenMap, onOpenLearn, onWalk, experimentSolved, quizSolved, onMarkQuizSolved, note, onSaveNote, onClose, onSelectPattern,
}: InfoDrawerProps) {
  const [preference, setPreference] = useState(loadPreference);
  const [storageFailed, setStorageFailed] = useState(false);
  const [studying, setStudying] = useState(curve?.initial ?? false);
  const [step, setStep] = useState(0);
  const [pickedOption, setPickedOption] = useState<number | null>(null);
  const starting = useRef(values);
  const closeRef = useRef<HTMLButtonElement>(null);
  const stops = MODEL_CATALOG[pattern.id].stops;
  const related = RELATED_PATTERNS[pattern.id];
  const featured = featuredModelById(pattern.id);
  const tracks = tracksForModel(pattern.id);
  const natureExamples = natureSpotlightsForModel(pattern.id);
  const modelQuestions = quizQuestionsForModel(pattern.id);
  const [quizIdx, setQuizIdx] = useState(() =>
    Math.max(0, modelQuestions.findIndex(q => !quizSolved?.has(q.id))));
  const suggested = recommendedLevel(!!experimentSolved, modelQuestions, quizSolved);
  // Only choose an entry point when opening. A correct answer must not move the reader.
  const [tab, setTab] = useState<KnowledgeTab>(() => preference === 'auto' ? suggested : preference);
  const activeQuestion = modelQuestions[quizIdx % Math.max(1, modelQuestions.length)];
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

  const chooseStart = (next: Preference) => {
    setPreference(next);
    setTab(next === 'auto' ? suggested : next);
    try {
      window.localStorage.setItem(preferenceKey, next);
      setStorageFailed(false);
    } catch { setStorageFailed(true); }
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
        {studying ? <button className="learn-link" type="button" onClick={() => setStudying(false)}>Zurück zur Erklärung</button> :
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
        </div>}
      </header>
      {studying && curve ? (
        <div className="curve-scroll" aria-label="Kurvendiskussion" tabIndex={0}>
          <Suspense fallback={<p role="status">Kurvendiskussion wird geladen …</p>}>
            <CurveStudy {...curve} formula={formula} radius={values.rangeX ?? 6}/>
          </Suspense>
        </div>
      ) : <div key={tab} role="tabpanel" id="reading-panel" tabIndex={0} aria-labelledby={'read-' + tab}>
        {curve && <button className="learn-next" type="button" onClick={() => setStudying(true)}>
          Kurvendiskussion <ArrowRight size={16}/>
        </button>}
        <label className="reading-start">
          <span>Einstieg</span>
          <select value={preference} onChange={e => chooseStart(e.target.value as Preference)}>
            <option value="auto">Automatisch · {tabs.find(([id]) => id === suggested)?.[1]}</option>
            {tabs.map(([id, name]) => <option key={id} value={id}>Immer {name}</option>)}
          </select>
        </label>
        {storageFailed && <p role="status">Die Auswahl gilt nur für diese Ansicht.</p>}
        <Knowledge scene={scene} viewport={viewport}
          onTangent={curve?.onTangent} onIntegral={curve?.onIntegral}
          analysisLinks={curve ? {tangent:curve.tangent, integral:curve.integral} : undefined}
          id={pattern.id} values={values} formula={formula} tab={tab} onTab={select}
          onWalk={onWalk} starting={starting.current} onCompare={onCompare} onChangeValue={onChangeValue}
          step={step} onStep={setStep} onExperiment={onExperiment} labOpen={labOpen}/>

        {tab === 'intro' && (featured || experimentSolved) && (
          <section className="rounded-lg bg-white/[0.03] border border-white/[0.08] p-3 space-y-2">
            {featured && (
              <>
                <p className="text-[12px] font-medium text-neutral-400">
                  Alltagsbezug · {featured.level}
                  {tracks.length > 0 && ` · Pfad: ${tracks[0].title}`}
                </p>
                <p className="text-xs leading-relaxed text-neutral-200">{featured.everyday}</p>
                <p className="text-[12px] leading-relaxed text-neutral-400">{featured.relevance}</p>
              </>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {experimentSolved && (
                <span className="inline-flex items-center gap-1 text-[12px] text-[#f3c873]">
                  <Check size={13} aria-hidden="true" />
                  Experiment abgeschlossen
                </span>
              )}
              {onExperiment && !labOpen && (
                <button
                  type="button"
                  onClick={onExperiment}
                  className="inline-flex items-center gap-1.5 text-[12px] font-medium text-white/90 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  <FlaskConical size={13} aria-hidden="true" />
                  {experimentSolved ? 'Experiment erneut öffnen' : 'Experiment starten'}
                </button>
              )}
            </div>
          </section>
        )}

        {tab === 'intro' && natureExamples.length > 0 && (
          <details className="symbol-key" open>
            <summary>
              Konkrete Naturbeispiele ({natureExamples.length})
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="pt-2 space-y-2.5">
              {natureExamples.map((ex) => (
                <div key={ex.id} className="space-y-1 border-b border-white/[0.06] pb-2.5 last:border-b-0 last:pb-0">
                  <p className="text-xs font-semibold text-white">
                    {ex.organism}
                    <span className="font-normal text-neutral-400"> · {ex.ruleLabel}</span>
                  </p>
                  <p className="text-[12px] leading-relaxed text-neutral-300">{ex.summary}</p>
                  <p className="text-[12px] leading-relaxed text-neutral-400">{ex.comparisonFact}</p>
                </div>
              ))}
            </div>
          </details>
        )}

        {activeQuestion && onMarkQuizSolved && (
          <details className="symbol-key" open={tab === 'intro' && natureExamples.length > 0 ? false : undefined}>
            <summary>
              Schnell-Quiz · {modelQuestions.filter((q) => quizSolved?.has(q.id)).length}/{modelQuestions.length} gelöst
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="pt-2.5 space-y-2.5">
              <p className="text-xs font-medium leading-relaxed text-white">
                {activeQuestion.prompt}
              </p>
              <div className="space-y-1.5" role="group" aria-label="Antwort wählen">
                {activeQuestion.options.map((opt, idx) => {
                  const answered = pickedOption !== null;
                  const isPicked = pickedOption === idx;
                  const isRight = idx === activeQuestion.correctIndex;
                  const tone = !answered
                    ? 'bg-white/[0.03] border-white/[0.1] text-neutral-200 hover:bg-white/[0.08]'
                    : isPicked && isRight
                      ? 'bg-[#8ee0b5]/15 border-[#8ee0b5]/60 text-white'
                      : isPicked
                        ? 'bg-[#f48080]/15 border-[#f48080]/60 text-[#ffdada]'
                        : 'bg-white/[0.02] border-white/[0.06] text-neutral-500';
                  return (
                    <button
                      key={opt}
                      disabled={answered}
                      type="button"
                      onClick={() => {
                        setPickedOption(idx);
                        recordReview('quiz/'+activeQuestion.id, isRight);
                        if (isRight) onMarkQuizSolved(activeQuestion.id);
                      }}
                      className={`w-full flex items-start gap-2 rounded-lg border px-2.5 py-2 text-left text-[12px] leading-snug transition-colors cursor-pointer ${tone}`}
                    >
                      <span className="font-mono text-[12px] pt-0.5 shrink-0">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {answered && isPicked && isRight && <Check size={13} className="shrink-0 text-[#8ee0b5] mt-0.5" aria-hidden="true" />}
                      {answered && isPicked && !isRight && <X size={13} className="shrink-0 text-[#f48080] mt-0.5" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
              {pickedOption !== null && (
                <QuizFeedback selected={pickedOption} question={activeQuestion} correct={pickedOption === activeQuestion.correctIndex}/>
              )}
              {pickedOption !== null && pickedOption !== activeQuestion.correctIndex && (
                <button type="button" className="text-xs underline underline-offset-4"
                  onClick={() => setPickedOption(null)}>Noch einmal versuchen</button>
              )}
              {modelQuestions.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    setQuizIdx((i) => (i + 1) % modelQuestions.length);
                    setPickedOption(null);
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-white/90 hover:text-white underline underline-offset-4 cursor-pointer"
                >
                  Nächste Frage ({(quizIdx % modelQuestions.length) + 1}/{modelQuestions.length})
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              )}
            </div>
          </details>
        )}

        {onSaveNote && (
          <details className="symbol-key" open={Boolean(note && note.trim().length > 0)}>
            <summary>
              Eigene Notiz
              <ChevronDown size={16} aria-hidden="true" />
            </summary>
            <div className="pt-2 space-y-1.5">
              <label htmlFor={`note-${pattern.id}`} className="sr-only">
                Persönliche Lernnotiz zu {pattern.shortLabel}
              </label>
              <textarea
                id={`note-${pattern.id}`}
                rows={3}
                value={note ?? ''}
                onChange={(e) => onSaveNote(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder="Beobachtung, Frage oder Beispiel festhalten …"
                className="w-full rounded-lg bg-black/40 border border-white/[0.12] px-2.5 py-2 text-xs leading-relaxed text-white placeholder:text-neutral-500 focus:outline-none focus:border-white/40 resize-y"
              />
              <p className="text-[12px] text-neutral-500">
                Gilt für diese Sitzung und erscheint im Lernkonzept unter „Begriffe &amp; Notizen“.
              </p>
            </div>
          </details>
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
        {onOpenLearn && (
          <button type="button" className="journey-link" aria-haspopup="dialog" onClick={onOpenLearn}>
            <BookMarked size={18} aria-hidden="true"/>
            <span><small>Pfade, Checks &amp; Begriffe</small>Lernkonzept öffnen</span>
            <ArrowRight size={16} aria-hidden="true"/>
          </button>
        )}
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
            <h3 className="text-[12px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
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
                      <span className="block text-[12px] leading-snug text-neutral-400">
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
      </div>}

    </aside>
  );
}
