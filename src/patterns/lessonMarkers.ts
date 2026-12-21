import { PATTERN_CALLOUTS } from './callouts';
import { clockRate } from './clockRates';
import { is2DPattern } from './categories';
import { WALKS, type WalkId } from './walkthroughs';

type Point = [number, number, number];
type Marker = { label: string; point?: Point; live?: number; hint?: number; end?: number };
export interface LessonGuide { markers: Marker[]; connect?: boolean; previous?: Point }

const fixed = (x: number) => x.toFixed(2).replace('.', ',');

export function lessonGuide(id: WalkId, step: number, v: Record<string, number>): LessonGuide {
  if (is2DPattern(id)) return { markers: [] };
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
  // General orientation uses the same local landmarks as the model's information boxes.
  const hints = PATTERN_CALLOUTS[id];
  if (!hints.length) return {markers: []};
  const { title, body } = WALKS[id][step];
  const text = (title + ' ' + body).toLocaleLowerCase('de');
  const relevant = hints.findIndex(item => item.label.toLocaleLowerCase('de')
    .split(/[^a-zäöüß]+/).some(word => word.length >= 5 && text.includes(word)));
  const hint = relevant >= 0 ? relevant : step % hints.length;
  const spec = hints[hint];
  return {markers:[{hint, point:spec.anchor(v), label:spec.label}]};
}

