import { PatternId } from '../../patterns/types';
import {
  DroneTarget,
  FIBONACCI_SEQ,
  fitOctave,
  LYDIAN_PENTATONIC,
  midiToHz,
  StepContext,
  StepResult,
} from '../synthUtils';

export function computeAstroQuantumDrone(
  patternId: PatternId,
  v: Record<string, number>,
  root: number
): DroneTarget | null {
  switch (patternId) {
    case 'orbitals': {
      const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
      const l = Math.max(0, Math.min(n - 1, Math.round(v.l ?? 2)));
      const eRatio = 1 + (1 - 1 / (n * n));
      return {
        f0: root * 0.5,
        f1: root * eRatio,
        f2: root * (1.25 + l * 0.18),
        cutoff: 520 + l * 320,
        chimeCut: 2600,
        droneLevel: 0.19,
      };
    }

    case 'orbital_s':
    case 'orbital_p':
    case 'orbital_d':
    case 'orbital_f': {
      const l =
        patternId === 'orbital_s'
          ? 0
          : patternId === 'orbital_p'
            ? 1
            : patternId === 'orbital_d'
              ? 2
              : 3;
      const n = Math.max(l + 1, Math.min(5, Math.round(v.n ?? l + 1)));
      const mAbs = l === 0 ? 0 : Math.min(l, Math.abs(Math.round(v.m ?? 0)));
      const eRatio = 1 + (1 - 1 / (n * n));
      return {
        f0: root * 0.5,
        f1: root * eRatio,
        f2: root * (1.22 + l * 0.16 + mAbs * 0.05),
        cutoff: 500 + l * 310 + mAbs * 90,
        chimeCut: 2650,
        droneLevel: 0.19,
      };
    }

    case 'doubleslit': {
      const sep = v.slitSep ?? 1.15;
      const wl = v.wavelength ?? 0.62;
      const f1 = root / Math.max(0.5, wl * 1.2);
      return {
        f0: root * 0.5,
        f1,
        f2: f1 + sep * 1.4,
        cutoff: 600 + (v.slitWidth ?? 0.28) * 1400,
        chimeCut: 2400,
        droneLevel: 0.23,
      };
    }

    case 'bloch': {
      const th = ((v.theta ?? 54) * Math.PI) / 180;
      const p1 = Math.sin(th * 0.5) ** 2;
      return {
        f0: root * 0.5,
        f1: root * (1 + p1 * 0.5),
        f2: root * (1.5 + (v.rabiFreq ?? 1.1) * 0.12),
        cutoff: 580 + p1 * 880,
        chimeCut: 2500,
        droneLevel: 0.2,
      };
    }

    case 'tunneling': {
      const e = v.energy ?? 1.05;
      const bv = v.barrierV ?? 1.5;
      return {
        f0: root * 0.5,
        f1: root * (0.85 + e * 0.35),
        f2: root * (e < bv ? 1.189 : 1.5),
        cutoff: e < bv ? 380 + e * 240 : 880 + e * 260,
        chimeCut: 2200,
        droneLevel: 0.2,
      };
    }

    case 'protein': {
      const mix = v.foldMix ?? 0.25;
      return {
        f0: root * 0.5,
        f1: root * (1.2 + mix * 0.22),
        f2: root * (1.5 + (v.twist ?? 1.0) * 0.12),
        cutoff: 460 + (1 - mix) * 440,
        chimeCut: 2150,
        droneLevel: 0.2,
      };
    }

    case 'mitosis': {
      const phase = v.phase ?? 0.55;
      return {
        f0: root * 0.5,
        f1: root * (1 + phase * 0.33),
        f2: root * (1.5 + (1 - phase) * 0.16),
        cutoff: 460 + phase * 620,
        chimeCut: 2200,
        droneLevel: 0.21,
      };
    }

    case 'axon': {
      const myelin = v.myelin ?? 0.8;
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.25 + myelin * 0.25),
        cutoff: 480 + (v.stimulus ?? 1.25) * 420,
        chimeCut: 2600,
        droneLevel: 0.17,
      };
    }

    case 'bravais': {
      const lType = Math.round(v.latticeType ?? 2);
      const ratios = [1.25, 1.333, 1.5];
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (ratios[lType] ?? 1.5),
        cutoff: 560 + (v.cells ?? 1) * 320,
        chimeCut: 2750,
        droneLevel: 0.21,
      };
    }

    case 'buckyball': {
      const allo = v.allotrope ?? 0.15;
      return {
        f0: root * 0.5,
        f1: root * (1.333 - allo * 0.14),
        f2: root * (1.618 - allo * 0.118),
        cutoff: 540 + (v.ripple ?? 0.22) * 800,
        chimeCut: 2700,
        droneLevel: 0.21,
      };
    }

    case 'quasicrystal': {
      const phi = 1.61803398875;
      return {
        f0: root * 0.5,
        f1: root * (phi * 0.75),
        f2: root * phi,
        cutoff: 580 + (v.shells ?? 2) * 280,
        chimeCut: 2900,
        droneLevel: 0.22,
      };
    }

    case 'galaxy':
    case 'parker':
    case 'galaxyform':
    case 'galaxymerge': {
      const arms = Math.max(2, Math.round(v.arms ?? v.streams ?? 4));
      const pitch = v.pitch ?? 0.23;
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.25 + (arms % 4) * 0.08 + pitch * 0.25),
        cutoff: 440 + Math.min(900, arms * 65 + pitch * 420),
        chimeCut: 2350,
        droneLevel: 0.22,
      };
    }

    case 'kepler':
    case 'hohmann':
    case 'precession':
    case 'lagrange':
    case 'threebody':
    case 'saturnrings':
    case 'retrograde':
    case 'eclipse':
    case 'analemma': {
      const ecc = Math.max(0, Math.min(0.95, v.eccentricity ?? 0.35));
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.333 + ecc * 0.22),
        cutoff: 480 + ecc * 640,
        chimeCut: 2450,
        droneLevel: 0.2,
      };
    }

    case 'resonance': {
      const p = Math.max(1, Math.round(v.ratioA ?? 2));
      const q = Math.max(2, Math.round(v.ratioB ?? 3));
      return {
        f0: root * 0.5,
        f1: root,
        f2: fitOctave(root * (q / p), root * 1.1, root * 2.2),
        cutoff: 520 + Math.min(720, (p + q) * 55),
        chimeCut: 2650,
        droneLevel: 0.2,
      };
    }

    case 'kerr':
    case 'accretion':
    case 'gravwaves':
    case 'bhmerger':
    case 'timedilation':
    case 'geodesics':
    case 'spacetime':
    case 'roche': {
      const spin = Math.max(0, Math.min(1, v.spin ?? 0.65));
      return {
        f0: root * 0.375,
        f1: root * 0.75,
        f2: root * (1.189 + spin * 0.14),
        cutoff: 320 + spin * 460,
        chimeCut: 1950,
        droneLevel: 0.25,
      };
    }

    case 'inflation':
    case 'expansion':
    case 'friedmann':
    case 'darkmatter':
    case 'plummer':
    case 'cosmicfractal':
    case 'cmb': {
      const l = Math.max(1, Math.round(v.degreeL ?? 4));
      return {
        f0: root * 0.5,
        f1: root * 0.998,
        f2: root * (1.498 + Math.min(0.2, l * 0.015)),
        cutoff: 360 + Math.min(700, l * 65),
        chimeCut: 2050,
        droneLevel: 0.24,
      };
    }

    case 'pulsation':
    case 'lightcurve':
    case 'pulsar':
    case 'supernova':
    case 'planck':
    case 'hrd': {
      const har = Math.max(1, Math.round(v.harmonics ?? v.spin ?? 3));
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.498 + Math.min(0.25, (har - 1) * 0.06)),
        cutoff: 500 + Math.min(900, har * 110),
        chimeCut: 2600,
        droneLevel: 0.19,
      };
    }

    case 'nbody':
    case 'voronoi':
    case 'montecarlo':
    case 'gaussian':
    case 'vectorfield':
    case 'alfven':
    case 'kelvinhelmholtz':
    case 'cme': {
      const spread = Math.max(0.2, Math.min(2.5, v.sigma ?? v.opacity ?? 0.9));
      return {
        f0: root * 0.5,
        f1: root,
        f2: root * (1.25 + spread * 0.12),
        cutoff: 430 + spread * 280,
        chimeCut: 2300,
        droneLevel: 0.2,
      };
    }

    default:
      return null;
  }
}

