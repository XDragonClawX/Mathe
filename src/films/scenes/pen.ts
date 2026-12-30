import type { Ink } from './drawing';
import type { Point as P } from './dynamics';
const { sin, cos, sqrt, exp, abs, PI, min, max, hypot } = Math,
  T = 2 * PI;
const gold = 0xffce70,
  cyan = 0x5de6dc,
  blue = 0x497b9b,
  violet = 0xbe9aff,
  white = 0xfff6de;
const rnd = (n: number) => {
  const a = sin(n * 78.233 + 21.4) * 43758.5453;
  return a - Math.floor(a);
};
const mix = (a: number, b: number, q: number) => a + (b - a) * q;
const between = (a: P, b: P, q: number): P => [
  mix(a[0], b[0], q),
  mix(a[1], b[1], q),
  mix(a[2] ?? 0, b[2] ?? 0, q),
];
const origin: P = [0, 0, 0];
const shift = ([x, y, z = 0]: P, [a, b, c = 0]: P): P => [x + a, y + b, z + c];
const polar = (a: number, r: number): P => [r * cos(a), r * sin(a)];
function rotate([x, y, z = 0]: P, a: number, b: number): P {
  const w = z * cos(a) - x * sin(a);
  return [x * cos(a) + z * sin(a), y * cos(b) - w * sin(b), w * cos(b) + y * sin(b)];
}
export { gold, cyan, blue, violet, white, rnd, mix, between, origin, shift, polar, rotate };
export function pen(ink: Ink, spin: number) {
  const { line, dot } = ink;
  const turn = (p: P, a = spin, b = 0.28) => rotate(p, a, b);
  function curve(f: (s: number) => P, c = cyan, n = 72) {
    let p = f(0);
    for (let j = 1; j <= n; j++) {
      const q = f(j / n);
      line(p, q, c);
      p = q;
    }
  }
  function grid(f: (x: number, y: number) => P, n = 16, m = 14, c = cyan, d = blue, res = 36) {
    for (let j = 0; j <= n; j++) curve((s) => f(s, j / n), j % 4 ? d : c, res);
    for (let j = 0; j <= m; j++) curve((s) => f(j / m, s), j % 4 ? d : c, res);
  }
  function sphere(p: P, r: number, c = cyan, n = 10, a = spin, b = 0.23, scale: P = [1, 1, 1]) {
    const point = (s: number, l: number): P =>
      shift(
        p,
        turn(
          [
            r * scale[0] * cos(T * s) * sin(PI * l),
            r * scale[1] * cos(PI * l),
            r * (scale[2] ?? 1) * sin(T * s) * sin(PI * l),
          ],
          a,
          b,
        ),
      );
    for (let j = 1; j < n; j++) curve((q) => point(q, j / n), c, 48);
    for (let j = 0; j < n * 2; j++) curve((q) => point(j / (2 * n), q), c, 22);
  }
  function ring(p: P, r: number, c = cyan) {
    curve((s) => shift(p, polar(s * T, r)), c);
  }
  function arrow(a: P, b: P, c = gold) {
    line(a, b, c);
    const [x, y] = [b[0] - a[0], b[1] - a[1]],
      l = min(0.24, 0.065 / (hypot(x, y) + 0.0001));
    for (const h of [-0.5, 0.5]) line(b, [b[0] - l * (x + h * y), b[1] - l * (y - h * x), b[2]], c);
  }
  function axes() {
    for (let j = 0; j <= 8; j++) {
      line([-1.28 + j * 0.32, -0.8], [-1.28 + j * 0.32, 0.8], blue);
      line([-1.28, -0.8 + j * 0.2], [1.28, -0.8 + j * 0.2], blue);
    }
    arrow([-1.28, -0.8], [1.4, -0.8], white);
    arrow([-1.28, -0.8], [-1.28, 0.94], white);
  }
  function sheet(height: (x: number, z: number, r: number) => number, a = 0.18, b = 0.66, n = 26) {
    grid(
      (s, l) => {
        const x = (s - 0.5) * 2.34,
          z = (l - 0.5) * 2.22;
        return turn([x, height(x, z, hypot(x, z)), z], a, b);
      },
      n,
      n,
      cyan,
      blue,
      48,
    );
  }
  return { turn, curve, grid, sphere, ring, arrow, axes, sheet };
}
