import type { CalloutSpec } from './types';
import { fmt } from './types';

export const QUANTUM_BIO_CRYSTAL_CALLOUTS = {
  orbitals: [
    {
      id: 'orb-psi',
      anchor: () => [1.5, 1.3, 0.4],
      side: 'right',
      slotY: 28,
      label: 'Wellenfunktion ψₙₗₘ',
      value: (v) => {
        const n = Math.max(1, Math.min(4, Math.round(v.n)));
        const l = Math.max(0, Math.min(n - 1, Math.round(v.l)));
        const m = Math.max(-l, Math.min(l, Math.round(v.m)));
        return `(${n}, ${l}, ${m})`;
      },
      detail: (v) => {
        const n = Math.max(1, Math.min(4, Math.round(v.n)));
        const l = Math.max(0, Math.min(n - 1, Math.round(v.l)));
        return `Zustand ${n}${['s', 'p', 'd', 'f'][l] ?? 'd'} · Phase +/−`;
      },
      subFormula: 'ψₙₗₘ(r,θ,φ) = Rₙₗ(r) · Yₗᵐ(θ,φ)',
      note: 'Die Quantenzahlen n, l und m bestimmen Energieschale, Drehimpuls-Lappenform und räumliche Ausrichtung; die Farbe trennt positive und negative Phasenbereiche.',
    },
    {
      id: 'orb-node',
      anchor: () => [-1.4, -0.4, 0.9],
      side: 'left',
      slotY: 44,
      label: 'Aufenthaltsdichte',
      value: (v) => `${Math.round(v.density)} Quantenpunkte`,
      detail: () => '|ψ|² · Kugelflächenfunktionen Yₗᵐ',
      subFormula: 'n − 1 Knotenflächen (radial & winkelförmig)',
      note: 'An den Knotenflächen zwischen entgegengesetzten Phasen-Lappen verschwindet die Wahrscheinlichkeitsdichte |ψ|² exakt auf null – dort wird das Elektron nie angetroffen.',
    },
  ],
  doubleslit: [
    {
      id: 'ds-slit',
      anchor: () => [-1.25, 0.5, 0.6],
      side: 'left',
      slotY: 30,
      label: 'Doppelspalt-Blende',
      value: (v) => `d = ${fmt(v.slitSep, 2)}`,
      detail: (v) => `Spaltbreite b = ${fmt(v.slitWidth, 2)}`,
      subFormula: 'Huygens-Elementarwellen aus zwei kohärenten Öffnungen',
      note: 'Jedes einzelne Quantenteilchen durchläuft als Wahrscheinlichkeitswelle beide Spalte zugleich – erst ein Messdetektor am Spalt würde das Interferenzmuster zerstören.',
    },
    {
      id: 'ds-screen',
      anchor: () => [3.1, 0.4, 0.2],
      side: 'right',
      slotY: 44,
      label: 'Interferenz-Schirm',
      value: (v) => `λ = ${fmt(v.wavelength, 2)}`,
      detail: () => 'Maxima durch Δs = k·λ',
      subFormula: 'I(θ) = I₀ · cos²((π·d·sin θ)/λ) · sinc²((π·b·sin θ)/λ)',
      note: 'Überlagern sich beide Teilwellen phasengleich, häufen sich Detektortreffer zu hellen Maxima; bei halber Wellenlänge Gangunterschied löschen sie sich aus.',
    },
  ],
  bloch: [
    {
      id: 'bloch-state',
      anchor: (v) => {
        const th = ((v.theta ?? 54) * Math.PI) / 180;
        const ph = ((v.phi ?? 45) * Math.PI) / 180;
        return [
          2.05 * Math.sin(th) * Math.cos(ph),
          2.05 * Math.cos(th),
          2.05 * Math.sin(th) * Math.sin(ph),
        ];
      },
      side: 'right',
      slotY: 28,
      label: 'Zustandsvektor |ψ⟩',
      value: (v) => `θ=${Math.round(v.theta)}° · φ=${Math.round(v.phi)}°`,
      detail: (v) => {
        const p0 = Math.round(Math.pow(Math.cos(((v.theta ?? 54) * Math.PI) / 360), 2) * 100);
        return `P(|0⟩) = ${p0} % · P(|1⟩) = ${100 - p0} %`;
      },
      subFormula: '|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)·sin(θ/2)|1⟩',
      note: 'Der rote Vektor auf der Einheitskugel repräsentiert einen reinen Qubit-Zustand – seine Rabi-Präzession entspricht Quantengattern wie X, Y oder Hadamard.',
    },
    {
      id: 'bloch-pole',
      anchor: () => [0, 2.05, 0],
      side: 'left',
      slotY: 42,
      label: 'Basiszustand |0⟩',
      value: () => 'Nordpol der S²',
      detail: () => 'Südpol |1⟩ · Äquator Superposition |±⟩',
      subFormula: 'Orthogonale Zustände liegen antipodal (180°)',
      note: 'Anders als im euklidischen Raum stehen die Messzustände |0⟩ und |1⟩ auf der Bloch-Kugel genau gegenüber; der Äquator bildet gleichgewichtete Superpositionen.',
    },
  ],
  tunneling: [
    {
      id: 'tun-bar',
      anchor: (v) => [0, (v.barrierV ?? 1.5) * 0.55, 0.4],
      side: 'right',
      slotY: 28,
      label: 'Potenzialbarriere V₀',
      value: (v) => `V₀ = ${fmt(v.barrierV, 2)}`,
      detail: (v) => `Breite a = ${fmt(v.width, 2)}`,
      subFormula: 'ψ(x) ~ e^(−κx) mit κ = √(2m(V₀−E))/ℏ',
      note: 'Selbst wenn die Teilchenenergie E unter der Wandhöhe V₀ liegt, fällt die Wellenfunktion im Inneren nicht auf null, sondern klingt exponentiell als evaneszente Mode ab.',
    },
    {
      id: 'tun-wave',
      anchor: () => [2.2, 0.2, 0.3],
      side: 'right',
      slotY: 48,
      label: 'Transmittierte Welle',
      value: (v) => (v.energy < v.barrierV ? 'Tunneleffekt' : 'E > V₀'),
      detail: (v) => `Energie E = ${fmt(v.energy, 2)}`,
      subFormula: 'T ≈ e^(−2κa) · Kernfusion & Rastertunnelmikroskop',
      note: 'Erreicht die abklingende Amplitude die Rückseite mit Restwert > 0, oszilliert die Materiewelle hinter der Barriere mit verminderter Wahrscheinlichkeit frei weiter.',
    },
  ],
  protein: [
    {
      id: 'prot-fold',
      anchor: () => [1.1, 1.0, 0.6],
      side: 'right',
      slotY: 28,
      label: 'Sekundärstruktur',
      value: (v) => (v.foldMix < 0.5 ? 'α-Helix' : 'β-Faltblatt'),
      detail: (v) => `${Math.round(v.residues)} Aminosäurereste`,
      subFormula: 'Ramachandran-Winkel (φ, ψ) des Peptidrückgrats',
      note: 'Je nach Diederwinkeln faltet sich die Polypeptidkette entweder zu einer kompakten 3,6-Reste-pro-Windung-Spirale oder zu zickzackförmig ausgerichteten β-Strängen.',
    },
    {
      id: 'prot-hbond',
      anchor: () => [-1.1, -0.7, 0.5],
      side: 'left',
      slotY: 44,
      label: 'H-Brückenbindung',
      value: () => 'N–H ··· O=C',
      detail: () => 'Stabilisiert Rückgrat-Faltung',
      subFormula: 'In α-Helix: Rest i → i+4 · in β-Blatt: quer zwischen Strängen',
      note: 'Feine elektrostatische Wasserstoffbrücken zwischen Peptidgruppen verriegeln die geordnete Architektur, während nach außen gerichtete Seitenketten die Funktion bestimmen.',
    },
  ],
  mitosis: [
    {
      id: 'mit-pole',
      anchor: (v) => [2.0 + (v.phase ?? 0.55) * 0.55, 0.1, 0.2],
      side: 'right',
      slotY: 28,
      label: 'Centrosom & Spindeln',
      value: (v) => `${Math.round(v.spindles)} Mikrotubuli`,
      detail: () => 'Ziehen Chromatiden zu den Polen',
      subFormula: 'Depolymerisation am Kinetochor + Dynein/Kinesin',
      note: 'Von den beiden gegenüberliegenden Centrosomen strahlen dynamische Mikrotubuli aus, richten die Chromosomen exakt aus und verkürzen sich beim Zug zu den Polen.',
    },
    {
      id: 'mit-chr',
      anchor: (v) => [-(v.phase ?? 0.55) * 1.35, 0.5, 0.4],
      side: 'left',
      slotY: 44,
      label: 'Schwesterchromatiden',
      value: (v) => `${Math.round(v.chromosomes)} Paare`,
      detail: (v) =>
        v.phase < 0.35 ? 'Metaphase-Platte' : v.phase < 0.75 ? 'Anaphase-Trennung' : 'Telophase-Furche',
      subFormula: 'Exakte 1:1-Verteilung des Erbguts auf zwei Tochterzellen',
      note: 'Nach Auflösung des Cohesins trennen sich die identischen DNA-Kopien in der Anaphase synchron, bevor sich in der Telophase der kontraktile Teilungsring einschnürt.',
    },
  ],
  axon: [
    {
      id: 'ax-node',
      anchor: () => [0, 0.35, 0.3],
      side: 'right',
      slotY: 28,
      label: 'Ranvier-Schnürring',
      value: (v) => `${Math.round(v.nodes)} Knoten`,
      detail: () => 'Spannungsgesteuerte Na⁺/K⁺-Kanäle',
      subFormula: 'Alles-oder-Nichts-Spike: −70 mV → +35 mV → Hyperpolarisation',
      note: 'An diesen schmalen unmyelinisierten Spalten öffnen spannungsgesteuerte Natriumkanäle lawinenartig, regenerieren das Aktionspotenzial und treiben das Signal weiter.',
    },
    {
      id: 'ax-myelin',
      anchor: () => [-1.8, -0.45, 0.4],
      side: 'left',
      slotY: 44,
      label: 'Myelin-Isolation',
      value: (v) => `Dicke ${Math.round(v.myelin * 100)} %`,
      detail: () => 'Beschleunigt saltatorische Leitung',
      subFormula: 'λ_Kabel ∝ √(R_Membran) → Sprünge über Internodien',
      note: 'Isolierende Myelinscheiden von Schwann- oder Oligodendrozyten-Zellen unterbinden Leckströme und lassen den Nervenimpuls bis zu 120 m/s von Knoten zu Knoten springen.',
    },
  ],
  bravais: [
    {
      id: 'brav-cell',
      anchor: () => [1.45, 1.45, 1.45],
      side: 'right',
      slotY: 28,
      label: 'Elementarzelle',
      value: (v) => ['SC', 'BCC', 'FCC'][Math.max(0, Math.min(2, Math.round(v.latticeType)))] ?? 'FCC',
      detail: (v) => `${Math.round(v.cells)}×${Math.round(v.cells)}×${Math.round(v.cells)} Gitterzellen`,
      subFormula: (v) => {
        const idx = Math.max(0, Math.min(2, Math.round(v.latticeType)));
        return ['1 Atom/Zelle · 52 % Packung', '2 Atome/Zelle · 68 % Packung', '4 Atome/Zelle · 74 % dichteste Packung'][idx];
      },
      note: 'Die kubische Basiszelle wiederholt sich translationsinvariant im gesamten Kristall; SC, BCC und FCC unterscheiden sich durch Zentrierung und Packungsdichte.',
    },
    {
      id: 'brav-plane',
      anchor: () => [-0.8, 0.6, -0.8],
      side: 'left',
      slotY: 44,
      label: 'Miller-Netzebene',
      value: () => '(1 1 1)',
      detail: () => 'Dichtest gepackte Gleitebene',
      subFormula: 'd_(hkl) = a / √(h² + k² + l²) (Bragg-Reflexion)',
      note: 'Entlang dieser schrägen Kristallebene berühren sich Atome im FCC-Gitter am engsten, sodass Metalle bevorzugt an ihr verformen und Röntgenstrahlen beugen.',
    },
  ],
  buckyball: [
    {
      id: 'buck-cage',
      anchor: () => [1.7, 1.1, 0.6],
      side: 'right',
      slotY: 28,
      label: 'Kohlenstoff-Käfig',
      value: () => '60 C-Atome',
      detail: (v) => (v.allotrope < 0.5 ? '12 Fünfecke · 20 Sechsecke' : 'Hexagonales sp²-Gitter'),
      subFormula: 'Euler: F₅ = 12 (erzwingt sphärischen Ringschluss)',
      note: 'Zwölf fünfgliedrige Ringe krümmen ein ebenes sp²-Sechseckgitter nach dem Euler-Satz präzise zu einer abgestumpften Ikosaeder-Hohlkugel mit 90 kovalenten Bindungen.',
    },
    {
      id: 'buck-phonon',
      anchor: () => [-1.5, -0.6, 0.5],
      side: 'left',
      slotY: 44,
      label: 'Gitterschwingung',
      value: (v) => `Phonon ${Math.round(v.ripple * 100)} %`,
      detail: () => 'Kovalente C–C-Bindungen',
      subFormula: 'Delokalisierte π-Elektronenwolke (Hückel/sp²)',
      note: 'Starke kovalente Doppel- und Einfachbindungen geben Fullerenen und Graphen eine enorme Steifigkeit bei federleichter kollektiver Atem- und Wellenschwingung.',
    },
  ],
  quasicrystal: [
    {
      id: 'qc-sym',
      anchor: () => [1.6, 1.2, 0.8],
      side: 'right',
      slotY: 28,
      label: 'Ikosaeder-Ordnung',
      value: () => '5-zählig · φ',
      detail: () => 'Aperiodische 6D→3D-Projektion',
      subFormula: 'Basisvektoren ∝ (0, ±1, ±φ) im Goldenen Schnitt',
      note: 'Klassische Periodizität verbietet 5-zählige Symmetrie; erst als 3D-Schnitt durch ein sechsdimensionales Gitter entsteht gestochen scharfe Ordnung ohne Wiederholung.',
    },
    {
      id: 'qc-shell',
      anchor: () => [-1.5, -0.8, 0.7],
      side: 'left',
      slotY: 44,
      label: 'Rhombische Kacheln',
      value: (v) => `Schale ${Math.round(v.shells)}`,
      detail: () => 'Penrose-Struktur ohne Translation',
      subFormula: 'Winkelverhältnis spitzer : stumpfer Rhomboeder ∝ φ',
      note: 'Spitze und stumpfe Ammann-Rhomboeder fügen sich lückenlos aneinander, erzwingen Fernordnung und erzeugen scharfe Beugungsreflexe mit zehnfacher Symmetrie.',
    },
  ],
} satisfies Record<string, CalloutSpec[]>;
