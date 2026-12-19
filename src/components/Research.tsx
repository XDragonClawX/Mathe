import { Gauge, AttemptPlot, useGuide, type Guide } from './LabCoach';
import { directionHint, targetFor, trend } from '../patterns/labCoach';
import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight, Check, RotateCcw } from 'lucide-react';
import { PATTERN_MAP, type PatternId, type ParamDef } from '../patterns/types';
import { EXPERIMENTS } from '../patterns/experiments';
import { LESSONS } from '../patterns/lessons';
import { numberText, observation } from '../patterns/discovery';
import { feedback, matches, missions, researchParam, type Values } from '../patterns/research';
import { loadResearch, saveResearch } from '../utils/learningProgress';
import type { SeriesBook } from '../patterns/series';
import { Series } from './Series';

interface Props {
  guide:Guide;
  id: PatternId;
  values: Values;
  formula?: string;
  standard: boolean;
  onApply: (changes: Values, formula?:string) => void;
}

function Control({param, values, onApply, hide = false}: Pick<Props,'values'|'onApply'> & {param:ParamDef; hide?:boolean}) {
  const {min,max,step,label,key,unit} = param;
  const value = values[key];
  const move = (n:number) => onApply({[key]:Number(Math.min(max,Math.max(min,n)).toFixed(8))});
  return <div className="lab-control">
    <label htmlFor="research-slider">{label}<output>{hide ? 'Vorlage' : numberText(value)+(unit ?? '')}</output></label>
    {!hide && <div className="research-adjust">
      <button type="button" disabled={value<=min} aria-label="Einen Schritt kleiner" onClick={()=>move(value-step)}>−</button>
      <input id="research-slider" type="range" className="phi-slider" min={min} max={max} step={step} value={value}
        style={{'--slider-accent':'var(--accent)','--slider-progress':100*(value-min)/(max-min)+'%'} as CSSProperties}
        onChange={e=>move(e.target.valueAsNumber)}/>
      <button type="button" disabled={value>=max} aria-label="Einen Schritt größer" onClick={()=>move(value+step)}>+</button>
    </div>}
  </div>;
}

export interface Snapshot {values:Values; formula?:string; reading?:string}
export function Compare({guide,id,values,formula,standard,onApply,book,slots,setSlots,note,onNote}: Props & {
  book:SeriesBook; slots:Snapshot[]; setSlots:(s:Snapshot[])=>void; note:string; onNote:(s:string)=>void
}) {
  const [key,setKey]=useState<string>(EXPERIMENTS[id].key);
  const param=researchParam(id,key);
  useGuide(guide,id,key);
  const reading=standard ? observation(id,values) : undefined;
  const params=PATTERN_MAP[id].params;
  const [a,b]=slots;
  const changed=a && b ? params.filter(p=>a.values[p.key]!==b.values[p.key]) : [];
  return <>
    <p>{LESSONS[id][1]}</p>
    <select aria-label="Versuchsgröße" value={key} onChange={e=>setKey(e.target.value)}>
      {params.map(p=><option key={p.key} value={p.key}>{p.label}</option>)}
    </select>
    <Control {...{values,param,onApply}}/>
    {a && <Gauge param={param} value={values[key]} marks={slots.map((s,i)=>({name:i?'B':'A',value:s.values[key]}))}/>}
    {reading && <p className="lab-reading">{reading}</p>}
    <div className="research-pair">
      {['A','B'].map((name,i)=>{
        const snap=slots[i];
        return <div key={name}>
          <button type="button" disabled={i===1&&!a} onClick={()=>{
            const next=slots.slice();
            next[i]={values:{...values},formula,reading};
            setSlots(next);
          }}>{name} {snap?'ersetzen':'festhalten'}</button>
          {snap && <button type="button" onClick={()=>onApply(snap.values,snap.formula)}>
            {name} zeigen · {numberText(snap.values[key])}{param.unit}
          </button>}
          {snap?.reading && <p>{snap.reading}</p>}
          {snap?.formula && <p>f(x) = {snap.formula}</p>}
        </div>;
      })}
    </div>
    {!b ? <p>Halte A fest, verändere eine Größe und speichere B. Beide Zustände bleiben bis zum Schließen des Labors verfügbar.</p> :
      <div className="research-diff" aria-live="polite">
        <small>Von A nach B</small>
        {changed.map(p=><p key={p.key}>{p.label} · {numberText(a.values[p.key])} → {numberText(b.values[p.key])}{p.unit} ({b.values[p.key]>a.values[p.key]?'+':''}{numberText(b.values[p.key]-a.values[p.key])}{p.unit})</p>)}
        {a.formula!==b.formula && <p>Die Formel hat sich geändert.</p>}
        {!changed.length && a.formula===b.formula && <p>Beide Zustände sind gleich. Ändere einen Wert und ersetze B.</p>}
        {changed.length>1 && <p>Mehrere Größen haben sich verändert. Halte alle bis auf eine fest, um ihren Einfluss zu prüfen.</p>}
      </div>}
    <label htmlFor="lab-note">Meine Beobachtung</label>
    <textarea id="lab-note" rows={3} value={note} onChange={e=>onNote(e.target.value)}
      onKeyDown={e=>e.stopPropagation()} placeholder="Was verändert sich, was bleibt gleich?"/>
    <p>Diese Notiz findest du auch in der Modellerklärung.</p>
    {reading && <Series {...{id,book,param,values}}/>}
  </>;
}

