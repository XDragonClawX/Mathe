import assert from 'node:assert/strict';
import { presets, loadSound } from '../src/audio/preferences.ts';
import { AudioClock } from '../src/audio/AudioClock.ts';
import { AmbientSynth } from '../src/audio/AmbientSynth.ts';
import { scenes, soundFor, ParameterPhrase } from '../src/audio/soundscapes.ts';
import { WORLDS } from '../src/patterns/worlds.ts';
import { WALKS, lessonCue } from '../src/patterns/walkthroughs.ts';
import { sanitizePatternValues, PATTERNS, createDefaultValues, PALETTES } from '../src/patterns/types.ts';
import { loadPatternPack, createPatternObjectSyncIfReady } from '../src/engine/patternBuilders.ts';

import { stepNatureChaosTone } from '../src/audio/mappings/natureChaosSynth.ts';
import { updateLiveEquation2DStats, liveEquation2DStats } from '../src/utils/equation2dStore.ts';

import { PerspectiveCamera, Vector3 } from 'three';
import { projectSound } from '../src/engine/projectSound.ts';

const camera = new PerspectiveCamera(50, 1, .1, 100);
function listen(z, x = 1) {
  camera.position.set(0, 0, z);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return projectSound(new Vector3(x, 0, 0), camera);
}
assert.equal(listen(6, 0).pan, 0);
assert.ok(listen(6).pan > 0 && listen(-6).pan < 0);
assert.ok(listen(6).level > listen(18).level);
assert.ok(listen(6, 100).pan <= .8);
assert.equal(listen(6, NaN), undefined);

function pair(patternId, stepIndex = 0, v = {}) {
  let notes;
  const result = stepNatureChaosTone({ patternId, stepIndex, v, sonificationMode: 'direct',
    triggerChord: chord => { notes = chord; } });
  assert.equal(notes.length, 2);
  assert.equal(notes[0].freq, 330);
  assert.ok(notes[1].delaySec > 0 && notes[1].delaySec < result.nextMs / 1000);
  return notes[1].freq;
}
const savedStats = {...liveEquation2DStats};
for (const id of ['linear2d','exponential2d','parabola2d','plotter2d']) {
  updateLiveEquation2DStats({ tangentSlope: -1, integralValue: 1 });
  assert.ok(pair(id) < 330);
  assert.ok(pair(id, 1) > 330);
  updateLiveEquation2DStats({ y: 0 });
  assert.equal(pair(id), 330);
  assert.equal(pair(id, 1), 330);
}
updateLiveEquation2DStats(savedStats);
assert.equal(pair('primeCount'), 330 * 2 ** (1 / 12));
assert.equal(pair('primeCount', 1), 330 * 2 ** (2 / 12));
assert.equal(pair('fibSphere', 1, {angle: 0}), pair('fibSphere', 1, {angle: 25}));
assert.ok(pair('fibSphere', 2, {angle: 0}) < pair('fibSphere', 2, {angle: 25}));

