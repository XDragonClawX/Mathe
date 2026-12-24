import { PatternDef } from '../schema';
import { blockCount, exponentOf, partialSum } from '../blockSeries';
import { mapKind } from '../conformal';
import { probeOf, spanOf, zeta } from '../zeta';

export const CHAOS_WAVES_TOPO_PATTERNS: PatternDef[] = [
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
    id: 'blockSeries',
    shortLabel: 'Reihe als Blöcke',
    title: 'Reihe als Blöcke',
    subtitle: 'Unendlich viele Kehrwerte als Turm mit oder ohne Grenze',
    natureNote:
      'Stapelt man Blöcke der Höhe 1, 1/4, 1/9 und so weiter, wird der Turm nie höher als π²/6. Bei 1, 1/2, 1/3 und so weiter wächst er dagegen ohne Ende, nur immer langsamer.',
    natureExamples: 'Überhängende Bücherstapel · Obertöne einer Saite · Primzahlen',
    params: [
      { key: 's', label: 'Exponent s', min: 1, max: 3, step: 0.05, defaultValue: 2, decimals: 2 },
      { key: 'terms', label: 'Zahl der Blöcke', min: 1, max: 2000, step: 1, defaultValue: 30, decimals: 0 },
      { key: 'spread', label: 'Auffächern (0 = Turm, 1 = Treppe)', min: 0, max: 1, step: 0.02, defaultValue: 0, decimals: 2 },
    ],
    formatFormula: (v) => {
      const s = exponentOf(v);
      const n = blockCount(v);
      const exp = Number(s.toFixed(2)).toString().replace('.', ',');
      const block = (k: number) => k === 1 ? '1' : s === 1 ? `1/${k}` : `1/${k}^(${exp})`;
      const sum = n <= 3
        ? Array.from({ length: n }, (_, i) => block(i + 1)).join(' + ')
        : `1 + ${block(2)} + … + ${block(n)}`;
      return n === 1 ? 'S = 1' : `S = ${sum}   S ≈ ${partialSum(s, n).toFixed(3).replace('.', ',')}`;
    },
    cameraPosition: [2.5, 2.4, 13],
    cameraTarget: [0, 0.9, 0],
  },
  {
    id: 'zeta',
    shortLabel: 'Zeta-Spirale',
    title: 'Zeta-Spirale',
    subtitle: 'Die Riemannsche Zeta-Funktion auf der kritischen Geraden',
    natureNote:
      'Die Bahn windet sich um eine Achse und trifft sie immer wieder genau. Diese Treffer heißen Nullstellen. Sie bestimmen, wie stark die Primzahlen um ihre erwartete Anzahl schwanken.',
    natureExamples: 'Verteilung der Primzahlen · Energieniveaus schwerer Atomkerne',
    params: [
      { key: 'height', label: 'Länge (t von 0 bis …)', min: 10, max: 60, step: 1, defaultValue: 40, decimals: 0 },
      { key: 'sigma', label: 'Realteil σ', min: 0.3, max: 0.7, step: 0.01, defaultValue: 0.5, decimals: 2 },
      { key: 'probe', label: 'Stelle t (0 = läuft)', min: 0, max: 60, step: 0.01, defaultValue: 0, decimals: 2 },
      { key: 'flat', label: 'Zusammenschieben (0 = Raum, 1 = flach)', min: 0, max: 1, step: 0.02, defaultValue: 0, decimals: 2 },
    ],
    formatFormula: (v) => {
      const num = (n: number, d = 2) => n.toFixed(d).replace('.', ',').replace('-', '−');
      const t = probeOf(v);
      if (t === 0) return `ζ(${num(v.sigma)} + t · i)   0 ≤ t ≤ ${Math.round(spanOf(v))}`;
      const [re, im] = zeta(v.sigma, t);
      // Gerundete Null ohne Vorzeichen anzeigen
      const real = Math.abs(re) < 0.005 ? 0 : re;
      const imag = Math.abs(im) < 0.005 ? 0 : im;
      return `s = ${num(v.sigma)} + ${num(t)} · i   ζ(s) ≈ ${num(real)} ${imag < 0 ? '−' : '+'} ${num(Math.abs(imag))} · i`;
    },
    cameraPosition: [9.2, 4.6, 9.4],
    cameraTarget: [0, 0.5, 0],
  },
  {
    id: 'conformal',
    shortLabel: 'Verformtes Gitter',
    title: 'Verformtes Gitter',
    subtitle: 'Komplexe Funktionen verbiegen die Ebene und erhalten Winkel',
    natureNote:
      'Schickt man jeden Punkt der Ebene durch eine komplexe Funktion, werden gerade Linien krumm. Ihre Kreuzungswinkel bleiben fast überall gleich. Deshalb kann man damit schwierige Formen auf einfache zurückführen.',
    natureExamples: 'Winkeltreue Landkarten · Strömung um Tragflächen · Elektrische Felder',
    params: [
      {
        key: 'func',
        label: 'Abbildung (0 = 1/z, 1 = z², 2 = eᶻ)',
        min: 0,
        max: 2,
        step: 1,
        defaultValue: 0,
        decimals: 0,
      },
      {
        key: 'morph',
        label: 'Verformung (0 = vorher, 1 = nachher)',
        min: 0,
        max: 1,
        step: 0.01,
        defaultValue: 1,
        decimals: 2,
      },
      {
        key: 'triX',
        label: 'Dreieck waagerecht',
        min: -2,
        max: 2,
        step: 0.05,
        defaultValue: -0.9,
        decimals: 2,
      },
      {
        key: 'triY',
        label: 'Dreieck senkrecht',
        min: -2,
        max: 2,
        step: 0.05,
        defaultValue: 0.6,
        decimals: 2,
      },
      {
        key: 'circX',
        label: 'Kreis waagerecht',
        min: -2,
        max: 2,
        step: 0.05,
        defaultValue: 1.2,
        decimals: 2,
      },
      {
        key: 'circY',
        label: 'Kreis senkrecht',
        min: -2,
        max: 2,
        step: 0.05,
        defaultValue: 0,
        decimals: 2,
      },
    ],
    formatFormula: (v) => {
      const image = ['1/z', 'z²', 'e^z'][mapKind(v)];
      const t = v.morph ?? 1;
      if (t >= 0.995) return `f(z) = ${image}`;
      if (t <= 0.005) return 'f(z) = z';
      const part = (n: number) => n.toFixed(2).replace('.', ',');
      return `f(z) = ${part(1 - t)} · z + ${part(t)} · ${image}`;
    },
    cameraPosition: [0, 1.1, 15.6],
    cameraTarget: [0, 0.7, 0],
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
