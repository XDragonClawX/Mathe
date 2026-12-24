import { trackLandmarks } from './lessonAnchors';
import * as THREE from 'three';
import { ROLE_IN_COLOR } from '../patterns/formulaRoles';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';
import { disposeObjectTree } from './builderShared';
import {
  buildTwinFlags,
  listTwinPairs,
  primeFactorHex,
  readPrimeFilter,
  TWIN_GOLD_HEX,
} from '../patterns/primeFilter';
import { buildPrimePickItem } from './pickInspector';
export { buildSieve } from './sieveBuilder';
export { buildPrimeCount } from './primeCountBuilder';
export { buildFibSphere } from './fibSphereBuilder';

// Local scratch helpers (avoids circular imports with patternBuilders.ts)
const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colC = new THREE.Color();
const _colOut = new THREE.Color();

function sampleGrad(t: number, palette: PaletteConfig, target: THREE.Color): THREE.Color {
  const c = Math.max(0, Math.min(1, t));
  _colA.set(palette.core);
  _colB.set(palette.mid);
  _colC.set(palette.outer);
  if (c < 0.5) {
    target.copy(_colA).lerp(_colB, c * 2);
  } else {
    target.copy(_colB).lerp(_colC, (c - 0.5) * 2);
  }
  return target;
}

const disposeTree = disposeObjectTree;

