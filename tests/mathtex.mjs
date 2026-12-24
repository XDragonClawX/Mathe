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

// Zeta-Funktion: bekannte Werte, alle Nullstellen bis 60 und keine Treffer neben der Geraden
{
  const { zeta, zetaSize, ZETA_ZEROS } = await import('../src/patterns/zeta.ts');
  const near = (a, b, eps, what) => assert.ok(Math.abs(a - b) < eps, `${what}: ${a} statt ${b}`);
  near(zeta(0.5, 0)[0], -1.4603545088, 1e-8, 'ζ(½)');
  near(zeta(0.5, 10)[0], 1.5448952203, 1e-7, 'Re ζ(½ + 10i)');
  near(zeta(0.5, 10)[1], -0.1153364653, 1e-7, 'Im ζ(½ + 10i)');
  // Unabhängiger Weg über die alternierende Reihe mit gemittelten Teilsummen (Borwein)
  const eta = (s, t) => {
    const n = 60;
    const d = [];
    let term = 1 / n;
    let sum = term;
    d.push(n * sum);
    for (let i = 1; i <= n; i++) {
      term *= (4 * (n + i - 1) * (n - i + 1)) / ((2 * i) * (2 * i - 1));
      sum += term;
      d.push(n * sum);
    }
    let re = 0, im = 0;
    for (let k = 0; k < n; k++) {
      const c = (k % 2 ? -1 : 1) * (d[k] - d[n]) / -d[n] * (k + 1) ** -s;
      re += c * Math.cos(t * Math.log(k + 1));
      im -= c * Math.sin(t * Math.log(k + 1));
    }
    const p = 2 ** (1 - s);
    const a = 1 - p * Math.cos(t * Math.LN2), b = p * Math.sin(t * Math.LN2);
    const q = a * a + b * b;
    return [(re * a + im * b) / q, (im * a - re * b) / q];
  };
  for (const s of [0.3, 0.5, 0.7]) for (let t = 0; t <= 60; t += 2.5) {
    const a = zeta(s, t), b = eta(s, t);
    assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-5, `ζ(${s} + ${t}i): ${a} / ${b}`);
  }
  for (const t of ZETA_ZEROS) assert.ok(zetaSize(0.5, t) < 1e-5, `Nullstelle ${t}: ${zetaSize(0.5, t)}`);
  let found = 0;
  let off = Infinity;
  let max = 0;
  for (let t = 0.02; t < 60; t += 0.02) {
    const m = zetaSize(0.5, t);
    if (m < zetaSize(0.5, t - 0.02) && m <= zetaSize(0.5, t + 0.02) && m < 0.03) found++;
    for (const s of [0.3, 0.4, 0.6, 0.7]) { off = Math.min(off, zetaSize(s, t)); max = Math.max(max, zetaSize(s, t)); }
  }
  assert.equal(found, ZETA_ZEROS.length);
  assert.ok(off > 0.03, `kleinster Abstand neben der Geraden ${off}`);
  console.log(`Zeta-Funktion: ${found} Nullstellen bis t = 60, kleinster Abstand daneben ${off.toFixed(3)}, größter Wert ${max.toFixed(1)}.`);
}

