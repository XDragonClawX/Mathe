import {
  fitOctave,
  isPrime,
  LYDIAN_PENTATONIC,
  midiToHz,
} from './synthUtils';

export interface PrimeFactorPower {
  factor: number;
  exp: number;
}

export interface ChordNote {
  freq: number;
  duration: number;
  peakGain: number;
  pan: number;
  harmonicMix: number;
  delaySec: number;
}

export interface HarmonyChordPlan {
  notes: ChordNote[];
  bassHz: number;
  degreeLabel: string;
  qualityLabel: string;
  factorLabel: string;
  readout: string;
  isPrimeValue: boolean;
}

export function factorizePrimePowers(n: number): PrimeFactorPower[] {
  const out: PrimeFactorPower[] = [];
  let rem = Math.max(1, Math.floor(n));
  for (let d = 2; d * d <= rem; d++) {
    if (rem % d === 0) {
      let exp = 0;
      while (rem % d === 0) {
        rem /= d;
        exp++;
      }
      out.push({ factor: d, exp });
    }
  }
  if (rem > 1) out.push({ factor: rem, exp: 1 });
  return out;
}

const SUPERSCRIPTS: Record<number, string> = {
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
};

export function formatFactorizationCompact(parts: PrimeFactorPower[]): string {
  if (parts.length === 0) return '1';
  return parts
    .map(({ factor, exp }) =>
      exp > 1 ? `${factor}${SUPERSCRIPTS[exp] ?? `^${exp}`}` : String(factor)
    )
    .join('·');
}

// Interval mapping of prime factors inside a chord voicing (in semitones)
const FACTOR_INTERVAL: Record<number, number> = {
  2: 0, // Grundton / Oktave
  3: 7, // reine Quinte
  5: 4, // große Terz
  7: 11, // große Septime (lydisch strahlend)
  11: 6, // #11 / Tritonus-Schimmer
  13: 9, // Sexte / Tredezime
  17: 2, // None
  19: 14, // hohe None
};

function factorToSemitone(p: number): number {
  if (p in FACTOR_INTERVAL) return FACTOR_INTERVAL[p];
  return LYDIAN_PENTATONIC[p % LYDIAN_PENTATONIC.length];
}

interface DegreeSpec {
  roman: string;
  rootSemi: number;
  baseIntervals: number[];
  quality: string;
}

const GAP_DEGREES: DegreeSpec[] = [
  { roman: 'I', rootSemi: 0, baseIntervals: [0, 7, 14], quality: 'add9' },
  { roman: 'IV', rootSemi: 5, baseIntervals: [0, 4, 7, 11], quality: 'maj7' },
  { roman: 'V', rootSemi: 7, baseIntervals: [0, 5, 7, 14], quality: 'sus9' },
  { roman: 'vi', rootSemi: 9, baseIntervals: [0, 3, 7, 14], quality: 'm9' },
  { roman: 'ii', rootSemi: 2, baseIntervals: [0, 3, 7, 10], quality: 'm7' },
  { roman: 'iii', rootSemi: 4, baseIntervals: [0, 3, 7, 10], quality: 'm7' },
  { roman: '♭VII', rootSemi: 10, baseIntervals: [0, 4, 7, 14], quality: 'add9' },
];

/**
 * Selects a diatonic/modal chord degree from a prime gap or geometric distance.
 */
export function selectDegreeFromGap(gap: number, stepIndex: number): DegreeSpec {
  const g = Math.max(0, Math.round(Math.abs(gap)));
  if (g === 2) return GAP_DEGREES[1]; // Twin gap -> luminous IVmaj7
  if (g === 4) return GAP_DEGREES[2]; // Cousin gap -> bright Vsus9
  if (g === 6) return GAP_DEGREES[3]; // Sexy gap -> warm vim9
  if (g === 8 || g === 10) return GAP_DEGREES[4]; // ii m7
  if (g >= 12) return GAP_DEGREES[g % 2 === 0 ? 5 : 6]; // iii m7 / bVII add9
  // For g = 0, 1, or odd/scaled distances, rotate calmly through the cadence
  const cycle = [0, 1, 3, 2, 4, 1, 0];
  return GAP_DEGREES[cycle[(stepIndex + g) % cycle.length]];
}

/**
 * Builds a warmly voice-led chord from an integer's prime factorization and
 * a gap/distance value (e.g. prime gap or spatial spacing).
 */
