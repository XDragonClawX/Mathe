/**
 * Amplituden des Fourier-Modells an einer Stelle.
 * `terms` = 0: die acht frei gemischten Töne h1 … h8.
 * `terms` ≥ 1: so viele Glieder der Rechteck-Reihe sin(x) + sin(3x)/3 + sin(5x)/5 + …
 */
export const MAX_SERIES_TERMS = 50;

export interface Harmonic { k: number; amp: number }

export function seriesTerms(values: Record<string, number>): number {
  return Math.max(0, Math.min(MAX_SERIES_TERMS, Math.round(values.terms ?? 0)));
}

export function fourierHarmonics(values: Record<string, number>): Harmonic[] {
  const terms = seriesTerms(values);
  if (terms > 0) {
    return Array.from({ length: terms }, (_, i) => ({ k: 2 * i + 1, amp: 1 / (2 * i + 1) }));
  }
  return Array.from({ length: 8 }, (_, i) => ({ k: i + 1, amp: values[`h${i + 1}`] ?? 0 }));
}

/** Amplitude des k-ten Obertons, für Klang und Diagramm (k = 1 … 8). */
export function harmonicAmp(values: Record<string, number>, k: number): number {
  const terms = seriesTerms(values);
  if (terms === 0) return values[`h${k}`] ?? 0;
  return k % 2 === 1 && (k + 1) / 2 <= terms ? 1 / k : 0;
}