// Reihe als Blöcke: Summen, Grenzwerte und lückenlose Zerlegung
{
  const b = await import('../src/patterns/blockSeries.ts');
  assert.ok(Math.abs(b.towerLimit(2) - Math.PI ** 2 / 6) < 1e-10);
  assert.ok(Math.abs(b.towerLimit(3) - 1.2020569031596) < 1e-10);
  assert.ok(Math.abs(b.towerLimit(1.5) - 2.6123753486854) < 1e-9);
  assert.equal(b.towerLimit(1), null);
  assert.ok(Math.abs(b.partialSum(1, 200) - 5.8780309) < 1e-6);
  assert.ok(Math.abs(b.partialSum(1, 2000) - 8.1783681) < 1e-6);
  let most = 0;
  for (const s of [1, 1.05, 1.5, 2, 3]) for (const n of [1, 2, 47, 48, 49, 50, 333, 1999, 2000]) {
    const parts = b.towerParts(s, n);
    most = Math.max(most, parts.length);
    assert.equal(parts[0].from, 1);
    assert.equal(parts.at(-1).to, n);
    parts.forEach((p, i) => assert.ok(!i || (p.from === parts[i - 1].to + 1 && p.bottom === parts[i - 1].top)));
    assert.ok(Math.abs(parts.at(-1).top - b.partialSum(s, n)) < 1e-9);
    const limit = b.towerLimit(s);
    assert.ok(limit === null || parts.at(-1).top < limit);
    assert.ok(parts.at(-1).top <= b.viewHeight(s) + 1e-9, `${s}/${n}`);
  }
  assert.ok(most <= b.MAX_PARTS, String(most));
  console.log(`Reihe als Blöcke: Grenzwerte und Zerlegung geprüft, höchstens ${most} Teile.`);
}

// Feste Farben: Eingabe und Ausgabe werden in jeder Formel eines Funktionsmodells gefunden
{
  const { default: katex } = await import('katex');
  const { FORMULA_ROLES, markRoles, ROLE_MARKS: M, roleOfSymbol } = await import('../src/patterns/formulaRoles.ts');
  const { PATTERN_MAP } = await import('../src/patterns/types.ts');
  const { PATTERN_DERIVATIONS } = await import('../src/patterns/derivations.ts');
  const { formulaParts } = await import('../src/utils/mathTex.ts');
  const show = (text, model) => markRoles(text, model).replaceAll(M.in, '[').replaceAll(M.out, '{').replaceAll(M.end, '|');
  assert.equal(show('f(x) = 0.6*exp(0.32*x)', 'exponential2d'), '{f|([x|) = 0.6*exp(0.32*[x|)');
  assert.equal(show('π(100) = 25   ·   N/ln(N) ≈ 21.7', 'primeCount'), '{π|([100|) = {25|   ·   [N|/ln([N|) ≈ 21.7');
  assert.equal(show('S = 1 + 1/2^(1,5) + …   S ≈ 1,612', 'blockSeries'), '{S| = 1 + 1/2^([1,5|) + …   {S| ≈ {1,612|');
  assert.equal(show('U = π · D   ·   3.142 / 1.00 = 3,1416', 'piRoll'), '{U| = π · [D|   ·   {3.142| / [1.00| = 3,1416');
  assert.equal(show('f(z + h) ≈ f(z) + f′(z) · h', 'conformal'), '{f|([z| + h) ≈ {f|([z|) + f′([z|) · h');
  assert.equal(show('dR/dt = ωΔR·cos(ωt)', 'pulsation'), 'dR/dt = ωΔR·cos(ω[t|)');
  assert.equal(markRoles('σ=10.0', 'lorenz'), 'σ=10.0');
  assert.equal(roleOfSymbol('zeta', 't'), 'in');
  let shown = 0;
  for (const [id, roles] of Object.entries(FORMULA_ROLES)) {
    const p = PATTERN_MAP[id];
    const values = Object.fromEntries(p.params.map(q => [q.key, q.defaultValue]));
    for (const key of roles.params ?? []) assert.ok(p.params.some(q => q.key === key), `${id}: ${key}`);
    const texts = [p.formatFormula(values), PATTERN_DERIVATIONS[id].keyEquation];
    const marked = texts.map(text => markRoles(text, id));
    assert.ok(marked.some(text => text.includes(M.in)) && marked.some(text => text.includes(M.out)), `${id}: Rolle fehlt`);
    for (const text of marked) for (const part of formulaParts(text)) {
      assert.ok(part.tex !== null, `${id}: ${part.text}`);
      katex.renderToString(part.tex, { throwOnError: true, strict: 'ignore', trust: c => c.command === '\\htmlClass' });
      shown++;
    }
  }
  console.log(`Eingabe und Ausgabe: ${Object.keys(FORMULA_ROLES).length} Modelle, ${shown} Formeln gesetzt.`);
}
