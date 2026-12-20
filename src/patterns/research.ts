import { EXPERIMENTS } from './experiments';
import { numberText } from './discovery';
import { PATTERN_MAP, type PatternId, type ParamDef } from './types';

export type Values = Record<string,number>;
export interface Mission {
  slug: string;
  type: 'Zielaufgabe' | 'Fehlersuche' | 'Optimierung' | 'Transfer';
  title: string;
  prompt: string;
  key: string;
  start: Values;
  measure: (v:Values) => number;
  metric: string;
  goal: number;
  hint: string;
  why: string;
}

export const missions: Partial<Record<PatternId, Mission[]>> = {
  fibonacci: [
    {slug:'turns', type:'Zielaufgabe', title:'Drei volle Runden', key:'angle', start:{angle:142},
      prompt:'Finde den Drehwinkel, bei dem der achte Schritt genau drei volle Runden abschließt.',
      measure:v=>8*v.angle/360, metric:'Runden nach 8 Schritten', goal:3,
      hint:'Verteile dreimal 360° gleichmäßig auf acht Schritte.',
      why:'3 · 360° / 8 = 135°. Nach acht Schritten ist die Richtung wieder dieselbe.'},
    {slug:'gold', type:'Optimierung', title:'So nah wie möglich an φ', key:'angle', start:{angle:135},
      prompt:'Minimiere mit dem Regler den Abstand zum Goldenen Winkel 360° / φ².',
      measure:v=>Math.abs(v.angle-360/((1+Math.sqrt(5))/2)**2), metric:'Abweichung in Grad', goal:Math.abs(137.5-360/((1+Math.sqrt(5))/2)**2),
      hint:'Der genaue Winkel liegt zwischen 137° und 138°. Vergleiche benachbarte Reglerstufen.',
      why:'137,50° ist bei einer Schrittweite von 0,05° am nächsten an 137,50776…°. Eine kleine Abweichung bleibt.'},
    {slug:'spokes', type:'Fehlersuche', title:'Fünf Speichen', key:'angle', start:{angle:137.5,count:520},
      prompt:'Ein falscher Winkel zerlegt die Blüte in gerade Speichen. Stelle den Winkel ein, bei dem genau fünf Speichen entstehen: Nach fünf Schritten sind zwei volle Runden geschafft.',
      measure:v=>5*v.angle/360, metric:'Runden nach 5 Schritten', goal:2,
      hint:'Zwei Runden sind 720°. Verteile sie auf fünf Schritte.',
      why:'720° / 5 = 144°. Jeder fünfte Kern liegt wieder auf demselben Strahl. Beim Goldenen Winkel kehrt dagegen kein Kern je genau zurück, darum entstehen Spiralen statt Speichen.'},
  ],
  pi: [
    {slug:'hexagon', type:'Zielaufgabe', title:'Der Anfang des Archimedes', key:'polygon', start:{polygon:10},
      prompt:'Archimedes begann mit einem Vieleck im Kreis. Finde die Eckenzahl, bei der der Umfang genau das Dreifache des Durchmessers ist.',
      measure:v=>v.polygon*Math.sin(Math.PI/v.polygon), metric:'Umfang ÷ Durchmesser', goal:3,
      hint:'Im Sechseck sind alle Seiten so lang wie der Radius.',
      why:'Sechs Seiten, jede so lang wie der Radius: Der Umfang ist 6r = 3d. Darum ist π etwas größer als 3.'},
    {slug:'closest', type:'Optimierung', title:'So nah an π wie möglich', key:'polygon', start:{polygon:10},
      prompt:'Welches Vieleck im Reglerbereich kommt π am nächsten? Minimiere den Abstand zwischen Umfang ÷ Durchmesser und π.',
      measure:v=>Math.PI-v.polygon*Math.sin(Math.PI/v.polygon), metric:'Abstand zu π', goal:Math.PI-64*Math.sin(Math.PI/64),
      hint:'Je mehr Ecken, desto enger schmiegt sich das Vieleck an den Kreis.',
      why:'Mit 64 Ecken fehlen nur noch 0,0013. Der Fehler schrumpft ungefähr mit 1/n²: Doppelt so viele Ecken, ein Viertel des Fehlers. Archimedes kam mit 96 Ecken auf 3,1408 < π < 3,1429.'},
  ],
  parabola2d: [
    {slug:'peak', type:'Fehlersuche', title:'Ein Dach statt einer Schüssel', key:'a', start:{a:.5,h:0,k:2},
      prompt:'Das Dach soll bei (0 | 2) seinen höchsten Punkt haben und bei x = 2 den Boden erreichen. Korrigiere die Öffnung.',
      measure:v=>v.a*(2-v.h)**2+v.k, metric:'Höhe bei x = 2', goal:0,
      hint:'Ein Dach öffnet sich nach unten. Setze 0 = 4a + 2.',
      why:'Mit a = −0,5 gilt f(2) = 0. Die Symmetrie liefert eine zweite Nullstelle bei −2.'},
    {slug:'max', type:'Optimierung', title:'Höchster Punkt über der Messstelle', key:'h', start:{a:-1,k:3,h:-1},
      prompt:'Verschiebe die Parabel waagerecht. Erreiche bei x = 1,5 die größtmögliche Höhe.',
      measure:v=>v.a*(1.5-v.h)**2+v.k, metric:'Höhe bei x = 1,5', goal:3,
      hint:'Die Messstelle muss direkt unter dem Scheitel liegen.',
      why:'Von 3 wird das Quadrat (1,5 − h)² abgezogen. Es wird genau bei h = 1,5 null.'},
  ],
  fourier: [
    {slug:'third',type:'Zielaufgabe',title:'Die dritte Harmonische',key:'h3',
      start:{amplitude:1,h1:1,h2:0,h3:0,h4:0,h5:0,h6:0,h7:0,h8:0},
      prompt:'Mische dem Grundton eine dritte Harmonische mit einem Viertel seiner Amplitude bei.',
      measure:v=>100*v.h3/v.h1,metric:'Anteil am Grundton in %',goal:25,
      hint:'Der Grundton hat Amplitude 1. Teile sie durch vier.',
      why:'Der dritte Anteil schwingt dreimal so schnell, aber mit nur 0,25 der Amplitude.'},
    {slug:'octave',type:'Transfer',title:'Eine Oktave höher',key:'frequency',start:{frequency:1},
      prompt:'Übertrage das Verhältnis 2 : 1 aus der Musik. Verdopple die Grundfrequenz gegenüber dem Startwert 1.',
      measure:v=>v.frequency,metric:'Frequenzfaktor',goal:2,
      hint:'Eine Oktave entspricht zwei Schwingungen in der bisherigen Periodendauer.',
      why:'Die neue Periodendauer ist halb so groß. Auch alle ganzzahligen Vielfachen verdoppeln ihre Frequenz.'},
  ],
  lorenz: [
    {slug:'balance',type:'Zielaufgabe',title:'Gleichgewicht finden',key:'rho',start:{beta:2,rho:18},
      prompt:'Finde ρ so, dass der positive äußere Gleichgewichtspunkt die x-Koordinate 8 hat.',
      measure:v=>Math.sqrt(v.beta*(v.rho-1)),metric:'x im Gleichgewicht',goal:8,
      hint:'Quadriere die Zielkoordinate. Gesucht ist 64 = 2 · (ρ − 1).',
      why:'Bei ρ = 33 ist x = y = 8 und z = 32. Die drei Änderungsraten verschwinden dort.'},
    {slug:'distance',type:'Optimierung',title:'Die Flügel zusammenrücken',key:'beta',start:{rho:28,beta:4},
      prompt:'Minimiere bei festem ρ = 28 den Abstand der beiden äußeren Gleichgewichte innerhalb des Reglerbereichs.',
      measure:v=>2*Math.sqrt(2*v.beta*(v.rho-1)),metric:'Abstand im Phasenraum',goal:2*Math.sqrt(54),
      hint:'Der Abstand wächst proportional zur Wurzel aus β.',
      why:'Bei β = 1 ist der Abstand am kleinsten. Die Gleichgewichte liegen bei (±√27 | ±√27 | 27) mit jeweils gleichem Vorzeichen.'},
  ],
  resonance: [
    {slug:'fifth',type:'Transfer',title:'Die Quinte im Orbit',key:'ratioB',start:{planets:2,ratioA:2,ratioB:5},
      prompt:'Übertrage die musikalische Quinte auf die Bahnen. Innen sollen drei Runden vergehen, während außen zwei vergehen.',
      measure:v=>Math.max(v.ratioA+1,v.ratioB)/v.ratioA,metric:'Umläufe innen / außen',goal:1.5,
      hint:'Das Modell verwendet q / p. Stelle q größer als p ein.',
      why:'3 / 2 = 1,5. Wenn außen zwei Umläufe vergehen, hat der innere Planet genau drei geschafft.'},
    {slug:'period',type:'Fehlersuche',title:'Zurück am Start',key:'ratioA',start:{planets:2,ratioA:2,ratioB:5},
      prompt:'Der innere Planet soll in drei äußeren Umläufen genau fünf Runden schaffen. Korrigiere den Takt p.',
      measure:v=>3*Math.max(v.ratioA+1,v.ratioB)/v.ratioA,metric:'Innere Runden nach drei äußeren',goal:5,
      hint:'Mit q = 5 gilt für die inneren Runden 3 · 5 / p.',
      why:'p = 3 ergibt fünf vollständige Umläufe. Beide Planeten erreichen gleichzeitig ihre Ausgangslage.'},
  ],
};

