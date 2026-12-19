import { PATTERN_MAP, type PatternId } from './types';
import { readings } from './discovery';

type Values = Record<string, number>;
export type SeriesBook = Partial<Record<PatternId, Values[]>>;
export const SERIES_LIMIT = 80;

export function seriesCsv(id: PatternId, rows: Values[]): string {
  const pattern = PATTERN_MAP[id];
  const metrics = rows.length && readings(id, rows[0]);
  if (!metrics) return '';
  // Ausschließlich feste Spaltennamen und Zahlen, keine frei eingegebenen Ausdrücke.
  const columns = ['Versuch', ...pattern.params.map(p => p.label + (p.unit ? ' (' + p.unit.trim() + ')' : '')),
    ...Object.keys(metrics)];
  const lines = rows.map((row, i) => [
    i + 1, ...pattern.params.map(p => row[p.key]), ...Object.values(readings(id, row)!),
  ].map(n => String(Number(n.toPrecision(12))).replace('.', ',')).join(';'));
  return '\uFEFF' + [columns.map(c => '"' + c.replaceAll('"', '""') + '"').join(';'), ...lines].join('\r\n') + '\r\n';
}

