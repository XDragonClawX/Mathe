// Feste Schritte und vorberechnete Bahnen: Rückwärtsspulen reproduziert denselben Zustand.
export type Point = [number, number, number?];
type Field = (x: number[]) => number[];
function integrate(start: number[], dt: number, n: number, f: Field) {
  let x = start;
  const path = [x];
  const add = (v: number[], h: number) => x.map((a, i) => a + h * v[i]);
  for (let i = 0; i < n; i++) {
    const a = f(x),
      b = f(add(a, dt / 2)),
      c = f(add(b, dt / 2)),
      d = f(add(c, dt));
    x = x.map((v, j) => v + (dt * (a[j] + 2 * b[j] + 2 * c[j] + d[j])) / 6);
    path.push(x);
  }
  return path;
}
const cache = new Map<string, Point[][]>();
function memo(key: string, make: () => Point[][]) {
  if (!cache.has(key)) {
    if (cache.size >= 12) cache.delete(cache.keys().next().value!);
    cache.set(key, make());
  }
  return cache.get(key)!;
}
export function pendulum(diff: number) {
  return memo('p' + diff, () => {
    const { sin, cos, PI } = Math;
    const path = integrate([((120 + diff) * PI) / 180, -PI / 2, 0, 0], 0.005, 6000, ([a, b, u, v]) => {
      const d = a - b,
        k = 3 - cos(2 * d),
        g = 9.81;
      return [
        u,
        v,
        (-3 * g * sin(a) - g * sin(a - 2 * b) - 2 * sin(d) * (v * v + u * u * cos(d))) / k,
        (2 * sin(d) * (2 * u * u + 2 * g * cos(a) + v * v * cos(d))) / k,
      ];
    });
    const top = path.map(([a]): Point => [0.5 * sin(a), 0.18 - 0.5 * cos(a)]);
    return [top, path.map(([, b], i) => [top[i][0] + 0.5 * sin(b), top[i][1] - 0.5 * cos(b)])];
  });
}
export function attractor(i: number) {
  return memo('a' + i, () => {
    const fields: Field[] = [
      ([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - (8 * z) / 3],
      ([x, y, z]) => [-y - z, x + 0.2 * y, 0.2 + z * (x - 5.7)],
      ([x, y, z]) => [
        (z - 0.7) * x - 3.5 * y,
        3.5 * x + (z - 0.7) * y,
        0.6 + 0.95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x ** 3,
      ],
    ];
    const path = integrate([0.1, 0, 0], i === 2 ? 0.007 : 0.02, 14000, fields[i - 2]).slice(4000);
    const scale = [24, 12, 1.52][i - 2];
    return [
      path.map(([x, y, z]) =>
        i === 2
          ? [x / scale, (z - 25) / scale, y / scale]
          : i === 3
            ? [x / scale, y / scale, (z - 9) / scale]
            : [x / scale, (z - 0.6) / scale, y / scale],
      ),
    ];
  })[0];
}
export function gravity(n: number) {
  return memo('g' + n, () => {
    const initial = Array.from({ length: n }, (_, i) => {
      const a = (i * 2 * Math.PI) / n,
        r = n === 3 && i === 2 ? 0.46 : 0.7,
        s = n === 2 ? Math.sqrt(0.25 / r) : 0.72 + 0.05 * i;
      return [r * Math.cos(a), r * Math.sin(a), -s * Math.sin(a), s * Math.cos(a)];
    }).flat();
    const path = integrate(initial, 0.004, 3500, (state) => {
      const out = [];
      for (let i = 0; i < state.length; i += 4) {
        let ax = 0,
          ay = 0;
        for (let j = 0; j < state.length; j += 4) {
          if (i === j) continue;
          const x = state[j] - state[i],
            y = state[j + 1] - state[i + 1],
            f = (x * x + y * y + (n === 2 ? 0 : 0.012)) ** -1.5;
          ax += x * f;
          ay += y * f;
        }
        out.push(state[i + 2], state[i + 3], ax, ay);
      }
      return out;
    });
    return Array.from({ length: n }, (_, i) => path.map((v) => [v[4 * i], v[4 * i + 1]]));
  });
}
export function cloud(i: number) {
  return memo('c' + i, () => {
    let seed = 1234,
      x = 0,
      y = 0;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const pts: Point[] = [];
    if (i === 2)
      for (let k = 0; k < 12000; k++) {
        const r = rand();
        [x, y] =
          r < 0.01
            ? [0, 0.16 * y]
            : r < 0.86
              ? [0.85 * x + 0.04 * y, -0.04 * x + 0.85 * y + 1.6]
              : r < 0.93
                ? [0.2 * x - 0.26 * y, 0.23 * x + 0.22 * y + 1.6]
                : [-0.15 * x + 0.28 * y, 0.26 * x + 0.24 * y + 0.44];
        pts.push([(x - 0.2) * 0.2, y * 0.2 - 1]);
      }
    else if (i === 6) {
      function cluster(x: number, y: number, z: number, r: number, d: number) {
        if (!d) {
          pts.push([x, y, z]);
          return;
        }
        for (let k = 0; k < 6; k++)
          cluster(x + r * (rand() - 0.5), y + r * (rand() - 0.5), z + r * (rand() - 0.5), r * 0.42, d - 1);
      }
      cluster(0, 0, 0, 1.55, 5);
    } else
      for (let j = 0; j < 490; j++) {
        const r = 2.5 + (j * 1.5) / 489;
        x = 0.31;
        for (let k = 0; k < 170; k++) {
          x = r * x * (1 - x);
          if (k >= 130) pts.push([(j / 489) * 2.6 - 1.3, x * 1.8 - 0.9]);
        }
      }
    return [pts];
  })[0];
}
