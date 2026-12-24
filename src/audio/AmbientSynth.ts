import { harmonicAmp } from '../patterns/fourierSeries';
import type { Mix } from './preferences';
import { AudioClock } from './AudioClock';
import { worldFor } from '../patterns/worlds';
import type { InstrumentBank, Soundstage, ParameterPhrase } from './soundscapes';
import type { ParamDef } from '../patterns/schema';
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

export type { SonificationMode, SynthState } from './synthUtils';

type NatureChaosModule = typeof import('./mappings/natureChaosSynth');
type AstroQuantumModule = typeof import('./mappings/astroQuantumSynth');

type SoundSource = number | readonly number[];
export class AmbientSynth {
  public locate?: (id: string, source: SoundSource) => { pan: number; level: number } | undefined;
  private readonly tracking = new Set<(time: number) => void>();
  private lastTrack = -1;

  public trackSources(): void {
    if (!this.tracking.size || !this.ctx || this.ctx.state !== 'running') return;
    const time = this.ctx.currentTime;
    if (time - this.lastTrack < 1 / 24) return;
    this.lastTrack = time;
    for (const update of this.tracking) update(time);
  }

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
  private sounds: typeof import('./soundscapes') | null = null;
  private bank: InstrumentBank | null = null;
  private stage: Soundstage | null = null;
  private createStage?: (library: typeof import('./soundscapes')) => Soundstage;
  private atmosphere = 0.65;

  private natureMod: NatureChaosModule | null = null;
  private astroMod: AstroQuantumModule | null = null;
  private mappingLoader: Promise<void> | null = null;

  private enabled = false;
  private tabHidden =
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  private volume = 0.55;
  private sonificationMode: SonificationMode = 'ambient';
  private state: SynthState;

  private clock: AudioClock | null = null;
  private suspendTimer: number | null = null;
  private resumeTimer: number | null = null;
  private readoutTimer: number | null = null;
  private revision = 0;
  private disposed = false;
  private scenePaused = false;
  private active = false;
  private guiding = false;
  private lastSeedAt = -Infinity;
  private previousPhase: number | null = null;
  private readonly voices = new Set<(at: number) => void>();
  private voiceLimit = 8;
  private previewTimer: number | null = null;
  private previewId = 0;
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

