import { PaletteId, PatternId } from '../patterns/types';

export type SonificationMode = 'ambient' | 'direct';

export interface SynthState {
  patternId: PatternId;
  values: Record<string, number>;
  paletteId: PaletteId;
  playing: boolean;
}

// Consonant pentatonic / Lydian intervals in semitones relative to root
const LYDIAN_PENTATONIC = [0, 2, 4, 6, 7, 9, 11, 12, 14, 16, 18, 19, 21, 24];
// Actual Fibonacci sequence for melodic/harmonic mapping
const FIBONACCI_SEQ = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377];
const GOLDEN_ANGLE = 137.508;

// Subtle root pitch shift per visual color mood (in Hz, calm A2–G3 range)
const PALETTE_ROOT_HZ: Record<PaletteId, number> = {
  amber: 146.83, // D3 (warm golden resonance)
  ocean: 130.81, // C3 (deep open water)
  alabaster: 164.81, // E3 (airy silver harmonics)
  moss: 110.0, // A2 (earthy organic base)
  copper: 138.59, // C#3 (burnished metallic warmth)
  crimson: 123.47, // B2 (deep resonant velvet)
  violet: 155.56, // D#3 (crystalline twilight)
  indigo: 116.54, // A#2 (nocturnal horizon)
  aurora: 174.61, // F3 (shimmering high northern glow)
  solar: 196.0, // G3 (radiant harmonic peak)
  rose: 185.0, // F#3 (delicate quartz tone)
  obsidian: 110.0, // A2 (mineral stillness)
};

function midiToHz(baseHz: number, semitones: number): number {
  return baseHz * Math.pow(2, semitones / 12);
}

function isPrime(num: number): boolean {
  if (num < 2) return false;
  for (let d = 2; d * d <= num; d++) if (num % d === 0) return false;
  return true;
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Generates a smooth, lush stereo impulse response for algorithmic reverb
 * without any external audio file dependencies.
 */
function createReverbImpulse(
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
      // Soft attack envelope + smooth exponential tail
      const env = Math.min(1, i / (sampleRate * 0.015)) * Math.pow(1 - t, decay);
      // One-pole low-pass filtered white noise for warm hall tone
      const white = Math.random() * 2 - 1;
      lastOut = lastOut * 0.72 + white * 0.28;
      data[i] = lastOut * env;
    }
  }
  return impulse;
}

