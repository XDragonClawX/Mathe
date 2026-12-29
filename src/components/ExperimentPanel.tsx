import { ModelLesson, type StudioActions } from './ModelLesson';
import { learningGoals } from '../patterns/learningGoals';
import { recordReview } from '../utils/reviews';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowRight, Check, FlaskConical, Grip, RotateCcw, X } from 'lucide-react';
import { PATTERN_MAP, PATTERNS, type PatternId } from '../patterns/types';
import { experimentStart, matchesExperiment } from '../patterns/experimentState';
import { EXPERIMENTS } from '../patterns/experiments';
import { Gauge, useGuide, type Guide } from './LabCoach';
import { directionHint, handleFor } from '../patterns/labCoach';
import { LESSONS } from '../patterns/lessons';
import { numberText, observation } from '../patterns/discovery';
import { nextDiscovery } from '../patterns/related';
import './experiment.css';
import { Compare, Challenges, type Snapshot } from './Research';
import { Series } from './Series';
import type { SeriesBook } from '../patterns/series';
import { formatExponentialFormula, formatLinearFormula, formatParabolaFormula } from '../utils/formulaParser';

type Values = Record<string, number>;
interface Props {
  studio?: StudioActions;
  guide: Guide;
  note: string;
  onNote: (text:string) => void;
  book: SeriesBook;
  onExplain: () => void;
  onProgress: () => void;
  id: PatternId;
  values: Values;
  formula?: string;
  seen: ReadonlySet<PatternId>;
  onApply: (changes: Values, originalFormula?: string) => void;
  onComplete: (id: PatternId) => void;
  onNext: (id: PatternId) => void;
  onClose: () => void;
}

