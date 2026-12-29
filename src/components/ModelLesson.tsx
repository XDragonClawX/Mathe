import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronLeft, GraduationCap, X } from 'lucide-react';
import { MODEL_CATEGORIES, PATTERN_ORDER } from '../patterns/categories';
import { PATTERN_MAP, type PatternId } from '../patterns/types';
import { EXPERIMENTS } from '../patterns/experiments';
import { learningGoals } from '../patterns/learningGoals';
import { LESSONS } from '../patterns/lessons';
import { MODEL_QUESTIONS } from '../patterns/questions';
import { RELATED_PATTERNS } from '../patterns/related';
import { transferQuestions } from '../patterns/transferQuestions';
import { numberText, observation } from '../patterns/discovery';
import { experimentStart } from '../patterns/experimentState';
import { examples as practice } from '../patterns/readingLevels';
import { recordReview } from '../utils/reviews';
import { type Guide, useGuide } from './LabCoach';
import './modelLesson.css';

export interface StudioActions {
  done: ReadonlySet<string>;
  solve: (id: string) => void;
  examples: () => void;
  research: () => void;
}
interface Props extends StudioActions {
  id: PatternId;
  values: Record<string, number>;
  start: number;
  result?: string;
  reached: boolean;
  guide: Guide;
  applyTrial: (value: number) => void;
  onClose: () => void;
  onRestore: () => void;
  onNext: (id: PatternId) => void;
  onComplete: (id: PatternId) => void;
}
const stages = ['Entdecken', 'Vermuten', 'Ausprobieren', 'Erklären', 'Übertragen'];
const transfers = new Map(transferQuestions.map((q) => [q.patternId, q]));
const title = (id: PatternId) => PATTERN_MAP[id].shortLabel;
export function ModelLesson({
  id,
  values,
  start,
  result,
  reached,
  applyTrial,
  onClose,
  onRestore,
  onNext,
  onComplete,
  done,
  solve,
  examples,
  research,
  guide,
}: Props) {
  const [stage, setStage] = useState(0);
  const [guess, predict] = useState('');
  const [selected, select] = useState<number>();
  const [draft, setDraft] = useState<string | null>(null);
  const [first] = useState(() => Math.random() < 0.5);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const { key, target, answer, distractor, question, why } = EXPERIMENTS[id];
  const param = PATTERN_MAP[id].params.find((p) => p.key === key)!;
  const { min, max, step, label, unit = '' } = param;
  const val = values[key];
  const goal = learningGoals[id];
  const example = practice[id];
  const baseline = experimentStart(id);
  const before = observation(id, baseline);
  const after = observation(id, { ...baseline, [key]: target });
  const quiz = transfers.get(id)!;
  const solved = selected === quiz.correctIndex;
  const completed = (model: PatternId) => done.has(transfers.get(model)!.id);
  const count = PATTERN_ORDER.filter(completed).length;
  const related = RELATED_PATTERNS[id].find((r) => !completed(r.id));
  const next = related?.id ?? PATTERN_ORDER.find((i) => i !== id && !completed(i));
  const parsed = Number(draft?.trim().replace(',', '.'));
  const ticks = (parsed - min) / step;
  const invalid =
    draft !== null &&
    (!/^[+-]?(?:\d+[.,]?\d*|[.,]\d+)$/.test(draft.trim()) ||
      parsed < min ||
      parsed > max ||
      Math.abs(ticks - Math.round(ticks)) > 1e-5);
  const fmt = (n: number) => numberText(n) + unit;
  useGuide(guide, id, stage === 2 ? key : '');
  useLayoutEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    heading.current?.focus({ preventScroll: true });
  }, [stage, id]);
  useLayoutEffect(() => {
    if (selected !== undefined) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [selected]);
  function trial(n: number) {
    setDraft(null);
    applyTrial(n);
  }
  function change(s: number) {
    setDraft(null);
    select(undefined);
    if (s === 2) trial(start);
    setStage(s);
  }
  function check(index: number) {
    if (solved) return;
    select(index);
    recordReview('quiz/' + quiz.id, index === quiz.correctIndex);
    if (index === quiz.correctIndex) solve(quiz.id);
  }
  const action = (text: string, go: () => void, disabled = false) => (
    <button type="button" className="lab-next" disabled={disabled} onClick={go}>
      {text}
      <ArrowRight size={17} />
    </button>
  );
  return (
    <>
      <header>
        <GraduationCap size={19} />
        <h2>Lernstudio</h2>
        <span title="Gelöste Transferfragen in dieser Sitzung">
          {count} / {PATTERN_ORDER.length} gelöst
        </span>
        <button aria-label="Lernstudio schließen" onClick={onClose}>
          <X size={17} />
        </button>
      </header>
      <div className="lab-body" ref={body}>
        <select
          aria-label="Modell im Lernstudio"
          value={id}
          onChange={(e) => onNext(e.target.value as PatternId)}
        >
          {MODEL_CATEGORIES.map((c) => (
            <optgroup key={c.label} label={c.label}>
              {c.ids.map((i) => (
                <option key={i} value={i}>
                  {completed(i) ? '✓ ' : ''}
                  {title(i)}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
        <div className="ml-step">
          {stage > 0 && (
            <button aria-label="Vorheriger Schritt" onClick={() => change(stage - 1)}>
              <ChevronLeft size={17} />
            </button>
          )}
          <strong>
            {stage + 1} / 5 · {stages[stage]}
          </strong>
          <progress
            style={{ accentColor: 'var(--accent)' }}
            value={stage + 1}
            max={5}
            aria-label="Lernschritt"
          />
        </div>
        <h3 ref={heading} tabIndex={-1}>
          {
            [
              MODEL_QUESTIONS[id],
              question,
              label + ' auf ' + fmt(target) + ' einstellen',
              answer,
              quiz.prompt,
            ][stage]
          }
        </h3>
        {stage === 0 && (
          <>
            <p>{goal.goal}</p>
            <p className="ml-note">Vorwissen · {goal.prior}</p>
            {action('Vorhersage treffen', () => change(1))}
            <details>
              <summary>Worauf soll ich achten?</summary>
              <p>{example.explore}</p>
            </details>
            <button className="lab-explain" onClick={examples}>
              Fünf kompakte Beispiele
              <ArrowRight size={16} />
            </button>
          </>
        )}
        {stage === 1 && (
          <>
            <p>
              {label} · {fmt(start)} → {fmt(target)}
            </p>
            <div className="lab-choices">
              {(first ? [answer, distractor] : [distractor, answer]).map((choice) => (
                <button key={choice} aria-pressed={guess === choice} onClick={() => predict(choice)}>
                  {choice}
                </button>
              ))}
            </div>
            {action('Experiment starten', () => change(2), !guess)}
            <p>Der Versuch beginnt mit den Ausgangswerten des Modells.</p>
          </>
        )}
        {stage === 2 && (
          <>
            <div className="ml-control">
              <label htmlFor="ml-range">
                {label}
                <span>
                  <input
                    aria-label="Wert direkt eingeben"
                    inputMode="decimal"
                    value={draft ?? String(val).replace('.', ',')}
                    aria-invalid={invalid}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (!invalid && draft !== null) trial(parsed);
                      }
                    }}
                  />
                  {unit}
                </span>
              </label>
              {draft !== null && (
                <button className="lab-explain" disabled={invalid} onClick={() => trial(parsed)}>
                  Wert übernehmen
                </button>
              )}
              {invalid && (
                <p role="alert">
                  Bereich {fmt(min)} bis {fmt(max)} · Schrittweite {fmt(step)}
                </p>
              )}
              <input
                type="range"
                id="ml-range"
                value={val}
                min={min}
                max={max}
                step={step}
                onChange={(e) => trial(Number(e.target.value))}
                aria-valuetext={fmt(val)}
              />
              <div className="lab-presets">
                <button onClick={() => trial(start)}>Start · {fmt(start)}</button>
                <button onClick={() => trial(target)}>Ziel · {fmt(target)}</button>
              </div>
            </div>
            <output role="status">
              {reached ? 'Ziel erreicht · ' : ''}
              {result ?? label + ' · ' + fmt(val)}
            </output>
            {action(
              'Vermutung prüfen',
              () => {
                recordReview('lab/' + id, guess === answer);
                onComplete(id);
                change(3);
              },
              !reached || draft !== null,
            )}
            <p>Deine Vermutung · {guess}</p>
            <p>{LESSONS[id][1]}</p>
          </>
        )}
        {stage === 3 && (
          <>
            <p className="ml-note">
              {guess === answer ? 'Deine Vermutung stimmt.' : 'Du hattest vermutet: ' + guess + '.'}
            </p>
            <p>{why}</p>
            <div className="ml-compare" role="group" aria-label="Versuch vergleichen">
              <strong>{label}</strong>
              <div>
                {[start, target].map((v, i) => (
                  <button key={i} onClick={() => trial(v)} aria-pressed={Math.abs(val - v) < 1e-6}>
                    {i ? 'Ziel' : 'Start'} · {fmt(v)}
                  </button>
                ))}
              </div>
              {before && after && before !== after && (
                <p>
                  {before} → {after}
                </p>
              )}
            </div>
            {action('Wissen anwenden', () => change(4))}
            <details>
              <summary>Zusammenhang</summary>
              <p>{LESSONS[id][0]}</p>
            </details>
            <details>
              <summary>Mathematische Begründung</summary>
              <p>{example.bridge}</p>
            </details>
            <details>
              <summary>Selbst rechnen</summary>
              <p>{example.problem}</p>
              <details>
                <summary>Lösung anzeigen</summary>
                <p>{example.solution}</p>
              </details>
            </details>
            <details>
              <summary>Grenzen des Modells</summary>
              <p>{goal.limit}</p>
            </details>
          </>
        )}
        {stage === 4 && (
          <>
            <div className="lab-choices">
              {quiz.options.map((option, i) => (
                <button key={i} disabled={solved} aria-pressed={selected === i} onClick={() => check(i)}>
                  {option}
                </button>
              ))}
            </div>
            {selected !== undefined && (
              <div className="lab-result" ref={feedback} role="status">
                <strong>{solved ? 'Richtig!' : 'Versuche es noch einmal.'}</strong>
                <p>{solved ? quiz.explanation : (quiz.feedback?.[selected] ?? quiz.hint)}</p>
              </div>
            )}
            {solved && (
              <>
                {related && <p>{related.reason}</p>}
                {next ? (
                  action('Weiter · ' + title(next), () => onNext(next))
                ) : (
                  <p>Alle Transferfragen gelöst!</p>
                )}
                <button
                  className="lab-explain"
                  onClick={() => {
                    predict('');
                    change(0);
                  }}
                >
                  Lektion wiederholen
                </button>
              </>
            )}
          </>
        )}
        {stage > 0 && (
          <button
            className="lab-reset"
            onClick={() => {
              onRestore();
              predict('');
              change(0);
            }}
          >
            Ursprüngliche Werte wiederherstellen
          </button>
        )}
      </div>
      <footer>
        <button onClick={onClose}>Freie Ansicht</button>
        <button onClick={research}>
          Forschen <ArrowRight size={15} />
        </button>
      </footer>
    </>
  );
}
