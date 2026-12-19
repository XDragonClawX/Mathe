import { PatternDef } from '../schema';

const P_NAMES: Record<number, string> = {
  [-1]: 'pᵧ',
  0: 'p_z',
  1: 'pₓ',
};

const D_NAMES: Record<number, string> = {
  [-2]: 'd_{xy}',
  [-1]: 'd_{yz}',
  0: 'd_{z²}',
  1: 'd_{xz}',
  2: 'd_{x²−y²}',
};

const F_NAMES: Record<number, string> = {
  [-3]: 'f_{y(3x²−y²)}',
  [-2]: 'f_{xyz}',
  [-1]: 'f_{yz²}',
  0: 'f_{z³}',
  1: 'f_{xz²}',
  2: 'f_{z(x²−y²)}',
  3: 'f_{x(x²−3y²)}',
};

export const HYDROGEN_ORBITAL_PATTERNS: PatternDef[] = [
  {
    id: 'orbital_s',
    shortLabel: 's-Orbital (l = 0)',
    title: 'Wasserstoff s-Orbital · Kugelschalen & radiale Knoten',
    subtitle: 'Kugelsymmetrische Aufenthaltswahrscheinlichkeit ψₙ₀₀',
    natureNote:
      's-Orbitale besitzen keinen Bahndrehimpuls (l = 0) und sind perfekt kugelsymmetrisch. Ab n = 2 trennen konzentrische radiale Knotenflächen die inneren und äußeren Elektronenschalen mit entgegengesetzter Phase.',
    natureExamples: '1s-Grundzustand (H/He), 2s/3s-Valenzschalen (Li, Na), σ-Bindungen',
    params: [
      { key: 'n', label: 'Hauptquantenzahl n', min: 1, max: 4, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'cutaway', label: 'Schalen-Einblick', min: 0, max: 1, step: 0.05, defaultValue: 0.35, decimals: 2 },
      { key: 'density', label: 'Punktdichte', min: 800, max: 2600, step: 100, defaultValue: 1900, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
      return `ψ(${n},0,0) · Orbital ${n}s · Kugelsymmetrisch (Y₀⁰) · Radiale Knoten: ${n - 1}`;
    },
    cameraPosition: [7.6, 5.0, 8.5],
    cameraTarget: [0, 0.48, 0],
  },
  {
    id: 'orbital_p',
    shortLabel: 'p-Orbital (l = 1)',
    title: 'Wasserstoff p-Orbital · Hantelwolke & Knotenebene',
    subtitle: 'Dipolare Wahrscheinlichkeitskeulen mit Phasenwechsel (+/−)',
    natureNote:
      'Bei l = 1 spaltet die Kugelflächenfunktion Y₁ᵐ den Raum durch genau eine Knotenebene am Atomkern in zwei Hantelkeulen entgegengesetzten Vorzeichens — Grundlage gerichteter chemischer Bindungen.',
    natureExamples: 'Kohlenstoff sp²/sp³-Hybridisierung, π-Bindungen, 2p-Valenzelektronen',
    params: [
      { key: 'n', label: 'Hauptquantenzahl n', min: 2, max: 4, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'm', label: 'Magnetzahl m (y/z/x)', min: -1, max: 1, step: 1, defaultValue: 0, decimals: 0 },
      { key: 'density', label: 'Punktdichte', min: 800, max: 2600, step: 100, defaultValue: 1800, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const n = Math.max(2, Math.min(4, Math.round(v.n ?? 3)));
      const m = Math.max(-1, Math.min(1, Math.round(v.m ?? 0)));
      return `ψ(${n},1,${m}) · ${n}${P_NAMES[m]} · 1 Winkelknoten + ${n - 2} radiale Knoten`;
    },
    cameraPosition: [7.6, 5.0, 8.5],
    cameraTarget: [0, 0.48, 0],
  },
  {
    id: 'orbital_d',
    shortLabel: 'd-Orbital (l = 2)',
    title: 'Wasserstoff d-Orbital · Kleeblatt- & Toruswolken',
    subtitle: 'Quadrupolare Drehimpulslappen und konische Knotenflächen',
    natureNote:
      'd-Orbitale bilden vierblättrige Kleeblattwolken oder bei m = 0 (d_z²) eine Doppelkeule mit charakteristischem Äquatorial-Torus, begrenzt durch zwei Knotenflächen bzw. Knotenkegel bei 54,7°.',
    natureExamples: 'Übergangsmetalle (Fe, Cu, Ti), Ligandenfeldtheorie, Farbigkeit von Komplexen',
    params: [
      { key: 'n', label: 'Hauptquantenzahl n', min: 3, max: 5, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'm', label: 'Magnetzahl m (−2..+2)', min: -2, max: 2, step: 1, defaultValue: 0, decimals: 0 },
      { key: 'density', label: 'Punktdichte', min: 800, max: 2600, step: 100, defaultValue: 1900, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const n = Math.max(3, Math.min(5, Math.round(v.n ?? 3)));
      const m = Math.max(-2, Math.min(2, Math.round(v.m ?? 0)));
      return `ψ(${n},2,${m}) · ${n}${D_NAMES[m]} · 2 Winkelknoten + ${n - 3} radiale Knoten`;
    },
    cameraPosition: [7.6, 5.0, 8.5],
    cameraTarget: [0, 0.48, 0],
  },
  {
    id: 'orbital_f',
    shortLabel: 'f-Orbital (l = 3)',
    title: 'Wasserstoff f-Orbital · Oktupol-Rosetten',
    subtitle: 'Siebenfach entartete Kugelflächenfunktionen Y₃ᵐ',
    natureNote:
      'Mit Bahndrehimpuls l = 3 entstehen dreifach geschnittene Oktupol-Wolken aus sechs oder acht Lappen sowie Doppel-Ring-Konfigurationen – typisch für Lanthanoide und Actinoide.',
    natureExamples: 'Seltene Erden (Nd, Eu), Laserkristalle, f-Block-Magnetismus',
    params: [
      { key: 'n', label: 'Hauptquantenzahl n', min: 4, max: 5, step: 1, defaultValue: 4, decimals: 0 },
      { key: 'm', label: 'Magnetzahl m (−3..+3)', min: -3, max: 3, step: 1, defaultValue: 0, decimals: 0 },
      { key: 'density', label: 'Punktdichte', min: 800, max: 2600, step: 100, defaultValue: 2100, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const n = Math.max(4, Math.min(5, Math.round(v.n ?? 4)));
      const m = Math.max(-3, Math.min(3, Math.round(v.m ?? 0)));
      return `ψ(${n},3,${m}) · ${n}${F_NAMES[m]} · 3 Winkelknoten + ${n - 4} radiale Knoten`;
    },
    cameraPosition: [7.6, 5.0, 8.5],
    cameraTarget: [0, 0.48, 0],
  },
];
