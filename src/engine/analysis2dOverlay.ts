import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  Analysis2DState,
  DEFAULT_ANALYSIS_2D,
  formatCompactNumber,
} from '../utils/equation2dStore';
import type { DragHandleSpec, DragUpdateResult } from './builderShared';

export interface AnalysisSyncInput {
  fn: (x: number) => number;
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xVisualScale: number;
  markerR: number;
  lblScale: number;
  palette: PaletteConfig;
}

export interface AnalysisSyncOutput {
  tangentX?: number;
  tangentY?: number;
  tangentSlope?: number;
  integralA?: number;
  integralB?: number;
  integralValue?: number;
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

export function numericDerivative(fn: (x: number) => number, x: number): number {
  const h = Math.max(1e-4, Math.abs(x) * 1e-4);
  const yPlus = safeEval(fn, x + h);
  const yMinus = safeEval(fn, x - h);
  if (Number.isFinite(yPlus) && Number.isFinite(yMinus)) {
    return (yPlus - yMinus) / (2 * h);
  }
  const y0 = safeEval(fn, x);
  if (Number.isFinite(yPlus) && Number.isFinite(y0)) {
    return (yPlus - y0) / h;
  }
  if (Number.isFinite(y0) && Number.isFinite(yMinus)) {
    return (y0 - yMinus) / h;
  }
  return Number.NaN;
}

/** Composite Simpson integration with discontinuity guard. */
export function simpsonIntegral(
  fn: (x: number) => number,
  a: number,
  b: number,
  yGuard: number
): number {
  if (Math.abs(b - a) < 1e-6) return 0;
  const sign = b >= a ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const n = 120; // even
  const dx = (hi - lo) / n;
  let sum = 0;
  for (let i = 0; i < n; i += 2) {
    const x0 = lo + i * dx;
    const x1 = x0 + dx;
    const x2 = x0 + 2 * dx;
    const y0 = safeEval(fn, x0);
    const y1 = safeEval(fn, x1);
    const y2 = safeEval(fn, x2);
    if (
      !Number.isFinite(y0) ||
      !Number.isFinite(y1) ||
      !Number.isFinite(y2) ||
      Math.abs(y0) > yGuard ||
      Math.abs(y1) > yGuard ||
      Math.abs(y2) > yGuard
    ) {
      return NaN;
    }
    sum += (y0 + 4 * y1 + y2) * (dx / 3);
  }
  return sum * sign;
}

function niceSliceStep(raw: number): number {
  const candidates = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 50];
  for (const c of candidates) {
    if (c >= raw) return c;
  }
  return Math.max(50, Math.ceil(raw / 50) * 50);
}

