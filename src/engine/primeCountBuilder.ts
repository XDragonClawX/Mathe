import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import { ROLE_IN_COLOR, ROLE_OUT_COLOR } from '../patterns/formulaRoles';
import {
  ActivePatternObject,
  disposeObjectTree,
  DragUpdateResult,
} from './builderShared';
import {
  buildTwinFlags,
  formatTwinSummary,
  listTwinPairs,
  primeFactorHex,
  readPrimeFilter,
} from '../patterns/primeFilter';
import {
  BOUND_FROM,
  countError,
  errorMode,
  farZoom,
  formatInt,
  offsetLi,
  primePi,
  riemannBound,
  viewLimit,
} from '../patterns/primeCounting';
import { buildPrimePickItem } from './pickInspector';

const MAX_N = 180;
const SPAN_X = 9.8;
/** Näherung x/ln(x): weder die Farbe der Eingabe noch die der Ausgabe */
const X_LN_COLOR = '#c9b0ff';
const FRONT_Z = 1.05;
const BACK_Z = -0.8;
const MAX_STAIR_H = 4.15;
/** Stützstellen der Kurven im Weitblick; mehr Stufen kann der Bildschirm nicht trennen. */
const FAR_SAMPLES = 1600;
/** Die Wand darunter bleibt grob, sonst überstrahlt sie im Drahtgitter-Stil. */
const WALL_PARTS = 48;
/** Bis zu diesem Weitblick schrumpfen die Teiler-Säulen, danach sind sie weg. */
const PILLAR_FADE = 0.4;

function factorColor(p: number): THREE.Color {
  return new THREE.Color(primeFactorHex(p));
}

