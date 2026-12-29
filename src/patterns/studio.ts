import type { PatternId } from './schema';

export type StudioId = 'linear2d' | 'parabola2d' | 'fibonacci' | 'piRoll' | 'plotter2d';
type Lesson = {
  id: StudioId & PatternId;
  title: string;
  topic: string;
  prior: string;
  question: string;
  control: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  start: number;
  target: number;
  task: string;
  prediction: string;
  choices: [string, string, string];
  correct: number;
  reason: string;
  rule: string;
  limit: string;
  settings: (n: number) => Record<string, number>;
};
export const studio: Lesson[] = [
  {
    id: 'linear2d',
    title: 'Die Steigung',
    topic: 'Geraden',
    prior: 'Koordinaten',
    question: 'Wie teuer sind zwei Stunden auf dem Leihrad?',
    control: 'Preis pro Stunde',
    unit: ' €',
    min: 0,
    max: 3,
    step: 0.5,
    start: 1,
    target: 2,
    task: 'Stelle den Stundenpreis auf 2 € ein. Die Grundgebühr bleibt bei 3 €.',
    prediction: 'Du zahlst 3 € Grundgebühr und 2 € pro Stunde. Wie viel kosten zwei Stunden insgesamt?',
    choices: ['4 €', '5 €', '7 €'],
    correct: 2,
    reason: '3 € + 2 · 2 € = 7 €. Die Grundgebühr zahlst du nur einmal.',
    rule: 'K(t) = m · t + 3. Pro Stunde steigt der Preis um m Euro. Am Start bei t = 0 kostet die Fahrt immer 3 €.',
    limit:
      'Die durchgehende Gerade setzt zeitanteilige Abrechnung voraus. Negative Fahrzeiten sind ausgeschlossen.',
    settings: (s) => ({ slope: s, intercept: 3 }),
  },
  {
    id: 'parabola2d',
    title: 'Der Scheitelpunkt',
    topic: 'Parabeln',
    prior: 'Quadratzahlen',
    question: 'Wie lässt sich der tiefste Punkt eines Tals verschieben?',
    control: 'Verschiebung h',
    unit: '',
    min: -3,
    max: 3,
    step: 0.5,
    start: 0,
    target: 2,
    task: 'Verschiebe den Scheitel nach S(2 | −1). Achte auf das Vorzeichen in der Klammer.',
    prediction: 'Wo liegt der tiefste Punkt von f(x) = (x − 2)² − 1?',
    choices: ['(−2 | −1)', '(2 | −1)', '(2 | 1)'],
    correct: 1,
    reason:
      'Bei x = 2 wird die Klammer null. Das Quadrat ist nie negativ, also ist −1 der kleinste Wert.',
    rule: 'f(x) = (x − h)² − 1. Der Scheitel S(h | −1) wandert mit h. Die Form bleibt gleich.',
    limit:
      'Das Minimum folgt aus dem positiven Vorfaktor. Bei negativem Vorfaktor wäre der Scheitel ein Maximum.',
    settings: (h) => ({ a: 1, h, k: -1 }),
  },
  {
    id: 'fibonacci',
    title: 'Der Goldene Winkel',
    topic: 'Fibonacci',
    prior: 'Winkel und Vollkreis',
    question: 'Warum bilden Sonnenblumen Spiralen statt gerader Reihen?',
    control: 'Drehwinkel',
    unit: '°',
    min: 130,
    max: 145,
    step: 0.05,
    start: 137.5,
    target: 135,
    task: 'Finde bei 135° die geraden Reihen. Vergleiche sie mit dem Startwert 137,5°.',
    prediction: 'Ein neuer Kern kommt jeweils 135° weiter hinzu. Wie viele Richtungen entstehen?',
    choices: ['3', '5', '8'],
    correct: 2,
    reason: '8 · 135° = 1080° = 3 · 360°. Erst nach acht Schritten wiederholt sich die Richtung.',
    rule: 'Der Goldene Winkel ist 360° / φ² ≈ 137,508°. Die Quotienten aufeinanderfolgender Fibonacci-Zahlen nähern sich φ. Beim exakten Winkel wiederholt sich keine Richtung.',
    limit:
      'Die 240 Punkte sind ein ebenes Modell. 137,5° ist gerundet. Echte Pflanzen können abweichen.',
    settings: (angle) => ({ angle, count: 240, dome: 0, speed: 0 }),
  },
  {
    id: 'piRoll',
    title: 'Einmal rundherum',
    topic: 'Kreiszahl π',
    prior: 'Durchmesser',
    question: 'Wie weit rollt ein Rad bei einer Umdrehung?',
    control: 'Umdrehung',
    unit: ' %',
    min: 0,
    max: 100,
    step: 1,
    start: 25,
    target: 100,
    task: 'Rolle das Rad bis 100 %. Vergleiche die Strecke mit den Markierungen im Abstand eines Durchmessers.',
    prediction: 'Der Durchmesser beträgt 1 m. Wie weit rollt das Rad ohne zu rutschen in einer Runde?',
    choices: ['Etwas mehr als 3 m', 'Genau 3 m', 'Etwa 6,28 m'],
    correct: 0,
    reason: 'Eine volle Runde wickelt genau den Umfang ab. Bei 1 m Durchmesser sind das π m ≈ 3,142 m.',
    rule: 'U / D = π. Mit D = 2r folgt U = 2πr. Die doppelte Größe des Rads verdoppelt auch die Strecke pro Runde.',
    limit: 'Das Rad muss kreisrund sein und ohne Schlupf auf einer geraden Strecke rollen.',
    settings: (n) => ({ diameter: 1, roll: n / 100, speed: 0 }),
  },
  {
    id: 'plotter2d',
    title: 'Von der Sekante zur Tangente',
    topic: 'Ableitung',
    prior: 'Steigung und Sinus',
    question: 'Was passiert, wenn zwei Kurvenpunkte zusammenrücken?',
    control: 'Abstand h',
    unit: '',
    min: 0.05,
    max: 2,
    step: 0.05,
    start: 2,
    target: 0.25,
    task: 'Verkleinere h auf 0,25. Vergleiche die goldene Sekante mit der gestrichelten Tangente.',
    prediction: 'Welchem Wert nähert sich die Sekantensteigung bei sin(x) im Ursprung für h → 0?',
    choices: ['0', '1', '2'],
    correct: 1,
    reason: 'sin(0,25) / 0,25 ≈ 0,990. Für h → 0 nähert sich der Quotient im Bogenmaß der 1.',
    rule: 'm = (sin(h) − sin(0)) / h. Der Grenzwert ist die Ableitung an der Stelle 0. Die Tangente hat dort die Gleichung y = x.',
    limit:
      'Für h = 0 ist der Quotient nicht definiert. Der Regler zeigt positive Abstände, der Grenzwert von links ist hier derselbe.',
    settings: (secantH) => ({ secantH, rangeX: 3, rangeY: 2 }),
  },
];
export const num = (n: number, digits = 2) =>
  n.toLocaleString('de-DE', { maximumFractionDigits: digits });
