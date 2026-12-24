import { blockCount, exponentOf } from '../../patterns/blockSeries';
import { probeOf, spanOf, zeta } from '../../patterns/zeta';
import { SHAPE_RADIUS, stretchAt } from '../../patterns/conformal';
import { harmonicAmp } from '../../patterns/fourierSeries';
import { PatternId } from '../../patterns/types';
import {
  listTwinPairs,
  primeLimitFor,
  readPrimeFilter,
} from '../../patterns/primeFilter';
import {
  formatCompactNumber,
  liveEquation2DStats,
} from '../../utils/equation2dStore';
import {
  buildDistanceChord,
  buildPrimeFactorChord,
  primesUpTo,
} from '../primeHarmony';
import {
  advanceOrbit,
  advancePendulum,
  DroneTarget,
  FIBONACCI_SEQ,
  fitOctave,
  gcd,
  GOLDEN_ANGLE,
  isPrime,
  LYDIAN_PENTATONIC,
  midiToHz,
  plateTone,
  SonificationMode,
  StepContext,
  StepResult,
} from '../synthUtils';

const FACTOR_SEMITONES: Record<number, number> = {
  2: 0,
  3: 7,
  5: 4,
  7: 14,
  11: 6,
  13: 11,
};

function factorizePrimePowers(n: number): Array<{ factor: number; exp: number }> {
  const out: Array<{ factor: number; exp: number }> = [];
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

function formatFactorization(parts: Array<{ factor: number; exp: number }>): string {
  const sup: Record<number, string> = { 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸' };
  return parts
    .map(({ factor, exp }) =>
      exp > 1 ? `${factor}${sup[exp] ?? `^${exp}`}` : String(factor)
    )
    .join('·');
}

function factorSemitone(p: number): number {
  if (p in FACTOR_SEMITONES) return FACTOR_SEMITONES[p];
  return LYDIAN_PENTATONIC[p % LYDIAN_PENTATONIC.length];
}

function triggerPrimeOrChord(
  n: number,
  nMax: number,
  root: number,
  triggerTone: StepContext['triggerTone'],
  panOverride?: number
): { prim: boolean; readout: string } {
  const panBase =
    panOverride ?? Math.max(-0.85, Math.min(0.85, (n / Math.max(2, nMax) - 0.5) * 1.15));

  if (n <= 1) {
    const f = root * 0.5;
    triggerTone(f, 0.55, 0.04, panBase, 0.15);
    return { prim: false, readout: `1 · Einheit (weder prim noch zusammengesetzt)` };
  }

  if (isPrime(n)) {
    const semi = LYDIAN_PENTATONIC[n % LYDIAN_PENTATONIC.length];
    const freq = midiToHz(root * 2, semi);
    // Single pure sine tone (harmonicMix = 0) so primes ring crystal-clear
    triggerTone(freq, 2.25, 0.092, panBase, 0.0);
    return {
      prim: true,
      readout: `${n} ist prim · reiner Ton · ${Math.round(freq)} Hz`,
    };
  }

  const parts = factorizePrimePowers(n);
  const voices: Array<{ freq: number; mix: number }> = [];
  for (const { factor, exp } of parts) {
    const freq = midiToHz(root, factorSemitone(factor));
    voices.push({ freq, mix: Math.min(0.55, 0.3 + (exp - 1) * 0.09) });
    if (voices.length >= 4) break;
  }
  // Ensure prime powers (e.g. 4 = 2², 9 = 3²) still sound unmistakably like a chord
  if (voices.length === 1) {
    const base = voices[0];
    voices.push({ freq: base.freq * 1.5, mix: 0.34 });
  }

  const gain = 0.072 / Math.sqrt(voices.length);
  const count = voices.length;
  voices.forEach((voice, idx) => {
    const spread = count > 1 ? (idx / (count - 1) - 0.5) * 0.72 : 0;
    const pan = Math.max(-0.95, Math.min(0.95, panBase * 0.55 + spread));
    triggerTone(voice.freq, 1.25, gain, pan, voice.mix);
  });

  return {
    prim: false,
    readout: `${n} = ${formatFactorization(parts)} · Akkord (${count} Stimmen)`,
  };
}

function triggerFilteredPrimeStep(
  patternId: 'ulam' | 'sieve' | 'primeCount',
  v: Record<string, number>,
  root: number,
  i: number,
  triggerTone: StepContext['triggerTone'],
  tempo: StepContext['tempo']
): StepResult | null {
  const { mode, factor } = readPrimeFilter(v);
  if (mode === 0) return null;

  const limit = primeLimitFor(patternId, v);

  if (mode === 2) {
    const pairs = listTwinPairs(limit);
    if (pairs.length === 0) {
      return {
        nextMs: tempo(650),
        readout: `Zwillinge · keine Paare ≤ ${limit}`,
      };
    }
    const [a, b] = pairs[i % pairs.length];
    const freqA = midiToHz(root * 2, LYDIAN_PENTATONIC[a % LYDIAN_PENTATONIC.length]);
    const freqB = midiToHz(root * 2, LYDIAN_PENTATONIC[b % LYDIAN_PENTATONIC.length]);
    // Pure sine pair with crisp stereo spread for twin primes
    triggerTone(freqA, 2.35, 0.072, -0.38, 0.0);
    triggerTone(freqB, 2.35, 0.072, 0.38, 0.0);
    return {
      nextMs: tempo(640),
      readout: `Zwillinge (${a}, ${b}) · ${Math.round(freqA)}/${Math.round(freqB)} Hz`,
    };
  }

  // mode === 1: Primfaktor-Filter
  const maxK = Math.max(2, Math.floor(limit / factor));
  const useBasePrime = i % 4 === 0;
  const sampleN = useBasePrime ? factor : factor * (2 + (i % Math.max(1, maxK - 1)));
  const pan = Math.sin(sampleN * 0.45) * 0.55;
  if (useBasePrime) {
    const freq = midiToHz(root * 2, factorSemitone(factor));
    triggerTone(freq, 2.25, 0.092, pan, 0.0);
    return {
      nextMs: tempo(540),
      readout: `Faktor p=${factor} · prim · ${Math.round(freq)} Hz`,
    };
  }
  const { readout } = triggerPrimeOrChord(sampleN, limit, root, triggerTone, pan);
  return {
    nextMs: tempo(380),
    readout: `Vielfaches von ${factor} · ${readout}`,
  };
}

const HARMONY_SPECIALIZED_PATTERNS = new Set<PatternId>([
  'fibonacci',
  'fibSphere',
  'ulam',
  'sieve',
  'primeCount',
]);

function triggerHarmonyPrimeStep(
  patternId: 'ulam' | 'sieve' | 'primeCount',
  v: Record<string, number>,
  root: number,
  i: number,
  motion: StepContext['motion'],
  triggerChord: StepContext['triggerChord'],
  tempo: StepContext['tempo']
): StepResult {
  const { mode, factor } = readPrimeFilter(v);
  const limit = primeLimitFor(patternId, v);

  // Filter: Zwillinge -> alternating twin-prime cadence (Δ2)
  if (mode === 2) {
    const pairs = listTwinPairs(limit);
    if (pairs.length === 0) {
      return { nextMs: tempo(1200), readout: `Zwillinge · keine Paare ≤ ${limit}` };
    }
    const [a, b] = pairs[i % pairs.length];
    const plan = buildPrimeFactorChord(a, 2, root, i, {
      duration: 4.1,
      strumSec: 0.055,
      forceTwin: true,
      labelPrefix: `(${a}, ${b})`,
      gapLabel: 'Δ2',
    });
    triggerChord(plan.notes, plan.bassHz);
    return {
      nextMs: tempo(1680),
      readout: plan.readout,
    };
  }

  // Filter: Primfaktor p -> p (pure core) and multiples k·p with gap = p
  if (mode === 1) {
    const maxK = Math.max(2, Math.floor(limit / factor));
    const useBase = i % 4 === 0;
    const sampleN = useBase ? factor : factor * (2 + (i % Math.max(1, maxK - 1)));
    const plan = buildPrimeFactorChord(sampleN, factor, root, i, {
      duration: 3.9,
      strumSec: 0.048,
      labelPrefix: `p=${factor}`,
      gapLabel: `Δ${factor}`,
    });
    triggerChord(plan.notes, plan.bassHz);
    return {
      nextMs: tempo(useBase ? 1750 : 1480),
      readout: plan.readout,
    };
  }

  // Default primeCount: traverse primes with exact prime gaps p_k - p_{k-1}
  if (patternId === 'primeCount') {
    const primes = primesUpTo(limit);
    const pVal = Math.round(v.probe ?? 0);
    if (pVal >= 2) {
      const n = Math.min(limit, pVal);
      const gap = Math.max(0, n - motion.lastPrime);
      if (isPrime(n)) motion.lastPrime = n;
      const plan = buildPrimeFactorChord(n, gap || 2, root, i, {
        duration: 4.0,
        strumSec: 0.05,
        labelPrefix: `Sonde`,
      });
      triggerChord(plan.notes, plan.bassHz);
      return { nextMs: tempo(1700), readout: plan.readout };
    }
    const idx = i % Math.max(1, primes.length);
    const curP = primes[idx] ?? 2;
    const prevP = idx > 0 ? primes[idx - 1] : 2;
    const gap = Math.max(1, curP - prevP);
    motion.lastPrime = curP;
    const plan = buildPrimeFactorChord(curP, gap, root, i, {
      duration: 4.1,
      strumSec: 0.052,
      gapLabel: `Δ${gap}`,
    });
    triggerChord(plan.notes, plan.bassHz);
    return { nextMs: tempo(1650), readout: plan.readout };
  }

  // Default sieve: active sieving prime vs its eliminated multiples
  if (patternId === 'sieve') {
    const pStep = Math.round(v.primeStep ?? 0);
    const activeP = pStep >= 2 && isPrime(pStep) ? pStep : [2, 3, 5, 7][Math.floor(i / 2) % 4];
    const useBase = i % 4 === 0;
    const sampleN = useBase
      ? activeP
      : activeP * (2 + (i % Math.max(2, Math.floor(limit / activeP) - 1)));
    const plan = buildPrimeFactorChord(sampleN, activeP, root, i, {
      duration: 3.85,
      strumSec: 0.048,
      labelPrefix: `Sieb p=${activeP}`,
      gapLabel: `Δ${activeP}`,
    });
    triggerChord(plan.notes, plan.bassHz);
    return { nextMs: tempo(useBase ? 1720 : 1480), readout: plan.readout };
  }

  // Default ulam: walk 1..total with gap since last prime
  const num = (i % limit) + 1;
  const gap = Math.max(1, Math.abs(num - motion.lastPrime));
  if (isPrime(num)) motion.lastPrime = num;
  const plan = buildPrimeFactorChord(num, gap, root, i, {
    duration: isPrime(num) ? 4.2 : 3.5,
    strumSec: 0.046,
    gapLabel: `Δ${gap}`,
  });
  triggerChord(plan.notes, plan.bassHz);
  return {
    nextMs: tempo(isPrime(num) ? 1780 : 1420),
    readout: plan.readout,
  };
}

export function computeNatureChaosDrone(
  patternId: PatternId,
  v: Record<string, number>,
  root: number,
  sonificationMode: SonificationMode
): DroneTarget | null {
  switch (patternId) {
    case 'fibonacci': {
      const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
      const detuneHz = angleDist * 0.85;
      const domeNorm = ((v.dome ?? 0.85) + 1.0) / 3.2;
      if (sonificationMode === 'direct') {
        const phi = 1.61803398875;
        return {
          f0: root * 0.5,
          f1: root + detuneHz,
          f2: root * phi + detuneHz * 0.5,
          cutoff: 920 + domeNorm * 950,
          chimeCut: 2600,
          droneLevel: 0.22,
        };
      }
      return {
        f0: root * 0.5,
        f1: root + detuneHz,
        f2: root * 1.61803398875 * 0.75 + detuneHz * 0.5,
        cutoff: 420 + domeNorm * 720,
        chimeCut: 1500 + domeNorm * 1400 - Math.min(400, angleDist * 55),
        droneLevel: 0.19,
      };
    }

    case 'fibSphere': {
      const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
      const morph = v.morph ?? 0;
      return {
        f0: root * 0.5,
        f1: root + angleDist * 0.65,
        f2: root * (1.61803398875 * (1 - morph * 0.12) * 0.75),
        cutoff: 500 + (1 - morph) * 520,
        chimeCut: 2400 - morph * 750,
        droneLevel: 0.16,
      };
    }

    case 'nautilus': {
      const growth = v.growth ?? 0.176;
      const pitch = v.pitch ?? 0.45;
      const ratio = Math.exp(growth * 2.2);
      return {
        f0: root * 0.5,
        f1: root * Math.min(2.0, Math.max(1.0, ratio * 0.85)),
        f2: root * 1.5,
        cutoff: 480 + ((pitch + 1.4) / 3.4) * 900,
        chimeCut: 1800 + ((pitch + 1.4) / 3.4) * 1400,
        droneLevel: 0.22,
      };
    }

    case 'wave': {
      const amp = v.amplitude ?? 1.35;
      const freq = v.frequency ?? 1.75;
      const sym = Math.max(0, Math.round(v.symmetry ?? 3));
      const symRatio = 1 + (sym % 5) * 0.25;
      return {
        f0: root * 0.5,
        f1: root * (0.85 + freq * 0.15),
        f2: root * symRatio,
        cutoff: 380 + amp * 340,
        chimeCut: 1600 + amp * 420,
        droneLevel: 0.24 + Math.min(0.1, amp * 0.03),
      };
    }

    case 'lissajous': {
      const a = Math.max(1, Math.round(v.freqA ?? 3));
      const b = Math.max(1, Math.round(v.freqB ?? 4));
      const c = Math.max(1, Math.round(v.freqC ?? 5));
      const phaseDeg = v.phase ?? 52;
      const base = root * 0.34;
      const beat = (phaseDeg / 180) * 1.8;
      return {
        f0: fitOctave(base * a, root * 0.5, root * 1.1),
        f1: fitOctave(base * b, root * 0.85, root * 2.2) + beat * 0.5,
        f2: fitOctave(base * c, root * 1.1, root * 2.8) - beat * 0.4,
        cutoff: 720 + (phaseDeg / 180) * 620,
        chimeCut: 2200,
        droneLevel: 0.3,
      };
    }

    case 'lorenz': {
      const sigma = v.sigma ?? 10;
      const rho = v.rho ?? 28;
      const beta = v.beta ?? 2.67;
      return {
        f0: root * 0.5,
        f1: root * (0.9 + (sigma / 20) * 0.35),
        f2: root * (1.2 + (beta / 5) * 0.55),
        cutoff: 360 + ((rho - 14) / 26) * 840,
        chimeCut: 1500 + ((rho - 14) / 26) * 1400,
        droneLevel: 0.25,
      };
    }

    case 'rose': {
      const petals = Math.round(v.petals ?? 6);
      const layers = Math.round(v.layers ?? 8);
      const open = v.openness ?? 0.95;
      return {
        f0: root * 0.5,
        f1: root * (petals % 2 === 0 ? 1.25 : 1.333),
        f2: root * (1.5 + layers * 0.025),
        cutoff: 450 + open * 680,
        chimeCut: 1700 + open * 1100,
        droneLevel: 0.18,
      };
    }

    case 'fourier': {
      const freqMul = v.frequency ?? 1.0;
      const amp = v.amplitude ?? 1.25;
      const helix = v.helix ?? 0.45;
      return {
        f0: root * 0.5 * freqMul,
        f1: root * freqMul,
        f2: root * freqMul,
        cutoff: 950 + helix * 1450,
        chimeCut: 2600,
        droneLevel: 0.22 + Math.min(0.12, amp * 0.06),
      };
    }

    case 'torusknot': {
      const p = Math.max(1, Math.round(v.p ?? 3));
      const q = Math.max(1, Math.round(v.q ?? 5));
      return {
        f0: root * 0.5,
        f1: fitOctave(root * (p / Math.max(1, q)) * 2, root * 0.75, root * 2),
        f2: fitOctave(root * (q / Math.max(1, p)), root, root * 2.5),
        cutoff: 520 + (v.tube ?? 0.17) * 1800,
        chimeCut: 2100,
        droneLevel: 0.22,
      };
    }

    case 'mobius': {
      const twists = Math.max(1, Math.round(v.twists ?? 1));
      const width = v.width ?? 1.2;
      return {
        f0: root * 0.5,
        f1: root * (twists % 2 === 1 ? 1.189 : 1.25),
        f2: root * (1.5 + twists * 0.04),
        cutoff: 420 + width * 380,
        chimeCut: 1850,
        droneLevel: 0.2,
      };
    }

    case 'superformula': {
      const m = Math.max(2, Math.round(v.symmetry ?? 6));
      const n1 = v.n1 ?? 0.85;
      return {
        f0: root * 0.5,
        f1: fitOctave(root * (1 + (m % 5) * 0.125), root, root * 2),
        f2: root * (1.5 + Math.min(0.5, 0.25 / Math.max(0.35, n1))),
        cutoff: 500 + Math.min(1100, (v.n2 ?? 1.85) * 320),
        chimeCut: 2300,
        droneLevel: 0.21,
      };
    }

    case 'lsystem': {
      const gens = Math.round(v.generations ?? 5);
      const growth = v.growth ?? 1.0;
      return {
        f0: root * 0.5,
        f1: root * (1.2 + gens * 0.04),
        f2: root * 1.5,
        cutoff: 380 + growth * 920,
        chimeCut: 1500 + growth * 1200,
        droneLevel: 0.19,
      };
    }

    case 'helix': {
      const turns = v.turns ?? 2.6;
      const rad = v.radius ?? 1.55;
      return {
        f0: root * 0.5,
        f1: root * 1.25,
        f2: root * (1.5 + (turns - 1.2) * 0.08),
        cutoff: 480 + rad * 380,
        chimeCut: 2250,
        droneLevel: 0.22,
      };
    }

    case 'hyperboloid': {
      const twist = v.twist ?? 112;
      return {
        f0: root * 0.5,
        f1: root * (1.0 + (twist / 180) * 0.5),
        f2: root * 1.5,
        cutoff: 460 + (v.waist ?? 2.35) * 280,
        chimeCut: 2150,
        droneLevel: 0.2,
      };
    }

    case 'platonic': {
      const order = Math.max(0, Math.min(3, Math.round(v.order ?? 2)));
      const ratios = [1.333, 1.5, 1.618, 1.75];
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * ratios[order],
        cutoff: 620 + (v.detail ?? 1) * 380,
        chimeCut: 2400,
        droneLevel: 0.23,
      };
    }

    case 'piRoll':
    case 'pi':
    case 'piArea': {
      const n = Math.max(3, Math.round(v.polygon ?? v.slices ?? 10));
      return {
        f0: root * 0.5,
        f1: root * (Math.PI / 2),
        f2: root * 1.5,
        cutoff: 460 + Math.min(1100, n * 18),
        chimeCut: 2200,
        droneLevel: 0.18,
      };
    }

    case 'chladni': {
      const tone = plateTone(root, v.modeN ?? 2, v.modeM ?? 5);
      const f1 = fitOctave(tone, root, root * 2);
      return {
        f0: root * 0.5,
        f1,
        f2: f1 + 1.2 + (v.amp ?? 0.55) * 3,
        cutoff: 460 + (v.amp ?? 0.55) * 620,
        chimeCut: 2900,
        droneLevel: v.modeN === v.modeM ? 0.06 : 0.2,
      };
    }

    case 'growth': {
      const rate = v.rate ?? 0.32;
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1 + rate),
        cutoff: 440 + rate * 1100,
        chimeCut: 2300,
        droneLevel: 0.18,
      };
    }

    case 'ulam':
      return {
        f0: root * 0.5,
        f1: root * 0.75,
        f2: root,
        cutoff: 380 + (v.height ?? 1.15) * 180,
        chimeCut: 3000,
        droneLevel: 0.12,
      };

    case 'sieve': {
      const step = Math.round(v.primeStep ?? 0);
      return {
        f0: root * 0.5,
        f1: root * (step > 0 ? 0.667 + (step % 5) * 0.04 : 0.75),
        f2: root * 1.0,
        cutoff: 420 + (v.layout ?? 0) * 260,
        chimeCut: 2900,
        droneLevel: 0.12,
      };
    }

    case 'primeCount': {
      const n = Math.max(40, Math.min(180, Math.round(v.limit ?? 100)));
      return {
        f0: root * 0.5,
        f1: root * 0.75,
        f2: root * (1.0 + (n - 40) / 700),
        cutoff: 390 + (v.curves ?? 2) * 140,
        chimeCut: 3100,
        droneLevel: 0.12,
      };
    }

    case 'rossler': {
      const c = v.c ?? 5.7;
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.2 + (c - 3.5) * 0.06),
        cutoff: 420 + c * 65,
        chimeCut: 2100,
        droneLevel: 0.2,
      };
    }

    case 'aizawa':
      return {
        f0: root * 0.5,
        f1: root * (1 + (v.e ?? 0.25) * 0.5),
        f2: root * 1.5,
        cutoff: 380 + (v.a ?? 0.95) * 420,
        chimeCut: 2500,
        droneLevel: 0.19,
      };

    case 'pendulum': {
      const omega = Math.sqrt((v.gravity ?? 9.8) / (v.length2 ?? 1.25));
      return {
        f0: root * 0.5,
        f1: fitOctave(root * (omega / 2.8), root * 0.75, root * 1.5),
        f2: root * 1.5,
        cutoff: 400 + (v.mass2 ?? 1.1) * 160,
        chimeCut: 2000,
        droneLevel: 0.17,
      };
    }

    case 'barnsley':
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * 1.5,
        cutoff: 480 + (v.wind ?? 0.65) * 520,
        chimeCut: 2400,
        droneLevel: 0.18,
      };

    case 'mandelbrot':
      return {
        f0: root * 0.5,
        f1: root * 0.75,
        f2: root * (1.5 - (v.juliaMode ?? 0) * 0.3),
        cutoff: 360 + (v.iterations ?? 32) * 14,
        chimeCut: 2600,
        droneLevel: 0.2,
      };

    case 'spirograph': {
      const outer = Math.round(v.outerR ?? 9);
      const inner = Math.min(outer - 1, Math.round(v.innerR ?? 4));
      return {
        f0: root * 0.5,
        f1: root,
        f2: fitOctave((root * outer) / inner, root, root * 2),
        cutoff: 460 + (v.pen ?? 2.3) * 210,
        chimeCut: 2500,
        droneLevel: 0.18,
      };
    }

    case 'klein':
      return {
        f0: root * 0.5,
        f1: root * 1.189,
        f2: root * (1.414 + (v.twist ?? 1) * 0.04),
        cutoff: 400 + (v.ripple ?? 0.12) * 1400,
        chimeCut: 1900,
        droneLevel: 0.18,
      };

    case 'tesseract':
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.5 + ((v.rotXW ?? 0.85) - (v.rotYZ ?? 0.45)) * 0.02),
        cutoff: 420 + (5.5 - (v.distance ?? 3.4)) * 230,
        chimeCut: 2800,
        droneLevel: 0.18,
      };

    case 'linear2d': {
      const m = Math.abs(v.slope ?? 0.75);
      const b = v.intercept ?? 1.0;
      return {
        f0: root * 0.5,
        f1: fitOctave(root * (1 + m * 0.25), root * 0.75, root * 2.0),
        f2: root * 1.5,
        cutoff: 460 + Math.min(900, Math.abs(b) * 110 + m * 180),
        chimeCut: 2200,
        droneLevel: 0.18,
      };
    }

    case 'exponential2d': {
      const k = Math.max(0.05, Math.abs(v.rate ?? 0.32));
      return {
        f0: root * 0.5,
        f1: root,
        f2: fitOctave(root * Math.exp(k * 0.9), root * 1.1, root * 2.5),
        cutoff: 500 + Math.min(1200, k * 900),
        chimeCut: 2500,
        droneLevel: 0.2,
      };
    }

    case 'euler2d': {
      const f = v.freq ?? 1.0;
      return {
        f0: root * 0.5,
        f1: root,
        f2: fitOctave(root * (1 + f * 0.25), root, root * 2.2),
        cutoff: 540 + f * 220,
        chimeCut: 2600,
        droneLevel: 0.2,
      };
    }

    case 'parabola2d': {
      const a = v.a ?? 1;
      const k = v.k ?? 0;
      const openness = Math.min(1, Math.abs(a) * 0.45);
      return {
        f0: root * 0.5,
        f1: fitOctave(root * (1 + k * 0.08), root * 0.75, root * 2),
        f2: root * (a >= 0 ? 1.5 : 1.189),
        cutoff: 440 + openness * 920,
        chimeCut: 2450,
        droneLevel: 0.19,
      };
    }

    case 'plotter2d': {
      const amp = Math.min(2, Math.abs(v.a ?? 1));
      const freqP = Math.max(0.2, Math.abs(v.b ?? 1));
      return {
        f0: root * 0.5,
        f1: root,
        f2: fitOctave(root * (1 + freqP * 0.22), root, root * 2.4),
        cutoff: 480 + amp * 360 + freqP * 140,
        chimeCut: 2550,
        droneLevel: 0.19,
      };
    }

    case 'conformal':
      return {
        f0: root * 0.5,
        f1: root * (1 + (v.morph ?? 1) * 0.5),
        f2: root * 1.5,
        cutoff: 620 + (v.morph ?? 1) * 520,
        chimeCut: 2300,
        droneLevel: 0.18,
      };

    case 'zeta':
      return {
        f0: root * 0.5,
        f1: root * (0.75 + (v.sigma ?? 0.5)),
        f2: root * 1.5,
        cutoff: 560 + spanOf(v) * 9,
        chimeCut: 2400,
        droneLevel: 0.17,
      };

    case 'blockSeries':
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * 1.5,
        cutoff: 1500 - exponentOf(v) * 320,
        chimeCut: 2300,
        droneLevel: 0.17,
      };

    default:
      return null;
  }
}

