import { SQUARE_SIDES } from './fibonacciSquares';
import { linear, type FilmDef } from './types';

export const CUE = {
  squares: 7,
  squaresEnd: 27,
  toSpiral: 32,
  seeds: 39,
  petals: 43,
  seedsEnd: 45,
  petalsEnd: 47,
  arms21: 51,
  arms34: 55,
  armsEnd: 59.8,
  toShell: 60,
  shell: 66,
  spiral: 67,
  spiralDrawn: 70,
  refit: 72,
  refitEnd: 75,
  toStorm: 79,
  storm: 84,
  stormSpiral: 85,
  stormDrawn: 88,
  stormRefit: 90,
  stormRefitEnd: 93,
  toEarth: 95,
  earth: 102,
  toGalaxy: 107,
  galaxy: 115,
  galaxySpiral: 117,
  galaxyDrawn: 120,
  galaxyRefit: 122,
  galaxyRefitEnd: 125,
  comparison: 129,
  toPoint: 144,
  point: 146,
  end: 150,
} as const;

export const squaresAt = (t: number) => linear(t, CUE.squares, CUE.squaresEnd) * SQUARE_SIDES.length;
export const ARM_SECONDS = 3;
export const armsAt = (t: number, from: number, arms: number) =>
  Math.floor(linear(t, from, from + ARM_SECONDS) * arms + 1e-6);
