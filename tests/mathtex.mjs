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
