import { MODEL_CATEGORIES } from './categories';
import type { PaletteId, PatternId } from './schema';

export type Backdrop = 'forest' | 'studio' | 'ink' | 'cosmos' | 'cloud' | 'cells' | 'prism';

function look(
  backdrop: Backdrop, paletteId: PaletteId, haze: string, edge: string,
  bloom: number, key: number, rim: number
) {
  return { backdrop, paletteId, haze, edge, bloom, key, rim };
}

// Intensities are relative to the existing model shaders and the Look menu.
export const WORLDS = {
  garden:   look('forest', 'amber', '#477e58', '#e3b45e', 0.25, 2.45, 1.65),
  numbers:  look('studio', 'alabaster', '#335078', '#5999ce', 0.16, 2.1, 1.1),
  plane:    look('studio', 'ocean', '#243854', '#34778c', 0.10, 2.1, 1.1),
  chaos:    look('ink', 'aurora', '#006f86', '#b13e73', 0.32, 1.8, 1.8),
  wave:     look('ink', 'ocean', '#14589d', '#36baa7', 0.26, 2.1, 1.4),
  shape:    look('studio', 'ocean', '#24457c', '#53939d', 0.20, 2.6, 2.25),
  orbits:   look('cosmos', 'amber', '#254a78', '#d08051', 0.31, 2.25, 1.1),
  gravity:  look('cosmos', 'copper', '#472c72', '#d8733b', 0.25, 2.4, 1.1),
  galaxies: look('cosmos', 'indigo', '#294d9e', '#ac5488', 0.22, 1.8, 1.3),
  space:    look('cosmos', 'violet', '#383087', '#4b98c9', 0.26, 2.1, 1.5),
  stars:    look('cosmos', 'solar', '#344986', '#bb4c32', 0.21, 2.1, 1.1),
  planets:  look('cosmos', 'amber', '#175776', '#4762a8', 0.28, 2.7, 0.95),
  plasma:   look('ink', 'rose', '#3631a3', '#cc386e', 0.28, 2.0, 1.65),
  quantum:  look('cloud', 'violet', '#5241a0', '#328dbd', 0.22, 1.9, 1.65),
  orbitals: look('cloud', 'ocean', '#18508c', '#8a3993', 0.18, 1.8, 1.5),
  biology:  look('cells', 'aurora', '#116e72', '#9575c3', 0.085, 1.9, 1.35),
  crystal:  look('prism', 'ocean', '#23577f', '#6962c2', 0.09, 2.35, 2.4),
};

export type WorldId = keyof typeof WORLDS;
export type World = typeof WORLDS[WorldId];

const accents: Partial<Record<PatternId, PaletteId>> = {
  nautilus: 'ocean', rose: 'rose', lsystem: 'moss', barnsley: 'moss', helix: 'aurora',
  piRoll: 'amber', pi: 'amber', piArea: 'ocean', growth: 'moss', conformal: 'ocean', zeta: 'indigo', blockSeries: 'ocean', rossler: 'rose', aizawa: 'violet', pendulum: 'copper',
  mandelbrot: 'indigo', chladni: 'solar', spirograph: 'violet', mobius: 'copper',
  tesseract: 'alabaster', hyperboloid: 'amber', platonic: 'alabaster',
  kerr: 'solar', gravwaves: 'violet', galaxymerge: 'rose', darkmatter: 'violet',
  eclipse: 'solar', parker: 'solar', alfven: 'aurora', bloch: 'ocean',
  orbital_s: 'indigo', orbital_d: 'violet', orbital_f: 'rose', mitosis: 'rose',
  buckyball: 'alabaster', quasicrystal: 'violet',
};

const profiles = new Map<PatternId, World>();
for (const { world, ids } of MODEL_CATEGORIES) {
  const base = WORLDS[world];
  for (const id of ids) {
    const profile = id === 'helix' ? WORLDS.biology : base;
    profiles.set(id, { ...profile, paletteId: accents[id] ?? profile.paletteId });
  }
}

export function worldFor(id: PatternId): World {
  return profiles.get(id) ?? WORLDS.numbers;
}
