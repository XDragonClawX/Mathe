import './studio.mjs';
import { bridge, connections, connectionCount, knowledgePath, routeTour } from '../src/patterns/knowledgeGraph.ts';
import { worldFor, WORLDS } from '../src/patterns/worlds.ts';
import assert from 'node:assert/strict';
import { MODEL_CATALOG } from '../src/patterns/catalog.ts';
import { MODEL_QUESTIONS } from '../src/patterns/questions.ts';
import { EXPERIMENTS } from '../src/patterns/experiments.ts';
import { observation, readings } from '../src/patterns/discovery.ts';
import { LESSONS } from '../src/patterns/lessons.ts';
import { seriesCsv } from '../src/patterns/series.ts';
import { MODEL_CATEGORIES, PATTERN_ORDER, adjacentPattern } from '../src/patterns/categories.ts';
import { MODEL_PACKS } from '../src/patterns/modelPacks.ts';
import { PATTERN_CALLOUTS } from '../src/patterns/callouts.ts';
import { resolveCalloutText } from '../src/patterns/callouts/types.ts';
import { PATTERN_DERIVATIONS } from '../src/patterns/derivations.ts';
import { nextDiscovery, RELATED_PATTERNS } from '../src/patterns/related.ts';
import { GUIDED_TOURS } from '../src/patterns/tours.ts';
import { mixPoses, poseOf } from '../src/engine/cameraPath.ts';
import { PATTERNS, PALETTES, isPatternId, sanitizePatternValues, valueSpecs } from '../src/patterns/types.ts';
import { advanceMotions, startMotion } from '../src/patterns/parameterMotion.ts';
import { parseHash, buildHash } from '../src/utils/shareLink.ts';
import { loadBookmarks } from '../src/utils/bookmarks.ts';
import { loadFavorites } from '../src/utils/favorites.ts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MapGlyph } from '../src/components/MapGlyph.tsx';
import { MODEL_AREAS } from '../src/patterns/categories.ts';

// Jedes Modell hat ein eigenes Zeichen.
const drawn = new Map();
for (const id of MODEL_AREAS.flatMap(a => a.categories.flatMap(c => c.ids))) {
  const mark = renderToStaticMarkup(createElement(MapGlyph, { id }));
  assert(!/NaN|undefined|Infinity/.test(mark), id);
  assert(!drawn.has(mark), `${id} und ${drawn.get(mark)} teilen sich ein Zeichen`);
  drawn.set(mark, id);
}

