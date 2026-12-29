import assert from 'node:assert/strict';
import { GOLDEN_GROWTH, layoutSquares, PHI, spiralBeads, SQUARE_SIDES } from '../src/films/fibonacciSquares.ts';
import { armsAt, CUE, POINT_TO_GALAXY as film, squaresAt } from '../src/films/pointToGalaxy.ts';
import { fitOf, GALAXY_GROWTH, perTurn, SHELL_GROWTH, STORM_GROWTH } from '../src/films/growth.ts';
import { TRIES, tryAt } from '../src/films/tries.ts';
import { filmHash, filmTime, isFilmHash } from '../src/films/address.ts';
import { PATTERN_MAP } from '../src/patterns/types.ts';
import { entryAt } from '../src/films/types.ts';
import { createNautilus } from '../src/films/scenes/nautilus.ts';
import { createGalaxy } from '../src/films/scenes/galaxy.ts';
import { createPlanet } from '../src/films/scenes/planet.ts';
import { isLand } from '../src/films/scenes/coast.ts';
import { createSunflower } from '../src/films/scenes/sunflower.ts';

// Quadrate: lückenlos aneinander, ohne Überlappung, Bogen an Bogen
const { squares, boxes } = layoutSquares();
squares.forEach((sq, k) => {
  if (k > 1) assert.equal(sq.side, squares[k - 1].side + squares[k - 2].side);
  const box = boxes[k];
  const area = squares.slice(0, k + 1).reduce((sum, s) => sum + s.side ** 2, 0);
  assert.equal((box.x1 - box.x0) * (box.y1 - box.y0), area, `Lücke nach Quadrat ${k}`);
  if (k === 0) return;
  const end = (s, turn) => [s.cx + s.side * Math.cos(s.start + turn), s.cy + s.side * Math.sin(s.start + turn)];
  const [ax, ay] = end(squares[k - 1], Math.PI / 2);
  const [bx, by] = end(sq, 0);
  assert.ok(Math.hypot(ax - bx, ay - by) < 1e-9, `Spirale reißt bei Quadrat ${k}`);
});
const last = boxes.at(-1);
assert.deepEqual([last.x1 - last.x0, last.y1 - last.y0], [55, 34]);

// Kerne auf der Spirale: gleiche Abstände, ohne Sprung im Winkel, außen bei 1
const { beads } = spiralBeads(520);
const gaps = beads.slice(1).map((b, i) => Math.hypot(b.r * Math.cos(b.a) - beads[i].r * Math.cos(beads[i].a), b.r * Math.sin(b.a) - beads[i].r * Math.sin(beads[i].a)));
assert.ok(Math.max(...gaps) / Math.min(...gaps) < 1.05, 'Abstände der Kerne');
assert.ok(beads.slice(1).every((b, i) => Math.abs(b.a - beads[i].a) < 1.2), 'Winkel springt');
assert.equal(beads.at(-1).r, 1);

// Die Zahlen in den Texten
assert.ok(Math.abs(perTurn(GOLDEN_GROWTH) - PHI ** 4) < 1e-9);
assert.ok(perTurn(GOLDEN_GROWTH) > 6.8 && perTurn(GOLDEN_GROWTH) < 7, 'fast siebenmal');
assert.ok(Math.abs(perTurn(SHELL_GROWTH) - 3) < 0.05, 'rund dreimal');
assert.ok(perTurn(STORM_GROWTH) > 4.6 && perTurn(STORM_GROWTH) < 5, 'knapp fünffach');
assert.ok(Math.abs(perTurn(GALAXY_GROWTH) - 4) < 0.3, 'rund vierfach');
const cues = Object.values(CUE).filter((_, i) => i > Object.keys(CUE).indexOf('armsEnd'));
cues.forEach((at, i) => i && assert.ok(at > cues[i - 1], `Zeitplan bei ${at} s`));
for (const [lon, lat, land] of [[20, 5, 1], [47, -19, 1], [100, 40, 1], [135, -25, 1], [-60, -10, 1], [68, -18, 0], [-30, 10, 0], [-150, 0, 0]]) {
  assert.equal(isLand(lon, lat), Boolean(land), `Land bei ${lon}, ${lat}`);
}
assert.equal(armsAt(CUE.arms34, CUE.arms21, 21), 21);
assert.equal(armsAt(CUE.armsEnd, CUE.arms34, 34), 34);
assert.equal(squaresAt(CUE.squaresEnd), SQUARE_SIDES.length);

for (const list of [film.chapters, film.captions]) {
  assert.equal(list[0].from, 0);
  list.forEach((entry, i) => assert.ok(entry.from < (list[i + 1]?.from ?? film.duration)));
}
for (let t = 0; t <= film.duration; t += 0.25) {
  const { title, text } = entryAt(film.captions, t);
  assert.ok(title && !/NaN|undefined|Infinity/.test(typeof text === 'string' ? text : text(t)), `Text bei ${t} s`);
}

// Adressen und Links zu den Modellen
assert.ok(isFilmHash(filmHash()) && filmTime(filmHash()) === undefined);
assert.equal(filmTime(filmHash(46.126)), 46.13);
assert.ok(isFilmHash(filmHash(46)) && !isFilmHash('#/nautilus?t=4'));
assert.equal(filmTime('#/film/punkt-zur-galaxie?t=abc'), undefined);
const linked = film.chapters.filter(c => c.model);
assert.deepEqual(linked.map(c => c.model.id), ['fibonacci', 'exponential2d', 'fibonacci', 'nautilus', 'vectorfield', 'fibSphere', 'galaxy', 'nautilus']);
linked.forEach(({ model }) => assert.equal(PATTERN_MAP[model.id].shortLabel, model.name));

