import { formatInt, viewLimit } from './primeCounting';
import type { PatternId } from './schema';

import { clockRate } from './clockRates';

export const dragHints: Partial<Record<PatternId, [string, string]>> = {
  fibonacci: ['domeCenter', 'Zieh den Ring in der Blütenmitte, um die Blüte zu wölben.'],
  wave: ['crest', 'Zieh den markierten Wellenberg nach oben.'],
  fourier: ['waveHead', 'Zieh den Ring an der Welle nach oben oder unten.'],
  hyperboloid: ['topRing', 'Zieh den markierten Rand nach oben.'],
  kepler: ['periapsis', 'Zieh den Ring vom Stern weg. Vergleiche die beiden Sternabstände.'],
  pendulum: ['bob2', 'Zieh das untere Gewicht zur Seite und lass es los.'],
  piRoll: ['wheel', 'Zieh den Kreis entlang der Linie, um seinen Umfang abzurollen.'],
  linear2d: ['front', 'Zieh den Punkt auf der Geraden nach unten.'],
  exponential2d: ['front', 'Zieh den Punkt an der Kurve nach unten.'],
  parabola2d: ['vertex', 'Zieh den Scheitelpunkt über die x-Achse, damit sich die Nullstellen ändern.'],
  plotter2d: ['analysis_tangent', 'Aktiviere „Tangente“ und zieh den Punkt entlang der Kurve.'],
  conformal: ['circle', 'Zieh den Kreis an den Rand oder zur Mitte und beobachte seine Größe.'],
  euler2d: ['phasor', 'Zieh die Zeigerspitze auf die linke Seite.'],
};

export const numberText = (n: number) => Number(n.toFixed(3)).toString().replace('.', ',');

// Ein gemeinsamer Rechenweg für Anzeige, Versuchsreihe und CSV.
export function readings(id: PatternId, v: Record<string, number>): Record<string, number> | undefined {
  switch (id) {
    case 'fibonacci': return { 'Winkel nach 8 Schritten (°)': v.angle * 8, Umdrehungen: v.angle * 8 / 360 };
    case 'fibSphere': return { 'Punktzahl N': v.count, 'Polargitter (%)': Math.round((v.morph ?? 0) * 100) };
    case 'nautilus': return { 'Radiusfaktor pro Runde': Math.exp(v.growth * 2 * Math.PI) };
    case 'rose': return { 'Winkel pro Blatt (°)': 360 / v.petals };
    case 'helix': return { 'Höhe pro Windung (%)': 100 / v.turns };
    case 'hyperboloid': {
      const chord = 2 * v.waist * Math.sin(v.twist * Math.PI / 360);
      return { Stablänge: Math.hypot(v.height, chord) };
    }
    case 'timedilation': return { 'Uhr A innen (s)': 10 * clockRate(v.mass, 0), 'Uhr B außen (s)': 10 * clockRate(v.mass, 1) };
    case 'piRoll': return { 'Umfang U': Math.PI * (v.diameter ?? 1), 'Verhältnis U ÷ D': Math.PI };
    case 'pi': return { 'Umfang ÷ Durchmesser': v.polygon * Math.sin(Math.PI / v.polygon), 'Außenumfang ÷ Durchmesser': v.polygon * Math.tan(Math.PI / v.polygon) };
    case 'piArea': return { 'Fläche π·r² (r = 1)': Math.PI, 'Stücke n': v.slices ?? 16 };
    case 'ulam': return { Felder: v.size ** 2 };
    case 'sieve': {
      const n = Math.max(36, Math.min(400, Math.round(v.limit ?? 100)));
      return { 'Grenze √N': Math.floor(Math.sqrt(n)) };
    }
    case 'primeCount': {
      const n = viewLimit(v);
      return { 'N / ln(N)': n / Math.log(n) };
    }
    case 'galaxy': return { 'Winkel pro Arm (°)': 360 / v.arms };
    case 'kepler': return {
      'Kleinster Sternabstand': v.semiMajor * (1 - v.eccentricity),
      'Größter Sternabstand': v.semiMajor * (1 + v.eccentricity),
    };
    case 'inflation': return { 'Wachstumsfaktor eᴺ': Math.exp(v.efolds) };
    case 'nbody': return { Paare: v.bodies * (v.bodies - 1) / 2 };
    case 'cmb': return { 'Typische Winkelskala (°)': 180 / v.degreeL };
    case 'precession': return { 'Drehung pro Periode (°)': 360 * v.shift / (1 - v.shift) };
    case 'hohmann': return { 'Große Halbachse': (v.rInner + Math.max(v.rInner + 0.5, v.rOuter)) / 2 };
    case 'planck': return { 'Wellenlänge des Maximums (nm)': 2897772 / v.tempMax };
    case 'bloch': return { 'P(0) zu Beginn (%)': 100 * Math.cos(v.theta * Math.PI / 360) ** 2 };
    case 'orbital_s': return { 'Radiale Knoten': v.n - 1 };
    case 'orbital_p': return { 'Radiale Knoten': v.n - 2 };
    case 'orbital_f': return { 'Radiale Knoten': v.n - 4 };
    case 'linear2d': return { 'Δy für Δx = 1': v.slope };
    case 'exponential2d': return { 'Faktor pro Schritt': Math.exp(v.rate) };
    case 'parabola2d': return { 'Scheitel x': v.h, 'Scheitel y': v.k };
    case 'plotter2d': return { 'x-Bereich': v.rangeX * 2, 'y-Bereich': v.rangeY * 2 };
    case 'euler2d': return { 'Start x': Math.cos(v.phaseDeg * Math.PI / 180), 'Start y': Math.sin(v.phaseDeg * Math.PI / 180) };
  }
}

export function observation(id: PatternId, values: Record<string, number>): string | undefined {
  const reading = readings(id, values);
  if (!reading) return;
  const [a, b] = Object.values(reading).map(numberText);
  if (id === 'timedilation') return `In 10 s aus der Ferne · A innen ${a} s · B außen ${b} s`;
  if (id === 'piArea' && values.mode === 1) return 'Zufallsversuch · Schätzung aus den Treffern im Viertelkreis';
  if (id === 'piArea') return `${b} Stücke · Fläche bei r = 1 ≈ ${a}`;
  if (id === 'pi') return `U/D innen ≈ ${a} · außen ≈ ${b}`;
  if (id === 'piRoll') return `Umfang ≈ ${a} · U/D ≈ ${b}`;
  if (id === 'fibonacci') return `8 Schritte · ${a}° · ${b} Umdrehungen`;
  if (id === 'fibSphere') return `N = ${a} Punkte · ${b}% Polargitter`;
  if (id === 'kepler') return `Sternabstand · ${a} bis ${b}`;
  if (id === 'euler2d') return `Start · (${a} | ${b})`;
  if (id === 'precession') return `Drehung pro Periode · ${a}°`;
  if (id === 'planck') return `Maximum bei etwa ${Math.round(Object.values(reading)[0])} nm`;
  if (id === 'ulam') return `${values.size} × ${values.size} = ${a} Felder`;
  if (id === 'sieve') return `N = ${Math.round(values.limit ?? 100)} · Sieb bis p ≤ ${a}`;
  if (id === 'primeCount') return `N = ${formatInt(viewLimit(values))} · N/ln(N) ≈ ${a}`;
  if (id === 'nbody') return `${values.bodies} Körper · ${a} Paare`;
  return `${Object.keys(reading)[0]} · ${a}`;
}

