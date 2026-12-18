import assert from 'node:assert/strict';
import * as THREE from 'three';
import { EXPERIMENTS } from '../src/patterns/experiments.ts';
import { dragHints } from '../src/patterns/discovery.ts';
import { PATTERNS, PALETTES, createDefaultValues } from '../src/patterns/types.ts';
import { loadPatternPack, createPatternObjectSyncIfReady, drawWireframe } from '../src/engine/patternBuilders.ts';

// Reiner Modelltest ohne GPU. Für Texturen werden nur die Canvas-Aufrufe simuliert.
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      measureText: text => ({ width: text.length * 25 }),
      clearRect() {}, strokeText() {}, fillText() {},
    }),
  }),
};

const defaults = createDefaultValues();
const palette = PALETTES.amber;
const group = new THREE.Group();
const mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
const solid = mesh.material;
const guide = new THREE.Group();
guide.userData.hideInWireframe = true;
const invisible = guide.clone();
invisible.visible = false;
group.add(mesh, guide, invisible);
let shader;
let releases = 0;
assert.throws(() => drawWireframe(group, palette, 0, () => {
  shader = mesh.material;
  assert.equal(shader.wireframe, true);
  assert.equal(guide.visible, false);
  shader.addEventListener('dispose', () => releases++);
  throw new Error('simulierter Renderfehler');
}), /simulierter Renderfehler/);
assert.equal(mesh.material, solid);
assert.equal(guide.visible, true);
assert.equal(invisible.visible, false);
solid.clippingPlanes = [new THREE.Plane()];
for (let i = 1; i <= 100; i++) {
  drawWireframe(group, PALETTES.ocean, i, () => {
    assert.equal(mesh.material, shader);
    assert.equal(shader.uniforms.uTime.value, i);
    assert.equal(shader.clippingPlanes, solid.clippingPlanes);
  });
  assert.equal(mesh.material, solid);
}
solid.dispose();
mesh.geometry.dispose();
assert.equal(releases, 1);

for (const { id, params } of PATTERNS) {
  await loadPatternPack(id);
  const values = defaults[id];
  const model = createPatternObjectSyncIfReady(id, values, palette);
  assert.ok(model, id);
  try {
    const { key, target } = EXPERIMENTS[id];
    if (dragHints[id]) {
      const handle = model.getDragHandles().find(h => h.id === dragHints[id][0]);
      assert.ok(handle, id);
      if (id === 'kepler' || id === 'hyperboloid') {
        const point = new THREE.Vector3(...handle.position);
        assert.equal(model.onDragHandle(handle.id, point, true).values[key], values[key]);
        if (id === 'kepler') point.setLength(values.semiMajor);
        else point.y = 3;
        assert.equal(model.onDragHandle(handle.id, point, false).values[key], target);
        model.onDragEnd?.(handle.id);
      }
    }
    for (const [step, color] of [palette, PALETTES.ocean, palette].entries()) {
      const current = { ...values };
      if (step === 2) {
        current[key] = target;
        model.updateGeometry(current, color);
      }
      if (step === 1 && params.length) current[params[0].key] = params[0].max;
      model.updateFrame(step, 1 / 60, current, color, true);
      const original = new Map();
      model.group.traverse(obj => original.set(obj, [obj.material, obj.visible]));
      drawWireframe(model.group, color, step, () => {
        model.group.traverseVisible(obj => {
          if (!obj.isMesh && !obj.isLine) return;
          for (const mat of [obj.material].flat()) assert.ok(mat.isShaderMaterial, id);
        });
      });
      for (const [obj, [mat, visible]] of original) {
        assert.equal(obj.material, mat, id);
        assert.equal(obj.visible, visible, id);
      }
      model.updatePalette(color, current);
      model.updateGeometry(current, color);
      model.updateFrame(step + 0.01, 1 / 60, current, color, true);
    }
  } finally {
    model.dispose();
  }
}
console.log(`${PATTERNS.length} Modelle bestanden, einschließlich Materialwechsel und Fehlerbehandlung.`);