const ids = PATTERNS.map(p => p.id).sort();
// Check all directed journeys against independent all-pairs distances.
const distances = ids.map(a => ids.map(b => a === b ? 0 : bridge(a,b) ? 1 : Infinity));
for (let k = 0; k < ids.length; k++) {
  for (const row of distances) {
    for (let j = 0; j < ids.length; j++) row[j] = Math.min(row[j], row[k] + distances[k][j]);
  }
}
for (const [i, from] of ids.entries()) {
  const edges = connections(from);
  assert.equal(new Set(edges.map(e => e.id)).size, edges.length);
  for (const e of edges) {
    assert.ok(e.id !== from && e.reason.trim() && bridge(e.id, from), from);
  }
  for (const [j, to] of ids.entries()) {
    const path = knowledgePath(from, to);
    assert.equal(path[0], from);
    assert.equal(path.at(-1), to);
    assert.equal(path.length - 1, distances[i][j]);
    if (i === j) continue;
    const { stops } = routeTour(path);
    assert.deepEqual(stops.map(s => s.patternId), path);
    assert.ok(stops.every(s => s.headline && s.story && s.highlightParam && !s.values));
  }
}
for (const tour of GUIDED_TOURS.filter(t => ['spirals-across-scales', 'waves-to-orbitals', 'order-in-matter'].includes(t.id))) {
  assert.ok(tour.stops.every((s, i) => !i || bridge(tour.stops[i - 1].patternId, s.patternId)), tour.id);
}
console.log(`${connectionCount} Verbindungen und ${ids.length * (ids.length - 1)} Reisewege geprüft.`);
assert.deepEqual(Object.keys(LESSONS).sort(), ids);
assert.equal(new Set(Object.values(LESSONS).flat()).size, 2 * ids.length);
let seriesCount = 0;
for (const id of ids) {
  const { key, target } = EXPERIMENTS[id];
  const def = PATTERN_DERIVATIONS[id];
  assert.ok(LESSONS[id].every(text => text.trim().length > 32), id);
  assert.ok(def.steps.length >= 2 && def.steps.every(step => step.trim()), id);
  assert.ok(def.symbols.length && def.symbols.every(s => s.sym && s.meaning), id);
  const rows = [sanitizePatternValues(id), sanitizePatternValues(id, { [key]: target })];
  const csv = seriesCsv(id, rows);
  const result = readings(id, rows[0]);
  if (!result) {
    assert.equal(csv, '', id);
    continue;
  }
  seriesCount++;
  const [header, ...lines] = csv.trim().split('\r\n');
  assert.equal(lines.length, 2, id);
  const columns = header.split(';');
  const metrics = Object.keys(result);
  assert.deepEqual(columns.slice(-metrics.length), metrics.map(k => '"' + k + '"'));
  lines.forEach((line, i) => {
    const data = line.split(';').map(v => Number(v.replace(',', '.')));
    assert.equal(data.length, columns.length, id);
    assert.ok(data.every(Number.isFinite), id);
    assert.equal(data[0], i + 1);
    const expected = Object.values(readings(id, rows[i]));
    assert.deepEqual(data.slice(-metrics.length), expected.map(v => Number(v.toPrecision(12))), id);
  });
}
assert.equal(seriesCount, 30);

