import { PatternId } from '../patterns/types';
import { isPrimeSimple } from '../patterns/primeFilter';
import {
  factorizePrimePowers,
  formatFactorizationCompact,
  selectDegreeFromGap,
} from '../audio/primeHarmony';

export interface PickedMetric {
  label: string;
  value: string;
  accent?: boolean;
}

export interface PickedItem {
  patternId: PatternId;
  kind: 'prime' | 'fibSphere' | 'generic';
  title: string;
  subtitle: string;
  position: [number, number, number];
  /** Optional integer value for prime models (enables setting probe = n or factoring chord). */
  numericValue?: number;
  /** Whether the picked value is a prime number. */
  isPrime?: boolean;
  /** Normalized distance [0..1] or prime gap driving the chord preview. */
  gapOrDist: number;
  /** Formatted prime factorization (e.g. "2²·3"). */
  factorization?: string;
  /** Exact divisors list string (e.g. "1, 2, 3, 4, 6, 12"). */
  divisorsText?: string;
  /** Chord degree summary (e.g. "IV maj7 · Δ2"). */
  chordLabel: string;
  /** Compact metrics table rendered in PointInspector. */
  metrics: PickedMetric[];
  /** Optional contextual note (e.g. twin-prime pair, sphere uniformity). */
  note?: string;
}

function getDivisors(n: number): number[] {
  const out: number[] = [];
  const lim = Math.floor(Math.sqrt(n));
  for (let d = 1; d <= lim; d++) {
    if (n % d === 0) {
      out.push(d);
      if (d !== n / d) out.push(n / d);
    }
  }
  out.sort((a, b) => a - b);
  return out;
}

function prevPrime(n: number): number | null {
  for (let k = n - 1; k >= 2; k--) if (isPrimeSimple(k)) return k;
  return null;
}

function nextPrime(n: number, maxVal = 2000): number | null {
  for (let k = n + 1; k <= maxVal; k++) if (isPrimeSimple(k)) return k;
  return null;
}

function countPrimesUpTo(n: number): number {
  let c = 0;
  for (let k = 2; k <= n; k++) if (isPrimeSimple(k)) c++;
  return c;
}

function numericalLi(x: number): number {
  if (x <= 2) return 0;
  const steps = Math.min(200, Math.max(24, Math.floor(x)));
  const h = (x - 2) / steps;
  let sum = 0;
  for (let i = 0; i < steps; i++) {
    const t = 2 + (i + 0.5) * h;
    sum += 1 / Math.log(t);
  }
  return sum * h;
}

export function buildPrimePickItem(
  patternId: PatternId,
  nRaw: number,
  worldPos: [number, number, number],
  extra?: {
    contextLabel?: string;
    limit?: number;
    spiralDist?: number;
    filterActive?: string;
  }
): PickedItem {
  const n = Math.max(1, Math.round(nRaw));
  const prim = isPrimeSimple(n);
  const parts = n >= 2 ? factorizePrimePowers(n) : [];
  const factorStr = n === 1 ? '1 (Einheit)' : formatFactorizationCompact(parts);
  const divs = getDivisors(n);
  const divisorsText =
    divs.length > 10
      ? `${divs.slice(0, 8).join(', ')}, … , ${divs[divs.length - 1]}`
      : divs.join(', ');

  const pp = prevPrime(n);
  const np = nextPrime(n, Math.max(n + 80, extra?.limit ?? 1500));
  const gap = prim && pp !== null ? n - pp : np !== null ? np - n : 2;
  const isTwin =
    prim &&
    ((n >= 5 && isPrimeSimple(n - 2)) || isPrimeSimple(n + 2));
  const twinPartner =
    prim && isPrimeSimple(n - 2)
      ? n - 2
      : prim && isPrimeSimple(n + 2)
        ? n + 2
        : null;

  const deg = selectDegreeFromGap(gap, n);
  const chordLabel = isTwin
    ? `IV maj7 ↔ I add9 · Zwilling-Kadenz (Δ2)`
    : prim
      ? `${deg.roman} rein · Kern + Quinte (Δ${gap})`
      : `${deg.roman} ${deg.quality} · Faktoren ${factorStr}`;

  const metrics: PickedMetric[] = [
    {
      label: 'Typ',
      value: n === 1 ? 'Einheit' : prim ? (isTwin ? 'Zwillingsprim' : 'Primzahl') : 'Zusammengesetzt',
      accent: prim,
    },
    { label: 'Zerlegung', value: factorStr },
    { label: 'Teiler d(n)', value: String(divs.length) },
    {
      label: prim ? 'Abstand Δp' : 'Kleinster Faktor',
      value: prim ? (pp !== null ? `${gap} (von ${pp})` : '—') : String(parts[0]?.factor ?? 1),
    },
  ];

  if (patternId === 'primeCount') {
    const piN = countPrimesUpTo(n);
    const xLn = n >= 3 ? n / Math.log(n) : 0;
    const liN = n >= 3 ? numericalLi(n) : 0;
    metrics.push({ label: 'π(n)', value: String(piN) });
    if (n >= 3) {
      metrics.push({
        label: 'n/ln(n) · Li(n)',
        value: `${xLn.toFixed(1).replace('.', ',')} · ${liN.toFixed(1).replace('.', ',')}`,
      });
    }
  } else if (extra?.spiralDist !== undefined) {
    metrics.push({
      label: 'Spiralradius',
      value: `${extra.spiralDist.toFixed(2).replace('.', ',')}`,
    });
  }

  let note: string | undefined;
  if (twinPartner !== null) {
    note = `Zwillingspaar (${Math.min(n, twinPartner)}, ${Math.max(n, twinPartner)}) mit Abstand 2.`;
  } else if (n === 1) {
    note = 'Die 1 gilt als Einheit und ist weder prim noch zusammengesetzt.';
  } else if (prim) {
    note = `Nächste Primzahl: ${np ?? '—'} · klingt im Akkord-Modus als reiner Kern.`;
  } else {
    note = `Kleinster Primfaktor ${parts[0]?.factor ?? 1} · Akkordfarbe aus ${parts.length} Faktor${parts.length === 1 ? '' : 'en'}.`;
  }

  return {
    patternId,
    kind: 'prime',
    title: `Zahl ${n}`,
    subtitle: extra?.contextLabel ?? (prim ? 'Primzahl' : `${divs.length} Teiler`),
    position: worldPos,
    numericValue: n,
    isPrime: prim,
    gapOrDist: gap,
    factorization: factorStr,
    divisorsText,
    chordLabel,
    metrics,
    note,
  };
}

