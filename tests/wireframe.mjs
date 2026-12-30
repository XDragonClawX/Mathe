import assert from 'node:assert/strict';
import * as THREE from 'three';
import { EXPERIMENTS } from '../src/patterns/experiments.ts';
import { visualLessons } from '../src/patterns/visualLessons.ts';
import { PATTERN_CALLOUTS } from '../src/patterns/callouts.ts';
import { PATTERN_DERIVATIONS } from '../src/patterns/derivations.ts';
import { formulaControl, proofSymbols, substitution } from '../src/patterns/formulaControls.ts';
import { formulaLinks } from '../src/patterns/formulaLinks.ts';
import { supports2DAnalysis } from '../src/patterns/categories.ts';
import { lessonGuide } from '../src/patterns/lessonMarkers.ts';
import { is2DPattern } from '../src/patterns/categories.ts';
import { WALKS } from '../src/patterns/walkthroughs.ts';
import { sanitizePatternValues } from '../src/patterns/types.ts';
import { getStoredCustomFormula } from '../src/utils/equation2dStore.ts';
import { dragHints } from '../src/patterns/discovery.ts';
import { flightAt, measureExtent, planFlight } from '../src/engine/wireFlight.ts';
import { PATTERNS, PALETTES, createDefaultValues } from '../src/patterns/types.ts';
import { loadPatternPack, createPatternObjectSyncIfReady, drawWireframe } from '../src/engine/patternBuilders.ts';

