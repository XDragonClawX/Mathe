import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX, ArrowLeft, ArrowRight, Check, Footprints, Pause, Play, RotateCcw, X } from 'lucide-react';
import { PATTERN_MAP, sanitizePatternValues } from '../patterns/types';
import { lessonCue, WALKS, type WalkId } from '../patterns/walkthroughs';
import { numberText, observation } from '../patterns/discovery';
import { formatExponentialFormula, formatLinearFormula, formatParabolaFormula } from '../utils/formulaParser';
import './walkthrough.css';
import FormulaExplorer from './FormulaExplorer';
import { LessonMarkers, type LessonScene } from './LessonMarkers';
import { MathFormula } from './MathFormula';

type Values = Record<string, number>;
interface Props extends LessonScene {
  id: WalkId;
  onPreview: (id: WalkId, values: Values, notes: number[]) => void;
  sound: boolean;
  ambient: boolean;
  toggleSound: () => void;
  onPlay: (playing: boolean) => void;
  onKeep: (values: Values) => void;
  onExit: () => void;
}

export default function Walkthrough({ id, scene, viewport, analysisLinks, sound, ambient, toggleSound, onPreview, onPlay, onKeep, onExit }: Props) {
  const pattern = PATTERN_MAP[id];
  const steps = WALKS[id];
  const [index, setIndex] = useState(0);
  const [automatic, setAutomatic] = useState(false);
  const [moving, setMoving] = useState(true);
  const panel = useRef<HTMLElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const last = index === steps.length - 1;
  const step = steps[index];
  const example = useMemo(() => sanitizePatternValues(id, step.values), [id, step]);
  const cue = useMemo(() => lessonCue(id, index, pattern.params,
    sanitizePatternValues(id, steps[index - 1]?.values), example), [id, index, pattern, steps, example]);
  const result = id === 'plotter2d'
    ? 'Sekantensteigung ≈ ' + (Math.sin(example.secantH) / example.secantH).toFixed(3).replace('.', ',')
    : observation(id, example);
  const formula = id === 'linear2d' ? 'f(x) = ' + formatLinearFormula(example.slope, example.intercept)
    : id === 'exponential2d' ? 'f(x) = ' + formatExponentialFormula(example.initial, example.rate)
    : id === 'parabola2d' ? 'f(x) = ' + formatParabolaFormula(example.a, example.h, example.k)
    : id === 'plotter2d' ? 'f(x) = sin(x)' : pattern.formatFormula(example);

  useLayoutEffect(() => {
    close.current?.focus({ preventScroll: true });
    const card = panel.current!;
    const container = card.parentElement!.parentElement!;
    const measure = () => container.style.setProperty('--walk-h', card.offsetHeight + 'px');
    measure();
    // The card height changes the canvas size. Write outside the observer cycle.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(card);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      container.style.removeProperty('--walk-h');
    };
  }, []);
  useLayoutEffect(() => {
    onPreview(id, example, cue.notes);
    if (panel.current) panel.current.scrollTop = 0;
  }, [id, example, cue, onPreview]);
  useEffect(() => { onPlay(moving); }, [moving, onPlay]);

  useEffect(() => {
    if (!automatic || last) return;
    const timer = window.setTimeout(() => {
      if (index + 2 === steps.length) setAutomatic(false);
      setIndex(index + 1);
    }, Math.max(9000, step.body.length * 75));
    const pause = () => { if (document.hidden) setAutomatic(false); };
    document.addEventListener('visibilitychange', pause);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', pause);
    };
  }, [automatic, last, step, steps, index]);

  function jump(next: number) {
    setAutomatic(false);
    setIndex(Math.max(0, Math.min(steps.length - 1, next)));
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        jump(index + (e.key === 'ArrowLeft' ? -1 : 1));
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [index, steps.length]);

  const previous = steps[index - 1]?.values;
  const changed = Object.entries(step.values).filter(([key, v]) => {
    if (id === 'piArea' && (example.mode === 1 ? key === 'unfold' || key === 'slices' : key === 'rate')) return false;
    return !previous || previous[key] !== v;
  });
  return <div className="walk-stage">
    <header>
      <Footprints size={22} aria-hidden="true"/>
      <h2>{pattern.shortLabel}</h2>
      <button className="walk-motion" type="button" aria-label={moving ? 'Modell anhalten' : 'Modell abspielen'}
        onClick={() => setMoving(v => !v)}>
        {moving ? <Pause size={15}/> : <Play size={15}/>}<span>{moving ? 'Modell anhalten' : 'Modell abspielen'}</span>
      </button>
      <button type="button" className="walk-exit" ref={close} onClick={onExit} title="Eigene Werte wiederherstellen (Esc)">
        <X size={17}/> Beenden
      </button>
    </header>
    <section ref={panel} className="walk-card" aria-label="Schritt für Schritt">
      <div className="walk-meta"><span>Schritt für Schritt</span>
        <button type="button" aria-label="Klang zur Erklärung" aria-pressed={sound}
          title={sound ? 'Klang ausschalten' : 'Klang einschalten'} onClick={toggleSound}>
          {sound ? <Volume2 size={17}/> : <VolumeX size={17}/>}
        </button><span>{index + 1} / {steps.length}</span></div>
      <div className="walk-track">
        {steps.map((s, i) => <button key={i} type="button" aria-label={'Schritt ' + (i + 1) + ' · ' + s.title}
          aria-current={i === index ? 'step' : undefined} data-done={i < index} onClick={() => jump(i)} />)}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <h3>{step.title}</h3>
        <p>{step.body}</p>
        <div className="walk-delta">
          {changed.map(([key, value]) => {
            const param = pattern.params.find(p => p.key === key);
            return <span key={key}>{param?.label ?? 'Harmonische ' + key.slice(1)}
              <b>{previous && <>{numberText(previous[key])} → </>}{numberText(value)}{param?.unit}</b></span>;
          })}
        </div>
      </div>
      {sound && ambient && moving && id !== 'fourier' && (
        <button type="button" className="walk-listen" onClick={() => onPreview(id, example, cue.notes)}>
          <RotateCcw size={14}/> Erneut hören · {cue.label}
        </button>
      )}
      {result && <output className="walk-result">{result}</output>}
      <MathFormula formula={formula} model={id} className="walk-formula"/>
      <FormulaExplorer key={index} analysisLinks={analysisLinks} scene={scene} viewport={viewport} id={id} values={example}
        onExplore={()=>setAutomatic(false)}>
        <LessonMarkers scene={scene} viewport={viewport} id={id} index={index} values={example}/>
      </FormulaExplorer>
      <div className="walk-actions">
        <button type="button" disabled={!index} aria-label="Vorheriger Schritt" onClick={() => jump(index - 1)}><ArrowLeft size={17}/></button>
        {last ? <button type="button" onClick={() => jump(0)}><RotateCcw size={15}/> Nochmal</button> :
          <button type="button" aria-pressed={automatic} onClick={() => setAutomatic(v => !v)}
            title="Schritte automatisch wechseln">{automatic ? <Pause size={15}/> : <Play size={15}/>}{automatic ? 'Pause' : 'Automatisch'}</button>}
        {last ? <button type="button" className="walk-keep" title="Alle Beispielwerte für das Modell verwenden" onClick={() => onKeep(example)}>Werte übernehmen <Check size={16}/></button> :
          <button type="button" className="walk-next" onClick={() => jump(index + 1)}>Weiter <ArrowRight size={17}/></button>}
      </div>
    </section>
  </div>;
}
