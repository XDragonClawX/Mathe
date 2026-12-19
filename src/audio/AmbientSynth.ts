import { PatternId } from '../patterns/types';
import {
  ChordNoteSpec,
  createReverbImpulse,
  DroneTarget,
  PALETTE_ROOT_HZ,
  SonificationMode,
  StepContext,
  StepResult,
  SynthMotionState,
  SynthState,
} from './synthUtils';
import { buildDistanceChord, buildPrimeFactorChord } from './primeHarmony';

export type { SonificationMode, SynthState } from './synthUtils';

type NatureChaosModule = typeof import('./mappings/natureChaosSynth');
type AstroQuantumModule = typeof import('./mappings/astroQuantumSynth');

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

  private natureMod: NatureChaosModule | null = null;
  private astroMod: AstroQuantumModule | null = null;
  private mappingLoader: Promise<void> | null = null;

  private enabled = false;
  private tabHidden =
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  private volume = 0.55;
  private sonificationMode: SonificationMode = 'ambient';
  private state: SynthState;

  private stepTimer: number | null = null;
  private previewFadeTimer: number | null = null;
  private stepIndex = 0;
  private motion: SynthMotionState = {
    lorenzX: 0.1,
    lorenzY: 0,
    lorenzZ: 0,
    orbit: [0.1, 0, 0],
    swing: [2.26, 2.89, 0, 0],
    fernStep: 0,
    lastPrime: 2,
  };
  private onReadout?: (text: string) => void;
  private handleVisibilityChange: () => void;

  constructor(initialState: SynthState, onReadout?: (text: string) => void) {
    this.state = {
      ...initialState,
      values: { ...initialState.values },
    };
    this.onReadout = onReadout;
    this.resetMotion(initialState.patternId);

    this.handleVisibilityChange = () => {
      this.tabHidden = document.visibilityState === 'hidden';
      if (!this.enabled || !this.ctx) return;

      if (this.tabHidden) {
        this.stopSequencer();
        this.rampMaster(0.0001);
      } else {
        this.applyContinuousParams();
        this.rampMaster(this.targetMasterGain());
        this.startSequencer();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private targetMasterGain(): number {
    return this.state.playing ? this.volume * 0.72 : this.volume * 0.16;
  }

  private resetMotion(id: PatternId): void {
    this.stepIndex = 0;
    this.motion.fernStep = 0;
    this.motion.lastPrime = 2;
    this.motion.orbit = id === 'rossler' ? [4, 4, 0] : [0.1, 0, 0];
    this.motion.swing = [2.26, 2.89, 0, 0];
  }

  private ensureMappings(): Promise<void> {
    if (this.natureMod && this.astroMod) return Promise.resolve();
    if (!this.mappingLoader) {
      this.mappingLoader = Promise.all([
        import('./mappings/natureChaosSynth'),
        import('./mappings/astroQuantumSynth'),
      ]).then(([nat, ast]) => {
        this.natureMod = nat;
        this.astroMod = ast;
      });
    }
    return this.mappingLoader;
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

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    masterGain.connect(compressor);
    this.masterGain = masterGain;

    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, 3.4, 2.5);
    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.48;
    convolver.connect(reverbWet);
    reverbWet.connect(masterGain);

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
      await this.ensureMappings();
      if (!this.enabled) return false;
      const ctx = this.ensureContext();
      if (!ctx) {
        this.enabled = false;
        return false;
      }
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      this.applyContinuousParams();
      if (!this.tabHidden) {
        this.rampMaster(this.targetMasterGain());
        this.startSequencer();
      }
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
    if (this.enabled && !this.tabHidden) {
      this.rampMaster(this.targetMasterGain());
    }
  }

  public setSonificationMode(mode: SonificationMode): void {
    if (this.sonificationMode === mode) return;
    this.sonificationMode = mode;
    if (this.enabled && this.ctx) {
      this.applyContinuousParams();
    }
  }

  /**
   * Plays an immediate preview tone or prime-factor/distance chord for a
   * picked 3D element, initializing AudioContext cleanly on the click gesture.
   */
  public async previewPickSound(opts: {
    kind: 'prime' | 'fibSphere' | 'generic';
    numericValue?: number;
    gapOrDist: number;
    isPrime?: boolean;
  }): Promise<string> {
    await this.ensureMappings();
    const ctx = this.ensureContext();
    if (!ctx) return '';
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    if (!this.enabled && this.masterGain) {
      const now = ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(Math.max(0.28, this.volume * 0.6), now, 0.04);
      if (this.previewFadeTimer !== null) {
        window.clearTimeout(this.previewFadeTimer);
      }
      this.previewFadeTimer = window.setTimeout(() => {
        this.previewFadeTimer = null;
        if (!this.enabled && this.ctx && this.masterGain) {
          this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.35);
        }
      }, 3300);
    }

    const root = PALETTE_ROOT_HZ[this.state.paletteId];
    if (opts.kind === 'prime' && opts.numericValue !== undefined) {
      const plan = buildPrimeFactorChord(
        opts.numericValue,
        Math.max(1, opts.gapOrDist),
        root,
        opts.numericValue,
        {
          duration: 3.1,
          gainScale: 1.15,
          strumSec: opts.isPrime ? 0.015 : 0.048,
        }
      );
      this.triggerChord(plan.notes, plan.bassHz);
      if (this.enabled) this.onReadout?.(plan.readout);
      return plan.readout;
    }

    const plan = buildDistanceChord(opts.gapOrDist, root, opts.numericValue ?? 0, {
      duration: 3.0,
      gainScale: 1.12,
      integerSeed: (opts.numericValue ?? 4) + 2,
    });
    this.triggerChord(plan.notes, plan.bassHz);
    if (this.enabled) this.onReadout?.(plan.readout);
    return plan.readout;
  }

  public updateState(next: Partial<SynthState>): void {
    if (next.patternId && next.patternId !== this.state.patternId) {
      this.resetMotion(next.patternId);
    }
    this.state = {
      ...this.state,
      ...next,
      values: next.values ? { ...next.values } : this.state.values,
    };
    if (!this.enabled || !this.ctx || this.tabHidden) return;

    this.applyContinuousParams();
    this.rampMaster(this.targetMasterGain());
  }

  private rampMaster(target: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(Math.max(0.0001, target), now, 0.22);
  }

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

    const target: DroneTarget = this.natureMod?.computeNatureChaosDrone(
      this.state.patternId,
      v,
      root,
      this.sonificationMode
    ) ??
      this.astroMod?.computeAstroQuantumDrone(this.state.patternId, v, root) ?? {
        f0: root * 0.5,
        f1: root,
        f2: root * 1.498,
        cutoff: 520 + (v.speed ?? 0.8) * 320,
        chimeCut: 2250,
        droneLevel: 0.21,
      };

    const isFourier = this.state.patternId === 'fourier';
    this.droneOscs[0].frequency.setTargetAtTime(target.f0, now, tau);
    this.droneOscs[1].frequency.setTargetAtTime(target.f1, now, tau);
    this.droneOscs[2].frequency.setTargetAtTime(target.f2, now, tau);

    const baseLevels = [0.42, 0.2, 0.26];
    this.droneOscGains.forEach((g, idx) => {
      g.gain.setTargetAtTime(isFourier ? 0.0001 : baseLevels[idx], now, 0.2);
    });

    if (this.additiveOscs.length === 8) {
      const fBase = root * (v.frequency ?? 1.0);
      const ampScale = Math.min(1.2, (v.amplitude ?? 1.25) / 1.25);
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

    const isHarmony = this.sonificationMode === 'harmony';
    this.droneFilter.frequency.setTargetAtTime(
      isHarmony ? Math.max(360, target.cutoff * 0.88) : target.cutoff,
      now,
      tau
    );
    this.chimeFilter.frequency.setTargetAtTime(
      isHarmony ? Math.max(2100, target.chimeCut) : target.chimeCut,
      now,
      tau
    );
    this.droneGain.gain.setTargetAtTime(
      isHarmony ? target.droneLevel * 0.78 : target.droneLevel,
      now,
      tau
    );

    if (this.delayNode && this.delayFeedback) {
      const delayTime =
        isHarmony ? 0.52 : this.state.patternId === 'nautilus' ? 0.5 : 0.38;
      this.delayNode.delayTime.setTargetAtTime(delayTime, now, 0.3);
      this.delayFeedback.gain.setTargetAtTime(isHarmony ? 0.42 : 0.32, now, 0.3);
    }
  }

  private setDronePan = (panLeft: number, panRight: number): void => {
    if (this.ctx && this.dronePanners[1] && this.dronePanners[2]) {
      this.dronePanners[1].pan.setTargetAtTime(
        panLeft,
        this.ctx.currentTime,
        0.45
      );
      this.dronePanners[2].pan.setTargetAtTime(
        panRight,
        this.ctx.currentTime,
        0.45
      );
    }
  };

  private scheduleVoice = (
    freq: number,
    duration = 3.2,
    peakGain = 0.11,
    pan = 0,
    harmonicMix = 0.25,
    delaySec = 0,
    softPad = false
  ): void => {
    if (!this.ctx || !this.chimeFilter) return;
    const startAt = this.ctx.currentTime + Math.max(0, delaySec);

    const direct = this.sonificationMode === 'direct';
    const osc = this.ctx.createOscillator();
    osc.type = direct ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, startAt);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'sine';
    const overtoneRatio = softPad ? 2.002 : direct ? 1.5 : 2;
    overtone.frequency.setValueAtTime(freq * overtoneRatio, startAt);
    const overGain = this.ctx.createGain();
    overGain.gain.value = direct ? harmonicMix * 0.65 : harmonicMix;

    const effDur = direct ? Math.max(0.55, duration * 0.62) : duration;
    const attack = softPad ? 0.18 : direct ? 0.032 : 0.11;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, startAt);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0005, peakGain), startAt + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, startAt + effDur);

    const panner = this.ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.88, Math.min(0.88, pan));

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(panner);
    panner.connect(this.chimeFilter);

    osc.start(startAt);
    overtone.start(startAt);
    const stopAt = startAt + effDur + 0.08;
    osc.stop(stopAt);
    overtone.stop(stopAt);

    osc.onended = () => {
      osc.disconnect();
      overtone.disconnect();
      overGain.disconnect();
      env.disconnect();
      panner.disconnect();
    };
  };

  private triggerTone = (
    freq: number,
    duration = 3.2,
    peakGain = 0.11,
    pan = 0,
    harmonicMix = 0.25
  ): void => {
    this.scheduleVoice(freq, duration, peakGain, pan, harmonicMix, 0, false);
  };

  private triggerChord = (notes: ChordNoteSpec[], bassHz?: number): void => {
    if (!this.ctx || !this.chimeFilter) return;
    const now = this.ctx.currentTime;
    if (bassHz && Number.isFinite(bassHz) && this.droneOscs[0]) {
      // Smoothly let the sub-bass drone follow the chord progression root
      this.droneOscs[0].frequency.setTargetAtTime(bassHz, now, 0.36);
    }
    if (notes.length > 0 && this.droneOscs[2]) {
      const top = notes[notes.length - 1];
      this.droneOscs[2].frequency.setTargetAtTime(top.freq * 0.5, now, 0.48);
    }
    for (const n of notes) {
      this.scheduleVoice(
        n.freq,
        n.duration ?? 3.6,
        n.peakGain ?? 0.06,
        n.pan ?? 0,
        n.harmonicMix ?? 0.16,
        n.delaySec ?? 0,
        true
      );
    }
  };

  private stepSequencer = (): void => {
    if (!this.enabled || !this.ctx || this.tabHidden) return;

    const v = this.state.values;
    const root = PALETTE_ROOT_HZ[this.state.paletteId];
    const stepIndex = this.stepIndex++;
    let nextMs = 1150;
    const tempo = (ms: number) => ms / (0.6 + (v.speed ?? 0.8) * 0.5);

    if (this.state.playing) {
      const ctx: StepContext = {
        patternId: this.state.patternId,
        v,
        root,
        stepIndex,
        sonificationMode: this.sonificationMode,
        motion: this.motion,
        tempo,
        triggerTone: this.triggerTone,
        triggerChord: this.triggerChord,
        setDronePan: this.setDronePan,
      };
      const natResult = this.natureMod?.stepNatureChaosTone(ctx) ?? null;
      let result: StepResult | null = natResult;
      if (!result && this.sonificationMode === 'harmony') {
        // Universal prime-factor & distance chord progression for astro/quantum/other models
        const paramVals = Object.values(v).filter((x) => Number.isFinite(x));
        const avgParam =
          paramVals.length > 0
            ? paramVals.reduce((acc, x) => acc + Math.abs(x), 0) / paramVals.length
            : 1;
        const d = Math.abs(Math.sin(stepIndex * 0.618 + avgParam * 0.17));
        const seed = 2 + ((Math.round(avgParam * 3) + stepIndex * 5) % 48);
        const plan =
          stepIndex % 2 === 0
            ? buildPrimeFactorChord(seed, [2, 4, 6, 8, 12][stepIndex % 5], root, stepIndex, {
                duration: 3.9,
              })
            : buildDistanceChord(d, root, stepIndex, {
                duration: 3.9,
                integerSeed: seed,
              });
        this.triggerChord(plan.notes, plan.bassHz);
        this.setDronePan(
          Math.sin(stepIndex * 0.45) * 0.42,
          -Math.sin(stepIndex * 0.45) * 0.42
        );
        result = {
          nextMs: tempo(1650),
          readout: plan.readout,
        };
      }
      if (!result) {
        result = this.astroMod?.stepAstroQuantumTone(ctx) ?? null;
      }
      if (result) {
        nextMs = result.nextMs;
        if (result.readout !== undefined) {
          this.onReadout?.(result.readout);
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
    if (this.previewFadeTimer !== null) {
      window.clearTimeout(this.previewFadeTimer);
      this.previewFadeTimer = null;
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange
      );
    }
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
