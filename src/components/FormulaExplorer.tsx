import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Vector3 } from 'three';
import { formulaLinks, type Term } from '../patterns/formulaLinks';
import type { PatternId } from '../patterns/types';
import { roleOfSymbol } from '../patterns/formulaRoles';
import type { LessonScene } from './LessonMarkers';
import './formulaExplorer.css';

type Props = LessonScene & {
  id: PatternId;
  values: Record<string,number>;
  children?: ReactNode;
  onExplore?: () => void;
  controls?: (term: Term) => ReactNode;
  glossary?: (symbolButton: (symbol: string) => ReactNode) => ReactNode;
};

function Projection({scene,viewport,term}: LessonScene & {term:Term}) {
  const ref = useRef<SVGSVGElement>(null);
  useLayoutEffect(()=>{
    const svg=ref.current;
    if (!scene || !svg || !viewport) return;
    const paths=svg.querySelectorAll('path');
    const badge=svg.querySelector('g')!;
    const label=svg.querySelector('text')!;
    const leader=svg.querySelector('line')!;
    const w=label.getComputedTextLength()+24;
    svg.querySelector('rect')!.setAttribute('width',String(w));
    const pos=new Vector3();
    let width=viewport.clientWidth, height=viewport.clientHeight;
    const observer=new ResizeObserver(()=>{
      width=viewport.clientWidth; height=viewport.clientHeight;
      scene.requestRender();
    });
    observer.observe(viewport);
    // Project with the same matrices as the renderer. No second animation loop.
    const stop=scene.trackLesson((model,camera)=>{
      let fill='', stroke='', x=0, y=0, visible=false;
      for (const trace of term.traces(model)) {
        let path='';
        for (const p of trace.points) {
          pos.copy(p).applyMatrix4(model.group.matrixWorld).project(camera);
          if (!(Math.abs(pos.z)<=1)) {path='';break;}
          const u=Math.round((1+pos.x)*width*5)/10;
          const v=Math.round((1-pos.y)*height*5)/10;
          path+=(path?'L':'M')+u+' '+v;
          if (!visible && u>=0 && u<=width && v>=0 && v<=height) {
            visible=true; x=u; y=v;
          }
          if (trace.points.length===1) path+='m-11 0a11 11 0 1 0 22 0a11 11 0 1 0 -22 0';
        }
        if (!path) continue;
        if(trace.closed) path+='Z';
        if(trace.fill) fill+=path;
        else stroke+=path;
      }
      if(paths[0].getAttribute('d')!==fill) paths[0].setAttribute('d',fill);
      if(paths[1].getAttribute('d')!==stroke) paths[1].setAttribute('d',stroke);
      badge.style.display=visible?'':'none';
      if(visible) {
        const dx=Math.min(width-w-5,Math.max(5,x+23));
        const dy=Math.max(5,Math.min(height-35, height*0.71, y<55?y+20:y-46));
        badge.setAttribute('transform','translate('+dx+' '+dy+')');
        leader.setAttribute('x1',String(x-dx));
        leader.setAttribute('y1',String(y-dy));
      }
    });
    return ()=>{stop();observer.disconnect();};
  },[scene,viewport,term]);
  if(!viewport || !scene) return null;
  return createPortal(<svg ref={ref} className="formula-projection" aria-hidden="true">
    <path fill="currentColor" fillOpacity=".31" strokeWidth="1.5"/>
    <path fill="none" strokeWidth="3.5"/>
    <g><line x2="10" y2="15" strokeWidth="1.5"/><rect height="30" rx="8" fill="#081820"/>
    <text x="12" y="20" stroke="none" fill="currentColor">{term.symbol} · {term.name}</text></g>
  </svg>,viewport);
}

export default function FormulaExplorer({id,values,viewport,scene,children,onExplore,analysisLinks,controls,glossary}:Props) {
  const equation=useMemo(()=>formulaLinks(id,values,analysisLinks),[id,values,analysisLinks]);
  const box=useRef<HTMLDivElement>(null);
  const [picked,setPicked]=useState<string>();
  const chosen=equation.find((t):t is Term=>typeof t!=='string' && t.name===picked);
  useLayoutEffect(()=>{
    if (picked && !chosen) setPicked(undefined);
    if (chosen) box.current?.scrollIntoView({block:'nearest',inline:'nearest'});
  },[picked,chosen?.name]);
  if(!equation.length || !scene || !viewport) return <>{children}{glossary?.(symbol=>symbol)}</>;
  return <>
    {glossary?.(symbol=>{
      const match = equation.find((t): t is Term => typeof t !== 'string' && t.symbol === symbol);
      if (!match) return symbol;
      return <button type="button" aria-label={symbol+' am Modell zeigen'} aria-pressed={match===chosen}
        onClick={()=>{
          setPicked(match.name);
          const index = equation.filter(t=>typeof t !== 'string').indexOf(match);
          const target = box.current?.querySelectorAll<HTMLButtonElement>('.equation-terms button')[index];
          target?.focus({preventScroll:true});
          target?.scrollIntoView({block:'nearest'});
        }}>{symbol}</button>;
    })}
    {chosen ? <Projection scene={scene} viewport={viewport} term={chosen}/> : children}
    <div ref={box} className="equation-link">
      <div className="equation-title">Am Modell zeigen</div>
      <div role="group" aria-label="Formelzeichen auswählen" className="equation-terms">
        {equation.map((t,i)=>typeof t==='string'?<span key={i} className={t==='Integral'?'equation-break':undefined}>{t}</span>:
          <button key={i} type="button" aria-pressed={t===chosen} title={t.name} data-role={roleOfSymbol(id, t.symbol)}
            aria-label={t.symbol+' · '+t.name} onClick={()=>{
              setPicked(t===chosen?undefined:t.name);
              onExplore?.();
            }}>{t.symbol}</button>)}
      </div>
      {chosen && <div className="equation-info">
        <div role="status"><strong>{chosen.name}</strong> {chosen.explanation}</div>
        {controls?.(chosen)}
        <button type="button" onClick={()=>setPicked(undefined)}>Auswahl aufheben</button>
      </div>}
    </div>
  </>;
}

