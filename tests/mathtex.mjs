import assert from 'node:assert/strict';
import katex from 'katex';
import { formulaParts } from '../src/utils/mathTex.ts';
import { PATTERNS } from '../src/patterns/types.ts';

let parts = 0, fallback = [];
for (const p of PATTERNS) {
  if (!p.formatFormula) continue;
  const v = Object.fromEntries((p.params ?? []).map(q => [q.key, q.defaultValue]));
  let f; try { f = p.formatFormula(v); } catch { continue; }
  for (const part of formulaParts(f)) {
    parts++;
    if (part.tex === null) { fallback.push(`${p.id}: ${part.text}`); continue; }
    try { katex.renderToString(part.tex, { throwOnError: true, strict: 'ignore' }); }
    catch (e) { fallback.push(`${p.id}: ${part.text}  →  ${part.tex}  (${e.message.split('\n')[0]})`); }
  }
}
if (process.env.SHOW) for (const p of PATTERNS.slice(0, +process.env.SHOW)) {
  const v = Object.fromEntries((p.params ?? []).map(q => [q.key, q.defaultValue]));
  try { console.log(p.id, '|', formulaParts(p.formatFormula(v)).map(x => x.tex).join(' ‖ ')); } catch {}
}
console.log(`${parts} Formelteile, ${fallback.length} als Klartext.`);
if (fallback.length) console.log(fallback.join('\n'));
assert.ok(fallback.length <= parts * 0.05, 'Zu viele Formeln nicht setzbar');

// Weitblick der Primzahl-Treppe gegen bekannte Werte, Rechteck-Reihe gegen 4/π-Grenzwert
const { primePi, offsetLi, viewLimit, countError, riemannBound, BOUND_FROM } = await import('../src/patterns/primeCounting.ts');
const { fourierHarmonics } = await import('../src/patterns/fourierSeries.ts');
const { strict: check } = await import('node:assert');
check.deepEqual([100, 1000, 1e6].map(primePi), [25, 168, 78498]);
check.ok(Math.abs(offsetLi(1e6) - 78626.5) < 0.1);
check.equal(viewLimit({ limit: 100, far: 4 }), 1e6);
check.equal(viewLimit({ limit: 100 }), 100);
for (let x = BOUND_FROM; x <= 1.8e6; x += 101) check.ok(Math.abs(countError(x)) < riemannBound(x), String(x));
const plateau = fourierHarmonics({ terms: 50 }).reduce((sum, { k, amp }) => sum + amp * Math.sin(k * Math.PI / 2), 0);
check.ok(Math.abs(plateau - Math.PI / 4) < 0.006);
check.equal(fourierHarmonics({ terms: 0, h2: 0.5 })[1].amp, 0.5);
console.log('Primzahlzählung und Rechteck-Reihe geprüft.');

// Verformtes Gitter: Winkeltreue, Kreise unter 1/z und Rückweg beim Ziehen
{
  const c = await import('../src/patterns/conformal.ts');
  const base = { func: 0, morph: 1, triX: -0.9, triY: 0.6, circX: 1.2, circY: 0 };
  let drags = 0;
  for (const func of [0, 1, 2]) {
    for (const morph of [0, 0.35, 0.7, 1]) {
      const v = { ...base, func, morph };
      assert.ok(Math.abs(c.cornerAngle(v) - 60) < 0.1, `Winkel ${func}/${morph}: ${c.cornerAngle(v)}`);
      for (let x = -1.9; x < 2; x += 0.475) {
        for (let y = -1.8; y < 2; y += 0.45) {
          // Direkt an der Polstelle von 1/z gibt es keinen Bildpunkt
          if (func === 0 && Math.hypot(x, y) < 0.1) continue;
          const w = c.mapPoint(v, x, y);
          const [sx, sy] = c.mapSlope(v, x, y);
          const p = c.mapPoint(v, x + 1e-6, y);
          assert.ok(Math.hypot((p[0] - w[0]) / 1e-6 - sx, (p[1] - w[1]) / 1e-6 - sy) < 1e-3 * (1 + Math.hypot(sx, sy) ** 2));
          if (Math.hypot(sx, sy) < 0.2 || Math.hypot(...w) > c.VIEW_RADIUS) continue;
          const back = c.unmapPoint(v, w, [x + 0.03, y - 0.03]);
          assert.ok(back && Math.hypot(back[0] - x, back[1] - y) < 1e-4, `Rückweg ${func}/${morph} ${x} ${y} ${back}`);
          drags++;
        }
      }
    }
  }
  // 1/z macht aus dem Kreis wieder einen Kreis: Mitte und Radius sind bekannt
  const d = 1.2 ** 2 - c.SHAPE_RADIUS ** 2;
  for (let a = 0; a < 6.28; a += 0.3) {
    const [x, y] = c.mapPoint(base, 1.2 + c.SHAPE_RADIUS * Math.cos(a), c.SHAPE_RADIUS * Math.sin(a));
    assert.ok(Math.abs(Math.hypot(x - 1.2 / d, y) - c.SHAPE_RADIUS / d) < 1e-9);
  }
  assert.ok(Math.abs(c.cornerAngle({ ...base, func: 1, triX: 0, triY: -0.45 }) - 120) < 0.1);
  assert.equal(c.cornerAngle({ ...base, triX: 0, triY: -0.45 }), null);
  console.log(`Verformtes Gitter: Winkel, Kreise und ${drags} Rückwege geprüft.`);
}
