import type { PatternId } from './schema';

/** Modelle mit Live-Rechnung. Eigene Datei, damit die Formeln erst beim Einschalten laden. */
export const LIVE_IDS: readonly PatternId[] = [
  'torusknot', 'lorenz', 'lissajous', 'rose', 'spirograph', 'rossler', 'pendulum',
];
export const hasLiveMath = (id: PatternId) => LIVE_IDS.includes(id);
