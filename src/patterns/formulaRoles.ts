import type { PatternId } from './schema';

/**
 * Feste Farben für Eingabe und Ausgabe, unabhängig von der Farbstimmung.
 * Dieselben Farben gelten in Formel, Reglern und 3D-Bild
 * (in der Oberfläche als --role-in / --role-out in theme.css).
 */
export const ROLE_IN_COLOR = '#ffb454';
export const ROLE_OUT_COLOR = '#5fd4e6';

export type FormulaRole = 'in' | 'out';

export interface FormulaRoles {
  /** Formelzeichen. Muster gelten für eingesetzte Zahlen: Gruppe 1 ist der Vorspann, Gruppe 2 die Zahl. */
  in: readonly (string | RegExp)[];
  out: readonly (string | RegExp)[];
  /** Beschriftung der Legende */
  inName: string;
  outName: string;
  /** Regler, mit denen man die Eingabe selbst einstellt (nicht die Form der Funktion) */
  params?: readonly string[];
}

const fx: FormulaRoles = { in: ['x'], out: ['f', 'y'], inName: 'x', outName: 'f(x)' };

/**
 * Nur Modelle, die wirklich eine Größe in eine andere verwandeln.
 * Bei Körpern, Mustern und Kennzahlen gibt es keine Eingabe in diesem Sinn.
 */
export const FORMULA_ROLES: Partial<Record<PatternId, FormulaRoles>> = {
  linear2d: fx,
  exponential2d: fx,
  parabola2d: fx,
  plotter2d: fx,
  euler2d: { in: ['θ'], out: [/(^|[^\p{L}])(e)(?=\^)/gu], inName: 'Winkel θ', outName: 'Punkt e^(iθ)' },
  growth: { in: ['t'], out: ['E', 'G'], inName: 'Zeit t', outName: 'Größe E, G' },
  primeCount: {
    in: ['x', 'N', /(π\()([\d.]+)/g],
    out: ['π', 'Li', /(π\([\d.]+\) = )([\d.]+)/g],
    inName: 'Zahl x', outName: 'Anzahl π(x)', params: ['limit', 'probe'],
  },
  blockSeries: {
    in: ['s', /(\/\d+\^\()([\d,.]+)/g],
    out: ['S', 'ζ', /(S ≈ )([\d,.]+)/g],
    inName: 'Exponent s', outName: 'Höhe S', params: ['s'],
  },
  zeta: {
    in: ['s', 't', /(ζ\()([\d,.]+)/g],
    out: ['ζ'],
    inName: 'Stelle t', outName: 'Bahnpunkt ζ', params: ['probe', 'sigma'],
  },
  conformal: {
    in: ['z'], out: ['f'],
    inName: 'Punkt z', outName: 'Bildpunkt f(z)', params: ['triX', 'triY', 'circX', 'circY'],
  },
  fourier: { in: ['t'], out: ['y', 'f'], inName: 'Zeit t', outName: 'Welle y' },
  piRoll: {
    in: ['D', /([\d.] \/ )([\d.]+)/g], out: ['U', /()([\d.]+)(?= \/ )/g],
    inName: 'Durchmesser D', outName: 'Umfang U', params: ['diameter'],
  },
  piArea: { in: ['r'], out: ['A'], inName: 'Radius r', outName: 'Fläche A' },
  wave: { in: ['r', 't', 'θ'], out: ['y'], inName: 'Ort r, θ und Zeit t', outName: 'Höhe y' },
  nautilus: { in: ['θ'], out: ['r'], inName: 'Winkel θ', outName: 'Radius r' },
  superformula: { in: ['θ', 'φ'], out: ['r'], inName: 'Winkel θ', outName: 'Radius r' },
  galaxy: { in: ['θ'], out: ['r'], inName: 'Winkel θ', outName: 'Radius r' },
  kepler: { in: ['ν'], out: ['r'], inName: 'Winkel ν', outName: 'Abstand r' },
  precession: { in: ['θ'], out: ['r'], inName: 'Winkel θ', outName: 'Abstand r' },
  inflation: { in: ['t'], out: ['a'], inName: 'Zeit t', outName: 'Größe a' },
  pulsation: { in: ['t'], out: ['R'], inName: 'Zeit t', outName: 'Radius R' },
  gaussian: { in: ['x', 'v'], out: ['I'], inName: 'Stelle v', outName: 'Helligkeit I' },
  doubleslit: { in: ['θ'], out: ['I'], inName: 'Winkel θ', outName: 'Helligkeit I' },
  timedilation: { in: ['r'], out: ['dτ'], inName: 'Abstand r', outName: 'Eigenzeit dτ' },
};

/** Private Zeichen, die einen Abschnitt der Klartext-Formel als Eingabe oder Ausgabe markieren */
export const ROLE_MARKS = { in: '\uE001', out: '\uE002', end: '\uE003' } as const;

const LETTER = /\p{L}/u;
const SUBSCRIPT = /[₀-₉₊₋ₐₑₕᵢⱼₖₗₘₙₒₚᵣₛₜᵤᵥₓ_′̇]/;

/** Steht das Zeichen für sich oder als Faktor (kx, 3θ), nicht als Teil eines Namens (exp, dx, ln)? */
function standsAlone(text: string, start: number, end: number): boolean {
  if (SUBSCRIPT.test(text[end] ?? '')) return false;
  let from = start;
  let to = end;
  while (from > 0 && LETTER.test(text[from - 1])) from--;
  while (to < text.length && LETTER.test(text[to]) && !SUBSCRIPT.test(text[to])) to++;
  const run = text.slice(from, to);
  if (run.length === end - start) return true;
  return run.length === 2 && !/^(d.|Δ.|ln|Li)$/u.test(run);
}

/** Markiert Eingabe und Ausgabe in der Klartext-Formel eines Modells. */
export function markRoles(formula: string, model: PatternId | undefined): string {
  const roles = model && FORMULA_ROLES[model];
  if (!roles) return formula;
  const hits: { start: number; end: number; role: FormulaRole }[] = [];
  for (const role of ['in', 'out'] as const) {
    for (const token of roles[role]) {
      if (typeof token === 'string') {
        for (let at = formula.indexOf(token); at >= 0; at = formula.indexOf(token, at + 1)) {
          if (standsAlone(formula, at, at + token.length)) hits.push({ start: at, end: at + token.length, role });
        }
      } else {
        for (const m of formula.matchAll(token)) {
          const start = m.index + m[1].length;
          hits.push({ start, end: start + m[2].length, role });
        }
      }
    }
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  let out = '';
  let at = 0;
  for (const { start, end, role } of hits) {
    if (start < at) continue;
    out += formula.slice(at, start) + ROLE_MARKS[role] + formula.slice(start, end) + ROLE_MARKS.end;
    at = end;
  }
  return out + formula.slice(at);
}

/** Rolle eines einzelnen Formelzeichens, etwa auf den Knöpfen unter „Am Modell zeigen“ */
export function roleOfSymbol(model: PatternId, symbol: string): FormulaRole | undefined {
  const marked = markRoles(symbol, model);
  if (marked[0] === ROLE_MARKS.in) return 'in';
  if (marked[0] === ROLE_MARKS.out) return 'out';
  return undefined;
}