// Eingreifen: jeder Reglerwert führt an eine Stelle derselben Szene, mit gültigem Text
for (const item of TRIES) {
  assert.equal(tryAt((item.from + item.to) / 2), item, item.id);
  (item.modes.length ? item.modes : ['']).forEach((_, mode) => {
    const [min, max] = item.range(mode);
    const start = item.start(item.from);
    assert.ok(start >= min && start <= max, `${item.id}: Startwert ${start}`);
    for (let v = min; v <= max + 1e-9; v += item.step) {
      const t = item.time(v, mode);
      assert.ok(t >= item.from - 1 && t <= item.to, `${item.id}: ${v} führt zu ${t} s`);
      assert.ok(!/NaN|undefined|Infinity/.test(item.title(v, mode) + item.text(v, mode)), `${item.id}: Text bei ${v}`);
    }
  });
}
const [byHand, counting, ...fits] = TRIES;
assert.ok(Math.abs(squaresAt(byHand.time(5, 0)) - 5) < 1e-4);
assert.match(byHand.text(5, 0), /8 : 5/);
assert.match(byHand.text(9, 0), /55 : 34 ≈ 1,618/);
for (const [mode, n] of [[0, 21], [1, 34]]) {
  const from = mode ? CUE.arms34 : CUE.arms21;
  for (let v = 1; v <= n; v++) assert.equal(armsAt(counting.time(v, mode), from, n), v, `${v} von ${n} Armen`);
}
assert.equal(fits.length, 3);
fits.forEach((item, i) => {
  const target = [SHELL_GROWTH, STORM_GROWTH, GALAXY_GROWTH][i];
  // Die goldene Spirale passt nirgends, die Auflösung überall
  assert.equal(fitOf(item.growth(item.start(0)), target), 0, item.id);
  assert.match(item.text(item.start(0), 0), /zu weit/);
  assert.match(item.text(2, 0), /zu eng/);
  assert.equal(item.title(item.answer, 0), 'Jetzt passt sie');
});

// Spulen ergibt dasselbe Bild wie Abspielen, und alle Werte sind gültig
const view = { w: 10, h: 6 };
const snapshot = part => {
  const values = [];
  part.group.updateMatrixWorld(true);
  part.group.traverseVisible(obj => {
    values.push(...obj.matrixWorld.elements);
    if (obj.isInstancedMesh) values.push(...obj.instanceMatrix.array, ...(obj.instanceColor?.array ?? []));
    if (obj.isLine2) values.push(obj.geometry.instanceCount, obj.material.opacity);
  });
  return values;
};
for (const create of [createSunflower, createNautilus, createPlanet, createGalaxy]) {
  const played = create(), sought = create();
  const frames = [];
  for (let t = 0; t <= film.duration; t += 1.5) {
    played.update(t, view);
    const values = snapshot(played);
    assert.ok(values.every(Number.isFinite), `${create.name} bei ${t} s`);
    frames.push([t, values]);
  }
  for (const [t, values] of frames.reverse()) {
    sought.update(t, view);
    const again = snapshot(sought);
    assert.equal(again.length, values.length, `${create.name} rückwärts bei ${t} s`);
    const off = Math.max(...again.map((v, i) => Math.abs(v - values[i])));
    assert.ok(off < 1e-6, `${create.name} rückwärts bei ${t} s: Abweichung ${off}`);
  }
  played.dispose();
  sought.dispose();
}
console.log('Filme: alles in Ordnung');

// Filmzeit und Lernpausen werden auch bei großen Zeitschritten genau getroffen.
const { stops,transcript } = await import('../src/films/study.ts');
const { FilmStage } = await import('../src/engine/filmStage.ts');
assert.equal(film.duration,150);
assert.equal(stops.length,9);
assert.equal(film.chapters.length,10);
assert.equal(tryAt(CUE.comparison),undefined);
assert.equal(transcript.length,film.captions.length);
assert.ok(transcript.every(c=>c.body.length>0 && !/undefined|NaN/.test(c.body)));
assert.equal(filmTime(filmHash(71.7)+'&lernen=1'),71.7);
const stage = new FilmStage(film,[]);
stage.resize(390,844);
let read;
stage.onTime=(t,playing)=>{read={t,playing}};
stage.rate=0.6;
stage.play(true);
stage.update(1);
assert.deepEqual(read,{t:0.6,playing:true});
for (const [i,q] of stops.entries()) {
  assert(q.at > (stops[i-1]?.at ?? 0) && q.at < film.duration);
  assert(q.choices[q.correct] && q.hints.length===q.choices.length && q.hints.every(Boolean));
  stage.pauseAt=q.at;
  stage.play(true);
  stage.update(300);
  assert.deepEqual(read,{t:q.at,playing:false});
}
stage.pauseAt=Infinity;
stage.play(true);
stage.update(300);
assert.deepEqual(read,{t:150,playing:false});
stage.rate=1.5;
stage.play(true);
stage.update(2);
assert.deepEqual(read,{t:3,playing:true});
stage.dispose();
console.log('Kinomodus, Transkript, neun Denkpausen und Neustart geprüft.');
