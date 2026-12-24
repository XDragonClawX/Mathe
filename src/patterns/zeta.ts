/**
 * Riemannsche Zeta-Funktion für das Modell „Zeta-Spirale“.
 * Gerechnet wird mit der Euler-Maclaurin-Formel. Sie gilt auch links von
 * Re(s) = 1, wo die bekannte Reihe 1 + 1/2ˢ + 1/3ˢ + … nicht mehr konvergiert.
 */
export type ZetaPoint = [number, number];

export const MAX_T = 60;

/** Imaginärteile der Nullstellen bis t = 60. Alle liegen auf Re(s) = ½. */
export const ZETA_ZEROS = [
  14.134725, 21.02204, 25.010858, 30.424876, 32.935062, 37.586178, 40.918719,
  43.327073, 48.005151, 49.773832, 52.970321, 56.446248, 59.347044,
] as const;

const TERMS = 40;
const LOGS = Array.from({ length: TERMS + 1 }, (_, n) => Math.log(Math.max(1, n)));
// Bernoulli-Zahlen B₂ₖ geteilt durch (2k)!
const CORRECTIONS = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000];

/** ζ(σ + it) für 0 < σ < 1 und 0 ≤ t ≤ 60 */
export function zeta(sigma: number, t: number): ZetaPoint {
  let re = 0;
  let im = 0;
  for (let n = 1; n < TERMS; n++) {
    const size = Math.exp(-sigma * LOGS[n]);
    re += size * Math.cos(t * LOGS[n]);
    im -= size * Math.sin(t * LOGS[n]);
  }
  // N⁻ˢ
  const size = Math.exp(-sigma * LOGS[TERMS]);
  const pr = size * Math.cos(t * LOGS[TERMS]);
  const pi = -size * Math.sin(t * LOGS[TERMS]);
  // N¹⁻ˢ / (s − 1) + N⁻ˢ / 2
  const d = (sigma - 1) ** 2 + t * t;
  re += (TERMS * (pr * (sigma - 1) + pi * t)) / d + pr / 2;
  im += (TERMS * (pi * (sigma - 1) - pr * t)) / d + pi / 2;
  // Korrekturen: s · (s+1) · … · N⁻ˢ⁻²ᵏ⁺¹
  let fr = (pr * sigma - pi * t) / TERMS;
  let fi = (pr * t + pi * sigma) / TERMS;
  for (let k = 0; k < CORRECTIONS.length; k++) {
    re += CORRECTIONS[k] * fr;
    im += CORRECTIONS[k] * fi;
    for (const j of [2 * k + 1, 2 * k + 2]) {
      const a = sigma + j;
      const nr = (fr * a - fi * t) / TERMS;
      fi = (fr * t + fi * a) / TERMS;
      fr = nr;
    }
  }
  return [re, im];
}

export function zetaSize(sigma: number, t: number): number {
  return Math.hypot(...zeta(sigma, t));
}

export function spanOf(v: Record<string, number>): number {
  return Math.max(1, Math.min(MAX_T, v.height ?? 40));
}

/** Gewählte Stelle t, begrenzt auf die gezeigte Länge. 0 heißt: Der Punkt läuft von selbst. */
export function probeOf(v: Record<string, number>): number {
  return Math.min(spanOf(v), Math.max(0, v.probe ?? 0));
}

export function onCriticalLine(v: Record<string, number>): boolean {
  return Math.abs((v.sigma ?? 0.5) - 0.5) < 1e-6;
}

export function zerosShown(v: Record<string, number>): number {
  return ZETA_ZEROS.filter((t) => t <= spanOf(v)).length;
}