export function buildPrimeFactorChord(
  nRaw: number,
  gap: number,
  rootHz: number,
  stepIndex: number,
  opts?: {
    duration?: number;
    gainScale?: number;
    strumSec?: number;
    labelPrefix?: string;
    gapLabel?: string;
    forceTwin?: boolean;
  }
): HarmonyChordPlan {
  const n = Math.max(1, Math.round(nRaw));
  const dur = opts?.duration ?? 3.6;
  const gainScale = opts?.gainScale ?? 1.0;
  const strumSec = opts?.strumSec ?? 0.042;

  const deg = opts?.forceTwin
    ? GAP_DEGREES[stepIndex % 2 === 0 ? 1 : 0] // IVmaj7 <-> Iadd9 luminous cadence
    : selectDegreeFromGap(gap, stepIndex);
  const chordRoot = midiToHz(rootHz, deg.rootSemi);
  const bassHz = fitOctave(chordRoot * 0.5, rootHz * 0.48, rootHz * 0.96);

  const primeFlag = n >= 2 && isPrime(n);
  const parts = n >= 2 ? factorizePrimePowers(n) : [];
  const factorLabel = n <= 1 ? '1' : formatFactorizationCompact(parts);

  // Deduplicate semitone classes while retaining multiplicity warmth
  const semiMap = new Map<number, number>(); // semiClass -> max exp
  if (primeFlag) {
    // Prime numbers keep a pure crystalline triad core (1 - 5 - 9) with clean sine overtone
    semiMap.set(0, 1);
    semiMap.set(7, 1);
    semiMap.set(deg.rootSemi === 5 ? 11 : 14, 1);
  } else if (n <= 1) {
    deg.baseIntervals.slice(0, 3).forEach((s) => semiMap.set(s % 12, 1));
  } else {
    // Seed with root & factor-derived intervals so factorization shapes the harmony
    semiMap.set(0, 1);
    for (const { factor, exp } of parts) {
      const semi = factorToSemitone(factor) % 12;
      const prev = semiMap.get(semi) ?? 0;
      if (exp > prev) semiMap.set(semi, exp);
    }
    // Pad thin chords (e.g. prime powers 4=2², 9=3²) with a gentle diatonic tone from the gap degree
    for (const fallbackSemi of deg.baseIntervals) {
      if (semiMap.size >= 4) break;
      const cls = fallbackSemi % 12;
      if (!semiMap.has(cls)) semiMap.set(cls, 1);
    }
  }

  const orderedSemis = Array.from(semiMap.entries())
    .sort((a, b) => a[0] - b[0])
    .slice(0, 5);

  const count = orderedSemis.length + 1; // +1 for warm bass foundation
  const voiceGain = (0.095 / Math.sqrt(Math.max(2, count))) * gainScale;
  const notes: ChordNote[] = [
    {
      freq: bassHz,
      duration: dur * 1.12,
      peakGain: voiceGain * 1.08,
      pan: 0,
      harmonicMix: primeFlag ? 0.04 : 0.14,
      delaySec: 0,
    },
  ];

  orderedSemis.forEach(([semi, exp], idx) => {
    // Voice-lead smoothly around [rootHz * 0.82, rootHz * 2.35]
    const rawFreq = midiToHz(chordRoot, semi + (idx >= 3 ? 12 : 0));
    const freq = fitOctave(rawFreq, rootHz * 0.82, rootHz * 2.35);
    const spread =
      orderedSemis.length > 1
        ? (idx / (orderedSemis.length - 1) - 0.5) * 0.88
        : 0;
    notes.push({
      freq,
      duration: dur * (0.94 + idx * 0.04),
      peakGain: voiceGain * (idx === orderedSemis.length - 1 ? 0.92 : 0.98),
      pan: spread,
      // Primes ring with pure sine transparency; higher exponents warm up the spectrum
      harmonicMix: primeFlag ? 0.0 : Math.min(0.42, 0.14 + (exp - 1) * 0.11),
      delaySec: (idx + 1) * strumSec,
    });
  });

  const qualityLabel = opts?.forceTwin
    ? 'Zwilling-Kadenz'
    : primeFlag
      ? 'rein'
      : deg.quality;
  const prefix = opts?.labelPrefix ? `${opts.labelPrefix} · ` : '';
  const gapStr =
    opts?.gapLabel ?? (gap > 0 ? `Δ${Math.round(gap)}` : 'Basis');
  const head = primeFlag ? `${n} prim` : `${n} = ${factorLabel}`;

  return {
    notes,
    bassHz,
    degreeLabel: deg.roman,
    qualityLabel,
    factorLabel,
    isPrimeValue: primeFlag,
    readout: `${prefix}${head} · ${gapStr} · ${deg.roman} ${qualityLabel}`,
  };
}

/**
 * Generates a harmonic chord step directly from a normalized spatial or
 * parameter distance in [0, 1] (used for Fibonacci sphere, orbits, and any model).
 */
export function buildDistanceChord(
  distance01: number,
  rootHz: number,
  stepIndex: number,
  opts?: {
    duration?: number;
    gainScale?: number;
    label?: string;
    gapDisplay?: string;
    integerSeed?: number;
  }
): HarmonyChordPlan {
  const d = Math.max(0, Math.min(1, distance01));
  // Quantize distance onto meaningful gap buckets (2 -> bright twin IV, 4 -> V, 6 -> vi, 8 -> ii, 12 -> iii)
  const gapBuckets = [0, 2, 4, 6, 8, 12];
  const bucketIdx = Math.min(gapBuckets.length - 1, Math.floor(d * gapBuckets.length));
  const virtualGap = gapBuckets[bucketIdx];
  const seed = opts?.integerSeed ?? (stepIndex % 24) + 2;

  return buildPrimeFactorChord(seed, virtualGap, rootHz, stepIndex, {
    duration: opts?.duration ?? 3.8,
    gainScale: opts?.gainScale ?? 0.96,
    strumSec: 0.048,
    labelPrefix: opts?.label,
    gapLabel: opts?.gapDisplay ?? `d=${d.toFixed(2).replace('.', ',')}`,
  });
}

/**
 * Finds the next prime number strictly greater than n (bounded for safety).
 */
export function nextPrimeAfter(n: number, maxVal = 2000): number {
  let cand = Math.max(2, Math.floor(n) + 1);
  if (cand > 2 && cand % 2 === 0) cand++;
  while (cand <= maxVal) {
    if (isPrime(cand)) return cand;
    cand += cand === 2 ? 1 : 2;
  }
  return Math.max(2, Math.floor(n));
}

/**
 * Builds the chord sequence index array of primes up to limit for smooth harmonic traversal.
 */
export function primesUpTo(limit: number): number[] {
  const lim = Math.max(5, Math.min(400, Math.floor(limit)));
  const out: number[] = [];
  for (let n = 2; n <= lim; n++) {
    if (isPrime(n)) out.push(n);
  }
  return out;
}
