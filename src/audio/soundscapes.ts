import { MODEL_CATEGORIES } from '../patterns/categories';
import type { PatternId, ParamDef } from '../patterns/schema';
import type { WorldId } from '../patterns/worlds';

// A sustained harmonic body and a faster-decaying resonator share one voice.
// Ratios need not be integers (e.g. a struck bar or glass bowl).
function instrument(name: string, spectrum: number[], attackMs: number, length: number,
  ratio: number, shine: number, decay: number, bendCents: number, level: number) {
  return { name, spectrum, attackMs, length, ratio, shine, decay, bendCents, level };
}

const instruments = {
  kalimba: instrument('Kalimba', [1,.23,.09,.04,.11,.015], 6,.63, 5.86,.34,.11, 9,1.19),
  harp:    instrument('Harfe', [1,.44,.27,.11,.076,.04,.03], 12,.94, 2.008,.46,.24, 5,1.22),
  felt:    instrument('Filzklavier', [1,.38,.14,.08,.04], 14,.72, 3.014,.31,.16, 3,1.17),
  flute:   instrument('Holzflöte', [1,.18,.28,.04,.03], 74,1.12, 1.004,.27,.85, -14,.95),
  reed:    instrument('Klarinette', [1,.045,.41,.026,.13,.01,.05], 41,.88, 3.002,.22,.46, -8,1.05),
  water:   instrument('Wasserharfe', [1,.10,.045,.011], 68,1.24, 2.006,.41,.66, -22,.96),
  glass:   instrument('Glasschale', [1,.08,.024,.016], 19,1.24, 2.702,.29,.45, 0,.99),
  wood:    instrument('Marimba', [1,.13,.04,.11,.014], 5,.48, 3.988,.56,.14, 14,1.3),
  bronze:  instrument('Bronzeglocke', [1,.042,.19,.04,.03], 9,1.10, 2.397,.43,.48, -3,1.02),
  cello:   instrument('Cello', [1,.62,.35,.21,.08,.12,.02], 133,1.27, .997,.32,.82, -19,1.03),
  strings: instrument('Streichensemble', [1,.40,.20,.14,.105,.05,.035,.01], 202,1.55, 1.006,.51,.94, -6,.87),
  choir:   instrument('Vokalklang', [1,.15,.45,.32,.09,.055], 233,1.55, 1.995,.27,.90, -11,.92),
  celesta: instrument('Celesta', [1,.096,.043,.018,.02], 6,.91, 4.12,.34,.21, 0,1.06),
  pulse:   instrument('Impuls', [1,.23,.13,.04], 4,.44, 2.01,.31,.2, 72,1.23),
  spark:   instrument('Glasplättchen', [1,.037,.13,.018], 4,.53, 3.41,.4,.18, 0,1.19),
  lyre:    instrument('Leier', [1,.21,.33,.15,.06,.02], 9,.77, 2.001,.53,.30, 7,1.22),
  crystal: instrument('Kristallglocke', [1,.04,.06,.019,.016], 7,1.17, 3.005,.46,.59, 0,.98),
  pure:    instrument('Sinus', [1], 12,.64, 2,0,.2, 0,.98),
};
type Key = keyof typeof instruments;
export type Instrument = typeof instruments[Key];

// The chord is used for models without a continuous data-specific drone.
function scene(name: string, lead: Key, accent: Key, chord: [number, number, number],
  warmth: number, room: number, echo: number, delay: number, period: number, width: number) {
  return { name, lead, accent, chord, warmth, room, echo, delay, period, width };
}

