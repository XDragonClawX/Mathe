import { useEffect, useMemo } from 'react';
import { numberText } from '../patterns/discovery';
import type { ParamDef, PatternId } from '../patterns/types';
import type { Mission } from '../patterns/research';
import { handleFor } from '../patterns/labCoach';

export type Guide = (handle:string|null)=>void;
export function useGuide(guide:Guide,id:PatternId,key:string) {
  useEffect(()=>{
    if (!key) return;
    guide(handleFor(id,key));
    return ()=>guide(null);
  },[guide,id,key]);
}

type Mark = {name:string; value:number};
export function Gauge({param,value,marks}:{param:ParamDef; value:number; marks:Mark[]}) {
  const at=(v:number)=>Math.max(0,Math.min(100,100*(v-param.min)/(param.max-param.min)))+'%';
  return <div className="lab-gauge" role="img" aria-label={param.label+' · '+marks.map(m=>m.name+' '+numberText(m.value)).join(', ')+', aktuell '+numberText(value)}>
    <div>{marks.map((m,i)=><i key={m.name} style={{left:at(m.value),top:i?'8px':'-5px'}}/>)}
      <b style={{left:at(value)}}/></div>
    <footer>{marks.map(m=><span key={m.name}>{m.name} {numberText(m.value)}{param.unit}</span>)}</footer>
  </div>;
}

export function AttemptPlot({task,param,attempts,value,target}:{task?:Mission;param:ParamDef;attempts:number[];value:number;target:number}) {
  const {min,max,key,step}=param;
  const series=useMemo(()=>{
    const measure=(v:number)=>task?task.measure({...task.start,[key]:v}):v;
    const steps=Math.round((max-min)/step);
    const count=Math.max(1,Math.min(steps,100));
    const xs=Array.from({length:count+1},(_,i)=>min+Math.round(i*steps/count)*step);
    const ys=xs.map(measure);
    const low=Math.min(...ys,measure(target)), high=Math.max(...ys,measure(target));
    const x=(v:number)=>11+238*(v-min)/(max-min);
    const y=(v:number)=>task ? 83-70*(measure(v)-low)/(high-low||1) : 48;
    return {x,y,path:xs.map(v=>x(v)+','+y(v)).join(' ')};
  },[task,key,min,max,step,target]);
  const {x,y,path}=series;
  const current=numberText(value)+(param.unit??'');
  return <figure className="lab-plot">
    <figcaption>{task ? task.metric+' · '+numberText(task.measure({...task.start,[key]:value})) : param.label+' · '+current}</figcaption>
    <svg viewBox="0 0 260 100" role="img" aria-label={'Aktuell '+current+', Ziel bei '+numberText(target)+'. '+attempts.length+' letzte Versuche.'}>
      <path d="M11 13V84H249 M11 48H249" stroke="currentColor" opacity=".24" fill="none"/>
      {task && <polyline points={path} fill="none" stroke="var(--accent)" strokeWidth="1.7" opacity=".8"/>}
      <path d={'M'+x(target)+' 5V90 M5 '+y(target)+'H255'} stroke="#ffce80" strokeDasharray="4 3"/>
      {attempts.map((v,i)=><circle key={i} cx={x(v)} cy={y(v)} r="3" fill="#b5bdcc"/>)}
      <circle cx={x(target)} cy={y(target)} r="6" fill="none" stroke="#ffce80" strokeWidth="2"/>
      <circle cx={x(value)} cy={y(value)} r="4" fill="var(--accent)" stroke="white"/>
    </svg>
    <footer><span>{numberText(min)}</span><span>{param.label}</span><span>{numberText(max)}</span></footer>
    <p><span>◎ Ziel</span> · ● Aktuell · Grau = letzte Versuche</p>
  </figure>;
}
