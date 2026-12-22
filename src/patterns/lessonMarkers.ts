import { PATTERN_CALLOUTS } from './callouts';
import { clockRate } from './clockRates';
import { visualLessons } from './visualLessons';
import { WALKS, type WalkId } from './walkthroughs';

type Point = [number, number, number];
type Marker = { label: string; point?: Point; live?: number; hint?: number; end?: number };
export interface LessonGuide { markers: Marker[]; connect?: boolean; previous?: Point }

const fixed = (x: number) => x.toFixed(2).replace('.', ',');

export function lessonGuide(id: WalkId, step: number, v: Record<string, number>): LessonGuide {
  if (id === 'plotter2d') return { connect: true, markers: [
    {hint: 0, label: 'Ursprung'}, {hint: 1, label: 'h = ' + fixed(v.secantH)},
  ]};
  if (id === 'linear2d' || id === 'exponential2d') {
    const start = step === 0 || step === 3;
    return { markers: [{hint: start ? 2 : 0, label: start ? 'f(0)' :
      id === 'linear2d' ? 'm = ' + fixed(v.slope) : 'k = ' + fixed(v.rate)}] };
  }
  if (id === 'parabola2d') {
    const r = Math.sqrt(-v.k / v.a);
    return step === 1 && r > 0 ? {markers: [
      {point:[v.h-r,0,0],label:'x₁ = ' + fixed(v.h-r)}, {point:[v.h+r,0,0],label:'x₂ = ' + fixed(v.h+r)},
    ]} : {markers:[{hint:0,label:step === 2 ? 'Hochpunkt' : 'Scheitel'}]};
  }
  if (id === 'doubleslit' && step < 2) return {connect:true, markers:[
    {hint:0,label:'Spalt A'}, {hint:2,label:'d = ' + fixed(v.slitSep)},
  ]};
  const pair = (a:number, labelA:string, b:number, labelB:string, connect=false): LessonGuide =>
    ({ connect, markers: [{hint:a,label:labelA},{hint:b,label:labelB}] });
  if (id === 'lagrange') return step === 2 ? pair(0,'L₄',2,'L₅') : pair(3,'Masse 1',4,'Masse 2',true);
  if (id === 'retrograde' && step < 2) return pair(2,'Beobachter',1,'Äußerer Planet',step === 1);
  if (id === 'threebody') return pair(0,'Körper 1',step === 1 ? 2 : 1,step === 1 ? 'Körper 3' : 'Körper 2',true);
  if (id === 'resonance') return pair(0,'Innen',1,'Außen');
  if (id === 'expansion') return pair(1,'Galaxie A',2,'Galaxie B',true);
  if (id === 'nbody') return pair(0,'Körper A',2,'Körper B',true);
  if (id === 'hohmann' && step < 2) return pair(2,'Start',0,'Ziel',true);
  if (id === 'bhmerger' && step === 0) return pair(0,'Kern A',2,'Kern B');
  if (id === 'galaxymerge' && step !== 1) return pair(0,'Kern A',2,'Kern B');
  if (id === 'mitosis') return step === 0 ? pair(0,'Pol A',3,'Pol B') : step === 2 ?
    {markers:[{point:[0,0,0],label:'Einschnürung'}]} : pair(1,'Kopie A',2,'Kopie B',true);
  if (id === 'eclipse' && step === 2) return pair(1,'Knoten A',2,'Knoten B');
  if (id === 'eclipse' && step === 1) return {markers:[{hint:3,label:'Mond'}]};
  if (id === 'pendulum') return {connect:true, markers: step === 0 ? [
    {hint:0,label:'Aufhängung'}, {hint:2,label:'Gelenk'},
  ] : [{hint:2,label:'Gelenk'}, {hint:1,label:step === 1 ? 'L₂ = ' + fixed(v.length2) : 'Spurende'}]};
  if (id === 'timedilation') return {markers: [
    { live: 0, label: 'A · innen ' + fixed(10 * clockRate(v.mass, 0)) + ' s' },
    { live: 1, label: 'B · außen ' + fixed(10 * clockRate(v.mass, 1)) + ' s' },
  ]};
  if (id === 'kepler') return { connect: true, markers: step === 1 ? [
    { live: 2, label: 'Sternnähe' }, { live: 3, label: 'Sternferne' },
  ] : [
    { live: 0, label: step ? 'Brennpunkt' : 'Stern' }, { live: 1, label: 'Planet' },
  ]};
  if (id === 'gravwaves') return {markers:[
    { live: 0, end: 2, label: 'Achse A' }, { live: 1, end: 3, label: 'Achse B' },
  ]};
  if (id === 'hyperboloid') {
    const angle = v.twist * Math.PI / 180;
    const before = WALKS.hyperboloid[0].values.twist * Math.PI / 180;
    return { connect: true,
      previous: step === 1 ? [v.waist * Math.cos(before), v.height / 2, v.waist * Math.sin(before)] : undefined,
      markers: [
      { point: [v.waist, -v.height / 2, 0], label: 'Fußpunkt' },
      { point: [v.waist * Math.cos(angle), v.height / 2, v.waist * Math.sin(angle)],
        label: step === 2 ? 'Gerader Stab' : 'Oben · ' + v.twist + '°' },
    ]};
  }
  if (id === 'lsystem') return {connect: step === 1, markers: step === 0 ?
    [{live: 0, label: 'Erste Gabel'}] : [
      {live: 0, label: 'Erste Gabel'}, {live: step === 1 ? 1 : 3, label: step === 1 ? 'Nächste Gabel' : 'Gleiche Form'},
    ]};
  if (id === 'piRoll') return {connect:true, markers:[
    {live:0, label:'Start'}, {live:1, label:['1 × D','2 × D','π × D'][step]},
  ]};
  if (id === 'piArea') return {markers: [{hint:0, point:[0,0,0], label:['8 Sektoren','32 Sektoren','Trefferfläche'][step]}]};
  if (id === 'pi') return {markers: [
    {live:0, label:'Innen · ' + (v.polygon * Math.sin(Math.PI/v.polygon)).toFixed(4).replace('.',',')},
    {live:1, label:'Außen · ' + (v.polygon * Math.tan(Math.PI/v.polygon)).toFixed(4).replace('.',',')},
  ]};
  const focus = visualLessons[id]!.steps[step];
  const spec = PATTERN_CALLOUTS[id][focus.anchor];
  const extra: Record<string,string> = {
    theta: 'θ', phi: 'φ', tilt: 'i', sigma: 'σ', tempMax: 'T', phaseDeg: 'φ',
    amplitude: 'A', eccentricity: 'e', rho: 'ρ', gravity: 'g', spin: 'a*',
    n: 'n', m: 'm', omegaM: 'Ωₘ', omegaL: 'ΩΛ', petals: 'n', probe: 'n',
    orderM: 'm', degreeL: 'ℓ', efolds: 'N', slitSep: 'd', wavelength: 'λ',
  };
  const symbol = extra[focus.key];
  const value = Number(v[focus.key].toFixed(3)).toLocaleString('de-DE');
  const label = symbol ? focus.label + ' · ' + symbol + '=' + value : focus.label;
  return {markers:[{hint:focus.anchor, point:spec.anchor(v), label}]};
}

