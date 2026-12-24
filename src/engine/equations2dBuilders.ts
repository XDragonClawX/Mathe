import * as THREE from 'three';
import { ROLE_IN_COLOR, ROLE_OUT_COLOR } from '../patterns/formulaRoles';
import { PaletteConfig } from '../patterns/types';
import {
  EULER_CENTER_X,
  EULER_UNIT_R,
  Equation2DStats,
  formatCompactNumber,
  getStoredCustomFormula,
  setStoredCustomFormula,
  updateLiveEquation2DStats,
} from '../utils/equation2dStore';
import {
  formatExponentialFormula,
  formatLinearFormula,
  formatParabolaFormula,
  parseMathFormula,
} from '../utils/formulaParser';
import { createAnalysis2DOverlay } from './analysis2dOverlay';
import {
  ActivePatternObject,
  disposeObjectTree,
  DragUpdateResult,
} from './builderShared';

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow;
  if (norm < 1.5) return 1 * pow;
  if (norm < 3.5) return 2 * pow;
  if (norm < 7.5) return 5 * pow;
  return 10 * pow;
}

function safeEval(fn: (x: number) => number, x: number): number {
  try {
    const v = fn(x);
    if (!Number.isFinite(v)) return Number.NaN;
    return Math.max(-1e26, Math.min(1e26, v));
  } catch {
    return Number.NaN;
  }
}

