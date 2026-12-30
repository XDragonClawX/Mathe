import { zeta } from '../patterns/zeta';
import { ramp } from './types';
const { sin, cos, PI, sqrt, floor, log, tan } = Math;
const counts = [0, 0];
export function primeCount(x: number) {
  for (let n = counts.length; n <= x; n++) {
    let p = 1;
    for (let j = 2; j * j <= n; j++)
      if (n % j === 0) {
        p = 0;
        break;
      }
    counts.push(counts[n - 1] + p);
  }
  return counts[floor(x)];
}
export const prime = (n: number) => n > 1 && primeCount(n) > primeCount(n - 1);
const points: number[][] = [],
  hits = [0],
  heads: number[] = [];
let seed = 71;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
export type PiTrial = [edges: number, strips: number, points: number, series: number];
export function sample(n: number, series = 0) {
  const offset = series * 8000;
  while (points.length < n + offset) {
    const x = 2 * random() - 1,
      y = 2 * random() - 1,
      inside = Number(x * x + y * y <= 1);
    points.push([x, y, inside]);
    hits.push(hits[hits.length - 1] + inside);
  }
  return { points, offset, estimate: (4 * (hits[n + offset] - hits[offset])) / n };
}
export function histogram(n: number) {
  sample(10000);
  while (heads.length < n) {
    let count = 0;
    for (let j = 0; j < 100; j++) if (random() < 0.5) count++;
    heads.push(count);
  }
  const bins = Array(101).fill(0);
  for (let j = 0; j < n; j++) bins[heads[j]]++;
  return bins;
}
export function piValues(n: number) {
  let area = 0;
  for (let j = 0; j < n; j++) area += sqrt(1 - ((j + 0.5) / n) ** 2);
  return [n * sin(PI / n), n * tan(PI / n), (4 * area) / n];
}
export function thirdValue(id: string, time: number, hand?: number) {
  if (hand !== undefined) return hand;
  const i = floor(time / 30),
    t = time % 30,
    u = t / 30,
    q = 0.5 - 0.5 * cos(0.26 * t);
  switch (id) {
    case 'primzahlen':
      return [
        2 + floor(13 * ramp(t, 0, 23)),
        0,
        0,
        2 + floor(198 * u),
        10 + floor(3990 * u),
        0,
        12 + 15 * u,
      ][i];
    case 'zufall':
      return [
        1 + floor(300 * u * u),
        100 + floor(9900 * u),
        100 + floor(2900 * u),
        3 + floor(93 * u * u),
        2 + floor(126 * u * u),
        1 + floor(3999 * u),
        1 + floor(39 * ramp(t, 0, 28)),
      ][i];
    case 'materie':
      return [0, 0, 0.4 * sin(0.31 * t), ramp(t, 1, 18) / 3, 0, 2 * u, 0, 0][i];
    case 'sonne':
      return [0, 3, 0, 1, 0.65 + q, 2, 0, 42, 1][i];
    case 'planeten':
      return [1.9, 3, 9, 0, 0, 0.48 * q, 0, 0][i];
    case 'kraefte':
      return [0, 0, 0.78, 0, ramp(t, 0, 24), 0, 2, 1][i];
    default:
      return 0;
  }
}
const fmt = (x: number, d = 3) => x.toFixed(d).replace('.', ',');
export function thirdReading(id: string, time: number, hand?: number) {
  const n = thirdValue(id, time, hand),
    i = floor(time / 30);
  if (id === 'primzahlen') {
    if (!i) return 'Sieb bis ' + n + '  ·  2 … 225';
    if (i === 2) return time % 30 < 20 ? '3 · 13 · 31 · ?' : '57 = 3 × 19';
    if (i === 3 || i === 4)
      return (
        'π(' +
        n +
        ') = ' +
        primeCount(n) +
        (i === 4 ? '   ·   π(x) / (x/ln x) = ' + fmt((primeCount(n) * log(n)) / n) : '')
      );
    if (i === 6) return 't = ' + fmt(n, 2) + '  ·  |ζ(½ + it)| = ' + fmt(Math.hypot(...zeta(0.5, n)));
  }
  if (id === 'zufall') {
    if (i === 0 || i === 1 || i === 5) return 'N = ' + n + '  ·  Schätzwert ' + fmt(sample(n).estimate, 5);
    if (i === 2) return n + ' Reihen mit je 100 Würfen';
    const [a, b, c] = piValues(i === 6 ? 3 + n : n);
    if (i === 3) return n + ' Ecken   ·   ' + fmt(a, 5) + ' < π < ' + fmt(b, 5);
    if (i === 4) return n + ' Streifen   ·   ' + fmt(c, 5);
    if (i === 6)
      return (
        'Vieleck ' + fmt(a, 4) + ' · Fläche ' + fmt(c, 4) + ' · Zufall ' + fmt(sample(n * 200).estimate, 4)
      );
  }
  if (id === 'planeten' && i === 0) return 'T außen / T innen = ' + fmt(n ** 1.5, 2);
  if (id === 'planeten' && (i === 1 || i === 2)) return 'Umläufe   ' + n + ' : 2';
  if (id === 'sonne' && i === 7) return 'Halbwinkel ' + fmt(n, 0) + '°  ·  Planet bei 35°';
  if (id === 'materie' && i === 3) return 'Schnitt bei ' + fmt(100 * n, 1) + ' % der Kantenlänge';
  if (id === 'kraefte' && i === 2) return 'ω = ' + fmt(n, 2);
}