// Controlled late wakeups, no waiting for wall time or an audio device.
let id = 0;
const timers = new Map();
const ctx = { currentTime: 0 };
globalThis.window = {
  setTimeout(fn, ms) { timers.set(++id, { fn, at: ctx.currentTime + ms / 1000 }); return id; },
  clearTimeout(key) { timers.delete(key); },
  matchMedia: () => ({ matches: false }),
};
function advance(time) {
  ctx.currentTime = time;
  for (const [k, task] of timers) {
    if (task.at <= time) { timers.delete(k); task.fn(); }
  }
}
const melody = [];
const phrase = new ParameterPhrase(ctx, (...args) => melody.push(args));
const controls = [{key:'x', min:0, max:100}, {key:'y', min:0, max:1}];
phrase.change(controls, {x:0,y:0}, {x:10,y:.5});
advance(.15);
assert.deepEqual(melody.map(n => n[0]), [0,12]);
for (let x = 51; x <= 100; x++) phrase.change(controls, {x:x-1}, {x});
assert.equal(timers.size, 1);
advance(.31);
phrase.change(controls, {x:100}, {x:30});
advance(.48);
advance(.88);
assert.deepEqual(melody.map(n => n[0]), [0,12,24,7,12]);
assert.ok(melody.at(-1)[2]);
assert.equal(timers.size, 0);
phrase.change(controls, {x:0}, {x:NaN});
assert.equal(timers.size, 0);
ctx.currentTime = 0;
const starts = [];
const clock = new AudioClock(ctx, t => { starts.push(t); return 500; });
clock.start();
clock.start();
for (let i = 1; i <= 120; i++) advance(i * 0.5 - (i % 2 ? 0.045 : 0.025));
assert.equal(starts.length, 121);
assert.ok(Math.abs(starts.at(-1) - starts[0] - 60) < 1e-8);
advance(79);
assert.equal(starts.length, 122, 'Kein Nachholen verpasster Töne');
advance(79.2);
clock.stop();
advance(110);
clock.start();
advance(110.26);
assert.ok(Math.abs(starts.at(-1) - 110.308) < 1e-8);
clock.stop(true);
assert.equal(timers.size, 0);

