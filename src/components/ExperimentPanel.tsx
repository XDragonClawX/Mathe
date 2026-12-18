import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Check, FlaskConical, Grip, RotateCcw, X } from 'lucide-react';
import { PATTERN_MAP, PATTERNS, type PatternId } from '../patterns/types';
import { EXPERIMENTS } from '../patterns/experiments';
import { dragHints, nextDiscovery, numberText, observation } from '../patterns/discovery';
import './experiment.css';

type Values = Record<string, number>;
interface Props {
  id: PatternId;
  values: Values;
  formula?: string;
  seen: ReadonlySet<PatternId>;
  onApply: (changes: Values, originalFormula?: string) => void;
  onComplete: (id: PatternId) => void;
  onNext: (id: PatternId) => void;
  onClose: () => void;
}

export default function ExperimentPanel({ id, values, formula, seen, onApply, onComplete, onNext, onClose }: Props) {
  const { key, question, target, answer, distractor, why } = EXPERIMENTS[id];
  const param = PATTERN_MAP[id].params.find(p => p.key === key)!;
  const { min, max, step, defaultValue: start } = param;
  const original = useRef({ values: { ...values }, formula });
  const [guess, setGuess] = useState<string>();
  const [solved, setSolved] = useState(false);
  const [first] = useState(() => Math.random() < 0.5);
  const slider = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const value = values[key];
  const show = (x: number) => numberText(x) + (param.unit ?? '');
  const reached = Math.abs(value - target) < 1e-6;
  const next = nextDiscovery(id, seen);
  const result = observation(id, values);
  const drag = dragHints[id];
  const changed = original.current.formula !== formula ||
    Object.entries(original.current.values).some(([k, v]) => v !== values[k]);

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    (guess ? slider.current : heading.current)?.focus({ preventScroll: true });
  }, [guess]);
  useEffect(() => {
    if (guess && reached && !solved) {
      setSolved(true);
      onComplete(id);
    }
  }, [id, guess, reached, solved, onComplete]);

  function predict(choice: string) {
    setGuess(choice);
    onApply({ [key]: start });
  }

  function reset() {
    onApply(original.current.values, original.current.formula);
    setGuess(undefined);
    setSolved(false);
  }

  return (
    <aside className="lab" aria-labelledby="lab-heading">
      <header>
        <FlaskConical size={18} aria-hidden="true" />
        <h2 id="lab-heading" ref={heading} tabIndex={-1}>Experiment</h2>
        <span title="In dieser Sitzung entdeckt">{seen.size} / {PATTERNS.length}</span>
        <button type="button" onClick={onClose} aria-label="Experiment schließen" title="Mit aktuellen Werten weiter"><X size={18}/></button>
      </header>
      <div className="lab-body" ref={body}>
        {!guess ? (
          <>
            <small>Was vermutest du?</small>
            <h3>{question}</h3>
            <div className="lab-choices">
              {(first ? [answer, distractor] : [distractor, answer]).map(choice =>
                <button key={choice} type="button" onClick={() => predict(choice)}>{choice}<ArrowRight size={16}/></button>
              )}
            </div>
            <p>Wähle einen Tipp und teste ihn am Modell.{formula ? ' Für den Versuch gilt die Reglerformel.' : ''}</p>
          </>
        ) : (
          <>
            <small>{solved ? 'Vergleichen' : 'Probiere es aus'}</small>
            <h3>{question}</h3>
            <p className="lab-guess">Dein Tipp · {guess}</p>
            <div className="lab-control">
              <label htmlFor="lab-slider">{param.label} <output>{show(value)}</output></label>
              <input ref={slider} type="range" id="lab-slider" className="phi-slider"
                style={{ '--slider-accent': 'var(--accent)', '--slider-progress': `${100 * (value - min) / (max - min)}%` } as CSSProperties}
                onKeyDown={e => { if (e.key === 'Escape') onClose(); }}
                min={min} max={max} step={step} value={value}
                aria-valuetext={show(value)} onChange={event => onApply({ [key]: event.currentTarget.valueAsNumber })} />
              <div className="lab-presets">
                <button type="button" aria-pressed={Math.abs(start - value) < 1e-6}
                  onClick={() => onApply({ [key]: start })}>Start · {show(start)}</button>
                <button type="button" aria-pressed={reached}
                  onClick={() => onApply({ [key]: target })}>Ziel · {show(target)}</button>
              </div>
              {result && <p className="lab-reading">{result}</p>}
            </div>
            <div role="status">
              {solved ? (
                <div className="lab-result">
                  <strong><Check size={16}/>{guess === answer ? 'Richtig vermutet' : 'Entdeckt'} · {answer}</strong>
                  <p>{why}</p>
                </div>
              ) : <p>{value < target ? 'Schiebe nach rechts' : 'Schiebe nach links'} bis {show(target)} oder wähle „Ziel“.</p>}
            </div>
            {drag && <p className="lab-drag"><Grip size={16}/>{drag[1]}</p>}
            {solved && next && <button className="lab-next" type="button" onClick={() => onNext(next)}>
              Weiter mit {PATTERN_MAP[next].shortLabel}<ArrowRight size={16}/>
            </button>}
            {solved && !next && <strong>Alle {PATTERNS.length} Experimente entdeckt!</strong>}
          </>
        )}
        {(changed || guess) && <button className="lab-reset" type="button" onClick={reset}>
          <RotateCcw size={14}/>Meine Anfangswerte
        </button>}
      </div>
    </aside>
  );
}

