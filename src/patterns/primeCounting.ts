/** Primzahlzählung für den Weitblick der Primzahl-Treppe (bis 1,8 Millionen). */
export const NEAR_MAX = 180;
export const FAR_MAX = 4;
const TABLE_MAX = NEAR_MAX * 10 ** FAR_MAX;

let table: Uint32Array | null = null;

/** π(n) aus einer einmalig gesiebten Tabelle; entsteht erst beim ersten Weitblick. */
export function primePi(n: number): number {
  if (!table) {
    const comp = new Uint8Array(TABLE_MAX + 1);
    for (let i = 2; i * i <= TABLE_MAX; i++) {
      if (!comp[i]) for (let m = i * i; m <= TABLE_MAX; m += i) comp[m] = 1;
    }
    table = new Uint32Array(TABLE_MAX + 1);
    for (let i = 2; i <= TABLE_MAX; i++) table[i] = table[i - 1] + (comp[i] ? 0 : 1);
  }
  return table[Math.max(0, Math.min(TABLE_MAX, Math.floor(n)))];
}

const EULER_GAMMA = 0.5772156649015329;
const LI_2 = 1.0451637801174927;

/** Li(x) = ∫₂ˣ dt / ln t über die Reihe des Integrallogarithmus. */
export function offsetLi(x: number): number {
  if (x <= 2) return 0;
  const u = Math.log(x);
  let term = 1;
  let sum = EULER_GAMMA + Math.log(u);
  for (let k = 1; k < 120; k++) {
    term *= u / k;
    const add = term / k;
    sum += add;
    if (add < 1e-10) break;
  }
  return sum - LI_2;
}

export function nearLimit(values: Record<string, number>): number {
  return Math.max(40, Math.min(NEAR_MAX, Math.round(values.limit ?? 100)));
}

export function farZoom(values: Record<string, number>): number {
  return Math.max(0, Math.min(FAR_MAX, values.far ?? 0));
}

/** Sichtbarer Bereich: Nahbereich mal 10 hoch Weitblick. */
export function viewLimit(values: Record<string, number>): number {
  return Math.round(nearLimit(values) * 10 ** farZoom(values));
}

/** 0 = Treppe, 1 = Fehler Li(x) − π(x), 2 = Fehler mit Grenze. */
export function errorMode(values: Record<string, number>): 0 | 1 | 2 {
  const m = Math.round(values.error ?? 0);
  return m === 1 || m === 2 ? m : 0;
}

export const countError = (n: number): number => offsetLi(n) - primePi(n);

/** Ab hier gilt die Schranke von Schoenfeld (1976), sofern die Riemannsche Vermutung stimmt. */
export const BOUND_FROM = 2657;
export const riemannBound = (x: number): number => (Math.sqrt(x) * Math.log(x)) / (8 * Math.PI);

export const formatInt = (n: number): string => Math.round(n).toLocaleString('de-DE');
