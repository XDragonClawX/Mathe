import { PatternDef } from '../schema';

export const QUANTUM_BIO_CRYSTAL_PATTERNS: PatternDef[] = [
  {
    id: 'orbitals',
    shortLabel: 'Wasserstoff-Orbitale',
    title: '3D-Wasserstoff-Orbitale ψₙₗₘ',
    subtitle: 'Quantenmechanische Aufenthaltswahrscheinlichkeit und Knotenflächen',
    natureNote:
      'Lösungen der Schrödinger-Gleichung im Coulomb-Potenzial zeigen charakteristische s-, p-, d- und f-Wahrscheinlichkeitswolken mit entgegengesetzten Wellenfunktions-Phasen.',
    natureExamples: 'Atomphysik, Chemische Bindung, Molekülorbitale',
    params: [
      { key: 'n', label: 'Hauptquantenzahl n', min: 1, max: 4, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'l', label: 'Nebenquantenzahl l', min: 0, max: 3, step: 1, defaultValue: 2, decimals: 0 },
      { key: 'm', label: 'Magnetzahl m', min: -3, max: 3, step: 1, defaultValue: 0, decimals: 0 },
      { key: 'density', label: 'Punktdichte', min: 600, max: 2200, step: 100, defaultValue: 1600, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const n = Math.max(1, Math.min(4, Math.round(v.n)));
      const l = Math.max(0, Math.min(n - 1, Math.round(v.l)));
      const m = Math.max(-l, Math.min(l, Math.round(v.m)));
      const letter = ['s', 'p', 'd', 'f'][l] ?? 'd';
      return `ψ(${n},${l},${m}) · Orbital ${n}${letter} · Knoten: n−1 = ${n - 1}`;
    },
    cameraPosition: [5.4, 3.6, 6.2],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'doubleslit',
    shortLabel: 'Doppelspalt',
    title: 'Doppelspalt-Interferenz & Materiewellen',
    subtitle: 'Konstruktive und destruktive Überlagerung kohärenter Wellen',
    natureNote:
      'Jeder Spalt wird zum Ausgangspunkt einer Elementarwelle. Selbst einzelne Photonen oder Elektronen erzeugen statistisch ein klares Interferenzmuster aus Maxima und Minima.',
    natureExamples: 'Quanteninterferenz, Welle-Teilchen-Dualismus, Beugungsgitter',
    params: [
      { key: 'slitSep', label: 'Spaltabstand d', min: 0.4, max: 2.0, step: 0.05, defaultValue: 1.15, decimals: 2 },
      { key: 'slitWidth', label: 'Spaltbreite b', min: 0.12, max: 0.55, step: 0.02, defaultValue: 0.28, decimals: 2 },
      { key: 'wavelength', label: 'Wellenlänge λ', min: 0.35, max: 1.2, step: 0.02, defaultValue: 0.62, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `I(θ) ∝ cos²((π·${v.slitSep.toFixed(2)}·sin θ)/${v.wavelength.toFixed(2)}) · sinc²(β)`,
    cameraPosition: [0.5, 4.4, 6.8],
    cameraTarget: [0.3, 0, 0],
  },
  {
    id: 'bloch',
    shortLabel: 'Bloch-Kugel',
    title: 'Bloch-Kugel & Qubit-Zustand',
    subtitle: 'Geometrische Darstellung reiner Zweizustandssysteme auf S²',
    natureNote:
      'Anders als klassische Bits überlagert ein Qubit |0⟩ und |1⟩ mit frei wählbarer relativer Phase φ. Unitäre Quantengatter rotieren den Zustandsvektor auf der Kugeloberfläche.',
    natureExamples: 'Quantencomputer, Spin-½-Resonanz (NMR/MRT), Rabi-Oszillationen',
    params: [
      { key: 'theta', label: 'Polarwinkel θ', min: 0, max: 180, step: 1, defaultValue: 54, unit: '°', decimals: 0 },
      { key: 'phi', label: 'Phase φ', min: 0, max: 360, step: 5, defaultValue: 45, unit: '°', decimals: 0 },
      { key: 'rabiFreq', label: 'Präzession ω', min: 0, max: 2.5, step: 0.05, defaultValue: 1.1, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const th = (v.theta * Math.PI) / 180;
      const p0 = Math.round(Math.pow(Math.cos(th * 0.5), 2) * 100);
      return `|ψ⟩ = cos(${Math.round(v.theta)}°/2)|0⟩ + e^(i${Math.round(v.phi)}°)sin(θ/2)|1⟩ · P(|0⟩)=${p0}%`;
    },
    cameraPosition: [4.6, 3.2, 5.2],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'tunneling',
    shortLabel: 'Quanten-Tunneln',
    title: 'Quanten-Tunneleffekt an Potenzialbarriere',
    subtitle: 'Exponentiell abklingende Wellenfunktion durchdringt klassische Sperre',
    natureNote:
      'Ist die Teilchenenergie E kleiner als die Barrierehöhe V₀, fällt die Wellenfunktion innerhalb der Barriere exponentiell ab, bleibt dahinter aber mit endlicher Wahrscheinlichkeit erhalten.',
    natureExamples: 'Alpha-Zerfall, Kernfusion in der Sonne, Rastertunnelmikroskop',
    params: [
      { key: 'barrierV', label: 'Barriere V₀', min: 0.6, max: 2.4, step: 0.05, defaultValue: 1.5, decimals: 2 },
      { key: 'width', label: 'Breite a', min: 0.4, max: 2.0, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'energy', label: 'Energie E', min: 0.3, max: 2.2, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const regime = v.energy < v.barrierV ? 'T ∝ e^(−2κa) für κa ≫ 1' : v.energy === v.barrierV ? 'E = V₀' : 'E > V₀';
      return `E = ${v.energy.toFixed(2)} · V₀ = ${v.barrierV.toFixed(2)} · ${regime}`;
    },
    cameraPosition: [0.4, 3.4, 7.6],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'protein',
    shortLabel: 'Protein-Faltung',
    title: 'Protein-Sekundärstruktur (α-Helix & β-Faltblatt)',
    subtitle: 'Stabilisierung der Polypeptidkette durch Wasserstoffbrücken',
    natureNote:
      'Aminosäureketten falten sich über Ramachandran-Torsionswinkel zu stabilen α-Helices mit 3,6 Resten pro Windung oder antiparallelen β-Faltblättern.',
    natureExamples: 'Hämoglobin-Helices, Seidenfibroin-Faltblätter, Enzymfaltung',
    params: [
      { key: 'foldMix', label: 'α-Helix ↔ β-Blatt', min: 0, max: 1, step: 0.02, defaultValue: 0.25, decimals: 2 },
      { key: 'residues', label: 'Aminosäuren', min: 14, max: 42, step: 1, defaultValue: 26, decimals: 0 },
      { key: 'twist', label: 'Torsion', min: 0.5, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.65, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `${v.foldMix < 0.5 ? 'α-Helix (3,6 Res./Umdr.)' : 'β-Faltblatt (antiparallel)'} · N = ${Math.round(v.residues)} Cα`,
    cameraPosition: [5.0, 2.8, 5.8],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'mitosis',
    shortLabel: 'Zellteilung',
    title: 'Mitose & Spindelapparat',
    subtitle: 'Trennung der Schwesterchromatiden und Einschnürung der Zellmembran',
    natureNote:
      'Während der Mitose greifen dynamische Mikrotubuli von den Centrosomen an die Kinetochore und ziehen identische Chromatiden-Sätze vor der Zytokinese exakt auseinander.',
    natureExamples: 'Eukaryotische Zellteilung, Gewebewachstum, Embryonalentwicklung',
    params: [
      { key: 'phase', label: 'Teilungsphase', min: 0, max: 1, step: 0.02, defaultValue: 0.55, decimals: 2 },
      { key: 'chromosomes', label: 'Chromosomen', min: 4, max: 12, step: 1, defaultValue: 8, decimals: 0 },
      { key: 'spindles', label: 'Spindelfasern', min: 12, max: 36, step: 2, defaultValue: 24, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const st = v.phase < 0.35 ? 'Metaphase' : v.phase < 0.75 ? 'Anaphase' : 'Telophase';
      return `${st} · ${Math.round(v.chromosomes)} Chromatiden-Paare · ${Math.round(v.spindles)} Mikrotubuli`;
    },
    cameraPosition: [0.4, 3.8, 6.8],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'axon',
    shortLabel: 'Aktionspotenzial',
    title: 'Neuronales Aktionspotenzial & Myelinscheide',
    subtitle: 'Saltatorische Erregungsleitung entlang von Ranvier-Schnürringen',
    natureNote:
      'Isolierende Myelinscheiden zwingen den Ionenstrom zum Sprung zwischen den Ranvier-Schnürringen. Dort öffnen spannungsgesteuerte Na⁺-Kanäle schlagartig für die Depolarisation.',
    natureExamples: 'Nervenfasern im Gehirn, Reflexbögen, Hodgkin-Huxley-Dynamik',
    params: [
      { key: 'nodes', label: 'Schnürringe', min: 2, max: 6, step: 1, defaultValue: 4, decimals: 0 },
      { key: 'stimulus', label: 'Reizstärke', min: 0.4, max: 2.0, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'myelin', label: 'Myelin-Dicke', min: 0.3, max: 1.0, step: 0.05, defaultValue: 0.8, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Cₘ·dV/dt = I_ax − ΣI_ion · ${Math.round(v.nodes)} Schnürringe · Spitze ≈ +${Math.round(v.stimulus * 34)} mV`,
    cameraPosition: [0.2, 3.2, 7.2],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'bravais',
    shortLabel: 'Bravais-Gitter',
    title: 'Kristallstruktur & Bravais-Gitter (SC / BCC / FCC)',
    subtitle: 'Kubische Elementarzellen und kristallografische (111)-Netzebene',
    natureNote:
      'Alle periodischen Kristalle der Natur basieren auf nur 14 Bravais-Gittern. Kubisch-raumzentrierte (BCC) und flächenzentrierte (FCC) Gitter bestimmen Dichte und Gleitebenen von Metallen.',
    natureExamples: 'Eisen (BCC), Gold & Kupfer (FCC), Polonium (SC), Halbleiter',
    params: [
      { key: 'latticeType', label: 'Gittertyp (SC/BCC/FCC)', min: 0, max: 2, step: 1, defaultValue: 2, decimals: 0 },
      { key: 'cells', label: 'Elementarzellen', min: 1, max: 2, step: 1, defaultValue: 1, decimals: 0 },
      { key: 'radius', label: 'Atomradius', min: 0.14, max: 0.42, step: 0.02, defaultValue: 0.26, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.5, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) => {
      const idx = Math.max(0, Math.min(2, Math.round(v.latticeType)));
      const names = ['Primitiv (SC, APF 52%)', 'Raumzentriert (BCC, APF 68%)', 'Flächenzentriert (FCC, APF 74%)'];
      return `${names[idx]} · Ebene (111)`;
    },
    cameraPosition: [6.35, 5.1, 7.15],
    cameraTarget: [0, 0.36, 0],
  },
  {
    id: 'buckyball',
    shortLabel: 'Buckyball & Graphen',
    title: 'Kohlenstoff-Allotrope: C₆₀-Fulleren & Graphen',
    subtitle: 'Vom ikosaedrischen Fußballmolekül zum sp²-Wabengitter',
    natureNote:
      'Während Graphen ein rein sechseckiges, zweidimensionales sp²-Wabengitter bildet, erzeugen genau 12 Fünfecke zwischen 20 Sechsecken die geschlossene Kugel des C₆₀-Buckyballs.',
    natureExamples: 'Buckminsterfulleren C₆₀, Nanoröhren, Graphen-Elektronik',
    params: [
      { key: 'allotrope', label: 'C₆₀ ↔ Graphen', min: 0, max: 1, step: 0.02, defaultValue: 0.15, decimals: 2 },
      { key: 'ripple', label: 'Phonon-Welle', min: 0, max: 1.0, step: 0.02, defaultValue: 0.22, decimals: 2 },
      { key: 'bondScale', label: 'Bindungsstärke', min: 0.5, max: 1.6, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.6, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `${v.allotrope < 0.5 ? 'C₆₀-Fulleren (12 Pentagone + 20 Hexagone)' : 'Graphen-Monolage (sp²-Waben)'} · 60 C-Atome`,
    cameraPosition: [4.8, 3.5, 5.5],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'quasicrystal',
    shortLabel: '3D-Quasikristall',
    title: 'Ikosaedrischer Quasikristall (6D→3D-Projektion)',
    subtitle: 'Aperiodische Fernordnung mit goldener fünfzähliger Symmetrie',
    natureNote:
      'Quasikristalle sind hochgeordnet ohne periodische Wiederholung: Sie entstehen mathematisch als 3D-Schnittprojektion eines sechsdimensionalen Hypergitters entlang des Goldenen Schnitts φ.',
    natureExamples: 'Al-Mn-Legierungen (Shechtman), Penrose-Parkettierung, Meteorit-Quasikristalle',
    params: [
      { key: 'shells', label: 'Schalentiefe', min: 1, max: 3, step: 1, defaultValue: 2, decimals: 0 },
      { key: 'spread', label: 'Projektion', min: 0.7, max: 1.6, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'twist', label: 'Chirale Drehung', min: 0, max: 1.5, step: 0.05, defaultValue: 0.35, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.55, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ℤ⁶ → ℝ³ (φ = 1,6180…) · 5-zählige Ikosaeder-Ordnung · Schale ${Math.round(v.shells)}`,
    cameraPosition: [5.2, 3.8, 5.8],
    cameraTarget: [0, 0, 0],
  },
];
