import { PatternId } from './types';

import type { WorldId } from './worlds';

export interface ModelCategory {
  world: WorldId;
  label: string;
  ids: PatternId[];
}

export const MODEL_CATEGORIES: ModelCategory[] = [
  {
    world: 'plane',
    label: '2D-Gleichungen & Kreisbewegung',
    ids: ['linear2d', 'parabola2d', 'exponential2d', 'plotter2d', 'euler2d'],
  },
  {
    world: 'numbers',
    label: 'Zahlen & Funktionen',
    ids: ['piRoll', 'pi', 'piArea', 'growth', 'sieve', 'primeCount', 'blockSeries', 'zeta', 'ulam', 'conformal'],
  },
  {
    world: 'garden',
    label: 'Natur & Wachstum',
    ids: ['fibonacci', 'fibSphere', 'nautilus', 'rose', 'lsystem', 'barnsley', 'helix'],
  },
  {
    world: 'wave',
    label: 'Wellen & Kurven',
    ids: ['wave', 'fourier', 'chladni', 'lissajous', 'spirograph'],
  },
  {
    world: 'shape',
    label: 'Formen & Topologie',
    ids: [
      'platonic',
      'hyperboloid',
      'mobius',
      'klein',
      'torusknot',
      'superformula',
      'tesseract',
    ],
  },
  {
    world: 'chaos',
    label: 'Chaos & Fraktale',
    ids: ['pendulum', 'lorenz', 'rossler', 'aizawa', 'mandelbrot', 'cosmicfractal'],
  },
  {
    world: 'orbits',
    label: 'Himmelsmechanik & Bahnen',
    ids: [
      'kepler',
      'threebody',
      'nbody',
      'lagrange',
      'resonance',
      'precession',
      'hohmann',
      'roche',
    ],
  },
  {
    world: 'planets',
    label: 'Planetensysteme',
    ids: ['saturnrings', 'retrograde', 'eclipse', 'analemma', 'lightcurve'],
  },
  {
    world: 'stars',
    label: 'Sterne & Strahlung',
    ids: ['pulsar', 'supernova', 'pulsation', 'planck', 'hrd', 'gaussian', 'montecarlo'],
  },
  {
    world: 'galaxies',
    label: 'Galaxien & Strukturen',
    ids: ['galaxy', 'galaxyform', 'galaxymerge', 'darkmatter', 'plummer', 'voronoi'],
  },
  {
    world: 'gravity',
    label: 'Relativität & Schwarze Löcher',
    ids: ['geodesics', 'kerr', 'accretion', 'gravwaves', 'bhmerger', 'timedilation'],
  },
  {
    world: 'space',
    label: 'Kosmologie & Raumzeit',
    ids: ['inflation', 'expansion', 'friedmann', 'spacetime', 'cmb'],
  },
  {
    world: 'plasma',
    label: 'Plasma & Magnetfelder',
    ids: ['parker', 'vectorfield', 'alfven', 'kelvinhelmholtz', 'cme'],
  },
  {
    world: 'quantum',
    label: 'Quantenmechanik & Atomphysik',
    ids: ['orbitals', 'doubleslit', 'bloch', 'tunneling'],
  },
  {
    world: 'orbitals',
    label: 'Wasserstoff-Orbitale (s, p, d, f)',
    ids: ['orbital_s', 'orbital_p', 'orbital_d', 'orbital_f'],
  },
  {
    world: 'crystal',
    label: 'Kristallografie & Festkörper',
    ids: ['bravais', 'buckyball', 'quasicrystal'],
  },
  {
    world: 'biology',
    label: 'Biologie & Biophysik',
    ids: ['protein', 'mitosis', 'axon'],
  },
];

/** Die fünf Bereiche von „Entdecken“, zusammengesetzt aus den Kategorien. */
export interface ModelArea {
  id: string;
  label: string;
  color: string;
  categories: ModelCategory[];
}

const area = (id: string, label: string, color: string, worlds: WorldId[]): ModelArea => ({
  id, label, color, categories: MODEL_CATEGORIES.filter((c) => worlds.includes(c.world)),
});

export const MODEL_AREAS: ModelArea[] = [
  area('numbers', 'Rechnen und Zahlen', '#6cc7f0', ['plane', 'numbers']),
  area('forms', 'Formen, Wellen, Chaos', '#c9a2ff', ['wave', 'shape', 'chaos']),
  area('nature', 'Natur und Leben', '#a9d66f', ['garden', 'biology']),
  area('space', 'Weltall', '#ffb866', ['orbits', 'planets', 'stars', 'galaxies', 'gravity', 'space']),
  area('matter', 'Atome und Materie', '#ff8f9f', ['quantum', 'orbitals', 'crystal', 'plasma']),
];

export function areaOf(id: PatternId): ModelArea {
  return MODEL_AREAS.find((a) => a.categories.some((c) => c.ids.includes(id))) ?? MODEL_AREAS[0];
}

/** All models in menu order, used by the previous/next buttons. */
export const PATTERN_ORDER: PatternId[] = MODEL_CATEGORIES.flatMap((c) => c.ids);

export function adjacentPattern(id: PatternId, step: 1 | -1): PatternId {
  const count = PATTERN_ORDER.length;
  return PATTERN_ORDER[(PATTERN_ORDER.indexOf(id) + step + count) % count];
}

export function categoryOf(id: PatternId): string {
  return MODEL_CATEGORIES.find((c) => c.ids.includes(id))?.label ?? '';
}

/** Models for which the φ spiral guide is offered. */
export function supportsSpiralGuide(id: PatternId): boolean {
  return id === 'fibonacci' || id === 'nautilus';
}

/** Models rendered as flat 2D planes inside the main viewport. */
export function is2DPattern(id: PatternId): boolean {
  return (
    id === 'linear2d' ||
    id === 'exponential2d' ||
    id === 'parabola2d' ||
    id === 'plotter2d' ||
    id === 'euler2d'
  );
}

/** Models with directly editable custom equations f(x). */
export function supportsCustomFormula(id: PatternId): boolean {
  return (
    id === 'linear2d' ||
    id === 'exponential2d' ||
    id === 'parabola2d' ||
    id === 'plotter2d'
  );
}

/** 2D function models supporting live Tangent/Derivative and Integral overlays. */
export function supports2DAnalysis(id: PatternId): boolean {
  return supportsCustomFormula(id);
}

export const TOPIC_LIVE_CHART_PATTERNS = new Set<PatternId>([
  'fourier',
  'lorenz',
  'rossler',
  'pendulum',
  'doubleslit',
  'tunneling',
  'gaussian',
  'bloch',
  'kepler',
  'planck',
  'wave',
]);

export function hasTopicLiveChart(id: PatternId): boolean {
  return TOPIC_LIVE_CHART_PATTERNS.has(id);
}