import { experimentStart, matchesExperiment } from '../src/patterns/experimentState.ts';
import { buildTimeDilation } from '../src/engine/astroOrbitalBuilders.ts';
import { clockRadius, clockRate } from '../src/patterns/clockRates.ts';
for (const id of ids) {
  const { key, target } = EXPERIMENTS[id];
  const start = experimentStart(id);
  assert.deepEqual(sanitizePatternValues(id, start), start, id);
  const end = sanitizePatternValues(id, { ...start, [key]: target });
  assert.equal(end[key], target, id);
  assert.notEqual(start[key], target, id);
  assert.ok(matchesExperiment(id, end, start), id);
  for (const p of valueSpecs(id)) {
    if (p.key === key || p.min === p.max) continue;
    const changed = { ...end, [p.key]: start[p.key] === p.min ? p.max : p.min };
    assert.ok(!matchesExperiment(id, changed, start), id + '/' + p.key);
  }
}
import { learningGoals } from '../src/patterns/learningGoals.ts';
assert.deepEqual(Object.keys(learningGoals).sort(), ids);
assert.equal(new Set(ids.map(id => learningGoals[id].goal)).size, ids.length);
for (const id of ids) {
  const {goal, prior, limit} = learningGoals[id];
  assert.ok(goal.length >= 30 && prior.length >= 8 && limit.length >= 30, id);
}
const equator = experimentStart('bloch');
assert.equal(EXPERIMENTS.bloch.key, 'phi');
assert.deepEqual([equator.theta, equator.phi, equator.rabiFreq], [90, 0, 0]);
for (const phi of [0, EXPERIMENTS.bloch.target]) {
  assert.ok(Math.abs(Object.values(readings('bloch', {...equator, phi}))[0] - 50) < 1e-8);
}
assert.equal(experimentStart('gaussian').lines, 1);
assert.equal(EXPERIMENTS.plotter2d.key, 'secantH');
assert.equal(experimentStart('plotter2d').secantH, 2);
assert.equal(EXPERIMENTS.plotter2d.target, 0.25);
const sectors = experimentStart('piArea');
assert.deepEqual([sectors.mode, sectors.slices, sectors.unfold, EXPERIMENTS.piArea.target], [0,8,1,48]);
assert.equal(sanitizePatternValues('piArea').slices, 16);
assert.equal(experimentStart('piRoll').speed, 0);
const initial = experimentStart('timedilation');
const palette = PALETTES.copper;
const clocks = buildTimeDilation(initial, palette);
const hands = clocks.group.children.filter(o => o.geometry?.type === 'BoxGeometry');
assert.equal(hands.length, 7);
const positions = hands.map(o => o.position.toArray());
for (const mass of [0.35, 0.85, 1.3, 1.35]) {
  const values = { ...initial, mass };
  const angles = hands.map(o => o.rotation.y);
  clocks.updateGeometry(values, palette);
  clocks.updateFrame(0, 1, values, palette, false);
  assert.deepEqual(hands.map(o => o.rotation.y), angles);
  assert.deepEqual(hands.map(o => o.position.toArray()), positions);
  clocks.updateFrame(0, 1, values, palette, true);
  hands.forEach((o,i) => {
    assert.equal(o.position.x, clockRadius(i/6));
    const rate = Math.sqrt(1 - mass / o.position.x);
    assert.ok(Math.abs(o.rotation.y - angles[i] - 2.5 * values.speed * rate) < 1e-10);
  });
  assert.deepEqual(Object.values(readings('timedilation', values)), [10*clockRate(mass,0),10*clockRate(mass,1)]);
}
assert.ok(clockRate(1.3,0) < clockRate(0.85,0));
clocks.dispose();
assert.equal(readings('nbody', { bodies: 10 }).Paare, 45);
assert.equal(readings('nautilus', { growth: 0 })['Radiusfaktor pro Runde'], 1);
assert.ok(Math.abs(readings('pi', { polygon: 6 })['Umfang ÷ Durchmesser'] - 3) < 1e-10);
assert.match(PATTERN_DERIVATIONS.buckyball.keyEquation, /3E = 2K/);
console.log(`${ids.length} Erklärungen und ${seriesCount} Versuchsreihen samt CSV geprüft.`);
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
assert.deepEqual(MODEL_CATEGORIES.map(c => c.world).sort(), Object.keys(WORLDS).sort());
for (const id of ids) {
  const look = worldFor(id);
  assert.ok(PALETTES[look.paletteId] && look.bloom > 0 && look.key > 0 && look.rim > 0, id);
  const automatic = parseHash('#/' + id);
  assert.equal(automatic.paletteId, look.paletteId);
  assert.equal(automatic.worldColors, true);
  assert.equal(buildHash(automatic), '#/' + id);
  const manual = parseHash('#/' + id + '?farbe=amber');
  assert.equal(manual.paletteId, 'amber');
  assert.equal(buildHash(manual), '#/' + id + '?farbe=amber');
}
assert.equal(parseHash('#/galaxy?farbe=invalid').paletteId, 'indigo');
assert.equal(parseHash('#/rose').paletteId, 'rose');
console.log('Themenfarben und fest gewählte Farben in allen Modelllinks geprüft.');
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
    // Die Kamerafahrt muss fertig sein, bevor „Auto“ nach 11 Sekunden weiterschaltet
    const moves = stop.camera ?? [];
    assert.ok(moves.reduce((sum, m) => sum + m.seconds, 0) <= 11, `${tour.id} ${index}: Fahrt zu lang`);
    for (const m of moves) {
      assert.ok(m.seconds > 0);
      assert.ok(Math.abs(m.tilt ?? 0) <= 85 && (m.zoom ?? 1) >= 0.3 && (m.zoom ?? 1) <= 1.5, `${tour.id} ${index}`);
    }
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

