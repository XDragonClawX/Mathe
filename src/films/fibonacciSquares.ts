export const SQUARE_SIDES = [1, 1, 2, 3, 5, 8, 13, 21, 34];
export const PHI = (1 + Math.sqrt(5)) / 2;
/** Wachstum je Bogenmaß: Die goldene Spirale wird je Vierteldrehung φ-mal so weit */
export const GOLDEN_GROWTH = (2 * Math.log(PHI)) / Math.PI;

export interface Box { x0: number; y0: number; x1: number; y1: number }

export interface FibSquare extends Box {
  side: number;
  /** Mittelpunkt des Viertelkreises */
  cx: number;
  cy: number;
  /** Winkel, bei dem der Viertelkreis beginnt */
  start: number;
}

/**
 * Jedes Quadrat legt sich an die lange Seite des bisherigen Rechtecks:
 * rechts, oben, links, unten. Das letzte liegt rechts.
 */
export function layoutSquares(sides = SQUARE_SIDES) {
  const squares: FibSquare[] = [];
  /** Rechteck um die ersten n + 1 Quadrate */
  const boxes: Box[] = [];
  let box: Box = { x0: 0, y0: 0, x1: 0, y1: 0 };
  sides.forEach((side, k) => {
    const dir = (((k - sides.length + 1) % 4) + 4) % 4;
    const { x0, y0, x1, y1 } = box;
    const at = k === 0 ? [0, 0] : [[x1, y0], [x0, y1], [x0 - side, y0], [x0, y0 - side]][dir];
    const sq = { x0: at[0], y0: at[1], x1: at[0] + side, y1: at[1] + side };
    const [cx, cy] = [[sq.x0, sq.y1], [sq.x0, sq.y0], [sq.x1, sq.y0], [sq.x1, sq.y1]][dir];
    squares.push({ ...sq, side, cx, cy, start: ((dir - 1) * Math.PI) / 2 });
    box = k === 0 ? sq : {
      x0: Math.min(x0, sq.x0), y0: Math.min(y0, sq.y0),
      x1: Math.max(x1, sq.x1), y1: Math.max(y1, sq.y1),
    };
    boxes.push(box);
  });
  return { squares, boxes };
}
