export interface FormulaParseResult {
  ok: true;
  fn: (x: number) => number;
  normalized: string;
}

export interface FormulaParseError {
  ok: false;
  error: string;
}

export type ParseFormulaOutcome = FormulaParseResult | FormulaParseError;

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; name: string }
  | { type: 'op'; op: '+' | '-' | '*' | '/' | '^' }
  | { type: 'lparen' }
  | { type: 'rparen' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  phi: (1 + Math.sqrt(5)) / 2,
  sqrt2: Math.SQRT2,
};

const FUNCTIONS: Record<string, (v: number) => number> = {
  exp: Math.exp,
  ln: (v) => (v > 0 ? Math.log(v) : Number.NaN),
  log: (v) => (v > 0 ? Math.log10(v) : Number.NaN),
  log2: (v) => (v > 0 ? Math.log2(v) : Number.NaN),
  sqrt: (v) => (v >= 0 ? Math.sqrt(v) : Number.NaN),
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: (v) => (v >= -1 && v <= 1 ? Math.asin(v) : Number.NaN),
  acos: (v) => (v >= -1 && v <= 1 ? Math.acos(v) : Number.NaN),
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  abs: Math.abs,
  sign: Math.sign,
};

/**
 * Strips optional left-hand side like "y = ..." or "f(x) = ..." and normalizes
 * unicode math operators and German decimal commas.
 */
function preprocessExpression(raw: string): string {
  let s = raw.trim();
  // Strip optional "y =" or "f(x) =" prefix
  s = s.replace(/^(?:y|f\s*\(\s*[xt]\s*\))\s*=\s*/i, '');
  // Normalize unicode symbols
  s = s
    .replace(/·|×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−|–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\s*2/g, 'sqrt2')
    .replace(/√/g, 'sqrt');
  // Replace German decimal commas (digit,digit) with dots
  s = s.replace(/(\d),(\d)/g, '$1.$2');
  return s;
}

function tokenize(expr: string): Token[] | string {
  const rawTokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/\d/.test(ch) || (ch === '.' && i + 1 < expr.length && /\d/.test(expr[i + 1]))) {
      let end = i;
      let seenDot = false;
      while (end < expr.length) {
        const c = expr[end];
        if (/\d/.test(c)) {
          end++;
        } else if (c === '.' && !seenDot) {
          seenDot = true;
          end++;
        } else {
          break;
        }
      }
      const num = Number(expr.slice(i, end));
      if (!Number.isFinite(num)) return `Ungültige Zahl bei „${expr.slice(i, end)}“`;
      rawTokens.push({ type: 'num', value: num });
      i = end;
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let end = i + 1;
      while (end < expr.length && /[a-zA-Z0-9_]/.test(expr[end])) end++;
      const name = expr.slice(i, end).toLowerCase();
      if (
        name !== 'x' &&
        name !== 't' &&
        !(Object.prototype.hasOwnProperty.call(CONSTANTS, name)) &&
        !(Object.prototype.hasOwnProperty.call(FUNCTIONS, name))
      ) {
        return `Unbekanntes Symbol „${expr.slice(i, end)}“`;
      }
      rawTokens.push({ type: 'ident', name });
      i = end;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      rawTokens.push({ type: 'op', op: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    return `Nicht unterstütztes Zeichen „${ch}“`;
  }

  // Insert implicit multiplication tokens (e.g. 2x, 3(x+1), (x+1)(x-1), x sin(x))
  const out: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const cur = rawTokens[idx];
    if (idx > 0) {
      const prev = rawTokens[idx - 1];
      const prevIsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'ident' && !(Object.prototype.hasOwnProperty.call(FUNCTIONS, prev.name)));
      const curStartsValue =
        cur.type === 'num' || cur.type === 'ident' || cur.type === 'lparen';
      if (prevIsValue && curStartsValue) {
        out.push({ type: 'op', op: '*' });
      }
    }
    out.push(cur);
  }
  return out;
}

type EvalNode = (x: number) => number;

/**
 * Deterministic recursive-descent parser for mathematical expressions in x (no eval).
 */
const MAX_FORMULA_LENGTH = 200;
const MAX_FORMULA_NESTING = 32;

/**
 * Prüft Länge und Verschachtelung, bevor geparst wird: Sehr lange oder tief
 * verschachtelte Formeln würden sonst den Aufrufstapel sprengen oder jedes
 * Bild extrem verlangsamen.
 */