// Reiner Modelltest ohne GPU. Für Texturen werden nur die Canvas-Aufrufe simuliert.
globalThis.document = {
  createElement: () => ({
    getContext: () => ({
      measureText: text => ({ width: text.length * 25 }),
      clearRect() {}, strokeText() {}, fillText() {},
      beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
      closePath() {}, fill() {}, stroke() {},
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
assert.deepEqual(Object.keys(WALKS).sort(), PATTERNS.map(p => p.id).filter(id => id !== 'fibonacci').sort());
let walkCount = 0;
const bodies = new Set();

assert.match(substitution('bloch','P(0)',{theta:90}), /50 %/);
assert.match(substitution('kepler','a',{semiMajor:3,eccentricity:0.5}), /1,5$/);
assert.equal(formulaControl('plotter2d','h',{}),'secantH');
assert.equal(formulaControl('piArea','Treffer',{mode:1}),'rate');
assert.equal(formulaControl('linear2d','Δx',{}),undefined);
for (const { id, params } of PATTERNS) {
  await loadPatternPack(id);
  const values = defaults[id];
  const model = createPatternObjectSyncIfReady(id, values, palette);
  assert.ok(model, id);
  if (id.startsWith('orbital_') || id === 'galaxy') {
    const points = model.group.children.find(obj => obj.isPoints);
    assert.ok(points?.geometry.drawRange.count > 0, id);
    const { position, sizePhase } = points.geometry.attributes;
    assert.equal(position.count, sizePhase.count);
    assert.ok(position.array.every(Number.isFinite));
    const version = position.version;
    model.updateFrame(1, 1 / 60, values, palette, true);
    assert.equal(position.version, version, 'Keine erneute Positionsübertragung während der Animation');
  }
  try {
    const lesson = visualLessons[id];
    if (lesson) {
      assert.equal(lesson.steps.length, WALKS[id].length, id);
      assert.equal(lesson.symbols.length, PATTERN_CALLOUTS[id].length, id);
      for (const {key,anchor,label} of lesson.steps) {
        assert.ok(Number.isFinite(values[key]) && PATTERN_CALLOUTS[id][anchor] && label.length, id + ' ' + key);
      }
    }
    const links = formulaLinks(id,values,{tangent:true,integral:true}).filter(t=>typeof t!=='string');
    assert.ok(links.length >= 2, id + ' needs two visual links');
    for (const sym of proofSymbols[id] ?? []) {
      assert.ok(PATTERN_DERIVATIONS[id].symbols.some(s=>s.sym===sym),id+' glossary '+sym);
      assert.ok(links.some(t=>t.symbol===sym),id+' trace '+sym);
    }
    if (!supports2DAnalysis(id)) assert.ok(links.some(t=>formulaControl(id,t.symbol,values)), id+' missing control');
    for (const {symbol} of links) {
      const key = formulaControl(id,symbol,values);
      if (!key) continue;
      const param = params.find(p=>p.key===key);
      assert.ok(param,id+' '+symbol+' → '+key);
      for (const value of [param.min, values[key], param.max]) {
        const sample = sanitizePatternValues(id,{...values,[key]:value});
        const result = substitution(id,symbol,sample);
        if (result !== undefined) assert.ok(result && !/NaN|undefined|Infinity/.test(result),id+' '+symbol);
      }
    }
    if (links.length) {
      if (supports2DAnalysis(id)) model.setAnalysis2D({showTangent:true,showIntegral:true});
      if (id === 'fibonacci') model.setBloomProgress(1);
      model.updateFrame(1,1/60,values,palette,true);
      model.group.updateMatrixWorld(true);
      assert.equal(new Set(links.map(t=>t.name)).size,links.length,id);
      assert.equal(new Set(links.map(t=>t.symbol)).size,links.length);
      for(const term of links) {
        const traces = term.traces(model);
        assert.ok(traces.length,id+' '+term.symbol);
        for(const {points} of traces) assert.ok(points.length && points.every(p=>p.toArray().every(Number.isFinite)),id);
      }
      if(supports2DAnalysis(id)) model.setAnalysis2D({showTangent:true,showIntegral:false});
    }
    const { key, target } = EXPERIMENTS[id];
    if (id !== 'fibonacci') {
      const walk = WALKS[id];
      assert.ok(walk.length >= 3, id);
      const custom = id === 'linear2d' || id === 'exponential2d' || id === 'plotter2d';
      const original = custom && getStoredCustomFormula(id);
      let prev;
      for (const step of walk) {
        const snapshot = sanitizePatternValues(id, step.values);
        assert.ok(step.title && step.body.length > 50 && /[.!?]$/.test(step.body) && !bodies.has(step.body), id);
        bodies.add(step.body);
        if (prev) assert.deepEqual(Object.keys(step.values), Object.keys(prev));
        for (const [k,v] of Object.entries(step.values)) assert.equal(snapshot[k], v, id + ' ' + k);
        assert.notDeepEqual(prev, step.values, id);
        prev = step.values;
        model.setExample?.(true);
        model.updateGeometry(snapshot, palette);
        model.updateFrame(0.5, 1 / 60, snapshot, palette, true);
        if (id === 'plotter2d') {
          model.setAnalysis2D({ showTangent: true, animateTangent: true });
          const secant = model.group.getObjectByName('plotter-secant');
          assert.ok(secant.visible);
          const ends = secant.children[0].geometry.attributes.position;
          const slope = (ends.getY(1) - ends.getY(0)) / (ends.getX(1) - ends.getX(0));
          assert.ok(Math.abs(slope - Math.sin(snapshot.secantH) / snapshot.secantH) < 1e-6);
          assert.equal(model.getEquation2DStats().tangentX, 0);
          assert.ok(!model.getDragHandles().some(h => h.id === 'analysis_tangent'));
        }
        model.group.updateMatrixWorld(true);
        if (id === 'bloch') {
          const [x,y,z] = model.getLessonAnchors()[0];
          assert.ok(Math.abs(y/Math.hypot(x,y,z) - Math.cos(snapshot.theta*Math.PI/180)) < 1e-6);
        }
        if (id === 'doubleslit') {
          const anchors = model.getLessonAnchors();
          assert.equal(anchors[0][2] - anchors[2][2],snapshot.slitSep);
        }
        for (const term of formulaLinks(id,snapshot)) {
          if(typeof term==='string') continue;
          for(const trace of term.traces(model)) {
            assert.ok(trace.points.length && trace.points.every(p=>p.toArray().every(Number.isFinite)),id+' '+term.symbol);
          }
        }
        const guide = lessonGuide(id, walk.indexOf(step), snapshot);
        assert.ok(guide.markers.length, id);
        if (guide.connect) assert.equal(guide.markers.length, 2);
        for (const mark of guide.markers) {
          const anchor = mark.live !== undefined ? model.lessonPoints?.[mark.live]?.toArray()
            : model.getLessonAnchors?.()?.[mark.hint] ?? model.getCalloutAnchors?.()?.[mark.hint] ?? mark.point;
          assert.ok(mark.label && anchor?.length === 3 && anchor.every(Number.isFinite), id + ' ' + step.title);
          if (mark.end !== undefined) assert.ok(model.lessonPoints[mark.end].length() > 0, id);
        }
        if (id === 'gravwaves') {
          const [a,b,c,d] = model.lessonPoints;
          assert.ok(Math.abs(a.distanceTo(c) + b.distanceTo(d) - 5.4) < 1e-6);
          assert.ok(Math.abs(a.clone().sub(c).dot(b.clone().sub(d))) < 1e-6);
        }
        if (id === 'kepler') {
          const [star, planet, near, far] = model.lessonPoints;
          const radius = star.distanceTo(planet);
          assert.ok(radius >= near.length()-1e-6 && radius <= far.length()+1e-6);
        }
        if (guide.previous) assert.ok(guide.previous.every(Number.isFinite));
        if (custom) {
          const {x,y} = model.getEquation2DStats();
          const expected = id === 'plotter2d' ? Math.sin(x) :
            id === 'linear2d' ? snapshot.slope*x + snapshot.intercept :
            snapshot.initial*Math.exp(snapshot.rate*x);
          assert.ok(Math.abs(y - expected) < 1e-5, id);
        }
        assert.ok(!/NaN|undefined|Infinity/.test(PATTERNS.find(p => p.id === id).formatFormula(snapshot)), id);
        walkCount++;
      }
      model.setExample?.(false);
      model.updateGeometry(values, palette);
      if (custom) assert.equal(getStoredCustomFormula(id), original);
    }
    if (dragHints[id]) {
      if (id === 'plotter2d') model.setAnalysis2D({showTangent: true});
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
// Gravitationswellen laufen nach außen und drehen sich mit den Schwarzen Löchern (deren Winkel wächst).
for (const id of ['gravwaves', 'bhmerger']) {
  const values = defaults[id];
  const model = createPatternObjectSyncIfReady(id, values, palette);
  let sheet;
  model.group.traverse(obj => {
    const pos = obj.isMesh && !obj.isInstancedMesh && obj.geometry.attributes.color && obj.geometry.attributes.position;
    if (pos && pos.count > (sheet?.count ?? 0)) sheet = pos;
  });
  // Phase θ des Musters cos(2φ − θ) auf einem schmalen Ring
  const phase = r => {
    let re = 0, im = 0;
    for (let i = 0; i < sheet.count; i++) {
      const x = sheet.getX(i), z = sheet.getZ(i);
      if (Math.abs(Math.hypot(x, z) - r) > 0.12) continue;
      const a = 2 * Math.atan2(z, x);
      re += sheet.getY(i) * Math.cos(a);
      im += sheet.getY(i) * Math.sin(a);
    }
    return Math.atan2(im, re);
  };
  const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
  model.updateFrame(0, 0.02, values, palette, true);
  const before = phase(2.5);
  assert.ok(turn(phase(2.5), phase(2.8)) < 0, id + ': Welle läuft nach innen');
  model.updateFrame(0.02, 0.02, values, palette, true);
  assert.ok(turn(before, phase(2.5)) > 0, id + ': Welle dreht sich gegen den Umlauf');
  model.dispose();
}
// Möbiusband: Die Naht muss auch mit Welle geschlossen sein, und der Läufer darf dort nicht die Seite wechseln.
await loadPatternPack('mobius');
for (let twists = 1; twists <= 5; twists++) {
  const values = { ...defaults.mobius, twists, ripple: 0.65, speed: 1 };
  const model = createPatternObjectSyncIfReady('mobius', values, palette);
  const [ribbon, edge, , marker] = model.group.children;
  const odd = twists % 2 === 1;
  const row = 23;
  const at = (attribute, i) => new THREE.Vector3().fromBufferAttribute(attribute, i);
  const dir = () => new THREE.Vector3(0, 1, 0).applyQuaternion(marker.quaternion);
  let gap = 0;
  let edgeGap = 0;
  let kink = 0;
  let jump = 0;
  let turn = 0;
  let previous = null;
  // 14 Sekunden bei Tempo 1: etwas mehr als zwei Umläufe des Läufers
  for (let frame = 0; frame < 14 * 60; frame++) {
    model.updateFrame(frame / 60, 1 / 60, values, palette, true);
    const p = ribbon.geometry.attributes.position;
    const last = p.count - row;
    for (let j = 0; j < row; j++) {
      const across = odd ? row - 1 - j : j;
      gap = Math.max(gap, at(p, last + j).distanceTo(at(p, across)));
      // Richtung vor und nach der Naht
      const before = at(p, last + j).sub(at(p, last - row + j)).normalize();
      const after = at(p, row + across).sub(at(p, across)).normalize();
      kink = Math.max(kink, before.angleTo(after));
    }
    const line = edge.geometry.attributes.position;
    edgeGap = Math.max(edgeGap, at(line, edge.geometry.drawRange.count - 1).distanceTo(at(line, 0)));
    const now = { position: marker.position.clone(), direction: dir() };
    if (previous) {
      jump = Math.max(jump, now.position.distanceTo(previous.position));
      turn = Math.max(turn, now.direction.angleTo(previous.direction));
    }
    previous = now;
  }
  const report = `Möbius, ${twists} Halbdrehungen: Lücke ${gap.toFixed(3)}, Rand ${edgeGap.toFixed(3)}, Knick ${kink.toFixed(2)}, Läufer ${jump.toFixed(3)} / ${turn.toFixed(2)}`;
  assert.ok(gap < 1e-4, `Band an der Naht offen. ${report}`);
  assert.ok(edgeGap < 1e-4, `Randlinie an der Naht offen. ${report}`);
  assert.ok(kink < 0.35, `Band an der Naht geknickt. ${report}`);
  assert.ok(jump < 0.15, `Läufer springt. ${report}`);
  assert.ok(turn < 0.35, `Läufer wechselt schlagartig die Seite. ${report}`);
  model.dispose();
}
// Abroll-Kreis: Beim Rollen werden vorhandene Teile bewegt, nicht in jedem Bild neu gebaut.
{
  const values = { ...defaults.piRoll, roll: 0, diameter: 1, speed: 1 };
  const parts = model => {
    const list = [];
    model.group.traverse(o => list.push(o, o.geometry, o.material));
    return list;
  };
  const shown = model => {
    model.group.updateMatrixWorld(true);
    const list = [];
    model.group.traverseVisible(o => {
      if (!o.isMesh) return;
      const { min, max } = new THREE.Box3().setFromObject(o, true);
      list.push([...min, ...max]);
    });
    return list;
  };
  const build = v => createPatternObjectSyncIfReady('piRoll', v, palette);
  const model = build(values);
  const before = parts(model);
  let seconds = 0;
  for (const roll of [0.05, 0.4, 0.97, 1, 0.6, 0]) {
    for (let i = 0; i < 20; i++) model.updateFrame(seconds += 1 / 60, 1 / 60, values, palette, true);
    model.updateGeometry({ ...values, roll }, palette);
    const fresh = build({ ...values, roll });
    const a = shown(model), b = shown(fresh);
    assert.equal(a.length, b.length, `Abroll-Kreis bei ${roll}: andere Teile sichtbar als beim Neubau`);
    a.forEach((box, i) => box.forEach((n, k) => assert.ok(Math.abs(n - b[i][k]) < 1e-5, `Abroll-Kreis bei ${roll}: Teil ${i} falsch`)));
    fresh.dispose();
  }
  const after = parts(model);
  assert.ok(before.length === after.length && before.every((o, i) => o === after[i]), 'Abroll-Kreis baut beim Rollen Teile neu');
  model.updateGeometry({ ...values, diameter: 2 }, palette);
  assert.ok(!parts(model).includes(before.find(o => o?.isBufferGeometry)), 'Neuer Durchmesser wird nicht übernommen');
  model.dispose();
}
// Vorführung: Der Flug führt durch jedes räumliche Modell, ohne Sprünge oder hastige Schwenks.
{
  const flat = [];
  const at = new THREE.Vector3(), gaze = new THREE.Vector3(), lastAt = new THREE.Vector3(), lastGaze = new THREE.Vector3();
  for (const p of PATTERNS) {
    const model = createPatternObjectSyncIfReady(p.id, defaults[p.id], palette);
    const extent = model.facesFront?.() ? null : measureExtent(model.group);
    const path = extent && planFlight(extent, new THREE.Vector3(...p.cameraPosition));
    model.dispose();
    if (!path) { flat.push(p.id); continue; }
    const steps = 24 * 60;
    let nearest = Infinity, move = 0, turn = 0;
    for (let i = 0; i <= steps; i++) {
      flightAt(path, i / steps, at, gaze);
      assert.ok(Number.isFinite(at.x + gaze.x), `${p.id}: Flugbahn ungültig`);
      assert.ok(Math.abs(gaze.y) < 0.95, `${p.id}: Blick kippt über die Senkrechte`);
      nearest = Math.min(nearest, at.distanceTo(path.center));
      if (i) { move = Math.max(move, at.distanceTo(lastAt) * 60); turn = Math.max(turn, gaze.angleTo(lastGaze) * 60 * 180 / Math.PI); }
      lastAt.copy(at); lastGaze.copy(gaze);
    }
    assert.ok(nearest < 1, `${p.id}: Flug verfehlt die Mitte (${nearest.toFixed(2)})`);
    assert.ok(move < 8, `${p.id}: Flug zu schnell (${move.toFixed(1)})`);
    assert.ok(turn < 75, `${p.id}: Schwenk zu schnell (${turn.toFixed(0)} Grad je Sekunde)`);
  }
  assert.deepEqual(flat.sort(), ['blockSeries', 'conformal', 'euler2d', 'exponential2d', 'linear2d', 'parabola2d', 'pi', 'piArea', 'piRoll', 'plotter2d']);
}
console.log(`${walkCount} Schritte für ${Object.keys(WALKS).length} Modelle geprüft.`);
console.log(`${PATTERNS.length} Modelle bestanden, einschließlich Materialwechsel und Fehlerbehandlung.`);
