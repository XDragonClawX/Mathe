import { zeta } from './zeta';

/** Rechenweg für den Turm aus Blöcken der Höhe 1/nˢ. */
export const MAX_BLOCKS = 2000;
/** Höher reicht das Bild nicht. Liegt die Grenze darüber, wird sie nur genannt. */
export const MAX_VIEW = 8.5;
/** So viele Blöcke werden einzeln gezeigt, der Rest wird zusammengefasst. */
const SINGLE = 48;
const GROUPS = 40;

export function exponentOf(v: Record<string, number>): number {
  return Math.max(1, v.s ?? 2);
}

export function blockCount(v: Record<string, number>): number {
  return Math.max(1, Math.min(MAX_BLOCKS, Math.round(v.terms ?? 30)));
}

export function partialSum(s: number, n: number): number {
  let sum = 0;
  // Kleine Summanden zuerst, das hält Rundungsfehler klein
  for (let k = n; k >= 1; k--) sum += k ** -s;
  return sum;
}

/** Grenzwert ζ(s) oder null, wenn der Turm unbegrenzt wächst (s = 1) */
export function towerLimit(s: number): number | null {
  return s <= 1 + 1e-9 ? null : zeta(s, 0)[0];
}

/** Dargestellte Höhe des Fensters. Hängt nur von s ab, damit man den Turm wachsen sieht. */
export function viewHeight(s: number): number {
  return Math.min(MAX_VIEW, towerLimit(s) ?? MAX_VIEW);
}

export interface TowerPart {
  from: number;
  to: number;
  /** Höhe der Unterkante und der Oberkante */
  bottom: number;
  top: number;
}

export function towerParts(s: number, count: number): TowerPart[] {
  const parts: TowerPart[] = [];
  let bottom = 0;
  let n = 1;
  while (n <= count) {
    let to = n;
    if (n > SINGLE) {
      const g = Math.floor((Math.log(n / SINGLE) / Math.log(MAX_BLOCKS / SINGLE)) * GROUPS + 1e-9) + 1;
      to = Math.max(n, Math.min(count, Math.floor(SINGLE * (MAX_BLOCKS / SINGLE) ** (g / GROUPS))));
    }
    let top = bottom;
    for (let k = n; k <= to; k++) top += k ** -s;
    parts.push({ from: n, to, bottom, top });
    bottom = top;
    n = to + 1;
  }
  return parts;
}

export const MAX_PARTS = SINGLE + GROUPS + 2;
