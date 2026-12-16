import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';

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

function disposeTree(group: THREE.Group): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const drop = (m: THREE.Material | undefined) => {
    if (m && !seenMat.has(m)) {
      seenMat.add(m);
      m.dispose();
    }
  };
  group.traverse((obj) => {
    const o = obj as THREE.Mesh & THREE.Line & THREE.Points;
    if (o.geometry && !seenGeo.has(o.geometry)) {
      seenGeo.add(o.geometry);
      o.geometry.dispose();
    }
    if (o.material) {
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(drop);
    }
    drop(obj.userData?.__solidMaterial as THREE.Material | undefined);
    drop(obj.userData?.__wireMaterial as THREE.Material | undefined);
  });
}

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
  const SEGMENTS = 72;
  const CURVE_COUNT = 5;

  const baseGridMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.wire),
    transparent: true,
    opacity: 0.25,
  });
  // Minimal axis floor frame
  const floorVerts: number[] = [];
  for (let i = 0; i <= 10; i++) {
    const x = -4.2 + (i / 10) * 8.4;
    floorVerts.push(x, -1.6, -2.4, x, -1.6, 2.4);
  }
  for (let j = 0; j < CURVE_COUNT; j++) {
    const z = (j - 2) * 1.05;
    floorVerts.push(-4.2, -1.6, z, 4.2, -1.6, z);
  }
  const floorGeo = new THREE.BufferGeometry();
  floorGeo.setAttribute('position', new THREE.Float32BufferAttribute(floorVerts, 3));
  group.add(new THREE.LineSegments(floorGeo, baseGridMat));

  const tubeMeshes: THREE.Mesh[] = [];
  const curveMats: THREE.MeshStandardMaterial[] = [];
  const beaconMeshes: THREE.Mesh[] = [];
  const curvePaths: THREE.Vector3[][] = [];

  const beaconGeo = new THREE.SphereGeometry(0.14, 16, 16);
  const hueMix = [0.05, 0.28, 0.5, 0.72, 0.94];

  for (let c = 0; c < CURVE_COUNT; c++) {
    const mat = new THREE.MeshStandardMaterial({
      color: sampleGrad(hueMix[c], initialPalette, new THREE.Color()),
      emissive: sampleGrad(hueMix[c], initialPalette, new THREE.Color()),
      emissiveIntensity: 0.35 + (c === 0 ? 0.25 : 0),
      roughness: 0.28,
      metalness: 0.45,
    });
    curveMats.push(mat);

    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    tubeMeshes.push(mesh);
    group.add(mesh);

    const bMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: sampleGrad(hueMix[c], initialPalette, new THREE.Color()),
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.2,
    });
    const beacon = new THREE.Mesh(beaconGeo, bMat);
    beaconMeshes.push(beacon);
    group.add(beacon);
    curvePaths.push([]);
  }

  // Cap line representing logistic limit L
  const limitMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.4,
  });
  const limitGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.2, 1.5, -2.2),
    new THREE.Vector3(4.2, 1.5, -2.2),
    new THREE.Vector3(4.2, 1.5, 2.2),
    new THREE.Vector3(-4.2, 1.5, 2.2),
    new THREE.Vector3(-4.2, 1.5, -2.2),
  ]);
  const limitLine = new THREE.Line(limitGeo, limitMat);
  group.add(limitLine);

  function evalY(curveIdx: number, tNorm: number, rate: number, start: number, limit: number): number {
    const t = tNorm * 10; // t ∈ [0..10]
    let val = 0;
    if (curveIdx === 0) {
      // Exponentiell (clamped gracefully into viewport height)
      val = Math.min(limit * 1.35, start * Math.exp(rate * t));
    } else if (curveIdx === 1) {
      // Logistisch
      val = limit / (1 + ((limit - start) / Math.max(0.1, start)) * Math.exp(-rate * 1.6 * t));
    } else if (curveIdx === 2) {
      // Gompertz (asymmetrische S-Kurve)
      const b = Math.log(Math.max(1.2, limit / Math.max(0.1, start)));
      val = limit * Math.exp(-b * Math.exp(-rate * 1.15 * t));
    } else if (curveIdx === 3) {
      // Linear
      val = start + rate * 3.8 * t;
    } else {
      // Logarithmisch
      val = start + Math.log(1 + t * (1 + rate * 3)) * 2.2;
    }
    const maxScale = Math.max(10, limit * 1.25);
    return -1.55 + Math.min(1.18, val / maxScale) * 4.4;
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const rate = values.rate ?? 0.32;
    const start = values.start ?? 1.0;
    const limit = values.limit ?? 14;

    const maxScale = Math.max(10, limit * 1.25);
    const limY = -1.55 + (limit / maxScale) * 4.4;
    const pos = limitGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, limY);
    }
    pos.needsUpdate = true;

    for (let c = 0; c < CURVE_COUNT; c++) {
      const z = (c - 2) * 1.05;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= SEGMENTS; i++) {
        const u = i / SEGMENTS;
        const x = -4.2 + u * 8.4;
        const y = evalY(c, u, rate, start, limit);
        pts.push(new THREE.Vector3(x, y, z));
      }
      curvePaths[c] = pts;

      const curve = new THREE.CatmullRomCurve3(pts);
      const nextGeo = new THREE.TubeGeometry(curve, 96, 0.068, 8, false);
      tubeMeshes[c].geometry.dispose();
      tubeMeshes[c].geometry = nextGeo;

      sampleGrad(hueMix[c], palette, _colOut);
      curveMats[c].color.copy(_colOut);
      curveMats[c].emissive.copy(_colOut);
      (beaconMeshes[c].material as THREE.MeshStandardMaterial).emissive.copy(_colOut);
    }
    baseGridMat.color.set(palette.wire);
    limitMat.color.set(palette.core);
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
        }
      }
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
  const MAX_PRIMES = 600;
  const pillarGeo = new THREE.BoxGeometry(1, 1, 1);
  pillarGeo.translate(0, 0.5, 0);

  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.6,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.28,
  });
  const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, MAX_PRIMES);
  pillars.frustumCulled = false;
  group.add(pillars);

  const spiralLineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.wire),
    transparent: true,
    opacity: 0.24,
  });
  let spiralLine: THREE.Line | null = null;

  interface PrimeMeta {
    x: number;
    z: number;
    dist: number;
    normVal: number;
  }
  let primeData: PrimeMeta[] = [];
  let cellSize = 0.2;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const size = Math.max(15, Math.min(51, Math.round(values.size ?? 35)));
    const total = size * size;
    cellSize = 6.2 / size;
    primeData = [];

    const linePts: number[] = [];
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

      if (isPrime(n) && primeData.length < MAX_PRIMES) {
        primeData.push({
          x: wx,
          z: wz,
          dist: Math.hypot(wx, wz),
          normVal: n / total,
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

    pillars.count = primeData.length;
    for (let i = 0; i < primeData.length; i++) {
      sampleGrad(1 - primeData[i].normVal * 0.85, palette, _colOut);
      pillars.setColorAt(i, _colOut);
    }
    if (pillars.instanceColor) pillars.instanceColor.needsUpdate = true;
    pillarMat.emissive.set(palette.mid);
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
      const h = (0.28 + (1 - p.normVal * 0.45) * 0.9 + wave * 0.65) * heightScale;
      _dummy.position.set(p.x, 0, p.z);
      _dummy.rotation.set(0, p.dist * twist * 0.35, 0);
      _dummy.scale.set(w, h, w);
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
      if (playing) {
        const sub = 4;
        const dt = (delta * speed * 1.15) / sub;
        for (let s = 0; s < sub; s++) {
          stepRK4(dt, L2, m2, g);
        }
      }
      refreshMeshes(palette, L2);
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
  const leafGeo = new THREE.OctahedronGeometry(0.055, 0);
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.25,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.32,
  });
  const mesh = new THREE.InstancedMesh(leafGeo, leafMat, MAX_PTS);
  mesh.frustumCulled = false;
  group.add(mesh);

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

  function refreshColors(palette: PaletteConfig) {
    for (let i = 0; i < MAX_PTS; i++) {
      sampleGrad(1 - basePts[i].h * 0.85, palette, _colOut);
      mesh.setColorAt(i, _colOut);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    leafMat.emissive.set(palette.mid);
  }

  function animateFern(t: number, values: Record<string, number>) {
    const count = Math.max(400, Math.min(MAX_PTS, Math.round(values.density ?? 2400)));
    const curl = values.curl ?? 0.55;
    const spread = values.spread ?? 1.05;
    const wind = values.wind ?? 0.65;

    mesh.count = count;
    for (let i = 0; i < count; i++) {
      const p = basePts[i];
      const sway = Math.sin(t * 1.15 + p.h * 2.5) * 0.18 * wind * p.h * p.h;
      const wx = p.x * 0.62 * spread + sway;
      const wy = p.y * 0.62 - 2.7;
      const wz = curl * p.h * p.h * 1.6 + Math.abs(p.x) * 0.16;
      const s = 0.68 + (1 - p.h) * 0.65;
      _dummy.position.set(wx, wy, wz);
      _dummy.rotation.set(p.h * 0.6, p.x * 0.4, sway * 0.5);
      _dummy.scale.set(s, s * 1.25, s * 0.65);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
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
  const U_SEGS = 76;
  const V_SEGS = 42;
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

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.62,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.16,
  });
  const mesh = new THREE.Mesh(geo, mat);
  group.add(mesh);

  function refreshSurface(t: number, values: Record<string, number>, palette: PaletteConfig) {
    const R = values.radius ?? 2.35;
    const twist = values.twist ?? 1.0;
    const ripple = values.ripple ?? 0.12;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute;

    let idx = 0;
    for (let i = 0; i <= U_SEGS; i++) {
      const u = (i / U_SEGS) * Math.PI * 2;
      const cu = Math.cos(u);
      const su = Math.sin(u);
      const cu2 = Math.cos(u * 0.5 * twist);
      const su2 = Math.sin(u * 0.5 * twist);
      for (let j = 0; j <= V_SEGS; j++) {
        const v = (j / V_SEGS) * Math.PI * 2;
        const sv = Math.sin(v);
        const s2v = Math.sin(2 * v) * 0.5;
        const wave = Math.sin(u * 3 - t * 1.4) * ripple;
        const rad = R + cu2 * sv - su2 * s2v + wave;
        const x = rad * cu;
        const z = rad * su;
        const y = (su2 * sv + cu2 * s2v) * 1.65;
        pos.setXYZ(idx, x, y, z);
        sampleGrad(0.5 + 0.5 * Math.sin(u + v * 0.5), palette, _colOut);
        col.setXYZ(idx, _colOut.r, _colOut.g, _colOut.b);
        idx++;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    geo.computeVertexNormals();
  }

  refreshSurface(0, initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      refreshSurface(0, values, palette);
    },
    updatePalette(palette, values) {
      mat.emissive.set(palette.outer);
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

  const nodeGeo = new THREE.SphereGeometry(0.14, 16, 16);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.4,
    roughness: 0.18,
    metalness: 0.45,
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

  function refreshColors(palette: PaletteConfig) {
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
      let [x, y, z, w] = verts4D[i];
      // Rotate in XW plane
      const nx = x * cXW - w * sXW;
      const nw = x * sXW + w * cXW;
      x = nx;
      w = nw;
      // Rotate in YZ plane
      const ny = y * cYZ - z * sYZ;
      const nz = y * sYZ + z * cYZ;
      y = ny;
      z = nz;

      const scale = 3.6 / Math.max(0.8, dist - w);
      projected[i].set(x * scale, y * scale, z * scale);

      const nodeScale = 0.65 + (w + 1) * 0.34;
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
      _dummy.scale.set(1, len, 1);
      _dummy.updateMatrix();
      edgeMeshes.setMatrixAt(i, _dummy.matrix);
    }

    nodes.instanceMatrix.needsUpdate = true;
    edgeMeshes.instanceMatrix.needsUpdate = true;
  }

  refreshColors(initialPalette);
  update4D(0.5, initialValues);

  return {
    group,
    updateGeometry(values) {
      update4D(0.5, values);
    },
    updatePalette(palette) {
      refreshColors(palette);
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