  constructor(initialState: SynthState, onReadout?: (text: string) => void, private onUnavailable?: () => void) {
    this.state = {
      ...initialState,
      values: { ...initialState.values },
    };
    this.onReadout = onReadout;
    this.resetMotion(initialState.patternId);

    this.handleVisibilityChange = () => {
      this.tabHidden = document.visibilityState === 'hidden';
      void this.syncPlayback();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
  }

  private targetMasterGain(): number {
    return this.volume * 0.72;
  }

  private resetMotion(id: PatternId): void {
    this.stepIndex = 0;
    this.previousPhase = null;
    this.lessonNotes = null;
    this.guiding = false;
    this.lastSeedAt = -Infinity;
    this.motion.lorenzX = 0.1;
    this.motion.lorenzY = this.motion.lorenzZ = 0;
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
        import('./soundscapes'),
      ]).then(([nat, ast, sounds]) => {
        this.natureMod = nat;
        this.astroMod = ast;
        this.sounds = sounds;
      }).catch(error => {
        this.mappingLoader = null;
        throw error;
      });
    }
    return this.mappingLoader;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx?.state === 'closed') this.releaseContext();
    if (this.ctx) return this.ctx;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx({ latencyHint: 'interactive' });
    this.ctx = ctx;
    this.clock = new AudioClock(ctx, this.stepSequencer);
    ctx.onstatechange = () => {
      if (this.disposed || !this.enabled || this.ctx !== ctx) return;
      if (ctx.state === 'running') {
        if (!this.wantsPlayback() && this.previewTimer === null) void this.syncPlayback();
        else if (this.wantsPlayback() && !this.active && this.natureMod && this.astroMod) this.activate();
      } else if (this.active) {
        this.deactivate();
        if (ctx.state === 'closed') this.unavailable();
        else if (this.wantsPlayback()) void this.syncPlayback();
      }
    };
    const compact = window.matchMedia?.('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4;
    this.voiceLimit = compact ? 5 : 8;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;
    compressor.connect(ctx.destination);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.0001;
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'highshelf';
    shelf.frequency.value = 1800;
    shelf.gain.value = -10 * this.warmth;
    this.shelf = shelf;
    masterGain.connect(shelf);
    shelf.connect(compressor);
    this.masterGain = masterGain;

    const convolver = ctx.createConvolver();
    convolver.buffer = createReverbImpulse(ctx, compact ? 1.65 : 3.4, 2.5);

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
    const root = this.rootHz;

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

    const chimeFilter = ctx.createBiquadFilter();
    chimeFilter.type = 'lowpass';
    chimeFilter.frequency.value = 2100;
    chimeFilter.Q.value = 0.7;
    chimeFilter.connect(masterGain);
    chimeFilter.connect(convolver);
    chimeFilter.connect(delay);
    this.chimeFilter = chimeFilter;
    this.createStage = lib => new lib.Soundstage(
      ctx, masterGain, convolver, delay, delayFeedback, delayFilter, this.droneOscGains.slice(1)
    );

    return ctx;
  }

  private updateFourierBank(required: boolean): void {
    const ctx = this.ctx;
    const droneFilter = this.droneFilter;
    if (!ctx || !droneFilter || required === (this.additiveOscs.length > 0)) return;
    if (!required) {
      this.additiveOscs.forEach((osc, i) => {
        const gain = this.additiveGains[i];
        gain.gain.setTargetAtTime(0, ctx.currentTime, 0.01);
        osc.stop(ctx.currentTime + 0.055);
      });
      this.additiveOscs = [];
      this.additiveGains = [];
      return;
    }
    const root = this.rootHz;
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
      osc.onended = () => { osc.disconnect(); g.disconnect(); p.disconnect(); };
      osc.start();

      this.additiveOscs.push(osc);
      this.additiveGains.push(g);
    }
  }

  private wantsPlayback(): boolean {
    return this.enabled && !this.disposed && !this.scenePaused && !this.tabHidden && this.state.playing;
  }

  public setScenePaused(paused: boolean): void {
    if (this.scenePaused === paused) return;
    this.scenePaused = paused;
    void this.syncPlayback();
  }

  public setEnabled(enabled: boolean): Promise<boolean> {
    this.enabled = enabled && !this.disposed;
    return this.syncPlayback();
  }

  private unavailable(): void {
    this.revision++;
    this.enabled = false;
    this.deactivate();
    this.cancelSuspend();
    this.releaseContext();
    this.onUnavailable?.();
  }

  private async syncPlayback(): Promise<boolean> {
    this.cancelPreview();
    const revision = ++this.revision;
    this.cancelResumeTimeout();
    try {
      // Unlock synchronously on the user's tap, before any dynamic imports.
      const ctx = this.enabled ? this.ensureContext() : this.ctx;
      if (this.enabled && !ctx) throw new Error('Web Audio ist nicht verfügbar');
      if (!ctx || !this.wantsPlayback()) {
        this.deactivate();
        return this.enabled;
      }
      this.cancelSuspend();
      // Some interruptions leave resume() pending until a new user gesture.
      // Restore an actionable sound button instead of claiming playback.
      if (ctx.state !== 'running') {
        this.resumeTimer = window.setTimeout(() => {
          if (revision === this.revision && ctx.state !== 'running') this.unavailable();
        }, 4000);
      }
      await Promise.all([ctx.state === 'running' ? undefined : ctx.resume(), this.ensureMappings()]);
      if (revision === this.revision && this.wantsPlayback() && ctx.state === 'running') this.activate();
    } catch (error) {
      if (revision === this.revision) {
        console.warn('[PhiRaum] Audio konnte nicht starten', error);
        this.unavailable();
      }
    }
    return this.enabled;
  }

  private activate(): void {
    this.cancelResumeTimeout();
    if (this.active || !this.sounds || !this.ctx || !this.createStage) return;
    this.bank ??= new this.sounds.InstrumentBank(this.ctx);
    this.stage ??= this.createStage(this.sounds);
    this.cancelSuspend();
    this.active = true;
    this.applyContinuousParams();
    this.rampMaster(this.targetMasterGain());
    this.startSequencer();
  }

  private cancelSuspend(): void {
    if (this.suspendTimer !== null) window.clearTimeout(this.suspendTimer);
    this.suspendTimer = null;
  }

  private cancelResumeTimeout(): void {
    if (this.resumeTimer !== null) window.clearTimeout(this.resumeTimer);
    this.resumeTimer = null;
  }

  private deactivate(): void {
    this.cancelResumeTimeout();
    this.stage?.stop();
    this.active = false;
    this.previousPhase = null;
    this.stopSequencer(!this.enabled);
    this.cancelSuspend();
    if (this.disposed) return;
    this.onReadout?.(this.enabled ? 'Pausiert' : '');
    const ctx = this.ctx;
    if (!ctx || ctx.state === 'closed') return;
    this.rampMaster(0);
    if (!this.enabled) this.updateFourierBank(false);
    const suspend = () => {
      this.suspendTimer = null;
      if (!this.wantsPlayback() && ctx.state === 'running') void ctx.suspend().catch(() => {});
    };
    if (this.tabHidden) suspend();
    else this.suspendTimer = window.setTimeout(suspend, 140);
  }

  private shelf?: BiquadFilterNode;
  private warmth = 0;
  private melody = true;

  public applyProfile(mix: Mix, volume: number) {
    if (!mix.melody) this.phrase?.stop();
    this.melody = mix.melody;
    if (this.warmth !== mix.warmth) {
      this.warmth = mix.warmth;
      if (this.ctx) this.shelf?.gain.setTargetAtTime(-10 * mix.warmth, this.ctx.currentTime, .045);
    }
    if (volume !== this.volume) this.setVolume(volume);
    if (mix.atmosphere !== this.atmosphere) this.setAtmosphere(mix.atmosphere);
    this.setSonificationMode(mix.mode);
  }

  public setAtmosphere(amount: number): void {
    if (!Number.isFinite(amount)) return;
    this.atmosphere = Math.max(0, Math.min(1, amount));
    if (this.active) this.applyContinuousParams();
  }

  private get rootHz(): number {
    // Keep comparisons in data mode independent of visual palette changes.
    const palette = this.sonificationMode === 'direct'
      ? worldFor(this.state.patternId).paletteId : this.state.paletteId;
    return PALETTE_ROOT_HZ[palette];
  }

  public setVolume(volume: number): void {
    if (!Number.isFinite(volume)) return;
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.active) {
      this.rampMaster(this.targetMasterGain());
    }
  }

  public setSonificationMode(mode: SonificationMode): void {
    if (this.sonificationMode === mode) return;
    this.sonificationMode = mode;
    this.previousPhase = null;
    if (this.active) {
      this.stopSequencer(true);
      this.applyContinuousParams();
      this.startSequencer();
    }
  }

  private cancelPreview(): void {
    this.previewId++;
    if (this.previewTimer === null) return;
    window.clearTimeout(this.previewTimer);
    this.previewTimer = null;
    this.deactivate();
  }

  // A single pick may sound while the animation or the main synth is off.
  // Never start the sequencer for a preview. Ignore stale loads after a switch.
  public async previewPickSound(opts: {
    position?: readonly number[];
    kind: 'prime' | 'fibSphere' | 'generic';
    numericValue?: number;
    gapOrDist: number;
    isPrime?: boolean;
  }): Promise<string> {
    if (this.disposed || this.tabHidden || this.scenePaused) return '';
    this.cancelPreview();
    const id = this.previewId;
    try {
      const ctx = this.ensureContext();
      if (!ctx) return '';
      this.cancelSuspend();
      if (!this.wantsPlayback()) {
        this.previewTimer = window.setTimeout(() => this.cancelPreview(), 4500);
        this.droneGain?.gain.setTargetAtTime(0, ctx.currentTime, .01);
      }
      await Promise.all([ctx.state === 'running' ? undefined : ctx.resume(), this.ensureMappings()]);
      if (id !== this.previewId || !this.natureMod || !this.sounds || ctx.state !== 'running') return '';
      this.bank ??= new this.sounds.InstrumentBank(ctx);
      const n = opts.numericValue;
      const plan = opts.kind === 'prime' && n !== undefined
        ? this.natureMod.buildPrimeFactorChord(n, Math.max(1, opts.gapOrDist), this.rootHz, n,
            { duration: 3.1, gainScale: 1.15, strumSec: opts.isPrime ? .015 : .048 })
        : this.natureMod.buildDistanceChord(opts.gapOrDist, this.rootHz, n ?? 0,
            { duration: 3, gainScale: 1.12, integerSeed: (n ?? 4) + 2 });
      if (this.previewTimer !== null) {
        window.clearTimeout(this.previewTimer);
        this.previewTimer = window.setTimeout(() => this.cancelPreview(), 3400);
        this.rampMaster(this.targetMasterGain());
      }
      this.triggerChord(plan.notes, undefined, ctx.currentTime + .008, opts.position);
      if (this.active) this.onReadout?.(plan.readout);
      return plan.readout;
    } catch (error) {
      if (id === this.previewId) this.cancelPreview();
      console.warn('[PhiRaum] Klangvorschau fehlgeschlagen', error);
      return '';
    }
  }

  private lessonNotes: number[] | null = null;

  public lesson(values: Record<string, number>, notes: number[] | null, playing = this.state.playing) {
    const changed = playing !== this.state.playing;
    this.stopSequencer(true);
    this.lessonNotes = notes;
    this.stepIndex = 0;
    this.previousPhase = null;
    this.updateState({ values, playing });
    if (!changed) this.startSequencer();
  }

  private phrase?: ParameterPhrase;

  public experiment(values: Record<string, number>, params: ParamDef[]): void {
    const before = this.state.values;
    this.updateState({ values });
    if (!this.melody || !this.active || !this.ctx || !this.sounds || this.guiding ||
        this.sonificationMode !== 'ambient' || this.state.patternId === 'fourier') return;
    this.phrase ??= new this.sounds.ParameterPhrase(this.ctx, (semi, energy, finish) => {
      const hz = this.rootHz * 2 ** (semi / 12);
      this.triggerTone(hz, finish ? 1.25 : .48, .049 + energy * .04, 0, .14, undefined, finish);
    });
    this.phrase.change(params, before, values);
  }

  public updateState(next: Partial<SynthState>): void {
    const switched = next.patternId !== undefined && next.patternId !== this.state.patternId;
    const transportChanged = next.playing !== undefined && next.playing !== this.state.playing;
    if (switched && next.patternId) {
      this.cancelPreview();
      this.stopSequencer(true);
      this.updateFourierBank(false);
      this.setDronePan(-0.22, 0.22);
      this.resetMotion(next.patternId);
    }
    this.state = {
      ...this.state,
      ...next,
      values: next.values ? { ...next.values } : this.state.values,
    };
    if (transportChanged) {
      void this.syncPlayback();
      return;
    }
    if (!this.active) return;
    this.applyContinuousParams();
    if (switched) this.startSequencer();
  }

  private rampMaster(target: number): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, target === 0 ? 0.018 : 0.085);
  }

  private applyContinuousParams(): void {
    if (
      !this.ctx ||
      !this.droneFilter ||
      !this.chimeFilter ||
      !this.droneGain || !this.sounds ||
      this.droneOscs.length < 3
    ) {
      return;
    }

    const now = this.ctx.currentTime;
    const root = this.rootHz;
    const v = this.state.values;
    const tau = 0.28;
    const { space } = this.sounds.soundFor(this.state.patternId);
    const isFourier = this.state.patternId === 'fourier';
    const direct = this.sonificationMode === 'direct';
    const mix = direct || isFourier ? 0 : this.atmosphere;
    this.stage?.apply(space, mix);

    const target: DroneTarget = this.natureMod?.computeNatureChaosDrone(
      this.state.patternId,
      v,
      root,
      this.sonificationMode
    ) ??
      this.astroMod?.computeAstroQuantumDrone(this.state.patternId, v, root) ?? {
        f0: root * space.chord[0],
        f1: root * space.chord[1],
        f2: root * space.chord[2],
        cutoff: 520 + (v.speed ?? 0.8) * 320,
        chimeCut: 2250,
        droneLevel: 0.21,
      };

    this.updateFourierBank(isFourier);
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
      for (let k = 1; k <= 8; k++) sum += harmonicAmp(v, k);
      const norm = sum > 0.01 ? 0.58 / Math.max(1.1, sum) : 0;

      for (let i = 0; i < 8; i++) {
        const k = i + 1;
        this.additiveOscs[i].frequency.setTargetAtTime(fBase * k, now, 0.14);
        const targetGain = isFourier
          ? Math.max(0.0001, harmonicAmp(v, k) * norm * ampScale)
          : 0.0001;
        this.additiveGains[i].gain.setTargetAtTime(targetGain, now, 0.14);
      }
    }

    this.droneFilter.frequency.setTargetAtTime(target.cutoff * (direct || isFourier ? 1 : space.warmth), now, tau);
    this.chimeFilter.frequency.setTargetAtTime(target.chimeCut, now, tau);
    const level = isFourier ? 1 : direct ? 0.42 : mix * (this.sonificationMode === 'harmony' ? .95 : 1.22);
    this.droneGain.gain.setTargetAtTime(target.droneLevel * level, now, .14);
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

  private triggerTone = (
    freq: number,
    duration = 3.2,
    peakGain = 0.11,
    pan = 0,
    harmonicMix = 0.25,
    at?: number,
    accent = false,
    source?: SoundSource
  ): void => {
    if ((!this.active && this.previewTimer === null) || !this.ctx || !this.chimeFilter) return;
    if (![freq, duration, peakGain, pan, harmonicMix].every(Number.isFinite) ||
        freq <= 0 || peakGain <= 0 || duration <= 0) return;
    const time = this.ctx.currentTime;
    const now = at ?? time + 0.005;
    if (this.voices.size >= this.voiceLimit) this.voices.values().next().value?.(time);

    if (!this.sounds || !this.bank) return;
    const direct = this.sonificationMode === 'direct' || this.state.patternId === 'fourier';
    const profile = this.sounds.soundFor(this.state.patternId);
    const tone = accent ? profile.accent : profile.lead;
    const osc = this.ctx.createOscillator();
    if (direct) osc.frequency.setValueAtTime(freq, now);
    else this.bank.voice(osc, tone, freq, now);

    const partial = freq * tone.ratio;
    const effDur = direct ? Math.max(.22, duration * .54) : Math.min(6, duration * tone.length);
    const attack = Math.min(effDur * .32, direct ? .012 : tone.attackMs / 1000);
    const peak = peakGain * (direct ? 1 : tone.level);
    const shine = !direct && partial < this.ctx.sampleRate * .45 ? tone.shine * (.6 + harmonicMix * 1.6) : 0;
    const overtone = shine ? this.ctx.createOscillator() : null;
    const overGain = shine ? this.ctx.createGain() : null;
    if (overtone && overGain) {
      overtone.frequency.setValueAtTime(partial, now);
      overGain.gain.setValueAtTime(shine, now);
      overGain.gain.setTargetAtTime(0, now + attack, Math.max(.012, effDur * tone.decay * .3));
    }
    const env = this.ctx.createGain();
    env.gain.value = 0;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + attack);
    env.gain.exponentialRampToValueAtTime(peak * .32, now + attack + (effDur - attack) * .32);
    env.gain.exponentialRampToValueAtTime(0.0001, now + effDur);

    const panner = this.ctx.createStereoPanner();
    const spread = direct ? 1 : .65 + profile.space.width * .55;
    panner.pan.value = Math.max(-0.85, Math.min(0.85, pan * spread));

    osc.connect(env);
    if (overGain && overtone) {
      overtone.connect(overGain);
      overGain.connect(env);
    }
    const id = this.state.patternId;
    const initial = source === undefined ? undefined : this.locate?.(id, source);
    const depth = initial ? this.ctx.createGain() : undefined;
    let follow: ((time: number) => void) | undefined;
    if (initial && depth && source !== undefined) {
      // Preserve a little of the chord's internal stereo spread.
      const offset = pan * .09;
      let previous = initial;
      panner.pan.value = initial.pan + offset;
      depth.gain.value = initial.level;
      follow = time => {
        const next = this.locate?.(id, source);
        if (!next) return;
        if (Math.abs(next.pan - previous.pan) + Math.abs(next.level - previous.level) < .003) return;
        panner.pan.setTargetAtTime(next.pan + offset, time, .035);
        depth.gain.setTargetAtTime(next.level, time, .045);
        previous = next;
      };
      this.tracking.add(follow);
      env.connect(depth);
      depth.connect(panner);
    } else env.connect(panner);
    panner.connect(this.chimeFilter);

    osc.start(now);
    overtone?.start(now);
    const stopAt = now + effDur + 0.08;
    osc.stop(stopAt);
    overtone?.stop(stopAt);

    const release = (time: number) => {
      if (follow) this.tracking.delete(follow);
      this.voices.delete(release);
      if (env.gain.cancelAndHoldAtTime) env.gain.cancelAndHoldAtTime(time);
      else {
        const gain = env.gain.value;
        env.gain.cancelScheduledValues(time);
        env.gain.setValueAtTime(gain, time);
      }
      env.gain.linearRampToValueAtTime(0, time + 0.018);
      osc.stop(time + 0.02);
      overtone?.stop(time + 0.02);
    };
    this.voices.add(release);
    osc.onended = () => {
      if (follow) this.tracking.delete(follow);
      depth?.disconnect();
      this.voices.delete(release);
      osc.disconnect();
      overtone?.disconnect();
      overGain?.disconnect();
      env.disconnect();
      panner.disconnect();
    };
  };

  private triggerChord(notes: ChordNoteSpec[], bassHz: number | undefined, at: number, source?: SoundSource): void {
    if (bassHz && Number.isFinite(bassHz) && notes.length) {
      this.droneOscs[0]?.frequency.setTargetAtTime(bassHz, at, .36);
      this.droneOscs[2]?.frequency.setTargetAtTime(notes[notes.length - 1].freq * .5, at, .48);
    }
    for (const n of notes) {
      this.triggerTone(n.freq, n.duration ?? 3.6, n.peakGain ?? .06, n.pan, n.harmonicMix,
        at + (n.delaySec ?? 0), false, source);
    }
  }

  private stepSequencer = (at: number): number => {
    const v = this.state.values;
    const root = this.rootHz;
    const stepIndex = this.stepIndex++;
    const tempo = (ms: number) => ms / (0.6 + (v.speed ?? 0.8) * 0.5);
    const source = this.state.patternId === 'fibSphere'
      ? (stepIndex * 7) % Math.max(40, Math.round(v.count ?? 240)) : undefined;
    const ctx: StepContext = {
      patternId: this.state.patternId,
      v,
      root,
      stepIndex,
      sonificationMode: this.sonificationMode,
      motion: this.motion,
      tempo,
      triggerTone: (f, d, g, p, h) => this.triggerTone(f, d, g, p, h, at, stepIndex % 8 === 5, source),
      triggerChord: (notes, bass) => this.triggerChord(notes, bass, at, source),
      setDronePan: this.setDronePan,
    };
    const natResult = this.natureMod?.stepNatureChaosTone(ctx) ?? null;
    let result: StepResult | null = natResult;
    if (!result && this.sonificationMode === 'harmony' && this.natureMod) {
      const {buildPrimeFactorChord, buildDistanceChord} = this.natureMod;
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
      ctx.triggerChord(plan.notes, plan.bassHz);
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
    const text = result?.readout;
    if (text && this.ctx) {
      this.readoutTimer = window.setTimeout(() => {
        this.readoutTimer = null;
        this.onReadout?.(text);
      }, Math.max(0, (at - this.ctx.currentTime) * 1000));
    }
    return result?.nextMs ?? 1150;
  };

  private startSequencer(): void {
    if (!this.active || this.guiding) return;
    if (this.lessonNotes && this.sonificationMode === 'ambient' && this.state.patternId !== 'fourier' && this.ctx) {
      const now = this.ctx.currentTime + .012;
      const root = this.rootHz;
      this.lessonNotes.forEach((semi, i, notes) => {
        const last = i === notes.length - 1;
        this.triggerTone(root * 2 ** (semi / 12), last ? 1.15 : .42,
          i === 2 ? .052 : .08, 0, .14, now + i * .36, i === 2);
      });
      return;
    }
    if (this.state.patternId === 'resonance' && this.sonificationMode !== 'harmony') {
      this.onReadout?.('Umlauf · innen hell, außen tief');
      return;
    }
    this.clock?.start();
  }

  private stopSequencer(reset: boolean): void {
    this.phrase?.stop();
    this.clock?.stop(reset);
    if (this.readoutTimer !== null) window.clearTimeout(this.readoutTimer);
    this.readoutTimer = null;
    if (this.ctx) for (const release of this.voices) release(this.ctx.currentTime);
  }

  // The model supplies the actual orbital phase. Changing ratios or seeking
  // must never turn a jump in position into a burst of missed beats.
  public orbitPhase(phase: number, innerRate: number): void {
    if ((this.lessonNotes && this.sonificationMode === 'ambient') || !this.active || !this.ctx || this.state.patternId !== 'resonance' || this.sonificationMode === 'harmony') return;
    const previous = this.previousPhase;
    this.previousPhase = phase;
    if (previous === null || previous >= phase) return;
    const turn = 2 * Math.PI;
    const inner = Math.floor(previous * innerRate / turn) < Math.floor(phase * innerRate / turn);
    const outer = Math.floor(previous / turn) < Math.floor(phase / turn);
    if (!inner && !outer) return;
    const root = this.rootHz;
    const at = this.ctx.currentTime + 0.005;
    if (inner) this.triggerTone(root * 3, 1.25, 0.1, 0.4, 0.25, at, true, 0);
    if (outer) this.triggerTone(root * 1.5, 1.65, 0.12, -0.4, 0.18, at, false, 1);
    this.onReadout?.(inner && outer ? 'Gemeinsamer Umlauf' : inner ? 'Innerer Planet' : 'Äußerer Planet');
  }

  public seedStep(step: { seed: number; done: boolean } | null): void {
    if (this.state.patternId !== 'fibonacci') return;
    if (!step) {
      if (this.guiding) {
        this.guiding = false;
        this.startSequencer();
      }
      return;
    }
    if (!this.guiding || step.seed === 1) {
      this.guiding = true;
      this.stopSequencer(true);
      this.lastSeedAt = -Infinity;
    }
    if (!this.active || !this.ctx || step.done) return;
    // At fast growth rates sample the newest visible seed, never queue a backlog.
    if (this.ctx.currentTime - this.lastSeedAt < 0.115) return;
    this.lastSeedAt = this.ctx.currentTime;
    const angle = (this.state.values.angle ?? 137.5) * (step.seed - 1) * Math.PI / 180;
    const accent = Math.exp(-32 * (1 - Math.cos(angle)));
    const root = this.rootHz;
    this.triggerTone(root * 2, 0.48, 0.078, Math.sin(angle) * 0.68, 0.22, undefined, false, step.seed - 1);
    if (accent > 0.05) this.triggerTone(root * 4, 0.85, 0.085 * accent, 0, 0.18, undefined, true, step.seed - 1);
    this.onReadout?.('Samen ' + step.seed);
  }

  public dispose(): void {
    this.tracking.clear();
    this.locate = undefined;
    if (this.disposed) return;
    this.cancelPreview();
    this.disposed = true;
    this.revision++;
    this.enabled = this.active = false;
    this.cancelSuspend();
    this.cancelResumeTimeout();
    this.stopSequencer(true);
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange
      );
    }
    this.releaseContext();
  }

  private releaseContext(): void {
    this.clock?.stop(true);
    this.clock = null;
    this.stage?.stop();
    this.stage = this.bank = null;
    this.createStage = undefined;
    this.masterGain = this.droneGain = null;
    this.droneFilter = this.chimeFilter = null;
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
      this.ctx.onstatechange = null;
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