export function researchParam(id:PatternId, key: string = EXPERIMENTS[id].key): ParamDef {
  const param = PATTERN_MAP[id].params.find(p=>p.key===key);
  // The orbital model enforces q >= p + 1. The guided tasks hold the other beat fixed.
  if (param && id==='resonance' && key==='ratioB') return {...param,min:3};
  if (param && id==='resonance' && key==='ratioA') return {...param,max:4};
  if (param) return param;
  if (id==='fourier' && key==='h3') return {key,label:'3. Harmonische',min:0,max:1,step:.01,defaultValue:.33};
  throw new Error('Unbekannter Regler '+key);
}

export function matches(m:Mission, v:Values) {
  return Object.keys(m.start).every(k=>k===m.key || v[k]===m.start[k]) &&
    Math.abs(m.measure(v)-m.goal)<1e-7;
}

export function feedback(m:Mission, v:Values) {
  if (matches(m,v)) return m.why;
  if (Object.keys(m.start).some(k=>k!==m.key && v[k]!==m.start[k])) return 'Weitere Werte haben sich geändert. Starte die Aufgabe erneut.';
  const diff = m.measure(v)-m.goal;
  return 'Dein Messwert ist um '+numberText(Math.abs(diff))+(diff>0?' zu groß.':' zu klein.');
}