function applyTubeVertexColors(
  geo: THREE.TubeGeometry,
  palette: PaletteConfig,
  radialSegments: number,
  tubularSegments: number
): void {
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    sampleGrad(t, palette, _colOut);
    for (let j = 0; j <= radialSegments; j++) {
      const idx = i * (radialSegments + 1) + j;
      if (idx < count) {
        cols[idx * 3] = _colOut.r;
        cols[idx * 3 + 1] = _colOut.g;
        cols[idx * 3 + 2] = _colOut.b;
      }
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
}

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  const limit = Math.floor(Math.sqrt(n));
  for (let d = 3; d <= limit; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

// ---------------------------------------------------------------------------
// 1. Wachstumsfunktionen im Vergleich (Linear, Exp, Logistisch, Log, Gompertz)
// ---------------------------------------------------------------------------
export function buildGrowth(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SEGMENTS = 84;
  const CURVE_COUNT = 5;
  const TICKS = 10;
  const TOTAL_TICKS = CURVE_COUNT * TICKS;
  const BASE_Y = -1.55;

  const baseGridMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.wire),
    transparent: true,
    opacity: 0.28,
  });
  // Architectural coordinate stage floor + vertical Y calibration stanchions
  const floorVerts: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = -4.2 + (i / 10) * 8.4;
    floorVerts.push(x, BASE_Y, -2.5, x, BASE_Y, 2.5);
  }
  for (let j = 0; j < CURVE_COUNT; j++) {
    const z = (j - 2) * 1.05;
    floorVerts.push(-4.2, BASE_Y, z, 4.2, BASE_Y, z);
  }
  // Vertical axis posts & Y-tick rungs on back plane
  for (const cx of [-4.2, 4.2]) {
    for (const cz of [-2.5, 2.5]) {
      floorVerts.push(cx, BASE_Y, cz, cx, 3.6, cz);
    }
  }
  for (let yTick = 0; yTick <= 5; yTick++) {
    const yy = BASE_Y + (yTick / 5) * 4.4;
    floorVerts.push(-4.2, yy, -2.5, 4.2, yy, -2.5);
  }
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorVerts, 3));
  const floorGrid = new THREE.LineSegments(floorGeo, baseGridMat);
  floorGrid.userData.wireOpacity = 0.45;
  group.add(floorGrid);

  const tubeMeshes: THREE.Mesh[] = [];
  const curtainMeshes: THREE.Mesh[] = [];
  const curveMats: THREE.MeshPhysicalMaterial[] = [];
  const curtainMats: THREE.MeshBasicMaterial[] = [];
  const beaconMeshes: THREE.Mesh[] = [];
  const slopeCones: THREE.Mesh[] = [];
  const beaconRings: THREE.Mesh[] = [];
  const curvePaths: THREE.Vector3[][] = [];

  const beaconGeo = new THREE.SphereGeometry(0.115, 16, 16);
  const coneGeo = new THREE.ConeGeometry(0.068, 0.24, 12);
  coneGeo.rotateZ(-Math.PI / 2); // Points along +X when identity
  const haloGeo = new THREE.TorusGeometry(0.18, 0.016, 8, 28);
  const hueMix = [0.05, 0.28, 0.5, 0.72, 0.94];

  for (let c = 0; c < CURVE_COUNT; c++) {
    const gradCol = sampleGrad(hueMix[c], initialPalette, new THREE.Color());
    const mat = new THREE.MeshPhysicalMaterial({
      color: gradCol.clone(),
      emissive: gradCol.clone(),
      emissiveIntensity: 0.35 + (c === 0 ? 0.25 : 0),
      roughness: 0.22,
      metalness: 0.55,
      clearcoat: 0.7,
    });
    curveMats.push(mat);

    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.userData.wireOpacity = 0.88;
    tubeMeshes.push(mesh);
    group.add(mesh);

    const cMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    curtainMats.push(cMat);
    const cMesh = new THREE.Mesh(new THREE.BufferGeometry(), cMat);
    cMesh.userData.wireOpacity = 0.24;
    curtainMeshes.push(cMesh);
    group.add(cMesh);

    const bMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: gradCol.clone(),
      emissiveIntensity: 1.35,
      roughness: 0.15,
      metalness: 0.25,
    });
    const beacon = new THREE.Mesh(beaconGeo, bMat);
    beacon.userData.wireOpacity = 0.92;
    beaconMeshes.push(beacon);
    group.add(beacon);

    const cone = new THREE.Mesh(coneGeo, bMat);
    cone.userData.wireOpacity = 0.9;
    slopeCones.push(cone);
    group.add(cone);

    const halo = new THREE.Mesh(haloGeo, bMat);
    halo.userData.wireOpacity = 0.85;
    beaconRings.push(halo);
    group.add(halo);

    curvePaths.push([]);
  }

  // Integer time-step milestone rings & vertical sample drop pins (t = 1..10)
  const tickRingGeo = new THREE.TorusGeometry(0.115, 0.018, 8, 22);
  tickRingGeo.rotateY(Math.PI / 2);
  const tickRingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.75,
  });
  const tickRings = new THREE.InstancedMesh(tickRingGeo, tickRingMat, TOTAL_TICKS);
  tickRings.frustumCulled = false;
  tickRings.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(TOTAL_TICKS * 3),
    3
  );
  tickRings.userData.wireOpacity = 0.78;
  group.add(tickRings);

  const pinGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6);
  pinGeo.translate(0, 0.5, 0);
  const pinMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.34,
  });
  const tickPins = new THREE.InstancedMesh(pinGeo, pinMat, TOTAL_TICKS);
  tickPins.frustumCulled = false;
  tickPins.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(TOTAL_TICKS * 3),
    3
  );
  tickPins.userData.wireOpacity = 0.45;
  group.add(tickPins);

  // Dynamic probe drop lines connecting animated beacons straight to time plane
  const dropLinePositions = new Float32Array(CURVE_COUNT * 6);
  const dropLineAttr = new THREE.BufferAttribute(dropLinePositions, 3);
  const dropLineGeo = new THREE.BufferGeometry();
  dropLineGeo.setAttribute('position', dropLineAttr);
  // Lot auf die Zeitachse: dort liest man die Eingabe t ab
  const dropLineMat = new THREE.LineBasicMaterial({
    color: ROLE_IN_COLOR,
    transparent: true,
    opacity: 0.55,
  });
  const dropLines = new THREE.LineSegments(dropLineGeo, dropLineMat);
  dropLines.userData.wireOpacity = 0.75;
  group.add(dropLines);

  // Inflection point markers (Wendepunkte) for Logistic (L/2) & Gompertz (L/e)
  const infGeo = new THREE.OctahedronGeometry(0.14, 0);
  const infMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.6,
  });
  const infLogi = new THREE.Mesh(infGeo, infMat);
  const infGomp = new THREE.Mesh(infGeo, infMat);
  infLogi.userData.wireOpacity = 0.95;
  infGomp.userData.wireOpacity = 0.95;
  group.add(infLogi, infGomp);

  // Start-value 'a' crossbar linking all 5 curve origins at t = 0
  const startBarGeo = new THREE.CylinderGeometry(0.025, 0.025, 4.4, 10);
  startBarGeo.rotateX(Math.PI / 2);
  const startBarMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.25,
    metalness: 0.8,
  });
  const startBar = new THREE.Mesh(startBarGeo, startBarMat);
  startBar.position.x = -4.2;
  startBar.userData.wireOpacity = 0.8;
  group.add(startBar);

  // Translucent Carrying Capacity L ceiling plane + border frame
  const limitMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.55,
  });
  const limitGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.2, 1.5, -2.35),
    new THREE.Vector3(4.2, 1.5, -2.35),
    new THREE.Vector3(4.2, 1.5, 2.35),
    new THREE.Vector3(-4.2, 1.5, 2.35),
    new THREE.Vector3(-4.2, 1.5, -2.35),
  ]);
  const limitLine = new THREE.Line(limitGeo, limitMat);
  limitLine.userData.wireOpacity = 0.8;
  group.add(limitLine);

  const limitPlaneGeo = new THREE.PlaneGeometry(8.4, 4.7);
  limitPlaneGeo.rotateX(-Math.PI / 2);
  const limitPlaneMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.06,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const limitPlane = new THREE.Mesh(limitPlaneGeo, limitPlaneMat);
  limitPlane.userData.hideInWireframe = true;
  group.add(limitPlane);

  const _xAxis = new THREE.Vector3(1, 0, 0);
  const _slopeVec = new THREE.Vector3();

  function evalVal(
    curveIdx: number,
    tNorm: number,
    rate: number,
    start: number,
    limit: number
  ): number {
    const t = tNorm * 10;
    if (curveIdx === 0) {
      return Math.min(limit * 1.35, start * Math.exp(rate * t));
    }
    if (curveIdx === 1) {
      return limit / (1 + ((limit - start) / Math.max(0.1, start)) * Math.exp(-rate * 1.6 * t));
    }
    if (curveIdx === 2) {
      const b = Math.log(Math.max(1.2, limit / Math.max(0.1, start)));
      return limit * Math.exp(-b * Math.exp(-rate * 1.15 * t));
    }
    if (curveIdx === 3) {
      return start + rate * 3.8 * t;
    }
    return start + Math.log(1 + t * (1 + rate * 3)) * 2.2;
  }

  function valToY(val: number, limit: number): number {
    const maxScale = Math.max(10, limit * 1.25);
    return BASE_Y + Math.min(1.18, val / maxScale) * 4.4;
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const rate = values.rate ?? 0.32;
    const start = values.start ?? 1.0;
    const limit = values.limit ?? 14;

    const maxScale = Math.max(10, limit * 1.25);
    const limY = BASE_Y + (limit / maxScale) * 4.4;
    const pos = limitGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, limY);
    }
    pos.needsUpdate = true;
    limitPlane.position.y = limY;
    startBar.position.y = valToY(start, limit);

    let tickIdx = 0;

    for (let c = 0; c < CURVE_COUNT; c++) {
      const z = (c - 2) * 1.05;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const u = i / SEGMENTS;
        const x = -4.2 + u * 8.4;
        const y = valToY(evalVal(c, u, rate, start, limit), limit);
        pts.push(new THREE.Vector3(x, y, z));
      }
      curvePaths[c] = pts;

      const curve = new THREE.CatmullRomCurve3(pts);
      const nextGeo = new THREE.TubeGeometry(curve, 112, 0.064, 10, false);
      tubeMeshes[c].geometry.dispose();
      tubeMeshes[c].geometry = nextGeo;

      sampleGrad(hueMix[c], palette, _colOut);
      curveMats[c].color.copy(_colOut);
      curveMats[c].emissive.copy(_colOut);
      (beaconMeshes[c].material as THREE.MeshStandardMaterial).emissive.copy(_colOut);

      // Vertical integral growth curtain connecting curve down to base plane
      const cPos = new Float32Array((SEGMENTS + 1) * 2 * 3);
      const cCols = new Float32Array((SEGMENTS + 1) * 2 * 3);
      const cIndices: number[] = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const pt = pts[i];
        const b = i * 6;
        cPos[b] = pt.x;
        cPos[b + 1] = BASE_Y;
        cPos[b + 2] = z;
        cPos[b + 3] = pt.x;
        cPos[b + 4] = pt.y;
        cPos[b + 5] = z;

        // Bottom vertex dimmed, top curve vertex luminous
        cCols[b] = _colOut.r * 0.2;
        cCols[b + 1] = _colOut.g * 0.2;
        cCols[b + 2] = _colOut.b * 0.2;
        cCols[b + 3] = _colOut.r;
        cCols[b + 4] = _colOut.g;
        cCols[b + 5] = _colOut.b;

        if (i < SEGMENTS) {
          const v0 = i * 2;
          cIndices.push(v0, v0 + 1, v0 + 2, v0 + 1, v0 + 3, v0 + 2);
        }
      }
      const curtainGeo = new THREE.BufferGeometry();
      curtainGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
      curtainGeo.setAttribute('color', new THREE.BufferAttribute(cCols, 3));
      curtainGeo.setIndex(cIndices);
      curtainGeo.computeVertexNormals();
      curtainMeshes[c].geometry.dispose();
      curtainMeshes[c].geometry = curtainGeo;

      // Discrete integer time-step rings & vertical drop pins (t = 1..10)
      for (let k = 1; k <= TICKS; k++) {
        const u = k / TICKS;
        const x = -4.2 + u * 8.4;
        const y = valToY(evalVal(c, u, rate, start, limit), limit);
        const yPrev = valToY(evalVal(c, Math.max(0, u - 0.015), rate, start, limit), limit);
        _slopeVec.set(0.015 * 8.4, y - yPrev, 0).normalize();

        _dummy.position.set(x, y, z);
        _dummy.quaternion.setFromUnitVectors(_xAxis, _slopeVec);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        tickRings.setMatrixAt(tickIdx, _dummy.matrix);
        tickRings.setColorAt(tickIdx, _colOut);

        const pinH = Math.max(0.04, y - BASE_Y);
        _dummy.position.set(x, BASE_Y, z);
        _dummy.quaternion.identity();
        _dummy.scale.set(1, pinH, 1);
        _dummy.updateMatrix();
        tickPins.setMatrixAt(tickIdx, _dummy.matrix);
        tickPins.setColorAt(tickIdx, _colOut);

        tickIdx++;
      }
    }

    tickRings.instanceMatrix.needsUpdate = true;
    if (tickRings.instanceColor) tickRings.instanceColor.needsUpdate = true;
    tickRings.computeBoundingSphere();

    tickPins.instanceMatrix.needsUpdate = true;
    if (tickPins.instanceColor) tickPins.instanceColor.needsUpdate = true;
    tickPins.computeBoundingSphere();

    // Logistic inflection point: t_inf = ln((L - a)/a) / (1.6 * rate)
    const ratioLogi = (limit - start) / Math.max(0.1, start);
    const tInfLogi = ratioLogi > 1 ? Math.log(ratioLogi) / (1.6 * rate) : -1;
    if (tInfLogi > 0.1 && tInfLogi < 9.9) {
      infLogi.visible = true;
      const uL = tInfLogi / 10;
      infLogi.position.set(-4.2 + uL * 8.4, valToY(limit * 0.5, limit), (1 - 2) * 1.05);
    } else {
      infLogi.visible = false;
    }

    // Gompertz inflection point: t_inf = ln(b) / (1.15 * rate)
    const bGomp = Math.log(Math.max(1.2, limit / Math.max(0.1, start)));
    const tInfGomp = bGomp > 1 ? Math.log(bGomp) / (1.15 * rate) : -1;
    if (tInfGomp > 0.1 && tInfGomp < 9.9) {
      infGomp.visible = true;
      const uG = tInfGomp / 10;
      infGomp.position.set(-4.2 + uG * 8.4, valToY(limit / Math.E, limit), (2 - 2) * 1.05);
    } else {
      infGomp.visible = false;
    }

    baseGridMat.color.set(palette.wire);
    limitMat.color.set(palette.core);
    limitPlaneMat.color.set(palette.core);
    startBarMat.color.set(palette.core);
    infMat.color.set(palette.core);
    infMat.emissive.set(palette.core);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.6;
      const phase = (elapsed * 0.14 * speed) % 1;
      for (let c = 0; c < CURVE_COUNT; c++) {
        const pts = curvePaths[c];
        if (pts.length > 1) {
          const fIdx = Math.min(pts.length - 1.001, phase * (pts.length - 1));
          const i0 = Math.floor(fIdx);
          const frac = fIdx - i0;
          _vecA.copy(pts[i0]).lerp(pts[i0 + 1], frac);
          beaconMeshes[c].position.copy(_vecA);

          // Instantaneous derivative tangent cone aligned along local curve slope
          _slopeVec.copy(pts[i0 + 1]).sub(pts[i0]).normalize();
          slopeCones[c].position.copy(_vecA).addScaledVector(_slopeVec, 0.24);
          slopeCones[c].quaternion.setFromUnitVectors(_xAxis, _slopeVec);

          beaconRings[c].position.copy(_vecA);
          beaconRings[c].quaternion.setFromUnitVectors(_xAxis, _slopeVec);
          beaconRings[c].rotateY(Math.PI / 2);

          // Drop line down to base grid
          const p = c * 6;
          dropLinePositions[p] = _vecA.x;
          dropLinePositions[p + 1] = BASE_Y;
          dropLinePositions[p + 2] = _vecA.z;
          dropLinePositions[p + 3] = _vecA.x;
          dropLinePositions[p + 4] = _vecA.y;
          dropLinePositions[p + 5] = _vecA.z;
        }
      }
      dropLineAttr.needsUpdate = true;
      infLogi.rotation.y = elapsed * 1.4;
      infGomp.rotation.y = -elapsed * 1.4;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Ulam-Spirale & Primzahlen
