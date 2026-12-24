import { useEffect, useState, type ReactNode, type CSSProperties } from 'react';
import { Footprints, ArrowRight, ArrowLeft, ChevronDown, FlaskConical, List, RotateCcw } from 'lucide-react';
import { learningGoals } from '../patterns/learningGoals';
import { LESSONS } from '../patterns/lessons';
import { experimentStart, matchesExperiment } from '../patterns/experimentState';
import { EXPERIMENTS } from '../patterns/experiments';
import { MODEL_CATALOG } from '../patterns/catalog';
import { PATTERN_MAP, type PatternId } from '../patterns/types';
import { numberText, observation } from '../patterns/discovery';
import type { PatternDerivation } from '../patterns/derivations';

import { examples, type Level } from '../patterns/readingLevels';
import type { LessonScene } from './LessonMarkers';
import FormulaExplorer from './FormulaExplorer';
import { formulaControl, proofSymbols, substitution } from '../patterns/formulaControls';
import { MathFormula } from './MathFormula';
import { RoleLegend } from './RoleLegend';

export type KnowledgeTab = Level;
export interface KnowledgeProps extends LessonScene {
  id: PatternId;
  onTangent?: () => void;
  onIntegral?: () => void;
  step: number;
  onStep: (n: number) => void;
  values: Record<string, number>;
  starting: Record<string, number>;
  onCompare?: (values: Record<string, number>) => void;
  onChangeValue?: (key: string, value: number) => void;
  formula: string;
  tab: KnowledgeTab;
  onTab: (tab: KnowledgeTab) => void;
  onWalk?: () => void;
  onExperiment?: () => void;
  labOpen: boolean;
}

function ParameterSlider({ param, values, starting, onChangeValue }: Pick<KnowledgeProps, 'values' | 'starting' | 'onChangeValue'> & {
  param: import('../patterns/schema').ParamDef;
}) {
  const value = values[param.key];
  const shown = numberText(value) + (param.unit ?? '');
  return <>
    <div>{param.label}<output>{shown}</output></div>
    {onChangeValue && <div className="lesson-slider">
      <input type="range" className="phi-slider" min={param.min} max={param.max} step={param.step}
        style={{ '--slider-accent': 'var(--accent)', '--slider-progress': `${100 * (value - param.min) / (param.max - param.min)}%` } as CSSProperties}
        value={value} aria-label={param.label} aria-valuetext={shown}
        onChange={event => onChangeValue(param.key, event.currentTarget.valueAsNumber)}/>
      <button type="button" aria-label="Regler auf Anfangswert zurücksetzen" title="Anfangswert"
        disabled={value === starting[param.key]} onClick={() => onChangeValue(param.key, starting[param.key])}>
        <RotateCcw size={16}/>
      </button>
    </div>}
  </>;
}

type Glossary = (symbolButton: (symbol: string) => ReactNode) => ReactNode;

function Proof({ id, step, onStep, explorer }: Pick<KnowledgeProps, 'id' | 'step' | 'onStep'> & { explorer: (glossary?: Glossary) => ReactNode }) {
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
  const { steps: baseSteps, keyEquation, principle, symbols } = detail;
  const example = examples[id];
  const steps = [...baseSteps, example.bridge];
  const last = step === steps.length - 1;
  return (
    <section className="proof">
      <h3>{principle}</h3>
      <div className="lesson-formula"><MathFormula formula={keyEquation} model={id}/><RoleLegend id={id}/></div>
      {explorer(show => <details className="symbol-key">
        <summary>Größen und Symbole <ChevronDown size={16}/></summary>
        <dl>{symbols.map(({sym, meaning}, i) => <div key={i}><dt>{proofSymbols[id]?.includes(sym) ? show(sym) : sym}</dt><dd>{meaning}</dd></div>)}</dl>
      </details>)}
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
      <section className="depth-task">
        <small>Zum Weiterdenken</small>
        <p>{example.problem}</p>
        <details className="symbol-key">
          <summary>Lösung vergleichen <ChevronDown size={16}/></summary>
          <p>{example.solution}</p>
        </details>
      </section>
    </section>
  );
}

