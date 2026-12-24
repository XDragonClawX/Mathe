import { PatternDef } from '../schema';
import { readPrimeFilter } from '../primeFilter';
import { seriesTerms } from '../fourierSeries';
import { BOUND_FROM, countError, errorMode, farZoom, formatInt, offsetLi, primePi, riemannBound, viewLimit } from '../primeCounting';

export const CORE_MATH_PATTERNS: PatternDef[] = [
  {
    id: 'fibonacci',
    shortLabel: 'Fibonacci',
    title: 'Phyllotaxis & Goldener Winkel',
    subtitle: 'Spiralmuster in Sonnenblumen und Zapfen',
    natureNote:
      'Im Modell sitzt jeder neue Kern etwas weiter außen und um etwa 137,5° versetzt. So füllen die Kerne die Lücken zwischen ihren Nachbarn. Folgst du den Reihen benachbarter Kerne, siehst du Spiralen in beide Richtungen. Stell den Winkel auf 135°. Jetzt zeigt jeder achte Kern in dieselbe Richtung. Erkennst du die acht Speichen?',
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
    cameraPosition: [0, 16.4, 15.7],
    cameraTarget: [0, 0.1, 0],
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
      `r(θ) = r₀ · e^(${v.growth.toFixed(3)}·θ)`,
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
    cameraPosition: [0.5, 5.3, 16.6],
    cameraTarget: [0, 0.65, 0],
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
      `u(θ) = |cos(${Math.round(v.petals)}θ/2)|   ${Math.round(v.layers)} Schichten   Δφ=${(v.twist * Math.PI / v.petals).toFixed(2)} rad`,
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
        key: 'terms',
        label: 'Rechteck-Glieder (0 = eigene Töne)',
        min: 0,
        max: 50,
        step: 1,
        defaultValue: 0,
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
    formatFormula: (v) => {
      const terms = seriesTerms(v);
      if (terms > 0) {
        const last = 2 * terms - 1;
        return `y(t) = Σ sin(kωt)/k   k = ${terms > 3 ? `1, 3, …, ${last}` : [1, 3, 5].slice(0, terms).join(', ')}`;
      }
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
      `P(t,δ) = (R cos(t+δ), h·t, R sin(t+δ))   R=${v.radius.toFixed(2)}   δ=0 oder 2,41 rad`,
    cameraPosition: [9.2, 4.4, 11.6],
    cameraTarget: [0, 0.38, 0],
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
    id: 'piRoll',
    shortLabel: 'Pi: Abroll-Kreis',
    title: 'Kreiszahl π · Stufe 1: Abrollen',
    subtitle: 'Wie oft passt der Durchmesser D auf den Kreisumfang U?',
    natureNote:
      'Rollt ein Kreis genau einmal ab, überstreicht sein Rand die Strecke U = π · D. Unabhängig davon, wie groß D gewählt wird, bleibt das Verhältnis U / D immer exakt gleich: drei volle Durchmesser plus ein kurzes Stück von etwa 0,1416 D.',
    natureExamples: 'Radumfang · Maßband · Fahrradcomputer · Bogenmaß',
    params: [
      {
        key: 'roll',
        label: 'Abrollen',
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 0.78,
        decimals: 2,
      },
      {
        key: 'diameter',
        label: 'Durchmesser D',
        min: 0.5,
        max: 2.0,
        step: 0.05,
        defaultValue: 1.0,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2.0,
        step: 0.1,
        defaultValue: 0.45,
        unit: '×',
        decimals: 1,
      },
    ],
    formatFormula: (v) => {
      const d = v.diameter ?? 1.0;
      const u = Math.PI * d;
      return `U = π · D   ·   ${u.toFixed(3)} / ${d.toFixed(2)} = 3,1416`;
    },
    cameraPosition: [0.35, 0.12, 9.2],
    cameraTarget: [0.35, 0.12, 0],
  },
  {
    id: 'pi',
    shortLabel: 'Pi: Archimedes-Zange',
    title: 'Kreiszahl π · Stufe 2: Archimedes-Zange',
    subtitle: 'Deterministische Einschließung zwischen ein- und umbeschriebenem n-Eck',
    natureNote:
      'Ohne Zufall und Taschenrechner schnürt Archimedes den Kreisumfang zwischen einem inneren (Untergrenze) und einem äußeren (Obergrenze) regelmäßigen n-Eck ein. Auf der Zahlengerade darunter schrumpft das Intervall sichtbar um π zusammen.',
    natureExamples: 'Archimedes-Methode · Grenzwert · Intervallschachtelung',
    params: [
      {
        key: 'polygon',
        label: 'Ecken n',
        min: 3,
        max: 96,
        step: 1,
        defaultValue: 6,
        decimals: 0,
      },
      {
        key: 'focus',
        label: 'Einzelsegment',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'diameter',
        label: 'Durchmesser D',
        min: 0.5,
        max: 2.0,
        step: 0.05,
        defaultValue: 1.0,
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const n = Math.max(3, Math.round(v.polygon));
      const low = n * Math.sin(Math.PI / n);
      const high = n * Math.tan(Math.PI / n);
      return `${low.toFixed(4)} < π < ${high.toFixed(4)}   (n = ${n})`;
    },
    cameraPosition: [0, -0.15, 10.6],
    cameraTarget: [0, -0.15, 0],
  },
  {
    id: 'piArea',
    shortLabel: 'Pi: Fläche & Zufall',
    title: 'Kreiszahl π · Stufe 3: Fläche & Viertelquadrat',
    subtitle: 'Entfaltete Kuchenstücke (A = π·r²) oder Monte-Carlo-Schätzung im Viertelquadrat',
    natureNote:
      'Je feiner die Kuchenstücke sind, desto näher kommt die Figur einem Rechteck der Breite π·r und Höhe r. Im getrennten Viertelquadrat-Modus schätzen gleichmäßig verteilte Zufallspunkte den Anteil π/4.',
    natureExamples: 'Kreisfläche · Flächenzerlegung · Monte-Carlo-Verfahren',
    params: [
      {
        key: 'mode',
        label: 'Modus (0 = Sektoren, 1 = Zufall)',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'slices',
        label: 'Kuchenstücke n',
        min: 6,
        max: 64,
        step: 2,
        defaultValue: 16,
        decimals: 0,
      },
      {
        key: 'unfold',
        label: 'Entfalten',
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 0.78,
        decimals: 2,
      },
      {
        key: 'rate',
        label: 'Abtastrate',
        min: 10,
        max: 240,
        step: 10,
        defaultValue: 60,
        unit: '/s',
        decimals: 0,
      },
    ],
    formatFormula: (v) =>
      (v.mode ?? 0) >= 0.5
        ? 'A_Viertel / A_Quadrat = π / 4   →   π ≈ 4 · (Treffer / Gesamt)'
        : 'A = π · r² ≈ Breite · Höhe',
    cameraPosition: [0.35, -0.05, 9.8],
    cameraTarget: [0.35, -0.05, 0],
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
      `E(t) = ${v.start.toFixed(1)}·e^(${v.rate.toFixed(2)}t)   G(t) = ${v.start.toFixed(1)} + ${(3.8 * v.rate).toFixed(3)}t   L=${v.limit.toFixed(1)}`,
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
      const total = s * s;
      const { mode, factor } = readPrimeFilter(v);
      if (mode === 1) return `n ≤ ${total}   ·   Filter: Vielfache von ${factor}`;
      if (mode === 2) return `n ≤ ${total}   ·   Filter: Zwillinge (p, p + 2)`;
      return `n = 1 … ${total}   ·   p ∈ ℙ hervorgehoben`;
    },
    cameraPosition: [0.4, 9.6, 8.6],
    cameraTarget: [0, 0.2, 0],
  },
  {
    id: 'sieve',
    shortLabel: 'Primzahl-Sieb',
    title: 'Sieb des Eratosthenes (3D)',
    subtitle: 'Schrittweises Aussieben aller Vielfachen bis √N',
    natureNote:
      'Das älteste systematische Verfahren zur Primzahlsuche: Man streicht der Reihe nach alle Vielfachen von 2, 3, 5, 7, … weg. Sobald ein Faktor größer als √N ist, sind automatisch alle übrig gebliebenen Zahlen prim.',
    natureExamples: 'Primzahlen · Eratosthenes · Teilerwellen · Kryptografie',
    params: [
      {
        key: 'limit',
        label: 'Obergrenze N',
        min: 36,
        max: 400,
        step: 4,
        defaultValue: 100,
        decimals: 0,
      },
      {
        key: 'primeStep',
        label: 'Siebschritt p (0 = Auto)',
        min: 0,
        max: 20,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'layout',
        label: 'Raster ↔ Spirale',
        min: 0,
        max: 1,
        step: 0.05,
        defaultValue: 0,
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
      const n = Math.max(36, Math.min(400, Math.round(v.limit ?? 100)));
      const { mode, factor } = readPrimeFilter(v);
      if (mode === 1) {
        return `N = ${n}  ·  Filter: p = ${factor}  ·  ${Math.floor(n / factor)} Vielfache`;
      }
      if (mode === 2) {
        return `N = ${n}  ·  Filter: Primzahlzwillinge (p, p + 2)`;
      }
      const root = Math.floor(Math.sqrt(n));
      const pStep = Math.round(v.primeStep ?? 0);
      const isComposite = new Uint8Array(n + 1);
      isComposite[0] = 1;
      isComposite[1] = 1;
      const cap = pStep === 0 ? root : Math.min(root, pStep);
      for (let p = 2; p <= cap; p++) {
        if (!isComposite[p]) {
          for (let m = p * p; m <= n; m += p) isComposite[m] = 1;
        }
      }
      let remaining = 0;
      for (let k = 2; k <= n; k++) if (!isComposite[k]) remaining++;
      const stepText = pStep === 0 ? `Auto bis √N = ${root}` : `p ≤ ${pStep} (√N ≈ ${Math.sqrt(n).toFixed(1)})`;
      return `N = ${n}  ·  ${stepText}  ·  ${remaining} ${pStep === 0 || pStep >= root ? 'Primzahlen' : 'übrig'}`;
    },
    cameraPosition: [0.0, 9.2, 8.8],
    cameraTarget: [0, 0.0, 0.2],
  },
  {
    id: 'primeCount',
    shortLabel: 'Primzahl-Treppe',
    title: 'Primzahlsatz & Teiler-Säulen',
    subtitle: 'Stufenfunktion π(x), Näherungen x/ln(x) & Li(x) und Teileranzahl d(n)',
    natureNote:
      'Im Kleinen wirken Primzahlen sprunghaft und unberechenbar – im Großen schmiegt sich ihre Anzahl π(x) jedoch erstaunlich exakt an die glatten Kurven x / ln(x) und Li(x) an. Darunter zeigen die Teiler-Säulen sofort, warum Primzahlen genau zwei Teiler haben.',
    natureExamples: 'Primzahlsatz · Teileranzahl d(n) · Primzahlzwillinge · Li(x)',
    params: [
      {
        key: 'limit',
        label: 'Bereich N',
        min: 40,
        max: 180,
        step: 10,
        defaultValue: 100,
        decimals: 0,
      },
      {
        key: 'far',
        label: 'Weitblick (0 = nah, 4 = ×10.000)',
        min: 0,
        max: 4,
        step: 0.02,
        defaultValue: 0,
        decimals: 2,
      },
      {
        key: 'error',
        label: 'Fehlerkurve (0 = aus, 1 = Fehler, 2 = mit Grenze)',
        min: 0,
        max: 2,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'probe',
        label: 'Messpunkt n (0 = Auto)',
        min: 0,
        max: 180,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'curves',
        label: 'Kurven (0=π, 1=x/ln, 2=+Li)',
        min: 0,
        max: 2,
        step: 1,
        defaultValue: 2,
        decimals: 0,
      },
      {
        key: 'twins',
        label: 'Zwillinge & Teiler-Bögen',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 1,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Tempo',
        min: 0,
        max: 2,
        step: 0.05,
        defaultValue: 0.55,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const error = errorMode(v);
      if (error > 0) {
        const big = viewLimit(v);
        const gap = `Li(N) − π(N) ≈ ${countError(big).toFixed(1).replace('.', ',')}   N = ${formatInt(big)}`;
        return error === 2 && big >= BOUND_FROM
          ? `${gap}   √N·ln(N)/(8π) ≈ ${formatInt(riemannBound(big))}`
          : gap;
      }
      if (farZoom(v) > 0) {
        const big = viewLimit(v);
        return `π(${formatInt(big)}) = ${formatInt(primePi(big))}   ·   N/ln(N) ≈ ${formatInt(big / Math.log(big))}   ·   Li(N) ≈ ${formatInt(offsetLi(big))}`;
      }
      const n = Math.max(40, Math.min(180, Math.round(v.limit ?? 100)));
      const { mode, factor } = readPrimeFilter(v);
      if (mode === 1) {
        return `N = ${n}   ·   Filter: p = ${factor}   ·   ${Math.floor(n / factor)} Vielfache`;
      }
      if (mode === 2) {
        return `N = ${n}   ·   Filter: Primzahlzwillinge (p, p + 2)`;
      }
      const comp = new Uint8Array(n + 1);
      let pi = 0;
      for (let i = 2; i <= n; i++) {
        if (!comp[i]) {
          pi++;
          for (let m = i * i; m <= n; m += i) comp[m] = 1;
        }
      }
      const approx = n / Math.log(n);
      return `π(${n}) = ${pi}   ·   N/ln(N) ≈ ${approx.toFixed(1)}   ·   Dichte ≈ ${(100 / Math.log(n)).toFixed(1)}%`;
    },
    cameraPosition: [0.4, 5.2, 10.6],
    cameraTarget: [0, 1.35, 0],
  },
  {
    id: 'fibSphere',
    shortLabel: 'Fibonacci-Kugel',
    title: 'Fibonacci-Kugel & Gleichverteilung',
    subtitle: 'Optimale Punktverteilung auf einer Sphäre im Vergleich zum Polargitter',
    natureNote:
      'Mit dem Goldenen Winkel (≈ 137,508°) lassen sich Hunderte Punkte nahezu gleichmäßig auf einer Kugel anordnen – ganz ohne die Ballung an den Polen eines klassischen Längen- und Breitengrad-Gitters. Dieses Prinzip steckt in Radioteleskopen, Satellitennetzen und 3D-Computergrafik.',
    natureExamples: 'Radioteleskope · Satellitennetze · Viruskapsiden · 3D-Abtastung',
    params: [
      {
        key: 'count',
        label: 'Punktzahl N',
        min: 40,
        max: 800,
        step: 10,
        defaultValue: 240,
        decimals: 0,
      },
      {
        key: 'morph',
        label: 'Fibonacci ↔ Polargitter',
        min: 0,
        max: 1,
        step: 0.02,
        defaultValue: 0,
        decimals: 2,
      },
      {
        key: 'angle',
        label: 'Winkel',
        min: 100,
        max: 180,
        step: 0.05,
        defaultValue: 137.5,
        unit: '°',
        decimals: 2,
      },
      {
        key: 'net',
        label: 'Nachbarschaftsnetz',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 1,
        decimals: 0,
      },
      {
        key: 'spiral',
        label: 'Spiralfaden',
        min: 0,
        max: 1,
        step: 1,
        defaultValue: 1,
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Rotation',
        min: 0,
        max: 2,
        step: 0.05,
        defaultValue: 0.35,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const n = Math.round(v.count ?? 240);
      const m = Math.round((v.morph ?? 0) * 100);
      const ang = (v.angle ?? 137.5).toFixed(2).replace('.', ',');
      return m === 0
        ? `N = ${n}   ·   Δθ = ${ang}°   ·   yᵢ = 1 − 2i/(N−1)`
        : `N = ${n}   ·   Polargitter-Anteil ${m}%   ·   Δθ = ${ang}°`;
    },
    cameraPosition: [5.2, 3.2, 7.6],
    cameraTarget: [0, 0, 0],
  },
];