// ---------------------------------------------------------------------------
export function buildUlam(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_INSTANCES = 1400;
  const pillarGeo = new THREE.BoxGeometry(1, 1, 1);
  pillarGeo.translate(0, 0.5, 0);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.6,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.28,
  });
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, MAX_INSTANCES);
  pillars.frustumCulled = false;
  group.add(pillars);

  const spiralLineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.wire),
    transparent: true,
    opacity: 0.24,
  });
  let spiralLine: THREE.Line | null = null;

  const twinMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(TWIN_GOLD_HEX),
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    toneMapped: false,
  });
  let twinLines: THREE.LineSegments | null = null;

  interface CellMeta {
    n: number;
    x: number;
    z: number;
    dist: number;
    normVal: number;
    highlight: number; // 0 = dimmed, 1 = normal/match, 2 = featured (p itself or twin)
  }
  let primeData: CellMeta[] = [];
  let cellSize = 0.2;
  const dimCol = new THREE.Color('#192030');
  const goldCol = new THREE.Color(TWIN_GOLD_HEX);
  const whiteCol = new THREE.Color('#ffffff');

  pillars.userData.resolvePick = (instanceId: number | undefined, worldPt: THREE.Vector3) => {
    if (instanceId === undefined) return null;
    const item = primeData[instanceId];
    if (!item) return null;
    return buildPrimePickItem('ulam', item.n, [worldPt.x, worldPt.y, worldPt.z], {
      spiralDist: item.dist,
    });
  };

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const size = Math.max(15, Math.min(51, Math.round(values.size ?? 35)));
    const total = size * size;
    cellSize = 6.2 / size;
    primeData = [];
    const { mode: filterMode, factor: filterFactor } = readPrimeFilter(values);
    const twinFlags = filterMode === 2 ? buildTwinFlags(total) : null;
    const factorCol = new THREE.Color(primeFactorHex(filterFactor));

    const linePts: number[] = [];
    const cellCoords = new Map<number, [number, number]>();
    let x = 0;
    let z = 0;
    let dx = 1;
    let dz = 0;
    let segLen = 1;
    let segDone = 0;
    let turns = 0;

    for (let n = 1; n <= total; n++) {
      const wx = x * cellSize;
      const wz = z * cellSize;
      linePts.push(wx, -0.02, wz);

      if (filterMode === 1) {
        if (n % filterFactor === 0 && primeData.length < MAX_INSTANCES) {
          primeData.push({
            n,
            x: wx,
            z: wz,
            dist: Math.hypot(wx, wz),
            normVal: n / total,
            highlight: n === filterFactor ? 2 : 1,
          });
        }
      } else if (isPrime(n) && primeData.length < MAX_INSTANCES) {
        const isTwin = twinFlags?.[n] === 1;
        if (isTwin) cellCoords.set(n, [wx, wz]);
        primeData.push({
          n,
          x: wx,
          z: wz,
          dist: Math.hypot(wx, wz),
          normVal: n / total,
          highlight: filterMode === 2 ? (isTwin ? 2 : 0) : 1,
        });
      }

      x += dx;
      z += dz;
      segDone++;
      if (segDone === segLen) {
        segDone = 0;
        const oldDx = dx;
        dx = -dz;
        dz = oldDx;
        turns++;
        if (turns % 2 === 0) segLen++;
      }
    }

    if (spiralLine) {
      spiralLine.geometry.dispose();
      group.remove(spiralLine);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
    spiralLine = new THREE.Line(geo, spiralLineMat);
    group.add(spiralLine);

    if (twinLines) {
      twinLines.geometry.dispose();
      group.remove(twinLines);
      twinLines = null;
    }
    if (filterMode === 2) {
      const twinPts: number[] = [];
      for (const [a, b] of listTwinPairs(total)) {
        const pa = cellCoords.get(a);
        const pb = cellCoords.get(b);
        if (!pa || !pb) continue;
        twinPts.push(pa[0], 0.95 * (values.height ?? 1.15), pa[1]);
        twinPts.push(pb[0], 0.95 * (values.height ?? 1.15), pb[1]);
      }
      if (twinPts.length > 0) {
        const tGeo = new THREE.BufferGeometry();
        tGeo.setAttribute('position', new THREE.Float32BufferAttribute(twinPts, 3));
        twinLines = new THREE.LineSegments(tGeo, twinMat);
        twinLines.renderOrder = 6;
        group.add(twinLines);
      }
    }

    pillars.count = primeData.length;
    for (let i = 0; i < primeData.length; i++) {
      const item = primeData[i];
      if (filterMode === 1) {
        _colOut.copy(factorCol);
        if (item.highlight === 2) _colOut.lerp(whiteCol, 0.55);
        else _colOut.lerp(dimCol, item.normVal * 0.25);
      } else if (filterMode === 2) {
        if (item.highlight === 2) _colOut.copy(goldCol).lerp(whiteCol, 0.16);
        else _colOut.copy(dimCol);
      } else {
        sampleGrad(1 - item.normVal * 0.85, palette, _colOut);
      }
      pillars.setColorAt(i, _colOut);
    }
    if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;
    pillarMat.emissive.set(
      filterMode === 1 ? factorCol : filterMode === 2 ? '#594210' : palette.mid
    );
    spiralLineMat.color.set(palette.wire);
  }

  function animatePillars(t: number, values: Record<string, number>) {
    const heightScale = values.height ?? 1.15;
    const speed = values.speed ?? 0.6;
    const twist = values.twist ?? 0.25;
    const w = cellSize * 0.72;

    for (let i = 0; i < primeData.length; i++) {
      const p = primeData[i];
      const wave = 0.5 + 0.5 * Math.sin(p.dist * 1.4 - t * 1.8 * speed);
      let h = (0.28 + (1 - p.normVal * 0.45) * 0.9 + wave * 0.65) * heightScale;
      if (p.highlight === 0) {
        h *= 0.22;
      } else if (p.highlight === 2) {
        h = Math.max(h, 1.15 * heightScale) + 0.28 * heightScale;
      }
      _dummy.position.set(p.x, 0, p.z);
      _dummy.rotation.set(0, p.dist * twist * 0.35, 0);
      _dummy.scale.set(p.highlight === 0 ? w * 0.65 : w, h, p.highlight === 0 ? w * 0.65 : w);
      _dummy.updateMatrix();
      pillars.setMatrixAt(i, _dummy.matrix);
    }
    pillars.instanceMatrix.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  animatePillars(0, initialValues);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
      animatePillars(0, values);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
      animatePillars(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      animatePillars(elapsed, values);
      group.rotation.y = elapsed * 0.08 * (values.speed ?? 0.6);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Rössler-Attraktor (RK4)
// ---------------------------------------------------------------------------
export function buildRossler(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.55,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  group.add(mesh);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.8,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), beaconMat);
  group.add(beacon);

  let curvePts: THREE.Vector3[] = [];

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const a = values.a ?? 0.2;
    const b = values.b ?? 0.2;
    const c = values.c ?? 5.7;

    let x = 0.1;
    let y = 0.0;
    let z = 0.0;
    const dt = 0.028;
    const steps = 3200;
    const raw: THREE.Vector3[] = [];

    const deriv = (px: number, py: number, pz: number): [number, number, number] => [
      -py - pz,
      px + a * py,
      b + pz * (px - c),
    ];

    // Warm-up to settle onto strange attractor
    for (let i = 0; i < 600; i++) {
      const [dx1, dy1, dz1] = deriv(x, y, z);
      x += dx1 * dt;
      y += dy1 * dt;
      z += dz1 * dt;
    }

    for (let i = 0; i < steps; i++) {
      const [k1x, k1y, k1z] = deriv(x, y, z);
      const [k2x, k2y, k2z] = deriv(x + k1x * dt * 0.5, y + k1y * dt * 0.5, z + k1z * dt * 0.5);
      const [k3x, k3y, k3z] = deriv(x + k2x * dt * 0.5, y + k2y * dt * 0.5, z + k2z * dt * 0.5);
      const [k4x, k4y, k4z] = deriv(x + k3x * dt, y + k3y * dt, z + k3z * dt);
      x += ((k1x + 2 * k2x + 2 * k3x + k4x) * dt) / 6;
      y += ((k1y + 2 * k2y + 2 * k3y + k4y) * dt) / 6;
      z += ((k1z + 2 * k2z + 2 * k3z + k4z) * dt) / 6;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || Math.abs(x) > 80) {
        x = 0.1; y = 0; z = 0;
      }
      if (i % 3 === 0) {
        raw.push(new THREE.Vector3(x * 0.34, z * 0.19 - 0.85, y * 0.34));
      }
    }

    curvePts = raw;
    const curve = new THREE.CatmullRomCurve3(raw);
    const tubular = 680;
    const radial = 6;
    const geo = new THREE.TubeGeometry(curve, tubular, 0.048, radial, false);
    applyTubeVertexColors(geo, palette, radial, tubular);

    mesh.geometry.dispose();
    mesh.geometry = geo;
    mat.emissive.set(palette.mid);
    beaconMat.emissive.set(palette.core);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, beacon),
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 1.0;
      group.rotation.y = elapsed * 0.16 * speed;
      if (curvePts.length > 2) {
        const idx = Math.floor((elapsed * 32 * speed) % (curvePts.length - 1));
        beacon.position.copy(curvePts[idx]);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Aizawa-Attraktor (RK4)
// ---------------------------------------------------------------------------
export function buildAizawa(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.26,
    metalness: 0.62,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.24,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  group.add(mesh);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.9,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), beaconMat);
  group.add(beacon);

  let curvePts: THREE.Vector3[] = [];

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const a = values.a ?? 0.95;
    const b = values.b ?? 0.7;
    const c = 0.6;
    const d = 3.5;
    const e = values.e ?? 0.25;
    const f = 0.1;

    let x = 0.1;
    let y = 0.0;
    let z = 0.0;
    const dt = 0.015;
    const raw: THREE.Vector3[] = [];

    const deriv = (px: number, py: number, pz: number): [number, number, number] => [
      (pz - b) * px - d * py,
      d * px + (pz - b) * py,
      c + a * pz - (pz * pz * pz) / 3 - (px * px + py * py) * (1 + e * pz) + f * pz * px * px * px,
    ];

    for (let i = 0; i < 400; i++) {
      const [dx1, dy1, dz1] = deriv(x, y, z);
      x += dx1 * dt;
      y += dy1 * dt;
      z += dz1 * dt;
    }

    for (let i = 0; i < 4200; i++) {
      const [k1x, k1y, k1z] = deriv(x, y, z);
      const [k2x, k2y, k2z] = deriv(x + k1x * dt * 0.5, y + k1y * dt * 0.5, z + k1z * dt * 0.5);
      const [k3x, k3y, k3z] = deriv(x + k2x * dt * 0.5, y + k2y * dt * 0.5, z + k2z * dt * 0.5);
      const [k4x, k4y, k4z] = deriv(x + k3x * dt, y + k3y * dt, z + k3z * dt);
      x += ((k1x + 2 * k2x + 2 * k3x + k4x) * dt) / 6;
      y += ((k1y + 2 * k2y + 2 * k3y + k4y) * dt) / 6;
      z += ((k1z + 2 * k2z + 2 * k3z + k4z) * dt) / 6;
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || Math.abs(x) > 20) {
        x = 0.1; y = 0; z = 0;
      }
      if (i % 4 === 0) {
        raw.push(new THREE.Vector3(x * 2.15, (z - 0.65) * 2.15, y * 2.15));
      }
    }

    curvePts = raw;
    const curve = new THREE.CatmullRomCurve3(raw);
    const tubular = 740;
    const radial = 6;
    const geo = new THREE.TubeGeometry(curve, tubular, 0.044, radial, false);
    applyTubeVertexColors(geo, palette, radial, tubular);
    mesh.geometry.dispose();
    mesh.geometry = geo;
    mat.emissive.set(palette.mid);
    beaconMat.emissive.set(palette.core);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, null, beacon),
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.9;
      group.rotation.y = elapsed * 0.18 * speed;
      if (curvePts.length > 2) {
        const idx = Math.floor((elapsed * 38 * speed) % (curvePts.length - 1));
        beacon.position.copy(curvePts[idx]);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Chaotisches Doppelpendel (Live RK4 + Glowing Trail)
// ---------------------------------------------------------------------------
export function buildPendulum(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const pivotY = 1.9;
  const L1 = 1.75;
  const m1 = 1.0;

  let th1 = Math.PI * 0.72;
  let th2 = Math.PI * 0.92;
  let w1 = 0;
  let w2 = 0;
  let isDraggingBob = false;

  const armMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.wire),
    roughness: 0.28,
    metalness: 0.85,
  });
  const rodGeo = new THREE.CylinderGeometry(0.045, 0.045, 1, 10);
  const arm1 = new THREE.Mesh(rodGeo, armMat);
  const arm2 = new THREE.Mesh(rodGeo, armMat);
  group.add(arm1, arm2);

  const pivotMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(initialPalette.core),
      emissive: new THREE.Color(initialPalette.mid),
      emissiveIntensity: 0.45,
      metalness: 0.8,
      roughness: 0.2,
    })
  );
  pivotMesh.position.set(0, pivotY, 0);
  group.add(pivotMesh);

  const bob1Mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.mid),
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.6,
    metalness: 0.65,
    roughness: 0.2,
  });
  const bob2Mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.45,
    metalness: 0.45,
    roughness: 0.16,
  });
  const bob1 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 20, 20), bob1Mat);
  const bob2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 24, 24), bob2Mat);
  group.add(bob1, bob2);

  const TRAIL_LEN = 380;
  const trailPositions = new Float32Array(TRAIL_LEN * 3);
  const trailColors = new Float32Array(TRAIL_LEN * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailColors, 3));
  const trailMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  group.add(trailLine);

  const trailPts: THREE.Vector3[] = [];

  function stepRK4(dt: number, L2: number, m2: number, g: number) {
    const deriv = (a1: number, a2: number, v1: number, v2: number): [number, number, number, number] => {
      const delta = a1 - a2;
      const denom = 2 * m1 + m2 - m2 * Math.cos(2 * delta);
      const num1 =
        -g * (2 * m1 + m2) * Math.sin(a1) -
        m2 * g * Math.sin(a1 - 2 * a2) -
        2 * Math.sin(delta) * m2 * (v2 * v2 * L2 + v1 * v1 * L1 * Math.cos(delta));
      const num2 =
        2 *
        Math.sin(delta) *
        (v1 * v1 * L1 * (m1 + m2) +
          g * (m1 + m2) * Math.cos(a1) +
          v2 * v2 * L2 * m2 * Math.cos(delta));
      return [v1, v2, num1 / (L1 * denom), num2 / (L2 * denom)];
    };

    const k1 = deriv(th1, th2, w1, w2);
    const k2 = deriv(th1 + k1[0] * dt * 0.5, th2 + k1[1] * dt * 0.5, w1 + k1[2] * dt * 0.5, w2 + k1[3] * dt * 0.5);
    const k3 = deriv(th1 + k2[0] * dt * 0.5, th2 + k2[1] * dt * 0.5, w1 + k2[2] * dt * 0.5, w2 + k2[3] * dt * 0.5);
    const k4 = deriv(th1 + k3[0] * dt, th2 + k3[1] * dt, w1 + k3[2] * dt, w2 + k3[3] * dt);
    th1 += ((k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]) * dt) / 6;
    th2 += ((k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]) * dt) / 6;
    w1 += ((k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]) * dt) / 6;
    w2 += ((k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]) * dt) / 6;
  }

  function placeRod(rod: THREE.Mesh, ax: number, ay: number, bx: number, by: number) {
    _vecA.set(ax, ay, 0);
    _vecB.set(bx, by, 0);
    const dist = _vecA.distanceTo(_vecB);
    rod.position.copy(_vecA).lerp(_vecB, 0.5);
    rod.scale.set(1, dist, 1);
    rod.quaternion.setFromUnitVectors(_up, _vecB.sub(_vecA).normalize());
  }

  function refreshMeshes(palette: PaletteConfig, L2: number) {
    const x1 = L1 * Math.sin(th1);
    const y1 = pivotY - L1 * Math.cos(th1);
    const x2 = x1 + L2 * Math.sin(th2);
    const y2 = y1 - L2 * Math.cos(th2);

    bob1.position.set(x1, y1, 0);
    bob2.position.set(x2, y2, 0);
    placeRod(arm1, 0, pivotY, x1, y1);
    placeRod(arm2, x1, y1, x2, y2);

    trailPts.push(new THREE.Vector3(x2, y2, 0));
    if (trailPts.length > TRAIL_LEN) trailPts.shift();

    for (let i = 0; i < trailPts.length; i++) {
      const p = trailPts[i];
      const frac = i / Math.max(1, trailPts.length - 1);
      // Slight gentle Z-depth spiral echo so orbiting reveals motion history
      trailPositions[i * 3] = p.x;
      trailPositions[i * 3 + 1] = p.y;
      trailPositions[i * 3 + 2] = -(1 - frac) * 1.45;
      sampleGrad(frac, palette, _colOut);
      const fade = frac * frac;
      trailColors[i * 3] = _colOut.r * fade;
      trailColors[i * 3 + 1] = _colOut.g * fade;
      trailColors[i * 3 + 2] = _colOut.b * fade;
    }
    trailGeo.setDrawRange(0, trailPts.length);
    trailGeo.attributes.position.needsUpdate = true;
    trailGeo.attributes.color.needsUpdate = true;
  }

  // Seed initial short trail so first frame immediately looks vivid
  const initL2 = initialValues.length2 ?? 1.25;
  const initM2 = initialValues.mass2 ?? 1.1;
  const initG = initialValues.gravity ?? 9.8;
  for (let i = 0; i < 65; i++) {
    stepRK4(0.014, initL2, initM2, initG);
    const x1 = L1 * Math.sin(th1);
    const y1 = pivotY - L1 * Math.cos(th1);
    trailPts.push(new THREE.Vector3(x1 + initL2 * Math.sin(th2), y1 - initL2 * Math.cos(th2), 0));
  }
  refreshMeshes(initialPalette, initL2);

  return {
    group,
    updateGeometry(values, palette) {
      const m2 = values.mass2 ?? 1.1;
      bob2.scale.setScalar(0.72 + m2 * 0.24);
      refreshMeshes(palette, values.length2 ?? 1.25);
    },
    updatePalette(palette, values) {
      armMat.color.set(palette.wire);
      bob1Mat.color.set(palette.mid);
      bob1Mat.emissive.set(palette.mid);
      bob2Mat.emissive.set(palette.core);
      refreshMeshes(palette, values.length2 ?? 1.25);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      const L2 = values.length2 ?? 1.25;
      const m2 = values.mass2 ?? 1.1;
      const g = values.gravity ?? 9.8;
      const speed = values.speed ?? 1.0;
      if (playing && !isDraggingBob) {
        const sub = 4;
        const dt = (delta * speed * 1.15) / sub;
        for (let s = 0; s < sub; s++) {
          stepRK4(dt, L2, m2, g);
        }
        // Numerisch entgleist (NaN/Unendlich)? Zurück zur Startlage.
        if (!Number.isFinite(th1 + th2 + w1 + w2)) {
          th1 = Math.PI * 0.72;
          th2 = Math.PI * 0.92;
          w1 = 0;
          w2 = 0;
          trailPts.length = 0;
        }
      }
      refreshMeshes(palette, L2);
    },
    getLessonAnchors: () => [[0, pivotY, 0], bob2.position.toArray(), bob1.position.toArray()],
    getDragHandles() {
      return [
        {
          id: 'bob1',
          label: 'Oberes Pendelgewicht ziehen',
          position: [bob1.position.x, bob1.position.y, 0],
          hitRadiusPx: 26,
          plane: 'xy',
        },
        {
          id: 'bob2',
          label: 'Unteres Pendelgewicht auslenken',
          position: [bob2.position.x, bob2.position.y, 0],
          hitRadiusPx: 30,
          plane: 'xy',
        },
      ];
    },
    onDragHandle(handleId, localPoint) {
      isDraggingBob = true;
      w1 = 0;
      w2 = 0;
      if (handleId === 'bob1') {
        th1 = Math.atan2(localPoint.x, pivotY - localPoint.y);
        trailPts.length = 0;
        return {
          readout: `θ₁ = ${Math.round(THREE.MathUtils.radToDeg(th1))}°`,
        };
      }
      if (handleId === 'bob2') {
        th2 = Math.atan2(
          localPoint.x - bob1.position.x,
          bob1.position.y - localPoint.y
        );
        return {
          readout: `θ₂ = ${Math.round(THREE.MathUtils.radToDeg(th2))}°`,
        };
      }
      return null;
    },
    onDragEnd() {
      isDraggingBob = false;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Barnsley-Farn (IFS-Fraktal)
// ---------------------------------------------------------------------------
export function buildBarnsley(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_PTS = 3600;
  const MAX_SORI = 180;
  const PINNA_PAIRS = 18;

  // Sculpted 3D V-creased botanical fern pinnule blade (ExtrudeGeometry)
  const pinnuleShape = new THREE.Shape();
  pinnuleShape.moveTo(0, -0.025);
  pinnuleShape.bezierCurveTo(0.052, -0.01, 0.058, 0.06, 0.0, 0.145);
  pinnuleShape.bezierCurveTo(-0.058, 0.06, -0.052, -0.01, 0, -0.025);
  const leafGeo = new THREE.ExtrudeGeometry(pinnuleShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 1,
    curveSegments: 6,
  });
  leafGeo.translate(0, 0, -0.007);
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.24,
    clearcoat: 0.45,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.InstancedMesh(leafGeo, leafMat, MAX_PTS);
  mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_PTS * 3),
    3
  );
  mesh.userData.wireOpacity = 0.86;
  group.add(mesh);

  const RACHIS_SEGS = 28;
  // Main central vascular rachis stem (zero-GC InstancedMesh of tapered segments)
  const rachisSegGeo = new THREE.CylinderGeometry(0.036, 0.044, 1.0, 8);
  rachisSegGeo.translate(0, 0.5, 0);
  const rachisMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.38,
    metalness: 0.52,
  });
  const rachisSegs = new THREE.InstancedMesh(rachisSegGeo, rachisMat, RACHIS_SEGS);
  rachisSegs.frustumCulled = false;
  rachisSegs.userData.wireOpacity = 0.92;
  group.add(rachisSegs);

  // Secondary pinna midribs (Fiederrippen) branching off both sides of the rachis
  const ribProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.022, 0.0),
    new THREE.Vector2(0.015, 0.45),
    new THREE.Vector2(0.006, 1.0),
  ];
  const ribGeo = new THREE.LatheGeometry(ribProfile, 8);
  ribGeo.rotateZ(-Math.PI / 2); // Extend along +X
  const ribMat = new THREE.MeshStandardMaterial({
    color: initialPalette.mid,
    roughness: 0.35,
    metalness: 0.45,
  });
  const pinnaRibs = new THREE.InstancedMesh(ribGeo, ribMat, PINNA_PAIRS * 2);
  pinnaRibs.frustumCulled = false;
  pinnaRibs.userData.wireOpacity = 0.85;
  group.add(pinnaRibs);

  // Bioluminescent golden spore sori tucked along lower mature pinnae
  const soriGeo = new THREE.SphereGeometry(0.024, 8, 8);
  const soriMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const soriMesh = new THREE.InstancedMesh(soriGeo, soriMat, MAX_SORI);
  soriMesh.frustumCulled = false;
  soriMesh.userData.wireOpacity = 0.95;
  group.add(soriMesh);

  // Rhizome root-collar base & twin coiled juvenile fiddlehead croziers (Farnspiralen)
  const rhizomeGeo = new THREE.TorusGeometry(0.32, 0.045, 10, 32);
  rhizomeGeo.rotateX(Math.PI / 2);
  const rhizomeMesh = new THREE.Mesh(rhizomeGeo, rachisMat);
  rhizomeMesh.position.set(0, -2.72, 0);
  rhizomeMesh.userData.wireOpacity = 0.72;
  group.add(rhizomeMesh);

  const fiddleMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.6,
    clearcoat: 0.75,
  });
  for (let f = 0; f < 2; f++) {
    const sign = f === 0 ? -1 : 1;
    const fPts: THREE.Vector3[] = [];
    for (let s = 0; s <= 44; s++) {
      const u = s / 44;
      if (u < 0.45) {
        const stemU = u / 0.45;
        fPts.push(
          new THREE.Vector3(
            sign * (0.14 + stemU * 0.26),
            -2.7 + stemU * (0.68 + f * 0.22),
            0.08 * Math.sin(stemU * Math.PI)
          )
        );
      } else {
        const spiralU = (u - 0.45) / 0.55;
        const theta = spiralU * Math.PI * 3.1;
        const rad = 0.24 * Math.exp(-spiralU * 1.15);
        const cx = sign * 0.4 + sign * (0.24 - Math.cos(theta) * rad) * 0.65;
        const cy = -2.02 + f * 0.22 + Math.sin(theta) * rad;
        fPts.push(new THREE.Vector3(cx, cy, (1 - spiralU) * 0.08));
      }
    }
    const fCurve = new THREE.CatmullRomCurve3(fPts);
    const fMesh = new THREE.Mesh(
      new THREE.TubeGeometry(fCurve, 56, 0.026 - f * 0.004, 8, false),
      fiddleMat
    );
    fMesh.userData.wireOpacity = 0.88;
    group.add(fMesh);
  }

  // Deterministic pseudo-random generator for clean, jitter-free frond
  const basePts: Array<{ x: number; y: number; h: number }> = [];
  let px = 0;
  let py = 0;
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < MAX_PTS; i++) {
    const r = rand();
    let nx = 0;
    let ny = 0;
    if (r < 0.01) {
      nx = 0;
      ny = 0.16 * py;
    } else if (r < 0.86) {
      nx = 0.85 * px + 0.04 * py;
      ny = -0.04 * px + 0.85 * py + 1.6;
    } else if (r < 0.93) {
      nx = 0.2 * px - 0.26 * py;
      ny = 0.23 * px + 0.22 * py + 1.6;
    } else {
      nx = -0.15 * px + 0.28 * py;
      ny = 0.26 * px + 0.24 * py + 0.44;
    }
    px = nx;
    py = ny;
    basePts.push({ x: px, y: py, h: Math.min(1, py / 10) });
  }

  const _xAxis = new THREE.Vector3(1, 0, 0);
  const _ribDir = new THREE.Vector3();

  function frondWorldPos(
    fx: number,
    fy: number,
    h: number,
    t: number,
    curl: number,
    spread: number,
    wind: number,
    out: THREE.Vector3
  ): THREE.Vector3 {
    const sway = Math.sin(t * 1.15 + h * 2.5) * 0.18 * wind * h * h;
    return out.set(
      fx * 0.62 * spread + sway,
      fy * 0.62 - 2.7,
      curl * h * h * 1.6 + Math.abs(fx) * 0.16
    );
  }

  function refreshColors(palette: PaletteConfig) {
    for (let i = 0; i < MAX_PTS; i++) {
      sampleGrad(1 - basePts[i].h * 0.85, palette, _colOut);
      mesh.setColorAt(i, _colOut);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    leafMat.emissive.set(palette.mid);
    rachisMat.color.set(palette.core);
    ribMat.color.set(palette.mid);
    soriMat.color.set(palette.core);
    fiddleMat.color.set(palette.core);
    fiddleMat.emissive.set(palette.mid);
  }

  function animateFern(t: number, values: Record<string, number>) {
    const count = Math.max(400, Math.min(MAX_PTS, Math.round(values.density ?? 2400)));
    const curl = values.curl ?? 0.55;
    const spread = values.spread ?? 1.05;
    const wind = values.wind ?? 0.65;

    mesh.count = count;
    let soriCount = 0;

    for (let i = 0; i < count; i++) {
      const p = basePts[i];
      const sway = Math.sin(t * 1.15 + p.h * 2.5) * 0.18 * wind * p.h * p.h;
      const wx = p.x * 0.62 * spread + sway;
      const wy = p.y * 0.62 - 2.7;
      const wz = curl * p.h * p.h * 1.6 + Math.abs(p.x) * 0.16;
      const s = 0.64 + (1 - p.h) * 0.68;

      _dummy.position.set(wx, wy, wz);
      const sideSign = p.x >= 0 ? -1 : 1;
      _dummy.rotation.set(
        curl * p.h * 0.85,
        sideSign * 0.35 + p.x * 0.25,
        sideSign * 0.68 + sway * 0.5
      );
      _dummy.scale.set(s, s, s);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      // Populate delicate spore sori along mature lower-to-mid frond pinnae
      if (i % 14 === 0 && soriCount < MAX_SORI && p.h > 0.15 && p.h < 0.72 && Math.abs(p.x) > 0.32) {
        _dummy.position.set(wx, wy, wz - 0.035);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.setScalar(0.85 + (1 - p.h) * 0.5);
        _dummy.updateMatrix();
        soriMesh.setMatrixAt(soriCount++, _dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();

    soriMesh.count = soriCount;
    soriMesh.instanceMatrix.needsUpdate = true;
    soriMesh.computeBoundingSphere();

    // Update curved vascular rachis spine with zero per-frame geometry allocation
    for (let k = 0; k < RACHIS_SEGS; k++) {
      const h0 = k / RACHIS_SEGS;
      const h1 = (k + 1) / RACHIS_SEGS;
      frondWorldPos(Math.sin(h0 * 1.6) * 0.24, h0 * 9.8, h0, t, curl, spread, wind, _vecA);
      frondWorldPos(Math.sin(h1 * 1.6) * 0.24, h1 * 9.8, h1, t, curl, spread, wind, _vecB);
      _ribDir.copy(_vecB).sub(_vecA);
      const segLen = Math.max(0.01, _ribDir.length());
      _ribDir.normalize();
      const taper = 1.05 - h0 * 0.72;
      _dummy.position.copy(_vecA);
      _dummy.quaternion.setFromUnitVectors(_up, _ribDir);
      _dummy.scale.set(taper, segLen * 1.04, taper);
      _dummy.updateMatrix();
      rachisSegs.setMatrixAt(k, _dummy.matrix);
    }
    rachisSegs.instanceMatrix.needsUpdate = true;
    rachisSegs.computeBoundingSphere();

    // Update 18 pairs of alternating secondary pinna midribs branching along rachis
    let ribIdx = 0;
    for (let p = 0; p < PINNA_PAIRS; p++) {
      const frac = p / (PINNA_PAIRS - 1);
      const hBase = 0.13 + frac * 0.76;
      const fy = hBase * 9.8;
      const fxCenter = Math.sin(hBase * 1.6) * 0.24;

      for (let side = 0; side < 2; side++) {
        const sSign = side === 0 ? 1 : -1;
        const hTip = Math.min(0.98, hBase + 0.065);
        const span = (1 - frac * 0.76) * 2.45 * (side === 0 ? 1.0 : 0.92);
        frondWorldPos(fxCenter, fy + side * 0.14, hBase, t, curl, spread, wind, _vecA);
        frondWorldPos(
          fxCenter + sSign * span,
          hTip * 9.8 + side * 0.14,
          hTip,
          t,
          curl,
          spread,
          wind,
          _vecB
        );
        _ribDir.copy(_vecB).sub(_vecA);
        const ribLen = Math.max(0.05, _ribDir.length());
        _ribDir.normalize();

        _dummy.position.copy(_vecA);
        _dummy.quaternion.setFromUnitVectors(_xAxis, _ribDir);
        const thick = 1.1 - frac * 0.55;
        _dummy.scale.set(ribLen, thick, thick);
        _dummy.updateMatrix();
        pinnaRibs.setMatrixAt(ribIdx++, _dummy.matrix);
      }
    }
    pinnaRibs.count = ribIdx;
    pinnaRibs.instanceMatrix.needsUpdate = true;
    pinnaRibs.computeBoundingSphere();
  }

  refreshColors(initialPalette);
  animateFern(0, initialValues);

  return {
    group,
    updateGeometry(values) {
      animateFern(0, values);
    },
    updatePalette(palette) {
      refreshColors(palette);
    },
    updateFrame(elapsed, _delta, values) {
      animateFern(elapsed, values);
      group.rotation.y = Math.sin(elapsed * 0.25) * 0.18;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Mandelbrot & Julia (3D Escape-Time Relief)
// ---------------------------------------------------------------------------
export function buildMandelbrot(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const GRID = 88;
  const geo = new THREE.PlaneGeometry(6.4, 6.4, GRID, GRID);
  geo.rotateX(-Math.PI / 2);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.45,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.14,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const maxIter = Math.max(12, Math.min(64, Math.round(values.iterations ?? 32)));
    const relief = values.relief ?? 1.35;
    const jMode = Math.max(0, Math.min(1, values.juliaMode ?? 0));
    const jRe = -0.74;
    const jIm = values.juliaIm ?? 0.27;
    const colAttr = geo.attributes.color as THREE.BufferAttribute;

    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const pz = posAttr.getZ(i);

      // Map world coords cleanly onto complex plane region
      const mapRe = px / 2.2 - 0.55 * (1 - jMode);
      const mapIm = pz / 2.2;

      let zx = mapRe * jMode;
      let zy = mapIm * jMode;
      const cx = mapRe * (1 - jMode) + jRe * jMode;
      const cy = mapIm * (1 - jMode) + jIm * jMode;

      let iter = 0;
      let zx2 = zx * zx;
      let zy2 = zy * zy;
      while (zx2 + zy2 <= 4.0 && iter < maxIter) {
        zy = 2 * zx * zy + cy;
        zx = zx2 - zy2 + cx;
        zx2 = zx * zx;
        zy2 = zy * zy;
        iter++;
      }

      let smooth = 0;
      if (iter < maxIter) {
        const logZn = Math.log(zx2 + zy2) * 0.5;
        const nu = Math.log(Math.max(1e-4, logZn / Math.LN2)) / Math.LN2;
        smooth = Math.max(0, Math.min(1, (iter + 1 - nu) / maxIter));
      } else {
        smooth = 1;
      }

      const h = (smooth === 1 ? 0.14 : Math.pow(smooth, 0.72) * 1.15) * relief - 0.35;
      posAttr.setY(i, h);

      sampleGrad(smooth === 1 ? 0.96 : 1 - smooth, palette, _colOut);
      if (smooth === 1) _colOut.multiplyScalar(0.32);
      colAttr.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geo.computeVertexNormals();
    mat.emissive.set(palette.mid);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(elapsed) {
      group.rotation.y = elapsed * 0.08;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Spirograph (Hypotrochoide + Rotierende Konstruktionskreise)
// ---------------------------------------------------------------------------
export function buildSpirograph(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.25,
    metalness: 0.58,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.28,
  });
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), mat);
  group.add(tube);

  const ringMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.wire),
    transparent: true,
    opacity: 0.32,
  });
  const outerRing = new THREE.LineLoop(new THREE.BufferGeometry(), ringMat);
  const innerRing = new THREE.LineLoop(new THREE.BufferGeometry(), ringMat);
  group.add(outerRing, innerRing);

  const tracerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.9,
  });
  const tracer = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 16), tracerMat);
  group.add(tracer);

  let maxTheta = Math.PI * 2;
  let outerRad = 2.6;
  let innerRad = 1.1;
  let penDist = 1.2;

  function makeCircleGeo(radius: number): THREE.BufferGeometry {
    const pts: THREE.Vector3[] = [];
    const segs = 64;
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    return new THREE.BufferGeometry().setFromPoints(pts);
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const R = Math.max(3, Math.round(values.outerR ?? 9));
    const r = Math.max(1, Math.min(R - 1, Math.round(values.innerR ?? 4)));
    const d = values.pen ?? 2.3;
    const scale = 3.1 / Math.max(R, R - r + d);

    outerRad = R * scale;
    innerRad = r * scale;
    penDist = d * scale;

    const periods = r / gcd(R, r);
    maxTheta = Math.PI * 2 * Math.min(12, periods);
    const samples = Math.min(720, Math.max(240, periods * 120));
    const pts: THREE.Vector3[] = [];

    for (let i = 0; i <= samples; i++) {
      const t = (i / samples) * maxTheta;
      const diff = outerRad - innerRad;
      const x = diff * Math.cos(t) + penDist * Math.cos((diff / innerRad) * t);
      const z = diff * Math.sin(t) - penDist * Math.sin((diff / innerRad) * t);
      const y = Math.sin(t * 2) * 0.24;
      pts.push(new THREE.Vector3(x, y, z));
    }

    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tubular = Math.min(820, samples);
    const radial = 6;
    const geo = new THREE.TubeGeometry(curve, tubular, 0.048, radial, true);
    applyTubeVertexColors(geo, palette, radial, tubular);
    tube.geometry.dispose();
    tube.geometry = geo;

    outerRing.geometry.dispose();
    outerRing.geometry = makeCircleGeo(outerRad);
    innerRing.geometry.dispose();
    innerRing.geometry = makeCircleGeo(innerRad);

    mat.emissive.set(palette.mid);
    ringMat.color.set(palette.wire);
    tracerMat.emissive.set(palette.core);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, null, tracer),
    updateGeometry: rebuild,
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.85;
      const t = elapsed * 0.85 * speed;
      const diff = outerRad - innerRad;
      innerRing.position.set(diff * Math.cos(t), 0, diff * Math.sin(t));
      const px = diff * Math.cos(t) + penDist * Math.cos((diff / innerRad) * t);
      const pz = diff * Math.sin(t) - penDist * Math.sin((diff / innerRad) * t);
      tracer.position.set(px, Math.sin(t * 2) * 0.24, pz);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Chladnische Klangfiguren (Standing Wave Plate + Resonant Sand)
