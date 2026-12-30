import assert from 'node:assert/strict';
import { library } from '../src/films/library.ts';
import { collection } from '../src/films/scenes/collection.ts';
import { filmHash, filmStudy, filmTime, filmId } from '../src/films/address.ts';
import { pendulum } from '../src/films/scenes/dynamics.ts';
assert.equal(new Set(library.map((x) => x.film.id)).size, 18);
const third = library.slice(10, 17);
assert.deepEqual(
  third.map((x) => x.film.id),
  ['primzahlen', 'zufall', 'materie', 'sonne', 'planeten', 'kraefte', 'alles'],
);
assert.deepEqual(
  third.map((x) => x.film.duration),
  [210, 210, 240, 270, 240, 240, 360],
);
const second = library.slice(5, 10);
assert.deepEqual(
  second.map((x) => x.film.id),
  ['gravitation', 'schwarzes-loch', 'quanten', 'leben', 'universum'],
);
assert.deepEqual(
  second.map((x) => x.film.duration),
  [300, 270, 300, 240, 300],
);
const { parameters, reading } = await import('../src/films/seriesValues.ts');
assert.equal(reading('quanten', 286, 90).includes('50 %'), true);
assert.equal(parameters('leben', 166, 11.2).helix[2], 3);
assert.equal(parameters('leben', 166, 21).helix[2], 3);
assert.equal(parameters('gravitation', 46, 2).v, 2);
for (const { film, stops, tries } of [...second, ...third]) {
  assert.equal(stops.length, film.chapters.length);
  assert.equal(new Set(tries.map((x) => x.id)).size, tries.length);
  for (const q of stops) assert.ok(q.choices[q.correct] && q.hints[q.correct]);
}
const { piValues, primeCount, sample, histogram } = await import('../src/films/thirdValues.ts');
const { links } = await import('../src/films/scenes/finale.ts');
const { connectionCount } = await import('../src/patterns/knowledgeGraph.ts');
assert.equal(links.length, connectionCount);
assert.equal(new Set(links.flat()).size, 96);
assert.equal(primeCount(100), 25);
assert.equal(primeCount(4000), 550);
for (const n of [3, 6, 12, 32, 96]) {
  const [lower, upper, area] = piValues(n);
  assert.ok(lower < Math.PI && upper > Math.PI && Math.abs(area - Math.PI) < 1 / n);
}
assert.equal(
  histogram(800).reduce((a, b) => a + b),
  800,
);
assert.ok(Math.abs(sample(10000).estimate - Math.PI) < 0.1);
assert.ok(links.every(([a, b]) => a >= 0 && b < 96 && a < b));
let chapters = 0,
  experiments = 0;
for (const { film, tries, stops } of library.slice(0, -1)) {
  const part = collection(film);
  const snapshot = (t, hand) => {
    part.update(t, { w: 10, h: 6 }, hand);
    const sizes = part.group.children.map((o) => {
      const n = o.geometry.drawRange.count;
      assert.ok(n <= o.geometry.attributes.position.count, film.id + ' ' + t);
      const data = o.geometry.attributes.position.array.subarray(0, n * 3);
      assert.ok(data.every(Number.isFinite), film.id + ' ' + t);
      return [n, data[0], data.at(-1)];
    });
    assert.ok(
      sizes.some(([n]) => n > 0),
      film.id + ' ' + t,
    );
    return sizes;
  };
  for (const [j, c] of film.chapters.entries()) {
    chapters++;
    assert.ok(c.model.name);
    assert.ok(stops[j].at > c.from && stops[j].at < (film.chapters[j + 1]?.from ?? film.duration));
    const hash = filmHash(c.from, true, film.id);
    assert.equal(filmId(hash), film.id);
    assert.equal(filmTime(hash), c.from);
    assert.ok(filmStudy(hash));
    const start = snapshot(c.from);
    for (const t of [1, 8, 16, 22, 29.99]) snapshot(c.from + t);
    assert.deepEqual(snapshot(c.from), start);
  }
  for (const item of tries) {
    experiments++;
    const [a, b] = item.range(0);
    for (let m = 0; m < Math.max(1, item.modes.length); m++)
      for (const v of [a, b]) snapshot(item.time(v, m), item.growth(v, m));
  }
  snapshot(film.duration);
  part.dispose();
}
const ends = [0, 0.01].map((x) => pendulum(x)[1][3200]);
assert.ok(Math.hypot(...ends[0].map((x, i) => x - ends[1][i])) > 0.1);
console.log('Filmbibliothek:', chapters, 'Kapitel,', experiments, 'Experimente');

