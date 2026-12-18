import { MODEL_QUESTIONS } from './questions';
import { categoryOf, is2DPattern } from './categories';
import { PATTERN_TO_PACK } from './modelPacks';
import { GUIDED_TOURS } from './tours';
import { PATTERNS, type PatternDef, type PatternId } from './types';

/** Gemeinsame, einmalig abgeleitete Daten für Menü, Suche und Touren.
 * Die Geometrie und die Herleitungen werden hier bewusst nicht importiert. */
function describe(pattern: PatternDef) {
  const { id, title, shortLabel, subtitle, natureExamples } = pattern;
  const question = MODEL_QUESTIONS[id];
  const category = categoryOf(id);
  const dimension = is2DPattern(id) ? '2d ebene gleichung' : '3d';
  const stops = GUIDED_TOURS.flatMap((tour) =>
    tour.stops.flatMap((stop, index) =>
      stop.patternId === id ? [{ tourId: tour.id, index, headline: stop.headline }] : []
    )
  );
  const searchText = [
    shortLabel, title, question, subtitle, category, natureExamples, dimension,
    ...stops.map((stop) => stop.headline),
  ].join(' ').toLowerCase();
  return { pattern, question, category, pack: PATTERN_TO_PACK[id], stops, searchText };
}

export const MODEL_CATALOG = Object.fromEntries(
  PATTERNS.map((pattern) => [pattern.id, describe(pattern)])
) as Record<PatternId, ReturnType<typeof describe>>;
