import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

// Vite emits the entry script and preloads its static imports in index.html.
// Check the sum too, so splitting a large file alone cannot hide a regression.
const html = readFileSync('dist/index.html', 'utf8');
const initial = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"/]+\.js)"/g)].map(m => m[1]));
assert.ok(initial.size > 0, 'Kein Startskript in dist/index.html');
let bytes = 0;
let compressed = 0;
for (const name of initial) {
  const file = readFileSync('dist/assets/' + name);
  bytes += file.length;
  compressed += gzipSync(file).length;
}
console.log(`JavaScript beim Start · ${initial.size} Dateien · ${(bytes / 1000).toFixed(1)} kB · gzip ${(compressed / 1000).toFixed(1)} kB`);
assert.ok(compressed <= 360_000, 'JavaScript beim Start überschreitet 360 kB gzip');
for (const name of readdirSync('dist/assets').filter(name => name.endsWith('.js'))) {
  assert.ok(readFileSync('dist/assets/' + name).length <= 500_000, `${name} ist größer als 500 kB`);
}
