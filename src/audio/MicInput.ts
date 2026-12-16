export interface MicReading {
  /** Loudness from 0 (quiet room) to 1 */
  level: number;
  /** Pitch in Hz, or the strongest frequency for unpitched sound */
  frequency: number | null;
  /** Relative strength of the overtones 1 to 8, strongest = 1 */
  harmonics: number[];
}

const MIN_HZ = 70;
const MAX_HZ = 2200;
const CORRELATION_WINDOW = 1024;

/** Fundamental via normalized autocorrelation (McLeod pitch method). */
export function detectPitch(samples: Float32Array, sampleRate: number): number | null {
  const minLag = Math.floor(sampleRate / MAX_HZ);
  const maxLag = Math.min(
    Math.ceil(sampleRate / MIN_HZ),
    samples.length - CORRELATION_WINDOW - 1
  );
  const scores = new Float32Array(maxLag + 2);
  for (let lag = 1; lag <= maxLag + 1; lag++) {
    let product = 0;
    let energy = 0;
    for (let i = 0; i < CORRELATION_WINDOW; i++) {
      const a = samples[i];
      const b = samples[i + lag];
      product += a * b;
      energy += a * a + b * b;
    }
    scores[lag] = energy > 0 ? (2 * product) / energy : 0;
  }

  // Skip the peak around lag 0, then collect the local maxima
  let start = 1;
  while (start <= maxLag && scores[start] > 0) start++;
  const peaks: number[] = [];
  let best = 0;
  for (let lag = Math.max(start, minLag); lag <= maxLag; lag++) {
    if (scores[lag] > scores[lag - 1] && scores[lag] >= scores[lag + 1]) {
      peaks.push(lag);
      best = Math.max(best, scores[lag]);
    }
  }
  if (best < 0.7) return null;

  // The first strong peak is the fundamental, later ones are its multiples
  const lag = peaks.find((p) => scores[p] >= best * 0.9)!;
  const [a, b, c] = [scores[lag - 1], scores[lag], scores[lag + 1]];
  const curve = a - 2 * b + c;
  const shift = curve === 0 ? 0 : (0.5 * (a - c)) / curve;
  return sampleRate / (lag + shift);
}

function strongestFrequency(spectrumDb: Float32Array, binHz: number): number {
  let best = Math.ceil(MIN_HZ / binHz);
  for (let i = best; i * binHz <= MAX_HZ && i < spectrumDb.length; i++) {
    if (spectrumDb[i] > spectrumDb[best]) best = i;
  }
  return best * binHz;
}

export function analyzeSound(
  samples: Float32Array,
  spectrumDb: Float32Array,
  sampleRate: number
): MicReading {
  let sum = 0;
  for (const s of samples) sum += s * s;
  const db = 10 * Math.log10(sum / samples.length + 1e-12);
  const level = Math.max(0, Math.min(1, (db + 55) / 40));
  if (level < 0.06) {
    return { level: 0, frequency: null, harmonics: new Array(8).fill(0) };
  }

  const binHz = sampleRate / (spectrumDb.length * 2);
  const frequency =
    detectPitch(samples, sampleRate) ?? strongestFrequency(spectrumDb, binHz);

  const strengths = Array.from({ length: 8 }, (_, idx) => {
    const center = Math.round(((idx + 1) * frequency) / binHz);
    let peak = -Infinity;
    for (let i = center - 2; i <= center + 2; i++) {
      peak = Math.max(peak, spectrumDb[i] ?? -Infinity);
    }
    return Math.pow(10, peak / 20);
  });
  const strongest = Math.max(...strengths, 1e-9);
  return { level, frequency, harmonics: strengths.map((s) => s / strongest) };
}

export function micErrorText(error: unknown): string {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError') {
    return 'Kein Zugriff auf das Mikrofon. Erlaube es in den Website-Einstellungen des Browsers und versuche es erneut.';
  }
  if (name === 'NotFoundError') return 'Kein Mikrofon gefunden.';
  if (name === 'NotReadableError') {
    return 'Das Mikrofon ist belegt. Schließe andere Programme, die es nutzen.';
  }
  return 'Das Mikrofon ließ sich nicht starten.';
}

/** Microphone analysis. Nothing is recorded, played back or sent anywhere. */
export class MicInput {
  private samples: Float32Array<ArrayBuffer>;
  private spectrum: Float32Array<ArrayBuffer>;

  private constructor(
    private stream: MediaStream,
    private ctx: AudioContext,
    private analyser: AnalyserNode
  ) {
    this.samples = new Float32Array(analyser.fftSize);
    this.spectrum = new Float32Array(analyser.frequencyBinCount);
  }

  static isSupported(): boolean {
    // Browsers expose the microphone only on https and localhost
    return Boolean(navigator.mediaDevices?.getUserMedia);
  }

  static async open(onEnded: () => void): Promise<MicInput> {
    // Speech processing would filter out whistling and music
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
    const ctx = new AudioContext();
    await ctx.resume();
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 4096;
    analyser.smoothingTimeConstant = 0.5;
    ctx.createMediaStreamSource(stream).connect(analyser);
    stream.getAudioTracks()[0].addEventListener('ended', onEnded);
    return new MicInput(stream, ctx, analyser);
  }

  read(): MicReading {
    this.analyser.getFloatTimeDomainData(this.samples);
    this.analyser.getFloatFrequencyData(this.spectrum);
    return analyzeSound(this.samples, this.spectrum, this.ctx.sampleRate);
  }

  close(): void {
    this.stream.getTracks().forEach((track) => track.stop());
    this.ctx.close().catch(() => {});
  }
}