import { sceneTime, paths, shadow, density } from '../src/films/reference.ts';
assert.deepEqual(Object.values(paths).flat().sort(), library.map((x) => x.film.id).sort());
assert.equal(parameters('quanten', sceneTime('quanten', 168)).v, 3);
assert.equal(shadow(0).axis, 0);
assert.equal(shadow(0.4).hit, false);
assert.equal(density(0, 0.88), 1);
for (const { film, stops } of library.slice(0, -1)) {
  film.chapters.forEach((chapter, i) => {
    assert.equal(sceneTime(film.id, chapter.from), 30 * i);
    assert.equal(Math.floor(sceneTime(film.id, stops[i].at) / 30), i);
  });
}
import {
  goals,
  lessons,
  spiralNotes,
  numericAnswers,
  spectrum,
  intervals,
} from '../src/films/reference.ts';
for (const { film, stops } of library) {
  assert.ok(goals[film.id], film.id);
  if (film.id === 'punkt-zur-galaxie') {
    assert.equal(spiralNotes.length, film.chapters.length);
    spiralNotes.forEach(([at, simple, deep], i) => {
      assert.ok(at >= film.chapters[i].from && at < (film.chapters[i + 1]?.from ?? film.duration));
      assert.ok(film.captions.some((c) => c.from === at) && simple && deep);
    });
  } else {
    const rows = lessons[film.id];
    assert.equal(rows.length, film.chapters.length);
    rows.forEach(([duration, pause, simple, deep, hint], i) => {
      const question = stops[i];
      assert.ok(simple && deep && simple !== deep && hint);
      assert.ok(duration >= pause + 5);
      assert.equal(question.at, film.chapters[i].from + pause);
      assert.equal(question.hints.length, question.choices.length);
      assert.equal(new Set(question.choices).size, question.choices.length);
      assert.ok(question.hints.every(Boolean));
    });
  }
  for (const [index, [answer, hint]] of Object.entries(numericAnswers[film.id] ?? {})) {
    const j = Number(index);
    const tasks = stops.filter(
      (q) => q.at >= film.chapters[j].from && q.at < (film.chapters[j + 1]?.from ?? film.duration),
    );
    assert.equal(tasks.length, 1);
    const q = tasks[0];
    const expected = q.choices[q.correct];
    assert.equal(answer, expected === 'Viermal' ? 4 : parseFloat(expected));
    assert.ok(hint);
  }
}
assert.deepEqual(spectrum(sceneTime('kreis-zur-welle', 159) % 30), [1, 3, 5]);
assert.deepEqual(spectrum(17), [1, 3, 5, 7]);
assert.deepEqual(spectrum(17, -3), [1, 2, 3, 5]);
assert.deepEqual(intervals(15), { q: 1 / 3, depth: 2 });
assert.equal(intervals(17).depth, 3);
const fixed = sample(2400).estimate;
assert.notEqual(sample(2400, 1).estimate, fixed);
assert.equal(sample(2400).estimate, fixed);
assert.equal(parameters('leben', 166, 2).helix[0], 0.68);
assert.equal(parameters('leben', 166, 2).helix[1], 0.73);
console.log('18 Leitfragen, 154 Kapitel mit Lerntexten, Zahlenaufgaben und Vergleichsversuche geprüft.');