function makeSprite(initialText: string, colorHex: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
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
  sprite.renderOrder = 10;

  let lastKey = '';
  const setText = (text: string, color = colorHex) => {
    const key = `${text}|${color}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 32px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.94)';
    ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.5);
    ctx.fillStyle = color;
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

export interface Analysis2DOverlay {
  group: THREE.Group;
  hintAnchors: () => Array<[number,number,number]> | undefined;
  getState: () => Analysis2DState;
  setState: (next: Partial<Analysis2DState>) => void;
  sync: (input: AnalysisSyncInput) => AnalysisSyncOutput;
  getDragHandles: () => DragHandleSpec[];
  onDragHandle: (handleId: string, localPoint: THREE.Vector3) => DragUpdateResult | null;
  dispose: () => void;
}

const NEG_COLOR = new THREE.Color('#ff6b7a');
const WHITE = new THREE.Color('#ffffff');

export function createAnalysis2DOverlay(initialPalette: PaletteConfig): Analysis2DOverlay {
  const group = new THREE.Group();
  const state: Analysis2DState = { ...DEFAULT_ANALYSIS_2D };

  // --- Derivative curve f'(x) (dashed segments) ---
  const DERIV_SEGS = 120;
  const derivPos = new Float32Array(DERIV_SEGS * 2 * 3);
  const derivGeo = new THREE.BufferGeometry();
  derivGeo.setAttribute('position', new THREE.BufferAttribute(derivPos, 3));
  derivGeo.setDrawRange(0, 0);
  const derivColor = new THREE.Color(initialPalette.rimLight).lerp(WHITE, 0.32);
  const derivMat = new THREE.LineBasicMaterial({
    color: derivColor,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    toneMapped: false,
  });
  const derivLine = new THREE.LineSegments(derivGeo, derivMat);
  derivLine.frustumCulled = false;
  derivLine.renderOrder = 3;
  group.add(derivLine);

  // --- Tangent line & slope triangle ---
  const tangentPos = new Float32Array(2 * 3);
  const tangentGeo = new THREE.BufferGeometry();
  tangentGeo.setAttribute('position', new THREE.BufferAttribute(tangentPos, 3));
  const tangentMat = new THREE.LineBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.96,
    depthWrite: false,
    toneMapped: false,
  });
  const tangentLine = new THREE.Line(tangentGeo, tangentMat);
  tangentLine.frustumCulled = false;
  tangentLine.renderOrder = 5;
  group.add(tangentLine);

  const triPos = new Float32Array(4 * 3);
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.BufferAttribute(triPos, 3));
  const triMat = new THREE.LineBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const triLines = new THREE.LineSegments(triGeo, triMat);
  triLines.frustumCulled = false;
  triLines.renderOrder = 4;
  group.add(triLines);

  // Draggable tangent point markers
  const dotGeo = new THREE.SphereGeometry(1, 18, 14);
  const ringGeo = new THREE.RingGeometry(1.38, 1.9, 28);
  const tanDotMat = new THREE.MeshBasicMaterial({ color: '#ffe082', toneMapped: false });
  const tanDot = new THREE.Mesh(dotGeo, tanDotMat);
  tanDot.renderOrder = 7;
  const tanRingMat = new THREE.MeshBasicMaterial({
    color: '#ffe082',
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const tanRing = new THREE.Mesh(ringGeo, tanRingMat);
  tanRing.renderOrder = 6;
  group.add(tanDot, tanRing);

  // --- Integral shaded area (positive accent / negative coral) ---
  const AREA_STEPS = 128;
  // Each step -> up to 2 triangles (or 2 sub-quads if crossing zero -> max 4 tris -> 12 verts)
  const MAX_AREA_VERTS = AREA_STEPS * 12;
  const areaPos = new Float32Array(MAX_AREA_VERTS * 3);
  const areaCol = new Float32Array(MAX_AREA_VERTS * 3);
  const areaGeo = new THREE.BufferGeometry();
  areaGeo.setAttribute('position', new THREE.BufferAttribute(areaPos, 3));
  areaGeo.setAttribute('color', new THREE.BufferAttribute(areaCol, 3));
  areaGeo.setDrawRange(0, 0);
  const areaMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const areaMesh = new THREE.Mesh(areaGeo, areaMat);
  areaMesh.frustumCulled = false;
  areaMesh.renderOrder = 1;
  group.add(areaMesh);

  // Subtle fixed-grid vertical Riemann slice dividers inside filled region
  const MAX_SLICES = 64;
  const slicePos = new Float32Array(MAX_SLICES * 2 * 3);
  const sliceGeo = new THREE.BufferGeometry();
  sliceGeo.setAttribute('position', new THREE.BufferAttribute(slicePos, 3));
  sliceGeo.setDrawRange(0, 0);
  const sliceMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  const sliceLines = new THREE.LineSegments(sliceGeo, sliceMat);
  sliceLines.frustumCulled = false;
  sliceLines.renderOrder = 2;
  group.add(sliceLines);

  // Glowing scanline frontier while filling/updating integral area
  const scanPos = new Float32Array(2 * 3);
  const scanGeo = new THREE.BufferGeometry();
  scanGeo.setAttribute('position', new THREE.BufferAttribute(scanPos, 3));
  const scanMat = new THREE.LineBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });
  const scanLine = new THREE.Line(scanGeo, scanMat);
  scanLine.frustumCulled = false;
  scanLine.renderOrder = 6;
  group.add(scanLine);

  const scanDotMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    toneMapped: false,
    depthWrite: false,
  });
  const scanDot = new THREE.Mesh(dotGeo, scanDotMat);
  scanDot.renderOrder = 8;
  group.add(scanDot);

  // Vertical boundary markers for integral a and b
  const boundPos = new Float32Array(4 * 3);
  const boundGeo = new THREE.BufferGeometry();
  boundGeo.setAttribute('position', new THREE.BufferAttribute(boundPos, 3));
  const boundMat = new THREE.LineBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const boundLines = new THREE.LineSegments(boundGeo, boundMat);
  boundLines.frustumCulled = false;
  boundLines.renderOrder = 4;
  group.add(boundLines);

  const boundDotMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    toneMapped: false,
  });
  const dotA = new THREE.Mesh(dotGeo, boundDotMat);
  const dotB = new THREE.Mesh(dotGeo, boundDotMat);
  dotA.renderOrder = 7;
  dotB.renderOrder = 7;
  group.add(dotA, dotB);

  // Labels
  const lblTan = makeSprite('f′(x₀)', '#ffe082');
  const lblDeriv = makeSprite('f′(x)', `#${derivColor.getHexString()}`);
  const lblInt = makeSprite('∫ = 0', initialPalette.core);
  const lblA = makeSprite('a', initialPalette.core);
  const lblB = makeSprite('b', initialPalette.core);
  group.add(lblTan.sprite, lblDeriv.sprite, lblInt.sprite, lblA.sprite, lblB.sprite);

  let lastTangentAnchor: [number, number, number] = [1.5, 0, 0];
  let lastAnchorA: [number, number, number] = [0, 0, 0];
  let lastAnchorB: [number, number, number] = [3, 0, 0];
  let lastDerivative = 0;
  let lastXVisualScale = 1;
  let lastXMin = -6;
  let lastXMax = 6;
  let lastFn: (x: number) => number = () => 0;

  // Integral sweep animation state (in math x-coordinates)
  let wasShowingIntegral = false;
  let lastTimeMs = typeof performance !== 'undefined' ? performance.now() : 0;
  let targetA = state.integralA;
  let targetB = state.integralB;
  let animA = state.integralA;
  let animB = state.integralB;
  let introActive = false;
  let introProgress = 1;
  let sweepGlow = 0;

  const posColor = new THREE.Color(initialPalette.accentHex);
  const coreColor = new THREE.Color(initialPalette.core);
  const tmpColor = new THREE.Color();

  const sync = (input: AnalysisSyncInput): AnalysisSyncOutput => {
    const { fn, xMin, xMax, yMin, yMax, xVisualScale, markerR, lblScale, palette } = input;
    lastFn = fn;
    lastXVisualScale = xVisualScale;
    lastXMin = xMin;
    lastXMax = xMax;

    const spanX = Math.max(0.5, xMax - xMin);
    const spanY = Math.max(2, yMax - yMin);
    const yClip = spanY * 1.45;
    const out: AnalysisSyncOutput = {};

    derivColor.setHex(palette.rimLight).lerp(WHITE, 0.34);
    derivMat.color.copy(derivColor);
    const derivHex = `#${derivColor.getHexString()}`;
    posColor.set(palette.accentHex);
    coreColor.set(palette.core);
    sliceMat.color.set(palette.core);
    boundMat.color.set(palette.accentHex);
    boundDotMat.color.set(palette.core);

    // --- 1. Tangent & Derivative f'(x) ---
    const showTan = state.showTangent;
    derivLine.visible = showTan;
    tangentLine.visible = showTan;
    triLines.visible = showTan;
    tanDot.visible = showTan;
    tanRing.visible = showTan;
    lblTan.sprite.visible = showTan;
    lblDeriv.sprite.visible = showTan;

    if (showTan) {
      // Clamp tangent point neatly inside visible range
      const padX = spanX * 0.04;
      const x0 = Math.max(xMin + padX, Math.min(xMax - padX, state.tangentX));
      state.tangentX = x0;
      const y0Raw = safeEval(fn, x0);
      const y0 = Number.isFinite(y0Raw) ? y0Raw : 0;
      const slope = numericDerivative(fn, x0);
      // A central difference alone incorrectly reports a horizontal tangent at |x| = 0.
      const h = Math.max(1e-4, Math.abs(x0)*1e-4);
      const left = (y0Raw-safeEval(fn,x0-h))/h;
      const right = (safeEval(fn,x0+h)-y0Raw)/h;
      const regular = Number.isFinite(slope) && Math.abs(left-right) < .02*(1+Math.abs(left)+Math.abs(right));
      const safeSlope = regular ? slope : 0;
      tangentLine.visible = triLines.visible = regular;

      // Dashed derivative curve f'(x)
      let dv = 0;
      let labelPlaced = false;
      for (let i = 0; i < DERIV_SEGS; i++) {
        const xa = xMin + (i / DERIV_SEGS) * spanX;
        const xb = xMin + ((i + 0.62) / DERIV_SEGS) * spanX;
        const ya = numericDerivative(fn, xa);
        const yb = numericDerivative(fn, xb);
        if (
          !Number.isFinite(ya) ||
          !Number.isFinite(yb) ||
          Math.abs(ya) > yClip ||
          Math.abs(yb) > yClip ||
          Math.abs(yb - ya) > spanY * 0.9
        ) {
          continue;
        }
        const k = dv * 3;
        derivPos[k] = xa * xVisualScale;
        derivPos[k + 1] = ya;
        derivPos[k + 2] = 0.008;
        derivPos[k + 3] = xb * xVisualScale;
        derivPos[k + 4] = yb;
        derivPos[k + 5] = 0.008;
        dv += 2;
        if (!labelPlaced && i > DERIV_SEGS * 0.72) {
          lblDeriv.sprite.scale.set(lblScale * 1.4, lblScale * 0.65, 1);
          lblDeriv.sprite.position.set(
            xb * xVisualScale,
            yb + markerR * 2.6,
            0.04
          );
          lblDeriv.setText('f′(x)', derivHex);
          labelPlaced = true;
        }
      }
      derivGeo.attributes.position.needsUpdate = true;
      derivGeo.setDrawRange(0, dv);
      if (!labelPlaced) lblDeriv.sprite.visible = false;

      // Tangent line spanning ±22% of domain width around x0
      const halfTanX = spanX * 0.22;
      const txA = x0 - halfTanX;
      const txB = x0 + halfTanX;
      const tyA = y0 + safeSlope * (txA - x0);
      const tyB = y0 + safeSlope * (txB - x0);
      tangentPos[0] = txA * xVisualScale;
      tangentPos[1] = tyA;
      tangentPos[2] = 0.015;
      tangentPos[3] = txB * xVisualScale;
      tangentPos[4] = tyB;
      tangentPos[5] = 0.015;
      tangentGeo.attributes.position.needsUpdate = true;

      // Slope triangle at x0
      const dxTri = spanX * 0.085;
      const dyTri = safeSlope * dxTri;
      const wx0 = x0 * xVisualScale;
      const wx1 = (x0 + dxTri) * xVisualScale;
      triPos[0] = wx0; triPos[1] = y0; triPos[2] = 0.012;
      triPos[3] = wx1; triPos[4] = y0; triPos[5] = 0.012;
      triPos[6] = wx1; triPos[7] = y0; triPos[8] = 0.012;
      triPos[9] = wx1; triPos[10] = y0 + dyTri; triPos[11] = 0.012;
      triGeo.attributes.position.needsUpdate = true;

      tanDot.position.set(wx0, y0, 0.03);
      tanDot.scale.setScalar(markerR * 0.92);
      tanRing.position.set(wx0, y0, 0.025);
      tanRing.scale.setScalar(markerR * 1.05);

      lblTan.sprite.scale.set(lblScale * 2.7, lblScale * 0.85, 1);
      lblTan.sprite.position.set(
        wx0,
        y0 + (safeSlope >= 0 ? -markerR * 3.8 : markerR * 3.8),
        0.05
      );
      lblTan.setText(
        regular ? `x₀=${formatCompactNumber(x0)} · f′≈${formatCompactNumber(safeSlope)}` : 'Steigung unklar',
        '#ffe082'
      );

      lastTangentAnchor = [wx0, y0, 0];
      out.tangentX = x0;
      out.tangentY = y0;
      out.tangentSlope = regular ? slope : undefined;
      lastDerivative = safeSlope;
    }

    // --- 2. Integral area ∫[a, b] f(x) dx with animated stepwise fill ---
    const nowMs = typeof performance !== 'undefined' ? performance.now() : lastTimeMs;
    const dt = Math.min(0.08, Math.max(0.001, (nowMs - lastTimeMs) / 1000));
    lastTimeMs = nowMs;

    const showInt = state.showIntegral;
    areaMesh.visible = showInt;
    sliceLines.visible = showInt;
    boundLines.visible = showInt;
    dotA.visible = showInt;
    dotB.visible = showInt;
    lblInt.sprite.visible = showInt;
    lblA.sprite.visible = showInt;
    lblB.sprite.visible = showInt;
    if (!showInt) {
      scanLine.visible = false;
      scanDot.visible = false;
      wasShowingIntegral = false;
      introActive = false;
      sweepGlow = 0;
    }

    if (showInt) {
      const aClamped = Math.max(xMin, Math.min(xMax, state.integralA));
      const bClamped = Math.max(xMin, Math.min(xMax, state.integralB));
      state.integralA = aClamped;
      state.integralB = bClamped;

      // Trigger full left-to-right sweep when integral tool turns ON
      if (!wasShowingIntegral) {
        introActive = true;
        introProgress = 0;
        targetA = aClamped;
        targetB = bClamped;
        animA = aClamped;
        animB = aClamped;
        sweepGlow = 1;
      } else {
        const boundsChanged =
          Math.abs(aClamped - targetA) > 1e-4 ||
          Math.abs(bClamped - targetB) > 1e-4;
        if (boundsChanged) {
          // If the user starts dragging during intro, hand off to live trailing smoothly
          if (introActive) {
            introActive = false;
          }
          targetA = aClamped;
          targetB = bClamped;
          sweepGlow = Math.min(1, sweepGlow + 0.55);
        }

        if (introActive) {
          introProgress = Math.min(1, introProgress + dt / 0.95);
          const eased = 1 - Math.pow(1 - introProgress, 3);
          animA = aClamped;
          animB = aClamped + (bClamped - aClamped) * eased;
          sweepGlow =
            introProgress < 0.85
              ? 1
              : Math.max(0, 1 - (introProgress - 0.85) / 0.15);
          if (introProgress >= 1) {
            introActive = false;
            animB = bClamped;
          }
        } else {
          // Smooth stepwise chase when dragging boundaries
          const damp = 1 - Math.exp(-dt * 9.5);
          const da = aClamped - animA;
          const db = bClamped - animB;
          animA += da * damp;
          animB += db * damp;
          if (Math.abs(aClamped - animA) < 0.004) animA = aClamped;
          if (Math.abs(bClamped - animB) < 0.004) animB = bClamped;

          const movingDist = Math.abs(aClamped - animA) + Math.abs(bClamped - animB);
          if (movingDist > 0.008) {
            sweepGlow = Math.min(1, sweepGlow + dt * 5.0);
          } else {
            sweepGlow = Math.max(0, sweepGlow - dt * 1.65);
          }
        }
      }
      wasShowingIntegral = true;

      // Active moving frontier x-coordinate for wave highlight & scanline
      const frontIsB =
        introActive || Math.abs(bClamped - animB) >= Math.abs(aClamped - animA);
      const frontX = frontIsB ? animB : animA;

      const animLo = Math.min(animA, animB);
      const animHi = Math.max(animA, animB);
      const animSpan = animHi - animLo;
      const waveW = Math.max(0.28, animSpan * 0.24);
      const yGuard = spanY * 2.4;

      const stripFactor = (xMid: number): { h: number; glow: number } => {
        if (sweepGlow <= 0.02) return { h: 1, glow: 0 };
        const dist = Math.abs(xMid - frontX);
        if (dist >= waveW) return { h: 1, glow: 0 };
        const u = dist / waveW; // 0 at leading edge, 1 inside settled area
        const rise = 1 - Math.pow(1 - u, 2.2) * 0.72 * sweepGlow;
        const glow = Math.pow(1 - u, 1.5) * sweepGlow;
        return { h: rise, glow };
      };

      const tintStripColor = (base: THREE.Color, glow: number): THREE.Color => {
        if (glow <= 0.005) return base;
        return tmpColor.copy(base).lerp(coreColor, Math.min(0.65, glow * 0.65));
      };

      let vIdx = 0;
      const pushTri = (
        x1: number,
        y1: number,
        x2: number,
        y2: number,
        x3: number,
        y3: number,
        col: THREE.Color
      ) => {
        if (vIdx + 3 > MAX_AREA_VERTS) return;
        const o = vIdx * 3;
        areaPos[o] = x1; areaPos[o + 1] = y1; areaPos[o + 2] = -0.008;
        areaPos[o + 3] = x2; areaPos[o + 4] = y2; areaPos[o + 5] = -0.008;
        areaPos[o + 6] = x3; areaPos[o + 7] = y3; areaPos[o + 8] = -0.008;
        areaCol[o] = col.r; areaCol[o + 1] = col.g; areaCol[o + 2] = col.b;
        areaCol[o + 3] = col.r; areaCol[o + 4] = col.g; areaCol[o + 5] = col.b;
        areaCol[o + 6] = col.r; areaCol[o + 7] = col.g; areaCol[o + 8] = col.b;
        vIdx += 3;
      };

      const pushQuad = (
        xa: number,
        ya: number,
        xb: number,
        yb: number,
        col: THREE.Color
      ) => {
        pushTri(xa, 0, xb, 0, xb, yb, col);
        pushTri(xa, 0, xb, yb, xa, ya, col);
      };

      if (animSpan > 1e-5) {
        const dx = animSpan / AREA_STEPS;
        for (let i = 0; i < AREA_STEPS; i++) {
          const x1 = animLo + i * dx;
          const x2 = x1 + dx;
          const y1Raw = safeEval(fn, x1);
          const y2Raw = safeEval(fn, x2);
          if (
            !Number.isFinite(y1Raw) ||
            !Number.isFinite(y2Raw) ||
            Math.abs(y1Raw) > yGuard ||
            Math.abs(y2Raw) > yGuard
          ) {
            continue;
          }
          const { h, glow } = stripFactor((x1 + x2) * 0.5);
          const y1 = y1Raw * h;
          const y2 = y2Raw * h;
          const wx1 = x1 * xVisualScale;
          const wx2 = x2 * xVisualScale;
          if ((y1 >= 0 && y2 >= 0) || (y1 <= 0 && y2 <= 0)) {
            const base = y1Raw + y2Raw >= 0 ? posColor : NEG_COLOR;
            pushQuad(wx1, y1, wx2, y2, tintStripColor(base, glow));
          } else {
            // Exact linear zero crossing split
            const tZero = Math.abs(y1) / (Math.abs(y1) + Math.abs(y2));
            const wxZ = wx1 + (wx2 - wx1) * tZero;
            const c1 = tintStripColor(y1Raw >= 0 ? posColor : NEG_COLOR, glow);
            const c2 = tintStripColor(y2Raw >= 0 ? posColor : NEG_COLOR, glow);
            pushTri(wx1, 0, wxZ, 0, wx1, y1, c1);
            pushTri(wxZ, 0, wx2, 0, wx2, y2, c2);
          }
        }
      }
      areaMat.opacity = 0.34 + 0.08 * sweepGlow;
      areaGeo.attributes.position.needsUpdate = true;
      areaGeo.attributes.color.needsUpdate = true;
      areaGeo.setDrawRange(0, vIdx);

      // Fixed world-grid vertical Riemann slice lines inside animated region
      let sVerts = 0;
      if (animSpan > 1e-4) {
        const step = niceSliceStep(spanX / 26);
        const firstSlice = Math.ceil(animLo / step) * step;
        for (let sx = firstSlice; sx <= animHi && sVerts + 2 <= MAX_SLICES * 2; sx += step) {
          const syRaw = safeEval(fn, sx);
          if (!Number.isFinite(syRaw) || Math.abs(syRaw) > yGuard) continue;
          const { h } = stripFactor(sx);
          const wx = sx * xVisualScale;
          const o = sVerts * 3;
          slicePos[o] = wx;
          slicePos[o + 1] = 0;
          slicePos[o + 2] = -0.002;
          slicePos[o + 3] = wx;
          slicePos[o + 4] = syRaw * h;
          slicePos[o + 5] = -0.002;
          sVerts += 2;
        }
      }
      sliceMat.opacity = 0.14 + 0.38 * sweepGlow;
      sliceGeo.attributes.position.needsUpdate = true;
      sliceGeo.setDrawRange(0, sVerts);

      // Leading glowing scanline frontier
      const showScan = sweepGlow > 0.02 && animSpan > 1e-4;
      scanLine.visible = showScan;
      scanDot.visible = showScan;
      if (showScan) {
        const yFrontRaw = safeEval(fn, frontX);
        const yFront = Number.isFinite(yFrontRaw) && Math.abs(yFrontRaw) <= yGuard ? yFrontRaw : 0;
        const wFront = frontX * xVisualScale;
        scanPos[0] = wFront;
        scanPos[1] = 0;
        scanPos[2] = 0.022;
        scanPos[3] = wFront;
        scanPos[4] = yFront;
        scanPos[5] = 0.022;
        scanGeo.attributes.position.needsUpdate = true;
        scanMat.opacity = sweepGlow * 0.9;
        scanDot.position.set(wFront, yFront, 0.032);
        scanDot.scale.setScalar(markerR * (0.45 + 0.25 * sweepGlow));
        scanDotMat.opacity = sweepGlow * 0.95;
      }

      // Target boundary markers stay locked immediately to user drag position
      const yA = safeEval(fn, aClamped);
      const yB = safeEval(fn, bClamped);
      const wA = aClamped * xVisualScale;
      const wB = bClamped * xVisualScale;
      boundPos[0] = wA; boundPos[1] = 0; boundPos[2] = 0.015;
      boundPos[3] = wA; boundPos[4] = Number.isFinite(yA) ? yA : 0; boundPos[5] = 0.015;
      boundPos[6] = wB; boundPos[7] = 0; boundPos[8] = 0.015;
      boundPos[9] = wB; boundPos[10] = Number.isFinite(yB) ? yB : 0; boundPos[11] = 0.015;
      boundGeo.attributes.position.needsUpdate = true;

      dotA.position.set(wA, 0, 0.03);
      dotA.scale.setScalar(markerR * 0.85);
      dotB.position.set(wB, 0, 0.03);
      dotB.scale.setScalar(markerR * 0.85);

      const valTarget = simpsonIntegral(fn, aClamped, bClamped, yGuard);
      const valDisplay =
        sweepGlow > 0.02 ? simpsonIntegral(fn, animA, animB, yGuard) : valTarget;
      const lo = Math.min(aClamped, bClamped);
      const hi = Math.max(aClamped, bClamped);
      const midX = (animSpan > 0.2 ? (animLo + animHi) * 0.5 : (lo + hi) * 0.5) * xVisualScale;
      const midY = safeEval(fn, (animLo + animHi) * 0.5);
      const lblY =
        Number.isFinite(midY) && Math.abs(midY) > markerR * 4
          ? midY * 0.45
          : markerR * 3.8;

      lblInt.sprite.scale.set(lblScale * 2.5, lblScale * 0.85, 1);
      lblInt.sprite.position.set(midX, lblY, 0.05);
      lblInt.setText(Number.isFinite(valDisplay) ? `∫ ≈ ${formatCompactNumber(valDisplay)}` : 'Intervall prüfen', palette.core);

      lblA.sprite.scale.set(lblScale * 1.4, lblScale * 0.65, 1);
      lblA.sprite.position.set(wA, -markerR * 2.9, 0.04);
      lblA.setText(`a=${formatCompactNumber(aClamped)}`, palette.core);

      lblB.sprite.scale.set(lblScale * 1.4, lblScale * 0.65, 1);
      lblB.sprite.position.set(wB, -markerR * 2.9, 0.04);
      lblB.setText(`b=${formatCompactNumber(bClamped)}`, palette.core);

      lastAnchorA = [wA, 0, 0];
      lastAnchorB = [wB, 0, 0];
      out.integralA = aClamped;
      out.integralB = bClamped;
      out.integralValue = valTarget;
    }

    return out;
  };

  return {
    group,
    // Same order as analysisHints. World x can differ from mathematical x on growth charts.
    hintAnchors(): Array<[number,number,number]> | undefined {
      if (!state.showTangent && !state.showIntegral) return;
      const points: Array<[number,number,number]> = [];
      if (state.showTangent) points.push(lastTangentAnchor, [lastTangentAnchor[0],lastDerivative,0]);
      if (state.showIntegral) points.push([(lastAnchorA[0]+lastAnchorB[0])/2,0,0]);
      return points;
    },
    getState: () => ({ ...state }),
    setState: (next) => {
      Object.assign(state, next);
    },
    sync,
    getDragHandles: () => {
      const handles: DragHandleSpec[] = [];
      if (state.showTangent) {
        handles.push({
          id: 'analysis_tangent',
          label: 'Tangentenpunkt x₀ ziehen',
          position: lastTangentAnchor,
          hitRadiusPx: 28,
          plane: 'xy',
        });
      }
      if (state.showIntegral) {
        handles.push(
          {
            id: 'analysis_intA',
            label: 'Untergrenze a ziehen',
            position: lastAnchorA,
            hitRadiusPx: 26,
            plane: 'xy',
          },
          {
            id: 'analysis_intB',
            label: 'Obergrenze b ziehen',
            position: lastAnchorB,
            hitRadiusPx: 26,
            plane: 'xy',
          }
        );
      }
      return handles;
    },
    onDragHandle: (handleId, localPoint) => {
      const mathX = Math.max(
        lastXMin,
        Math.min(lastXMax, localPoint.x / Math.max(1e-4, lastXVisualScale))
      );
      const snapped = Math.round(mathX * 20) / 20;
      if (handleId === 'analysis_tangent') {
        state.tangentX = snapped;
        const slope = numericDerivative(lastFn, snapped);
        return {
          readout: `x₀ = ${formatCompactNumber(snapped)} · f′ = ${formatCompactNumber(slope)}`,
        };
      }
      if (handleId === 'analysis_intA') {
        state.integralA = snapped;
        const v = simpsonIntegral(lastFn, snapped, state.integralB, 1e6);
        return {
          readout: `a = ${formatCompactNumber(snapped)} · ∫ = ${formatCompactNumber(v)}`,
        };
      }
      if (handleId === 'analysis_intB') {
        state.integralB = snapped;
        const v = simpsonIntegral(lastFn, state.integralA, snapped, 1e6);
        return {
          readout: `b = ${formatCompactNumber(snapped)} · ∫ = ${formatCompactNumber(v)}`,
        };
      }
      return null;
    },
    dispose: () => {
      derivGeo.dispose();
      derivMat.dispose();
      tangentGeo.dispose();
      tangentMat.dispose();
      triGeo.dispose();
      triMat.dispose();
      dotGeo.dispose();
      ringGeo.dispose();
      tanDotMat.dispose();
      tanRingMat.dispose();
      areaGeo.dispose();
      areaMat.dispose();
      sliceGeo.dispose();
      sliceMat.dispose();
      scanGeo.dispose();
      scanMat.dispose();
      scanDotMat.dispose();
      boundGeo.dispose();
      boundMat.dispose();
      boundDotMat.dispose();
      lblTan.dispose();
      lblDeriv.dispose();
      lblInt.dispose();
      lblA.dispose();
      lblB.dispose();
    },
  };
}
