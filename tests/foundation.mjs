import assert from 'node:assert/strict';
import { MODEL_CATALOG } from '../src/patterns/catalog.ts';
import { MODEL_QUESTIONS } from '../src/patterns/questions.ts';
import { EXPERIMENTS } from '../src/patterns/experiments.ts';
import { nextDiscovery, observation } from '../src/patterns/discovery.ts';
import { MODEL_CATEGORIES, PATTERN_ORDER, adjacentPattern } from '../src/patterns/categories.ts';
import { MODEL_PACKS } from '../src/patterns/modelPacks.ts';
import { PATTERN_CALLOUTS } from '../src/patterns/callouts.ts';
import { resolveCalloutText } from '../src/patterns/callouts/types.ts';
import { PATTERN_DERIVATIONS } from '../src/patterns/derivations.ts';
import { RELATED_PATTERNS } from '../src/patterns/related.ts';
import { GUIDED_TOURS } from '../src/patterns/tours.ts';
import { PATTERNS, PALETTES, isPatternId, sanitizePatternValues, valueSpecs } from '../src/patterns/types.ts';
import { advanceMotions, startMotion } from '../src/patterns/parameterMotion.ts';
import { parseHash, buildHash } from '../src/utils/shareLink.ts';
import { loadBookmarks } from '../src/utils/bookmarks.ts';
import { loadFavorites } from '../src/utils/favorites.ts';

const ids = PATTERNS.map(p => p.id).sort();
assert.deepEqual(Object.keys(EXPERIMENTS).sort(), ids);
const seen = new Set();
let discovery = 'fibonacci';
while (discovery) {
  assert.ok(!seen.has(discovery), discovery);
  seen.add(discovery);
  discovery = nextDiscovery(discovery, seen);
}
assert.equal(seen.size, ids.length);
assert.match(observation('fibonacci', { angle: 135 }), /1080° · 3 Umdrehungen/);
assert.match(observation('kepler', { semiMajor: 3, eccentricity: 0 }), /3 bis 3/);
assert.match(observation('precession', { shift: 0.2 }), /90°/);
assert.equal(new Set(ids).size, ids.length, 'Doppelte Modell-ID');
assert.deepEqual([...PATTERN_ORDER].sort(), ids, 'Kategorie fehlt oder ist doppelt');
assert.deepEqual(MODEL_PACKS.flatMap(g => g.ids).sort(), ids, 'Paketzuordnung');
assert.equal(new Set(GUIDED_TOURS.map(t => t.id)).size, GUIDED_TOURS.length);
for (const table of [MODEL_CATALOG, MODEL_QUESTIONS, PATTERN_DERIVATIONS, PATTERN_CALLOUTS, RELATED_PATTERNS]) {
  assert.deepEqual(Object.keys(table).sort(), ids);
}

