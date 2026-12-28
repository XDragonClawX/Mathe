import { GOLDEN_GROWTH } from './fibonacciSquares';

/** Wachstum je Bogenmaß: r = e^(Wachstum · Winkel) */
/** Wie im Nautilus-Modell der App: je Umdrehung rund dreimal so weit */
export const SHELL_GROWTH = 0.176;
/** Je Umdrehung knapp fünfmal so weit. Echte Stürme sind von Fall zu Fall verschieden. */
export const STORM_GROWTH = 0.25;
/** Wie im Galaxie-Modell der App: je Umdrehung rund viermal so weit */
export const GALAXY_GROWTH = 0.23;

export const perTurn = (growth: number) => Math.exp(growth * 2 * Math.PI);
export const growthOf = (factor: number) => Math.log(factor) / (2 * Math.PI);
export const GOLDEN_FACTOR = perTurn(GOLDEN_GROWTH);

/** 1, wenn die Spirale auf der Form liegt, 0 ab etwa einem Zehntel daneben */
export function fitOf(growth: number, target: number): number {
  const off = Math.abs(growth - target) * 2 * Math.PI;
  return Math.max(0, Math.min(1, (0.1 - off) / 0.06));
}