export const ratioText = (t: number) => {
  const k = Math.max(1, Math.min(SQUARE_SIDES.length - 1, Math.ceil(squaresAt(t)) - 1));
  const short = SQUARE_SIDES[k],
    long = short + SQUARE_SIDES[k - 1];
  const ratio = (long / short).toLocaleString('de-DE', { maximumFractionDigits: 3 });
  return `Lange Seite durch kurze Seite: ${long} : ${short} ${long % short ? '≈' : '='} ${ratio}`;
};
const sum = (t: number) => {
  const k = Math.min(SQUARE_SIDES.length - 1, Math.max(2, Math.ceil(squaresAt(t)) - 1));
  return SQUARE_SIDES[k - 2] + ' + ' + SQUARE_SIDES[k - 1] + ' = ' + SQUARE_SIDES[k];
};
export const POINT_TO_GALAXY: FilmDef = {
  id: 'punkt-zur-galaxie',
  title: 'Vom Punkt zur Galaxie – Die Mathematik der Spiralen',
  duration: CUE.end,
  chapters: [
    { label: 'Punkt', from: 0 },
    { label: 'Quadrate', from: CUE.squares, model: { id: 'fibonacci', name: 'Fibonacci' } },
    {
      label: 'Goldener Schnitt',
      from: CUE.squaresEnd,
      model: { id: 'exponential2d', name: 'Exponentiell 2D' },
    },
    { label: 'Sonnenblume', from: CUE.seeds, model: { id: 'fibonacci', name: 'Fibonacci' } },
    { label: 'Nautilus', from: CUE.toShell, model: { id: 'nautilus', name: 'Nautilus' } },
    { label: 'Sturm', from: CUE.toStorm, model: { id: 'vectorfield', name: 'Vektorfelder' } },
    { label: 'Erde', from: CUE.toEarth, model: { id: 'fibSphere', name: 'Fibonacci-Kugel' } },
    { label: 'Galaxie', from: CUE.toGalaxy, model: { id: 'galaxy', name: 'Spiralgalaxie' } },
    { label: 'Vergleich', from: CUE.comparison, model: { id: 'nautilus', name: 'Nautilus' } },
    { label: 'Ausklang', from: CUE.toPoint },
  ],
  captions: [
    {
      from: 0,
      title: 'Vom Punkt zur Galaxie',
      text: 'Was verbindet eine Blüte, eine Schale und eine Galaxie?',
    },
    {
      from: 3.5,
      title: 'Ein Punkt zieht eine Linie',
      text: 'Aus der Linie entsteht unser erstes Quadrat.',
    },
    {
      from: 7,
      title: 'Zwei Quadrate mit Seitenlänge 1',
      text: 'Lege sie nebeneinander. Wie lang ist die gemeinsame Grundseite?',
    },
    { from: 11.44, title: 'Addiere die letzten beiden Seitenlängen', text: sum },
    {
      from: 18.1,
      title: 'Die Seiten bilden die Fibonacci-Folge',
      text: (t) => sum(t) + '   ·   ' + ratioText(t),
    },
    {
      from: 27,
      title: 'Das Verhältnis nähert sich dem Goldenen Schnitt',
      text: 'φ = (1 + √5) / 2 ≈ 1,618034',
    },
    {
      from: 32,
      title: 'Viertelkreise bilden eine Spirale',
      text: 'Die Kreisbögen nähern die goldene Spirale an.',
    },
    {
      from: 35.5,
      title: 'Die goldene Spirale',
      text: 'Ihr Radius wächst pro Vierteldrehung um den Faktor φ. Eine ganze Runde ergibt φ⁴ ≈ 6,85.',
    },
    {
      from: 39,
      title: 'Aus der Linie werden Kerne',
      text: 'Jeder neue Kern liegt etwas weiter innen und um denselben Winkel versetzt.',
    },
    {
      from: 44,
      title: 'Der Goldene Winkel',
      text: '360° / φ² ≈ 137,508°. So entstehen im Modell keine festen Speichen.',
    },
    {
      from: 48,
      title: 'Welcher Winkel füllt die Lücken?',
      text: 'Vergleiche gleich viele Kerne bei vier Drehwinkeln.',
    },
    {
      from: 51,
      title: 'Folge den goldenen Armen',
      text: (t) => 'Erste Richtung · ' + armsAt(t, 51, 21) + ' von 21',
    },
    {
      from: 55,
      title: 'Zähle jetzt in Gegenrichtung',
      text: (t) => 'Gold 21 · Türkis ' + armsAt(t, 55, 34) + ' von 34',
    },
    { from: 58, title: '21 und 34 sind Nachbarn', text: 'Fibonacci-Folge · 5, 8, 13, 21, 34, 55, …' },
    { from: 60, title: 'Kammer für Kammer', text: 'Auch diese Schale zeigt eine Spirale. Ist sie golden?' },
    {
      from: 66,
      title: 'Eine Regel für viele Spiralen',
      text: 'r(θ) = a · exp(bθ)   ·   a ist der Startradius, θ der Winkel im Bogenmaß.',
    },
    {
      from: 70,
      title: 'Die goldene Kurve verfehlt die Schalenkante',
      text: 'Der Parameter b bestimmt, wie weit sich die Spirale öffnet.',
    },
    {
      from: 75,
      title: 'Die Schale ist enger gewickelt',
      text: 'Radius nach einer Runde · Schalenmodell ×3,02, goldene Spirale ×6,85.',
    },
    {
      from: 79,
      title: 'Von der Schale zum Wirbelsturm',
      text: 'Eine ähnliche Form entsteht hier durch strömende Luft.',
    },
    { from: 85, title: 'Passt die goldene Linie?', text: 'Folge einem Wolkenband vom Auge nach außen.' },
    {
      from: 90,
      title: 'Der Modellradius wächst um den Faktor 4,81',
      text: 'Das gilt pro Umdrehung entlang des Bandes. Es beschreibt keine zeitliche Vergrößerung des Sturms.',
    },
    {
      from: 95,
      title: 'Über dem Indischen Ozean',
      text: 'Der Sturm ist zur Orientierung vergrößert dargestellt.',
    },
    {
      from: 101,
      title: 'Die Erde dreht sich',
      text: 'Auf der Südhalbkugel drehen sich tropische Wirbelstürme im Uhrzeigersinn.',
    },
    {
      from: 107,
      title: 'Unser Platz in der Milchstraße',
      text: 'Der Maßstab wechselt. Die Erde wird zum Orientierungspunkt in einer schematischen Galaxie.',
    },
    {
      from: 114,
      title: 'Ein Blick auf die galaktische Scheibe',
      text: 'Der helle Ring markiert unsere ungefähre Lage.',
    },
    {
      from: 117,
      title: 'Wie offen ist dieser Spiralarm?',
      text: 'Vergleiche die goldene Linie mit dem Band aus Sternen.',
    },
    {
      from: 122,
      title: 'Ein Modell für die Form',
      text: 'Entlang dieses Arms nimmt der Radius pro Runde auf das 4,24-Fache zu.',
    },
    {
      from: 129,
      title: 'Eine Familie, vier Spiralen',
      text: 'Vergleiche die Radiusfaktoren nach einer vollen Umdrehung.',
    },
    {
      from: 135,
      title: 'Verändere nur b',
      text: 'Je größer b, desto offener die Spirale. Pro Runde gilt F = exp(2πb).',
    },
    {
      from: 140,
      title: 'Die goldene Spirale ist ein Sonderfall',
      text: 'Für denselben Wert von b stimmen alle vier Modellkurven überein.',
    },
    {
      from: 144,
      title: 'Eine mathematische Familie. Unzählige Formen.',
      text: 'Vom Schneckenhaus bis zu den Armen einer Galaxie.',
    },
    { from: 147, title: 'PhiRaum', text: 'Die Mathematik der Spiralen' },
  ],
  moods: [
    { from: 0, color: '#1c2a3d' },
    { from: 39, color: '#33281a' },
    { from: 60, color: '#2a2440' },
    { from: 79, color: '#16303d' },
    { from: 95, color: '#182c4a' },
    { from: 107, color: '#241f42' },
    { from: 129, color: '#132739' },
    { from: 144, color: '#1c2a3d' },
  ],
};
