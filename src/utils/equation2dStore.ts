import {
  formatExponentialFormula,
  formatLinearFormula,
  formatParabolaFormula,
  parseMathFormula,
} from './formulaParser';

export type CustomFormulaId =
  | 'linear2d'
  | 'exponential2d'
  | 'parabola2d'
  | 'plotter2d';

export interface Analysis2DState {
  showTangent: boolean;
  animateTangent: boolean;
  tangentSpeed: number;
  showIntegral: boolean;
  tangentX: number;
  integralA: number;
  integralB: number;
}

export const DEFAULT_ANALYSIS_2D: Analysis2DState = {
  showTangent: true,
  animateTangent: true,
  tangentSpeed: 1.0,
  showIntegral: false,
  tangentX: 1.8,
  integralA: 0,
  integralB: 3,
};

export interface Equation2DStats {
  x: number;
  y: number;
  slope: number;
  theta: number;
  radius: number;
  worldX: number;
  worldY: number;
  zoomDistance: number;
  tangentX?: number;
  tangentY?: number;
  tangentSlope?: number;
  integralA?: number;
  integralB?: number;
  integralValue?: number;
}

export interface Equation2DRuntime {
  expr: string;
  fn: (x: number) => number;
}

const DEFAULT_LINEAR_EXPR = formatLinearFormula(0.75, 1.0);
const DEFAULT_EXPONENTIAL_EXPR = formatExponentialFormula(0.6, 0.32);
const DEFAULT_PARABOLA_EXPR = formatParabolaFormula(0.35, 1.0, -1.5);
const DEFAULT_PLOTTER_EXPR = '0.2*x^3 - 1.2*x + 0.5';

function compileOrFallback(
  expr: string,
  fallback: (x: number) => number
): (x: number) => number {
  const res = parseMathFormula(expr);
  return res.ok ? res.fn : fallback;
}

const customFormulaRegistry: Record<CustomFormulaId, Equation2DRuntime> = {
  linear2d: {
    expr: DEFAULT_LINEAR_EXPR,
    fn: compileOrFallback(DEFAULT_LINEAR_EXPR, (x) => 0.75 * x + 1.0),
  },
  exponential2d: {
    expr: DEFAULT_EXPONENTIAL_EXPR,
    fn: compileOrFallback(DEFAULT_EXPONENTIAL_EXPR, (x) => 0.6 * Math.exp(0.32 * x)),
  },
  parabola2d: {
    expr: DEFAULT_PARABOLA_EXPR,
    fn: compileOrFallback(DEFAULT_PARABOLA_EXPR, (x) => 0.35 * (x - 1) ** 2 - 1.5),
  },
  plotter2d: {
    expr: DEFAULT_PLOTTER_EXPR,
    fn: compileOrFallback(DEFAULT_PLOTTER_EXPR, (x) => 0.2 * x ** 3 - 1.2 * x + 0.5),
  },
};

export function setStoredCustomFormula(
  id: CustomFormulaId,
  expr: string,
  fn: (x: number) => number
): void {
  customFormulaRegistry[id] = { expr, fn };
}

export function getStoredCustomFormula(id: CustomFormulaId): Equation2DRuntime {
  return customFormulaRegistry[id];
}

export const liveEquation2DStats: Equation2DStats = {
  x: 0,
  y: 1,
  slope: 0.75,
  theta: Math.PI / 4,
  radius: Math.SQRT2,
  worldX: 0,
  worldY: 1,
  zoomDistance: 14,
};

export function updateLiveEquation2DStats(
  next: Partial<Equation2DStats>
): void {
  // Analysis fields disappear when an overlay closes or the model changes.
  Object.assign(liveEquation2DStats, {
    tangentX: undefined, tangentY: undefined, tangentSlope: undefined,
    integralA: undefined, integralB: undefined, integralValue: undefined,
  }, next);
}

export const EULER_CENTER_X = -1.55;
export const EULER_UNIT_R = 2.45;

export function formatCompactNumber(n: number): string {
  if (!Number.isFinite(n)) return '∞';
  const abs = Math.abs(n);
  if (abs === 0) return '0';
  if (abs >= 1e5 || (abs > 0 && abs < 1e-3)) {
    return n.toExponential(2).replace('.', ',');
  }
  if (abs >= 100) return n.toFixed(1).replace('.', ',');
  return n.toFixed(2).replace('.', ',');
}
