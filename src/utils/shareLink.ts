import {
  createDefaultValues,
  FOURIER_OVERTONE_KEYS,
  PALETTES,
  PaletteId,
  PATTERN_MAP,
  PatternId,
} from '../patterns/types';

export interface SharedView {
  patternId: PatternId;
  values: Record<string, number>;
  paletteId: PaletteId;
  formula?: string;
}

export const DEFAULT_PALETTE: PaletteId = 'amber';

interface LinkParam {
  key: string;
  min: number;
  max: number;
  step: number;
}

const DEFAULTS = createDefaultValues();

const hasOwn = (obj: object, key: string) =>
  Object.prototype.hasOwnProperty.call(obj, key);

function linkParams(id: PatternId): LinkParam[] {
  const overtones = FOURIER_OVERTONE_KEYS.map((key) => ({
    key,
    min: 0,
    max: 1,
    step: 0.01,
  }));
  return id === 'fourier'
    ? [...PATTERN_MAP[id].params, ...overtones]
    : PATTERN_MAP[id].params;
}

/** Keeps values from a hand-edited link inside what the slider allows. */
function sanitize(raw: string, param: LinkParam): number | null {
  const num = Number(raw.replace(',', '.'));
  if (raw.trim() === '' || !Number.isFinite(num)) return null;
  const clamped = Math.max(param.min, Math.min(param.max, num));
  if (param.step < 1) return clamped;
  const snapped =
    param.min + Math.round((clamped - param.min) / param.step) * param.step;
  return Math.min(param.max, snapped);
}

/** Reads `#/lorenz?sigma=12&farbe=ocean`. Returns null for unknown models. */
export function parseHash(hash: string): SharedView | null {
  const [id, query = ''] = hash.replace(/^#\/?/, '').split('?');
  if (!hasOwn(PATTERN_MAP, id)) return null;
  const patternId = id as PatternId;
  const search = new URLSearchParams(query);

  const values = { ...DEFAULTS[patternId] };
  for (const param of linkParams(patternId)) {
    const raw = search.get(param.key);
    const value = raw === null ? null : sanitize(raw, param);
    if (value !== null) values[param.key] = value;
  }

  const color = search.get('farbe') ?? '';
  const formulaParam = search.get('formel') ?? undefined;
  return {
    patternId,
    values,
    paletteId: hasOwn(PALETTES, color) ? (color as PaletteId) : DEFAULT_PALETTE,
    ...(formulaParam ? { formula: formulaParam } : {}),
  };
}

/** Only settings that differ from the defaults end up in the link. */
export function buildHash({
  patternId,
  values,
  paletteId,
  formula,
}: SharedView): string {
  const search = new URLSearchParams();
  for (const { key } of linkParams(patternId)) {
    const value = values[key];
    if (Math.abs(value - DEFAULTS[patternId][key]) > 1e-5) {
      search.set(key, String(Number(value.toFixed(4))));
    }
  }
  if (formula && formula.trim()) {
    search.set('formel', formula.trim());
  }
  if (paletteId !== DEFAULT_PALETTE) search.set('farbe', paletteId);
  const query = search.toString();
  return `#/${patternId}${query ? `?${query}` : ''}`;
}
