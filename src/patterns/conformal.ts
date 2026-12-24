/**
 * Rechenweg für das verformte Gitter.
 * Gezeigt wird f(z) = (1 − t) · z + t · g(z). Auch die Zwischenstufen sind
 * komplex differenzierbar, deshalb bleiben Winkel während der ganzen
 * Verformung erhalten (außer an Stellen mit f′(z) = 0).
 */
export type Complex = [number, number];

/** Halbe Kantenlänge des Ausgangsgitters */
export const GRID_HALF = 2;
/** Radius des Bildfensters. Was weiter außen liegt, wird abgeschnitten. */
export const VIEW_RADIUS = 2.9;
/** Radius des Kreises und Umkreisradius des Dreiecks */
export const SHAPE_RADIUS = 0.45;

const NAMES = ['1/z', 'z²', 'eᶻ'] as const;

export function mapKind(v: Record<string, number>): 0 | 1 | 2 {
  return Math.max(0, Math.min(2, Math.round(v.func ?? 0))) as 0 | 1 | 2;
}

export function mapName(v: Record<string, number>): string {
  return NAMES[mapKind(v)];
}

function blend(v: Record<string, number>): number {
  return Math.max(0, Math.min(1, v.morph ?? 1));
}

/** Bildpunkt. An der Polstelle von 1/z ist das Ergebnis unendlich. */
export function mapPoint(v: Record<string, number>, x: number, y: number): Complex {
  const t = blend(v);
  if (t === 0) return [x, y];
  let gx: number;
  let gy: number;
  switch (mapKind(v)) {
    case 0: {
      const d = x * x + y * y;
      if (d < 1e-12) return [Infinity, Infinity];
      gx = x / d;
      gy = -y / d;
      break;
    }
    case 1:
      gx = x * x - y * y;
      gy = 2 * x * y;
      break;
    default: {
      const r = Math.exp(x);
      gx = r * Math.cos(y);
      gy = r * Math.sin(y);
    }
  }
  return [(1 - t) * x + t * gx, (1 - t) * y + t * gy];
}

/** Ableitung f′(z) */
export function mapSlope(v: Record<string, number>, x: number, y: number): Complex {
  const t = blend(v);
  let gx: number;
  let gy: number;
  switch (mapKind(v)) {
    case 0: {
      const d = x * x + y * y;
      if (d < 1e-12) return t === 0 ? [1, 0] : [Infinity, Infinity];
      gx = -(x * x - y * y) / (d * d);
      gy = (2 * x * y) / (d * d);
      break;
    }
    case 1:
      gx = 2 * x;
      gy = 2 * y;
      break;
    default: {
      const r = Math.exp(x);
      gx = r * Math.cos(y);
      gy = r * Math.sin(y);
    }
  }
  return [1 - t + t * gx, t * gy];
}

/** Um wie viel vergrößert die Abbildung ein kleines Stück an dieser Stelle? */
export function stretchAt(v: Record<string, number>, x: number, y: number): number {
  return Math.hypot(...mapSlope(v, x, y));
}

export function triangleCorners(v: Record<string, number>): Complex[] {
  return [90, 210, 330].map((deg) => {
    const a = (deg * Math.PI) / 180;
    return [
      (v.triX ?? 0) + SHAPE_RADIUS * Math.cos(a),
      (v.triY ?? 0) + SHAPE_RADIUS * Math.sin(a),
    ];
  });
}

/**
 * Winkel der oberen Dreiecksecke im Bild, gemessen aus zwei winzigen
 * Schritten entlang der Seiten. null, wenn die Ecke auf der Polstelle liegt.
 */
export function cornerAngle(v: Record<string, number>): number | null {
  const [top, left, right] = triangleCorners(v);
  const at = mapPoint(v, ...top);
  if (!at.every(Number.isFinite)) return null;
  const h = 1e-5;
  const heading = (to: Complex) => {
    const p = mapPoint(v, top[0] + (to[0] - top[0]) * h, top[1] + (to[1] - top[1]) * h);
    return Math.atan2(p[1] - at[1], p[0] - at[0]);
  };
  let diff = Math.abs(heading(right) - heading(left));
  if (diff > Math.PI) diff = 2 * Math.PI - diff;
  return (diff * 180) / Math.PI;
}

/**
 * Urbild zu einem gezogenen Bildpunkt. Gibt es mehrere, zählt das,
 * das der bisherigen Lage am nächsten ist.
 */
export function unmapPoint(
  v: Record<string, number>,
  w: Complex,
  from: Complex
): Complex | null {
  // Newton-Verfahren mit begrenzter Schrittweite, gestartet an mehreren Stellen
  const starts: Complex[] = [from];
  if (mapKind(v) === 0) {
    const d = Math.max(1e-6, w[0] * w[0] + w[1] * w[1]);
    starts.push([w[0] / d, -w[1] / d]);
  } else if (mapKind(v) === 2) {
    starts.push([Math.log(Math.max(1e-6, Math.hypot(...w))), Math.atan2(w[1], w[0])]);
  }
  starts.push(w);
  let best: Complex | null = null;
  let bestGap = Infinity;
  for (const start of starts) {
    let [x, y] = start;
    for (let i = 0; i < 40; i++) {
      const [px, py] = mapPoint(v, x, y);
      const [sx, sy] = mapSlope(v, x, y);
      const d = sx * sx + sy * sy;
      if (!Number.isFinite(px + py + d) || d < 1e-10) break;
      const ex = px - w[0];
      const ey = py - w[1];
      if (Math.hypot(ex, ey) < 1e-6) {
        const gap = Math.hypot(x - from[0], y - from[1]);
        if (gap < bestGap) {
          best = [x, y];
          bestGap = gap;
        }
        break;
      }
      let dx = (ex * sx + ey * sy) / d;
      let dy = (ey * sx - ex * sy) / d;
      const len = Math.hypot(dx, dy);
      if (len > 0.5) {
        dx *= 0.5 / len;
        dy *= 0.5 / len;
      }
      x -= dx;
      y -= dy;
    }
  }
  return best;
}
