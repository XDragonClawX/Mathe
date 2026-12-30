import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  DesiredCameraView,
  DragHandleSpec,
  DragUpdateResult,
  PiStats,
  disposeObjectTree,
} from './builderShared';

/* ==========================================================================
 * Gemeinsame Zeichen-Helfer für gestochen scharfe, flache XY-Diagramme
 * (WebGL ignoriert linewidth > 1, daher echte Band-Meshes & Pfeilköpfe)
 * ========================================================================== */

function fmtDe(n: number, digits = 2): string {
  return n.toFixed(digits).replace('.', ',');
}

function makeFlatMat(color: string | number, opacity = 1): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
}

function makeSegmentMesh(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  thickness: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.max(1e-5, Math.hypot(dx, dy));
  const geo = new THREE.PlaneGeometry(len, thickness);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, z);
  mesh.rotation.z = Math.atan2(dy, dx);
  return mesh;
}

function makeArrowHead(
  tipX: number,
  tipY: number,
  dirX: number,
  dirY: number,
  length: number,
  width: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const len = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / len;
  const uy = dirY / len;
  const nx = -uy;
  const ny = ux;
  const bx = tipX - ux * length;
  const by = tipY - uy * length;
  const shape = new THREE.Shape();
  shape.moveTo(tipX, tipY);
  shape.lineTo(bx + nx * width * 0.5, by + ny * width * 0.5);
  shape.lineTo(bx - nx * width * 0.5, by - ny * width * 0.5);
  shape.closePath();
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  mesh.position.z = z;
  return mesh;
}

function strokeTextOutline(ctx: CanvasRenderingContext2D, text: string, w: number, h: number): void {
  ctx.lineWidth = 10;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(7, 10, 16, 0.88)';
  ctx.strokeText(text, w / 2, h / 2 + 2);
}

/** Schreibt einen gleich langen Text in ein vorhandenes Schild ohne Hintergrund, statt es neu zu bauen. */
function rewriteTextSprite(sprite: THREE.Sprite, text: string, color: string): void {
  const tex = sprite.material.map as THREE.CanvasTexture;
  const canvas = tex.image as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const { width: w, height: h } = canvas;
  ctx.clearRect(0, 0, w, h);
  strokeTextOutline(ctx, text, w, h);
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 2);
  tex.needsUpdate = true;
}

