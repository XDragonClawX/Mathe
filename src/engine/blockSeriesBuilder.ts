import * as THREE from 'three';
import {
  MAX_PARTS,
  blockCount,
  exponentOf,
  towerLimit,
  towerParts,
  viewHeight,
  type TowerPart,
} from '../patterns/blockSeries';
import { ROLE_OUT_COLOR } from '../patterns/formulaRoles';
import type { PaletteConfig } from '../patterns/types';
import { ActivePatternObject, disposeObjectTree, sampleGradient } from './builderShared';
import { LabelPool } from './labelSprites';

const TOWER_HEIGHT = 5.4;
const BASE_Y = -2.6;
const BLOCK_WIDTH = 2;
const STAIR_WIDTH = 9;
/** Höhe und Grenze sind das Ergebnis der Summe */
const LIMIT_COLOR = ROLE_OUT_COLOR;
const MAX_TICKS = 10;

const german = (n: number, digits = 2) => n.toFixed(digits).replace('.', ',');

export function buildBlockSeries(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const blocks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.25 }),
    MAX_PARTS
  );
  blocks.frustumCulled = false;
  blocks.userData.wireOpacity = 0.3;

  // Grenzebene: durchsichtige Decke, unter der der Turm bleibt
  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: LIMIT_COLOR, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false,
    })
  );
  ceiling.userData.hideInWireframe = true;
  const frame = new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(
      [[-1, -1], [1, -1], [1, -1], [1, 1], [1, 1], [-1, 1], [-1, 1], [-1, -1]].map(
        ([x, z]) => new THREE.Vector3(x / 2, 0, z / 2)
      )
    ),
    new THREE.LineBasicMaterial({ color: LIMIT_COLOR, toneMapped: false })
  );
  frame.userData.wireOpacity = 0.9;

  const rulerGeo = new THREE.BufferGeometry();
  rulerGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((MAX_TICKS + 1) * 6), 3));
  const ruler = new THREE.LineSegments(rulerGeo, new THREE.LineBasicMaterial({ transparent: true, opacity: 0.7 }));
  ruler.frustumCulled = false;
  ruler.userData.wireOpacity = 0.6;

  const cursor = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
  );
  cursor.userData.wireOpacity = 0.35;

  const labels = new LabelPool(20);
  labels.group.userData.hideInWireframe = false;
  group.add(blocks, ceiling, frame, ruler, cursor, labels.group);

  const anchors: Array<[number, number, number]> = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let parts: TowerPart[] = [];
  let current = { ...initialValues };
  let scale = 1;
  let count = 1;
  let phase = 1;

  const spread = () => Math.max(0, Math.min(1, current.spread ?? 0));
  const yOf = (height: number) => BASE_Y + height * scale;

  /** Linke und rechte Kante. Aufgefächert ist die Achse logarithmisch. */
  function edges(from: number, to: number): [number, number] {
    const k = spread();
    const unit = STAIR_WIDTH / Math.log(count + 1);
    const left = -STAIR_WIDTH / 2 + Math.log(from) * unit;
    const right = -STAIR_WIDTH / 2 + Math.log(to + 1) * unit;
    return [
      THREE.MathUtils.lerp(-BLOCK_WIDTH / 2, left, k),
      THREE.MathUtils.lerp(BLOCK_WIDTH / 2, right, k),
    ];
  }

  function placeLabels() {
    const s = exponentOf(current);
    const limit = towerLimit(s);
    const k = spread();
    const leftEdge = THREE.MathUtils.lerp(-BLOCK_WIDTH / 2, -STAIR_WIDTH / 2, k) - 0.45;
    const above = BASE_Y + TOWER_HEIGHT + 0.5;
    // Bei der Treppe läuft das andere Schild rechts entlang der Decke
    const limitX = THREE.MathUtils.lerp(0, -3.4, k);
    const front = BLOCK_WIDTH / 2;

    labels.begin();
    for (let h = 0; h <= Math.floor(viewHeight(s) + 1e-9); h++) {
      labels.place(String(h), leftEdge - 0.35, yOf(h), front, 0.36, 0.8, ROLE_OUT_COLOR);
    }
    if (limit === null) {
      labels.place('keine Grenze', limitX, above, 0, 0.46, 1, ROLE_OUT_COLOR);
    } else {
      const inside = limit <= viewHeight(s) + 1e-9;
      labels.place(
        inside ? `Grenze ${german(limit)}` : `Grenze erst bei ${german(limit, 1)}`,
        limitX, above, 0, 0.46, 1, ROLE_OUT_COLOR
      );
    }

    // Laufender Punkt: Welcher Block ist dran, wie hoch ist der Turm bis dorthin?
    const part = parts.find((p) => p.to >= Math.floor(phase)) ?? parts[parts.length - 1];
    const [, right] = edges(part.from, part.to);
    cursor.position.set(right, yOf(part.top), front);
    const name = part.from === part.to ? `${part.from}` : `${part.to}`;
    labels.place(
      `n = ${name}: ${german(part.top)}`,
      // Turm: rechts daneben. Treppe: links oberhalb der Stufe, dort ist frei
      Math.max(-STAIR_WIDTH / 2 + 0.9, right + THREE.MathUtils.lerp(1.25, -1, k)),
      yOf(part.top) + THREE.MathUtils.lerp(-0.12, 0.32, k), front, 0.4
    );

    // Beschriftung der ersten Blöcke, solange sie hoch genug sind
    const whole = Math.abs(s - Math.round(s)) < 1e-6;
    for (const p of parts.slice(0, 5)) {
      if ((p.top - p.bottom) * scale < 0.34 || (p.from > 1 && !whole)) continue;
      const [a, b] = edges(p.from, p.to);
      labels.place(p.from === 1 ? '1' : `1/${p.from ** Math.round(s)}`, (a + b) / 2, yOf((p.bottom + p.top) / 2), front + 0.05, 0.34);
    }
    labels.end();
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    current = { ...values };
    const s = exponentOf(current);
    count = blockCount(current);
    parts = towerParts(s, count);
    scale = TOWER_HEIGHT / viewHeight(s);
    phase = Math.min(phase, count);

    blocks.count = parts.length;
    parts.forEach((p, i) => {
      const [left, right] = edges(p.from, p.to);
      const height = (p.top - p.bottom) * scale;
      // Aufgefächert reichen die Blöcke bis zum Boden: Ihre Höhe ist die bisherige Summe
      const bottom = THREE.MathUtils.lerp(p.bottom, 0, spread()) * scale;
      const full = p.top * scale - bottom;
      const gap = Math.min(0.03, height * 0.12);
      dummy.position.set((left + right) / 2, BASE_Y + bottom + full / 2, 0);
      dummy.scale.set(Math.max(0.005, (right - left) * 0.985), Math.max(0.002, full - gap), BLOCK_WIDTH);
      dummy.updateMatrix();
      blocks.setMatrixAt(i, dummy.matrix);
      sampleGradient(Math.min(1, 0.35 + (0.65 * Math.log(p.from)) / Math.log(200)), palette, color);
      // Große helle Flächen würden sonst weiß überstrahlen
      color.multiplyScalar(0.3);
      blocks.setColorAt(i, color);
    });
    blocks.instanceMatrix.needsUpdate = true;
    if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;

    const limit = towerLimit(s);
    const visible = limit !== null && limit <= viewHeight(s) + 1e-9;
    const width = THREE.MathUtils.lerp(BLOCK_WIDTH + 1.4, STAIR_WIDTH + 0.6, spread());
    for (const obj of [ceiling, frame]) {
      obj.visible = visible;
      obj.scale.set(width, 1, BLOCK_WIDTH + 1);
      obj.position.y = BASE_Y + TOWER_HEIGHT;
    }

    const x = THREE.MathUtils.lerp(-BLOCK_WIDTH / 2, -STAIR_WIDTH / 2, spread()) - 0.45;
    const pos = rulerGeo.attributes.position as THREE.BufferAttribute;
    const front = BLOCK_WIDTH / 2;
    let n = 0;
    pos.setXYZ(n++, x, BASE_Y, front);
    pos.setXYZ(n++, x, BASE_Y + TOWER_HEIGHT, front);
    for (let h = 0; h <= Math.floor(viewHeight(s) + 1e-9); h++) {
      pos.setXYZ(n++, x - 0.1, yOf(h), front);
      pos.setXYZ(n++, x + 0.1, yOf(h), front);
    }
    pos.needsUpdate = true;
    rulerGeo.setDrawRange(0, n);
    ruler.material.color.set(ROLE_OUT_COLOR);

    const last = parts[parts.length - 1];
    const [, right] = edges(last.from, last.to);
    const [a, b] = edges(1, 1);
    anchors[0] = [right, yOf(last.top), front];
    anchors[1] = [(a + b) / 2, yOf(0.5), front];
    anchors[2] = [width * 0.35, BASE_Y + TOWER_HEIGHT, 0];
    placeLabels();
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    getBloomScale: () => 0.3,
    // Turm, Maßstab und Beschriftung liest man wie ein Diagramm von vorn
    facesFront: () => true,
    getLessonAnchors: () => anchors,
    getCalloutAnchors: () => anchors,
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (!playing) return;
      // Der Punkt braucht für jede Verdopplung von n gleich lang
      phase *= 1 + delta * 0.55;
      if (phase > count + 0.99 + count * 0.4) phase = 1;
      placeLabels();
    },
    dispose() {
      labels.dispose();
      disposeObjectTree(group);
    },
  };
}
