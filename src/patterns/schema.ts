export type PatternId =
  | 'fibonacci'
  | 'fibSphere'
  | 'nautilus'
  | 'wave'
  | 'lissajous'
  | 'lorenz'
  | 'rose'
  | 'fourier'
  | 'torusknot'
  | 'mobius'
  | 'superformula'
  | 'lsystem'
  | 'helix'
  | 'hyperboloid'
  | 'platonic'
  | 'piRoll'
  | 'pi'
  | 'piArea'
  | 'growth'
  | 'ulam'
  | 'sieve'
  | 'primeCount'
  | 'conformal'
  | 'zeta'
  | 'blockSeries'
  | 'rossler'
  | 'aizawa'
  | 'pendulum'
  | 'barnsley'
  | 'mandelbrot'
  | 'spirograph'
  | 'chladni'
  | 'klein'
  | 'tesseract'
  | 'galaxy'
  | 'parker'
  | 'inflation'
  | 'expansion'
  | 'kepler'
  | 'pulsation'
  | 'lightcurve'
  | 'cosmicfractal'
  | 'montecarlo'
  | 'gaussian'
  | 'voronoi'
  | 'accretion'
  | 'galaxyform'
  | 'nbody'
  | 'vectorfield'
  | 'geodesics'
  | 'cmb'
  | 'threebody'
  | 'lagrange'
  | 'resonance'
  | 'precession'
  | 'hohmann'
  | 'roche'
  | 'kerr'
  | 'gravwaves'
  | 'bhmerger'
  | 'timedilation'
  | 'galaxymerge'
  | 'darkmatter'
  | 'plummer'
  | 'friedmann'
  | 'spacetime'
  | 'pulsar'
  | 'supernova'
  | 'planck'
  | 'hrd'
  | 'saturnrings'
  | 'retrograde'
  | 'eclipse'
  | 'analemma'
  | 'alfven'
  | 'kelvinhelmholtz'
  | 'cme'
  | 'orbitals'
  | 'orbital_s'
  | 'orbital_p'
  | 'orbital_d'
  | 'orbital_f'
  | 'doubleslit'
  | 'bloch'
  | 'tunneling'
  | 'protein'
  | 'mitosis'
  | 'axon'
  | 'bravais'
  | 'buckyball'
  | 'quasicrystal'
  | 'linear2d'
  | 'exponential2d'
  | 'parabola2d'
  | 'plotter2d'
  | 'euler2d';

export type PaletteGroup = 'classic' | 'neon' | 'nature';

export type PaletteId =
  | 'amber'
  | 'ocean'
  | 'alabaster'
  | 'moss'
  | 'copper'
  | 'crimson'
  | 'violet'
  | 'indigo'
  | 'aurora'
  | 'solar'
  | 'rose'
  | 'obsidian'
  | 'cyber'
  | 'laser'
  | 'electric'
  | 'synth'
  | 'ultraviolet'
  | 'plasma'
  | 'forest'
  | 'glacier'
  | 'desert'
  | 'coral'
  | 'autumn'
  | 'lichen';

export interface PaletteConfig {
  id: PaletteId;
  group: PaletteGroup;
  label: string;
  swatch: string;
  accentHex: string;
  /** RGB stops from inner core / low value to outer edge / peak */
  core: string;
  mid: string;
  outer: string;
  wire: string;
  keyLight: number;
  rimLight: number;
}

export interface ParamDef {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  unit?: string;
  decimals?: number;
}

export interface PatternDef {
  id: PatternId;
  shortLabel: string;
  title: string;
  subtitle: string;
  natureNote: string;
  natureExamples: string;
  params: ParamDef[];
  formatFormula: (values: Record<string, number>) => string;
  cameraPosition: [number, number, number];
  cameraTarget: [number, number, number];
}

export const FOURIER_OVERTONE_KEYS = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'h7',
  'h8',
] as const;

export interface FourierPreset {
  id: string;
  label: string;
  harmonics: number[];
}

export const FOURIER_PRESETS: FourierPreset[] = [
  {
    id: 'sine',
    label: 'Sinus',
    harmonics: [1, 0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'square',
    label: 'Rechteck',
    harmonics: [1, 0, 0.33, 0, 0.2, 0, 0.14, 0],
  },
  {
    id: 'saw',
    label: 'Sägezahn',
    harmonics: [1, 0.5, 0.33, 0.25, 0.2, 0.17, 0.14, 0.12],
  },
  {
    id: 'triangle',
    label: 'Dreieck',
    harmonics: [1, 0, 0.11, 0, 0.04, 0, 0.02, 0],
  },
];

export type AllPatternValues = Record<PatternId, Record<string, number>>;
