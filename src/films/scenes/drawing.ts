import { spectrum, intervals } from '../reference';
import { third } from './third';
import { series } from './series';
import { attractor, cloud, gravity, pendulum, type Point as P } from './dynamics';
import { ramp } from '../types';
const { sin, cos, PI, abs, min, max } = Math,
  T = 2 * PI;
const gold = 0xffce70,
  cyan = 0x5de6dc,
  blue = 0x497b9b,
  purple = 0xbe9aff,
  white = 0xfff6de;
export interface Ink {
  label?: (p: P, text: string, color?: number) => void;
  compact?: boolean;
  gap?: number;
  trial?: import('../thirdValues').PiTrial;
  line: (a: P, b: P, c: number) => void;
  dot: (a: P, c: number, size?: number) => void;
}
export function draw(ink: Ink, id: string, time: number, hand?: number, reduced = false) {
  const { line, dot } = ink;
  const i = Math.floor(time / 30),
    t = time - i * 30,
    u = t / 30,
    spin = reduced ? 0.45 : t * 0.16;
  function trace(n: number, fn: (v: number) => P, c = cyan) {
    let a = fn(0);
    for (let j = 1; j <= n; j++) {
      const b = fn(j / n);
      line(a, b, c);
      a = b;
    }
  }
  function ring([x, y, z]: P, r: number, c = blue) {
    trace(80, (v) => [x + r * cos(T * v), y + r * sin(T * v), z], c);
  }
  function mesh(fn: (x: number, y: number) => P, n = 16, m = 60) {
    for (let j = 0; j <= n; j++) {
      trace(m, (v) => fn(v, j / n), j % 4 ? blue : cyan);
      trace(m, (v) => fn(j / n, v), j % 4 ? blue : gold);
    }
  }
  function rot([x, y, z = 0]: P, a = spin, b = 0.42): P {
    const w = z * cos(a) - x * sin(a);
    return [x * cos(a) + z * sin(a), y * cos(b) - w * sin(b), w * cos(b) + y * sin(b)];
  }
  function path(pts: P[], end: number, len: number, c: number, f: (a: P) => P = (a) => a) {
    for (let j = max(1, end - len); j <= end; j++)
      line(f(pts[j - 1]), f(pts[j]), j < end - len * 0.38 ? blue : c);
    dot(f(pts[end]), c, 1);
  }
  if (id === 'kreis-zur-welle') {
    const a = t * 1.65;
    if (i === 0 || i === 5) {
      const frequencies = i === 0 ? [1] : spectrum(t, hand),
        n = frequencies.length,
        freq = i === 0 ? (hand ?? 1) : 1;
      let p: P = [-0.84, 0];
      const wave = (v: number) => {
        let y = 0;
        for (let j = 0; j < n; j++) y += (0.56 * sin(frequencies[j] * v)) / frequencies[j];
        return y;
      };
      line([-1.45, 0], [1.45, 0], blue);
      line([-0.84, -0.7], [-0.84, 0.7], blue);
      for (let j = 0; j < n; j++) {
        const k = frequencies[j],
          r = 0.56 / k,
          q: P = [p[0] + r * cos(k * a * freq), p[1] + r * sin(k * a * freq)];
        ring(p, r, j ? blue : cyan);
        if (i === 5 && j < 4 && !ink.compact) ink.label?.([p[0], p[1] + r + 0.07], String(k), gold);
        line(p, q, gold);
        p = q;
        dot(p, gold, 1);
      }
      line(p, [-0.17, p[1]], white);
      dot([-0.17, p[1]], white, 1);
      if (!i) {
        line(p, [p[0], 0], purple);
        dot([p[0], 0], purple, 1);
      }
      trace(440, (v) => [-0.17 + 1.6 * v, wave((a - v * T * 1.4) * freq)], gold);
    } else if (i === 1) {
      const angle = (PI / 2) * (1 - ramp(t, 4, 19));
      const helix = (v: number): P =>
        rot([(v - 0.5) * 2.65, 0.62 * sin(3 * T * v + a), 0.62 * cos(3 * T * v + a)], angle, 0);
      for (let j = 0; j <= 24; j += ink.compact || t > 13 ? 4 : 2)
        trace(
          36,
          (v) => rot([(j / 24 - 0.5) * 2.65, 0.62 * sin(T * v), 0.62 * cos(T * v)], angle, 0),
          blue,
        );
      trace(300, helix, gold);
      dot(helix(0.5), white, 1);
    } else if (i === 2) {
      const f = (v: number): P => [
        1.13 * sin(3 * v + (hand === undefined ? 0.8 * sin(t * 0.4) : (hand * PI) / 180)),
        0.87 * sin(2 * v),
      ];
      trace(380, (v) => f(T * v));
      trace(70, (v) => f(a + v - 1), gold);
      const p = f(a);
      line(p, [p[0], -0.99], blue);
      line(p, [-1.28, p[1]], blue);
      dot(p, gold, 1);
    } else if (i === 3) {
      const r = 0.3,
        d = hand ?? 0.24;
      const f = (v: number): P => [
        0.7 * cos(v) + d * cos((7 * v) / 3),
        0.7 * sin(v) - d * sin((7 * v) / 3),
      ];
      const center: P = [0.7 * cos(a), 0.7 * sin(a)];
      ring([0, 0], 1);
      ring(center, r, cyan);
      trace(600, (v) => f(v * min(a + 0.1, T * 3)), gold);
      line(center, f(a), cyan);
      dot(f(a), white, 1);
    } else if (i === 4) {
      const phase = hand === undefined ? PI * (0.5 - 0.5 * cos(t * 0.35)) : (hand * PI) / 180;
      for (let j = 0; j < 3; j++) {
        const h = 0.68 - j * 0.65;
        const f = (v: number): P => [
          2.7 * v - 1.35,
          h + 0.21 * ((j !== 1 ? sin(2 * T * v - a) : 0) + (j ? sin(2 * T * v - a + phase) : 0)),
        ];
        line([-1.35, h], [1.35, h], blue);
        trace(200, f, [cyan, purple, gold][j]);
        dot(f(0.5), white, 1);
      }
    } else {
      const m = hand ?? 2 + Math.floor(t / 6);
      const amp = (x: number, y: number) => sin(m * PI * x) * sin(PI * y) - sin(PI * x) * sin(m * PI * y);
      const f = (x: number, y: number): P =>
        rot([(x - 0.5) * 2, 0.17 * amp(x, y) * sin(4 * t), (y - 0.5) * 2], spin * 0.46, 0.74);
      mesh(f, 32, 48);
      for (let j = 1; j < 90; j++)
        for (let k = 1; k < 90; k++) {
          const x = j / 90,
            y = k / 90,
            b = amp(x, y);
          if (b * amp(x + 0.0112, y) <= 0 || b * amp(x, y + 0.0112) <= 0) dot(f(x, y), gold);
        }
    }
  } else if (id === 'vierte-dimension') {
    if (i <= 3) {
      const angle = hand === undefined ? t * 0.36 : (hand * PI) / 180;
      const project = (x: number, y: number, z: number, w: number): P => {
        const a = i === 3 ? angle : 0,
          k = 1 / (1.85 - 0.57 * (x * sin(a) + w * cos(a)));
        return rot([(x * cos(a) - w * sin(a)) * k, y * k, z * k], spin + 0.43, 0.39);
      };
      if (i === 1 && (t < 10 || t >= 20)) {
        const tetra = t < 10;
        const points: P[] = tetra
          ? [
              [1, 1, 1],
              [1, -1, -1],
              [-1, 1, -1],
              [-1, -1, 1],
            ]
          : [
              [1, 0, 0],
              [-1, 0, 0],
              [0, 1, 0],
              [0, -1, 0],
              [0, 0, 1],
              [0, 0, -1],
            ];
        const p = points.map(([x, y, z = 0]) => rot([x, y, z].map((v) => v * (tetra ? 0.58 : 1)) as P));
        p.forEach((v, j) => {
          dot(v, gold, 1);
          for (let k = 0; k < j; k++) if (tetra || j >> 1 !== k >> 1) line(v, p[k], k % 2 ? gold : cyan);
        });
      } else {
        const points = Array.from({ length: i < 2 ? 8 : 16 }, (_, j) => {
          const side = (bit: number) =>
            (j & bit ? 1 : -1) *
            (i === 0
              ? ramp(t, bit === 1 ? 0 : bit === 2 ? 6 : 15, bit === 1 ? 6 : bit === 2 ? 14 : 24)
              : 1);
          return project(
            side(1),
            side(2),
            side(4),
            i < 2 ? 0 : j < 8 ? -1 : i === 2 ? -1 + 2 * ramp(t, 1, 15) : 1,
          );
        });
        if (i >= 2) {
          ink.label?.(points[7], 'A', gold);
          ink.label?.(points[15], 'A′', purple);
        }
        points.forEach((p, j) => {
          dot(p, j < 8 ? gold : purple, 1);
          for (const b of [1, 2, 4, 8])
            if (j & b) line(p, points[j - b], b === 8 ? gold : j < 8 ? cyan : purple);
        });
      }
    } else if (i === 4) {
      const f = (v: number, w: number): P => {
        const r = 0.93 + w * cos(v / 2);
        return rot([r * cos(v), w * sin(v / 2), r * sin(v)], spin * 0.3, 0.62);
      };
      mesh((x, y) => f(x * T, (y - 0.5) * 0.64));
      const a = T * (ramp(t, 0, 14) + ramp(t, 16, 28));
      line(f(0, 0), f(0, 0.36), white);
      for (let j = 0; j < 20; j++) line(f(a - j * 0.038, 0.35), f(a - j * 0.038 - 0.02, 0.35), gold);
      ink.label?.(
        [0, -0.96],
        t < 14 ? '1. Umlauf' : t < 16 ? '1 Runde' : t < 28 ? '2. Umlauf' : '2 Runden',
        gold,
      );
      line(f(a, 0), f(a, 0.36), gold);
      dot(f(a, 0.36), gold, 1);
      dot(f(0, 0.36), white, 1);
    } else if (i === 5) {
      mesh(
        (v, w) => {
          const a = v * T,
            b = w * T,
            r = 0.19 * (2 - cos(a)),
            x = 0.46 * cos(a) * (1 + sin(a));
          return rot(
            [
              a < PI ? x + r * cos(a) * cos(b) : x - r * cos(b),
              0.84 * sin(a) + (a < PI ? r * sin(a) * cos(b) : 0),
              r * sin(b),
            ],
            spin,
            0.22,
          );
        },
        23,
        90,
      );
    } else if (i === 6) {
      const f = (a: number, b: number): P =>
        rot([(0.86 + 0.35 * cos(b)) * cos(a), 0.35 * sin(b), (0.86 + 0.35 * cos(b)) * sin(a)], spin, 0.68);
      mesh((x, y) => f(T * x, T * y), 12);
      trace(380, (v) => f(2 * T * v, 3 * T * v), gold);
      dot(f(2 * t, 3 * t), white, 1);
    } else {
      const k = 1 - ramp(t, 24, 29.8);
      for (let j = 0; j < 36; j++)
        for (const sign of [-1, 1]) {
          const p = (a: number, v: number) => rot([k * cos(a), k * v, k * sin(a)], spin, 0.25);
          line(
            p((T * j) / 36, -0.86),
            p((T * j) / 36 + sign * 2, 0.86),
            j === 0 ? white : sign === 1 ? gold : cyan,
          );
        }
      dot([0, 0], gold, 1);
    }
  } else if (id === 'ordnung-zu-chaos') {
    if (!i) {
      const f = (x: number) => 0.45 * cos(x * 2);
      const p: P = [-0.85 + sin(f(t)), 0.69 - cos(f(t))];
      line([-0.85, 0.69], p, gold);
      dot(p, gold, 1);
      line([-0.32, 0], [1.4, 0], blue);
      trace(250, (v) => [-0.32 + v * 1.72, f(t - v * 8)], cyan);
      dot([-0.32, f(t)], gold, 1);
    } else if (i === 1) {
      const ends = [pendulum(0)[1], pendulum(hand ?? 0.01)[1]];
      const end = Math.floor(t * 200);
      const dist = (k: number) => hypot2(ends[0][k], ends[1][k]);
      function hypot2(a: P, b: P) {
        return Math.hypot(a[0] - b[0], a[1] - b[1]);
      }
      line([-1.12, -0.97], [1.12, -0.97], blue);
      trace(150, (x) => [-1.12 + (2.24 * x * t) / 30, -0.97 + 0.19 * dist(Math.floor(x * end))], cyan);
      for (let k = 1; k <= end; k += 5)
        if (dist(k) > 0.1) {
          const x = -1.12 + (2.24 * k) / 6000;
          line([x, -0.97], [x, -0.76], gold);
          ink.label?.([x, -0.69], (k / 200).toFixed(2).replace('.', ',') + ' s', gold);
          break;
        }
      ink.label?.([0, 0.9], 'Abstand · ' + dist(end).toFixed(4).replace('.', ','), cyan);
      for (const d of [0, hand ?? 0.01]) {
        const [a, b] = pendulum(d),
          j = Math.floor(t * 200);
        line([0, 0.18], a[j], d ? cyan : gold);
        line(a[j], b[j], d ? cyan : gold);
        dot(a[j], white, 1);
        path(b, j, 480, d ? cyan : gold);
      }
    } else if (i < 5) {
      const pts = attractor(i),
        j = Math.floor(1600 + 8399 * u);
      path(pts, j, 4500, cyan, (p) => rot(p, spin * 0.48, 0.18));
      path(pts, j, 220, gold, (p) => rot(p, spin * 0.48, 0.18));
    } else if (i < 7) {
      const n = i === 6 ? 4 : t < 10 ? 2 : 3,
        pts = gravity(n),
        j = Math.floor((n === 2 ? t / 10 : n === 3 ? (t - 10) / 20 : u) * 3500);
      const center = (axis: 0 | 1) => pts.reduce((a, p) => a + p[j][axis] / n, 0);
      const x = center(0),
        y = center(1),
        scale = 1 / max(1, ...pts.map((p) => Math.hypot(p[j][0] - x, p[j][1] - y)));
      const f = ([a, b]: P): P => [(a - x) * scale, (b - y) * scale];
      pts.forEach((p, k) => {
        if (n === 4) for (let l = 0; l < k; l++) line(f(p[j]), f(pts[l][j]), blue);
        if (n === 4) ring(f(p[j]), 0.028 + 0.014 * k, [gold, cyan, purple, white][k]);
        path(p, j, 320, [gold, cyan, purple, white][k], f);
      });
    } else {
      const r = hand ?? 2.5 + 1.5 * u,
        x = ((r - 2.5) * 2.6) / 1.5 - 1.3;
      for (const p of cloud(7)) dot(p, abs(p[0] - x) < 0.008 ? gold : cyan);
      line([x, -1], [x, 1], gold);
    }
  } else if (id === 'unendlichkeit') {
    if (i < 2) {
      const depth = hand ?? (i ? 10 : 1 + 9 * u),
        zoom = i ? (t / 7) % 1 : 0,
        q = 0.65,
        a = 0.51,
        k = q ** -zoom;
      function tree(x: number, y: number, b: number, l: number, d: number) {
        const h = l * min(1, depth + 1 - d),
          p: P = [x + h * sin(b), y + h * cos(b)];
        line([x, y], p, d < 3 ? gold : d % 2 ? cyan : blue);
        if (d < depth)
          for (const s of [-1, 1]) tree(p[0], p[1], b + s * (a + 0.045 * sin(t)), l * q, d + 1);
      }
      tree(
        -0.68 * k * sin(a * zoom) * zoom,
        -0.93 - 0.68 * k * cos(a * zoom) * zoom,
        a * zoom,
        0.68 * k,
        0,
      );
    } else if (i === 2 || i === 6) {
      const pts = cloud(i),
        n = i === 2 ? Math.floor(260 + 11740 * u) : pts.length;
      if (i === 2) {
        // Die erste Farnabbildung erzeugt den Stiel. Die zweite erzeugt seine Fortsetzungen.
        let x = 0,
          y = 0;
        for (let j = 0; j < 20; j++) {
          const a: P = [(x - 0.2) * 0.2, y * 0.2 - 1];
          [x, y] = [0.85 * x + 0.04 * y, -0.04 * x + 0.85 * y + 1.6];
          line(a, [(x - 0.2) * 0.2, y * 0.2 - 1], gold);
        }
      } else {
        const k = 1 + 3 * (1 - ramp(t, 0, 25));
        for (let j = 0; j < pts.length; j += 36) {
          const f = (p: P) => rot([k * p[0], k * p[1], k * p[2]!], spin * 0.55, 0.2);
          for (let l = 1; l < 6; l++) line(f(pts[j]), f(pts[j + l * 6]), blue);
        }
      }
      for (let j = 0; j < n; j++) {
        const p = pts[j],
          k = 1 + 3 * (1 - ramp(t, 0, 25));
        dot(i === 2 ? p : rot([k * p[0], k * p[1], k * p[2]!], spin * 0.55, 0.2), j % 7 ? cyan : gold);
      }
    } else if (i === 3) {
      const { q, depth } = intervals(t, hand);
      ink.label?.(
        [0, 1.04],
        'Stufe ' +
          depth +
          ' · ' +
          2 ** depth +
          ' × ' +
          (q === 1 / 3 ? '1/' + 3 ** depth : (q ** depth).toFixed(4).replace('.', ',')),
        gold,
      );
      function row(x: number, y: number, l: number, d: number) {
        line([x, y], [x + l, y], d === depth ? gold : d < depth ? cyan : blue);
        if (d < depth) {
          row(x, y - 0.25, l * q, d + 1);
          row(x + l * (1 - q), y - 0.25, l * q, d + 1);
        }
      }
      row(-1.32, 0.875, 2.64, 0);
      if (depth <= 3) {
        const y = 0.875 - depth * 0.25;
        line([-1.32, y], [-1, -0.38], blue);
        line([-1.32 + 2.64 * q ** depth, y], [1, -0.38], blue);
        line([-1, -0.38], [-1 + 2 * q, -0.38], gold);
        line([1 - 2 * q, -0.38], [1, -0.38], gold);
        for (const x of [-1, -1 + 2 * q, 1 - 2 * q, 1]) line([x, -0.32], [x, -0.44], white);
        ink.label?.([0, -0.67], 'Lupe · nächster Schritt', white);
      }
    } else if (i === 4) {
      const s = 1.55 * Math.exp(-t * 0.145);
      mesh(
        (v, w) => {
          const a = -0.74364 + s * (2 * v - 1),
            b = 0.13183 + s * (2 * w - 1);
          let x = 0,
            y = 0,
            j = 0;
          while (x * x + y * y < 4 && j < 65) {
            const h = x * x - y * y + a;
            y = 2 * x * y + b;
            x = h;
            j++;
          }
          return rot([(v - 0.5) * 2.24, j / 92 - 0.32, (w - 0.5) * 1.8], 0.32 + spin * 0.1, 0.74);
        },
        56,
        68,
      );
    } else {
      const pts = Array.from({ length: 18 }, (_, j): P => [
        1.25 * sin(8 * j + t * 0.14),
        0.84 * cos(5 * j + t * 0.17),
      ]);
      for (const [x, y] of pts) {
        let poly: P[] = [
          [-1.36, -0.95],
          [1.36, -0.95],
          [1.36, 0.95],
          [-1.36, 0.95],
        ];
        for (const [a, b] of pts) {
          const f = ([v, w]: P) => (v - x) ** 2 + (w - y) ** 2 - (v - a) ** 2 - (w - b) ** 2;
          const next: P[] = [];
          poly.forEach((p, j) => {
            const q = poly[(j + 1) % poly.length],
              r = f(p),
              s = f(q);
            if (r <= 0) next.push(p);
            if (r <= 0 !== s <= 0)
              next.push([p[0] + ((q[0] - p[0]) * r) / (r - s), p[1] + ((q[1] - p[1]) * r) / (r - s)]);
          });
          poly = next;
        }
        poly.forEach((p, j) => line(p, poly[(j + 1) % poly.length], cyan));
        dot([x, y], gold, 1);
      }
    }
  } else if (id === 'bewegung') {
    const X = (x: number) => 2.4 * x - 1.2,
      Y = (y: number) => 1.54 * y - 0.8;
    function axes(h: number, base: number) {
      const n = ink.compact || i === 6 ? 4 : 8;
      for (let k = 0; k <= n; k++) {
        line([X(k / n), base], [X(k / n), base + h], blue);
        line([-1.2, base + (h * k) / n], [1.2, base + (h * k) / n], blue);
      }
    }
    const v = i === 6 && hand !== undefined ? hand : 0.5 - 0.5 * cos(t * 0.45);
    const label = ink.label;
    const unit = i < 2 || i === 6 || i === 7 ? 1 : 3;
    label?.([X(0), -0.946], '0');
    label?.([X(0.92), -0.946], unit + ' s');
    if (i !== 6) {
      label?.([X(0.5), -0.946], unit === 1 ? '0,5' : '1,5');
      label?.([-1.21, 0.84], i === 7 ? '2 m/s' : (i === 3 ? 8 : i < 2 ? 1 : 9) + ' m', cyan);
      if (i >= 2 && i <= 5) label?.([-1.32, Y(4 / (i === 3 ? 8 : 9))], '4');
      if (i >= 4 && i <= 5) label?.([X(1 / 3), -0.94], '1', gold);
    }
    if (i === 6) {
      for (let j = 0; j < 3; j++) {
        const h = 0.38,
          b = 0.46 - 0.61 * j;
        axes(h, b);
        label?.([-1.04, b + h + 0.069], ['s · m', 'v · m/s', 'a · m/s²'][j], [cyan, gold, purple][j]);
        label?.([-1.306, b + h * (j === 2 ? 0.76 : 1)], j === 0 ? '1' : '2');
        line([X(v), b], [X(v), b + h], white);
        if (j < 2) line([X(v), b], [X(v), b - 0.23], white);
        const f = (x: number): P => [X(x), b + h * [x * x, x, 0.76][j]];
        trace(120, f, [cyan, gold, purple][j]);
        dot(f(v), white, 1);
      }
    } else {
      axes(1.54, -0.8);
      const f = (x: number) =>
        !i
          ? max(0, (x - 0.28) * 1.2)
          : i === 1
            ? x * (hand ?? 0.65)
            : i === 3
              ? 2 ** (3 * x) / 8
              : i === 7
                ? x
                : x * x;
      const p = (x: number): P => [X(x), Y(f(x))];
      trace(180, (x) => p(!i ? x * u : x), cyan);
      if (!i) {
        line([-1.2, 0.96], [1.2, 0.96], blue);
        dot([X(f(u)), 0.96], gold, 1);
        dot(p(u), gold, 1);
      } else if (i < 4) {
        const n = i === 3 ? 3 : i === 2 ? 3 : 4;
        for (let j = 0; j < n; j++) {
          const a = p(j / n),
            b = p((j + 1) / n),
            c: P = [b[0], a[1]];
          line(a, c, gold);
          line(c, b, gold);
        }
        dot(p(v), white, 1);
      } else if (i === 7) {
        const n = hand ?? 2 + Math.floor(60 * u * u);
        for (let j = 0; j < n; j++) {
          const a = p(j / n),
            b: P = [X((j + 1) / n), a[1]];
          line([a[0], Y(0)], a, gold);
          line(a, b, gold);
          line(b, [b[0], Y(0)], gold);
          for (let l = 1; l < (ink.compact ? 2 : 5); l++)
            line([a[0] + (2.4 * l) / (5 * n), Y(0)], [a[0] + (2.4 * l) / (5 * n), a[1]], blue);
        }
      } else {
        const a = 1 / 3,
          b = a + (hand ?? (i === 4 ? 1 + 0.94 * sin(t * 0.3) : 2 * (1 - ramp(t, 1, 24)))) / 3;
        const g = (x: number): P => [X(x), Y(a * a + (a + b) * (x - a))];
        for (let j = 0; j < 20; j++) {
          const tangent = (x: number): P => [X(x), Y(a * a + 2 * a * (x - a))];
          line(tangent(0.18 + j * 0.04), tangent(0.2 + j * 0.04), white);
        }
        if (b - a > 0.16) {
          label?.([X((a + b) / 2), Y(a * a) - 0.087], 'Δt', purple);
          label?.([X(b) + 0.113, Y((a * a + b * b) / 2)], 'Δs', purple);
        }
        line(p(a), [X(b), Y(a * a)], purple);
        line([X(b), Y(a * a)], p(b), purple);
        line(g(0.18), g(1), gold);
        dot(p(a), gold, 1);
        dot(p(b), white, 1);
      }
    }
  } else if (!third(ink, id, time, hand, reduced, draw)) series(ink, id, time, hand, reduced);
}
