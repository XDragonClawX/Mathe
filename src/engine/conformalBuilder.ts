import * as THREE from 'three';
import {
  GRID_HALF,
  SHAPE_RADIUS,
  VIEW_RADIUS,
  cornerAngle,
  mapName,
  mapPoint,
  triangleCorners,
  unmapPoint,
  type Complex,
} from '../patterns/conformal';
import type { PaletteConfig } from '../patterns/types';
import { ActivePatternObject, disposeObjectTree } from './builderShared';
import { LabelPool } from './labelSprites';

/** Szeneneinheiten pro mathematischer Einheit */
const SCALE = 1.45;
const LINES = 17;
const SAMPLES = 96;
const BORDER = 120;
const RINGS = 6;
/** Eigene Farben der beiden Formen, damit man sie nach der Abbildung wiedererkennt */
const TRIANGLE_COLOR = '#ffb454';
const CIRCLE_COLOR = '#5fd4e6';

type Values = Record<string, number>;

/** Rand einer Form als gleichmäßig verteilte Punkte, u von 0 bis 1 */
function trianglePoint(corners: Complex[], u: number): Complex {
  const s = (u % 1) * 3;
  const i = Math.min(2, Math.floor(s));
  const a = corners[i];
  const b = corners[(i + 1) % 3];
  const k = s - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

function inView(p: Complex): boolean {
  return Number.isFinite(p[0] + p[1]) && Math.hypot(p[0], p[1]) <= VIEW_RADIUS;
}

/** Schiebt Punkte außerhalb des Bildfensters auf dessen Rand */
function clampToView(p: Complex): Complex {
  const r = Math.hypot(p[0], p[1]);
  if (!Number.isFinite(r)) return [VIEW_RADIUS, 0];
  return r <= VIEW_RADIUS ? p : [(p[0] * VIEW_RADIUS) / r, (p[1] * VIEW_RADIUS) / r];
}

/** Schnittpunkt der Strecke von innen nach außen mit dem Fensterrand */
function cutAtView(inside: Complex, outside: Complex): Complex {
  if (!Number.isFinite(outside[0] + outside[1])) return inside;
  const dx = outside[0] - inside[0];
  const dy = outside[1] - inside[1];
  const a = dx * dx + dy * dy;
  if (a < 1e-12) return inside;
  const b = inside[0] * dx + inside[1] * dy;
  const c = inside[0] ** 2 + inside[1] ** 2 - VIEW_RADIUS ** 2;
  const k = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a;
  return [inside[0] + dx * k, inside[1] + dy * k];
}

/** Füllung und Rand einer verformten Form */
function makeShape(color: string) {
  const fillPos = new Float32Array(((RINGS + 1) * BORDER) * 3);
  const fillGeo = new THREE.BufferGeometry();
  fillGeo.setAttribute('position', new THREE.BufferAttribute(fillPos, 3));
  fillGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(RINGS * BORDER * 6), 1));
  const fill = new THREE.Mesh(
    fillGeo,
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  fill.userData.hideInWireframe = true;

  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(BORDER * 4 * 3), 3));
  edgeGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(BORDER * 6), 1));
  const edge = new THREE.Mesh(
    edgeGeo,
    new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false })
  );

  const bead = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 18, 12),
    new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
  );
  edge.userData.wireOpacity = 0.5;
  bead.userData.wireOpacity = 0.35;
  for (const mesh of [fill, edge, bead]) mesh.frustumCulled = false;

  const border: Complex[] = Array.from({ length: BORDER }, () => [0, 0]);

  function update(v: Values, center: Complex, outline: (u: number) => Complex) {
    const pos = fillGeo.attributes.position as THREE.BufferAttribute;
    const cut = new Uint8Array(pos.count);
    for (let r = 0; r <= RINGS; r++) {
      const k = r / RINGS;
      for (let i = 0; i < BORDER; i++) {
        const [px, py] = outline(i / BORDER);
        const w = mapPoint(v, center[0] + (px - center[0]) * k, center[1] + (py - center[1]) * k);
        const p = clampToView(w);
        const id = r * BORDER + i;
        cut[id] = inView(w) ? 0 : 1;
        pos.setXYZ(id, p[0] * SCALE, p[1] * SCALE, 0.01);
        if (r === RINGS) border[i] = w;
      }
    }
    pos.needsUpdate = true;
    const index = fillGeo.index!;
    let n = 0;
    const tri = (a: number, b: number, c: number) => {
      // Ganz außerhalb des Fensters gibt es nichts zu füllen
      if (cut[a] && cut[b] && cut[c]) return;
      index.setX(n++, a);
      index.setX(n++, b);
      index.setX(n++, c);
    };
    for (let r = 0; r < RINGS; r++) {
      for (let i = 0; i < BORDER; i++) {
        const j = (i + 1) % BORDER;
        const a = r * BORDER + i;
        const b = r * BORDER + j;
        tri(a, b, b + BORDER);
        tri(a, b + BORDER, a + BORDER);
      }
    }
    index.needsUpdate = true;
    fillGeo.setDrawRange(0, n);

    const line = edgeGeo.attributes.position as THREE.BufferAttribute;
    const lineIndex = edgeGeo.index!;
    let q = 0;
    let m = 0;
    const HALF = 0.032;
    for (let i = 0; i < BORDER; i++) {
      let a = border[i];
      let b = border[(i + 1) % BORDER];
      const aIn = inView(a);
      const bIn = inView(b);
      if (!aIn && !bIn) continue;
      if (!aIn) a = cutAtView(b, a);
      if (!bIn) b = cutAtView(a, b);
      const dx = (b[0] - a[0]) * SCALE;
      const dy = (b[1] - a[1]) * SCALE;
      const len = Math.hypot(dx, dy);
      if (len < 1e-7) continue;
      const nx = (-dy / len) * HALF;
      const ny = (dx / len) * HALF;
      // Etwas überstehen lassen, damit an Knicken keine Lücken bleiben
      const ox = (dx / len) * HALF * 0.6;
      const oy = (dy / len) * HALF * 0.6;
      const ax = a[0] * SCALE - ox;
      const ay = a[1] * SCALE - oy;
      const bx = b[0] * SCALE + ox;
      const by = b[1] * SCALE + oy;
      line.setXYZ(q, ax + nx, ay + ny, 0.03);
      line.setXYZ(q + 1, ax - nx, ay - ny, 0.03);
      line.setXYZ(q + 2, bx + nx, by + ny, 0.03);
      line.setXYZ(q + 3, bx - nx, by - ny, 0.03);
      for (const k of [0, 1, 2, 2, 1, 3]) lineIndex.setX(m++, q + k);
      q += 4;
    }
    line.needsUpdate = true;
    lineIndex.needsUpdate = true;
    edgeGeo.setDrawRange(0, m);
  }

  return { fill, edge, bead, update };
}