function createLabelSprite(
  initialText: string,
  colorHex: string,
  scale = 0.72
): {
  sprite: THREE.Sprite;
  setText: (text: string, colorHex?: string) => void;
  dispose: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale * 2.2, scale * 0.82, 1);
  sprite.renderOrder = 8;

  let lastKey = '';
  const draw = (text: string, col = colorHex) => {
    const key = `${text}|${col}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 36px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Crisp dark halo for high legibility over grid lines
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.92)';
    ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.5);
    ctx.fillStyle = col;
    ctx.fillText(text, canvas.width * 0.5, canvas.height * 0.5);
    tex.needsUpdate = true;
  };

  draw(initialText, colorHex);
  return {
    sprite,
    setText: draw,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

function createDashedLineMaterial(color: string, opacity = 0.65): THREE.LineBasicMaterial {
  return new THREE.LineBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
  });
}

function writeAxisQuad(
  arr: Float32Array,
  vertOffset: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  halfWidth: number,
  z = -0.008
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const o = vertOffset * 3;
  if (len < 1e-6) {
    arr.fill(0, o, o + 18);
    return;
  }
  const nx = (-dy / len) * halfWidth;
  const ny = (dx / len) * halfWidth;
  arr[o] = x1 - nx; arr[o + 1] = y1 - ny; arr[o + 2] = z;
  arr[o + 3] = x2 - nx; arr[o + 4] = y2 - ny; arr[o + 5] = z;
  arr[o + 6] = x2 + nx; arr[o + 7] = y2 + ny; arr[o + 8] = z;
  arr[o + 9] = x1 - nx; arr[o + 10] = y1 - ny; arr[o + 11] = z;
  arr[o + 12] = x2 + nx; arr[o + 13] = y2 + ny; arr[o + 14] = z;
  arr[o + 15] = x1 + nx; arr[o + 16] = y1 + ny; arr[o + 17] = z;
}

function writeArrowTri(
  arr: Float32Array,
  vertOffset: number,
  tipX: number,
  tipY: number,
  dirX: number,
  dirY: number,
  length: number,
  halfBase: number,
  z = -0.006
): void {
  const bx = tipX - dirX * length;
  const by = tipY - dirY * length;
  const px = -dirY * halfBase;
  const py = dirX * halfBase;
  const o = vertOffset * 3;
  arr[o] = tipX; arr[o + 1] = tipY; arr[o + 2] = z;
  arr[o + 3] = bx + px; arr[o + 4] = by + py; arr[o + 5] = z;
  arr[o + 6] = bx - px; arr[o + 7] = by - py; arr[o + 8] = z;
}

/** x-Achse in der Farbe der Eingabe, y-Achse in der Farbe der Ausgabe (Reihenfolge wie in writeAxisQuad/writeArrowTri) */
function axisRoleColors(): THREE.BufferAttribute {
  const colors = new Float32Array(18 * 3);
  const c = new THREE.Color();
  for (let i = 0; i < 18; i++) {
    const isX = i < 6 || (i >= 12 && i < 15);
    c.set(isX ? ROLE_IN_COLOR : ROLE_OUT_COLOR).toArray(colors, i * 3);
  }
  return new THREE.BufferAttribute(colors, 3);
}

function formatTickValue(v: number): string {
  if (Math.abs(v) < 1e-9) return '0';
  const abs = Math.abs(v);
  if (abs >= 1000) return v.toExponential(0).replace('.', ',');
  if (Number.isInteger(Math.round(v * 1000) / 1000)) return String(Math.round(v));
  return Number(v.toFixed(2)).toString().replace('.', ',');
}

function createAxisLabelSprite(
  initialText: string,
  colorHex: string,
  bold = false
): {
  sprite: THREE.Sprite;
  setText: (text: string, colorHex?: string) => void;
  dispose: () => void;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 7;

  let lastKey = '';
  const setText = (text: string, col = colorHex) => {
    const key = `${text}|${col}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = `${bold ? '700 44px' : '600 32px'} "IBM Plex Mono", ui-monospace, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.94)';
    ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.5);
    ctx.fillStyle = col;
    ctx.fillText(text, canvas.width * 0.5, canvas.height * 0.5);
    tex.needsUpdate = true;
  };
  setText(initialText, colorHex);
  return {
    sprite,
    setText,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

function buildGrowth2D(
  mode: 'linear2d' | 'exponential2d',
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  let growthTime = 0;
  let exampleTime: number | null = null;
  let lastXVisualScale = 1;
  let isDraggingHandle = false;
  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let desiredTarget: [number, number, number] = [0, 0, 0];
  let desiredDistance = 14;
  let anchorFront: [number, number, number] = [2.8, 3.1, 0];
  let anchorMid: [number, number, number] = [1.4, 2.05, 0];
  let anchorIntercept: [number, number, number] = [0, 1, 0];
  let lastStats: Equation2DStats = {
    x: 0,
    y: 1,
    slope: 0.75,
    theta: 0,
    radius: 0,
    worldX: 0,
    worldY: 1,
    zoomDistance: 14,
  };

  // Pre-allocated adaptive grid (max 420 segments -> 840 vertices)
  const MAX_GRID_VERTS = 840;
  const gridPos = new Float32Array(MAX_GRID_VERTS * 3);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.BufferAttribute(gridPos, 3));
  gridGeo.setDrawRange(0, 0);
  const gridMat = new THREE.LineBasicMaterial({
    color: 0x3b4859,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  gridLines.frustumCulled = false;
  gridLines.position.z = -0.02;
  group.add(gridLines);
  disposables.push(gridGeo, gridMat);

  // Bold crisp X & Y coordinate axis bars (2 quads = 12 verts) + arrowheads (2 tris = 6 verts)
  const axisBarPos = new Float32Array((2 * 6 + 2 * 3) * 3);
  const axisBarGeo = new THREE.BufferGeometry();
  axisBarGeo.setAttribute('position', new THREE.BufferAttribute(axisBarPos, 3));
  axisBarGeo.setAttribute('color', axisRoleColors());
  const axisBarMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const axisBars = new THREE.Mesh(axisBarGeo, axisBarMat);
  axisBars.frustumCulled = false;
  axisBars.renderOrder = 2;
  group.add(axisBars);
  disposables.push(axisBarGeo, axisBarMat);

  // Tick marks along X & Y axes (max 48 ticks -> 96 verts)
  const MAX_TICK_VERTS = 96;
  const tickPos = new Float32Array(MAX_TICK_VERTS * 3);
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPos, 3));
  tickGeo.setDrawRange(0, 0);
  const tickMat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const tickLines = new THREE.LineSegments(tickGeo, tickMat);
  tickLines.frustumCulled = false;
  tickLines.position.z = -0.007;
  group.add(tickLines);
  disposables.push(tickGeo, tickMat);

  // Fixed bold axis end labels ('x', 'y') & numeric tick sprite pool
  const lblAxisX = createAxisLabelSprite('x', ROLE_IN_COLOR, true);
  const lblAxisY = createAxisLabelSprite('y', ROLE_OUT_COLOR, true);
  const lblOrigin = createAxisLabelSprite('0', '#cbd5e1', false);
  group.add(lblAxisX.sprite, lblAxisY.sprite, lblOrigin.sprite);
  disposables.push(lblAxisX, lblAxisY, lblOrigin);

  const MAX_X_TICKS = 14;
  const MAX_Y_TICKS = 12;
  const xTickLabels = Array.from({ length: MAX_X_TICKS }, () => {
    const s = createAxisLabelSprite('', '#cbd5e1', false);
    s.sprite.visible = false;
    group.add(s.sprite);
    disposables.push(s);
    return s;
  });
  const yTickLabels = Array.from({ length: MAX_Y_TICKS }, () => {
    const s = createAxisLabelSprite('', '#cbd5e1', false);
    s.sprite.visible = false;
    group.add(s.sprite);
    disposables.push(s);
    return s;
  });

  // Active function curve up to current growth front
  const CURVE_VERTS = 280;
  const curvePos = new Float32Array(CURVE_VERTS * 3);
  const curveGeo = new THREE.BufferGeometry();
  curveGeo.setAttribute('position', new THREE.BufferAttribute(curvePos, 3));
  const curveMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.98,
  });
  const curveLine = new THREE.Line(curveGeo, curveMat);
  curveLine.frustumCulled = false;
  curveLine.renderOrder = 3;
  group.add(curveLine);
  disposables.push(curveGeo, curveMat);

  // Subtle glow aura curve slightly offset
  const glowPos = new Float32Array(CURVE_VERTS * 3);
  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(glowPos, 3));
  const glowMat = new THREE.LineBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowLine = new THREE.Line(glowGeo, glowMat);
  glowLine.frustumCulled = false;
  glowLine.position.z = -0.005;
  group.add(glowLine);
  disposables.push(glowGeo, glowMat);

  // Preview lookahead curve beyond the active growth beacon
  const PREVIEW_VERTS = 64;
  const previewPos = new Float32Array(PREVIEW_VERTS * 3);
  const previewGeo = new THREE.BufferGeometry();
  previewGeo.setAttribute('position', new THREE.BufferAttribute(previewPos, 3));
  const previewMat = new THREE.LineBasicMaterial({
    color: initialPalette.outer,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const previewLine = new THREE.Line(previewGeo, previewMat);
  previewLine.frustumCulled = false;
  group.add(previewLine);
  disposables.push(previewGeo, previewMat);

  // Projection segments (front -> X-axis, front -> Y-axis) + slope/tangent helper
  const projPos = new Float32Array(8 * 3);
  const projGeo = new THREE.BufferGeometry();
  projGeo.setAttribute('position', new THREE.BufferAttribute(projPos, 3));
  const projColors = new THREE.BufferAttribute(new Float32Array(8 * 3), 3);
  projGeo.setAttribute('color', projColors);
  const paintProjections = (accent: string) => {
    const c = new THREE.Color();
    for (let i = 0; i < 8; i++) {
      c.set(i < 2 ? ROLE_IN_COLOR : i < 4 ? ROLE_OUT_COLOR : accent);
      projColors.setXYZ(i, c.r, c.g, c.b);
    }
    projColors.needsUpdate = true;
  };
  paintProjections(initialPalette.accentHex);
  const projMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const projLines = new THREE.LineSegments(projGeo, projMat);
  projLines.frustumCulled = false;
  group.add(projLines);
  disposables.push(projGeo, projMat);

  // Unit sphere & ring geometries scaled dynamically with camera distance
  const sphereGeo = new THREE.SphereGeometry(1, 20, 16);
  const frontMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const frontBeacon = new THREE.Mesh(sphereGeo, frontMat);
  frontBeacon.renderOrder = 5;

  const haloGeo = new THREE.RingGeometry(1.35, 1.85, 32);
  const haloMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const frontHalo = new THREE.Mesh(haloGeo, haloMat);
  frontHalo.renderOrder = 4;

  const interceptMat = new THREE.MeshBasicMaterial({ color: initialPalette.outer });
  const interceptDot = new THREE.Mesh(sphereGeo, interceptMat);
  const inMat = new THREE.MeshBasicMaterial({ color: ROLE_IN_COLOR, toneMapped: false });
  const outMat = new THREE.MeshBasicMaterial({ color: ROLE_OUT_COLOR, toneMapped: false });
  const projXDot = new THREE.Mesh(sphereGeo, inMat);
  const projYDot = new THREE.Mesh(sphereGeo, outMat);

  group.add(frontBeacon, frontHalo, interceptDot, projXDot, projYDot);
  disposables.push(sphereGeo, frontMat, haloGeo, haloMat, interceptMat, inMat, outMat);

  // Crisp axis & beacon labels
  const lblX = createLabelSprite('x', '#cbd5e1', 0.62);
  const lblY = createLabelSprite('y', '#cbd5e1', 0.62);
  const lblFront = createLabelSprite('(x, y)', initialPalette.accentHex, 0.72);
  group.add(lblX.sprite, lblY.sprite, lblFront.sprite);
  disposables.push(lblX, lblY, lblFront);

  // Tangent / Derivative & Integral analysis overlay
  const analysis = createAnalysis2DOverlay(initialPalette);
  group.add(analysis.group);
  disposables.push(analysis);

  const syncFrame = () => {
    const fn = exampleTime === null ? getStoredCustomFormula(mode).fn :
      mode === 'linear2d' ? (x: number) => curValues.slope * x + curValues.intercept
        : (x: number) => curValues.initial * Math.exp(curValues.rate * x);
    const time = exampleTime ?? growthTime;
    const speed = curValues.speed ?? 0.9;

    const xFront =
      mode === 'linear2d'
        ? 2.8 + time * 1.65 * speed
        : 2.0 + time * 0.36 * speed;

    const xMin = -Math.max(2.2, xFront * 0.24);
    const xPreviewMax = xFront + Math.max(1.8, xFront * 0.16);

    // Sample curve to determine bounds safely
    let yMin = 0;
    let yMax = 0;
    const ySamples: number[] = [];
    for (let i = 0; i < CURVE_VERTS; i++) {
      const u = i / (CURVE_VERTS - 1);
      const x = xMin + (xFront - xMin) * u;
      let y = safeEval(fn, x);
      if (!Number.isFinite(y)) y = 0;
      ySamples.push(y);
      if (y < yMin) yMin = y;
      if (y > yMax) yMax = y;
    }

    const rawFrontY = safeEval(fn, xFront);
    const yFront = Number.isFinite(rawFrontY) ? rawFrontY : 0;
    const rawZeroY = safeEval(fn, 0);
    const yZero = Number.isFinite(rawZeroY) ? rawZeroY : 0;

    // Approximate derivative at xFront
    const eps = Math.max(1e-4, Math.abs(xFront) * 1e-4);
    const yNext = safeEval(fn, xFront + eps);
    const localSlope = Number.isFinite(yNext) ? (yNext - yFront) / eps : 0;

    const ySpan = Math.max(3.6, yMax - yMin);
    const xSpanRaw = Math.max(4.0, xFront - xMin);

    // For exponential growth, smoothly widen visual X scale as Y climbs so the sweeping curve remains iconic while zooming out
    const xVisualScale =
      mode === 'exponential2d'
        ? Math.max(1, Math.pow(ySpan / Math.max(2, xSpanRaw), 0.56))
        : 1;
    lastXVisualScale = xVisualScale;

    const worldXMin = xMin * xVisualScale;
    const worldXMax = xFront * xVisualScale;
    const worldXFront = xFront * xVisualScale;
    const worldSpanX = Math.max(4.0, worldXMax - worldXMin);
    const worldSpanY = Math.max(3.6, yMax - yMin);

    const framingSpan = Math.max(worldSpanX * 0.68, worldSpanY * 1.18);
    desiredDistance = Math.max(12.5, framingSpan * 1.55);

    const centerX = (worldXMin + worldXMax) * 0.48;
    const centerY = (yMin + yMax) * 0.46;
    desiredTarget = [centerX, centerY, 0];

    // Write main curve vertices
    let validStart = 0;
    for (let i = 0; i < CURVE_VERTS; i++) {
      const u = i / (CURVE_VERTS - 1);
      const x = xMin + (xFront - xMin) * u;
      const wx = x * xVisualScale;
      const wy = ySamples[i];
      const k = i * 3;
      curvePos[k] = wx;
      curvePos[k + 1] = wy;
      curvePos[k + 2] = 0;
      glowPos[k] = wx;
      glowPos[k + 1] = wy;
      glowPos[k + 2] = -0.004;
      validStart++;
    }
    curveGeo.attributes.position.needsUpdate = true;
    curveGeo.setDrawRange(0, validStart);
    glowGeo.attributes.position.needsUpdate = true;
    glowGeo.setDrawRange(0, validStart);

    // Write preview extension ahead
    for (let i = 0; i < PREVIEW_VERTS; i++) {
      const u = i / (PREVIEW_VERTS - 1);
      const x = xFront + (xPreviewMax - xFront) * u;
      const y = safeEval(fn, x);
      const k = i * 3;
      previewPos[k] = x * xVisualScale;
      previewPos[k + 1] = Number.isFinite(y) ? y : yFront;
      previewPos[k + 2] = 0;
    }
    previewGeo.attributes.position.needsUpdate = true;

    // Visible frustum extents around camera target
    const halfH = desiredDistance * Math.tan(THREE.MathUtils.degToRad(21)) * 1.35;
    const halfW = halfH * 1.78;
    const viewX0 = centerX - halfW;
    const viewX1 = centerX + halfW;
    const viewY0 = centerY - halfH;
    const viewY1 = centerY + halfH;

    // Adaptive decade grid lines
    const mathViewX0 = viewX0 / xVisualScale;
    const mathViewX1 = viewX1 / xVisualScale;
    const stepX = niceStep((mathViewX1 - mathViewX0) / 8);
    const stepY = niceStep((viewY1 - viewY0) / 7);

    let gv = 0;
    const pushGridSeg = (x1: number, y1: number, x2: number, y2: number) => {
      if (gv + 2 > MAX_GRID_VERTS) return;
      const o = gv * 3;
      gridPos[o] = x1;
      gridPos[o + 1] = y1;
      gridPos[o + 2] = 0;
      gridPos[o + 3] = x2;
      gridPos[o + 4] = y2;
      gridPos[o + 5] = 0;
      gv += 2;
    };

    const startIX = Math.ceil(mathViewX0 / stepX);
    const endIX = Math.floor(mathViewX1 / stepX);
    for (let ix = startIX; ix <= endIX && gv + 2 <= MAX_GRID_VERTS; ix++) {
      if (ix === 0) continue;
      const gx = ix * stepX * xVisualScale;
      pushGridSeg(gx, viewY0, gx, viewY1);
    }

    const startIY = Math.ceil(viewY0 / stepY);
    const endIY = Math.floor(viewY1 / stepY);
    for (let iy = startIY; iy <= endIY && gv + 2 <= MAX_GRID_VERTS; iy++) {
      if (iy === 0) continue;
      const gy = iy * stepY;
      pushGridSeg(viewX0, gy, viewX1, gy);
    }
    gridGeo.attributes.position.needsUpdate = true;
    gridGeo.setDrawRange(0, gv);

    // Visible viewport bounds (tighter than background grid so axis arrowheads & labels stay on-screen)
    const visHalfH = desiredDistance * Math.tan(THREE.MathUtils.degToRad(21)) * 0.90;
    const visHalfW = visHalfH * 1.56;
    const visX0 = centerX - visHalfW;
    const visX1 = centerX + visHalfW;
    const visY0 = centerY - visHalfH;
    const visY1 = centerY + visHalfH;

    // Bold X & Y axes + filled arrowheads positioned inside visible viewport
    const arr = desiredDistance * 0.032;
    const axisHalfW = Math.max(0.016, desiredDistance * 0.0019);
    const arrowTipX = Math.max(0.8, visX1 - arr * 0.45);
    const arrowTipY = Math.max(0.8, visY1 - arr * 0.45);
    writeAxisQuad(axisBarPos, 0, viewX0, 0, arrowTipX - arr * 0.65, 0, axisHalfW, -0.006);
    writeAxisQuad(axisBarPos, 6, 0, viewY0, 0, arrowTipY - arr * 0.65, axisHalfW, -0.006);
    writeArrowTri(axisBarPos, 12, arrowTipX, 0, 1, 0, arr * 1.05, arr * 0.46, -0.005);
    writeArrowTri(axisBarPos, 15, 0, arrowTipY, 0, 1, arr * 1.05, arr * 0.46, -0.005);
    axisBarGeo.attributes.position.needsUpdate = true;

    // Tick marks & numeric tick labels along X and Y axes
    const tickHalf = desiredDistance * 0.0085;
    const tickLblScale = desiredDistance * 0.044;
    let tv = 0;
    let xlIdx = 0;
    for (let ix = startIX; ix <= endIX; ix++) {
      if (ix === 0) continue;
      const gx = ix * stepX * xVisualScale;
      if (gx < visX0 + arr * 0.4 || gx > arrowTipX - arr * 1.3) continue;
      if (tv + 2 <= MAX_TICK_VERTS) {
        const o = tv * 3;
        tickPos[o] = gx; tickPos[o + 1] = -tickHalf; tickPos[o + 2] = 0;
        tickPos[o + 3] = gx; tickPos[o + 4] = tickHalf; tickPos[o + 5] = 0;
        tv += 2;
      }
      if (xlIdx < MAX_X_TICKS) {
        const s = xTickLabels[xlIdx++];
        s.sprite.visible = true;
        s.sprite.scale.set(tickLblScale * 1.65, tickLblScale * 0.82, 1);
        s.sprite.position.set(gx, -tickHalf * 2.9, 0.025);
        s.setText(formatTickValue(ix * stepX), '#cbd5e1');
      }
    }
    for (let i = xlIdx; i < MAX_X_TICKS; i++) xTickLabels[i].sprite.visible = false;

    let ylIdx = 0;
    for (let iy = startIY; iy <= endIY; iy++) {
      if (iy === 0) continue;
      const gy = iy * stepY;
      if (gy < visY0 + arr * 0.4 || gy > arrowTipY - arr * 1.3) continue;
      if (tv + 2 <= MAX_TICK_VERTS) {
        const o = tv * 3;
        tickPos[o] = -tickHalf; tickPos[o + 1] = gy; tickPos[o + 2] = 0;
        tickPos[o + 3] = tickHalf; tickPos[o + 4] = gy; tickPos[o + 5] = 0;
        tv += 2;
      }
      if (ylIdx < MAX_Y_TICKS) {
        const s = yTickLabels[ylIdx++];
        s.sprite.visible = true;
        s.sprite.scale.set(tickLblScale * 1.65, tickLblScale * 0.82, 1);
        s.sprite.position.set(-tickHalf * 3.6, gy, 0.025);
        s.setText(formatTickValue(gy), '#cbd5e1');
      }
    }
    for (let i = ylIdx; i < MAX_Y_TICKS; i++) yTickLabels[i].sprite.visible = false;
    tickGeo.attributes.position.needsUpdate = true;
    tickGeo.setDrawRange(0, tv);

    // Prominent fixed 'x', 'y', and '0' origin labels
    const axisLblScale = desiredDistance * 0.068;
    lblAxisX.sprite.scale.set(axisLblScale * 1.4, axisLblScale * 0.72, 1);
    lblAxisX.sprite.position.set(arrowTipX - arr * 0.35, -arr * 1.15, 0.04);
    lblAxisY.sprite.scale.set(axisLblScale * 1.4, axisLblScale * 0.72, 1);
    lblAxisY.sprite.position.set(arr * 1.05, arrowTipY - arr * 0.35, 0.04);
    lblOrigin.sprite.scale.set(tickLblScale * 1.3, tickLblScale * 0.68, 1);
    lblOrigin.sprite.position.set(-tickHalf * 2.6, -tickHalf * 2.9, 0.03);

    // Projection lines (front -> X-axis, front -> Y-axis) + optional front slope triangle
    projPos[0] = worldXFront; projPos[1] = yFront; projPos[2] = 0;
    projPos[3] = worldXFront; projPos[4] = 0; projPos[5] = 0;
    projPos[6] = worldXFront; projPos[7] = yFront; projPos[8] = 0;
    projPos[9] = 0; projPos[10] = yFront; projPos[11] = 0;

    if (!analysis.getState().showTangent) {
      // Slope step triangle at front when analysis tangent triangle is hidden
      const dxTri = Math.max(0.4, (xFront - xMin) * 0.08);
      const wDxTri = dxTri * xVisualScale;
      const dyTri = localSlope * dxTri;
      const tx0 = worldXFront - wDxTri;
      const ty0 = yFront - dyTri;
      projPos[12] = tx0; projPos[13] = ty0; projPos[14] = 0;
      projPos[15] = worldXFront; projPos[16] = ty0; projPos[17] = 0;
      projPos[18] = worldXFront; projPos[19] = ty0; projPos[20] = 0;
      projPos[21] = worldXFront; projPos[22] = yFront; projPos[23] = 0;
      projGeo.setDrawRange(0, 8);
    } else {
      projGeo.setDrawRange(0, 4);
    }
    projGeo.attributes.position.needsUpdate = true;

    // Distance-invariant marker sizing
    const markerR = desiredDistance * 0.014;
    frontBeacon.position.set(worldXFront, yFront, 0.02);
    frontBeacon.scale.setScalar(markerR);

    frontHalo.position.set(worldXFront, yFront, 0.01);
    frontHalo.scale.setScalar(markerR * 1.15);

    interceptDot.position.set(0, yZero, 0.015);
    interceptDot.scale.setScalar(markerR * 0.72);

    projXDot.position.set(worldXFront, 0, 0.015);
    projXDot.scale.setScalar(markerR * 0.65);

    projYDot.position.set(0, yFront, 0.015);
    projYDot.scale.setScalar(markerR * 0.65);

    // Distance-invariant crisp live projection labels
    const lblScale = desiredDistance * 0.055;
    lblX.sprite.scale.set(lblScale * 2.2, lblScale * 0.82, 1);
    lblX.sprite.position.set(
      worldXFront,
      yFront >= 0 ? markerR * 2.8 : -markerR * 2.8,
      0.03
    );
    lblX.setText(`x=${formatCompactNumber(xFront)}`, ROLE_IN_COLOR);

    lblY.sprite.scale.set(lblScale * 2.2, lblScale * 0.82, 1);
    lblY.sprite.position.set(
      worldXFront >= 0 ? markerR * 4.8 : -markerR * 4.8,
      yFront,
      0.03
    );
    lblY.setText(`y=${formatCompactNumber(yFront)}`, ROLE_OUT_COLOR);

    lblFront.sprite.scale.set(lblScale * 2.5, lblScale * 0.9, 1);
    lblFront.sprite.position.set(
      worldXFront,
      yFront + (localSlope >= 0 ? markerR * 3.4 : -markerR * 3.4),
      0.04
    );
    lblFront.setText(
      `f(${formatCompactNumber(xFront)}) = ${formatCompactNumber(yFront)}`,
      curPalette.accentHex
    );

    anchorFront = [worldXFront, yFront, 0];
    const midX = xFront * 0.52;
    const midRawY = safeEval(fn, midX);
    anchorMid = [
      midX * xVisualScale,
      Number.isFinite(midRawY) ? midRawY : yFront * 0.5,
      0,
    ];
    anchorIntercept = [0, yZero, 0];

    const analysisStats = analysis.sync({
      fn,
      xMin,
      xMax: xFront,
      yMin,
      yMax,
      xVisualScale,
      markerR,
      lblScale,
      palette: curPalette,
    });

    lastStats = {
      x: xFront,
      y: yFront,
      slope: localSlope,
      theta: 0,
      radius: Math.hypot(xFront, yFront),
      worldX: worldXFront,
      worldY: yFront,
      zoomDistance: desiredDistance,
      ...analysisStats,
    };
    updateLiveEquation2DStats(lastStats);
  };

  syncFrame();

  return {
    group,
    setExample: active => { exampleTime = active ? 0 : null; },
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame();
    },
    updatePalette: (palette) => {
      curPalette = palette;
      curveMat.color.set(palette.core);
      glowMat.color.set(palette.mid);
      previewMat.color.set(palette.outer);
      paintProjections(palette.accentHex);
      frontMat.color.set(palette.core);
      haloMat.color.set(palette.accentHex);
      interceptMat.color.set(palette.outer);
      syncFrame();
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      if (playing && !isDraggingHandle) {
        if (exampleTime === null) growthTime += delta;
        else exampleTime = Math.min(7, exampleTime + delta);
        analysis.advance(delta);
      }
      syncFrame();
    },
    getDesiredCameraView: () => ({
      target: desiredTarget,
      distance: desiredDistance,
    }),
    getEquation2DStats: () => lastStats,
    getLessonAnchors: () => [anchorFront, anchorMid, anchorIntercept],
    getCalloutAnchors: () => analysis.hintAnchors() ?? [anchorFront, anchorMid, anchorIntercept],
    getDragHandles: () => [
      ...analysis.getDragHandles(),
      {
        id: 'front',
        label: mode === 'linear2d' ? 'Kurve & Steigung ziehen' : 'Kurve & Rate ziehen',
        position: anchorFront,
        hitRadiusPx: 28,
        plane: 'xy',
      },
      {
        id: 'intercept',
        label: mode === 'linear2d' ? 'Achsenabschnitt b ziehen' : 'Startwert a ziehen',
        position: anchorIntercept,
        hitRadiusPx: 26,
        plane: 'xy',
      },
    ],
    onDragHandle: (handleId, localPoint): DragUpdateResult | null => {
      isDraggingHandle = true;
      const analysisRes = analysis.onDragHandle(handleId, localPoint);
      if (analysisRes) {
        syncFrame();
        return analysisRes;
      }
      if (handleId === 'intercept') {
        if (mode === 'linear2d') {
          const nextB = Math.max(-6.0, Math.min(6.0, Math.round(localPoint.y * 20) / 20));
          const slope = curValues.slope ?? 0.75;
          const expr = formatLinearFormula(slope, nextB);
          const parsed = parseMathFormula(expr);
          if (parsed.ok) setStoredCustomFormula('linear2d', expr, parsed.fn);
          curValues.intercept = nextB;
          return {
            values: { intercept: nextB },
            customFormula: expr,
            readout: `b = ${nextB.toFixed(2).replace('.', ',')}`,
          };
        }
        const nextA = Math.max(0.1, Math.min(4.0, Math.round(localPoint.y * 20) / 20));
        const rate = curValues.rate ?? 0.32;
        const expr = formatExponentialFormula(nextA, rate);
        const parsed = parseMathFormula(expr);
        if (parsed.ok) setStoredCustomFormula('exponential2d', expr, parsed.fn);
        curValues.initial = nextA;
        return {
          values: { initial: nextA },
          customFormula: expr,
          readout: `a = ${nextA.toFixed(2).replace('.', ',')}`,
        };
      }

      if (handleId === 'front') {
        const speed = curValues.speed ?? (mode === 'linear2d' ? 0.9 : 0.85);
        const mathX = Math.max(0.45, localPoint.x / Math.max(1e-4, lastXVisualScale));
        if (mode === 'linear2d') {
          growthTime = Math.max(0, (mathX - 2.8) / (1.65 * speed));
          const b = curValues.intercept ?? 1.0;
          const rawM = (localPoint.y - b) / mathX;
          const nextM = Math.max(-3.0, Math.min(5.0, Math.round(rawM * 20) / 20));
          const expr = formatLinearFormula(nextM, b);
          const parsed = parseMathFormula(expr);
          if (parsed.ok) setStoredCustomFormula('linear2d', expr, parsed.fn);
          curValues.slope = nextM;
          return {
            values: { slope: nextM },
            customFormula: expr,
            readout: `m = ${nextM.toFixed(2).replace('.', ',')} · x = ${formatCompactNumber(mathX)}`,
          };
        }
        growthTime = Math.max(0, (mathX - 2.0) / (0.36 * speed));
        const a = Math.max(0.05, curValues.initial ?? 0.6);
        const clampedY = Math.max(0.02, localPoint.y);
        const rawK = Math.log(clampedY / a) / mathX;
        const nextK = Math.max(-0.6, Math.min(1.2, Math.round(rawK * 50) / 50));
        const expr = formatExponentialFormula(a, nextK);
        const parsed = parseMathFormula(expr);
        if (parsed.ok) setStoredCustomFormula('exponential2d', expr, parsed.fn);
        curValues.rate = nextK;
        return {
          values: { rate: nextK },
          customFormula: expr,
          readout: `k = ${nextK.toFixed(2).replace('.', ',')} · y = ${formatCompactNumber(clampedY)}`,
        };
      }
      return null;
    },
    onDragEnd: () => {
      isDraggingHandle = false;
    },
    lessonPoints: analysis.formulaPoints(),
    setAnalysis2D: (next) => {
      analysis.setState(next);
      syncFrame();
    },
    resetGrowth: () => {
      growthTime = 0;
      syncFrame();
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposeObjectTree(group);
    },
  };
}

export function buildLinear2D(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildGrowth2D('linear2d', values, palette);
}

export function buildExponential2D(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildGrowth2D('exponential2d', values, palette);
}

/** Shared static Cartesian coordinate grid + bold X/Y axes, arrowheads, ticks & labels for 2D function tools. */
function createCartesianFrame(rangeX: number, rangeY: number) {
  const group = new THREE.Group();
  const MAX_GRID_VERTS = 600;
  const gridPos = new Float32Array(MAX_GRID_VERTS * 3);
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.BufferAttribute(gridPos, 3));
  gridGeo.setDrawRange(0, 0);
  const gridMat = new THREE.LineBasicMaterial({
    color: 0x3b4859,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  gridLines.position.z = -0.02;
  group.add(gridLines);

  // Bold X & Y axis bars + filled arrowheads
  const axisBarPos = new Float32Array((2 * 6 + 2 * 3) * 3);
  const axisBarGeo = new THREE.BufferGeometry();
  axisBarGeo.setAttribute('position', new THREE.BufferAttribute(axisBarPos, 3));
  axisBarGeo.setAttribute('color', axisRoleColors());
  const axisBarMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const axisBars = new THREE.Mesh(axisBarGeo, axisBarMat);
  axisBars.renderOrder = 2;
  group.add(axisBars);

  const MAX_TICK_VERTS = 96;
  const tickPos = new Float32Array(MAX_TICK_VERTS * 3);
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPos, 3));
  tickGeo.setDrawRange(0, 0);
  const tickMat = new THREE.LineBasicMaterial({
    color: 0xe2e8f0,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const tickLines = new THREE.LineSegments(tickGeo, tickMat);
  tickLines.position.z = -0.007;
  group.add(tickLines);

  const lblX = createAxisLabelSprite('x', ROLE_IN_COLOR, true);
  const lblY = createAxisLabelSprite('y', ROLE_OUT_COLOR, true);
  const lblOrigin = createAxisLabelSprite('0', '#cbd5e1', false);
  group.add(lblX.sprite, lblY.sprite, lblOrigin.sprite);

  const MAX_X_TICKS = 14;
  const MAX_Y_TICKS = 12;
  const xTickLabels = Array.from({ length: MAX_X_TICKS }, () => {
    const s = createAxisLabelSprite('', '#cbd5e1', false);
    s.sprite.visible = false;
    group.add(s.sprite);
    return s;
  });
  const yTickLabels = Array.from({ length: MAX_Y_TICKS }, () => {
    const s = createAxisLabelSprite('', '#cbd5e1', false);
    s.sprite.visible = false;
    group.add(s.sprite);
    return s;
  });

  const update = (rx: number, ry: number) => {
    const stepX = niceStep((rx * 2) / 10);
    const stepY = niceStep((ry * 2) / 8);
    let gv = 0;
    const pushSeg = (x1: number, y1: number, x2: number, y2: number) => {
      if (gv + 2 > MAX_GRID_VERTS) return;
      const o = gv * 3;
      gridPos[o] = x1; gridPos[o + 1] = y1; gridPos[o + 2] = 0;
      gridPos[o + 3] = x2; gridPos[o + 4] = y2; gridPos[o + 5] = 0;
      gv += 2;
    };
    for (let ix = Math.ceil(-rx / stepX); ix <= Math.floor(rx / stepX); ix++) {
      if (ix === 0) continue;
      const x = ix * stepX;
      pushSeg(x, -ry, x, ry);
    }
    for (let iy = Math.ceil(-ry / stepY); iy <= Math.floor(ry / stepY); iy++) {
      if (iy === 0) continue;
      const y = iy * stepY;
      pushSeg(-rx, y, rx, y);
    }
    gridGeo.attributes.position.needsUpdate = true;
    gridGeo.setDrawRange(0, gv);

    const arr = Math.max(0.28, Math.min(rx, ry) * 0.068);
    const axisHalfW = Math.max(0.018, Math.min(rx, ry) * 0.0046);
    writeAxisQuad(axisBarPos, 0, -rx, 0, rx - arr * 0.65, 0, axisHalfW, -0.006);
    writeAxisQuad(axisBarPos, 6, 0, -ry, 0, ry - arr * 0.65, axisHalfW, -0.006);
    writeArrowTri(axisBarPos, 12, rx, 0, 1, 0, arr * 1.05, arr * 0.46, -0.005);
    writeArrowTri(axisBarPos, 15, 0, ry, 0, 1, arr * 1.05, arr * 0.46, -0.005);
    axisBarGeo.attributes.position.needsUpdate = true;

    const tickHalf = Math.max(0.09, Math.min(rx, ry) * 0.022);
    const tickLblScale = Math.max(0.42, Math.min(rx, ry) * 0.095);
    let tv = 0;
    let xlIdx = 0;
    for (let ix = Math.ceil(-rx / stepX); ix <= Math.floor(rx / stepX); ix++) {
      if (ix === 0) continue;
      const x = ix * stepX;
      if (x < -rx + arr * 0.4 || x > rx - arr * 1.35) continue;
      if (tv + 2 <= MAX_TICK_VERTS) {
        const o = tv * 3;
        tickPos[o] = x; tickPos[o + 1] = -tickHalf; tickPos[o + 2] = 0;
        tickPos[o + 3] = x; tickPos[o + 4] = tickHalf; tickPos[o + 5] = 0;
        tv += 2;
      }
      if (xlIdx < MAX_X_TICKS) {
        const s = xTickLabels[xlIdx++];
        s.sprite.visible = true;
        s.sprite.scale.set(tickLblScale * 1.65, tickLblScale * 0.82, 1);
        s.sprite.position.set(x, -tickHalf * 2.75, 0.025);
        s.setText(formatTickValue(x), '#cbd5e1');
      }
    }
    for (let i = xlIdx; i < MAX_X_TICKS; i++) xTickLabels[i].sprite.visible = false;

    let ylIdx = 0;
    for (let iy = Math.ceil(-ry / stepY); iy <= Math.floor(ry / stepY); iy++) {
      if (iy === 0) continue;
      const y = iy * stepY;
      if (y < -ry + arr * 0.4 || y > ry - arr * 1.35) continue;
      if (tv + 2 <= MAX_TICK_VERTS) {
        const o = tv * 3;
        tickPos[o] = -tickHalf; tickPos[o + 1] = y; tickPos[o + 2] = 0;
        tickPos[o + 3] = tickHalf; tickPos[o + 4] = y; tickPos[o + 5] = 0;
        tv += 2;
      }
      if (ylIdx < MAX_Y_TICKS) {
        const s = yTickLabels[ylIdx++];
        s.sprite.visible = true;
        s.sprite.scale.set(tickLblScale * 1.65, tickLblScale * 0.82, 1);
        s.sprite.position.set(-tickHalf * 3.2, y, 0.025);
        s.setText(formatTickValue(y), '#cbd5e1');
      }
    }
    for (let i = ylIdx; i < MAX_Y_TICKS; i++) yTickLabels[i].sprite.visible = false;
    tickGeo.attributes.position.needsUpdate = true;
    tickGeo.setDrawRange(0, tv);

    const lblScale = Math.max(0.62, Math.min(rx, ry) * 0.145);
    lblX.sprite.scale.set(lblScale * 1.4, lblScale * 0.72, 1);
    lblX.sprite.position.set(rx - arr * 0.35, -arr * 1.15, 0.04);
    lblY.sprite.scale.set(lblScale * 1.4, lblScale * 0.72, 1);
    lblY.sprite.position.set(arr * 1.05, ry - arr * 0.35, 0.04);
    lblOrigin.sprite.scale.set(tickLblScale * 1.3, tickLblScale * 0.68, 1);
    lblOrigin.sprite.position.set(-tickHalf * 2.5, -tickHalf * 2.75, 0.03);
  };

  update(rangeX, rangeY);
  return {
    group,
    update,
    dispose: () => {
      gridGeo.dispose();
      gridMat.dispose();
      axisBarGeo.dispose();
      axisBarMat.dispose();
      tickGeo.dispose();
      tickMat.dispose();
      lblX.dispose();
      lblY.dispose();
      lblOrigin.dispose();
      xTickLabels.forEach((s) => s.dispose());
      yTickLabels.forEach((s) => s.dispose());
    },
  };
}

export function buildParabola2D(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let exampleTime: number | null = null;
  let isDraggingParabola = false;
  let lastStats: Equation2DStats = {
    x: 1,
    y: -1.5,
    slope: 0,
    theta: 0,
    radius: 1.8,
    worldX: 1,
    worldY: -1.5,
    zoomDistance: 12.8,
  };

  const RANGE_X = 6.5;
  const RANGE_Y = 5.0;
  const frame = createCartesianFrame(RANGE_X, RANGE_Y);
  group.add(frame.group);
  disposables.push(frame);

  // Symmetry axis x = h
  const symPos = new Float32Array(24 * 6);
  const symGeo = new THREE.BufferGeometry();
  symGeo.setAttribute('position', new THREE.BufferAttribute(symPos, 3));
  const symMat = createDashedLineMaterial(initialPalette.accentHex, 0.42);
  const symLine = new THREE.LineSegments(symGeo, symMat);
  symLine.position.z = -0.006;
  group.add(symLine);
  disposables.push(symGeo, symMat);

  // Main parabola curve (discontinuity-safe LineSegments)
  const CURVE_SEGS = 220;
  const curvePos = new Float32Array(CURVE_SEGS * 2 * 3);
  const curveGeo = new THREE.BufferGeometry();
  curveGeo.setAttribute('position', new THREE.BufferAttribute(curvePos, 3));
  const curveMat = new THREE.LineBasicMaterial({ color: initialPalette.core, toneMapped: false });
  const curveLine = new THREE.LineSegments(curveGeo, curveMat);
  curveLine.renderOrder = 3;
  group.add(curveLine);
  disposables.push(curveGeo, curveMat);

  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', curveGeo.attributes.position);
  const glowMat = new THREE.LineBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowLine = new THREE.LineSegments(glowGeo, glowMat);
  glowLine.position.z = -0.004;
  group.add(glowLine);
  disposables.push(glowGeo, glowMat);

  // Vertex (h, k), opening arm handle, and real root markers
  const sphereGeo = new THREE.SphereGeometry(1, 20, 16);
  const ringGeo = new THREE.RingGeometry(1.38, 1.88, 28);
  const vertexMat = new THREE.MeshBasicMaterial({ color: initialPalette.core, toneMapped: false });
  const vertexDot = new THREE.Mesh(sphereGeo, vertexMat);
  const vertexHaloMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const vertexHalo = new THREE.Mesh(ringGeo, vertexHaloMat);
  vertexDot.renderOrder = 6;
  vertexHalo.renderOrder = 5;

  const armMat = new THREE.MeshBasicMaterial({ color: initialPalette.accentHex, toneMapped: false });
  const armDot = new THREE.Mesh(sphereGeo, armMat);
  armDot.renderOrder = 6;

  const rootMat = new THREE.MeshBasicMaterial({ color: initialPalette.outer, toneMapped: false });
  const rootDot1 = new THREE.Mesh(sphereGeo, rootMat);
  const rootDot2 = new THREE.Mesh(sphereGeo, rootMat);
  rootDot1.renderOrder = 5;
  rootDot2.renderOrder = 5;

  group.add(vertexDot, vertexHalo, armDot, rootDot1, rootDot2);
  disposables.push(sphereGeo, ringGeo, vertexMat, vertexHaloMat, armMat, rootMat);

  const lblVertex = createLabelSprite('S(1 | -1,5)', initialPalette.accentHex, 0.54);
  group.add(lblVertex.sprite);
  disposables.push(lblVertex);

  const analysis = createAnalysis2DOverlay(initialPalette);
  group.add(analysis.group);
  disposables.push(analysis);

  let vertexAnchor: [number, number, number] = [1, -1.5, 0];
  let armAnchor: [number, number, number] = [3, -0.1, 0];

  const syncFrame = () => {
    const a = curValues.a ?? 0.35;
    const h = curValues.h ?? 1.0;
    const k = curValues.k ?? -1.5;
    const stored = getStoredCustomFormula('parabola2d');
    const fn =
      exampleTime === null
        ? stored.fn
        : (x: number) => a * (x - h) ** 2 + k;

    // Symmetry axis dashed segments at x = h
    const segs = 24;
    for (let i = 0; i < segs; i++) {
      const y0 = -RANGE_Y + (i / segs) * RANGE_Y * 2;
      const y1 = y0 + (RANGE_Y * 2 * 0.55) / segs;
      const o = i * 6;
      symPos[o] = h; symPos[o + 1] = y0; symPos[o + 2] = 0;
      symPos[o + 3] = h; symPos[o + 4] = y1; symPos[o + 5] = 0;
    }
    symGeo.attributes.position.needsUpdate = true;

    // Curve segments clipped softly outside Y bounds
    let cv = 0;
    for (let i = 0; i < CURVE_SEGS; i++) {
      const x1 = -RANGE_X + (i / CURVE_SEGS) * RANGE_X * 2;
      const x2 = -RANGE_X + ((i + 1) / CURVE_SEGS) * RANGE_X * 2;
      const y1 = safeEval(fn, x1);
      const y2 = safeEval(fn, x2);
      if (
        !Number.isFinite(y1) ||
        !Number.isFinite(y2) ||
        (Math.abs(y1) > RANGE_Y * 1.15 && Math.abs(y2) > RANGE_Y * 1.15)
      ) {
        continue;
      }
      const o = cv * 3;
      curvePos[o] = x1; curvePos[o + 1] = y1; curvePos[o + 2] = 0;
      curvePos[o + 3] = x2; curvePos[o + 4] = y2; curvePos[o + 5] = 0;
      cv += 2;
    }
    curveGeo.attributes.position.needsUpdate = true;
    curveGeo.setDrawRange(0, cv);
    glowGeo.setDrawRange(0, cv);

    const markerR = 0.14;
    vertexDot.position.set(h, k, 0.03);
    vertexDot.scale.setScalar(markerR);
    vertexHalo.position.set(h, k, 0.02);
    vertexHalo.scale.setScalar(markerR * 1.15);
    vertexAnchor = [h, k, 0];

    const armX = h + (h > 2.2 ? -2.0 : 2.0);
    const armY = safeEval(fn, armX);
    const safeArmY = Number.isFinite(armY) ? Math.max(-RANGE_Y, Math.min(RANGE_Y, armY)) : k + a * 4;
    armDot.position.set(armX, safeArmY, 0.028);
    armDot.scale.setScalar(markerR * 0.78);
    armAnchor = [armX, safeArmY, 0];

    // Real roots of vertex form
    if (Math.abs(a) > 1e-4 && -k / a >= 0) {
      const d = Math.sqrt(Math.max(0, -k / a));
      const r1 = h - d;
      const r2 = h + d;
      rootDot1.visible = Math.abs(r1) <= RANGE_X;
      rootDot1.position.set(r1, 0, 0.02);
      rootDot1.scale.setScalar(markerR * 0.72);
      rootDot2.visible = d > 0.04 && Math.abs(r2) <= RANGE_X;
      rootDot2.position.set(r2, 0, 0.02);
      rootDot2.scale.setScalar(markerR * 0.72);
    } else {
      rootDot1.visible = false;
      rootDot2.visible = false;
    }

    const lblScale = 0.54;
    lblVertex.sprite.scale.set(lblScale * 2.5, lblScale * 0.85, 1);
    lblVertex.sprite.position.set(h, k + (a >= 0 ? -0.58 : 0.58), 0.04);
    lblVertex.setText(
      `S(${formatCompactNumber(h)} | ${formatCompactNumber(k)})`,
      curPalette.accentHex
    );

    const analysisStats = analysis.sync({
      fn,
      xMin: -RANGE_X,
      xMax: RANGE_X,
      yMin: -RANGE_Y,
      yMax: RANGE_Y,
      xVisualScale: 1,
      markerR,
      lblScale,
      palette: curPalette,
    });

    lastStats = {
      x: h,
      y: k,
      slope: 0,
      theta: 0,
      radius: Math.hypot(h, k),
      worldX: h,
      worldY: k,
      zoomDistance: 12.8,
      ...analysisStats,
    };
    updateLiveEquation2DStats(lastStats);
  };

  syncFrame();

  return {
    group,
    setExample: (active) => {
      exampleTime = active ? 0 : null;
    },
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame();
    },
    updatePalette: (palette) => {
      curPalette = palette;
      symMat.color.set(palette.accentHex);
      curveMat.color.set(palette.core);
      glowMat.color.set(palette.mid);
      vertexMat.color.set(palette.core);
      vertexHaloMat.color.set(palette.accentHex);
      armMat.color.set(palette.accentHex);
      rootMat.color.set(palette.outer);
      syncFrame();
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      if (playing && !isDraggingParabola) {
        analysis.advance(delta);
      }
      syncFrame();
    },
    getDesiredCameraView: () => ({ target: [0, 0, 0], distance: 12.8 }),
    getEquation2DStats: () => lastStats,
    getLessonAnchors: () => [vertexAnchor, armAnchor],
    getCalloutAnchors: () => analysis.hintAnchors() ?? [vertexAnchor, armAnchor],
    getDragHandles: () => [
      ...analysis.getDragHandles(),
      {
        id: 'vertex',
        label: 'Scheitelpunkt S (h | k) ziehen',
        position: vertexAnchor,
        hitRadiusPx: 30,
        plane: 'xy',
      },
      {
        id: 'arm',
        label: 'Öffnungsfaktor a ziehen',
        position: armAnchor,
        hitRadiusPx: 26,
        plane: 'xy',
      },
    ],
    onDragHandle: (handleId, localPoint): DragUpdateResult | null => {
      isDraggingParabola = true;
      const analysisRes = analysis.onDragHandle(handleId, localPoint);
      if (analysisRes) {
        syncFrame();
        return analysisRes;
      }
      if (handleId === 'vertex') {
        const nextH = Math.max(-4.5, Math.min(4.5, Math.round(localPoint.x * 10) / 10));
        const nextK = Math.max(-4.5, Math.min(4.5, Math.round(localPoint.y * 10) / 10));
        const a = curValues.a ?? 0.35;
        const expr = formatParabolaFormula(a, nextH, nextK);
        const parsed = parseMathFormula(expr);
        if (parsed.ok) setStoredCustomFormula('parabola2d', expr, parsed.fn);
        curValues.h = nextH;
        curValues.k = nextK;
        return {
          values: { h: nextH, k: nextK },
          customFormula: expr,
          readout: `S(${formatCompactNumber(nextH)} | ${formatCompactNumber(nextK)})`,
        };
      }
      if (handleId === 'arm') {
        const h = curValues.h ?? 1.0;
        const k = curValues.k ?? -1.5;
        const dx = localPoint.x - h;
        if (Math.abs(dx) < 0.35) return null;
        const rawA = (localPoint.y - k) / (dx * dx);
        const nextA = Math.max(-2.0, Math.min(2.0, Math.round(rawA * 20) / 20));
        const expr = formatParabolaFormula(nextA, h, k);
        const parsed = parseMathFormula(expr);
        if (parsed.ok) setStoredCustomFormula('parabola2d', expr, parsed.fn);
        curValues.a = nextA;
        return {
          values: { a: nextA },
          customFormula: expr,
          readout: `a = ${formatCompactNumber(nextA)}`,
        };
      }
      return null;
    },
    onDragEnd: () => {
      isDraggingParabola = false;
    },
    lessonPoints: analysis.formulaPoints(),
    setAnalysis2D: (next) => {
      analysis.setState(next);
      syncFrame();
    },
    resetGrowth: () => {
      syncFrame();
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposeObjectTree(group);
    },
  };
}

export function buildPlotter2D(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let probeTime = 0;
  let isDragging = false;
  let lastStats: Equation2DStats = {
    x: 0,
    y: 0.5,
    slope: -1.2,
    theta: 0,
    radius: 0.5,
    worldX: 0,
    worldY: 0.5,
    zoomDistance: 12.6,
  };

  const frame = createCartesianFrame(curValues.rangeX ?? 6, curValues.rangeY ?? 4.5);
  group.add(frame.group);
  disposables.push(frame);

  // Discontinuity-safe high-resolution plotted curve
  const CURVE_SEGS = 420;
  const curvePos = new Float32Array(CURVE_SEGS * 2 * 3);
  const curveGeo = new THREE.BufferGeometry();
  curveGeo.setAttribute('position', new THREE.BufferAttribute(curvePos, 3));
  const curveMat = new THREE.LineBasicMaterial({ color: initialPalette.core, toneMapped: false });
  const curveLine = new THREE.LineSegments(curveGeo, curveMat);
  curveLine.renderOrder = 3;
  group.add(curveLine);
  disposables.push(curveGeo, curveMat);

  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', curveGeo.attributes.position);
  const glowMat = new THREE.LineBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowLine = new THREE.LineSegments(glowGeo, glowMat);
  glowLine.position.z = -0.004;
  group.add(glowLine);
  disposables.push(glowGeo, glowMat);

  // Subtle gliding curve probe
  const sphereGeo = new THREE.SphereGeometry(1, 18, 14);
  const probeMat = new THREE.MeshBasicMaterial({ color: initialPalette.accentHex, toneMapped: false });
  const probeDot = new THREE.Mesh(sphereGeo, probeMat);
  probeDot.renderOrder = 5;
  group.add(probeDot);
  disposables.push(sphereGeo, probeMat);

  // Vom Punkt senkrecht zur Eingabe x und waagerecht zur Ausgabe f(x)
  const makeProbeLine = (color: string) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    const mat = createDashedLineMaterial(color, 0.75);
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    group.add(line);
    disposables.push(geo, mat);
    return line;
  };
  const probeX0 = makeProbeLine(ROLE_IN_COLOR);
  const probeY0 = makeProbeLine(ROLE_OUT_COLOR);

  const lblProbe = createLabelSprite('', initialPalette.accentHex, 0.5);
  group.add(lblProbe.sprite);
  disposables.push(lblProbe);

  const analysis = createAnalysis2DOverlay(initialPalette);
  group.add(analysis.group);
  disposables.push(analysis);

  let previewSine = false;
  const secant = new THREE.Group();
  secant.name = 'plotter-secant';
  const ends = new THREE.BufferAttribute(new Float32Array(6), 3);
  const secantGeo = new THREE.BufferGeometry().setAttribute('position', ends);
  const secantMat = new THREE.LineBasicMaterial({ color: initialPalette.accentHex, toneMapped: false });
  const chord = new THREE.Line(secantGeo, secantMat);
  chord.frustumCulled = false;
  const left = new THREE.Mesh(sphereGeo, probeMat);
  const right = new THREE.Mesh(sphereGeo, probeMat);
  secant.add(chord, left, right);
  group.add(secant);
  disposables.push(secantGeo, secantMat);

  const syncFrame = () => {
    const rx = Math.max(2, curValues.rangeX ?? 6);
    const ry = Math.max(2, curValues.rangeY ?? 4.5);
    const fn = previewSine ? Math.sin : getStoredCustomFormula('plotter2d').fn;
    frame.update(rx, ry);

    const spanY = ry * 2;
    let cv = 0;
    for (let i = 0; i < CURVE_SEGS; i++) {
      const x1 = -rx + (i / CURVE_SEGS) * rx * 2;
      const x2 = -rx + ((i + 1) / CURVE_SEGS) * rx * 2;
      const y1 = safeEval(fn, x1);
      const y2 = safeEval(fn, x2);
      if (
        !Number.isFinite(y1) ||
        !Number.isFinite(y2) ||
        Math.abs(y1) > ry * 1.35 ||
        Math.abs(y2) > ry * 1.35 ||
        Math.abs(y2 - y1) > spanY * 0.95
      ) {
        continue;
      }
      const o = cv * 3;
      curvePos[o] = x1; curvePos[o + 1] = y1; curvePos[o + 2] = 0;
      curvePos[o + 3] = x2; curvePos[o + 4] = y2; curvePos[o + 5] = 0;
      cv += 2;
    }
    curveGeo.attributes.position.needsUpdate = true;
    curveGeo.setDrawRange(0, cv);
    glowGeo.setDrawRange(0, cv);

    const markerR = Math.max(0.11, Math.min(rx, ry) * 0.028);
    const lblScale = Math.max(0.45, Math.min(rx, ry) * 0.105);
    const zoomDist = Math.max(11.5, Math.max(rx * 1.65, ry * 2.5));

    const h = curValues.secantH ?? 0;
    secant.visible = false;
    if (h > 0) {
      const a = safeEval(fn, 0);
      const b = safeEval(fn, h);
      if (Math.abs(a) <= ry && Math.abs(b) <= ry) {
        const m = (b - a) / h;
        // Extend beyond both points to keep the direction visible for small h.
        const x1 = m === 0 ? -rx : Math.max(-rx, (-Math.sign(m) * ry - a) / m);
        const x2 = m === 0 ? rx : Math.min(rx, (Math.sign(m) * ry - a) / m);
        ends.setXYZ(0, x1, a + m * x1, 0.036);
        ends.setXYZ(1, x2, a + m * x2, 0.036);
        ends.needsUpdate = true;
        secantMat.color.set(curPalette.accentHex);
        left.position.set(0, a, 0.04);
        right.position.set(h, b, 0.04);
        left.scale.setScalar(Math.min(markerR, h * 0.32));
        right.scale.copy(left.scale);
        lblProbe.setText('m ≈ ' + m.toFixed(3).replace('.', ','), curPalette.accentHex);
        lblProbe.sprite.scale.set(lblScale * 2.8, lblScale, 1);
        lblProbe.sprite.position.set(Math.min(h + 0.55, rx - 0.7), b + (b > ry - 0.6 ? -0.5 : 0.5), 0.06);
        secant.visible = true;
      }
    }

    // Animated probe dot when tangent handle is not active
    const probeX = Math.sin(probeTime * 0.72) * rx * 0.82;
    const probeYRaw = safeEval(fn, probeX);
    const probeY = Number.isFinite(probeYRaw)
      ? Math.max(-ry, Math.min(ry, probeYRaw))
      : 0;
    const showProbe = !secant.visible && !analysis.getState().showTangent && Number.isFinite(probeYRaw) && Math.abs(probeYRaw) <= ry * 1.1;
    probeDot.visible = probeX0.visible = probeY0.visible = showProbe;
    lblProbe.sprite.visible = secant.visible || showProbe;
    if (showProbe) {
      probeDot.position.set(probeX, probeY, 0.025);
      probeDot.scale.setScalar(markerR);
      for (const [line, ex, ey] of [[probeX0, probeX, 0], [probeY0, 0, probeY]] as const) {
        const p = line.geometry.attributes.position as THREE.BufferAttribute;
        p.setXYZ(0, probeX, probeY, 0.01);
        p.setXYZ(1, ex, ey, 0.01);
        p.needsUpdate = true;
      }
      lblProbe.sprite.scale.set(lblScale * 2.4, lblScale * 0.82, 1);
      lblProbe.sprite.position.set(probeX, probeY + markerR * 3.1, 0.04);
      lblProbe.setText(
        `(${formatCompactNumber(probeX)} | ${formatCompactNumber(probeYRaw)})`,
        curPalette.accentHex
      );
    }

    const eps = 1e-3;
    const slopeEst = (safeEval(fn, probeX + eps) - safeEval(fn, probeX - eps)) / (2 * eps);

    const analysisStats = analysis.sync({
      fn,
      fixedTangentX: secant.visible ? 0 : undefined,
      xMin: -rx,
      xMax: rx,
      yMin: -ry,
      yMax: ry,
      xVisualScale: 1,
      markerR,
      lblScale,
      palette: curPalette,
    });

    lastStats = {
      x: probeX,
      y: probeY,
      slope: Number.isFinite(slopeEst) ? slopeEst : 0,
      theta: 0,
      radius: Math.hypot(probeX, probeY),
      worldX: probeX,
      worldY: probeY,
      zoomDistance: zoomDist,
      ...analysisStats,
    };
    updateLiveEquation2DStats(lastStats);
  };

  syncFrame();

  return {
    group,
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame();
    },
    updatePalette: (palette) => {
      curPalette = palette;
      curveMat.color.set(palette.core);
      glowMat.color.set(palette.mid);
      probeMat.color.set(palette.accentHex);
      syncFrame();
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      if (playing && !isDragging) {
        probeTime += delta * (values.speed ?? 0.65);
        if (!secant.visible) analysis.advance(delta);
      }
      syncFrame();
    },
    getDesiredCameraView: () => ({
      target: [0, 0, 0],
      distance: lastStats.zoomDistance,
    }),
    getEquation2DStats: () => lastStats,
    getCalloutAnchors: () => analysis.hintAnchors() ?? [
      [
        lastStats.tangentX ?? lastStats.worldX,
        lastStats.tangentY ?? lastStats.worldY,
        0,
      ],
      [
        ((lastStats.integralA ?? 0) + (lastStats.integralB ?? 3)) * 0.5,
        0,
        0,
      ],
    ],
    getLessonAnchors: () => secant.visible ? [left.position.toArray(), right.position.toArray()] : [],
    setExample: active => { previewSine = active; },
    getDragHandles: () => secant.visible
      ? analysis.getDragHandles().filter(handle => handle.id !== 'analysis_tangent')
      : analysis.getDragHandles(),
    onDragHandle: (handleId, localPoint) => {
      isDragging = true;
      const res = analysis.onDragHandle(handleId, localPoint);
      if (res) {
        syncFrame();
        return res;
      }
      return null;
    },
    onDragEnd: () => {
      isDragging = false;
    },
    lessonPoints: analysis.formulaPoints(),
    setAnalysis2D: (next) => {
      analysis.setState(next);
      syncFrame();
    },
    resetGrowth: () => {
      probeTime = 0;
      syncFrame();
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposeObjectTree(group);
    },
  };
}

export function buildEuler2D(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let thetaElapsed = 0;
  let exampleTime: number | null = null;
  let isDraggingHandle = false;
  let lastStats: Equation2DStats = {
    x: 1,
    y: 0,
    slope: 0,
    theta: 0,
    radius: 1,
    worldX: EULER_CENTER_X + EULER_UNIT_R,
    worldY: 0,
    zoomDistance: 11.8,
  };

  const cx = EULER_CENTER_X;
  const U = EULER_UNIT_R;

  // Complex plane grid around (cx, 0) + right-side wave plot grid
  const gridPts: number[] = [];
  for (let i = -2; i <= 2; i++) {
    const off = i * (U * 0.5);
    if (i !== 0) {
      gridPts.push(cx + off, -U * 1.25, -0.02, cx + off, U * 1.25, -0.02);
      gridPts.push(cx - U * 1.25, off, -0.02, cx + U * 1.25, off, -0.02);
    }
  }
  // Wave plot horizontal guides at y = +U, 0, -U
  const waveX0 = 1.55;
  const waveX1 = 5.35;
  gridPts.push(
    waveX0, U, -0.02, waveX1, U, -0.02,
    waveX0, -U, -0.02, waveX1, -U, -0.02,
    waveX0, -U * 1.18, -0.02, waveX0, U * 1.18, -0.02
  );
  const gridGeo = new THREE.BufferGeometry();
  gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
  const gridMat = new THREE.LineBasicMaterial({
    color: 0x3b4859,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(gridGeo, gridMat));
  disposables.push(gridGeo, gridMat);

  // Bold Re (x), Im (y) & Wave centerline axes with filled arrowheads
  const axisBarPos = new Float32Array((3 * 6 + 3 * 3) * 3);
  const axisArr = 0.24;
  const axisHW = 0.022;
  writeAxisQuad(axisBarPos, 0, cx - U * 1.32, 0, cx + U * 1.32 - axisArr * 0.6, 0, axisHW, -0.006);
  writeAxisQuad(axisBarPos, 6, cx, -U * 1.32, cx, U * 1.32 - axisArr * 0.6, axisHW, -0.006);
  writeAxisQuad(axisBarPos, 12, waveX0, 0, waveX1 - axisArr * 0.6, 0, axisHW * 0.9, -0.006);
  writeArrowTri(axisBarPos, 18, cx + U * 1.32, 0, 1, 0, axisArr, axisArr * 0.46, -0.005);
  writeArrowTri(axisBarPos, 21, cx, U * 1.32, 0, 1, axisArr, axisArr * 0.46, -0.005);
  writeArrowTri(axisBarPos, 24, waveX1, 0, 1, 0, axisArr * 0.9, axisArr * 0.42, -0.005);
  const axisGeo = new THREE.BufferGeometry();
  axisGeo.setAttribute('position', new THREE.BufferAttribute(axisBarPos, 3));
  const axisMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const axisBars = new THREE.Mesh(axisGeo, axisMat);
  axisBars.renderOrder = 2;
  group.add(axisBars);
  disposables.push(axisGeo, axisMat);

  // Unit Circle |e^(iθ)| = 1
  const CIRCLE_SEGS = 128;
  const circlePts: number[] = [];
  for (let i = 0; i <= CIRCLE_SEGS; i++) {
    const a = (i / CIRCLE_SEGS) * Math.PI * 2;
    circlePts.push(cx + U * Math.cos(a), U * Math.sin(a), 0);
  }
  const circleGeo = new THREE.BufferGeometry();
  circleGeo.setAttribute('position', new THREE.Float32BufferAttribute(circlePts, 3));
  const circleMat = createDashedLineMaterial(initialPalette.mid, 0.74);
  const circleLine = new THREE.Line(circleGeo, circleMat);
  group.add(circleLine);
  disposables.push(circleGeo, circleMat);

  // Special Euler identity marker at -1 = e^(iπ)
  const piRingGeo = new THREE.RingGeometry(0.14, 0.21, 24);
  const piRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const piRing = new THREE.Mesh(piRingGeo, piRingMat);
  piRing.position.set(cx - U, 0, 0.01);
  group.add(piRing);
  disposables.push(piRingGeo, piRingMat);

  // Angle sector wedge & arc
  const WEDGE_SEGS = 48;
  const wedgePos = new Float32Array(WEDGE_SEGS * 3 * 3);
  const wedgeGeo = new THREE.BufferGeometry();
  wedgeGeo.setAttribute('position', new THREE.BufferAttribute(wedgePos, 3));
  const wedgeMat = new THREE.MeshBasicMaterial({
    color: ROLE_IN_COLOR,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
  wedgeMesh.frustumCulled = false;
  group.add(wedgeMesh);
  disposables.push(wedgeGeo, wedgeMat);

  const arcPos = new Float32Array((WEDGE_SEGS + 1) * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
  const arcMat = createDashedLineMaterial(ROLE_IN_COLOR, 0.96);
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.frustumCulled = false;
  group.add(arcLine);
  disposables.push(arcGeo, arcMat);

  // Rotating complex phasor vector & arrowhead
  const vecPos = new Float32Array(2 * 3);
  const vecGeo = new THREE.BufferGeometry();
  vecGeo.setAttribute('position', new THREE.BufferAttribute(vecPos, 3));
  const vecMat = new THREE.LineBasicMaterial({ color: ROLE_OUT_COLOR });
  const vecLine = new THREE.Line(vecGeo, vecMat);
  vecLine.position.z = 0.02;
  group.add(vecLine);
  disposables.push(vecGeo, vecMat);

  const coneGeo = new THREE.ConeGeometry(0.11, 0.34, 14);
  const coneMat = new THREE.MeshBasicMaterial({ color: ROLE_OUT_COLOR });
  const arrowHead = new THREE.Mesh(coneGeo, coneMat);
  arrowHead.position.z = 0.02;
  group.add(arrowHead);
  disposables.push(coneGeo, coneMat);

  // Orthogonal projections + horizontal wave bridge
  const projPos = new Float32Array(6 * 3);
  const projGeo = new THREE.BufferGeometry();
  projGeo.setAttribute('position', new THREE.BufferAttribute(projPos, 3));
  const projMat = createDashedLineMaterial('#cbd5e1', 0.52);
  const projLines = new THREE.LineSegments(projGeo, projMat);
  group.add(projLines);
  disposables.push(projGeo, projMat);

  // Highlighted Re (cos θ) & Im (sin θ) axis legs
  const reLegPos = new Float32Array(2 * 3);
  const reLegGeo = new THREE.BufferGeometry();
  reLegGeo.setAttribute('position', new THREE.BufferAttribute(reLegPos, 3));
  const reLegMat = createDashedLineMaterial(initialPalette.core, 0.96);
  const reLegLine = new THREE.Line(reLegGeo, reLegMat);
  reLegLine.position.z = 0.015;
  group.add(reLegLine);
  disposables.push(reLegGeo, reLegMat);

  const imLegPos = new Float32Array(2 * 3);
  const imLegGeo = new THREE.BufferGeometry();
  imLegGeo.setAttribute('position', new THREE.BufferAttribute(imLegPos, 3));
  const imLegMat = createDashedLineMaterial(initialPalette.outer, 0.96);
  const imLegLine = new THREE.Line(imLegGeo, imLegMat);
  imLegLine.position.z = 0.015;
  group.add(imLegLine);
  disposables.push(imLegGeo, imLegMat);

  // Live unrolled sin(θ) & cos(θ) waves on right
  const WAVE_SEGS = 128;
  const sinWavePos = new Float32Array(WAVE_SEGS * 3);
  const sinWaveGeo = new THREE.BufferGeometry();
  sinWaveGeo.setAttribute('position', new THREE.BufferAttribute(sinWavePos, 3));
  const sinWaveMat = createDashedLineMaterial(initialPalette.outer, 0.94);
  const sinWaveLine = new THREE.Line(sinWaveGeo, sinWaveMat);
  group.add(sinWaveLine);
  disposables.push(sinWaveGeo, sinWaveMat);

  const cosWavePos = new Float32Array(WAVE_SEGS * 3);
  const cosWaveGeo = new THREE.BufferGeometry();
  cosWaveGeo.setAttribute('position', new THREE.BufferAttribute(cosWavePos, 3));
  const cosWaveMat = createDashedLineMaterial(initialPalette.core, 0.45);
  const cosWaveLine = new THREE.Line(cosWaveGeo, cosWaveMat);
  group.add(cosWaveLine);
  disposables.push(cosWaveGeo, cosWaveMat);

  // Marker spheres
  const dotGeo = new THREE.SphereGeometry(0.11, 18, 14);
  const tipMat = new THREE.MeshBasicMaterial({ color: ROLE_OUT_COLOR });
  const tipDot = new THREE.Mesh(dotGeo, tipMat);
  tipDot.position.z = 0.025;

  const reMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const reDot = new THREE.Mesh(dotGeo, reMat);
  reDot.scale.setScalar(0.75);
  reDot.position.z = 0.02;

  const imMat = new THREE.MeshBasicMaterial({ color: initialPalette.outer });
  const imDot = new THREE.Mesh(dotGeo, imMat);
  imDot.scale.setScalar(0.75);
  imDot.position.z = 0.02;

  const waveDot = new THREE.Mesh(dotGeo, imMat);
  waveDot.scale.setScalar(0.72);
  waveDot.position.z = 0.02;

  group.add(tipDot, reDot, imDot, waveDot);
  disposables.push(dotGeo, tipMat, reMat, imMat);

  // Complex plane & wave labels
  const lblRe = createAxisLabelSprite('Re (x)', '#f8fafc', true);
  lblRe.sprite.scale.set(0.86, 0.44, 1);
  lblRe.sprite.position.set(cx + U * 1.25, -0.38, 0.04);
  const lblIm = createAxisLabelSprite('Im (y)', '#f8fafc', true);
  lblIm.sprite.scale.set(0.86, 0.44, 1);
  lblIm.sprite.position.set(cx - 0.56, U * 1.22, 0.04);
  const lblPi = createLabelSprite('-1 = e^(iπ)', initialPalette.accentHex, 0.54);
  lblPi.sprite.position.set(cx - U, -0.44, 0.03);
  const lblSin = createLabelSprite('sin θ', initialPalette.outer, 0.54);
  lblSin.sprite.position.set(waveX1 - 0.55, U + 0.34, 0.03);
  const lblTheta = createLabelSprite('θ', ROLE_IN_COLOR, 0.56);
  group.add(lblRe.sprite, lblIm.sprite, lblPi.sprite, lblSin.sprite, lblTheta.sprite);
  disposables.push(lblRe, lblIm, lblPi, lblSin, lblTheta);

  const syncFrame = () => {
    const freq = curValues.freq ?? 1.0;
    const phase0 = THREE.MathUtils.degToRad(curValues.phaseDeg ?? 0);
    const theta = phase0 + (exampleTime ?? thetaElapsed) * freq;
    const modTheta = ((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);

    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const px = cx + U * cosT;
    const py = U * sinT;

    // Phasor
    vecPos[0] = cx; vecPos[1] = 0; vecPos[2] = 0;
    vecPos[3] = cx + U * 0.94 * cosT;
    vecPos[4] = U * 0.94 * sinT;
    vecPos[5] = 0;
    vecGeo.attributes.position.needsUpdate = true;

    arrowHead.position.set(cx + U * 0.95 * cosT, U * 0.95 * sinT, 0.02);
    arrowHead.rotation.z = theta - Math.PI * 0.5;

    tipDot.position.set(px, py, 0.025);
    reDot.position.set(px, 0, 0.02);
    imDot.position.set(cx, py, 0.02);
    waveDot.position.set(waveX0, py, 0.02);

    // Projections & wave bridge
    projPos[0] = px; projPos[1] = py; projPos[2] = 0;
    projPos[3] = px; projPos[4] = 0; projPos[5] = 0;
    projPos[6] = px; projPos[7] = py; projPos[8] = 0;
    projPos[9] = cx; projPos[10] = py; projPos[11] = 0;
    projPos[12] = px; projPos[13] = py; projPos[14] = 0;
    projPos[15] = waveX0; projPos[16] = py; projPos[17] = 0;
    projGeo.attributes.position.needsUpdate = true;

    // Highlighted Re and Im axis components
    reLegPos[0] = cx; reLegPos[1] = 0; reLegPos[2] = 0;
    reLegPos[3] = px; reLegPos[4] = 0; reLegPos[5] = 0;
    reLegGeo.attributes.position.needsUpdate = true;

    imLegPos[0] = cx; imLegPos[1] = 0; imLegPos[2] = 0;
    imLegPos[3] = cx; imLegPos[4] = py; imLegPos[5] = 0;
    imLegGeo.attributes.position.needsUpdate = true;

    // Angle sector wedge & arc
    const arcR = U * 0.34;
    for (let i = 0; i < WEDGE_SEGS; i++) {
      const a0 = (i / WEDGE_SEGS) * modTheta;
      const a1 = ((i + 1) / WEDGE_SEGS) * modTheta;
      const k = i * 9;
      wedgePos[k] = cx; wedgePos[k + 1] = 0; wedgePos[k + 2] = 0;
      wedgePos[k + 3] = cx + arcR * Math.cos(a0);
      wedgePos[k + 4] = arcR * Math.sin(a0);
      wedgePos[k + 5] = 0;
      wedgePos[k + 6] = cx + arcR * Math.cos(a1);
      wedgePos[k + 7] = arcR * Math.sin(a1);
      wedgePos[k + 8] = 0;
    }
    wedgeGeo.attributes.position.needsUpdate = true;

    for (let i = 0; i <= WEDGE_SEGS; i++) {
      const a = (i / WEDGE_SEGS) * modTheta;
      const k = i * 3;
      arcPos[k] = cx + arcR * Math.cos(a);
      arcPos[k + 1] = arcR * Math.sin(a);
      arcPos[k + 2] = 0.01;
    }
    arcGeo.attributes.position.needsUpdate = true;

    // Unrolled sin(θ) & cos(θ) waves
    for (let i = 0; i < WAVE_SEGS; i++) {
      const u = i / (WAVE_SEGS - 1);
      const wx = waveX0 + u * (waveX1 - waveX0);
      const a = theta - u * Math.PI * 2;
      const k = i * 3;
      sinWavePos[k] = wx;
      sinWavePos[k + 1] = U * Math.sin(a);
      sinWavePos[k + 2] = 0;

      cosWavePos[k] = wx;
      cosWavePos[k + 1] = U * Math.cos(a);
      cosWavePos[k + 2] = -0.004;
    }
    sinWaveGeo.attributes.position.needsUpdate = true;
    cosWaveGeo.attributes.position.needsUpdate = true;

    // Pulse -1 = e^(iπ) ring smoothly near θ = π
    const distPi = Math.abs(modTheta - Math.PI);
    const nearPi = Math.max(0, 1 - distPi / 0.45);
    piRing.scale.setScalar(1 + nearPi * 0.55);
    piRingMat.opacity = 0.36 + nearPi * 0.64;

    const midA = modTheta * 0.5;
    lblTheta.sprite.position.set(
      cx + (arcR + 0.32) * Math.cos(midA),
      (arcR + 0.32) * Math.sin(midA),
      0.03
    );
    lblTheta.setText(`${(modTheta / Math.PI).toFixed(2).replace('.', ',')}π`, ROLE_IN_COLOR);

    lastStats = {
      x: cosT,
      y: sinT,
      slope: cosT !== 0 ? sinT / cosT : 0,
      theta: modTheta,
      radius: 1,
      worldX: px,
      worldY: py,
      zoomDistance: 11.8,
    };
    updateLiveEquation2DStats(lastStats);
  };

  syncFrame();

  return {
    group,
    setExample: active => { exampleTime = active ? 0 : null; },
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame();
    },
    updatePalette: (palette) => {
      curPalette = palette;
      circleMat.color.set(palette.mid);
      piRingMat.color.set(palette.accentHex);
      reLegMat.color.set(palette.core);
      imLegMat.color.set(palette.outer);
      sinWaveMat.color.set(palette.outer);
      cosWaveMat.color.set(palette.core);
      reMat.color.set(palette.core);
      imMat.color.set(palette.outer);
      lblPi.setText('-1 = e^(iπ)', palette.accentHex);
      lblSin.setText('sin θ', palette.outer);
      syncFrame();
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      if (playing && !isDraggingHandle) {
        const change = delta * (values.speed ?? 0.75) * 1.45;
        if (exampleTime === null) thetaElapsed += change;
        else exampleTime += change;
      }
      syncFrame();
    },
    getEquation2DStats: () => lastStats,
    getCalloutAnchors: () => [
      [lastStats.worldX, lastStats.worldY, 0],
      [lastStats.worldX, 0, 0],
      [cx, lastStats.worldY, 0],
      [cx - U, 0, 0],
    ],
    getDragHandles: () => [
      {
        id: 'phasor',
        label: 'Komplexen Zeiger e^(iθ) drehen',
        position: [lastStats.worldX, lastStats.worldY, 0],
        hitRadiusPx: 30,
        plane: 'xy',
      },
    ],
    onDragHandle: (handleId, localPoint) => {
      if (handleId !== 'phasor') return null;
      isDraggingHandle = true;
      thetaElapsed = 0;
      let deg = Math.round(
        THREE.MathUtils.radToDeg(Math.atan2(localPoint.y, localPoint.x - cx))
      );
      if (deg < 0) deg += 360;
      deg = deg % 360;
      curValues.phaseDeg = deg;
      return {
        values: { phaseDeg: deg },
        readout: `θ = ${(deg / 180).toFixed(2).replace('.', ',')}π (${deg}°)`,
      };
    },
    onDragEnd: () => {
      isDraggingHandle = false;
    },
    resetGrowth: () => {
      thetaElapsed = 0;
      syncFrame();
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposeObjectTree(group);
    },
  };
}