export default function ExperimentPanel({ studio, guide, note, onNote, id, values, formula, seen, onApply, onComplete, onNext, onClose, book, onExplain, onProgress }: Props) {
  const { key, question, target, answer, distractor, why } = EXPERIMENTS[id];
  const param = PATTERN_MAP[id].params.find(p => p.key === key)!;
  const { min, max, step } = param;
  const baseline = useMemo(() => experimentStart(id), [id]);
  const start = baseline[key];
  const applyTrial = (n: number) => onApply({ ...baseline, [key]: n }, id === 'plotter2d' ? 'sin(x)' : undefined);
  const original = useRef({ values: { ...values }, formula });
  const [mode,setMode] = useState<'Vermuten' | 'Vergleichen' | 'Aufgaben'>('Vermuten');
  const [slots,setSlots] = useState<Snapshot[]>([]);
  const [guess, setGuess] = useState<string>();
  const [retry, setRetry] = useState(false);
  const [solved, setSolved] = useState(false);
  const [first] = useState(() => Math.random() < 0.5);
  const slider = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const value = values[key];
  const show = (x: number) => numberText(x) + (param.unit ?? '');
  const standard = id === 'linear2d' ? formula === formatLinearFormula(values.slope, values.intercept)
    : id === 'exponential2d' ? formula === formatExponentialFormula(values.initial, values.rate)
    : id === 'parabola2d' ? formula === formatParabolaFormula(values.a, values.h, values.k) : true;
  const aligned = standard && (id !== 'plotter2d' || formula === 'sin(x)') && matchesExperiment(id, values, baseline);
  const reached = aligned && Math.abs(value - target) < 1e-6;
  const next = nextDiscovery(id, seen);
  const result = standard && (id !== 'plotter2d' || formula === 'sin(x)') ? observation(id, values) : undefined;
  const guiding = mode === 'Vermuten' && guess && !solved;
  useGuide(guide,id,guiding ? key : '');
  const drag = guiding && handleFor(id,key);
  const changed = original.current.formula !== formula ||
    Object.entries(original.current.values).some(([k, v]) => v !== values[k]);

  // Auf dem Handy belegt die kurze Einstiegsfrage weniger Platz als die Auflösung.
  useLayoutEffect(() => {
    const element = panel.current;
    const stage = element?.parentElement;
    if (!element || !stage) return;
    const measure = () => {
      if (element.offsetHeight) stage.style.setProperty('--lab-height', `${element.offsetHeight}px`);
    };
    // Der Canvas hat einen eigenen ResizeObserver. Das Layout erst im
    // nächsten Frame ändern, damit beide Beobachter getrennt laufen.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(element);
    measure();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      stage.style.removeProperty('--lab-height');
    };
  }, []);

  useEffect(() => {
    if (body.current) body.current.scrollTop = 0;
    if (mode === 'Vermuten') (guess ? slider.current : heading.current)?.focus({ preventScroll: true });
  }, [guess, mode]);
  function observe(choice: string) {
    if (!reached || solved) return;
    recordReview('lab/'+id, choice === answer);
    if (choice !== answer) {
      setRetry(true);
      applyTrial(start);
      return;
    }
    setSolved(true);
    onComplete(id);
  }

  function predict(choice: string) {
    setGuess(choice);
    applyTrial(start);
  }

  function reset() {
    onApply(original.current.values, original.current.formula);
    setMode('Vermuten');
    setGuess(undefined);
    setRetry(false);
    setSolved(false);
  }

  if (studio) return (
    <aside ref={panel} className="lab model-lesson" aria-label="Lernstudio">
      <ModelLesson {...studio} {...{id, values, onClose, onComplete, onNext, applyTrial, reached, start, result, guide}}
        onRestore={() => onApply(original.current.values, original.current.formula)} />
    </aside>
  );

  return (
    <aside ref={panel} className="lab" aria-labelledby="lab-heading">
      <header>
        <FlaskConical size={18} aria-hidden="true" />
        <h2 id="lab-heading" ref={heading} tabIndex={-1}>Forschungslabor</h2>
        <span title="Abgeschlossene Experimente">{seen.size} / {PATTERNS.length}</span>
        <button type="button" onClick={onClose} aria-label="Experiment schließen" title="Mit aktuellen Werten weiter"><X size={18}/></button>
      </header>
      <div className="research-tabs" role="group" aria-label="Versuchsart">
        {(['Vermuten','Vergleichen','Aufgaben'] as const).map(item=>
          <button type="button" key={item} aria-pressed={mode===item} onClick={()=>{
            if (item===mode) return;
            setGuess(undefined);
            setRetry(false);
            setSolved(false);
            setMode(item);
          }}>{item}</button>
        )}
      </div>
      <div className="lab-body" ref={body}>
        {mode==='Vergleichen' ? <Compare {...{guide,id,values,formula,standard,onApply,book,slots,setSlots,note,onNote}}/> :
         mode==='Aufgaben' ? <Challenges {...{guide,id,values,formula,standard,onApply,onExplain}}/> :
         !guess ? (
          <>
            <small>Was vermutest du?</small>
            <p>{learningGoals[id].goal}</p>
            <h3>{question}</h3>
            <div className="lab-choices">
              {(first ? [answer, distractor] : [distractor, answer]).map(choice =>
                <button key={choice} type="button" onClick={() => predict(choice)}>{choice}<ArrowRight size={16}/></button>
              )}
            </div>
            <p>Mit deinem Tipp startet der Versuch mit festen Vergleichswerten. „Meine Anfangswerte“ stellt deine Werte wieder her.{id === 'plotter2d' ? ' Wir verwenden dafür sin(x).' : formula ? ' Für den Versuch gilt die Reglerformel.' : ''}</p>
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
              <Gauge param={param} value={value} marks={[{name:'Start',value:start},{name:'Ziel',value:target}]}/>
              <div className="lab-presets">
                <button type="button" aria-pressed={aligned && Math.abs(start - value) < 1e-6}
                  onClick={() => applyTrial(start)}>Start · {show(start)}</button>
                <button type="button" aria-pressed={reached}
                  onClick={() => applyTrial(target)}>Ziel · {show(target)}</button>
              </div>
              {id === 'plotter2d' && aligned ? (
                <p className="lab-reading">{value > 0
                  ? 'Sekantensteigung sin(h)/h ≈ ' + numberText(Math.sin(value) / value)
                  : 'Sekante ausgeschaltet. Wähle h größer als null.'}</p>
              ) : result && <p className="lab-reading">{result}</p>}
            </div>
            {retry && !solved && <div className="lab-coach">
              <strong>Vergleiche Start und Ziel noch einmal.</strong>
              <p>{LESSONS[id][1]}</p>
            </div>}
            <div role="status">
              {solved && reached ? (
                <div className="lab-result">
                  <strong><Check size={16}/>{guess === answer ? 'Richtig vermutet' : 'Entdeckt'} · {answer}</strong>
                  <p>{why}</p>
                  <p>{learningGoals[id].limit}</p>
                </div>
              ) : reached ? (
                <>
                  <small>Was beobachtest du am Ziel?</small>
                  <div className="lab-choices">
                    {(first ? [distractor, answer] : [answer, distractor]).map(choice =>
                      <button type="button" key={choice} onClick={() => observe(choice)}>{choice}</button>
                    )}
                  </div>
                  {retry && <div className="lab-coach">
                    <strong>Vergleiche deine Beobachtung</strong>
                    <details><summary>Zusammenhang erklären</summary><p>{why}</p></details>
                  </div>}
                </>
              ) : <p>{aligned ? directionHint(value,target,param) : 'Andere Werte sind verändert. Wähle „Start“ für den Vergleich.'}</p>}
            </div>
            {drag && <p className="lab-drag"><Grip size={16}/>Der markierte Ring am Modell steuert diesen Wert. Zieh ihn zum Vergleichen.</p>}
            {result && <Series id={id} book={book} param={param} values={values}/>}
            {solved && <button className="lab-explain" type="button" onClick={onExplain}>Schritt für Schritt verstehen<ArrowRight size={16}/></button>}
            {solved && <button className="lab-explain" type="button" onClick={onProgress}>Zum Lernstand<ArrowRight size={16}/></button>}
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