import { learningPlan, LEARNING_TRACKS, LEARNING_QUIZ } from '../src/patterns/learningEntry.ts';
import { saveLearningNotes, loadLearningNotes, clearLearningStorage, saveDiscoveries, loadDiscoveries } from '../src/utils/learningProgress.ts';
const allChecks = new Set(LEARNING_QUIZ.map(q => q.id));
assert.equal(allChecks.size, LEARNING_QUIZ.length);
for (const q of LEARNING_QUIZ) {
  assert.ok(ids.includes(q.patternId), q.id);
  assert.equal(new Set(q.options).size, 3, q.id);
  assert.ok(q.options[q.correctIndex]?.trim(), q.id);
  assert.ok(q.hint.trim().length > 20 && q.hint !== q.explanation, q.id);
}
for (const id of ids) {
  const transfers = LEARNING_QUIZ.filter(q => q.patternId === id && q.id === 'transfer-' + id);
  assert.equal(transfers.length, 1, id);
  const oldAnswers = new Set(LEARNING_QUIZ.filter(q => q.patternId === id && !q.id.startsWith('transfer-')).map(q => q.id));
  assert.equal(learningPlan([id], new Set([id]), oldAnswers).next?.question?.id, transfers[0].id);
}
const fullPlan = learningPlan(ids, new Set(ids), allChecks);
assert.equal(fullPlan.total, ids.length + LEARNING_QUIZ.length);
assert.equal(fullPlan.percent, 100);
assert.equal(fullPlan.next, undefined);
assert.equal(learningPlan(ids, new Set(), new Set(['obsolete'])).percent, 0);
for (const path of LEARNING_TRACKS) {
  if (path.tourId) assert.ok(GUIDED_TOURS.find(t => t.id === path.tourId)?.stops.some(stop => path.stations.includes(stop.patternId)));
  const experiments = new Set(), checks = new Set();
  const total = learningPlan(path.stations, experiments, checks).total;
  for (let i=0; i<total; i++) {
    const {next, done} = learningPlan(path.stations, experiments, checks);
    assert.equal(done, i);
    assert.ok(next);
    if (next.question) {
      assert.ok(experiments.has(next.id));
      checks.add(next.question.id);
    } else experiments.add(next.id);
  }
  assert.equal(learningPlan(path.stations, experiments, checks).percent, 100);
}
const learningStorage = new Map();
window.localStorage = { getItem: key => learningStorage.get(key) ?? null,
  setItem: (key, value) => learningStorage.set(key, value), removeItem: key => learningStorage.delete(key) };
saveLearningNotes({fibonacci:'Test'});
saveDiscoveries(new Set(['fibonacci','constructor']));
assert.deepEqual([...loadDiscoveries()], ['fibonacci']);
clearLearningStorage();
assert.equal(loadDiscoveries().size, 0);
assert.equal(loadLearningNotes().fibonacci, 'Test');
console.log(fullPlan.total + ' Lernaufgaben, vier Pfade und Erhalt der Notizen geprüft.');

import { levels, examples, preferenceKey, loadPreference, recommendedLevel } from '../src/patterns/readingLevels.ts';
import { quizQuestionsForModel } from '../src/patterns/learningEntry.ts';
assert.equal(loadPreference(), 'auto');
for (const [level] of levels) {
  window.localStorage.setItem(preferenceKey, level);
  assert.equal(loadPreference(), level);
}
window.localStorage.setItem(preferenceKey, 'invalid');
assert.equal(loadPreference(), 'auto');
for (const id of ids) {
  const questions = quizQuestionsForModel(id);
  assert.equal(recommendedLevel(false, questions, allChecks), 'intro');
  assert.equal(recommendedLevel(true, questions, new Set()), 'observe');
  assert.equal(recommendedLevel(true, questions, allChecks), questions.length ? 'math' : 'observe');
  const {key, target} = EXPERIMENTS[id];
  const base = sanitizePatternValues(id);
  assert.notEqual(base[key], target, id);
  assert.equal(sanitizePatternValues(id, {...base,[key]:target})[key], target, id);
}
assert.deepEqual(Object.keys(examples).sort(), [...ids].sort());
for (const field of ['explore', 'explain', 'bridge', 'problem', 'solution']) {
  const texts = ids.map(id => examples[id][field].trim());
  assert.equal(new Set(texts).size, ids.length, field);
  texts.forEach((text, i) => assert.ok(text.length >= 25, ids[i] + ' ' + field));
}
console.log('Drei Erklärungsebenen für ' + ids.length + ' Modelle mit Rechenschritten, Aufgaben und Lösungen geprüft.');