export function buildConformal(
  initialValues: Values,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  let current: Values = { ...initialValues };

  // Gitterlinien: waagerechte und senkrechte bleiben an der Farbe erkennbar
  const makeLines = (segments: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(segments * 6), 3));
    const lines = new THREE.LineSegments(
      geo,
      new THREE.LineBasicMaterial({ transparent: true, opacity, depthWrite: false })
    );
    lines.frustumCulled = false;
    lines.userData.wireOpacity = opacity;
    group.add(lines);
    return lines;
  };
  const rows = makeLines(LINES * SAMPLES, 0.62);
  const columns = makeLines(LINES * SAMPLES, 0.62);
  const ghost = makeLines(BORDER * 2, 0.4);
  const rim = makeLines(128, 0.22);
  {
    const pos = rim.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 128; i++) {
      for (let e = 0; e < 2; e++) {
        const a = ((i + e) / 128) * Math.PI * 2;
        pos.setXYZ(i * 2 + e, Math.cos(a) * VIEW_RADIUS * SCALE, Math.sin(a) * VIEW_RADIUS * SCALE, 0);
      }
    }
  }

  const triangle = makeShape(TRIANGLE_COLOR);
  const circle = makeShape(CIRCLE_COLOR);
  group.add(triangle.fill, triangle.edge, triangle.bead, circle.fill, circle.edge, circle.bead);

  const labels = new LabelPool(4);
  // Die Gradzahl ist die Kernaussage und bleibt auch im Drahtgitter-Stil stehen
  labels.group.userData.hideInWireframe = false;
  group.add(labels.group);

  const anchors: Array<[number, number, number]> = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const triHandle: [number, number, number] = [0, 0, 0.05];
  const circleHandle: [number, number, number] = [0, 0, 0.05];

  const toScene = (p: Complex, out: [number, number, number]) => {
    const [x, y] = clampToView(p);
    out[0] = x * SCALE;
    out[1] = y * SCALE;
    out[2] = 0.05;
  };

  function fillGrid(lines: THREE.LineSegments, horizontal: boolean) {
    const pos = lines.geometry.attributes.position as THREE.BufferAttribute;
    let n = 0;
    for (let l = 0; l < LINES; l++) {
      const fixed = -GRID_HALF + (2 * GRID_HALF * l) / (LINES - 1);
      let last: Complex | null = null;
      for (let s = 0; s <= SAMPLES; s++) {
        const run = -GRID_HALF + (2 * GRID_HALF * s) / SAMPLES;
        const p = horizontal ? mapPoint(current, run, fixed) : mapPoint(current, fixed, run);
        if (last) {
          const lastIn = inView(last);
          const nowIn = inView(p);
          if (lastIn || nowIn) {
            const a = lastIn ? last : cutAtView(p, last);
            const b = nowIn ? p : cutAtView(last, p);
            pos.setXYZ(n++, a[0] * SCALE, a[1] * SCALE, 0);
            pos.setXYZ(n++, b[0] * SCALE, b[1] * SCALE, 0);
          }
        }
        last = p;
      }
    }
    pos.needsUpdate = true;
    lines.geometry.setDrawRange(0, n);
  }

  const circlePoint = (u: number): Complex => {
    const a = u * Math.PI * 2;
    return [
      (current.circX ?? 0) + SHAPE_RADIUS * Math.cos(a),
      (current.circY ?? 0) + SHAPE_RADIUS * Math.sin(a),
    ];
  };

  function rebuild(values: Values, palette: PaletteConfig) {
    current = { ...values };
    rows.material.color.set(palette.core);
    columns.material.color.set(palette.mid);
    ghost.material.color.set(palette.wire);
    rim.material.color.set(palette.wire);

    fillGrid(rows, true);
    fillGrid(columns, false);

    const corners = triangleCorners(current);
    const triCenter: Complex = [current.triX ?? 0, current.triY ?? 0];
    const circCenter: Complex = [current.circX ?? 0, current.circY ?? 0];
    triangle.update(current, triCenter, (u) => trianglePoint(corners, u));
    circle.update(current, circCenter, circlePoint);

    // Ausgangslage der Formen als feine Linie
    const pos = ghost.geometry.attributes.position as THREE.BufferAttribute;
    let n = 0;
    for (let i = 0; i < BORDER; i++) {
      for (const outline of [(u: number) => trianglePoint(corners, u), circlePoint]) {
        for (const u of [i / BORDER, ((i + 1) % BORDER) / BORDER]) {
          const [x, y] = outline(u);
          pos.setXYZ(n++, x * SCALE, y * SCALE, 0.005);
        }
      }
    }
    pos.needsUpdate = true;
    ghost.visible = (current.morph ?? 1) > 0.02;

    toScene(mapPoint(current, 1, 1), anchors[0]);
    toScene(mapPoint(current, ...corners[0]), anchors[1]);
    toScene(mapPoint(current, ...circCenter), anchors[2]);
    toScene(mapPoint(current, ...triCenter), triHandle);
    circleHandle.splice(0, 3, ...anchors[2]);

    labels.begin();
    const angle = cornerAngle(current);
    const top = mapPoint(current, ...corners[0]);
    if (angle !== null && inView(top)) {
      // Schild von der Form weg schieben, damit es die Ecke nicht verdeckt
      const dx = anchors[1][0] - triHandle[0];
      const dy = anchors[1][1] - triHandle[1];
      const len = Math.max(1e-6, Math.hypot(dx, dy));
      labels.place(
        `${Math.round(angle)}°`,
        anchors[1][0] + (dx / len) * 0.55,
        anchors[1][1] + (dy / len) * 0.5,
        0.12,
        0.5
      );
    }
    if (ghost.visible) {
      labels.place('vorher', circCenter[0] * SCALE, (circCenter[1] - SHAPE_RADIUS) * SCALE - 0.22, 0.08, 0.34, 0.75);
    }
    labels.place(
      (current.morph ?? 1) > 0.02 ? `z → ${mapName(current)}` : 'Ausgangsgitter',
      VIEW_RADIUS * SCALE * 0.76 + 0.75, -VIEW_RADIUS * SCALE * 0.76, 0.08, 0.4
    );
    labels.end();
    placeBeads();
  }

  let phase = 0;
  function placeBeads() {
    const corners = triangleCorners(current);
    for (const [shape, start] of [
      [triangle, trianglePoint(corners, phase)],
      [circle, circlePoint(phase)],
    ] as const) {
      const w = mapPoint(current, start[0], start[1]);
      shape.bead.visible = inView(w);
      if (shape.bead.visible) shape.bead.position.set(w[0] * SCALE, w[1] * SCALE, 0.06);
    }
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    getBloomScale: () => 0.3,
    facesFront: () => true,
    getLessonAnchors: () => anchors,
    getCalloutAnchors: () => anchors,
    getDragHandles: () => [
      { id: 'triangle', label: 'Dreieck verschieben', position: triHandle, hitRadiusPx: 30, plane: 'xy' },
      { id: 'circle', label: 'Kreis verschieben', position: circleHandle, hitRadiusPx: 30, plane: 'xy' },
    ],
    onDragHandle(id, point) {
      if (id !== 'triangle' && id !== 'circle') return null;
      const [kx, ky] = id === 'triangle' ? ['triX', 'triY'] : ['circX', 'circY'];
      const from: Complex = [current[kx] ?? 0, current[ky] ?? 0];
      const z = unmapPoint(current, clampToView([point.x / SCALE, point.y / SCALE]), from);
      if (!z) return null;
      const snap = (n: number) =>
        Number((Math.round(THREE.MathUtils.clamp(n, -GRID_HALF, GRID_HALF) * 20) / 20).toFixed(2));
      const x = snap(z[0]);
      const y = snap(z[1]);
      const text = (n: number) => n.toFixed(2).replace('.', ',').replace('-', '−');
      return {
        values: { [kx]: x, [ky]: y },
        readout: `Mitte z = (${text(x)} | ${text(y)})`,
      };
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (!playing) return;
      phase = (phase + delta * 0.12) % 1;
      placeBeads();
    },
    dispose() {
      labels.dispose();
      disposeObjectTree(group);
    },
  };
}