export function reading(id: StudioId, n: number) {
  switch (id) {
    case 'linear2d':
      return ['K(t) = ' + num(n) + ' · t + 3', 'Gesamtpreis nach 2 Stunden · ' + num(2 * n + 3) + ' €'];
    case 'parabola2d':
      return [
        n ? 'f(x) = (x ' + (n > 0 ? '−' : '+') + ' ' + num(Math.abs(n)) + ')² − 1' : 'f(x) = x² − 1',
        'Der tiefste Punkt liegt bei S(' + num(n) + ' | −1).',
      ];
    case 'fibonacci':
      return [
        'Δα = ' + num(n) + '°',
        'Nach acht Schritten beträgt die Gesamtdrehung ' + num(8 * n) + '°.',
      ];
    case 'piRoll':
      return [
        's ' + (n === 0 ? '=' : '≈') + ' ' + num((n * Math.PI) / 100, 3) + ' m',
        'Das Rad hat ' + n + ' % einer Runde zurückgelegt. Der Durchmesser ist 1 m.',
      ];
    case 'plotter2d':
      return [
        'm ≈ ' + num(Math.sin(n) / n, 4),
        'Die Sekante verbindet (0 | 0) mit (' + num(n) + ' | ' + num(Math.sin(n), 4) + ').',
      ];
  }
}
