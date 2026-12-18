/**
 * Hilfen zur Sonnenblumen-Anordnung (Phyllotaxis): Samen n liegt beim
 * Winkel n · α und im Abstand √n von der Mitte.
 */

const FIB = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144];

export interface SpiralFamily {
  /** Abstand der Samennummern entlang einer Spirale = Anzahl der Arme */
  step: number;
  /** Von oben gesehen im Uhrzeigersinn nach außen */
  clockwise: boolean;
}

/** Spiralmodus: 0 = aus, 1 = kleinere Familie, 2 = größere Familie */
export type SpiralMode = 0 | 1 | 2;

/** Drehung zwischen Samen n und n + step, auf (-180°, 180°] gebracht */
function signedTurn(step: number, angleDeg: number): number {
  let d = (step * angleDeg) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

/**
 * Die beiden Spiralfamilien, die am Rand einer Blume mit `count` Samen
 * am deutlichsten zu sehen sind. Nachbarn am Rand liegen etwa
 * √(count · √5) Nummern auseinander, das ist eine Fibonacci-Zahl.
 */
export function spiralFamilies(
  count: number,
  angleDeg: number
): [SpiralFamily, SpiralFamily] {
  const reach = Math.sqrt(Math.max(1, count) * Math.sqrt(5));
  let idx = 1;
  while (idx + 1 < FIB.length && FIB[idx + 1] <= reach) idx++;
  const small = FIB[idx - 1];
  const large = FIB[idx];
  return [
    { step: small, clockwise: signedTurn(small, angleDeg) > 0 },
    { step: large, clockwise: signedTurn(large, angleDeg) > 0 },
  ];
}

/** Volle Drehungen und Rest für Samen n, z. B. 7 · 137,5° = 2 × 360° + 242,5° */
export function seedTurn(n: number, angleDeg: number) {
  const total = n * angleDeg;
  const turns = Math.floor(total / 360);
  return { total, turns, rest: total - turns * 360 };
}

/** Sichtbare Samen im Erklärmodus nach t Sekunden: erst langsam, dann schneller */
export function stepSeedsAt(t: number): number {
  return 0.9 * t + 0.02 * t * t * t;
}