let links = 0;
assert.equal(new Set(Object.values(MODEL_QUESTIONS)).size, ids.length);
for (const id of ids) {
  const { pattern, category, pack, searchText } = MODEL_CATALOG[id];
  const { key, question, target, answer, distractor, why } = EXPERIMENTS[id];
  const param = pattern.params.find(p => p.key === key);
  assert.ok(param && question && answer && distractor && why, id);
  assert.notEqual(answer, distractor, id);
  assert.notEqual(target, param.defaultValue, id);
  assert.equal(sanitizePatternValues(id, { [key]: target })[key], target, id);
  const steps = (target - param.min) / param.step;
  assert.ok(Math.abs(steps - Math.round(steps)) < 1e-6, id);
  for (const val of [param.defaultValue, target, param.min, param.max]) {
    const text = observation(id, sanitizePatternValues(id, { [key]: val }));
    assert.doesNotMatch(text ?? '', /NaN|Infinity|undefined/, id);
  }
  assert.match(MODEL_QUESTIONS[id], /\?$/, id);
  assert.ok(searchText.includes(MODEL_QUESTIONS[id].toLowerCase()), id);
  assert.ok(category && pack && searchText.includes(pattern.shortLabel.toLowerCase()), id);
  assert.equal(adjacentPattern(adjacentPattern(id, 1), -1), id);
  assert.ok(PATTERN_DERIVATIONS[id].steps.length > 0, id);
  const related = RELATED_PATTERNS[id];
  assert.ok(related.length > 0, id);
  assert.equal(new Set(related.map(link => link.id)).size, related.length, id);
  for (const link of related) {
    assert.ok(link.id !== id && isPatternId(link.id) && link.reason.trim(), id);
    links++;
  }
  const specs = valueSpecs(id);
  assert.equal(new Set(specs.map(p => p.key)).size, specs.length, id);
  for (const p of specs) {
    assert.ok(p.step > 0 && p.min <= p.defaultValue && p.defaultValue <= p.max, id + '.' + p.key);
    assert.equal(sanitizePatternValues(id, { [p.key]: NaN })[p.key], p.defaultValue);
  }
  for (const field of ['defaultValue', 'min', 'max']) {
    const values = Object.fromEntries(specs.map(p => [p.key, p[field]]));
    const view = { patternId: id, values, paletteId: 'ocean' };
    assert.deepEqual(parseHash(buildHash(view)), view, id + ' ' + field);
    assert.ok(!/NaN|undefined|Infinity/.test(pattern.formatFormula(values)), id);
    for (const c of PATTERN_CALLOUTS[id]) {
      const label = id + '.' + c.id;
      assert.ok(c.anchor(values).every(Number.isFinite), label);
      for (const text of [c.value(values), c.detail(values), resolveCalloutText(c.note, values)]) {
        assert.doesNotMatch(text, /NaN|undefined|Infinity/, label);
      }
    }
  }
}

for (const tour of GUIDED_TOURS) {
  assert.ok(tour.stops.length);
  for (const [index, stop] of tour.stops.entries()) {
    const entry = MODEL_CATALOG[stop.patternId];
    assert.ok(entry.stops.some(s => s.tourId === tour.id && s.index === index));
    if (stop.paletteId) assert.ok(PALETTES[stop.paletteId]);
    const safe = sanitizePatternValues(stop.patternId, stop.values);
    for (const [key, value] of Object.entries(stop.values ?? {})) {
      assert.equal(safe[key], value, tour.id + '/' + stop.patternId + '.' + key);
    }
  }
}

assert.equal(parseHash('#/constructor'), null);
assert.equal(parseHash('#/fibonacci?angle=137,55').values.angle, 137.55);
assert.equal(parseHash('#/fourier?h1=-2&h2=999').values.h2, 1);
assert.equal(parseHash('#/fourier?h1=-2&h2=999').values.h1, 0);
const storage = {
  'phiraum-param-bookmarks-v1': { constructor: [{ id: 'bad' }],
    fourier: [{ id: 'saved', values: { h1: 2, h2: -123, extra: 5 } }] },
  'phiraum-favorites-v1': ['constructor', 'lorenz', 'lorenz', 'unknown'],
};
globalThis.localStorage = { getItem: key => JSON.stringify(storage[key]) };
globalThis.window = { localStorage };
const stored = loadBookmarks();
assert.deepEqual(Object.keys(stored), ['fourier']);
assert.deepEqual(stored.fourier[0].values, sanitizePatternValues('fourier', { h1: 1, h2: 0 }));
assert.deepEqual(loadFavorites(), ['lorenz']);

// Drei Regler, 20 gemeinsame Zeitpunkte. Kein zweiter Impuls für gleiche Werte.
const params = MODEL_CATALOG.fibonacci.pattern.params.slice(0, 3);
const active = new Map(params.map(p => [p.key, startMotion(p, p.defaultValue, 0)]));
let changes = 0;
let last = {};
for (let time = 60; time <= 1200; time += 60) {
  const patch = advanceMotions(params, active, time);
  changes += Object.keys(patch).length;
  last = { ...last, ...patch };
  assert.equal(advanceMotions(params, active, time), null);
}
assert.equal(changes, 58);
assert.deepEqual(last, { angle: 141.9, count: 730, dome: 1.75 });
console.log(`${ids.length} Modelle, ${MODEL_CATEGORIES.length} Kategorien, ${links} Verweise und ${GUIDED_TOURS.length} Touren geprüft.`);
