import assert from 'node:assert/strict';
import * as THREE from 'three';
import { LIVE_MODELS } from '../src/patterns/liveMath.ts';
import { LIVE_IDS } from '../src/patterns/liveIds.ts';
import { createLiveStrands } from '../src/engine/liveStrands.ts';
import { PATTERNS, PALETTES } from '../src/patterns/types.ts';

const palette = Object.values(PALETTES)[0];
const near = (a, b, eps, text) => assert.ok(Math.abs(a - b) <= eps, `${text}: ${a} statt ${b}`);

assert.deepEqual([...LIVE_IDS].sort(), Object.keys(LIVE_MODELS).sort());
for (const [id, model] of Object.entries(LIVE_MODELS)) {
  const params = PATTERNS.find(p => p.id === id).params;
  const defaults = Object.fromEntries(params.map(p => [p.key, p.defaultValue]));
  const cases = [defaults, ...params.flatMap(p => [p.min, p.max].map(v => ({ ...defaults, [p.key]: v })))];
  if (id === 'torusknot') cases.push({ ...defaults, p: 4, q: 6 });
  for (const values of cases) {
    const path = model.build(values, 6);
    assert.equal(path.positions.length, 6 * path.samples * 3);
    assert.ok(path.positions.every(Number.isFinite), `${id}: ungültiger Punkt`);
    const rows = model.formulas(values);
    for (const u of [0, 0.37, 1]) {
      const now = path.read(u);
      assert.equal(now.rows.length, rows.length, `${id}: Zeilen und Werte passen nicht zusammen`);
      // Der verfolgte Punkt liegt auf Faden 0
      const i = u * (path.samples - 1);
      const a = Math.floor(i) * 3, b = Math.ceil(i) * 3;
      now.place.forEach((v, k) => near(v, (path.positions[a + k] + path.positions[b + k]) / 2, 0.12, `${id} u=${u}`));
    }
    if (model.closed) for (let j = 0; j < 6; j++) for (let k = 0; k < 3; k++) {
      const first = j * path.samples * 3 + k;
      near(path.positions[first + (path.samples - 1) * 3], path.positions[first], 1e-4, `${id}: Faden ${j} offen`);
    }
  }
}

// Torusknoten: Formel von Hand nachgerechnet, t = π/2 bei p = 3, q = 5
const knot = LIVE_MODELS.torusknot.build({ p: 3, q: 5, tube: 0.17 }, 1).read(0.25);
[2.45, 0, 1.05, -2.45].forEach((v, i) => near(knot.rows[i], v, 1e-9, 'Torusknoten Zeile ' + i));
assert.match(LIVE_MODELS.torusknot.formulas({ p: 4, q: 6 })[1], /2·t/);

// Lissajous, Blüte und Spirograph von Hand nachgerechnet
const saj = LIVE_MODELS.lissajous.build({ freqA: 3, freqB: 4, freqC: 5, phase: 90 }, 1).read(0.25);
[0, 0, 3.25].forEach((v, i) => near(saj.rows[i], v, 1e-9, 'Lissajous Zeile ' + i));
const bloom = { petals: 6, layers: 8, twist: 0, openness: 1 };
near(LIVE_MODELS.rose.build(bloom, 2).read(0).rows[0], 4.2 * 1.06, 1e-9, 'Blüte Blattspitze');
near(LIVE_MODELS.rose.build(bloom, 2).read(1 / 12).rows[0], 4.2 * 0.34, 1e-9, 'Blüte zwischen den Blättern');
const wheel = LIVE_MODELS.spirograph.build({ outerR: 9, innerR: 4, pen: 2.3 }, 3);
near(wheel.read(0).rows[0], 7.3, 1e-9, 'Spirograph Start');
near(wheel.read(1).t, 8 * Math.PI, 1e-9, 'Spirograph Umläufe');

// Doppelpendel: Ohne Reibung bleibt die Energie gleich
{
  const L1 = 1.75, L2 = 1.25, m2 = 1.1, g = 9.8;
  const path = LIVE_MODELS.pendulum.build({ length2: L2, mass2: m2, gravity: g }, 24);
  const energy = i => {
    const [p, q, r] = [i - 1, i, i + 1].map(k => path.read(k / (path.samples - 1)));
    const turn = d => Math.atan2(Math.sin(d), Math.cos(d));
    const [a, b] = q.rows;
    const v = turn(r.rows[0] - p.rows[0]) / 0.02, w = turn(r.rows[1] - p.rows[1]) / 0.02;
    return 0.5 * (1 + m2) * (L1 * v) ** 2 + 0.5 * m2 * (L2 * w) ** 2 + m2 * L1 * L2 * v * w * Math.cos(a - b)
      - (1 + m2) * g * L1 * Math.cos(a) - m2 * g * L2 * Math.cos(b);
  };
  for (const i of [300, 900, 1500, 2300]) near(energy(i), energy(5), 1.5, 'Doppelpendel Energie Schritt ' + i);
}

// Rössler: Die Zeilen sind die Steigung der Bahn
{
  const path = LIVE_MODELS.rossler.build({ a: 0.2, b: 0.2, c: 5.7 }, 2);
  const [p, q, r] = [999, 1000, 1001].map(k => path.read(k / (path.samples - 1)));
  q.rows.forEach((v, k) => near((r.point[k] - p.point[k]) / (r.t - p.t), v, 0.05, 'Rössler Steigung'));
}

// Lorenz: Steigung passt zur Bewegung, Fäden starten eng und laufen auseinander
const chaos = { sigma: 10, rho: 28, beta: 2.67 };
const lorenz = LIVE_MODELS.lorenz.build(chaos, 40);
const step = 1 / (lorenz.samples - 1);
const [before, now, after] = [-1, 0, 1].map(k => lorenz.read(0.4 + k * step));
now.rows.forEach((v, k) => near((after.point[k] - before.point[k]) / (after.t - before.t), v, 1.5, 'Lorenz Steigung'));
const gap = i => {
  const at = j => new THREE.Vector3().fromArray(lorenz.positions, (j * lorenz.samples + i) * 3);
  return at(0).distanceTo(at(39));
};
assert.ok(gap(0) < 0.01, 'Lorenz: Fäden starten nicht am selben Ort');
let widest = 0;
for (let i = 2000; i < lorenz.samples; i++) widest = Math.max(widest, gap(i));
assert.ok(widest > 2, 'Lorenz: Fäden bleiben zusammen');

// Bild: Punkt läuft, lässt sich halten und setzt danach fort
for (const id of Object.keys(LIVE_MODELS)) {
  const values = Object.fromEntries(PATTERNS.find(p => p.id === id).params.map(p => [p.key, p.defaultValue]));
  const live = createLiveStrands(id, true);
  const camera = new THREE.PerspectiveCamera(45, 1.6, 0.1, 100);
  camera.position.set(0, 0, 14);
  camera.updateMatrixWorld();
  const home = new THREE.Matrix4();
  const run = playing => { live.update(0.5, playing, values, palette, home); return live.frame(camera, 1000, 600); };
  const u = run(false).u;
  assert.ok(run(true).u > u);
  live.hold(0.5);
  assert.equal(run(true).u, 0.5);
  assert.equal(run(true).held, true);
  live.hold(null);
  const frame = run(true);
  assert.ok(frame.u > 0.5 && !frame.held);
  assert.equal(frame.table.length, 5);
  assert.ok(frame.screen.visible && frame.screen.x > 0 && frame.screen.x < 1000);
  live.dispose();
}
console.log('Live-Rechnung: alles in Ordnung');
