import { useEffect, useState, type CSSProperties } from 'react';
import { ArrowRight, ArrowLeft, ChevronDown, FlaskConical, List, RotateCcw } from 'lucide-react';
import { LESSONS } from '../patterns/lessons';
import { EXPERIMENTS } from '../patterns/experiments';
import { MODEL_CATALOG } from '../patterns/catalog';
import { PATTERN_MAP, type PatternId } from '../patterns/types';
import { numberText, observation } from '../patterns/discovery';
import type { PatternDerivation } from '../patterns/derivations';

export type KnowledgeTab = 'intro' | 'observe' | 'math';
export interface KnowledgeProps {
  id: PatternId;
  step: number;
  onStep: (n: number) => void;
  values: Record<string, number>;
  starting: Record<string, number>;
  onChangeValue?: (key: string, value: number) => void;
  formula: string;
  tab: KnowledgeTab;
  onTab: (tab: KnowledgeTab) => void;
  onExperiment?: () => void;
  labOpen: boolean;
}

function Proof({ id, step, onStep }: Pick<KnowledgeProps, 'id' | 'step' | 'onStep'>) {
  const [detail, setDetail] = useState<PatternDerivation>();
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);
  useEffect(() => {
    if (failed) return;
    let active = true;
    import('../patterns/derivations').then(
      lib => { if (active) setDetail(lib.PATTERN_DERIVATIONS[id]); },
      () => { if (active) setFailed(true); },
    );
    return () => { active = false; };
  }, [id, failed]);
  if (!detail) return <div role="status">{failed
    ? <button className="learn-link" onClick={() => setFailed(false)}>Herleitung erneut laden</button>
    : 'Herleitung wird geladen …'}</div>;
  const { steps, keyEquation, principle, symbols } = detail;
  const last = step === steps.length - 1;
  return (
    <section className="proof">
      <h3>{principle}</h3>
      <div className="lesson-formula">{keyEquation}</div>
      <div className="proof-head">
        <h4>Schrittweise Herleitung</h4>
        <button type="button" aria-pressed={all} onClick={() => setAll(!all)}>
          <List size={15}/>{all ? 'Einzeln' : 'Alle'}
        </button>
      </div>
      {all ? <ol>{steps.map((text, i) => <li key={i}>{text}</li>)}</ol> :
        <div className="proof-step">
          <div className="proof-track" aria-hidden="true">
            {steps.map((_, i) => <span key={i} data-reached={i <= step}/>)}
          </div>
          <div aria-live="polite" aria-atomic="true">
            <small>Schritt {step + 1} von {steps.length}</small>
            <p>{steps[step]}</p>
          </div>
          <div className="proof-controls">
            <button type="button" disabled={!step} onClick={() => onStep(step - 1)}><ArrowLeft size={15}/>Zurück</button>
            <button type="button" onClick={() => onStep(last ? 0 : step + 1)}>
              {last ? <>Von vorn<RotateCcw size={15}/></> : <>Weiter<ArrowRight size={15}/></>}
            </button>
          </div>
        </div>}
      <details className="symbol-key">
        <summary>Größen und Symbole <ChevronDown size={16}/></summary>
        <dl>{symbols.map(({sym, meaning}, i) => <div key={i}><dt>{sym}</dt><dd>{meaning}</dd></div>)}</dl>
      </details>
    </section>
  );
}

export default function Knowledge({ id, tab, values, starting, onChangeValue, formula, labOpen, onExperiment, onTab, step, onStep }: KnowledgeProps) {
  const [answer, cue] = LESSONS[id];
  const pattern = PATTERN_MAP[id];
  const trial = EXPERIMENTS[id];
  const param = pattern.params.find(p => p.key === trial.key)!;
  const reading = observation(id, values);
  const custom = id === 'linear2d' || id === 'exponential2d' || id === 'parabola2d' || id === 'plotter2d';
  const value = values[param.key];
  const shown = numberText(value) + (param.unit ?? '');
  if (tab === 'intro') return (
    <section className="lesson-intro">
      <h3>{MODEL_CATALOG[id].question}</h3>
      <p>{answer}</p>
      <div className="lesson-examples"><small>Beispiele</small><p>{pattern.natureExamples}</p></div>
      <button className="learn-next" type="button" onClick={() => onTab('observe')}>
        Am Modell erkunden <ArrowRight size={16}/>
      </button>
    </section>
  );
  if (tab === 'math') return (
    <>
      <Proof id={id} step={step} onStep={onStep}/>
      <details className="symbol-key">
        <summary>Aktuelle Modellformel <ChevronDown size={16}/></summary>
        <div className="lesson-formula">{formula}</div>
        {custom && <p>Die Herleitung gilt für die Grundform. Ein eigener Ausdruck kann davon abweichen.</p>}
      </details>
    </>
  );
  return (
    <section className="lesson-observe">
      <small>Worauf du achten kannst</small>
      <p>{cue}</p>
      <div className="lesson-reading">
        <small>{custom ? 'Regler der Grundform' : 'Aktueller Reglerwert'}</small>
        <div>{param.label}<output>{shown}</output></div>
        {onChangeValue && !custom && <div className="lesson-slider">
          <input type="range" className="phi-slider" min={param.min} max={param.max} step={param.step}
            style={{ '--slider-accent': 'var(--accent)', '--slider-progress': `${100 * (value - param.min) / (param.max - param.min)}%` } as CSSProperties}
            value={value} aria-label={param.label} aria-valuetext={shown}
            onChange={event => onChangeValue(param.key, event.currentTarget.valueAsNumber)}/>
          <button type="button" aria-label="Regler auf Anfangswert zurücksetzen" title="Anfangswert"
            disabled={value === starting[param.key]} onClick={() => onChangeValue(param.key, starting[param.key])}>
            <RotateCcw size={16}/>
          </button>
        </div>}
        {reading && !custom && <p>{reading}</p>}
      </div>
      <h3>{trial.question}</h3>
      {onExperiment && <button className="learn-next" type="button" onClick={onExperiment}>
        <FlaskConical size={17}/>{labOpen ? 'Zum laufenden Experiment' : 'Experiment starten'}<ArrowRight size={16}/>
      </button>}
      {reading && onExperiment && <p className="learn-hint">Im Experiment kannst du die berechneten Werte sammeln und als CSV speichern.</p>}
      <button type="button" className="learn-link" onClick={() => onTab('math')}>Zur Herleitung <ArrowRight size={15}/></button>
    </section>
  );
}