export function stepAstroQuantumTone(ctx: StepContext): StepResult {
  const { patternId, v, root, stepIndex: i, tempo, triggerTone } = ctx;

  switch (patternId) {
    case 'galaxy': {
      const arms = Math.max(2, Math.round(v.arms ?? 2));
      const pitch = v.pitch ?? 0.23;
      const idx = (i * arms) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 4.2, 0.085, Math.sin(i * pitch * 4) * 0.65, 0.28);
      return { nextMs: tempo(1020), readout: `${arms} Arme · ${Math.round(freq)} Hz` };
    }

    case 'parker': {
      const streams = Math.max(4, Math.round(v.streams ?? 8));
      const idx = i % streams;
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[idx % LYDIAN_PENTATONIC.length]
      );
      triggerTone(
        freq,
        3.6,
        0.08,
        Math.cos((idx / streams) * Math.PI * 2) * 0.6,
        0.24
      );
      return { nextMs: tempo(860), readout: `Sonnenwind ${Math.round(freq)} Hz` };
    }

    case 'inflation':
    case 'expansion': {
      const step = i % 8;
      const freq = fitOctave(root * Math.pow(1.14, step), root, root * 4);
      triggerTone(freq, 4.4, 0.09, (step / 7 - 0.5) * 1.1, 0.34);
      return { nextMs: tempo(980), readout: `Skalenfaktor · ${Math.round(freq)} Hz` };
    }

    case 'kepler': {
      const ecc = v.eccentricity ?? 0.58;
      const phase = (i % 12) / 12;
      const nearPeri = Math.cos(phase * Math.PI * 2);
      const pitchStep = Math.round((nearPeri * 0.5 + 0.5) * (4 + ecc * 7));
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[pitchStep % LYDIAN_PENTATONIC.length]
      );
      triggerTone(
        freq,
        3.1,
        0.075 + ecc * 0.03,
        Math.sin(phase * Math.PI * 2) * 0.65,
        0.24
      );
      return {
        nextMs: tempo(Math.max(480, 1080 - nearPeri * ecc * 450)),
        readout: `e = ${ecc.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'pulsation':
    case 'lightcurve': {
      const har = Math.max(1, Math.round(v.harmonics ?? 4));
      const k = (i % har) + 1;
      const freq = fitOctave(root * k * 0.5, root, root * 4);
      triggerTone(
        freq,
        3.4,
        0.095 / Math.sqrt(k),
        Math.sin(i * 0.7) * 0.55,
        0.22
      );
      return { nextMs: tempo(880), readout: `Mode ${k} · ${Math.round(freq)} Hz` };
    }

    case 'cosmicfractal':
    case 'voronoi': {
      const idx = (i * 5) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.8, 0.085, Math.sin(i * 1.3) * 0.65, 0.3);
      return { nextMs: tempo(1040), readout: `Netzstruktur · ${Math.round(freq)} Hz` };
    }

    case 'montecarlo': {
      const tau = v.opacity ?? 1.6;
      const step = Math.floor(Math.random() * 10);
      const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
      triggerTone(freq, 2.4, 0.08, (Math.random() - 0.5) * 1.3, 0.28);
      return {
        nextMs: tempo(Math.max(380, 920 / (0.6 + tau * 0.3))),
        readout: `Streuung τ = ${tau.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'gaussian': {
      const sigma = v.sigma ?? 0.65;
      const x = ((i % 9) - 4) * 0.45;
      const amp = Math.exp(-(x * x) / (2 * sigma * sigma));
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[Math.round(amp * 10) % LYDIAN_PENTATONIC.length]
      );
      triggerTone(freq, 3.4, 0.04 + amp * 0.07, x * 0.35, 0.25);
      return {
        nextMs: tempo(880),
        readout: `σ = ${sigma.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`,
      };
    }

    case 'accretion':
    case 'galaxyform':
    case 'nbody': {
      const idx = (i * 3) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.6, 0.09, Math.sin(i * 0.85) * 0.65, 0.28);
      return { nextMs: tempo(840), readout: `Dynamik · ${Math.round(freq)} Hz` };
    }

    case 'vectorfield':
    case 'geodesics': {
      const step = i % 10;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
      triggerTone(freq, 4.0, 0.085, Math.cos(i * 0.9) * 0.6, 0.32);
      return { nextMs: tempo(980), readout: `Feldlinie · ${Math.round(freq)} Hz` };
    }

    case 'cmb': {
      const l = Math.max(1, Math.round(v.degreeL ?? 5));
      const m = Math.min(l, Math.round(v.orderM ?? 3));
      const idx = (i * (m + 1) + l) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 4.5, 0.09, Math.sin(i * 0.6) * 0.6, 0.35);
      return { nextMs: tempo(1100), readout: `Y_${l}^${m} · ${Math.round(freq)} Hz` };
    }

    case 'threebody':
    case 'lagrange':
    case 'precession':
    case 'hohmann':
    case 'roche': {
      const step = (i * 2) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
      triggerTone(freq, 3.8, 0.088, Math.sin(i * 0.75) * 0.68, 0.28);
      return { nextMs: tempo(860), readout: `Orbit · ${Math.round(freq)} Hz` };
    }

    case 'resonance': {
      const p = Math.max(1, Math.round(v.ratioA ?? 2));
      const q = Math.max(2, Math.round(v.ratioB ?? 3));
      const useFirst = i % 2 === 0;
      const freq = fitOctave(
        root * (useFirst ? p : q) * 0.5,
        root,
        root * 4
      );
      triggerTone(freq, 3.4, 0.09, useFirst ? -0.45 : 0.45, 0.24);
      return {
        nextMs: tempo(740),
        readout: `${p}:${q} Resonanz · ${Math.round(freq)} Hz`,
      };
    }

    case 'kerr':
    case 'gravwaves':
    case 'bhmerger':
    case 'timedilation': {
      const cyc = i % 10;
      const isRingdown = cyc === 9;
      const u = Math.min(0.86, cyc / 10);
      const chirpFactor = isRingdown
        ? 1.85
        : Math.pow(1 - u, -0.375) * 0.78;
      const freq = fitOctave(root * chirpFactor, root * 0.6, root * 4.2);
      triggerTone(
        freq,
        isRingdown ? 3.8 : 1.4,
        isRingdown ? 0.125 : 0.088,
        Math.cos(i * 0.95) * 0.72,
        0.34
      );
      return {
        nextMs: isRingdown
          ? tempo(1250)
          : tempo(Math.max(220, 880 * (1 - u * 0.78))),
        readout: isRingdown
          ? `Ringdown · ${Math.round(freq)} Hz`
          : `Chirp · f = ${Math.round(freq)} Hz`,
      };
    }

    case 'galaxymerge':
    case 'darkmatter':
    case 'plummer':
    case 'friedmann':
    case 'spacetime': {
      const idx = (i * 3 + 1) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 4.6, 0.085, Math.sin(i * 0.55) * 0.62, 0.34);
      return { nextMs: tempo(1050), readout: `Kosmos · ${Math.round(freq)} Hz` };
    }

    case 'pulsar': {
      const spin = Math.max(0.3, v.spin ?? 1.4);
      const pole = i % 2 === 0;
      const freq = root * (pole ? 2.0 : 1.498);
      triggerTone(
        freq,
        0.65,
        pole ? 0.125 : 0.085,
        pole ? -0.65 : 0.65,
        0.14
      );
      const pulseHz = spin * 1.4;
      return {
        nextMs: Math.max(150, Math.round(520 / spin)),
        readout: `Pulsar ${pulseHz.toFixed(1)} Hz · Pol ${pole ? 'N' : 'S'} · ${Math.round(freq)} Hz`,
      };
    }

    case 'supernova':
    case 'planck':
    case 'hrd': {
      const idx = (i * 5 + 2) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 4.0, 0.088, Math.sin(i * 0.7) * 0.6, 0.3);
      return { nextMs: tempo(920), readout: `Sternenphysik · ${Math.round(freq)} Hz` };
    }

    case 'saturnrings':
    case 'retrograde':
    case 'eclipse':
    case 'analemma': {
      const idx = (i * 2 + 3) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.6, 0.084, Math.cos(i * 0.65) * 0.58, 0.26);
      return { nextMs: tempo(940), readout: `Planetensystem · ${Math.round(freq)} Hz` };
    }

    case 'alfven':
    case 'kelvinhelmholtz':
    case 'cme': {
      const idx = (i * 3 + 4) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.5, 0.09, Math.sin(i * 1.1) * 0.72, 0.28);
      return { nextMs: tempo(820), readout: `Plasma-MHD · ${Math.round(freq)} Hz` };
    }

    case 'orbitals': {
      const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
      const l = Math.max(0, Math.min(n - 1, Math.round(v.l ?? 2)));
      const jump = (i % 4) + 1;
      const eDelta = Math.abs(
        1 / (n * n) - 1 / ((n + jump) * (n + jump))
      );
      const freq = fitOctave(root * (1 + eDelta * 3.8), root, root * 4.0);
      triggerTone(freq, 3.2, 0.095, Math.sin(i * (l + 1)) * 0.6, 0.24);
      return {
        nextMs: tempo(880),
        readout: `ψ(${n},${l},${Math.round(v.m ?? 0)}) · ${Math.round(freq)} Hz`,
      };
    }

    case 'orbital_s':
    case 'orbital_p':
    case 'orbital_d':
    case 'orbital_f': {
      const l =
        patternId === 'orbital_s'
          ? 0
          : patternId === 'orbital_p'
            ? 1
            : patternId === 'orbital_d'
              ? 2
              : 3;
      const n = Math.max(l + 1, Math.min(5, Math.round(v.n ?? l + 1)));
      const m = l === 0 ? 0 : Math.max(-l, Math.min(l, Math.round(v.m ?? 0)));
      const jump = (i % 4) + 1;
      const eDelta = Math.abs(
        1 / (n * n) - 1 / ((n + jump) * (n + jump))
      );
      const freq = fitOctave(root * (1 + eDelta * 3.8), root, root * 4.0);
      const pan = l === 0 ? 0 : Math.sin(i * (l + 1) + m * 0.5) * 0.62;
      triggerTone(freq, 3.2, 0.095, pan, 0.24);
      const shellSym = ['s', 'p', 'd', 'f'][l];
      return {
        nextMs: tempo(880),
        readout: `${n}${shellSym} ψ(${n},${l},${m}) · ${Math.round(freq)} Hz`,
      };
    }

    case 'doubleslit': {
      const sep = v.slitSep ?? 1.15;
      const wl = v.wavelength ?? 0.62;
      const zStep = ((i % 9) - 4) * 0.35;
      const intensity = Math.pow(
        Math.cos((Math.PI * sep * zStep) / Math.max(0.2, wl)),
        2
      );
      const idx = Math.round(intensity * (LYDIAN_PENTATONIC.length - 1));
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 2.8, 0.045 + intensity * 0.075, zStep * 0.45, 0.2);
      return {
        nextMs: tempo(740),
        readout: `Interferenz I = ${(intensity * 100).toFixed(0)} % · ${Math.round(freq)} Hz`,
      };
    }

    case 'bloch': {
      const th = ((v.theta ?? 54) * Math.PI) / 180;
      const p0 = Math.cos(th * 0.5) ** 2;
      const collapseZero = Math.random() < p0;
      const freq = collapseZero ? root * 2.0 : root;
      triggerTone(freq, 2.4, 0.1, collapseZero ? -0.45 : 0.45, 0.18);
      return {
        nextMs: tempo(720),
        readout: `Messung ${collapseZero ? '|0⟩' : '|1⟩'} · ${Math.round(freq)} Hz`,
      };
    }

    case 'tunneling': {
      const e = v.energy ?? 1.05;
      const bv = v.barrierV ?? 1.5;
      const tunneled =
        e >= bv || Math.random() < Math.exp(-Math.max(0.2, bv - e) * 1.4);
      const freq = tunneled ? root * (1.2 + e * 0.45) : root * 0.75;
      triggerTone(
        freq,
        tunneled ? 2.8 : 1.6,
        tunneled ? 0.11 : 0.06,
        tunneled ? 0.65 : -0.65,
        0.22
      );
      return {
        nextMs: tempo(760),
        readout: `${tunneled ? 'Transmittiert' : 'Reflektiert'} · ${Math.round(freq)} Hz`,
      };
    }

    case 'protein': {
      const mix = v.foldMix ?? 0.25;
      const res = Math.max(14, Math.round(v.residues ?? 26));
      const step = i % res;
      const scaleIdx =
        (mix < 0.5 ? Math.round(step * 3.6) : step * 2) %
        LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]);
      triggerTone(freq, 3.0, 0.09, Math.sin(step * 0.9) * 0.58, 0.24);
      return {
        nextMs: tempo(780),
        readout: `Rest ${step + 1}/${res} · ${Math.round(freq)} Hz`,
      };
    }

    case 'mitosis': {
      const phase = v.phase ?? 0.55;
      const chrom = Math.max(4, Math.round(v.chromosomes ?? 8));
      const pair = i % chrom;
      const side = i % 2 === 0 ? -1 : 1;
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[(pair * 2) % LYDIAN_PENTATONIC.length]
      );
      triggerTone(freq, 2.9, 0.09, side * (0.15 + phase * 0.65), 0.22);
      return {
        nextMs: tempo(820),
        readout: `Chromatid ${pair + 1}/${chrom} · ${Math.round(freq)} Hz`,
      };
    }

    case 'axon': {
      const nodes = Math.max(2, Math.round(v.nodes ?? 4));
      const node = i % nodes;
      const spike = node === 0 ? 2.2 : 1.5 + (node / nodes) * 0.5;
      const freq = fitOctave(root * spike, root, root * 3.8);
      const pan = (node / Math.max(1, nodes - 1) - 0.5) * 1.4;
      triggerTone(freq, 1.1, 0.115, pan, 0.15);
      return {
        nextMs: Math.max(220, Math.round(540 / (0.5 + (v.myelin ?? 0.8) * 0.8))),
        readout: `Schnürring ${node + 1}/${nodes} · ${Math.round(freq)} Hz`,
      };
    }

    case 'bravais': {
      const lType = Math.round(v.latticeType ?? 2);
      const coord = lType === 0 ? 6 : lType === 1 ? 8 : 12;
      const idx = (i * coord) % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.8, 0.095, Math.cos(i * 1.1) * 0.6, 0.34);
      return { nextMs: tempo(940), readout: `KZ=${coord} · ${Math.round(freq)} Hz` };
    }

    case 'buckyball': {
      const allo = v.allotrope ?? 0.15;
      const ringStep = i % (allo < 0.5 ? 5 : 6);
      const freq = midiToHz(
        root,
        LYDIAN_PENTATONIC[(ringStep * 2) % LYDIAN_PENTATONIC.length]
      );
      triggerTone(
        freq,
        3.5,
        0.09,
        Math.sin((ringStep / 6) * Math.PI * 2) * 0.62,
        0.28
      );
      return {
        nextMs: tempo(860),
        readout: `${allo < 0.5 ? 'C₆₀-Ring' : 'Graphen-Ring'} · ${Math.round(freq)} Hz`,
      };
    }

    case 'quasicrystal': {
      const phi = 1.61803398875;
      const fib = FIBONACCI_SEQ[i % 9];
      const freq = fitOctave(
        root * Math.pow(phi, (fib % 4) * 0.5),
        root,
        root * 4.0
      );
      triggerTone(freq, 3.6, 0.095, Math.sin(i * phi) * 0.68, 0.32);
      return {
        nextMs: tempo(900),
        readout: `φ-Projektion · ${Math.round(freq)} Hz`,
      };
    }

    default: {
      const idx = i % LYDIAN_PENTATONIC.length;
      const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
      triggerTone(freq, 3.6, 0.09, Math.sin(i * 0.9) * 0.62, 0.28);
      return { nextMs: 980, readout: `Harmonisch · ${Math.round(freq)} Hz` };
    }
  }
}
