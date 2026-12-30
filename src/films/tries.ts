import { SQUARE_SIDES } from './fibonacciSquares';
import { fitOf, GALAXY_GROWTH, GOLDEN_FACTOR, growthOf, perTurn, SHELL_GROWTH, STORM_GROWTH } from './growth';
import { ARM_SECONDS, CUE, ratioText, squaresAt } from './pointToGalaxy';

/** Stelle, an der man selbst eingreifen kann. Ein Regler steuert die Filmzeit oder das Wachstum der Spirale. */
export interface FilmTry {
  id: string;
  /** Solange die Szene das hergibt, steht der Knopf dazu im Bild */
  from: number;
  to: number;
  button: string;
  label: string;
  ends: [string, string];
  step: number;
  /** Verschiedene Aufgaben an derselben Stelle, sonst leer */
  modes: string[];
  range: (mode: number) => [number, number];
  start: (time: number) => number;
  /** Filmzeit, die zum Reglerwert gehört */
  time: (value: number, mode: number) => number;
  title: (value: number, mode: number) => string;
  text: (value: number, mode: number) => string;
  /** Nur beim Anlegen der Spirale: ihr Wachstum und wo es stimmt */
  growth?: (value: number,mode?:number) => number;
  answer?: number;
  /** Bis dahin rückt der Film die Spirale selbst zurecht */
  settled?: number;
}

const number = (x: number, digits: number) =>
  x.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const COUNT = SQUARE_SIDES.length;
const squares: FilmTry = {
  id: 'quadrate',
  from: CUE.squares + 1,
  to: CUE.squaresEnd,
  button: 'Selbst wachsen lassen',
  label: 'Zahl der Quadrate',
  ends: ['weniger', 'mehr'],
  step: 0.2,
  modes: [],
  range: () => [1, COUNT],
  start: t => Math.max(1, Math.round(squaresAt(t) * 5) / 5),
  // Knapp darunter, sonst zählt der Text gerundet schon das nächste Quadrat mit
  time: v => CUE.squares + ((v - 1e-6) / COUNT) * (CUE.squaresEnd - CUE.squares),
  title: v => v < 6 ? 'Lass die Quadrate wachsen' : 'Das Verhältnis pendelt sich ein',
  text: v => ratioText(squares.time(v, 0)),
};

const ARMS = [21, 34];
const arms: FilmTry = {
  id: 'arme',
  from: CUE.arms21 - 0.8,
  to: CUE.armsEnd - 0.8,
  button: 'Arme selbst zählen',
  label: 'Helle Arme',
  ends: ['weniger', 'mehr'],
  step: 1,
  modes: ['Eine Richtung', 'Andere Richtung'],
  range: mode => [1, ARMS[mode]],
  start: () => 1,
  time: (v, mode) => [CUE.arms21, CUE.arms34][mode] + ((v + 0.01) / ARMS[mode]) * ARM_SECONDS,
  title: (v, mode) => v < ARMS[mode] ? 'Zähl weiter, bis kein Arm mehr dunkel ist' : `Rundherum voll: ${v} Arme`,
  text: (v, mode) => v < ARMS[mode] ? `Bisher ${v}`
    : mode === 0 ? 'Und in die andere Richtung?' : '21 und 34 stehen in der Fibonacci-Reihe nebeneinander.',
};

/** Ab hier gilt die Spirale als angelegt */
const isFit = (factor: number, target: number) => fitOf(growthOf(factor), target) > 0.75;

function fitTry(
  id: string, from: number, to: number, at: number, settled: number, target: number, whole: string
): FilmTry {
  const golden = Math.round(GOLDEN_FACTOR * 20) / 20;
  return {
    id, from, to, settled,
    button: 'Passt sie? Selbst anlegen',
    label: 'Radiusfaktor je Runde',
    ends: ['enger', 'weiter'],
    step: 0.05,
    modes: [],
    range: () => [1.5, 8],
    start: () => golden,
    time: () => at,
    title: v => isFit(v, target) ? 'Jetzt passt sie' : `Leg die Spirale auf ${whole}`,
    text: v => isFit(v, target)
      ? `Je Umdrehung ${number(v, 2)}-mal so weit. Der Radiusfaktor der goldenen Spirale beträgt ${number(GOLDEN_FACTOR, 2)}.`
      : `Je Umdrehung ${number(v, 2)}-mal so weit: ${growthOf(v) > target ? 'zu weit' : 'zu eng'}`,
    growth: growthOf,
    answer: Math.round(perTurn(target) * 20) / 20,
  };
}

export const TRIES: FilmTry[] = [
  squares,
  arms,
  fitTry('schale', CUE.spiral, CUE.toStorm - 0.6, CUE.refit, CUE.refitEnd, SHELL_GROWTH, 'die Schale'),
  fitTry('sturm', CUE.stormSpiral, CUE.toEarth - 0.6, CUE.stormRefit, CUE.stormRefitEnd, STORM_GROWTH, 'den Sturm'),
  fitTry('galaxie', CUE.galaxySpiral, CUE.comparison - 0.8, CUE.galaxyRefit, CUE.galaxyRefitEnd, GALAXY_GROWTH, 'die Galaxie'),
];

export const tryAt = (time: number) => TRIES.find(t => time >= t.from && time < t.to);
