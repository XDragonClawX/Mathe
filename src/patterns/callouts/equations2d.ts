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
} satisfies Record<'linear2d' | 'exponential2d' | 'euler2d', CalloutSpec[]>;
