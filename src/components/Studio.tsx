import { useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  Compass,
  GraduationCap,
  RotateCcw,
  Telescope,
  X,
} from 'lucide-react';
import { studio, num, type StudioId } from '../patterns/studio';
import { transferQuestions } from '../patterns/transferQuestions';
import { StudioGraph } from './StudioGraph';
import './studio.css';

interface Props {
  onClose: () => void;
  onResearch: (id: StudioId, values: Record<string, number>) => void;
  done: ReadonlySet<string>;
  solve: (id: string) => void;
  discover: (id: StudioId) => void;
  initial: string;
}
const stages = ['Entdecken', 'Vermuten', 'Ausprobieren', 'Erklären', 'Übertragen'];
export default function Studio({ onClose, onResearch, done, solve, discover, initial }: Props) {
  const [index, select] = useState(() =>
    Math.max(
      0,
      studio.findIndex((l) => l.id === initial),
    ),
  );
  const lesson = studio[index];
  const { id, unit, start, target } = lesson;
  const [n, setN] = useState(start);
  const [draft, setDraft] = useState<string | null>(null);
  const [stage, setStage] = useState(0);
  const [answer, pick] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const card = useRef<HTMLElement>(null);
  const quiz = transferQuestions.find((q) => q.patternId === id)!;
  const solved = answer === quiz.correctIndex;
  const hit = Math.abs(n - target) < 1e-6;
  const complete = studio.filter((l) => done.has('transfer-' + l.id)).length;
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useLayoutEffect(() => {
    setDraft(null);
    const el = dialog.current;
    if (el) {
      el.scrollTop = 0;
      if (stage > 0 && window.innerWidth <= 850 && card.current)
        el.scrollTop = Math.min(
          card.current.offsetTop,
          Math.max(0, card.current.getBoundingClientRect().bottom - window.innerHeight + 12),
        );
    }
    card.current?.focus({ preventScroll: true });
  }, [index, stage]);
  function go(s: number) {
    pick(null);
    if (s === 1 || s === 2) setN(start);
    if (s === 3) {
      setN(target);
      discover(id);
    }
    setStage(s);
  }
  function change(i: number) {
    select(i);
    setN(studio[i].start);
    go(0);
  }
  const research = () => onResearch(id, lesson.settings(n));
  const controls = (
    <div className="st-control">
      <div className="st-number">
        <label htmlFor="st-value">{lesson.control}</label>
        <span>
          <input
            aria-label={lesson.control + ' direkt eingeben'}
            inputMode="decimal"
            value={draft ?? num(n)}
            onChange={(e) => {
              const raw = e.target.value;
              setDraft(raw);
              if (!/^-?\d+(?:[.,]\d*)?$/.test(raw)) return;
              const val = Number(raw.replace(',', '.'));
              const ticks = (val - lesson.min) / lesson.step;
              if (val >= lesson.min && val <= lesson.max && Math.abs(ticks - Math.round(ticks)) < 1e-6)
                setN(val);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            onBlur={() => setDraft(null)}
          />
          {unit}
        </span>
      </div>
      <div>
        <input
          id="st-value"
          type="range"
          min={lesson.min}
          max={lesson.max}
          step={lesson.step}
          aria-valuetext={num(n) + unit}
          value={n}
          onChange={(e) => {
            setDraft(null);
            setN(Number(e.target.value));
          }}
        />
        <button
          title="Startwert wiederherstellen"
          aria-label="Startwert wiederherstellen"
          onClick={() => setN(start)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
    </div>
  );
  const choices = (options: string[], correct: number) => (
    <div className="st-choices">
      {options.map((option, i) => (
        <button
          key={i}
          aria-pressed={i === answer}
          data-right={stage === 4 && i === answer ? i === correct : undefined}
          disabled={stage === 1 ? answer !== null : solved}
          onClick={() => {
            pick(i);
            if (stage === 4 && i === correct) solve(quiz.id);
          }}
        >
          <span>{'ABC'[i]}</span>
          {option}
        </button>
      ))}
    </div>
  );
  const next = (text: string, action: () => void, disabled = false) => (
    <button className="st-next" disabled={disabled} onClick={action}>
      {text}
      <ArrowRight size={18} />
    </button>
  );
  return (
    <dialog
      ref={dialog}
      className="studio"
      aria-label="PhiRaum Lernstudio"
      onCancel={onClose}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <header>
        <button className="st-home" onClick={() => change(0)} aria-label="Zum ersten Modell">
          <svg width="32" height="32" viewBox="-20 -20 40 40" fill="none" aria-hidden="true">
            {Array.from({ length: 13 }, (_, i) => (
              <ellipse
                key={i}
                cy="-7.6"
                rx="5.6"
                ry="10.6"
                stroke="currentColor"
                transform={'rotate(' + (i * 360) / 13 + ')'}
              />
            ))}
          </svg>
          PhiRaum
        </button>
        <nav aria-label="Arbeitsweise">
          <button aria-pressed={stage === 0} onClick={() => go(0)}>
            <Compass />
            Entdecken
          </button>
          <button
            aria-pressed={stage > 0}
            onClick={() => {
              if (!stage) go(1);
            }}
          >
            <GraduationCap />
            Verstehen
          </button>
          <button onClick={research} title="Werte ins vollständige Modell übernehmen">
            <Telescope />
            Forschen
          </button>
        </nav>
        <button
          className="st-exit"
          onClick={onClose}
          aria-label="Lernstudio schließen"
          title="Zur Modellansicht"
        >
          <X size={20} />
        </button>
      </header>
      <main>
        <div className="st-intro">
          <div>
            <small>Fünf kompakte Beispiele</small>
            <h1>{lesson.title}</h1>
          </div>
          <div className="st-progress" title="Gelöste Transferfragen in dieser Sitzung">
            {complete} von 5 gelöst
            <progress value={complete} max={5} />
          </div>
        </div>
        <select
          aria-label="Beispiel auswählen"
          value={index}
          onChange={(e) => change(Number(e.target.value))}
        >
          {studio.map((l, i) => (
            <option key={l.id} value={i}>
              0{i + 1} · {l.topic}
              {done.has('transfer-' + l.id) ? ' ✓' : ''}
            </option>
          ))}
        </select>
        <nav className="st-lessons" aria-label="Kompakte Beispiele">
          {studio.map((l, i) => (
            <button key={l.id} aria-current={index === i ? 'step' : undefined} onClick={() => change(i)}>
              <span>
                {done.has('transfer-' + l.id) ? <Check size={16} aria-label="Gelöst" /> : '0' + (i + 1)}
              </span>
              {l.topic}
            </button>
          ))}
        </nav>
        <div className="st-layout">
          <StudioGraph id={id} n={n} />
          <section ref={card} tabIndex={-1} aria-label={stages[stage]}>
            <div className="st-step">
              {stage > 0 && (
                <button aria-label="Vorheriger Schritt" onClick={() => go(stage - 1)}>
                  <ChevronLeft size={18} />
                </button>
              )}
              <small>
                {stage + 1} / 5 · {stages[stage]}
              </small>
            </div>
            {stage === 0 && (
              <>
                <h2>{lesson.question}</h2>
                <p className="st-prior">Vorwissen · {lesson.prior}</p>
                {controls}
                {next('Vorhersage treffen', () => go(1))}
              </>
            )}
            {stage === 1 && (
              <>
                <h2>{lesson.prediction}</h2>
                {choices(lesson.choices, lesson.correct)}
                {answer !== null && (
                  <>
                    <p role="status">Prüfe deine Vermutung im Modell.</p>
                    {next('Experiment starten', () => setStage(2))}
                  </>
                )}
              </>
            )}
            {stage === 2 && (
              <>
                <h2>{lesson.task}</h2>
                {answer !== null && <p>Deine Vermutung · {lesson.choices[answer]}</p>}
                {controls}
                <p role="status">
                  {hit
                    ? 'Ziel erreicht. ' +
                      (answer === null
                        ? ''
                        : answer === lesson.correct
                          ? 'Deine Vermutung stimmt.'
                          : 'Vergleiche das Ergebnis mit deiner Vermutung.')
                    : 'Zielwert · ' + num(target) + unit}
                </p>
                {next('Zusammenhang erklären', () => go(3), !hit)}
              </>
            )}
            {stage === 3 && (
              <>
                <h2>{lesson.reason}</h2>
                <p>{lesson.rule}</p>
                <details>
                  <summary>Grenzen des Modells</summary>
                  <p>{lesson.limit}</p>
                </details>
                {next('Wissen anwenden', () => go(4))}
              </>
            )}
            {stage === 4 && (
              <>
                <h2>{quiz.prompt}</h2>
                {choices(quiz.options, quiz.correctIndex)}
                {answer !== null && (
                  <p role="status">
                    {solved ? 'Richtig! ' + quiz.explanation : (quiz.feedback?.[answer] ?? quiz.hint)}
                  </p>
                )}
                {solved &&
                  next(index === 4 ? 'Zum ersten Modell' : 'Nächstes Modell', () =>
                    change((index + 1) % studio.length),
                  )}
              </>
            )}
          </section>
        </div>
        <footer>
          <span>Fortschritt gilt für diese Sitzung.</span>
          <button onClick={research}>
            Mit diesen Werten forschen <ArrowRight size={16} />
          </button>
        </footer>
      </main>
    </dialog>
  );
}
