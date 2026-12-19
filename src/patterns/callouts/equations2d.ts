import {
  EULER_CENTER_X,
  EULER_UNIT_R,
  formatCompactNumber,
  liveEquation2DStats,
} from '../../utils/equation2dStore';
import type { CalloutSpec } from './types';
import { fmt } from './types';

export const EQUATIONS_2D_CALLOUTS = {
  linear2d: [
    {
      id: 'lin-front',
      anchor: () => [liveEquation2DStats.worldX, liveEquation2DStats.worldY, 0],
      side: 'right',
      slotY: 26,
      label: 'Wachstumsfront (x, y)',
      value: (v) => {
        const x = v._eqX ?? liveEquation2DStats.x;
        const y = v._eqY ?? liveEquation2DStats.y;
        return `(${formatCompactNumber(x)} | ${formatCompactNumber(y)})`;
      },
      detail: () =>
        `Kamera-Zoom d = ${formatCompactNumber(liveEquation2DStats.zoomDistance)}`,
      subFormula: (v) => {
        const x = v._eqX ?? liveEquation2DStats.x;
        const y = v._eqY ?? liveEquation2DStats.y;
        return `f(${formatCompactNumber(x)}) = ${formatCompactNumber(y)}`;
      },
      note: 'Der Leuchtpunkt läuft unaufhörlich nach rechts weiter; sobald der Wertebereich den Bildausschnitt verlässt, zoomt die Kamera stufenlos heraus.',
    },
    {
      id: 'lin-slope',
      anchor: () => [
        liveEquation2DStats.worldX * 0.52,
        liveEquation2DStats.worldY * 0.52,
        0,
      ],
      side: 'right',
      slotY: 54,
      label: 'Steigung f′(x)',
      value: (v) => `m = ${formatCompactNumber(v._eqSlope ?? liveEquation2DStats.slope)}`,
      detail: () => 'Δy / Δx an der aktuellen Position',
      subFormula: 'm = (f(x + Δx) − f(x)) / Δx',
      note: 'Bei reinen Geraden bleibt die Steigung über alle Größenordnungen hinweg identisch; bei eigenen Formeln wie x² oder sin(x) ändert sie sich lokal.',
    },
    {
      id: 'lin-intercept',
      anchor: (v) => [0, v.intercept ?? 1, 0],
      side: 'left',
      slotY: 42,
      label: 'y-Achsenabschnitt',
      value: (v) => `b = ${fmt(v.intercept ?? 1, 2)}`,
      detail: () => 'Anfangswert bei x = 0',
      subFormula: (v) => `f(0) = ${fmt(v.intercept ?? 1, 2)}`,
      note: 'Der Achsenabschnitt verschiebt die gesamte Kurve vertikal, ohne ihre Neigung zu verändern.',
    },
  ],
  exponential2d: [
    {
      id: 'exp-front',
      anchor: () => [liveEquation2DStats.worldX, liveEquation2DStats.worldY, 0],
      side: 'right',
      slotY: 26,
      label: 'Wachstumsfront (x, y)',
      value: (v) => {
        const x = v._eqX ?? liveEquation2DStats.x;
        const y = v._eqY ?? liveEquation2DStats.y;
        return `f(${formatCompactNumber(x)}) = ${formatCompactNumber(y)}`;
      },
      detail: () =>
        `Kameraabstand ${formatCompactNumber(liveEquation2DStats.zoomDistance)}`,
      subFormula: (v) =>
        `a = ${fmt(v.initial ?? 0.6, 2)} · k = ${fmt(v.rate ?? 0.32, 2)}`,
      note: 'Bei exponentiellem Wachstum steigen y-Werte explosionsartig an; die Kamera passt ihren Abstand samt Achsenraster dynamisch an jede Zehnerpotenz an.',
    },
    {
      id: 'exp-slope',
      anchor: () => [
        liveEquation2DStats.worldX * 0.52,
        liveEquation2DStats.worldY * 0.35,
        0,
      ],
      side: 'right',
      slotY: 54,
      label: 'Momentane Änderungsrate',
      value: (v) =>
        `f′(x) = ${formatCompactNumber(v._eqSlope ?? liveEquation2DStats.slope)}`,
      detail: () => 'Proportional zum aktuellen Bestand f(x)',
      subFormula: 'd/dx (a · e^(k·x)) = k · f(x)',
      note: 'Anders als bei linearem Zuwachs wächst hier nicht nur der Funktionswert, sondern im gleichen Takt auch die Steigung selbst.',
    },
    {
      id: 'exp-initial',
      anchor: (v) => [0, v.initial ?? 0.6, 0],
      side: 'left',
      slotY: 42,
      label: 'Startbestand f(0)',
      value: (v) => `a = ${fmt(v.initial ?? 0.6, 2)}`,
      detail: (v) => {
        const k = v.rate ?? 0.32;
        if (Math.abs(k) < 0.01) return 'Konstanter Bestand (k ≈ 0)';
        const t2 = Math.log(2) / Math.abs(k);
        return k > 0
          ? `Verdopplung alle Δx = ${fmt(t2, 2)}`
          : `Halbwert Δx = ${fmt(t2, 2)}`;
      },
      subFormula: 'T₂ = ln(2) / k ≈ 0,693 / k',
      note: 'Aus dem Anfangswert f(0) = a verdoppelt sich ein positiver Bestand in stets gleichen x-Intervallen der Länge ln(2)/k.',
    },
  ],
  parabola2d: [
    {
      id: 'par-vertex',
      anchor: (v) => [v.h ?? 1, v.k ?? -1.5, 0],
      side: 'right',
      slotY: 32,
      label: 'Scheitelpunkt S (h | k)',
      value: (v) => `(${fmt(v.h ?? 1, 2)} | ${fmt(v.k ?? -1.5, 2)})`,
      detail: (v) =>
        (v.a ?? 0.35) >= 0 ? 'Tiefpunkt (nach oben offen)' : 'Hochpunkt (nach unten offen)',
      subFormula: 'f′(h) = 0 · Symmetrieachse x = h',
      note: 'Der Scheitelpunkt lässt sich direkt auf der Ebene ziehen; alle Punkte der Parabel sind achsensymmetrisch zu x = h.',
    },
    {
      id: 'par-roots',
      anchor: (v) => {
        const a = v.a ?? 0.35;
        const h = v.h ?? 1;
        const k = v.k ?? -1.5;
        const disc = Math.abs(a) > 1e-4 ? -k / a : -1;
        const x0 = disc >= 0 ? h + Math.sqrt(disc) : h;
        return [x0, disc >= 0 ? 0 : k, 0];
      },
      side: 'left',
      slotY: 46,
      label: 'Nullstellen f(x) = 0',
      value: (v) => {
        const a = v.a ?? 0.35;
        const h = v.h ?? 1;
        const k = v.k ?? -1.5;
        if (Math.abs(a) < 1e-4) return Math.abs(k) < 1e-4 ? 'Alle x ∈ ℝ' : 'Keine';
        const disc = -k / a;
        if (disc < -1e-6) return 'Keine reellen';
        if (Math.abs(disc) <= 1e-6) return `x₀ = ${fmt(h, 2)}`;
        const d = Math.sqrt(disc);
        return `${fmt(h - d, 2)} & ${fmt(h + d, 2)}`;
      },
      detail: () => 'x₁,₂ = h ± √(−k / a)',
      subFormula: 'Reell genau dann, wenn −k / a ≥ 0',
      note: 'Zieh den Scheitelpunkt über die x-Achse, um zwischen zwei, einer doppelten und keiner reellen Nullstelle zu wechseln.',
    },
  ],
  plotter2d: [
    {
      id: 'plt-tangent',
      anchor: () => [
        liveEquation2DStats.tangentX ?? liveEquation2DStats.worldX,
        liveEquation2DStats.tangentY ?? liveEquation2DStats.worldY,
        0,
      ],
      side: 'right',
      slotY: 30,
      label: 'Ableitung f′(x₀)',
      value: () =>
        `f′ = ${formatCompactNumber(liveEquation2DStats.tangentSlope ?? liveEquation2DStats.slope)}`,
      detail: () =>
        `bei x₀ = ${formatCompactNumber(liveEquation2DStats.tangentX ?? liveEquation2DStats.x)}`,
      subFormula: 'f′(x) ≈ (f(x+h) − f(x−h)) / (2h)',
      note: 'Aktiviere „Tangente“ in der unteren Leiste, um die Ableitungskurve und die Tangente live entlang der Kurve zu ziehen.',
    },
    {
      id: 'plt-integral',
      anchor: () => [
        ((liveEquation2DStats.integralA ?? 0) + (liveEquation2DStats.integralB ?? 3)) * 0.5,
        0,
        0,
      ],
      side: 'left',
      slotY: 48,
      label: 'Flächenbilanz ∫ f(x) dx',
      value: () =>
        liveEquation2DStats.integralValue !== undefined
          ? formatCompactNumber(liveEquation2DStats.integralValue)
          : 'Integral aus',
      detail: () =>
        `[${formatCompactNumber(liveEquation2DStats.integralA ?? 0)} ; ${formatCompactNumber(liveEquation2DStats.integralB ?? 3)}]`,
      subFormula: 'Positiv (Akzent) minus Negativ (Korall)',
      note: 'Schalte „Integral“ ein, um beide Grenzen a und b direkt auf der x-Achse zu verschieben.',
    },
  ],
  euler2d: [
    {
      id: 'eul-phasor',
      anchor: (v) => {
        const th = v._eqTheta ?? 0;
        return [
          EULER_CENTER_X + EULER_UNIT_R * Math.cos(th),
          EULER_UNIT_R * Math.sin(th),
          0,
        ];
      },
      side: 'right',
      slotY: 25,
      label: 'Komplexer Zeiger e^(iθ)',
      value: (v) => {
        const re = v._eqX ?? 1;
        const im = v._eqY ?? 0;
        const sign = im >= 0 ? '+' : '−';
        return `${fmt(re, 2)} ${sign} ${fmt(Math.abs(im), 2)}i`;
      },
      detail: (v) =>
        `θ = ${fmt((v._eqTheta ?? 0) / Math.PI, 2)}·π · |e^(iθ)| = 1`,
      subFormula: 'e^(iθ) = cos θ + i · sin θ',
      note: 'Die imaginäre Exponentialfunktion dreht den Einheitsvektor ohne Längenänderung: Multiplikation mit e^(iθ) bedeutet eine reine Rotation um θ.',
    },
    {
      id: 'eul-re',
      anchor: (v) => [
        EULER_CENTER_X + EULER_UNIT_R * Math.cos(v._eqTheta ?? 0),
        0,
        0,
      ],
      side: 'right',
      slotY: 55,
      label: 'Realteil cos θ',
      value: (v) => `Re = ${fmt(v._eqX ?? 1, 3)}`,
      detail: () => 'Projektion auf die reelle Achse',
      subFormula: 'cos θ = ½ · (e^(iθ) + e^(−iθ))',
      note: 'Der Realteil pendelt als Cosinus zwischen −1 und +1 und bildet zusammen mit der imaginären Höhe stets ein rechtwinkliges Dreieck mit Hypotenuse 1.',
    },
    {
      id: 'eul-im',
      anchor: (v) => [EULER_CENTER_X, EULER_UNIT_R * Math.sin(v._eqTheta ?? 0), 0],
      side: 'left',
      slotY: 28,
      label: 'Imaginärteil sin θ',
      value: (v) => `Im = ${fmt(v._eqY ?? 0, 3)}`,
      detail: () => 'Abgerollt als Sinuswelle rechts',
      subFormula: 'sin θ = (e^(iθ) − e^(−iθ)) / (2i)',
      note: 'Die horizontale Projektionslinie überträgt die aktuelle Imaginärhöhe direkt in die ablaufende Sinus-Schwingung auf der rechten Seite.',
    },
    {
      id: 'eul-identity',
      anchor: () => [EULER_CENTER_X - EULER_UNIT_R, 0, 0],
      side: 'left',
      slotY: 56,
      label: 'Eulersche Identität',
      value: () => 'e^(iπ) + 1 = 0',
      detail: () => 'Pol bei θ = π ⇒ (−1 | 0)',
      subFormula: 'cos π = −1,   sin π = 0',
      note: 'Nach einer halben Umdrehung erreicht der Zeiger die linke Kreismarke −1 und verknüpft e, i, π, 1 und 0 in einer einzigen Gleichung.',
    },
  ],
} satisfies Record<'linear2d' | 'exponential2d' | 'parabola2d' | 'plotter2d' | 'euler2d', CalloutSpec[]>;