export function buildFibSpherePickItem(
  index: number,
  total: number,
  localPos: [number, number, number],
  worldPos: [number, number, number],
  nearestDist: number,
  idealDist: number,
  morph: number,
  angleDeg: number
): PickedItem {
  const r = Math.max(1e-5, Math.hypot(localPos[0], localPos[1], localPos[2]));
  const latDeg = (Math.asin(Math.max(-1, Math.min(1, localPos[1] / r))) * 180) / Math.PI;
  const lonDeg = (Math.atan2(localPos[2], localPos[0]) * 180) / Math.PI;
  const ratio = idealDist > 1e-4 ? nearestDist / idealDist : 1;
  const d01 = Math.max(0, Math.min(1, ratio * 0.55));
  const deg = selectDegreeFromGap(Math.round(d01 * 12), index);

  return {
    patternId: 'fibSphere',
    kind: 'fibSphere',
    title: `Punkt ${index + 1}`,
    subtitle: `von ${total} · ${morph > 0.05 ? `${Math.round(morph * 100)} % Polargitter` : `${angleDeg.toFixed(1).replace('.', ',')}°`}`,
    position: worldPos,
    numericValue: index + 1,
    gapOrDist: d01,
    chordLabel: `${deg.roman} ${deg.quality} · d = ${nearestDist.toFixed(2).replace('.', ',')}`,
    metrics: [
      { label: 'Breitengrad', value: `${latDeg.toFixed(1).replace('.', ',')}°` },
      { label: 'Längengrad', value: `${lonDeg.toFixed(1).replace('.', ',')}°` },
      {
        label: 'Nachbarabstand',
        value: `${nearestDist.toFixed(3).replace('.', ',')}`,
        accent: ratio >= 0.85,
      },
      {
        label: 'ggü. Ideal Ø',
        value: `${(ratio * 100).toFixed(0)} %`,
      },
    ],
    note:
      ratio < 0.72
        ? 'Stark verdichteter Bereich (typisch an Polen beim Polargitter).'
        : 'Gleichmäßig eingebetteter Knoten auf der Kugeloberfläche.',
  };
}

export function buildGenericPickItem(
  patternId: PatternId,
  worldPos: [number, number, number]
): PickedItem {
  const [x, y, z] = worldPos;
  const radius = Math.hypot(x, y, z);
  const polarDeg =
    radius > 1e-5
      ? (Math.acos(Math.max(-1, Math.min(1, y / radius))) * 180) / Math.PI
      : 90;
  const azimDeg = (Math.atan2(z, x) * 180) / Math.PI;
  const d01 = Math.max(0, Math.min(1, radius / 6));
  const deg = selectDegreeFromGap(Math.round(d01 * 12), Math.round(Math.abs(x + z) * 3));

  return {
    patternId,
    kind: 'generic',
    title: '3D-Punkt',
    subtitle: `r = ${radius.toFixed(2).replace('.', ',')}`,
    position: worldPos,
    gapOrDist: d01,
    chordLabel: `${deg.roman} ${deg.quality} · r = ${radius.toFixed(2).replace('.', ',')}`,
    metrics: [
      { label: 'X / Y / Z', value: `${x.toFixed(2)} / ${y.toFixed(2)} / ${z.toFixed(2)}` },
      { label: 'Abstand r', value: radius.toFixed(3).replace('.', ','), accent: true },
      { label: 'Polarwinkel', value: `${polarDeg.toFixed(1).replace('.', ',')}°` },
      { label: 'Azimut', value: `${azimDeg.toFixed(1).replace('.', ',')}°` },
    ],
  };
}
