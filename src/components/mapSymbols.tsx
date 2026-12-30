import type { CSSProperties, ReactNode } from 'react';
import type { PatternId } from '../patterns/schema';

/** Eigene Zeichen der Modelle. Feld: -24 bis 24, Linien erben die Farbe. */

export const tau = Math.PI * 2;
export function polar(fn: (t: number) => [number, number], count = 160) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const [x, y] = fn(i / count * tau);
    return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }).join('');
}
export const spiral = polar(t => [Math.cos(t * 2.7) * (1 + t * 3), Math.sin(t * 2.7) * (1 + t * 3)]);

type Point = [x: number, y: number, r?: number];
const dots = (points: Point[], r = 1.6) => points.map(([x, y, own], i) =>
  <circle key={i} cx={+x.toFixed(2)} cy={+y.toFixed(2)} r={own ?? r} fill="currentColor" stroke="none"/>);
const on = (radius: number, degrees: number): [number, number] =>
  [radius * Math.cos(degrees * tau / 360), radius * Math.sin(degrees * tau / 360)];
const ray = (from: number, to: number, degrees: number) => `M${on(from, degrees).map(v => v.toFixed(2)).join(' ')}L${on(to, degrees).map(v => v.toFixed(2)).join(' ')}`;
/** Spiralgalaxie mit zwei offenen Armen */
const arm = polar(t => [(3 + 2.9 * t) * Math.cos(t * 0.85), (3 + 2.9 * t) * Math.sin(t * 0.85)], 60);
const arms = <><path d={arm}/><path d={arm} transform="rotate(180)"/><circle r="3.6" fill="currentColor"/></>;
/** Kurve über x von -18 bis 19 */
const graph = (y: (u: number) => number) => polar(t => [-18 + 37 * t / tau, y(t / tau)], 60);
const soft = { fill: 'currentColor', fillOpacity: 0.28 };
const faint: CSSProperties = { opacity: 0.5 };

const planck = (heat: number, height: number) => graph(u => {
  const x = u * 11 / heat + 0.01;
  return 16 - height * x ** 3 / (Math.exp(x) - 1) / 1.42;
});
/** Ringbogen, der hinter dem Planeten verschwindet */
const ring = (a: number) => {
  const gap = Math.acos(7.5 / a);
  return polar(t => {
    const s = -gap + t / tau * (Math.PI + 2 * gap);
    return [a * Math.cos(s), a * 0.28 * Math.sin(s)];
  }, 60);
};
const inspiral = polar(t => [(9.5 + t * 1.75) * Math.cos(t * 0.75), (9.5 + t * 1.75) * Math.sin(t * 0.75)], 60);

type Vector = [number, number, number];
/** Ein Stück Bahn eines Attraktors, mit kleinen Schritten gerechnet */
const orbit = (flow: (p: Vector) => Vector, start: Vector, dt: number, skip: number, steps: number, view: (p: Vector) => [number, number]) => {
  let p = start;
  let d = '';
  for (let i = 0; i < skip + steps; i++) {
    const v = flow(p);
    const m = flow([p[0] + v[0] * dt / 2, p[1] + v[1] * dt / 2, p[2] + v[2] * dt / 2]);
    p = [p[0] + m[0] * dt, p[1] + m[1] * dt, p[2] + m[2] * dt];
    if (i < skip || i % 4) continue;
    d += (d ? 'L' : 'M') + view(p).map(n => n.toFixed(1)).join(' ');
  }
  return d;
};
/** Kreisbogen um (x, y); 0 Grad zeigt nach rechts */
const arc = (x: number, y: number, radius: number, from: number, to: number) => {
  const [a, b] = on(radius, from), [u, v] = on(radius, to);
  return `M${(x + a).toFixed(2)} ${(y + b).toFixed(2)}A${radius} ${radius} 0 0 1 ${(x + u).toFixed(2)} ${(y + v).toFixed(2)}`;
};
const polygon = (sides: number, radius: number, turn: number) =>
  'M' + Array.from({ length: sides }, (_, i) => on(radius, turn + i * 360 / sides).map(v => v.toFixed(2)).join(' ')).join('L') + 'Z';
