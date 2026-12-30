import { density } from '../reference';
import type { Ink } from './drawing';
import { cloud, type Point as P } from './dynamics';
import { ramp } from '../types';
import { parameters } from '../seriesValues';

const { sin, cos, sqrt, exp, abs, PI, min, max, hypot } = Math,
  T = 2 * PI;
import {
  gold,
  cyan,
  blue,
  violet,
  white,
  rnd,
  mix,
  between,
  origin,
  shift,
  polar,
  rotate,
  pen,
} from './pen';
export function series(ink: Ink, id: string, time: number, hand?: number, reduced = false) {
  const { line, dot } = ink;
  const i = Math.floor(time / 30),
    t = time % 30,
    u = t / 30,
    spin = reduced ? 0.42 : t * 0.115;
  const { v, helix } = parameters(id, time, hand);
  const { turn, curve, grid, sphere, ring, arrow, axes, sheet } = pen(ink, spin);
  function clock(x: number, r: number, rate: number, c: number, elapsed = t) {
    const center: P = [x, 0];
    ring(center, r, c);
    ring(center, 0.94 * r, blue);
    for (let j = 0; j < 12; j++)
      line(shift(center, polar((T * j) / 12, r)), shift(center, polar((T * j) / 12, 0.85 * r)), white);
    arrow(center, shift(center, polar(PI / 2 - elapsed * rate, r * 0.78)), gold);
    dot(center, white, 1);
  }
  if (id === 'gravitation') {
    const phase = t * 0.95;
    if (i === 0 || i === 2) {
      const angle = i === 0 ? max(0, t - 8) * 0.68 : phase,
        p: P = i === 0 && t < 8 ? [-1.18 * (1 - t / 8), 0.76] : [0.76 * sin(angle), 0.76 * cos(angle)];
      const vel: P =
        i === 0 ? [0.68 * cos(angle), -0.68 * sin(angle)] : [0.46 * cos(angle), -0.46 * sin(angle)];
      if (i === 2 || t >= 8) ring(origin, 0.76, blue);
      sphere(origin, 0.045 + 0.16 * (i === 0 ? ramp(t, 5, 8) : 1), gold, 7);
      if (!i) line(shift(p, [-vel[0], -vel[1]]), shift(p, vel), gold);
      arrow(p, shift(p, vel));
      if (i === 2 || t >= 8) arrow(p, between(p, origin, 0.61), violet);
      sphere(p, 0.062, cyan, 4);
      dot(p, gold, 1);
    } else if (i === 1) {
      sphere(origin, 0.115, gold, 6);
      for (let j = 1; j <= 3; j++) {
        ring(origin, 0.32 * j, blue);
        for (let k = 1; k < 16; k++) {
          const a = (T * k) / 16 + spin * 0.22;
          arrow(polar(a, j * 0.32), polar(a, j * 0.32 - 0.2 / (j * j)), cyan);
        }
      }
      const a = spin * 0.22,
        p = polar(a, 0.32 * v);
      arrow(p, polar(a, 0.32 * v - 0.2 / (v * v)), gold);
      dot(p, gold, 1);
    } else if (i === 3 || i === 7) {
      const e = i === 3 ? v : 0.42,
        b = 0.99 * sqrt(1 - e * e),
        a = i === 7 ? 0.06 * t : 0;
      const f = (m: number): P => {
        let E = m;
        for (let k = 0; k < 8; k++) E -= (E - e * sin(E) - m) / (1 - e * cos(E));
        const x = 0.99 * (cos(E) - e),
          y = b * sin(E);
        return [x * cos(a) - y * sin(a) + 0.72 * e, x * sin(a) + y * cos(a)];
      };
      const sun: P = [0.72 * e, 0];
      if (i === 7) sheet((x, z) => -0.4 * exp(-5 * ((x - sun[0]) ** 2 + z * z)), 0, 1.05, 16);
      sphere(sun, 0.084, gold, 5);
      curve((s) => f(T * s), cyan, 150);
      if (i === 7) line(sun, f(0), gold);
      else for (let j = 0; j < 14; j++) line(sun, f(phase - j * 0.032), blue);
      line(sun, f(phase), white);
      dot(f(phase), gold, 1);
    } else if (i === 4) {
      ring(origin, 0.43, blue);
      ring(origin, 0.98, cyan);
      sphere(origin, 0.115, gold, 6);
      const f = (a: number): P => [0.705 * cos(a) - 0.275, 0.649 * sin(a)];
      curve((s) => f(s * PI), gold);
      let E = (PI * (t - 8)) / 12;
      for (let k = 0; k < 6; k++)
        E -= (E - (0.275 / 0.705) * sin(E) - (PI * (t - 8)) / 12) / (1 - (0.275 / 0.705) * cos(E));
      dot(
        t < 8 ? polar((t - 8) * 0.55, 0.43) : t < 20 ? f(E) : polar(PI + (t - 20) * 0.16, 0.98),
        white,
        1,
      );
      for (const x of [0.43, -0.98]) arrow([x, 0], [x, Math.sign(x) * 0.24], violet);
    } else if (i === 5) {
      const a = spin,
        point = (x: number, y = 0): P => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
      const star = point(-0.012),
        planet = point(0.988);
      ring(origin, 0.988, blue);
      sphere(star, 0.11, gold, 6);
      sphere(planet, 0.052, cyan, 4);
      for (const side of [-1, 1]) {
        const p = point(0.488, (side * sqrt(3)) / 2);
        line(star, p, cyan);
        line(planet, p, cyan);
        dot(p, gold, 1);
      }
      line(star, planet, blue);
      for (const x of [-1.005, 0.837, 1.156]) dot(point(x), violet, 1);
    } else if (i === 6) {
      const h = (r: number) => 0.38 - v * 0.98 * exp(-3 * r * r);
      sheet((x, z, r) => h(r), 0.17 * sin(spin), 0.57, 32);
      sphere(turn([0, h(0) + 0.16, 0], 0, 0.57), 0.158, gold, 8);
      const f = (a: number) => turn([0.66 * cos(a), h(0.66), 0.66 * sin(a)], 0, 0.57);
      curve((s) => f(s * T), gold);
      dot(f(phase), white, 1);
    } else if (i === 8) {
      const elapsed = min(15, t);
      ink.label?.([0, 0.84], 'Δt = ' + elapsed.toFixed(1).replace('.', ',') + ' s', white);
      ink.label?.(
        [-0.71, -0.72],
        v.toFixed(1).replace('.', ',') +
          ' rₛ · ' +
          (elapsed * sqrt(1 - 1 / v)).toFixed(1).replace('.', ',') +
          ' s',
        cyan,
      );
      ink.label?.(
        [0.71, -0.72],
        '8 rₛ · ' + (elapsed * sqrt(1 - 1 / 8)).toFixed(1).replace('.', ',') + ' s',
        violet,
      );
      clock(-0.71, 0.56, sqrt(1 - 1 / v), cyan, elapsed);
      clock(0.71, 0.56, sqrt(1 - 1 / 8), violet, elapsed);
    } else {
      const f = (x: number, y: number): P => {
        const h = 0.16 * sin(3 * t);
        return [x * (1 + h), y * (1 - h), 0.16 * sin(t * 3) * x * y];
      };
      grid((a, b) => f(a * 2 - 1, b * 1.72 - 0.86), 16, 16, cyan, blue, 8);
      curve((s) => f(0.8 * cos(T * s), 0.8 * sin(T * s)), gold);
      for (let j = 0; j < 16; j++) dot(f(0.8 * cos((T * j) / 16), 0.8 * sin((T * j) / 16)), white, 1);
    }
  } else if (id === 'schwarzes-loch') {
    if (!i) {
      const q = ramp(t, 2, 27),
        p: P = [-0.8, 0];
      sphere(p, 0.24 + 0.31 * q, gold, 11);
      sphere(p, 0.18, white, 6);
      grid((s, l) => [0.03 + s * 1.25, 1.54 * l - 0.77], 8, 6, blue, blue, 2);
      const f = (s: number): P => [0.13 + s, 0.12 + 0.5 * s - 0.23 * sin(s * PI)];
      curve(f, cyan);
      dot(f(q), gold, 1);
      arrow([1.28, -0.77], [0, -0.77]);
      arrow([0.03, -0.77], [0.03, 0.86]);
    } else if (i === 1) {
      axes();
      const peak = 2897772 / v;
      const f = (s: number): P => {
        const k = peak / max(5, 1500 * s);
        return [-1.28 + s * 2.56, -0.8 + (1.5 * k ** 5 * Math.expm1(4.965)) / Math.expm1(4.965 * k)];
      };
      curve(f, cyan, 320);
      const p = f(peak / 1500);
      line(p, [p[0], -0.8], gold);
      dot(p, gold, 1);
    } else if (i === 2) {
      const q = ramp(t, 3, 14),
        h = ramp(t, 9, 26);
      sphere(origin, 0.51 - 0.37 * q, gold, 10);
      for (let j = 0; j < 3; j++)
        sphere(origin, 0.63 - 0.32 * q + (0.48 + 0.19 * j) * h, j === 0 ? cyan : blue, 6, spin + j);
      for (let j = 0; j < 150; j++)
        dot(turn([(0.33 + 0.9 * h) * cos(j), (0.33 + 0.9 * h) * sin(j), rnd(j) - 0.5]), gold);
    } else if (i === 3) {
      const r = 0.47 * (1 + sqrt(1 - v * v));
      sphere(origin, r, gold, 11);
      grid(
        (s, l) => {
          const a = PI * l,
            b = T * s,
            k = 0.47 * (1 + sqrt(1 - v * v * cos(a) ** 2));
          return turn([k * sin(a) * cos(b), k * cos(a), k * sin(a) * sin(b)], spin, 0.34);
        },
        15,
        22,
        cyan,
        blue,
        42,
      );
    } else if (i === 4) {
      sphere(origin, 0.25, gold, 10);
      const f = (r: number, a: number) =>
        turn([r * cos(a), 0.04 * sin(2 * a) * r, r * sin(a)], 0.3, 0.46 + 0.14 * sin(spin));
      for (let j = 0; j < 19; j++) {
        const r = mix(0.32, v, j / 18),
          a = (t * 0.61) / r ** 1.5 + j * 0.7;
        curve((s) => f(r, s * T), j % 4 ? blue : cyan, 96);
        curve((s) => f(r, a + s * 0.5), gold, 20);
        dot(f(r, a + 0.5), white);
      }
      for (let j = 0; j < 9; j++) curve((s) => f(mix(0.32, v, s), (j * T) / 9 + 4 * s - spin), cyan);
    } else if (i === 5) {
      sphere(origin, 0.21, gold, 8);
      for (let j = 0; j < 6; j++)
        for (const d of [-1, 1]) {
          const b = 0.34 + j * 0.12;
          const f = (s: number): P => {
            const x = 2.78 * s - 1.39;
            return [x, d * (b - (0.21 * (x + sqrt(x * x + 0.05))) / b)];
          };
          curve(f, j ? cyan : gold);
          dot(f((t * 0.21 + j * 0.1) % 1), white, 1);
        }
    } else if (i === 6) {
      const rate = t < 15 ? 0.86 : 0.34,
        elapsed = t % 15;
      ink.label?.([0, 0.68], t < 15 ? 'Versuch 1 · weiter außen' : 'Versuch 2 · näher am Horizont', gold);
      clock(-0.89, 0.38, rate, cyan, elapsed);
      clock(0.89, 0.38, 1, violet, elapsed);
      for (let j = 0; j <= 15; j++) {
        const x = -0.5 + (elapsed - j / rate) * 0.21;
        if (x >= -0.5 && x <= 0.5) line([x, -0.26], [x, 0.26], gold);
      }
    } else if (i === 7) {
      ink.label?.([0, 1.01], 'Neues System · zwei Schwarze Löcher', white);
      const q = ramp(t, 1, 22),
        a = 0.5 * t + 0.002 * t ** 3,
        r = 0.76 * (1 - q);
      const f = (x: number, z: number) =>
        0.12 * sin(15 * hypot(x, z) - 4 * t) * (0.12 + q) * exp(-max(0, t - 23) * 0.38) -
        0.28 * exp(-8 * (x * x + z * z));
      grid(
        (s, l) => {
          const x = (s - 0.5) * 2.34,
            z = (l - 0.5) * 1.58;
          return turn([x, f(x, z), z], 0.14, 0.72);
        },
        20,
        20,
        cyan,
        blue,
        48,
      );
      const signal = (s: number): P => {
        const x = s * t;
        const phase = (u: number) => u + 0.004 * u ** 3;
        const a = phase(Math.min(18, x)) + Math.max(0, x - 18) * 4.888;
        return [
          -1.22 + (2.44 * x) / 30,
          -0.85 + (0.04 + 0.12 * ramp(x, 1, 18)) * exp(-0.42 * max(0, x - 18)) * sin(a),
        ];
      };
      line([-1.22, -0.85], [1.22, -0.85], blue);
      curve(signal, gold, 210);
      dot(signal(1), white, 1);
      ink.label?.([0, -1.08], 'Signal · schematisch', white);
      if (r > 0.14)
        for (const d of [-1, 1])
          sphere(
            turn([d * r * cos(a), 0.16, d * r * sin(a)], 0.14, 0.72),
            0.138,
            d === 1 ? gold : violet,
            7,
          );
      else sphere(origin, 0.24 + 0.03 * sin(5 * t) * exp(-max(0, t - 21)), gold, 10);
    } else {
      const signal = (x: number) =>
        sin(12 * x + 52 * x * x) * (x < 0.73 ? 0.09 + x * x : 0.62 * exp(-15 * (x - 0.73)));
      for (let j = 0; j < 14; j++) {
        const r = (j / 14 + t * 0.12) % 1;
        curve(
          (s) => [
            1.21 * r * cos(T * s),
            0.36 + 0.5 * r * sin(T * s) + 0.06 * cos(2 * T * s) * sin(16 * r - t * 4),
          ],
          j % 3 ? blue : cyan,
        );
      }
      const f = (s: number): P => [s * 2.58 - 1.29, -0.58 + 0.6 * signal(s)];
      curve(f, gold, 360);
      dot(f(u), white, 1);
    }
  } else if (id === 'quanten') {
    if (!i) {
      const f = (x: number, z: number) => turn([x, 0.32 * sin(7 * x - t * 2), z], 0.15, 0.51);
      grid((s, l) => f(2.4 * s - 1.2, 1.56 * l - 0.78), 18, 26, cyan, blue, 60);
      curve((s) => f(2.4 * s - 1.2, 0), gold);
      dot(f(0, 0), gold, 1);
    } else if (i === 1) {
      const f = (s: number, env: boolean): P => {
        const x = s * 2.7 - 1.35,
          d = x - 0.51 * sin(0.32 * t);
        let h = 0;
        for (let j = -v; j <= v; j++) h += cos(j * d * 1.6);
        h /= 2 * v + 1;
        return [x, 0.87 * (env ? abs(h) : h * cos(29 * d - 2 * t))];
      };
      line([-1.35, 0], [1.35, 0], blue);
      curve((s) => f(s, true), cyan, 260);
      curve((s) => f(s, false), gold, 520);
    } else if (i === 2) {
      const width = hand ?? ink.gap ?? 0.88;
      const gap = width / 2;
      ink.label?.([-0.96, 0.04], 'd = ' + width.toFixed(2).replace('.', ','), gold);
      ink.label?.([1.13, 1.055], 'I / Iₘₐₓ', gold);
      for (let j = 0; j < 4; j++) line([-0.71 + j * 0.02, -1], [-0.71 + j * 0.02, -gap - 0.055], blue);
      for (const d of [-1, 1]) {
        line([-0.71, 0], [-0.71, d * (gap - 0.055)], white);
        line([-0.71, d * (gap + 0.055)], [-0.71, d], white);
        for (let j = 0; j < 10; j++) {
          const r = ((j + t * 0.65) % 10) * 0.15;
          curve(
            (s) => {
              const a = (s - 0.5) * 2 * max(0.01, Math.asin(min(1, (1 - d * gap) / max(0.001, r))));
              return [-0.71 + r * cos(a), d * gap + r * sin(a)];
            },
            d === 1 ? cyan : blue,
            38,
          );
        }
        dot([-0.71, d * gap], gold, 1);
      }
      for (let j = 0; j < 4; j++) {
        const x = -1.31 + ((j + 0.65 * t) % 4) * 0.15;
        line([x, -1], [x, 1], cyan);
      }
      curve(
        (s) => {
          const y = 2 * s - 1;
          return [0.83 + 0.47 * density(y, width), y];
        },
        gold,
        200,
      );
      line([0.83, -1], [0.83, 1], blue);
    } else if (i === 3) {
      const width = ink.gap ?? 0.88;
      const bins = Array(64).fill(0);
      ink.label?.([-0.71, 1.025], 'd = ' + width.toFixed(2).replace('.', ','), gold);
      ink.label?.([0.72, 1.025], 'Erwartung', cyan);
      grid((s, l) => [1.19 * s - 1.31, 1.88 * l - 0.94], 12, 8, blue, blue, 2);
      let hits = 0;
      for (let j = 1; hits < v && j < 30000; j++) {
        const y = rnd(j * 3),
          h = density(2 * y - 1, width);
        if (rnd(j * 3 + 1) > h) continue;
        bins[Math.floor(y * 64)]++;
        hits++;
        dot([-1.31 + 1.19 * rnd(j * 3 + 2), 1.88 * y - 0.94], gold);
      }
      const peak = max(...bins);
      curve((s) => [0.08 + 1.17 * density(2 * s - 1, width), 1.88 * s - 0.94], cyan, 256);
      bins.forEach((n, j) => {
        const y = ((j + 0.5) / 64) * 1.88 - 0.94;
        line([0.08, y], [0.08 + (1.17 * n) / peak, y], gold);
      });
    } else if (i === 4) {
      sphere(origin, -Math.log(v / 100) * 0.36, cyan, 14);
      sphere(origin, 0.045, gold, 5);
      for (let j = 0; j < 260; j++) {
        const r = -0.22 * Math.log(max(0.001, rnd(j) * rnd(j + 317) * rnd(j + 811)));
        dot(turn([r * cos(j) * sin(2.7 * j), r * sin(j) * sin(2.7 * j), r * cos(2.7 * j)]), blue);
      }
    } else if (i <= 7) {
      const a = (i === 5 ? 0.26 : spin * 0.55) + 0.45,
        b = 0.3;
      if (i === 5) {
        if (v === 2 || v === 3)
          for (const d of [-1, 1])
            ink.label?.(
              [0.36, d * 0.64],
              v === 2 ? (d === 1 ? '+' : '−') : '|ψ|²',
              v === 2 && d < 0 ? gold : cyan,
            );
        if (v === 5) ink.label?.([0.78, 0.06], 'ψ = 0', violet);
        if (v === 1) {
          ink.label?.([0.41, 0.94], '+', cyan);
          ink.label?.([-0.41, -0.94], '−', gold);
        }
      }
      if (i === 5 && v === 1) {
        line([-1.36, 0], [1.36, 0], blue);
        line([0, -1], [0, 1], blue);
        for (const sign of [-1, 1])
          curve((s) => [sign * s * 1.36, sign * 0.84 * 4 * s * exp(1 - 4 * s)], sign > 0 ? cyan : gold);
        dot(origin, white, 1);
      } else {
        const f = (s: number, l: number): P => {
          const x = sin(PI * l) * cos(T * s),
            y = cos(PI * l),
            z = sin(PI * l) * sin(T * s);
          const val = i === 5 ? y : i === 6 ? 2 * x * y : 3 * sqrt(3) * x * y * z;
          let r = abs(val);
          if (i === 5 && v === 3) r *= r;
          return turn([r * x, r * y, r * z], a, b);
        };
        if (i === 5 && v === 4) {
          // Parametrize the closed level set by radius, avoiding artifacts at the turning point.
          for (const d of [-1, 1])
            grid(
              (s, l) => {
                const r = 0.605267 + 4.10267 * l,
                  y = d * sqrt(0.2 * exp(r)),
                  w = sqrt(max(0, r * r - y * y));
                return turn([(w * cos(T * s)) / 4.8, y / 4.8, (w * sin(T * s)) / 4.8], a, b);
              },
              14,
              18,
              cyan,
              blue,
              42,
            );
        } else {
          const N = ink.compact ? 16 : 24;
          for (let j = 0; j < N; j++)
            for (let k = 0; k < N; k++) {
              const s = j / N,
                l = k / N;
              const c =
                (i === 5 && v === 3) ||
                cos(PI * (l + 0.015625)) *
                  (i >= 6 ? cos(T * (s + 0.015625)) : 1) *
                  (i === 7 ? sin(T * (s + 0.015625)) : 1) >
                  0
                  ? cyan
                  : gold;
              const p = f(s, l);
              line(p, f(s + 1 / N, l), c);
              if (j % 2 === 0) line(p, f(s, l + 1 / N), c);
            }
        }
        if (i === 5 && v === 5)
          grid((s, l) => turn([2 * s - 1, 0, 2 * l - 1], a, b), 12, 12, violet, blue, 4);
        dot(origin, white, 1);
      }
    } else if (i === 8) {
      const start = -v / 2,
        end = v / 2;
      grid((s, l) => [start + v * s, 1.64 * l - 0.82], 8, 5, violet, blue, 3);
      const f = (s: number): P => {
        const x = s * 2.72 - 1.36,
          d = x - start,
          k = (t - 12) * 0.08;
        const packet = (z: number) => exp(-13 * z * z) * cos(32 * z - 1.7 * t);
        const h =
          d < 0
            ? packet(d - k) + sqrt(1 - exp(-5 * v)) * packet(-d - k)
            : exp(-2.5 * min(v, d)) * packet(max(0, x - end) - k);
        return [x, 0.57 * h];
      };
      line([-1.36, 0], [1.36, 0], blue);
      curve(f, gold, 450);
    } else {
      ink.label?.([0.16, 0.94], '|0⟩', cyan);
      ink.label?.([0.16, -0.94], '|1⟩', gold);
      const a = (v * PI) / 180;
      sphere(origin, 0.87, blue, 12, 0, 0);
      const p = turn([0.87 * sin(a) * cos(t), 0.87 * cos(a), 0.87 * sin(a) * sin(t)], 0, 0.27);
      arrow(turn([0, -1, 0], 0, 0.27), turn([0, 1, 0], 0, 0.27), white);
      curve(
        (s) => turn([0.87 * sin(a) * cos(T * s), 0.87 * cos(a), 0.87 * sin(a) * sin(T * s)], 0, 0.27),
        cyan,
      );
      arrow(origin, p);
      dot(p, gold, 1);
    }
  } else if (id === 'leben') {
    if (!i) {
      const n = min(6, Math.floor(t / 4)),
        q = n === 6 ? 0 : ramp(t % 4, 0, 3.8);
      const cell = (k: number, j: number): P => {
        const cols = 2 ** Math.ceil(k / 2),
          rows = 2 ** Math.floor(k / 2);
        return [
          (((j % cols) + 0.5) / cols - 0.5) * 2.34,
          (0.5 - (Math.floor(j / cols) + 0.5) / rows) * 1.92,
        ];
      };
      for (let j = 0; j < 2 ** n; j++) {
        const r = 0.39 * 0.76 ** n;
        for (let k = 0; k < 2; k++) {
          const [x, y] = cell(n, j),
            p: P = [
              x + (n % 2 ? 0 : ((k - 0.5) * 1.17 * q) / 2 ** (n / 2)),
              y + (n % 2 ? ((k - 0.5) * 0.96 * q) / 2 ** Math.floor(n / 2) : 0),
            ];
          ring(p, r * (1 - 0.24 * q), cyan);
          dot(p, gold, 1);
          if (!q) break;
        }
      }
    } else if (i === 1) {
      axes();
      const f = (x: number): P => [2.56 * x - 1.28, 1.56 / (1 + exp(-v * (x - 0.5) * 14)) - 0.8];
      curve(f, cyan, 160);
      line([-1.28, -0.02], [1.28, -0.02], violet);
      dot(f(u), gold, 1);
      for (let j = 0; j < Math.floor((230 * (f(u)[1] + 0.8)) / 1.56); j++)
        dot([rnd(j) * 0.91 - 1.2, rnd(j + 230) * 0.52 + 0.21], gold);
    } else if (i === 2) {
      const point = (k: number): P =>
        turn(
          [
            0.046 * sqrt(k) * cos((k * v * PI) / 180),
            0.046 * sqrt(k) * sin((k * v * PI) / 180),
            0.24 - k * 0.001,
          ],
          spin * 0.18,
          0.29,
        );
      for (let j = 0; j < 60 + 360 * u; j++) {
        dot(point(j), j % 3 ? cyan : gold);
        if (j >= 34) line(point(j), point(j - 34), blue);
      }
    } else if (i === 3) {
      function branch(p: P, a: number, r: number, n: number) {
        const q: P = [p[0] + r * sin(a), p[1] + r * cos(a)];
        line(p, q, n > 4 ? gold : cyan);
        if (n > 0)
          for (const d of [-1, 1]) branch(q, a + d * (0.52 + 0.06 * sin(t * 0.4)), r * 0.67, n - 1);
      }
      branch([-0.69, -0.87], 0, 0.56, 7);
      const pts = cloud(2);
      for (let j = 0; j < 100 + 4200 * u; j++)
        dot([0.62 + pts[j][0], pts[j][1] * 0.88], j % 4 ? cyan : gold);
    } else if (i === 4) {
      const r = 0.42 + 0.59 * ramp(t, 0, 9),
        h = 0.04 + 0.48 * ramp(t, 9, 25);
      sphere(origin, r, blue, 12, spin * 0.26, 0.22, [1.15, 0.94, 1]);
      for (const d of [-1, 1]) {
        const pole: P = [d * r, 0];
        dot(pole, white, 1);
        for (let j = -2; j <= 2; j++) {
          const p: P = [d * h, j * r * 0.22];
          line(pole, p, cyan);
          for (const k of [-1, 1]) line(p, [p[0] - d * 0.11 * r, p[1] + k * 0.074 * r], gold);
        }
      }
    } else if (i === 5) {
      const [radius, pitch, loops] = helix;
      const angle =
        reduced || hand !== undefined ? 0.12 : 0.12 + 1.23 * ramp(t, 1, 6) * (1 - ramp(t, 7, 12));
      const f = (s: number, d: number, r = radius): P => {
        const a = loops * T * (s - 0.5) - t * 0.78 + d;
        return turn([(s - 0.5) * pitch * loops, r * cos(a), r * sin(a)], angle, 0.16);
      };
      if (angle < 0.35) {
        const a = -pitch / 2,
          b = pitch / 2;
        for (let j = 0; j < 12; j++)
          line([a + (pitch * j) / 12, radius + 0.19], [a + (pitch * (j + 0.65)) / 12, radius + 0.19], gold);
        if (hand !== undefined)
          curve(
            (s) => {
              const phi = 3 * T * (s - 0.5) - t * 0.78;
              return turn([(s - 0.5) * 0.73 * 3, 0.34 * cos(phi), 0.34 * sin(phi)], angle, 0.16);
            },
            blue,
            160,
          );
        curve((s) => f(0.5 + (s - 0.5) / loops, 0), gold, 90);
        for (const x of [a, b]) line([x, radius + 0.13], [x, radius + 0.25], gold);
        ink.label?.([0, radius + 0.35], 'Ganghöhe', gold);
        line([0, 0], [0, -radius], violet);
        dot([0, -radius], violet, 1);
        ink.label?.([0, -Math.max(0.57, radius + 0.16)], 'Radius', violet);
      }
      for (const d of [0, PI]) {
        for (const w of [-0.018, 0.018]) curve((s) => f(s, d, radius + w), d ? gold : cyan, 300);
      }
      for (let j = 0; j <= Math.round(loops * 13); j++) {
        const s = j / Math.round(loops * 13);
        line(f(s, 0), f(s, PI), j % 3 ? blue : gold);
      }
    } else if (i === 6) {
      const q = ramp(t, 1, 26);
      const f = (s: number): P => {
        const a = s * T;
        return turn(
          [
            mix(2.46 * s - 1.23, 0.73 * cos(2 * a) + 0.28 * cos(9 * a), q),
            0.22 * sin(9 * a) + q * 0.58 * sin(3 * a),
            0.21 * cos(9 * a) + q * 0.55 * sin(2 * a),
          ],
          spin * 0.38,
          0.21,
        );
      };
      for (let j = 0; j < 126; j++) {
        const a = f(j / 126),
          b = f((j + 1) / 126);
        line(a, b, cyan);
        dot(a, j % 6 ? cyan : gold, j % 6 ? 0 : 1);
      }
    } else {
      const x = (((t * v) / 12) % 1) * 2.6 - 1.3;
      const pulse = (s: number) => exp(-29 * (s - x) ** 2) - 0.24 * exp(-24 * (s - x + 0.29) ** 2);
      grid(
        (s, l) => {
          const a = s * 2.5 - 1.25,
            r = 0.22 + 0.1 * pulse(a);
          return [a, 0.34 + r * cos(T * l), r * sin(T * l)];
        },
        14,
        38,
        cyan,
        blue,
        52,
      );
      ring([x, 0.34], 0.31, gold);
      curve((s) => [2.5 * s - 1.25, -0.68 + 0.54 * pulse(2.5 * s - 1.25)], gold, 180);
    }
  } else if (id === 'universum') {
    const field = (x: number, y: number) =>
      0.38 * sin(4 * x - 5 * y) +
      0.29 * cos(8 * y + 3 * x) +
      0.19 * sin(11 * x + 9 * y) +
      0.14 * cos(14 * y - 7 * x);
    function web(scale: number, q: number) {
      const nodes = Array.from({ length: 46 }, (_, j): P =>
        j === 0
          ? origin
          : turn(
              [
                (rnd(j) - 0.5) * 2.12 * scale,
                (rnd(j + 71) - 0.5) * 1.61 * scale,
                (rnd(j + 93) - 0.5) * 1.44 * scale,
              ],
              spin * 0.25,
              0.23,
            ),
      );
      nodes.forEach((p, j) => {
        dot(p, gold, 1);
        for (let k = 0; k < j; k++) {
          const b = nodes[k];
          if (hypot(p[0] - b[0], p[1] - b[1], p[2]! - b[2]!) > 0.74 * scale) continue;
          line(p, b, blue);
          for (let m = 0; m < 14; m++) {
            const a = j * 10000 + k * 100 + m;
            const r = scale * (0.17 * (1 - q) + 0.024);
            dot(
              shift(between(p, b, rnd(a)), [
                r * (rnd(a + 37) - 0.5),
                r * (rnd(a + 76) - 0.5),
                r * (rnd(a + 84) - 0.5),
              ]),
              cyan,
            );
          }
        }
      });
    }
    if (i < 2) {
      const r = i === 0 ? 0.12 * exp(2.07 * u) : v * 0.71;
      const f = (x: number, y: number, z: number): P =>
        turn([r * x, r * y, r * z], 0.31 + 0.15 * sin(spin), 0.26);
      for (let j = -2; j <= 2; j++)
        for (let k = -2; k <= 2; k++) {
          const x = j * 0.46,
            z = k * 0.46;
          line(f(x, -0.92, z), f(x, 0.92, z), blue);
          line(f(-0.92, x, z), f(0.92, x, z), k === 0 ? cyan : blue);
          line(f(x, z, -0.92), f(x, z, 0.92), blue);
          dot(f(x, 0, z), cyan);
        }
      dot(origin, gold, 1);
      if (i === 0) {
        line(origin, f(0.92, 0.92, 0.92), gold);
        dot(f(0.92, 0.92, 0.92), gold, 1);
      } else
        for (const [x, y, z] of [
          [0.92, 0.46, 0],
          [-0.46, 0, 0.46],
          [0.46, -0.92, 0.46],
          [-0.92, -0.92, -0.92],
          [0, 0.46, 0],
        ]) {
          const p = f(x, y, z);
          arrow(origin, p);
          dot(p, white, 1);
        }
    } else if (i === 2) {
      axes();
      const elapsed = hand ?? u * 1.35;
      line([-1.28, -0.8], [-0.35, -0.8 + (0.54 * 0.93 * 1.35) / 2.56], white);
      ink.label?.([-1.12, -0.94], 'a = 1', white);
      for (let j = 0; j < 3; j++) {
        if (hand === undefined && t < 7 && j !== 2) continue;
        const f = (s: number): P => {
          const x = s * 1.35,
            a = j === 0 ? sqrt(1 + 2 * x) : j === 1 ? (1 + 1.5 * x) ** (2 / 3) : exp(x);
          return [s * 2.56 - 1.28, -0.8 + (a - 1) * 0.54];
        };
        ink.label?.(
          [0.79, f(1)[1] + [-0.11, 0.04, 0.11][j]],
          ['Strahlung', 'Materie', 'Vakuum'][j],
          [violet, cyan, gold][j],
        );
        curve(f, [violet, cyan, gold][j]);
        dot(f(elapsed / 1.35), white, 1);
      }
    } else if (i === 3) {
      grid((s, l) => [(s - 0.5) * 0.88 * v, l * 1.42 - 0.71], 8, 12, blue, blue, 2);
      const f = (x: number): P => [x, 0.56 * cos((T * x) / (0.41 * v) - t)];
      curve((s) => f(2.7 * s - 1.35), cyan, 260);
      const a = (t / T - Math.floor(t / T) - 1) * 0.41 * v;
      line([a, 0.56], [a + 0.41 * v, 0.56], gold);
      for (const x of [a, a + 0.41 * v]) dot([x, 0.56], gold, 1);
    } else if (i === 4) {
      const p = (j: number, k: number): P =>
        turn(
          [0.92 * cos(T * j) * sin(PI * k), 0.92 * cos(PI * k), 0.92 * sin(T * j) * sin(PI * k)],
          spin * 0.47,
          0.36,
        );
      for (let j = 0; j < 72; j++)
        for (let k = 0; k < 36; k++) {
          const x = j / 72,
            y = k / 36,
            h = field(x * 5, y * 4);
          const c = h > 0.23 ? gold : h < -0.16 ? blue : cyan;
          line(p(x, y), p(x + 1 / 72, y), c);
          line(p(x, y), p(x, y + 1 / 36), c);
        }
    } else if (i === 5) {
      sheet((x, z) => field(x, z) * v * 0.53, spin * 0.3, 0.69, 36);
    } else if (i === 6 || i === 7) {
      web(1, i === 6 ? u : 1);
    } else {
      const q = i === 8 ? ramp(t, 1, 25) : 1,
        k = i === 9 ? 1 - ramp(t, 2, 21) : 1;
      if (i === 9) web(1 + 3 * k, 1);
      if (k > 0) {
        const f = (s: number, j: number): P => {
          const r = (0.06 + s) * k,
            a = j * PI + 0.28 * t + 0.38 * t * q + s * 4.5;
          return turn([r * cos(a), k * (1 - q) * 0.58 * sin(s * 65 + j), r * sin(a)], spin * 0.21, 0.65);
        };
        for (let j = 0; j < 2; j++) {
          curve((s) => f(s, j), cyan, 280);
          for (let l = 0; l < 650; l++) {
            const s = rnd(j * 786 + l);
            const h = k * (0.045 + 0.32 * (1 - q) + s * 0.055);
            dot(
              shift(f(s, j), [h * (rnd(l + 33) - 0.5), h * (rnd(l + 45) - 0.5), h * (rnd(l + 63) - 0.5)]),
              l % 3 ? cyan : gold,
            );
          }
        }
        sphere(origin, 0.135 * k, gold, 7);
      }
    }
  }
}
