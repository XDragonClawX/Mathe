import { ASTRO_COSMOS_CALLOUTS } from './callouts/astroCosmos';
import { ASTRO_ORBITAL_CALLOUTS } from './callouts/astroOrbital';
import { EQUATIONS_2D_CALLOUTS } from './callouts/equations2d';
import { HYDROGEN_ORBITAL_CALLOUTS } from './callouts/hydrogenOrbitals';
import { NATURE_MATH_CALLOUTS } from './callouts/natureMath';
import { QUANTUM_BIO_CRYSTAL_CALLOUTS } from './callouts/quantumBioCrystal';
import { CalloutSpec } from './callouts/types';
import { WAVES_CHAOS_TOPO_CALLOUTS } from './callouts/wavesChaosTopo';
import { PatternId } from './types';

export type { CalloutSpec } from './callouts/types';

export const PATTERN_CALLOUTS = {
  ...NATURE_MATH_CALLOUTS,
  ...WAVES_CHAOS_TOPO_CALLOUTS,
  ...ASTRO_ORBITAL_CALLOUTS,
  ...ASTRO_COSMOS_CALLOUTS,
  ...QUANTUM_BIO_CRYSTAL_CALLOUTS,
  ...HYDROGEN_ORBITAL_CALLOUTS,
  ...EQUATIONS_2D_CALLOUTS,
} satisfies Record<PatternId, CalloutSpec[]>;
