import type { PatternId } from './schema';

/**
 * Live-Rechnung: Ein Modell als Bündel feiner Fäden. Jeder Faden ist eine echte
 * Lösung derselben Formel, nur mit etwas anderen Anfangswerten. Faden 0 ist
 * genau die Kurve des Modells, auf ihm läuft der verfolgte Punkt.
 */
type Values = Record<string, number>;
type Point = readonly [number, number, number];

export interface LiveReading {
  t: number;
  /** Ergebnisse der Formelzeilen, in derselben Reihenfolge */
  rows: number[];
  /** Koordinaten, wie sie in der Formel heißen, passend zu columns */
  point: readonly number[];
  /** Derselbe Punkt im Raum des Modells */
  place: Point;
  /** Hilfslinie: der Weg, aus dem sich der Punkt ergibt */
  guide: Point[];
}

export interface LivePath {
  strands: number;
  samples: number;
  /** strands × samples Punkte im Raum des Modells */
  positions: Float32Array;
  /** u läuft von 0 bis 1 über die ganze Kurve */
  read(u: number): LiveReading;
}

export interface LiveModel {
  /** Sekunden für einen Durchlauf bei Tempo 1 */
  seconds: number;
  /** Kurve schließt sich */
  closed: boolean;
  /** Lichtpunkte über die Kurve verteilt oder alle zur selben Zeit am selben Ort */
  heads: 'spread' | 'together';
  strands: number;
  /** Spalten der Tabelle, ohne Angabe x, y, z */
  columns?: readonly string[];
  /** Grundhelligkeit der Fäden und Länge der leuchtenden Spur */
  base?: number;
  tail?: number;
  inputLabel: string;
  guideLabel: string;
  note: string;
  formulas(values: Values): string[];
  build(values: Values, strands: number): LivePath;
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const TAU = Math.PI * 2;
export const de = (n: number, digits: number) => n.toFixed(digits).replace('.', ',');

export const KNOT_RING = 2.45;
export const KNOT_TUBE = 1.05;

function gcd(a: number, b: number): number {
  return b ? gcd(b, a % b) : a;
}

/** Wie im Modell: Bei gemeinsamem Teiler zerfällt der Knoten in mehrere gleiche Ringe. */
function knotTurns(values: Values) {
  const p = Math.max(1, Math.round(values.p ?? 3));
  const q = Math.max(1, Math.round(values.q ?? 5));
  const parts = gcd(p, q);
  return { p: p / parts, q: q / parts, parts };
}

const times = (n: number) => (n === 1 ? 't' : `${n}·t`);

const torusknot: LiveModel = {
  seconds: 26,
  closed: true,
  heads: 'spread',
  strands: 110,
  inputLabel: 'Winkel t',
  guideLabel: 'Die Linie führt über den großen Ring zum Punkt.',
  note: 'Jeder Faden folgt derselben Formel, nur mit etwas anderem Innenradius und Startwinkel.',
  formulas(values) {
    const { p, q } = knotTurns(values);
    return [
      `r = ${de(KNOT_RING, 2)} + ${de(KNOT_TUBE, 2)}·cos(${times(q)})`,
      `x = r·cos(${times(p)})`,
      `y = ${de(KNOT_TUBE, 2)}·sin(${times(q)})`,
      `z = r·sin(${times(p)})`,
    ];
  },
  build(values, strands) {
    const { p, q, parts } = knotTurns(values);
    const samples = Math.min(480, 200 + (p + q) * 24);
    const positions = new Float32Array(strands * samples * 3);
    const width = (values.tube ?? 0.17) * 1.7;
    for (let j = 0; j < strands; j++) {
      const spread = width * Math.sqrt(j / strands);
      const tube = KNOT_TUBE + spread * Math.cos(j * GOLDEN);
      const phase = ((j % parts) / parts) * TAU + (spread / KNOT_TUBE) * Math.sin(j * GOLDEN);
      for (let i = 0; i < samples; i++) {
        // Der letzte Punkt liegt wieder auf dem ersten, damit sich die Linie schließt.
        const t = (i / (samples - 1)) * TAU;
        const r = KNOT_RING + tube * Math.cos(q * t + phase);
        const o = (j * samples + i) * 3;
        positions[o] = r * Math.cos(p * t);
        positions[o + 1] = tube * Math.sin(q * t + phase);
        positions[o + 2] = r * Math.sin(p * t);
      }
    }
    return {
      strands, samples, positions,
      read(u) {
        const t = u * TAU;
        const r = KNOT_RING + KNOT_TUBE * Math.cos(q * t);
        const point: Point = [r * Math.cos(p * t), KNOT_TUBE * Math.sin(q * t), r * Math.sin(p * t)];
        return {
          t, rows: [r, ...point], point, place: point,
          guide: [[0, 0, 0], [KNOT_RING * Math.cos(p * t), 0, KNOT_RING * Math.sin(p * t)], point],
        };
      },
    };
  },
};

export const LORENZ_DT = 0.0068;
const LORENZ_STEPS = 2800;
const LORENZ_SCALE = 0.175;
/** Abstand zweier benachbarter Startpunkte in x */
const LORENZ_GAP = 0.0004;

const lorenz: LiveModel = {
  seconds: 30,
  closed: false,
  heads: 'together',
  strands: 40,
  inputLabel: 'Zeit t',
  guideLabel: 'x′ heißt: So schnell ändert sich x gerade. Die Linie zeigt, wohin der Punkt als Nächstes läuft.',
  note: 'Alle Fäden starten fast am selben Ort. Nach einer Weile laufen sie völlig verschieden weiter: Das ist Chaos.',
  formulas: ({ sigma, rho, beta }) => [
    `x′ = ${de(sigma, 1)}·(y − x)`,
    `y′ = x·(${de(rho, 1)} − z) − y`,
    `z′ = x·y − ${de(beta, 2)}·z`,
  ],
  build(values, strands) {
    const { sigma, rho, beta } = values;
    const lift = Math.max(12, rho * 0.88);
    const place = (x: number, y: number, z: number): Point =>
      [x * LORENZ_SCALE, (z - lift) * LORENZ_SCALE + 0.35, y * LORENZ_SCALE];
    const slope = (x: number, y: number, z: number): Point =>
      [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];

    // Derselbe Anlauf wie im Modell, damit Faden 0 dessen Bahn trifft
    let start: Point = [0.1, 0, 0];
    for (let i = 0; i < 400; i++) {
      const v = slope(...start);
      start = [start[0] + v[0] * LORENZ_DT, start[1] + v[1] * LORENZ_DT, start[2] + v[2] * LORENZ_DT];
    }

    const positions = new Float32Array(strands * LORENZ_STEPS * 3);
    const track = new Float64Array(LORENZ_STEPS * 3);
    for (let j = 0; j < strands; j++) {
      let x = start[0] + j * LORENZ_GAP, y = start[1], z = start[2];
      for (let i = 0; i < LORENZ_STEPS; i++) {
        const ax = sigma * (y - x), ay = x * (rho - z) - y, az = x * y - beta * z;
        const mx = x + ax * LORENZ_DT * 0.5, my = y + ay * LORENZ_DT * 0.5, mz = z + az * LORENZ_DT * 0.5;
        x += sigma * (my - mx) * LORENZ_DT;
        y += (mx * (rho - mz) - my) * LORENZ_DT;
        z += (mx * my - beta * mz) * LORENZ_DT;
        if (!Number.isFinite(x) || Math.abs(x) > 80) { x = 0.1; y = 0; z = 0; }
        const o = (j * LORENZ_STEPS + i) * 3;
        positions[o] = x * LORENZ_SCALE;
        positions[o + 1] = (z - lift) * LORENZ_SCALE + 0.35;
        positions[o + 2] = y * LORENZ_SCALE;
        if (j === 0) { track[i * 3] = x; track[i * 3 + 1] = y; track[i * 3 + 2] = z; }
      }
    }
    return {
      strands, samples: LORENZ_STEPS, positions,
      read(u) {
        const i = Math.round(Math.min(1, Math.max(0, u)) * (LORENZ_STEPS - 1));
        const point: Point = [track[i * 3], track[i * 3 + 1], track[i * 3 + 2]];
        const rows = slope(...point);
        const reach = 5 / Math.max(1e-6, Math.hypot(...rows));
        return {
          t: (i + 1) * LORENZ_DT, rows: [...rows], point, place: place(...point),
          guide: [place(...point), place(
            point[0] + rows[0] * reach, point[1] + rows[1] * reach, point[2] + rows[2] * reach
          )],
        };
      },
    };
  },
};

/** Wie im Modell: x, Höhe y und z schwingen unabhängig voneinander. */
const LISSAJOUS_SIZE = 3.25;
const LISSAJOUS_HEIGHT = LISSAJOUS_SIZE * 0.78;

const lissajous: LiveModel = {
  seconds: 26,
  closed: true,
  heads: 'spread',
  strands: 90,
  inputLabel: 'Zeit t',
  guideLabel: 'Die Linie geht erst x, dann z, dann y weit: drei Schwingungen ergeben zusammen den Punkt.',
  note: 'Jeder Faden folgt derselben Formel, nur beginnen die Schwingungen etwas früher oder später.',
  formulas({ freqA, freqB, freqC, phase }) {
    const shift = (phase / 180) * Math.PI;
    return [
      `x = ${de(LISSAJOUS_SIZE, 2)}·sin(${times(Math.round(freqA))}${shift ? ` + ${de(shift, 2)}` : ''})`,
      `y = ${de(LISSAJOUS_HEIGHT, 2)}·sin(${times(Math.round(freqB))})`,
      `z = ${de(LISSAJOUS_SIZE, 2)}·sin(${times(Math.round(freqC))})`,
    ];
  },
  build(values, strands) {
    const a = Math.round(values.freqA), b = Math.round(values.freqB), c = Math.round(values.freqC);
    const shift = (values.phase / 180) * Math.PI;
    const samples = 540;
    const at = (t: number, dx: number, dz: number): Point => [
      LISSAJOUS_SIZE * Math.sin(a * t + shift + dx),
      LISSAJOUS_HEIGHT * Math.sin(b * t),
      LISSAJOUS_SIZE * Math.sin(c * t + dz),
    ];
    const positions = new Float32Array(strands * samples * 3);
    for (let j = 0; j < strands; j++) {
      const spread = 0.13 * Math.sqrt(j / strands);
      const dx = spread * Math.cos(j * GOLDEN), dz = spread * Math.sin(j * GOLDEN);
      for (let i = 0; i < samples; i++) {
        positions.set(at((i / (samples - 1)) * TAU, dx, dz), (j * samples + i) * 3);
      }
    }
    return {
      strands, samples, positions,
      read(u) {
        const t = u * TAU;
        const point = at(t, 0, 0);
        const [x, , z] = point;
        return { t, rows: [...point], point, place: point, guide: [[0, 0, 0], [x, 0, 0], [x, 0, z], point] };
      },
    };
  },
};

/** Äußerste Schicht der Blüte: Grundradius, Höhe und Verdrehung wie im Modell. */
function roseRim(values: Values, part: number) {
  const n = Math.round(values.petals);
  const layers = Math.max(3, Math.round(values.layers));
  return {
    n,
    size: 1.05 + part * 3.15 * values.openness,
    power: 0.75 + part * 0.35,
    lift: (0.5 - part) * 2.15 + Math.sin(part * Math.PI) * 0.4 - 0.65,
    bend: 1.25 + (1 - part) * 0.9,
    turn: part * (layers - 1) * values.twist * (Math.PI / Math.max(2, n)),
  };
}

const rose: LiveModel = {
  seconds: 24,
  closed: true,
  heads: 'spread',
  strands: 84,
  inputLabel: 'Winkel t',
  guideLabel: 'Die Linie ist der Abstand r. Er wächst und schrumpft beim Umlaufen, so entstehen die Blätter.',
  note: 'Der Punkt läuft auf der äußersten Schicht. Die anderen Fäden füllen den Raum bis zur innersten.',
  formulas(values) {
    const { n, size, power, lift, bend, turn } = roseRim(values, 1);
    const angle = turn ? `t + ${de(turn, 2)}` : 't';
    const half = n % 2 ? de(n / 2, 1) : String(n / 2);
    return [
      `r = ${de(size, 2)}·(0,34 + 0,72·|cos(${half === '1' ? 't' : `${half}·t`})|^${de(power, 1)})`,
      `x = r·cos(${angle})`,
      `y = ${de(bend, 2)}·(r/4,2)^1,8 − ${de(-lift, 2)}`,
      `z = r·sin(${angle})`,
    ];
  },
  build(values, strands) {
    const samples = 481;
    const at = (t: number, rim: ReturnType<typeof roseRim>) => {
      const r = rim.size * (0.34 + 0.72 * Math.pow(Math.abs(Math.cos((rim.n * t) / 2)), rim.power));
      const point: Point = [
        r * Math.cos(t + rim.turn), rim.lift + Math.pow(r / 4.2, 1.8) * rim.bend, r * Math.sin(t + rim.turn),
      ];
      return { r, point };
    };
    const positions = new Float32Array(strands * samples * 3);
    for (let j = 0; j < strands; j++) {
      const rim = roseRim(values, 1 - j / Math.max(1, strands - 1));
      for (let i = 0; i < samples; i++) {
        positions.set(at((i / (samples - 1)) * TAU, rim).point, (j * samples + i) * 3);
      }
    }
    const outer = roseRim(values, 1);
    return {
      strands, samples, positions,
      read(u) {
        const t = u * TAU;
        const { r, point } = at(t, outer);
        return { t, rows: [r, ...point], point, place: point, guide: [[0, point[1], 0], point] };
      },
    };
  },
};

function wheels(values: Values) {
  const outer = Math.max(3, Math.round(values.outerR));
  const inner = Math.max(1, Math.min(outer - 1, Math.round(values.innerR)));
  const arm = outer - inner;
  return { outer, inner, arm, pen: values.pen, scale: 3.1 / Math.max(outer, arm + values.pen) };
}

const spirograph: LiveModel = {
  seconds: 26,
  closed: true,
  heads: 'spread',
  strands: 60,
  columns: ['x', 'y'],
  inputLabel: 'Winkel t',
  guideLabel: 'Die Linie geht zur Mitte des rollenden Rads und von dort zum Stift.',
  note: 'Jeder Faden ist ein Stift, der etwas näher oder weiter von der Radmitte sitzt. Die leichte Wellenhöhe gehört nicht zur Formel, sie macht die Kreuzungen sichtbar.',
  formulas(values) {
    const { inner, arm, pen } = wheels(values);
    const ratio = arm % inner ? `${de(arm / inner, 2)}·t` : times(arm / inner);
    return [
      `x = ${arm}·cos(t) + ${de(pen, 1)}·cos(${ratio})`,
      `y = ${arm}·sin(t) − ${de(pen, 1)}·sin(${ratio})`,
    ];
  },
  build(values, strands) {
    const { outer, inner, arm, pen, scale } = wheels(values);
    const turns = inner / gcd(outer, inner);
    const samples = Math.min(960, 240 + turns * 120);
    const at = (t: number, d: number): [number, number] => [
      arm * Math.cos(t) + d * Math.cos((arm / inner) * t),
      arm * Math.sin(t) - d * Math.sin((arm / inner) * t),
    ];
    const place = (t: number, x: number, y: number): Point => [x * scale, Math.sin(t * 2) * 0.24, y * scale];
    const positions = new Float32Array(strands * samples * 3);
    for (let j = 0; j < strands; j++) {
      // Abwechselnd nach innen und außen, Faden 0 ist der Stift des Modells
      const d = pen + (j % 2 ? 1 : -1) * Math.ceil(j / 2) * (Math.min(0.5, pen * 0.6) / (strands / 2));
      for (let i = 0; i < samples; i++) {
        const t = (i / (samples - 1)) * TAU * turns;
        positions.set(place(t, ...at(t, d)), (j * samples + i) * 3);
      }
    }
    return {
      strands, samples, positions,
      read(u) {
        const t = u * TAU * turns;
        const point = at(t, pen);
        const tip = place(t, ...point);
        return {
          t, rows: [...point], point, place: tip,
          guide: [[0, 0, 0], [arm * Math.cos(t) * scale, 0, arm * Math.sin(t) * scale], tip],
        };
      },
    };
  },
};

type Slope = (state: ArrayLike<number>, out: Float64Array) => void;

/**
 * Runge-Kutta vierter Ordnung, dasselbe Verfahren wie in den Modellen.
 * Rechnet in festen Speicherplätzen, weil es bei jeder Reglerbewegung
 * hunderttausende Schritte sind.
 */
function rungeKutta(size: number, slope: Slope, dt: number) {
  const [a, b, c, d, mid] = Array.from({ length: 5 }, () => new Float64Array(size));
  const go = (state: Float64Array, k: Float64Array, h: number) => {
    for (let i = 0; i < size; i++) mid[i] = state[i] + k[i] * h;
  };
  return (state: Float64Array) => {
    slope(state, a); go(state, a, dt / 2);
    slope(mid, b); go(state, b, dt / 2);
    slope(mid, c); go(state, c, dt);
    slope(mid, d);
    for (let i = 0; i < size; i++) state[i] += ((a[i] + 2 * b[i] + 2 * c[i] + d[i]) * dt) / 6;
  };
}

/** Rechnet jeden Faden Schritt für Schritt und merkt sich den Verlauf von Faden 0. */
function simulate(
  strands: number, steps: number, start: (strand: number) => number[],
  next: (state: Float64Array) => void, place: (state: ArrayLike<number>) => Point
) {
  const positions = new Float32Array(strands * steps * 3);
  const track: number[][] = [];
  let o = 0;
  for (let j = 0; j < strands; j++) {
    const state = Float64Array.from(start(j));
    for (let i = 0; i < steps; i++) {
      if (i) next(state);
      const spot = place(state);
      positions[o++] = spot[0]; positions[o++] = spot[1]; positions[o++] = spot[2];
      if (!j) track.push(Array.from(state));
    }
  }
  const stepAt = (u: number) => Math.round(Math.min(1, Math.max(0, u)) * (steps - 1));
  return { positions, track, stepAt };
}

const ROSSLER_DT = 0.028;
const ROSSLER_STEPS = 3200;

const rossler: LiveModel = {
  seconds: 40,
  closed: false,
  heads: 'together',
  strands: 36,
  inputLabel: 'Zeit t',
  guideLabel: 'x′ heißt: So schnell ändert sich x gerade. Die Linie zeigt, wohin der Punkt als Nächstes läuft.',
  note: 'Alle Fäden starten fast am selben Ort. Meist kreisen sie flach, dann hebt z sie an und faltet sie zurück. So laufen sie langsam auseinander.',
  formulas: ({ a, b, c }) => [
    'x′ = −y − z',
    `y′ = x + ${de(a, 2)}·y`,
    `z′ = ${de(b, 2)} + z·(x − ${de(c, 1)})`,
  ],
  build({ a, b, c }, strands) {
    const slope: Slope = (s, out) => {
      out[0] = -s[1] - s[2]; out[1] = s[0] + a * s[1]; out[2] = b + s[2] * (s[0] - c);
    };
    const place = (s: ArrayLike<number>): Point => [s[0] * 0.34, s[2] * 0.19 - 0.85, s[1] * 0.34];
    const step = rungeKutta(3, slope, ROSSLER_DT);
    // Entgleist die Rechnung, beginnt sie wie im Modell von vorn.
    const next = (state: Float64Array) => {
      step(state);
      if (!Number.isFinite(state[0] + state[1] + state[2]) || Math.abs(state[0]) > 80) state.set([0.1, 0, 0]);
    };
    // Derselbe Anlauf wie im Modell
    const first = Float64Array.of(0.1, 0, 0);
    const v = new Float64Array(3);
    for (let i = 0; i < 600; i++) {
      slope(first, v);
      for (let k = 0; k < 3; k++) first[k] += v[k] * ROSSLER_DT;
    }
    next(first);
    const { positions, track, stepAt } = simulate(
      strands, ROSSLER_STEPS, j => [first[0] + j * 0.004, first[1], first[2]], next, place);
    return {
      strands, samples: ROSSLER_STEPS, positions,
      read(u) {
        const i = stepAt(u);
        const point = track[i];
        slope(point, v);
        const rows = Array.from(v);
        const reach = 2.6 / Math.max(1e-6, Math.hypot(...rows));
        return {
          t: (i + 1) * ROSSLER_DT, rows, point, place: place(point),
          guide: [place(point), place(point.map((v, k) => v + rows[k] * reach))],
        };
      },
    };
  },
};

const PENDULUM_DT = 0.01;
const PENDULUM_STEPS = 2400;
const PENDULUM_ARM = 1.75;
// Etwas kleiner und tiefer als im Modell, damit auch Überschläge unter dem Titel bleiben
const PENDULUM_TOP = 0.55;
const PENDULUM_SCALE = 0.7;
/** Winkel ohne ganze Umdrehungen, von −π bis π */
const halfTurn = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

const pendulum: LiveModel = {
  // Das Modell läuft bei Tempo 1 mit dem 1,15-Fachen der echten Zeit.
  seconds: (PENDULUM_STEPS * PENDULUM_DT) / 1.15,
  closed: false,
  heads: 'together',
  strands: 24,
  columns: ['x', 'y'],
  // Der ganze Weg würde die Ebene füllen. Sichtbar bleibt vor allem die frische Spur.
  base: 0.018,
  tail: 0.032,
  inputLabel: 'Zeit t',
  guideLabel: 'Die Linie sind die beiden Stangen. α ist der Winkel der oberen, β der Winkel der unteren.',
  note: 'Alle Pendel starten mit fast demselben Winkel. α und β ergeben sich Schritt für Schritt aus Schwerkraft und Schwung, x und y folgen daraus.',
  formulas: ({ length2 }) => [
    'α(t)',
    'β(t)',
    `x = ${de(PENDULUM_ARM, 2)}·sin(α) + ${de(length2, 2)}·sin(β)`,
    `y = −${de(PENDULUM_ARM, 2)}·cos(α) − ${de(length2, 2)}·cos(β)`,
  ],
  build({ length2, mass2, gravity: g }, strands) {
    const L1 = PENDULUM_ARM, m1 = 1;
    const slope: Slope = (s, out) => {
      const a = s[0], b = s[1], v = s[2], w = s[3];
      const d = a - b, sin = Math.sin(d), cos = Math.cos(d);
      const share = 2 * m1 + mass2 - mass2 * Math.cos(2 * d);
      out[0] = v; out[1] = w;
      out[2] = (-g * (2 * m1 + mass2) * Math.sin(a) - mass2 * g * Math.sin(a - 2 * b)
        - 2 * sin * mass2 * (w * w * length2 + v * v * L1 * cos)) / (L1 * share);
      out[3] = (2 * sin * (v * v * L1 * (m1 + mass2) + g * (m1 + mass2) * Math.cos(a)
        + w * w * length2 * mass2 * cos)) / (length2 * share);
    };
    const middle = (a: number): Point => 
      [L1 * PENDULUM_SCALE * Math.sin(a), PENDULUM_TOP - L1 * PENDULUM_SCALE * Math.cos(a), 0];
    const place = (s: ArrayLike<number>): Point => {
      const [x, y] = middle(s[0]);
      return [x + length2 * PENDULUM_SCALE * Math.sin(s[1]), y - length2 * PENDULUM_SCALE * Math.cos(s[1]), 0];
    };
    const { positions, track, stepAt } = simulate(
      strands, PENDULUM_STEPS, j => [Math.PI * 0.72, Math.PI * 0.92 + j * 0.0004, 0, 0],
      rungeKutta(4, slope, PENDULUM_DT), place);
    return {
      strands, samples: PENDULUM_STEPS, positions,
      read(u) {
        const i = stepAt(u);
        const [a, b] = track[i];
        const tip = place(track[i]);
        const point = [L1 * Math.sin(a) + length2 * Math.sin(b), -L1 * Math.cos(a) - length2 * Math.cos(b)];
        return {
          t: i * PENDULUM_DT, rows: [halfTurn(a), halfTurn(b), ...point], point, place: tip,
          guide: [[0, PENDULUM_TOP, 0], middle(a), tip],
        };
      },
    };
  },
};

export const LIVE_MODELS: Partial<Record<PatternId, LiveModel>> = {
  torusknot, lorenz, lissajous, rose, spirograph, rossler, pendulum,
};
