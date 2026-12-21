import { EXPERIMENTS } from './experiments';
import { sanitizePatternValues, type PatternId } from './types';

// A prediction always compares two states differing in just one parameter.
export function experimentStart(id: PatternId) {
  const values = sanitizePatternValues(id);
  if (id === 'piArea') Object.assign(values, { mode: 0, slices: 8, unfold: 1 });
  if (id === 'piRoll') Object.assign(values, { roll: 1, speed: 0 });
  return values;
}

export function matchesExperiment(id: PatternId, values: Record<string, number>, start: Record<string, number>) {
  const { key } = EXPERIMENTS[id];
  return Object.keys(start).every(k => k === key || Math.abs(values[k] - start[k]) < 1e-6);
}

