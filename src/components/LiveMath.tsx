import { Pause, Play, X } from 'lucide-react';
import { memo, useEffect, useRef, useState, type RefObject } from 'react';
import type { LiveFrame } from '../engine/liveStrands';
import type { MathSceneController } from '../engine/MathSceneController';
import { LIVE_MODELS } from '../patterns/liveMath';
import type { PatternId } from '../patterns/types';
import { MathFormula } from './MathFormula';
import './liveMath.css';

interface Props {
  controller: RefObject<MathSceneController | null>;
  id: PatternId;
  values: Record<string, number>;
  /** Fäden bleiben, Tafel und Fadenkreuz weichen einem offenen Menü */
  hidden: boolean;
  onClose: () => void;
}

const TEXT_MS = 90;
const show = (n: number, digits = 2) =>
  `${n < 0 && Number(n.toFixed(digits)) !== 0 ? '−' : ''}${Math.abs(n).toFixed(digits).replace('.', ',')}`;

/** Formel mit laufenden Werten, Fadenkreuz am Punkt und Regler zum Selberziehen. */
export const LiveMath = memo(function LiveMath({ controller, id, values, hidden, onClose }: Props) {
  const model = LIVE_MODELS[id]!;
  const formulas = model.formulas(values);
  const columns = ['t', ...(model.columns ?? ['x', 'y', 'z'])];
  const width = columns.length;
  const [held, setHeld] = useState(false);
  const cross = useRef<HTMLDivElement>(null);
  const tag = useRef<HTMLSpanElement>(null);
  const slider = useRef<HTMLInputElement>(null);
  const input = useRef<HTMLOutputElement>(null);
  const results = useRef<(HTMLOutputElement | null)[]>([]);
  const cells = useRef<(HTMLTableCellElement | null)[]>([]);

  useEffect(() => {
    let lastText = 0;
    let lastHeld: boolean | undefined;
    // Läuft in jedem Bild, deshalb direkt ins Dokument statt über React.
    const draw = (frame: LiveFrame) => {
      const mark = cross.current;
      if (mark) {
        mark.style.transform = `translate(${frame.screen.x.toFixed(1)}px, ${frame.screen.y.toFixed(1)}px)`;
        mark.style.opacity = frame.screen.visible ? '1' : '0';
      }
      if (frame.held !== lastHeld) { lastHeld = frame.held; setHeld(frame.held); }
      const now = performance.now();
      if (!frame.held && now - lastText < TEXT_MS) return;
      lastText = now;
      if (slider.current && !frame.held) slider.current.value = String(frame.u);
      if (slider.current) slider.current.setAttribute('aria-valuetext', show(frame.t));
      if (input.current) input.current.textContent = show(frame.t);
      frame.rows.forEach((value, i) => {
        const cell = results.current[i];
        if (cell) cell.textContent = show(value);
      });
      if (tag.current) tag.current.textContent = `t = ${show(frame.t)}`;
      frame.table.forEach((row, r) => [row.t, ...row.point].forEach((value, c) => {
        const cell = cells.current[r * width + c];
        if (cell) cell.textContent = show(value);
      }));
    };
    const scene = controller.current;
    scene?.setLive(draw, () => onClose());
    return () => scene?.setLive(null);
  }, [controller, width, onClose]);

  const hold = (at: number) => controller.current?.holdLive(at);

  return (
    <div className="live" hidden={hidden}>
      <div className="live-cross" ref={cross} aria-hidden="true"><i /><span ref={tag} /></div>
      <section className="live-panel" aria-label="Live-Rechnung">
        <header>
          <h2>Live-Rechnung</h2>
          <button type="button" onClick={onClose} aria-label="Live-Rechnung schließen"><X size={18} aria-hidden="true" /></button>
        </header>
        <div className="live-input">
          <label htmlFor="live-t">{model.inputLabel}</label>
          <output ref={input} htmlFor="live-t" aria-live="off" />
        </div>
        <div className="live-track">
          <button type="button" aria-label={held ? 'Punkt laufen lassen' : 'Punkt anhalten'}
            onClick={() => controller.current?.holdLive(held ? null : Number(slider.current?.value ?? 0))}>
            {held ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
          </button>
          <input id="live-t" ref={slider} type="range" min={0} max={1} step={0.0005} defaultValue={0}
            onInput={e => hold(Number(e.currentTarget.value))} />
        </div>
        <ul className="live-rows">
          {formulas.map((formula, i) => (
            <li key={i}>
              <MathFormula formula={formula} />
              <output ref={el => { results.current[i] = el; }} htmlFor="live-t" aria-live="off" />
            </li>
          ))}
        </ul>
        <p className="live-guide">{model.guideLabel}</p>
        <details>
          <summary>Punkte auf dem Weg</summary>
          <table>
            <thead><tr>{columns.map(name => <th key={name} scope="col">{name}</th>)}</tr></thead>
            <tbody>
              {[0, 1, 2, 3, 4].map(r => (
                <tr key={r} className={r === 2 ? 'is-now' : undefined}>
                  {columns.map((name, c) => (
                    <td key={name} ref={el => { cells.current[r * width + c] = el; }} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <p className="live-note">{model.note}</p>
      </section>
    </div>
  );
});
