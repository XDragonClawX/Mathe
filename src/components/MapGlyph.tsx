import { MODEL_CATEGORIES } from '../patterns/categories';
import type { PatternId } from '../patterns/schema';
import type { WorldId } from '../patterns/worlds';
import { zeta } from '../patterns/zeta';

const tau = Math.PI * 2;
const worldOf = new Map(MODEL_CATEGORIES.flatMap(c => c.ids.map(id => [id, c.world] as const)));

function polar(fn: (t: number) => [number, number], count = 160) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const [x, y] = fn(i / count * tau);
    return (i ? 'L' : 'M') + x.toFixed(2) + ' ' + y.toFixed(2);
  }).join('');
}
const spiral = polar(t => [Math.cos(t * 2.7) * (1 + t * 3), Math.sin(t * 2.7) * (1 + t * 3)]);
const knot = polar(t => [18 * Math.sin(t * 3), 15 * Math.cos(t * 2)]);
const wings = polar(t => [19 * Math.cos(t), 13 * Math.sin(2 * t) * (1 + 0.3 * Math.cos(2 * t))]);
const helix = polar(t => [10 * Math.sin(t * 1.65), 6 * t - 19]);
const rose = polar(t => [19 * Math.cos(5 * t) * Math.cos(t), 19 * Math.cos(5 * t) * Math.sin(t)]);
const wave = polar(t => [6 * t - 19, Math.sin(t * 1.5) * 11]);
const zetaLoops = polar(t => {
  const [x, y] = zeta(0.5, 12 + t * 3.4);
  return [x * 6.4 - 5, y * 7.5];
}, 260);
const petals = Array.from({ length: 68 }, (_, i) => {
  const r = Math.sqrt(i + 1) * 2.3;
  return <circle key={i} cx={Math.cos(i * 2.4) * r} cy={Math.sin(i * 2.4) * r}
    r={0.65 + r * 0.04} fill="currentColor" stroke="none"/>;
});

