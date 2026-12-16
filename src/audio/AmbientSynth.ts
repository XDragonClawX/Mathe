import { PaletteId, PatternId } from '../patterns/types';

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
  private state: SynthState;

  private stepTimer: number | null = null;
  private stepIndex = 0;
  private lorenzX = 0.1;
  private lorenzY = 0;
  private lorenzZ = 0;
  private onReadout?: (text: string) => void;

  constructor(initialState: SynthState, onReadout?: (text: string) => void) {
    this.state = {
      ...initialState,
      values: { ...initialState.values },
    };
    this.onReadout = onReadout;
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

  public updateState(next: Partial<SynthState>): void {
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
        // Closest to golden angle = purest consonant fifth & golden ratio shimmer
        const detuneHz = angleDist * 0.85;
        const domeNorm = ((v.dome ?? 0.85) + 1.0) / 3.2;
        f0 = root * 0.5;
        f1 = root + detuneHz;
        f2 = root * 1.61803398875 * 0.75 + detuneHz * 0.5; // soft phi harmonic
        cutoff = 420 + domeNorm * 720;
        chimeCut = 1500 + domeNorm * 1400 - Math.min(400, angleDist * 55);
        droneLevel = 0.19;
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

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Subtle harmonic overtone (soft bell character)
    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    const overGain = this.ctx.createGain();
    overGain.gain.value = harmonicMix;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    // Gentle bowed/glass attack (no click)
    env.gain.exponentialRampToValueAtTime(peakGain, now + 0.11);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(panner);
    panner.connect(this.chimeFilter);

    osc.start(now);
    overtone.start(now);
    const stopAt = now + duration + 0.08;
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

    if (this.state.playing) {
      switch (this.state.patternId) {
        case 'fibonacci': {
          const fib = FIBONACCI_SEQ[i % FIBONACCI_SEQ.length];
          const scaleIdx = fib % LYDIAN_PENTATONIC.length;
          const angleDist = Math.abs((v.angle ?? GOLDEN_ANGLE) - GOLDEN_ANGLE);
          // Microtonal drift when moving away from the golden angle
          const detuneCents = angleDist * 2.4 * (i % 2 === 0 ? 1 : -1);
          const freq =
            midiToHz(root, LYDIAN_PENTATONIC[scaleIdx]) *
            Math.pow(2, detuneCents / 1200);
          const pan = Math.sin(i * ((v.angle ?? GOLDEN_ANGLE) * Math.PI) / 180) * 0.65;
          const speed = Math.max(0.25, v.speed ?? 0.7);
          this.triggerTone(freq, 3.6, 0.11, pan, 0.22);
          nextMs = Math.max(520, Math.min(2200, 1280 / (0.6 + speed * 0.55)));
          this.onReadout?.(`F = ${fib} · ${Math.round(freq)} Hz`);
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