export function Challenges({guide,id,values,formula,standard,onApply,onExplain}:Props & {onExplain:()=>void}) {
  const tasks=missions[id] ?? [];
  const [done,setDone]=useState(loadResearch);
  const [index,setIndex]=useState<number | null>(null);
  const [level,setLevel]=useState(0);
  const [attempts,setAttempts]=useState<number[]>([]);
  const [preview,setPreview]=useState(false);
  const [reference,setReference]=useState<Values>({});
  const [result,setResult]=useState('');
  const [success,setSuccess]=useState(false);
  const [failedSave,setFailedSave]=useState(false);
  const mission=index===null?undefined:tasks[index];
  const param=researchParam(id,mission?.key);
  const {key,defaultValue,step}=param;
  const target=EXPERIMENTS[id].target;
  useGuide(guide,id,index!==null && !preview && !success ? key : '');
  const goal = useMemo(()=>targetFor(param,mission,target),[param,mission,target]);
  const current = values[key];
  const baseline = mission?.start ?? reference;
  const inconsistent = !standard || (id==='plotter2d' && formula!=='sin(x)') ||
    Object.keys(baseline).some(k=>k!==key && values[k]!==baseline[k]);
  const taskKey=(i:number)=>id+'/'+(tasks[i]?.slug ?? 'rebuild');
  const list=[...tasks.map(m=>[m.type,m.title]),['Nachbauen','Erkennst du das Muster wieder?']];
  function start(i:number) {
    setIndex(i);
    setLevel(0);
    setAttempts([]);
    setResult('');
    setSuccess(false);
    setPreview(!tasks[i]);
    if (!tasks[i]) setReference({...values, [EXPERIMENTS[id].key]:target});
    onApply(tasks[i]?.start ?? {[EXPERIMENTS[id].key]:target}, id==='plotter2d' ? 'sin(x)' : undefined);
  }
  if(index===null) return <>
    <p>{list.filter((_,i)=>done.has(taskKey(i))).length} von {list.length} Zusatzaufgaben gelöst · unabhängig vom Lernpfad</p>
    {list.map(([type,title],i)=><button type="button" key={type} className="research-task" onClick={()=>start(i)}>
      <span><small>{type}</small>{title}</span>
      {done.has(taskKey(i))?<Check aria-label="Gelöst" size={17}/>:<ArrowRight size={17}/>}
    </button>)}
  </>;

  function check() {
    if(index===null) return;
    if(inconsistent) return;
    const ok=mission ? matches(mission,values) : Math.abs(values[key]-target)<step/2;
    const message=mission?feedback(mission,values):ok
      ? 'Die Vorlage hatte den Wert '+numberText(target)+(param.unit ?? '')+'. '+EXPERIMENTS[id].why
      : values[key]<target?'Dein Wert ist noch zu klein.':'Dein Wert ist noch zu groß.';
    setResult(ok ? message : (mission ? message+' ' : '')+
      trend(current, attempts.at(-1), goal, step));
    setAttempts(prev=>[...prev.slice(-7),current]);
    setSuccess(ok);
    if(ok){
      const next=new Set([...loadResearch(), ...done, taskKey(index)]);
      setDone(next);
      setFailedSave(!saveResearch(next));
    }
  }
  return <>
    <button className="research-back" type="button" onClick={()=>setIndex(null)}>‹ Alle Aufgaben</button>
    <h3>{list[index][1]}</h3>
    <p>{mission?.prompt ?? (preview?'Präge dir die Vorlage ein. Danach verändert sich genau eine Einstellung.':'Rekonstruiere die Vorlage mit dem Regler. Prüfe deinen Versuch oder sieh dir die Vorlage noch einmal an.')}</p>
    {!success && <>
      <Control param={param} values={values} hide={preview} onApply={v=>{setResult('');onApply(v)}}/>
      {mission && !inconsistent && <p className="lab-reading">{mission.metric} · {numberText(mission.measure(values))}</p>}
      {inconsistent ? <p role="status">Die übrigen Einstellungen passen nicht mehr zur Aufgabe. Starte sie erneut, um weiterzumachen.</p> :
      preview ? <button className="lab-next" type="button" onClick={()=>{onApply({...reference,[key]:defaultValue},id==='plotter2d' ? 'sin(x)' : undefined);setPreview(false)}}>Jetzt nachbauen <ArrowRight size={16}/></button>
        : <button className="lab-next" type="button" onClick={check}>Versuch prüfen <Check size={16}/></button>}
    </>}
    {result && (success || (!inconsistent && current===attempts.at(-1))) && <div className="lab-result" role="status">{success && <strong><Check size={16}/>Aufgabe gelöst</strong>}<p>{result}</p></div>}
    {failedSave && <p>Dein Ergebnis konnte nur für diese Sitzung gespeichert werden.</p>}
    {!success && !preview && !inconsistent && <div className="lab-coach">
      {!!attempts.length && <p>Letzter Versuch · {numberText(attempts.at(-1)!)}{param.unit}</p>}
      {level>=1 && <p>{mission?.hint ?? LESSONS[id][1]}</p>}
      {level>=2 && <>
        <AttemptPlot task={mission} param={param} attempts={attempts} value={current} target={goal}/>
        <p>{directionHint(current,goal,param)}</p>
      </>}
      {level===3 && <div className="research-diff">
        <strong>{param.label} = {numberText(goal)}{param.unit}</strong>
        <p>{mission?.why ?? EXPERIMENTS[id].why}</p>
      </div>}
      <div className="coach-buttons">
        {level<3 && <button type="button" className="lab-explain" onClick={()=>setLevel(level+1)}>
          {['Denkanstoß','Ziel grafisch zeigen','Lösungsweg anzeigen'][level]}
        </button>}
        {level>0 && <button type="button" onClick={()=>setLevel(0)}>Ausblenden</button>}
      </div>
    </div>}
    {success && <button type="button" className="lab-explain" onClick={onExplain}>Schritt für Schritt verstehen <ArrowRight size={16}/></button>}
    <button type="button" className="lab-explain" onClick={()=>start(index)}>
      {mission?'Aufgabe neu starten':'Vorlage zeigen'} <RotateCcw size={14}/>
    </button>
  </>;
}
