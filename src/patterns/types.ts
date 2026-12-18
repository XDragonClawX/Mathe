import { ASTRO_PHYSICS_PATTERNS } from './defs/astroPhysics';
import { CHAOS_WAVES_TOPO_PATTERNS } from './defs/chaosWavesTopo';
import { CORE_MATH_PATTERNS } from './defs/coreMath';
import { COSMOS_FIELDS_PATTERNS } from './defs/cosmosFields';
import { EQUATIONS_2D_PATTERNS } from './defs/equations2d';
import { HYDROGEN_ORBITAL_PATTERNS } from './defs/hydrogenOrbitals';
import { QUANTUM_BIO_CRYSTAL_PATTERNS } from './defs/quantumBioCrystal';
import { AllPatternValues, FOURIER_PRESETS, PatternDef, PatternId } from './schema';

export * from './schema';
export * from './palettes';

export const PATTERNS: PatternDef[] = [
  ...CORE_MATH_PATTERNS,
  ...CHAOS_WAVES_TOPO_PATTERNS,
  ...COSMOS_FIELDS_PATTERNS,
  ...ASTRO_PHYSICS_PATTERNS,
  ...QUANTUM_BIO_CRYSTAL_PATTERNS,
  ...HYDROGEN_ORBITAL_PATTERNS,
  ...EQUATIONS_2D_PATTERNS,
];

export const PATTERN_MAP: Record<PatternId, PatternDef> = Object.fromEntries(
  PATTERNS.map((p) => [p.id, p])
) as Record<PatternId, PatternDef>;

/**
 * Macht Werte für ein Modell sicher, egal woher sie kommen (Link, Lesezeichen,
 * Tour, Ziehen): Ungültige Zahlen werden durch den Standardwert ersetzt, alle
 * Reglerwerte auf ihre Grenzen begrenzt und ganzzahlige Regler gerundet.
 * Verhindert Endlosschleifen und NaN-Ketten in den Modellen.
 */
export function sanitizePatternValues(
  id: PatternId,
  values: Record<string, number> | null | undefined
): Record<string, number> {
  const out: Record<string, number> = {};
  if (values && typeof values === 'object') {
    for (const [key, v] of Object.entries(values)) {
      if (typeof v === 'number' && Number.isFinite(v)) out[key] = v;
    }
  }
  const def = PATTERN_MAP[id];
  if (!def) return out;
  for (const p of def.params) {
    let v = out[p.key] ?? p.defaultValue;
    v = Math.max(p.min, Math.min(p.max, v));
    if (p.step >= 1) {
      v = Math.min(p.max, p.min + Math.round((v - p.min) / p.step) * p.step);
    }
    out[p.key] = v;
  }
  return out;
}

export function createDefaultValues(): AllPatternValues {
  const result = {} as AllPatternValues;
  for (const p of PATTERNS) {
    const vals: Record<string, number> = {};
    for (const param of p.params) {
      vals[param.key] = param.defaultValue;
    }
    if (p.id === 'fourier') {
      // Classic rich odd-harmonic square wave starter
      FOURIER_PRESETS[1].harmonics.forEach((amp, idx) => {
        vals[`h${idx + 1}`] = amp;
      });
    }
    result[p.id] = vals;
  }
  return result;
}
