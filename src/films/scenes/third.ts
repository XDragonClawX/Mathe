import { shadow } from '../reference';
import type { Ink } from './drawing';
import type { Point as P } from './dynamics';
import { series } from './series';
import { gold, cyan, blue, violet, white, rnd, mix, between, origin, shift, polar, pen } from './pen';
import { piValues, prime, primeCount, thirdValue, sample, histogram } from '../thirdValues';
import { ramp } from '../types';
import { zeta, ZETA_ZEROS } from '../../patterns/zeta';
import { finale } from './finale';
const { cos, sin, PI, floor, sqrt, min, max, exp, abs, log, hypot } = Math,
  T = 2 * PI;
const spiral: P[] = [[0, 0]];
for (let n = 1; n < 625; n++) {
  const k = Math.ceil((sqrt(n + 1) - 1) / 2),
    d = (2 * k + 1) ** 2 - 1 - n;
  spiral.push(
    d < 2 * k ? [k - d, -k] : d < 4 * k ? [-k, d - 3 * k] : d < 6 * k ? [d - 5 * k, k] : [k, 7 * k - d],
  );
}
const heights = new Map<number, number>();
function height(x: number, y: number) {
  const key = y * 64 + x;
  if (!heights.has(key)) heights.set(key, 0.43 * log(1 + hypot(...zeta(x / 32, 12 + y / 4))));
  return heights.get(key)!;
}
export function third(
  ink: Ink,
  id: string,
  time: number,
  hand: number | undefined,
  reduced: boolean,
  replay: (ink: Ink, id: string, time: number, hand?: number, reduced?: boolean) => void,
) {
  if (!['primzahlen', 'zufall', 'materie', 'sonne', 'planeten', 'kraefte', 'alles'].includes(id))
    return false;
  const { line, dot } = ink,
    t = time % 30,
    i = floor(time / 30),
    u = t / 30,
    spin = reduced ? 0.32 : t * 0.13,
    v = thirdValue(id, time, hand);
  const { turn, grid, sphere, curve, ring, arrow, axes, sheet } = pen(ink, spin);
  if (id === 'primzahlen') {
    if (i <= 2) {
      const m = i === 2 ? 25 : 15,
        q = i === 0 ? 0 : i === 1 ? ramp(t, 2, 18) : 1;
      const f = (j: number): P => {
        const [a, b] = spiral[j],
          k = 1.84 / (m - 1);
        return turn(
          [
            k * mix((j % m) - (m - 1) / 2, a, q),
            k * mix((m - 1) / 2 - floor(j / m), b, q),
            0.32 * sin(q * PI) * sin(j * 0.32),
          ],
          0.21 * sin(spin),
          0.15,
        );
      };
      for (let j = 0; j < m * m; j++) {
        const p = f(j);
        if (!i) {
          if (j % m) line(f(j - 1), p, blue);
          if (j >= m) line(f(j - m), p, blue);
        } else if (j) line(f(j - 1), p, blue);
        let show = prime(j + 1);
        if (!i) {
          show = j > 0;
          for (let k = 2; k <= v; k++) if (j + 1 > k && (j + 1) % k === 0) show = false;
        }
        if (show) dot(p, gold, 1);
      }
      if (i === 0 && t < 7) {
        for (const j of [1, 2, 4, 6, 10, 12]) ink.label?.(f(j), String(j + 1), white);
      }
      if (i === 1) ink.label?.(f(12), '13', white);
      if (i === 2) {
        line(f(0), f(552), violet);
        for (const j of [0, 2, 12, 30, 56]) {
          const a = f(j),
            b: P = [0.71, (j === 0 ? -2 : j === 2 ? -1 : j === 12 ? 0 : j === 30 ? 1 : 2) * 0.24];
          line(a, b, violet);
          ink.label?.(b, j === 56 && t < 20 ? '?' : String(j + 1), j === 56 ? violet : white);
        }
        for (const j of [2, 12, 30, 56]) dot(f(j), j === 56 ? violet : white, 1);
      }
      dot(f(floor(u * (m * m - 1))), cyan, 1);
    } else if (i <= 4) {
      axes();
      const limit = i === 3 ? 200 : 4000,
        top = primeCount(limit) * 1.03;
      const p = (x: number, y: number): P => [(x / limit) * 2.56 - 1.28, (y / top) * 1.6 - 0.8];
      let last = p(0, 0);
      for (let j = 2; j <= limit; j++)
        if (prime(j)) {
          const k = primeCount(j),
            a = p(j, k - 1),
            b = p(j, k);
          line(last, a, j <= v ? gold : blue);
          line(a, b, j <= v ? gold : blue);
          last = b;
        }
      line(last, p(limit, primeCount(limit)), blue);
      if (i === 3) {
        dot(p(13, 6), white, 1);
        ink.label?.(p(13, 10), '13', white);
      }
      if (i === 4)
        curve(
          (s) => {
            const x = 2 + s * (limit - 2);
            return p(x, x / log(x));
          },
          cyan,
          300,
        );
      const b = p(v, primeCount(v));
      line(p(v, 0), b, violet);
      dot(b, white, 1);
    } else if (i === 5) {
      const q = ramp(t, 1, 16),
        point = (x: number, y: number): P => [mix(x, x * x - y * y, q), mix(y, 2 * x * y, q)];
      grid((s, l) => point(1.48 * s - 0.74, 1.3 * l - 0.65), 16, 16, cyan, blue);
      const p = polar(t * 0.53, 0.71);
      arrow(origin, p, violet);
      arrow(origin, point(p[0], p[1]), gold);
    } else {
      const p = (x: number, y: number, h: number): P =>
        turn([(y - 19.5) * 0.167, h - 0.27, (x - 0.5) * 1.48], 0.2 * sin(spin), 0.58);
      for (let x = 0; x <= 32; x++)
        for (let y = 0; y <= 60; y++) {
          const f = (a: number, b: number) => p(a / 32, 12 + b / 4, height(a, b));
          const a = f(x, y);
          if (y) line(f(x, y - 1), a, x === 16 ? gold : x % 4 ? blue : cyan);
          if (x) line(f(x - 1, y), a, blue);
        }
      for (const y of ZETA_ZEROS.slice(0, 3)) dot(p(0.5, y, 0), violet, 1);
      ink.label?.([-0.73, 0.87], 'Höhe · ln(1 + |ζ|)', cyan);
      ink.label?.([1.13, -0.86], 'Im(s)', gold);
      ink.label?.([-1.22, -0.86], 'Re(s)', white);
      const b = p(0.5, v, 0.43 * log(1 + hypot(...zeta(0.5, v))));
      dot(b, gold, 1);
      line(b, p(0.5, v, 0.8), white);
    }
  } else if (id === 'zufall') {
    function monte(x: number, r: number, n: number, series = 0) {
      grid((s, l) => [x + r * (2 * s - 1), r * (2 * l - 1)], 6, 6, blue, blue, 2);
      ring([x, 0], r, white);
      const { points, offset } = sample(n, series);
      for (let j = 0; j < n; j++) {
        const [a, b, h] = points[j + offset];
        dot([x + r * a, r * b], h ? gold : cyan, j === n - 1 ? 1 : 0);
      }
    }
    function polygon(x: number, r: number, n: number) {
      ring([x, 0], r, white);
      for (const outer of [0, 1])
        curve(
          (s) => shift([x, 0], polar(s * T + (outer * PI) / n, r / cos((outer * PI) / n))),
          outer ? cyan : gold,
          n,
        );
    }
    function strips(x: number, r: number, n: number) {
      const p = (a: number, h: number): P => [x + r * (a - 0.5), r * (h - 0.5)];
      for (let j = 0; j < n; j++) {
        const h = sqrt(1 - ((j + 0.5) / n) ** 2),
          a = j / n,
          b = (j + 1) / n;
        line(p(a, 0), p(a, h), blue);
        line(p(a, h), p(b, h), gold);
        line(p(b, h), p(b, 0), blue);
      }
      line(p(0, 0), p(1, 0), white);
      curve((s) => p(cos((s * PI) / 2), sin((s * PI) / 2)), cyan, 120);
    }
    if (i < 2) monte(0, 0.89, v);
    if (i === 2) {
      const bins = histogram(v);
      axes();
      const p = (x: number, y: number): P => [x * 0.071, y * 14 - 0.8];
      for (let j = -18; j <= 18; j++)
        for (const d of [-0.22, 0, 0.22]) line(p(j + d, 0), p(j + d, bins[j + 50] / v), gold);
      curve(
        (s) => {
          const x = 36 * s - 18;
          return p(x, exp((-x * x) / 50) / (5 * sqrt(T)));
        },
        cyan,
        140,
      );
    }
    if (i === 3) {
      const r = v === 3 ? 0.49 : 0.69;
      polygon(-0.36, r, v);
      // Ausschnitt um die Seitenmitte, mit normierter Höhe des Kreissegments.
      const angle = PI / v;
      const gap = 1 - cos(angle);
      const arc = (s: number): P => [
        0.985 + (0.405 * sin((2 * s - 1) * angle)) / sin(angle),
        0.04 - (0.34 * (1 - cos((2 * s - 1) * angle))) / gap,
      ];
      curve(arc, white, 48);
      line(arc(0), arc(1), gold);
      line([0.985, 0.04], [0.985, -0.3], cyan);
      ink.label?.([0.985, 0.36], 'Lupe · Δr', white);
      ink.label?.([0.985, 0.2], gap.toFixed(5).replace('.', ','), cyan);
    }
    if (i === 4) strips(0, 1.68, v);
    if (i === 5) {
      axes();
      const p = (j: number): P => [(2.56 * j) / 4000 - 1.28, (sample(j).estimate - PI) * 0.74];
      line([-1.28, 0], [1.28, 0], cyan);
      for (let j = 2; j <= v; j++) line(p(j - 1), p(j), gold);
      dot(p(v), white, 1);
    }
    if (i === 6) {
      const [edges, bars, n, series] = ink.trial ?? [v + 3, v + 3, v * 200, 0];
      polygon(-0.99, 0.34, edges);
      strips(0, 0.78, bars);
      monte(0.99, 0.4, n, series);
      const [lower, upper] = piValues(edges);
      const fmt = (v: number) => v.toFixed(4).replace('.', ',');
      const values = [lower, piValues(bars)[2], sample(n, series).estimate];
      values.forEach((value, k) => {
        const x = (k - 1) * 0.99;
        ink.label?.([x, 0.61], [edges + ' Ecken', bars + ' Streifen', n + ' Punkte'][k], white);
        ink.label?.([x, -0.59], fmt(value), gold);
        ink.label?.([x, -0.79], 'Δ ' + fmt(abs(value - PI)), cyan);
      });
      ink.label?.([0, 0.94], fmt(lower) + ' < π < ' + fmt(upper), cyan);
    }
  } else if (id === 'materie') {
    if (!i) {
      const f = (j: number) => turn([0.85 * cos((T * j) / 3), -0.44, 0.85 * sin((T * j) / 3)], spin, 0.35);
      const top = turn([0, -0.44 + 0.85 * sqrt(2) * ramp(t, 0, 18), 0], spin, 0.35);
      for (let j = 0; j < 3; j++) {
        line(f(j), f(j + 1), cyan);
        line(f(j), top, gold);
        dot(f(j), white, 1);
      }
      dot(top, gold, 1);
    } else if (i === 1) {
      const p = Array.from({ length: 8 }, (_, j) =>
        turn([j & 1 ? 0.63 : -0.63, j & 2 ? 0.63 : -0.63, j & 4 ? 0.63 : -0.63]),
      );
      const faces: P[] = [];
      p.forEach((a, j) => {
        for (const k of [1, 2, 4]) if (j & k) line(a, p[j - k], blue);
      });
      for (let j = 0; j < 6; j++) {
        const a: P = [0, 0, 0];
        a[floor(j / 2)] = j % 2 ? 0.63 : -0.63;
        const b = turn(a);
        faces.forEach((c, k) => {
          if (floor(k / 2) !== floor(j / 2)) line(b, between(b, c, ramp(t, 3, 18)), gold);
        });
        faces.push(b);
        dot(b, cyan, 1);
      }
    } else if (i === 2) {
      const p = (x: number, y: number, z: number) => turn([0.34 * (x + v * y), 0.34 * y, 0.34 * z]);
      for (let x = -2; x <= 2; x++)
        for (let y = -2; y <= 2; y++)
          for (let z = -2; z <= 2; z++) {
            const a = p(x, y, z);
            if (x < 2) line(a, p(x + 1, y, z), blue);
            if (y < 2) line(a, p(x, y + 1, z), blue);
            if (z < 2) line(a, p(x, y, z + 1), cyan);
            dot(a, white);
          }
      for (let j = 0; j < 3; j++) arrow(origin, p(j === 0 ? 2 : 0, j === 1 ? 2 : 0, j === 2 ? 2 : 0), gold);
    } else if (i === 3) {
      const vertices: P[] = [],
        phi = (1 + sqrt(5)) / 2;
      for (const x of [-1, 1]) for (const y of [-phi, phi]) vertices.push([0, x, y], [y, 0, x], [x, y, 0]);
      const edge = (a: P, b: P) => hypot(a[0] - b[0], a[1] - b[1], a[2]! - b[2]!) < 2.01;
      const cut = (a: P) => (hand === undefined && a !== vertices[0] ? v * ramp(t, 8, 15) : v);
      const f = (a: P, b: P) => turn(between(origin, between(a, b, cut(a)), 0.58));
      if (hand === undefined && t < 9) ink.label?.([0, 0.99], 'Eine Ecke · zähle die Schnittkanten', white);
      vertices.forEach((a, j) => {
        const neighbors = vertices.filter((b) => a !== b && edge(a, b));
        neighbors.forEach((b, k) => {
          const p = f(a, b);
          if (vertices.indexOf(b) > j) line(p, f(b, a), cyan);
          neighbors.slice(k + 1).forEach((c) => {
            if (edge(b, c) && cut(a) > 0) line(p, f(a, c), a === vertices[0] ? gold : violet);
          });
          dot(p, white, 1);
        });
      });
    } else if (i === 4) replay(ink, 'unendlichkeit', 150 + t, undefined, reduced);
    else if (i === 5) {
      for (const d of [0, 1])
        for (let j = -4; j <= 4; j++)
          for (let k = -3; k <= 3; k++) {
            const a: P = [0.26 * (j - 1 + d * v), 0.26 * k];
            if (j < 4) line(a, shift(a, [0.26, 0]), d ? gold : blue);
            if (k < 3) line(a, shift(a, [0, 0.26]), d ? gold : blue);
            dot(a, d ? gold : cyan, d);
          }
    } else if (i === 6) {
      for (let j = 0; j < 3; j++)
        curve(
          (s) => {
            const x = s * 22 + t * 0.6;
            return [
              2.7 * s - 1.35,
              0.61 - 0.62 * j + 0.188 * ((j !== 1 ? sin(x) : 0) + (j ? sin((x * (1 + sqrt(5))) / 2) : 0)),
            ];
          },
          [cyan, violet, gold][j],
          250,
        );
    } else
      sheet(
        (x, z) => {
          let h = 0;
          for (let j = 0; j < 5; j++) h += cos(12 * (cos((T * j) / 5) * x + sin((T * j) / 5) * z));
          return h * 0.084;
        },
        spin * 0.21,
        0.92,
        52,
      );
  } else if (id === 'alles') finale(ink, time, reduced, hand);
  else space(ink, id, i, t, spin, v, reduced, hand);
  return true;
}
function space(
  ink: Ink,
  id: string,
  i: number,
  t: number,
  spin: number,
  v: number,
  reduced: boolean,
  hand?: number,
) {
  const { line, dot } = ink,
    { curve, turn, sphere, grid, ring, arrow } = pen(ink, spin);
  const u = t / 30;
  if (id === 'kraefte')
    ink.label?.(
      [0, 1],
      i < 3
        ? 'v · Geschwindigkeit'
        : i < 5
          ? 'Scherung · schematisch'
          : i === 5
            ? 'B · Magnetfeld'
            : i === 6
              ? 'Querwelle im Plasma'
              : 'Radialer Wind',
      cyan,
    );
  function dipole() {
    sphere(origin, 0.36, gold, 9);
    for (let j = 0; j < 12; j++)
      for (const r of [0.58, 0.86, 1.14]) {
        const a = (T * j) / 12 + spin * 0.4,
          h = Math.asin(sqrt(0.36 / r));
        const f = (s: number): P => {
          const b = h + s * (PI - 2 * h),
            d = r * sin(b) ** 2;
          return turn([d * sin(b) * cos(a), d * cos(b), d * sin(b) * sin(a)], 0, 0.3);
        };
        curve(f, !j && r === 0.86 ? gold : j % 3 ? blue : cyan, 46);
        if (!(j % 3)) dot(f((t * 0.15) % 1), gold, 1);
      }
  }
  function wind(speed: number, r = 0.2) {
    sphere(origin, r, gold, 7);
    for (let j = 0; j < 8; j++) {
      const f = (s: number): P => {
        const a = (j * T) / 8 + t * 0.55 - (8 * s) / speed,
          k = r + s * (1.22 - r);
        return turn([k * cos(a), 0.12 * sin(j * 3), k * sin(a)], 0, 0.75);
      };
      curve(f, j ? blue : cyan, 144);
      if (!j) {
        ring(f(0), 0.044, violet);
        if (id === 'sonne' && i === 4 && hand !== undefined)
          for (let l = 0; l < 60; l++) {
            const ref = (s: number): P =>
              turn(
                [
                  (r + s * (1.22 - r)) * cos(t * 0.55 - 8 * s),
                  0,
                  (r + s * (1.22 - r)) * sin(t * 0.55 - 8 * s),
                ],
                0,
                0.75,
              );
            line(ref(l / 60), ref((l + 0.54) / 60), white);
          }
      }
      for (let k = 0; k < 4; k++)
        dot(f(((t * 0.55 * speed) / 8 + k * 0.25) % 1), j % 2 ? white : gold, j % 2);
    }
  }
  function alfven() {
    const f = (s: number, j: number): P => [
      s * 2.58 - 1.29,
      0.19 * cos((j * T) / 12) + 0.35 * sin(T * v * (s - t * 0.11)),
      0.23 * sin((j * T) / 12),
    ];
    for (let j = 0; j < 12; j++) curve((s) => f(s, j), j % 4 ? blue : cyan, 150);
    for (let k = 0; k < 32; k++) curve((s) => f(k / 31, s * 12), blue, 12);
    dot(f(0.46, 2), gold, 1);
    line([-0.103, -0.58], [-0.103, 0.58], gold);
  }
  if (id === 'sonne') {
    if (!i) {
      const q = ramp(t, 0, 14);
      sphere([-0.68, -0.65 * (1 - q)], 1.32 - 0.78 * q, gold, 16);
      const f = (s: number): P => {
        const x = 4.965 / max(0.04, s * 3);
        return [0.02 + s * 1.27, -0.6 + (1.3 * (x / 4.965) ** 5 * Math.expm1(4.965)) / Math.expm1(x)];
      };
      curve(f, cyan, 200);
      dot(f(1 / 3), white, 1);
    } else if (i === 1) {
      grid(
        (s, l) => {
          const a = T * s,
            b = PI * l,
            r = 0.75 + 0.17 * sin(2 * t) * sin(b) ** 2 * cos(a * v);
          return turn([r * sin(b) * cos(a), r * cos(b), r * sin(b) * sin(a)]);
        },
        24,
        32,
        gold,
        cyan,
        76,
      );
    } else if (i === 2) dipole();
    else if (i === 3 || i === 4 || i === 8) {
      const r = i === 8 ? 0.35 - 0.26 * ramp(t, 0, 26) : 0.19;
      wind(v, r);
      if (i === 3 || i === 4) {
        ink.label?.(
          [0, 1.04],
          i === 3
            ? 'Quelle ↻ · Teilchen →'
            : hand === undefined
              ? 'Radiale Teilchenbahn'
              : 'Gestrichelt · v/v₀ = 1',
          white,
        );
        const p = turn([1.23, 0, 0], 0, 0.75);
        for (let j = 0; j < 14; j++)
          line(between(origin, p, j / 14), between(origin, p, (j + 0.55) / 14), white);
        dot(between(origin, p, 0.17 + 0.83 * (((t * v) / 12) % 1)), gold, 1);
      }
      if (i === 8)
        for (const d of [0.45, 0.74, 1.03])
          curve((s) => turn([d * cos(s * T), 0, d * sin(s * T)], 0, 0.75), violet);
    } else if (i === 5) alfven();
    else if (i === 6) {
      sphere([0, -1.05], 0.81, gold, 13);
      grid(
        (s, l) => {
          const a = PI * s,
            b = T * l + 6 * a,
            r = 0.13 * sin(a);
          return turn(
            [(0.52 + r * cos(b)) * cos(a), -0.46 + (0.59 + 0.79 * u + r * cos(b)) * sin(a), r * sin(b)],
            spin * 0.23,
            0.13,
          );
        },
        12,
        48,
        cyan,
        blue,
        96,
      );
    } else {
      const center: P = [-1.03, -0.44],
        a = (v * PI) / 180;
      sphere(center, 0.18, gold, 8);
      const p = shift(center, polar((35 * PI) / 180, 1.48));
      sphere(p, 0.085, cyan, 6);
      const r = 0.2 + 1.69 * u;
      for (const d of [-1, 1]) line(center, shift(center, polar(a * d, r)), blue);
      grid(
        (s, l) => {
          const h = s * a,
            b = T * l;
          return shift(center, [r * cos(h), r * sin(h) * cos(b), r * sin(h) * sin(b)]);
        },
        16,
        12,
        cyan,
        blue,
        44,
      );
      if (r >= 1.48 && v >= 35) dot(p, gold, 1);
    }
  } else if (id === 'planeten') {
    if (i <= 2) {
      const r = i === 0 ? 1 / v : (2 / v) ** (2 / 3);
      const f = (s: number) => polar(s * T * (i === 0 ? v ** 1.5 : v), r);
      const g = (s: number) => polar(s * T * (i === 0 ? 1 : 2), 1);
      sphere(origin, 0.09, gold, 6);
      ring(origin, r, blue);
      ring(origin, 1, blue);
      const q = i === 2 ? (hand === undefined ? u : 1) : i === 1 ? 2 * u : 1.7 * u;
      if (i === 1) {
        ink.label?.([-0.85, 0.89], 'innen · ' + Math.floor(q * 3), white);
        ink.label?.([0.85, 0.89], 'außen · ' + Math.floor(q * 2), gold);
      }
      if (i === 2) for (let k = 0; k <= q * 260; k++) line(f(k / 260), g(k / 260), k % 4 ? blue : cyan);
      line(f(q), g(q), gold);
      dot(f(q), white, 1);
      dot(g(q), gold, 1);
    } else if (i === 3) {
      const a = t * 0.66,
        b = a * 0.43;
      ring(origin, 0.5, blue);
      ring(origin, 0.88, cyan);
      sphere(origin, 0.08, gold, 5);
      const p = polar(a, 0.5),
        q = polar(b, 0.88);
      const direction = (s: number) =>
        Math.atan2(0.88 * sin(0.43 * s) - 0.5 * sin(s), 0.88 * cos(0.43 * s) - 0.5 * cos(s));
      curve((s) => {
        const x = a - 3 + 3 * s,
          b = polar(x, 0.5),
          d = direction(x),
          h = b[0] * cos(d) + b[1] * sin(d);
        return shift(b, polar(d, sqrt(h * h + 1.02 ** 2 - 0.25) - h));
      }, violet);
      const d = direction(a),
        h = p[0] * cos(d) + p[1] * sin(d);
      const tip = shift(p, polar(d, sqrt(h * h + 1.02 ** 2 - 0.25) - h));
      arrow(p, tip, gold);
      dot(p, white, 1);
      dot(q, cyan, 1);
    } else if (i === 4) {
      sphere(origin, 0.4, gold, 11);
      for (let j = 0; j < 34; j++) {
        const r = 0.52 + j * 0.021,
          a = (t * 0.57) / r ** 1.5;
        const f = (s: number) => turn([r * cos(s), 0, r * sin(s)], 0, 0.4);
        curve((s) => f(s * T), j % 4 ? blue : cyan, 90);
        dot(f(a), gold, 1);
      }
    } else if (i === 5) {
      const x = 0.25,
        y = hand ?? 0.42 * (1 - ramp(t, 2, 14) + ramp(t, 20, 29));
      const { axis, hit } = shadow(y);
      for (let j = 0; j < 25; j++) line([-1.06 + j * 0.085, 0], [-1.01 + j * 0.085, 0], white);
      ink.label?.([-1.06, -0.34], 'Sonne', gold);
      ink.label?.([x, y + 0.2], 'Mond');
      ink.label?.([1, -0.32], 'Planet', cyan);
      line([x, 0], [x, y], violet);
      if (hit) dot([0.833, axis * 0.92], gold, 1);
      sphere([-1.06, 0], 0.22, gold, 8);
      sphere([1, 0], 0.175, cyan, 9);
      sphere([x, y], 0.1, white, 6);
      grid(
        (s, l) => {
          const r = 0.1 - (0.12 * 0.75 * s) / 1.31;
          return [x + s * 0.75, mix(y, axis, s) + r * cos(l * T), r * sin(l * T)];
        },
        12,
        6,
        blue,
        blue,
        12,
      );
    } else if (i === 6) {
      const a = spin * (1 - ramp(t, 8, 21));
      const p = polar(a, 1);
      sphere(origin, 0.11, gold, 6);
      sphere(p, 0.063, cyan, 5);
      line(origin, p, white);
      ring(origin, 1, blue);
      for (const d of [-1, 1]) {
        const b = polar(a + (d * PI) / 3, 1);
        line(p, b, cyan);
        line(origin, b, cyan);
        dot(b, gold, 1);
      }
    } else {
      const r = 0.43,
        m = (1 + r) / 2,
        e = (1 - r) / (1 + r),
        q = min(1, t / 24),
        dt = PI * m ** 1.5;
      ring(origin, r, blue);
      ring(origin, 1, cyan);
      sphere(origin, 0.09, gold, 7);
      const f = (x: number): P => [m * (cos(x) - e), sqrt(r) * sin(x)];
      curve((s) => f(PI * s), gold);
      let E = q * PI;
      for (let k = 0; k < 7; k++) E -= (E - e * sin(E) - q * PI) / (1 - e * cos(E));
      const b = polar(PI + dt * (t / 24 - 1), 1);
      sphere(b, 0.052, cyan, 5);
      dot(t < 24 ? f(E) : b, gold, 1);
    }
  } else {
    if (i === 0 || i === 2) {
      const w = i === 0 ? 0.8 : v;
      for (let j = -5; j <= 5; j++)
        for (let k = -4; k <= 4; k++) {
          const x = 0.206 * j,
            y = 0.206 * k;
          if (i === 0 && abs(j - 1) + abs(k) > floor(t * 0.52)) continue;
          arrow([x, y], [x - 0.2 * w * y, y + 0.2 * w * x], j === 1 && k === 0 ? gold : cyan);
        }
      for (const r of [0.41, 0.82]) {
        ring(origin, r, blue);
        dot(polar(t * w, r), gold, 1);
      }
    } else if (i === 1) {
      for (let j = 0; j < 11; j++) {
        const f = (s: number) =>
          turn(
            [s * 2.4 - 1.2, 0.53 * sin(7 * s + (j * T) / 11), 0.53 * cos(7 * s + (j * T) / 11)],
            0.28 * sin(spin),
            0.32,
          );
        curve(f, j ? blue : gold);
        for (let l = 0; l < 7; l++) arrow(f(l / 7), f(l / 7 + 0.028), j ? cyan : gold);
        dot(f((t * 0.16) % 1), white, j === 0 ? 1 : 0);
        if (j === 0 && t >= 20) {
          const mid = f(0.5),
            a = f(0.499),
            b = f(0.501);
          const tangent = (k: number): P => [
            mid[0] + k * (b[0] - a[0]),
            mid[1] + k * (b[1] - a[1]),
            (mid[2] ?? 0) + k * ((b[2] ?? 0) - (a[2] ?? 0)),
          ];
          arrow(tangent(-40), tangent(40), white);
          ink.label?.(tangent(48), 'v', white);
        }
      }
    } else if (i === 3 || i === 4) {
      const q = i === 3 ? ramp(t, 2, 27) * 0.18 : v;
      function f(s: number, h: number): P {
        const a = 2.6 * s - 1.3,
          c = Math.round(a / 0.86) * 0.86,
          x = a - c,
          y = h + 0.052 * sin(7.3 * a),
          r = hypot(x, y);
        const b = q * 5.6 * exp(-16 * r * r);
        return [c + x * cos(b) - y * sin(b), x * sin(b) + y * cos(b), 0.12 * sin(s * 12 + spin)];
      }
      for (let j = -14; j <= 14; j++) {
        const h = j * 0.054;
        curve((s) => f(s, h), j === 0 ? gold : j < 0 ? violet : cyan, 190);
        dot(f((((t * 0.085 * Math.sign(j) + j * 0.17) % 1) + 1) % 1, h), white);
      }
    } else if (i === 5) dipole();
    else if (i === 6) alfven();
    else wind(1);
  }
}
