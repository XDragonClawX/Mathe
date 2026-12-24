import { PatternId } from './schema';

export type BuilderPackKey =
  | 'fibonacci'
  | 'core-nature'
  | 'core-forms'
  | 'extended'
  | 'cosmos'
  | 'astro-orbital'
  | 'astro-cosmos'
  | 'quantum-bio-crystal'
  | 'hydrogen-orbitals'
  | 'equations-2d';

export interface ModelPackDescriptor {
  pack: BuilderPackKey;
  label: string;
  ids: PatternId[];
}

export const MODEL_PACKS: ModelPackDescriptor[] = [
  {
    pack: 'fibonacci',
    label: 'Startmodul: Phyllotaxis & Goldener Winkel',
    ids: ['fibonacci'],
  },
  {
    pack: 'core-nature',
    label: 'Wachstum, Wellen & Analyse',
    ids: [
      'nautilus',
      'wave',
      'lissajous',
      'lorenz',
      'rose',
      'fourier',
      'lsystem',
      'helix',
      'piRoll',
      'pi',
      'piArea',
    ],
  },
  {
    pack: 'core-forms',
    label: 'Geometrische Skulpturen & Topologie',
    ids: ['torusknot', 'mobius', 'superformula', 'hyperboloid', 'platonic', 'conformal', 'zeta', 'blockSeries'],
  },
  {
    pack: 'extended',
    label: 'Chaos, Fraktale & 4D-Formen',
    ids: [
      'growth',
      'ulam',
      'sieve',
      'primeCount',
      'fibSphere',
      'rossler',
      'aizawa',
      'pendulum',
      'barnsley',
      'mandelbrot',
      'spirograph',
      'chladni',
      'klein',
      'tesseract',
    ],
  },
  {
    pack: 'cosmos',
    label: 'Kosmische Geometrie & Felder',
    ids: [
      'galaxy',
      'parker',
      'inflation',
      'expansion',
      'kepler',
      'pulsation',
      'lightcurve',
      'cosmicfractal',
      'montecarlo',
      'gaussian',
      'voronoi',
      'accretion',
      'galaxyform',
      'nbody',
      'vectorfield',
      'geodesics',
      'cmb',
    ],
  },
  {
    pack: 'astro-orbital',
    label: 'Himmelsmechanik & Relativität',
    ids: [
      'threebody',
      'lagrange',
      'resonance',
      'precession',
      'hohmann',
      'roche',
      'kerr',
      'gravwaves',
      'bhmerger',
      'timedilation',
      'saturnrings',
      'retrograde',
      'eclipse',
    ],
  },
  {
    pack: 'astro-cosmos',
    label: 'Sterne, Galaxien & Plasma',
    ids: [
      'galaxymerge',
      'darkmatter',
      'plummer',
      'friedmann',
      'spacetime',
      'pulsar',
      'supernova',
      'planck',
      'hrd',
      'analemma',
      'alfven',
      'kelvinhelmholtz',
      'cme',
    ],
  },
  {
    pack: 'quantum-bio-crystal',
    label: 'Quanten, Biophysik & Kristalle',
    ids: [
      'orbitals',
      'doubleslit',
      'bloch',
      'tunneling',
      'protein',
      'mitosis',
      'axon',
      'bravais',
      'buckyball',
      'quasicrystal',
    ],
  },
  {
    pack: 'hydrogen-orbitals',
    label: 'Wasserstoff-Orbitale (s, p, d, f)',
    ids: ['orbital_s', 'orbital_p', 'orbital_d', 'orbital_f'],
  },
  {
    pack: 'equations-2d',
    label: '2D-Gleichungen & Kreisbewegung',
    ids: ['linear2d', 'exponential2d', 'parabola2d', 'plotter2d', 'euler2d'],
  },
];

export const PATTERN_TO_PACK: Record<PatternId, BuilderPackKey> = Object.fromEntries(
  MODEL_PACKS.flatMap((group) => group.ids.map((id) => [id, group.pack]))
) as Record<PatternId, BuilderPackKey>;
