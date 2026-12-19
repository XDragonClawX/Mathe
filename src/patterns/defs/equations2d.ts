import { PatternDef } from '../schema';
import {
  formatExponentialFormula,
  formatLinearFormula,
  formatParabolaFormula,
} from '../../utils/formulaParser';

export const EQUATIONS_2D_PATTERNS: PatternDef[] = [
  {
    id: 'linear2d',
    shortLabel: 'Linear 2D',
    title: 'Lineare Gleichung & Endlos-Wachstum',
    subtitle: 'Konstante Steigung m mit frei eingebbarer Gleichung in der 2D-Ebene',
    natureNote:
      'Bei einer linearen Funktion wächst der Funktionswert in gleichen Schritten um dieselbe Differenz Δy. Während x unaufhörlich weiterläuft, wächst das Steigungsdreieck maßstabsgetreu mit der herauszoomenden Kamera mit.',
    natureExamples:
      'Gleichförmige Bewegung · Hookesches Gesetz · Feste Zuwachsraten',
    params: [
      {
        key: 'slope',
        label: 'Steigung m',
        min: -3.0,
        max: 5.0,
        step: 0.05,
        defaultValue: 0.75,
        decimals: 2,
      },
      {
        key: 'intercept',
        label: 'Achsenabschnitt b',
        min: -6.0,
        max: 6.0,
        step: 0.1,
        defaultValue: 1.0,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Wachstumstempo',
        min: 0.1,
        max: 3.0,
        step: 0.05,
        defaultValue: 0.9,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `f(x) = ${formatLinearFormula(v.slope ?? 0.75, v.intercept ?? 1.0)}`,
    cameraPosition: [0, 0, 14],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'exponential2d',
    shortLabel: 'Exponentiell 2D',
    title: 'Exponentielles Wachstum f(x) = a · e^(k·x)',
    subtitle: 'Selbstverstärkende Wachstumsrate mit fortlaufendem Kamera-Zoom',
    natureNote:
      'Beim exponentiellen Wachstum ist die momentane Änderungsrate stets proportional zum aktuellen Bestand. Dadurch übersteigt die Kurve jede Gerade schon nach kurzer Zeit — sichtbar durch das stetige Herauszoomen.',
    natureExamples:
      'Zellteilung · Zinseszins · Kettenreaktionen · Radioaktiver Zerfall',
    params: [
      {
        key: 'initial',
        label: 'Startwert a',
        min: 0.1,
        max: 4.0,
        step: 0.05,
        defaultValue: 0.6,
        decimals: 2,
      },
      {
        key: 'rate',
        label: 'Wachstumsrate k',
        min: -0.6,
        max: 1.2,
        step: 0.02,
        defaultValue: 0.32,
        decimals: 2,
      },
      {
        key: 'speed',
        label: 'Wachstumstempo',
        min: 0.1,
        max: 3.0,
        step: 0.05,
        defaultValue: 0.85,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `f(x) = ${formatExponentialFormula(v.initial ?? 0.6, v.rate ?? 0.32)}`,
    cameraPosition: [0, 0, 14],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'parabola2d',
    shortLabel: 'Parabel 2D',
    title: 'Quadratische Parabel f(x) = a·(x − h)² + k',
    subtitle: 'Scheitelpunkt direkt in der 2D-Ebene verschieben, Öffnung a anpassen',
    natureNote:
      'Die Scheitelpunktform zeigt Extrempunkt (h | k), Symmetrieachse x = h und Öffnungsrichtung sofort auf einen Blick. Ziehe den Scheitelpunkt direkt auf der Zeichenfläche oder aktiviere Tangente und Integral.',
    natureExamples:
      'Wurfparabel · Brückenbögen · Parabolspiegel · Bremswege',
    params: [
      {
        key: 'a',
        label: 'Öffnung a',
        min: -2.0,
        max: 2.0,
        step: 0.05,
        defaultValue: 0.35,
        decimals: 2,
      },
      {
        key: 'h',
        label: 'Scheitel x (h)',
        min: -4.5,
        max: 4.5,
        step: 0.1,
        defaultValue: 1.0,
        decimals: 2,
      },
      {
        key: 'k',
        label: 'Scheitel y (k)',
        min: -4.5,
        max: 4.5,
        step: 0.1,
        defaultValue: -1.5,
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `f(x) = ${formatParabolaFormula(v.a ?? 0.35, v.h ?? 1.0, v.k ?? -1.5)}`,
    cameraPosition: [0, 0, 12.8],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'plotter2d',
    shortLabel: 'Funktionsplotter',
    title: 'Freier 2D-Funktionsplotter f(x)',
    subtitle: 'Beliebige Formeln mit Ableitung, Tangente und Integral untersuchen',
    natureNote:
      'Gib beliebige mathematische Ausdrücke mit sin, cos, tan, exp, ln, sqrt, abs, pi und Potenzen direkt oben in die Formelzeile ein. Sprungstellen werden sauber unterbrochen, während Tangente und Integral live mitrechnen.',
    natureExamples:
      'Gedämpfte Schwingungen · Glockenkurve · Polynome · Resonanzkurven',
    params: [
      {
        key: 'rangeX',
        label: 'x-Bereich (±)',
        min: 2,
        max: 16,
        step: 0.5,
        defaultValue: 6,
        decimals: 1,
      },
      {
        key: 'rangeY',
        label: 'y-Bereich (±)',
        min: 2,
        max: 12,
        step: 0.5,
        defaultValue: 4.5,
        decimals: 1,
      },
      {
        key: 'speed',
        label: 'Abtasttempo',
        min: 0.1,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.65,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: () => 'f(x) = 0.2*x^3 - 1.2*x + 0.5',
    cameraPosition: [0, 0, 12.6],
    cameraTarget: [0, 0, 0],
  },
  {
    id: 'euler2d',
    shortLabel: 'Eulersche Formel',
    title: 'Eulersche Formel e^(iθ) = cos θ + i·sin θ',
    subtitle: 'Umlaufender Zeiger im komplexen Einheitskreis mit Projektionen',
    natureNote:
      'Die Eulersche Formel verbindet Exponentialfunktion und Trigonometrie in der komplexen Ebene: Mit wachsendem Winkel θ wandert e^(iθ) auf dem Einheitskreis, während Real- und Imaginärteil als Cosinus und Sinus schwingen.',
    natureExamples:
      'Komplexe Wechselstromrechnung · Quantenphasen · Signalverarbeitung',
    params: [
      {
        key: 'freq',
        label: 'Frequenz n',
        min: 0.5,
        max: 4.0,
        step: 0.5,
        defaultValue: 1.0,
        decimals: 1,
      },
      {
        key: 'phaseDeg',
        label: 'Phasenversatz φ₀',
        min: 0,
        max: 360,
        step: 5,
        defaultValue: 0,
        unit: '°',
        decimals: 0,
      },
      {
        key: 'speed',
        label: 'Umlauf-Tempo',
        min: 0.1,
        max: 2.5,
        step: 0.05,
        defaultValue: 0.75,
        unit: '×',
        decimals: 2,
      },
    ],
    formatFormula: (v) =>
      `e^(i·${(v.freq ?? 1).toFixed(1)}θ) = cos(${(v.freq ?? 1).toFixed(1)}θ) + i·sin(${(v.freq ?? 1).toFixed(1)}θ)`,
    cameraPosition: [0, 0, 11.8],
    cameraTarget: [0, 0, 0],
  },
];