export const scenes = {
  garden:   scene('Blätterdach', 'kalimba','harp', [.5,1,1.5], .88,.29,.14,.31, 8,.66),
  numbers:  scene('Kammermusik', 'felt','wood', [.5,1,2], 1.1,.14,.06,.23, 12,.46),
  plane:    scene('Linien im Raum', 'flute','felt', [.5,1,1.5], .98,.19,.06,.28, 10,.52),
  chaos:    scene('Wirbel', 'reed','lyre', [.5,1,1.6], .81,.33,.27,.37, 4.7,.91),
  wave:     scene('Gezeiten', 'water','flute', [.5,1,1.501], .93,.43,.18,.48, 7.6,.84),
  shape:    scene('Glasgewölbe', 'glass','bronze', [.5,1,1.5], 1.1,.42,.12,.31, 11,.74),
  orbits:   scene('Umlaufbahnen', 'wood','celesta', [.5,1,1.5], .88,.26,.09,.36, 9,.88),
  gravity:  scene('Tiefenraum', 'cello','bronze', [.5,.75,1.125], .54,.49,.21,.56, 14,.62),
  galaxies: scene('Sternenmeer', 'strings','celesta', [.5,1.25,1.5], .82,.56,.25,.51, 15,.96),
  space:    scene('Horizont', 'choir','glass', [.5,1,1.667], .64,.57,.18,.63, 18,.95),
  stars:    scene('Sternenlicht', 'celesta','pulse', [.5,1.5,2], 1.2,.35,.15,.28, 6,.77),
  planets:  scene('Abendhimmel', 'lyre','felt', [.5,1,1.25], .95,.32,.21,.42, 10,.79),
  plasma:   scene('Polarlicht', 'pulse','reed', [.5,1,1.875], 1.3,.28,.29,.21, 3.8,.89),
  quantum:  scene('Lichtpunkte', 'spark','glass', [.5,1,1.5], 1.17,.23,.11,.17, 5,.82),
  orbitals: scene('Elektronenwolke', 'flute','water', [.5,1,1.5], .74,.48,.17,.44, 12,.94),
  biology:  scene('Zellpuls', 'felt','kalimba', [.5,1,1.5], .72,.24,.13,.32, 4.2,.55),
  crystal:  scene('Kristallgitter', 'crystal','glass', [.5,1,1.5], 1.3,.40,.22,.33, 13,.83),
} satisfies Record<WorldId, ReturnType<typeof scene>>;

const solos: Partial<Record<PatternId, Key>> = {
  nautilus:'harp', rose:'lyre', lsystem:'wood', barnsley:'flute', helix:'harp',
  ulam:'wood', growth:'harp', euler2d:'water', conformal:'glass', zeta:'celesta', blockSeries:'kalimba', exponential2d:'reed', pendulum:'wood',
  mandelbrot:'glass', cosmicfractal:'strings', rossler:'lyre', aizawa:'choir',
  fourier:'pure', chladni:'bronze', spirograph:'lyre', lissajous:'flute',
  hyperboloid:'lyre', tesseract:'crystal', klein:'water', torusknot:'bronze',
  kepler:'harp', nbody:'felt', threebody:'lyre', lagrange:'glass', roche:'bronze',
  gravwaves:'water', bhmerger:'bronze', timedilation:'felt', galaxyform:'harp',
  voronoi:'crystal', plummer:'celesta', galaxymerge:'choir', cmb:'spark', expansion:'strings',
  pulsar:'pulse', pulsation:'flute', supernova:'bronze', gaussian:'felt', montecarlo:'wood',
  saturnrings:'crystal', eclipse:'cello', analemma:'flute', lightcurve:'celesta',
  alfven:'water', kelvinhelmholtz:'reed', cme:'bronze', doubleslit:'glass', bloch:'celesta',
  orbital_p:'water', orbital_d:'choir', orbital_f:'strings', protein:'kalimba', axon:'pulse',
  bravais:'glass', buckyball:'bronze',
};

function profile(world: WorldId, id: PatternId) {
  const space = scenes[world];
  const lead = instruments[solos[id] ?? space.lead];
  const accent = instruments[space.accent];
  const pair = lead !== accent && id !== 'fourier';
  return { space, lead, accent, label: pair ? lead.name + ' & ' + accent.name : lead.name };
}
const profiles = new Map<PatternId, ReturnType<typeof profile>>();
for (const { world, ids } of MODEL_CATEGORIES) {
  for (const id of ids) profiles.set(id, profile(id === 'helix' ? 'biology' : world, id));
}
export function soundFor(id: PatternId) {
  return profiles.get(id)!;
}

// Cache within a context. Normalize RMS across different harmonic spectra.
export class InstrumentBank {
  private waves = new Map<Instrument, PeriodicWave>();
  constructor(private ctx: BaseAudioContext) {}

  voice(osc: OscillatorNode, tone: Instrument, hz: number, at: number) {
    if (tone.spectrum.length > 1) {
      let wave = this.waves.get(tone);
      if (!wave) {
        const norm = Math.hypot(...tone.spectrum);
        const imag = Float32Array.from([0, ...tone.spectrum], x => x / norm);
        wave = this.ctx.createPeriodicWave(new Float32Array(imag.length), imag, { disableNormalization: true });
        this.waves.set(tone, wave);
      }
      osc.setPeriodicWave(wave);
    }
    osc.frequency.setValueAtTime(hz * Math.pow(2, tone.bendCents / 1200), at);
    if (tone.bendCents) osc.frequency.exponentialRampToValueAtTime(hz, at + Math.min(.09, tone.attackMs * .001 + .025));
  }
}

