import { calendarDay, readReviews, recordReview, reviewRound } from '../utils/reviews';
import { EXPERIMENTS } from '../patterns/experiments';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookMarked,
  Check,
  ChevronRight,
  Compass,
  FlaskConical,
  Orbit,
  Play,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { MODEL_CATALOG } from '../patterns/catalog';
import { MODEL_CATEGORIES } from '../patterns/categories';
import {
  FEATURED_MODELS,
  LEARNING_DOMAINS,
  LEARNING_GLOSSARY,
  LEARNING_QUIZ,
  LEARNING_STEPS,
  LEARNING_TRACKS,
  learningPlan,
  quizQuestionsForModel,
  NATURE_SPOTLIGHTS,
  domainById,
  type LearningDomainId,
  type LearningFocusTopic,
  type LearningLevel,
  type LearningQuizQuestion,
} from '../patterns/learningEntry';
import { GUIDED_TOURS, type GuidedTour } from '../patterns/tours';
import { PALETTES, PATTERN_MAP, PATTERNS, type PatternId } from '../patterns/types';
import { worldFor } from '../patterns/worlds';
import type { LearningNotes } from '../utils/learningProgress';
import { MapGlyph } from './MapGlyph';
import './learningEntry.css';

type LearnTab =
  | 'overview'
  | 'tracks'
  | 'nature'
  | 'applications'
  | 'quiz'
  | 'glossary';

type QuizFilter = { model: PatternId } | 'all' | LearningFocusTopic | LearningDomainId;
type QuizMode = 'round' | 'list';

interface LearningEntryProps {
  currentPatternId: PatternId;
  explored: ReadonlySet<PatternId>;
  discoveries: ReadonlySet<PatternId>;
  quizSolved: ReadonlySet<string>;
  notes: LearningNotes;
  onMarkQuizSolved: (questionId: string) => void;
  onSaveNote: (id: PatternId, text: string) => void;
  onResetProgress: () => void;
  onClose: () => void;
  onOpenModel: (id: PatternId, openLab?: boolean) => void;
  onOpenTour: (tour: GuidedTour, stopIndex?: number) => void;
  onOpenMap: () => void;
}

const LEARN_TABS: ReadonlyArray<{ id: LearnTab; label: string }> = [
  { id: 'overview', label: 'Überblick' },
  { id: 'tracks', label: 'Lernpfade' },
  { id: 'nature', label: 'Naturbeispiele' },
  { id: 'applications', label: 'Anwendungen' },
  { id: 'quiz', label: 'Wissens-Check' },
  { id: 'glossary', label: 'Begriffe & Notizen' },
];

const LEVELS: ReadonlyArray<'all' | LearningLevel> = [
  'all',
  'Einstieg',
  'Aufbau',
  'Vertiefung',
];

const normalize = (value: string) =>
  value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');

const colorOf = (id: PatternId) => PALETTES[worldFor(id).paletteId].accentHex;