export default function Knowledge({ scene, viewport, analysisLinks, onTangent, onIntegral, id, tab, values, starting, onCompare, onChangeValue, formula, labOpen, onWalk, onExperiment, onTab, step, onStep }: KnowledgeProps) {
  const { goal, prior, limit } = learningGoals[id];
  const [answer, cue] = LESSONS[id];
  const pattern = PATTERN_MAP[id];
  const trial = EXPERIMENTS[id];
  const param = pattern.params.find(p => p.key === trial.key)!;
  const reading = observation(id, values);
  const custom = id === 'linear2d' || id === 'exponential2d' || id === 'parabola2d' || id === 'plotter2d';
  const value = values[param.key];

  const example = examples[id];
  const baseline = experimentStart(id);
  const matches = (state: Record<string, number>) =>
    matchesExperiment(id, values, state) && Math.abs(value - state[param.key]) < 1e-6;
  const unit = param.unit ?? '';
  const walk = onWalk && (
    <button type="button" className="walk-start" onClick={onWalk}>
      <Footprints size={16} aria-hidden="true"/>
      {id === 'fibonacci' ? 'Samen für Samen erklären' : 'Schritt für Schritt am Modell'}
    </button>
  );
  const context = (
    <details className="symbol-key">
      <summary>Vorwissen und Modellgrenzen <ChevronDown size={16}/></summary>
      <p>Hilfreich für die Rechnung · {prior}</p>
      <p>{limit}</p>
    </details>
  );
  if (tab === 'intro') return (
    <section className="lesson-intro">
      <h3>{MODEL_CATALOG[id].question}</h3>
      <p>{goal}</p>
      {custom && <p>{example.explore}</p>}
      {custom && onExperiment && <button className="learn-next" type="button" onClick={onExperiment}>
        <FlaskConical size={17}/>{labOpen ? 'Zum laufenden Experiment' : id === 'plotter2d' ? 'Sekante an sin(x) ausprobieren' : 'Grundform ausprobieren'}
      </button>}
      {onCompare && !custom && !labOpen && (
        <div className="depth-task">
          <small>Vergleiche · {param.label}</small>
          <p className="learn-hint">A und B nutzen die Versuchsbedingungen. Der Rückpfeil stellt deine Einstellungen vom Öffnen wieder her.</p>
          <p>{trial.question}</p>
          {id === 'bloch' && matchesExperiment(id, values, baseline) &&
            <output aria-live="polite">Messung entlang z · P(0) = 50 % bei θ = 90°</output>}
          <div className="depth-compare">
            {[baseline[param.key], trial.target].map((n, i) => (
              <button type="button" key={i} aria-pressed={matches({ ...baseline, [param.key]: n })}
                onClick={() => onCompare({ ...baseline, [param.key]: n })}>
                {i ? 'B' : 'A'} · {numberText(n)}{unit}
              </button>
            ))}
            <button type="button" title="Eigene Einstellungen wiederherstellen" aria-label="Eigene Einstellungen wiederherstellen"
              disabled={matches(starting)} onClick={() => onCompare(starting)}>
              <RotateCcw size={16}/>
            </button>
          </div>
        </div>
      )}
      {walk}
      <details className="symbol-key">
        <summary>Was steckt dahinter? <ChevronDown size={16}/></summary>
        {!custom && <p>{example.explore}</p>}
        <p>{answer}</p>
      </details>
      {context}
      <div className="lesson-examples"><small>Beispiele</small><p>{pattern.natureExamples}</p></div>
      <button className="learn-next" type="button" onClick={() => onTab('observe')}>
        Den Zusammenhang verstehen <ArrowRight size={16}/>
      </button>
    </section>
  );
  const explorer = (glossary?: Glossary) => <>
    {analysisLinks && <div className="analysis-terms" role="group" aria-label="Im Graphen einblenden">
      <button type="button" aria-pressed={analysisLinks.tangent} onClick={onTangent}>Tangente</button>
      <button type="button" aria-pressed={analysisLinks.integral} onClick={onIntegral}>Integral</button>
    </div>}
    <FormulaExplorer id={id} scene={scene} viewport={viewport} analysisLinks={analysisLinks}
      glossary={glossary} values={values} controls={({symbol}) => {
      const key = formulaControl(id, symbol, values);
      const control = pattern.params.find(p => p.key === key);
      const calculation = substitution(id, symbol, values);
      return <>
        {calculation && <p className="term-result">{calculation}</p>}
        {control && onChangeValue && !labOpen && <div className="lesson-reading"><small>Am Modell verändern</small><ParameterSlider param={control}
          values={values} starting={starting} onChangeValue={onChangeValue}/></div>}
      </>;
    }}/>
  </>;
  if (tab === 'math') return (
    <>
      {context}
      <Proof id={id} step={step} onStep={onStep} explorer={explorer}/>
      <details className="symbol-key">
        <summary>Aktuelle Modellformel <ChevronDown size={16}/></summary>
        <div className="lesson-formula"><MathFormula formula={formula} model={id}/></div>
        {custom && <p>Die Herleitung gilt für die Grundform. Ein eigener Ausdruck kann davon abweichen.</p>}
      </details>
    </>
  );
  return (
    <section className="lesson-observe">
      <h3>{MODEL_CATALOG[id].question}</h3>
      <p>{answer}</p>
      <p>{example.explain}</p>
      {context}
      <details className="symbol-key">
        <summary>Am Modell prüfen <ChevronDown size={16}/></summary>
        <p>{cue}</p>
      </details>
      <div className="lesson-formula"><MathFormula formula={formula} model={id}/></div>
      {explorer()}
      {custom && <p className="learn-hint">Die Erklärung bezieht sich auf die Grundform. Ein eigener Ausdruck kann davon abweichen.</p>}
      <div className="lesson-reading">
        <small>{id === 'plotter2d' ? 'Versuch mit sin(x)' : custom ? 'Regler der Grundform' : 'Aktueller Reglerwert'}</small>
        <ParameterSlider param={param} values={values} starting={starting} onChangeValue={custom ? undefined : onChangeValue}/>
        {reading && !custom && <p>{reading}</p>}
      </div>
      <small>Prüfe deine Vermutung</small>
      <p>{trial.question}</p>
      <details className="symbol-key">
        <summary>Begründung einblenden <ChevronDown size={16}/></summary>
        <p>{trial.answer} · {trial.why}</p>
      </details>
      {walk}
      {onExperiment && <button className="learn-next" type="button" onClick={onExperiment}>
        <FlaskConical size={17}/>{labOpen ? 'Zum laufenden Experiment' : 'Experiment starten'}<ArrowRight size={16}/>
      </button>}
      {reading && onExperiment && <p className="learn-hint">Im Experiment kannst du die berechneten Werte sammeln und als CSV speichern.</p>}
      <button type="button" className="learn-link" onClick={() => onTab('math')}>Mit der Herleitung vertiefen <ArrowRight size={15}/></button>
    </section>
  );
}
