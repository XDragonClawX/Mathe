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

/** Innerste Stelle der Spirale. Hier sitzt später die Mitte der Blüte. */
export function spiralCenter(): readonly [number, number] {
  const { x0, y0, x1, y1 } = layoutSquares().boxes[1];
  return [(x0 + x1) / 2, (y0 + y1) / 2];
}

/**
 * `count` Punkte in gleichen Abständen auf den Viertelkreisen, von innen nach außen,
 * als Abstand und fortlaufender Winkel um die Mitte. Der äußerste hat Abstand 1.
 */
export function spiralBeads(count: number) {
  const { squares } = layoutSquares();
  const [cx, cy] = spiralCenter();
  const lengths = squares.map(sq => (sq.side * Math.PI) / 2);
  const whole = lengths.reduce((a, b) => a + b, 0);
  const beads: { r: number; a: number }[] = [];
  let k = 0, before = 0, last = 0;
  for (let i = 0; i < count; i++) {
    const at = (whole * i) / (count - 1);
    while (k < squares.length - 1 && at > before + lengths[k]) before += lengths[k++];
    const sq = squares[k];
    const turn = sq.start + (at - before) / sq.side;
    const x = sq.cx + sq.side * Math.cos(turn) - cx, y = sq.cy + sq.side * Math.sin(turn) - cy;
    let a = Math.atan2(y, x);
    a += Math.round((last - a) / (2 * Math.PI)) * 2 * Math.PI;
    last = a;
    beads.push({ r: Math.hypot(x, y), a });
  }
  /** Längen in der Einheit der Quadrate */
  const reach = beads[count - 1].r;
  return { beads: beads.map(({ r, a }) => ({ r: r / reach, a })), reach };
}