// Optional postfix trace for the curve lesson. Normal evaluations keep their fast closures.
type Trace = (operand: string | number) => void;
export function parseMathFormula(raw: string, emit?: Trace): ParseFormulaOutcome {
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Bitte eine Formel eingeben' };
  }
  if (raw.length > MAX_FORMULA_LENGTH) {
    return {
      ok: false,
      error: `Formel ist zu lang (höchstens ${MAX_FORMULA_LENGTH} Zeichen)`,
    };
  }
  let depth = 0;
  for (const ch of raw) {
    if (ch === '(' || ch === '[' || ch === '{') {
      depth++;
      if (depth > MAX_FORMULA_NESTING) {
        return { ok: false, error: 'Zu viele verschachtelte Klammern' };
      }
    } else if (ch === ')' || ch === ']' || ch === '}') {
      depth = Math.max(0, depth - 1);
    }
  }
  try {
    return parseMathFormulaUnchecked(raw, emit);
  } catch {
    return { ok: false, error: 'Formel ist zu komplex' };
  }
}

function parseMathFormulaUnchecked(raw: string, emit?: Trace): ParseFormulaOutcome {
  const cleaned = preprocessExpression(raw);
  if (!cleaned) {
    return { ok: false, error: 'Bitte eine Formel eingeben' };
  }

  const tokensOrErr = tokenize(cleaned);
  if (typeof tokensOrErr === 'string') {
    return { ok: false, error: tokensOrErr };
  }
  const tokens = tokensOrErr;
  if (tokens.length === 0) {
    return { ok: false, error: 'Formel ist leer' };
  }

  let pos = 0;
  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  const parseExpr = (): EvalNode | string => {
    const leftOrErr = parseTerm();
    if (typeof leftOrErr === 'string') return leftOrErr;
    let node = leftOrErr;

    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
        consume();
        const rightOrErr = parseTerm();
        if (typeof rightOrErr === 'string') return rightOrErr;
        emit?.(tok.op);
        const prev = node;
        const right = rightOrErr;
        node =
          tok.op === '+'
            ? (x: number) => prev(x) + right(x)
            : (x: number) => prev(x) - right(x);
      } else {
        break;
      }
    }
    return node;
  };

  const parseTerm = (): EvalNode | string => {
    const leftOrErr = parseUnary();
    if (typeof leftOrErr === 'string') return leftOrErr;
    let node = leftOrErr;

    while (true) {
      const tok = peek();
      if (tok && tok.type === 'op' && (tok.op === '*' || tok.op === '/')) {
        consume();
        const rightOrErr = parseUnary();
        if (typeof rightOrErr === 'string') return rightOrErr;
        emit?.(tok.op);
        const prev = node;
        const right = rightOrErr;
        node =
          tok.op === '*'
            ? (x: number) => prev(x) * right(x)
            : (x: number) => {
                const d = right(x);
                return Math.abs(d) < 1e-12 ? Number.NaN : prev(x) / d;
              };
      } else {
        break;
      }
    }
    return node;
  };

  const parseUnary = (): EvalNode | string => {
    const tok = peek();
    if (tok && tok.type === 'op' && (tok.op === '+' || tok.op === '-')) {
      consume();
      const innerOrErr = parseUnary();
      if (typeof innerOrErr === 'string') return innerOrErr;
      if (tok.op === '+') return innerOrErr;
      emit?.('neg');
      return (x: number) => -innerOrErr(x);
    }
    return parsePower();
  };

  const parsePower = (): EvalNode | string => {
    const baseOrErr = parsePrimary();
    if (typeof baseOrErr === 'string') return baseOrErr;
    const tok = peek();
    if (tok && tok.type === 'op' && tok.op === '^') {
      consume();
      // Right-associative unary power, e.g. e^-x or 2^x
      const expOrErr = parseUnary();
      if (typeof expOrErr === 'string') return expOrErr;
      emit?.('^');
      return (x: number) => Math.pow(baseOrErr(x), expOrErr(x));
    }
    return baseOrErr;
  };

  const parsePrimary = (): EvalNode | string => {
    const tok = peek();
    if (!tok) {
      return 'Ausdruck unvollständig';
    }
    if (tok.type === 'num') {
      consume();
      const v = tok.value;
      emit?.(v);
      return () => v;
    }
    if (tok.type === 'ident') {
      consume();
      if (tok.name === 'x' || tok.name === 't') {
        emit?.('x');
        return (x: number) => x;
      }
      if (Object.prototype.hasOwnProperty.call(CONSTANTS, tok.name)) {
        const c = CONSTANTS[tok.name];
        emit?.(c);
        return () => c;
      }
      if (Object.prototype.hasOwnProperty.call(FUNCTIONS, tok.name)) {
        const fn = FUNCTIONS[tok.name];
        const next = peek();
        if (!next || next.type !== 'lparen') {
          return `Klammer nach „${tok.name}“ fehlt`;
        }
        consume();
        const argOrErr = parseExpr();
        if (typeof argOrErr === 'string') return argOrErr;
        const close = peek();
        if (!close || close.type !== 'rparen') {
          return 'Schließende Klammer „)“ fehlt';
        }
        consume();
        emit?.('fn');
        return (x: number) => fn(argOrErr(x));
      }
    }
    if (tok.type === 'lparen') {
      consume();
      const innerOrErr = parseExpr();
      if (typeof innerOrErr === 'string') return innerOrErr;
      const close = peek();
      if (!close || close.type !== 'rparen') {
        return 'Schließende Klammer „)“ fehlt';
      }
      consume();
      return innerOrErr;
    }
    return 'Unerwartetes Zeichen im Ausdruck';
  };

  const astOrErr = parseExpr();
  if (typeof astOrErr === 'string') {
    return { ok: false, error: astOrErr };
  }
  if (pos < tokens.length) {
    return { ok: false, error: 'Unerwarteter Rest am Formelende' };
  }

  return {
    ok: true,
    fn: astOrErr,
    normalized: cleaned,
  };
}