function symbol(id: PatternId, world: WorldId) {
  if (id === 'fibonacci') return petals;
  if (id === 'fibSphere') return <>
    <circle r="18" opacity="0.55"/>
    {Array.from({ length: 28 }, (_, i) => {
      const y = 1 - (i / 27) * 2;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const t = i * 2.39996;
      const z = Math.sin(t) * r;
      if (z < -0.25) return null;
      return <circle key={i} cx={Math.cos(t) * r * 16.5} cy={y * 16.5}
        r={1.15 + (z + 0.25) * 0.85} fill="currentColor" stroke="none"/>;
    })}
  </>;
  if (id === 'ulam') return <path d="M0 0h4v-5h-9v10h14V-10H-10v20h24V-15H-15v30h34V-20"/>;
  if (id === 'sieve') return <>
    {[-12, 0, 12].flatMap((y, r) => [-12, 0, 12].map((x, c) => {
      const n = r * 3 + c + 2;
      const p = n === 2 || n === 3 || n === 5 || n === 7;
      return <rect key={n} x={x - 4} y={y - 4} width="8" height="8" rx="1.6"
        fill={p ? 'currentColor' : 'none'} opacity={p ? 1 : 0.45}/>;
    }))}
  </>;
  if (id === 'blockSeries') return <>
    <path d="M-18 -17H18" strokeDasharray="3 3"/>
    {[[16, 14, 1], [1, 8, 0.8], [-6, 5, 0.65], [-10.5, 3, 0.5], [-13, 1.5, 0.4]].map(([y, h, o]) =>
      <rect key={y} x="-10" y={y - h + 1} width="20" height={h} fill="currentColor" fillOpacity={o * 0.5} opacity={o}/>)}
  </>;
  if (id === 'zeta') return <><path d={zetaLoops}/><circle cx="-5" r="2" fill="currentColor" stroke="none"/></>;
  if (id === 'conformal') return <>
    {[6, 9, 14].map(r => <g key={r} opacity={r === 9 ? 1 : 0.55}>
      <circle cx={r} r={r}/><circle cx={-r} r={r}/><circle cy={r} r={r}/><circle cy={-r} r={r}/>
    </g>)}
  </>;
  if (id === 'primeCount') return <>
    <path d="M-18 14h6v-5h6v-5h7v-6h6v-6h7v-6h4"/>
    <path d="M-18 15Q-2 3 18 -15" strokeDasharray="3 3" opacity="0.7"/>
  </>;
  if (id === 'nautilus') return <path d={spiral}/>;
  if (id === 'galaxyform') return <g transform="rotate(-25)">
    <ellipse rx="20" ry="9"/><ellipse rx="14" ry="5"/><path d="M-19 0H19"/>
    <circle r="3" fill="currentColor"/></g>;
  if (id === 'darkmatter' || id === 'plummer') return <>
    {[4, 9, 14, 19].map((r, i) => <circle key={r} r={r} strokeDasharray="1 3" strokeWidth={2.8 - i * .54}/>)}
  </>;
  if (id === 'orbital_s') return <><circle r="17"/><circle r="10"/><circle r="3" fill="currentColor"/></>;
  if (world === 'orbitals') {
    const n = id === 'orbital_p' ? 2 : id === 'orbital_d' ? 4 : 6;
    return Array.from({ length:n }, (_, i) =>
      <path key={i} transform={`rotate(${i * 360 / n})`} d="M0 0C-22 -26 22 -26 0 0Z"
        fill="currentColor" fillOpacity={i % 2 === 0 ? 0.28 : 0.03}/>);
  }
  if (id === 'bravais' || id === 'tesseract') return <path d="M0 -20L17 -10V10L0 20L-17 10V-10ZM0 0L17 -10M0 0L-17 -10M0 0V20M0 -20V0"/>;
  if (id === 'lsystem' || id === 'barnsley') return <path d="M0 20V-19 M0 12L15 -2 M0 6L-14 -7 M0 0L10 -11 M0 -5L-9 -15 M8 5V-6 M-7 0V-10"/>;
  if (id === 'helix' || world === 'biology') return <>
    <path d={helix}/><path d={helix} transform="scale(-1 1)"/>
    {Array.from({ length: 15 }, (_, i) => {
      const x = Math.sin(i * 0.6875) * 10;
      return <path key={i} d={`M${-x} ${i * 2.5 - 19}h${x * 2}`} opacity=".55"/>;
    })}
  </>;
  switch (world) {
    case 'garden': return <path d={rose}/>;
    case 'numbers': case 'plane': return <path d="M-19 0H19 M0 -19V19 M-18 15Q4 14 14 -18"/>;
    case 'wave': case 'plasma': return [0, 4, -4].map(y => <path key={y} d={wave} transform={`translate(0 ${y})`}/>);
    case 'chaos': return [1, 0.84, 0.68].map(r => <path key={r} d={wings} transform={`rotate(-24) scale(${r})`}/>);
    case 'shape': return <path d={knot}/>;
    case 'crystal': return [0, 72, 144, 216, 288].map(a =>
      <path d="M0 -20L12 -4L0 8L-12 -4Z" key={a} transform={`rotate(${a})`}/>);
    case 'stars': case 'space': return [0, 30, 60, 90, 120, 150].map(a =>
      <path d="M0 -20L4 0L0 20L-4 0Z" key={a} transform={`rotate(${a})`}/>);
    case 'galaxies': return <><path d={spiral}/><path d={spiral} transform="rotate(180)"/></>;
    case 'quantum': return [0,60,120].map(a =>
      <ellipse key={a} rx="19" ry="7.5" transform={`rotate(${a})`}/>);
    default: return <g transform="rotate(-25)"><circle r="11"/><ellipse rx="21" ry="5"/><circle cx="18" cy="3" r="2" fill="currentColor"/></g>;
  }
}

export function MapGlyph({ id }: { id: PatternId }) {
  return <svg viewBox="-24 -24 48 48" fill="none" stroke="currentColor" strokeWidth="1.25"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbol(id, worldOf.get(id)!)}</svg>;
}