import { analyse, expression } from '../src/utils/curveStudy.ts';
import { analysisHints } from '../src/patterns/callouts/analysisHints.ts';
import { simpsonIntegral } from '../src/engine/analysis2dOverlay.ts';
const cubic = analyse('f(x) = x^3 - 3x', 4);
assert.equal(cubic.zeros.length,3);
assert.equal(expression(cubic.dp),'3x² − 3');
assert.equal(expression(cubic.ddp),'6x');
assert.deepEqual(cubic.points.map(pt=>pt.label),['Hochpunkt','Tiefpunkt','Wendepunkt']);
assert.deepEqual(cubic.points.map(pt=>Math.round(pt.x)),[-1,1,0]);
assert.equal(analyse('x^4',4).points.length,1);
assert.equal(analyse('(x - 1.17)^2',4).zeros.length,1);
assert.equal(analyse('x^2+1',4).zeros.length,0);
assert.equal(analyse('1/(x-0.123)',4).zeros.length,0);
assert.equal(analyse('sin(x)',4).zeros.length,3);
assert.equal(analyse('abs(x)',4).d(0).toString(),'NaN');
assert.ok(analyse('sin(',4).error);
assert.ok(Math.abs(simpsonIntegral(x=>x*x,3,0,100)+9)<1e-8);
assert.ok(Number.isNaN(simpsonIntegral(x=>1/x,-1,1,100)));
assert.deepEqual(analysisHints(true,true).map(box=>box.label),['Tangente','Ableitung','Integral']);
console.log('Kurvendiskussion, Integral und Hinweise geprüft.');

assert.deepEqual(analyse('x^4',4).zeros,[0]);
assert.deepEqual(analyse('abs(x)-2',6).points,[{x:0,y:-2,label:'Tiefpunkt'}]);
assert.deepEqual(analyse('x^2',6).zeros,[0]);

import { primitive } from '../src/utils/curveStudy.ts';
assert.equal(primitive([0,0,1]),'x³/3');
assert.equal(primitive([0,0,0,0,0,0,1]),'x⁷/7');
const boxes = analysisHints(true,true,'f(x) = x^2');
assert.match(boxes[1].subFormula({}),/2x/);
assert.match(boxes[2].subFormula({}),/x³\/3/);

import { missions, matches, feedback, researchParam } from '../src/patterns/research.ts';
import { saveResearch, loadResearch } from '../src/utils/learningProgress.ts';
const researchIds = new Set();
for (const id of ids) {
  const {min, step, defaultValue} = researchParam(id);
  const target = EXPERIMENTS[id].target;
  const ticks = (target-min)/step;
  assert.ok(Math.abs(ticks-Math.round(ticks)) < 1e-6 && Math.abs(defaultValue-target) > step/2, id);
  researchIds.add(id+'/rebuild');
  for (const task of missions[id] ?? []) {
    const p = researchParam(id,task.key);
    const v = sanitizePatternValues(id,task.start);
    assert.ok(!matches(task,v),task.slug);
    let solutions = 0;
    for(let i=0;i<=Math.round((p.max-p.min)/p.step);i++){
      const attempt=sanitizePatternValues(id,{...v,[task.key]:Number((p.min+i*p.step).toFixed(8))});
      assert.ok(Number.isFinite(task.measure(attempt)),task.slug);
      if(matches(task,attempt)){
        solutions++;
        assert.equal(feedback(task,attempt),task.why);
      }
    }
    assert.equal(solutions,1,task.slug);
    researchIds.add(id+'/'+task.slug);
  }
}
assert.equal(researchIds.size, ids.length+13);
assert.ok(saveResearch(researchIds));
assert.deepEqual(loadResearch(),researchIds);
clearLearningStorage();
assert.equal(loadResearch().size,0);
assert.equal(loadLearningNotes().fibonacci,'Test');
console.log(researchIds.size+' Forschungsaufgaben, Reglergrenzen und Speicherung geprüft.');

