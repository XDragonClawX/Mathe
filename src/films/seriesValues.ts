import { ramp } from './types';
export function parameters(id: string, time: number, hand?: number) {
  const i = Math.floor(time / 30),
    t = time % 30,
    u = t / 30,
    q = 0.5 - 0.5 * Math.cos(t * 0.32);
  const helix = [0.34, 0.73, 3];
  let value = 0;
  if (id === 'gravitation')
    value = { 1: 1 + 2 * q, 3: 0.57 * ramp(t, 0, 14), 6: ramp(t, 2, 19), 8: 2 }[i] ?? 0;
  if (id === 'schwarzes-loch') value = { 1: 3000 + 9000 * q, 3: 0.94 * ramp(t, 0, 18), 4: 1.13 }[i] ?? 0;
  if (id === 'quanten')
    value =
      {
        1: 1 + Math.floor(u * 12),
        2: 0.88,
        3: Math.floor(10 + 1960 * u),
        4: 6 + 42 * q,
        5: t < 4 ? 1 : t < 12 ? 2 : t < 21 ? 3 : t < 26 ? 4 : 5,
        8: 0.38,
        9: 16 + 148 * q,
      }[i] ?? 0;
  if (id === 'leben') {
    value = { 1: 0.72, 2: 137.508, 7: 1 }[i] ?? 0;
    if (hand !== undefined && i === 5) {
      const mode = Math.floor(hand / 10),
        factor = hand - 10 * mode;
      helix[mode] *= factor;
    }
  }
  if (id === 'universum') value = { 1: 0.5 + 0.9 * u, 3: 1 + 2 * u, 5: 0.18 + 0.76 * u }[i] ?? 0;
  return { v: hand ?? value, helix };
}
const num = (v: number) => v.toLocaleString('de-DE', { maximumFractionDigits: 2 });
export function reading(id: string, time: number, hand?: number) {
  const i = Math.floor(time / 30),
    { v, helix } = parameters(id, time, hand);
  if (id === 'gravitation') {
    if (i === 1) return 'r = ' + num(v) + '  ·  F/F₁ = ' + num(1 / (v * v));
    if (i === 3) return 'e = ' + num(v);
    if (i === 8) return 'dτ/dt    ' + num(Math.sqrt(1 - 1 / v)) + '   |   ' + num(Math.sqrt(7 / 8));
  }
  if (id === 'schwarzes-loch' && i === 6)
    return time % 30 < 15 ? 'Weiter außen · dτ/dt = 0,86' : 'Näher am Horizont · dτ/dt = 0,34';
  if (id === 'schwarzes-loch' && i === 1)
    return Math.round(v) + ' K  ·  λₘₐₓ ≈ ' + Math.round(2897772 / v) + ' nm';
  if (id === 'quanten') {
    if (i === 3) return v + ' Treffer';
    if (i === 5)
      return ['Schnitt durch ψ', 'Vorzeichen + / −', 'Winkelanteil |ψ|²', 'Isofläche |ψ|²', 'Knotenebene'][
        v - 1
      ];
    if (i === 9)
      return 'θ = ' + num(v) + '°  ·  P(0) = ' + num(100 * Math.cos((v * Math.PI) / 360) ** 2) + ' %';
  }
  if (id === 'leben' && i === 5)
    return (
      'r = ' + num(helix[0]) + '  ·  Ganghöhe ' + num(helix[1]) + '  ·  ' + num(helix[2]) + ' Windungen'
    );
  if (id === 'universum' && i === 2) {
    const x = hand ?? ((time % 30) * 1.35) / 30;
    return (
      'H₀Δt = ' +
      num(x) +
      ' · a = ' +
      (hand === undefined && time % 30 < 7
        ? ''
        : num(Math.sqrt(1 + 2 * x)) + ' / ' + num((1 + 1.5 * x) ** (2 / 3)) + ' / ') +
      num(Math.exp(x))
    );
  }
  if (id === 'universum' && i === 3) return 'λ/λ₀ = ' + num(v) + '  ·  T/T₀ = ' + num(1 / v);
}