function makeTextSprite(
  text: string,
  color: string,
  worldHeight = 0.32,
  options?: {
    bg?: string;
    border?: string;
    font?: string;
    bold?: boolean;
  }
): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  const fontSize = 56;
  const weight = options?.bold ? '700' : '600';
  const family = options?.font ?? '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.font = `${weight} ${fontSize}px ${family}`;
  const metrics = ctx.measureText(text);
  const padX = options?.bg ? 26 : 16;
  const padY = options?.bg ? 16 : 12;
  const w = Math.max(64, Math.ceil(metrics.width + padX * 2));
  const h = Math.ceil(fontSize * 1.28 + padY * 2);
  canvas.width = w;
  canvas.height = h;
  ctx.font = `${weight} ${fontSize}px ${family}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (options?.bg) {
    const r = 16;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.lineTo(w - r, 4);
    ctx.quadraticCurveTo(w - 4, 4, w - 4, r);
    ctx.lineTo(w - 4, h - r);
    ctx.quadraticCurveTo(w - 4, h - 4, w - r, h - 4);
    ctx.lineTo(r, h - 4);
    ctx.quadraticCurveTo(4, h - 4, 4, h - r);
    ctx.lineTo(4, r);
    ctx.quadraticCurveTo(4, 4, r, 4);
    ctx.closePath();
    ctx.fillStyle = options.bg;
    ctx.fill();
    if (options.border) {
      ctx.strokeStyle = options.border;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  } else {
    strokeTextOutline(ctx, text, w, h);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  const aspect = w / h;
  sprite.scale.set(worldHeight * aspect, worldHeight, 1);
  return sprite;
}

function disposeChildren(group: THREE.Group): void {
  const toRemove = [...group.children];
  for (const child of toRemove) {
    child.traverse((obj) => {
      const m = obj as THREE.Mesh & THREE.Sprite;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material;
      if (Array.isArray(mat)) {
        mat.forEach((mt) => {
          if ((mt as THREE.SpriteMaterial).map) {
            (mt as THREE.SpriteMaterial).map!.dispose();
          }
          mt.dispose();
        });
      } else if (mat) {
        if ((mat as THREE.SpriteMaterial).map) {
          (mat as THREE.SpriteMaterial).map!.dispose();
        }
        mat.dispose();
      }
    });
    group.remove(child);
  }
}

function writeArcRibbon(
  pos: Float32Array,
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  thickness: number,
  z: number
): void {
  const n = pos.length / 6 - 1;
  const rIn = Math.max(0.001, radius - thickness * 0.5);
  const rOut = radius + thickness * 0.5;
  for (let i = 0; i <= n; i++) {
    const a = startAngle + (endAngle - startAngle) * (i / n);
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const k = i * 6;
    pos[k] = cx + ca * rIn;
    pos[k + 1] = cy + sa * rIn;
    pos[k + 2] = z;
    pos[k + 3] = cx + ca * rOut;
    pos[k + 4] = cy + sa * rOut;
    pos[k + 5] = z;
  }
}

function buildArcRibbon(
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  thickness: number,
  z: number,
  segments: number,
  mat: THREE.Material
): THREE.Mesh {
  const n = Math.max(8, segments);
  const pos = new Float32Array((n + 1) * 2 * 3);
  const idx: number[] = [];
  writeArcRibbon(pos, cx, cy, radius, startAngle, endAngle, thickness, z);
  for (let i = 0; i < n; i++) {
    const k = i * 2;
    idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return new THREE.Mesh(geo, mat);
}

function buildPolygonOutlineRibbon(
  pts: Array<[number, number]>,
  thickness: number,
  z: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    g.add(makeSegmentMesh(a[0], a[1], b[0], b[1], thickness, z, mat));
    const cap = new THREE.Mesh(new THREE.CircleGeometry(thickness * 0.5, 10), mat);
    cap.position.set(a[0], a[1], z);
    g.add(cap);
  }
  return g;
}

function makeBracket(
  x1: number,
  x2: number,
  y: number,
  tickDir: number,
  thickness: number,
  z: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.add(makeSegmentMesh(x1, y, x2, y, thickness, z, mat));
  g.add(makeSegmentMesh(x1, y, x1, y + tickDir * 0.14, thickness, z, mat));
  g.add(makeSegmentMesh(x2, y, x2, y + tickDir * 0.14, thickness, z, mat));
  return g;
}

function makeVBracket(
  y1: number,
  y2: number,
  x: number,
  tickDir: number,
  thickness: number,
  z: number,
  mat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.add(makeSegmentMesh(x, y1, x, y2, thickness, z, mat));
  g.add(makeSegmentMesh(x, y1, x + tickDir * 0.14, y1, thickness, z, mat));
  g.add(makeSegmentMesh(x, y2, x + tickDir * 0.14, y2, thickness, z, mat));
  return g;
}

/* ==========================================================================
 * 1) piRoll — Abroll-Kreis (Stufe 1: Anschauung, U = π · D)
 * ========================================================================== */

export function buildPiRoll(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  group.add(stage);

  let lastRoll = Math.max(0, Math.min(1, initialValues.roll ?? 0.78));
  let lastD = Math.max(0.5, Math.min(2.0, initialValues.diameter ?? 1.0));
  let rollPhase = lastRoll;
  let rollDir = 1;
  let dragging = false;
  let lastPalette = initialPalette;

  // Feste Welt-Skala: Baseline liegt mittig zentriert auf y = -0.75
  const WORLD_D_SCALE = 1.95; // visuelle Einheit für D = 1.0
  const BASE_Y = -0.68;

  const goldHex = '#f5c451';
  const dColors = ['#58a6ff', '#4fc3a1', '#b084f5'];

  const track = Array.from({length: 5}, () => new THREE.Vector3());

  type Moving = {
    wheel: THREE.Group;
    spoke: THREE.Group;
    bands: Array<{ mesh: THREE.Mesh; a: number; b: number }>;
    remLabel: THREE.Sprite;
    rimLeft: THREE.Mesh;
    rimDone: THREE.Mesh;
    bracket: THREE.Group;
    bracketLine: THREE.Mesh;
    bracketEnd: THREE.Mesh;
    readout: THREE.Sprite;
  };
  let moving: Moving | null = null;
  let builtKey = '';
  let readoutText = '';
  let readoutAge = 0;

  // Baut alle Teile einmal. Nötig nur bei neuem Durchmesser oder neuer Farbpalette;
  // das Abrollen selbst verschiebt und streckt danach nur noch vorhandene Teile.
  function buildParts(dReal: number, dVis: number, xStart: number, palette: PaletteConfig): Moving {
    disposeChildren(stage);

    const rVis = dVis * 0.5;
    const totalLen = Math.PI * dVis;
    const axisLen = 4 * dVis;
    const uReal = Math.PI * dReal;

    const axisMat = makeFlatMat('#dce6f5', 0.92);
    const faintMat = makeFlatMat('#93a4bd', 0.32);

    // Horizontale Messgerade 0 .. 4·D mit Pfeilspitze
    stage.add(makeSegmentMesh(xStart - 0.28, BASE_Y, xStart + axisLen + 0.22, BASE_Y, 0.042, 0, axisMat));
    stage.add(makeArrowHead(xStart + axisLen + 0.44, BASE_Y, 1, 0, 0.28, 0.16, 0.01, axisMat));

    // Dezente Hilfslineale für 1·D, 2·D, 3·D, 4·D
    for (let k = 0; k <= 4; k++) {
      const xk = xStart + k * dVis;
      const isMajor = k <= 3;
      const tickH = isMajor ? 0.22 : 0.14;
      stage.add(makeSegmentMesh(xk, BASE_Y - tickH, xk, BASE_Y + (isMajor ? 0.18 : 0.08), isMajor ? 0.04 : 0.028, 0.02, isMajor ? axisMat : faintMat));
      const lbl = makeTextSprite(k === 0 ? '0' : `${k} D`, isMajor ? '#e7edf7' : '#8ea0b8', 0.24, { bold: k <= 3 });
      lbl.position.set(xk, BASE_Y - 0.46, 0.05);
      stage.add(lbl);
    }

    // Farbige Abschnitte für 1 D, 2 D, 3 D und den goldenen Rest ≈ 0,1416 D (Länge 1, wird gestreckt)
    const bands = [
      { a: 0, b: 1, col: dColors[0] },
      { a: 1, b: 2, col: dColors[1] },
      { a: 2, b: 3, col: dColors[2] },
      { a: 3, b: Math.PI, col: goldHex },
    ].map(({ a, b, col }) => {
      const mesh = makeSegmentMesh(0, BASE_Y, 1, BASE_Y, 0.14, 0.04, makeFlatMat(col, 0.96));
      stage.add(mesh);
      return { mesh, a, b };
    });

    // Dezente Vorschau-Markierung bei π·D auf der Achse
    const xPi = xStart + totalLen;
    stage.add(makeSegmentMesh(xPi, BASE_Y - 0.34, xPi, BASE_Y + 0.56, 0.036, 0.03, makeFlatMat(goldHex, 0.82)));
    const piMark = makeTextSprite('π ≈ 3,1416', goldHex, 0.28, {
      bold: true,
      bg: 'rgba(14, 18, 28, 0.9)',
      border: 'rgba(245, 196, 81, 0.58)',
    });
    piMark.position.set(xPi, BASE_Y - 0.94, 0.08);
    stage.add(piMark);

    // Rest-Label direkt über dem kurzen goldenen Stück, sichtbar sobald erreicht
    const remLabel = makeTextSprite('+0,1416 D', goldHex, 0.22, { bold: true });
    remLabel.position.set(xStart + 3.07 * dVis + 0.38, BASE_Y + 0.38, 0.08);
    stage.add(remLabel);

    // Alles am Kreis hängt an dieser Gruppe; ihr Ursprung ist der Kreismittelpunkt
    const wheel = new THREE.Group();
    stage.add(wheel);

    // Kreis-Füllung (ruhig, durchscheinend)
    const circleFill = new THREE.Mesh(new THREE.CircleGeometry(rVis, 96), makeFlatMat(palette.core, 0.14));
    circleFill.position.z = 0.01;
    wheel.add(circleFill);

    // Noch nicht abgerollter Kreisrand (dezent hell) und abgerollter Rand als Geisterspur
    const rimLeft = buildArcRibbon(0, 0, rVis, 0, 1, 0.075, 0.05, 96, makeFlatMat('#eef4ff', 0.92));
    const rimDone = buildArcRibbon(0, 0, rVis, 0, 1, 0.04, 0.03, 96, makeFlatMat(goldHex, 0.28));
    // Die Bögen ändern ihre Form, die einmal berechnete Hüllkugel gälte dann nicht mehr
    rimLeft.frustumCulled = rimDone.frustumCulled = false;
    wheel.add(rimLeft, rimDone);

    // Starre Speiche / Radius zum Startpunkt am Rand, damit die Drehung klar sichtbar ist
    const spoke = new THREE.Group();
    spoke.add(makeSegmentMesh(0, 0, rVis, 0, 0.032, 0.055, makeFlatMat(goldHex, 0.72)));
    const startDot = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), makeFlatMat(goldHex, 1));
    startDot.position.set(rVis, 0, 0.07);
    spoke.add(startDot);
    wheel.add(spoke);

    // Hervorgehobener Durchmesser D quer durch den Kreis
    const dLineMat = makeFlatMat(dColors[0], 0.95);
    wheel.add(makeSegmentMesh(-rVis, 0, rVis, 0, 0.052, 0.06, dLineMat));
    wheel.add(makeArrowHead(-rVis, 0, -1, 0, 0.16, 0.12, 0.065, dLineMat));
    wheel.add(makeArrowHead(rVis, 0, 1, 0, 0.16, 0.12, 0.065, dLineMat));
    const dLabel = makeTextSprite(`D = ${fmtDe(dReal, 2)}`, '#8ec5ff', 0.25, {
      bold: true,
      bg: 'rgba(10, 16, 26, 0.88)',
      border: 'rgba(88, 166, 255, 0.5)',
    });
    dLabel.position.set(0, 0.34, 0.09);
    wheel.add(dLabel);

    // Kontaktpunkt unten am Kreis (Marke auf der Messgeraden)
    const contactDot = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), makeFlatMat('#ffffff', 1));
    contactDot.position.set(0, -rVis, 0.09);
    wheel.add(contactDot);
    const contactRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.15, 24), makeFlatMat(palette.accentHex, 0.95));
    contactRing.position.set(0, -rVis, 0.085);
    wheel.add(contactRing);

    // Startpunkt-Punkt bei 0 auf der Achse
    const zeroDot = new THREE.Mesh(new THREE.CircleGeometry(0.085, 20), makeFlatMat(goldHex, 1));
    zeroDot.position.set(xStart, BASE_Y, 0.085);
    stage.add(zeroDot);

    // Zentrumsgriff (zum direkten Ziehen)
    const centerDot = new THREE.Mesh(new THREE.CircleGeometry(0.08, 20), makeFlatMat('#e9f1fc', 0.95));
    centerDot.position.z = 0.08;
    wheel.add(centerDot);

    // Dezente Klammer & Live-Anzeige unterhalb der abgerollten Strecke
    const bracketMat = makeFlatMat('#e2eaf6', 0.78);
    const bracket = new THREE.Group();
    bracket.position.set(xStart, BASE_Y - 1.38, 0);
    const bracketLine = makeSegmentMesh(0, 0, 1, 0, 0.032, 0.04, bracketMat);
    const bracketEnd = makeSegmentMesh(0, 0, 0, 0.14, 0.032, 0.04, bracketMat);
    bracket.add(bracketLine, makeSegmentMesh(0, 0, 0, 0.14, 0.032, 0.04, bracketMat), bracketEnd);
    readoutText = `Abgerollt = ${fmtDe(0, 3)} · D`;
    const readout = makeTextSprite(readoutText, '#edf3fc', 0.24, { bold: true });
    readout.position.set(0, -0.28, 0.08);
    bracket.add(readout);
    stage.add(bracket);

    // Kompaktes Verhältnis-Badge oben zentriert (klar lesbar, ruhig)
    const badge = makeTextSprite(
      `D = ${fmtDe(dReal, 2)}   ·   U = ${fmtDe(uReal, 3)}   ·   U / D = ${fmtDe(Math.PI, 4)}`,
      '#f7fbff',
      0.32,
      {
        bold: true,
        bg: 'rgba(11, 16, 26, 0.88)',
        border: 'rgba(142, 197, 255, 0.42)',
      }
    );
    badge.position.set(0.35, 2.08, 0.08);
    stage.add(badge);

    return { wheel, spoke, bands, remLabel, rimLeft, rimDone, bracket, bracketLine, bracketEnd, readout };
  }

  function bendRim(mesh: THREE.Mesh, radius: number, from: number, to: number, thickness: number, z: number) {
    const attr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute;
    writeArcRibbon(attr.array as Float32Array, 0, 0, radius, from, to, thickness, z);
    attr.needsUpdate = true;
  }

  let shownRoll = NaN;
  function renderRoll(roll: number, dReal: number, palette: PaletteConfig, refreshReadout = true) {
    const dVis = WORLD_D_SCALE * (0.62 + 0.38 * ((dReal - 0.5) / 1.5));
    const rVis = dVis * 0.5;
    const totalLen = Math.PI * dVis;
    const xStart = -totalLen * 0.5 - 0.35;

    const key = `${dReal}|${palette.core}|${palette.accentHex}`;
    if (!moving || key !== builtKey) {
      moving = buildParts(dReal, dVis, xStart, palette);
      builtKey = key;
      shownRoll = NaN;
    }

    const unrolledInD = roll * Math.PI;
    if (roll !== shownRoll) {
      shownRoll = roll;
      const cx = xStart + roll * totalLen;
      const cy = BASE_Y + rVis;
      track[0].set(xStart, BASE_Y, 0.05);
      track[1].set(cx, BASE_Y, 0.05);
      track[2].set(cx, BASE_Y + dVis, 0.05);
      track[3].set(cx, cy, 0.05);
      track[4].set(xStart + totalLen, BASE_Y, 0.05);

      for (const { mesh, a, b } of moving.bands) {
        const reach = Math.min(unrolledInD, b);
        mesh.visible = reach > a + 1e-4;
        if (!mesh.visible) continue;
        mesh.scale.x = (reach - a) * dVis;
        mesh.position.x = xStart + (a + reach) * 0.5 * dVis;
      }
      moving.remLabel.visible = unrolledInD > 3.04;

      const rolledAngle = roll * Math.PI * 2;
      const bottom = -Math.PI * 0.5;
      const rimEnd = bottom + Math.PI * 2 - rolledAngle;
      moving.wheel.position.set(cx, cy, 0);
      moving.spoke.rotation.z = bottom - rolledAngle;
      moving.rimLeft.visible = roll < 0.999;
      if (moving.rimLeft.visible) bendRim(moving.rimLeft, rVis, bottom, rimEnd, 0.075, 0.05);
      moving.rimDone.visible = roll > 0.001;
      if (moving.rimDone.visible) bendRim(moving.rimDone, rVis, rimEnd, bottom + Math.PI * 2, 0.04, 0.03);

      const unrolled = roll * totalLen;
      moving.bracket.visible = unrolled > 0.25;
      if (moving.bracket.visible) {
        moving.bracketLine.scale.x = unrolled;
        moving.bracketLine.position.x = unrolled * 0.5;
        moving.bracketEnd.position.x = unrolled;
        moving.readout.position.x = unrolled * 0.5;
      }
    }

    if (refreshReadout) {
      const text = `Abgerollt = ${fmtDe(unrolledInD, 3)} · D`;
      if (text !== readoutText) {
        rewriteTextSprite(moving.readout, text, '#edf3fc');
        readoutText = text;
      }
    }
  }

  renderRoll(rollPhase, lastD, initialPalette);

  function currentCircleCenter(): [number, number, number] {
    const dVis = WORLD_D_SCALE * (0.62 + 0.38 * ((lastD - 0.5) / 1.5));
    const totalLen = Math.PI * dVis;
    const xStart = -totalLen * 0.5 - 0.35;
    return [xStart + rollPhase * totalLen, BASE_Y + dVis * 0.5, 0.1];
  }

  return {
    group,
    updateGeometry(values, palette) {
      lastPalette = palette;
      const nextD = Math.max(0.5, Math.min(2.0, values.diameter ?? 1.0));
      const nextRoll = Math.max(0, Math.min(1, values.roll ?? 0.78));
      lastD = nextD;
      lastRoll = nextRoll;
      rollPhase = nextRoll;
      renderRoll(rollPhase, lastD, palette);
    },
    updatePalette(palette) {
      lastPalette = palette;
      renderRoll(rollPhase, lastD, palette);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      lastPalette = palette;
      const speed = Math.max(0, values.speed ?? 0.45);
      if (playing && !dragging && speed > 0.001) {
        rollPhase += rollDir * delta * 0.22 * speed;
        if (rollPhase >= 1) {
          rollPhase = 1;
          rollDir = -1;
        } else if (rollPhase <= 0) {
          rollPhase = 0;
          rollDir = 1;
        }
        // Zwölfmal pro Sekunde reicht: Schneller kann niemand die laufende Zahl lesen.
        readoutAge += delta;
        const refreshReadout = readoutAge >= 1 / 12;
        if (refreshReadout) readoutAge = 0;
        renderRoll(rollPhase, lastD, palette, refreshReadout);
      } else {
        renderRoll(rollPhase, lastD, palette);
      }
    },
    getDesiredCameraView(): DesiredCameraView {
      return { target: [0.35, 0.12, 0], distance: 9.2 };
    },
    lessonPoints: track,
    getCalloutAnchors() {
      const c = currentCircleCenter();
      return [c, [0.35, BASE_Y, 0.05]];
    },
    getDragHandles(): DragHandleSpec[] {
      return [
        {
          id: 'wheel',
          label: 'Kreis abrollen',
          position: currentCircleCenter(),
          hitRadiusPx: 44,
          plane: 'xy',
        },
      ];
    },
    onDragHandle(handleId, localPoint, isStart): DragUpdateResult | null {
      if (handleId !== 'wheel') return null;
      if (isStart) dragging = true;
      const dVis = WORLD_D_SCALE * (0.62 + 0.38 * ((lastD - 0.5) / 1.5));
      const totalLen = Math.PI * dVis;
      const xStart = -totalLen * 0.5 - 0.35;
      const nextRoll = Math.max(0, Math.min(1, (localPoint.x - xStart) / totalLen));
      rollPhase = nextRoll;
      lastRoll = nextRoll;
      renderRoll(rollPhase, lastD, lastPalette);
      return {
        values: { roll: Number(nextRoll.toFixed(2)) },
        readout: `${fmtDe(nextRoll * Math.PI, 3)} · D`,
      };
    },
    onDragEnd() {
      dragging = false;
    },
    resetGrowth() {
      rollPhase = 0;
      lastRoll = 0;
      rollDir = 1;
      renderRoll(0, lastD, lastPalette);
    },
    dispose() {
      disposeChildren(stage);
      disposeObjectTree(group);
    },
  };
}

/* ==========================================================================
 * 2) pi — Archimedes-Zange (Stufe 2: Beweis & Grenzwert, ruhige XY-Ebene)
 * ========================================================================== */

export function buildPiArchimedes(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const stage = new THREE.Group();
  group.add(stage);

  let lastN = Math.max(3, Math.min(96, Math.round(initialValues.polygon ?? 6)));
  let lastFocus = (initialValues.focus ?? 0) >= 0.5;
  let lastD = Math.max(0.5, Math.min(2.0, initialValues.diameter ?? 1.0));
  let lastPalette = initialPalette;

  const CIRCLE_R = 2.05;
  const CIRCLE_CY = 0.62;
  const bounds = [new THREE.Vector3(), new THREE.Vector3()];
  const innerHex = '#58a6ff';
  const outerHex = '#f5a623';
  const piHex = '#f8fbff';

  function renderArchimedes(n: number, focus: boolean, dReal: number, palette: PaletteConfig) {
    disposeChildren(stage);

    const low = n * Math.sin(Math.PI / n);
    const high = n * Math.tan(Math.PI / n);
    const rOuter = CIRCLE_R / Math.cos(Math.PI / n);
    const startAng = Math.PI * 0.5 - Math.PI / n; // flache Oberseite für ruhige Symmetrie

    // Punkte für ein- und umbeschriebenes n-Eck
    const innerPts: Array<[number, number]> = [];
    const outerPts: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const a = startAng + (i / n) * Math.PI * 2;
      innerPts.push([Math.cos(a) * CIRCLE_R, CIRCLE_CY + Math.sin(a) * CIRCLE_R]);
      const ao = a + Math.PI / n;
      outerPts.push([Math.cos(ao) * rOuter, CIRCLE_CY + Math.sin(ao) * rOuter]);
    }

    // The points used by the lesson lie on the two actual polygons.
    bounds[0].set(...innerPts[Math.ceil(n / 6)], 0.05);
    bounds[1].set(...outerPts[n - Math.ceil(n / 6)], 0.05);
    // Dezenter Kreis-Grund
    const circleFill = new THREE.Mesh(
      new THREE.CircleGeometry(CIRCLE_R, 128),
      makeFlatMat('#dce8f8', 0.05)
    );
    circleFill.position.set(0, CIRCLE_CY, 0.0);
    stage.add(circleFill);

    // Äußeres (umbeschriebenes) n-Eck — Obergrenze
    const outerShape = new THREE.Shape();
    outerPts.forEach(([x, y], i) => (i === 0 ? outerShape.moveTo(x, y) : outerShape.lineTo(x, y)));
    outerShape.closePath();
    const outerFill = new THREE.Mesh(
      new THREE.ShapeGeometry(outerShape),
      makeFlatMat(outerHex, focus ? 0.06 : 0.14)
    );
    outerFill.position.z = 0.005;
    stage.add(outerFill);

    // Inneres (einbeschriebenes) n-Eck — Untergrenze
    const innerShape = new THREE.Shape();
    innerPts.forEach(([x, y], i) => (i === 0 ? innerShape.moveTo(x, y) : innerShape.lineTo(x, y)));
    innerShape.closePath();
    const innerFill = new THREE.Mesh(
      new THREE.ShapeGeometry(innerShape),
      makeFlatMat(innerHex, focus ? 0.11 : 0.22)
    );
    innerFill.position.z = 0.015;
    stage.add(innerFill);

    // Konturen (Band-Meshes für gestochen scharfe Linien)
    stage.add(buildPolygonOutlineRibbon(outerPts, focus ? 0.03 : 0.048, 0.04, makeFlatMat(outerHex, focus ? 0.48 : 0.94)));
    stage.add(buildPolygonOutlineRibbon(innerPts, focus ? 0.03 : 0.048, 0.045, makeFlatMat(innerHex, focus ? 0.52 : 0.96)));
    // Wahrer Einheitskreis dazwischen (strahlend weiß)
    stage.add(buildArcRibbon(0, CIRCLE_CY, CIRCLE_R, 0, Math.PI * 2, 0.046, 0.055, 160, makeFlatMat(piHex, 0.98)));

    // Optionale Einzelkeil-Hervorhebung (focus = 1)
    if (focus) {
      const a0 = startAng;
      const a1 = startAng + (Math.PI * 2) / n;
      const ix0 = Math.cos(a0) * CIRCLE_R;
      const iy0 = CIRCLE_CY + Math.sin(a0) * CIRCLE_R;
      const ix1 = Math.cos(a1) * CIRCLE_R;
      const iy1 = CIRCLE_CY + Math.sin(a1) * CIRCLE_R;

      const midA = (a0 + a1) * 0.5;
      const ox0 = Math.cos(a0) * rOuter;
      const oy0 = CIRCLE_CY + Math.sin(a0) * rOuter;
      const ox1 = Math.cos(a1) * rOuter;
      const oy1 = CIRCLE_CY + Math.sin(a1) * rOuter;

      // Äußeres Dreieck
      const outTri = new THREE.Shape();
      outTri.moveTo(0, CIRCLE_CY);
      outTri.lineTo(ox0, oy0);
      outTri.lineTo(ox1, oy1);
      outTri.closePath();
      const outTriMesh = new THREE.Mesh(new THREE.ShapeGeometry(outTri), makeFlatMat(outerHex, 0.24));
      outTriMesh.position.z = 0.06;
      stage.add(outTriMesh);

      // Inneres Dreieck
      const inTri = new THREE.Shape();
      inTri.moveTo(0, CIRCLE_CY);
      inTri.lineTo(ix0, iy0);
      inTri.lineTo(ix1, iy1);
      inTri.closePath();
      const inTriMesh = new THREE.Mesh(new THREE.ShapeGeometry(inTri), makeFlatMat(innerHex, 0.36));
      inTriMesh.position.z = 0.065;
      stage.add(inTriMesh);

      // Strahlende Radien & Sehne / Tangente
      stage.add(makeSegmentMesh(0, CIRCLE_CY, ox0, oy0, 0.042, 0.075, makeFlatMat('#eef4ff', 0.92)));
      stage.add(makeSegmentMesh(0, CIRCLE_CY, ox1, oy1, 0.042, 0.075, makeFlatMat('#eef4ff', 0.92)));
      stage.add(makeSegmentMesh(ix0, iy0, ix1, iy1, 0.072, 0.08, makeFlatMat(innerHex, 1)));
      stage.add(makeSegmentMesh(ox0, oy0, ox1, oy1, 0.072, 0.08, makeFlatMat(outerHex, 1)));

      // Mittelradius r (gestrichelt angedeutet als Linie zum Berührpunkt)
      const tx = Math.cos(midA) * CIRCLE_R;
      const ty = CIRCLE_CY + Math.sin(midA) * CIRCLE_R;
      stage.add(makeSegmentMesh(0, CIRCLE_CY, tx, ty, 0.026, 0.07, makeFlatMat('#ffffff', 0.68)));
      const rLbl = makeTextSprite(`r = ${fmtDe(dReal * 0.5, 2)}`, '#eef4ff', 0.24, { bold: true });
      rLbl.position.set(tx * 0.48 - Math.sin(midA) * 0.32, CIRCLE_CY + (ty - CIRCLE_CY) * 0.48 + Math.cos(midA) * 0.2, 0.09);
      stage.add(rLbl);

      const chordLbl = makeTextSprite(`innen: ${fmtDe(low / n, 4)}·D`, innerHex, 0.22, {
        bold: true,
        bg: 'rgba(10, 16, 26, 0.9)',
        border: 'rgba(88, 166, 255, 0.55)',
      });
      chordLbl.position.set((ix0 + ix1) * 0.5, Math.min(iy0, iy1) - 0.32, 0.1);
      stage.add(chordLbl);

      const tanLbl = makeTextSprite(`außen: ${fmtDe(high / n, 4)}·D`, outerHex, 0.22, {
        bold: true,
        bg: 'rgba(10, 16, 26, 0.9)',
        border: 'rgba(245, 166, 35, 0.55)',
      });
      tanLbl.position.set((ox0 + ox1) * 0.5, Math.max(oy0, oy1) + 0.34, 0.1);
      stage.add(tanLbl);
    }

    // Ecken-Punkte für kleines/mittleres n
    if (n <= 32) {
      const dotR = n <= 12 ? 0.07 : 0.045;
      const inDotMat = makeFlatMat(innerHex, 1);
      for (const [x, y] of innerPts) {
        const d = new THREE.Mesh(new THREE.CircleGeometry(dotR, 14), inDotMat);
        d.position.set(x, y, 0.068);
        stage.add(d);
      }
    }

    // Ruhiger Durchmesser-Anker im Zentrum
    const cDot = new THREE.Mesh(new THREE.CircleGeometry(0.065, 18), makeFlatMat(palette.core, 1));
    cDot.position.set(0, CIRCLE_CY, 0.072);
    stage.add(cDot);

    // ---------------------------------------------------------
    // Auto-zoomende Zahlengerade (Archimedes-Zange) unter dem Kreis
    // ---------------------------------------------------------
    const LINE_Y = -2.28;
    const LINE_HALF_W = 3.55;
    const span = Math.max(0.008, high - low);
    const viewMin = Math.max(2.0, Math.min(low - span * 0.48, Math.PI - span * 0.68));
    const viewMax = Math.max(high + span * 0.48, Math.PI + span * 0.68);
    const toX = (val: number) =>
      -LINE_HALF_W + ((val - viewMin) / (viewMax - viewMin)) * (LINE_HALF_W * 2);

    const xLow = toX(low);
    const xHigh = toX(high);
    const xPi = toX(Math.PI);

    // Grundlinie
    stage.add(makeSegmentMesh(-LINE_HALF_W - 0.15, LINE_Y, LINE_HALF_W + 0.15, LINE_Y, 0.036, 0.01, makeFlatMat('#93a4bd', 0.72)));
    // Eingeschlossenes Intervall [low, high]
    stage.add(makeSegmentMesh(xLow, LINE_Y, xHigh, LINE_Y, 0.16, 0.025, makeFlatMat('#dce8f8', 0.18)));
    stage.add(makeSegmentMesh(xLow, LINE_Y, xPi, LINE_Y, 0.075, 0.035, makeFlatMat(innerHex, 0.92)));
    stage.add(makeSegmentMesh(xPi, LINE_Y, xHigh, LINE_Y, 0.075, 0.035, makeFlatMat(outerHex, 0.92)));

    // Senkrechte Zangen-Marken
    stage.add(makeSegmentMesh(xLow, LINE_Y - 0.24, xLow, LINE_Y + 0.24, 0.055, 0.045, makeFlatMat(innerHex, 1)));
    stage.add(makeSegmentMesh(xHigh, LINE_Y - 0.24, xHigh, LINE_Y + 0.24, 0.055, 0.045, makeFlatMat(outerHex, 1)));
    stage.add(makeSegmentMesh(xPi, LINE_Y - 0.34, xPi, LINE_Y + 0.34, 0.048, 0.05, makeFlatMat(piHex, 1)));

    const piPin = new THREE.Mesh(new THREE.CircleGeometry(0.1, 20), makeFlatMat(piHex, 1));
    piPin.position.set(xPi, LINE_Y, 0.06);
    stage.add(piPin);

    const lowLbl = makeTextSprite(`Untergrenze ${fmtDe(low, 4)}`, innerHex, 0.24, {
      bold: true,
      bg: 'rgba(10, 16, 26, 0.88)',
      border: 'rgba(88, 166, 255, 0.5)',
    });
    lowLbl.position.set(Math.min(xLow, xPi - 1.15), LINE_Y - 0.56, 0.09);
    stage.add(lowLbl);

    const highLbl = makeTextSprite(`Obergrenze ${fmtDe(high, 4)}`, outerHex, 0.24, {
      bold: true,
      bg: 'rgba(10, 16, 26, 0.88)',
      border: 'rgba(245, 166, 35, 0.5)',
    });
    highLbl.position.set(Math.max(xHigh, xPi + 1.15), LINE_Y - 0.56, 0.09);
    stage.add(highLbl);

    const piLbl = makeTextSprite(`π ≈ 3,1416`, piHex, 0.25, { bold: true });
    piLbl.position.set(xPi, LINE_Y + 0.52, 0.09);
    stage.add(piLbl);

    const widthTxt = makeTextSprite(
      `${n}-Eck  ·  Intervallbreite: ${fmtDe(high - low, 5)}`,
      '#c8d6eb',
      0.21
    );
    widthTxt.position.set(0, LINE_Y - 1.02, 0.08);
    stage.add(widthTxt);
  }

  renderArchimedes(lastN, lastFocus, lastD, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      lastPalette = palette;
      lastN = Math.max(3, Math.min(96, Math.round(values.polygon ?? 6)));
      lastFocus = (values.focus ?? 0) >= 0.5;
      lastD = Math.max(0.5, Math.min(2.0, values.diameter ?? 1.0));
      renderArchimedes(lastN, lastFocus, lastD, palette);
    },
    updatePalette(palette) {
      lastPalette = palette;
      renderArchimedes(lastN, lastFocus, lastD, lastPalette);
    },
    updateFrame() {
      // Bewusst ruhig und wackelfrei für klares mathematisches Vergleichen
    },
    lessonPoints: bounds,
    getDesiredCameraView(): DesiredCameraView {
      return { target: [0, -0.15, 0], distance: 10.6 };
    },
    getCalloutAnchors() {
      return [
        [-CIRCLE_R * 0.72, CIRCLE_CY + CIRCLE_R * 0.5, 0.05],
        [CIRCLE_R * 0.85, CIRCLE_CY + CIRCLE_R * 0.5, 0.05],
        [0, -2.28, 0.05],
      ];
    },
    dispose() {
      disposeChildren(stage);
      disposeObjectTree(group);
    },
  };
}

/* ==========================================================================
 * 3) piArea — Kreisfläche A = π·r² & Viertelquadrat (Monte-Carlo)
 *    Zwei strikt getrennte Modi (nie überlagert):
 *      mode = 0: Kuchenstücke entfalten → Rechteck π·r × r
 *      mode = 1: Flaches Viertelquadrat (Monte-Carlo-Zufallspunkte)
 * ========================================================================== */

const MC_MAX_DOTS = 5000;

export function buildPiArea(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const wedgeStage = new THREE.Group();
  const mcStage = new THREE.Group();
  group.add(wedgeStage);
  group.add(mcStage);

  let mode = (initialValues.mode ?? 0) >= 0.5 ? 1 : 0;
  let lastSlices = Math.max(6, Math.min(64, Math.round((initialValues.slices ?? 16) / 2) * 2));
  let lastUnfold = Math.max(0, Math.min(1, initialValues.unfold ?? 0.78));
  let lastPalette = initialPalette;

  const wedgeColA = '#4da6e8';
  const wedgeColB = '#e8b34d';
  const mcInCol = '#4cc9b0';
  const mcOutCol = '#d4745c';

  // -----------------------------
  // Modus 0: Kuchenstücke-Umbau
  // -----------------------------
  const sectors: THREE.Vector3[][] = [];
  function renderWedges(n: number, unfold: number) {
    sectors.length = 0;
    disposeChildren(wedgeStage);
    const R = 1.95;
    const dTheta = (Math.PI * 2) / n;
    const halfStep = Math.PI / n;
    const arcW = 2 * R * Math.sin(halfStep);
    const rowWidth = (n * 0.5) * arcW;
    const rowH = R * Math.cos(halfStep);

    const matA = makeFlatMat(wedgeColA, 0.88);
    const matB = makeFlatMat(wedgeColB, 0.88);
    const borderMat = makeFlatMat('#0b1018', 0.65);

    const eased = unfold * unfold * (3 - 2 * unfold);

    for (let i = 0; i < n; i++) {
      const isBottom = i % 2 === 0;
      const shape = new THREE.Shape();
      shape.moveTo(0, 0);
      const segs = Math.max(4, Math.ceil(64 / n));
      for (let s = 0; s <= segs; s++) {
        const a = -halfStep + (s / segs) * dTheta;
        shape.lineTo(Math.sin(a) * R, Math.cos(a) * R);
      }
      shape.closePath();

      const wGeo = new THREE.ShapeGeometry(shape);
      const mesh = new THREE.Mesh(wGeo, isBottom ? matA : matB);
      mesh.position.z = 0.02 + (isBottom ? 0.0 : 0.004);

      const outlinePts: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0.03)];
      for (let s = 0; s <= segs; s++) {
        const a = -halfStep + (s / segs) * dTheta;
        outlinePts.push(new THREE.Vector3(Math.sin(a) * R, Math.cos(a) * R, 0.03));
      }
      outlinePts.push(new THREE.Vector3(0, 0, 0.03));
      const edgeLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(outlinePts),
        new THREE.LineBasicMaterial({ color: borderMat.color, transparent: true, opacity: 0.45 })
      );
      mesh.add(edgeLine);

      // Start (Kreis um Ursprung)
      const startAngle = -i * dTheta; // Spitze zeigt nach innen
      const startX = 0;
      const startY = 0;

      // Ziel (verzahntes Rechteck: Breite ≈ π·r, Höhe ≈ r, exakt zentriert auf x = 0)
      const targetX = (i - (n - 1) * 0.5) * (arcW * 0.5);
      const targetY = isBottom ? -rowH * 0.5 : rowH * 0.5;
      const targetAngle = isBottom ? 0 : Math.PI;

      // Kürzeste Winkeldrehung
      let da = targetAngle - startAngle;
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;

      mesh.position.x = THREE.MathUtils.lerp(startX, targetX, eased);
      mesh.position.y = THREE.MathUtils.lerp(startY, targetY, eased);
      mesh.rotation.z = startAngle + da * eased;
      wedgeStage.add(mesh);
      mesh.updateMatrix();
      sectors.push(outlinePts.map(point => point.applyMatrix4(mesh.matrix)));
    }

    // Maßklammern erscheinen beim Entfalten sanft
    if (eased > 0.35) {
      const alpha = Math.min(1, (eased - 0.35) / 0.45);
      const halfW = (Math.PI * R) * 0.5;
      const halfH = R * 0.5;
      const brkMat = makeFlatMat('#eef4ff', 0.85 * alpha);

      const bottomY = -halfH - 0.58;
      wedgeStage.add(makeBracket(-halfW, halfW, bottomY, 1, 0.036, 0.06, brkMat));
      const bLbl = makeTextSprite(`Breite ≈ π · r`, '#f7fbff', 0.3, {
        bold: true,
        bg: `rgba(11, 16, 26, ${(0.88 * alpha).toFixed(2)})`,
        border: `rgba(232, 179, 77, ${(0.55 * alpha).toFixed(2)})`,
      });
      bLbl.position.set(0, bottomY - 0.36, 0.09);
      wedgeStage.add(bLbl);

      const rightX = halfW + 0.52;
      wedgeStage.add(makeVBracket(-halfH, halfH, rightX, -1, 0.036, 0.06, brkMat));
      const hLbl = makeTextSprite(`Höhe ≈ r`, '#f7fbff', 0.28, {
        bold: true,
        bg: `rgba(11, 16, 26, ${(0.88 * alpha).toFixed(2)})`,
        border: `rgba(77, 166, 232, ${(0.55 * alpha).toFixed(2)})`,
      });
      hLbl.position.set(rightX + 0.86, 0, 0.09);
      wedgeStage.add(hLbl);

      const eq = makeTextSprite(
        `A ≈ (π · r) · r = π · r²`,
        '#f5d07a',
        0.34,
        {
          bold: true,
          bg: `rgba(11, 16, 26, ${(0.9 * alpha).toFixed(2)})`,
          border: `rgba(245, 208, 122, ${(0.5 * alpha).toFixed(2)})`,
        }
      );
      eq.position.set(0, halfH + 0.78, 0.09);
      wedgeStage.add(eq);
    } else {
      const rLbl = makeTextSprite(`Kreis mit ${n} Stücken · Entfalten ziehen →`, '#dce6f5', 0.26, {
        bold: true,
        bg: 'rgba(11, 16, 26, 0.85)',
      });
      rLbl.position.set(0, -R - 0.58, 0.09);
      wedgeStage.add(rLbl);
    }
  }

  // -----------------------------
  // Modus 1: Ruhiges Viertelquadrat (Monte-Carlo)
  // -----------------------------
  const SQ = 3.85;
  const QX = -SQ * 0.5;
  const QY = -SQ * 0.5 + 0.1;

  const dotGeo = new THREE.CircleGeometry(0.036, 8);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const dotsMesh = new THREE.InstancedMesh(dotGeo, dotMat, MC_MAX_DOTS);
  dotsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  dotsMesh.count = 0;
  dotsMesh.position.z = 0.04;
  dotsMesh.frustumCulled = false;

  const mcBackdrop = new THREE.Group();
  const mcLabelGroup = new THREE.Group();
  mcStage.add(mcBackdrop);
  mcStage.add(dotsMesh);
  mcStage.add(mcLabelGroup);

  const dotCol = new THREE.Color();
  const dotMat4 = new THREE.Matrix4();
  let visibleCount = 0;
  let writeIdx = 0;
  let totalSamples = 0;
  let insideSamples = 0;
  let spawnAccum = 0;
  let labelTimer = 0;

  function buildMcFrame() {
    disposeChildren(mcBackdrop);

    // Quadratfläche
    const sqFill = new THREE.Mesh(
      new THREE.PlaneGeometry(SQ, SQ),
      makeFlatMat('#d8e2f0', 0.06)
    );
    sqFill.position.set(0, QY + SQ * 0.5, 0.0);
    mcBackdrop.add(sqFill);

    // Viertelkreisfläche (π/4)
    const qShape = new THREE.Shape();
    qShape.moveTo(QX, QY);
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 0.5;
      qShape.lineTo(QX + Math.cos(a) * SQ, QY + Math.sin(a) * SQ);
    }
    qShape.closePath();
    const qFill = new THREE.Mesh(new THREE.ShapeGeometry(qShape), makeFlatMat(mcInCol, 0.14));
    qFill.position.z = 0.01;
    mcBackdrop.add(qFill);

    // Rahmen + Viertelbogen
    const borderMat = makeFlatMat('#dce6f5', 0.85);
    mcBackdrop.add(
      buildPolygonOutlineRibbon(
        [
          [QX, QY],
          [QX + SQ, QY],
          [QX + SQ, QY + SQ],
          [QX, QY + SQ],
        ],
        0.044,
        0.05,
        borderMat
      )
    );
    mcBackdrop.add(buildArcRibbon(QX, QY, SQ, 0, Math.PI * 0.5, 0.06, 0.055, 96, makeFlatMat(mcInCol, 0.98)));

    const xLbl = makeTextSprite('r', '#cbd7ea', 0.28, { bold: true });
    xLbl.position.set(0, QY - 0.34, 0.08);
    mcBackdrop.add(xLbl);

    const yLbl = makeTextSprite('r', '#cbd7ea', 0.28, { bold: true });
    yLbl.position.set(QX - 0.34, QY + SQ * 0.5, 0.08);
    mcBackdrop.add(yLbl);

    const qLbl = makeTextSprite('Fläche = π·r² / 4', mcInCol, 0.24, { bold: true });
    qLbl.position.set(QX + SQ * 0.38, QY + SQ * 0.32, 0.08);
    mcBackdrop.add(qLbl);

    const oLbl = makeTextSprite('außen', mcOutCol, 0.21, { bold: true });
    oLbl.position.set(QX + SQ * 0.84, QY + SQ * 0.88, 0.08);
    mcBackdrop.add(oLbl);
  }

  function updateMcReadout() {
    disposeChildren(mcLabelGroup);
    const ratio = totalSamples > 0 ? insideSamples / totalSamples : 0;
    const est = ratio * 4;
    const txt =
      totalSamples > 0
        ? `Treffer ${insideSamples} / ${totalSamples}   ·   Anteil ${fmtDe(ratio, 4)}   ·   4 · Anteil ≈ ${fmtDe(est, 4)}`
        : 'Treffer / Gesamt   ·   Anteil ≈ π / 4 ≈ 0,7854';
    const badge = makeTextSprite(txt, '#f7fbff', 0.26, {
      bold: true,
      bg: 'rgba(11, 16, 26, 0.9)',
      border: 'rgba(76, 201, 176, 0.5)',
    });
    badge.position.set(0, QY + SQ + 0.48, 0.09);
    mcLabelGroup.add(badge);
  }

  function spawnDot() {
    const ux = Math.random();
    const uy = Math.random();
    const isInside = ux * ux + uy * uy <= 1;
    totalSamples++;
    if (isInside) insideSamples++;

    const idx = writeIdx;
    writeIdx = (writeIdx + 1) % MC_MAX_DOTS;
    if (visibleCount < MC_MAX_DOTS) visibleCount++;

    dotMat4.makeTranslation(QX + ux * SQ, QY + uy * SQ, isInside ? 0.004 : 0);
    dotsMesh.setMatrixAt(idx, dotMat4);
    dotCol.set(isInside ? mcInCol : mcOutCol);
    dotsMesh.setColorAt(idx, dotCol);
    dotsMesh.instanceMatrix.needsUpdate = true;
    if (dotsMesh.instanceColor) dotsMesh.instanceColor.needsUpdate = true;
    dotsMesh.count = visibleCount;
  }

  function resetMc() {
    visibleCount = 0;
    writeIdx = 0;
    totalSamples = 0;
    insideSamples = 0;
    spawnAccum = 0;
    dotsMesh.count = 0;
    dotsMesh.instanceMatrix.needsUpdate = true;
    updateMcReadout();
  }

  buildMcFrame();
  updateMcReadout();
  renderWedges(lastSlices, lastUnfold);

  function syncVisibility() {
    wedgeStage.visible = mode === 0;
    mcStage.visible = mode === 1;
  }
  syncVisibility();

  // Beim Wechsel in Modus 1 sofort 25 Startpunkte setzen, damit die Fläche direkt lebt
  function seedIfEmpty() {
    if (mode === 1 && totalSamples === 0) {
      for (let i = 0; i < 40; i++) spawnDot();
      updateMcReadout();
    }
  }
  seedIfEmpty();

  return {
    group,
    lessonContours: sectors,
    updateGeometry(values, palette) {
      lastPalette = palette;
      const nextMode = (values.mode ?? 0) >= 0.5 ? 1 : 0;
      const nextSlices = Math.max(6, Math.min(64, Math.round((values.slices ?? 16) / 2) * 2));
      const nextUnfold = Math.max(0, Math.min(1, values.unfold ?? 0.78));
      const modeChanged = nextMode !== mode;
      mode = nextMode;
      lastSlices = nextSlices;
      lastUnfold = nextUnfold;
      syncVisibility();
      if (mode === 0) {
        renderWedges(lastSlices, lastUnfold);
      } else if (modeChanged) {
        seedIfEmpty();
      }
    },
    updatePalette(palette) {
      lastPalette = palette;
      if (mode === 0) renderWedges(lastSlices, lastUnfold);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (mode !== 1 || !playing) return;
      const rate = Math.max(10, Math.min(240, values.rate ?? 60));
      spawnAccum += delta * rate;
      let nSpawn = Math.floor(spawnAccum);
      if (nSpawn > 0) {
        spawnAccum -= nSpawn;
        if (nSpawn > 24) nSpawn = 24;
        for (let i = 0; i < nSpawn; i++) spawnDot();
      }
      labelTimer += delta;
      if (labelTimer >= 0.18) {
        labelTimer = 0;
        updateMcReadout();
      }
    },
    getPiStats(): PiStats {
      return {
        estimate: totalSamples > 0 ? (4 * insideSamples) / totalSamples : 0,
        total: totalSamples,
        inside: insideSamples,
        polygonN: 64,
      };
    },
    resetPi() {
      resetMc();
    },
    resetGrowth() {
      if (mode === 0) {
        lastUnfold = 0;
        renderWedges(lastSlices, 0);
      } else {
        resetMc();
      }
    },
    getDesiredCameraView(): DesiredCameraView {
      return mode === 0
        ? { target: [0.35, -0.05, 0], distance: 9.8 }
        : { target: [0, 0.25, 0], distance: 8.6 };
    },
    getCalloutAnchors() {
      return mode === 0
        ? [
            [0, -1.5, 0.05],
            [3.5, 0, 0.05],
          ]
        : [
            [-0.4, -0.4, 0.05],
            [1.4, 1.5, 0.05],
          ];
    },
    dispose() {
      disposeChildren(wedgeStage);
      disposeChildren(mcBackdrop);
      disposeChildren(mcLabelGroup);
      disposeObjectTree(group);
    },
  };
}