export class AmbientSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private droneFilter: BiquadFilterNode | null = null;
  private chimeFilter: BiquadFilterNode | null = null;
  private droneOscs: OscillatorNode[] = [];
  private droneOscGains: GainNode[] = [];
  private dronePanners: StereoPannerNode[] = [];
  private additiveOscs: OscillatorNode[] = [];
  private additiveGains: GainNode[] = [];
  private delayNode: DelayNode | null = null;
  private delayFeedback: GainNode | null = null;

  private enabled = false;
  private volume = 0.55;
  private sonificationMode: SonificationMode = 'ambient';
  private state: SynthState;

  private stepTimer: number | null = null;
  private stepIndex = 0;
  private lorenzX = 0.1;
  private lorenzY = 0;
  private lorenzZ = 0;
  /** Running position on the Rössler or Aizawa attractor */
  private orbit: [number, number, number] = [0.1, 0, 0];
  /** Angles and angular velocities of both pendulum arms */
  private swing: [number, number, number, number] = [2.26, 2.89, 0, 0];
  private fernStep = 0;
  private onReadout?: (text: string) => void;

  constructor(initialState: SynthState, onReadout?: (text: string) => void) {
    this.state = {
      ...initialState,
      values: { ...initialState.values },
    };
    this.onReadout = onReadout;
    this.resetMotion(initialState.patternId);
  }

  private resetMotion(id: PatternId): void {
    this.stepIndex = 0;
    this.fernStep = 0;
    // The Rössler system needs long to leave the origin, so start on its spiral
    this.orbit = id === 'rossler' ? [4, 4, 0] : [0.1, 0, 0];
    this.swing = [2.26, 2.89, 0, 0];
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Soft limiter / compressor to guarantee zero clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    // Master volume gain
    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(compressor);
    this.masterGain = masterGain;

    // Algorithmic reverb bus
    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 3.4, 2.5);
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.48;
    convolver.connect(reverbWet);
    reverbWet.connect(masterGain);

    // Subtle atmospheric stereo delay feeding into reverb
    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.42;
    const delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.34;
    const delayFilter = ctx.createBiquadFilter();
    delayFilter.type = 'lowpass';
    delayFilter.frequency.value = 1600;
    delay.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delay);
    delayFilter.connect(reverbWet);
    delayFilter.connect(masterGain);
    this.delayNode = delay;
    this.delayFeedback = delayFeedback;

    // Drone filter + gain bus (3 warm oscillators for harmonic chords & Fibonacci drone)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 680;
    droneFilter.Q.value = 0.9;
    this.droneFilter = droneFilter;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.18;
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);
    droneGain.connect(convolver);
    this.droneGain = droneGain;

    // 3 continuous harmonic oscillators (sine / triangle / sine for warm pad)
    const types: OscillatorType[] = ['sine', 'triangle', 'sine'];
    const baseLevels = [0.42, 0.2, 0.26];
    const root = PALETTE_ROOT_HZ[this.state.paletteId];

    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator();
      osc.type = types[i];
      osc.frequency.value = i === 0 ? root * 0.5 : i === 1 ? root : root * 1.5;

      const oscGain = ctx.createGain();
      oscGain.gain.value = baseLevels[i];

      const panner = ctx.createStereoPanner();
      panner.pan.value = i === 1 ? -0.22 : i === 2 ? 0.22 : 0;

      osc.connect(oscGain);
      oscGain.connect(panner);
      panner.connect(droneFilter);
      osc.start();

      this.droneOscs.push(osc);
      this.droneOscGains.push(oscGain);
      this.dronePanners.push(panner);
    }

    // 8-partial additive oscillator bank exclusively for live Fourier synthesis
    for (let k = 1; k <= 8; k++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = root * k;

      const g = ctx.createGain();
      g.gain.value = 0.0001;

      const p = ctx.createStereoPanner();
      p.pan.value = ((k % 2 === 0 ? 1 : -1) * (k - 1)) / 14;

      osc.connect(g);
      g.connect(p);
      p.connect(droneFilter);
      osc.start();

      this.additiveOscs.push(osc);
      this.additiveGains.push(g);
    }

    // Chime / plucked glass-tone bus feeding delay + reverb + master
    const chimeFilter = ctx.createBiquadFilter();
    chimeFilter.type = 'lowpass';
    chimeFilter.frequency.value = 2100;
    chimeFilter.Q.value = 0.7;
    chimeFilter.connect(masterGain);
    chimeFilter.connect(convolver);
    chimeFilter.connect(delay);
    this.chimeFilter = chimeFilter;

    return ctx;
  }

  public async setEnabled(enabled: boolean): Promise<boolean> {
    this.enabled = enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      if (!ctx) {
        this.enabled = false;
        return false;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.applyContinuousParams();
      this.rampMaster(this.state.playing ? this.volume * 0.72 : this.volume * 0.16);
      this.startSequencer();
      return true;
    } else {
      this.stopSequencer();
      this.rampMaster(0.0001);
      this.onReadout?.('');
      return false;
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.enabled) {
      this.rampMaster(this.state.playing ? this.volume * 0.72 : this.volume * 0.16);
    }
  }

  public setSonificationMode(mode: SonificationMode): void {
    if (this.sonificationMode === mode) return;
    this.sonificationMode = mode;
    if (this.enabled && this.ctx) {
      this.applyContinuousParams();
    }
  }

  public updateState(next: Partial<SynthState>): void {
    if (next.patternId && next.patternId !== this.state.patternId) {
      // Every model starts its melody from the beginning
      this.resetMotion(next.patternId);
    }
    this.state = {
      ...this.state,
      ...next,
      values: next.values ? { ...next.values } : this.state.values,
    };
    if (!this.enabled || !this.ctx) return;

    this.applyContinuousParams();
    this.rampMaster(this.state.playing ? this.volume * 0.72 : this.volume * 0.16);
  }

  private rampMaster(target: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.22);
  }

  /**
   * Smoothly retunes drone oscillators and filters whenever parameters change.
   */
  private applyContinuousParams(): void {
    if (
      !this.ctx ||
      !this.droneFilter ||
      !this.chimeFilter ||
      !this.droneGain ||
      this.droneOscs.length < 3
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const root = PALETTE_ROOT_HZ[this.state.paletteId];
    const v = this.state.values;
    const tau = 0.28;

    let f0 = root * 0.5;
    let f1 = root;
    let f2 = root * 1.5;
    let cutoff = 680;
    let droneLevel = 0.2;
    let chimeCut = 2100;

    switch (this.state.patternId) {
      case 'fibonacci': {
        const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
        const detuneHz = angleDist * 0.85;
        const domeNorm = ((v.dome ?? 0.85) + 1.0) / 3.2;
        if (this.sonificationMode === 'direct') {
          const phi = 1.61803398875;
          f0 = root * 0.5;
          f1 = root + detuneHz;
          f2 = root * phi + detuneHz * 0.5;
          cutoff = 920 + domeNorm * 950;
          chimeCut = 2600;
          droneLevel = 0.22;
        } else {
          f0 = root * 0.5;
          f1 = root + detuneHz;
          f2 = root * 1.61803398875 * 0.75 + detuneHz * 0.5;
          cutoff = 420 + domeNorm * 720;
          chimeCut = 1500 + domeNorm * 1400 - Math.min(400, angleDist * 55);
          droneLevel = 0.19;
        }
        break;
      }

      case 'nautilus': {
        const growth = v.growth ?? 0.176;
        const pitch = v.pitch ?? 0.45;
        const ratio = Math.exp(growth * 2.2);
        f0 = root * 0.5;
        f1 = root * Math.min(2.0, Math.max(1.0, ratio * 0.85));
        f2 = root * 1.5;
        cutoff = 480 + ((pitch + 1.4) / 3.4) * 900;
        chimeCut = 1800 + ((pitch + 1.4) / 3.4) * 1400;
        droneLevel = 0.22;
        break;
      }

      case 'wave': {
        const amp = v.amplitude ?? 1.35;
        const freq = v.frequency ?? 1.75;
        const sym = Math.max(0, Math.round(v.symmetry ?? 3));
        const symRatio = 1 + (sym % 5) * 0.25;
        f0 = root * 0.5;
        f1 = root * (0.85 + freq * 0.15);
        f2 = root * symRatio;
        cutoff = 380 + amp * 340;
        chimeCut = 1600 + amp * 420;
        droneLevel = 0.24 + Math.min(0.1, amp * 0.03);
        break;
      }

      case 'lissajous': {
        // Direct just-intonation chord from integer frequency ratios a : b : c!
        const a = Math.max(1, Math.round(v.freqA ?? 3));
        const b = Math.max(1, Math.round(v.freqB ?? 4));
        const c = Math.max(1, Math.round(v.freqC ?? 5));
        const phaseDeg = v.phase ?? 52;
        const base = root * 0.34;
        f0 = this.fitOctave(base * a, root * 0.5, root * 1.1);
        f1 = this.fitOctave(base * b, root * 0.85, root * 2.2);
        f2 = this.fitOctave(base * c, root * 1.1, root * 2.8);
        // Subtle phase detuning creates meditative binaural shimmer
        const beat = (phaseDeg / 180) * 1.8;
        f1 += beat * 0.5;
        f2 -= beat * 0.4;
        cutoff = 720 + (phaseDeg / 180) * 620;
        chimeCut = 2200;
        droneLevel = 0.3;
        break;
      }

      case 'lorenz': {
        const sigma = v.sigma ?? 10;
        const rho = v.rho ?? 28;
        const beta = v.beta ?? 2.67;
        f0 = root * 0.5;
        f1 = root * (0.9 + (sigma / 20) * 0.35);
        f2 = root * (1.2 + (beta / 5) * 0.55);
        cutoff = 360 + ((rho - 14) / 26) * 840;
        chimeCut = 1500 + ((rho - 14) / 26) * 1400;
        droneLevel = 0.25;
        break;
      }

      case 'rose': {
        const petals = Math.round(v.petals ?? 6);
        const layers = Math.round(v.layers ?? 8);
        const open = v.openness ?? 0.95;
        f0 = root * 0.5;
        f1 = root * (petals % 2 === 0 ? 1.25 : 1.333);
        f2 = root * (1.5 + layers * 0.025);
        cutoff = 450 + open * 680;
        chimeCut = 1700 + open * 1100;
        droneLevel = 0.18;
        break;
      }

      case 'fourier': {
        const freqMul = v.frequency ?? 1.0;
        const amp = v.amplitude ?? 1.25;
        const helix = v.helix ?? 0.45;
        f0 = root * 0.5 * freqMul;
        f1 = root * freqMul;
        f2 = root * freqMul;
        cutoff = 950 + helix * 1450;
        chimeCut = 2600;
        droneLevel = 0.22 + Math.min(0.12, amp * 0.06);
        break;
      }

      case 'torusknot': {
        const p = Math.max(1, Math.round(v.p ?? 3));
        const q = Math.max(1, Math.round(v.q ?? 5));
        f0 = root * 0.5;
        f1 = this.fitOctave(root * (p / Math.max(1, q)) * 2, root * 0.75, root * 2);
        f2 = this.fitOctave(root * (q / Math.max(1, p)), root, root * 2.5);
        cutoff = 520 + (v.tube ?? 0.17) * 1800;
        chimeCut = 2100;
        droneLevel = 0.22;
        break;
      }

      case 'mobius': {
        const twists = Math.max(1, Math.round(v.twists ?? 1));
        const width = v.width ?? 1.2;
        f0 = root * 0.5;
        f1 = root * (twists % 2 === 1 ? 1.189 : 1.25); // eerie minor-third / major-third inversion
        f2 = root * (1.5 + twists * 0.04);
        cutoff = 420 + width * 380;
        chimeCut = 1850;
        droneLevel = 0.2;
        break;
      }

      case 'superformula': {
        const m = Math.max(2, Math.round(v.symmetry ?? 6));
        const n1 = v.n1 ?? 0.85;
        f0 = root * 0.5;
        f1 = this.fitOctave(root * (1 + (m % 5) * 0.125), root, root * 2);
        f2 = root * (1.5 + Math.min(0.5, 0.25 / Math.max(0.35, n1)));
        cutoff = 500 + Math.min(1100, (v.n2 ?? 1.85) * 320);
        chimeCut = 2300;
        droneLevel = 0.21;
        break;
      }

      case 'lsystem': {
        const gens = Math.round(v.generations ?? 5);
        const growth = v.growth ?? 1.0;
        f0 = root * 0.5;
        f1 = root * (1.2 + gens * 0.04);
        f2 = root * 1.5;
        cutoff = 380 + growth * 920;
        chimeCut = 1500 + growth * 1200;
        droneLevel = 0.19;
        break;
      }

      case 'helix': {
        const turns = v.turns ?? 2.6;
        const rad = v.radius ?? 1.55;
        f0 = root * 0.5;
        f1 = root * 1.25;
        f2 = root * (1.5 + (turns - 1.2) * 0.08);
        cutoff = 480 + rad * 380;
        chimeCut = 2250;
        droneLevel = 0.22;
        break;
      }

      case 'hyperboloid': {
        const twist = v.twist ?? 112;
        f0 = root * 0.5;
        f1 = root * (1.0 + (twist / 180) * 0.5);
        f2 = root * 1.5;
        cutoff = 460 + (v.waist ?? 2.35) * 280;
        chimeCut = 2150;
        droneLevel = 0.2;
        break;
      }

      case 'platonic': {
        const order = Math.max(0, Math.min(3, Math.round(v.order ?? 2)));
        const ratios = [1.333, 1.5, 1.618, 1.75]; // pure geometric fifth / golden / crystalline intervals
        f0 = root * 0.5;
        f1 = root;
        f2 = root * ratios[order];
        cutoff = 620 + (v.detail ?? 1) * 380;
        chimeCut = 2400;
        droneLevel = 0.23;
        break;
      }

      case 'pi': {
        const n = Math.max(3, Math.round(v.polygon ?? 10));
        f0 = root * 0.5;
        f1 = root * (Math.PI / 2); // symbolic π/2 ratio softened in low register
        f2 = root * 1.5;
        cutoff = 460 + Math.min(1100, n * 18);
        chimeCut = 2200;
        droneLevel = 0.2;
        break;
      }

      case 'chladni': {
        const tone = this.plateTone(root, v.modeN ?? 2, v.modeM ?? 5);
        f0 = root * 0.5;
        f1 = this.fitOctave(tone, root, root * 2);
        f2 = f1 + 1.2 + (v.amp ?? 0.55) * 3; // slow beating of a ringing plate
        cutoff = 460 + (v.amp ?? 0.55) * 620;
        chimeCut = 2900;
        droneLevel = v.modeN === v.modeM ? 0.06 : 0.2;
        break;
      }

      case 'growth': {
        const rate = v.rate ?? 0.32;
        f0 = root * 0.5;
        f1 = root;
        f2 = root * (1 + rate); // faster growth widens the interval
        cutoff = 440 + rate * 1100;
        chimeCut = 2300;
        droneLevel = 0.18;
        break;
      }

      case 'ulam': {
        f0 = root * 0.5;
        f1 = root * 0.75;
        f2 = root;
        cutoff = 380 + (v.height ?? 1.15) * 180;
        chimeCut = 3000;
        droneLevel = 0.12; // quiet bed, the primes carry the rhythm
        break;
      }

      case 'rossler': {
        const c = v.c ?? 5.7;
        f0 = root * 0.5;
        f1 = root;
        f2 = root * (1.2 + (c - 3.5) * 0.06); // minor third opens with rising c
        cutoff = 420 + c * 65;
        chimeCut = 2100;
        droneLevel = 0.2;
        break;
      }

      case 'aizawa': {
        f0 = root * 0.5;
        f1 = root * (1 + (v.e ?? 0.25) * 0.5);
        f2 = root * 1.5;
        cutoff = 380 + (v.a ?? 0.95) * 420;
        chimeCut = 2500;
        droneLevel = 0.19;
        break;
      }

      case 'pendulum': {
        // Longer arms swing slower and sound deeper: ω ~ √(g / L)
        const omega = Math.sqrt((v.gravity ?? 9.8) / (v.length2 ?? 1.25));
        f0 = root * 0.5;
        f1 = this.fitOctave(root * (omega / 2.8), root * 0.75, root * 1.5);
        f2 = root * 1.5;
        cutoff = 400 + (v.mass2 ?? 1.1) * 160;
        chimeCut = 2000;
        droneLevel = 0.17;
        break;
      }

      case 'barnsley': {
        f0 = root * 0.5;
        f1 = root;
        f2 = root * 1.5;
        cutoff = 480 + (v.wind ?? 0.65) * 520; // wind opens the filter
        chimeCut = 2400;
        droneLevel = 0.18;
        break;
      }

      case 'mandelbrot': {
        f0 = root * 0.5;
        f1 = root * 0.75;
        f2 = root * (1.5 - (v.juliaMode ?? 0) * 0.3); // fifth darkens toward Julia
        cutoff = 360 + (v.iterations ?? 32) * 14;
        chimeCut = 2600;
        droneLevel = 0.2;
        break;
      }

      case 'spirograph': {
        const outer = Math.round(v.outerR ?? 9);
        const inner = Math.min(outer - 1, Math.round(v.innerR ?? 4));
        f0 = root * 0.5;
        f1 = root;
        f2 = this.fitOctave((root * outer) / inner, root, root * 2); // gear ratio
        cutoff = 460 + (v.pen ?? 2.3) * 210;
        chimeCut = 2500;
        droneLevel = 0.18;
        break;
      }

      case 'klein': {
        f0 = root * 0.5;
        f1 = root * 1.189;
        f2 = root * (1.414 + (v.twist ?? 1) * 0.04); // tritone: neither inside nor outside
        cutoff = 400 + (v.ripple ?? 0.12) * 1400;
        chimeCut = 1900;
        droneLevel = 0.18;
        break;
      }

      case 'tesseract': {
        f0 = root * 0.5;
        f1 = root;
        f2 = root * (1.5 + ((v.rotXW ?? 0.85) - (v.rotYZ ?? 0.45)) * 0.02);
        cutoff = 420 + (5.5 - (v.distance ?? 3.4)) * 230;
        chimeCut = 2800;
        droneLevel = 0.18;
        break;
      }

      case 'orbitals': {
        const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
        const l = Math.max(0, Math.min(n - 1, Math.round(v.l ?? 2)));
        // Bohr/Rydberg energy scale E_n ~ 1 - 1/n^2
        const eRatio = 1 + (1 - 1 / (n * n));
        f0 = root * 0.5;
        f1 = root * eRatio;
        f2 = root * (1.25 + l * 0.18);
        cutoff = 520 + l * 320;
        chimeCut = 2600;
        droneLevel = 0.19;
        break;
      }

      case 'doubleslit': {
        const sep = v.slitSep ?? 1.15;
        const wl = v.wavelength ?? 0.62;
        f0 = root * 0.5;
        f1 = root / Math.max(0.5, wl * 1.2);
        f2 = f1 + sep * 1.4; // Interference beating frequency proportional to slit separation
        cutoff = 600 + (v.slitWidth ?? 0.28) * 1400;
        chimeCut = 2400;
        droneLevel = 0.23;
        break;
      }

      case 'bloch': {
        const th = ((v.theta ?? 54) * Math.PI) / 180;
        const p1 = Math.sin(th * 0.5) ** 2;
        f0 = root * 0.5;
        f1 = root * (1 + p1 * 0.5);
        f2 = root * (1.5 + (v.rabiFreq ?? 1.1) * 0.12);
        cutoff = 580 + p1 * 880;
        chimeCut = 2500;
        droneLevel = 0.2;
        break;
      }

      case 'tunneling': {
        const e = v.energy ?? 1.05;
        const bv = v.barrierV ?? 1.5;
        f0 = root * 0.5;
        f1 = root * (0.85 + e * 0.35);
        f2 = root * (e < bv ? 1.189 : 1.5);
        cutoff = e < bv ? 380 + e * 240 : 880 + e * 260;
        chimeCut = 2200;
        droneLevel = 0.2;
        break;
      }

      case 'protein': {
        const mix = v.foldMix ?? 0.25;
        f0 = root * 0.5;
        f1 = root * (1.2 + mix * 0.22);
        f2 = root * (1.5 + (v.twist ?? 1.0) * 0.12);
        cutoff = 460 + (1 - mix) * 440;
        chimeCut = 2150;
        droneLevel = 0.2;
        break;
      }

      case 'mitosis': {
        const phase = v.phase ?? 0.55;
        f0 = root * 0.5;
        f1 = root * (1 + phase * 0.33);
        f2 = root * (1.5 + (1 - phase) * 0.16);
        cutoff = 460 + phase * 620;
        chimeCut = 2200;
        droneLevel = 0.21;
        break;
      }

      case 'axon': {
        const myelin = v.myelin ?? 0.8;
        f0 = root * 0.5;
        f1 = root;
        f2 = root * (1.25 + myelin * 0.25);
        cutoff = 480 + (v.stimulus ?? 1.25) * 420;
        chimeCut = 2600;
        droneLevel = 0.17;
        break;
      }

      case 'bravais': {
        const lType = Math.round(v.latticeType ?? 2);
        const ratios = [1.25, 1.333, 1.5];
        f0 = root * 0.5;
        f1 = root;
        f2 = root * (ratios[lType] ?? 1.5);
        cutoff = 560 + (v.cells ?? 1) * 320;
        chimeCut = 2750;
        droneLevel = 0.21;
        break;
      }

      case 'buckyball': {
        const allo = v.allotrope ?? 0.15;
        f0 = root * 0.5;
        f1 = root * (1.333 - allo * 0.14);
        f2 = root * (1.618 - allo * 0.118);
        cutoff = 540 + (v.ripple ?? 0.22) * 800;
        chimeCut = 2700;
        droneLevel = 0.21;
        break;
      }

      case 'quasicrystal': {
        const phi = 1.61803398875;
        f0 = root * 0.5;
        f1 = root * (phi * 0.75);
        f2 = root * phi;
        cutoff = 580 + (v.shells ?? 2) * 280;
        chimeCut = 2900;
        droneLevel = 0.22;
        break;
      }

      default: {
        f0 = root * 0.5;
        f1 = root;
        f2 = root * 1.498; // warm just fifth
        cutoff = 520 + (v.speed ?? 0.8) * 320;
        chimeCut = 2250;
        droneLevel = 0.21;
        break;
      }
    }

    const isFourier = this.state.patternId === 'fourier';
    this.droneOscs[0].frequency.setTargetAtTime(f0, now, tau);
    this.droneOscs[1].frequency.setTargetAtTime(f1, now, tau);
    this.droneOscs[2].frequency.setTargetAtTime(f2, now, tau);

    // Crossfade classic drone vs. 8-partial additive Fourier bank
    const baseLevels = [0.42, 0.2, 0.26];
    this.droneOscGains.forEach((g, idx) => {
      const target = isFourier ? 0.0001 : baseLevels[idx];
      g.gain.setTargetAtTime(target, now, 0.2);
    });

    if (this.additiveOscs.length === 8) {
      const fBase = root * (v.frequency ?? 1.0);
      const ampScale = Math.min(1.2, (v.amplitude ?? 1.25) / 1.25);
      // Normalize so loud stacked sawtooth waves stay gentle & velvety
      let sum = 0;
      for (let k = 1; k <= 8; k++) sum += v[`h${k}`] ?? 0;
      const norm = sum > 0.01 ? 0.58 / Math.max(1.1, sum) : 0;

      for (let i = 0; i < 8; i++) {
        const k = i + 1;
        this.additiveOscs[i].frequency.setTargetAtTime(fBase * k, now, 0.14);
        const targetGain = isFourier
          ? Math.max(0.0001, (v[`h${k}`] ?? 0) * norm * ampScale)
          : 0.0001;
        this.additiveGains[i].gain.setTargetAtTime(targetGain, now, 0.14);
      }
    }

    this.droneFilter.frequency.setTargetAtTime(cutoff, now, tau);
    this.chimeFilter.frequency.setTargetAtTime(chimeCut, now, tau);
    this.droneGain.gain.setTargetAtTime(droneLevel, now, tau);

    if (this.delayNode && this.delayFeedback) {
      const delayTime = this.state.patternId === 'nautilus' ? 0.5 : 0.38;
      this.delayNode.delayTime.setTargetAtTime(delayTime, now, 0.3);
      this.delayFeedback.gain.setTargetAtTime(0.32, now, 0.3);
    }
  }

  /** On a vibrating plate the pitch grows with n² + m². */
  private plateTone(root: number, n: number, m: number): number {
    return (root * (n * n + m * m)) / 5;
  }

  private advanceOrbit(
    flow: (p: [number, number, number]) => [number, number, number],
    dt: number,
    steps: number
  ): void {
    let [x, y, z] = this.orbit;
    for (let k = 0; k < steps; k++) {
      const [dx, dy, dz] = flow([x, y, z]);
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      if (!(Math.abs(x) + Math.abs(y) + Math.abs(z) < 120)) [x, y, z] = [0.1, 0, 0];
    }
    this.orbit = [x, y, z];
  }

  /** Moves the double pendulum on and returns the speed of the outer mass. */
  private advancePendulum(l2: number, m2: number, g: number): number {
    const l1 = 1.75;
    const m1 = 1;
    const dt = 0.004;
    let [a1, a2, w1, w2] = this.swing;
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
    if (!(Math.abs(w1) < 40 && Math.abs(w2) < 60)) [a1, a2, w1, w2] = [2.26, 2.89, 0, 0];
    this.swing = [a1, a2, w1, w2];
    return Math.sqrt(
      (l1 * w1) ** 2 + (l2 * w2) ** 2 + 2 * l1 * l2 * w1 * w2 * Math.cos(a1 - a2)
    );
  }

  private fitOctave(freq: number, minHz: number, maxHz: number): number {
    let f = freq;
    while (f < minHz) f *= 2;
    while (f > maxHz) f *= 0.5;
    return f;
  }

  private triggerTone(
    freq: number,
    duration = 3.2,
    peakGain = 0.11,
    pan = 0,
    harmonicMix = 0.25
  ): void {
    if (!this.ctx || !this.chimeFilter) return;
    const now = this.ctx.currentTime;

    const direct = this.sonificationMode === 'direct';
    const osc = this.ctx.createOscillator();
    osc.type = direct ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle harmonic overtone (soft bell character, sharper in Data-Sonification mode)
    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * (direct ? 1.5 : 2), now);
    const overGain = this.ctx.createGain();
    overGain.gain.value = direct ? harmonicMix * 0.65 : harmonicMix;

    const effDur = direct ? Math.max(0.55, duration * 0.62) : duration;
    const attack = direct ? 0.032 : 0.11;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(peakGain, now + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, now + effDur);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(panner);
    panner.connect(this.chimeFilter);

    osc.start(now);
    overtone.start(now);
    const stopAt = now + effDur + 0.08;
    osc.stop(stopAt);
    overtone.stop(stopAt);

    osc.onended = () => {
      osc.disconnect();
      overtone.disconnect();
      overGain.disconnect();
      env.disconnect();
      panner.disconnect();
    };
  }

  private stepSequencer = (): void => {
    if (!this.enabled || !this.ctx) return;

    const v = this.state.values;
    const root = PALETTE_ROOT_HZ[this.state.paletteId];
    const i = this.stepIndex++;
    let nextMs = 1150;
    const tempo = (ms: number) => ms / (0.6 + (v.speed ?? 0.8) * 0.5);

    if (this.state.playing) {
      switch (this.state.patternId) {
        case 'fibonacci': {
          const fib = FIBONACCI_SEQ[i % FIBONACCI_SEQ.length];
          const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
          const speed = Math.max(0.25, v.speed ?? 0.7);
          const pan = Math.sin(i * ((v.angle ?? GOLDEN_ANGLE) * Math.PI) / 180) * 0.65;
          if (this.sonificationMode === 'direct') {
            const phi = 1.61803398875;
            const prevFib = FIBONACCI_SEQ[Math.max(0, (i % FIBONACCI_SEQ.length) - 1)];
            const ratio = fib / prevFib;
            const freq = this.fitOctave(root * ratio * (angleDist < 0.8 ? 1 : 1 + angleDist * 0.015), root * 0.75, root * 3.2);
            this.triggerTone(freq, 2.2, 0.12, pan, 0.18);
            nextMs = Math.max(360, Math.round(960 / (0.6 + speed * 0.55)));
            this.onReadout?.(`F/F₋₁ = ${ratio.toFixed(4)} (φ≈${phi.toFixed(3)}) · ${Math.round(freq)} Hz`);
          } else {
            const scaleIdx = fib % LYDIAN_PENTATONIC.length;
            const detuneCents = angleDist * 2.4 * (i % 2 === 0 ? 1 : -1);
            const freq =
              midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]) *
              Math.pow(2, detuneCents / 1200);
            this.triggerTone(freq, 3.6, 0.11, pan, 0.22);
            nextMs = Math.max(520, Math.min(2200, 1280 / (0.6 + speed * 0.55)));
            this.onReadout?.(`F = ${fib} · ${Math.round(freq)} Hz`);
          }
          break;
        }

        case 'nautilus': {
          const growth = v.growth ?? 0.176;
          const chambers = Math.round(v.chambers ?? 36);
          const stepCount = Math.max(5, Math.min(12, Math.round(chambers / 4)));
          const n = i % stepCount;
          // Logarithmic pitch climb inspired by chamber ratio
          const logSemis = Math.round(n * (growth * 14));
          const freq = this.fitOctave(
            midiToHz(root, LYDIAN_PENTATONIC[logSemis % LYDIAN_PENTATONIC.length]),
            root,
            root * 4.2
          );
          const pan = Math.cos(n * 0.9) * 0.58;
          this.triggerTone(freq, 3.8, 0.1, pan, 0.28);
          nextMs = 980;
          this.onReadout?.(`e^(${growth.toFixed(3)}θ) · ${Math.round(freq)} Hz`);
          break;
        }

        case 'wave': {
          const sym = Math.max(1, Math.round(v.symmetry ?? 3));
          const freqParam = v.frequency ?? 1.75;
          const idx = (i * sym) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin(i * 0.85) * 0.52;
          const speed = Math.max(0.25, v.speed ?? 0.85);
          this.triggerTone(freq, 4.1, 0.085, pan, 0.18);
          nextMs = Math.max(680, 1550 / (0.55 + freqParam * 0.25 + speed * 0.2));
          this.onReadout?.(`m = ${sym} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'lissajous': {
          const a = Math.max(1, Math.round(v.freqA ?? 3));
          const b = Math.max(1, Math.round(v.freqB ?? 4));
          const c = Math.max(1, Math.round(v.freqC ?? 5));
          const triad = [a, b, c];
          const chosen = triad[i % 3];
          const freq = this.fitOctave(root * 0.5 * chosen, root, root * 3.5);
          const pan = ((i % 3) - 1) * 0.45;
          this.triggerTone(freq, 3.9, 0.085, pan, 0.2);
          nextMs = 1320;
          this.onReadout?.(`${a} : ${b} : ${c} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'lorenz': {
          // Advance miniature Lorenz system to drive generative stereo pitch & pan!
          const sigma = v.sigma ?? 10;
          const rho = v.rho ?? 28;
          const beta = v.beta ?? 2.67;
          const dt = 0.025;
          for (let k = 0; k < 4; k++) {
            const dx = sigma * (this.lorenzY - this.lorenzX);
            const dy = this.lorenzX * (rho - this.lorenzZ) - this.lorenzY;
            const dz = this.lorenzX * this.lorenzY - beta * this.lorenzZ;
            this.lorenzX += dx * dt;
            this.lorenzY += dy * dt;
            this.lorenzZ += dz * dt;
            if (!Number.isFinite(this.lorenzX) || Math.abs(this.lorenzX) > 60) {
              this.lorenzX = 0.1;
              this.lorenzY = 0;
              this.lorenzZ = 0;
            }
          }
          const idx =
            Math.abs(Math.round(this.lorenzZ * 0.45)) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.max(-0.75, Math.min(0.75, this.lorenzX / 20));
          // Gently pan drone shimmer between butterfly wings
          if (this.ctx && this.dronePanners[1] && this.dronePanners[2]) {
            this.dronePanners[1].pan.setTargetAtTime(pan * 0.6, this.ctx.currentTime, 0.45);
            this.dronePanners[2].pan.setTargetAtTime(-pan * 0.6, this.ctx.currentTime, 0.45);
          }
          const speed = Math.max(0.25, v.speed ?? 1.0);
          this.triggerTone(freq, 3.3, 0.095, pan, 0.24);
          nextMs = Math.max(540, Math.min(1800, 1080 / (0.6 + speed * 0.45)));
          this.onReadout?.(`z = ${this.lorenzZ.toFixed(1)} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'rose': {
          const petals = Math.max(2, Math.round(v.petals ?? 6));
          const layers = Math.max(3, Math.round(v.layers ?? 8));
          const petalIdx = (i * 2) % petals;
          const layerOffset = Math.floor(i / petals) % Math.min(4, layers);
          const scaleIdx =
            (petalIdx + layerOffset * 2) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]);
          const pan = Math.cos((petalIdx / petals) * Math.PI * 2) * 0.6;
          this.triggerTone(freq, 3.8, 0.095, pan, 0.26);
          nextMs = 920;
          this.onReadout?.(`${petals} Blätter · ${Math.round(freq)} Hz`);
          break;
        }

        case 'fourier': {
          // Gently pluck active overtones in sequence on top of the live additive drone
          const activeHarmonics: Array<{ k: number; amp: number }> = [];
          for (let k = 1; k <= 8; k++) {
            const a = v[`h${k}`] ?? 0;
            if (a > 0.03) activeHarmonics.push({ k, amp: a });
          }
          const fBase = root * (v.frequency ?? 1.0);
          if (activeHarmonics.length > 0) {
            const pick = activeHarmonics[i % activeHarmonics.length];
            const overtoneFreq = fBase * pick.k;
            const pan = ((pick.k % 2 === 0 ? 1 : -1) * (pick.k - 1)) / 12;
            this.triggerTone(overtoneFreq, 2.8, Math.min(0.08, pick.amp * 0.065), pan, 0.08);
            this.onReadout?.(
              `Additiv · ${activeHarmonics.length} Obertöne · f₀ ${Math.round(fBase)} Hz`
            );
          } else {
            this.onReadout?.('Keine aktiven Obertöne');
          }
          const speed = Math.max(0.25, v.speed ?? 0.85);
          nextMs = Math.max(600, Math.min(1800, 1180 / (0.6 + speed * 0.45)));
          break;
        }

        case 'torusknot': {
          const p = Math.max(1, Math.round(v.p ?? 3));
          const q = Math.max(1, Math.round(v.q ?? 5));
          const idx = ((i * p) + Math.floor(i / q)) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin(i * (p / Math.max(1, q)) * 1.4) * 0.65;
          const sp = Math.max(0.25, v.speed ?? 0.75);
          this.triggerTone(freq, 3.5, 0.1, pan, 0.24);
          nextMs = Math.max(580, Math.min(1800, 1120 / (0.6 + sp * 0.45)));
          this.onReadout?.(`T(${p}, ${q}) · ${Math.round(freq)} Hz`);
          break;
        }

        case 'mobius': {
          const twists = Math.max(1, Math.round(v.twists ?? 1));
          // Mirrored pitch contour every cycle reflects one-sided traversal
          const cycle = Math.floor(i / 6) % 2;
          const step = cycle === 0 ? i % 6 : 5 - (i % 6);
          const idx = (step * twists) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.cos(i * 0.65) * 0.7 * (cycle === 0 ? 1 : -1);
          const sp = Math.max(0.25, v.speed ?? 0.7);
          this.triggerTone(freq, 3.9, 0.095, pan, 0.22);
          nextMs = Math.max(660, Math.min(1900, 1240 / (0.6 + sp * 0.45)));
          this.onReadout?.(`k = ${twists} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'superformula': {
          const m = Math.max(2, Math.round(v.symmetry ?? 6));
          const idx = (i * Math.max(1, m % 7)) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin((i / m) * Math.PI * 2) * 0.58;
          this.triggerTone(freq, 3.6, 0.095, pan, 0.28);
          nextMs = 980;
          this.onReadout?.(`m = ${m} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'lsystem': {
          const gens = Math.max(2, Math.round(v.generations ?? 5));
          const growth = Math.max(0.2, v.growth ?? 1);
          const idx = (i * 2 + (i % gens)) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin(i * 1.15) * 0.62;
          this.triggerTone(freq, 3.8, 0.095 * (0.65 + 0.35 * growth), pan, 0.2);
          nextMs = Math.max(680, Math.round(1350 - growth * 360));
          this.onReadout?.(`Gen ${gens} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'helix': {
          const rungs = Math.max(12, Math.round(v.rungs ?? 30));
          const step = i % Math.min(12, rungs);
          const pair = i % 2 === 0 ? 0 : 4;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[(step + pair) % LYDIAN_PENTATONIC.length]);
          const pan = (i % 2 === 0 ? -0.58 : 0.58) * Math.cos(i * 0.45);
          const sp = Math.max(0.25, v.speed ?? 0.7);
          this.triggerTone(freq, 3.4, 0.095, pan, 0.25);
          nextMs = Math.max(540, Math.min(1650, 1060 / (0.55 + sp * 0.45)));
          this.onReadout?.(`Helix · ${Math.round(freq)} Hz`);
          break;
        }

        case 'hyperboloid': {
          const struts = Math.max(12, Math.round(v.struts ?? 36));
          const twist = Math.round(v.twist ?? 112);
          const idx = (i + Math.round(twist / 24)) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin((i / Math.min(16, struts)) * Math.PI * 2) * 0.68;
          this.triggerTone(freq, 3.7, 0.09, pan, 0.3);
          nextMs = 960;
          this.onReadout?.(`Δφ ${twist}° · ${Math.round(freq)} Hz`);
          break;
        }

        case 'platonic': {
          const order = Math.max(0, Math.min(3, Math.round(v.order ?? 2)));
          const faces = [4, 8, 20, 12][order];
          const idx = ((i * (order + 2)) % 8) + 2;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx % LYDIAN_PENTATONIC.length]);
          const pan = Math.cos(i * 1.25) * 0.55;
          this.triggerTone(freq, 4.0, 0.1, pan, 0.34);
          nextMs = 1040;
          this.onReadout?.(`${faces} Flächen · ${Math.round(freq)} Hz`);
          break;
        }

        case 'pi': {
          // Encode actual decimal digits of π (3.14159265358979323846...) into chimes!
          const piDigits = [3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5, 8, 9, 7, 9, 3, 2, 3, 8, 4, 6];
          const digit = piDigits[i % piDigits.length];
          const freq = midiToHz(root, LYDIAN_PENTATONIC[digit % LYDIAN_PENTATONIC.length]);
          const pan = Math.sin(i * 0.72) * 0.58;
          const rate = Math.max(10, v.rate ?? 70);
          this.triggerTone(freq, 3.2, 0.095, pan, 0.24);
          nextMs = Math.max(480, Math.min(1400, 1280 - rate * 3.1));
          this.onReadout?.(`π-Ziffer ${digit} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'chladni': {
          const n = Math.round(v.modeN ?? 2);
          const m = Math.round(v.modeM ?? 5);
          if (n === m) {
            // Both cosine products cancel out, the plate does not move
            this.onReadout?.('n = m · Platte ruht');
            break;
          }
          // The chosen figure, answered by its neighbours on the same plate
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
          // A neighbour with p = q has no tone either
          const tone = p === q ? this.plateTone(root, n, m) : this.plateTone(root, p, q);
          const freq = this.fitOctave(tone, root, root * 5);
          const peak = 0.05 + Math.min(0.06, (v.amp ?? 0.55) * 0.07);
          this.triggerTone(freq, 4.2, peak, i % 2 === 0 ? -0.35 : 0.35, 0.34);
          nextMs = tempo(1250);
          this.onReadout?.(`n ${p} · m ${q} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'growth': {
          // Logistic curve: slow start, steep middle, level at the limit
          const start = v.start ?? 1;
          const limit = v.limit ?? 14;
          const t = i % 14;
          const size =
            limit /
            (1 + ((limit - start) / start) * Math.exp(-(v.rate ?? 0.32) * 1.6 * t));
          const idx = Math.round((size / limit) * (LYDIAN_PENTATONIC.length - 1));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3, 0.095, (t / 13) * 1.2 - 0.6, 0.22);
          nextMs = t === 13 ? 1900 : tempo(820);
          this.onReadout?.(
            `N = ${size.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'ulam': {
          // Count along the spiral: primes sound, all other numbers are rests
          const size = Math.round(v.size ?? 35);
          const num = (i % (size * size)) + 1;
          nextMs = tempo(300);
          if (isPrime(num)) {
            const freq = midiToHz(root, LYDIAN_PENTATONIC[num % LYDIAN_PENTATONIC.length]);
            this.triggerTone(freq, 2.2, 0.095, Math.sin(Math.sqrt(num) * Math.PI) * 0.65, 0.3);
            this.onReadout?.(`${num} ist prim · ${Math.round(freq)} Hz`);
          }
          break;
        }

        case 'rossler': {
          const a = v.a ?? 0.2;
          const b = v.b ?? 0.2;
          const c = v.c ?? 5.7;
          this.advanceOrbit(
            ([x, y, z]) => [-y - z, x + a * y, b + z * (x - c)],
            0.02,
            50
          );
          const [x, y, z] = this.orbit;
          // The flat spiral is the melody, the fold upward jumps an octave
          const folded = z > 4;
          const idx = Math.min(7, Math.round(Math.hypot(x, y) * 0.6));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx] + (folded ? 12 : 0));
          this.triggerTone(freq, 3.3, folded ? 0.11 : 0.085, x / 16, 0.24);
          nextMs = tempo(1000);
          this.onReadout?.(`z = ${z.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'aizawa': {
          const a = v.a ?? 0.95;
          const b = v.b ?? 0.7;
          const e = v.e ?? 0.25;
          this.advanceOrbit(
            ([x, y, z]) => [
              (z - b) * x - 3.5 * y,
              3.5 * x + (z - b) * y,
              0.6 + a * z - z ** 3 / 3 - (x * x + y * y) * (1 + e * z) + 0.1 * z * x ** 3,
            ],
            0.01,
            45
          );
          const [x, , z] = this.orbit;
          // Height on the sphere is the pitch
          const idx = Math.max(0, Math.min(13, Math.round((z + 0.5) * 5.5)));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.8, 0.085, x * 0.5, 0.3);
          nextMs = tempo(960);
          this.onReadout?.(`z = ${z.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'pendulum': {
          const speed = this.advancePendulum(
            v.length2 ?? 1.25,
            v.mass2 ?? 1.1,
            v.gravity ?? 9.8
          );
          // Fast outer mass: high, loud and dense. Near standstill: low and sparse.
          const pace = Math.min(1, speed / 12);
          const freq = midiToHz(root, LYDIAN_PENTATONIC[Math.round(pace * 13)]);
          this.triggerTone(freq, 2.6, 0.06 + pace * 0.05, Math.sin(this.swing[1]) * 0.7, 0.2);
          nextMs = tempo(1250 - pace * 600);
          this.onReadout?.(
            `v = ${speed.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'barnsley': {
          // Same four maps and odds that draw the fern
          const draw = Math.random();
          const step = this.fernStep;
          let note = step;
          let pan = 0;
          let label = 'f₂ Wedel · 85 %';
          if (draw < 0.01) {
            this.fernStep = 0;
            note = -5;
            label = 'f₁ Stiel · 1 %';
          } else if (draw < 0.86) {
            this.fernStep = (step + 1) % 8;
          } else {
            const left = draw < 0.93;
            note = step + 4;
            pan = left ? -0.7 : 0.7;
            this.fernStep = 0;
            label = left ? 'f₃ Blatt links · 7 %' : 'f₄ Blatt rechts · 7 %';
          }
          const freq = note < 0 ? root * 0.5 : midiToHz(root, LYDIAN_PENTATONIC[note]);
          this.triggerTone(freq, 3.2, 0.09, pan, 0.2);
          nextMs = 1000 - (v.wind ?? 0.65) * 180;
          this.onReadout?.(label);
          break;
        }

        case 'mandelbrot': {
          // Walk just outside the main cardioid and count steps until escape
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
          this.triggerTone(freq, inside ? 4.6 : 3, 0.095, Math.cos(theta) * 0.6, 0.26);
          nextMs = 1050;
          this.onReadout?.(
            inside ? 'Bleibt beschränkt' : `Flucht nach ${iter} · ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'spirograph': {
          // The curve closes after R / gcd(R, r) lobes, and so does the melody
          const outer = Math.round(v.outerR ?? 9);
          const inner = Math.min(outer - 1, Math.round(v.innerR ?? 4));
          const lobes = outer / gcd(outer, inner);
          const lobe = i % lobes;
          const idx = (lobe * inner) % outer;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const angle = (lobe * inner * Math.PI * 2) / outer;
          this.triggerTone(freq, 3, lobe === 0 ? 0.12 : 0.08, Math.sin(angle) * 0.65, 0.24);
          nextMs = tempo(820);
          this.onReadout?.(`Bogen ${lobe + 1} von ${lobes} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'klein': {
          // After one round you are back, but mirrored. Two rounds close the path.
          const pos = i % 8;
          const mirrored = Math.floor(i / 8) % 2 === 1;
          const semis = LYDIAN_PENTATONIC[Math.round(pos * (v.twist ?? 1)) % 14];
          const freq = midiToHz(root, mirrored ? 12 - semis : semis);
          const pan = Math.sin((pos / 8) * Math.PI * 2) * 0.65 * (mirrored ? -1 : 1);
          this.triggerTone(freq, 4, 0.09, pan, mirrored ? 0.4 : 0.15);
          nextMs = tempo(1080);
          this.onReadout?.(
            `${mirrored ? 'gespiegelt' : 'original'} · ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'tesseract': {
          // Gray code walks all 16 corners along edges: one axis flips per step
          const corner = (i % 16) ^ ((i % 16) >> 1);
          const semis = [4, 7, 2, 12].reduce(
            (sum, interval, axis) => sum + (corner & (1 << axis) ? interval : 0),
            0
          );
          const freq = midiToHz(root, semis);
          this.triggerTone(freq, 3.6, 0.085, corner & 8 ? 0.55 : -0.55, 0.3);
          nextMs = tempo(960);
          this.onReadout?.(
            `Ecke ${corner.toString(2).padStart(4, '0')} · ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'galaxy': {
          const arms = Math.max(2, Math.round(v.arms ?? 2));
          const pitch = v.pitch ?? 0.23;
          const idx = (i * arms) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 4.2, 0.085, Math.sin(i * pitch * 4) * 0.65, 0.28);
          nextMs = tempo(1020);
          this.onReadout?.(`${arms} Arme · ${Math.round(freq)} Hz`);
          break;
        }

        case 'parker': {
          const streams = Math.max(4, Math.round(v.streams ?? 8));
          const idx = i % streams;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx % LYDIAN_PENTATONIC.length]);
          this.triggerTone(freq, 3.6, 0.08, Math.cos((idx / streams) * Math.PI * 2) * 0.6, 0.24);
          nextMs = tempo(860);
          this.onReadout?.(`Sonnenwind ${Math.round(freq)} Hz`);
          break;
        }

        case 'inflation':
        case 'expansion': {
          const step = i % 8;
          const freq = this.fitOctave(root * Math.pow(1.14, step), root, root * 4);
          this.triggerTone(freq, 4.4, 0.09, ((step / 7) - 0.5) * 1.1, 0.34);
          nextMs = tempo(980);
          this.onReadout?.(`Skalenfaktor · ${Math.round(freq)} Hz`);
          break;
        }

        case 'kepler': {
          const ecc = v.eccentricity ?? 0.58;
          const phase = (i % 12) / 12;
          const nearPeri = Math.cos(phase * Math.PI * 2);
          const pitchStep = Math.round((nearPeri * 0.5 + 0.5) * (4 + ecc * 7));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[pitchStep % LYDIAN_PENTATONIC.length]);
          this.triggerTone(freq, 3.1, 0.075 + ecc * 0.03, Math.sin(phase * Math.PI * 2) * 0.65, 0.24);
          nextMs = tempo(Math.max(480, 1080 - nearPeri * ecc * 450));
          this.onReadout?.(`e = ${ecc.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'pulsation':
        case 'lightcurve': {
          const har = Math.max(1, Math.round(v.harmonics ?? 4));
          const k = (i % har) + 1;
          const freq = this.fitOctave(root * k * 0.5, root, root * 4);
          this.triggerTone(freq, 3.4, 0.095 / Math.sqrt(k), Math.sin(i * 0.7) * 0.55, 0.22);
          nextMs = tempo(880);
          this.onReadout?.(`Mode ${k} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'cosmicfractal':
        case 'voronoi': {
          const idx = (i * 5) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.8, 0.085, Math.sin(i * 1.3) * 0.65, 0.3);
          nextMs = tempo(1040);
          this.onReadout?.(`Netzstruktur · ${Math.round(freq)} Hz`);
          break;
        }

        case 'montecarlo': {
          const tau = v.opacity ?? 1.6;
          const step = Math.floor(Math.random() * 10);
          const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
          this.triggerTone(freq, 2.4, 0.08, (Math.random() - 0.5) * 1.3, 0.28);
          nextMs = tempo(Math.max(380, 920 / (0.6 + tau * 0.3)));
          this.onReadout?.(`Streuung τ = ${tau.toFixed(1).replace('.', ',')} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'gaussian': {
          const sigma = v.sigma ?? 0.65;
          const x = ((i % 9) - 4) * 0.45;
          const amp = Math.exp(-(x * x) / (2 * sigma * sigma));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[Math.round(amp * 10) % LYDIAN_PENTATONIC.length]);
          this.triggerTone(freq, 3.4, 0.04 + amp * 0.07, x * 0.35, 0.25);
          nextMs = tempo(880);
          this.onReadout?.(`σ = ${sigma.toFixed(2).replace('.', ',')} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'accretion':
        case 'galaxyform':
        case 'nbody': {
          const idx = (i * 3) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.6, 0.09, Math.sin(i * 0.85) * 0.65, 0.28);
          nextMs = tempo(840);
          this.onReadout?.(`Dynamik · ${Math.round(freq)} Hz`);
          break;
        }

        case 'vectorfield':
        case 'geodesics': {
          const step = i % 10;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
          this.triggerTone(freq, 4.0, 0.085, Math.cos(i * 0.9) * 0.6, 0.32);
          nextMs = tempo(980);
          this.onReadout?.(`Feldlinie · ${Math.round(freq)} Hz`);
          break;
        }

        case 'cmb': {
          const l = Math.max(1, Math.round(v.degreeL ?? 5));
          const m = Math.min(l, Math.round(v.orderM ?? 3));
          const idx = (i * (m + 1) + l) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 4.5, 0.09, Math.sin(i * 0.6) * 0.6, 0.35);
          nextMs = tempo(1100);
          this.onReadout?.(`Y_${l}^${m} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'threebody':
        case 'lagrange':
        case 'precession':
        case 'hohmann':
        case 'roche': {
          const step = (i * 2) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[step]);
          const pan = Math.sin(i * 0.75) * 0.68;
          this.triggerTone(freq, 3.8, 0.088, pan, 0.28);
          nextMs = tempo(860);
          this.onReadout?.(`Orbit · ${Math.round(freq)} Hz`);
          break;
        }

        case 'resonance': {
          const p = Math.max(1, Math.round(v.ratioA ?? 2));
          const q = Math.max(2, Math.round(v.ratioB ?? 3));
          const useFirst = i % 2 === 0;
          const freq = this.fitOctave(root * (useFirst ? p : q) * 0.5, root, root * 4);
          this.triggerTone(freq, 3.4, 0.09, useFirst ? -0.45 : 0.45, 0.24);
          nextMs = tempo(740);
          this.onReadout?.(`${p}:${q} Resonanz · ${Math.round(freq)} Hz`);
          break;
        }

        case 'kerr':
        case 'gravwaves':
        case 'bhmerger':
        case 'timedilation': {
          // Inspiral chirp f ~ (1 - u)^(-3/8) followed by black hole ringdown
          const cyc = i % 10;
          const isRingdown = cyc === 9;
          const u = Math.min(0.86, cyc / 10);
          const chirpFactor = isRingdown ? 1.85 : Math.pow(1 - u, -0.375) * 0.78;
          const freq = this.fitOctave(root * chirpFactor, root * 0.6, root * 4.2);
          const dur = isRingdown ? 3.8 : 1.4;
          this.triggerTone(freq, dur, isRingdown ? 0.125 : 0.088, Math.cos(i * 0.95) * 0.72, 0.34);
          nextMs = isRingdown ? tempo(1250) : tempo(Math.max(220, 880 * (1 - u * 0.78)));
          this.onReadout?.(
            isRingdown
              ? `Ringdown · ${Math.round(freq)} Hz`
              : `Chirp · f = ${Math.round(freq)} Hz`
          );
          break;
        }

        case 'galaxymerge':
        case 'darkmatter':
        case 'plummer':
        case 'friedmann':
        case 'spacetime': {
          const idx = (i * 3 + 1) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 4.6, 0.085, Math.sin(i * 0.55) * 0.62, 0.34);
          nextMs = tempo(1050);
          this.onReadout?.(`Kosmos · ${Math.round(freq)} Hz`);
          break;
        }

        case 'pulsar': {
          const spin = Math.max(0.3, v.spin ?? 1.4);
          const pole = i % 2 === 0;
          const freq = root * (pole ? 2.0 : 1.498);
          this.triggerTone(freq, 0.65, pole ? 0.125 : 0.085, pole ? -0.65 : 0.65, 0.14);
          const pulseHz = spin * 1.4;
          nextMs = Math.max(150, Math.round(520 / spin));
          this.onReadout?.(`Pulsar ${pulseHz.toFixed(1)} Hz · Pol ${pole ? 'N' : 'S'} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'supernova':
        case 'planck':
        case 'hrd': {
          const idx = (i * 5 + 2) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 4.0, 0.088, Math.sin(i * 0.7) * 0.6, 0.3);
          nextMs = tempo(920);
          this.onReadout?.(`Sternenphysik · ${Math.round(freq)} Hz`);
          break;
        }

        case 'saturnrings':
        case 'retrograde':
        case 'eclipse':
        case 'analemma': {
          const idx = (i * 2 + 3) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.6, 0.084, Math.cos(i * 0.65) * 0.58, 0.26);
          nextMs = tempo(940);
          this.onReadout?.(`Planetensystem · ${Math.round(freq)} Hz`);
          break;
        }

        case 'alfven':
        case 'kelvinhelmholtz':
        case 'cme': {
          const idx = (i * 3 + 4) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.5, 0.09, Math.sin(i * 1.1) * 0.72, 0.28);
          nextMs = tempo(820);
          this.onReadout?.(`Plasma-MHD · ${Math.round(freq)} Hz`);
          break;
        }

        case 'orbitals': {
          const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
          const l = Math.max(0, Math.min(n - 1, Math.round(v.l ?? 2)));
          const jump = (i % 4) + 1;
          const eDelta = Math.abs(1 / (n * n) - 1 / ((n + jump) * (n + jump)));
          const freq = this.fitOctave(root * (1 + eDelta * 3.8), root, root * 4.0);
          this.triggerTone(freq, 3.2, 0.095, Math.sin(i * (l + 1)) * 0.6, 0.24);
          nextMs = tempo(880);
          this.onReadout?.(`ψ(${n},${l},${Math.round(v.m ?? 0)}) · ${Math.round(freq)} Hz`);
          break;
        }

        case 'doubleslit': {
          const sep = v.slitSep ?? 1.15;
          const wl = v.wavelength ?? 0.62;
          const zStep = ((i % 9) - 4) * 0.35;
          const I = Math.pow(Math.cos((Math.PI * sep * zStep) / Math.max(0.2, wl)), 2);
          const idx = Math.round(I * (LYDIAN_PENTATONIC.length - 1));
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 2.8, 0.045 + I * 0.075, zStep * 0.45, 0.2);
          nextMs = tempo(740);
          this.onReadout?.(`Interferenz I = ${(I * 100).toFixed(0)} % · ${Math.round(freq)} Hz`);
          break;
        }

        case 'bloch': {
          const th = ((v.theta ?? 54) * Math.PI) / 180;
          const p0 = Math.cos(th * 0.5) ** 2;
          const collapseZero = Math.random() < p0;
          const freq = collapseZero ? root * 2.0 : root;
          this.triggerTone(freq, 2.4, 0.1, collapseZero ? -0.45 : 0.45, 0.18);
          nextMs = tempo(720);
          this.onReadout?.(`Messung ${collapseZero ? '|0⟩' : '|1⟩'} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'tunneling': {
          const e = v.energy ?? 1.05;
          const bv = v.barrierV ?? 1.5;
          const tunneled = e >= bv || Math.random() < Math.exp(-Math.max(0.2, bv - e) * 1.4);
          const freq = tunneled ? root * (1.2 + e * 0.45) : root * 0.75;
          this.triggerTone(freq, tunneled ? 2.8 : 1.6, tunneled ? 0.11 : 0.06, tunneled ? 0.65 : -0.65, 0.22);
          nextMs = tempo(760);
          this.onReadout?.(`${tunneled ? 'Transmittiert' : 'Reflektiert'} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'protein': {
          const mix = v.foldMix ?? 0.25;
          const res = Math.max(14, Math.round(v.residues ?? 26));
          const step = i % res;
          const scaleIdx = (mix < 0.5 ? Math.round(step * 3.6) : step * 2) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]);
          this.triggerTone(freq, 3.0, 0.09, Math.sin(step * 0.9) * 0.58, 0.24);
          nextMs = tempo(780);
          this.onReadout?.(`Rest ${step + 1}/${res} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'mitosis': {
          const phase = v.phase ?? 0.55;
          const chrom = Math.max(4, Math.round(v.chromosomes ?? 8));
          const pair = i % chrom;
          const side = i % 2 === 0 ? -1 : 1;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[(pair * 2) % LYDIAN_PENTATONIC.length]);
          this.triggerTone(freq, 2.9, 0.09, side * (0.15 + phase * 0.65), 0.22);
          nextMs = tempo(820);
          this.onReadout?.(`Chromatid ${pair + 1}/${chrom} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'axon': {
          const nodes = Math.max(2, Math.round(v.nodes ?? 4));
          const node = i % nodes;
          const spike = node === 0 ? 2.2 : 1.5 + (node / nodes) * 0.5;
          const freq = this.fitOctave(root * spike, root, root * 3.8);
          const pan = ((node / Math.max(1, nodes - 1)) - 0.5) * 1.4;
          this.triggerTone(freq, 1.1, 0.115, pan, 0.15);
          nextMs = Math.max(220, Math.round(540 / (0.5 + (v.myelin ?? 0.8) * 0.8)));
          this.onReadout?.(`Schnürring ${node + 1}/${nodes} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'bravais': {
          const lType = Math.round(v.latticeType ?? 2);
          const coord = lType === 0 ? 6 : lType === 1 ? 8 : 12;
          const idx = (i * coord) % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          this.triggerTone(freq, 3.8, 0.095, Math.cos(i * 1.1) * 0.6, 0.34);
          nextMs = tempo(940);
          this.onReadout?.(`KZ=${coord} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'buckyball': {
          const allo = v.allotrope ?? 0.15;
          const ringStep = i % (allo < 0.5 ? 5 : 6);
          const freq = midiToHz(root, LYDIAN_PENTATONIC[(ringStep * 2) % LYDIAN_PENTATONIC.length]);
          this.triggerTone(freq, 3.5, 0.09, Math.sin((ringStep / 6) * Math.PI * 2) * 0.62, 0.28);
          nextMs = tempo(860);
          this.onReadout?.(`${allo < 0.5 ? 'C₆₀-Ring' : 'Graphen-Ring'} · ${Math.round(freq)} Hz`);
          break;
        }

        case 'quasicrystal': {
          const phi = 1.61803398875;
          const fib = FIBONACCI_SEQ[i % 9];
          const freq = this.fitOctave(root * Math.pow(phi, (fib % 4) * 0.5), root, root * 4.0);
          this.triggerTone(freq, 3.6, 0.095, Math.sin(i * phi) * 0.68, 0.32);
          nextMs = tempo(900);
          this.onReadout?.(`φ-Projektion · ${Math.round(freq)} Hz`);
          break;
        }

        default: {
          const idx = i % LYDIAN_PENTATONIC.length;
          const freq = midiToHz(root, LYDIAN_PENTATONIC[idx]);
          const pan = Math.sin(i * 0.9) * 0.62;
          this.triggerTone(freq, 3.6, 0.09, pan, 0.28);
          nextMs = 980;
          this.onReadout?.(`Harmonisch · ${Math.round(freq)} Hz`);
          break;
        }
      }
    } else {
      this.onReadout?.('Pausiert');
      nextMs = 600;
    }

    this.stepTimer = window.setTimeout(this.stepSequencer, nextMs);
  };

  private startSequencer(): void {
    this.stopSequencer();
    this.stepSequencer();
  }

  private stopSequencer(): void {
    if (this.stepTimer !== null) {
      window.clearTimeout(this.stepTimer);
      this.stepTimer = null;
    }
  }

  public dispose(): void {
    this.enabled = false;
    this.stopSequencer();
    [...this.droneOscs, ...this.additiveOscs].forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // already stopped
      }
    });
    this.droneOscs = [];
    this.droneOscGains = [];
    this.dronePanners = [];
    this.additiveOscs = [];
    this.additiveGains = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