// A fixed reference makes signed quantities comparable across models.
// Compress large magnitudes smoothly into one octave on either side.
function compareValue(play: StepContext['triggerChord'], label: string, value: number): StepResult {
  const hz = 330 * 2 ** (Math.atan(value) * 2 / Math.PI);
  play([
    { freq: 330, duration: .38, peakGain: .058 },
    { freq: hz, duration: .7, peakGain: .088, delaySec: .26 },
  ]);
  const number = Number(value.toPrecision(4)).toString().replace('.', ',');
  return {
    nextMs: 880,
    readout: label + ' = ' + number + ' · 330 → ' + Math.round(hz) + ' Hz',
  };
}

export function stepNatureChaosTone(ctx: StepContext): StepResult | null {
  const {
    patternId,
    v,
    root,
    stepIndex: i,
    sonificationMode,
    motion,
    tempo,
    triggerTone,
    triggerChord,
    setDronePan,
  } = ctx;

  if (sonificationMode === 'direct' && (patternId === 'linear2d' ||
      patternId === 'exponential2d' || patternId === 'parabola2d' || patternId === 'plotter2d')) {
    const { tangentSlope, integralValue, y } = liveEquation2DStats;
    if (Number.isFinite(tangentSlope) && (!Number.isFinite(integralValue) || i % 2 === 0)) {
      return compareValue(triggerChord, 'Steigung f′', tangentSlope!);
    }
    if (Number.isFinite(integralValue)) return compareValue(triggerChord, 'Integral', integralValue!);
    if (Number.isFinite(y)) return compareValue(triggerChord, 'Höhe f(x)', y);
    return { nextMs: 440, readout: 'Kein endlicher Funktionswert' };
  }

  if (sonificationMode === 'harmony' && !HARMONY_SPECIALIZED_PATTERNS.has(patternId)) {
    return null;
  }

  switch (patternId) {
    case 'fibonacci': {
      const fib = FIBONACCI_SEQ[i % FIBONACCI_SEQ.length];
      const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
      const speed = Math.max(0.25, v.speed ?? 0.7);
      const pan =
        Math.sin(i * ((v.angle ?? GOLDEN_ANGLE) * Math.PI) / 180) * 0.65;
      if (sonificationMode === 'harmony') {
        const gap = Math.max(1, Math.round(angleDist < 0.8 ? 2 : Math.min(12, angleDist * 0.6)));
        const plan = buildPrimeFactorChord(Math.max(2, fib % 96), gap, root, i, {
          duration: 4.1,
          strumSec: 0.052,
          labelPrefix: `F=${fib}`,
          gapLabel: angleDist < 0.8 ? 'φ-nah' : `Δ${angleDist.toFixed(1).replace('.', ',')}°`,
        });
        triggerChord(plan.notes, plan.bassHz);
        setDronePan(pan * 0.45, -pan * 0.45);
        return {
          nextMs: Math.max(980, Math.min(2400, 1950 / (0.6 + speed * 0.55))),
          readout: plan.readout,
        };
      }
      if (sonificationMode === 'direct') {
        const phi = 1.61803398875;
        const prevFib =
          FIBONACCI_SEQ[Math.max(0, (i % FIBONACCI_SEQ.length) - 1)];
        const ratio = fib / prevFib;
        const freq = fitOctave(
          root * ratio * (angleDist < 0.8 ? 1 : 1 + angleDist * 0.015),
          root * 0.75,
          root * 3.2
        );
        triggerTone(freq, 2.2, 0.12, pan, 0.18);
        return {
          nextMs: Math.max(360, Math.round(960 / (0.6 + speed * 0.55))),
          readout: `F/F₋₁ = ${ratio.toFixed(4)} (φ≈${phi.toFixed(3)}) · ${Math.round(freq)} Hz`,
        };
      }
      const scaleIdx = fib % LYDIAN_PENTATONIC.length;
      const detuneCents = angleDist * 2.4 * (i % 2 === 0 ? 1 : -1);
      const freq =
        midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]) *
        Math.pow(2, detuneCents / 1200);
      triggerTone(freq, 3.6, 0.11, pan, 0.22);
      return {
        nextMs: Math.max(520, Math.min(2200, 1280 / (0.6 + speed * 0.55))),
        readout: `F = ${fib} · ${Math.round(freq)} Hz`,
      };
    }

    case 'fibSphere': {
      const n = Math.max(40, Math.round(v.count ?? 240));
      const idx = (i * 7) % n;
      const y = 1 - (idx / Math.max(1, n - 1)) * 2;
      const morph = v.morph ?? 0;
      const angle = v.angle ?? GOLDEN_ANGLE;
      const isGolden = Math.abs(angle - GOLDEN_ANGLE) < 0.8 && morph < 0.05;
      if (sonificationMode !== 'ambient') {
        const prevIdx = i === 0 && sonificationMode === "direct" ? n - 7 : (Math.max(0, i - 1) * 7) % n;
        const radAngle = (angle * Math.PI) / 180;
        const pt = (k: number): [number, number, number] => {
          const yy = 1 - (k / Math.max(1, n - 1)) * 2;
          const r = Math.sqrt(Math.max(0, 1 - yy * yy));
          const th = k * radAngle;
          const lat = Math.round((yy + 1) * 6) / 6 - 1;
          const rP = Math.sqrt(Math.max(0, 1 - lat * lat));
          const thP = Math.round((th % (Math.PI * 2)) / (Math.PI / 6)) * (Math.PI / 6);
          const x = r * Math.cos(th) * (1 - morph) + rP * Math.cos(thP) * morph;
          const z = r * Math.sin(th) * (1 - morph) + rP * Math.sin(thP) * morph;
          const ym = yy * (1 - morph) + lat * morph;
          return [x, ym, z];
        };
        const a = pt(idx);
        const b = pt(prevIdx);
        const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (sonificationMode === 'direct') {
          return compareValue(triggerChord, 'Sehne ' + prevIdx + ' → ' + idx, dist);
        }
        const d01 = Math.min(1, dist / 2);
        const plan = buildDistanceChord(d01, root, i, {
          duration: 3.9,
          integerSeed: (idx % 36) + 2,
          label: morph > 0.05 ? `${Math.round(morph * 100)} % Polar` : isGolden ? 'φ-Kugel' : `${angle.toFixed(1).replace('.', ',')}°`,
          gapDisplay: `d=${dist.toFixed(2).replace('.', ',')}`,
        });
        triggerChord(plan.notes, plan.bassHz);
        setDronePan(a[0] * 0.48, -a[0] * 0.48);
        return {
          nextMs: tempo(1600),
          readout: plan.readout,
        };
      }
      const scaleIdx = Math.round(((y + 1) * 0.5) * (LYDIAN_PENTATONIC.length - 1));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]);
      const pan = Math.sin(idx * (angle * Math.PI) / 180) * 0.7;
      triggerTone(freq, 2.2, 0.088, pan, 0.08 + morph * 0.35);
      const label =
        morph > 0.01
          ? `${Math.round(morph * 100)} % Polar`
          : isGolden
            ? 'Goldener Winkel'
            : `${angle.toFixed(1).replace('.', ',')}°`;
      return {
        nextMs: tempo(480),
        readout: `${label} · ${idx + 1}/${n} · ${Math.round(freq)} Hz`,
      };
    }

    case 'nautilus': {
      const growth = v.growth ?? 0.176;
      const chambers = Math.round(v.chambers ?? 36);
      const stepCount = Math.max(5, Math.min(12, Math.round(chambers / 4)));
      const n = i % stepCount;
      const logSemis = Math.round(n * (growth * 14));
      const freq = fitOctave(
        midiToHz(root, LYDIAN_PENTATONIC[logSemis % LYDIAN_PENTATONIC.length]),
        root,
        root * 4.2
      );
      triggerTone(freq, 3.8, 0.1, Math.cos(n * 0.9) * 0.58, 0.28);
      return {
        nextMs: 980,
        readout: `e^(${growth.toFixed(3)}θ) · ${Math.round(freq)} Hz`,
      };
    }

    case 'wave': {
      const sym = Math.max(1, Math.round(v.symmetry ?? 3));
      const freqParam = v.frequency ?? 1.75;
      const idx = (i * sym) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const speed = Math.max(0.25, v.speed ?? 0.85);
      triggerTone(freq, 4.1, 0.085, Math.sin(i * 0.85) * 0.52, 0.18);
      return {
        nextMs: Math.max(680, 1550 / (0.55 + freqParam * 0.25 + speed * 0.2)),
        readout: `m = ${sym} · ${Math.round(freq)} Hz`,
      };
    }

    case 'lissajous': {
      const a = Math.max(1, Math.round(v.freqA ?? 3));
      const b = Math.max(1, Math.round(v.freqB ?? 4));
      const c = Math.max(1, Math.round(v.freqC ?? 5));
      const chosen = [a, b, c][i % 3];
      const freq = fitOctave(root * 0.5 * chosen, root, root * 3.5);
      triggerTone(freq, 3.9, 0.085, ((i % 3) - 1) * 0.45, 0.2);
      return {
        nextMs: 1320,
        readout: `${a} : ${b} : ${c} · ${Math.round(freq)} Hz`,
      };
    }

    case 'lorenz': {
      const sigma = v.sigma ?? 10;
      const rho = v.rho ?? 28;
      const beta = v.beta ?? 2.67;
      const dt = 0.025;
      for (let k = 0; k < 4; k++) {
        const dx = sigma * (motion.lorenzY - motion.lorenzX);
        const dy = motion.lorenzX * (rho - motion.lorenzZ) - motion.lorenzY;
        const dz = motion.lorenzX * motion.lorenzY - beta * motion.lorenzZ;
        motion.lorenzX += dx * dt;
        motion.lorenzY += dy * dt;
        motion.lorenzZ += dz * dt;
        if (
          !Number.isFinite(motion.lorenzX) ||
          Math.abs(motion.lorenzX) > 60
        ) {
          motion.lorenzX = 0.1;
          motion.lorenzY = 0;
          motion.lorenzZ = 0;
        }
      }
      const idx =
        Math.abs(Math.round(motion.lorenzZ * 0.45)) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const pan = Math.max(-0.75, Math.min(0.75, motion.lorenzX / 20));
      setDronePan(pan * 0.6, -pan * 0.6);
      const speed = Math.max(0.25, v.speed ?? 1.0);
      triggerTone(freq, 3.3, 0.095, pan, 0.24);
      return {
        nextMs: Math.max(540, Math.min(1800, 1080 / (0.6 + speed * 0.45))),
        readout: `z = ${motion.lorenzZ.toFixed(1)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'rose': {
      const petals = Math.max(2, Math.round(v.petals ?? 6));
      const layers = Math.max(3, Math.round(v.layers ?? 8));
      const petalIdx = (i * 2) % petals;
      const layerOffset = Math.floor(i / petals) % Math.min(4, layers);
      const scaleIdx =
        (petalIdx + layerOffset * 2) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]);
      triggerTone(
        freq,
        3.8,
        0.095,
        Math.cos((petalIdx / petals) * Math.PI * 2) * 0.6,
        0.26
      );
      return { nextMs: 920, readout: `${petals} Blätter · ${Math.round(freq)} Hz` };
    }

    case 'fourier': {
      const activeHarmonics: Array<{ k: number; amp: number }> = [];
      for (let k = 1; k <= 8; k++) {
        const a = harmonicAmp(v, k);
        if (a > 0.03) activeHarmonics.push({ k, amp: a });
      }
      const fBase = root * (v.frequency ?? 1.0);
      let readout = 'Keine aktiven Obertöne';
      if (activeHarmonics.length > 0) {
        const pick = activeHarmonics[i % activeHarmonics.length];
        const overtoneFreq = fBase * pick.k;
        const pan = ((pick.k % 2 === 0 ? 1 : -1) * (pick.k - 1)) / 12;
        triggerTone(
          overtoneFreq,
          2.8,
          Math.min(0.08, pick.amp * 0.065),
          pan,
          0.08
        );
        readout = `Additiv · ${activeHarmonics.length} Obertöne · f₀ ${Math.round(fBase)} Hz`;
      }
      const speed = Math.max(0.25, v.speed ?? 0.85);
      return {
        nextMs: Math.max(600, Math.min(1800, 1180 / (0.6 + speed * 0.45))),
        readout,
      };
    }

    case 'torusknot': {
      const p = Math.max(1, Math.round(v.p ?? 3));
      const q = Math.max(1, Math.round(v.q ?? 5));
      const idx = (i * p + Math.floor(i / q)) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const pan = Math.sin(i * (p / Math.max(1, q)) * 1.4) * 0.65;
      const sp = Math.max(0.25, v.speed ?? 0.75);
      triggerTone(freq, 3.5, 0.1, pan, 0.24);
      return {
        nextMs: Math.max(580, Math.min(1800, 1120 / (0.6 + sp * 0.45))),
        readout: `T(${p}, ${q}) · ${Math.round(freq)} Hz`,
      };
    }

    case 'mobius': {
      const twists = Math.max(1, Math.round(v.twists ?? 1));
      const cycle = Math.floor(i / 6) % 2;
      const step = cycle === 0 ? i % 6 : 5 - (i % 6);
      const idx = (step * twists) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const pan = Math.cos(i * 0.65) * 0.7 * (cycle === 0 ? 1 : -1);
      const sp = Math.max(0.25, v.speed ?? 0.7);
      triggerTone(freq, 3.9, 0.095, pan, 0.22);
      return {
        nextMs: Math.max(660, Math.min(1900, 1240 / (0.6 + sp * 0.45))),
        readout: `k = ${twists} · ${Math.round(freq)} Hz`,
      };
    }

    case 'superformula': {
      const m = Math.max(2, Math.round(v.symmetry ?? 6));
      const idx = (i * Math.max(1, m % 7)) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(
        freq,
        3.6,
        0.095,
        Math.sin((i / m) * Math.PI * 2) * 0.58,
        0.28
      );
      return { nextMs: 980, readout: `m = ${m} · ${Math.round(freq)} Hz` };
    }

    case 'lsystem': {
      const gens = Math.max(2, Math.round(v.generations ?? 5));
      const growth = Math.max(0.2, v.growth ?? 1);
      const idx = (i * 2 + (i % gens)) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(
        freq,
        3.8,
        0.095 * (0.65 + 0.35 * growth),
        Math.sin(i * 1.15) * 0.62,
        0.2
      );
      return {
        nextMs: Math.max(680, Math.round(1350 - growth * 360)),
        readout: `Gen ${gens} · ${Math.round(freq)} Hz`,
      };
    }

    case 'helix': {
      const rungs = Math.max(12, Math.round(v.rungs ?? 30));
      const step = i % Math.min(12, rungs);
      const pair = i % 2 === 0 ? 0 : 4;
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[(step + pair) % LYDIAN_PENTATONIC.length]
      );
      const pan = (i % 2 === 0 ? -0.58 : 0.58) * Math.cos(i * 0.45);
      const sp = Math.max(0.25, v.speed ?? 0.7);
      triggerTone(freq, 3.4, 0.095, pan, 0.25);
      return {
        nextMs: Math.max(540, Math.min(1650, 1060 / (0.55 + sp * 0.45))),
        readout: `Helix · ${Math.round(freq)} Hz`,
      };
    }

    case 'hyperboloid': {
      const struts = Math.max(12, Math.round(v.struts ?? 36));
      const twist = Math.round(v.twist ?? 112);
      const idx = (i + Math.round(twist / 24)) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const pan = Math.sin((i / Math.min(16, struts)) * Math.PI * 2) * 0.68;
      triggerTone(freq, 3.7, 0.09, pan, 0.3);
      return { nextMs: 960, readout: `Δφ ${twist}° · ${Math.round(freq)} Hz` };
    }

    case 'platonic': {
      const order = Math.max(0, Math.min(3, Math.round(v.order ?? 2)));
      const faces = [4, 8, 20, 12][order];
      const idx = ((i * (order + 2)) % 8) + 2;
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[idx % LYDIAN_PENTATONIC.length]
      );
      triggerTone(freq, 4.0, 0.1, Math.cos(i * 1.25) * 0.55, 0.34);
      return { nextMs: 1040, readout: `${faces} Flächen · ${Math.round(freq)} Hz` };
    }

    case 'piRoll':
    case 'pi':
    case 'piArea': {
      const piDigits = [
        3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4, 6,
      ];
      const digit = piDigits[i % piDigits.length];
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[digit % LYDIAN_PENTATONIC.length]
      );
      const rate = Math.max(10, v.rate ?? 70);
      triggerTone(freq, 3.2, 0.095, Math.sin(i * 0.72) * 0.58, 0.24);
      return {
        nextMs: Math.max(480, Math.min(1400, 1280 - rate * 3.1)),
        readout: `π-Ziffer ${digit} · ${Math.round(freq)} Hz`,
      };
    }

    case 'chladni': {
      const n = Math.round(v.modeN ?? 2);
      const m = Math.round(v.modeM ?? 5);
      if (n === m) {
        return { nextMs: 1150, readout: 'n = m · Platte ruht' };
      }
      const neighbours: Array<[number, number]> = [
        [n, m],
        [n, m + 1],
        [n + 1, m],
        [n - 1, m],
        [n, m],
        [n + 1, m + 1],
        [n - 1, m + 1],
        [n, m - 1],
      ];
      const [p, q] = neighbours[i % neighbours.length];
      const tone =
        p === q ? plateTone(root, n, m) : plateTone(root, p, q);
      const freq = fitOctave(tone, root, root * 5);
      const peak = 0.05 + Math.min(0.06, (v.amp ?? 0.55) * 0.07);
      triggerTone(freq, 4.2, peak, i % 2 === 0 ? -0.35 : 0.35, 0.34);
      return {
        nextMs: tempo(1250),
        readout: `n ${p} · m ${q} · ${Math.round(freq)} Hz`,
      };
    }

    case 'growth': {
      const start = v.start ?? 1;
      const limit = v.limit ?? 14;
      const t = i % 14;
      const size =
        limit /
        (1 +
          ((limit - start) / start) * Math.exp(-(v.rate ?? 0.32) * 1.6 * t));
      const idx = Math.round((size / limit) * (LYDIAN_PENTATONIC.length - 1));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3, 0.095, (t / 13) * 1.2 - 0.6, 0.22);
      return {
        nextMs: t === 13 ? 1900 : tempo(820),
        readout: `N = ${size.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'ulam': {
      if (sonificationMode === 'harmony') {
        return triggerHarmonyPrimeStep('ulam', v, root, i, motion, triggerChord, tempo);
      }
      const filtered = triggerFilteredPrimeStep('ulam', v, root, i, triggerTone, tempo);
      if (filtered) return filtered;
      const size = Math.round(v.size ?? 35);
      const total = size * size;
      const num = (i % total) + 1;
      const pan = Math.sin(Math.sqrt(num) * Math.PI) * 0.65;
      const { prim, readout } = triggerPrimeOrChord(num, total, root, triggerTone, pan);
      return { nextMs: tempo(prim ? 520 : 320), readout };
    }

    case 'sieve': {
      if (sonificationMode === 'harmony') {
        return triggerHarmonyPrimeStep('sieve', v, root, i, motion, triggerChord, tempo);
      }
      const filtered = triggerFilteredPrimeStep('sieve', v, root, i, triggerTone, tempo);
      if (filtered) return filtered;
      const nMax = Math.max(36, Math.min(400, Math.round(v.limit ?? 100)));
      const pStep = Math.round(v.primeStep ?? 0);
      const activeP = pStep >= 2 && isPrime(pStep) ? pStep : [2, 3, 5, 7][i % 4];
      // Alternate occasionally between sounding the active prime itself and its eliminated multiples
      const sampleN =
        i % 5 === 0
          ? activeP
          : activeP * (2 + (i % Math.max(2, Math.floor(nMax / activeP) - 1)));
      const { prim, readout } = triggerPrimeOrChord(sampleN, nMax, root, triggerTone);
      return {
        nextMs: tempo(prim ? 500 : 310),
        readout: prim ? `Sieb p=${activeP} · ${readout}` : readout,
      };
    }

    case 'primeCount': {
      if (sonificationMode === 'harmony') {
        return triggerHarmonyPrimeStep('primeCount', v, root, i, motion, triggerChord, tempo);
      }
      const filtered = triggerFilteredPrimeStep('primeCount', v, root, i, triggerTone, tempo);
      if (filtered) return filtered;
      const nMax = Math.max(40, Math.min(180, Math.round(v.limit ?? 100)));
      const pVal = Math.round(v.probe ?? 0);
      if (sonificationMode === 'direct' && pVal < 2) {
        const primes = primesUpTo(nMax);
        const j = i % (primes.length - 1);
        const a = primes[j], b = primes[j + 1];
        const gap = b - a;
        const hz = 330 * 2 ** (gap / 12);
        triggerChord([{ freq: 330, duration: .38 }, { freq: hz, delaySec: .26, duration: .7 }]);
        return { nextMs: 880, readout: a + ' → ' + b + ' · Lücke ' + gap + ' · ' + gap + ' Halbtonschritte' };
      }
      const cur = pVal >= 2 ? Math.min(nMax, pVal) : (i % (nMax - 1)) + 2;
      const { prim, readout } = triggerPrimeOrChord(cur, nMax, root, triggerTone);
      return {
        nextMs: tempo(prim ? 520 : 340),
        readout,
      };
    }

    case 'rossler': {
      const a = v.a ?? 0.2;
      const b = v.b ?? 0.2;
      const c = v.c ?? 5.7;
      advanceOrbit(
        motion,
        ([x, y, z]) => [-y - z, x + a * y, b + z * (x - c)],
        0.02,
        50
      );
      const [x, y, z] = motion.orbit;
      const folded = z > 4;
      const idx = Math.min(7, Math.round(Math.hypot(x, y) * 0.6));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx] + (folded ? 12 : 0));
      triggerTone(freq, 3.3, folded ? 0.11 : 0.085, x / 16, 0.24);
      return {
        nextMs: tempo(1000),
        readout: `z = ${z.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'aizawa': {
      const a = v.a ?? 0.95;
      const b = v.b ?? 0.7;
      const e = v.e ?? 0.25;
      advanceOrbit(
        motion,
        ([x, y, z]) => [
          (z - b) * x - 3.5 * y,
          3.5 * x + (z - b) * y,
          0.6 +
            a * z -
            z ** 3 / 3 -
            (x * x + y * y) * (1 + e * z) +
            0.1 * z * x ** 3,
        ],
        0.01,
        45
      );
      const [x, , z] = motion.orbit;
      const idx = Math.max(0, Math.min(13, Math.round((z + 0.5) * 5.5)));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.8, 0.085, x * 0.5, 0.3);
      return {
        nextMs: tempo(960),
        readout: `z = ${z.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'pendulum': {
      const speed = advancePendulum(
        motion,
        v.length2 ?? 1.25,
        v.mass2 ?? 1.1,
        v.gravity ?? 9.8
      );
      const pace = Math.min(1, speed / 12);
      const freq = midiToHz(root, LYDIAN_PENTATONIC[Math.round(pace * 13)]);
      triggerTone(
        freq,
        2.6,
        0.06 + pace * 0.05,
        Math.sin(motion.swing[1]) * 0.7,
        0.2
      );
      return {
        nextMs: tempo(1250 - pace * 600),
        readout: `v = ${speed.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'barnsley': {
      const draw = Math.random();
      const step = motion.fernStep;
      let note = step;
      let pan = 0;
      let label = 'f₂ Wedel · 85 %';
      if (draw < 0.01) {
        motion.fernStep = 0;
        note = -5;
        label = 'f₁ Stiel · 1 %';
      } else if (draw < 0.86) {
        motion.fernStep = (step + 1) % 8;
      } else {
        const left = draw < 0.93;
        note = step + 4;
        pan = left ? -0.7 : 0.7;
        motion.fernStep = 0;
        label = left ? 'f₃ Blatt links · 7 %' : 'f₄ Blatt rechts · 7 %';
      }
      const freq =
        note < 0 ? root * 0.5 : midiToHz(root, LYDIAN_PENTATONIC[note]);
      triggerTone(freq, 3.2, 0.09, pan, 0.2);
      return { nextMs: 1000 - (v.wind ?? 0.65) * 180, readout: label };
    }

    case 'mandelbrot': {
      const maxIter = Math.round(v.iterations ?? 32);
      const julia = v.juliaMode ?? 0;
      const theta = i * 2.39996;
      const px = 1.06 * (Math.cos(theta) / 2 - Math.cos(2 * theta) / 4);
      const py = 1.06 * (Math.sin(theta) / 2 - Math.sin(2 * theta) / 4);
      const cx = px * (1 - julia) - 0.74 * julia;
      const cy = py * (1 - julia) + (v.juliaIm ?? 0.27) * julia;
      let zx = px * julia;
      let zy = py * julia;
      let iter = 0;
      while (zx * zx + zy * zy <= 4 && iter < maxIter) {
        [zx, zy] = [zx * zx - zy * zy + cx, 2 * zx * zy + cy];
        iter++;
      }
      const inside = iter === maxIter;
      const freq = inside
        ? root * 0.5
        : midiToHz(root, LYDIAN_PENTATONIC[iter % LYDIAN_PENTATONIC.length]);
      triggerTone(
        freq,
        inside ? 4.6 : 3,
        0.095,
        Math.cos(theta) * 0.6,
        0.26
      );
      return {
        nextMs: 1050,
        readout: inside
          ? 'Bleibt beschränkt'
          : `Flucht nach ${iter} · ${Math.round(freq)} Hz`,
      };
    }

    case 'spirograph': {
      const outer = Math.round(v.outerR ?? 9);
      const inner = Math.min(outer - 1, Math.round(v.innerR ?? 4));
      const lobes = outer / gcd(outer, inner);
      const lobe = i % lobes;
      const idx = (lobe * inner) % outer;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const angle = (lobe * inner * Math.PI * 2) / outer;
      triggerTone(
        freq,
        3,
        lobe === 0 ? 0.12 : 0.08,
        Math.sin(angle) * 0.65,
        0.24
      );
      return {
        nextMs: tempo(820),
        readout: `Bogen ${lobe + 1} von ${lobes} · ${Math.round(freq)} Hz`,
      };
    }

    case 'klein': {
      const pos = i % 8;
      const mirrored = Math.floor(i / 8) % 2 === 1;
      const semis = LYDIAN_PENTATONIC[Math.round(pos * (v.twist ?? 1)) % 14];
      const freq = midiToHz(root, mirrored ? 12 - semis : semis);
      const pan = Math.sin((pos / 8) * Math.PI * 2) * 0.65 * (mirrored ? -1 : 1);
      triggerTone(freq, 4, 0.09, pan, mirrored ? 0.4 : 0.15);
      return {
        nextMs: tempo(1080),
        readout: `${mirrored ? 'gespiegelt' : 'original'} · ${Math.round(freq)} Hz`,
      };
    }

    case 'tesseract': {
      const corner = (i % 16) ^ ((i % 16) >> 1);
      const semis = [4, 7, 2, 12].reduce(
        (sum, interval, axis) => sum + (corner & (1 << axis) ? interval : 0),
        0
      );
      const freq = midiToHz(root, semis);
      triggerTone(freq, 3.6, 0.085, corner & 8 ? 0.55 : -0.55, 0.3);
      return {
        nextMs: tempo(960),
        readout: `Ecke ${corner.toString(2).padStart(4, '0')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'linear2d': {
      const y = Number.isFinite(liveEquation2DStats.y) ? liveEquation2DStats.y : 1;
      const slope = Number.isFinite(liveEquation2DStats.slope)
        ? liveEquation2DStats.slope
        : v.slope ?? 0.75;
      const idx =
        (Math.abs(Math.round(y * 0.6)) + (i % 4) * 2) %
        LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      const sp = Math.max(0.2, v.speed ?? 0.9);
      triggerTone(freq, 3.2, 0.09, Math.sin(i * 0.55) * 0.45, 0.22);
      return {
        nextMs: Math.max(480, Math.min(1400, 920 / (0.6 + sp * 0.45))),
        readout: `m = ${formatCompactNumber(slope)} · y = ${formatCompactNumber(y)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'exponential2d': {
      const y = Number.isFinite(liveEquation2DStats.y) ? liveEquation2DStats.y : 1;
      const logLevel = Math.log10(Math.max(1, Math.abs(y) + 1));
      const freq =
        sonificationMode === 'direct'
          ? fitOctave(root * Math.pow(2, (logLevel * 1.4) % 3), root, root * 4)
          : midiToHz(
              root,
              LYDIAN_PENTATONIC[
                Math.floor(logLevel * 4 + (i % 3) * 2) % LYDIAN_PENTATONIC.length
              ]
            );
      const sp = Math.max(0.2, v.speed ?? 0.85);
      triggerTone(freq, 3.5, 0.095, Math.cos(i * 0.7) * 0.5, 0.25);
      return {
        nextMs: Math.max(420, Math.min(1300, 860 / (0.6 + sp * 0.45))),
        readout: `y = ${formatCompactNumber(y)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'euler2d': {
      const theta = liveEquation2DStats.theta;
      const re = Math.cos(theta);
      const im = Math.sin(theta);
      const pan = Math.max(-0.75, Math.min(0.75, re * 0.72));
      const degIdx = Math.round(((im + 1) * 0.5) * (LYDIAN_PENTATONIC.length - 1));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[degIdx]);
      setDronePan(pan * 0.55, -pan * 0.55);
      triggerTone(freq, 3.6, 0.095, pan, 0.26);
      return {
        nextMs: Math.max(420, Math.min(1350, 860 / (0.5 + (v.speed ?? 0.75) * 0.45))),
        readout: `θ = ${(theta / Math.PI).toFixed(2).replace('.', ',')}π · ${Math.round(freq)} Hz`,
      };
    }

    case 'parabola2d': {
      const a = v.a ?? 1;
      const h = v.h ?? 0;
      const k = v.k ?? 0;
      const x = Number.isFinite(liveEquation2DStats.x)
        ? liveEquation2DStats.x
        : ((i % 9) - 4) * 0.8 + h;
      const y = Number.isFinite(liveEquation2DStats.y)
        ? liveEquation2DStats.y
        : a * (x - h) * (x - h) + k;
      const slope = Number.isFinite(liveEquation2DStats.slope)
        ? liveEquation2DStats.slope
        : 2 * a * (x - h);
      const normY = Math.max(-1, Math.min(1, y / 6));
      const freq =
        sonificationMode === 'direct'
          ? fitOctave(root * Math.pow(2, normY * 0.85 + 0.5), root * 0.65, root * 3.8)
          : midiToHz(
              root,
              LYDIAN_PENTATONIC[
                Math.round(((normY + 1) * 0.5) * (LYDIAN_PENTATONIC.length - 1))
              ]
            );
      const pan = Math.max(-0.7, Math.min(0.7, (x - h) * 0.22));
      const mix = Math.min(0.45, Math.abs(slope) * 0.08);
      triggerTone(freq, 2.8, 0.092, pan, mix);
      return {
        nextMs: tempo(660),
        readout: `y = ${formatCompactNumber(y)} · m = ${formatCompactNumber(slope)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'plotter2d': {
      const y = Number.isFinite(liveEquation2DStats.y) ? liveEquation2DStats.y : Math.sin(i * 0.7);
      const slope = Number.isFinite(liveEquation2DStats.slope)
        ? liveEquation2DStats.slope
        : Math.cos(i * 0.7);
      const normY = Math.max(-1, Math.min(1, Math.tanh(y * 0.45)));
      const freq =
        sonificationMode === 'direct'
          ? fitOctave(root * Math.pow(2, normY * 0.9 + 0.5), root * 0.65, root * 3.8)
          : midiToHz(
              root,
              LYDIAN_PENTATONIC[
                Math.round(((normY + 1) * 0.5) * (LYDIAN_PENTATONIC.length - 1))
              ]
            );
      const pan = Math.max(-0.68, Math.min(0.68, Math.sin(i * 0.55) * 0.62));
      triggerTone(freq, 2.7, 0.09, pan, Math.min(0.42, Math.abs(slope) * 0.08));
      return {
        nextMs: tempo(620),
        readout: `f(x) = ${formatCompactNumber(y)} · f'(x) = ${formatCompactNumber(slope)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'conformal': {
      // Einmal um den Kreis: starke Streckung klingt höher, schwache tiefer
      const a = ((i % 12) / 12) * Math.PI * 2;
      const x = (v.circX ?? 0) + SHAPE_RADIUS * Math.cos(a);
      const y = (v.circY ?? 0) + SHAPE_RADIUS * Math.sin(a);
      const stretch = Math.max(0.05, Math.min(20, stretchAt(v, x, y)));
      const freq = 330 * 2 ** (Math.atan(Math.log2(stretch) / 2) * 2 / Math.PI * 1.5);
      triggerTone(freq, 2.4, 0.09, Math.cos(a) * 0.65, 0.25);
      return {
        nextMs: tempo(420),
        readout: `Streckung ${formatCompactNumber(stretch)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'zeta': {
      // Schritt für Schritt entlang t: nahe an der Achse tief, weit draußen hoch
      const fixed = probeOf(v);
      const t = fixed > 0 ? fixed : (i * 0.5) % spanOf(v);
      const [re, im] = zeta(v.sigma ?? 0.5, t);
      const size = Math.hypot(re, im);
      const freq = 165 * 2 ** Math.min(2.2, size * 0.7);
      triggerTone(freq, 2.2, 0.09, Math.max(-0.7, Math.min(0.7, im * 0.35)), 0.25);
      return {
        nextMs: tempo(360),
        readout: `t = ${formatCompactNumber(t)} · Abstand ${formatCompactNumber(size)} · ${Math.round(freq)} Hz`,
      };
    }

    case 'blockSeries': {
      // Block n klingt als n-ter Oberton, so laut wie der Block hoch ist
      const n = (i % Math.min(12, blockCount(v))) + 1;
      const height = n ** -exponentOf(v);
      const freq = 110 * n;
      triggerTone(freq, 1.8, 0.02 + 0.09 * Math.sqrt(height), n % 2 ? -0.3 : 0.3, 0.2);
      return {
        nextMs: tempo(420),
        readout: `Block ${n} · Höhe ${formatCompactNumber(height)} · ${Math.round(freq)} Hz`,
      };
    }

    default:
      return null;
  }
}

export { buildDistanceChord, buildPrimeFactorChord };
