import type { ParamDef, PatternId } from './types';
import { numberText } from './discovery';
import type { Mission } from './research';

// Only highlight a handle when dragging it actually controls this parameter.
const handles: Partial<Record<PatternId,Record<string,string>>> = {
  fibonacci:{dome:'domeCenter'}, wave:{amplitude:'crest'}, fourier:{amplitude:'waveHead'},
  hyperboloid:{height:'topRing'}, kepler:{eccentricity:'periapsis'},
  linear2d:{slope:'front',intercept:'intercept'}, exponential2d:{rate:'front',initial:'intercept'},
  conformal:{circX:'circle',circY:'circle',triX:'triangle',triY:'triangle'},
  parabola2d:{a:'arm',h:'vertex',k:'vertex'}, euler2d:{phaseDeg:'phasor'},
};
export function handleFor(id:PatternId,key:string) {
  return handles[id]?.[key] ?? null;
}

export function targetFor(param:ParamDef, task:Mission|undefined, fallback:number) {
  if (!task) return fallback;
  const {min,max,step,key}=param;
  // Use exactly the legal slider positions, including for non-monotone objectives.
  for(let i=0;i<=Math.round((max-min)/step);i++) {
    const v=Number((min+i*step).toFixed(8));
    if(Math.abs(task.measure({...task.start,[key]:v})-task.goal)<1e-7) return v;
  }
  throw new Error('Ziel außerhalb des Reglerbereichs');
}

export function trend(current:number, previous:number|undefined, target:number, step:number) {
  const delta=target-current;
  const diff=Math.abs(delta);
  if(diff<1e-8) return 'Zielwert erreicht.';
  const direction=delta>0?'Erhöhe den Wert.':'Verringere den Wert.';
  if(previous===undefined) return direction;
  const old=target-previous;
  if(Math.abs(previous-current)<1e-8) return 'Gleicher Versuch. '+direction;
  if(old*delta<0) return 'Du hast das Ziel überschritten. Es liegt zwischen deinen letzten beiden Werten.';
  if(diff<=step+1e-8) return 'Fast da. '+direction+' Nutze die Feintaste.';
  return (diff<Math.abs(old)?'Näher am Ziel. ':'Weiter vom Ziel entfernt. ')+direction;
}

export function directionHint(value:number,target:number,p:ParamDef) {
  const distance=Math.abs(target-value);
  if(distance<1e-8) return 'Zielwert erreicht.';
  const count=distance/p.step;
  const suffix=target>value?'rechts':'links';
  if(Math.abs(count-Math.round(count))>1e-5) return 'Stelle den Regler etwas weiter nach '+suffix+'.';
  return 'Noch '+numberText(Math.round(count))+(Math.round(count)===1?' Schritt':' Schritte')+' nach '+suffix+'.';
}