import { targetFor, directionHint, trend, handleFor } from '../src/patterns/labCoach.ts';
for (const id of ids) {
  const param = researchParam(id);
  const target = targetFor(param,undefined,EXPERIMENTS[id].target);
  assert.match(directionHint(target,target,param),/erreicht/);
  assert.match(directionHint(param.defaultValue,target,param),target>param.defaultValue?/rechts/:/links/);
  for (const task of missions[id] ?? []) {
    const control=researchParam(id,task.key);
    const value=targetFor(control,task,target);
    assert.ok(matches(task,{...task.start,[task.key]:value}),task.slug);
  }
}
assert.match(trend(4,3,7,1),/Näher/);
assert.match(trend(3,4,7,1),/entfernt/);
assert.match(trend(3,8,7,1),/überschritten/);
assert.match(trend(4,4,7,1),/Gleicher/);
assert.match(trend(6,5,7,1),/Fast/);
assert.equal(handleFor('parabola2d','a'),'arm');
assert.equal(handleFor('fibonacci','angle'),null);
console.log('Hinweise für 101 Aufgaben und fünf Rückmeldungen geprüft.');

import { reviewRound, readReviews, recordReview, REVIEW_KEY, calendarDay } from '../src/utils/reviews.ts';
const roundTasks = fullPlan.tasks;
assert.equal(roundTasks.length, ids.length + LEARNING_QUIZ.length);
assert.equal(calendarDay(new Date(2026,2,30))-calendarDay(new Date(2026,2,29)),1);
window.localStorage.setItem(REVIEW_KEY,'{"quiz/x":null,"lab/a":{"stage":-1,"due":0}}');
assert.deepEqual(readReviews(),{});
const sample = 'quiz/'+LEARNING_QUIZ[0].id;
const lab = 'lab/fibonacci';
recordReview(sample,true,10);
recordReview(lab,false,11);
const openRound = reviewRound(roundTasks, readReviews(),11);
assert.equal(openRound.ready,2);
assert.deepEqual(openRound.cards.map(c=>c.key).slice(0,2),[lab,sample]);
assert.equal(openRound.cards[2].priority,3);
recordReview(lab,true,11);
assert.equal(recordReview(lab,true,11)[lab].due,12);
let day = 12;
for(const gap of [3,7,14,30,30]){
  assert.equal(recordReview(lab,true,day)[lab].due,day+gap);
  day+=gap;
}
assert.equal(recordReview(lab,false,day)[lab].stage,0);
assert.equal(recordReview(lab,true,day)[lab].due,day+1);
clearLearningStorage();
assert.deepEqual(readReviews(),{});
assert.equal(loadLearningNotes().fibonacci,'Test');
assert.equal(reviewRound(learningPlan(ids,new Set(),new Set()).tasks,{}).cards[0].priority,2);
console.log('Lernrunde, Wiederholungen und Rückmeldungen geprüft.');

// Kamerafahrt: genaue Endpunkte, kürzester Weg herum, gleichmäßiger Zoom
{
  const from = poseOf({ angle: 170, tilt: 0, seconds: 1 }, [0, 0, 8], [0, 0, 0]);
  const to = poseOf({ angle: -170, tilt: 30, zoom: 0.5, target: [1, 2, 3], seconds: 1 }, [0, 0, 8], [0, 0, 0]);
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} statt ${b}`);
  near(mixPoses(from, to, 0).radius, 8);
  const end = mixPoses(from, to, 2);
  near(end.radius, 4);
  near(end.phi, Math.PI / 3);
  near(end.theta, 190 * Math.PI / 180);
  assert.deepEqual(end.target, [1, 2, 3]);
  near(mixPoses(from, to, 0.5).radius, Math.sqrt(32));
  near(mixPoses(from, to, 0.5).theta, Math.PI);
}