// Small Web Audio doubles validate the scheduled values and transport lifecycle.
const finite = n => assert.ok(Number.isFinite(n), String(n));
const param = () => ({
  value: 0, setTargetAtTime: finite, setValueAtTime: finite, cancelScheduledValues: finite,
  linearRampToValueAtTime: finite, exponentialRampToValueAtTime: n => { finite(n); assert.ok(n > 0); },
});
let waveCount = 0;
const node = () => ({
  gain: param(), frequency: param(), pan: param(), Q: param(), delayTime: param(),
  threshold: param(), knee: param(), ratio: param(), attack: param(), release: param(),
  connect() {}, disconnect() {}, start() {}, stop() {},
  setPeriodicWave(wave) { assert.ok(wave.spectrum.length > 2); },
});
let contexts = 0;
window.AudioContext = class {
  constructor() { contexts++; }
  get currentTime() { return ctx.currentTime; }
  state = 'suspended';
  sampleRate = 8000;
  createGain = node;
  createStereoPanner = node;
  createBiquadFilter = node;
  createDelay = node;
  createConvolver = node;
  createDynamicsCompressor = node;
  createOscillator = node;
  createPeriodicWave(real, spectrum) {
    waveCount++;
    assert.ok(real.every(v => v === 0));
    assert.ok(Math.abs(Math.hypot(...spectrum) - 1) < 1e-6);
    return { spectrum };
  }
  createBuffer = (_, n) => ({ getChannelData: () => new Float32Array(n) });
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  async close() { this.state = 'closed'; }
};
const defaults = createDefaultValues();
const state = patternId => ({ patternId, values: defaults[patternId], playing: true, paletteId: 'amber' });
const engine = new AmbientSynth(state('fibonacci'));
assert.equal(contexts, 0);
const originalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
let stored = '{';
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => stored } });
assert.equal(loadSound().selected, 'Entdecken');
stored = JSON.stringify({selected:'Ruhe', volume:.31, mixes:{Ruhe:{warmth:.9,mode:'unknown',atmosphere:-1}}});
const settings = loadSound();
assert.deepEqual(settings.mixes.Ruhe, {...presets.Ruhe, warmth:.9});
assert.equal(settings.volume, .31);
engine.applyProfile(settings.mixes.Ruhe, settings.volume);
assert.equal(contexts, 0);
if (originalStorage) Object.defineProperty(globalThis,'localStorage',originalStorage);
else delete globalThis.localStorage;
engine.applyProfile(presets.Entdecken, .55);
const first = engine.setEnabled(true);
await engine.setEnabled(false);
await first;
assert.equal(engine.active, false);
assert.equal(await engine.setEnabled(true), true);
assert.deepEqual(Object.keys(scenes).sort(), Object.keys(WORLDS).sort());
assert.equal(new Set(PATTERNS.map(p => soundFor(p.id).space.name)).size, 17);
for (const { id } of PATTERNS) {
  const { space, lead, accent } = soundFor(id);
  assert.ok(space.delay > 0 && space.delay < 1.2 && space.room <= 1 && space.period > 0);
  for (const tone of [lead, accent]) {
    assert.ok(tone.attackMs > 0 && tone.length > 0 && tone.ratio > 0);
    assert.ok(tone.spectrum.every(Number.isFinite));
  }
}
assert.ok(engine.stage.lfo);
engine.setAtmosphere(0);
assert.equal(engine.stage.lfo, null);
engine.setAtmosphere(.65);
assert.ok(engine.stage.lfo);
const lfo = engine.stage.lfo;
engine.updateState({ values: defaults.fibonacci });
assert.equal(engine.stage.lfo, lfo);
const firstWaveCount = waveCount;
for (let i=0; i<4; i++) advance(ctx.currentTime + 2);
assert.equal(waveCount, firstWaveCount, 'Wellenform wiederverwenden');
const slider = PATTERNS.find(p => p.id === 'fibonacci').params[0];
const moveSlider = () => engine.experiment({...defaults.fibonacci, [slider.key]: slider.max}, [slider]);
engine.applyProfile(presets.Ruhe, .31);
moveSlider();
assert.equal(engine.phrase?.timer ?? null, null);
engine.updateState(state('fibonacci'));
engine.applyProfile(presets.Entdecken, .55);
moveSlider();
assert.notEqual(engine.phrase.timer, null);
engine.setSonificationMode('direct');
assert.equal(engine.phrase.timer, null);
engine.experiment(defaults.fibonacci, [slider]);
assert.equal(engine.phrase.timer, null);
engine.setSonificationMode('ambient');
moveSlider();
engine.updateState(state('linear2d'));
for (const {id, params} of PATTERNS) {
  if (!WALKS[id]) continue;
  let previous = defaults[id];
  for (const [index, step] of WALKS[id].entries()) {
    const next = sanitizePatternValues(id, step.values);
    const cue = lessonCue(id, index, params, previous, next);
    assert.ok(cue.notes.every(n => Number.isFinite(n) && n >= 0 && n <= 24));
    if (index && id !== 'fourier') assert.notEqual(cue.notes[0], cue.notes[1], id);
    previous = next;
  }
}
engine.lesson(defaults.linear2d, [0,7,12]);
assert.equal(engine.voices.size, 3);
engine.lesson(defaults.linear2d, [12,7]);
assert.equal(engine.voices.size, 2);
engine.lesson(defaults.linear2d, [12,7], false);
assert.equal(engine.voices.size, 0);
engine.lesson(defaults.linear2d, null, true);
await engine.setEnabled(true);
assert.equal(engine.lessonNotes, null);
let listenerPan = -.5;
engine.locate = () => ({ pan: listenerPan, level: .85 });
engine.updateState(state('fibSphere'));
assert.ok(engine.tracking.size > 0);
assert.equal(engine.phrase.timer, null);
listenerPan = .5;
engine.trackSources();
engine.updateState(state('linear2d'));
assert.equal(engine.tracking.size, 0);
engine.locate = undefined;

