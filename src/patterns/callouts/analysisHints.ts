import { expression, formulaParts, primitive } from '../../utils/curveStudy';
import type { CalloutSpec } from './types';
import { liveEquation2DStats as stats, formatCompactNumber } from '../../utils/equation2dStore';

const n = (v?:number) => v !== undefined && Number.isFinite(v) ? formatCompactNumber(v) : '–';
const x = () => n(stats.tangentX);
const y = () => n(stats.tangentY);
const m = () => n(stats.tangentSlope);
const valid = () => Number.isFinite(stats.tangentSlope) && Number.isFinite(stats.tangentY);
const a = () => n(stats.integralA);
const b = () => n(stats.integralB);

const tangent: CalloutSpec = {
  id:'analysis-line', label:'Tangente', side:'right', slotY:30,
  anchor:()=>[stats.tangentX ?? 0, stats.tangentY ?? 0, 0],
  value:()=>valid() ? 'P ('+x()+' | '+y()+')' : 'Tangente unklar',
  detail:()=>valid() ? 'Steigung m ≈ '+m() : 'Verschiebe den Berührpunkt',
  subFormula:()=>valid() ? 't(x) ≈ '+y()+' + ('+m()+') · (x − ('+x()+'))' : 't(x) = f(x₀) + f′(x₀) · (x − x₀)',
  note:()=>valid() ? 'Die Gerade soll durch P gehen und dort dieselbe Steigung wie die Kurve haben. Gehst du von x₀ um Δx weiter, ändert sich ihre Höhe um m · Δx. Setze Δx = x − x₀ ein und addiere die Starthöhe f(x₀). Nahe P nähert die Gerade die Kurve an.'
    : 'An einer Lücke oder einem Knick ist eine gemeinsame endliche Tangentensteigung nicht gesichert.',
};
const derivative: CalloutSpec = {
  id:'analysis-rate', label:'Ableitung', side:'left', slotY:37,
  anchor:()=>[stats.tangentX ?? 0,stats.tangentSlope ?? 0,0],
  value:()=>valid() ? 'f′('+x()+') ≈ '+m() : 'Keine sichere Steigung',
  detail:()=>!valid() ? 'Prüfe beide Seiten' : Math.abs(stats.tangentSlope!)<1e-7 ? 'Fast waagerecht' :
    stats.tangentSlope!>0 ? 'Der Graph steigt hier' : 'Der Graph fällt hier',
  subFormula:'mₕ = [f(x₀ + h) − f(x₀ − h)] / (2h)',
  note:'Verbinde zwei Kurvenpunkte im Abstand h links und rechts von x₀. Teile ihren Höhenunterschied durch die Breite 2h. Ist f differenzierbar, nähert sich diese Sekantensteigung für h → 0 dem Wert f′(x₀). Die gestrichelte Kurve zeigt diese Steigungen. An einem Knick können links und rechts verschiedene Werte entstehen.',
};
const integral: CalloutSpec = {
  id:'analysis-area', label:'Integral', side:'right', slotY:70,
  anchor:()=>[((stats.integralA ?? 0)+(stats.integralB ?? 0))/2,0,0],
  value:()=>Number.isFinite(stats.integralValue) ? 'Bilanz ≈ '+n(stats.integralValue) : 'Intervall prüfen',
  detail:()=> 'a = '+a()+' · b = '+b(),
  subFormula:()=> '∫ₐᵇ f(x) dx = F('+b()+') − F('+a()+')',
  note:()=> 'Addiere schmale Streifen f(x) · Δx. Für stetiges f wird die Summe im Grenzwert zum Integral. Eine Stammfunktion F mit F′ = f liefert die Differenz der Randwerte. '+
    ((stats.integralA ?? 0) > (stats.integralB ?? 0) ? 'Hier sind die Grenzen vertauscht, das Vorzeichen kehrt sich um.' :
    'Oberhalb der Achse zählen Streifen positiv, unterhalb negativ.')+
    ' Das Modell nähert die Bilanz mit Parabelstücken an (Simpson-Regel).',
};

export function analysisHints(line:boolean, area:boolean, formula = ''): CalloutSpec[] {
  const parts = formulaParts(formula);
  const rate = { ...derivative };
  const sum = { ...integral };
  if (parts.dp && parts.p) {
    const slopeFormula = expression(parts.dp);
    rate.subFormula = () => 'f′(x) = ' + slopeFormula + ' → f′('+x()+') ≈ '+m();
    rate.note = 'Die Steigung zwischen zwei Punkten ist Δy / Δx. Lasse Δx gegen null gehen. Für xⁿ bleibt nach dem Ausmultiplizieren und Kürzen n·xⁿ⁻¹ übrig. Konstante Summanden verschwinden. Setze x₀ ein, um die Steigung der Tangente zu erhalten.';
    const F = primitive(parts.p);
    sum.subFormula = () => 'F(x) = '+F+' → F('+b()+') − F('+a()+') ≈ '+n(stats.integralValue);
    sum.note = () => 'Kehre die Potenzregel um. Aus xⁿ wird xⁿ⁺¹/(n+1). Die Ableitung von F ergibt wieder f. Ziehe den Wert an der Startgrenze vom Wert an der Endgrenze ab. '+
      ((stats.integralA ?? 0) > (stats.integralB ?? 0) ? 'Die vertauschten Grenzen drehen das Vorzeichen um.' : 'Flächen unter der Achse zählen negativ.');
  }
  return [...(line ? [tangent,rate] : []), ...(area ? [sum] : [])];
}
