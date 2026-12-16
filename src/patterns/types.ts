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
  | 'tesseract';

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
