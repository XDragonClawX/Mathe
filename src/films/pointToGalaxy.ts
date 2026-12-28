import { SQUARE_SIDES } from './fibonacciSquares';
import { linear, type FilmDef } from './types';

/** Zeitpunkte in Sekunden. Szenen und Texte lesen beide von hier. */
export const CUE = {
  squares: 3,
  squaresEnd: 15,
  toSpiral: 16.5,
  seeds: 18.6,
  seedsEnd: 25,
  petals: 23,
  petalsEnd: 27,
  arms21: 28,
  arms34: 32,
  armsEnd: 36.5,
  toShell: 37,
  shell: 42,
  spiral: 43,
  spiralDrawn: 45.5,
  refit: 47.5,
  refitEnd: 50.5,
  toStorm: 53,
  storm: 57.5,
  stormSpiral: 58,
  stormDrawn: 60,
  stormRefit: 61.5,
  stormRefitEnd: 63.5,
  toEarth: 65.5,
  earth: 70.5,
  toGalaxy: 73.5,
  galaxy: 79,
  galaxySpiral: 80,
  galaxyDrawn: 82,
  galaxyRefit: 83.5,
  galaxyRefitEnd: 85.5,
  toPoint: 88,
  point: 92,
  end: 97,
} as const;

/** Wie viele Quadrate schon liegen, mit Nachkommastellen für das gerade wachsende */
export const squaresAt = (t: number) =>
  linear(t, CUE.squares, CUE.squaresEnd) * SQUARE_SIDES.length;

export const ARM_SECONDS = 3;
export const armsAt = (t: number, from: number, arms: number) =>
  Math.floor(linear(t, from, from + ARM_SECONDS) * arms + 1e-6);

export const ratioText = (t: number) => {
  const k = Math.max(1, Math.min(SQUARE_SIDES.length - 1, Math.ceil(squaresAt(t)) - 1));
  const short = SQUARE_SIDES[k];
  const long = short + SQUARE_SIDES[k - 1];
  const ratio = (long / short).toLocaleString('de-DE', { maximumFractionDigits: 3 });
  return `Lange Seite durch kurze Seite: ${long} : ${short} ${long % short ? '≈' : '='} ${ratio}`;
};

export const POINT_TO_GALAXY: FilmDef = {
  id: 'punkt-zur-galaxie',
  title: 'Vom Punkt zur Galaxie',
  duration: CUE.end,
  chapters: [
    { label: 'Punkt', from: 0 },
    { label: 'Quadrate', from: CUE.squares },
    { label: 'Sonnenblume', from: CUE.toSpiral, model: { id: 'fibonacci', name: 'Fibonacci' } },
    { label: 'Nautilus', from: CUE.toShell, model: { id: 'nautilus', name: 'Nautilus' } },
    { label: 'Sturm', from: CUE.toStorm },
    { label: 'Erde', from: CUE.toEarth },
    { label: 'Galaxie', from: CUE.toGalaxy, model: { id: 'galaxy', name: 'Spiralgalaxie' } },
  ],
  captions: [
    { from: 0, title: 'Steckt überall dieselbe Spirale?', text: 'Alles beginnt mit einem Punkt.' },
    { from: CUE.squares, title: 'Jedes Quadrat ist so breit wie die zwei davor zusammen', text: ratioText },
    { from: CUE.squaresEnd, title: 'Viertelkreise werden zur Spirale', text: 'Sie kommt der goldenen Spirale sehr nahe.' },
    { from: CUE.seeds, title: 'Die Spirale löst sich in Kerne auf', text: 'In der Blüte steckt nicht ihre Form, aber dieselbe Zahl: der Goldene Schnitt.' },
    { from: CUE.petals, title: 'Eine Blüte entsteht', text: 'Jeder Kern sitzt um etwa 137,5° weiter als der vorige. Das ist der Goldene Winkel.' },
    { from: CUE.arms21, title: 'Zähl die Arme', text: t => `In die eine Richtung: ${armsAt(t, CUE.arms21, 21)}` },
    { from: CUE.arms34, title: 'Zähl die Arme', text: t => `In die eine Richtung 21, in die andere: ${armsAt(t, CUE.arms34, 34)}` },
    { from: CUE.toShell, title: 'Eine Schale wächst', text: 'Kammer für Kammer, immer in derselben Form.' },
    { from: CUE.spiral, title: 'Passt die goldene Spirale?', text: 'Je Umdrehung wird sie fast siebenmal so weit.' },
    { from: CUE.refit, title: 'Nein, die Schale ist enger gewickelt', text: 'Diese hier wird je Umdrehung nur rund dreimal so weit.' },
    { from: CUE.toStorm, title: 'Ein Wirbelsturm dreht sich', text: 'Mit der Schale hat er nichts zu tun, nur die Form ähnelt sich.' },
    { from: CUE.stormSpiral, title: 'Passt sie hier?', text: 'Wieder ist die goldene Spirale zu weit.' },
    { from: CUE.stormRefit, title: 'Dieser Sturm wächst knapp fünffach', text: 'Je Umdrehung. Jeder Sturm windet sich etwas anders.' },
    { from: CUE.toEarth, title: 'Von oben ist er klein', text: 'Auf der Südhalbkugel drehen sich Stürme im Uhrzeigersinn.' },
    { from: CUE.toGalaxy, title: 'Die Erde verschwindet zwischen den Sternen', text: 'Auch wir leben in einer Spiralgalaxie, weit draußen in der Scheibe.' },
    { from: CUE.galaxySpiral, title: 'Und hier?', text: 'Ein letztes Mal die goldene Spirale.' },
    { from: CUE.galaxyRefit, title: 'Diese Galaxie wächst rund vierfach', text: 'Andere sind enger oder offener gewickelt.' },
    { from: CUE.toPoint, title: 'Dieselbe Spirale? Nein, dieselbe Familie', text: 'Schale, Sturm und Galaxie behalten beim Wachsen ihre Form. Die goldene Spirale ist nur ein Sonderfall.' },
  ],
  moods: [
    { from: 0, color: '#1c2a3d' },
    { from: CUE.seeds, color: '#33281a' },
    { from: CUE.toShell, color: '#2a2440' },
    { from: CUE.toStorm, color: '#16303d' },
    { from: CUE.toEarth, color: '#182c4a' },
    { from: CUE.toGalaxy, color: '#241f42' },
    { from: CUE.toPoint, color: '#1c2a3d' },
  ],
};
