import { PatternId } from './types';

export interface ModelCategory {
  label: string;
  ids: PatternId[];
}

export const MODEL_CATEGORIES: ModelCategory[] = [
  {
    label: 'Natur & Wachstum',
    ids: ['fibonacci', 'nautilus', 'rose', 'lsystem', 'barnsley', 'helix'],
  },
  {
    label: 'Zahlen & Funktionen',
    ids: ['pi', 'ulam', 'growth'],
  },
  {
    label: 'Chaos & Fraktale',
    ids: ['lorenz', 'rossler', 'aizawa', 'pendulum', 'mandelbrot'],
  },
  {
    label: 'Wellen & Kurven',
    ids: ['wave', 'fourier', 'chladni', 'lissajous', 'spirograph'],
  },
  {
    label: 'Formen & Topologie',
    ids: [
      'torusknot',
      'mobius',
      'klein',
      'tesseract',
      'hyperboloid',
      'superformula',
      'platonic',
    ],
  },
];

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
