import type { Ink } from './drawing';
import type { Point as P } from './dynamics';
import { PATTERN_ORDER } from '../../patterns/categories';
import { connections } from '../../patterns/knowledgeGraph';
import { ramp } from '../types';
import { pen, origin, rotate, shift, polar, between, gold, blue, cyan, violet, white, rnd } from './pen';
const { cos, sin, PI, exp, sqrt, abs, min, max } = Math,
  T = 2 * PI;
export const links = PATTERN_ORDER.flatMap((id, j) =>
  connections(id)
    .map((v) => PATTERN_ORDER.indexOf(v.id))
    .filter((k) => k > j)
    .map((k) => [j, k]),
);
function petals(j: number, s: number): P {
  const a = (T * j) / 13,
    x = 0.28 * cos(T * s),
    y = 0.38 + 0.53 * sin(T * s);
  return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
}
// Miniaturen benutzen die Reihenfolge und die Kanten der Wissenskarte.
function glyph(id: string, j: number, a: number, t: number): P {
  const x = a / PI - 1,
    c = cos(a),
    s = sin(a);
  switch (id) {
    case 'linear2d':
      return [x, x * 0.7];
    case 'parabola2d':
      return [x, 1.6 * x * x - 0.8];
    case 'exponential2d':
    case 'inflation':
    case 'friedmann':
      return [x, 1.6 * exp(2 * (x - 1)) - 0.8];
    case 'growth':
      return [x, Math.tanh(4 * x)];
    case 'planck':
    case 'lightcurve':
    case 'gaussian':
    case 'plummer':
      return [x, 1.6 * exp(-5 * x * x) - 0.8];
    case 'blockSeries':
    case 'primeCount':
    case 'sieve':
      return [x, Math.floor(4 * x) / 4];
    case 'zeta':
    case 'lorenz':
    case 'analemma':
    case 'orbital_p':
      return [c, sin(2 * a) * 0.7, 0.3 * s];
    case 'orbital_d':
    case 'orbital_f':
    case 'rose':
    case 'superformula':
    case 'quasicrystal':
      return polar(a, cos((id === 'orbital_d' ? 2 : id === 'orbital_f' ? 3 : 5) * a));
    case 'helix':
    case 'protein':
    case 'alfven':
    case 'kelvinhelmholtz':
      return [x, 0.63 * sin(3 * a + t), 0.6 * cos(3 * a + t)];
    case 'axon':
    case 'wave':
    case 'fourier':
    case 'gravwaves':
    case 'plotter2d':
    case 'tunneling':
      return [x, 0.68 * sin(2 * a - t)];
    case 'torusknot':
    case 'lissajous':
    case 'spirograph':
    case 'aizawa':
    case 'chladni':
      return [sin(3 * a), cos(2 * a), 0.38 * s];
    case 'tesseract':
    case 'platonic':
    case 'bravais':
    case 'expansion':
    case 'ulam':
      return [c / max(abs(c), abs(s)), s / max(abs(c), abs(s)), 0.36 * sin(4 * a)];
    case 'hyperboloid':
    case 'mobius':
    case 'klein':
    case 'spacetime':
    case 'conformal':
      return [0.76 * cos(4 * a), x, 0.66 * sin(4 * a)];
    case 'nautilus':
    case 'galaxy':
    case 'galaxymerge':
    case 'galaxyform':
    case 'rossler':
    case 'parker':
    case 'fibonacci':
      return polar(2 * a + t, a / T);
    case 'lsystem':
    case 'barnsley':
      return [sin(6 * a) * (0.9 - 0.65 * abs(x)), x, 0.4 * c];
    case 'mitosis':
    case 'bhmerger':
    case 'threebody':
      return [s, 0.5 * sin(2 * a), 0.2 * c];
    default:
      return [c, s * (0.42 + 0.45 * abs(sin(j))), 0.41 * sin(a * (2 + (j % 4)) + t)];
  }
}
function map(ink: Ink, time: number, reduced: boolean, selection?: number) {
  const { line, dot } = ink,
    t = time - 310,
    q = ramp(t, 21, 34),
    z = 1 + (reduced ? 0 : 1.9 * (1 - ramp(t, 0, 9)));
  const spin = reduced ? 0 : 0.18 * sin(t * 0.2);
  const selected = selection === undefined ? undefined : selection - 1;
  const neighbors = new Set<number>();
  if (selected !== undefined)
    for (const [a, b] of links) {
      if (a === selected) neighbors.add(b);
      if (b === selected) neighbors.add(a);
    }
  const nodes = PATTERN_ORDER.map((id, j): P => {
    const x = ((j % 12) - 5.5) * 0.212,
      y = (3.5 - Math.floor(j / 12)) * 0.24;
    return rotate([x * z, y * z, 0.34 * sin(j * 0.64) * z], spin, 0.14);
  });
  if (q < 1) {
    for (let l = 0; l < links.length; l++) {
      const [a, b] = links[l],
        d = (t * 10 - l + links.length) % links.length;
      if (selected === undefined ? d < 15 : a === selected || b === selected)
        line(
          between(nodes[a], origin, q),
          between(nodes[b], origin, q),
          selected !== undefined || d < 2 ? gold : blue,
        );
    }
    PATTERN_ORDER.forEach((id, j) => {
      const f = (s: number): P => {
        const p = rotate(glyph(id, j, s * T, t * 0.55), 0.28 * sin(t + j), 0.27 * cos(j - t));
        return between(
          shift(
            nodes[j],
            between(origin, p, (j === selected ? 0.107 : neighbors.has(j) ? 0.091 : 0.077) * z),
          ),
          petals(j % 13, s),
          q,
        );
      };
      let prev = f(0);
      for (let k = 1; k <= 32; k++) {
        const next = f(k / 32);
        line(
          prev,
          next,
          j === selected || q > 0.5
            ? gold
            : selected !== undefined
              ? neighbors.has(j)
                ? cyan
                : blue
              : [cyan, white, violet, cyan][j % 4],
        );
        prev = next;
      }
    });
  } else
    for (let j = 0; j < 13; j++)
      for (let k = 0; k < 64; k++) line(petals(j, k / 64), petals(j, (k + 1) / 64), gold);
  dot(q === 1 ? origin : between(nodes[selected ?? Math.floor(max(0, t) * 4) % 96], origin, q), gold, 1);
}
export function finale(ink: Ink, time: number, reduced: boolean, selection?: number) {
  const { line, dot } = ink,
    i = Math.floor(time / 30),
    t = time % 30,
    u = t / 30,
    spin = reduced ? 0.28 : 0.12 * t;
  const { sphere, curve, turn, grid, ring } = pen(ink, spin);
  let p: P = origin;
  if (!i) {
    const r = 1.35 * ramp(t, 1, 7);
    line([-r, 0], [r, 0], cyan);
    for (let j = -6; j <= 6; j++) if (abs(j * 0.21) < r) line([j * 0.21, -0.055], [j * 0.21, 0.055], white);
    p = [1.05 * ramp(t, 7, 23), 0];
  } else if (i === 1) {
    const q = ramp(t, 1, 23),
      a = max(0.001, PI * q),
      r = 1.32 / a;
    const f = (s: number): P => [r * sin(a * (2 * s - 1)), r * (1 - cos(a * (2 * s - 1))) - 0.52 * q];
    curve(f, cyan, 140);
    p = f(u);
  } else if (i === 2) {
    const a = t * 1.4;
    ring([-0.84, 0], 0.46, cyan);
    p = [-0.84 + 0.46 * cos(a), 0.46 * sin(a)];
    line([-0.84, 0], p, gold);
    line(p, [-0.3, p[1]], white);
    curve((s) => [1.6 * s - 0.3, 0.46 * sin(a - 11 * s)], gold);
  } else if (i === 3) {
    for (const d of [-1, 1])
      sphere(turn([0, d * 0.47, 0]), 0.41, d < 0 ? violet : cyan, 9, spin, 0.28, [0.76, 1.15, 0.76]);
    grid((s, l) => turn([s * 1.6 - 0.8, 0, l * 1.6 - 0.8]), 8, 8, blue, blue, 2);
    p = turn([0, 0.47, 0]);
  } else if (i === 4) {
    const n = min(2, Math.floor(t / 6));
    for (let a = -n; a <= n; a++)
      for (let b = -n; b <= n; b++)
        for (let c = -n; c <= n; c++) {
          const f = (x: number, y: number, z: number) => turn([x * 0.34, y * 0.34, z * 0.34]);
          const point = f(a, b, c);
          dot(point, cyan);
          if (a < n) line(point, f(a + 1, b, c), cyan);
          if (b < n) line(point, f(a, b + 1, c), blue);
          if (c < n) line(point, f(a, b, c + 1), blue);
        }
    ring(origin, 0.12, gold);
  } else if (i === 5) {
    const q = ramp(t, 2, 25);
    for (const d of [-1, 1]) sphere([d * 0.68 * q, 0], 0.71 - 0.24 * q, d === 1 ? cyan : blue, 10);
    p = [0.68 * q, 0];
  } else if (i === 6) {
    function branch(a: P, h: number, r: number, n: number, follow: boolean) {
      const b = shift(a, polar(h, r * min(1, max(0, 1 + t * 0.35 - n))));
      line(a, b, follow ? gold : cyan);
      if (follow) p = b;
      if (n < 8 && n < t * 0.35)
        for (const d of [-1, 1])
          branch(b, h + d * (0.48 + 0.06 * sin(spin)), r * 0.68, n + 1, follow && d === (n % 2 ? 1 : -1));
    }
    branch([0, -0.93], PI / 2, 0.61, 0, true);
  } else if (i === 7) {
    const a = t * 0.7;
    let E = a;
    for (let j = 0; j < 6; j++) E -= (E - 0.45 * sin(E) - a) / (1 - 0.45 * cos(E));
    curve((s) => [cos(T * s), 0.893 * sin(T * s)], cyan);
    sphere([0.45, 0], 0.117, gold, 6);
    p = [cos(E), 0.893 * sin(E)];
  } else if (i === 8) {
    const r = 0.7 + 0.11 * sin(t * 2);
    sphere(origin, r, cyan, 16);
    p = [r, 0];
  } else if (i === 9) {
    for (let j = 0; j < 3; j++) {
      const f = (s: number): P =>
        turn(
          [s * 1.17 * cos(5 * s + (j * T) / 3 + spin), 0.03, s * 1.17 * sin(5 * s + (j * T) / 3 + spin)],
          0,
          0.74,
        );
      curve(f, cyan, 128);
      for (let k = 0; k < 510; k++)
        dot(shift(f(rnd(k)), [0.16 * (rnd(k + j) - 0.5), 0.14 * (rnd(k + 53) - 0.5)]), blue);
    }
    p = turn([0.75 * cos(t), 0, 0.75 * sin(t)], 0, 0.74);
  } else if (time < 310) {
    const nodes = Array.from({ length: 43 }, (_, j) =>
      turn([(rnd(j) - 0.5) * 2, (rnd(j + 100) - 0.5) * 1.58, rnd(j + 99) - 0.5]),
    );
    nodes.forEach((a, j) => {
      dot(a, cyan, 1);
      for (const b of nodes.slice(j + 1)) if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.49) line(a, b, blue);
    });
    p = nodes[0];
  } else return map(ink, time, reduced, selection);
  dot(p, gold, 1);
}
