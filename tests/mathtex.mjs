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
