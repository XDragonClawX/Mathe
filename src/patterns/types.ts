import { ASTRO_PHYSICS_PATTERNS } from './defs/astroPhysics';
import { CHAOS_WAVES_TOPO_PATTERNS } from './defs/chaosWavesTopo';
import { CORE_MATH_PATTERNS } from './defs/coreMath';
import { COSMOS_FIELDS_PATTERNS } from './defs/cosmosFields';
import { EQUATIONS_2D_PATTERNS } from './defs/equations2d';
import { HYDROGEN_ORBITAL_PATTERNS } from './defs/hydrogenOrbitals';
import { QUANTUM_BIO_CRYSTAL_PATTERNS } from './defs/quantumBioCrystal';
import { AllPatternValues, FOURIER_OVERTONE_KEYS, FOURIER_PRESETS, ParamDef, PatternDef, PatternId } from './schema';
import { PRIME_FILTER_SPECS, supportsPrimeFilter } from './primeFilter';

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

type ValueSpec = Pick<ParamDef, 'key' | 'min' | 'max' | 'step' | 'defaultValue'>;

// Die acht Fourier-Regler haben eine eigene Oberfläche, gehören aber beim
// Speichern, Teilen und Validieren genauso zum Modell wie normale Parameter.
const fourierSpecs: ValueSpec[] = [
  ...PATTERN_MAP.fourier.params,
  ...FOURIER_OVERTONE_KEYS.map((key, index) => ({
    key, min: 0, max: 1, step: 0.01,
    defaultValue: FOURIER_PRESETS[1].harmonics[index],
  })),
];

export function valueSpecs(id: PatternId): readonly ValueSpec[] {
  if (id === 'fourier') return fourierSpecs;
  if (supportsPrimeFilter(id)) {
    return [...PATTERN_MAP[id].params, ...PRIME_FILTER_SPECS];
  }
  return PATTERN_MAP[id].params;
}

export function isPatternId(value: unknown): value is PatternId {
  return typeof value === 'string' && Object.hasOwn(PATTERN_MAP, value);
}

/** Gemeinsame Grenzen für Links, Lesezeichen, Animationen und Modellwechsel.
 * Dezimalwerte dürfen für Drag-Gesten und Übergänge zwischen Schritten liegen. */
export function sanitizePatternValues(
  id: PatternId,
  values?: Record<string, number> | null
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const p of valueSpecs(id)) {
    const raw = values?.[p.key];
    let value = typeof raw === 'number' && Number.isFinite(raw) ? raw : p.defaultValue;
    value = Math.max(p.min, Math.min(p.max, value));
    if (p.step >= 1) {
      value = Math.min(p.max, p.min + Math.round((value - p.min) / p.step) * p.step);
    }
    out[p.key] = value;
  }
  return out;
}

export function createDefaultValues(): AllPatternValues {
  const result = {} as AllPatternValues;
  for (const { id } of PATTERNS) result[id] = sanitizePatternValues(id);
  return result;
}