export default function LearningEntry({
  currentPatternId,
  explored,
  discoveries,
  quizSolved,
  notes,
  onMarkQuizSolved,
  onSaveNote,
  onResetProgress,
  onClose,
  onOpenModel,
  onOpenTour,
  onOpenMap,
}: LearningEntryProps) {
  const [tab, setTab] = useState<LearnTab>('overview');
  const [activeDomain, setActiveDomain] = useState<'all' | LearningDomainId>('all');
  const [activeLevel, setActiveLevel] = useState<'all' | LearningLevel>('all');
  const [natureTopic, setNatureTopic] = useState<'all' | LearningFocusTopic>('all');
  const [query, setQuery] = useState('');
  const [quizFilter, setQuizFilter] = useState<QuizFilter>('all');
  const [quizMode, setQuizMode] = useState<QuizMode>('round');
  const [roundIndex, setRoundIndex] = useState(0);
  const [roundDone, setRoundDone] = useState(false);
  const [quizChoices, setQuizChoices] = useState<Record<string, number>>({});
  const [glossaryQuery, setGlossaryQuery] = useState('');
  const [glossaryDomain, setGlossaryDomain] = useState<'all' | LearningDomainId>('all');
  const [confirmReset, setConfirmReset] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const switchTab = (next: LearnTab) => {
    setTab(next);
    setConfirmReset(false);
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  };

  const selectQuizFilter = (next: QuizFilter) => {
    setQuizFilter(next);
    setRoundIndex(0);
    setRoundDone(false);
  };

  const jumpToQuizQuestion = (topic: LearningFocusTopic, questionId: string) => {
    const matching = LEARNING_QUIZ.filter((q) => q.topic === topic);
    const idx = Math.max(0, matching.findIndex((q) => q.id === questionId));
    setQuizFilter(topic);
    setQuizMode('round');
    setRoundIndex(idx);
    setRoundDone(false);
    switchTab('quiz');
  };

  const normalizedQuery = normalize(query.trim());
  const filteredModels = useMemo(() => {
    const terms = normalizedQuery ? normalizedQuery.split(/\s+/) : [];
    return FEATURED_MODELS.filter((entry) => {
      if (activeDomain !== 'all' && entry.domain !== activeDomain) return false;
      if (activeLevel !== 'all' && entry.level !== activeLevel) return false;
      if (terms.length === 0) return true;
      const pattern = PATTERN_MAP[entry.id];
      const domain = domainById(entry.domain);
      const haystack = normalize(
        [
          pattern.shortLabel,
          pattern.title,
          pattern.natureExamples,
          MODEL_CATALOG[entry.id].category,
          domain.label,
          entry.everyday,
          entry.relevance,
          entry.tryHint,
          entry.level,
        ].join(' ')
      );
      return terms.every((term) => haystack.includes(term));
    });
  }, [activeDomain, activeLevel, normalizedQuery]);

  const filteredNature = useMemo(
    () =>
      NATURE_SPOTLIGHTS.filter(
        (item) => natureTopic === 'all' || item.topic === natureTopic
      ),
    [natureTopic]
  );

  const filteredQuiz = useMemo(
    () =>
      LEARNING_QUIZ.filter((q) => {
        if (typeof quizFilter === 'object') return q.patternId === quizFilter.model;
        if (quizFilter === 'all') return true;
        if (quizFilter === 'primes' || quizFilter === 'fibonacci') {
          return q.topic === quizFilter;
        }
        return q.domain === quizFilter;
      }),
    [quizFilter]
  );

  const primeQuizCount = useMemo(
    () => LEARNING_QUIZ.filter((q) => q.topic === 'primes').length,
    []
  );
  const fibQuizCount = useMemo(
    () => LEARNING_QUIZ.filter((q) => q.topic === 'fibonacci').length,
    []
  );

  const normalizedGlossaryQuery = normalize(glossaryQuery.trim());
  const filteredGlossary = useMemo(() => {
    const terms = normalizedGlossaryQuery
      ? normalizedGlossaryQuery.split(/\s+/)
      : [];
    return LEARNING_GLOSSARY.filter((item) => {
      if (glossaryDomain !== 'all' && item.domain !== glossaryDomain) return false;
      if (terms.length === 0) return true;
      const pattern = PATTERN_MAP[item.patternId];
      const haystack = normalize(
        [
          item.term,
          item.definition,
          item.analogy,
          domainById(item.domain).label,
          pattern.shortLabel,
        ].join(' ')
      );
      return terms.every((t) => haystack.includes(t));
    });
  }, [glossaryDomain, normalizedGlossaryQuery]);

  const noteEntries = useMemo(
    () =>
      (Object.entries(notes) as Array<[PatternId, string | undefined]>).filter(
        (entry): entry is [PatternId, string] =>
          typeof entry[1] === 'string' && entry[1].trim().length > 0
      ),
    [notes]
  );

  const currentDomainInfo =
    activeDomain === 'all' ? null : domainById(activeDomain);

  const order = useMemo(() => [...new Set([
    currentPatternId, ...LEARNING_TRACKS.flatMap(track => track.stations),
    ...FEATURED_MODELS.map(m => m.id), ...PATTERNS.map(m => m.id),
  ])], [currentPatternId]);
  const plan = useMemo(() => learningPlan(order, discoveries, quizSolved), [order, discoveries, quizSolved]);
  const [history,setHistory] = useState(readReviews);
  const today = calendarDay();
  const round = useMemo(()=>reviewRound(plan.tasks,history,today),[plan,history,today]);
  const totalExperimentsSolved = plan.experiments;
  const totalQuizSolved = plan.checks;
  type Task = NonNullable<typeof plan.next>;
  const taskLabel = (task: Task | undefined) => task
    ? (task.question ? 'Wissens-Check · ' : 'Experiment · ') + PATTERN_MAP[task.id].shortLabel
    : 'Alle Aufgaben geschafft · Wiederholen';

  function continueLearning(task: Task | undefined, first: PatternId) {
    if (!task?.question) return onOpenModel(task?.id ?? first, true);
    const questionId = task.question.id;
    setQuizChoices(prev => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    selectQuizFilter({ model: task.id });
    setRoundIndex(quizQuestionsForModel(task.id).findIndex(q => q.id === questionId));
    setQuizMode('round');
    switchTab('quiz');
  }

  const handleAnswerQuiz = (question: LearningQuizQuestion, optionIndex: number) => {
    setQuizChoices((prev) => ({ ...prev, [question.id]: optionIndex }));
    setHistory(recordReview('quiz/'+question.id,optionIndex===question.correctIndex));
    if (optionIndex === question.correctIndex) {
      onMarkQuizSolved(question.id);
    }
  };

  const resetApplicationFilters = () => {
    setActiveDomain('all');
    setActiveLevel('all');
    setQuery('');
  };

  const handleConfirmReset = () => {
    onResetProgress();
    setHistory({});
    setQuizChoices({});
    setRoundIndex(0);
    setRoundDone(false);
    setConfirmReset(false);
  };

  const safeRoundIndex = Math.min(
    Math.max(0, roundIndex),
    Math.max(0, filteredQuiz.length - 1)
  );
  const roundQuestion = filteredQuiz[safeRoundIndex];
  const roundAnsweredCount = filteredQuiz.filter(
    (q) => typeof quizChoices[q.id] === 'number'
  ).length;
  const roundCorrectCount = filteredQuiz.filter(
    (q) => quizChoices[q.id] === q.correctIndex
  ).length;
  const restartRound = (onlyWrong = false) => {
    setQuizChoices((prev) => {
      const next = { ...prev };
      for (const q of filteredQuiz) {
        if (!onlyWrong || next[q.id] !== q.correctIndex) {
          delete next[q.id];
        }
      }
      return next;
    });
    const firstOpen = onlyWrong
      ? filteredQuiz.findIndex((q) => quizChoices[q.id] !== q.correctIndex)
      : 0;
    setRoundIndex(firstOpen >= 0 ? firstOpen : 0);
    setRoundDone(false);
  };

  return (
    <div
      className="learn-shell"
      style={{ '--learn-accent': colorOf(currentPatternId) } as CSSProperties}
    >
      <header className="learn-head">
        <BookMarked size={24} aria-hidden="true" />
        <div className="learn-head-title">
          <h2 id="learn-entry-title">Lernkonzept</h2>
          <div className="learn-meta-line">
            <span>{explored.size} / {PATTERNS.length} besucht</span>
            <span aria-hidden="true">·</span>
            <span>{totalExperimentsSolved} Experimente</span>
            <span aria-hidden="true">·</span>
            <span>{totalQuizSolved} / {LEARNING_QUIZ.length} Checks</span>
          </div>
        </div>
        <button
          type="button"
          className="learn-close"
          onClick={onClose}
          aria-label="Lernkonzept schließen"
        >
          <X size={21} />
        </button>
      </header>

      <nav className="learn-nav" role="tablist" aria-label="Bereiche des Lernkonzepts">
        {LEARN_TABS.map((item, idx) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              id={`learn-tab-${item.id}`}
              aria-selected={active}
              aria-controls={`learn-panel-${item.id}`}
              tabIndex={active ? 0 : -1}
              className="learn-nav-btn"
              onClick={() => switchTab(item.id)}
              onKeyDown={(e) => {
                const n = LEARN_TABS.length;
                const nextIdx =
                  e.key === 'ArrowRight'
                    ? (idx + 1) % n
                    : e.key === 'ArrowLeft'
                      ? (idx + n - 1) % n
                      : e.key === 'Home'
                        ? 0
                        : e.key === 'End'
                          ? n - 1
                          : -1;
                if (nextIdx >= 0) {
                  e.preventDefault();
                  const nextTab = LEARN_TABS[nextIdx].id;
                  switchTab(nextTab);
                  document.getElementById(`learn-tab-${nextTab}`)?.focus();
                }
              }}
            >
              {item.label}
              {item.id === 'glossary' && noteEntries.length > 0 && (
                <span className="learn-nav-count">{noteEntries.length}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="learn-scroll" ref={scrollRef}>
        <div className="learn-inner">
          {/* TAB 1: ÜBERBLICK */}
          {tab === 'overview' && (
            <div
              role="tabpanel"
              id="learn-panel-overview"
              aria-labelledby="learn-tab-overview"
            >
              <section className="learn-hero" aria-label="Überblick">
                <div>
                  <p className="learn-kicker">
                    Anwendung, Experiment und Verständnis im Zusammenhang
                  </p>
                  <h1>Verstehe Muster, die unsere Welt formen.</h1>
                  <p className="learn-lead">
                    Hinter Pflanzenwachstum, Online-Verschlüsselung, Musikkompression
                    und Satellitenbahnen stecken oft überraschend klare Modelle. Folge
                    einem geführten Lernpfad, führe kurze Experimente durch oder prüfe dein
                    Wissen an echten Alltagsfragen.
                  </p>
                  <div className="learn-hero-actions">
                    <button
                      type="button"
                      className="learn-cta-primary"
                      onClick={() => continueLearning(plan.next, currentPatternId)}
                    >
                      <span>{taskLabel(plan.next)}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="learn-cta-secondary"
                      onClick={() => switchTab('tracks')}
                    >
                      <span>Lernpfade öffnen</span>
                    </button>
                    <button
                      type="button"
                      className="learn-cta-quiet"
                      onClick={onOpenMap}
                    >
                      <Orbit size={15} aria-hidden="true" />
                      <span>Wissenskarte</span>
                    </button>
                  </div>
                </div>

                <ol className="learn-compass" aria-label="Die vier Lernphasen">
                  {LEARNING_STEPS.map((step) => (
                    <li key={step.index} className="learn-compass-item">
                      <span className="learn-compass-num">{step.index}.</span>
                      <div>
                        <h3>{step.title}</h3>
                        <p>{step.text}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>

              {/* Compact Progress Strip */}
              <section className="learn-progress-strip" aria-label="Dein Lernstand">
                <div className="learn-stat">
                  <span className="learn-stat-value">
                    {explored.size}
                    <small> / {PATTERNS.length}</small>
                  </span>
                  <span className="learn-stat-label">Modelle besucht</span>
                </div>
                <div className="learn-stat">
                  <span className="learn-stat-value">
                    {totalExperimentsSolved}
                    <small> / {PATTERNS.length}</small>
                  </span>
                  <span className="learn-stat-label">Experimente abgeschlossen</span>
                </div>
                <div className="learn-stat">
                  <span className="learn-stat-value">
                    {totalQuizSolved}
                    <small> / {LEARNING_QUIZ.length}</small>
                  </span>
                  <span className="learn-stat-label">Checks richtig beantwortet</span>
                </div>
                <div className="learn-stat learn-stat-bar">
                  <div className="learn-bar-head">
                    <span>{plan.done} / {plan.total} Aufgaben</span>
                    <span>{plan.percent}%</span>
                  </div>
                  <div className="learn-bar-track" aria-hidden="true">
                    <span style={{ width: `${plan.percent}%` }} />
                  </div>
                  <span className="learn-stat-label">Je ein Punkt pro Experiment und richtiger Antwort.</span>
                </div>
              </section>

              <section className="learn-section review-round" aria-labelledby="round-title">
                <div className="learn-section-head">
                  <div>
                    <h2 id="round-title">Deine Lernrunde</h2>
                    <p aria-live="polite">{round.ready ? round.ready+' zum Wiederholen' : 'Keine Wiederholung offen'}
                      {round.nextDue !== undefined && ' · Nächster Termin '+(round.nextDue===today+1 ? 'morgen' : 'in '+(round.nextDue-today)+' Tagen')}
                    </p>
                  </div>
                </div>
                <div className="review-grid">
                  {round.cards.map(({task,key,priority}) =>
                    <button type="button" key={key} onClick={()=>continueLearning(task,task.id)}>
                      <small>{['Noch einmal versuchen','Heute wiederholen','Neu entdecken','Auffrischen'][priority]}</small>
                      <strong>{taskLabel(task)} <ArrowRight size={15} aria-hidden="true"/></strong>
                      <span>{task.question?.prompt ?? EXPERIMENTS[task.id].question}</span>
                    </button>
                  )}
                </div>
                {!round.cards.length && <p>Alles geschafft. Über die Lernpfade kannst du jederzeit weiterüben.</p>}
                <details>
                  <summary>Wie entsteht meine Runde?</summary>
                  <p>Zuerst kommen offene Fehlversuche, dann fällige Wiederholungen und neue Aufgaben. Nach einer richtigen Antwort übst du nach 1, 3, 7, 14 und danach alle 30 Tage. Bei einem Fehler kannst du gleich noch einmal üben. Deine Punkte bleiben erhalten.</p>
                  <p>Für früher gelöste Aufgaben ohne Datum startet der Rhythmus beim Auffrischen. Deine Termine bleiben in diesem Browser.</p>
                </details>
              </section>

              <section className="learn-section" aria-labelledby="ov-tracks-heading">
                <div className="learn-section-head">
                  <div>
                    <h2 id="ov-tracks-heading">Vier strukturierte Lernpfade</h2>
                    <p>
                      Vom schnellen Einstieg über Primzahlen und Schulmathematik bis
                      zu Chaos, Raumfahrt und Quantenphysik.
                    </p>
                  </div>
                  <button
                    type="button"
                    className="learn-text-link"
                    onClick={() => switchTab('tracks')}
                  >
                    <span>Alle Etappen ansehen</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </div>

                <div className="learn-track-summary-grid">
                  {LEARNING_TRACKS.map((track) => {
                    const path = learningPlan(track.stations, discoveries, quizSolved);
                    return (
                      <article key={track.id} className="learn-summary-card">
                        <div className="learn-track-meta">
                          <strong>{track.level}</strong>
                          <span aria-hidden="true">·</span>
                          <span>{track.audience}</span>
                        </div>
                        <h3>{track.title}</h3>
                        <p>{track.goal}</p>
                        <div className="learn-summary-foot">
                          <span className="learn-summary-progress">
                            {path.done}/{path.total} Aufgaben · {path.percent} %
                          </span>
                          <button
                            type="button"
                            className="learn-card-sub"
                            onClick={() => continueLearning(path.next, track.stations[0])}
                          >
                            <span>{path.next ? (path.done ? 'Weiter' : 'Starten') : 'Wiederholen'}</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Quick Actions into Nature, Applications, Quiz, Glossary */}
              <section className="learn-section learn-split-links learn-split-4" aria-label="Weitere Bereiche">
                <button
                  type="button"
                  className="learn-split-tile"
                  onClick={() => switchTab('nature')}
                >
                  <div>
                    <small>Naturbeispiele · {NATURE_SPOTLIGHTS.length} Phänomene</small>
                    <h3>Primzahlen & Fibonacci in der Natur</h3>
                    <p>Von 13-/17-Jahres-Zikaden über Sonnenblumen bis zu Radiolarien.</p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="learn-split-tile"
                  onClick={() => switchTab('quiz')}
                >
                  <div>
                    <small>Wissens-Check · {totalQuizSolved} von {LEARNING_QUIZ.length} gelöst</small>
                    <h3>Interaktive Quiz-Runde</h3>
                    <p>Teste dein Wissen gezielt zu Primzahlen, Fibonacci und allen Feldern.</p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="learn-split-tile"
                  onClick={() => switchTab('applications')}
                >
                  <div>
                    <small>6 Anwendungsfelder · {FEATURED_MODELS.length} Modelle</small>
                    <h3>Wo Modelle im echten Leben zählen</h3>
                    <p>Filtere nach Themen wie Banking, GPS, Musik, Wetter oder Design.</p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="learn-split-tile"
                  onClick={() => switchTab('glossary')}
                >
                  <div>
                    <small>
                      {LEARNING_GLOSSARY.length} Begriffe · {noteEntries.length}{' '}
                      {noteEntries.length === 1 ? 'Notiz' : 'Notizen'}
                    </small>
                    <h3>Begriffe & eigene Notizen</h3>
                    <p>Kompakte Erklärungen mit Alltagsbild und deinen gespeicherten Beobachtungen.</p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" />
                </button>
              </section>
            </div>
          )}

          {/* TAB 2: LERNPFADE */}
          {tab === 'tracks' && (
            <div
              role="tabpanel"
              id="learn-panel-tracks"
              aria-labelledby="learn-tab-tracks"
            >
              <div className="learn-section-head">
                <div>
                  <h2>Geführte Lernpfade mit klarem Lernziel</h2>
                  <p>
                    Jeder Pfad bündelt vier aufeinander aufbauende Stationen. Öffne eine
                    Station direkt im Raum. Der Fortschritt zählt abgeschlossene Experimente und richtige Antworten.
                  </p>
                </div>
              </div>

              <div className="learn-tracks-full">
                {LEARNING_TRACKS.map((track) => {
                  const tour = GUIDED_TOURS.find((item) => item.id === track.tourId);
                  const path = learningPlan(track.stations, discoveries, quizSolved);
                  const pct = path.percent;

                  return (
                    <article key={track.id} className="learn-track-block">
                      <div className="learn-track-block-head">
                        <div>
                          <div className="learn-track-meta">
                            <strong>{track.level}</strong>
                            <span aria-hidden="true">·</span>
                            <span>{track.audience}</span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {path.experiments}/{track.stations.length} Experimente · {path.checks}/{path.total - track.stations.length} Checks
                            </span>
                          </div>
                          <h3>{track.title}</h3>
                          <p className="learn-track-desc">{track.description}</p>
                          <p className="learn-track-goal">
                            <strong>Lernziel:</strong> {track.goal}
                          </p>
                        </div>

                        <div className="learn-track-block-cta">
                          <div className="learn-bar-head">
                            <span>Fortschritt</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="learn-bar-track" aria-hidden="true">
                            <span style={{ width: `${pct}%` }} />
                          </div>
                          <button
                            type="button"
                            className="learn-cta-primary"
                            onClick={() => continueLearning(path.next, track.stations[0])}
                          >
                            <span>{taskLabel(path.next)}</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </button>
                          {tour && (
                            <button
                              type="button"
                              className="learn-track-tour"
                              onClick={() => onOpenTour(tour, 0)}
                            >
                              <Play size={14} aria-hidden="true" />
                              <span>Reise: {tour.title}</span>
                            </button>
                          )}
                        </div>
                      </div>

                      <ol className="learn-station-list">
                        {track.stations.map((id, i) => {
                          const isSeen = explored.has(id);
                          const isSolved = discoveries.has(id);
                          const questions = quizQuestionsForModel(id);
                          const statusLabel = isSolved
                            ? 'Experiment abgeschlossen'
                            : isSeen
                              ? 'Besucht'
                              : 'Offen';
                          return (
                            <li key={id} className="learn-station-row">
                              <span className="learn-station-index">0{i + 1}</span>
                              <div className="learn-station-info">
                                <strong>{PATTERN_MAP[id].shortLabel}</strong>
                                <span
                                  className={
                                    isSolved
                                      ? 'learn-status is-solved'
                                      : isSeen
                                        ? 'learn-status is-seen'
                                        : 'learn-status'
                                  }
                                >
                                  {(isSolved || isSeen) && (
                                    <Check size={12} aria-hidden="true" />
                                  )}
                                  {statusLabel}{questions.length > 0 && ' · ' + questions.filter(q => quizSolved.has(q.id)).length + '/' + questions.length + ' Checks'}
                                </span>
                              </div>
                              <div className="learn-station-actions">
                                <button
                                  type="button"
                                  className="learn-card-sub"
                                  onClick={() => onOpenModel(id, false)}
                                >
                                  <span>Modell</span>
                                  <ArrowRight size={13} aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  className="learn-card-sub"
                                  onClick={() => onOpenModel(id, true)}
                                >
                                  <FlaskConical size={13} aria-hidden="true" />
                                  <span>Experiment</span>
                                </button>
                              </div>
                            </li>
                          );
                        })}
                      </ol>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: NATURBEISPIELE (PRIMZAHLEN & FIBONACCI) */}
          {tab === 'nature' && (
            <div
              role="tabpanel"
              id="learn-panel-nature"
              aria-labelledby="learn-tab-nature"
            >
              <div className="learn-section-head">
                <div>
                  <h2>Primzahlen & Fibonacci in der Natur</h2>
                  <p>
                    Zwei verwandte Optimierungsstrategien der Evolution: Primzahlen
                    verhindern ungünstige Überschneidungen in der Zeit, Fibonacci-Winkel
                    verhindern Überlagerungen im Raum.
                  </p>
                </div>
                <button
                  type="button"
                  className="learn-text-link"
                  onClick={() => {
                    selectQuizFilter(natureTopic === 'all' ? 'primes' : natureTopic);
                    setQuizMode('round');
                    switchTab('quiz');
                  }}
                >
                  <span>
                    {natureTopic === 'fibonacci'
                      ? 'Fibonacci-Quiz starten'
                      : 'Primzahlen-Quiz starten'}
                  </span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              </div>

              <div className="learn-controls">
                <div
                  className="learn-tabs"
                  role="group"
                  aria-label="Naturbeispiele filtern"
                >
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={natureTopic === 'all'}
                    onClick={() => setNatureTopic('all')}
                  >
                    Alle Beispiele ({NATURE_SPOTLIGHTS.length})
                  </button>
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={natureTopic === 'primes'}
                    onClick={() => setNatureTopic('primes')}
                  >
                    Primzahlen (
                    {NATURE_SPOTLIGHTS.filter((s) => s.topic === 'primes').length})
                  </button>
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={natureTopic === 'fibonacci'}
                    onClick={() => setNatureTopic('fibonacci')}
                  >
                    Fibonacci & Kugel (
                    {NATURE_SPOTLIGHTS.filter((s) => s.topic === 'fibonacci').length})
                  </button>
                </div>
              </div>

              <div className="learn-grid learn-nature-grid">
                {filteredNature.map((item) => {
                  const accent = colorOf(item.patternId);
                  const pattern = PATTERN_MAP[item.patternId];
                  const isSolved = quizSolved.has(item.quizId);

                  return (
                    <article
                      key={item.id}
                      className="learn-card learn-nature-card"
                      style={{ '--card-accent': accent } as CSSProperties}
                    >
                      <div className="learn-card-top">
                        <div className="learn-glyph" aria-hidden="true">
                          <MapGlyph id={item.patternId} />
                        </div>
                        <div className="learn-card-heading">
                          <div className="learn-card-meta">
                            <span>
                              {item.topic === 'primes' ? 'Primzahlen' : 'Fibonacci'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{item.ruleLabel}</span>
                            {isSolved && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="is-solved">
                                  <Check size={12} aria-hidden="true" />
                                  Quiz gelöst
                                </span>
                              </>
                            )}
                          </div>
                          <h3>{item.organism}</h3>
                        </div>
                      </div>

                      <p className="learn-nature-summary">{item.summary}</p>
                      <p className="learn-nature-fact">
                        <strong>Zahlenvergleich:</strong> {item.comparisonFact}
                      </p>
                      <p className="learn-card-hint">
                        Im Modell ({pattern.shortLabel}): {item.tryHint}
                      </p>

                      <div className="learn-card-actions">
                        <button
                          type="button"
                          className="learn-card-open"
                          onClick={() => onOpenModel(item.patternId, false)}
                        >
                          <span>Modell öffnen</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          className="learn-card-sub"
                          onClick={() => onOpenModel(item.patternId, true)}
                        >
                          <FlaskConical size={14} aria-hidden="true" />
                          <span>Experiment</span>
                        </button>
                        <button
                          type="button"
                          className="learn-card-sub"
                          onClick={() => jumpToQuizQuestion(item.topic, item.quizId)}
                        >
                          <span>Zum Quiz</span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: ANWENDUNGEN & 17 THEMENWELTEN */}
          {tab === 'applications' && (
            <div
              role="tabpanel"
              id="learn-panel-applications"
              aria-labelledby="learn-tab-applications"
            >
              <div className="learn-section-head">
                <div>
                  <h2>Wo die Modelle im echten Leben zählen</h2>
                  <p>
                    Filtere nach Anwendungsfeld, Schwierigkeitsgrad oder einem
                    Alltagsbegriff wie „Banking“, „GPS“, „Musik“ oder „Zwillinge“.
                  </p>
                </div>
              </div>

              <div className="learn-controls">
                <div
                  className="learn-tabs"
                  role="group"
                  aria-label="Anwendungsfeld wählen"
                >
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={activeDomain === 'all'}
                    onClick={() => setActiveDomain('all')}
                  >
                    Alle Felder
                  </button>
                  {LEARNING_DOMAINS.map((domain) => (
                    <button
                      key={domain.id}
                      type="button"
                      className="learn-tab"
                      aria-pressed={activeDomain === domain.id}
                      onClick={() => setActiveDomain(domain.id)}
                    >
                      {domain.shortLabel}
                    </button>
                  ))}
                </div>

                <div className="learn-toolbar-right">
                  <div
                    className="learn-levels"
                    role="group"
                    aria-label="Niveau filtern"
                  >
                    {LEVELS.map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={activeLevel === lvl}
                        onClick={() => setActiveLevel(lvl)}
                      >
                        {lvl === 'all' ? 'Alle' : lvl}
                      </button>
                    ))}
                  </div>
                  <div className="learn-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Alltagsthema suchen …"
                      aria-label="Anwendungen und Modelle durchsuchen"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Suche leeren"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="learn-domain-note" aria-live="polite">
                <p>
                  {currentDomainInfo
                    ? currentDomainInfo.summary
                    : `Gezeigt werden ${filteredModels.length} von ${FEATURED_MODELS.length} ausgewählten Kernmodellen mit konkreter Praxisbedeutung.`}
                </p>
                {currentDomainInfo && (
                  <span>Beispiele: {currentDomainInfo.everydayAnchor}</span>
                )}
              </div>

              {filteredModels.length === 0 ? (
                <div className="learn-empty">
                  <p>Für diese Auswahl wurde kein passendes Kernmodell gefunden.</p>
                  <button type="button" onClick={resetApplicationFilters}>
                    Filter zurücksetzen
                  </button>
                </div>
              ) : (
                <div className="learn-grid">
                  {filteredModels.map((entry) => {
                    const pattern = PATTERN_MAP[entry.id];
                    const accent = colorOf(entry.id);
                    const isSeen = explored.has(entry.id);
                    const isSolved = discoveries.has(entry.id);
                    const tour = entry.tourId
                      ? GUIDED_TOURS.find((t) => t.id === entry.tourId)
                      : undefined;
                    const tourStopIndex = tour
                      ? tour.stops.findIndex((s) => s.patternId === entry.id)
                      : -1;

                    return (
                      <article
                        key={entry.id}
                        className="learn-card"
                        style={{ '--card-accent': accent } as CSSProperties}
                      >
                        <div className="learn-card-top">
                          <div className="learn-glyph" aria-hidden="true">
                            <MapGlyph id={entry.id} />
                          </div>
                          <div className="learn-card-heading">
                            <div className="learn-card-meta">
                              <span>{domainById(entry.domain).shortLabel}</span>
                              <span aria-hidden="true">·</span>
                              <span>{entry.level}</span>
                              {(isSolved || isSeen) && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className={isSolved ? 'is-solved' : 'is-seen'}>
                                    <Check size={12} aria-hidden="true" />
                                    {isSolved ? 'Experiment abgeschlossen' : 'Besucht'}
                                  </span>
                                </>
                              )}
                            </div>
                            <h3>{pattern.shortLabel}</h3>
                          </div>
                        </div>

                        <dl className="learn-card-dl">
                          <div>
                            <dt>Anwendung im Alltag</dt>
                            <dd>{entry.everyday}</dd>
                          </div>
                          <div>
                            <dt>Warum es wichtig ist</dt>
                            <dd>{entry.relevance}</dd>
                          </div>
                        </dl>

                        <p className="learn-card-hint">Ausprobieren: {entry.tryHint}</p>

                        <div className="learn-card-actions">
                          <button
                            type="button"
                            className="learn-card-open"
                            onClick={() => onOpenModel(entry.id, false)}
                          >
                            <span>Modell öffnen</span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="learn-card-sub"
                            onClick={() => onOpenModel(entry.id, true)}
                          >
                            <FlaskConical size={14} aria-hidden="true" />
                            <span>Experiment</span>
                          </button>
                          {tour && tourStopIndex >= 0 && (
                            <button
                              type="button"
                              className="learn-card-sub"
                              onClick={() => onOpenTour(tour, tourStopIndex)}
                            >
                              <Compass size={14} aria-hidden="true" />
                              <span>Reise</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}

              <section className="learn-section" aria-labelledby="learn-worlds-heading">
                <div className="learn-section-head">
                  <div>
                    <h2 id="learn-worlds-heading">
                      Alle {MODEL_CATEGORIES.length} Themenwelten im Überblick
                    </h2>
                    <p>
                      Insgesamt {PATTERNS.length} interaktive Modelle – mit direktem
                      Stand, wie viele Modelle je Welt du bereits besucht hast.
                    </p>
                  </div>
                </div>

                <div className="learn-worlds">
                  {MODEL_CATEGORIES.map((category) => {
                    const seenInCat = category.ids.filter((id) =>
                      explored.has(id)
                    ).length;
                    return (
                      <button
                        key={category.world}
                        type="button"
                        className="learn-world-row"
                        onClick={() => onOpenModel(category.ids[0], false)}
                      >
                        <span className="learn-world-title">{category.label}</span>
                        <span className="learn-world-count">
                          <span>
                            {seenInCat}/{category.ids.length}
                          </span>
                          <ChevronRight size={14} aria-hidden="true" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: WISSENS-CHECK (INTERAKTIVE QUIZ-RUNDE & LISTE) */}
          {tab === 'quiz' && (
            <div
              role="tabpanel"
              id="learn-panel-quiz"
              aria-labelledby="learn-tab-quiz"
            >
              <div className="learn-section-head">
                <div>
                  <h2>Wissens-Check aus Natur & Alltag</h2>
                  <p>
                    {totalQuizSolved} von {LEARNING_QUIZ.length} Fragen bereits richtig
                    beantwortet. Jede Frage verweist direkt ins passende 3D-Modell zum
                    Ausprobieren.
                  </p>
                </div>
                <div className="learn-levels" role="group" aria-label="Darstellung">
                  <button
                    type="button"
                    aria-pressed={quizMode === 'round'}
                    onClick={() => setQuizMode('round')}
                  >
                    Quiz-Runde
                  </button>
                  <button
                    type="button"
                    aria-pressed={quizMode === 'list'}
                    onClick={() => setQuizMode('list')}
                  >
                    Alle Fragen
                  </button>
                </div>
              </div>

              <div className="learn-controls">
                <div
                  className="learn-tabs"
                  role="group"
                  aria-label="Quiz nach Thema filtern"
                >
                  {typeof quizFilter === 'object' && (
                    <button className="learn-tab" type="button" aria-pressed="true" onClick={() => selectQuizFilter(quizFilter)}>
                      {PATTERN_MAP[quizFilter.model].shortLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={quizFilter === 'all'}
                    onClick={() => selectQuizFilter('all')}
                  >
                    Alle ({LEARNING_QUIZ.length})
                  </button>
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={quizFilter === 'primes'}
                    onClick={() => selectQuizFilter('primes')}
                  >
                    Primzahlen ({primeQuizCount})
                  </button>
                  <button
                    type="button"
                    className="learn-tab"
                    aria-pressed={quizFilter === 'fibonacci'}
                    onClick={() => selectQuizFilter('fibonacci')}
                  >
                    Fibonacci ({fibQuizCount})
                  </button>
                  {LEARNING_DOMAINS.filter(
                    (d) => d.id !== 'nature' && d.id !== 'numbers'
                  ).map((domain) => (
                    <button
                      key={domain.id}
                      type="button"
                      className="learn-tab"
                      aria-pressed={quizFilter === domain.id}
                      onClick={() => selectQuizFilter(domain.id)}
                    >
                      {domain.shortLabel}
                    </button>
                  ))}
                </div>

                {roundAnsweredCount > 0 && (
                  <button
                    type="button"
                    className="learn-text-link"
                    onClick={() => restartRound(false)}
                  >
                    <RotateCcw size={14} aria-hidden="true" />
                    <span>Runde leeren</span>
                  </button>
                )}
              </div>

              {quizMode === 'round' && filteredQuiz.length > 0 && (
                <div className="learn-round-wrap">
                  <div className="learn-round-meta">
                    <div className="learn-bar-head">
                      <span>
                        {roundDone
                          ? 'Runde abgeschlossen'
                          : `Frage ${safeRoundIndex + 1} von ${filteredQuiz.length}`}
                      </span>
                      <span>
                        {roundCorrectCount} richtig · {roundAnsweredCount} /{' '}
                        {filteredQuiz.length} beantwortet
                      </span>
                    </div>
                    <div className="learn-bar-track" aria-hidden="true">
                      <span
                        style={{
                          width: `${Math.round(
                            (roundAnsweredCount /
                              filteredQuiz.length) *
                              100
                          )}%`,
                        }}
                      />
                    </div>
                  </div>

                  {roundDone ? (
                    <article className="learn-quiz-card learn-round-summary">
                      <div className="learn-card-meta">
                        <span>Auswertung</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {roundCorrectCount} von {filteredQuiz.length} richtig
                        </span>
                      </div>
                      <h3>
                        {roundCorrectCount === filteredQuiz.length
                          ? 'Alle Fragen dieser Runde richtig gelöst.'
                          : `${roundCorrectCount} von ${filteredQuiz.length} Fragen richtig beantwortet.`}
                      </h3>
                      <p>
                        {roundCorrectCount === filteredQuiz.length
                          ? 'Probiere jetzt ein anderes Themenfeld oder überprüfe die Modelle im 3D-Raum.'
                          : 'Schau dir die offenen oder falsch beantworteten Fragen noch einmal in Ruhe an.'}
                      </p>
                      <div className="learn-card-actions">
                        {roundCorrectCount < filteredQuiz.length && (
                          <button
                            type="button"
                            className="learn-cta-primary"
                            onClick={() => restartRound(true)}
                          >
                            <span>Offene & falsche wiederholen</span>
                            <ArrowRight size={15} aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          className="learn-cta-secondary"
                          onClick={() => restartRound(false)}
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Runde neu starten</span>
                        </button>
                        <button
                          type="button"
                          className="learn-cta-quiet"
                          onClick={() => setQuizMode('list')}
                        >
                          <span>Alle Fragen ansehen</span>
                        </button>
                      </div>
                    </article>
                  ) : roundQuestion ? (() => {
                    const q = roundQuestion;
                    const chosen = quizChoices[q.id];
                    const answered = typeof chosen === 'number';
                    const isCorrect = answered && chosen === q.correctIndex;
                    const previouslySolved = quizSolved.has(q.id);
                    const accent = colorOf(q.patternId);
                    const isLast = safeRoundIndex === filteredQuiz.length - 1;

                    return (
                      <article
                        key={q.id}
                        className="learn-quiz-card learn-round-card"
                        style={{ '--card-accent': accent } as CSSProperties}
                      >
                        <div className="learn-card-meta">
                          <span className="learn-quiz-num">
                            Frage {String(safeRoundIndex + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {q.topic === 'primes'
                              ? 'Primzahlen'
                              : q.topic === 'fibonacci'
                                ? 'Fibonacci'
                                : domainById(q.domain).shortLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{PATTERN_MAP[q.patternId].shortLabel}</span>
                          {previouslySolved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="is-solved">
                                <Check size={12} aria-hidden="true" />
                                Richtig beantwortet
                              </span>
                            </>
                          )}
                        </div>

                        <h3>{q.prompt}</h3>

                        <div
                          className="learn-quiz-options"
                          role="group"
                          aria-label="Antwortmöglichkeiten"
                        >
                          {q.options.map((option, optIdx) => {
                            const picked = chosen === optIdx;
                            const rightOption = optIdx === q.correctIndex;
                            const stateClass = !answered
                              ? ''
                              : rightOption
                                ? 'is-right'
                                : picked
                                  ? 'is-wrong'
                                  : 'is-dim';

                            return (
                              <button
                                key={option}
                                type="button"
                                className={`learn-quiz-option ${stateClass}`}
                                disabled={answered}
                                aria-pressed={picked}
                                onClick={() => handleAnswerQuiz(q, optIdx)}
                              >
                                <span className="learn-quiz-letter" aria-hidden="true">
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                                <span className="learn-quiz-text">{option}</span>
                                {answered && rightOption && (
                                  <Check
                                    size={15}
                                    className="learn-quiz-icon"
                                    aria-hidden="true"
                                  />
                                )}
                                {answered && picked && !rightOption && (
                                  <X
                                    size={15}
                                    className="learn-quiz-icon"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {answered && (
                          <div className="learn-quiz-feedback" aria-live="polite">
                            <p>
                              <strong>
                                {isCorrect ? 'Richtig.' : 'Noch nicht ganz.'}
                              </strong>{' '}
                              {q.explanation}
                            </p>
                            {!isCorrect && (
                              <button type="button" className="learn-text-link" onClick={() => setQuizChoices(prev => {
                                const next = { ...prev };
                                delete next[q.id];
                                return next;
                              })}>
                                <RotateCcw size={14} aria-hidden="true" /> Noch einmal versuchen
                              </button>
                            )}
                            <button
                              type="button"
                              className="learn-text-link"
                              onClick={() => onOpenModel(q.patternId, false)}
                            >
                              <span>{q.actionLabel}</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          </div>
                        )}

                        <div className="learn-round-nav">
                          <button
                            type="button"
                            className="learn-card-sub"
                            disabled={safeRoundIndex === 0}
                            onClick={() =>
                              setRoundIndex((i) => Math.max(0, i - 1))
                            }
                          >
                            <ArrowLeft size={14} aria-hidden="true" />
                            <span>Zurück</span>
                          </button>
                          <button
                            type="button"
                            className="learn-cta-primary"
                            onClick={() => {
                              if (isLast) setRoundDone(true);
                              else setRoundIndex((i) => i + 1);
                            }}
                          >
                            <span>
                              {isLast
                                ? 'Auswertung anzeigen'
                                : answered
                                  ? 'Nächste Frage'
                                  : 'Überspringen'}
                            </span>
                            <ArrowRight size={14} aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    );
                  })() : null}
                </div>
              )}

              {quizMode === 'list' && (
                <div className="learn-quiz-list">
                  {filteredQuiz.map((q, index) => {
                    const chosen = quizChoices[q.id];
                    const answered = typeof chosen === 'number';
                    const isCorrect = answered && chosen === q.correctIndex;
                    const previouslySolved = quizSolved.has(q.id);
                    const accent = colorOf(q.patternId);

                    return (
                      <article
                        key={q.id}
                        className="learn-quiz-card"
                        style={{ '--card-accent': accent } as CSSProperties}
                      >
                        <div className="learn-card-meta">
                          <span className="learn-quiz-num">
                            Frage {String(index + 1).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {q.topic === 'primes'
                              ? 'Primzahlen'
                              : q.topic === 'fibonacci'
                                ? 'Fibonacci'
                                : domainById(q.domain).shortLabel}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{PATTERN_MAP[q.patternId].shortLabel}</span>
                          {previouslySolved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="is-solved">
                                <Check size={12} aria-hidden="true" />
                                Richtig beantwortet
                              </span>
                            </>
                          )}
                        </div>

                        <h3>{q.prompt}</h3>

                        <div
                          className="learn-quiz-options"
                          role="group"
                          aria-label="Antwortmöglichkeiten"
                        >
                          {q.options.map((option, optIdx) => {
                            const picked = chosen === optIdx;
                            const rightOption = optIdx === q.correctIndex;
                            const stateClass = !answered
                              ? ''
                              : rightOption
                                ? 'is-right'
                                : picked
                                  ? 'is-wrong'
                                  : 'is-dim';

                            return (
                              <button
                                key={option}
                                type="button"
                                className={`learn-quiz-option ${stateClass}`}
                                disabled={answered}
                                aria-pressed={picked}
                                onClick={() => handleAnswerQuiz(q, optIdx)}
                              >
                                <span className="learn-quiz-letter" aria-hidden="true">
                                  {String.fromCharCode(65 + optIdx)}
                                </span>
                                <span className="learn-quiz-text">{option}</span>
                                {answered && rightOption && (
                                  <Check
                                    size={15}
                                    className="learn-quiz-icon"
                                    aria-hidden="true"
                                  />
                                )}
                                {answered && picked && !rightOption && (
                                  <X
                                    size={15}
                                    className="learn-quiz-icon"
                                    aria-hidden="true"
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {answered && (
                          <div className="learn-quiz-feedback" aria-live="polite">
                            <p>
                              <strong>
                                {isCorrect ? 'Richtig.' : 'Noch nicht ganz.'}
                              </strong>{' '}
                              {q.explanation}
                            </p>
                            {!isCorrect && (
                              <button type="button" className="learn-text-link" onClick={() => setQuizChoices(prev => {
                                const next = { ...prev };
                                delete next[q.id];
                                return next;
                              })}>
                                <RotateCcw size={14} aria-hidden="true" /> Noch einmal versuchen
                              </button>
                            )}
                            <button
                              type="button"
                              className="learn-text-link"
                              onClick={() => onOpenModel(q.patternId, false)}
                            >
                              <span>{q.actionLabel}</span>
                              <ArrowRight size={14} aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 5: BEGRIFFE & EIGENE NOTIZEN */}
          {tab === 'glossary' && (
            <div
              role="tabpanel"
              id="learn-panel-glossary"
              aria-labelledby="learn-tab-glossary"
            >
              {/* Saved personal notes */}
              <section className="learn-notes-section" aria-labelledby="learn-notes-heading">
                <div className="learn-section-head">
                  <div>
                    <h2 id="learn-notes-heading">Deine Lernnotizen</h2>
                    <p>
                      Halte eigene Beobachtungen direkt im Erklärungs-Panel eines Modells
                      fest – sie bleiben lokal in deinem Browser gespeichert.
                    </p>
                  </div>
                </div>

                {noteEntries.length === 0 ? (
                  <p className="learn-notes-empty">
                    Noch keine Notizen gespeichert. Öffne bei einem Modell den Bereich
                    „Info“ und trage unter „Eigene Notiz“ deine Erkenntnis ein.
                  </p>
                ) : (
                  <div className="learn-notes-list">
                    {noteEntries.map(([id, text]) => (
                      <article key={id} className="learn-note-item">
                        <div className="learn-note-head">
                          <strong>{PATTERN_MAP[id].shortLabel}</strong>
                          <div className="learn-note-actions">
                            <button
                              type="button"
                              className="learn-card-sub"
                              onClick={() => onOpenModel(id, false)}
                            >
                              <span>Öffnen</span>
                              <ArrowRight size={13} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="learn-icon-btn"
                              aria-label={`Notiz zu ${PATTERN_MAP[id].shortLabel} löschen`}
                              onClick={() => onSaveNote(id, '')}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                            </button>
                          </div>
                        </div>
                        <p>{text}</p>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Glossary */}
              <section className="learn-section" aria-labelledby="learn-glossary-heading">
                <div className="learn-section-head">
                  <div>
                    <h2 id="learn-glossary-heading">Wichtige Grundbegriffe</h2>
                    <p>
                      Kompakt erklärt mit Alltagsbild und direktem Sprung zum passenden
                      Modell.
                    </p>
                  </div>
                </div>

                <div className="learn-controls">
                  <div
                    className="learn-tabs"
                    role="group"
                    aria-label="Begriffe nach Anwendungsfeld filtern"
                  >
                    <button
                      type="button"
                      className="learn-tab"
                      aria-pressed={glossaryDomain === 'all'}
                      onClick={() => setGlossaryDomain('all')}
                    >
                      Alle Felder
                    </button>
                    {LEARNING_DOMAINS.map((domain) => (
                      <button
                        key={domain.id}
                        type="button"
                        className="learn-tab"
                        aria-pressed={glossaryDomain === domain.id}
                        onClick={() => setGlossaryDomain(domain.id)}
                      >
                        {domain.shortLabel}
                      </button>
                    ))}
                  </div>
                  <div className="learn-search">
                    <Search size={15} aria-hidden="true" />
                    <input
                      type="search"
                      value={glossaryQuery}
                      onChange={(e) => setGlossaryQuery(e.target.value)}
                      placeholder="Begriff suchen …"
                      aria-label="Begriffe durchsuchen"
                    />
                    {glossaryQuery && (
                      <button
                        type="button"
                        onClick={() => setGlossaryQuery('')}
                        aria-label="Begriffssuche leeren"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {filteredGlossary.length === 0 ? (
                  <div className="learn-empty">
                    <p>Kein passender Begriff gefunden.</p>
                    <button
                      type="button"
                      onClick={() => {
                        setGlossaryDomain('all');
                        setGlossaryQuery('');
                      }}
                    >
                      Filter zurücksetzen
                    </button>
                  </div>
                ) : (
                  <dl className="learn-glossary-list">
                    {filteredGlossary.map((item) => (
                      <div key={item.id} className="learn-glossary-row">
                        <div className="learn-glossary-head">
                          <dt>{item.term}</dt>
                          <button
                            type="button"
                            className="learn-text-link"
                            onClick={() => onOpenModel(item.patternId, false)}
                          >
                            <span>{PATTERN_MAP[item.patternId].shortLabel}</span>
                            <ChevronRight size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <dd>
                          <p>{item.definition}</p>
                          <span>Alltagsbild: {item.analogy}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </section>
            </div>
          )}

          {/* Subtle footer with inline reset confirmation */}
          <footer className="learn-footer">
            <span>Lernstand und Notizen werden lokal in diesem Browser gespeichert.</span>
            {!confirmReset ? (
              <button
                type="button"
                className="learn-reset-trigger"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Lernstand zurücksetzen</span>
              </button>
            ) : (
              <div className="learn-reset-confirm" role="alert">
                <span>Besuche, Experimente, Zusatzaufgaben, Wiederholungen und Checks löschen? Deine Notizen bleiben erhalten.</span>
                <button
                  type="button"
                  className="learn-reset-yes"
                  onClick={handleConfirmReset}
                >
                  Ja, löschen
                </button>
                <button
                  type="button"
                  className="learn-reset-no"
                  onClick={() => setConfirmReset(false)}
                >
                  Abbrechen
                </button>
              </div>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