// One slow control signal moves energy between the upper two drone voices.
// It never enters the output bus and adds no per-frame JavaScript work.
export class Soundstage {
  private readonly room: GainNode;
  private readonly echo: GainNode;
  private readonly movement: GainNode[];
  private lfo: OscillatorNode | null = null;
  private lastSpace: typeof scenes[WorldId] | null = null;
  private lastAmount = -1;

  constructor(private ctx: AudioContext, output: GainNode, reverb: ConvolverNode,
    private delay: DelayNode, private feedback: GainNode, echoFilter: BiquadFilterNode,
    upper: GainNode[]) {
    this.room = ctx.createGain();
    this.echo = ctx.createGain();
    this.room.gain.value = this.echo.gain.value = 0;
    reverb.connect(this.room);
    this.room.connect(output);
    echoFilter.connect(this.echo);
    this.echo.connect(output);
    this.movement = upper.map(g => {
      const depth = ctx.createGain();
      depth.gain.value = 0;
      depth.connect(g.gain);
      return depth;
    });
  }

  apply(space: typeof scenes[WorldId], amount: number) {
    if (this.lastSpace === space && this.lastAmount === amount) return;
    const now = this.ctx.currentTime;
    if (this.lastSpace !== space) {
      this.lastSpace = space;
      this.delay.delayTime.setTargetAtTime(space.delay, now, .24);
      this.lfo?.frequency.setTargetAtTime(1 / space.period, now, .7);
    }
    this.feedback.gain.setTargetAtTime(amount * .33, now, .08);
    this.room.gain.setTargetAtTime(space.room * amount, now, .09);
    this.echo.gain.setTargetAtTime(space.echo * amount, now, .09);
    if (!amount) {
      this.stop();
    } else if (!this.lfo) {
      this.lfo = this.ctx.createOscillator();
      this.lfo.frequency.value = 1 / space.period;
      for (const depth of this.movement) this.lfo.connect(depth);
      this.lfo.start();
    }
    this.movement.forEach((g, i) => g.gain.setTargetAtTime((i ? -.085 : .075) * amount, now, .18));
    this.lastAmount = amount;
  }

  stop() {
    this.lastAmount = -1;
    this.lfo?.stop();
    this.lfo?.disconnect();
    this.lfo = null;
  }
}

// One pending beat, regardless of the number of pointer or animation events.
const degrees = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export class ParameterPhrase {
  private timer: number | null = null;
  private target = 0;
  private last = 0;
  private moved = 0;
  private energy = 0;
  private steps = 0;

  constructor(private clock: BaseAudioContext,
    private play: (semitones: number, strength: number, finish: boolean) => void) {}

  change(params: ParamDef[], before: Record<string, number>, after: Record<string, number>) {
    let choice: ParamDef | undefined;
    let size = 0;
    for (const p of params) {
      const delta = Math.abs(after[p.key] - before[p.key]) / (p.max - p.min);
      if (Number.isFinite(delta) && delta > size) { choice = p; size = delta; }
    }
    if (!choice) return;
    const { key, min, max } = choice;
    const degree = (x: number) => Math.round(10 * Math.max(0, Math.min(1, (x - min) / (max - min))));
    const start = degree(before[key]);
    this.target = degree(after[key]);
    this.moved = this.clock.currentTime;
    this.energy = Math.min(1, this.energy + size * 4);
    if (this.timer === null) {
      this.last = start;
      this.play(degrees[start], .25, false);
      this.timer = window.setTimeout(this.beat, 145);
    }
  }

  private beat = () => {
    this.timer = null;
    const idle = this.clock.currentTime - this.moved;
    if (idle > 1) { this.stop(); return; }
    if (this.target !== this.last) {
      this.play(degrees[this.target], this.energy, false);
      this.last = this.target;
      this.steps++;
    } else if (idle >= .36) {
      // Resolve longer gestures to a nearby octave of the tonic.
      if (this.steps >= 2) this.play(12 * Math.round(degrees[this.last] / 12), .32, true);
      this.stop();
      return;
    }
    this.timer = window.setTimeout(this.beat, 210 - 75 * this.energy);
    this.energy = 0;
  };

  stop() {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = null;
    this.energy = this.steps = 0;
  }
}