for (const mode of ['ambient', 'harmony', 'direct']) {
  engine.setSonificationMode(mode);
  for (const { id } of PATTERNS) {
    engine.updateState(state(id));
    assert.equal(Boolean(engine.stage.lfo), mode !== 'direct' && id !== 'fourier', id);
    if (mode === 'harmony') assert.ok(engine.voices.size >= 2, id);
    if (mode === 'direct') {
      const pitch = engine.rootHz;
      engine.updateState({ paletteId: 'indigo' });
      assert.equal(engine.rootHz, pitch, id);
    }
    assert.equal(engine.additiveOscs.length, id === 'fourier' ? 8 : 0, id);
    for (let i = 0; i < 16; i++) advance(ctx.currentTime + 1.6);
    assert.ok(engine.voices.size <= 8);
    assert.ok(timers.size <= 2);
  }
}
engine.updateState(state('fibonacci'));
engine.seedStep({ seed: 1, done: false });
assert.equal(engine.voices.size, 2);
engine.seedStep({ seed: 2, done: false });
assert.equal(engine.voices.size, 2, 'Schnelles Wachstum begrenzen');
engine.seedStep(null);
engine.updateState(state('resonance'));
await loadPatternPack('resonance');
const v = defaults.resonance;
const model = createPatternObjectSyncIfReady('resonance', v, PALETTES.amber);
const beats = [];
engine.onReadout = text => beats.push(text);
for (let i = 0; i < 732; i++) {
  model.updateFrame(i / 60, 1 / 60, v, PALETTES.amber, true);
  model.reportOrbits((phase, rate) => engine.orbitPhase(phase, rate));
}
assert.deepEqual(beats, ['Innerer Planet', 'Äußerer Planet', 'Innerer Planet', 'Gemeinsamer Umlauf']);
model.dispose();
engine.updateState(state('fourier'));
engine.updateState({ playing: false });
const step = engine.stepIndex;
advance(ctx.currentTime + 5);
assert.equal(engine.stepIndex, step);
assert.equal(engine.ctx.state, 'suspended');
assert.equal(engine.voices.size, 0);
engine.updateState({ playing: true });
await new Promise(resolve => setImmediate(resolve));
assert.equal(engine.active, true);
engine.setScenePaused(true);
assert.equal(engine.active, false);
engine.setScenePaused(false);
await engine.setEnabled(false);
advance(ctx.currentTime + 1);
assert.equal(engine.ctx.state, 'suspended');
assert.equal(engine.additiveOscs.length, 0);
const picked = await engine.previewPickSound({kind: 'prime', numericValue: 12, gapOrDist: 4});
assert.ok(picked.length && engine.voices.size >= 2);
assert.equal(engine.active, false);
advance(ctx.currentTime + 3.5);
advance(ctx.currentTime + .2);
assert.equal(engine.ctx.state, 'suspended');
assert.equal(engine.voices.size, 0);
assert.equal(contexts, 1);
engine.dispose();
assert.equal(timers.size, 0);

let visibility;
globalThis.document = {
  visibilityState: 'visible',
  addEventListener(name, listener) { if (name === 'visibilitychange') visibility = listener; },
  removeEventListener(name, listener) { if (listener === visibility) visibility = undefined; },
};
let failures = 0;
const mobile = new AmbientSynth(state('fibonacci'), undefined, () => failures++);
window.matchMedia = () => ({ matches: true });
await mobile.setEnabled(true);
assert.equal(mobile.voiceLimit, 5);
document.visibilityState = 'hidden';
visibility();
assert.equal(mobile.ctx.state, 'suspended');
assert.equal(timers.size, 0);
document.visibilityState = 'visible';
visibility();
await new Promise(resolve => setImmediate(resolve));
assert.ok(mobile.active);
mobile.ctx.state = 'interrupted';
mobile.ctx.onstatechange();
await new Promise(resolve => setImmediate(resolve));
assert.ok(mobile.active);
mobile.ctx.resume = () => new Promise(() => {});
mobile.ctx.state = 'interrupted';
mobile.ctx.onstatechange();
advance(ctx.currentTime + 4.1);
assert.equal(failures, 1);
assert.equal(mobile.ctx, null);
assert.ok(await mobile.setEnabled(true));
mobile.dispose();
assert.equal(visibility, undefined);
assert.equal(timers.size, 0);
console.log(`17 Klangwelten, Audio-Uhr, ${PATTERNS.length} Modelle in drei Modi, Vorschau und Pausen geprüft.`);
