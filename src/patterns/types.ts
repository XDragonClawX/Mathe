export type PatternId =
  | 'fibonacci'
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
  | 'pi'
  | 'growth'
  | 'ulam'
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
  | 'doubleslit'
  | 'bloch'
  | 'tunneling'
  | 'protein'
  | 'mitosis'
  | 'axon'
  | 'bravais'
  | 'buckyball'
  | 'quasicrystal';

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
  | 'obsidian';

export interface PaletteConfig {
  id: PaletteId;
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

export const PALETTES: Record<PaletteId, PaletteConfig> = {
  amber: {
    id: 'amber',
    label: 'Bernstein',
    swatch: '#d9a760',
    accentHex: '#d9a760',
    core: '#f6dfb0',
    mid: '#c98842',
    outer: '#4a6b78',
    wire: '#b9935a',
    keyLight: 0xffe4b8,
    rimLight: 0x6ea0b5,
  },
  ocean: {
    id: 'ocean',
    label: 'Ozean',
    swatch: '#4fb0be',
    accentHex: '#4fb0be',
    core: '#cceff2',
    mid: '#3b95ab',
    outer: '#2d4770',
    wire: '#558ca0',
    keyLight: 0xdff6ff,
    rimLight: 0x5c80bc,
  },
  alabaster: {
    id: 'alabaster',
    label: 'Alabaster',
    swatch: '#c8ccd4',
    accentHex: '#c8ccd4',
    core: '#f7f8fa',
    mid: '#aeb5c2',
    outer: '#4a5568',
    wire: '#8b95a5',
    keyLight: 0xfff8f0,
    rimLight: 0x9aa8bd,
  },
  moss: {
    id: 'moss',
    label: 'Moos',
    swatch: '#6eb88d',
    accentHex: '#6eb88d',
    core: '#d5f0cc',
    mid: '#4a9975',
    outer: '#355c5e',
    wire: '#649178',
    keyLight: 0xf4f0d8,
    rimLight: 0x65a898,
  },
  copper: {
    id: 'copper',
    label: 'Kupfer',
    swatch: '#cf7f56',
    accentHex: '#cf7f56',
    core: '#f5d3bf',
    mid: '#b55d38',
    outer: '#402c3d',
    wire: '#9c6a50',
    keyLight: 0xffd9c2,
    rimLight: 0x7c86b8,
  },
  crimson: {
    id: 'crimson',
    label: 'Karmin',
    swatch: '#d45d6d',
    accentHex: '#d45d6d',
    core: '#fad2d8',
    mid: '#b83c54',
    outer: '#3d2842',
    wire: '#9e5362',
    keyLight: 0xffd4dc,
    rimLight: 0x7090bd,
  },
  violet: {
    id: 'violet',
    label: 'Amethyst',
    swatch: '#9b7ed9',
    accentHex: '#9b7ed9',
    core: '#e3d6fa',
    mid: '#7a59bd',
    outer: '#2c2f59',
    wire: '#7d6ba6',
    keyLight: 0xe6dbff,
    rimLight: 0x6aa8c4,
  },
  indigo: {
    id: 'indigo',
    label: 'Nachtblau',
    swatch: '#5e82d9',
    accentHex: '#5e82d9',
    core: '#cfdefc',
    mid: '#4062b8',
    outer: '#1e2b4d',
    wire: '#576ea3',
    keyLight: 0xd6e4ff,
    rimLight: 0x8ab8d6,
  },
  aurora: {
    id: 'aurora',
    label: 'Nordlicht',
    swatch: '#5cd6b8',
    accentHex: '#5cd6b8',
    core: '#ccf7ec',
    mid: '#2ea68e',
    outer: '#264266',
    wire: '#529988',
    keyLight: 0xd6fff5,
    rimLight: 0x7b8fd9,
  },
  solar: {
    id: 'solar',
    label: 'Korona',
    swatch: '#f0c44d',
    accentHex: '#f0c44d',
    core: '#fff0bd',
    mid: '#d9922b',
    outer: '#573842',
    wire: '#b89348',
    keyLight: 0xfff0c2,
    rimLight: 0x6994ba,
  },
  rose: {
    id: 'rose',
    label: 'Quarz',
    swatch: '#e09ab0',
    accentHex: '#e09ab0',
    core: '#fae3ea',
    mid: '#c46c88',
    outer: '#453b5e',
    wire: '#a67486',
    keyLight: 0xffe3ec,
    rimLight: 0x7da7c4,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Graphit',
    swatch: '#8fa3ad',
    accentHex: '#8fa3ad',
    core: '#dce6eb',
    mid: '#5d7480',
    outer: '#25303d',
    wire: '#6c7f8a',
    keyLight: 0xe6f0f5,
    rimLight: 0x809eb3,
  },
};

export const PALETTE_LIST: PaletteConfig[] = [
  PALETTES.amber,
  PALETTES.solar,
  PALETTES.copper,
  PALETTES.crimson,
  PALETTES.rose,
  PALETTES.violet,
  PALETTES.indigo,
  PALETTES.ocean,
  PALETTES.aurora,
  PALETTES.moss,
  PALETTES.alabaster,
  PALETTES.obsidian,
];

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

export const PATTERNS: PatternDef[] = [
  {
    id: 'fibonacci',
    shortLabel: 'Fibonacci',
    title: 'Phyllotaxis & Goldener Winkel',
    subtitle: 'Dichteste räumliche Anordnung wie in Sonnenblumen und Zapfen',
    natureNote:
      'Weicht der Divergenzwinkel nur minimal von 137,508° ab, brechen die harmonischen Spiralen in gerade Speichen auf. Der goldene Winkel nutzt die Fläche optimal aus.',
    natureExamples: 'Sonnenblume · Tannenzapfen · Ananas · Romanesco',
    params: [
      {
        key: 'angle',
        label: 'Winkel',
        min: 130,
        max: 145,
        step: 0.05,
        defaultValue: 137.5,
        unit: '°',
        decimals: 2,
      },
      {
        key: 'count',
        label: 'Elemente',
        min: 140,
        max: 860,
        step: 10,
        defaultValue: 520,
        decimals: 0,
      },
      {
        key: 'dome',
        label: 'Krümmung',
        min: -1.0,
        max: 2.2,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Welle',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.7,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `θₙ = n · ${v.angle.toFixed(2)}°   rₙ = c · √n   n ≤ ${Math.round(v.count)}`,
    cameraPosition: [0, 9.2, 10.6],
    cameraTarget: [0, 0.35, 0],
  },
  {
    id: 'nautilus',
    shortLabel: 'Nautilus',
    title: 'Logarithmische Raumspirale',
    subtitle: 'Selbstähnliches Wachstum der Nautilus- und Schneckenschale',
    natureNote:
      'Bei einer logarithmischen Spirale bleibt der Winkel zwischen Tangente und Radius konstant. Das Lebewesen wächst, ohne jemals seine Proportion zu verändern.',
    natureExamples: 'Nautilus · Schneckenhaus · Tiefdruckgebiet · Galaxie',
    params: [
      {
        key: 'growth',
        label: 'Wachstum b',
        min: 0.09,
        max: 0.25,
        step: 0.002,
        defaultValue: 0.176,
        decimals: 3,
      },
      {
        key: 'turns',
        label: 'Windungen',
        min: 1.6,
        max: 4.5,
        step: 0.1,
        defaultValue: 3.3,
        decimals: 1,
      },
      {
        key: 'pitch',
        label: 'Raumhöhe',
        min: -1.4,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'chambers',
        label: 'Kammern',
        min: 12,
        max: 58,
        step: 1,
        defaultValue: 36,
        decimals: 0,
      },
    ],
    formatFormula: (v) =>
      `r(θ) = a · e^(${v.growth.toFixed(3)}·θ)   φ ≈ 1.618`,
    cameraPosition: [8.8, 7.6, 10.2],
    cameraTarget: [0, 0.3, 0],
  },
  {
    id: 'wave',
    shortLabel: 'Wellenfeld',
    title: 'Harmonische Interferenzfläche',
    subtitle: 'Überlagerung von Kreis- und Winkelwellen im Raum',
    natureNote:
      'Stehende Wellen erzeugen symmetrische Knotenlinien. Dasselbe Prinzip formt Chladni-Klangfiguren auf Metallplatten und konzentrische Kreise auf Wasseroberflächen.',
    natureExamples: 'Wasserwellen · Klangfiguren · Schall · Sandrippel',
    params: [
      {
        key: 'amplitude',
        label: 'Amplitude A',
        min: 0.25,
        max: 2.6,
        step: 0.05,
        defaultValue: 1.35,
        decimals: 2,
      },
      {
        key: 'frequency',
        label: 'Frequenz k',
        min: 0.7,
        max: 3.4,
        step: 0.05,
        defaultValue: 1.75,
        decimals: 2,
      },
      {
        key: 'symmetry',
        label: 'Symmetrie m',
        min: 0,
        max: 8,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `y = ${v.amplitude.toFixed(2)}·sin(${v.frequency.toFixed(2)}r − t)·cos(${Math.round(v.symmetry)}θ)`,
    cameraPosition: [9.6, 7.8, 10.4],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'lissajous',
    shortLabel: 'Lissajous',
    title: 'Harmonischer 3D-Knoten',
    subtitle: 'Räumliche Überlagerung dreier Schwingungen',
    natureNote:
      'Ganzzahlige Frequenzverhältnisse schließen sich zu stabilen, skulpturalen Bahnen. In der Akustik entsprechen sie musikalischen Intervallen wie Quarte oder Quinte.',
    natureExamples: 'Schwingende Saiten · Pendel · Akustik · Planetenresonanz',
    params: [
      {
        key: 'freqA',
        label: 'Frequenz a',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'freqB',
        label: 'Frequenz b',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 4,
        decimals: 0,
      },
      {
        key: 'freqC',
        label: 'Frequenz c',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 5,
        decimals: 0,
      },
      {
        key: 'phase',
        label: 'Phase δ',
        min: 0,
        max: 180,
        step: 1,
        defaultValue: 52,
        unit: '°',
        decimals: 0,
      },
    ],
    formatFormula: (v) =>
      `P(t) = (sin(${Math.round(v.freqA)}t+${Math.round(v.phase)}°), sin(${Math.round(v.freqB)}t), sin(${Math.round(v.freqC)}t))`,
    cameraPosition: [8.4, 5.8, 10.8],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'lorenz',
    shortLabel: 'Lorenz',
    title: 'Lorenz-Attraktor',
    subtitle: 'Strukturierte Ordnung im deterministischen Chaos',
    natureNote:
      'Ursprünglich als einfaches Wettermodell entwickelt, kreist die Bahn unvorhersehbar zwischen zwei Flügeln — ohne sich jemals exakt zu schneiden oder den Raum zu verlassen.',
    natureExamples: 'Konvektionsströme · Atmosphäre · Dynamische Systeme',
    params: [
      {
        key: 'sigma',
        label: 'Sigma σ',
        min: 5,
        max: 20,
        step: 0.5,
        defaultValue: 10,
        decimals: 1,
      },
      {
        key: 'rho',
        label: 'Rho ρ',
        min: 14,
        max: 40,
        step: 0.5,
        defaultValue: 28,
        decimals: 1,
      },
      {
        key: 'beta',
        label: 'Beta β',
        min: 1.0,
        max: 5.0,
        step: 0.05,
        defaultValue: 2.67,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Strömung',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 1.0,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `σ=${v.sigma.toFixed(1)}   ρ=${v.rho.toFixed(1)}   β=${v.beta.toFixed(2)}`,
    cameraPosition: [0.5, 4.6, 13.8],
    cameraTarget: [0, 0.3, 0],
  },
  {
    id: 'rose',
    shortLabel: 'Blüte',
    title: 'Rhodonea & Blütenschichten',
    subtitle: 'Polare Rosetten in gestaffelter Raumkrümmung',
    natureNote:
      'Viele Blütenkronen folgen polaren Kosinus-Symmetrien. Durch schichtweise Drehung entstehen organische Kelche wie bei Dahlien, Kamelien oder Seerosen.',
    natureExamples: 'Dahlie · Seerose · Kristallrosette · Blattwirbel',
    params: [
      {
        key: 'petals',
        label: 'Blätter n',
        min: 2,
        max: 11,
        step: 1,
        defaultValue: 6,
        decimals: 0,
      },
      {
        key: 'layers',
        label: 'Schichten',
        min: 3,
        max: 14,
        step: 1,
        defaultValue: 8,
        decimals: 0,
      },
      {
        key: 'twist',
        label: 'Drehung',
        min: 0,
        max: 2.4,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'openness',
        label: 'Öffnung',
        min: 0.25,
        max: 1.6,
        step: 0.05,
        defaultValue: 0.95,
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `r(θ) = cos(${Math.round(v.petals)}·θ)   ${Math.round(v.layers)} Schichten   Δφ=${v.twist.toFixed(2)}`,
    cameraPosition: [0, 8.8, 10.6],
    cameraTarget: [0, 0.25, 0],
  },
  {
    id: 'fourier',
    shortLabel: 'Fourier',
    title: 'Fourier-Reihe & Obertöne',
    subtitle: 'Zusammensetzung komplexer Wellen aus reinen Sinusschwingungen',
    natureNote:
      'Jede periodische Schwingung — vom Klang einer Geige bis zur Herzfrequenz — lässt sich als Summe einfacher Kreise und Sinustöne darstellen. Die Obertöne prägen die Klangfarbe.',
    natureExamples: 'Musikinstrumente · Akustik · Lichtspektren · Signalverarbeitung',
    params: [
      {
        key: 'amplitude',
        label: 'Amplitude A',
        min: 0.4,
        max: 2.0,
        step: 0.05,
        defaultValue: 1.25,
        decimals: 2,
      },
      {
        key: 'frequency',
        label: 'Grundton f₀',
        min: 0.5,
        max: 2.2,
        step: 0.05,
        defaultValue: 1.0,
        unit: '×',
        decimals: 2,
      },
      {
        key: 'helix',
        label: 'Raumtiefe',
        min: 0,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const active: string[] = [];
      for (let k = 1; k <= 8; k++) {
        const amp = v[`h${k}`] ?? 0;
        if (amp > 0.02) {
          active.push(`${amp.toFixed(2)}·sin(${k}ωt)`);
        }
      }
      const head = active.slice(0, 3).join(' + ');
      const suffix = active.length > 3 ? ` + … (${active.length} Töne)` : '';
      return active.length > 0 ? `y(t) = ${head}${suffix}` : 'y(t) = 0';
    },
    cameraPosition: [0.6, 3.6, 12.6],
    cameraTarget: [0.2, 0.05, 0],
  },
  {
    id: 'torusknot',
    shortLabel: 'Torusknoten',
    title: 'Torusknoten (p, q)',
    subtitle: 'Geschlossene topologische Bahnen auf der Oberfläche eines Torus',
    natureNote:
      'Zwei teilerfremde Zahlen p und q bestimmen, wie oft sich die Kurve um den Torus windet, bevor sie sich wieder schließt. Ähnliche Verschlingungen entstehen in DNA-Molekülen und Plasmaringen.',
    natureExamples: 'DNA-Supercoiling · Wirbelringe · Magnetfeldlinien · Topologie',
    params: [
      {
        key: 'p',
        label: 'Umläufe p',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'q',
        label: 'Windungen q',
        min: 1,
        max: 9,
        step: 1,
        defaultValue: 5,
        decimals: 0,
      },
      {
        key: 'tube',
        label: 'Stärke',
        min: 0.08,
        max: 0.3,
        step: 0.01,
        defaultValue: 0.17,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.75,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `T(${Math.round(v.p)}, ${Math.round(v.q)})   r(t) = (R + cos(${Math.round(v.q)}t)) · e^(i·${Math.round(v.p)}t)`,
    cameraPosition: [7.6, 6.2, 9.8],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'mobius',
    shortLabel: 'Möbius',
    title: 'Möbiusband & Torsion',
    subtitle: 'Einseitige, nicht-orientierbare Fläche mit kontinuierlicher Verwindung',
    natureNote:
      'Bei einer ungeraden Zahl an Halbdrehungen besitzt das Band nur eine einzige Seite und eine einzige Randkurve. Wandert man entlang der Mittellinie, kehrt man spiegelverkehrt zum Startpunkt zurück.',
    natureExamples: 'Topologie · Molekülbänder · Akustikwellen · Kristallsymmetrie',
    params: [
      {
        key: 'twists',
        label: 'Drehungen',
        min: 1,
        max: 5,
        step: 1,
        defaultValue: 1,
        decimals: 0,
      },
      {
        key: 'width',
        label: 'Breite',
        min: 0.55,
        max: 1.9,
        step: 0.05,
        defaultValue: 1.2,
        decimals: 2,
      },
      {
        key: 'ripple',
        label: 'Welligkeit',
        min: 0,
        max: 0.65,
        step: 0.02,
        defaultValue: 0.14,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.7,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const k = Math.round(v.twists);
      const side = k % 2 === 1 ? '1 Seite' : '2 Seiten';
      return `x = (R + s·cos(${k}t/2))·cos(t)   ·   ${side}`;
    },
    cameraPosition: [7.8, 5.9, 9.6],
    cameraTarget: [0, 0.05, 0],
  },
  {
    id: 'superformula',
    shortLabel: 'Superformel',
    title: 'Gielis 3D-Superformel',
    subtitle: 'Einheitliche Naturgleichung für Zellen, Sterne, Seeigel und Kristalle',
    natureNote:
      'Mit nur wenigen Exponenten verwandelt die Superformel eine Kugel fließend in Seesterne, Blütenkelche, Diatomeen oder facettierte Kristalle — ein mathematisches Grundmodell biologischer Formen.',
    natureExamples: 'Radiolarien · Seeigel · Diatomeen · Blütenkelche · Kristalle',
    params: [
      {
        key: 'symmetry',
        label: 'Symmetrie m',
        min: 2,
        max: 12,
        step: 1,
        defaultValue: 6,
        decimals: 0,
      },
      {
        key: 'n1',
        label: 'Krümmung n₁',
        min: 0.35,
        max: 3.2,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'n2',
        label: 'Schärfe n₂',
        min: 0.4,
        max: 3.6,
        step: 0.05,
        defaultValue: 1.85,
        decimals: 2,
      },
      {
        key: 'pulse',
        label: 'Atmung',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.75,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `r(θ) = (|cos(${Math.round(v.symmetry)}θ/4)|^${v.n2.toFixed(2)} + |sin(${Math.round(v.symmetry)}θ/4)|^${v.n2.toFixed(2)})^(−1/${v.n1.toFixed(2)})`,
    cameraPosition: [7.2, 5.4, 9.2],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'lsystem',
    shortLabel: 'Fraktalbaum',
    title: 'L-System & Fraktales Wachstum',
    subtitle: 'Selbstähnliche Verzweigungsregeln wie bei Bäumen, Farnen und Gefäßnetzen',
    natureNote:
      'Einfache rekursive Wachstumsregeln erzeugen hochkomplexe organische Kronen. Derselbe Verzweigungsbauplan prägt Laubbäume, Farnwedel, Flussdeltas und menschliche Lungenbläschen.',
    natureExamples: 'Bäume · Farne · Korallen · Blattadern · Flussdeltas',
    params: [
      {
        key: 'generations',
        label: 'Generationen',
        min: 2,
        max: 6,
        step: 1,
        defaultValue: 5,
        decimals: 0,
      },
      {
        key: 'angle',
        label: 'Astwinkel',
        min: 14,
        max: 52,
        step: 1,
        defaultValue: 28,
        unit: '°',
        decimals: 0,
      },
      {
        key: 'ratio',
        label: 'Wachstumsfaktor',
        min: 0.58,
        max: 0.82,
        step: 0.01,
        defaultValue: 0.72,
        decimals: 2,
      },
      {
        key: 'growth',
        label: 'Wachstum',
        min: 0.12,
        max: 1.0,
        step: 0.01,
        defaultValue: 1.0,
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `Lₙ = ${v.ratio.toFixed(2)}ⁿ · L₀   α = ${Math.round(v.angle)}°   n = ${Math.round(v.generations)}`,
    cameraPosition: [0.4, 3.8, 12.2],
    cameraTarget: [0, 0.55, 0],
  },
  {
    id: 'helix',
    shortLabel: 'DNA-Helix',
    title: 'Biologische Doppelhelix',
    subtitle: 'Gegenläufige Raumspiralen verbunden durch harmonische Basenpaare',
    natureNote:
      'Zwei antiparallele Stränge winden sich in konstantem Abstand umeinander. Durch die schraubensymmetrische Anordnung lassen sich Information und mechanische Stabilität auf kleinstem Raum vereinen.',
    natureExamples: 'DNA-Doppelhelix · Proteine · Rankpflanzen · Kollagen',
    params: [
      {
        key: 'turns',
        label: 'Windungen',
        min: 1.2,
        max: 4.5,
        step: 0.1,
        defaultValue: 2.6,
        decimals: 1,
      },
      {
        key: 'radius',
        label: 'Radius',
        min: 0.9,
        max: 2.3,
        step: 0.05,
        defaultValue: 1.55,
        decimals: 2,
      },
      {
        key: 'rungs',
        label: 'Basenpaare',
        min: 12,
        max: 48,
        step: 2,
        defaultValue: 30,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.7,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `P±(t) = (±${v.radius.toFixed(2)}·cos(t), h·t, ±${v.radius.toFixed(2)}·sin(t))   ${Math.round(v.rungs)} Paare`,
    cameraPosition: [7.8, 3.6, 9.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'hyperboloid',
    shortLabel: 'Hyperboloid',
    title: 'Einschaliges Hyperboloid',
    subtitle: 'Doppelt gekrümmte Regelfläche aufgebaut aus rein geraden Linien',
    natureNote:
      'Obwohl ein Hyperboloid geschwungen wirkt, besteht es vollständig aus geraden Stäben. In Natur und Architektur sorgt diese Geometrie für maximale Stabilität bei minimalem Materialaufwand.',
    natureExamples: 'Schukow-Türme · Kühltürme · Bambusgeflechte · Optik',
    params: [
      {
        key: 'twist',
        label: 'Verdrehung',
        min: 18,
        max: 162,
        step: 2,
        defaultValue: 112,
        unit: '°',
        decimals: 0,
      },
      {
        key: 'waist',
        label: 'Öffnung',
        min: 1.2,
        max: 3.1,
        step: 0.05,
        defaultValue: 2.35,
        decimals: 2,
      },
      {
        key: 'struts',
        label: 'Geraden',
        min: 16,
        max: 60,
        step: 2,
        defaultValue: 36,
        decimals: 0,
      },
      {
        key: 'height',
        label: 'Höhe',
        min: 2.8,
        max: 6.0,
        step: 0.1,
        defaultValue: 4.5,
        decimals: 1,
      },
    ],
    formatFormula: (v) =>
      `(x² + z²)/a² − y²/c² = 1   Δφ = ${Math.round(v.twist)}°   ${Math.round(v.struts)} Geraden`,
    cameraPosition: [8.6, 4.8, 9.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'platonic',
    shortLabel: 'Polyeder',
    title: 'Platonische & Geodätische Körper',
    subtitle: 'Reguläre Symmetriekörper, Dualgitter und kristalline Facetten',
    natureNote:
      'Die fünf platonischen Körper besitzen identische Flächen und Ecken — die reinste Symmetrie im dreidimensionalen Raum. Sie erscheinen in Kristallen, Virenkapsiden und mikroskopischen Algen.',
    natureExamples: 'Quarz & Pyrit · Radiolarien · Virenkapside · Fullerene',
    params: [
      {
        key: 'order',
        label: 'Grundform',
        min: 0,
        max: 3,
        step: 1,
        defaultValue: 2,
        decimals: 0,
      },
      {
        key: 'detail',
        label: 'Teilung',
        min: 0,
        max: 2,
        step: 1,
        defaultValue: 1,
        decimals: 0,
      },
      {
        key: 'dual',
        label: 'Dual-Gitter',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0.75,
        decimals: 2,
      },
      {
        key: 'explode',
        label: 'Spreizung',
        min: 0,
        max: 1.0,
        step: 0.02,
        defaultValue: 0.16,
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const names = ['Tetraeder', 'Oktaeder', 'Ikosaeder', 'Dodekaeder'];
      const name = names[Math.max(0, Math.min(3, Math.round(v.order)))];
      return `${name}   χ = E − K + F = 2   Detail ${Math.round(v.detail)}`;
    },
    cameraPosition: [6.8, 5.2, 8.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'pi',
    shortLabel: 'Pi (π)',
    title: 'Ermittlung der Kreiszahl π',
    subtitle: 'Fortlaufende Monte-Carlo-Simulation & Archimedes-Vielecke in Echtzeit',
    natureNote:
      'Zufällig gesetzte Punkte im Quadrat liefern über das Verhältnis von Treffern im Inkreis zur Gesamtzahl fortlaufend π ≈ 4 · (innen / gesamt). Gleichzeitig engen das ein- und das umbeschriebene Vieleck den exakten Wert ein.',
    natureExamples: 'Monte-Carlo-Verfahren · Archimedes-Methode · Stochastik · Geometrie',
    params: [
      {
        key: 'rate',
        label: 'Abtastrate',
        min: 10,
        max: 240,
        step: 10,
        defaultValue: 70,
        unit: '/s',
        decimals: 0,
      },
      {
        key: 'polygon',
        label: 'Vieleck n',
        min: 3,
        max: 64,
        step: 1,
        defaultValue: 10,
        decimals: 0,
      },
      {
        key: 'relief',
        label: 'Raumtiefe',
        min: 0,
        max: 1.8,
        step: 0.05,
        defaultValue: 0.72,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Drehung',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.45,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const n = Math.max(3, Math.round(v.polygon));
      const low = n * Math.sin(Math.PI / n);
      const high = n * Math.tan(Math.PI / n);
      return `π ≈ 4·(nᵢ/N)   ·   ${low.toFixed(4)} < π < ${high.toFixed(4)}   (n = ${n})`;
    },
    cameraPosition: [0.4, 8.8, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'growth',
    shortLabel: 'Wachstumskurven',
    title: 'Wachstumsfunktionen im Vergleich',
    subtitle: 'Linear, exponentiell, logistisch, logarithmisch und Gompertz im 3D-Raum',
    natureNote:
      'Gleiche Startwerte entwickeln sich je nach Gesetz völlig unterschiedlich: lineares Wachstum steigt konstant, exponentielles explodiert, logistisches und Gompertz-Wachstum sättigen an einer Kapazitätsgrenze L.',
    natureExamples: 'Populationsdynamik · Zinseszins · Lernen · Ausbreitung',
    params: [
      {
        key: 'rate',
        label: 'Rate k',
        min: 0.08,
        max: 0.65,
        step: 0.01,
        defaultValue: 0.32,
        decimals: 2,
      },
      {
        key: 'start',
        label: 'Startwert a',
        min: 0.4,
        max: 3.0,
        step: 0.1,
        defaultValue: 1.0,
        decimals: 1,
      },
      {
        key: 'limit',
        label: 'Grenze L',
        min: 6,
        max: 24,
        step: 0.5,
        defaultValue: 14,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Zeitfluss',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.6,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `f(t) = a·e^(${v.rate.toFixed(2)}t)   vs.   L/(1+e⁻ᵏᵗ)   (a=${v.start.toFixed(1)}, L=${v.limit.toFixed(0)})`,
    cameraPosition: [6.8, 5.4, 10.6],
    cameraTarget: [0, 0.3, 0],
  },
  {
    id: 'ulam',
    shortLabel: 'Ulam-Spirale',
    title: 'Ulam-Spirale & Primzahlen',
    subtitle: 'Räumliche Verteilung der Primzahlen auf einer Quadratspirale',
    natureNote:
      'Schreibt man die natürlichen Zahlen spiralförmig auf ein Gitter und hebt Primzahlen hervor, ordnen sie sich überraschend entlang langer Diagonalen an — ein offenes Mysterium der Zahlentheorie.',
    natureExamples: 'Primzahlen · Zahlentheorie · Quadratgitter · Diagonalmuster',
    params: [
      {
        key: 'size',
        label: 'Gittergröße',
        min: 19,
        max: 51,
        step: 2,
        defaultValue: 35,
        decimals: 0,
      },
      {
        key: 'height',
        label: 'Relief',
        min: 0.25,
        max: 2.2,
        step: 0.05,
        defaultValue: 1.15,
        decimals: 2,
      },
      {
        key: 'twist',
        label: 'Drehung',
        min: 0,
        max: 1.2,
        step: 0.05,
        defaultValue: 0.25,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Welle',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.6,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const s = Math.round(v.size);
      return `n = 1 … ${s * s}   ·   p ∈ ℙ hervorgehoben`;
    },
    cameraPosition: [0.4, 9.6, 8.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'rossler',
    shortLabel: 'Rössler',
    title: 'Rössler-Attraktor',
    subtitle: 'Chaotische Raumspirale mit charakteristischer Faltungsschleife',
    natureNote:
      'Als einfacheres Gegenstück zum Lorenz-System entwickelt, bildet der Rössler-Attraktor eine spiralförmige Bahn, die immer wieder nach oben ausschert und gefaltet ins Zentrum zurückkehrt.',
    natureExamples: 'Chemische Oszillationen · Chaostheorie · Dynamische Systeme',
    params: [
      {
        key: 'a',
        label: 'Parameter a',
        min: 0.1,
        max: 0.35,
        step: 0.01,
        defaultValue: 0.2,
        decimals: 2,
      },
      {
        key: 'b',
        label: 'Parameter b',
        min: 0.1,
        max: 0.45,
        step: 0.01,
        defaultValue: 0.2,
        decimals: 2,
      },
      {
        key: 'c',
        label: 'Parameter c',
        min: 3.5,
        max: 8.5,
        step: 0.1,
        defaultValue: 5.7,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Strömung',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 1.0,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `ẋ = −y−z   ẏ = x+${v.a.toFixed(2)}y   ż = ${v.b.toFixed(2)}+z(x−${v.c.toFixed(1)})`,
    cameraPosition: [7.6, 6.2, 10.6],
    cameraTarget: [0, 0.4, 0],
  },
  {
    id: 'aizawa',
    shortLabel: 'Aizawa',
    title: 'Aizawa-Attraktor',
    subtitle: 'Kugelförmiger Wirbelattraktor mit zentraler Polachse',
    natureNote:
      'Das dreidimensionale Differentialgleichungssystem erzeugt eine toroidale Wirbelstruktur mit einer polaren Durchströmung, deren feine Bahnen nie exakt aufeinander fallen.',
    natureExamples: 'Wirbelströmung · Plasmen · Nichtlineare Dynamik',
    params: [
      {
        key: 'a',
        label: 'Parameter a',
        min: 0.65,
        max: 1.15,
        step: 0.01,
        defaultValue: 0.95,
        decimals: 2,
      },
      {
        key: 'b',
        label: 'Parameter b',
        min: 0.45,
        max: 0.95,
        step: 0.01,
        defaultValue: 0.7,
        decimals: 2,
      },
      {
        key: 'e',
        label: 'Streckung e',
        min: 0.1,
        max: 0.45,
        step: 0.01,
        defaultValue: 0.25,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Strömung',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `a=${v.a.toFixed(2)}   b=${v.b.toFixed(2)}   e=${v.e.toFixed(2)}   (RK4-Bahn)`,
    cameraPosition: [7.8, 4.8, 9.6],
    cameraTarget: [0, 0.1, 0],
  },
  {
    id: 'pendulum',
    shortLabel: 'Doppelpendel',
    title: 'Chaotisches Doppelpendel',
    subtitle: 'Gekoppelte Lagrange-Mechanik mit leuchtender Bewegungsspur',
    natureNote:
      'Schon winzigste Abweichungen der Anfangswinkel führen nach wenigen Sekunden zu völlig anderen Flugbahnen. Das Doppelpendel ist das anschaulichste Symbol deterministischen Chaos.',
    natureExamples: 'Mechanik · Chaostheorie · Energieerhaltung',
    params: [
      {
        key: 'length2',
        label: 'Länge L₂',
        min: 0.6,
        max: 1.8,
        step: 0.05,
        defaultValue: 1.25,
        decimals: 2,
      },
      {
        key: 'mass2',
        label: 'Masse m₂',
        min: 0.4,
        max: 2.4,
        step: 0.1,
        defaultValue: 1.1,
        decimals: 1,
      },
      {
        key: 'gravity',
        label: 'Schwere g',
        min: 4.0,
        max: 16.0,
        step: 0.2,
        defaultValue: 9.8,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0.1,
        max: 2.0,
        step: 0.05,
        defaultValue: 1.0,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `L₂=${v.length2.toFixed(2)}   m₂=${v.mass2.toFixed(1)}   g=${v.gravity.toFixed(1)} m/s²`,
    cameraPosition: [0.4, 2.2, 10.6],
    cameraTarget: [0, -0.35, 0],
  },
  {
    id: 'barnsley',
    shortLabel: 'Barnsley-Farn',
    title: 'Barnsley-Farn (IFS-Fraktal)',
    subtitle: 'Botanische Selbstähnlichkeit aus vier affinen Transformationen',
    natureNote:
      'Nur vier einfache lineare Abbildungen mit festen Wahrscheinlichkeiten genügen, um ein täuschend echtes Farnblatt mit unendlich verschachtelten Fiederchen zu erzeugen.',
    natureExamples: 'Farnwedel · Fraktale Botanik · Iterierte Funktionen',
    params: [
      {
        key: 'density',
        label: 'Punkte',
        min: 1000,
        max: 3600,
        step: 200,
        defaultValue: 2400,
        decimals: 0,
      },
      {
        key: 'curl',
        label: 'Wölbung',
        min: -1.4,
        max: 1.8,
        step: 0.05,
        defaultValue: 0.55,
        decimals: 2,
      },
      {
        key: 'spread',
        label: 'Breite',
        min: 0.7,
        max: 1.6,
        step: 0.05,
        defaultValue: 1.05,
        decimals: 2,
      },
      {
        key: 'wind',
        label: 'Wind',
        min: 0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.65,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `xₙ₊₁ = Aᵢ·xₙ + bᵢ   (4 Abbildungen, N = ${Math.round(v.density)})`,
    cameraPosition: [3.2, 2.8, 10.4],
    cameraTarget: [0, 0.35, 0],
  },
  {
    id: 'mandelbrot',
    shortLabel: 'Mandelbrot',
    title: 'Mandelbrot & Julia (3D-Relief)',
    subtitle: 'Fluchtzeit-Landschaft der komplexen Iteration zₙ₊₁ = zₙ² + c',
    natureNote:
      'An der Grenze zwischen stabilen und divergierenden Punkten entfaltet sich unendliche Selbstähnlichkeit. Über das Relief werden die Iterationsstufen als dreidimensionale Gebirgsketten sichtbar.',
    natureExamples: 'Komplexe Dynamik · Fraktale · Grenzflächen',
    params: [
      {
        key: 'iterations',
        label: 'Iterationen',
        min: 14,
        max: 64,
        step: 2,
        defaultValue: 32,
        decimals: 0,
      },
      {
        key: 'relief',
        label: 'Höhenrelief',
        min: 0.4,
        max: 2.4,
        step: 0.05,
        defaultValue: 1.35,
        decimals: 2,
      },
      {
        key: 'juliaMode',
        label: 'Julia-Morph',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0,
        decimals: 2,
      },
      {
        key: 'juliaIm',
        label: 'Julia cᵢ',
        min: -0.9,
        max: 0.9,
        step: 0.02,
        defaultValue: 0.27,
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      v.juliaMode > 0.05
        ? `zₙ₊₁ = zₙ² + c   ·   Julia-Anteil ${Math.round(v.juliaMode * 100)} %`
        : `zₙ₊₁ = zₙ² + c   ·   ${Math.round(v.iterations)} Iterationen`,
    cameraPosition: [5.2, 6.8, 8.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'spirograph',
    shortLabel: 'Spirograph',
    title: 'Spirograph & Hypotrochoide',
    subtitle: 'Ornamentale Rollkurven eines im Kreis abrollenden Zahnrads',
    natureNote:
      'Ein Punkt auf einem kleineren Kreis, der innen an einem größeren abrollt, beschreibt geschlossene symmetrische Rosetten — ihre Spitzenanzahl folgt dem größten gemeinsamen Teiler von R und r.',
    natureExamples: 'Zahnradkurven · Ornamente · Planetenbahnen · Epizyklen',
    params: [
      {
        key: 'outerR',
        label: 'Außen R',
        min: 5,
        max: 12,
        step: 1,
        defaultValue: 9,
        decimals: 0,
      },
      {
        key: 'innerR',
        label: 'Innen r',
        min: 1,
        max: 8,
        step: 1,
        defaultValue: 4,
        decimals: 0,
      },
      {
        key: 'pen',
        label: 'Stift d',
        min: 0.4,
        max: 3.4,
        step: 0.1,
        defaultValue: 2.3,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `R=${Math.round(v.outerR)}   r=${Math.round(v.innerR)}   d=${v.pen.toFixed(1)}   (Hypotrochoide)`,
    cameraPosition: [0.4, 8.8, 8.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'chladni',
    shortLabel: 'Chladni',
    title: 'Chladnische Klangfiguren',
    subtitle: 'Knotenlinien stehender akustischer Schwingungen auf einer Platte',
    natureNote:
      'Feiner Sand wandert auf einer schwingenden Platte dorthin, wo die Auslenkung null ist. Bei jedem ganzzahligen Modenpaar (n, m) entsteht ein anderes symmetrisches Klangmuster.',
    natureExamples: 'Akustik · Musikinstrumente · Resonanz · Sandmuster',
    params: [
      {
        key: 'modeN',
        label: 'Modus n',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 2,
        decimals: 0,
      },
      {
        key: 'modeM',
        label: 'Modus m',
        min: 2,
        max: 8,
        step: 1,
        defaultValue: 5,
        decimals: 0,
      },
      {
        key: 'amp',
        label: 'Amplitude',
        min: 0.1,
        max: 1.4,
        step: 0.05,
        defaultValue: 0.55,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Frequenz',
        min: 0,
        max: 2.2,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `cos(${Math.round(v.modeN)}πx)·cos(${Math.round(v.modeM)}πy) − cos(${Math.round(v.modeM)}πx)·cos(${Math.round(v.modeN)}πy) = 0`,
    cameraPosition: [0.4, 8.2, 8.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'klein',
    shortLabel: 'Kleinsche Flasche',
    title: 'Kleinsche Flasche (Achter-Immersion)',
    subtitle: 'Geschlossene, einseitige Fläche ohne Innen und Außen',
    natureNote:
      'Anders als ein normaler Körper trennt die Kleinsche Flasche nicht zwischen Innen- und Außenseite. Erst im vierdimensionalen Raum ließe sie sich völlig ohne Selbstdurchdringung einbetten.',
    natureExamples: 'Topologie · Nicht-orientierbare Flächen · 4D-Geometrie',
    params: [
      {
        key: 'radius',
        label: 'Radius R',
        min: 1.6,
        max: 3.1,
        step: 0.05,
        defaultValue: 2.35,
        decimals: 2,
      },
      {
        key: 'twist',
        label: 'Verwindung',
        min: 0.5,
        max: 2.5,
        step: 0.1,
        defaultValue: 1.0,
        decimals: 1,
      },
      {
        key: 'ripple',
        label: 'Welle',
        min: 0,
        max: 0.55,
        step: 0.02,
        defaultValue: 0.12,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.65,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `R=${v.radius.toFixed(2)}   ·   χ = 0   ·   1 Seite, 0 Ränder`,
    cameraPosition: [7.6, 5.2, 9.4],
    cameraTarget: [0, 0.05, 0],
  },
  {
    id: 'tesseract',
    shortLabel: 'Tesserakt (4D)',
    title: 'Tesserakt & 4D-Projektion',
    subtitle: 'Vierdimensionaler Hyperwürfel stereografisch in den Raum projiziert',
    natureNote:
      'Ein Tesserakt besitzt 16 Ecken, 32 Kanten, 24 Quadrate und 8 Würfelzellen. Durch Rotation in den Ebenen XW und YZ scheint sich ein innerer Würfel fortwährend durch den äußeren zu stülpen.',
    natureExamples: '4D-Geometrie · Stereografische Projektion · Topologie',
    params: [
      {
        key: 'rotXW',
        label: 'XW-Drehung',
        min: 0,
        max: 2.2,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'rotYZ',
        label: 'YZ-Drehung',
        min: 0,
        max: 2.2,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'distance',
        label: 'Projektion d',
        min: 2.4,
        max: 5.5,
        step: 0.1,
        defaultValue: 3.4,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.75,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `16 Ecken · 32 Kanten · 24 Flächen · d = ${v.distance.toFixed(1)}`,
    cameraPosition: [6.8, 4.8, 8.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'galaxy',
    shortLabel: 'Spiralgalaxie',
    title: 'Logarithmische Spirale · Spiralgalaxie',
    subtitle: 'Idealisiert dargestellte Spiralarme und galaktischer Kern',
    natureNote:
      'Dichtewellen in rotierenden Scheibengalaxien formen konstante Steigungswinkel: Entlang logarithmischer Spiralen verdichtet sich Gas zu leuchtenden Sternentstehungsgebieten.',
    natureExamples: 'Milchstraße, Andromeda (M31), Whirlpool-Galaxie (M51)',
    params: [
      {
        key: 'arms',
        label: 'Spiralarme',
        min: 2,
        max: 6,
        step: 1,
        defaultValue: 2,
        decimals: 0,
      },
      {
        key: 'pitch',
        label: 'Steigung b',
        min: 0.14,
        max: 0.42,
        step: 0.01,
        defaultValue: 0.23,
        decimals: 2,
      },
      {
        key: 'bulge',
        label: 'Kernwulst',
        min: 0.25,
        max: 1.4,
        step: 0.05,
        defaultValue: 0.65,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Rotation',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `r(θ) = a · e^(${v.pitch.toFixed(2)}·θ) · ${Math.round(v.arms)} Arme`,
    cameraPosition: [5.4, 5.2, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'parker',
    shortLabel: 'Parker-Spirale',
    title: 'Archimedische Spirale · Parker-Spirale',
    subtitle: 'Sonnenwind und heliosphärische Magnetfeldlinien im Raum',
    natureNote:
      'Während die Sonne rotiert, strömt Plasma radial nach außen. Die eingefrorenen Magnetfeldlinien verdrillen sich dadurch zu einer gleichmäßigen archimedischen Spirale mit gewellter Stromschicht.',
    natureExamples: 'Solares Magnetfeld, Heliosphäre, Magnetosphären junger Sterne',
    params: [
      {
        key: 'wind',
        label: 'Sonnenwind v',
        min: 0.45,
        max: 2.2,
        step: 0.05,
        defaultValue: 1.05,
        decimals: 2,
      },
      {
        key: 'rotation',
        label: 'Rotation Ω',
        min: 0.5,
        max: 3.0,
        step: 0.1,
        defaultValue: 1.4,
        decimals: 1,
      },
      {
        key: 'tilt',
        label: 'Wellenneigung',
        min: 0,
        max: 1.2,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'streams',
        label: 'Feldlinien',
        min: 4,
        max: 16,
        step: 2,
        defaultValue: 8,
        decimals: 0,
      },
    ],
    formatFormula: (v) =>
      `r(θ) = (v/Ω)·θ · v = ${v.wind.toFixed(2)} · Ω = ${v.rotation.toFixed(1)}`,
    cameraPosition: [5.8, 5.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'inflation',
    shortLabel: 'Kosm. Inflation',
    title: 'Exponentialfunktion · Kosmische Inflation',
    subtitle: 'Explosives Wachstum des Skalenfaktors im frühen Universum',
    natureNote:
      'In Sekundenbruchteilen nach dem Urknall wuchs der Skalenfaktor a(t) um mindestens 60 e-Faltungen exponentiell an. Winzige Quantenfluktuationen wurden auf kosmische Dimensionen gedehnt.',
    natureExamples: 'Frühes Universum, De-Sitter-Raumzeit, Urknall-Horizontproblem',
    params: [
      {
        key: 'hubble',
        label: 'Hubble-Rate H',
        min: 0.45,
        max: 1.8,
        step: 0.05,
        defaultValue: 1.05,
        decimals: 2,
      },
      {
        key: 'efolds',
        label: 'e-Faltungen N',
        min: 2.0,
        max: 5.5,
        step: 0.1,
        defaultValue: 3.6,
        decimals: 1,
      },
      {
        key: 'curvature',
        label: 'Horizont-Ringe',
        min: 0.2,
        max: 1.5,
        step: 0.05,
        defaultValue: 0.7,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.8,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `a(t) = a₀ · e^(H·t) · H = ${v.hubble.toFixed(2)} · N = ${v.efolds.toFixed(1)}`,
    cameraPosition: [7.0, 4.2, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'expansion',
    shortLabel: 'Kosm. Expansion',
    title: 'Potenzfunktion · Kosmische Expansion',
    subtitle: 'Skalenfaktor a(t) ∝ tⁿ und Hubblesche Galaxienflucht',
    natureNote:
      'Im strahlungsdominierten Kosmos wächst der Raum mit t^(1/2), in der Materieära mit t^(2/3). Mitbewegte Galaxien entfernen sich proportional zu ihrem Abstand.',
    natureExamples: 'Friedmann-Gleichungen, Hubble-Lemaître-Gesetz, Rotverschiebung',
    params: [
      {
        key: 'exponent',
        label: 'Exponent n',
        min: 0.25,
        max: 1.5,
        step: 0.01,
        defaultValue: 0.67,
        decimals: 2,
      },
      {
        key: 'scale',
        label: 'Faktor a₀',
        min: 0.45,
        max: 1.6,
        step: 0.05,
        defaultValue: 1.0,
        decimals: 2,
      },
      {
        key: 'nodes',
        label: 'Galaxien',
        min: 24,
        max: 120,
        step: 4,
        defaultValue: 64,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.75,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `a(t) = ${v.scale.toFixed(2)} · t^(${v.exponent.toFixed(2)}) · v = H·d`,
    cameraPosition: [6.8, 4.4, 7.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'kepler',
    shortLabel: 'Kepler-Bahn',
    title: 'Ellipse · Keplersche Umlaufbahn',
    subtitle: 'Zweikörper-Umlaufbahn mit Brennpunkt und gleichen Flächenzeiten',
    natureNote:
      'Planeten, Kometen und Exoplaneten bewegen sich auf Ellipsen mit dem Zentralstern in einem Brennpunkt. Nahe der Periapsis steigt die Bahngeschwindigkeit, sodass der Fahrstrahl gleiche Flächen in gleichen Zeiten überstreicht.',
    natureExamples: 'Planetenbahnen, Halley-Komet, S-Sterne um Sagittarius A*',
    params: [
      {
        key: 'eccentricity',
        label: 'Exzentrizität e',
        min: 0.0,
        max: 0.82,
        step: 0.02,
        defaultValue: 0.58,
        decimals: 2,
      },
      {
        key: 'semiMajor',
        label: 'Halbachse a',
        min: 1.8,
        max: 4.0,
        step: 0.1,
        defaultValue: 3.1,
        decimals: 1,
      },
      {
        key: 'inclination',
        label: 'Neigung i',
        min: 0,
        max: 45,
        step: 1,
        defaultValue: 18,
        unit: '°',
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `r(ν) = a(1−e²)/(1+e·cos ν) · e = ${v.eccentricity.toFixed(2)} · a = ${v.semiMajor.toFixed(1)}`,
    cameraPosition: [5.6, 5.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'pulsation',
    shortLabel: 'Pulsation & RV',
    title: 'Sinusfunktion · Radialgeschwindigkeit & Pulsation',
    subtitle: 'Pulsierender Stern und sinusförmige Doppler-Verschiebung',
    natureNote:
      'Cepheiden atmen periodisch im Rhythmus einer Sinusfunktion. Zugleich verrät eine sinusförmige Radialgeschwindigkeitskurve unsichtbare Exoplaneten und Doppelsterne durch den Dopplereffekt.',
    natureExamples: 'Cepheiden-Veränderliche, 51 Pegasi b, Asteroseismologie',
    params: [
      {
        key: 'amplitude',
        label: 'Pulsation ΔR',
        min: 0.08,
        max: 0.65,
        step: 0.02,
        defaultValue: 0.34,
        decimals: 2,
      },
      {
        key: 'freq',
        label: 'Frequenz ω',
        min: 0.6,
        max: 3.5,
        step: 0.1,
        defaultValue: 1.6,
        decimals: 1,
      },
      {
        key: 'doppler',
        label: 'RV-Amplitude K',
        min: 0.3,
        max: 1.8,
        step: 0.05,
        defaultValue: 1.0,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `R(t) = R₀ + ${v.amplitude.toFixed(2)}·sin(${v.freq.toFixed(1)}t) · vᵣ = −K·sin(ωt)`,
    cameraPosition: [6.4, 3.8, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'lightcurve',
    shortLabel: 'Lichtkurven-FFT',
    title: 'Fourier-Transformation · Astronomische Lichtsignale',
    subtitle: 'Periodische Lichtkurve und ihr Frequenzspektrum im Vergleich',
    natureNote:
      'Sternbedeckungen, Pulsare und Rotationsmodulationen prägen der gemessenen Helligkeit Perioden auf. Die Fourier-Transformation zerlegt das Zeit-Signal in diskrete Spitzen im Leistungsspektrum.',
    natureExamples: 'Exoplaneten-Transits, Pulsar-Timing, TESS- & Kepler-Lichtkurven',
    params: [
      {
        key: 'period',
        label: 'Periode P',
        min: 1.0,
        max: 5.0,
        step: 0.1,
        defaultValue: 2.4,
        decimals: 1,
      },
      {
        key: 'harmonics',
        label: 'Obertöne',
        min: 1,
        max: 7,
        step: 1,
        defaultValue: 4,
        decimals: 0,
      },
      {
        key: 'noise',
        label: 'Rauschen σ',
        min: 0,
        max: 0.45,
        step: 0.02,
        defaultValue: 0.12,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `F(ω) = ∫ I(t)·e^(−iωt) dt · P = ${v.period.toFixed(1)} · ${Math.round(v.harmonics)} Moden`,
    cameraPosition: [6.6, 4.4, 7.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'cosmicfractal',
    shortLabel: 'Hierarch. Fraktal',
    title: 'Fraktale · Hierarchische kosmische Strukturen',
    subtitle: 'Selbstähnliche Verschachtelung von Haufen bis Superhaufen',
    natureNote:
      'Auf Skalen unterhalb von rund 100 Megaparsec ballt sich Materie hierarchisch: Sterne in Gruppen, Galaxien in Haufen und diese entlang selbstähnlicher Filamente mit gebrochener fraktaler Dimension.',
    natureExamples: 'Laniakea-Superhaufen, Galaxiengruppen, kosmische Korrelationsfunktion',
    params: [
      {
        key: 'depth',
        label: 'Tiefe',
        min: 1,
        max: 3,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'spread',
        label: 'Skalenfaktor',
        min: 0.32,
        max: 0.52,
        step: 0.01,
        defaultValue: 0.42,
        decimals: 2,
      },
      {
        key: 'twist',
        label: 'Verdrehung',
        min: 0,
        max: 1.2,
        step: 0.05,
        defaultValue: 0.35,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.65,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `D = ln N / ln(1/${v.spread.toFixed(2)}) · Tiefe ${Math.round(v.depth)}`,
    cameraPosition: [6.4, 4.6, 7.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'montecarlo',
    shortLabel: 'Strahlungstransport',
    title: 'Monte-Carlo-Verfahren · Strahlungstransport',
    subtitle: 'Stochastische Photonenstreuung durch dichte Sternatmosphären',
    natureNote:
      'Ein Photon aus dem Sonnenkern legt pro Schritt nur Millimeter zurück, bevor es zufällig gestreut wird. Erst nach unzähligen Zufallsschritten erreicht es nach Jahrtausenden die Photosphäre.',
    natureExamples: 'Sonneninneres, planetare Nebel, Staubstreuung in Molekülwolken',
    params: [
      {
        key: 'photons',
        label: 'Photonenpfade',
        min: 20,
        max: 110,
        step: 5,
        defaultValue: 65,
        decimals: 0,
      },
      {
        key: 'opacity',
        label: 'Opt. Dichte τ',
        min: 0.4,
        max: 3.5,
        step: 0.1,
        defaultValue: 1.6,
        decimals: 1,
      },
      {
        key: 'anisotropy',
        label: 'Streuung g',
        min: -0.5,
        max: 0.85,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `s = −(1/τ)·ln ξ · τ = ${v.opacity.toFixed(1)} · ${Math.round(v.photons)} Pfade`,
    cameraPosition: [5.8, 4.2, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'gaussian',
    shortLabel: 'Spektrallinien',
    title: 'Gaußsche Verteilung · Spektrallinien & Geschwindigkeiten',
    subtitle: 'Thermische Doppler-Verbreiterung und Maxwell-Verteilung',
    natureNote:
      'Heißes Gas bewegt sich thermisch ungeordnet nach der Maxwell-Boltzmann-Statistik. Die resultierende Doppler-Verschiebung verbreitert jede atomare Spektrallinie zu einer charakteristischen Gauß-Glocke.',
    natureExamples: 'Hα-Emissionslinien, interstellare Gaswolken, Sternatmosphären',
    params: [
      {
        key: 'sigma',
        label: 'Linienbreite σ',
        min: 0.25,
        max: 1.4,
        step: 0.05,
        defaultValue: 0.65,
        decimals: 2,
      },
      {
        key: 'shift',
        label: 'Doppler-Shift',
        min: -1.4,
        max: 1.4,
        step: 0.05,
        defaultValue: 0.0,
        decimals: 2,
      },
      {
        key: 'lines',
        label: 'Spektrallinien',
        min: 1,
        max: 4,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.7,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `I(v) = A·exp(−(v−${v.shift.toFixed(2)})² / (2·${v.sigma.toFixed(2)}²))`,
    cameraPosition: [6.4, 4.4, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'voronoi',
    shortLabel: 'Voronoi-Netz',
    title: 'Voronoi-Diagramm · Großräumige Materieverteilung',
    subtitle: 'Kosmische Leerräume (Voids) und Filamente im Raumnetz',
    natureNote:
      'Materie strömt aus unterdichten kosmischen Blasen heraus und sammelt sich an deren gemeinsamen Grenzflächen. Das entstehende Schwamm-Netzwerk gleicht einem dreidimensionalen Voronoi-Schaum.',
    natureExamples: 'Kosmischer Schaum, Boötes-Void, Sloan Great Wall',
    params: [
      {
        key: 'cells',
        label: 'Void-Zellen',
        min: 10,
        max: 30,
        step: 2,
        defaultValue: 18,
        decimals: 0,
      },
      {
        key: 'dispersion',
        label: 'Unordnung',
        min: 0.15,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.72,
        decimals: 2,
      },
      {
        key: 'filament',
        label: 'Netzstärke',
        min: 0.3,
        max: 1.4,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.55,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `Vᵢ = {x : d(x, pᵢ) ≤ d(x, pⱼ)} · ${Math.round(v.cells)} Voids`,
    cameraPosition: [6.4, 4.5, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'accretion',
    shortLabel: 'Akkretionsscheibe',
    title: 'Fluiddynamik · Sternentwicklung & Akkretionsscheibe',
    subtitle: 'Differentiell rotierende Scheibe, Magnetoturbulenz und polare Jets',
    natureNote:
      'Einfallendes Gas besitzt Drehimpuls und flacht zu einer keplerschen Plasmascheibe ab. Innere Schichten rotieren schneller als äußere, erhitzen sich durch Reibung und speisen gebündelte Jets entlang der Polachse.',
    natureExamples: 'Protoplanetare Scheiben, aktive Galaxienkerne, M87* & Cygnus X-1',
    params: [
      {
        key: 'spin',
        label: 'Scher-Tempo ω',
        min: 0.4,
        max: 2.4,
        step: 0.05,
        defaultValue: 1.25,
        decimals: 2,
      },
      {
        key: 'thickness',
        label: 'Scheibenhöhe',
        min: 0.15,
        max: 0.9,
        step: 0.05,
        defaultValue: 0.42,
        decimals: 2,
      },
      {
        key: 'jet',
        label: 'Jet-Stärke',
        min: 0,
        max: 1.5,
        step: 0.05,
        defaultValue: 0.9,
        decimals: 2,
      },
      {
        key: 'turbulence',
        label: 'Turbulenz',
        min: 0,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `ω(r) ∝ r^(−3/2) · Scherung ${v.spin.toFixed(2)}× · Jet ${Math.round(v.jet * 100)} %`,
    cameraPosition: [5.8, 3.6, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'galaxyform',
    shortLabel: 'Galaxienbildung',
    title: 'Partikelsysteme · Galaxienbildung',
    subtitle: 'Gravitativer Kollaps einer Gaswolke zu Balken und Spiralscheibe',
    natureNote:
      'Aus einer leicht rotierenden Urwolke stürzt Materie unter eigener Schwerkraft zusammen. Während sich senkrechte Bewegungen abbauen, bildet sich eine dünne Scheibe mit zentralem Balken und Gezeitenarmen.',
    natureExamples: 'IllustrisTNG-Simulationen, Balkenspiralgalaxien, Gezeitenarme',
    params: [
      {
        key: 'count',
        label: 'Sternpartikel',
        min: 600,
        max: 2400,
        step: 100,
        defaultValue: 1500,
        decimals: 0,
      },
      {
        key: 'collapse',
        label: 'Kollapsgrad',
        min: 0,
        max: 1.0,
        step: 0.02,
        defaultValue: 0.65,
        decimals: 2,
      },
      {
        key: 'bar',
        label: 'Balkenstärke',
        min: 0,
        max: 1.2,
        step: 0.05,
        defaultValue: 0.55,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `${Math.round(v.count)} Partikel · Kollaps ${Math.round(v.collapse * 100)} % · Balken ${v.bar.toFixed(2)}`,
    cameraPosition: [5.8, 4.5, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'nbody',
    shortLabel: 'N-Körper-System',
    title: 'Numerische DGL · N-Körper-Simulation',
    subtitle: 'Symplektische Integration wechselseitiger Gravitationskräfte',
    natureNote:
      'Schon ab drei gravitativ gekoppelten Körpern gibt es keine geschlossene Lösungsformel mehr. Ein zeitreversibles Verlet-Verfahren integriert alle Paar-Kräfte Schritt für Schritt bei erhaltener Energie.',
    natureExamples: 'Sternhaufen-Dynamik, Trapez im Orion, Mehrsternsysteme',
    params: [
      {
        key: 'bodies',
        label: 'Körper N',
        min: 3,
        max: 10,
        step: 1,
        defaultValue: 6,
        decimals: 0,
      },
      {
        key: 'gravity',
        label: 'Gravitation G',
        min: 0.4,
        max: 2.4,
        step: 0.05,
        defaultValue: 1.15,
        decimals: 2,
      },
      {
        key: 'softening',
        label: 'Glättung ε',
        min: 0.2,
        max: 1.0,
        step: 0.05,
        defaultValue: 0.45,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.95,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `r̈ᵢ = −G Σ mⱼ(rᵢ−rⱼ)/(|Δr|²+ε²)^(3/2) · N = ${Math.round(v.bodies)}`,
    cameraPosition: [6.4, 4.8, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'vectorfield',
    shortLabel: 'Vektorfelder',
    title: 'Vektorfelder · Gravitation und Magnetfelder',
    subtitle: 'Dreidimensionale Dipol-Magnetosphäre mit gerichteten Feldvektoren',
    natureNote:
      'Während Gravitationskräfte radial nach innen zeigen, winden sich magnetische Dipolfeldlinien von Pol zu Pol und bestimmen als Vektorfeld die Bahn geladener Teilchen im Weltraum.',
    natureExamples: 'Erdmagnetfeld, Pulsare, Jupiter-Magnetosphäre',
    params: [
      {
        key: 'dipole',
        label: 'Dipolmoment m',
        min: 0.4,
        max: 2.2,
        step: 0.05,
        defaultValue: 1.15,
        decimals: 2,
      },
      {
        key: 'density',
        label: 'Feldlinien',
        min: 6,
        max: 18,
        step: 2,
        defaultValue: 12,
        decimals: 0,
      },
      {
        key: 'tilt',
        label: 'Achsenneigung',
        min: 0,
        max: 45,
        step: 1,
        defaultValue: 20,
        unit: '°',
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.8,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `B(r) = (3(m·r̂)r̂ − m)/r³ · m = ${v.dipole.toFixed(2)} · Neigung ${Math.round(v.tilt)}°`,
    cameraPosition: [6.2, 4.0, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'geodesics',
    shortLabel: 'Raumzeit-Geodäten',
    title: 'Geodäten · Lichtbahnen in gekrümmter Raumzeit',
    subtitle: 'Gravitationslinsen und Flammsches Paraboloid um eine Masse',
    natureNote:
      'Licht folgt stets dem kürzesten Weg – einer Geodäte – durch die gekrümmte Raumzeit. Nahe einer kompakten Masse krümmt sich das Flammsche Paraboloid so stark, dass Strahlen abgelenkt oder auf der Photonensphäre gefangen werden.',
    natureExamples: 'Gravitationslinsen, Einsteinringe, Ereignishorizont Schwarzer Löcher',
    params: [
      {
        key: 'mass',
        label: 'Masse rₛ',
        min: 0.35,
        max: 1.45,
        step: 0.05,
        defaultValue: 0.85,
        decimals: 2,
      },
      {
        key: 'rays',
        label: 'Lichtstrahlen',
        min: 6,
        max: 20,
        step: 2,
        defaultValue: 12,
        decimals: 0,
      },
      {
        key: 'impact',
        label: 'Stoßparameter b',
        min: 0.6,
        max: 2.2,
        step: 0.05,
        defaultValue: 1.25,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `u″ + u = (3/2)·rₛ·u² · rₛ = ${v.mass.toFixed(2)} · b = ${v.impact.toFixed(2)}`,
    cameraPosition: [6.0, 4.8, 7.0],
    cameraTarget: [0, -0.35, 0],
  },
  {
    id: 'cmb',
    shortLabel: 'Hintergrundstrahlung',
    title: 'Kugelflächenfunktionen · Kosmische Hintergrundstrahlung',
    subtitle: 'Temperatur-Anisotropien Yₗᵐ auf der letzten Streufläche',
    natureNote:
      'Das älteste Licht des Universums trägt winzige Temperaturschwankungen von etwa 10⁻⁵ Kelvin. Entwickelt man diese Himmelskarte nach Kugelflächenfunktionen Yₗᵐ, enthüllt das Multipolspektrum Geometrie und Zusammensetzung des Kosmos.',
    natureExamples: 'Planck- & WMAP-Himmelskarte, akustische Oszillationen des frühen Kosmos',
    params: [
      {
        key: 'degreeL',
        label: 'Multipol l',
        min: 1,
        max: 9,
        step: 1,
        defaultValue: 5,
        decimals: 0,
      },
      {
        key: 'orderM',
        label: 'Ordnung m',
        min: 0,
        max: 7,
        step: 1,
        defaultValue: 3,
        decimals: 0,
      },
      {
        key: 'relief',
        label: 'Anisotropie ΔT',
        min: 0.05,
        max: 0.55,
        step: 0.02,
        defaultValue: 0.28,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.7,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const l = Math.round(v.degreeL);
      const m = Math.min(l, Math.round(v.orderM));
      return `ΔT/T(θ,φ) = aₗₘ·Y_${l}^${m}(θ,φ)`;
    },
    cameraPosition: [5.4, 3.8, 6.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'threebody',
    shortLabel: 'Dreikörperproblem',
    title: 'Dreikörperproblem · Periodische & Chaotische Bahnen',
    subtitle: 'Gravitative Choreographien und Instabilität dreier Massen',
    natureNote:
      'Schon drei wechselseitig angezogene Himmelskörper können hochsensible, chaotische Bahnen durchlaufen – oder auf exakt abgestimmten periodischen Figuren wie der Achter-Choreographie stabil tanzen.',
    natureExamples: 'Alpha Centauri, Hierarchische Dreifachsterne, Lagrange-Konfigurationen',
    params: [
      { key: 'massRatio', label: 'Massenverhältnis', min: 0.5, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'perturb', label: 'Chaos-Störung', min: 0.0, max: 0.45, step: 0.01, defaultValue: 0.04, decimals: 2 },
      { key: 'gravity', label: 'Gravitation G', min: 0.6, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r̈ᵢ = −G Σ mⱼ(rᵢ−rⱼ)/|rᵢ−rⱼ|³ · Störung ${v.perturb.toFixed(2)}`,
    cameraPosition: [5.8, 5.2, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'lagrange',
    shortLabel: 'Lagrange-Punkte',
    title: 'Lagrange-Punkte & Effektives Gravitationspotential',
    subtitle: 'Fünf Gleichgewichtspunkte L₁–L₅ im rotierenden Zweikörpersystem',
    natureNote:
      'Im mitrotierenden Bezugssystem zweier Himmelskörper überlagern sich Anziehungskraft und Zentrifugalpotential zu einer Sattellandschaft mit fünf stationären Lagrange-Punkten.',
    natureExamples: 'James-Webb-Teleskop (L₂), Jupiter-Trojaner (L₄/L₅), SOHO (L₁)',
    params: [
      { key: 'mu', label: 'Massenanteil μ', min: 0.05, max: 0.35, step: 0.01, defaultValue: 0.16, decimals: 2 },
      { key: 'depth', label: 'Potentialtiefe', min: 0.5, max: 1.8, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'omega', label: 'Rotation', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Φ_eff(r) = −(1−μ)/r₁ − μ/r₂ − ½ω²r² · μ = ${v.mu.toFixed(2)}`,
    cameraPosition: [6.2, 5.0, 7.0],
    cameraTarget: [0, -0.2, 0],
  },
  {
    id: 'resonance',
    shortLabel: 'Bahnresonanzen',
    title: 'Bahnresonanzen · Synchronisierte Planetenbahnen',
    subtitle: 'Geometrische Symmetrien ganzzahliger Umlaufverhältnisse',
    natureNote:
      'Stehen Umlaufzeiten in einfachen ganzzahligen Verhältnissen wie 2:1 oder 3:2, treffen sich die Planeten regelmäßig an denselben Bahnpunkten und zeichnen symmetrische Rosetten im Raum.',
    natureExamples: 'Jupitermonde Io–Europa–Ganymed (4:2:1), TRAPPIST-1, Neptun–Pluto (3:2)',
    params: [
      { key: 'ratioA', label: 'Innen-Takt p', min: 1, max: 5, step: 1, defaultValue: 2, decimals: 0 },
      { key: 'ratioB', label: 'Außen-Takt q', min: 2, max: 7, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'planets', label: 'Körper', min: 2, max: 4, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `T₁ : T₂ = ${Math.round(v.ratioA)} : ${Math.round(v.ratioB)} · ${Math.round(v.planets)} Planeten`,
    cameraPosition: [5.4, 5.8, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'precession',
    shortLabel: 'Periheldrehung',
    title: 'Periheldrehung · Relativistische Rosettenbahn',
    subtitle: 'Langsame Apsidendrehung in gekrümmter Raumzeit',
    natureNote:
      'Durch die Abweichung vom reinen 1/r²-Kraftgesetz in der Allgemeinen Relativitätstheorie schließt sich eine Planetenellipse nicht – das Perihel wandert pro Umlauf um Δφ vorwärts.',
    natureExamples: 'Merkur-Periheldrehung (43″/Jh.), Doppelpulsar PSR B1913+16, S2 um Sgr A*',
    params: [
      { key: 'eccentricity', label: 'Exzentrizität e', min: 0.2, max: 0.78, step: 0.02, defaultValue: 0.56, decimals: 2 },
      { key: 'shift', label: 'Drehung Δφ', min: 0.04, max: 0.45, step: 0.01, defaultValue: 0.18, decimals: 2 },
      { key: 'orbits', label: 'Umläufe', min: 4, max: 14, step: 1, defaultValue: 9, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r(θ) = p / (1 + ${v.eccentricity.toFixed(2)}·cos((1−${v.shift.toFixed(2)})θ))`,
    cameraPosition: [5.6, 5.4, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'hohmann',
    shortLabel: 'Hohmann & Swing-by',
    title: 'Hohmann-Transfer & Gravitations-Swing-by',
    subtitle: 'Energieoptimierte Übergangsbahn zwischen zwei Umlaufbahnen',
    natureNote:
      'Eine halbe Transferellipse berührt Ausgangs- und Zielbahn tangential mit minimalem Treibstoffbedarf; nahe einem massereichen Planeten lenkt zusätzlich ein Swing-by-Manöver die Sonde um.',
    natureExamples: 'Mars-Transferbahnen, Voyager Grand Tour, Cassini-Huygens',
    params: [
      { key: 'rInner', label: 'Innenbahn r₁', min: 0.9, max: 1.9, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'rOuter', label: 'Außenbahn r₂', min: 2.3, max: 3.8, step: 0.05, defaultValue: 3.25, decimals: 2 },
      { key: 'slingshot', label: 'Swing-by-Boost', min: 0, max: 1.0, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `a_T = (${v.rInner.toFixed(2)} + ${v.rOuter.toFixed(2)}) / 2 = ${((v.rInner + v.rOuter) / 2).toFixed(2)} AE`,
    cameraPosition: [5.6, 5.6, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'roche',
    shortLabel: 'Roche-Grenze',
    title: 'Gezeitenkräfte & Roche-Grenze',
    subtitle: 'Elongation und Zerfall eines Mondes im Gezeitenfeld',
    natureNote:
      'Unterschreitet ein locker gebundener Mond die Roche-Grenze seines Planeten, übersteigen die Gezeitenkräfte seine eigene Schwerkraft – er wird gedehnt und zu einem Ringsystem zerrissen.',
    natureExamples: 'Entstehung der Saturnringe, Komet Shoemaker-Levy 9, Phobos',
    params: [
      { key: 'distance', label: 'Abstand r / R_R', min: 0.65, max: 1.85, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'tidal', label: 'Gezeitenstärke', min: 0.3, max: 1.6, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `d_R ≈ 2,44·R·(ρ_M/ρ_m)^(1/3) · r = ${v.distance.toFixed(2)}·d_R`,
    cameraPosition: [5.8, 4.6, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'kerr',
    shortLabel: 'Kerr & Frame-Dragging',
    title: 'Kerr-Metrik & Lense-Thirring-Frame-Dragging',
    subtitle: 'Mitführung der Raumzeit durch ein rotierendes Schwarzes Loch',
    natureNote:
      'Ein rotierendes Schwarzes Loch reißt die Raumzeit innerhalb seiner abgeplatteten Ergosphäre mit sich. Selbst Licht und Teilchen werden unaufhaltsam in Drehrichtung mitgeschleppt.',
    natureExamples: 'Supermassereiches Schwarzes Loch M87*, Cygnus X-1, Quasare',
    params: [
      { key: 'spin', label: 'Kerr-Spin a*', min: 0.1, max: 0.99, step: 0.02, defaultValue: 0.88, decimals: 2 },
      { key: 'ergo', label: 'Ergosphäre', min: 0.5, max: 1.4, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'streams', label: 'Geodäten', min: 6, max: 16, step: 2, defaultValue: 10, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r_E(θ) = M + √(M² − a²cos²θ) · a* = ${v.spin.toFixed(2)}`,
    cameraPosition: [5.8, 4.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'gravwaves',
    shortLabel: 'Gravitationswellen',
    title: 'Gravitationswellen · Quadrupol-Raumzeitwelle',
    subtitle: 'Spiralende Ausbreitung von Raumzeitverzerrungen zweier Massen',
    natureNote:
      'Umkreisen sich zwei kompakte Objekte, strahlen sie periodische Krümmungswellen ab, die den Raum senkrecht zur Ausbreitungsrichtung wechselweise strecken und stauchen.',
    natureExamples: 'GW150914 (LIGO/Virgo), Doppelpulsare, LISA-Weltrauminterferometer',
    params: [
      { key: 'amplitude', label: 'Dehnung h', min: 0.15, max: 1.1, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'freq', label: 'Frequenz', min: 0.8, max: 3.5, step: 0.1, defaultValue: 2.0, decimals: 1 },
      { key: 'damping', label: '1/r-Abfall', min: 0.1, max: 0.6, step: 0.02, defaultValue: 0.25, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `h₊(r,t) ∝ (h₀/r)·cos(2φ − ωt) · h₀ = ${v.amplitude.toFixed(2)}`,
    cameraPosition: [6.4, 5.0, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'bhmerger',
    shortLabel: 'SL-Verschmelzung',
    title: 'Schwarze-Loch-Verschmelzung · Inspiral & Ringdown',
    subtitle: 'Annäherung, Verschmelzung und Ausschwingen zweier Horizonte',
    natureNote:
      'Durch Energieverlust via Gravitationswellen schrumpft der Abstand beider Schwarzen Löcher immer schneller (Inspiral), bis ein gemeinsamer Horizont entsteht und als Ringdown nachschwingt.',
    natureExamples: 'GW150914 (36 + 29 M☉), GW190521, Numerische Relativität',
    params: [
      { key: 'chirp', label: 'Chirp-Rate', min: 0.4, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'massRatio', label: 'Massen q', min: 0.35, max: 1.0, step: 0.05, defaultValue: 0.85, decimals: 2 },
      { key: 'ringdown', label: 'Ringdown-Welle', min: 0.2, max: 1.4, step: 0.05, defaultValue: 0.8, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `f(t) ∝ (t_c − t)^(−3/8) · q = ${v.massRatio.toFixed(2)}`,
    cameraPosition: [6.0, 4.8, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'timedilation',
    shortLabel: 'Zeitdilatation',
    title: 'Gravitative Zeitdilatation & Rotverschiebung',
    subtitle: 'Verlangsamter Uhren-Takt und Spaghettifizierung im Schwerefeld',
    natureNote:
      'Je tiefer eine Uhr im Gravitationstrichter sitzt, desto langsamer vergeht ihre Eigenzeit dτ gegenüber fernen Beobachtern. Zugleich verschiebt sich ausgesandtes Licht ins Rote und Gezeiten strecken Objekte radial.',
    natureExamples: 'GPS-Satellitenkorrektur, Pound-Rebka-Experiment, Ereignishorizont',
    params: [
      { key: 'mass', label: 'Kompaktheit rₛ', min: 0.35, max: 1.35, step: 0.05, defaultValue: 0.85, decimals: 2 },
      { key: 'depth', label: 'Trichtertiefe', min: 0.5, max: 1.6, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'speed', label: 'Uhren-Takt', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `dτ = dt·√(1 − rₛ/r) · rₛ = ${v.mass.toFixed(2)}`,
    cameraPosition: [6.0, 4.6, 6.8],
    cameraTarget: [0, -0.25, 0],
  },
  {
    id: 'galaxymerge',
    shortLabel: 'Galaxienkollision',
    title: 'Galaxienkollision & Gezeitenarme',
    subtitle: 'Gravitative Verschmelzung zweier Scheibengalaxien',
    natureNote:
      'Wenn zwei Galaxien kollidieren, stoßen einzelne Sterne fast nie zusammen – doch Gezeitenkräfte reißen gewaltige Sternströme und Antennenarme heraus, bevor die Kerne verschmelzen.',
    natureExamples: 'Antennen-Galaxien (NGC 4038/4039), Milchstraße–Andromeda (Milkomeda)',
    params: [
      { key: 'separation', label: 'Annäherung', min: 0, max: 1.0, step: 0.02, defaultValue: 0.52, decimals: 2 },
      { key: 'tidalTail', label: 'Gezeitenarme', min: 0.2, max: 1.5, step: 0.05, defaultValue: 0.9, decimals: 2 },
      { key: 'stars', label: 'Sternpartikel', min: 800, max: 2400, step: 100, defaultValue: 1600, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `${Math.round(v.stars)} Sterne · Phase ${Math.round(v.separation * 100)} % · Gezeit ${v.tidalTail.toFixed(2)}`,
    cameraPosition: [6.2, 4.6, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'darkmatter',
    shortLabel: 'Dunkle Materie (NFW)',
    title: 'Dunkle-Materie-Halo & Galaktische Rotationskurve',
    subtitle: 'NFW-Dichteprofil und flache Umlaufgeschwindigkeiten außen',
    natureNote:
      'Ohne dunkle Materie müsste die Bahngeschwindigkeit außen mit 1/√r abfallen. Ein ausgedehnter NFW-Halo hält die Rotationskurve auch weit außerhalb der sichtbaren Scheibe nahezu flach.',
    natureExamples: 'Vera-Rubin-Rotationskurven, NFW-Halos, Zwerggalaxien',
    params: [
      { key: 'haloMass', label: 'Halo-Anteil', min: 0.1, max: 1.8, step: 0.05, defaultValue: 1.1, decimals: 2 },
      { key: 'scaleR', label: 'Skalenradius rₛ', min: 0.5, max: 2.2, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ρ(r) = ρ₀ / ((r/rₛ)(1 + r/rₛ)²) · Halo ${v.haloMass.toFixed(2)}`,
    cameraPosition: [6.0, 4.2, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'plummer',
    shortLabel: 'Plummer-Sternhaufen',
    title: 'Plummer- & Sérsic-Dichteprofil · Kugelsternhaufen',
    subtitle: 'Selbstgravitierendes Sternsystem im Virialgleichgewicht',
    natureNote:
      'Kugelsternhaufen mit Hunderttausenden alten Sternen folgen dem weichen Plummer-Potential mit dichtem Kern und sanft abfallendem Halo.',
    natureExamples: 'Omega Centauri, Messier 13 (Herkuleshaufen), Kernbereiche elliptischer Galaxien',
    params: [
      { key: 'coreRadius', label: 'Kernradius a', min: 0.45, max: 1.65, step: 0.05, defaultValue: 0.9, decimals: 2 },
      { key: 'stars', label: 'Sterne', min: 500, max: 2200, step: 100, defaultValue: 1300, decimals: 0 },
      { key: 'sersic', label: 'Sérsic-Index n', min: 0.5, max: 4.0, step: 0.1, defaultValue: 1.8, decimals: 1 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.75, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ρ(r) ∝ (1 + r²/${v.coreRadius.toFixed(2)}²)^(−5/2) · ${Math.round(v.stars)} Sterne`,
    cameraPosition: [5.6, 3.8, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'friedmann',
    shortLabel: 'ΛCDM / Big Crunch / Rip',
    title: 'Friedmann-Gleichungen · ΛCDM, Big Crunch & Big Rip',
    subtitle: 'Drei kosmologische Schicksale im Vergleich der Skalenfaktoren',
    natureNote:
      'Materiedichte Ωₘ und dunkle Energie Ω_Λ bestimmen das Schicksal der Raumzeit: geschlossener Kollaps (Big Crunch), beschleunigtes ΛCDM-Universum oder extremes Zerreißen (Big Rip).',
    natureExamples: 'Planck-ΛCDM-Kosmologie, Dunkle Energie (w < −1), Kritische Dichte',
    params: [
      { key: 'omegaL', label: 'Dunkle Energie Ω_Λ', min: -0.4, max: 1.6, step: 0.05, defaultValue: 0.7, decimals: 2 },
      { key: 'omegaM', label: 'Materie Ωₘ', min: 0.1, max: 1.8, step: 0.05, defaultValue: 0.3, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `(ȧ/a)² = H₀²(Ωₘa⁻³ + Ω_Λ) · Ωₘ = ${v.omegaM.toFixed(2)} · Ω_Λ = ${v.omegaL.toFixed(2)}`,
    cameraPosition: [6.8, 4.2, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'spacetime',
    shortLabel: 'Lichtkegel-Diagramm',
    title: 'Raumzeitdiagramm · Lichtkegel & Ereignishorizont',
    subtitle: 'Kausale Struktur aus Zukunfts- und Vergangenheits-Lichtkegel',
    natureNote:
      'Da nichts schneller als Licht c reist, liegen alle kausal erreichbaren Ereignisse im Inneren des Doppel-Lichtkegels; jenseits davon trennen kosmologische Horizonte Signale für immer.',
    natureExamples: 'Minkowski-Raumzeit, Teilchen- & Ereignishorizont, Penrose-Diagramme',
    params: [
      { key: 'tilt', label: 'Horizont-Neigung', min: 0.5, max: 1.5, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'velocity', label: 'Weltlinie β = v/c', min: 0.0, max: 0.85, step: 0.02, defaultValue: 0.42, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.75, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ds² = −c²dt² + dx² + dy² · β = ${v.velocity.toFixed(2)}c`,
    cameraPosition: [5.8, 3.8, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'pulsar',
    shortLabel: 'Pulsar',
    title: 'Pulsarmodell · Rotierender Neutronenstern',
    subtitle: 'Geneigter magnetischer Dipol und periodische Strahlungskegel',
    natureNote:
      'Schnell rotierende Neutronensterne bündeln Synchrotronstrahlung entlang ihrer magnetischen Pole. Da Magnet- und Drehachse gegeneinander geneigt sind, überstreichen die Strahlen die Erde wie ein Leuchtturm.',
    natureExamples: 'Krabbennebel-Pulsar (PSR B0531+21), Millisekundenpulsare, Vela-Pulsar',
    params: [
      { key: 'tilt', label: 'Achsenneigung α', min: 5, max: 75, step: 1, defaultValue: 34, unit: '°', decimals: 0 },
      { key: 'beamWidth', label: 'Kegelöffnung', min: 0.18, max: 0.65, step: 0.02, defaultValue: 0.34, decimals: 2 },
      { key: 'spin', label: 'Drehzahl ω', min: 0.3, max: 3.0, step: 0.05, defaultValue: 1.35, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `α = ${Math.round(v.tilt)}° · ω = ${v.spin.toFixed(2)}× · B ≈ 10⁸ T`,
    cameraPosition: [5.8, 3.8, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'supernova',
    shortLabel: 'Supernova (Sedov)',
    title: 'Sedov-Taylor-Modell · Supernova-Stoßwelle',
    subtitle: 'Selbstähnliche Expansion der Explosionsfront R(t) ∝ t^(2/5)',
    natureNote:
      'Nach dem Kollaps eines massereichen Sterns treibt gewaltige Energie eine kugelförmige Stoßwelle ins interstellare Gas, deren Radius gemäß der Sedov-Taylor-Lösung mit t^(2/5) anwächst.',
    natureExamples: 'Cassiopeia A, Krebsnebel (M1), Tycho-Supernova (SN 1572)',
    params: [
      { key: 'energy', label: 'Energie E₀', min: 0.5, max: 2.0, step: 0.05, defaultValue: 1.15, decimals: 2 },
      { key: 'filaments', label: 'Ejekta-Filamente', min: 200, max: 1000, step: 50, defaultValue: 550, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `R(t) = (E₀/ρ₀)^(1/5)·t^(2/5) · E₀ = ${v.energy.toFixed(2)}`,
    cameraPosition: [5.8, 4.0, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'planck',
    shortLabel: 'Planck-Strahlung',
    title: 'Plancksches Strahlungsgesetz & Wiensche Verschiebung',
    subtitle: 'Schwarzkörperspektren B(λ, T) und T⁴-Stefan-Boltzmann-Anstieg',
    natureNote:
      'Heißere Sterne strahlen nicht nur nach Stefan-Boltzmann mit T⁴ gewaltig mehr Energie ab, sondern verschieben ihr Helligkeitsmaximum nach Wien auch zu kürzeren blauen Wellenlängen.',
    natureExamples: 'Sternfarben (O- bis M-Sterne), 2,725-K-Hintergrundstrahlung',
    params: [
      { key: 'tempMax', label: 'Max. Temp. T', min: 3500, max: 12000, step: 250, defaultValue: 7500, unit: ' K', decimals: 0 },
      { key: 'contrast', label: 'Leuchtkraft-Skala', min: 0.4, max: 1.5, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.5, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `λ_max·T = 2898 µm·K · T_max = ${Math.round(v.tempMax)} K`,
    cameraPosition: [6.4, 4.5, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'hrd',
    shortLabel: 'HR-Diagramm (3D)',
    title: 'Hertzsprung-Russell-Diagramm & Entwicklungspfade',
    subtitle: 'Hauptreihe, Rote Riesen, Überriesen und Weiße Zwerge im 3D-Raum',
    natureNote:
      'Trägt man Oberflächentemperatur, Leuchtkraft und Sternradius gegeneinander auf, ordnen sich über 90 % aller Sterne entlang der schmalen Hauptreihe, während alternde Sterne zu Riesen und Weißen Zwergen abbiegen.',
    natureExamples: 'Gaia-DR3-Sternpopulation, Sonne (G2V), Betelgeuse, Sirius B',
    params: [
      { key: 'stars', label: 'Sterne', min: 400, max: 1800, step: 100, defaultValue: 1100, decimals: 0 },
      { key: 'ageSpread', label: 'Riesenast-Anteil', min: 0.1, max: 1.0, step: 0.05, defaultValue: 0.5, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.55, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `L = 4πR²σT⁴ · L ∝ M^3,5 · ${Math.round(v.stars)} Sterne`,
    cameraPosition: [6.4, 4.2, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'saturnrings',
    shortLabel: 'Saturnringe & Lücken',
    title: 'Saturnring-Modell & Kirkwood-Resonanzlücken',
    subtitle: 'Tausende Ringpartikel mit gravitativen Resonanzlücken',
    natureNote:
      'Wo die Umlaufzeit von Ring- oder Asteroidenteilchen in exakter Resonanz zu einem Mond oder Jupiter steht, werden Partikel langfristig herausgestreut – es entstehen scharfe Teilungen wie die Cassini- und Kirkwood-Lücken.',
    natureExamples: 'Saturnringe & Cassini-Teilung, Schäfermonde, Hauptgürtel-Kirkwood-Lücken',
    params: [
      { key: 'particles', label: 'Ringpartikel', min: 600, max: 2400, step: 100, defaultValue: 1600, decimals: 0 },
      { key: 'gapWidth', label: 'Resonanzlücke', min: 0.08, max: 0.55, step: 0.02, defaultValue: 0.28, decimals: 2 },
      { key: 'tilt', label: 'Neigung', min: 5, max: 35, step: 1, defaultValue: 22, unit: '°', decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ω(r) = √(GM/r³) · Lückenbreite ${v.gapWidth.toFixed(2)}`,
    cameraPosition: [5.6, 4.4, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'retrograde',
    shortLabel: 'Retrograde Schleife',
    title: 'Retrograde Planetenbewegung & Epizykel',
    subtitle: 'Scheinbare Rückwärts-Schleifenbahn durch Überholen auf Innenbahn',
    natureNote:
      'Wenn die schnellere Erde einen äußeren Planeten wie Mars überholt, wandert die Sichtlinie am fernen Sternhimmel kurzzeitig rückwärts und zeichnet eine charakteristische Schleife.',
    natureExamples: 'Mars-Oppositionsschleifen, Ptolemäisches Epizykelmodell, Kopernikanische Wende',
    params: [
      { key: 'outerR', label: 'Außenradius', min: 2.0, max: 3.4, step: 0.1, defaultValue: 2.6, decimals: 1 },
      { key: 'ratio', label: 'Umlaufverhältnis', min: 1.4, max: 3.2, step: 0.1, defaultValue: 1.9, decimals: 1 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r_rel(t) = r₂(t) − r₁(t) · ω₁/ω₂ = ${v.ratio.toFixed(1)}`,
    cameraPosition: [6.0, 5.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'eclipse',
    shortLabel: 'Finsternis & Mondphasen',
    title: 'Sonnen- & Mondfinsternis · Kern- und Halbschatten',
    subtitle: 'Geometrie von Umbra, Penumbra und beleuchteten Mondphasen',
    natureNote:
      'Nur wenn der um ~5° geneigte Mondlauf genau bei Neu- oder Vollmond die Ekliptikebene kreuzt (Knotenlinie), trifft der schmale Kernschattenkegel (Umbra) die Erde oder den Mond.',
    natureExamples: 'Totale Sonnenfinsternis, Blutmond, Saroszyklus',
    params: [
      { key: 'tilt', label: 'Bahnneigung', min: 0, max: 18, step: 1, defaultValue: 5, unit: '°', decimals: 0 },
      { key: 'moonDist', label: 'Mondabstand', min: 1.2, max: 2.4, step: 0.05, defaultValue: 1.75, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Neigung ${Math.round(v.tilt)}° · d_Mond = ${v.moonDist.toFixed(2)} · Umbra + Penumbra`,
    cameraPosition: [5.8, 4.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'analemma',
    shortLabel: 'Analemma & Präzession',
    title: 'Analemma, Achsenpräzession & Milanković-Zyklen',
    subtitle: 'Achtförmige Sonnenbahn durch Achsneigung und Exzentrizität',
    natureNote:
      'Fotografiert man die Sonne ein Jahr lang immer zur selben Uhrzeit, beschreibt sie eine asymmetrische Acht: Die vertikale Ausdehnung stammt von der Achsneigung, die Breite von der Ellipsenbahn.',
    natureExamples: 'Solares Analemma, 25.800-Jahre-Präzession der Erdachse, Eiszeit-Zyklen',
    params: [
      { key: 'axialTilt', label: 'Achsneigung ε', min: 10, max: 40, step: 1, defaultValue: 23, unit: '°', decimals: 0 },
      { key: 'eccentricity', label: 'Exzentrizität e', min: 0.0, max: 0.45, step: 0.02, defaultValue: 0.16, decimals: 2 },
      { key: 'precess', label: 'Präzession', min: 0.0, max: 1.5, step: 0.05, defaultValue: 0.65, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ε = ${Math.round(v.axialTilt)}° · e = ${v.eccentricity.toFixed(2)} · Zeitgleichung`,
    cameraPosition: [5.8, 4.0, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'alfven',
    shortLabel: 'Alfvén-Wellen',
    title: 'Magnetohydrodynamik · Alfvén-Wellen & Magnetosphäre',
    subtitle: 'Transversale Plasmaschwingungen entlang gespannter Magnetfeldlinien',
    natureNote:
      'Magnetfeldlinien im Plasma verhalten sich wie gespannte Saiten: Störungen durch den Sonnenwind lassen transversale Alfvén-Wellen mit Geschwindigkeit v_A = B/√(μ₀ρ) an der Magnetosphäre entlanglaufen.',
    natureExamples: 'Sonnenkorona-Heizung, Erdmagnetosphäre, Polarlichter',
    params: [
      { key: 'amplitude', label: 'Wellenamplitude', min: 0.1, max: 0.75, step: 0.02, defaultValue: 0.38, decimals: 2 },
      { key: 'tension', label: 'Feldspannung B', min: 0.5, max: 2.5, step: 0.05, defaultValue: 1.3, decimals: 2 },
      { key: 'fluxTubes', label: 'Flussröhren', min: 4, max: 14, step: 2, defaultValue: 8, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `v_A = B / √(μ₀ρ) · B = ${v.tension.toFixed(2)} · ${Math.round(v.fluxTubes)} Röhren`,
    cameraPosition: [6.2, 4.2, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'kelvinhelmholtz',
    shortLabel: 'Kelvin-Helmholtz',
    title: 'Kelvin-Helmholtz- & Rayleigh-Taylor-Instabilität',
    subtitle: 'Wellenförmige Scherwirbel an kosmischen Plasmagrenzen',
    natureNote:
      'Strömen zwei kosmische Plasmaschichten mit unterschiedlicher Geschwindigkeit aneinander vorbei, rollt sich die Grenzfläche durch Scherspannung in charakteristische Kelvin-Helmholtz-Wirbelwellen auf.',
    natureExamples: 'Jupiters Wolkenbänder, Kometenschweife, Magnetopausen-Grenzschicht',
    params: [
      { key: 'shear', label: 'Scherung Δv', min: 0.4, max: 2.2, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'waves', label: 'Wirbelzahl', min: 2, max: 6, step: 1, defaultValue: 4, decimals: 0 },
      { key: 'curl', label: 'Aufrollung', min: 0.15, max: 0.9, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Δv = ${v.shear.toFixed(2)} · ${Math.round(v.waves)} Scherwirbel · MHD-Grenzschicht`,
    cameraPosition: [6.2, 4.2, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'cme',
    shortLabel: 'Koronaler Auswurf',
    title: 'Koronaler Massenauswurf & Magnetische Rekonnexion',
    subtitle: 'Aufbrechen verdrillter Feldlinien und expandierende Plasmawolke',
    natureNote:
      'Verdrillte magnetische Flussseile in der Sonnenkorona schnellen durch magnetische Rekonnexion plötzlich auf, verändern ihre Topologie und schleudern Milliarden Tonnen Plasma ins All.',
    natureExamples: 'Sonnenstürme (CMEs), Solardynamo & Sonnenfleckenzyklus, Polarlichter',
    params: [
      { key: 'twist', label: 'Verdrillung', min: 0.4, max: 2.5, step: 0.05, defaultValue: 1.35, decimals: 2 },
      { key: 'eruption', label: 'Ausbruch', min: 0.2, max: 1.6, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `∇×B = μ₀J · Drill ${v.twist.toFixed(2)} · Eruption ${Math.round(v.eruption * 100)} %`,
    cameraPosition: [6.0, 4.2, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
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
      const regime = v.energy < v.barrierV ? 'Tunneln e^(−2κa)' : 'Resonanz E > V₀';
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
      `Cₘ·dV/dt = −ΣI_ion · ${Math.round(v.nodes)} Schnürringe · Spitze ≈ +${Math.round(v.stimulus * 34)} mV`,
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
    cameraPosition: [4.8, 3.9, 5.4],
    cameraTarget: [0, 0, 0],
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

export const PATTERN_MAP: Record<PatternId, PatternDef> = Object.fromEntries(
  PATTERNS.map((p) => [p.id, p])
) as Record<PatternId, PatternDef>;

export type AllPatternValues = Record<PatternId, Record<string, number>>;

export function createDefaultValues(): AllPatternValues {
  const result = {} as AllPatternValues;
  for (const p of PATTERNS) {
    const vals: Record<string, number> = {};
    for (const param of p.params) {
      vals[param.key] = param.defaultValue;
    }
    if (p.id === 'fourier') {
      // Classic rich odd-harmonic square wave starter
      FOURIER_PRESETS[1].harmonics.forEach((amp, idx) => {
        vals[`h${idx + 1}`] = amp;
      });
    }
    result[p.id] = vals;
  }
  return result;
}
