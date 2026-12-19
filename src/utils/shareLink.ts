import { worldFor } from '../patterns/worlds';
import {
  isPatternId,
  sanitizePatternValues,
  valueSpecs,
  PALETTES,
  PaletteId,
  PatternId,
} from '../patterns/types';

export interface SharedView {
  patternId: PatternId;
  values: Record<string, number>;
  paletteId: PaletteId;
  worldColors?: boolean;
  formula?: string;
}

/** Reads `#/lorenz?sigma=12&farbe=ocean`. Returns null for unknown models. */
export function parseHash(hash: string): SharedView | null {
  const [id, query = ''] = hash.replace(/^#\/?/, '').split('?');
  if (!isPatternId(id)) return null;
  const patternId = id;
  const search = new URLSearchParams(query);

  const raw: Record<string, number> = {};
  for (const { key } of valueSpecs(patternId)) {
    const text = search.get(key)?.trim();
    if (text) raw[key] = Number(text.replace(',', '.'));
  }
  const values = sanitizePatternValues(patternId, raw);

  const color = search.get('farbe') ?? '';
  const formulaParam = search.get('formel') ?? undefined;
  return {
    patternId,
    values,
    ...(Object.hasOwn(PALETTES, color)
      ? { paletteId: color as PaletteId }
      : { paletteId: worldFor(id).paletteId, worldColors: true }),
    ...(formulaParam ? { formula: formulaParam } : {}),
  };
}

/** An explicit color pins the palette, even when it matches the current theme. */
export function buildHash({
  patternId,
  values,
  paletteId,
  worldColors,
  formula,
}: SharedView): string {
  const search = new URLSearchParams();
  for (const { key, defaultValue } of valueSpecs(patternId)) {
    const value = values[key];
    if (Number.isFinite(value) && Math.abs(value - defaultValue) > 1e-5) {
      search.set(key, String(Number(value.toFixed(4))));
    }
  }
  if (formula && formula.trim()) {
    search.set('formel', formula.trim());
  }
  if (!worldColors || paletteId !== worldFor(patternId).paletteId) search.set('farbe', paletteId);
  const query = search.toString();
  return `#/${patternId}${query ? `?${query}` : ''}`;
}
