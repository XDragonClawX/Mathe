import * as THREE from 'three';
import { ZETA_ZEROS, onCriticalLine, probeOf, spanOf, zeta, zetaSize } from '../patterns/zeta';
import { ROLE_IN_COLOR, ROLE_OUT_COLOR } from '../patterns/formulaRoles';
import type { PaletteConfig } from '../patterns/types';
import { ActivePatternObject, disposeObjectTree, sampleGradient } from './builderShared';
import { LabelPool } from './labelSprites';

/** Länge der Mittelachse in Szeneneinheiten */
const LENGTH = 10;
/** Szeneneinheiten pro mathematischer Einheit quer zur Achse */
const SCALE = 0.95;
const STEPS = 1400;
const SIDES = 5;
const TUBE = 0.035;
/** Treffer liegen auf der Achse und zeigen die Stelle t, also die Eingabe */
const HIT_COLOR = ROLE_IN_COLOR;

export function buildZeta(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const path = Array.from({ length: STEPS + 1 }, () => new THREE.Vector3());

  // Bahn als dünner Schlauch, damit sie aus jeder Richtung gleich stark wirkt
  const tubeGeo = new THREE.BufferGeometry();
  tubeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((STEPS + 1) * SIDES * 3), 3));
  tubeGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array((STEPS + 1) * SIDES * 3), 3));
  const tubeIndex: number[] = [];
  for (let i = 0; i < STEPS; i++) {
    for (let k = 0; k < SIDES; k++) {
      const a = i * SIDES + k;
      const b = i * SIDES + ((k + 1) % SIDES);
      tubeIndex.push(a, b, a + SIDES, b, b + SIDES, a + SIDES);
    }
  }
  tubeGeo.setIndex(tubeIndex);
  const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
  tube.userData.wireOpacity = 0.4;

  // Schleier zwischen Achse und Bahn: Seine Breite ist der Abstand |ζ|
  const veilGeo = new THREE.BufferGeometry();
  veilGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((STEPS + 1) * 6), 3));
  const veilIndex: number[] = [];
  for (let i = 0; i < STEPS; i++) veilIndex.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  veilGeo.setIndex(veilIndex);
  const veilMat = new THREE.MeshBasicMaterial({
    transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false,
  });
  const veil = new THREE.Mesh(veilGeo, veilMat);
  veil.userData.hideInWireframe = true;

  const makeLine = (points: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(points * 3), 3));
    const line = new THREE.Line(geo, new THREE.LineBasicMaterial({ transparent: true, opacity, depthWrite: false }));
    line.userData.wireOpacity = opacity;
    return line;
  };
  const axis = makeLine(2, 0.75);
  const pointer = makeLine(2, 0.95);

  const hits = ZETA_ZEROS.map(() => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 16, 12),
      new THREE.MeshBasicMaterial({ color: HIT_COLOR, toneMapped: false })
    );
    mesh.userData.wireOpacity = 0.4;
    return mesh;
  });
  const runner = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
  );
  runner.userData.wireOpacity = 0.35;

  const labels = new LabelPool(9);
  labels.group.userData.hideInWireframe = false;
  group.add(veil, axis, tube, pointer, runner, ...hits, labels.group);
  for (const obj of [veil, axis, tube, pointer]) obj.frustumCulled = false;

  const anchors: Array<[number, number, number]> = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  let current = { ...initialValues };
  let auto = 0;

  const depth = () => LENGTH * (1 - Math.max(0, Math.min(1, current.flat ?? 0)));
  const zOf = (t: number) => (t / spanOf(current) - 0.5) * depth();

  function place(t: number, out: THREE.Vector3) {
    const [x, y] = zeta(current.sigma ?? 0.5, t);
    return out.set(x * SCALE, y * SCALE, zOf(t));
  }

  function placeRunner() {
    const fixed = probeOf(current);
    const t = fixed > 0 ? fixed : auto * spanOf(current);
    place(t, runner.position);
    const pos = pointer.geometry.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, 0, 0, runner.position.z);
    pos.setXYZ(1, runner.position.x, runner.position.y, runner.position.z);
    pos.needsUpdate = true;
    anchors[2] = [runner.position.x, runner.position.y, runner.position.z];

    // Schilder: laufender Abstand am Punkt, Nullstellen nur mit genug Platz
    labels.begin();
    const size = zetaSize(current.sigma ?? 0.5, t);
    labels.place(
      `Abstand ${size.toFixed(size < 0.1 ? 2 : 1).replace('.', ',')}`,
      runner.position.x, runner.position.y + 0.42, runner.position.z, 0.42, 1, ROLE_OUT_COLOR
    );
    // Zusammengeschoben lägen alle Nullstellen-Schilder übereinander
    if (onCriticalLine(current) && depth() > 3) {
      let last = -Infinity;
      for (const zero of ZETA_ZEROS) {
        const z = zOf(zero);
        if (zero > spanOf(current) || z - last < 1.1) continue;
        last = z;
        labels.place(zero.toFixed(2).replace('.', ','), 0, -0.36, z, 0.34, 0.85, ROLE_IN_COLOR);
      }
    }
    labels.end();
  }

  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const side = new THREE.Vector3();
  const color = new THREE.Color();
  const hitColor = new THREE.Color(HIT_COLOR);

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    current = { ...values };
    const span = spanOf(current);
    for (let i = 0; i <= STEPS; i++) place((i / STEPS) * span, path[i]);

    const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
    const col = tubeGeo.attributes.color as THREE.BufferAttribute;
    const veilPos = veilGeo.attributes.position as THREE.BufferAttribute;
    normal.set(0, 0, 1);
    for (let i = 0; i <= STEPS; i++) {
      const p = path[i];
      tangent.copy(path[Math.min(STEPS, i + 1)]).sub(path[Math.max(0, i - 1)]);
      if (tangent.lengthSq() < 1e-14) tangent.set(1, 0, 0);
      tangent.normalize();
      // Querrichtung vom vorigen Punkt mitnehmen, damit sich der Schlauch nicht verdreht
      normal.addScaledVector(tangent, -normal.dot(tangent));
      if (normal.lengthSq() < 1e-6) {
        normal.set(tangent.y, -tangent.x, 0);
        if (normal.lengthSq() < 1e-6) normal.set(1, 0, 0);
      }
      normal.normalize();
      side.crossVectors(tangent, normal);
      sampleGradient(0.15 + 0.6 * (i / STEPS), palette, color);
      // In der Nähe der Achse leuchtet die Bahn in der Farbe der Treffer
      const near = Math.max(0, 1 - Math.hypot(p.x, p.y) / SCALE / 0.35);
      color.lerp(hitColor, near);
      for (let k = 0; k < SIDES; k++) {
        const a = (k / SIDES) * Math.PI * 2;
        const c = Math.cos(a) * TUBE;
        const s = Math.sin(a) * TUBE;
        const id = i * SIDES + k;
        pos.setXYZ(id, p.x + normal.x * c + side.x * s, p.y + normal.y * c + side.y * s, p.z + normal.z * c + side.z * s);
        col.setXYZ(id, color.r, color.g, color.b);
      }
      veilPos.setXYZ(i * 2, 0, 0, p.z);
      veilPos.setXYZ(i * 2 + 1, p.x, p.y, p.z);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    veilPos.needsUpdate = true;

    const half = depth() / 2 + 0.5;
    const axisPos = axis.geometry.attributes.position as THREE.BufferAttribute;
    axisPos.setXYZ(0, 0, 0, -half);
    axisPos.setXYZ(1, 0, 0, half);
    axisPos.needsUpdate = true;
    axis.material.color.set(ROLE_IN_COLOR);
    pointer.material.color.set(ROLE_OUT_COLOR);
    veilMat.color.set(palette.mid);

    hits.forEach((mesh, i) => {
      mesh.visible = onCriticalLine(current) && ZETA_ZEROS[i] <= span;
      mesh.position.set(0, 0, zOf(ZETA_ZEROS[i]));
    });

    const quarter = path[Math.round(STEPS * 0.85)];
    anchors[0] = [quarter.x, quarter.y, quarter.z];
    anchors[1] = [0, 0, zOf(Math.min(span, ZETA_ZEROS[0]))];
    placeRunner();
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    getBloomScale: () => 0.3,
    facesFront: () => (current.flat ?? 0) > 0.5,
    getLessonAnchors: () => anchors,
    getCalloutAnchors: () => anchors,
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (!playing || probeOf(current) > 0) return;
      // Gleiches Tempo in t, egal wie lang das gezeigte Stück ist
      auto = (auto + (delta * 1.6) / spanOf(current)) % 1;
      placeRunner();
    },
    dispose() {
      labels.dispose();
      disposeObjectTree(group);
    },
  };
}
