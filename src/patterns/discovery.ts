import type { PatternId } from './schema';
import { RELATED_PATTERNS } from './related';
import { PATTERNS } from './types';

export const dragHints: Partial<Record<PatternId, [string, string]>> = {
  fibonacci: ['domeCenter', 'Zieh den Ring in der Blütenmitte, um die Blüte zu wölben.'],
  wave: ['crest', 'Zieh den markierten Wellenberg nach oben.'],
  fourier: ['waveHead', 'Zieh den Ring an der Welle nach oben oder unten.'],
  hyperboloid: ['topRing', 'Zieh den markierten Rand nach oben.'],
  kepler: ['periapsis', 'Zieh den Ring vom Stern weg. Vergleiche die beiden Sternabstände.'],
  pendulum: ['bob2', 'Zieh das untere Gewicht zur Seite und lass es los.'],
  linear2d: ['front', 'Zieh den Punkt auf der Geraden nach unten.'],
  exponential2d: ['front', 'Zieh den Punkt an der Kurve nach unten.'],
  euler2d: ['phasor', 'Zieh die Zeigerspitze auf die linke Seite.'],
};

export function nextDiscovery(id: PatternId, seen: ReadonlySet<PatternId>) {
  const related = RELATED_PATTERNS[id].find(item => !seen.has(item.id));
  return related?.id ?? PATTERNS.find(p => p.id !== id && !seen.has(p.id))?.id;
}

export const numberText = (n: number) => Number(n.toFixed(3)).toString().replace('.', ',');

// Live-Werte folgen den tatsächlichen Reglern, auch beim Ziehen auf der Bühne.
export function observation(id: PatternId, v: Record<string, number>): string | undefined {
  const f = numberText;
  switch (id) {
    case 'fibonacci': {
      const turns = v.angle * 8 / 360;
      return `8 Schritte · ${f(v.angle * 8)}° · ${f(turns)} Umdrehungen`;
    }
    case 'nautilus': return `Radius nach einer Runde × ${f(Math.exp(v.growth * 2 * Math.PI))}`;
    case 'rose': return `Winkel pro Blatt · ${f(360 / v.petals)}°`;
    case 'helix': return `Höhe pro Windung · ${f(100 / v.turns)} %`;
    case 'hyperboloid': {
      const chord = 2 * v.waist * Math.sin(v.twist * Math.PI / 360);
      return `Stablänge · ${f(Math.hypot(v.height, chord))}`;
    }
    case 'pi': return `Umfang ÷ Durchmesser · ${f(v.polygon * Math.sin(Math.PI / v.polygon))}`;
    case 'ulam': return `${v.size} × ${v.size} = ${v.size ** 2} Felder`;
    case 'galaxy': return `Winkel pro Arm · ${f(360 / v.arms)}°`;
    case 'kepler': return `Sternabstand · ${f(v.semiMajor * (1 - v.eccentricity))} bis ${f(v.semiMajor * (1 + v.eccentricity))}`;
    case 'inflation': return `Wachstumsfaktor eᴺ · ${f(Math.exp(v.efolds))}`;
    case 'nbody': return `${v.bodies} Körper · ${v.bodies * (v.bodies - 1) / 2} Paare`;
    case 'cmb': return `Typische Winkelskala ≈ ${f(180 / v.degreeL)}°`;
    case 'precession': return `Drehung pro Periode · ${f(360 * v.shift / (1 - v.shift))}°`;
    case 'hohmann': return `Große Halbachse · ${f((v.rInner + Math.max(v.rInner + 0.5, v.rOuter)) / 2)}`;
    case 'planck': return `Maximum bei etwa ${Math.round(2897772 / v.tempMax)} nm`;
    case 'bloch': return `Start · P(0) = ${f(100 * Math.cos(v.theta * Math.PI / 360) ** 2)} %`;
    case 'orbital_s': return `Radiale Knoten · ${v.n - 1}`;
    case 'orbital_p': return `Radiale Knoten · ${v.n - 2}`;
    case 'orbital_f': return `Radiale Knoten · ${v.n - 4}`;
    case 'linear2d': return `Ein Schritt nach rechts · Δy = ${f(v.slope)}`;
    case 'exponential2d': return `Pro Schritt × ${f(Math.exp(v.rate))}`;
    case 'euler2d': return `Start · (${f(Math.cos(v.phaseDeg * Math.PI / 180))} | ${f(Math.sin(v.phaseDeg * Math.PI / 180))})`;
  }
}

