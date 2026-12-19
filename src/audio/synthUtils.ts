import { PaletteId, PatternId } from '../patterns/types';

export type SonificationMode = 'ambient' | 'direct' | 'harmony';

export interface SynthState {
  patternId: PatternId;
  values: Record<string, number>;
  paletteId: PaletteId;
  playing: boolean;
}

export interface DroneTarget {
  f0: number;
  f1: number;
  f2: number;
  cutoff: number;
  chimeCut: number;
  droneLevel: number;
}

export interface SynthMotionState {
  lorenzX: number;
  lorenzY: number;
  lorenzZ: number;
  orbit: [number, number, number];
  swing: [number, number, number, number];
  fernStep: number;
  lastPrime: number;
}

export interface ChordNoteSpec {
  freq: number;
  duration?: number;
  peakGain?: number;
  pan?: number;
  harmonicMix?: number;
  delaySec?: number;
}

export interface StepContext {
  patternId: PatternId;
  v: Record<string, number>;
  root: number;
  stepIndex: number;
  sonificationMode: SonificationMode;
  motion: SynthMotionState;
  tempo: (ms: number) => number;
  triggerTone: (
    freq: number,
    duration?: number,
    peakGain?: number,
    pan?: number,
    harmonicMix?: number
  ) => void;
  triggerChord: (notes: ChordNoteSpec[], bassHz?: number) => void;
  setDronePan: (panLeft: number, panRight: number) => void;
}

export interface StepResult {
  nextMs: number;
  readout?: string;
}

export const LYDIAN_PENTATONIC = [
  0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 24,
];
export const FIBONACCI_SEQ = [
  1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377,
];
export const GOLDEN_ANGLE = 137.508;

export const PALETTE_ROOT_HZ: Record<PaletteId, number> = {
  amber: 146.83,
  ocean: 130.81,
  alabaster: 164.81,
  moss: 110.0,
  copper: 138.59,
  crimson: 123.47,
  violet: 155.56,
  indigo: 116.54,
  aurora: 174.61,
  solar: 196.0,
  rose: 185.0,
  obsidian: 110.0,
  // Neon
  cyber: 207.65,
  laser: 220.0,
  electric: 246.94,
  synth: 164.81,
  ultraviolet: 185.0,
  plasma: 233.08,
  // Natur
  forest: 110.0,
  glacier: 174.61,
  desert: 138.59,
  coral: 196.0,
  autumn: 130.81,
  lichen: 123.47,
};

export function midiToHz(baseHz: number, semitones: number): number {
  return baseHz * Math.pow(2, semitones / 12);
}

export function isPrime(num: number): boolean {
  if (num < 2) return false;
  for (let d = 2; d * d <= num; d++) if (num % d === 0) return false;
  return true;
}

export function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export function fitOctave(freq: number, minHz: number, maxHz: number): number {
  let f = freq;
  while (f < minHz) f *= 2;
  while (f > maxHz) f *= 0.5;
  return f;
}

export function plateTone(root: number, n: number, m: number): number {
  return (root * (n * n + m * m)) / 5;
}

export function advanceOrbit(
  motion: SynthMotionState,
  flow: (p: [number, number, number]) => [number, number, number],
  dt: number,
  steps: number
): void {
  let [x, y, z] = motion.orbit;
  for (let k = 0; k < steps; k++) {
    const [dx, dy, dz] = flow([x, y, z]);
    x += dx * dt;
    y += dy * dt;
    z += dz * dt;
    if (!(Math.abs(x) + Math.abs(y) + Math.abs(z) < 120)) {
      [x, y, z] = [0.1, 0, 0];
    }
  }
  motion.orbit = [x, y, z];
}

export function advancePendulum(
  motion: SynthMotionState,
  l2: number,
  m2: number,
  g: number
): number {
  const l1 = 1.75;
  const m1 = 1;
  const dt = 0.004;
  let [a1, a2, w1, w2] = motion.swing;
  for (let k = 0; k < 120; k++) {
    const d = a1 - a2;
    const denom = 2 * m1 + m2 - m2 * Math.cos(2 * d);
    const acc1 =
      (-g * (2 * m1 + m2) * Math.sin(a1) -
        m2 * g * Math.sin(a1 - 2 * a2) -
        2 * Math.sin(d) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(d))) /
      (l1 * denom);
    const acc2 =
      (2 *
        Math.sin(d) *
        (w1 * w1 * l1 * (m1 + m2) +
          g * (m1 + m2) * Math.cos(a1) +
          w2 * w2 * l2 * m2 * Math.cos(d))) /
      (l2 * denom);
    w1 += acc1 * dt;
    w2 += acc2 * dt;
    a1 += w1 * dt;
    a2 += w2 * dt;
  }
  if (!(Math.abs(w1) < 40 && Math.abs(w2) < 60)) {
    [a1, a2, w1, w2] = [2.26, 2.89, 0, 0];
  }
  motion.swing = [a1, a2, w1, w2];
  return Math.sqrt(
    (l1 * w1) ** 2 +
      (l2 * w2) ** 2 +
      2 * l1 * l2 * w1 * w2 * Math.cos(a1 - a2)
  );
}

/**
 * Generates a smooth, lush stereo impulse response for algorithmic reverb
 * without any external audio file dependencies.
 */
export function createReverbImpulse(
  ctx: AudioContext,
  duration = 3.2,
  decay = 2.6
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * duration);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env =
        Math.min(1, i / (sampleRate * 0.015)) * Math.pow(1 - t, decay);
      const white = Math.random() * 2 - 1;
      lastOut = lastOut * 0.72 + white * 0.28;
      data[i] = lastOut * env;
    }
  }
  return impulse;
}
