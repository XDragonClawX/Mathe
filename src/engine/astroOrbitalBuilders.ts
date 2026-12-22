import { trackLandmarks } from './lessonAnchors';
import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';
import { disposeObjectTree } from './builderShared';

const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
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

function applyTubeColors(
  geo: THREE.TubeGeometry,
  palette: PaletteConfig,
  radialSegs: number,
  tubularSegs: number
): void {
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    sampleGrad(t, palette, _colOut);
    for (let j = 0; j <= radialSegs; j++) {
      const idx = i * (radialSegs + 1) + j;
      if (idx < count) {
        cols[idx * 3] = _colOut.r;
        cols[idx * 3 + 1] = _colOut.g;
        cols[idx * 3 + 2] = _colOut.b;
      }
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
}

function seededRand(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 1000000) / 1000000;
  };
}

function createHaloSprite(colorHex: string, radius: number, opacity: number): THREE.Mesh {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 14),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  return mesh;
}

// ---------------------------------------------------------------------------
// 1. Dreikörperproblem (Periodische Achterbahn & Chaotische Störung)
// ---------------------------------------------------------------------------
export function buildThreeBody(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const TRAIL_LEN = 140;

  // Orbital reference ring + barycenter crosshair
  const refRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.65, 0.012, 6, 96),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.28 })
  );
  refRing.rotation.x = Math.PI / 2;
  group.add(refRing);

  const baryMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.08, 0),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, wireframe: true, transparent: true, opacity: 0.7 })
  );
  group.add(baryMarker);

  const bodyGeo = new THREE.SphereGeometry(0.21, 20, 16);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.45,
  });
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, 3);
  bodies.frustumCulled = false;
  bodies.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(9), 3);
  bodies.userData.wireOpacity = 0.92;
  group.add(bodies);

  // Luminous atmospheric coronas around each body
  const coronas: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const halo = createHaloSprite(initialPalette.core, 0.36, 0.24);
    coronas.push(halo);
    group.add(halo);
  }

  // Dynamic gravitational interaction triangle connecting the 3 masses
  const tetherPos = new Float32Array(6 * 3);
  const tetherGeo = new THREE.BufferGeometry();
  tetherGeo.setAttribute('position', new THREE.BufferAttribute(tetherPos, 3));
  const tethers = new THREE.LineSegments(
    tetherGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.34 })
  );
  tethers.frustumCulled = false;
  group.add(tethers);

  const trails: THREE.Line[] = [];
  const trailBufs: Float32Array[] = [];
  for (let i = 0; i < 3; i++) {
    const buf = new Float32Array(TRAIL_LEN * 3);
    trailBufs.push(buf);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.85 })
    );
    line.frustumCulled = false;
    trails.push(line);
    group.add(line);
  }

  interface B3 {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    ax: number;
    ay: number;
    az: number;
    m: number;
  }

  let state: B3[] = [];
  let lastSig = '';

  function reset(v: Record<string, number>, pal: PaletteConfig): void {
    const ratio = v.massRatio ?? 1.0;
    const perturb = v.perturb ?? 0.04;
    lastSig = `${ratio.toFixed(2)}|${perturb.toFixed(2)}`;

    const S = 2.1;
    const vx0 = 0.466203685 * 1.42;
    const vy0 = 0.43236573 * 1.42;
    state = [
      { x: 0.97000436 * S, y: -0.24308753 * S, z: perturb * 0.6, vx: vx0, vy: vy0, vz: perturb * 0.35, ax: 0, ay: 0, az: 0, m: ratio },
      { x: -0.97000436 * S, y: 0.24308753 * S, z: -perturb * 0.6, vx: vx0, vy: vy0, vz: -perturb * 0.2, ax: 0, ay: 0, az: 0, m: 1.0 },
      { x: 0, y: 0, z: perturb * 0.2, vx: -2 * vx0 + perturb * 0.4, vy: -2 * vy0, vz: -perturb * 0.15, ax: 0, ay: 0, az: 0, m: 1.0 / Math.max(0.5, ratio * 0.2 + 0.8) },
    ];
    for (let i = 0; i < 3; i++) {
      const b = state[i];
      const buf = trailBufs[i];
      for (let t = 0; t < TRAIL_LEN; t++) {
        buf[t * 3] = b.x;
        buf[t * 3 + 1] = b.y;
        buf[t * 3 + 2] = b.z;
      }
      sampleGrad(i / 2, pal, _colOut);
      (trails[i].material as THREE.LineBasicMaterial).color.copy(_colOut);
    }
  }

  function step(dt: number, G: number): void {
    const eps2 = 0.08;
    const compute = () => {
      for (let i = 0; i < 3; i++) {
        state[i].ax = -state[i].x * 0.03;
        state[i].ay = -state[i].y * 0.03;
        state[i].az = -state[i].z * 0.03;
      }
      for (let i = 0; i < 3; i++) {
        for (let j = i + 1; j < 3; j++) {
          const dx = state[j].x - state[i].x;
          const dy = state[j].y - state[i].y;
          const dz = state[j].z - state[i].z;
          const d2 = dx * dx + dy * dy + dz * dz + eps2;
          const inv = (G * 3.6) / (d2 * Math.sqrt(d2));
          state[i].ax += dx * inv * state[j].m;
          state[i].ay += dy * inv * state[j].m;
          state[i].az += dz * inv * state[j].m;
          state[j].ax -= dx * inv * state[i].m;
          state[j].ay -= dy * inv * state[i].m;
          state[j].az -= dz * inv * state[i].m;
        }
      }
    };
    compute();
    for (let i = 0; i < 3; i++) {
      state[i].vx += 0.5 * state[i].ax * dt;
      state[i].vy += 0.5 * state[i].ay * dt;
      state[i].vz += 0.5 * state[i].az * dt;
      state[i].x += state[i].vx * dt;
      state[i].y += state[i].vy * dt;
      state[i].z += state[i].vz * dt;
    }
    compute();
    for (let i = 0; i < 3; i++) {
      state[i].vx += 0.5 * state[i].ax * dt;
      state[i].vy += 0.5 * state[i].ay * dt;
      state[i].vz += 0.5 * state[i].az * dt;
    }
  }

  function sync(pal: PaletteConfig, pushTrail: boolean): void {
    (refRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (baryMarker.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (tethers.material as THREE.LineBasicMaterial).color.set(pal.wire);

    let bx = 0;
    let by = 0;
    let bz = 0;
    let totalM = 0;

    for (let i = 0; i < 3; i++) {
      const b = state[i];
      const sc = 0.82 + b.m * 0.28;
      _dummy.position.set(b.x, b.y, b.z);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      bodies.setMatrixAt(i, _dummy.matrix);
      sampleGrad(i / 2, pal, _colOut);
      bodies.setColorAt(i, _colOut);

      coronas[i].position.set(b.x, b.y, b.z);
      coronas[i].scale.setScalar(sc);
      (coronas[i].material as THREE.MeshBasicMaterial).color.copy(_colOut);

      bx += b.x * b.m;
      by += b.y * b.m;
      bz += b.z * b.m;
      totalM += b.m;

      if (pushTrail) {
        const buf = trailBufs[i];
        buf.copyWithin(3, 0, (TRAIL_LEN - 1) * 3);
        buf[0] = b.x;
        buf[1] = b.y;
        buf[2] = b.z;
        trails[i].geometry.attributes.position.needsUpdate = true;
      }
      (trails[i].material as THREE.LineBasicMaterial).color.copy(_colOut);
    }

    baryMarker.position.set(bx / totalM, by / totalM, bz / totalM);

    const tp = tetherGeo.attributes.position as THREE.BufferAttribute;
    tp.setXYZ(0, state[0].x, state[0].y, state[0].z);
    tp.setXYZ(1, state[1].x, state[1].y, state[1].z);
    tp.setXYZ(2, state[1].x, state[1].y, state[1].z);
    tp.setXYZ(3, state[2].x, state[2].y, state[2].z);
    tp.setXYZ(4, state[2].x, state[2].y, state[2].z);
    tp.setXYZ(5, state[0].x, state[0].y, state[0].z);
    tp.needsUpdate = true;

    bodies.instanceMatrix.needsUpdate = true;
    if (bodies.instanceColor) bodies.instanceColor.needsUpdate = true;
  }

  reset(initialValues, initialPalette);
  for (let w = 0; w < 24; w++) {
    step(0.015, initialValues.gravity ?? 1.0);
    sync(initialPalette, true);
  }

  return {
    group,
    getLessonAnchors: trackLandmarks(group, coronas[0], coronas[1], coronas[2]),
    updateGeometry(v, p) {
      const sig = `${(v.massRatio ?? 1).toFixed(2)}|${(v.perturb ?? 0.04).toFixed(2)}`;
      if (sig !== lastSig) reset(v, p);
      sync(p, false);
    },
    updatePalette(p) {
      sync(p, false);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (!playing) return;
      const dt = Math.min(0.03, delta * (v.speed ?? 1.0)) / 4;
      const G = v.gravity ?? 1.0;
      for (let s = 0; s < 4; s++) step(dt, G);
      // Numerisch entgleist (NaN/Unendlich)? Neu starten statt einzufrieren.
      if (state.some((b) => !Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz))) {
        reset(v, p);
      }
      sync(p, true);
      group.rotation.y += delta * 0.14;
      baryMarker.rotation.y += delta * 1.4;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Lagrange-Punkte & Effektives Gravitationspotential
// ---------------------------------------------------------------------------
export function buildLagrange(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SEG = 72;

  const surfGeo = new THREE.BufferGeometry();
  const verts = new Float32Array((SEG + 1) * (SEG + 1) * 3);
  const cols = new Float32Array((SEG + 1) * (SEG + 1) * 3);
  const idx: number[] = [];
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j;
      idx.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2);
    }
  }
  surfGeo.setIndex(idx);
  surfGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  surfGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const surfMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.42,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.84,
  });
  const surfMesh = new THREE.Mesh(surfGeo, surfMat);
  surfMesh.userData.wireOpacity = 0.85;
  group.add(surfMesh);

  const wireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  group.add(new THREE.Mesh(surfGeo, wireMat));

  // Primary, Secondary, halos & orbital path
  const m1Mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 18, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const m2Mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 14),
    new THREE.MeshStandardMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.55,
      roughness: 0.32,
    })
  );
  const m1Halo = createHaloSprite(initialPalette.core, 0.38, 0.25);
  group.add(m1Mesh, m2Mesh, m1Halo);

  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.4, 0.012, 6, 96),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.45 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.y = 0.45;
  group.add(orbitRing);

  // Trojan 60-degree triangle lines connecting M1, M2, L4, L5
  const triPos = new Float32Array(12 * 3);
  const triGeo = new THREE.BufferGeometry();
  triGeo.setAttribute('position', new THREE.BufferAttribute(triPos, 3));
  const triLines = new THREE.LineSegments(
    triGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.42 })
  );
  group.add(triLines);

  const lGeo = new THREE.OctahedronGeometry(0.12, 0);
  const lMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.core,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const lPoints = new THREE.InstancedMesh(lGeo, lMat, 5);
  lPoints.frustumCulled = false;
  group.add(lPoints);

  // Vertical stem pillars + halo rings on L1..L5
  const stemPos = new Float32Array(10 * 3);
  const stemGeo = new THREE.BufferGeometry();
  stemGeo.setAttribute('position', new THREE.BufferAttribute(stemPos, 3));
  const stemLines = new THREE.LineSegments(
    stemGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.55 })
  );
  group.add(stemLines);

  const lRingGeo = new THREE.TorusGeometry(0.19, 0.012, 6, 28);
  lRingGeo.rotateX(Math.PI / 2);
  const lRings = new THREE.InstancedMesh(
    lRingGeo,
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.75 }),
    5
  );
  lRings.frustumCulled = false;
  group.add(lRings);

  function potAt(x: number, z: number, mu: number, depth: number): number {
    const x1 = -mu * 2.4;
    const x2 = (1 - mu) * 2.4;
    const r1 = Math.sqrt((x - x1) ** 2 + z * z + 0.14);
    const r2 = Math.sqrt((x - x2) ** 2 + z * z + 0.08);
    const r2sq = x * x + z * z;
    const phi = -((1 - mu) * 2.2) / r1 - (mu * 1.8) / r2 - 0.12 * r2sq;
    return Math.max(-2.35, Math.min(1.4, phi * depth + 1.05));
  }

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const mu = v.mu ?? 0.16;
    const depth = v.depth ?? 1.05;
    wireMat.color.set(pal.wire);
    (m1Mesh.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (m1Mesh.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (m2Mesh.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (m2Mesh.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (m1Halo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (orbitRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (triLines.material as THREE.LineBasicMaterial).color.set(pal.core);
    (stemLines.material as THREE.LineBasicMaterial).color.set(pal.core);
    (lRings.material as THREE.MeshBasicMaterial).color.set(pal.core);
    lMat.color.set(pal.core);
    lMat.emissive.set(pal.core);

    const pos = surfGeo.attributes.position as THREE.BufferAttribute;
    const col = surfGeo.attributes.color as THREE.BufferAttribute;
    let ptr = 0;
    for (let i = 0; i <= SEG; i++) {
      const x = -3.8 + (i / SEG) * 7.6;
      for (let j = 0; j <= SEG; j++) {
        const z = -3.8 + (j / SEG) * 7.6;
        const y = potAt(x, z, mu, depth);
        sampleGrad(1 - Math.max(0, Math.min(1, (y + 2.2) / 3.4)), pal, _colOut);
        pos.array[ptr] = x;
        pos.array[ptr + 1] = y;
        pos.array[ptr + 2] = z;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    surfGeo.computeVertexNormals();

    const x1 = -mu * 2.4;
    const x2 = (1 - mu) * 2.4;
    const y1 = potAt(x1, 0, mu, depth);
    const y2 = potAt(x2, 0, mu, depth);
    m1Mesh.position.set(x1, y1 + 0.34, 0);
    m1Halo.position.copy(m1Mesh.position);
    m2Mesh.position.set(x2, y2 + 0.28, 0);

    orbitRing.position.set(x1, 0.42, 0);
    orbitRing.scale.setScalar((x2 - x1) / 2.4);

    const hill = Math.cbrt(mu / 3) * 2.4;
    const coords: Array<[number, number]> = [
      [x2 - hill, 0],
      [x2 + hill, 0],
      [-2.4 * (1 - (5 * mu) / 12), 0],
      [(0.5 - mu) * 2.4, Math.sqrt(3) * 1.2],
      [(0.5 - mu) * 2.4, -Math.sqrt(3) * 1.2],
    ];

    const sp = stemGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < 5; k++) {
      const [lx, lz] = coords[k];
      const ly = potAt(lx, lz, mu, depth);
      _dummy.position.set(lx, ly + 0.36, lz);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      lPoints.setMatrixAt(k, _dummy.matrix);
      lRings.setMatrixAt(k, _dummy.matrix);
      sp.setXYZ(k * 2, lx, ly, lz);
      sp.setXYZ(k * 2 + 1, lx, ly + 0.36, lz);
    }
    lPoints.instanceMatrix.needsUpdate = true;
    lRings.instanceMatrix.needsUpdate = true;
    sp.needsUpdate = true;

    const l4y = potAt(coords[3][0], coords[3][1], mu, depth) + 0.36;
    const l5y = potAt(coords[4][0], coords[4][1], mu, depth) + 0.36;
    const tp = triGeo.attributes.position as THREE.BufferAttribute;
    tp.setXYZ(0, x1, y1 + 0.34, 0);
    tp.setXYZ(1, coords[3][0], l4y, coords[3][1]);
    tp.setXYZ(2, coords[3][0], l4y, coords[3][1]);
    tp.setXYZ(3, x2, y2 + 0.28, 0);
    tp.setXYZ(4, x1, y1 + 0.34, 0);
    tp.setXYZ(5, coords[4][0], l5y, coords[4][1]);
    tp.setXYZ(6, coords[4][0], l5y, coords[4][1]);
    tp.setXYZ(7, x2, y2 + 0.28, 0);
    tp.setXYZ(8, x1, y1 + 0.34, 0);
    tp.setXYZ(9, x2, y2 + 0.28, 0);
    tp.setXYZ(10, coords[3][0], l4y, coords[3][1]);
    tp.setXYZ(11, coords[4][0], l5y, coords[4][1]);
    tp.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [lPoints,3], null, [lPoints,4], m1Mesh, m2Mesh),
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        group.rotation.y += delta * 0.26 * (v.omega ?? 0.85);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Bahnresonanzen — Symmetrische Resonanz-Choreographie
// ---------------------------------------------------------------------------
export function buildResonance(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_PLANETS = 4;
  const MAX_CHORDS = 128;

  const starMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 18),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  starMesh.userData.wireOpacity = 0.9;
  const starHalo = createHaloSprite(initialPalette.core, 0.56, 0.28);
  group.add(starMesh, starHalo);

  const ringsGroup = new THREE.Group();
  group.add(ringsGroup);

  const planetGeo = new THREE.SphereGeometry(0.14, 16, 14);
  const planetMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0.35 });
  const planetsMesh = new THREE.InstancedMesh(planetGeo, planetMat, MAX_PLANETS);
  planetsMesh.frustumCulled = false;
  planetsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PLANETS * 3), 3);
  group.add(planetsMesh);

  // Subtle orbital halo rings around each planet
  const planetHaloGeo = new THREE.TorusGeometry(0.22, 0.012, 6, 28);
  planetHaloGeo.rotateX(Math.PI / 2);
  const planetHalos = new THREE.InstancedMesh(
    planetHaloGeo,
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.55 }),
    MAX_PLANETS
  );
  planetHalos.frustumCulled = false;
  group.add(planetHalos);

  // Live conjunction chord linking planet 0 & planet 1
  const liveChordGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(),
  ]);
  const liveChord = new THREE.Line(
    liveChordGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.92 })
  );
  group.add(liveChord);

  // Geometric resonance chords connecting planet 1 & 2 over orbital cycles
  const chordVerts = new Float32Array(MAX_CHORDS * 6);
  const chordGeo = new THREE.BufferGeometry();
  chordGeo.setAttribute('position', new THREE.BufferAttribute(chordVerts, 3));
  const chordMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.42,
  });
  const chords = new THREE.LineSegments(chordGeo, chordMat);
  group.add(chords);

  // Outer degree ticks
  const tickPos = new Float32Array(24 * 6);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r0 = i % 2 === 0 ? 3.65 : 3.74;
    tickPos[i * 6] = Math.cos(a) * r0;
    tickPos[i * 6 + 1] = 0;
    tickPos[i * 6 + 2] = Math.sin(a) * r0;
    tickPos[i * 6 + 3] = Math.cos(a) * 3.88;
    tickPos[i * 6 + 4] = 0;
    tickPos[i * 6 + 5] = Math.sin(a) * 3.88;
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute('position', new THREE.BufferAttribute(tickPos, 3));
  const ticks = new THREE.LineSegments(
    tickGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.4 })
  );
  group.add(ticks);

  const RADII = [1.15, 1.95, 2.75, 3.45];
  let phase = 0;
  let innerRate = 1;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const p = Math.max(1, Math.round(v.ratioA ?? 2));
    const q = Math.max(p + 1, Math.round(v.ratioB ?? 3));
    const count = Math.max(2, Math.min(4, Math.round(v.planets ?? 3)));

    (starMesh.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (starMesh.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (starHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (planetHalos.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (liveChord.material as THREE.LineBasicMaterial).color.set(pal.core);
    (ticks.material as THREE.LineBasicMaterial).color.set(pal.wire);
    chordMat.color.set(pal.core);

    while (ringsGroup.children.length > 0) {
      const c = ringsGroup.children[0] as THREE.Mesh;
      ringsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }
    for (let i = 0; i < count; i++) {
      const g = new THREE.TorusGeometry(RADII[i], 0.016, 6, 84);
      g.rotateX(Math.PI / 2);
      sampleGrad(i / Math.max(1, count - 1), pal, _colOut);
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: _colOut.clone(), transparent: true, opacity: 0.52 })
      );
      ringsGroup.add(m);
    }

    const pos = chordGeo.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < MAX_CHORDS; k++) {
      const t = (k / MAX_CHORDS) * Math.PI * 2 * p;
      const a1 = t * (q / p);
      const a2 = t;
      pos.setXYZ(k * 2, Math.cos(a1) * RADII[0], 0, Math.sin(a1) * RADII[0]);
      pos.setXYZ(k * 2 + 1, Math.cos(a2) * RADII[1], 0, Math.sin(a2) * RADII[1]);
    }
    pos.needsUpdate = true;
  }

  function updatePlanets(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const p = Math.max(1, Math.round(v.ratioA ?? 2));
    const q = Math.max(p + 1, Math.round(v.ratioB ?? 3));
    const count = Math.max(2, Math.min(4, Math.round(v.planets ?? 3)));
    planetsMesh.count = count;
    planetHalos.count = count;

    const omegas = [q / p, 1.0, p / q, (p * 0.65) / q];
    innerRate = omegas[0];
    for (let i = 0; i < count; i++) {
      const ang = tPhase * omegas[i];
      const r = RADII[i];
      _dummy.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      planetsMesh.setMatrixAt(i, _dummy.matrix);
      planetHalos.setMatrixAt(i, _dummy.matrix);
      sampleGrad(i / Math.max(1, count - 1), pal, _colOut);
      planetsMesh.setColorAt(i, _colOut);
    }
    const a0 = tPhase * omegas[0];
    const a1 = tPhase * omegas[1];
    const lcp = liveChordGeo.attributes.position as THREE.BufferAttribute;
    lcp.setXYZ(0, Math.cos(a0) * RADII[0], 0, Math.sin(a0) * RADII[0]);
    lcp.setXYZ(1, Math.cos(a1) * RADII[1], 0, Math.sin(a1) * RADII[1]);
    lcp.needsUpdate = true;

    planetsMesh.instanceMatrix.needsUpdate = true;
    planetHalos.instanceMatrix.needsUpdate = true;
    if (planetsMesh.instanceColor) planetsMesh.instanceColor.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  updatePlanets(initialValues, initialPalette, 0);
  group.rotation.x = 0.25;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [planetsMesh,0], [planetsMesh,1]),
    updateGeometry(v, p) {
      rebuild(v, p);
      updatePlanets(v, p, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
      updatePlanets(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * 1.15 * (v.speed ?? 0.9);
      }
      updatePlanets(v, p, phase);
    },
    audioInstances: planetsMesh,
    reportOrbits(emit) { emit(phase, innerRate); },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Periheldrehung — Relativistische Rosettenbahn
// ---------------------------------------------------------------------------
export function buildPrecession(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 18),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  star.userData.wireOpacity = 0.9;
  const starHalo = createHaloSprite(initialPalette.core, 0.56, 0.28);
  group.add(star, starHalo);

  // Outer celestial reference circle + apsis vector line
  const refRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.85, 0.012, 6, 96),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.28 })
  );
  refRing.rotation.x = Math.PI / 2;
  group.add(refRing);

  const apsisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(3.85, 0, 0),
  ]);
  const apsisLine = new THREE.Line(
    apsisGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.72 })
  );
  group.add(apsisLine);

  const periMarker = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.11, 0),
    new THREE.MeshBasicMaterial({ color: initialPalette.core })
  );
  group.add(periMarker);

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 14),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, emissive: initialPalette.core, emissiveIntensity: 0.5, roughness: 0.3 })
  );
  const planetHalo = createHaloSprite(initialPalette.core, 0.28, 0.28);
  group.add(planet, planetHalo);

  const curveGroup = new THREE.Group();
  group.add(curveGroup);

  let phase = 0;

  function orbitPoint(theta: number, e: number, shift: number, target: THREE.Vector3): void {
    const p = 1.9;
    const r = p / (1 + e * Math.cos((1 - shift) * theta));
    const clampedR = Math.min(3.8, r);
    target.set(Math.cos(theta) * clampedR, Math.sin(theta * 0.5) * 0.08, Math.sin(theta) * clampedR);
  }

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const e = v.eccentricity ?? 0.56;
    const shift = v.shift ?? 0.18;
    const orbits = Math.max(4, Math.min(14, Math.round(v.orbits ?? 9)));

    (star.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (star.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (starHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (refRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (apsisLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (periMarker.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (planet.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (planet.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (planetHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);

    while (curveGroup.children.length > 0) {
      const c = curveGroup.children[0] as THREE.Mesh;
      curveGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const totalSteps = orbits * 48;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= totalSteps; i++) {
      const th = (i / totalSteps) * orbits * Math.PI * 2;
      const pVec = new THREE.Vector3();
      orbitPoint(th, e, shift, pVec);
      pts.push(pVec);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(curve, totalSteps, 0.026, 6, false);
    applyTubeColors(tubeGeo, pal, 6, totalSteps);
    const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    mesh.userData.wireOpacity = 0.88;
    curveGroup.add(mesh);
  }

  function syncDynamic(v: Record<string, number>, tPhase: number): void {
    const e = v.eccentricity ?? 0.56;
    const shift = v.shift ?? 0.18;
    orbitPoint(tPhase, e, shift, _vecA);
    planet.position.copy(_vecA);
    planetHalo.position.copy(_vecA);

    // Track instantaneous advancing perihelion angle theta_p = 2*pi*n / (1 - shift)
    const cycle = Math.floor(((1 - shift) * tPhase) / (Math.PI * 2));
    const periAngle = (cycle * Math.PI * 2) / Math.max(0.15, 1 - shift);
    const ap = apsisGeo.attributes.position as THREE.BufferAttribute;
    ap.setXYZ(1, Math.cos(periAngle) * 3.85, 0, Math.sin(periAngle) * 3.85);
    ap.needsUpdate = true;

    const rPeri = 1.9 / (1 + e);
    periMarker.position.set(Math.cos(periAngle) * rPeri, 0.06, Math.sin(periAngle) * rPeri);
  }

  rebuild(initialValues, initialPalette);
  syncDynamic(initialValues, 0);
  group.rotation.x = 0.25;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, periMarker),
    updateGeometry(v, p) {
      rebuild(v, p);
      syncDynamic(v, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * 2.2 * (v.speed ?? 0.95);
      }
      syncDynamic(v, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Hohmann-Transfer & Gravitations-Swing-by
// ---------------------------------------------------------------------------
export function buildHohmann(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.3, 22, 18),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  sun.userData.wireOpacity = 0.9;
  const sunHalo = createHaloSprite(initialPalette.core, 0.54, 0.28);
  group.add(sun, sunHalo);

  // Composite spacecraft probe (core bus + solar arrays)
  const probeGroup = new THREE.Group();
  const probeBus = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, emissive: initialPalette.core, emissiveIntensity: 0.7, metalness: 0.7, roughness: 0.2 })
  );
  const probeWings = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.015, 0.1),
    new THREE.MeshStandardMaterial({ color: initialPalette.mid, metalness: 0.65, roughness: 0.25 })
  );
  const probeGlow = createHaloSprite(initialPalette.core, 0.2, 0.35);
  probeGroup.add(probeBus, probeWings, probeGlow);
  group.add(probeGroup);

  const targetPlanet = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 14),
    new THREE.MeshStandardMaterial({ color: initialPalette.mid, roughness: 0.35 })
  );
  const targetHill = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 12),
    new THREE.MeshBasicMaterial({ color: initialPalette.outer, wireframe: true, transparent: true, opacity: 0.24 })
  );
  group.add(targetPlanet, targetHill);

  // Burn impulse rings at departure & arrival nodes
  const burnRingGeo = new THREE.TorusGeometry(0.24, 0.018, 8, 28);
  burnRingGeo.rotateX(Math.PI / 2);
  const burn1 = new THREE.Mesh(burnRingGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.78 }));
  const burn2 = new THREE.Mesh(burnRingGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.78 }));
  group.add(burn1, burn2);

  const tracksGroup = new THREE.Group();
  group.add(tracksGroup);

  let transferCurve: THREE.CatmullRomCurve3 | null = null;
  let phase = 0;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const r1 = v.rInner ?? 1.25;
    const r2 = Math.max(r1 + 0.5, v.rOuter ?? 3.25);
    const boost = v.slingshot ?? 0.55;

    (sun.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (sun.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (sunHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (probeBus.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (probeBus.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (probeWings.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (probeGlow.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (targetPlanet.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (targetHill.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (burn1.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (burn2.material as THREE.MeshBasicMaterial).color.set(pal.core);

    burn1.position.set(r1, 0, 0);
    burn2.position.set(-r2, 0, 0);

    while (tracksGroup.children.length > 0) {
      const c = tracksGroup.children[0] as THREE.Mesh;
      tracksGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    for (const [rad, colHex] of [[r1, pal.wire], [r2, pal.outer]] as const) {
      const g = new THREE.TorusGeometry(rad, 0.018, 6, 84);
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: colHex, transparent: true, opacity: 0.45 })
      );
      tracksGroup.add(m);
    }

    const a = (r1 + r2) * 0.5;
    const e = (r2 - r1) / (r2 + r1);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const nu = (i / 48) * Math.PI;
      const r = (a * (1 - e * e)) / (1 + e * Math.cos(nu));
      pts.push(new THREE.Vector3(Math.cos(nu) * r, 0, Math.sin(nu) * r));
    }
    for (let j = 1; j <= 20; j++) {
      const u = j / 20;
      const ang = Math.PI + u * (0.45 + boost * 0.65);
      const rOut = r2 + u * boost * 0.95;
      pts.push(new THREE.Vector3(Math.cos(ang) * rOut, u * boost * 0.35, Math.sin(ang) * rOut));
    }

    transferCurve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = new THREE.TubeGeometry(transferCurve, 72, 0.032, 8, false);
    applyTubeColors(tubeGeo, pal, 8, 72);
    const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    mesh.userData.wireOpacity = 0.88;
    tracksGroup.add(mesh);
  }

  rebuild(initialValues, initialPalette);
  group.rotation.x = 0.25;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, burn2, null, burn1),
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * 0.45 * (v.speed ?? 0.85);
      }
      const r2 = Math.max((v.rInner ?? 1.25) + 0.5, v.rOuter ?? 3.25);
      const planetAng = phase * 0.85;
      targetPlanet.position.set(Math.cos(planetAng) * r2, 0, Math.sin(planetAng) * r2);
      targetHill.position.copy(targetPlanet.position);
      if (transferCurve) {
        const u = phase % 1;
        transferCurve.getPointAt(u, probeGroup.position);
        const tangent = transferCurve.getTangentAt(u, _vecB);
        probeGroup.lookAt(probeGroup.position.clone().add(tangent));
      }
      const pulse = 0.85 + 0.25 * Math.sin(phase * 10);
      burn1.scale.setScalar(pulse);
      burn2.scale.setScalar(pulse);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Gezeitenkräfte & Roche-Grenze
// ---------------------------------------------------------------------------
export function buildRoche(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_DEBRIS = 900;

  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 30, 24),
    new THREE.MeshStandardMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.outer,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.35,
    })
  );
  planet.userData.wireOpacity = 0.88;
  const planetAtmo = createHaloSprite(initialPalette.mid, 1.08, 0.16);
  group.add(planet, planetAtmo);

  const rocheRingGeo = new THREE.TorusGeometry(2.35, 0.022, 8, 96);
  rocheRingGeo.rotateX(Math.PI / 2);
  const rocheRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.65,
  });
  group.add(new THREE.Mesh(rocheRingGeo, rocheRingMat));

  // Inner boundary & tidal potential wireframe halo
  const rocheZone = new THREE.Mesh(
    new THREE.RingGeometry(2.26, 2.44, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  rocheZone.rotation.x = Math.PI / 2;
  group.add(rocheZone);

  const moonGeo = new THREE.IcosahedronGeometry(0.32, 2);
  const moonMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.4,
    metalness: 0.25,
  });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.userData.wireOpacity = 0.9;
  const moonEnvelope = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.36, 1),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, wireframe: true, transparent: true, opacity: 0.35 })
  );
  group.add(moon, moonEnvelope);

  const debGeo = new THREE.DodecahedronGeometry(0.048, 0);
  const debMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const debris = new THREE.InstancedMesh(debGeo, debMat, MAX_DEBRIS);
  debris.frustumCulled = false;
  debris.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DEBRIS * 3), 3);
  group.add(debris);

  const rand = seededRand(2941);
  const seeds = Array.from({ length: MAX_DEBRIS }, () => ({
    angOff: (rand() - 0.5) * Math.PI * 2,
    radOff: (rand() - 0.5) * 0.45,
    yOff: (rand() - 0.5) * 0.22,
    size: 0.45 + rand() * 0.95,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const dRatio = v.distance ?? 0.95;
    const tidal = v.tidal ?? 1.0;

    (planet.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (planet.material as THREE.MeshStandardMaterial).emissive.set(pal.outer);
    (planetAtmo.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    rocheRingMat.color.set(pal.core);
    (rocheZone.material as THREE.MeshBasicMaterial).color.set(pal.core);
    moonMat.color.set(pal.core);
    (moonEnvelope.material as THREE.MeshBasicMaterial).color.set(pal.core);

    const orbitR = dRatio * 2.35;
    const ang = tPhase * 0.7;
    const mx = Math.cos(ang) * orbitR;
    const mz = Math.sin(ang) * orbitR;

    const disruption = Math.max(0, Math.min(1, (1.22 - dRatio) / 0.55));
    const stretch = 1 + disruption * 1.45 * tidal;
    moon.position.set(mx, 0, mz);
    moon.rotation.y = -ang;
    moon.scale.set(stretch, 1 / Math.sqrt(stretch), 1 / Math.sqrt(stretch));
    moon.visible = dRatio > 0.7;

    moonEnvelope.position.copy(moon.position);
    moonEnvelope.rotation.y = -ang;
    moonEnvelope.scale.copy(moon.scale);
    moonEnvelope.visible = moon.visible;

    const activeCount = Math.round(160 + disruption * (MAX_DEBRIS - 160));
    debris.count = activeCount;
    for (let i = 0; i < activeCount; i++) {
      const s = seeds[i];
      const spreadAngle = ang + s.angOff * (0.14 + disruption * 0.95);
      const r = orbitR + s.radOff * (0.3 + disruption * 1.15);
      _dummy.position.set(
        Math.cos(spreadAngle) * r,
        s.yOff * (0.4 + disruption * 0.8),
        Math.sin(spreadAngle) * r
      );
      _dummy.scale.setScalar(s.size);
      _dummy.updateMatrix();
      debris.setMatrixAt(i, _dummy.matrix);
      sampleGrad(Math.min(1, Math.abs(s.angOff) / Math.PI), pal, _colOut);
      debris.setColorAt(i, _colOut);
    }
    debris.instanceMatrix.needsUpdate = true;
    if (debris.instanceColor) debris.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);
  group.rotation.x = 0.22;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, moon),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.85);
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Kerr-Metrik & Frame-Dragging (Ergosphäre & mitgeführte Geodäten)
// ---------------------------------------------------------------------------
export function buildKerr(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const horizon = new THREE.Mesh(
    new THREE.SphereGeometry(0.6, 28, 22),
    new THREE.MeshStandardMaterial({
      color: 0x05070c,
      emissive: initialPalette.outer,
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.86,
    })
  );
  horizon.userData.wireOpacity = 0.85;
  group.add(horizon);

  // Photon sphere glow ring + Doppler-beamed ISCO accretion ring
  const photonRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.92, 0.025, 10, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.88 })
  );
  photonRing.rotation.x = Math.PI / 2;

  const iscoGeo = new THREE.RingGeometry(1.05, 2.65, 72, 16);
  iscoGeo.rotateX(-Math.PI / 2);
  iscoGeo.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(iscoGeo.attributes.position.count * 3), 3)
  );
  const iscoRing = new THREE.Mesh(
    iscoGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  iscoRing.userData.hideInWireframe = true;
  group.add(photonRing, iscoRing);

  // Curved gravitational lensing photon-ring geodesics arching over/under the horizon
  const lensGroup = new THREE.Group();
  const lensMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.56,
  });
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 3; k++) {
      const pts: THREE.Vector3[] = [];
      const radScale = 0.86 + k * 0.2;
      for (let i = 0; i <= 56; i++) {
        const th = (i / 56) * Math.PI;
        const x = Math.cos(th) * radScale * 1.15;
        const y = side * Math.sin(th) * radScale;
        const z = -Math.sin(th) * (0.28 + k * 0.14);
        pts.push(new THREE.Vector3(x, y, z));
      }
      lensGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lensMat));
    }
  }
  group.add(lensGroup);

  // Twin relativistic polar jet cones
  const jetGeo = new THREE.ConeGeometry(0.32, 2.5, 20, 1, true);
  const jetMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const northJet = new THREE.Mesh(jetGeo, jetMat);
  northJet.position.y = 1.65;
  northJet.rotation.x = Math.PI;
  const southJet = new THREE.Mesh(jetGeo, jetMat);
  southJet.position.y = -1.65;
  group.add(northJet, southJet);

  const ergoGeo = new THREE.SphereGeometry(1.15, 36, 26);
  const ergoMat = new THREE.MeshBasicMaterial({
    color: initialPalette.mid,
    wireframe: true,
    transparent: true,
    opacity: 0.36,
  });
  const ergoMesh = new THREE.Mesh(ergoGeo, ergoMat);
  group.add(ergoMesh);

  // Curved spacetime frame-dragging metric grid lines below the ergosphere
  const metricGroup = new THREE.Group();
  group.add(metricGroup);

  const streamsGroup = new THREE.Group();
  group.add(streamsGroup);

  // Swirling Doppler-beamed frame-dragged particles
  const PART_N = 360;
  const particles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.038, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    PART_N
  );
  particles.frustumCulled = false;
  particles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PART_N * 3), 3);
  group.add(particles);

  const rand = seededRand(1963);
  const pSeeds = Array.from({ length: PART_N }, () => ({
    r: 0.95 + rand() * 2.5,
    phi0: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 0.42,
  }));

  const _dopBlue = new THREE.Color(0xc7eeff);
  const _dopRed = new THREE.Color(0x521d18);
  let phase = 0;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const spin = v.spin ?? 0.88;
    const ergoScale = v.ergo ?? 1.0;
    const streams = Math.max(6, Math.min(16, Math.round(v.streams ?? 10)));

    (horizon.material as THREE.MeshStandardMaterial).emissive.set(pal.outer);
    (photonRing.material as THREE.MeshBasicMaterial).color.set(pal.core);
    lensMat.color.set(pal.core);
    jetMat.color.set(pal.core);
    ergoMat.color.set(pal.mid);
    ergoMesh.scale.set((1.15 + spin * 0.45) * ergoScale, 0.82 * ergoScale, (1.15 + spin * 0.45) * ergoScale);

    // Doppler color shift across ISCO disk
    const iPos = iscoGeo.attributes.position as THREE.BufferAttribute;
    const iCol = iscoGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < iPos.count; i++) {
      const px = iPos.getX(i);
      const pz = iPos.getZ(i);
      const r = Math.hypot(px, pz);
      const dop = THREE.MathUtils.clamp(-px / Math.max(1.0, r), -1, 1);
      sampleGrad(Math.min(1, (r - 1.05) / 1.6), pal, _colOut);
      if (dop > 0) {
        _colOut.lerp(_dopBlue, dop * 0.48 * spin);
        _colOut.multiplyScalar(1 + dop * 0.52);
      } else {
        _colOut.lerp(_dopRed, -dop * 0.45 * spin);
        _colOut.multiplyScalar(1 + dop * 0.42);
      }
      iCol.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    iCol.needsUpdate = true;

    while (streamsGroup.children.length > 0) {
      const c = streamsGroup.children[0] as THREE.Mesh;
      streamsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    while (metricGroup.children.length > 0) {
      const c = metricGroup.children[0] as THREE.Line;
      metricGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    // Frame-dragged spacetime funnel field lines curving deeply into Kerr throat
    const metricMat = new THREE.LineBasicMaterial({
      color: pal.wire,
      transparent: true,
      opacity: 0.34,
    });
    for (let m = 0; m < 12; m++) {
      const phiBase = (m / 12) * Math.PI * 2;
      const mPts: THREE.Vector3[] = [];
      for (let s = 0; s <= 36; s++) {
        const u = s / 36;
        const r = 3.6 - u * 2.85;
        const twist = phiBase + (spin * 2.6) / Math.pow(r, 1.25);
        const depth = -0.35 - 1.05 / Math.pow(r, 0.85);
        mPts.push(new THREE.Vector3(Math.cos(twist) * r, depth, Math.sin(twist) * r));
      }
      metricGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(mPts), metricMat));
    }

    for (let i = 0; i < streams; i++) {
      const basePhi = (i / streams) * Math.PI * 2;
      const lat = ((i % 3) - 1) * 0.42;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 48; s++) {
        const u = s / 48;
        const r = 3.55 - u * 2.75;
        const dragAng = basePhi + (spin * 3.8) / Math.pow(r, 1.35);
        const y = lat * Math.sin(u * Math.PI * 0.8) * 1.4;
        pts.push(new THREE.Vector3(Math.cos(dragAng) * r, y, Math.sin(dragAng) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 48, 0.024, 6, false);
      applyTubeColors(geo, pal, 6, 48);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
      mesh.userData.wireOpacity = 0.88;
      streamsGroup.add(mesh);
    }
  }

  function updateParticles(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const spin = v.spin ?? 0.88;
    for (let i = 0; i < PART_N; i++) {
      const s = pSeeds[i];
      const dragRate = 0.45 + (spin * 2.4) / Math.pow(s.r, 1.4);
      const ang = s.phi0 + tPhase * dragRate;
      const px = Math.cos(ang) * s.r;
      const pz = Math.sin(ang) * s.r;
      const dop = THREE.MathUtils.clamp(-px / Math.max(0.9, s.r), -1, 1);

      _dummy.position.set(px, s.y * (s.r / 3.4), pz);
      _dummy.scale.setScalar((1.15 - s.r * 0.18) * (1 + dop * 0.25));
      _dummy.updateMatrix();
      particles.setMatrixAt(i, _dummy.matrix);

      sampleGrad(Math.min(1, (s.r - 0.9) / 2.6), pal, _colOut);
      if (dop > 0) _colOut.lerp(_dopBlue, dop * 0.45 * spin);
      else _colOut.lerp(_dopRed, -dop * 0.38 * spin);
      particles.setColorAt(i, _colOut);
    }
    particles.instanceMatrix.needsUpdate = true;
    if (particles.instanceColor) particles.instanceColor.needsUpdate = true;
    particles.computeBoundingSphere();
  }

  rebuild(initialValues, initialPalette);
  updateParticles(initialValues, initialPalette, 0);
  group.rotation.x = 0.22;

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
      updateParticles(v, p, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
      updateParticles(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        const spin = v.spin ?? 0.88;
        const spd = v.speed ?? 0.95;
        phase += delta * spd;
        streamsGroup.rotation.y += delta * (0.4 + spin * 0.9) * spd;
        ergoMesh.rotation.y += delta * 0.75 * spd;
        metricGroup.rotation.y += delta * 0.18 * spin * spd;
      }
      updateParticles(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Gravitationswellen — Quadrupol-Raumzeitwelle zweier Schwarzer Löcher
// ---------------------------------------------------------------------------
export function buildGravWaves(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SEG = 76;

  const gridGeo = new THREE.BufferGeometry();
  const verts = new Float32Array((SEG + 1) * (SEG + 1) * 3);
  const cols = new Float32Array((SEG + 1) * (SEG + 1) * 3);
  const idx: number[] = [];
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < SEG; j++) {
      const a = i * (SEG + 1) + j;
      idx.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2);
    }
  }
  gridGeo.setIndex(idx);
  gridGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  gridGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

  const surfMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.42,
    side: THREE.DoubleSide,
  });
  const surf = new THREE.Mesh(gridGeo, surfMat);
  surf.userData.wireOpacity = 0.85;
  group.add(surf);

  const wireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.24,
  });
  group.add(new THREE.Mesh(gridGeo, wireMat));

  const bhGeo = new THREE.SphereGeometry(0.24, 18, 16);
  const bhMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    emissive: initialPalette.core,
    emissiveIntensity: 0.9,
    roughness: 0.15,
  });
  const bh1 = new THREE.Mesh(bhGeo, bhMat);
  const bh2 = new THREE.Mesh(bhGeo, bhMat);
  const bh1Halo = createHaloSprite(initialPalette.core, 0.36, 0.35);
  const bh2Halo = createHaloSprite(initialPalette.core, 0.36, 0.35);
  group.add(bh1, bh2, bh1Halo, bh2Halo);

  // Floating ring of 16 test particles demonstrating h_+ quadrupole tidal strain
  const TEST_N = 16;
  const diameters = Array.from({ length: 4 }, () => new THREE.Vector3());
  const testRing = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshBasicMaterial({ color: initialPalette.core }),
    TEST_N
  );
  testRing.frustumCulled = false;
  group.add(testRing);

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const amp = v.amplitude ?? 0.55;
    const freq = v.freq ?? 2.0;
    const damp = v.damping ?? 0.25;
    wireMat.color.set(pal.wire);
    bhMat.emissive.set(pal.core);
    (bh1Halo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (bh2Halo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (testRing.material as THREE.MeshBasicMaterial).color.set(pal.core);

    const orbAng = tPhase * freq * 0.5;
    bh1.position.set(Math.cos(orbAng) * 0.52, 0.18, Math.sin(orbAng) * 0.52);
    bh2.position.set(-Math.cos(orbAng) * 0.52, 0.18, -Math.sin(orbAng) * 0.52);
    bh1Halo.position.copy(bh1.position);
    bh2Halo.position.copy(bh2.position);

    const pos = gridGeo.attributes.position as THREE.BufferAttribute;
    const col = gridGeo.attributes.color as THREE.BufferAttribute;
    let ptr = 0;
    for (let i = 0; i <= SEG; i++) {
      const x = -4.0 + (i / SEG) * 8.0;
      for (let j = 0; j <= SEG; j++) {
        const z = -4.0 + (j / SEG) * 8.0;
        const r = Math.hypot(x, z);
        const phi = Math.atan2(z, x);
        const dip = -0.75 * Math.exp(-r * r * 1.1);
        const ripple =
          (amp * Math.cos(2 * phi - r * 2.6 + tPhase * freq) * Math.min(1, r * 1.4)) /
          (1 + r * damp * 1.5);
        const y = dip + ripple * 0.72;
        sampleGrad(0.5 - Math.max(-0.5, Math.min(0.5, ripple)), pal, _colOut);
        pos.array[ptr] = x;
        pos.array[ptr + 1] = y;
        pos.array[ptr + 2] = z;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    gridGeo.computeVertexNormals();

    // Quadrupole test ring floating above center
    const strain = amp * 0.34 * Math.cos(tPhase * freq);
    for (let k = 0; k < TEST_N; k++) {
      const a = (k / TEST_N) * Math.PI * 2;
      const rx = Math.cos(a) * 1.35 * (1 + strain);
      const rz = Math.sin(a) * 1.35 * (1 - strain);
      _dummy.position.set(rx, 1.35, rz);
      if (k % 4 === 0) diameters[k / 4].copy(_dummy.position);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      testRing.setMatrixAt(k, _dummy.matrix);
    }
    testRing.instanceMatrix.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    lessonPoints: diameters,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * 2.2 * (v.speed ?? 1.0);
        group.rotation.y += delta * 0.14;
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Schwarze-Loch-Verschmelzung — Inspiral, Merger & Ringdown
// ---------------------------------------------------------------------------
export function buildBhMerger(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const bh1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 22, 18),
    new THREE.MeshStandardMaterial({
      color: 0x05070c,
      emissive: initialPalette.core,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    })
  );
  const bh2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.26, 22, 18),
    new THREE.MeshStandardMaterial({
      color: 0x05070c,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.85,
      roughness: 0.15,
    })
  );
  bh1.userData.wireOpacity = 0.9;
  bh2.userData.wireOpacity = 0.9;
  const bh1Ring = createHaloSprite(initialPalette.core, 0.44, 0.25);
  const bh2Ring = createHaloSprite(initialPalette.mid, 0.36, 0.25);

  // Photon rings & Doppler-beamed accretion mini-disks around each black hole
  const pRing1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.018, 8, 40),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.78 })
  );
  pRing1.rotation.x = Math.PI / 2;
  const pRing2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.015, 8, 40),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.78 })
  );
  pRing2.rotation.x = Math.PI / 2;

  // Gravitational lensing Einstein arch over BH1
  const lensPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = (i / 40) * Math.PI;
    lensPts.push(new THREE.Vector3(Math.cos(t) * 0.56, Math.sin(t) * 0.5, -Math.sin(t) * 0.14));
  }
  const lensArch = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lensPts), 40, 0.014, 6, false),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  group.add(bh1, bh2, bh1Ring, bh2Ring, pRing1, pRing2, lensArch);

  // Dynamic quadrupole spacetime wave grid beneath the binary
  const GRID_N = 32;
  const gridGeo = new THREE.PlaneGeometry(7.0, 7.0, GRID_N, GRID_N);
  gridGeo.rotateX(-Math.PI / 2);
  gridGeo.setAttribute(
    'color',
    new THREE.BufferAttribute(new Float32Array(gridGeo.attributes.position.count * 3), 3)
  );
  const gridMesh = new THREE.Mesh(
    gridGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    })
  );
  gridMesh.position.y = -0.85;
  gridMesh.userData.hideInWireframe = true;
  group.add(gridMesh);

  const spiralsGroup = new THREE.Group();
  group.add(spiralsGroup);

  // Three nested ringdown shockwave tori
  const ringWaves: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const rw = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.03, 10, 84),
      new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.65 })
    );
    rw.rotation.x = Math.PI / 2;
    ringWaves.push(rw);
    group.add(rw);
  }

  // Merger polar flash jets
  const flashJetGeo = new THREE.ConeGeometry(0.22, 2.4, 16, 1, true);
  const flashJetMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const topFlash = new THREE.Mesh(flashJetGeo, flashJetMat);
  topFlash.position.y = 1.25;
  topFlash.rotation.x = Math.PI;
  const botFlash = new THREE.Mesh(flashJetGeo, flashJetMat);
  botFlash.position.y = -1.25;
  group.add(topFlash, botFlash);

  // Accreted plasma particles spiraling inward with Doppler tint
  const DUST_N = 260;
  const dust = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.035, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    DUST_N
  );
  dust.frustumCulled = false;
  dust.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DUST_N * 3), 3);
  group.add(dust);
  const rand = seededRand(914);
  const dustSeeds = Array.from({ length: DUST_N }, () => ({
    r: 0.6 + rand() * 2.8,
    ang: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 0.16,
  }));

  const _dopBlue = new THREE.Color(0xc4ecff);
  let phase = 0;

  function rebuildSpirals(v: Record<string, number>, pal: PaletteConfig): void {
    const chirp = v.chirp ?? 1.0;
    const q = v.massRatio ?? 0.85;
    bh2.scale.setScalar(0.55 + q * 0.55);
    bh2Ring.scale.copy(bh2.scale);
    pRing2.scale.copy(bh2.scale);
    (bh1.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (bh2.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (bh1Ring.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (bh2Ring.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (pRing1.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (pRing2.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (lensArch.material as THREE.MeshBasicMaterial).color.set(pal.core);
    flashJetMat.color.set(pal.core);
    ringWaves.forEach((r) => (r.material as THREE.MeshBasicMaterial).color.set(pal.core));

    while (spiralsGroup.children.length > 0) {
      const c = spiralsGroup.children[0] as THREE.Mesh;
      spiralsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    for (let arm = 0; arm < 2; arm++) {
      const pts: THREE.Vector3[] = [];
      const steps = 90;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const r = Math.max(0.08, 2.85 * Math.pow(1 - u, 0.75));
        const ang = arm * Math.PI + u * chirp * 16;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, (1 - u) * 0.06, Math.sin(ang) * r));
      }
      const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.025, 6, false);
      applyTubeColors(tubeGeo, pal, 6, 90);
      const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
      mesh.userData.wireOpacity = 0.85;
      spiralsGroup.add(mesh);
    }
  }

  function updateMotion(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const chirp = v.chirp ?? 1.0;
    const ring = v.ringdown ?? 0.8;
    const q = v.massRatio ?? 0.85;
    const cycle = (tPhase * 0.25) % 1.25;
    if (cycle < 1.0) {
      const sep = 2.4 * Math.pow(1 - cycle, 0.75);
      const ang = cycle * chirp * 16;
      bh1.position.set(Math.cos(ang) * sep * 0.5, 0, Math.sin(ang) * sep * 0.5);
      bh2.position.set(-Math.cos(ang) * sep * 0.5, 0, -Math.sin(ang) * sep * 0.5);
      bh1Ring.position.copy(bh1.position);
      bh2Ring.position.copy(bh2.position);
      pRing1.position.copy(bh1.position);
      pRing2.position.copy(bh2.position);
      lensArch.position.copy(bh1.position);
      bh2.visible = true;
      bh2Ring.visible = true;
      pRing2.visible = true;
      bh1.scale.setScalar(1);
      bh1Ring.scale.setScalar(1);
      pRing1.scale.setScalar(1);
      lensArch.scale.setScalar(1);
      ringWaves.forEach((rw) => (rw.visible = false));
      flashJetMat.opacity = 0;
    } else {
      const rt = (cycle - 1.0) / 0.25;
      bh1.position.set(0, 0, 0);
      bh1Ring.position.set(0, 0, 0);
      pRing1.position.set(0, 0, 0);
      lensArch.position.set(0, 0, 0);
      bh2.visible = false;
      bh2Ring.visible = false;
      pRing2.visible = false;
      const wobble = 1 + 0.22 * ring * Math.exp(-rt * 3) * Math.sin(rt * 18);
      bh1.scale.set(wobble, 1 / Math.sqrt(wobble), wobble);
      bh1Ring.scale.copy(bh1.scale);
      pRing1.scale.copy(bh1.scale);
      lensArch.scale.copy(bh1.scale);
      flashJetMat.opacity = Math.max(0, (1 - rt) * 0.42);

      for (let i = 0; i < ringWaves.length; i++) {
        const localRt = rt - i * 0.14;
        if (localRt > 0) {
          ringWaves[i].visible = true;
          const rw = 0.45 + localRt * 4.2;
          ringWaves[i].scale.set(rw, rw, 1);
          (ringWaves[i].material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - localRt) * 0.72);
        } else {
          ringWaves[i].visible = false;
        }
      }
    }

    // Update curved quadrupole spacetime wave sheet
    const gPos = gridGeo.attributes.position as THREE.BufferAttribute;
    const gCol = gridGeo.attributes.color as THREE.BufferAttribute;
    const waveFreq = 2.6 * chirp;
    for (let i = 0; i < gPos.count; i++) {
      const x = gPos.getX(i);
      const z = gPos.getZ(i);
      const r = Math.hypot(x, z);
      const phi = Math.atan2(z, x);
      const quad = Math.cos(2 * phi - r * waveFreq + tPhase * 4.2 * chirp) / (1 + r * 0.65);
      const well = -0.95 / (0.65 + r * r);
      const y = well + quad * 0.28 * (0.6 + 0.4 * q);
      gPos.setY(i, y);
      sampleGrad(THREE.MathUtils.clamp(0.5 + quad * 0.65, 0, 1), pal, _colOut);
      gCol.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    gPos.needsUpdate = true;
    gCol.needsUpdate = true;

    for (let i = 0; i < DUST_N; i++) {
      const d = dustSeeds[i];
      const ang = d.ang + tPhase * (1.8 / Math.pow(d.r, 1.3));
      const px = Math.cos(ang) * d.r;
      const pz = Math.sin(ang) * d.r;
      const dop = THREE.MathUtils.clamp(-px / Math.max(0.6, d.r), -1, 1);
      _dummy.position.set(px, d.y, pz);
      _dummy.scale.setScalar(1 + dop * 0.24);
      _dummy.updateMatrix();
      dust.setMatrixAt(i, _dummy.matrix);
      sampleGrad(Math.min(1, d.r / 3.2), pal, _colOut);
      if (dop > 0) _colOut.lerp(_dopBlue, dop * 0.4);
      dust.setColorAt(i, _colOut);
    }
    dust.instanceMatrix.needsUpdate = true;
    if (dust.instanceColor) dust.instanceColor.needsUpdate = true;
    dust.computeBoundingSphere();
  }

  rebuildSpirals(initialValues, initialPalette);
  updateMotion(initialValues, initialPalette, 0);
  group.rotation.x = 0.3;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, bh1, null, bh2),
    updateGeometry(v, p) {
      rebuildSpirals(v, p);
      updateMotion(v, p, phase);
    },
    updatePalette(p, v) {
      rebuildSpirals(v, p);
      updateMotion(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.9);
      }
      updateMotion(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 10. Gravitative Zeitdilatation & Spaghettifizierung
// ---------------------------------------------------------------------------
import { clockHeight, clockRadius, clockRate } from '../patterns/clockRates';

export function buildTimeDilation(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const CLOCKS = 7;

  // Translucent gravitational potential funnel surface mesh under the clocks
  const RAD_SEGS = 48;
  const RING_SEGS = 28;
  const funnelGeo = new THREE.BufferGeometry();
  const fVerts = new Float32Array((RAD_SEGS + 1) * (RING_SEGS + 1) * 3);
  const fCols = new Float32Array((RAD_SEGS + 1) * (RING_SEGS + 1) * 3);
  const fIdx: number[] = [];
  for (let ir = 0; ir < RING_SEGS; ir++) {
    for (let ia = 0; ia < RAD_SEGS; ia++) {
      const a = ir * (RAD_SEGS + 1) + ia;
      fIdx.push(a, a + RAD_SEGS + 1, a + 1, a + 1, a + RAD_SEGS + 1, a + RAD_SEGS + 2);
    }
  }
  funnelGeo.setIndex(fIdx);
  funnelGeo.setAttribute('position', new THREE.BufferAttribute(fVerts, 3));
  funnelGeo.setAttribute('color', new THREE.BufferAttribute(fCols, 3));
  const funnelMesh = new THREE.Mesh(
    funnelGeo,
    new THREE.MeshBasicMaterial({
      vertexColors: true,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    })
  );
  group.add(funnelMesh);

  // Central event horizon sphere at throat of gravity well
  const bhCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 22, 18),
    new THREE.MeshStandardMaterial({
      color: 0x05070c,
      emissive: initialPalette.outer,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    })
  );
  bhCore.userData.wireOpacity = 0.85;
  group.add(bhCore);

  const ringsGroup = new THREE.Group();
  group.add(ringsGroup);

  const dialGeo = new THREE.TorusGeometry(0.28, 0.022, 8, 28);
  dialGeo.rotateX(Math.PI / 2);
  const handGeo = new THREE.BoxGeometry(0.032, 0.022, 0.23);
  handGeo.translate(0, 0, 0.1);
  const hubGeo = new THREE.SphereGeometry(0.04, 8, 8);

  const dials: THREE.Mesh[] = [];
  const hands: THREE.Mesh[] = [];
  const hubs: THREE.Mesh[] = [];
  for (let i = 0; i < CLOCKS; i++) {
    const d = new THREE.Mesh(dialGeo, new THREE.MeshBasicMaterial({ color: initialPalette.wire }));
    const h = new THREE.Mesh(handGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
    const hb = new THREE.Mesh(hubGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
    group.add(d, h, hb);
    dials.push(d);
    hands.push(h);
    hubs.push(hb);
  }

  // Spaghettified infalling probe + stretched trailing fragments
  const spag = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 18, 14),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    })
  );
  spag.userData.wireOpacity = 0.9;
  group.add(spag);

  const fragGeo = new THREE.SphereGeometry(0.055, 8, 6);
  const frags = new THREE.InstancedMesh(
    fragGeo,
    new THREE.MeshBasicMaterial({ color: initialPalette.core }),
    6
  );
  frags.frustumCulled = false;
  group.add(frags);

  let phase = 0;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const rs = v.mass ?? 0.85;
    const depth = v.depth ?? 1.05;

    (bhCore.material as THREE.MeshStandardMaterial).emissive.set(pal.outer);
    bhCore.scale.setScalar(0.65 + rs * 0.45);
    bhCore.position.y = (-1.85 / 0.35) * depth * 0.32 - 0.1;
    (frags.material as THREE.MeshBasicMaterial).color.set(pal.core);

    // Update gravitational funnel geometry
    const pos = funnelGeo.attributes.position as THREE.BufferAttribute;
    const col = funnelGeo.attributes.color as THREE.BufferAttribute;
    let ptr = 0;
    for (let ir = 0; ir <= RING_SEGS; ir++) {
      const u = ir / RING_SEGS;
      const r = clockRadius(u);
      const y = clockHeight(depth, u);
      sampleGrad(u, pal, _colOut);
      for (let ia = 0; ia <= RAD_SEGS; ia++) {
        const a = (ia / RAD_SEGS) * Math.PI * 2;
        pos.array[ptr] = Math.cos(a) * r;
        pos.array[ptr + 1] = y;
        pos.array[ptr + 2] = Math.sin(a) * r;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;

    while (ringsGroup.children.length > 0) {
      const c = ringsGroup.children[0] as THREE.Mesh;
      ringsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    for (let i = 0; i < CLOCKS; i++) {
      const u = i / (CLOCKS - 1);
      const r = clockRadius(u);
      const y = clockHeight(depth, u);
      const g = new THREE.TorusGeometry(r, 0.02, 6, 72);
      g.rotateX(Math.PI / 2);
      sampleGrad(u, pal, _colOut);
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: _colOut.clone(), transparent: true, opacity: 0.65 })
      );
      m.position.y = y;
      ringsGroup.add(m);

      dials[i].position.set(r, y + 0.06, 0);
      hands[i].position.set(r, y + 0.06, 0);
      hubs[i].position.set(r, y + 0.06, 0);
      (dials[i].material as THREE.MeshBasicMaterial).color.copy(_colOut);
      (hands[i].material as THREE.MeshBasicMaterial).color.set(pal.core);
      (hubs[i].material as THREE.MeshBasicMaterial).color.set(pal.core);
    }

    (spag.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (spag.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
  }

  function updateClocks(v: Record<string, number>, tPhase: number, elapsed = 0): void {
    const rs = v.mass ?? 0.85;
    const depth = v.depth ?? 1.05;
    for (let i = 0; i < CLOCKS; i++) {
      const u = i / (CLOCKS - 1);
      // Integrate only new time. A parameter change must not rewrite earlier ticks.
      hands[i].rotation.y += elapsed * 2.5 * clockRate(rs, u);
    }
    const fall = (tPhase * 0.25) % 1;
    const rProbe = 3.5 - fall * 2.5;
    const yProbe = (-1.85 / (0.35 + (1 - fall) * 1.25)) * depth + 1.1;
    const stretch = 1 + fall * 2.2;
    spag.position.set(-rProbe * 0.85, yProbe, 0.5);
    spag.rotation.z = 0.65;
    spag.scale.set(stretch, 1 / Math.sqrt(stretch), 1 / Math.sqrt(stretch));

    for (let k = 0; k < 6; k++) {
      const subFall = Math.max(0, fall - (k + 1) * 0.035);
      const rSub = 3.5 - subFall * 2.5;
      const ySub = (-1.85 / (0.35 + (1 - subFall) * 1.25)) * depth + 1.1;
      _dummy.position.set(-rSub * 0.85, ySub, 0.5);
      _dummy.scale.setScalar(Math.max(0.35, 1 - k * 0.14));
      _dummy.updateMatrix();
      frags.setMatrixAt(k, _dummy.matrix);
    }
    frags.instanceMatrix.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  updateClocks(initialValues, 0);
  group.rotation.x = 0.22;

  return {
    group,
    lessonPoints: [hubs[0].position, hubs[CLOCKS - 1].position, bhCore.position],
    updateGeometry(v, p) {
      rebuild(v, p);
      updateClocks(v, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      const elapsed = playing ? delta * (v.speed ?? 0.9) : 0;
      phase += elapsed;
      updateClocks(v, phase, elapsed);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 11. Saturnring-Modell & Kirkwood-Resonanzlücken
// ---------------------------------------------------------------------------
export function buildSaturnRings(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_P = 2400;

  const tiltGroup = new THREE.Group();
  group.add(tiltGroup);

  const saturn = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 32, 24),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.2,
    })
  );
  saturn.scale.set(1.0, 0.89, 1.0);
  saturn.userData.wireOpacity = 0.88;
  const saturnAtmo = createHaloSprite(initialPalette.core, 1.06, 0.16);
  saturnAtmo.scale.set(1.0, 0.89, 1.0);
  tiltGroup.add(saturn, saturnAtmo);

  // Authentic Saturn north-polar hexagonal jet stream collar
  const hexRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.015, 6, 6),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.72 })
  );
  hexRing.rotation.x = Math.PI / 2;
  hexRing.position.y = 0.82;
  tiltGroup.add(hexRing);

  // Subtle translucent ring sheet bands + Cassini gap markers
  const innerSheet = new THREE.Mesh(
    new THREE.RingGeometry(1.36, 2.25, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.12, side: THREE.DoubleSide })
  );
  innerSheet.rotation.x = Math.PI / 2;
  const outerSheet = new THREE.Mesh(
    new THREE.RingGeometry(2.82, 3.78, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.outer, transparent: true, opacity: 0.1, side: THREE.DoubleSide })
  );
  outerSheet.rotation.x = Math.PI / 2;
  tiltGroup.add(innerSheet, outerSheet);

  // Shepherd moons orbiting inside & flanking the gap
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshBasicMaterial({ color: initialPalette.core })
  );
  const shepherd2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 10),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid })
  );
  tiltGroup.add(moon, shepherd2);

  const pGeo = new THREE.SphereGeometry(0.036, 5, 5);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ringMesh = new THREE.InstancedMesh(pGeo, pMat, MAX_P);
  ringMesh.frustumCulled = false;
  ringMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_P * 3), 3);
  ringMesh.userData.wireOpacity = 0.85;
  tiltGroup.add(ringMesh);

  const rand = seededRand(5821);
  const seeds = Array.from({ length: MAX_P }, () => ({
    u: rand(),
    phi0: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 0.05,
    size: 0.55 + rand() * 0.85,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const count = Math.max(600, Math.min(MAX_P, Math.round(v.particles ?? 1600)));
    const gap = v.gapWidth ?? 0.28;
    const tilt = ((v.tilt ?? 22) * Math.PI) / 180;
    tiltGroup.rotation.z = tilt;

    (saturn.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (saturn.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (saturnAtmo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (hexRing.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (innerSheet.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (outerSheet.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (moon.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (shepherd2.material as THREE.MeshBasicMaterial).color.set(pal.mid);

    hexRing.rotation.z = tPhase * 0.5;
    const moonAng = tPhase * 0.55;
    moon.position.set(Math.cos(moonAng) * 2.55, 0, Math.sin(moonAng) * 2.55);
    const s2Ang = -tPhase * 0.38 + 2.1;
    shepherd2.position.set(Math.cos(s2Ang) * (2.55 + gap + 0.14), 0, Math.sin(s2Ang) * (2.55 + gap + 0.14));

    ringMesh.count = count;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      let r = 1.35 + s.u * 2.45;
      if (Math.abs(r - 2.55) < gap) {
        r = r < 2.55 ? 2.55 - gap - (s.u % 0.12) : 2.55 + gap + (s.u % 0.12);
      }
      const omega = 1.8 / Math.pow(r, 1.5);
      const ang = s.phi0 + tPhase * omega;
      _dummy.position.set(Math.cos(ang) * r, s.y, Math.sin(ang) * r);
      _dummy.scale.setScalar(s.size);
      _dummy.updateMatrix();
      ringMesh.setMatrixAt(i, _dummy.matrix);
      sampleGrad((r - 1.35) / 2.5, pal, _colOut);
      ringMesh.setColorAt(i, _colOut);
    }
    ringMesh.instanceMatrix.needsUpdate = true;
    if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, null, [ringMesh,0]),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.9);
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 12. Retrograde Planetenbewegung & Epizykel
// ---------------------------------------------------------------------------
export function buildRetrograde(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 20, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.mid,
      emissiveIntensity: 1.25,
    })
  );
  sun.userData.wireOpacity = 0.9;
  const sunHalo = createHaloSprite(initialPalette.core, 0.5, 0.28);
  group.add(sun, sunHalo);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, emissive: initialPalette.core, emissiveIntensity: 0.45 })
  );
  const mars = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 12),
    new THREE.MeshStandardMaterial({ color: initialPalette.mid, emissive: initialPalette.mid, emissiveIntensity: 0.35 })
  );
  const skyBeacon = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.12, 0),
    new THREE.MeshBasicMaterial({ color: initialPalette.core })
  );
  group.add(earth, mars, skyBeacon);

  // Sightline ray projected onto outer celestial sky ring
  const rayGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(3.8, 0, 0),
  ]);
  const rayLine = new THREE.Line(rayGeo, new THREE.LineBasicMaterial({ color: initialPalette.core }));
  group.add(rayLine);

  // Celestial zodiac 12-sector ticks
  const zTickPos = new Float32Array(12 * 6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    zTickPos[i * 6] = Math.cos(a) * 3.6;
    zTickPos[i * 6 + 1] = -0.35;
    zTickPos[i * 6 + 2] = Math.sin(a) * 3.6;
    zTickPos[i * 6 + 3] = Math.cos(a) * 3.9;
    zTickPos[i * 6 + 4] = 0.35;
    zTickPos[i * 6 + 5] = Math.sin(a) * 3.9;
  }
  const zTickGeo = new THREE.BufferGeometry();
  zTickGeo.setAttribute('position', new THREE.BufferAttribute(zTickPos, 3));
  const zTicks = new THREE.LineSegments(
    zTickGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.38 })
  );
  group.add(zTicks);

  const TRAIL_N = 180;
  const loopBuf = new Float32Array(TRAIL_N * 3);
  const loopGeo = new THREE.BufferGeometry();
  loopGeo.setAttribute('position', new THREE.BufferAttribute(loopBuf, 3));
  const loopLine = new THREE.Line(
    loopGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core })
  );
  group.add(loopLine);

  const ringsGroup = new THREE.Group();
  group.add(ringsGroup);

  let phase = 0;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const outerR = v.outerR ?? 2.6;
    const ratio = v.ratio ?? 1.9;
    (sun.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (sun.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (sunHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (earth.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (earth.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (mars.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (mars.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (skyBeacon.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (rayLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (loopLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (zTicks.material as THREE.LineBasicMaterial).color.set(pal.wire);

    while (ringsGroup.children.length > 0) {
      const c = ringsGroup.children[0] as THREE.Mesh;
      ringsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    for (const [r, cHex] of [[1.3, pal.wire], [outerR, pal.mid], [3.75, pal.outer]] as const) {
      const g = new THREE.TorusGeometry(r, 0.015, 6, 84);
      g.rotateX(Math.PI / 2);
      const m = new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({ color: cHex, transparent: true, opacity: 0.42 })
      );
      ringsGroup.add(m);
    }

    const pos = loopGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < TRAIL_N; i++) {
      const t = (i / (TRAIL_N - 1)) * Math.PI * 3.5;
      const ex = Math.cos(t * ratio) * 1.3;
      const ez = Math.sin(t * ratio) * 1.3;
      const mx = Math.cos(t) * outerR;
      const mz = Math.sin(t) * outerR;
      const dx = mx - ex;
      const dz = mz - ez;
      const len = Math.hypot(dx, dz) || 1;
      pos.setXYZ(i, (dx / len) * 3.75, Math.sin(t * 2) * 0.28, (dz / len) * 3.75);
    }
    pos.needsUpdate = true;
  }

  function updateMotion(v: Record<string, number>, tPhase: number): void {
    const outerR = v.outerR ?? 2.6;
    const ratio = v.ratio ?? 1.9;
    const ex = Math.cos(tPhase * ratio) * 1.3;
    const ez = Math.sin(tPhase * ratio) * 1.3;
    const mx = Math.cos(tPhase) * outerR;
    const mz = Math.sin(tPhase) * outerR;
    earth.position.set(ex, 0, ez);
    mars.position.set(mx, 0, mz);

    const dx = mx - ex;
    const dz = mz - ez;
    const len = Math.hypot(dx, dz) || 1;
    const sx = (dx / len) * 3.75;
    const sy = Math.sin(tPhase * 2) * 0.28;
    const sz = (dz / len) * 3.75;
    skyBeacon.position.set(sx, sy, sz);
    const rp = rayGeo.attributes.position as THREE.BufferAttribute;
    rp.setXYZ(0, ex, 0, ez);
    rp.setXYZ(1, sx, sy, sz);
    rp.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  updateMotion(initialValues, 0);
  group.rotation.x = 0.28;

  return {
    group,
    getLessonAnchors: trackLandmarks(group, skyBeacon, mars, earth),
    updateGeometry(v, p) {
      rebuild(v, p);
      updateMotion(v, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * 0.85 * (v.speed ?? 0.9);
      }
      updateMotion(v, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 13. Sonnen- & Mondfinsternis · Kern- und Halbschatten (Umbra/Penumbra)
// ---------------------------------------------------------------------------
export function buildEclipse(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 26, 20),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    })
  );
  sun.position.set(-2.9, 0, 0);
  sun.userData.wireOpacity = 0.9;
  const sunCorona = createHaloSprite(initialPalette.core, 0.95, 0.28);
  sunCorona.position.copy(sun.position);
  group.add(sun, sunCorona);

  // Ecliptic plane reference ring
  const eclipticRing = new THREE.Mesh(
    new THREE.TorusGeometry(4.1, 0.012, 6, 96),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.24 })
  );
  eclipticRing.rotation.x = Math.PI / 2;
  eclipticRing.position.set(-2.9, 0, 0);
  group.add(eclipticRing);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 18),
    new THREE.MeshStandardMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.outer,
      emissiveIntensity: 0.35,
      roughness: 0.35,
    })
  );
  earth.position.set(1.2, 0, 0);
  earth.userData.wireOpacity = 0.88;
  const earthAtmo = createHaloSprite(initialPalette.mid, 0.48, 0.16);
  earthAtmo.position.copy(earth.position);
  group.add(earth, earthAtmo);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 18, 14),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, roughness: 0.5 })
  );
  group.add(moon);

  // Umbra (core shadow) & Penumbra (wider half-shadow cone) behind Earth
  const umbraGeo = new THREE.ConeGeometry(0.42, 2.8, 22, 1, true);
  umbraGeo.rotateZ(-Math.PI / 2);
  const umbra = new THREE.Mesh(
    umbraGeo,
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
    })
  );
  umbra.position.set(2.6, 0, 0);

  const penumbraGeo = new THREE.CylinderGeometry(0.42, 0.92, 2.9, 22, 1, true);
  penumbraGeo.rotateZ(-Math.PI / 2);
  const penumbra = new THREE.Mesh(
    penumbraGeo,
    new THREE.MeshBasicMaterial({
      color: initialPalette.wire,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
    })
  );
  penumbra.position.set(2.65, 0, 0);

  // Moon shadow cone
  const moonShadowGeo = new THREE.ConeGeometry(0.16, 1.8, 16, 1, true);
  moonShadowGeo.rotateZ(-Math.PI / 2);
  const moonShadow = new THREE.Mesh(
    moonShadowGeo,
    new THREE.MeshBasicMaterial({ color: initialPalette.outer, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
  );
  group.add(umbra, penumbra, moonShadow);

  // Moon orbit ring + ascending/descending orbital node markers
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.014, 6, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.45 })
  );
  orbitRing.rotation.x = Math.PI / 2;
  orbitRing.position.set(1.2, 0, 0);
  group.add(orbitRing);

  const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
  const node1 = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
  const node2 = new THREE.Mesh(nodeGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
  group.add(node1, node2);

  // Tangent light rays from Sun limbs past Earth
  const rayPos = new Float32Array(4 * 3);
  const rayGeo = new THREE.BufferGeometry();
  rayGeo.setAttribute('position', new THREE.BufferAttribute(rayPos, 3));
  const rayLines = new THREE.LineSegments(
    rayGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.28 })
  );
  group.add(rayLines);

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const tilt = ((v.tilt ?? 5) * Math.PI) / 180;
    const d = v.moonDist ?? 1.75;
    (sun.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (sun.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (sunCorona.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (eclipticRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (earth.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (earthAtmo.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (moon.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (umbra.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (penumbra.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (moonShadow.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (orbitRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (node1.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (node2.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (rayLines.material as THREE.LineBasicMaterial).color.set(pal.core);

    orbitRing.scale.setScalar(d / 1.75);
    orbitRing.rotation.y = tilt;
    node1.position.set(1.2 + d, 0, 0);
    node2.position.set(1.2 - d, 0, 0);

    const ang = tPhase * 1.1;
    const mx = 1.2 + Math.cos(ang) * d;
    const mz = Math.sin(ang) * d;
    const my = Math.sin(ang) * d * Math.sin(tilt);
    moon.position.set(mx, my, mz);
    moonShadow.position.set(mx + 0.9, my, mz);

    const rp = rayGeo.attributes.position as THREE.BufferAttribute;
    rp.setXYZ(0, -2.9, 0.68, 0);
    rp.setXYZ(1, 3.9, -0.04, 0);
    rp.setXYZ(2, -2.9, -0.68, 0);
    rp.setXYZ(3, 3.9, 0.04, 0);
    rp.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, moonShadow, node1, node2, moon),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.85);
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}