// ---------------------------------------------------------------------------
export function buildChladni(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const GRID = 68;
  const plateGeo = new THREE.PlaneGeometry(5.6, 5.6, GRID, GRID);
  plateGeo.rotateX(-Math.PI / 2);
  const posAttr = plateGeo.attributes.position as THREE.BufferAttribute;
  const colAttr = new THREE.BufferAttribute(new Float32Array(posAttr.count * 3), 3);
  plateGeo.setAttribute('color', colAttr);

  const plateMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.45,
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.2,
    side: THREE.DoubleSide,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  group.add(plate);

  // Resonant sand motes concentrated precisely on zero-amplitude nodal lines
  const SAND_COUNT = 2400;
  const sandPositions = new Float32Array(SAND_COUNT * 3);
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPositions, 3));
  const sandMat = new THREE.PointsMaterial({
    color: new THREE.Color(initialPalette.core),
    size: 0.085,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sand = new THREE.Points(sandGeo, sandMat);
  group.add(sand);

  let seed = 9187;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const baseSandX = new Float32Array(SAND_COUNT);
  const baseSandZ = new Float32Array(SAND_COUNT);
  for (let i = 0; i < SAND_COUNT; i++) {
    baseSandX[i] = (rand() - 0.5) * 5.3;
    baseSandZ[i] = (rand() - 0.5) * 5.3;
  }

  function chladniVal(x: number, z: number, n: number, m: number): number {
    const ux = x / 2.8;
    const uz = z / 2.8;
    return (
      Math.cos(n * Math.PI * ux) * Math.cos(m * Math.PI * uz) -
      Math.cos(m * Math.PI * ux) * Math.cos(n * Math.PI * uz)
    );
  }

  function settleSand(values: Record<string, number>) {
    const n = Math.max(1, Math.round(values.modeN ?? 2));
    const m = Math.max(1, Math.round(values.modeM ?? 5));
    const sAttr = sandGeo.attributes.position as THREE.BufferAttribute;

    for (let i = 0; i < SAND_COUNT; i++) {
      let sx = baseSandX[i];
      let sz = baseSandZ[i];
      // Simple gradient descent onto nodal curve f(x,z) = 0
      for (let step = 0; step < 5; step++) {
        const f = chladniVal(sx, sz, n, m);
        const eps = 0.04;
        const gx = (chladniVal(sx + eps, sz, n, m) - f) / eps;
        const gz = (chladniVal(sx, sz + eps, n, m) - f) / eps;
        const norm = gx * gx + gz * gz + 0.08;
        sx = Math.max(-2.72, Math.min(2.72, sx - (f * gx) / norm * 0.22));
        sz = Math.max(-2.72, Math.min(2.72, sz - (f * gz) / norm * 0.22));
      }
      sAttr.setXYZ(i, sx, 0.06, sz);
    }
    sAttr.needsUpdate = true;
  }

  function updatePlate(t: number, values: Record<string, number>, palette: PaletteConfig) {
    const n = Math.max(1, Math.round(values.modeN ?? 2));
    const m = Math.max(1, Math.round(values.modeM ?? 5));
    const amp = values.amp ?? 0.55;
    const speed = values.speed ?? 0.85;
    const osc = Math.cos(t * 2.2 * speed);

    for (let i = 0; i < posAttr.count; i++) {
      const px = posAttr.getX(i);
      const pz = posAttr.getZ(i);
      const f = chladniVal(px, pz, n, m);
      posAttr.setY(i, f * amp * 0.45 * osc);
      const nodalGlow = 1 - Math.min(1, Math.abs(f) * 1.65);
      sampleGrad(1 - nodalGlow, palette, _colOut);
      if (nodalGlow < 0.35) _colOut.multiplyScalar(0.5);
      colAttr.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    plateGeo.computeVertexNormals();
  }

  settleSand(initialValues);
  updatePlate(0, initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      settleSand(values);
      updatePlate(0, values, palette);
    },
    updatePalette(palette, values) {
      sandMat.color.set(palette.core);
      plateMat.emissive.set(palette.outer);
      updatePlate(0, values, palette);
    },
    updateFrame(elapsed, _delta, values, palette) {
      updatePlate(elapsed, values, palette);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 10. Kleinsche Flasche (Figure-8 Immersion)
// ---------------------------------------------------------------------------
export function buildKlein(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const U_SEGS = 96;
  const V_SEGS = 52;
  const vertCount = (U_SEGS + 1) * (V_SEGS + 1);

  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  for (let i = 0; i < U_SEGS; i++) {
    for (let j = 0; j < V_SEGS; j++) {
      const a = i * (V_SEGS + 1) + j;
      const b = a + 1;
      const c = (i + 1) * (V_SEGS + 1) + j;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.58,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
    iridescence: 0.36,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.18,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.wireOpacity = 0.78;
  group.add(mesh);

  // Equator / self-intersection geodesic curves & meridian loop ribs
  const RING_COUNT = 12;
  const ringPts = new Float32Array(RING_COUNT * (V_SEGS + 1) * 2 * 3);
  const ringGeo = new THREE.BufferGeometry();
  ringGeo.setAttribute('position', new THREE.BufferAttribute(ringPts, 3));
  const ringMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.42,
  });
  const meridianLines = new THREE.LineSegments(ringGeo, ringMat);
  group.add(meridianLines);

  const GEO_SEGS = 180;
  const geoPts = new Float32Array((GEO_SEGS + 1) * 3);
  const geoCurveGeo = new THREE.BufferGeometry();
  geoCurveGeo.setAttribute('position', new THREE.BufferAttribute(geoPts, 3));
  const geoCurveMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.9,
  });
  const geodesicLine = new THREE.Line(geoCurveGeo, geoCurveMat);
  group.add(geodesicLine);

  // Orientation-reversing normal probe gliding along the non-orientable surface
  const probeGroup = new THREE.Group();
  const probeBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 0.04, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 0.8,
    })
  );
  const probeArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.44, 12),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.9,
    })
  );
  probeArrow.position.y = 0.24;
  probeGroup.add(probeBase, probeArrow);
  group.add(probeGroup);

  function evalKlein(
    u: number,
    v: number,
    R: number,
    twist: number,
    ripple: number,
    t: number,
    out: THREE.Vector3
  ) {
    const cu = Math.cos(u);
    const su = Math.sin(u);
    const cu2 = Math.cos(u * 0.5 * twist);
    const su2 = Math.sin(u * 0.5 * twist);
    const sv = Math.sin(v);
    const s2v = Math.sin(2 * v) * 0.5;
    const wave = Math.sin(u * 3 - t * 1.4) * ripple;
    const rad = R + cu2 * sv - su2 * s2v + wave;
    out.set(rad * cu, (su2 * sv + cu2 * s2v) * 1.65, rad * su);
  }

  const _kPos = new THREE.Vector3();
  const _kDu = new THREE.Vector3();
  const _kDv = new THREE.Vector3();
  const _kNorm = new THREE.Vector3();

  function refreshSurface(t: number, values: Record<string, number>, palette: PaletteConfig) {
    const R = values.radius ?? 2.35;
    const twist = values.twist ?? 1.0;
    const ripple = values.ripple ?? 0.12;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute;

    let idx = 0;
    for (let i = 0; i <= U_SEGS; i++) {
      const u = (i / U_SEGS) * Math.PI * 2;
      for (let j = 0; j <= V_SEGS; j++) {
        const v = (j / V_SEGS) * Math.PI * 2;
        evalKlein(u, v, R, twist, ripple, t, _kPos);
        pos.setXYZ(idx, _kPos.x, _kPos.y, _kPos.z);
        sampleGrad(0.5 + 0.5 * Math.sin(u + v * 0.5), palette, _colOut);
        col.setXYZ(idx, _colOut.r, _colOut.g, _colOut.b);
        idx++;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();

    // Update figure-8 cross-section meridian rings
    const rp = ringGeo.attributes.position as THREE.BufferAttribute;
    let rIdx = 0;
    for (let k = 0; k < RING_COUNT; k++) {
      const u = (k / RING_COUNT) * Math.PI * 2;
      for (let j = 0; j < V_SEGS; j++) {
        const v0 = (j / V_SEGS) * Math.PI * 2;
        const v1 = ((j + 1) / V_SEGS) * Math.PI * 2;
        evalKlein(u, v0, R, twist, ripple, t, _kDu);
        evalKlein(u, v1, R, twist, ripple, t, _kDv);
        rp.setXYZ(rIdx++, _kDu.x, _kDu.y, _kDu.z);
        rp.setXYZ(rIdx++, _kDv.x, _kDv.y, _kDv.z);
      }
    }
    rp.needsUpdate = true;

    // Update 2-cycle geodesic path
    const gp = geoCurveGeo.attributes.position as THREE.BufferAttribute;
    for (let s = 0; s <= GEO_SEGS; s++) {
      const u = (s / GEO_SEGS) * Math.PI * 4;
      const v = Math.PI * 0.5 + Math.sin(u * 0.5) * 0.25;
      evalKlein(u, v, R, twist, ripple, t, _kPos);
      gp.setXYZ(s, _kPos.x, _kPos.y, _kPos.z);
    }
    gp.needsUpdate = true;

    // Update non-orientable surface normal traveler (flips after one loop!)
    const uTrav = (t * 0.55) % (Math.PI * 4);
    const vTrav = Math.PI * 0.5;
    evalKlein(uTrav, vTrav, R, twist, ripple, t, _kPos);
    evalKlein(uTrav + 0.02, vTrav, R, twist, ripple, t, _kDu);
    evalKlein(uTrav, vTrav + 0.02, R, twist, ripple, t, _kDv);
    _kDu.sub(_kPos);
    _kDv.sub(_kPos);
    _kNorm.crossVectors(_kDu, _kDv).normalize();
    probeGroup.position.copy(_kPos);
    probeGroup.quaternion.setFromUnitVectors(_up, _kNorm);
  }

  refreshSurface(0, initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      refreshSurface(0, values, palette);
    },
    updatePalette(palette, values) {
      mat.emissive.set(palette.outer);
      ringMat.color.set(palette.core);
      geoCurveMat.color.set(palette.core);
      (probeBase.material as THREE.MeshStandardMaterial).color.set(palette.core);
      (probeBase.material as THREE.MeshStandardMaterial).emissive.set(palette.core);
      (probeArrow.material as THREE.MeshStandardMaterial).color.set(palette.core);
      (probeArrow.material as THREE.MeshStandardMaterial).emissive.set(palette.mid);
      refreshSurface(0, values, palette);
    },
    updateFrame(elapsed, _delta, values, palette) {
      const speed = values.speed ?? 0.65;
      refreshSurface(elapsed * speed, values, palette);
      group.rotation.y = elapsed * 0.14 * speed;
      group.rotation.x = Math.sin(elapsed * 0.11 * speed) * 0.2;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 11. Tesserakt (4D-Hyperwürfel mit stereografischer Projektion)
// ---------------------------------------------------------------------------
export function buildTesseract(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Exact 16 vertices of the 4D hypercube [-1, 1]^4
  const verts4D: Array<[number, number, number, number]> = [];
  for (let i = 0; i < 16; i++) {
    verts4D.push([
      i & 1 ? 1 : -1,
      i & 2 ? 1 : -1,
      i & 4 ? 1 : -1,
      i & 8 ? 1 : -1,
    ]);
  }
  // Exact 32 edges (pairs differing in exactly 1 bit)
  const edges: Array<[number, number]> = [];
  for (let i = 0; i < 16; i++) {
    for (let j = i + 1; j < 16; j++) {
      const diff = i ^ j;
      if (diff === 1 || diff === 2 || diff === 4 || diff === 8) {
        edges.push([i, j]);
      }
    }
  }

  // Exact 24 2D square faces of the hypercube (pairs of distinct coordinate axes)
  const faces2D: Array<[number, number, number, number]> = [];
  for (let a = 0; a < 4; a++) {
    for (let b = a + 1; b < 4; b++) {
      const otherAxes = [0, 1, 2, 3].filter((ax) => ax !== a && ax !== b);
      for (let m0 = 0; m0 < 2; m0++) {
        for (let m1 = 0; m1 < 2; m1++) {
          const base =
            (m0 << otherAxes[0]) | (m1 << otherAxes[1]);
          const v00 = base;
          const v10 = base | (1 << a);
          const v11 = base | (1 << a) | (1 << b);
          const v01 = base | (1 << b);
          faces2D.push([v00, v10, v11, v01]);
        }
      }
    }
  }

  // Dynamic translucent projection shadow faces (24 faces × 2 triangles × 3 vertices = 144 verts)
  const facePos = new Float32Array(faces2D.length * 6 * 3);
  const faceCol = new Float32Array(faces2D.length * 6 * 3);
  const faceGeo = new THREE.BufferGeometry();
  faceGeo.setAttribute('position', new THREE.BufferAttribute(facePos, 3));
  faceGeo.setAttribute('color', new THREE.BufferAttribute(faceCol, 3));
  const faceMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.16,
    roughness: 0.25,
    metalness: 0.35,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.userData.wireOpacity = 0.22;
  group.add(faceMesh);

  // 4D Rotation Plane Ring Markers (XW and YZ gimbals + W-axis projection ray)
  const xwPlaneRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.016, 8, 96),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity: 0.34,
    })
  );
  const yzPlaneRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.016, 8, 96),
    new THREE.MeshBasicMaterial({
      color: initialPalette.mid,
      transparent: true,
      opacity: 0.34,
    })
  );
  yzPlaneRing.rotation.y = Math.PI / 2;
  const wPlaneRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.012, 8, 96),
    new THREE.MeshBasicMaterial({
      color: initialPalette.wire,
      transparent: true,
      opacity: 0.24,
    })
  );
  wPlaneRing.rotation.x = Math.PI / 2;
  group.add(xwPlaneRing, yzPlaneRing, wPlaneRing);

  // 4D coordinate basis crosshairs (X, Y, Z, W projected rays)
  const axisGeo = new THREE.BufferGeometry();
  axisGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  const axisMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.45,
  });
  const axisLines = new THREE.LineSegments(axisGeo, axisMat);
  group.add(axisLines);

  const nodeGeo = new THREE.IcosahedronGeometry(0.145, 1);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.55,
  });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, 16);
  nodes.frustumCulled = false;
  group.add(nodes);

  const edgeGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 8);
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.72,
  });
  const edgeMeshes = new THREE.InstancedMesh(edgeGeo, edgeMat, edges.length);
  edgeMeshes.frustumCulled = false;
  group.add(edgeMeshes);

  const projected: THREE.Vector3[] = Array.from({ length: 16 }, () => new THREE.Vector3());
  const wDepths = new Float32Array(16);
  let activePal = initialPalette;

  function refreshColors(palette: PaletteConfig) {
    activePal = palette;
    for (let i = 0; i < 16; i++) {
      sampleGrad(i / 15, palette, _colOut);
      nodes.setColorAt(i, _colOut);
    }
    for (let i = 0; i < edges.length; i++) {
      sampleGrad((edges[i][0] + edges[i][1]) / 30, palette, _colOut);
      edgeMeshes.setColorAt(i, _colOut);
    }
    if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;
    if (edgeMeshes.instanceColor) edgeMeshes.instanceColor.needsUpdate = true;
    nodeMat.emissive.set(palette.core);
    edgeMat.emissive.set(palette.mid);
    (xwPlaneRing.material as THREE.MeshBasicMaterial).color.set(palette.core);
    (yzPlaneRing.material as THREE.MeshBasicMaterial).color.set(palette.mid);
    (wPlaneRing.material as THREE.MeshBasicMaterial).color.set(palette.wire);
    axisMat.color.set(palette.core);
  }

  function projectPoint(
    x0: number,
    y0: number,
    z0: number,
    w0: number,
    cXW: number,
    sXW: number,
    cYZ: number,
    sYZ: number,
    dist: number,
    out: THREE.Vector3
  ): number {
    const nx = x0 * cXW - w0 * sXW;
    const nw = x0 * sXW + w0 * cXW;
    const ny = y0 * cYZ - z0 * sYZ;
    const nz = y0 * sYZ + z0 * cYZ;
    const scale = 3.6 / Math.max(0.8, dist - nw);
    out.set(nx * scale, ny * scale, nz * scale);
    return nw;
  }

  function update4D(t: number, values: Record<string, number>) {
    const rotXW = (values.rotXW ?? 0.85) * t;
    const rotYZ = (values.rotYZ ?? 0.45) * t;
    const dist = values.distance ?? 3.4;

    const cXW = Math.cos(rotXW);
    const sXW = Math.sin(rotXW);
    const cYZ = Math.cos(rotYZ);
    const sYZ = Math.sin(rotYZ);

    for (let i = 0; i < 16; i++) {
      const [x, y, z, w] = verts4D[i];
      const nw = projectPoint(x, y, z, w, cXW, sXW, cYZ, sYZ, dist, projected[i]);
      wDepths[i] = nw;

      const nodeScale = 0.65 + (nw + 1) * 0.34;
      _dummy.position.copy(projected[i]);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(nodeScale);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i, _dummy.matrix);
    }

    for (let i = 0; i < edges.length; i++) {
      const [a, b] = edges[i];
      _vecA.copy(projected[a]);
      _vecB.copy(projected[b]);
      const len = _vecA.distanceTo(_vecB);
      _dummy.position.copy(_vecA).lerp(_vecB, 0.5);
      _vecB.sub(_vecA).normalize();
      _dummy.quaternion.setFromUnitVectors(_up, _vecB);
      const wThick = 0.72 + ((wDepths[a] + wDepths[b]) * 0.5 + 1.2) * 0.25;
      _dummy.scale.set(wThick, len, wThick);
      _dummy.updateMatrix();
      edgeMeshes.setMatrixAt(i, _dummy.matrix);
    }

    // Update 24 translucent shadow faces shaded by projected 4D w-depth
    const fPos = faceGeo.attributes.position as THREE.BufferAttribute;
    const fCol = faceGeo.attributes.color as THREE.BufferAttribute;
    let vIdx = 0;
    for (let f = 0; f < faces2D.length; f++) {
      const [i0, i1, i2, i3] = faces2D[f];
      const triIndices = [i0, i1, i2, i0, i2, i3];
      for (const ti of triIndices) {
        const p = projected[ti];
        fPos.setXYZ(vIdx, p.x, p.y, p.z);
        const wNorm = THREE.MathUtils.clamp((wDepths[ti] + 1.4) / 2.8, 0, 1);
        sampleGrad(1 - wNorm, activePal, _colOut);
        fCol.setXYZ(vIdx, _colOut.r, _colOut.g, _colOut.b);
        vIdx++;
      }
    }
    fPos.needsUpdate = true;
    fCol.needsUpdate = true;
    faceGeo.computeVertexNormals();

    // Update 4D basis vector crosshairs
    const axPos = axisGeo.attributes.position as THREE.BufferAttribute;
    const basis: Array<[number, number, number, number]> = [
      [1.2, 0, 0, 0],
      [0, 1.2, 0, 0],
      [0, 0, 1.2, 0],
      [0, 0, 0, 1.2],
    ];
    for (let b = 0; b < 4; b++) {
      const [bx, by, bz, bw] = basis[b];
      projectPoint(-bx, -by, -bz, -bw, cXW, sXW, cYZ, sYZ, dist, _vecA);
      projectPoint(bx, by, bz, bw, cXW, sXW, cYZ, sYZ, dist, _vecB);
      axPos.setXYZ(b * 2, _vecA.x, _vecA.y, _vecA.z);
      axPos.setXYZ(b * 2 + 1, _vecB.x, _vecB.y, _vecB.z);
    }
    axPos.needsUpdate = true;

    xwPlaneRing.rotation.z = rotXW;
    yzPlaneRing.rotation.x = rotYZ;

    nodes.instanceMatrix.needsUpdate = true;
    edgeMeshes.instanceMatrix.needsUpdate = true;
  }

  refreshColors(initialPalette);
  update4D(0.5, initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [nodes,0], [nodes,8]),
    updateGeometry(values) {
      update4D(0.5, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      update4D(0.5, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.75;
      update4D(0.5 + elapsed * speed * 0.85, values);
      group.rotation.y = elapsed * 0.12 * speed;
    },
    dispose() {
      disposeTree(group);
    },
  };
}
