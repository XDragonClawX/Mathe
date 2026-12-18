import type { CalloutSpec } from './types';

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

export const HYDROGEN_ORBITAL_CALLOUTS = {
  orbital_s: [
    {
      id: 'orbs-shell',
      anchor: () => [1.45, 1.35, 0.4],
      side: 'right',
      slotY: 28,
      label: 's-Orbital Kugelschale',
      value: (v) => `${Math.max(1, Math.min(4, Math.round(v.n ?? 3)))}s`,
      detail: (v) => {
        const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
        return `l = 0 · ${n - 1} radiale Knoten`;
      },
      subFormula: (v) => {
        const n = Math.max(1, Math.min(4, Math.round(v.n ?? 3)));
        return `ψ(${n},0,0) = R_${n},₀(r) · Y₀⁰ (winkelunabhängig)`;
      },
      note: 'Bei l = 0 verschwindet der Bahndrehimpuls vollständig – die Aufenthaltswahrscheinlichkeit hängt nur vom Kernabstand r ab und bildet konzentrische Schalen mit Vorzeichenwechsel an jedem radialen Knoten.',
    },
    {
      id: 'orbs-cut',
      anchor: () => [-1.35, -0.45, 0.85],
      side: 'left',
      slotY: 44,
      label: 'Radiale Dichte 4πr²|R|²',
      value: (v) => `${Math.round(v.density ?? 1900)} Quantenpunkte`,
      detail: (v) => `Schnittöffnung ${Math.round((v.cutaway ?? 0.35) * 100)} %`,
      subFormula: 'L_{n−1}¹(2r / n a₀) · e^(−r / n a₀)',
      note: 'Der aufgeschnittene Sektor legt die sonst verdeckten inneren Elektronenschalen frei und macht die kugelförmigen Knotenflächen zwischen den Phasen (+/−) sichtbar.',
    },
  ],
  orbital_p: [
    {
      id: 'orbp-lobe',
      anchor: (v) => {
        const m = Math.round(v.m ?? 0);
        if (m === 1) return [1.85, 0.3, 0.25];
        if (m === -1) return [0.25, 0.3, 1.85];
        return [0.35, 1.85, 0.25];
      },
      side: 'right',
      slotY: 28,
      label: 'p-Hantelkeule (l = 1)',
      value: (v) => {
        const n = Math.max(2, Math.min(4, Math.round(v.n ?? 3)));
        const m = Math.max(-1, Math.min(1, Math.round(v.m ?? 0)));
        return `${n}${P_NAMES[m] ?? 'p_z'}`;
      },
      detail: (v) => {
        const n = Math.max(2, Math.min(4, Math.round(v.n ?? 3)));
        return `1 Knotenebene · ${n - 2} radiale Knoten`;
      },
      subFormula: (v) => {
        const n = Math.max(2, Math.min(4, Math.round(v.n ?? 3)));
        const m = Math.max(-1, Math.min(1, Math.round(v.m ?? 0)));
        return `ψ(${n},1,${m}) · reale Linearkombination von Y₁^±1`;
      },
      note: 'Die beiden gegenüberliegenden Hantelkeulen tragen entgegengesetzte Wellenfunktions-Vorzeichen (+ und −), was konstruktive bzw. antibindende Überlappung in Molekülen steuert.',
    },
    {
      id: 'orbp-node',
      anchor: () => [-1.45, -0.35, 0.9],
      side: 'left',
      slotY: 44,
      label: 'Winkel-Knotenebene',
      value: (v) => {
        const m = Math.max(-1, Math.min(1, Math.round(v.m ?? 0)));
        return m === 0 ? 'z = 0 (Äquator)' : m === 1 ? 'x = 0 (yz-Ebene)' : 'y = 0 (xz-Ebene)';
      },
      detail: () => '|ψ|² = 0 direkt am Atomkern',
      subFormula: 'Durchstoßpunkt am Kern mit verschwindender Dichte',
      note: 'Anders als beim s-Orbital geht die p-Knotenebene exakt durch den Atomkern: Dort beträgt die Aufenthaltswahrscheinlichkeit für Elektronen exakt null.',
    },
  ],
  orbital_d: [
    {
      id: 'orbd-lobe',
      anchor: (v) => {
        const m = Math.round(v.m ?? 0);
        return m === 0 ? [0.4, 1.95, 0.3] : [1.6, 1.2, 0.6];
      },
      side: 'right',
      slotY: 28,
      label: 'd-Orbital (l = 2)',
      value: (v) => {
        const n = Math.max(3, Math.min(5, Math.round(v.n ?? 3)));
        const m = Math.max(-2, Math.min(2, Math.round(v.m ?? 0)));
        return `${n}${D_NAMES[m] ?? 'd_{z²}'}`;
      },
      detail: (v) => {
        const n = Math.max(3, Math.min(5, Math.round(v.n ?? 3)));
        return `2 Winkelknoten · ${n - 3} radiale Knoten`;
      },
      subFormula: (v) => {
        const m = Math.max(-2, Math.min(2, Math.round(v.m ?? 0)));
        return m === 0
          ? 'Y₂⁰ ∝ (3 cos²θ − 1) · Doppelkeule + Torus'
          : `ψ(n,2,${m}) · vierblättrige Kleeblatt-Symmetrie`;
      },
      note: 'Vier der fünf d-Orbitale bilden gekreuzte Kleeblatt-Keulen mit alternierenden Vorzeichen; nur d_z² konzentriert sich entlang der Polachse samt gegenphasigem Äquator-Ring.',
    },
    {
      id: 'orbd-node',
      anchor: () => [-1.6, -0.35, 0.85],
      side: 'left',
      slotY: 44,
      label: 'Knoten-Geometrie',
      value: (v) => (Math.round(v.m ?? 0) === 0 ? 'Kegel θ = 54,7°' : '2 Ebenen (⊥)'),
      detail: () => 'Quadrupol-Trennung + / −',
      subFormula: (v) =>
        Math.round(v.m ?? 0) === 0
          ? '3 cos²θ − 1 = 0 ⇒ cos θ = ±1/√3'
          : 'Orthogonale Schnittflächen durch den Kern',
      note: 'Bei d_z² trennen zwei entgegengesetzte Knotenkegel unter dem magischen Winkel 54,74° die polaren Keulen vom äquatorialen Torus mit umgekehrter Phase.',
    },
  ],
  orbital_f: [
    {
      id: 'orbf-lobe',
      anchor: () => [1.65, 1.45, 0.55],
      side: 'right',
      slotY: 28,
      label: 'f-Oktupol (l = 3)',
      value: (v) => {
        const n = Math.max(4, Math.min(5, Math.round(v.n ?? 4)));
        const m = Math.max(-3, Math.min(3, Math.round(v.m ?? 0)));
        return `${n}${F_NAMES[m] ?? 'f_{z³}'}`;
      },
      detail: (v) => {
        const n = Math.max(4, Math.min(5, Math.round(v.n ?? 4)));
        return `3 Winkelknoten · ${n - 4} radiale Knoten`;
      },
      subFormula: (v) => {
        const n = Math.max(4, Math.min(5, Math.round(v.n ?? 4)));
        const m = Math.max(-3, Math.min(3, Math.round(v.m ?? 0)));
        return `ψ(${n},3,${m}) = R_${n},₃(r) · Y₃^${m}(θ,φ)`;
      },
      note: 'Mit drei Bahndrehimpuls-Quanten entstehen komplexe sechs- bis achtlappige Oktupol-Rosetten oder Doppel-Torus-Systeme, wie sie die 4f-Schalen der Lanthanoide prägen.',
    },
    {
      id: 'orbf-node',
      anchor: () => [-1.6, -0.5, 0.85],
      side: 'left',
      slotY: 44,
      label: 'Dreifach-Knotennetz',
      value: (v) => `${Math.round(v.density ?? 2100)} Stichproben`,
      detail: (v) => {
        const mAbs = Math.abs(Math.round(v.m ?? 0));
        if (mAbs === 0) return '1 Äquatorialebene + 2 Kegel';
        if (mAbs === 1) return '1 Ebene + 2 flache Kegel';
        return mAbs === 2 ? '3 orthogonale Ebenen' : '3 Ebenen im 60°-Schnitt';
      },
      subFormula: 'n − 1 = 3 Knotenflächen für n = 4 (4f)',
      note: 'Jede Überschreitung einer der drei Knotenflächen kehrt das Vorzeichen der Wellenfunktion um – dadurch entstehen acht räumlich getrennte Oktanten oder sechsblättrige Rosetten.',
    },
  ],
} satisfies Record<'orbital_s' | 'orbital_p' | 'orbital_d' | 'orbital_f', CalloutSpec[]>;