function makeBannerSprite(width = 640, height = 112, sx = 5.6, sy = 0.98) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 16;
  sprite.scale.set(sx, sy, 1);

  let lastKey = '';
  const setLines = (line1: string, c1: string, line2?: string, c2 = '#d7e2f2') => {
    const key = `${line1}|${c1}|${line2 ?? ''}|${c2}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (line2) {
      ctx.font = '600 26px "IBM Plex Mono", ui-monospace, monospace';
      ctx.lineWidth = 7;
      ctx.strokeStyle = 'rgba(7, 9, 14, 0.94)';
      ctx.strokeText(line1, width * 0.5, height * 0.34);
      ctx.fillStyle = c1;
      ctx.fillText(line1, width * 0.5, height * 0.34);

      ctx.font = '500 21px "IBM Plex Mono", ui-monospace, monospace';
      ctx.lineWidth = 6;
      ctx.strokeText(line2, width * 0.5, height * 0.72);
      ctx.fillStyle = c2;
      ctx.fillText(line2, width * 0.5, height * 0.72);
    } else {
      ctx.font = '600 32px "IBM Plex Mono", ui-monospace, monospace';
      ctx.lineWidth = 8;
      ctx.strokeStyle = 'rgba(7, 9, 14, 0.92)';
      ctx.strokeText(line1, width * 0.5, height * 0.5);
      ctx.fillStyle = c1;
      ctx.fillText(line1, width * 0.5, height * 0.5);
    }
    tex.needsUpdate = true;
  };

  return {
    sprite,
    setLines,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

interface NumberData {
  spf: Uint16Array;
  divCount: Uint16Array;
  pi: Uint16Array;
  li: Float32Array;
  xLn: Float32Array;
  maxDiv: number;
}

function buildNumberData(n: number): NumberData {
  const spf = new Uint16Array(n + 1);
  const divCount = new Uint16Array(n + 1);
  const pi = new Uint16Array(n + 1);
  const li = new Float32Array(n + 1);
  const xLn = new Float32Array(n + 1);
  spf[0] = 1;
  spf[1] = 1;
  divCount[1] = 1;
  let maxDiv = 2;

  for (let i = 2; i <= n; i++) {
    if (spf[i] === 0) {
      spf[i] = 0; // prime
      for (let m = i * i; m <= n; m += i) {
        if (spf[m] === 0) spf[m] = i;
      }
    }
    let cnt = 0;
    const lim = Math.floor(Math.sqrt(i));
    for (let d = 1; d <= lim; d++) {
      if (i % d === 0) {
        cnt += d * d === i ? 1 : 2;
      }
    }
    divCount[i] = cnt;
    if (cnt > maxDiv) maxDiv = cnt;
    pi[i] = pi[i - 1] + (spf[i] === 0 ? 1 : 0);
  }

  // Numerical logarithmic integral Li(x) = ∫_2^x dt / ln(t) via midpoint rule
  const sub = 8;
  let acc = 0;
  for (let i = 2; i <= n; i++) {
    if (i > 2) {
      const dx = 1 / sub;
      for (let s = 0; s < sub; s++) {
        const t = i - 1 + (s + 0.5) * dx;
        acc += dx / Math.log(t);
      }
    }
    li[i] = acc;
    xLn[i] = i / Math.log(i);
  }

  return { spf, divCount, pi, li, xLn, maxDiv };
}

function listDivisors(n: number): number[] {
  const out: number[] = [];
  const lim = Math.floor(Math.sqrt(n));
  for (let d = 1; d <= lim; d++) {
    if (n % d === 0) {
      out.push(d);
      if (d * d !== n) out.push(n / d);
    }
  }
  return out.sort((a, b) => a - b);
}

export function buildPrimeCount(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Sleek museum base deck
  const deckGeo = new THREE.BoxGeometry(SPAN_X + 0.85, 0.08, 3.1);
  const deckMat = new THREE.MeshStandardMaterial({
    color: '#0c111b',
    roughness: 0.72,
    metalness: 0.28,
    transparent: true,
    opacity: 0.78,
  });
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, -0.06, 0.15);
  group.add(deck);

  // Subtle horizontal rail guides at front and back rows
  const railMat = new THREE.LineBasicMaterial({
    color: '#46546e',
    transparent: true,
    opacity: 0.45,
  });
  const railGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-SPAN_X * 0.5, 0.005, FRONT_Z),
    new THREE.Vector3(SPAN_X * 0.5, 0.005, FRONT_Z),
    new THREE.Vector3(-SPAN_X * 0.5, 0.005, BACK_Z),
    new THREE.Vector3(SPAN_X * 0.5, 0.005, BACK_Z),
  ]);
  group.add(new THREE.LineSegments(railGeo, railMat));

  // Front Row: 3D Divisor Pillars d(n)
  const pillarGeo = new THREE.BoxGeometry(1, 1, 1);
  pillarGeo.translate(0, 0.5, 0);
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.35,
    emissive: new THREE.Color('#090d17'),
    emissiveIntensity: 0.4,
  });
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, MAX_N);
  pillars.frustumCulled = false;
  group.add(pillars);

  // Luminous crystal diamond beacons hovering above prime pillars
  const capGeo = new THREE.OctahedronGeometry(0.085, 0);
  const capMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const primeCaps = new THREE.InstancedMesh(capGeo, capMat, MAX_N);
  primeCaps.frustumCulled = false;
  primeCaps.renderOrder = 5;
  group.add(primeCaps);

  // Back Row: Translucent curtain ribbon under π(x)
  const MAX_RIBBON_VERTS = MAX_N * 6;
  const ribbonPos = new Float32Array(MAX_RIBBON_VERTS * 3);
  const ribbonCol = new Float32Array(MAX_RIBBON_VERTS * 3);
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonPos, 3));
  ribbonGeo.setAttribute('color', new THREE.BufferAttribute(ribbonCol, 3));
  ribbonGeo.setDrawRange(0, 0);
  const ribbonMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.frustumCulled = false;
  ribbonMesh.renderOrder = 1;
  group.add(ribbonMesh);

  // Crisp glowing staircase line π(x)
  const stairPos = new Float32Array(FAR_SAMPLES * 2 * 3);
  const stairGeo = new THREE.BufferGeometry();
  stairGeo.setAttribute('position', new THREE.BufferAttribute(stairPos, 3));
  stairGeo.setDrawRange(0, 0);
  const stairMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
  });
  const stairLine = new THREE.Line(stairGeo, stairMat);
  stairLine.frustumCulled = false;
  stairLine.renderOrder = 6;
  group.add(stairLine);

  // Smooth curve: x / ln(x)
  const xLnPos = new Float32Array(FAR_SAMPLES * 3);
  const xLnGeo = new THREE.BufferGeometry();
  xLnGeo.setAttribute('position', new THREE.BufferAttribute(xLnPos, 3));
  xLnGeo.setDrawRange(0, 0);
  const xLnMat = new THREE.LineBasicMaterial({
    color: X_LN_COLOR,
    transparent: true,
    opacity: 0.94,
    toneMapped: false,
  });
  const xLnLine = new THREE.Line(xLnGeo, xLnMat);
  xLnLine.frustumCulled = false;
  xLnLine.renderOrder = 7;
  group.add(xLnLine);

  // Smooth curve: Li(x)
  const liPos = new Float32Array(FAR_SAMPLES * 3);
  const liGeo = new THREE.BufferGeometry();
  liGeo.setAttribute('position', new THREE.BufferAttribute(liPos, 3));
  liGeo.setDrawRange(0, 0);
  const liMat = new THREE.LineBasicMaterial({
    color: '#67e8f9',
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
  });
  const liLine = new THREE.Line(liGeo, liMat);
  liLine.frustumCulled = false;
  liLine.renderOrder = 7;
  group.add(liLine);

  // Golden twin-prime bridges linking (p, p+2)
  const MAX_TWIN_VERTS = 900;
  const twinPos = new Float32Array(MAX_TWIN_VERTS * 3);
  const twinGeo = new THREE.BufferGeometry();
  twinGeo.setAttribute('position', new THREE.BufferAttribute(twinPos, 3));
  twinGeo.setDrawRange(0, 0);
  const twinMat = new THREE.LineBasicMaterial({
    color: '#ffd166',
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    toneMapped: false,
  });
  const twinLines = new THREE.LineSegments(twinGeo, twinMat);
  twinLines.frustumCulled = false;
  twinLines.renderOrder = 5;
  group.add(twinLines);

  // Divisor arcs curving from selected probe n to every exact divisor d | n
  const MAX_DIV_VERTS = 1200;
  const divPos = new Float32Array(MAX_DIV_VERTS * 3);
  const divGeo = new THREE.BufferGeometry();
  divGeo.setAttribute('position', new THREE.BufferAttribute(divPos, 3));
  divGeo.setDrawRange(0, 0);
  const divMat = new THREE.LineBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const divLines = new THREE.LineSegments(divGeo, divMat);
  divLines.frustumCulled = false;
  divLines.renderOrder = 8;
  group.add(divLines);

  // Movable probe cursor connecting front pillar n to back staircase (n, π(n))
  const cursorGeo = new THREE.BufferGeometry();
  const cursorPos = new Float32Array(6 * 3);
  cursorGeo.setAttribute('position', new THREE.BufferAttribute(cursorPos, 3));
  // Am Boden die Zahl n (Eingabe), an der Treppe die Höhe π(n) (Ausgabe)
  const cursorColors = new THREE.BufferAttribute(new Float32Array(6 * 3), 3);
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Color(i === 2 || i === 3 ? ROLE_OUT_COLOR : ROLE_IN_COLOR);
    cursorColors.setXYZ(i, c.r, c.g, c.b);
  }
  cursorGeo.setAttribute('color', cursorColors);
  const cursorMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.88,
    toneMapped: false,
  });
  const cursorLine = new THREE.LineSegments(cursorGeo, cursorMat);
  cursorLine.frustumCulled = false;
  cursorLine.renderOrder = 9;
  group.add(cursorLine);

  const probeRingGeo = new THREE.RingGeometry(0.11, 0.165, 28);
  const probeRingMat = new THREE.MeshBasicMaterial({
    color: ROLE_IN_COLOR,
    transparent: true,
    opacity: 0.95,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const probeRing = new THREE.Mesh(probeRingGeo, probeRingMat);
  probeRing.renderOrder = 10;
  group.add(probeRing);

  // Curve legend labels on right edge
  const lblPi = makeBannerSprite(220, 64, 1.35, 0.39);
  const lblXLn = makeBannerSprite(240, 64, 1.5, 0.39);
  const lblLi = makeBannerSprite(220, 64, 1.35, 0.39);
  const probeBanner = makeBannerSprite(760, 114, 6.2, 0.93);
  group.add(lblPi.sprite, lblXLn.sprite, lblLi.sprite, probeBanner.sprite);

  // State
  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let lastLimit = -1;
  let data = buildNumberData(100);
  let scanPhase = 12;
  let isDragging = false;
  let lastProbeAnchor: [number, number, number] = [0, 0.8, FRONT_Z];

  const resolvePrimePick = (instanceId: number | undefined, worldPt: THREE.Vector3) => {
    if (instanceId === undefined) return null;
    const n = instanceId + 1;
    if (n < 1 || n > lastLimit || !pillars.visible) return null;
    return buildPrimePickItem('primeCount', n, [worldPt.x, worldPt.y, worldPt.z], {
      limit: lastLimit,
    });
  };
  pillars.userData.resolvePick = resolvePrimePick;
  primeCaps.userData.resolvePick = resolvePrimePick;

  const dummy = new THREE.Object3D();
  const capDummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const botColor = new THREE.Color();
  const topColor = new THREE.Color();
  const coreCol = new THREE.Color();
  const midCol = new THREE.Color();
  const accentCol = new THREE.Color();
  const oneCol = new THREE.Color('#283142');
  const darkCol = new THREE.Color('#131926');
  const white = new THREE.Color('#ffffff');
  const gold = new THREE.Color('#ffd166');

  function xFor(n: number, limit: number): number {
    return -SPAN_X * 0.5 + ((n - 1) / Math.max(1, limit - 1)) * SPAN_X;
  }

  /** Treppe und Näherungen bis N. Ändert sich nur mit N, daher einmal je Wert gebaut. */
  let farKey = '';
  let errorScale = 1;
  let errorZero = 0;

  /** Fehler Li(x) − π(x) als Sägezahnlinie, dazu Nulllinie und auf Wunsch die Grenze. */
  function buildErrorCurve(view: number, withBound: boolean): void {
    const key = `error|${view}|${withBound}`;
    if (key === farKey) return;
    farKey = key;
    const count = Math.min(view - 1, FAR_SAMPLES);
    const at = (i: number) => Math.round(2 + (i * (view - 2)) / (count - 1));
    const boundShown = withBound && view >= BOUND_FROM;
    let low = 0;
    let high = boundShown ? riemannBound(view) : 1;
    for (let i = 0; i < count; i++) {
      const e = countError(at(i));
      low = Math.min(low, e);
      high = Math.max(high, e + 1);
    }
    errorScale = MAX_STAIR_H / (high - low);
    errorZero = -low * errorScale;
    let sv = 0;
    let bv = 0;
    for (let i = 0; i < count; i++) {
      const n = at(i);
      const x = xFor(n, view);
      const after = countError(n);
      // Jede Primzahl lässt den Fehler um genau 1 fallen
      const before = offsetLi(n) - primePi(n - 1);
      if (before !== after) stairPos.set([x, errorZero + before * errorScale, BACK_Z], sv++ * 3);
      stairPos.set([x, errorZero + after * errorScale, BACK_Z], sv++ * 3);
      if (boundShown && n >= BOUND_FROM) {
        liPos.set([x, errorZero + riemannBound(n) * errorScale, BACK_Z + 0.1], bv++ * 3);
      }
    }
    xLnPos.set([xFor(1, view), errorZero, BACK_Z + 0.05, xFor(view, view), errorZero, BACK_Z + 0.05], 0);
    for (const [geo, used] of [[stairGeo, sv], [xLnGeo, 2], [liGeo, bv]] as const) {
      geo.attributes.position.needsUpdate = true;
      geo.setDrawRange(0, used);
    }
    ribbonGeo.setDrawRange(0, 0);
  }

  function buildFarCurves(view: number, curvesMode: number): void {
    const key = `${view}|${curvesMode}|${curPalette.id}`;
    if (key === farKey) return;
    farKey = key;
    const count = Math.min(view, FAR_SAMPLES);
    const at = (i: number) => Math.round(1 + (i * (view - 1)) / (count - 1));
    const scale = farScale(view);
    let sv = 0;
    let rv = 0;
    let cv = 0;
    let prevX = xFor(1, view);
    let prevY = 0;
    const stair = (x: number, y: number) => {
      stairPos.set([x, y, BACK_Z], sv++ * 3);
    };
    const wall = (x: number, y: number, c: THREE.Color) => {
      ribbonPos.set([x, y, BACK_Z - 0.02], rv * 3);
      ribbonCol.set([c.r, c.g, c.b], rv++ * 3);
    };
    stair(prevX, 0);
    for (let i = 1; i < count; i++) {
      const n = at(i);
      const x = xFor(n, view);
      const y = primePi(n) * scale;
      stair(x, prevY);
      if (y !== prevY) stair(x, y);
      xLnPos.set([x, (n / Math.log(n)) * scale, BACK_Z + 0.05], cv * 3);
      liPos.set([x, offsetLi(n) * scale, BACK_Z + 0.1], cv * 3);
      cv++;
      prevY = y;
    }
    prevX = xFor(1, view);
    prevY = 0;
    for (let i = 1; i <= WALL_PARTS; i++) {
      const n = Math.round(1 + (i * (view - 1)) / WALL_PARTS);
      const x = xFor(n, view);
      const y = primePi(n) * scale;
      wall(prevX, 0, botColor); wall(x, 0, botColor); wall(x, y, topColor);
      wall(prevX, 0, botColor); wall(x, y, topColor); wall(prevX, prevY, topColor);
      prevX = x;
      prevY = y;
    }
    for (const [geo, used] of [[stairGeo, sv], [ribbonGeo, rv], [xLnGeo, cv], [liGeo, cv]] as const) {
      geo.attributes.position.needsUpdate = true;
      geo.setDrawRange(0, used);
    }
    ribbonGeo.attributes.color.needsUpdate = true;
  }

  function farScale(view: number): number {
    return MAX_STAIR_H / Math.max(primePi(view), offsetLi(view), view / Math.log(view), 1);
  }

  function syncFrame(dt: number, playing: boolean) {
    const limit = Math.max(40, Math.min(MAX_N, Math.round(curValues.limit ?? 100)));
    if (limit !== lastLimit) {
      lastLimit = limit;
      data = buildNumberData(limit);
      scanPhase = Math.min(scanPhase, limit);
    }

    const far = farZoom(curValues);
    const isFar = far > 0;
    const error = errorMode(curValues);
    const boundShown = error === 2 && viewLimit(curValues) >= BOUND_FROM;
    const view = isFar ? viewLimit(curValues) : limit;
    const nearFade = Math.max(0, 1 - far / PILLAR_FADE);
    const nearVisible = nearFade > 0;
    pillars.visible = nearVisible;
    primeCaps.visible = nearVisible;
    cursorLine.visible = nearVisible;
    probeRing.visible = nearVisible;

    const curvesMode = Math.round(curValues.curves ?? 2);
    const showTwins = (curValues.twins ?? 1) >= 0.5;
    const speed = Math.max(0, curValues.speed ?? 0.55);
    const userProbe = Math.round(curValues.probe ?? 0);
    const { mode: filterMode, factor: filterFactor } = readPrimeFilter(curValues);
    const twinFlags = filterMode === 2 ? buildTwinFlags(limit) : null;
    const filterCol = factorColor(filterFactor);
    const drawTwinBridges = nearVisible && (showTwins || filterMode === 2);

    coreCol.set(curPalette.core);
    midCol.set(curPalette.mid);
    accentCol.set(curPalette.accentHex);

    if (userProbe >= 1) {
      scanPhase = Math.min(limit, userProbe);
    } else if (playing && speed > 0 && !isDragging) {
      scanPhase += dt * speed * 6.5;
      if (scanPhase > limit) scanPhase = 2;
    }
    const probeN = Math.max(2, Math.min(limit, Math.round(scanPhase)));
    const divisors = listDivisors(probeN);
    const divSet = new Set(divisors);
    const isProbePrime = data.spf[probeN] === 0;

    // Height scale for back curves
    const maxYVal = Math.max(data.pi[limit], data.li[limit], data.xLn[limit], 1);
    const yScale = isFar ? farScale(view) : MAX_STAIR_H / maxYVal;

    // 1. Update Front Row Divisor Pillars & Prime Beacons
    const colW = (SPAN_X / view) * 0.72;
    const pulse = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * 4.5);

    let probePillarTop = 0.6;
    const pillarTops = new Float32Array(limit + 1);

    for (let n = 1; n <= MAX_N; n++) {
      const idx = n - 1;
      if (n > limit) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        pillars.setMatrixAt(idx, dummy.matrix);
        primeCaps.setMatrixAt(idx, dummy.matrix);
        continue;
      }

      const wx = xFor(n, view);
      const isP = n >= 2 && data.spf[n] === 0;
      const dCount = data.divCount[n];
      const matchesFactor = filterMode === 1 && n % filterFactor === 0;
      const matchesTwin = filterMode === 2 && twinFlags?.[n] === 1;
      const isDimmed =
        (filterMode === 1 && !matchesFactor) ||
        (filterMode === 2 && !matchesTwin);

      // Visually crisp height encoding: primes shine cleanly, composites scale by divisor count
      let h = isP
        ? 0.92
        : n === 1
          ? 0.16
          : 0.24 + (dCount / Math.max(6, data.maxDiv)) * 1.48;

      if (matchesFactor) {
        h = n === filterFactor ? Math.max(h, 1.35) : Math.max(h, 0.72);
      } else if (matchesTwin) {
        h = 1.24 + 0.04 * pulse;
      } else if (isDimmed) {
        h = Math.max(0.08, h * 0.36);
      }

      if (n === probeN && !isDimmed) {
        h += 0.22 + 0.05 * pulse;
        probePillarTop = h;
      } else if (n === probeN) {
        probePillarTop = h;
      }
      h *= nearFade || 1;
      if (n === probeN) probePillarTop = h;
      pillarTops[n] = h;

      if (matchesFactor) {
        tmpColor.copy(n === filterFactor ? white : filterCol);
        if (n === filterFactor) tmpColor.lerp(filterCol, 0.35);
      } else if (matchesTwin) {
        tmpColor.copy(gold).lerp(white, 0.18 + 0.12 * pulse);
      } else if (isDimmed) {
        tmpColor.copy(darkCol).multiplyScalar(0.65);
      } else if (n === 1) {
        tmpColor.copy(oneCol);
      } else if (n === probeN) {
        tmpColor.copy(white);
      } else if (showTwins && divSet.has(n)) {
        tmpColor.copy(gold).lerp(white, 0.28);
      } else if (isP) {
        tmpColor.copy(midCol).lerp(coreCol, 0.6);
      } else {
        tmpColor.copy(darkCol).lerp(factorColor(data.spf[n]), 0.62);
      }

      const w = isDimmed
        ? colW * 0.68
        : isP
          ? colW * 0.92
          : n === probeN
            ? colW * 1.15
            : colW;
      dummy.position.set(wx, 0, FRONT_Z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(w, h, isP ? w * 0.95 : w * 1.05);
      dummy.updateMatrix();
      pillars.setMatrixAt(idx, dummy.matrix);
      pillars.setColorAt(idx, tmpColor);

      const showBeacon =
        filterMode === 0
          ? isP
          : filterMode === 1
            ? n === filterFactor
            : matchesTwin;
      if (showBeacon) {
        capDummy.position.set(wx, h + 0.15, FRONT_Z);
        capDummy.rotation.set(0, (performance.now() / 1000) * 1.2 + n * 0.2, 0);
        const capScale = Math.max(0.5, Math.min(1.05, colW * 14)) * (nearFade || 1);
        capDummy.scale.setScalar(
          n === probeN || n === filterFactor || matchesTwin
            ? capScale * 1.28
            : capScale
        );
        capDummy.updateMatrix();
        primeCaps.setMatrixAt(idx, capDummy.matrix);
        primeCaps.setColorAt(
          idx,
          filterMode === 1
            ? filterCol
            : filterMode === 2
              ? gold
              : n === probeN
                ? white
                : accentCol
        );
      } else {
        capDummy.scale.set(0, 0, 0);
        capDummy.updateMatrix();
        primeCaps.setMatrixAt(idx, capDummy.matrix);
      }
    }
    pillars.instanceMatrix.needsUpdate = true;
    if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;
    primeCaps.instanceMatrix.needsUpdate = true;
    if (primeCaps.instanceColor) primeCaps.instanceColor.needsUpdate = true;

    // 2. Back Row: π(x) Staircase & Translucent Curtain
    stairMat.color.copy(coreCol);
    botColor.set(curPalette.outer).multiplyScalar(0.55);
    topColor.copy(accentCol);

    xLnMat.color.set(error ? '#8b98ad' : X_LN_COLOR);
    liMat.color.set(error ? '#ff9f7a' : '#67e8f9');
    if (error) {
      buildErrorCurve(view, error === 2);
    } else if (isFar) {
      buildFarCurves(view, curvesMode);
    } else {
    farKey = '';
    let sIdx = 0;
    let rIdx = 0;
    let prevY = 0;
    for (let n = 1; n <= limit; n++) {
      const wx = xFor(n, view);
      const wxPrev = n === 1 ? wx : xFor(n - 1, view);
      const curY = data.pi[n] * yScale;

      if (n > 1) {
        // Horizontal step segment
        stairPos[sIdx * 3] = wxPrev;
        stairPos[sIdx * 3 + 1] = prevY;
        stairPos[sIdx * 3 + 2] = BACK_Z;
        sIdx++;

        // Vertical jump on prime
        if (Math.abs(curY - prevY) > 1e-4) {
          stairPos[sIdx * 3] = wx;
          stairPos[sIdx * 3 + 1] = prevY;
          stairPos[sIdx * 3 + 2] = BACK_Z;
          sIdx++;
        }

        // Translucent wall quad under step
        if (rIdx + 6 <= MAX_RIBBON_VERTS) {
          const pushV = (vx: number, vy: number, c: THREE.Color) => {
            const o = rIdx * 3;
            ribbonPos[o] = vx;
            ribbonPos[o + 1] = vy;
            ribbonPos[o + 2] = BACK_Z - 0.02;
            ribbonCol[o] = c.r;
            ribbonCol[o + 1] = c.g;
            ribbonCol[o + 2] = c.b;
            rIdx++;
          };
          pushV(wxPrev, 0, botColor);
          pushV(wx, 0, botColor);
          pushV(wx, prevY, topColor);
          pushV(wxPrev, 0, botColor);
          pushV(wx, prevY, topColor);
          pushV(wxPrev, prevY, topColor);
        }
      }
      prevY = curY;
    }
    stairPos[sIdx * 3] = xFor(limit, view);
    stairPos[sIdx * 3 + 1] = prevY;
    stairPos[sIdx * 3 + 2] = BACK_Z;
    sIdx++;

    stairGeo.attributes.position.needsUpdate = true;
    stairGeo.setDrawRange(0, sIdx);
    ribbonGeo.attributes.position.needsUpdate = true;
    ribbonGeo.attributes.color.needsUpdate = true;
    ribbonGeo.setDrawRange(0, rIdx);
    }

    // 3. Approximation curves: x/ln(x) & Li(x)
    xLnLine.visible = error > 0 || curvesMode >= 1;
    lblXLn.sprite.visible = xLnLine.visible;
    liLine.visible = error > 0 ? boundShown : curvesMode >= 2;
    lblLi.sprite.visible = liLine.visible;

    if (!error && curvesMode >= 1) {
      let c = 0;
      for (let n = 2; !isFar && n <= limit; n++) {
        xLnPos[c * 3] = xFor(n, view);
        xLnPos[c * 3 + 1] = data.xLn[n] * yScale;
        xLnPos[c * 3 + 2] = BACK_Z + 0.05;
        c++;
      }
      if (!isFar) {
        xLnGeo.attributes.position.needsUpdate = true;
        xLnGeo.setDrawRange(0, c);
      }
      lblXLn.sprite.position.set(
        SPAN_X * 0.5 + 0.65,
        (isFar ? view / Math.log(view) : data.xLn[limit]) * yScale,
        BACK_Z + 0.05
      );
      lblXLn.setLines('x / ln(x)', X_LN_COLOR);
    }

    if (!error && curvesMode >= 2) {
      let c = 0;
      for (let n = 2; !isFar && n <= limit; n++) {
        liPos[c * 3] = xFor(n, view);
        liPos[c * 3 + 1] = data.li[n] * yScale;
        liPos[c * 3 + 2] = BACK_Z + 0.1;
        c++;
      }
      if (!isFar) {
        liGeo.attributes.position.needsUpdate = true;
        liGeo.setDrawRange(0, c);
      }
      lblLi.sprite.position.set(
        SPAN_X * 0.5 + 0.65,
        (isFar ? offsetLi(view) : data.li[limit]) * yScale + 0.34,
        BACK_Z + 0.1
      );
      lblLi.setLines('Li(x)', '#67e8f9');
    }

    lblPi.sprite.position.set(
      SPAN_X * 0.5 + 0.65,
      (isFar ? primePi(view) : data.pi[limit]) * yScale - (isFar ? 0 : 0.32),
      BACK_Z
    );
    lblPi.setLines(error ? 'Fehler' : 'π(x)', curPalette.core);
    if (error) {
      const edge = SPAN_X * 0.5 + 0.65;
      lblPi.sprite.position.y = errorZero + countError(view) * errorScale;
      lblXLn.sprite.position.set(edge, errorZero, BACK_Z + 0.05);
      lblXLn.setLines('0', '#b8c3d6');
      if (boundShown) {
        lblLi.sprite.position.set(edge, errorZero + riemannBound(view) * errorScale, BACK_Z + 0.1);
        lblLi.setLines('Grenze', '#ff9f7a');
      }
    }

    // 4. Twin-Prime Golden Bridges (also shown whenever twin filter is active)
    twinLines.visible = drawTwinBridges;
    twinMat.opacity = filterMode === 2 ? 0.96 : 0.78;
    if (drawTwinBridges) {
      let tv = 0;
      for (let p = 3; p + 2 <= limit; p++) {
        if (data.spf[p] === 0 && data.spf[p + 2] === 0) {
          const x1 = xFor(p, view);
          const x2 = xFor(p + 2, view);
          const y1 = pillarTops[p] + 0.16;
          const y2 = pillarTops[p + 2] + 0.16;
          const segs = 6;
          for (let s = 0; s < segs && tv + 2 <= MAX_TWIN_VERTS; s++) {
            const t1 = s / segs;
            const t2 = (s + 1) / segs;
            twinPos[tv * 3] = x1 + (x2 - x1) * t1;
            twinPos[tv * 3 + 1] = y1 + Math.sin(t1 * Math.PI) * (filterMode === 2 ? 0.62 : 0.44);
            twinPos[tv * 3 + 2] = FRONT_Z;
            tv++;
            twinPos[tv * 3] = x1 + (x2 - x1) * t2;
            twinPos[tv * 3 + 1] = y2 + Math.sin(t2 * Math.PI) * (filterMode === 2 ? 0.62 : 0.44);
            twinPos[tv * 3 + 2] = FRONT_Z;
            tv++;
          }
        }
      }
      twinGeo.attributes.position.needsUpdate = true;
      twinGeo.setDrawRange(0, tv);
    }

    // 5. Divisor Arcs from probeN to every exact divisor d | probeN (hidden when filtering)
    divLines.visible = nearVisible && showTwins && filterMode === 0;
    if (divLines.visible) {
      const px = xFor(probeN, view);
      const py = probePillarTop;
      let dv = 0;
      divMat.color.set(isProbePrime ? curPalette.core : '#ffd166');
      for (const d of divisors) {
        if (d === probeN) continue;
        const dx = xFor(d, view);
        const dy = pillarTops[d] + 0.04;
        const span = Math.abs(px - dx);
        const arcH = Math.min(2.15, 0.38 + span * 0.28);
        const segs = 10;
        for (let s = 0; s < segs && dv + 2 <= MAX_DIV_VERTS; s++) {
          const t1 = s / segs;
          const t2 = (s + 1) / segs;
          divPos[dv * 3] = px + (dx - px) * t1;
          divPos[dv * 3 + 1] = py + (dy - py) * t1 + Math.sin(t1 * Math.PI) * arcH;
          divPos[dv * 3 + 2] = FRONT_Z + 0.02;
          dv++;
          divPos[dv * 3] = px + (dx - px) * t2;
          divPos[dv * 3 + 1] = py + (dy - py) * t2 + Math.sin(t2 * Math.PI) * arcH;
          divPos[dv * 3 + 2] = FRONT_Z + 0.02;
          dv++;
        }
      }
      divGeo.attributes.position.needsUpdate = true;
      divGeo.setDrawRange(0, dv);
    }

    // 6. Probe cursor linking front pillar n to back staircase (n, π(n))
    const px = xFor(probeN, view);
    const stairY = error
      ? errorZero + countError(probeN) * errorScale
      : data.pi[probeN] * yScale;
    cursorPos[0] = px; cursorPos[1] = 0.01; cursorPos[2] = FRONT_Z;
    cursorPos[3] = px; cursorPos[4] = 0.01; cursorPos[5] = BACK_Z;
    cursorPos[6] = px; cursorPos[7] = 0.01; cursorPos[8] = BACK_Z;
    cursorPos[9] = px; cursorPos[10] = stairY; cursorPos[11] = BACK_Z;
    cursorPos[12] = px; cursorPos[13] = 0.01; cursorPos[14] = FRONT_Z;
    cursorPos[15] = px; cursorPos[16] = probePillarTop; cursorPos[17] = FRONT_Z;
    cursorGeo.attributes.position.needsUpdate = true;

    probeRing.position.set(px, probePillarTop + 0.14, FRONT_Z);
    lastProbeAnchor = [px, probePillarTop + 0.14, FRONT_Z];

    let line1 = '';
    let line1Color = isProbePrime ? curPalette.core : '#ffd166';
    let line2 = '';

    if (error) {
      const at = isFar ? view : probeN;
      line1 = `Fehler bei x = ${formatInt(at)}: Li(x) − π(x) ≈ ${countError(at).toFixed(1).replace('.', ',')}`;
      line1Color = curPalette.core;
      line2 = error === 1
        ? `Li(x) ≈ ${formatInt(offsetLi(at))}  ·  π(x) = ${formatInt(primePi(at))}`
        : boundShown
          ? `Grenze √x·ln(x)/(8π) ≈ ${formatInt(riemannBound(view))}`
          : `Die Grenze gilt erst ab x = ${formatInt(BOUND_FROM)}`;
    } else if (isFar) {
      line1 = `Weitblick bis N = ${formatInt(view)}`;
      line1Color = curPalette.core;
      line2 = `π(N) = ${formatInt(primePi(view))}  ·  x/ln(x) ≈ ${formatInt(view / Math.log(view))}  ·  Li(x) ≈ ${formatInt(offsetLi(view))}`;
    } else if (filterMode === 1) {
      const hits = Math.floor(limit / filterFactor);
      const preview = Array.from(
        { length: Math.min(8, hits) },
        (_, i) => (i + 1) * filterFactor
      ).join(', ');
      line1 = `FILTER: Primfaktor p = ${filterFactor} · ${hits} Vielfache bis ${limit}`;
      line1Color = primeFactorHex(filterFactor);
      line2 = `${preview}${hits > 8 ? ', …' : ''}`;
    } else if (filterMode === 2) {
      const pairs = listTwinPairs(limit);
      line1 = `FILTER: Primzahlzwillinge (p, p + 2) · ${pairs.length} Paare bis ${limit}`;
      line1Color = '#ffd166';
      line2 = formatTwinSummary(pairs, 6);
    } else {
      const divListText =
        divisors.length <= 8
          ? divisors.join(', ')
          : `${divisors.slice(0, 6).join(', ')}, …, ${probeN}`;
      line1 = isProbePrime
        ? `n = ${probeN} · PRIMZAHL (2 Teiler: 1, ${probeN})`
        : `n = ${probeN} · ${divisors.length} Teiler: ${divListText}`;
      line2 = `π(${probeN}) = ${data.pi[probeN]}  ·  x/ln(x) ≈ ${data.xLn[probeN].toFixed(1)}  ·  Li(x) ≈ ${data.li[probeN].toFixed(1)}`;
    }

    probeBanner.sprite.position.set(
      isFar ? 0 : Math.max(-2.6, Math.min(2.6, px * 0.45)),
      MAX_STAIR_H + 0.72,
      BACK_Z + 0.2
    );
    probeBanner.setLines(line1, line1Color, line2, '#dce7f5');
  }

  syncFrame(0.016, true);

  return {
    group,
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame(0.016, false);
    },
    updatePalette: (palette) => {
      curPalette = palette;
      syncFrame(0.016, false);
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame(Math.min(0.08, delta), playing);
    },
    getCalloutAnchors: () => [
      [2.1, 2.5, -1.2],
      [-1.8, 0.9, 1.3],
    ],
    getDragHandles: () => farZoom(curValues) > 0 ? [] : [
      {
        id: 'primeCursor',
        label: 'Messpunkt n verschieben',
        position: lastProbeAnchor,
        hitRadiusPx: 30,
        plane: 'xy',
      },
    ],
    onDragHandle: (handleId, localPoint): DragUpdateResult | null => {
      if (handleId !== 'primeCursor') return null;
      isDragging = true;
      const limit = Math.max(40, Math.min(MAX_N, Math.round(curValues.limit ?? 100)));
      const t = Math.max(0, Math.min(1, (localPoint.x + SPAN_X * 0.5) / SPAN_X));
      const nextProbe = Math.max(2, Math.min(limit, Math.round(1 + t * (limit - 1))));
      curValues.probe = nextProbe;
      scanPhase = nextProbe;
      const prim = data.spf[nextProbe] === 0;
      return {
        values: { probe: nextProbe },
        readout: prim
          ? `n = ${nextProbe} · Primzahl`
          : `n = ${nextProbe} · ${data.divCount[nextProbe]} Teiler`,
      };
    },
    onDragEnd: () => {
      isDragging = false;
    },
    dispose: () => {
      lblPi.dispose();
      lblXLn.dispose();
      lblLi.dispose();
      probeBanner.dispose();
      disposeObjectTree(group);
    },
  };
}
