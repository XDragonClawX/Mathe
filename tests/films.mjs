import assert from 'node:assert/strict';
import { GOLDEN_GROWTH, layoutSquares, PHI, SQUARE_SIDES } from '../src/films/fibonacciSquares.ts';
import { armsAt, CUE, POINT_TO_GALAXY as film, squaresAt } from '../src/films/pointToGalaxy.ts';
import { entryAt } from '../src/films/types.ts';
import { createNautilus, SHELL_GROWTH } from '../src/films/scenes/nautilus.ts';
import { createGalaxy, GALAXY_GROWTH } from '../src/films/scenes/galaxy.ts';
import { createPlanet, STORM_GROWTH } from '../src/films/scenes/planet.ts';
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

// Die Zahlen in den Texten
const perTurn = growth => Math.exp(growth * 2 * Math.PI);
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
