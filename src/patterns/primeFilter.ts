import type { ParamDef, PatternId } from './schema';

export type PrimeFilterMode = 0 | 1 | 2; // 0 = Alle, 1 = Primfaktor, 2 = Zwillinge

export const PRIME_FILTER_FACTORS = [2, 3, 5, 7, 11, 13, 17, 19] as const;
export type PrimeFilterFactor = (typeof PRIME_FILTER_FACTORS)[number];

export const PRIME_FILTER_MODES: ReadonlyArray<{
  mode: PrimeFilterMode;
  label: string;
}> = [
  { mode: 0, label: 'Alle' },
  { mode: 1, label: 'Primfaktor' },
  { mode: 2, label: 'Zwillinge' },
];

export const PRIME_FACTOR_HEX: Record<number, string> = {
  2: '#5a92ff',
  3: '#ff6b7a',
  5: '#ffb54a',
  7: '#42e3b0',
  11: '#c084fc',
  13: '#5de0f5',
  17: '#f472b6',
  19: '#a3e635',
};

export function primeFactorHex(p: number): string {
  return PRIME_FACTOR_HEX[p] ?? '#5de0f5';
}

export const TWIN_GOLD_HEX = '#ffd166';

export const PRIME_FILTER_SPECS: ReadonlyArray<
  Pick<ParamDef, 'key' | 'min' | 'max' | 'step' | 'defaultValue'>
> = [
  { key: 'filterMode', min: 0, max: 2, step: 1, defaultValue: 0 },
  { key: 'filterFactor', min: 2, max: 19, step: 1, defaultValue: 2 },
];

export function supportsPrimeFilter(id: PatternId): boolean {
  return id === 'primeCount' || id === 'sieve' || id === 'ulam';
}

export function snapPrimeFactor(raw: number | undefined): PrimeFilterFactor {
  const val = typeof raw === 'number' && Number.isFinite(raw) ? raw : 2;
  let best: PrimeFilterFactor = PRIME_FILTER_FACTORS[0];
  let bestDist = Infinity;
  for (const p of PRIME_FILTER_FACTORS) {
    const d = Math.abs(val - p);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

export function readPrimeFilter(values: Record<string, number>): {
  mode: PrimeFilterMode;
  factor: PrimeFilterFactor;
} {
  const m = Math.round(values.filterMode ?? 0);
  const mode: PrimeFilterMode = m === 1 || m === 2 ? m : 0;
  const factor = snapPrimeFactor(values.filterFactor);
  return { mode, factor };
}

export function isPrimeSimple(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const lim = Math.floor(Math.sqrt(n));
  for (let d = 3; d <= lim; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

export function buildTwinFlags(limit: number): Uint8Array {
  const prime = new Uint8Array(limit + 3);
  for (let i = 2; i <= limit + 2; i++) prime[i] = isPrimeSimple(i) ? 1 : 0;
  const twin = new Uint8Array(limit + 1);
  for (let n = 3; n <= limit; n++) {
    if (prime[n] && (prime[n - 2] || (n + 2 <= limit && prime[n + 2]))) {
      twin[n] = 1;
    }
  }
  return twin;
}

export function listTwinPairs(limit: number): Array<[number, number]> {
  const pairs: Array<[number, number]> = [];
  for (let p = 3; p + 2 <= limit; p += 2) {
    if (isPrimeSimple(p) && isPrimeSimple(p + 2)) {
      pairs.push([p, p + 2]);
    }
  }
  return pairs;
}

export function formatTwinSummary(pairs: Array<[number, number]>, maxShown = 6): string {
  if (pairs.length === 0) return 'keine Paare im Bereich';
  const head = pairs
    .slice(0, maxShown)
    .map(([a, b]) => `(${a},${b})`)
    .join(' ');
  return pairs.length > maxShown ? `${head} …` : head;
}

export function primeLimitFor(id: PatternId, values: Record<string, number>): number {
  if (id === 'ulam') {
    const size = Math.max(19, Math.min(51, Math.round(values.size ?? 35)));
    return size * size;
  }
  if (id === 'sieve') {
    return Math.max(36, Math.min(400, Math.round(values.limit ?? 100)));
  }
  return Math.max(40, Math.min(180, Math.round(values.limit ?? 100)));
}
