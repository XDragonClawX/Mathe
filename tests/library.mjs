import assert from 'node:assert/strict';
import { library } from '../src/films/library.ts';
import { collection } from '../src/films/scenes/collection.ts';
import { filmHash, filmStudy, filmTime, filmId } from '../src/films/address.ts';
import { pendulum } from '../src/films/scenes/dynamics.ts';
assert.equal(new Set(library.map((x) => x.film.id)).size, 6);
let chapters = 0,
  experiments = 0;
for (const { film, tries, stops } of library.slice(0, 5)) {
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
    assert.ok(stops[j].at > c.from && stops[j].at < c.from + 30);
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
    for (const v of [a, b]) snapshot(item.time(v, 0), item.growth(v));
  }
  snapshot(film.duration);
  part.dispose();
}
const ends = [0, 0.01].map((x) => pendulum(x)[1][3200]);
assert.ok(Math.hypot(...ends[0].map((x, i) => x - ends[1][i])) > 0.1);
console.log('Filmbibliothek:', chapters, 'Kapitel,', experiments, 'Experimente');
