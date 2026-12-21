import { useMemo, useState } from 'react';
import { analyse, expression, num, primitive } from '../utils/curveStudy';
import './curveStudy.css';
import { MathFormula } from './MathFormula';

type Props = {
  formula: string;
  radius: number;
  onTangent: () => void;
  onToggleAnimateTangent: () => void;
  onChangeTangentSpeed: (next: number) => void;
  onIntegral: () => void;
  tangent: boolean;
  animateTangent: boolean;
  tangentSpeed: number;
  integral: boolean;
};
const colors = ['var(--accent)', '#89dafa', '#efa4cf'];

export default function CurveStudy({
  formula,
  radius,
  onTangent,
  onToggleAnimateTangent,
  onChangeTangentSpeed,
  onIntegral,
  tangent,
  animateTangent,
  tangentSpeed,
  integral,
}: Props) {
  const [range, setRange] = useState(radius);
  const [probe, setProbe] = useState(0);
  const [layer, setLayer] = useState(0);
  const data = useMemo(() => analyse(formula, range), [formula,range]);
  const x = Math.max(-range, Math.min(range, probe));
  const chart = useMemo(() => {
    if ('error' in data) return;
    const series = [data.f,data.d,data.dd][layer];
    const samples = data.grid.map(series);
    const sizes = samples.filter(Number.isFinite).map(Math.abs).sort((a,b)=>a-b);
    const max = Math.max(.001, sizes[Math.floor(sizes.length*.96)] || 1);
    const sy = (v:number) => 76 - v/max*60;
    let drawing=false, path='';
    samples.forEach((v,i) => {
      if (!Number.isFinite(v) || Math.abs(v)>max*2) { drawing=false; return; }
      path += (drawing?'L':'M') + (i*.8).toFixed(1)+' '+sy(v).toFixed(2);
      drawing=true;
    });
    return {path,sy,series};
  }, [data,layer]);
  if ('error' in data || !chart) return <p role="alert">Prüfe die Eingabe im Formelfeld. {data.error}</p>;
  const {f,d,dd,p,dp,ddp,points,zeros,rising,bending}=data;
  const sx=(t:number)=>160+160*t/range;
  const even=p?.every((v,i)=>i%2===0 || v===0);
  const odd=p?.every((v,i)=>i%2===1 || v===0);
  const lead=p?.[p.length-1] ?? 0;
  const limit=(v:number)=>v>0?'+∞':'−∞';
  const point=(t:number,label:string)=><button type="button" key={label+t} onClick={()=>{setProbe(t);setLayer(0)}}>
    {label} ({num(t)} | {num(f(t))})</button>;
  return <section className="curve-study">
    <h3>Kurvendiskussion</h3>
    <div className="lesson-formula"><MathFormula formula={formula}/></div>
    <div className="curve-switch" role="group" aria-label="Graph auswählen">
      {['f(x)','f′(x)','f″(x)'].map((name,i)=><button type="button" key={i} style={{color:colors[i]}}
        aria-pressed={layer===i} onClick={()=>setLayer(i)}>{name}</button>)}
    </div>
    <svg viewBox="0 0 320 152" role="img" aria-label={['Funktionsgraph','Erste Ableitung','Zweite Ableitung'][layer]}>
      <path d="M0 76H320 M160 0V152" stroke="#ffffff45"/>
      <path d={chart.path} fill="none" stroke={colors[layer]} strokeWidth="2"/>
      {!layer && zeros.slice(0,20).map(z=><circle key={z} cx={sx(z)} cy="76" r="3" fill="#fff"/>)}
      {!layer && points.slice(0,20).map(pt=><circle key={pt.label+pt.x} cx={sx(pt.x)} cy={chart.sy(pt.y)} r="3.5"
        fill={pt.label==='Wendepunkt'?colors[2]:colors[1]}/>)}
      <path d={'M'+sx(x)+' 0V152'} stroke="#ffffff88" strokeDasharray="3 3"/>
      {Number.isFinite(chart.series(x)) && <circle cx={sx(x)} cy={chart.sy(chart.series(x))} r="5" stroke="white" fill={colors[layer]}/>}
    </svg>
    <label>Prüfstelle x = {num(x)}
      <input type="range" min={-range} max={range} step="any" value={x} onChange={e=>setProbe(+e.target.value)}/>
    </label>
    <output>{['f','f′','f″'].map((s,i)=><span key={s} style={{color:colors[i]}}>{s} ≈ {num([f,d,dd][i](x))}</span>)}</output>
    <label>Intervall [−{num(range)} | {num(range)}]
      <input type="range" min="1" max="16" step=".5" value={range} onChange={e=>setRange(+e.target.value)}/>
    </label>
    <p>Der Ausschnitt gilt für diese Analyse. Die Höhe passt sich je Graph an. Werte sind gerundet.</p>
    {!p && <p className="curve-warning">Numerische Suche mit 401 Stützstellen. Lücken, Knicke und eng benachbarte Punkte können fehlen oder zu falschen Treffern führen. Prüfe die Kandidaten am Graphen.</p>}
    <details open>
      <summary>1 · Definitionsbereich und Symmetrie</summary>
      {p ? <p>{p.length===1 && p[0]===0 ? 'Nullfunktion' : 'Polynom vom Grad '+(p.length-1)}. Jeder reelle x-Wert ist erlaubt. {even?'Nur gerade Potenzen, also f(−x) = f(x). Der Graph ist zur y-Achse symmetrisch.':odd?'Nur ungerade Potenzen, also f(−x) = −f(x). Der Graph ist zum Ursprung punktsymmetrisch.':'Gemischte Potenzen. Keine Symmetrie zur y-Achse oder zum Ursprung.'}</p>
      : <p>Prüfe vor der Rechnung den Definitionsbereich. Nenner dürfen nicht null werden, Logarithmen brauchen positive Argumente. Vergleiche f(−x) mit f(x) und −f(x), um die Symmetrie zu prüfen.</p>}
      {p && p.length>1 && <p>Für große |x| dominiert {expression(p.map((c,i)=>i===p.length-1?c:0))}. Links nähert sich f(x) dem Grenzwert {limit(lead*(-1)**(p.length-1))}, rechts {limit(lead)}.</p>}
    </details>
    <details open>
      <summary>2 · Achsenschnittpunkte</summary>
      <p>Setze x = 0 für die y-Achse und löse f(x) = 0 für die x-Achse. Tippe auf einen Punkt, um ihn oben zu prüfen.</p>
      <div className="curve-points">{Number.isFinite(f(0))?point(0,'Y'):'f(0) ist nicht definiert.'}
        {p?.length === 1 && !p[0]?'Alle x sind Nullstellen.':zeros.length?zeros.slice(0,20).map(z=>point(z,'N')):'Keine Nullstelle gefunden.'}</div>
      <p>Bei einem Vorzeichenwechsel einer stetigen Funktion halbieren wir das Intervall wiederholt. Bei Polynomen prüfen wir auch stationäre Stellen, denn dort kann die Kurve die Achse berühren.</p>
    </details>
    <details open>
      <summary>3 · Steigung und Extrempunkte</summary>
      {dp && <div className="lesson-formula">f′(x) = {expression(dp)}</div>}
      <p>{dp?'Die Potenzregel macht aus a·xⁿ den Term n·a·xⁿ⁻¹. Konstanten fallen weg.':'Die Sekantensteigung zwischen x−h und x+h nähert sich für kleine h der Ableitung, sofern diese existiert.'} Bei f′ = 0 prüfst du den Vorzeichenwechsel. Von + zu − entsteht ein Hochpunkt, umgekehrt ein Tiefpunkt.</p>
      <div className="curve-points">{points.filter(pt=>pt.label!=='Wendepunkt').slice(0,20).map(pt=>point(pt.x,pt.label))}</div>
      {rising.map(text=><p key={text}>{text}</p>)}
      <div className="curve-points">
        <button type="button" aria-pressed={tangent} onClick={onTangent}>
          Tangente und Ableitung {tangent ? 'ausblenden' : 'zeigen'}
        </button>
        {tangent && (
          <button type="button" aria-pressed={animateTangent} onClick={onToggleAnimateTangent}>
            Steigungsdreieck {animateTangent ? 'anhalten' : 'wandern lassen'}
          </button>
        )}
      </div>
      {tangent && animateTangent && (
        <label>
          Geschwindigkeit {num(tangentSpeed)}×
          <input
            type="range"
            min={0.2}
            max={3.0}
            step={0.1}
            value={tangentSpeed}
            onChange={(e) => onChangeTangentSpeed(+e.target.value)}
          />
        </label>
      )}
    </details>
    <details open>
      <summary>4 · Krümmung und Wendepunkte</summary>
      {ddp && <div className="lesson-formula">f″(x) = {expression(ddp)}</div>}
      <p>Leite f′ noch einmal ab. Wo f″ positiv ist, nimmt die Steigung zu. Wo f″ negativ ist, nimmt sie ab. Erst der Wechsel der Krümmung bestätigt einen Wendepunkt. Bei x⁴ ist f″(0) = 0 ohne Wechsel.</p>
      <div className="curve-points">{points.filter(pt=>pt.label==='Wendepunkt').slice(0,20).map(pt=>point(pt.x,pt.label))}</div>
      {bending.map(text=><p key={text}>{text}</p>)}
    </details>
    <details>
      <summary>5 · Integral und Flächenbilanz</summary>
      {p && <div className="lesson-formula">F(x) = {primitive(p)} + C</div>}
      <p>Viele schmale Streifen mit Höhe f(x) und Breite Δx ergeben näherungsweise die Bilanz. Für stetiges f und eine Stammfunktion F mit F′ = f ist der Grenzwert F(b) − F(a). Für die geometrische Fläche integrierst du |f| von der kleineren zur größeren Grenze.</p>
      <button type="button" aria-pressed={integral} onClick={onIntegral}>Integral {integral?'ausblenden':'zeigen'}</button>
    </details>
    <p>Schließe die Erklärung, um am Modell die Punkte zu ziehen. Öffne die Hinweise für die Rechnung mit deinen Werten.</p>
  </section>;
}
