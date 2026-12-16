import { FOURIER_OVERTONE_KEYS, PATTERN_MAP, PatternId } from '../patterns/types';
import { MicReading } from './MicInput';

interface MicModel {
  /** Sliders the microphone moves while it is on */
  keys: readonly string[];
  hint: string;
}

const MIC_MODELS: Partial<Record<PatternId, MicModel>> = {
  chladni: {
    keys: ['modeN', 'modeM', 'amp'],
    hint: 'Tonhöhe bestimmt das Muster, Lautstärke den Ausschlag.',
  },
  fourier: {
    keys: FOURIER_OVERTONE_KEYS,
    hint: 'Die Obertöne deiner Stimme formen die Welle.',
  },
  wave: {
    keys: ['amplitude'],
    hint: 'Lautstärke bestimmt die Wellenhöhe.',
  },
};

export function micModel(id: PatternId): MicModel | null {
  return MIC_MODELS[id] ?? null;
}

// Plate figures from coarse to fine. Where n = m the plate does not move.
const PLATE_MODES: Array<[number, number]> = [];
for (let n = 1; n <= 7; n++) {
  for (let m = n + 1; m <= 8; m++) PLATE_MODES.push([n, m]);
}
const LOWEST_PLATE_HZ = 90;
const MODE_HOLD_SECONDS = 0.12;

/** On a vibrating plate the pitch grows with n² + m². */
export function plateModeFor(frequency: number): [number, number] {
  const target = (5 * frequency) / LOWEST_PLATE_HZ;
  const distance = ([n, m]: [number, number]) => Math.abs(n * n + m * m - target);
  return PLATE_MODES.reduce((best, mode) =>
    distance(mode) < distance(best) ? mode : best
  );
}

const round2 = (value: number) => Math.round(value * 100) / 100;

/** Turns microphone readings into slider values, smoothed over time. */
export class MicMapper {
  private level = 0;
  private harmonics = new Array(8).fill(0);
  private mode: [number, number] | null = null;
  private candidate: [number, number] | null = null;
  private candidateSeconds = 0;

  map(id: PatternId, reading: MicReading, dt: number): Record<string, number> {
    const toward = (from: number, to: number) =>
      from + (to - from) * (1 - Math.exp(-dt / (to > from ? 0.05 : 0.3)));
    this.level = toward(this.level, reading.level);

    if (id === 'fourier') {
      const presence = Math.sqrt(reading.level);
      this.harmonics = this.harmonics.map((h, idx) =>
        toward(h, reading.harmonics[idx] * presence)
      );
      return Object.fromEntries(
        FOURIER_OVERTONE_KEYS.map((key, idx) => [key, round2(this.harmonics[idx])])
      );
    }
    if (id === 'wave') return { amplitude: this.scaleLevel(id, 'amplitude') };
    if (id === 'chladni') {
      const amp = this.scaleLevel(id, 'amp');
      this.followPitch(reading.frequency, dt);
      return this.mode
        ? { modeN: this.mode[0], modeM: this.mode[1], amp }
        : { amp };
    }
    return {};
  }

  private scaleLevel(id: PatternId, key: string): number {
    const { min, max } = PATTERN_MAP[id].params.find((p) => p.key === key)!;
    return round2(min + (max - min) * this.level);
  }

  /** A new figure has to hold briefly, otherwise the plate would flicker. */
  private followPitch(frequency: number | null, dt: number): void {
    if (frequency === null) {
      this.candidate = null;
      return;
    }
    const next = plateModeFor(frequency);
    if (next !== this.candidate) {
      this.candidate = next;
      this.candidateSeconds = 0;
    }
    this.candidateSeconds += dt;
    if (this.candidateSeconds >= MODE_HOLD_SECONDS) this.mode = next;
  }
}
