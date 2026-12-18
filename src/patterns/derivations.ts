import { ASTRO_COSMOS_DERIVATIONS } from './derivations/astroCosmos';
import { ASTRO_ORBITAL_DERIVATIONS } from './derivations/astroOrbital';
import { NATURE_MATH_DERIVATIONS } from './derivations/natureMath';
import { QUANTUM_BIO_CRYSTAL_DERIVATIONS } from './derivations/quantumBioCrystal';
import { PatternDerivation } from './derivations/types';
import { WAVES_CHAOS_TOPO_DERIVATIONS } from './derivations/wavesChaosTopo';
import { PatternId } from './types';

export type { DerivationSymbol, PatternDerivation } from './derivations/types';

export const PATTERN_DERIVATIONS = {
  ...NATURE_MATH_DERIVATIONS,
  ...WAVES_CHAOS_TOPO_DERIVATIONS,
  ...ASTRO_ORBITAL_DERIVATIONS,
  ...ASTRO_COSMOS_DERIVATIONS,
  ...QUANTUM_BIO_CRYSTAL_DERIVATIONS,
} satisfies Record<PatternId, PatternDerivation>;