/** Schatten des vierdimensionalen Würfels: 16 Ecken, 32 Kanten */
const tesseract = (() => {
  const corner = (n: number) => [0, 1, 2, 3].reduce(([x, y], k) => {
    const [u, v] = on(n >> k & 1 ? 7.7 : -7.7, 22.5 + k * 45);
    return [x + u, y + v];
  }, [0, 0]).map(v => v.toFixed(2)).join(' ');
  return Array.from({ length: 16 }, (_, n) => [0, 1, 2, 3].filter(k => !(n >> k & 1)).map(k => `M${corner(n)}L${corner(n | 1 << k)}`).join('')).join('');
})();
const mobius = (v: number, t: number) => {
  const s = 14.5 + v * Math.cos(t / 2 + 0.8);
  return [s * Math.cos(t), s * Math.sin(t) * 0.7 - v * Math.sin(t / 2 + 0.8) * 0.9] as [number, number];
};
const axes = <path d="M-21 0H21M0 -21V21" style={faint}/>;
const corner = <path d="M-19 -20V17H21" style={faint}/>;

export const MAP_SYMBOLS: Partial<Record<PatternId, ReactNode>> = {
  // Natur und Biologie
  barnsley: <>
    <path d="M-4 21Q-3 -4 7 -21"/>
    {Array.from({ length: 8 }, (_, i) => {
      const u = i / 8, y = 13 - i * 4.1, x = -3.4 + u * u * 9, l = 14 * (1 - u) + 2;
      return <path key={i} d={`M${x} ${y}q${-l * 0.6} ${-l * 0.05} ${-l} ${-l * 0.55}M${x} ${y}q${l * 0.65} ${l * 0.1} ${l} ${-l * 0.3}`}/>;
    })}
  </>,
  protein: <>
    <path d="M-19 11L-13 -2L-5 8L1 -5L-9 -14L4 -19L14 -11L8 2L18 8L8 17L-4 18"/>
    {dots([[-19, 11], [-13, -2], [-5, 8], [1, -5], [-9, -14], [4, -19], [14, -11], [8, 2], [18, 8], [8, 17], [-4, 18]], 2.4)}
  </>,
  mitosis: <>
    <path d="M0 -6C5 -15 21 -14 21 0C21 14 5 15 0 6C-5 15 -21 14 -21 0C-21 -14 -5 -15 0 -6Z"/>
    <path d="M-7 -6L-13 -2.5L-7 -1M-7 6L-13 2.5L-7 1M7 -6L13 -2.5L7 -1M7 6L13 2.5L7 1" strokeWidth="2"/>
  </>,
  axon: <>
    <path d="M-21 9H-10C-5 9 -5 -18 -1 -18C3 -18 3 16 7 16C10 16 11 9 14 9H21" strokeWidth="1.8"/>
    <path d="M-21 1H21" strokeDasharray="2 3.5" style={faint}/>
  </>,

  // Himmelsmechanik
  kepler: <>
    <path d="M12.8 0L12.2 -10.7A19 14 0 0 1 12.2 10.7ZM12.8 0L-18.6 -3A19 14 0 0 0 -18.6 3Z" {...soft} stroke="none"/>
    <ellipse rx="19" ry="14"/>{dots([[12.8, 0, 3.4], [-10, -11.9, 2.4]])}
  </>,
  threebody: <>
    <path d={polar(t => [20 * Math.cos(t), 10 * Math.sin(2 * t)])}/>
    {dots([[20, 0], [-10, 8.66], [-10, -8.66]], 3.4)}
  </>,
  nbody: <>
    {[[6, 20, 2.4], [9, 150, 1.8], [11, 260, 2.8], [14, 70, 2], [16, 190, 2.4], [18, 320, 1.8], [20, 120, 1.6], [20, 235, 2]].map(([r, a, s], i) => {
      const [x, y] = on(r, a), [u, v] = on(r, a - 65);
      return <g key={i}><path d={`M${u.toFixed(2)} ${v.toFixed(2)}A${r} ${r} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`} style={faint}/>{dots([[x, y, s]])}</g>;
    })}
  </>,
  lagrange: <>
    <circle r="17" strokeDasharray="2 3" style={faint}/>
    <path d="M0 0L8.5 -14.7L17 0L8.5 14.7Z" style={faint}/>
    <path d="M8.5 -18.2v7M5 -14.7h7M8.5 11.2v7M5 14.7h7M-17 -3.5v7M-20.5 0h7" strokeWidth="1.7"/>
    {dots([[0, 0, 4.5], [17, 0, 2.8]])}
  </>,
  resonance: <>
    <path d={polar(t => [(14.5 + 5 * Math.cos(3 * t)) * Math.cos(t), (14.5 + 5 * Math.cos(3 * t)) * Math.sin(t)])}/>
    <circle r="6.5" style={faint}/>{dots([[0, 0, 2.4], [6.5, 0, 2], [19.5, 0, 2.6]])}
  </>,
  precession: <>
    {[0, 55, 110].map((a, i) => <ellipse key={a} cx="9" rx="12" ry="7.6" transform={`rotate(${a - 145})`} opacity={0.4 + i * 0.3}/>)}
    {dots([[0, 0, 3]])}
  </>,
  hohmann: <>
    <circle r="8" style={faint}/><circle r="19" style={faint}/>
    <path d="M8 0A13.5 12.3 0 0 0 -19 0" strokeWidth="2.2"/>{dots([[0, 0, 3], [8, 0, 2.2], [-19, 0, 2.6]])}
  </>,
  roche: <>
    <circle cx="-11" r="9" {...soft}/>
    <path d="M-2 -18.5A20.5 20.5 0 0 1 -2 18.5" strokeDasharray="2 3" style={faint}/>
    {dots([[12, -1, 3.6], [15.5, 5, 2.4], [14, -7.5, 2.2], [18.5, -2, 1.8], [11.5, -13.5, 1.6], [11.5, 11.5, 1.8], [7, -18, 1.2], [6.5, 17, 1.3]])}
  </>,

  // Planetensysteme
  saturnrings: <g transform="rotate(-20)">
    <circle r="8.5" {...soft}/><path d={ring(13)}/><path d={ring(18)}/><path d={ring(21.5)}/>
  </g>,
  retrograde: <>
    <path d="M-21 11C-4 9 11 2 9 -7C7 -15 -8 -13 -7 -4C-6 4 9 3 20 -5"/>
    {dots([[-13, 9.6], [2, 4.4], [9, -7], [-7, -4], [20, -5, 3]], 2)}{dots([[-16, -13], [16, 14], [-3, 17], [17, -17]], 1)}
  </>,
  eclipse: <>
    <path d="M7.5 -14A15 15 0 1 0 14 7.4A15 15 0 0 1 7.5 -14Z" fill="currentColor"/>
    <circle cx="8" cy="-3" r="13" style={faint}/>
  </>,
  analemma: <>
    <path d={polar(t => [Math.sin(2 * t) * (7 - 3 * Math.cos(t)), -20 * Math.cos(t)])}/>
    {dots([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => {
      const t = (i + 0.5) / 10 * tau;
      return [Math.sin(2 * t) * (7 - 3 * Math.cos(t)), -20 * Math.cos(t)];
    }), 2)}
  </>,
  lightcurve: <>
    <path d="M-20 -15H-10L-6 -2H6L10 -15H20"/>
    <path d="M-18 18V13M-12 18V4M-6 18V14M0 18V9M6 18V15M12 18V12M18 18V16" strokeWidth="2.2" style={{ opacity: 0.65 }}/>
  </>,

  // Sterne
  pulsar: <g transform="rotate(28)">
    <path d="M0 0L6 -21H-6ZM0 0L6 21H-6Z" {...soft}/>
    <path d="M0 0C-22 -17 -22 17 0 0C22 17 22 -17 0 0" style={{ opacity: 0.7 }}/>{dots([[0, 0, 4.2]])}
  </g>,
  supernova: <>
    <path d={polar(t => [(18.5 + 1.8 * Math.cos(11 * t)) * Math.cos(t), (18.5 + 1.8 * Math.cos(11 * t)) * Math.sin(t)])}/>
    <path d={Array.from({ length: 11 }, (_, i) => ray(6, i % 2 ? 11 : 14, i * 360 / 11)).join('')} style={{ opacity: 0.7 }}/>{dots([[0, 0, 2.8]])}
  </>,
  pulsation: <>
    <circle r="7" {...soft}/><circle r="12.5" strokeDasharray="2.4 2.4"/>
    <path d="M0 -15.5V-22M-3 -19L0 -22L3 -19M0 15.5V22M-3 19L0 22L3 19M-15.5 0H-22M-19 -3L-22 0L-19 3M15.5 0H22M19 -3L22 0L19 3"/>
  </>,
  planck: <>
    <path d="M-18 -20V16H20" style={faint}/><path d={planck(1, 32)}/><path d={planck(1.5, 20)}/><path d={planck(2.2, 10)}/>
  </>,
  hrd: <>
    <path d="M-20 -20V19H21" style={faint}/>
    {dots([[-15, -16, 2.4], [-11, -11, 2.2], [-7, -7, 2], [-3, -3, 1.8], [2, 1, 1.7], [6, 5, 1.5], [10, 9, 1.4], [15, 13, 1.3],
      [8, -11, 3], [14, -14, 3.6], [15, -5, 2.4], [-12, 11, 1.2], [-8, 14, 1.2], [-14, 7, 1.2]])}
  </>,
  gaussian: <>
    <path d={graph(u => 14 - 32 * Math.exp(-(((u - 0.5) * 6.2) ** 2)))} strokeWidth="1.6"/>
    <path d="M-4.6 -2H5.6" strokeDasharray="2 2"/><path d="M-20 19H21M.5 14V21" style={faint}/>
  </>,
  montecarlo: <>
    <circle r="16" strokeDasharray="1.5 3" style={faint}/>
    <path d="M0 2L7 7L-3 11L-9 3L-1 -3L-10 -9L-1 -12L7 -4L11 -10L21 -20M15.5 -20H21V-14.5"/>{dots([[0, 2, 2.6]])}
  </>,

  // Galaxien
  galaxy: arms,
  galaxymerge: <>
    {[[-9, 6, 0.55, 0], [10, -8, 0.42, 70]].map(([x, y, s, a]) => <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`} strokeWidth={1.25 / s}>{arms}</g>)}
    <path d="M-19 0C-21 -12 -12 -19 -4 -21M19 -4C21 8 14 17 5 21" style={{ opacity: 0.65 }}/>
  </>,
  darkmatter: <>
    {[10, 15, 20].map((r, i) => <circle key={r} r={r} strokeDasharray="0.5 3.4" strokeWidth={3 - i * 0.6} opacity={0.85 - i * 0.2}/>)}
    <ellipse rx="6.5" ry="2.6" transform="rotate(-25)" {...soft} fillOpacity={1}/>
  </>,
  plummer: dots(Array.from({ length: 46 }, (_, i): Point => {
    const m = (i + 0.6) / 50, r = Math.min(21, 6.2 / Math.sqrt(m ** (-2 / 3) - 1));
    return [r * Math.cos(i * 2.4), r * Math.sin(i * 2.4), 1.7 - r * 0.035];
  })),
  voronoi: <>
    <path d="M-8 -7L4 -11L12 -1L5 9L-7 7ZM-8 -7L-19 -13M4 -11L8 -21M12 -1L22 -3M5 9L10 20M-7 7L-14 18"/>
    {dots([[1, -1], [-5, -17], [16, -13], [17, 9], [-2, 17], [-17, 2]], 1.8)}
  </>,

  // Relativität
  geodesics: <>
    <path d="M-21 -17Q4 -17 21 -9M-21 -9Q6 -9 19 9M-21 19Q4 19 21 13"/><circle cy="5" r="5.5" fill="currentColor"/>
  </>,
  kerr: <>
    <circle r="5.5" fill="currentColor"/><ellipse rx="11" ry="8.5" strokeDasharray="2 2"/>
    {[0, 120, 240].map(a => <path key={a} transform={`rotate(${a})`} d="M21 -4C19 -13 10 -18 1 -16M5 -19.5L1 -16L5.5 -12.8"/>)}
  </>,
  accretion: <>
    <circle r="7" fill="currentColor"/>
    <path d="M-13 1C-15 -19 15 -19 13 1"/>
    <path d="M-10.5 -2.6C-18 -1.5 -22 0 -22 2C-22 9 22 9 22 2C22 0 18 -1.5 10.5 -2.6M-11 1.4C-16 4.6 16 4.6 11 1.4"/>
  </>,
  gravwaves: <>
    {[8, 14.5, 21.5].map((r, i) => <ellipse key={r} rx={r} ry={r * 0.5} opacity={1 - i * 0.25}/>)}{dots([[-3, 0], [3, 0]], 2.2)}
  </>,
  bhmerger: <>
    <circle cx="-5" r="4.4" fill="currentColor"/><circle cx="5" r="4.4" fill="currentColor"/>
    <path d={inspiral}/><path d={inspiral} transform="rotate(180)"/>
  </>,
  timedilation: <>
    <circle cx="-8" cy="-7" r="13"/><path d="M-8 -16V-7L-1 -3" strokeWidth="1.8"/>
    <circle cx="13" cy="13" r="8"/><path d="M13 7.5V13H9.5" strokeWidth="1.8"/>
  </>,

  // Kosmologie
  inflation: <>
    <path d="M-21 -1C-14 -1 -15 -14 -4 -15.5L18 -19M-21 1C-14 1 -15 14 -4 15.5L18 19"/>
    <ellipse cx="18" rx="4" ry="19"/><ellipse cx="-4" rx="3" ry="15.5" style={faint}/>{dots([[-21, 0, 2]])}
  </>,
  expansion: <>
    <path d="M-6 -6H6V6H-6Z"/><path d="M-18 -18H18V18H-18Z" style={{ opacity: 0.7 }}/>
    <path d="M-8.5 -8.5L-15 -15M8.5 -8.5L15 -15M8.5 8.5L15 15M-8.5 8.5L-15 15" strokeDasharray="2 2"/>
    {dots([-1, 1].flatMap(x => [-1, 1].flatMap((y): Point[] => [[x * 6, y * 6], [x * 18, y * 18]])), 2.2)}
  </>,
  friedmann: <>
    <path d="M-19 -20V18H21" style={faint}/>
    <path d="M-19 18C-11 -8 3 -8 11 18M-19 18C-10 0 4 -4 21 -7M-19 18C-4 -2 7 4 11 -21"/>
  </>,
  spacetime: <>
    <path d="M-15 -17L15 17M15 -17L-15 17"/><ellipse cy="-17" rx="15" ry="4"/><ellipse cy="17" rx="15" ry="4"/>
    <path d="M-20 0H20" strokeDasharray="2 3" style={faint}/>{dots([[0, 0, 2.6]])}
  </>,
  cmb: <>
    <ellipse rx="22" ry="13"/>
    {[[-14, -2, 4, 2.4], [-7, -7, 3.4, 1.8], [-5, 3, 5, 2.6], [3, -4, 3, 2.4], [4, 8, 4.4, 1.8], [11, -6, 4, 2], [13, 3, 4.6, 2.4], [-12, 6, 2.6, 1.5]].map(([x, y, a, b], i) =>
      <ellipse key={i} cx={x} cy={y} rx={a} ry={b} fill="currentColor" stroke="none" opacity={i % 2 ? 0.85 : 0.45}/>)}
  </>,

  // Rechnen und Zahlen
  linear2d: <>{axes}<path d="M-20 14L20 -14" strokeWidth="1.8"/><path d="M-10 7H7V-4.9"/></>,
  parabola2d: <>
    <path d="M-20 15H20M0 -20V20" style={faint}/><path d="M-15 -20Q0 36 15 -20" strokeWidth="1.8"/>{dots([[0, 8, 2.8]])}
  </>,
  exponential2d: <>
    <path d="M-20 17H21M.5 -20V20" style={faint}/>
    <path d={graph(u => 16 - 35 * Math.exp((u - 1) * 3.4))}/><path d={graph(u => 16 - 35 * Math.exp(-u * 3.4))}/>{dots([[0.5, 9.6, 2.4]])}
  </>,
  plotter2d: <>
    {corner}<path d="M-19 15Q6 14 17 -20" strokeWidth="1.8"/><path d="M-12 20L21 -18" strokeDasharray="3 2.4"/>{dots([[-3.4, 10.2], [12, -7.7]], 2.6)}
  </>,
  euler2d: <>
    <circle cx="-12" r="9.5"/><path d="M-12 0L-5.9 -7.3"/><path d="M-5.9 -7.3H1" strokeDasharray="2 2"/>
    <path d={polar(t => [1 + t * 3.3, -9.5 * Math.sin(0.876 + t * 1.15)], 60)} strokeWidth="1.8"/>{dots([[-5.9, -7.3, 2.4]])}
  </>,
  piRoll: <>
    <path d={polar(t => [6.4 * (t - Math.sin(t)) - 20, 10 - 6.4 * (1 - Math.cos(t))], 60)} strokeDasharray="2 2.4" style={{ opacity: 0.65 }}/>
    <circle cx="0" cy="3.6" r="6.4"/><path d="M-20 10H20" strokeWidth="2"/><path d="M-20 10V16M-7.3 10V16M5.4 10V16M18.1 10V16"/>{dots([[0, -2.8, 2.2]])}
  </>,
  pi: <><path d={polygon(6, 21, 0)}/><circle r="18.2" strokeWidth="1.9"/><path d={polygon(6, 18.2, 30)} {...soft}/></>,
  piArea: <>
    <path d="M-18 -18H18V18H-18Z"/><circle r="18"/>
    {dots([[-8, -9], [3, -11], [11, -4], [-12, 2], [-2, -2], [6, 5], [-6, 10], [3, 13], [12, 9]], 1.8)}
    {dots([[15.5, -15.5], [-15.5, -14.5], [-15, 15.5]], 1.1)}
  </>,
  growth: <>
    {corner}<path d="M-18 12L19 -7.5"/><path d={graph(u => 16 - 36 * Math.exp((u - 1) * 4))} strokeWidth="1.9"/>{dots([[14, -4.9, 2.6]])}
  </>,

  // Wellen und Kurven
  wave: <>
    {[-6, 6].map(x => <path key={x} d={[7, 13, 19, 25].map(q => { const w = Math.min(68, Math.asin(16.5 / q || 1) * 57.3 || 68); return arc(x, 16, q, -90 - w, -90 + w); }).join('')}/>)}
    {dots([[-6, 16], [6, 16]], 2.6)}
  </>,
  fourier: <>
    <path d="M-18 0V-10.5H.5V10.5H19V0" style={faint}/>
    <path d={polar(t => [-18 + 37 * t / tau, -13.4 * (Math.sin(t) + Math.sin(3 * t) / 3 + Math.sin(5 * t) / 5)])} strokeWidth="1.8"/>
  </>,
  chladni: <>
    <path d="M-19 -19H19V19H-19Z"/>
    <path d="M-7 -17C-7 -9 -9 -7 -17 -7M7 -17C7 -9 9 -7 17 -7M-7 17C-7 9 -9 7 -17 7M7 17C7 9 9 7 17 7M0 -7.5A7.5 7.5 0 0 1 0 7.5A7.5 7.5 0 0 1 0 -7.5"
      strokeWidth="2.6" strokeDasharray=".2 3.3"/>
  </>,
  lissajous: <>
    <path d="M-20 -17H20V17H-20Z" style={faint}/><path d={polar(t => [20 * Math.sin(3 * t), 17 * Math.sin(2 * t)])}/>{dots([[20 * Math.sin(1.2), 17 * Math.sin(0.8), 2.8]])}
  </>,
  spirograph: <path d={polar(t => [12.5 * Math.cos(3 * t) + 8.5 * Math.cos(5 * t), 12.5 * Math.sin(3 * t) - 8.5 * Math.sin(5 * t)], 240)}/>,

  // Formen
  platonic: <>
    <path d={polygon(6, 20.5, -90)}/><path d={polygon(3, 11.5, -90)} {...soft}/>
    <path d={[-90, 30, 150].flatMap(a => [-60, 0, 60].map(b => `M${on(11.5, a).join(' ')}L${on(20.5, a + b).join(' ')}`)).join('')}/>
  </>,
  hyperboloid: <>
    <ellipse cy="-17" rx="15" ry="4"/><ellipse cy="17" rx="15" ry="4"/>
    <path d={Array.from({ length: 12 }, (_, i) => {
      const [x, y] = on(15, i * 30), [u, v] = on(15, i * 30 + 130);
      return `M${x.toFixed(1)} ${(y * 0.267 - 17).toFixed(1)}L${u.toFixed(1)} ${(v * 0.267 + 17).toFixed(1)}`;
    }).join('')} strokeWidth="1"/>
  </>,
  mobius: <>
    <path d={polar(t => mobius(6.5, 2 * t), 200)} strokeWidth="1.7"/>
    <path d={Array.from({ length: 18 }, (_, i) => {
      const t = i / 18 * tau;
      return `M${mobius(-6.5, t).map(n => n.toFixed(1)).join(' ')}L${mobius(6.5, t).map(n => n.toFixed(1)).join(' ')}`;
    }).join('')} strokeWidth=".9" style={{ opacity: 0.7 }}/>
  </>,
  klein: <>
    <path d="M-7 18C-20 14 -17 1 -10 -5C-5 -10 -6 -21 5 -21C18 -21 18 -4 9 1C4 4 2 10 2 18"/>
    <path d="M7 18C17 13 13 4 5 -2C1 -6 1 -14 5.5 -14C10 -14 9 -7 4 -3C-1 1 -3 9 -3 18"/>
    <ellipse cy="18" rx="7" ry="3"/>
  </>,
  torusknot: <path d={polar(t => [6.6 * (2 + Math.cos(3 * t)) * Math.cos(2 * t), 6.6 * (2 + Math.cos(3 * t)) * Math.sin(2 * t)], 200)} strokeWidth="2.6"/>,
  superformula: <>
    <path d={polar(t => {
      const a = 1.25 * (t + Math.PI / 2), q = 21 * (Math.abs(Math.cos(a)) ** 1.2 + Math.abs(Math.sin(a)) ** 1.2) ** -2;
      return [q * Math.cos(t), q * Math.sin(t)];
    }, 200)} {...soft} strokeWidth="1.6"/><circle r="21" style={faint}/>
  </>,
  tesseract: <path d={tesseract} strokeWidth="1"/>,

  // Chaos
  pendulum: <>
    <path d="M-8 -20H8M0 -20L10 -5L-3 9" strokeWidth="1.8"/>{dots([[10, -5, 3.4], [-3, 9, 4.2]])}
    <path d="M-3 9C-14 14 -22 6 -18 -2C-15 -8 -8 -4 -11 4C-15 16 6 24 19 12" strokeDasharray="2 2.4" style={{ opacity: 0.7 }}/>
  </>,
  lorenz: <path strokeWidth="1" d={orbit(([x, y, z]) => [10 * (y - x), x * (28 - z) - y, x * y - 8 / 3 * z], [1, 1, 20], 0.005, 3700, 2400,
    ([x, , z]) => [x * 1.08, 23 - z * 0.95])}/>,
  rossler: <path strokeWidth="1" d={orbit(([x, y, z]) => [-y - z, x + 0.2 * y, 0.2 + z * (x - 5.7)], [1, 1, 0], 0.02, 5200, 2100,
    ([x, y, z]) => [(x - 1) * 1.9, 11 - y * 0.55 - z * 1.25])}/>,
  aizawa: <path strokeWidth=".9" d={orbit(([x, y, z]) => [(z - 0.7) * x - 3.5 * y, 3.5 * x + (z - 0.7) * y,
    0.6 + 0.95 * z - z ** 3 / 3 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x ** 3], [0.1, 0, 0], 0.01, 1200, 2600,
    ([x, y, z]) => [x * 13.5, 11 - z * 16 + y * 4])}/>,
  mandelbrot: <>
    <path d={polar(t => [(Math.cos(t) / 2 - Math.cos(2 * t) / 4 + 0.7) * 19, (Math.sin(t) / 2 - Math.sin(2 * t) / 4) * 19])} fill="currentColor"/>
    <circle cx="-5.7" r="4.75" fill="currentColor"/><circle cx="-11.7" r="1.3" fill="currentColor"/>
    <circle cx="10.9" cy="-14.1" r="1.8" fill="currentColor"/><circle cx="10.9" cy="14.1" r="1.8" fill="currentColor"/>
    <path d="M-12 0H-21M10.9 -16V-20M10.9 16V20"/>
  </>,
  cosmicfractal: <>
    {[-90, 30, 150].map(a => {
      const [x, y] = on(12, a);
      return <g key={a}><circle cx={x} cy={y} r="9.4" style={faint}/>{dots([-90, 30, 150].flatMap((b): Point[] => {
        const [u, v] = on(5, b);
        return [-90, 30, 150].map((c): Point => { const [m, n] = on(2.1, c); return [x + u + m, y + v + n, 1.25]; });
      }))}</g>;
    })}
  </>,

  // Atome und Materie
  orbitals: <>{[0, 60, 120].map(a => <ellipse key={a} rx="20" ry="7.5" transform={`rotate(${a})`}/>)}{dots([[0, 0, 3.2]])}</>,
  doubleslit: <>
    <path d="M-15 -20V-9M-15 -4V4M-15 9V20" strokeWidth="2.6"/>
    <path d={[-6.5, 6.5].flatMap(y => [6, 12, 18].map(q => arc(-15, y, q, -48, 48))).join('')}/>
    <path d="M18 -1.5V1.5M18 -9.5V-7M18 7V9.5M18 -17V-15.5M18 15.5V17" strokeWidth="4"/>
  </>,
  bloch: <>
    <circle r="19.5"/><ellipse rx="19.5" ry="6" style={faint}/><path d="M0 -19.5V19.5" strokeDasharray="2 2.6" style={faint}/>
    <path d="M0 0L10.5 -13M4.8 -11.6L10.5 -13L10.4 -7.2" strokeWidth="2"/>{dots([[0, 0, 2]])}
  </>,
  tunneling: <>
    <path d="M-5 17V-18H5V17" {...soft}/><path d="M-21 17H21" style={faint}/>
    <path d={polar(t => {
      const x = -21 + t / tau * 42;
      return [x, 3 - (x < -5 ? 10 * Math.sin((x + 5) * 0.95 + 2.2) : x < 5 ? 8.08 * Math.exp(-(x + 5) * 0.12) : 2.8 * Math.sin((x - 5) * 0.95 + 2.09))];
    })} strokeWidth="1.8"/>
  </>,
  bravais: <>
    <path d="M-18 -8H8V18H-18ZM-18 -8L-8 -18H18V8L8 18M8 -8L18 -18"/><path d="M-8 -18V8M-8 8H18M-8 8L-18 18" style={faint}/>
    {dots([[-18, -8], [8, -8], [8, 18], [-18, 18], [-8, -18], [18, -18], [18, 8], [-8, 8]], 2.5)}
  </>,
  buckyball: <>
    <circle r="21"/><path d={polygon(5, 7, -90)} fill="currentColor"/>
    <path d={[0, 1, 2, 3, 4].map(i => {
      const a = i * 72 - 90, at = (q: number, b: number) => on(q, a + b).map(v => v.toFixed(2)).join(' ');
      return `M${at(7, 0)}L${at(13, 0)}L${at(16.5, 22)}L${at(16.5, 50)}L${at(13, 72)}M${at(16.5, 22)}L${at(21, 26)}M${at(16.5, 50)}L${at(21, 46)}`;
    }).join('')}/>
  </>,

  // Plasma
  parker: <>
    {[0, 1, 2, 3, 4, 5].map(i => <path key={i} d={polar(t => on(5 + 16.5 * t / tau, i * 60 + 125 * t / tau), 24)}/>)}{dots([[0, 0, 4]])}
  </>,
  vectorfield: <>
    {[-14, 0, 14].flatMap(x => [-14, 0, 14].map(y =>
      <path key={`${x} ${y}`} d="M-5 0H5M1.8 -2.8L5 0L1.8 2.8" transform={`translate(${x} ${y}) rotate(${(x - y) * 3.2 - 45})`}/>))}
  </>,
  alfven: <>
    {[-12, 0, 12].map(y => <path key={y} d={polar(t => {
      const x = -21 + 40 * t / tau;
      return [x, y + 6 * Math.exp(-(((x + 1) / 8.5) ** 2)) * Math.sin(x * 0.62)];
    }, 70) + `M16 ${y - 3}L20 ${y}L16 ${y + 3}`}/>)}
  </>,
  kelvinhelmholtz: <>
    <path d={[-10.5, 10.5].map(x => `M${x - 10.5} 7C${x - 3} 7 ${x - 6} -9 ${x + 2} -9C${x + 10} -9 ${x + 10} 3 ${x + 3} 3C${x - 2} 3 ${x - 2} -4 ${x + 3} -4M${x + 2.5} 7H${x + 10.5}`).join('')} strokeWidth="1.8"/>
    <path d="M-13 -17H13M9 -20L13 -17L9 -14M13 16H-13M-9 13L-13 16L-9 19" style={{ opacity: 0.65 }}/>
  </>,
  cme: <>
    <circle cx="-13" r="9" fill="currentColor"/>
    <path d="M-6 -8C2 -23 22 -18 22 0C22 18 2 23 -6 8M-4 -4C3 -13 14 -10 14 0C14 10 3 13 -4 4"/>
    {dots([[18, 0], [15.5, -9], [15.5, 9], [8, 0]], 1.5)}
  </>,
};
