import assert from 'node:assert/strict';
import { studio, reading } from '../src/patterns/studio.ts';
import { sanitizePatternValues } from '../src/patterns/types.ts';
import { transferQuestions } from '../src/patterns/transferQuestions.ts';

assert.deepEqual(
  studio.map((l) => l.id),
  ['linear2d', 'parabola2d', 'fibonacci', 'piRoll', 'plotter2d'],
);
for (const lesson of studio) {
  const { id, start, target, min, max, step, settings } = lesson;
  assert.notEqual(start, target);
  for (const n of [min, start, target, max]) {
    assert(n >= min && n <= max);
    const ticks = (n - min) / step;
    assert(Math.abs(ticks - Math.round(ticks)) < 1e-6);
    const params = settings(n);
    const actual = sanitizePatternValues(id, params);
    for (const key of Object.keys(params))
      assert(Math.abs(actual[key] - params[key]) < 1e-6, id + ' ' + key);
    assert.doesNotMatch(reading(id, n).join(' '), /NaN|undefined|Infinity/);
  }
  const q = transferQuestions.find((q) => q.patternId === id);
  assert(q);
  for (const i of [0, 1, 2]) if (i !== q.correctIndex) assert(q.feedback[i]?.length > 20);
}
assert.match(reading('linear2d', 2)[1], /7 €/);
assert.match(reading('parabola2d', 2)[1], /2 \| −1/);
assert.match(reading('fibonacci', 135)[1], /1\.080°/);
assert.match(reading('piRoll', 100)[0], /3,142/);
assert.match(reading('plotter2d', 0.25)[0], /0,9896/);
console.log('Lernstudio: fünf Experimente, Messwerte, Parameter und Hinweise geprüft.');
import { PATTERN_ORDER, MODEL_CATEGORIES } from '../src/patterns/categories.ts';
import { PATTERN_MAP } from '../src/patterns/types.ts';
import { learningGoals } from '../src/patterns/learningGoals.ts';
import { EXPERIMENTS } from '../src/patterns/experiments.ts';
import { experimentStart, matchesExperiment } from '../src/patterns/experimentState.ts';
import { observation } from '../src/patterns/discovery.ts';
import { examples } from '../src/patterns/readingLevels.ts';

assert.equal(MODEL_CATEGORIES.length, 17);
assert.equal(new Set(PATTERN_ORDER).size, 96);
assert.deepEqual(new Set(PATTERN_ORDER), new Set(Object.keys(PATTERN_MAP)));
assert.equal(transferQuestions.length, PATTERN_ORDER.length);
for (const id of PATTERN_ORDER) {
  const quiz = transferQuestions.find((q) => q.patternId === id);
  assert.equal(quiz?.id, 'transfer-' + id);
  const hints = quiz.options
    .map((_, i) => (i === quiz.correctIndex ? undefined : quiz.feedback?.[i]))
    .filter(Boolean);
  assert.equal(new Set(hints).size, 2, id);
  assert(
    hints.every((h) => h.length > 20),
    id,
  );
  for (const text of [...Object.values(learningGoals[id]), ...Object.values(examples[id])])
    assert(text.trim().length > 0, id);
  const { key, target, answer, distractor } = EXPERIMENTS[id];
  assert.notEqual(answer, distractor);
  const start = experimentStart(id);
  assert.notEqual(start[key], target, id);
  const param = PATTERN_MAP[id].params.find((p) => p.key === key);
  const ticks = (target - param.min) / param.step;
  assert(Math.abs(ticks - Math.round(ticks)) < 1e-6, id);
  const result = sanitizePatternValues(id, { ...start, [key]: target });
  assert.equal(matchesExperiment(id, result, start), true, id);
  assert(Math.abs(result[key] - target) < 1e-6, id);
  for (const values of [start, result]) {
    const label = observation(id, values);
    if (label) assert.doesNotMatch(label, /NaN|undefined|Infinity/, id);
  }
}
console.log(
  '96 Lernstudio-Experimente, 96 Transferfragen und 192 individuelle Fehlerrückmeldungen geprüft.',
);