export function formatLinearFormula(slope: number, intercept: number): string {
  const m = Number(slope.toFixed(2));
  const b = Number(intercept.toFixed(2));
  const sign = b >= 0 ? '+' : '-';
  return `${m}*x ${sign} ${Math.abs(b)}`;
}

export function formatExponentialFormula(initial: number, rate: number): string {
  const a = Number(initial.toFixed(2));
  const k = Number(rate.toFixed(2));
  return `${a}*exp(${k}*x)`;
}

export function formatParabolaFormula(a: number, h: number, k: number): string {
  const aN = Number(a.toFixed(2));
  const hN = Number(h.toFixed(2));
  const kN = Number(k.toFixed(2));
  const inner =
    Math.abs(hN) < 1e-4
      ? 'x^2'
      : hN > 0
      ? `(x - ${hN})^2`
      : `(x + ${Math.abs(hN)})^2`;
  if (Math.abs(kN) < 1e-4) return `${aN}*${inner}`;
  return `${aN}*${inner} ${kN >= 0 ? '+' : '-'} ${Math.abs(kN)}`;
}

export interface FormulaPreset {
  id: string;
  label: string;
  expr: string;
}

export const LINEAR_FORMULA_PRESETS: FormulaPreset[] = [
  { id: 'lin-std', label: 'Standard (0.75*x + 1)', expr: '0.75*x + 1' },
  { id: 'lin-steep', label: 'Steiler Anstieg (2.2*x - 1.5)', expr: '2.2*x - 1.5' },
  { id: 'lin-neg', label: 'Fallende Gerade (-0.65*x + 4)', expr: '-0.65*x + 4' },
  { id: 'lin-quad', label: 'Parabel (0.25*x^2 + 0.5*x)', expr: '0.25*x^2 + 0.5*x' },
];

export const EXPONENTIAL_FORMULA_PRESETS: FormulaPreset[] = [
  { id: 'exp-std', label: 'Natürliches Wachstum (0.6*exp(0.32*x))', expr: '0.6*exp(0.32*x)' },
  { id: 'exp-double', label: 'Verdopplung (0.5*2^x)', expr: '0.5*2^x' },
  { id: 'exp-fast', label: 'Steiles Wachstum (0.25*exp(0.55*x))', expr: '0.25*exp(0.55*x)' },
  { id: 'exp-decay', label: 'Exponentielle Sättigung (4*(1 - exp(-0.35*x)))', expr: '4*(1 - exp(-0.35*x))' },
];

export const PARABOLA_FORMULA_PRESETS: FormulaPreset[] = [
  { id: 'par-std', label: 'Nach oben geöffnet', expr: '0.35*(x - 1)^2 - 1.5' },
  { id: 'par-unit', label: 'Normalparabel', expr: 'x^2' },
  { id: 'par-down', label: 'Wurfparabel (nach unten)', expr: '-0.3*(x - 0.5)^2 + 3' },
  { id: 'par-wide', label: 'Flache Schale', expr: '0.12*(x + 1.5)^2 - 2' },
];

export const PLOTTER_FORMULA_PRESETS: FormulaPreset[] = [
  { id: 'plt-cubic', label: 'Kubische Kurve', expr: '0.2*x^3 - 1.2*x + 0.5' },
  { id: 'plt-damped', label: 'Gedämpfte Schwingung', expr: '2.6*sin(2*x)*exp(-0.22*abs(x))' },
  { id: 'plt-beat', label: 'Überlagerte Welle', expr: '1.8*cos(x) + 0.9*sin(2.5*x)' },
  { id: 'plt-bell', label: 'Glockenkurve (Gauß)', expr: '3.2*exp(-0.35*x^2)' },
  { id: 'plt-witch', label: 'Versiera der Agnesi', expr: '3/(1 + 0.4*x^2) - 0.8' },
  { id: 'plt-abs', label: 'Betragsfunktion', expr: 'abs(x) - 2' },
  { id: 'plt-tan', label: 'Tangens', expr: '0.7*tan(0.6*x)' },
];
