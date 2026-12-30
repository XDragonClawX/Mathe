export { buildConformal } from './conformalBuilder';
export { buildZeta } from './zetaBuilder';
export { buildBlockSeries } from './blockSeriesBuilder';
import { trackLandmarks } from './lessonAnchors';
import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  _colOut,
  _dummy,
  _up,
  _vecA,
  _vecB,
  disposeObjectTree,
  sampleGradient,
} from './builderShared';

function gcdInt(a: number, b: number): number {
  // Ungültige Eingaben (NaN, Unendlich) würden die Schleife nie beenden
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 1;
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y > 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

export function buildTorusKnot(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R_MAJOR = 2.45;
  const R_MINOR = 1.05;

  // Translucent reference torus manifold + equatorial/meridian calibration rings
  const cageGeo = new THREE.TorusGeometry(R_MAJOR, R_MINOR, 24, 68);
  cageGeo.rotateX(Math.PI / 2);
  const cageMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  const cageMesh = new THREE.Mesh(cageGeo, cageMat);
  cageMesh.userData.hideInWireframe = true;
  group.add(cageMesh);

  const majorSpineGeo = new THREE.TorusGeometry(R_MAJOR, 0.014, 6, 96);
  majorSpineGeo.rotateX(Math.PI / 2);
  const majorSpineMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.34,
  });
  const majorSpine = new THREE.Mesh(majorSpineGeo, majorSpineMat);
  group.add(majorSpine);

  let knotsGroup = new THREE.Group();
  group.add(knotsGroup);

  // Traveling energy beads + glowing outer shells
  const BEAD_COUNT = 18;
  const beadGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const beadMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.core,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  beads.userData.wireOpacity = 0.9;
  group.add(beads);

  const beadHaloGeo = new THREE.TorusGeometry(0.17, 0.016, 8, 20);
  const beadHaloMat = new THREE.MeshBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.72,
  });
  const beadHalos = new THREE.InstancedMesh(beadHaloGeo, beadHaloMat, BEAD_COUNT);
  beadHalos.frustumCulled = false;
  group.add(beadHalos);

  // Cross-sectional Frenet-Serret gauge collars along the knot
  const COLLAR_MAX = 42;
  const collarGeo = new THREE.TorusGeometry(1.0, 0.14, 8, 18);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: initialPalette.mid,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.85,
  });
  const collars = new THREE.InstancedMesh(collarGeo, collarMat, COLLAR_MAX);
  collars.frustumCulled = false;
  collars.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(COLLAR_MAX * 3),
    3
  );
  collars.userData.wireOpacity = 0.82;
  group.add(collars);

  let curves: THREE.CatmullRomCurve3[] = [];
  let phase = 0;
  const _tan = new THREE.Vector3();
  const _norm = new THREE.Vector3();
  const _binorm = new THREE.Vector3();

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    disposeObjectTree(knotsGroup);
    group.remove(knotsGroup);
    knotsGroup = new THREE.Group();
    group.add(knotsGroup);

    const p = Math.max(1, Math.round(values.p ?? 3));
    const q = Math.max(1, Math.round(values.q ?? 5));
    const tubeR = Math.max(0.06, Math.min(0.32, values.tube ?? 0.17));
    const comp = gcdInt(p, q);
    const pSub = p / comp;
    const qSub = q / comp;

    curves = [];
    const samples = Math.max(180, Math.min(400, 140 + (pSub + qSub) * 32));

    for (let c = 0; c < comp; c++) {
      const phaseShift = (c / comp) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < samples; i++) {
        const t = (i / samples) * Math.PI * 2;
        const rLocal = R_MAJOR + Math.cos(qSub * t + phaseShift) * R_MINOR;
        const x = rLocal * Math.cos(pSub * t);
        const z = rLocal * Math.sin(pSub * t);
        const y = Math.sin(qSub * t + phaseShift) * R_MINOR;
        pts.push(new THREE.Vector3(x, y, z));
      }

      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
      curves.push(curve);

      // Primary sculpted knot tube
      const tubeGeo = new THREE.TubeGeometry(curve, samples, tubeR, 18, true);
      const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const yNorm = THREE.MathUtils.clamp((pos.getY(i) / R_MINOR + 1) * 0.5, 0, 1);
        const compShift = comp > 1 ? (c / comp) * 0.35 : 0;
        const g = ((1 - yNorm) * 0.72 + compShift) % 1;
        sampleGradient(g, palette, _colOut);
        cols[i * 3] = _colOut.r;
        cols[i * 3 + 1] = _colOut.g;
        cols[i * 3 + 2] = _colOut.b;
      }
      tubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

      const tubeMat = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.2,
        metalness: 0.78,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.userData.wireOpacity = 0.84;
      knotsGroup.add(tubeMesh);

      // Twin helical surface guide veins coiled smoothly around the knot tube
      const frames = curve.computeFrenetFrames(samples, true);
      const veinTurns = (pSub + qSub) * 3;
      for (let vIdx = 0; vIdx < 2; vIdx++) {
        const ribPts: THREE.Vector3[] = [];
        const offsetAngle = vIdx * Math.PI;
        for (let i = 0; i < samples; i++) {
          const u = i / samples;
          const pt = curve.getPointAt(u);
          const angle = u * Math.PI * 2 * veinTurns + offsetAngle;
          const nVec = frames.normals[i];
          const bVec = frames.binormals[i];
          const rad = tubeR * 1.14;
          ribPts.push(
            new THREE.Vector3(
              pt.x + (nVec.x * Math.cos(angle) + bVec.x * Math.sin(angle)) * rad,
              pt.y + (nVec.y * Math.cos(angle) + bVec.y * Math.sin(angle)) * rad,
              pt.z + (nVec.z * Math.cos(angle) + bVec.z * Math.sin(angle)) * rad
            )
          );
        }
        const ribCurve = new THREE.CatmullRomCurve3(ribPts, true);
        const ribGeo = new THREE.TubeGeometry(ribCurve, samples, tubeR * 0.16, 6, true);
        const ribMat = new THREE.MeshStandardMaterial({
          color: vIdx === 0 ? palette.core : palette.mid,
          emissive: vIdx === 0 ? palette.core : palette.mid,
          emissiveIntensity: 0.42,
          roughness: 0.22,
          metalness: 0.72,
        });
        const ribMesh = new THREE.Mesh(ribGeo, ribMat);
        ribMesh.userData.wireOpacity = 0.72;
        knotsGroup.add(ribMesh);
      }
    }

    // Place Frenet-Serret collars evenly along the curves
    const collarCount = Math.min(COLLAR_MAX, Math.max(12, (p + q) * 3));
    collars.count = collarCount;
    const zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < collarCount; i++) {
      const curve = curves[i % curves.length];
      const u = i / collarCount;
      curve.getPointAt(u, _vecA);
      curve.getTangentAt(u, _tan).normalize();
      _dummy.position.copy(_vecA);
      _dummy.quaternion.setFromUnitVectors(zAxis, _tan);
      _dummy.scale.setScalar(tubeR * 1.26);
      _dummy.updateMatrix();
      collars.setMatrixAt(i, _dummy.matrix);
      sampleGradient((i / collarCount + 0.15) % 1, palette, _colOut);
      collars.setColorAt(i, _colOut);
    }
    collars.instanceMatrix.needsUpdate = true;
    if (collars.instanceColor) collars.instanceColor.needsUpdate = true;
    collars.computeBoundingSphere();

    // Meridian calibration rings around embedding torus
    const meridianMat = new THREE.MeshBasicMaterial({
      color: palette.wire,
      transparent: true,
      opacity: 0.22,
    });
    const meridians = 8;
    for (let m = 0; m < meridians; m++) {
      const ang = (m / meridians) * Math.PI * 2;
      const mGeo = new THREE.TorusGeometry(R_MINOR, 0.011, 6, 36);
      const mMesh = new THREE.Mesh(mGeo, meridianMat);
      mMesh.position.set(Math.cos(ang) * R_MAJOR, 0, Math.sin(ang) * R_MAJOR);
      mMesh.rotation.y = -ang;
      mMesh.userData.hideInWireframe = true;
      knotsGroup.add(mMesh);
    }

    cageMat.color.set(palette.wire);
    majorSpineMat.color.set(palette.wire);
    beadMat.color.set(palette.core);
    beadMat.emissive.set(palette.core);
    beadHaloMat.color.set(palette.mid);
    collarMat.emissive.set(palette.mid);
  }

  function updateBeads(t: number) {
    if (curves.length === 0) return;
    const zAxis = _norm.set(0, 0, 1);
    for (let i = 0; i < BEAD_COUNT; i++) {
      const curve = curves[i % curves.length];
      const u = ((t * 0.12 + i / BEAD_COUNT) % 1 + 1) % 1;
      curve.getPointAt(u, _vecA);
      curve.getTangentAt(u, _binorm).normalize();
      _dummy.position.copy(_vecA);
      _dummy.rotation.set(0, 0, 0);
      const s = 0.78 + (i % 3) * 0.18;
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      beads.setMatrixAt(i, _dummy.matrix);

      _dummy.quaternion.setFromUnitVectors(zAxis, _binorm);
      _dummy.scale.setScalar(s * 1.15);
      _dummy.updateMatrix();
      beadHalos.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beadHalos.instanceMatrix.needsUpdate = true;
    beads.computeBoundingSphere();
    beadHalos.computeBoundingSphere();
  }

  rebuild(initialValues, initialPalette);
  updateBeads(0);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
      updateBeads(phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
      updateBeads(phase);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.75);
        phase += delta * sp;
        group.rotation.y += delta * 0.18 * (0.35 + sp * 0.55);
      }
      updateBeads(phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildMobius(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R_BASE = 2.85;
  const U_SEGS = 160;
  const V_SEGS = 22;
  const VERT_COUNT = (U_SEGS + 1) * (V_SEGS + 1);

  const posBuf = new Float32Array(VERT_COUNT * 3);
  const colBuf = new Float32Array(VERT_COUNT * 3);
  const posAttr = new THREE.BufferAttribute(posBuf, 3);
  const colAttr = new THREE.BufferAttribute(colBuf, 3);
  const indices: number[] = [];
  const row = V_SEGS + 1;
  for (let i = 0; i < U_SEGS; i++) {
    for (let j = 0; j < V_SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', posAttr);
  ribbonGeo.setAttribute('color', colAttr);
  ribbonGeo.setIndex(indices);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.62,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.userData.wireOpacity = 0.82;
  group.add(ribbonMesh);

  const edgeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.86,
  });
  const edgeBufA = new Float32Array((U_SEGS * 2 + 1) * 3);
  const edgeAttrA = new THREE.BufferAttribute(edgeBufA, 3);
  const edgeGeoA = new THREE.BufferGeometry();
  edgeGeoA.setAttribute('position', edgeAttrA);
  const edgeLineA = new THREE.Line(edgeGeoA, edgeMat);

  const edgeBufB = new Float32Array((U_SEGS + 1) * 3);
  const edgeAttrB = new THREE.BufferAttribute(edgeBufB, 3);
  const edgeGeoB = new THREE.BufferGeometry();
  edgeGeoB.setAttribute('position', edgeAttrB);
  const edgeLineB = new THREE.Line(edgeGeoB, edgeMat);

  edgeLineA.userData.wireOpacity = 0.96;
  edgeLineB.userData.wireOpacity = 0.96;
  group.add(edgeLineA, edgeLineB);

  const markerGroup = new THREE.Group();
  const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.75, 10);
  rodGeo.translate(0, 0.375, 0);
  const rodMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const rodMesh = new THREE.Mesh(rodGeo, rodMat);
  const tipGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const tipMesh = new THREE.Mesh(tipGeo, rodMat);
  tipMesh.position.y = 0.78;
  markerGroup.add(rodMesh, tipMesh);
  markerGroup.userData.wireOpacity = 0.92;
  group.add(markerGroup);

  const _tangent = new THREE.Vector3();
  const _across = new THREE.Vector3();
  const _normal = new THREE.Vector3();

  let phase = 0;

  function evalPoint(
    u: number,
    s: number,
    twists: number,
    halfW: number,
    ripple: number,
    t: number,
    target: THREE.Vector3
  ): THREE.Vector3 {
    const theta = u * Math.PI * 2;
    const halfAngle = (twists * theta) / 2;
    const wave = ripple * Math.sin(theta * 3 - t * 2.1);
    // Bei ungerader Drehungszahl klappt cos(halfAngle) nach einem Umlauf das Vorzeichen um.
    // Eine halbe Welle mehr gleicht das aus, sonst klafft das Band an der Naht.
    const lift = twists % 2 === 1 ? ripple * Math.sin(theta * 3.5 - t * 2.1) : wave;
    const localS = s * halfW;
    const r = R_BASE + localS * Math.cos(halfAngle) + wave * 0.65;
    const x = r * Math.cos(theta);
    const z = r * Math.sin(theta);
    const y = localS * Math.sin(halfAngle) + lift * Math.cos(halfAngle);
    return target.set(x, y, z);
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const twists = Math.max(1, Math.round(values.twists ?? 1));
    const halfW = Math.max(0.4, (values.width ?? 1.2) * 0.95);
    const ripple = values.ripple ?? 0.14;

    let ptr = 0;
    for (let i = 0; i <= U_SEGS; i++) {
      const u = i / U_SEGS;
      for (let j = 0; j <= V_SEGS; j++) {
        const v = j / V_SEGS;
        const s = v * 2 - 1;
        evalPoint(u, s, twists, halfW, ripple, t, _vecA);
        posBuf[ptr] = _vecA.x;
        posBuf[ptr + 1] = _vecA.y;
        posBuf[ptr + 2] = _vecA.z;

        const grad = 0.2 + 0.72 * (0.5 + 0.5 * Math.sin(u * Math.PI * 2));
        const edgeBoost = Math.pow(Math.abs(s), 1.6) * 0.25;
        sampleGradient(Math.max(0, Math.min(1, grad - edgeBoost)), palette, _colOut);
        colBuf[ptr] = _colOut.r;
        colBuf[ptr + 1] = _colOut.g;
        colBuf[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    ribbonGeo.computeVertexNormals();

    if (twists % 2 === 1) {
      const countA = U_SEGS * 2 + 1;
      for (let i = 0; i < countA; i++) {
        evalPoint(i / U_SEGS, 1, twists, halfW, ripple, t, _vecA);
        edgeAttrA.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
      }
      edgeAttrA.needsUpdate = true;
      edgeGeoA.setDrawRange(0, countA);
      edgeLineB.visible = false;
    } else {
      const count = U_SEGS + 1;
      for (let i = 0; i < count; i++) {
        const u = i / U_SEGS;
        evalPoint(u, 1, twists, halfW, ripple, t, _vecA);
        edgeAttrA.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
        evalPoint(u, -1, twists, halfW, ripple, t, _vecA);
        edgeAttrB.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
      }
      edgeAttrA.needsUpdate = true;
      edgeAttrB.needsUpdate = true;
      edgeGeoA.setDrawRange(0, count);
      edgeGeoB.setDrawRange(0, count);
      edgeLineB.visible = true;
    }

    // Auf einem einseitigen Band ist der Läufer erst nach zwei Umläufen wieder am Anfang.
    const uMark = (t * 0.16) % (twists % 2 === 1 ? 2 : 1);
    evalPoint(uMark, 0, twists, halfW, ripple, t, _vecA);
    evalPoint(uMark, 0.2, twists, halfW, ripple, t, _vecB);
    evalPoint(uMark + 0.004, 0, twists, halfW, ripple, t, _tangent).sub(_vecA).normalize();
    _across.copy(_vecB).sub(_vecA).normalize();
    _normal.crossVectors(_tangent, _across).normalize();
    markerGroup.position.copy(_vecA);
    markerGroup.quaternion.setFromUnitVectors(_up, _normal);

    edgeMat.color.set(palette.core);
    rodMat.color.set(palette.core);
  }

  rebuild(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, null, markerGroup),
    updateGeometry(values, palette) {
      rebuild(values, palette, phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.7);
        phase += delta * sp;
        group.rotation.y += delta * 0.16 * (0.35 + sp * 0.55);
      }
      rebuild(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

function superEval(angle: number, m: number, n1: number, n2: number, n3: number): number {
  const t1 = Math.pow(Math.abs(Math.cos((m * angle) / 4)), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * angle) / 4)), n3);
  const sum = t1 + t2;
  if (sum < 1e-6) return 0.1;
  return THREE.MathUtils.clamp(Math.pow(sum, -1 / Math.max(0.2, n1)), 0.08, 2.1);
}

export function buildSuperformula(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const LON_SEGS = 96;
  const LAT_SEGS = 56;
  const VERT_COUNT = (LON_SEGS + 1) * (LAT_SEGS + 1);

  const posBuf = new Float32Array(VERT_COUNT * 3);
  const colBuf = new Float32Array(VERT_COUNT * 3);
  const posAttr = new THREE.BufferAttribute(posBuf, 3);
  const colAttr = new THREE.BufferAttribute(colBuf, 3);
  const indices: number[] = [];

  const row = LAT_SEGS + 1;
  for (let i = 0; i < LON_SEGS; i++) {
    for (let j = 0; j < LAT_SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setIndex(indices);

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.58,
    clearcoat: 0.75,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.wireOpacity = 0.85;
  group.add(mesh);

  const wireSkinMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  });
  const wireSkin = new THREE.Mesh(geo, wireSkinMat);
  wireSkin.scale.setScalar(1.012);
  wireSkin.userData.hideInWireframe = true;
  group.add(wireSkin);

  const r1Arr = new Float32Array(LON_SEGS + 1);
  const cosThetaArr = new Float32Array(LON_SEGS + 1);
  const sinThetaArr = new Float32Array(LON_SEGS + 1);
  for (let i = 0; i <= LON_SEGS; i++) {
    const theta = -Math.PI + (i / LON_SEGS) * Math.PI * 2;
    cosThetaArr[i] = Math.cos(theta);
    sinThetaArr[i] = Math.sin(theta);
  }
  const r2Arr = new Float32Array(LAT_SEGS + 1);
  const cosPhiArr = new Float32Array(LAT_SEGS + 1);
  const sinPhiArr = new Float32Array(LAT_SEGS + 1);
  for (let j = 0; j <= LAT_SEGS; j++) {
    const phi = -Math.PI / 2 + (j / LAT_SEGS) * Math.PI;
    cosPhiArr[j] = Math.cos(phi);
    sinPhiArr[j] = Math.sin(phi);
  }

  let phase = 0;

  function deform(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const m = Math.round(values.symmetry ?? 6);
    const pulse = values.pulse ?? 0.75;
    const breath = Math.sin(t * 0.85) * 0.18 * pulse;
    const n1 = Math.max(0.28, (values.n1 ?? 0.85) + breath * 0.65);
    const n2 = Math.max(0.35, (values.n2 ?? 1.85) - breath * 0.45);
    const n3 = n2;

    for (let i = 0; i <= LON_SEGS; i++) {
      const theta = -Math.PI + (i / LON_SEGS) * Math.PI * 2;
      r1Arr[i] = superEval(theta, m, n1, n2, n3);
    }

    let maxRad = 0.001;
    const latM = Math.max(2, Math.round(m * 0.66));
    for (let j = 0; j <= LAT_SEGS; j++) {
      const phi = -Math.PI / 2 + (j / LAT_SEGS) * Math.PI;
      r2Arr[j] = superEval(phi, latM, n1, n2, n3);
    }

    for (let i = 0; i <= LON_SEGS; i++) {
      for (let j = 0; j <= LAT_SEGS; j++) {
        const rad = r1Arr[i] * r2Arr[j];
        if (rad > maxRad) maxRad = rad;
      }
    }
    const normScale = 3.05 / Math.max(0.5, maxRad);

    let ptr = 0;
    for (let i = 0; i <= LON_SEGS; i++) {
      const r1 = r1Arr[i];
      const ct = cosThetaArr[i];
      const st = sinThetaArr[i];
      for (let j = 0; j <= LAT_SEGS; j++) {
        const r2 = r2Arr[j];
        const cp = cosPhiArr[j];
        const sp = sinPhiArr[j];
        const rRaw = r1 * r2;
        const r = rRaw * normScale;

        const x = r * cp * ct;
        const z = r * cp * st;
        const y = r * sp;

        posBuf[ptr] = x;
        posBuf[ptr + 1] = y;
        posBuf[ptr + 2] = z;

        const radNorm = THREE.MathUtils.clamp(rRaw / maxRad, 0, 1);
        sampleGradient(1 - radNorm * 0.92, palette, _colOut);
        colBuf[ptr] = _colOut.r;
        colBuf[ptr + 1] = _colOut.g;
        colBuf[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geo.computeVertexNormals();
    wireSkinMat.color.set(palette.wire);
  }

  deform(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      deform(values, palette, phase);
    },
    updatePalette(palette, values) {
      deform(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.22;
        group.rotation.x = Math.sin(phase * 0.28) * 0.16;
      }
      deform(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildHyperboloid(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STRUTS = 64;

  const strutGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6);
  const strutMatA = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.25,
    metalness: 0.78,
  });
  const strutMatB = new THREE.MeshStandardMaterial({
    color: initialPalette.mid,
    roughness: 0.28,
    metalness: 0.74,
  });
  const strutsA = new THREE.InstancedMesh(strutGeo, strutMatA, MAX_STRUTS);
  const strutsB = new THREE.InstancedMesh(strutGeo, strutMatB, MAX_STRUTS);
  strutsA.frustumCulled = false;
  strutsB.frustumCulled = false;
  strutsA.userData.wireOpacity = 0.88;
  strutsB.userData.wireOpacity = 0.76;
  group.add(strutsA, strutsB);

  const ringGeo = new THREE.TorusGeometry(1, 0.028, 12, 96);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.88,
  });
  const topRing = new THREE.Mesh(ringGeo, ringMat);
  const botRing = new THREE.Mesh(ringGeo, ringMat);
  const waistMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.65,
  });
  const waistRing = new THREE.Mesh(ringGeo, waistMat);
  topRing.userData.wireOpacity = 0.85;
  botRing.userData.wireOpacity = 0.85;
  waistRing.userData.wireOpacity = 0.85;
  group.add(topRing, botRing, waistRing);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.outer,
    roughness: 0.35,
    metalness: 0.35,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const skinMesh = new THREE.Mesh(new THREE.BufferGeometry(), skinMat);
  skinMesh.userData.hideInWireframe = true;
  group.add(skinMesh);

  const _top = new THREE.Vector3();
  const _bot = new THREE.Vector3();
  let pullingRing = false;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const twistRad = THREE.MathUtils.degToRad(values.twist ?? 112);
    const R = values.waist ?? 2.35;
    const count = Math.max(12, Math.min(MAX_STRUTS, Math.round(values.struts ?? 36)));
    const H = values.height ?? 4.5;
    const halfH = H * 0.5;
    const waistR = Math.max(0.18, R * Math.abs(Math.cos(twistRad * 0.5)));

    topRing.position.y = halfH;
    topRing.scale.setScalar(R);
    botRing.position.y = -halfH;
    botRing.scale.setScalar(R);
    waistRing.scale.set(waistR, 0.7, waistR);

    strutsA.count = count;
    strutsB.count = count;

    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2;
      _bot.set(Math.cos(a0) * R, -halfH, Math.sin(a0) * R);
      _top.set(Math.cos(a0 + twistRad) * R, halfH, Math.sin(a0 + twistRad) * R);
      _vecA.copy(_top).sub(_bot);
      const lenA = _vecA.length();
      _vecA.normalize();
      _dummy.position.copy(_bot).addScaledVector(_vecA, lenA * 0.5);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.scale.set(1, lenA, 1);
      _dummy.updateMatrix();
      strutsA.setMatrixAt(i, _dummy.matrix);

      _top.set(Math.cos(a0 - twistRad) * R, halfH, Math.sin(a0 - twistRad) * R);
      _vecA.copy(_top).sub(_bot);
      const lenB = _vecA.length();
      _vecA.normalize();
      _dummy.position.copy(_bot).addScaledVector(_vecA, lenB * 0.5);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.scale.set(1, lenB, 1);
      _dummy.updateMatrix();
      strutsB.setMatrixAt(i, _dummy.matrix);
    }

    strutsA.instanceMatrix.needsUpdate = true;
    strutsB.instanceMatrix.needsUpdate = true;
    strutsA.computeBoundingSphere();
    strutsB.computeBoundingSphere();

    const uSegs = 64;
    const vSegs = 20;
    const positions = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
    const indices: number[] = [];
    let ptr = 0;
    for (let i = 0; i <= uSegs; i++) {
      const a0 = (i / uSegs) * Math.PI * 2;
      const bx = Math.cos(a0) * R;
      const bz = Math.sin(a0) * R;
      const tx = Math.cos(a0 + twistRad) * R;
      const tz = Math.sin(a0 + twistRad) * R;
      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        positions[ptr++] = bx + (tx - bx) * v;
        positions[ptr++] = -halfH + H * v;
        positions[ptr++] = bz + (tz - bz) * v;
      }
    }
    const row = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setIndex(indices);
    sGeo.computeVertexNormals();
    skinMesh.geometry.dispose();
    skinMesh.geometry = sGeo;

    strutMatA.color.set(palette.core);
    strutMatB.color.set(palette.mid);
    ringMat.color.set(palette.core);
    waistMat.color.set(palette.wire);
    skinMat.color.set(palette.outer);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    // Die vielen hellen Streben sollen auch im Bereich der Taille einzeln erkennbar bleiben.
    getBloomScale: () => 0.18,
    getDragHandles: () => [{
      id: 'topRing', label: 'Höhe am oberen Ring ändern',
      position: [topRing.scale.x, topRing.position.y, 0],
      hitRadiusPx: 24, plane: 'vertical',
    }],
    onDragHandle(id, point) {
      if (id !== 'topRing') return null;
      pullingRing = true;
      const height = THREE.MathUtils.clamp(Math.round(point.y * 20) / 10, 2.8, 6);
      return { values: { height }, readout: `Höhe · ${height.toFixed(1).replace('.', ',')}` };
    },
    onDragEnd() { pullingRing = false; },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing && !pullingRing) group.rotation.y += delta * 0.22;
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildPlatonic(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const facetMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const facetMesh = new THREE.Mesh(new THREE.BufferGeometry(), facetMat);
  facetMesh.userData.wireOpacity = 0.82;
  group.add(facetMesh);

  const edgeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.65,
  });
  const edgeLines = new THREE.LineSegments(new THREE.BufferGeometry(), edgeMat);
  edgeLines.userData.wireOpacity = 0.94;
  group.add(edgeLines);

  const dualMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.55,
  });
  const dualLines = new THREE.LineSegments(new THREE.BufferGeometry(), dualMat);
  dualLines.userData.wireOpacity = 0.82;
  group.add(dualLines);

  const coreGeo = new THREE.OctahedronGeometry(0.45, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.userData.wireOpacity = 0.72;
  group.add(coreMesh);

  let basePositions: Float32Array = new Float32Array(0);
  let faceNormals: Float32Array = new Float32Array(0);
  let animTime = 0;

  function makeSolidGeo(order: number, detail: number, radius: number): THREE.BufferGeometry {
    switch (order) {
      case 0:
        return new THREE.TetrahedronGeometry(radius, detail);
      case 1:
        return new THREE.OctahedronGeometry(radius, detail);
      case 3:
        return new THREE.DodecahedronGeometry(radius, detail);
      case 2:
      default:
        return new THREE.IcosahedronGeometry(radius, detail);
    }
  }

  function makeDualGeo(order: number, radius: number): THREE.BufferGeometry {
    switch (order) {
      case 0: {
        const g = new THREE.TetrahedronGeometry(radius, 0);
        g.rotateY(Math.PI / 2);
        g.rotateZ(Math.PI);
        return g;
      }
      case 1:
        return new THREE.BoxGeometry(radius * 1.18, radius * 1.18, radius * 1.18);
      case 3:
        return new THREE.IcosahedronGeometry(radius * 0.96, 0);
      case 2:
      default:
        return new THREE.DodecahedronGeometry(radius * 1.02, 0);
    }
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const order = Math.max(0, Math.min(3, Math.round(values.order ?? 2)));
    const detail = Math.max(0, Math.min(2, Math.round(values.detail ?? 1)));
    const dualAmt = Math.max(0, Math.min(1, values.dual ?? 0.75));

    const solidRaw = makeSolidGeo(order, detail, 2.35);
    const geo = solidRaw.index ? solidRaw.toNonIndexed() : solidRaw.clone();
    solidRaw.dispose();

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    basePositions = new Float32Array(posAttr.array.length);
    basePositions.set(posAttr.array as Float32Array);

    const triCount = posAttr.count / 3;
    faceNormals = new Float32Array(triCount * 3);
    const cols = new Float32Array(posAttr.count * 3);

    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3;
      const x0 = basePositions[i0 * 3];
      const y0 = basePositions[i0 * 3 + 1];
      const z0 = basePositions[i0 * 3 + 2];
      const x1 = basePositions[(i0 + 1) * 3];
      const y1 = basePositions[(i0 + 1) * 3 + 1];
      const z1 = basePositions[(i0 + 1) * 3 + 2];
      const x2 = basePositions[(i0 + 2) * 3];
      const y2 = basePositions[(i0 + 2) * 3 + 1];
      const z2 = basePositions[(i0 + 2) * 3 + 2];

      _vecA.set((x0 + x1 + x2) / 3, (y0 + y1 + y2) / 3, (z0 + z1 + z2) / 3).normalize();
      faceNormals[t * 3] = _vecA.x;
      faceNormals[t * 3 + 1] = _vecA.y;
      faceNormals[t * 3 + 2] = _vecA.z;

      const grad = THREE.MathUtils.clamp((_vecA.y + 1) * 0.5, 0, 1);
      sampleGradient(1 - grad * 0.85, palette, _colOut);
      for (let v = 0; v < 3; v++) {
        const idx = (i0 + v) * 3;
        cols[idx] = _colOut.r;
        cols[idx + 1] = _colOut.g;
        cols[idx + 2] = _colOut.b;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();

    facetMesh.geometry.dispose();
    facetMesh.geometry = geo;

    edgeLines.geometry.dispose();
    edgeLines.geometry = new THREE.EdgesGeometry(geo, 12);

    const dGeo = makeDualGeo(order, 3.15);
    dualLines.geometry.dispose();
    dualLines.geometry = new THREE.EdgesGeometry(dGeo);
    dGeo.dispose();
    dualLines.visible = dualAmt > 0.02;
    dualMat.opacity = dualAmt * 0.72;
    dualLines.userData.wireOpacity = Math.max(0.15, dualAmt * 0.88);

    edgeMat.color.set(palette.core);
    dualMat.color.set(palette.core);
    coreMat.color.set(palette.core);

    applyExplode(values.explode ?? 0.16, 0);
  }

  function applyExplode(explode: number, breath: number) {
    const posAttr = facetMesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr || basePositions.length === 0) return;
    const dist = Math.max(0, explode * 1.1 + breath * 0.14);
    const triCount = faceNormals.length / 3;
    for (let t = 0; t < triCount; t++) {
      const nx = faceNormals[t * 3] * dist;
      const ny = faceNormals[t * 3 + 1] * dist;
      const nz = faceNormals[t * 3 + 2] * dist;
      const base = t * 9;
      for (let v = 0; v < 3; v++) {
        const o = base + v * 3;
        posAttr.array[o] = basePositions[o] + nx;
        posAttr.array[o + 1] = basePositions[o + 1] + ny;
        posAttr.array[o + 2] = basePositions[o + 2] + nz;
      }
    }
    posAttr.needsUpdate = true;
    edgeLines.scale.setScalar(1 + dist * 0.42);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.2;
        dualLines.rotation.y -= delta * 0.36;
        dualLines.rotation.x += delta * 0.14;
        coreMesh.rotation.y -= delta * 0.55;
        coreMesh.rotation.z += delta * 0.28;
      }
      applyExplode(values.explode ?? 0.16, Math.sin(animTime * 1.15) * 0.5 + 0.5);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}
