import { trackLandmarks } from './lessonAnchors';
import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';
import { disposeObjectTree } from './builderShared';

const _tmpVec = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _tmpObj = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _upAxis = new THREE.Vector3(0, 1, 0);

function seededRand(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const disposeTree = disposeObjectTree;

function sampleGrad(
  palette: PaletteConfig,
  t: number,
  target = new THREE.Color()
): THREE.Color {
  const c0 = new THREE.Color(palette.core);
  const c1 = new THREE.Color(palette.mid);
  const c2 = new THREE.Color(palette.outer);
  const clamped = THREE.MathUtils.clamp(t, 0, 1);
  if (clamped < 0.5) {
    return target.copy(c0).lerp(c1, clamped * 2);
  }
  return target.copy(c1).lerp(c2, (clamped - 0.5) * 2);
}

// ============================================================================
// 1. 3D-Wasserstoff-Orbitale (n, l, m)
// ============================================================================

function factorial(k: number): number {
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

function assocLegendre(l: number, mAbs: number, x: number): number {
  const clampedX = Math.max(-1, Math.min(1, x));
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, 1 - clampedX * clampedX));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = clampedX * (2.0 * mAbs + 1.0) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll =
      ((2.0 * ll - 1.0) * clampedX * pmmp1 - (ll + mAbs - 1.0) * pmm) /
      (ll - mAbs);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

function assocLaguerre(k: number, alpha: number, x: number): number {
  if (k <= 0) return 1;
  if (k === 1) return 1 + alpha - x;
  let l0 = 1;
  let l1 = 1 + alpha - x;
  for (let i = 2; i <= k; i++) {
    const next =
      ((2 * i - 1 + alpha - x) * l1 - (i - 1 + alpha) * l0) / i;
    l0 = l1;
    l1 = next;
  }
  return l1;
}

function hydrogenPsi(
  n: number,
  l: number,
  m: number,
  rPhys: number,
  theta: number,
  phi: number
): number {
  const rho = (2 * rPhys) / n;
  const lagK = n - l - 1;
  const radial =
    Math.exp(-rho * 0.5) *
    Math.pow(rho, l) *
    assocLaguerre(lagK, 2 * l + 1, rho);

  const mAbs = Math.abs(m);
  const normY = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) *
      (factorial(l - mAbs) / factorial(l + mAbs))
  );
  const plm = assocLegendre(l, mAbs, Math.cos(theta));
  let angular = normY * plm;
  if (m > 0) angular *= Math.SQRT2 * Math.cos(mAbs * phi);
  else if (m < 0) angular *= Math.SQRT2 * Math.sin(mAbs * phi);

  return radial * angular;
}

export function buildOrbitals(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_POINTS = 2200;

  const dotGeo = new THREE.IcosahedronGeometry(0.048, 1);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cloudMesh = new THREE.InstancedMesh(dotGeo, dotMat, MAX_POINTS);
  cloudMesh.frustumCulled = false;
  cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(cloudMesh);

  // Atomic nucleus + inner halo
  const nucleusGeo = new THREE.SphereGeometry(0.14, 24, 18);
  const nucleusMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.6,
    roughness: 0.25,
    metalness: 0.2,
  });
  const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat);
  group.add(nucleus);

  // Coordinate nodal guide rings
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 2.85, 0, Math.sin(a) * 2.85));
  }
  const eqGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const eqMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.3,
  });
  const eqRing = new THREE.Line(eqGeo, eqMat);
  eqRing.userData.hideInWireframe = true;
  group.add(eqRing);

  const vertRing = new THREE.Line(eqGeo, eqMat);
  vertRing.rotation.x = Math.PI * 0.5;
  vertRing.userData.hideInWireframe = true;
  group.add(vertRing);

  // Nodal plane circle group (dynamically shown for m != 0 or odd l)
  const nodalRingGeo = new THREE.RingGeometry(0.25, 2.75, 48, 1);
  const nodalMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const nodalPlane = new THREE.Mesh(nodalRingGeo, nodalMat);
  nodalPlane.rotation.x = Math.PI * 0.5;
  nodalPlane.userData.hideInWireframe = true;
  group.add(nodalPlane);

  const posX = new Float32Array(MAX_POINTS);
  const posY = new Float32Array(MAX_POINTS);
  const posZ = new Float32Array(MAX_POINTS);
  const signs = new Int8Array(MAX_POINTS);
  const amps = new Float32Array(MAX_POINTS);
  const phases = new Float32Array(MAX_POINTS);
  let activeCount = 1500;

  let curPalette = initialPalette;

  function sampleOrbital(values: Record<string, number>) {
    const n = Math.max(1, Math.min(4, Math.round(values.n ?? 3)));
    const l = Math.max(0, Math.min(n - 1, Math.round(values.l ?? 2)));
    const mRaw = Math.round(values.m ?? 0);
    const m = Math.max(-l, Math.min(l, mRaw));
    activeCount = Math.max(
      400,
      Math.min(MAX_POINTS, Math.round(values.density ?? 1600))
    );

    const rMaxPhys = n * n * 2.15 + 3.2;
    const visScale = 2.85 / Math.max(4.5, n * n * 1.45);
    const rng = seededRand(1009 + n * 97 + l * 31 + (m + 5) * 13);

    // Estimate max |psi|^2 via quick probe
    let maxProb = 1e-9;
    for (let i = 0; i < 420; i++) {
      const rr = Math.pow(rng(), 0.7) * rMaxPhys * 0.85;
      const th = Math.acos(2 * rng() - 1);
      const ph = rng() * Math.PI * 2;
      const val = hydrogenPsi(n, l, m, rr, th, ph);
      const p = val * val * rr * rr;
      if (p > maxProb) maxProb = p;
    }

    let count = 0;
    let guard = 0;
    while (count < activeCount && guard < activeCount * 70) {
      guard++;
      const rr = Math.pow(rng(), 0.65) * rMaxPhys;
      const cosT = 2 * rng() - 1;
      const th = Math.acos(cosT);
      const ph = rng() * Math.PI * 2;
      const psi = hydrogenPsi(n, l, m, rr, th, ph);
      const prob = (psi * psi * rr * rr) / maxProb;
      if (rng() < Math.min(1, prob * 1.15)) {
        const sinT = Math.sin(th);
        const rVis = rr * visScale;
        posX[count] = rVis * sinT * Math.cos(ph);
        posY[count] = rVis * cosT;
        posZ[count] = rVis * sinT * Math.sin(ph);
        signs[count] = psi >= 0 ? 1 : -1;
        amps[count] = Math.min(1, Math.sqrt(prob));
        phases[count] = rng() * Math.PI * 2;
        count++;
      }
    }
    activeCount = count;
    cloudMesh.count = activeCount;

    nodalPlane.visible = (l - Math.abs(m)) % 2 === 1;
    applyInstances(0);
  }

  function applyInstances(time: number) {
    const posCol = new THREE.Color(curPalette.core);
    const negCol = new THREE.Color(curPalette.outer);
    const midCol = new THREE.Color(curPalette.mid);

    for (let i = 0; i < activeCount; i++) {
      const shimmer = 0.78 + 0.28 * Math.sin(time * 2.2 + phases[i]);
      const sc = (0.55 + amps[i] * 1.15) * shimmer;
      _tmpObj.position.set(posX[i], posY[i], posZ[i]);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(sc);
      _tmpObj.updateMatrix();
      cloudMesh.setMatrixAt(i, _tmpObj.matrix);

      if (signs[i] > 0) {
        _tmpColor.copy(posCol).lerp(midCol, 0.28);
      } else {
        _tmpColor.copy(negCol).lerp(midCol, 0.2);
      }
      _tmpColor.multiplyScalar(0.75 + 0.45 * amps[i] * shimmer);
      cloudMesh.setColorAt(i, _tmpColor);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
    if (cloudMesh.instanceColor) cloudMesh.instanceColor.needsUpdate = true;
    cloudMesh.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    nucleusMat.color.set(palette.core);
    nucleusMat.emissive.set(palette.core);
    eqMat.color.set(palette.mid);
    nodalMat.color.set(palette.outer);
  }

  sampleOrbital(initialValues);
  refreshColors(initialPalette);

  return {
    group,
    updateGeometry(values) {
      sampleOrbital(values);
    },
    updatePalette(palette) {
      refreshColors(palette);
      applyInstances(0);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.7;
      applyInstances(elapsed * speed);
      group.rotation.y = elapsed * 0.16 * speed;
      const pulse = 1 + 0.14 * Math.sin(elapsed * 2.4 * Math.max(0.2, speed));
      nucleus.scale.setScalar(pulse);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 2. Doppelspalt-Interferenzmuster
// ============================================================================

export function buildDoubleSlit(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Slit wall slabs (3 vertical blocks forming 2 slits at x = -1.25)
  const wallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.outer).multiplyScalar(0.45),
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.18,
    roughness: 0.45,
    metalness: 0.6,
  });
  const wallCenterGeo = new THREE.BoxGeometry(0.14, 1.35, 1.0);
  const wallSideGeo = new THREE.BoxGeometry(0.14, 1.35, 1.5);
  const wallCenter = new THREE.Mesh(wallCenterGeo, wallMat);
  const wallTop = new THREE.Mesh(wallSideGeo, wallMat);
  const wallBottom = new THREE.Mesh(wallSideGeo, wallMat);
  wallCenter.position.set(-1.25, 0.15, 0);
  wallTop.position.set(-1.25, 0.15, 1.45);
  wallBottom.position.set(-1.25, 0.15, -1.45);
  group.add(wallCenter, wallTop, wallBottom);

  // Back detector screen at x = 3.15
  const screenGeo = new THREE.BoxGeometry(0.1, 1.65, 4.4);
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0b101b,
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.12,
    roughness: 0.6,
    metalness: 0.3,
    transparent: true,
    opacity: 0.86,
  });
  const detectorScreen = new THREE.Mesh(screenGeo, screenMat);
  detectorScreen.position.set(3.2, 0.15, 0);
  group.add(detectorScreen);

  // Interference fringe bars on the detector screen
  const FRINGE_BARS = 56;
  const fringeGeo = new THREE.BoxGeometry(0.08, 1.0, 0.068);
  const fringeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fringeMesh = new THREE.InstancedMesh(fringeGeo, fringeMat, FRINGE_BARS);
  fringeMesh.frustumCulled = false;
  group.add(fringeMesh);

  // Detector intensity curve line on screen
  const curvePts = Array.from({ length: 81 }, () => new THREE.Vector3());
  const intensityCurveGeo = new THREE.BufferGeometry().setFromPoints(curvePts);
  const intensityCurveMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.95,
  });
  const intensityCurve = new THREE.Line(intensityCurveGeo, intensityCurveMat);
  group.add(intensityCurve);

  // 3D Huygens wave field between slit wall (x=-1.18) and screen (x=3.12)
  const NX = 76;
  const NZ = 64;
  const FIELD_W = 4.3;
  const FIELD_D = 4.2;
  const waveGeo = new THREE.PlaneGeometry(FIELD_W, FIELD_D, NX, NZ);
  waveGeo.rotateX(-Math.PI * 0.5);
  waveGeo.translate(0.97, -0.32, 0);
  const waveCount = waveGeo.attributes.position.count;
  const waveColors = new Float32Array(waveCount * 3);
  waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));
  const baseXZ = new Float32Array(waveCount * 2);
  const posAttr = waveGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < waveCount; i++) {
    baseXZ[i * 2] = posAttr.getX(i);
    baseXZ[i * 2 + 1] = posAttr.getZ(i);
  }

  const waveMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.15,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
  });
  const waveMesh = new THREE.Mesh(waveGeo, waveMat);
  group.add(waveMesh);

  // Incident planar wavefront lines on the left of the barrier
  const INCIDENT_COUNT = 5;
  const incidentLines: THREE.Line[] = [];
  const incidentMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.65,
  });
  for (let i = 0; i < INCIDENT_COUNT; i++) {
    const lGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.3, -0.32, -2.0),
      new THREE.Vector3(-3.3, -0.32, 2.0),
    ]);
    const line = new THREE.Line(lGeo, incidentMat);
    incidentLines.push(line);
    group.add(line);
  }

  // Arriving photon impacts on detector
  const PHOTON_COUNT = 160;
  const photonGeo = new THREE.SphereGeometry(0.036, 8, 8);
  const photonMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const photonMesh = new THREE.InstancedMesh(photonGeo, photonMat, PHOTON_COUNT);
  photonMesh.frustumCulled = false;
  group.add(photonMesh);

  let curPalette = initialPalette;
  const photonZ = new Float32Array(PHOTON_COUNT);
  const photonY = new Float32Array(PHOTON_COUNT);
  const photonPhase = new Float32Array(PHOTON_COUNT);

  function computeInterference(
    z: number,
    slitSep: number,
    slitWidth: number,
    wavelength: number
  ): number {
    const L = 4.35;
    const sinTheta = z / Math.sqrt(L * L + z * z);
    const alpha = (Math.PI * slitWidth * sinTheta) / Math.max(0.15, wavelength);
    const beta = (Math.PI * slitSep * sinTheta) / Math.max(0.15, wavelength);
    const sinc = Math.abs(alpha) < 1e-4 ? 1 : Math.sin(alpha) / alpha;
    return Math.pow(Math.cos(beta), 2) * sinc * sinc;
  }

  const openings: Array<[number, number, number]> = [[-1.25, 0.15, 0], [3.12, 0.28, 0], [-1.25, 0.15, 0]];
  function layoutBarrierAndScreen(values: Record<string, number>) {
    openings[0][2] = (values.slitSep ?? 1.15) / 2;
    openings[2][2] = -openings[0][2];
    const slitSep = values.slitSep ?? 1.15;
    const slitWidth = values.slitWidth ?? 0.28;
    const wavelength = values.wavelength ?? 0.62;

    const halfSep = slitSep * 0.5;
    const halfW = slitWidth * 0.5;
    const centerLen = Math.max(0.12, slitSep - slitWidth);
    wallCenter.scale.z = centerLen;
    wallCenter.position.z = 0;

    const outerStart = halfSep + halfW;
    const outerEnd = 2.2;
    const sideLen = Math.max(0.25, outerEnd - outerStart);
    wallTop.scale.z = sideLen / 1.5;
    wallTop.position.z = outerStart + sideLen * 0.5;
    wallBottom.scale.z = sideLen / 1.5;
    wallBottom.position.z = -(outerStart + sideLen * 0.5);

    // Fringe bars on screen
    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);
    for (let i = 0; i < FRINGE_BARS; i++) {
      const z = ((i + 0.5) / FRINGE_BARS - 0.5) * 4.2;
      const I = computeInterference(z, slitSep, slitWidth, wavelength);
      _tmpObj.position.set(3.12, -0.32 + I * 0.6, z);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.set(1, 0.12 + I * 1.18, 1);
      _tmpObj.updateMatrix();
      fringeMesh.setMatrixAt(i, _tmpObj.matrix);
      _tmpColor.copy(cOuter).lerp(cMid, I).lerp(cCore, I * I);
      fringeMesh.setColorAt(i, _tmpColor);
    }
    fringeMesh.instanceMatrix.needsUpdate = true;
    if (fringeMesh.instanceColor) fringeMesh.instanceColor.needsUpdate = true;
    fringeMesh.computeBoundingSphere();

    // Update detector intensity profile curve
    const iPos = intensityCurveGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 81; i++) {
      const z = (i / 80 - 0.5) * 4.2;
      const I = computeInterference(z, slitSep, slitWidth, wavelength);
      iPos.setXYZ(i, 3.06, -0.32 + I * 1.25, z);
    }
    iPos.needsUpdate = true;

    // Sample photons weighted by interference intensity
    const rng = seededRand(4421 + Math.round(slitSep * 100) + Math.round(wavelength * 100));
    let n = 0;
    let guard = 0;
    while (n < PHOTON_COUNT && guard < 8000) {
      guard++;
      const z = (rng() - 0.5) * 4.1;
      const I = computeInterference(z, slitSep, slitWidth, wavelength);
      if (rng() < I + 0.03) {
        photonZ[n] = z;
        photonY[n] = -0.25 + (rng() - 0.5) * 1.3;
        photonPhase[n] = rng() * Math.PI * 2;
        n++;
      }
    }
  }

  function updateWaves(time: number, values: Record<string, number>) {
    const slitSep = values.slitSep ?? 1.15;
    const slitWidth = values.slitWidth ?? 0.28;
    const wavelength = values.wavelength ?? 0.62;
    const k = (Math.PI * 2) / Math.max(0.25, wavelength);
    const halfSep = slitSep * 0.5;
    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    const colAttr = waveGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < waveCount; i++) {
      const x = baseXZ[i * 2];
      const z = baseXZ[i * 2 + 1];
      const dx = x - -1.25;
      const dz1 = z - halfSep;
      const dz2 = z + halfSep;
      const r1 = Math.sqrt(dx * dx + dz1 * dz1 + 0.08);
      const r2 = Math.sqrt(dx * dx + dz2 * dz2 + 0.08);
      const env = Math.min(1, slitWidth * 3.2);
      const w1 = Math.sin(k * r1 - time * 3.4) / Math.sqrt(r1 + 0.35);
      const w2 = Math.sin(k * r2 - time * 3.4) / Math.sqrt(r2 + 0.35);
      const amp = (w1 + w2) * 0.24 * env;
      posAttr.setY(i, -0.32 + amp);

      const norm = THREE.MathUtils.clamp((amp + 0.38) / 0.76, 0, 1);
      if (norm < 0.5) {
        _tmpColor.copy(cOuter).lerp(cMid, norm * 2);
      } else {
        _tmpColor.copy(cMid).lerp(cCore, (norm - 0.5) * 2);
      }
      colAttr.setXYZ(i, _tmpColor.r, _tmpColor.g, _tmpColor.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    waveGeo.computeVertexNormals();

    // Update incident planar wave lines
    for (let i = 0; i < INCIDENT_COUNT; i++) {
      const frac = ((i / INCIDENT_COUNT + time * 0.38) % 1 + 1) % 1;
      const x = -3.35 + frac * 1.98;
      incidentLines[i].position.x = x - -3.3;
    }

    // Pulse photons on detector screen
    for (let i = 0; i < PHOTON_COUNT; i++) {
      const s = 0.65 + 0.45 * Math.sin(time * 4.0 + photonPhase[i]);
      _tmpObj.position.set(3.09, photonY[i], photonZ[i]);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(s);
      _tmpObj.updateMatrix();
      photonMesh.setMatrixAt(i, _tmpObj.matrix);
    }
    photonMesh.instanceMatrix.needsUpdate = true;
    photonMesh.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    wallMat.color.set(palette.outer).multiplyScalar(0.45);
    wallMat.emissive.set(palette.outer);
    screenMat.emissive.set(palette.outer);
    intensityCurveMat.color.set(palette.core);
    incidentMat.color.set(palette.mid);
    photonMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  layoutBarrierAndScreen(initialValues);
  updateWaves(0, initialValues);

  return {
    group,
    getLessonAnchors: () => openings,
    updateGeometry(values) {
      layoutBarrierAndScreen(values);
      updateWaves(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      layoutBarrierAndScreen(values);
      updateWaves(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.95;
      updateWaves(elapsed * speed, values);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 3. Bloch-Kugel (Qubit-Zustand)
// ============================================================================

export function buildBloch(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R = 2.05;

  // Translucent Bloch sphere
  const sphereGeo = new THREE.SphereGeometry(R, 42, 30);
  const sphereMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPalette.outer),
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.08,
    roughness: 0.18,
    metalness: 0.08,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  group.add(sphere);

  // Equator & 2 orthogonal meridian rings
  const ringPts = Array.from({ length: 97 }, (_, i) => {
    const a = (i / 96) * Math.PI * 2;
    return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
  });
  const ringGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const eqMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.55,
  });
  const merMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.34,
  });
  const eqRing = new THREE.Line(ringGeo, eqMat);
  const m1 = new THREE.Line(ringGeo, merMat);
  m1.rotation.x = Math.PI * 0.5;
  const m2 = new THREE.Line(ringGeo, merMat);
  m2.rotation.z = Math.PI * 0.5;
  group.add(eqRing, m1, m2);

  // X, Y, Z coordinate axes + |0>, |1>, |+>, |->, |+i>, |-i> pole beads
  const axisGeo = new THREE.CylinderGeometry(0.015, 0.015, R * 2.35, 10);
  const axisMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.35,
  });
  const zAxis = new THREE.Mesh(axisGeo, axisMat);
  const xAxis = new THREE.Mesh(axisGeo, axisMat);
  xAxis.rotation.z = Math.PI * 0.5;
  const yAxis = new THREE.Mesh(axisGeo, axisMat);
  yAxis.rotation.x = Math.PI * 0.5;
  group.add(zAxis, xAxis, yAxis);

  const poleGeo = new THREE.SphereGeometry(0.085, 16, 12);
  const northMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.2,
  });
  const southMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.outer),
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.9,
  });
  const northPole = new THREE.Mesh(poleGeo, northMat);
  northPole.position.set(0, R, 0);
  const southPole = new THREE.Mesh(poleGeo, southMat);
  southPole.position.set(0, -R, 0);
  group.add(northPole, southPole);

  const eqBeadGeo = new THREE.SphereGeometry(0.055, 12, 10);
  for (const pos of [
    [R, 0, 0],
    [-R, 0, 0],
    [0, 0, R],
    [0, 0, -R],
  ]) {
    const b = new THREE.Mesh(eqBeadGeo, axisMat);
    b.position.set(pos[0], pos[1], pos[2]);
    group.add(b);
  }

  // Qubit state vector |psi> (shaft + cone + glowing tip)
  const arrowGroup = new THREE.Group();
  const shaftGeo = new THREE.CylinderGeometry(0.032, 0.032, 1, 14);
  shaftGeo.translate(0, 0.5, 0);
  const arrowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.15,
    roughness: 0.25,
    metalness: 0.2,
  });
  const shaft = new THREE.Mesh(shaftGeo, arrowMat);
  shaft.scale.set(1, R - 0.18, 1);
  const coneGeo = new THREE.ConeGeometry(0.11, 0.26, 16);
  const cone = new THREE.Mesh(coneGeo, arrowMat);
  cone.position.set(0, R - 0.1, 0);
  const tipGeo = new THREE.SphereGeometry(0.11, 16, 12);
  const tip = new THREE.Mesh(tipGeo, arrowMat);
  tip.position.set(0, R, 0);
  arrowGroup.add(shaft, cone, tip);
  group.add(arrowGroup);

  // Latitude precession trace ring & projection drop line onto equator
  const latRing = new THREE.Line(ringGeo, eqMat);
  group.add(latRing);

  const projLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(1, 1, 0),
  ]);
  const projMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.45,
  });
  const projLine = new THREE.Line(projLineGeo, projMat);
  group.add(projLine);

  // Larmor/Rabi spiral trajectory curve on the Bloch surface
  const TRAIL_PTS = 120;
  const trailPos = new Float32Array(TRAIL_PTS * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  const trailMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.72,
  });
  const trailLine = new THREE.Line(trailGeo, trailMat);
  group.add(trailLine);

  const arrowTip: [number, number, number] = [0, R, 0];
  function updateState(time: number, values: Record<string, number>) {
    const theta0 = THREE.MathUtils.degToRad(values.theta ?? 54);
    const phi0 = THREE.MathUtils.degToRad(values.phi ?? 45);
    const rabi = values.rabiFreq ?? 1.1;

    const theta = theta0 + 0.18 * Math.sin(time * rabi * 0.85);
    const phi = phi0 + time * rabi * 1.45;

    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);
    const vx = sinT * Math.cos(phi);
    const vy = cosT;
    const vz = sinT * Math.sin(phi);

    _tmpDir.set(vx, vy, vz).normalize();
    arrowTip[0] = vx * R;
    arrowTip[1] = vy * R;
    arrowTip[2] = vz * R;
    arrowGroup.quaternion.setFromUnitVectors(_upAxis, _tmpDir);

    latRing.position.y = vy * R;
    latRing.scale.set(Math.max(0.02, Math.abs(sinT)), 1, Math.max(0.02, Math.abs(sinT)));

    const pAttr = projLineGeo.attributes.position as THREE.BufferAttribute;
    pAttr.setXYZ(0, 0, 0, 0);
    pAttr.setXYZ(1, vx * R, 0, vz * R);
    pAttr.setXYZ(2, vx * R, vy * R, vz * R);
    pAttr.needsUpdate = true;

    const tAttr = trailGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < TRAIL_PTS; i++) {
      const dt = (i / (TRAIL_PTS - 1)) * 3.4;
      const tPast = time - dt;
      const thP = theta0 + 0.18 * Math.sin(tPast * rabi * 0.85);
      const phP = phi0 + tPast * rabi * 1.45;
      tAttr.setXYZ(
        i,
        R * Math.sin(thP) * Math.cos(phP),
        R * Math.cos(thP),
        R * Math.sin(thP) * Math.sin(phP)
      );
    }
    tAttr.needsUpdate = true;
  }

  function refreshColors(palette: PaletteConfig) {
    sphereMat.color.set(palette.outer);
    sphereMat.emissive.set(palette.mid);
    eqMat.color.set(palette.mid);
    merMat.color.set(palette.outer);
    axisMat.color.set(palette.mid);
    northMat.color.set(palette.core);
    northMat.emissive.set(palette.core);
    southMat.color.set(palette.outer);
    southMat.emissive.set(palette.outer);
    arrowMat.color.set(palette.core);
    arrowMat.emissive.set(palette.core);
    projMat.color.set(palette.core);
    trailMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  updateState(0, initialValues);

  return {
    group,
    getLessonAnchors: () => [arrowTip, [0, R, 0], [0, 0, 0], [0, arrowTip[1], 0]],
    updateGeometry(values) {
      updateState(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      updateState(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.85;
      updateState(elapsed * speed, values);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 4. Quanten-Tunneleffekt
// ============================================================================

export function buildTunneling(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Translucent potential barrier block V(x)
  const barrierGeo = new THREE.BoxGeometry(1, 1, 2.2);
  const barrierMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPalette.outer),
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const barrierMesh = new THREE.Mesh(barrierGeo, barrierMat);
  group.add(barrierMesh);

  const edgeGeo = new THREE.EdgesGeometry(barrierGeo);
  const edgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.65,
  });
  const barrierEdges = new THREE.LineSegments(edgeGeo, edgeMat);
  barrierMesh.add(barrierEdges);

  // Energy level E guide line
  const eLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.0, 0, 0),
    new THREE.Vector3(4.0, 0, 0),
  ]);
  const eLineMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.45,
  });
  const energyLine = new THREE.Line(eLineGeo, eLineMat);
  group.add(energyLine);

  // Complex wavefunction Re(psi), Im(psi) helical 3D curve + |psi|^2 envelope
  const N = 220;
  const wavePos = new Float32Array(N * 3);
  const waveColors = new Float32Array(N * 3);
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', new THREE.BufferAttribute(wavePos, 3));
  waveGeo.setAttribute('color', new THREE.BufferAttribute(waveColors, 3));
  const waveMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
  });
  const waveLine = new THREE.Line(waveGeo, waveMat);
  group.add(waveLine);

  // Real-part projection curve in XY plane
  const realPos = new Float32Array(N * 3);
  const realGeo = new THREE.BufferGeometry();
  realGeo.setAttribute('position', new THREE.BufferAttribute(realPos, 3));
  const realMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.65,
  });
  const realLine = new THREE.Line(realGeo, realMat);
  group.add(realLine);

  // Probability density |psi(x)|^2 ribbon mesh
  const probGeo = new THREE.BufferGeometry();
  const probVerts = new Float32Array(N * 2 * 3);
  const probColors = new Float32Array(N * 2 * 3);
  const probIndices: number[] = [];
  for (let i = 0; i < N - 1; i++) {
    const a = i * 2;
    const b = i * 2 + 1;
    const c = (i + 1) * 2;
    const d = (i + 1) * 2 + 1;
    probIndices.push(a, c, b, b, c, d);
  }
  probGeo.setAttribute('position', new THREE.BufferAttribute(probVerts, 3));
  probGeo.setAttribute('color', new THREE.BufferAttribute(probColors, 3));
  probGeo.setIndex(probIndices);
  const probMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.36,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const probMesh = new THREE.Mesh(probGeo, probMat);
  group.add(probMesh);

  // Probability-current particles tunneling across barrier
  const QUANTA = 28;
  const qGeo = new THREE.SphereGeometry(0.055, 10, 8);
  const qMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const qMesh = new THREE.InstancedMesh(qGeo, qMat, QUANTA);
  qMesh.frustumCulled = false;
  group.add(qMesh);

  let curPalette = initialPalette;

  function evalBarrierState(
    x: number,
    time: number,
    barrierV: number,
    width: number,
    energy: number
  ): { re: number; im: number; prob: number; T: number } {
    const halfW = width * 0.5;
    const k1 = 3.2 * Math.sqrt(Math.max(0.15, energy));
    const omega = 3.2 * energy;

    let T = 1.0;
    let kappa = 0;
    if (energy < barrierV) {
      kappa = 3.2 * Math.sqrt(Math.max(0.04, barrierV - energy));
      const sinhKW = Math.sinh(kappa * width);
      const denom =
        1 +
        ((barrierV * barrierV) / (4 * energy * (barrierV - energy) + 1e-4)) *
          sinhKW *
          sinhKW;
      T = 1 / denom;
    } else {
      const k2 = 3.2 * Math.sqrt(Math.max(0.04, energy - barrierV));
      const sinKW = Math.sin(k2 * width);
      const denom =
        1 +
        ((barrierV * barrierV) / (4 * energy * (energy - barrierV) + 0.05)) *
          sinKW *
          sinKW;
      T = 1 / denom;
    }
    const tAmp = Math.sqrt(Math.max(0.02, T));
    const rAmp = Math.sqrt(Math.max(0, 1 - T));

    let re = 0;
    let im = 0;
    if (x < -halfW) {
      // Incident + reflected wave
      const incRe = Math.cos(k1 * x - omega * time);
      const incIm = Math.sin(k1 * x - omega * time);
      const refRe = rAmp * Math.cos(-k1 * x - omega * time + 0.8);
      const refIm = rAmp * Math.sin(-k1 * x - omega * time + 0.8);
      re = (incRe + refRe) * 0.7;
      im = (incIm + refIm) * 0.7;
    } else if (x <= halfW) {
      // Inside barrier: exponential decay or oscillatory with lower k
      const s = (x + halfW) / Math.max(0.05, width);
      if (energy < barrierV) {
        const decay = Math.exp(-kappa * (x + halfW));
        const endDecay = Math.exp(-kappa * width);
        const normDecay = (decay + 0.15 * endDecay) * (1 - 0.15 * s);
        const phase = -k1 * halfW - omega * time;
        re = normDecay * Math.cos(phase) * 0.85;
        im = normDecay * Math.sin(phase) * 0.85;
      } else {
        const k2 = 3.2 * Math.sqrt(Math.max(0.05, energy - barrierV));
        re = (0.75 * Math.cos(k2 * x - omega * time));
        im = (0.75 * Math.sin(k2 * x - omega * time));
      }
    } else {
      // Transmitted wave
      const phase = k1 * x - omega * time;
      re = tAmp * Math.cos(phase) * 0.85;
      im = tAmp * Math.sin(phase) * 0.85;
    }
    const prob = Math.sqrt(re * re + im * im);
    return { re, im, prob, T };
  }

  function updateWave(time: number, values: Record<string, number>) {
    const barrierV = values.barrierV ?? 1.5;
    const width = values.width ?? 1.0;
    const energy = values.energy ?? 1.05;

    barrierMesh.scale.set(width, barrierV * 1.15, 1);
    barrierMesh.position.y = barrierV * 1.15 * 0.5 - 0.65;
    energyLine.position.y = energy * 1.15 - 0.65;

    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    const wPos = waveGeo.attributes.position as THREE.BufferAttribute;
    const wCol = waveGeo.attributes.color as THREE.BufferAttribute;
    const rPos = realGeo.attributes.position as THREE.BufferAttribute;
    const pPos = probGeo.attributes.position as THREE.BufferAttribute;
    const pCol = probGeo.attributes.color as THREE.BufferAttribute;

    let transT = 0.2;
    for (let i = 0; i < N; i++) {
      const x = -4.0 + (i / (N - 1)) * 8.0;
      const st = evalBarrierState(x, time, barrierV, width, energy);
      transT = st.T;
      const y = st.re * 0.95;
      const z = st.im * 0.95;
      wPos.setXYZ(i, x, y, z);
      rPos.setXYZ(i, x, y, -1.05);

      const ampCol = THREE.MathUtils.clamp(st.prob, 0, 1);
      _tmpColor.copy(cOuter).lerp(cMid, ampCol).lerp(cCore, ampCol * ampCol);
      wCol.setXYZ(i, _tmpColor.r, _tmpColor.g, _tmpColor.b);

      pPos.setXYZ(i * 2, x, -0.65, 0);
      pPos.setXYZ(i * 2 + 1, x, -0.65 + st.prob * st.prob * 1.45, 0);
      pCol.setXYZ(i * 2, cOuter.r, cOuter.g, cOuter.b);
      pCol.setXYZ(i * 2 + 1, _tmpColor.r, _tmpColor.g, _tmpColor.b);
    }
    wPos.needsUpdate = true;
    wCol.needsUpdate = true;
    rPos.needsUpdate = true;
    pPos.needsUpdate = true;
    pCol.needsUpdate = true;

    const halfW = width * 0.5;
    for (let i = 0; i < QUANTA; i++) {
      const seed = (i * 0.371) % 1;
      const isTransmitted = seed < Math.max(0.08, transT);
      const cycle = ((i / QUANTA + time * 0.24) % 1 + 1) % 1;
      let x = -3.8 + cycle * 7.6;
      if (!isTransmitted && x > -halfW) {
        // Reflect back leftwards
        x = -halfW - (x - -halfW);
      }
      const st = evalBarrierState(x, time, barrierV, width, energy);
      _tmpObj.position.set(x, st.re * 0.95, st.im * 0.95);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(isTransmitted ? 1.0 : 0.72);
      _tmpObj.updateMatrix();
      qMesh.setMatrixAt(i, _tmpObj.matrix);
    }
    qMesh.instanceMatrix.needsUpdate = true;
    qMesh.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    barrierMat.color.set(palette.outer);
    barrierMat.emissive.set(palette.mid);
    edgeMat.color.set(palette.core);
    eLineMat.color.set(palette.mid);
    realMat.color.set(palette.core);
    qMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  updateWave(0, initialValues);

  return {
    group,
    updateGeometry(values) {
      updateWave(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      updateWave(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.95;
      updateWave(elapsed * speed, values);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 5. Protein-Faltung (α-Helix & β-Faltblatt)
// ============================================================================

export function buildProtein(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_RESIDUES = 44;

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.14,
    clearcoat: 0.45,
    side: THREE.DoubleSide,
  });
  let backboneMesh: THREE.Mesh | null = null;
  let sheetRibbonMesh: THREE.Mesh | null = null;

  const atomGeo = new THREE.SphereGeometry(0.11, 14, 12);
  const atomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.25,
  });
  const caAtoms = new THREE.InstancedMesh(atomGeo, atomMat, MAX_RESIDUES);
  caAtoms.frustumCulled = false;
  group.add(caAtoms);

  const sideGeo = new THREE.CapsuleGeometry(0.065, 0.24, 6, 10);
  const sideMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const sideChains = new THREE.InstancedMesh(sideGeo, sideMat, MAX_RESIDUES);
  sideChains.frustumCulled = false;
  group.add(sideChains);

  // Hydrogen bond dashed-like cylinder bridges (N-H ... O=C)
  const hBondGeo = new THREE.CylinderGeometry(0.018, 0.018, 1, 8);
  const hBondMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.62,
  });
  const hBonds = new THREE.InstancedMesh(hBondGeo, hBondMat, MAX_RESIDUES);
  hBonds.frustumCulled = false;
  group.add(hBonds);

  let curPalette = initialPalette;

  function computeResiduePos(
    i: number,
    count: number,
    foldMix: number,
    twist: number,
    target: THREE.Vector3
  ): THREE.Vector3 {
    const u = i / Math.max(1, count - 1);
    // Alpha helix geometry (3.6 residues/turn, pitch 1.5A scaled cleanly)
    const angleA = i * ((Math.PI * 2) / 3.6) * twist;
    const radA = 0.92;
    const ax = Math.cos(angleA) * radA;
    const ay = (u - 0.5) * 4.8;
    const az = Math.sin(angleA) * radA;

    // Antiparallel 3-strand Beta-Sheet geometry with smooth hairpin turns
    const strands = 3;
    const perStrand = count / strands;
    const strandIdx = Math.min(strands - 1, Math.floor(i / perStrand));
    const localIdx = i - strandIdx * perStrand;
    const localU = localIdx / Math.max(1, perStrand - 1);
    const dir = strandIdx % 2 === 0 ? 1 : -1;
    const bx = (strandIdx - 1) * 1.18;
    const by = ((dir > 0 ? localU : 1 - localU) - 0.5) * 3.8;
    const pleat = ((i % 2 === 0 ? 1 : -1) * 0.24) * Math.sin(localU * Math.PI);
    const bz = pleat + 0.32 * Math.sin(strandIdx * 0.9 + localU * Math.PI * twist);

    target.set(
      THREE.MathUtils.lerp(ax, bx, foldMix),
      THREE.MathUtils.lerp(ay, by, foldMix),
      THREE.MathUtils.lerp(az, bz, foldMix)
    );
    return target;
  }

  function rebuild(values: Record<string, number>) {
    const foldMix = THREE.MathUtils.clamp(values.foldMix ?? 0.25, 0, 1);
    const count = Math.max(
      14,
      Math.min(MAX_RESIDUES, Math.round(values.residues ?? 26))
    );
    const twist = values.twist ?? 1.0;

    if (backboneMesh) {
      group.remove(backboneMesh);
      backboneMesh.geometry.dispose();
      backboneMesh = null;
    }
    if (sheetRibbonMesh) {
      group.remove(sheetRibbonMesh);
      sheetRibbonMesh.geometry.dispose();
      sheetRibbonMesh = null;
    }

    const caPts: THREE.Vector3[] = [];
    for (let i = 0; i < count; i++) {
      caPts.push(
        computeResiduePos(i, count, foldMix, twist, new THREE.Vector3())
      );
    }

    const curve = new THREE.CatmullRomCurve3(caPts, false, 'catmullrom', 0.5);
    const segs = count * 8;
    const tubeGeo = new THREE.TubeGeometry(curve, segs, 0.085, 12, false);

    // Vertex gradient along polypeptide N-terminus -> C-terminus
    const tPos = tubeGeo.attributes.position as THREE.BufferAttribute;
    const tCols = new Float32Array(tPos.count * 3);
    const c = new THREE.Color();
    for (let i = 0; i < tPos.count; i++) {
      const ringIdx = Math.floor(i / 13);
      const frac = THREE.MathUtils.clamp(ringIdx / segs, 0, 1);
      sampleGrad(curPalette, frac, c);
      tCols[i * 3] = c.r;
      tCols[i * 3 + 1] = c.g;
      tCols[i * 3 + 2] = c.b;
    }
    tubeGeo.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
    backboneMesh = new THREE.Mesh(tubeGeo, ribbonMat);
    group.add(backboneMesh);

    // Flat ribbon strip following normal/binormal along backbone
    const stripSegs = count * 6;
    const frames = curve.computeFrenetFrames(stripSegs, false);
    const stripVerts = new Float32Array((stripSegs + 1) * 2 * 3);
    const stripCols = new Float32Array((stripSegs + 1) * 2 * 3);
    const stripIdx: number[] = [];
    const halfRibbon = THREE.MathUtils.lerp(0.16, 0.24, foldMix);
    for (let i = 0; i <= stripSegs; i++) {
      const u = i / stripSegs;
      const p = curve.getPointAt(u);
      const b = frames.binormals[i];
      stripVerts[i * 6] = p.x - b.x * halfRibbon;
      stripVerts[i * 6 + 1] = p.y - b.y * halfRibbon;
      stripVerts[i * 6 + 2] = p.z - b.z * halfRibbon;
      stripVerts[i * 6 + 3] = p.x + b.x * halfRibbon;
      stripVerts[i * 6 + 4] = p.y + b.y * halfRibbon;
      stripVerts[i * 6 + 5] = p.z + b.z * halfRibbon;

      sampleGrad(curPalette, u, c);
      stripCols[i * 6] = c.r;
      stripCols[i * 6 + 1] = c.g;
      stripCols[i * 6 + 2] = c.b;
      stripCols[i * 6 + 3] = c.r;
      stripCols[i * 6 + 4] = c.g;
      stripCols[i * 6 + 5] = c.b;

      if (i < stripSegs) {
        const v0 = i * 2;
        const v1 = i * 2 + 1;
        const v2 = (i + 1) * 2;
        const v3 = (i + 1) * 2 + 1;
        stripIdx.push(v0, v2, v1, v1, v2, v3);
      }
    }
    const stripGeo = new THREE.BufferGeometry();
    stripGeo.setAttribute('position', new THREE.BufferAttribute(stripVerts, 3));
    stripGeo.setAttribute('color', new THREE.BufferAttribute(stripCols, 3));
    stripGeo.setIndex(stripIdx);
    stripGeo.computeVertexNormals();
    sheetRibbonMesh = new THREE.Mesh(stripGeo, ribbonMat);
    group.add(sheetRibbonMesh);

    // Ca atoms & outward R-group side chains
    caAtoms.count = count;
    sideChains.count = count;
    for (let i = 0; i < count; i++) {
      const p = caPts[i];
      const frac = i / Math.max(1, count - 1);
      _tmpObj.position.copy(p);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      caAtoms.setMatrixAt(i, _tmpObj.matrix);
      sampleGrad(curPalette, frac, _tmpColor);
      caAtoms.setColorAt(i, _tmpColor);

      // Outward side-chain R group
      _tmpDir.set(p.x, 0, p.z);
      if (_tmpDir.lengthSq() < 1e-4) _tmpDir.set(0, 0, i % 2 === 0 ? 1 : -1);
      _tmpDir.normalize();
      _tmpVec.copy(p).addScaledVector(_tmpDir, 0.24);
      _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
      _tmpObj.position.copy(_tmpVec);
      _tmpObj.quaternion.copy(_tmpQuat);
      _tmpObj.scale.set(1, 0.8 + ((i * 7) % 5) * 0.14, 1);
      _tmpObj.updateMatrix();
      sideChains.setMatrixAt(i, _tmpObj.matrix);
    }
    caAtoms.instanceMatrix.needsUpdate = true;
    if (caAtoms.instanceColor) caAtoms.instanceColor.needsUpdate = true;
    caAtoms.computeBoundingSphere();

    sideChains.instanceMatrix.needsUpdate = true;
    sideChains.computeBoundingSphere();

    // Hydrogen bonds: i -> i+4 in helix, cross-strand in beta-sheet
    let hbCount = 0;
    const perStrand = Math.floor(count / 3);
    if (foldMix < 0.5) {
      for (let i = 0; i < count - 4 && hbCount < MAX_RESIDUES; i++) {
        const a = caPts[i];
        const b = caPts[i + 4];
        _tmpVec.copy(a).add(b).multiplyScalar(0.5);
        _tmpDir.copy(b).sub(a);
        const len = _tmpDir.length();
        _tmpDir.normalize();
        _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
        _tmpObj.position.copy(_tmpVec);
        _tmpObj.quaternion.copy(_tmpQuat);
        _tmpObj.scale.set(1, len, 1);
        _tmpObj.updateMatrix();
        hBonds.setMatrixAt(hbCount++, _tmpObj.matrix);
      }
    } else {
      for (let j = 1; j < perStrand - 1 && hbCount < MAX_RESIDUES - 1; j += 2) {
        const idxA = j;
        const idxB = perStrand * 2 - 1 - j;
        if (idxB > idxA && idxB < count) {
          const a = caPts[idxA];
          const b = caPts[idxB];
          _tmpVec.copy(a).add(b).multiplyScalar(0.5);
          _tmpDir.copy(b).sub(a);
          const len = _tmpDir.length();
          _tmpDir.normalize();
          _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
          _tmpObj.position.copy(_tmpVec);
          _tmpObj.quaternion.copy(_tmpQuat);
          _tmpObj.scale.set(1, len, 1);
          _tmpObj.updateMatrix();
          hBonds.setMatrixAt(hbCount++, _tmpObj.matrix);
        }
      }
    }
    hBonds.count = hbCount;
    hBonds.instanceMatrix.needsUpdate = true;
    hBonds.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    sideMat.color.set(palette.core);
    sideMat.emissive.set(palette.core);
    hBondMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  rebuild(initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [caAtoms,1]),
    updateGeometry(values) {
      rebuild(values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      rebuild(values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.65;
      group.rotation.y = elapsed * 0.24 * speed;
      group.rotation.z = Math.sin(elapsed * 0.35 * speed) * 0.08;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 6. Zellteilung (Mitose-Spindelapparat)
// ============================================================================

export function buildMitosis(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Deformable dividing cell membrane
  const cellGeo = new THREE.SphereGeometry(2.5, 48, 36);
  const basePos = new Float32Array(
    (cellGeo.attributes.position as THREE.BufferAttribute).array
  );
  const cellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPalette.outer),
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.1,
    roughness: 0.2,
    metalness: 0.06,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cellMesh = new THREE.Mesh(cellGeo, cellMat);
  cellMesh.userData.hideInWireframe = true;
  group.add(cellMesh);

  // Two Centrosomes (centriole pairs + glowing pericentriolar halo)
  const centroGeo = new THREE.SphereGeometry(0.16, 18, 14);
  const centroMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.5,
  });
  const centroL = new THREE.Mesh(centroGeo, centroMat);
  const centroR = new THREE.Mesh(centroGeo, centroMat);
  group.add(centroL, centroR);

  // Spindle microtubule fibers (LineSegments updated dynamically)
  const MAX_SPINDLES = 36;
  const FIBER_STEPS = 16;
  const fiberPts = new Float32Array(MAX_SPINDLES * 2 * FIBER_STEPS * 2 * 3);
  const fiberGeo = new THREE.BufferGeometry();
  fiberGeo.setAttribute('position', new THREE.BufferAttribute(fiberPts, 3));
  const fiberMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.52,
  });
  const spindleLines = new THREE.LineSegments(fiberGeo, fiberMat);
  group.add(spindleLines);

  // Chromatids (up to 12 pairs = 24 chromatids)
  const MAX_CHROM = 12;
  const armGeo = new THREE.CapsuleGeometry(0.065, 0.42, 6, 10);
  const chromMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.outer),
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });
  const chromatids = new THREE.InstancedMesh(armGeo, chromMat, MAX_CHROM * 2);
  chromatids.frustumCulled = false;
  group.add(chromatids);

  const kinetoGeo = new THREE.SphereGeometry(0.062, 10, 8);
  const kinetoMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
  });
  const kinetochores = new THREE.InstancedMesh(kinetoGeo, kinetoMat, MAX_CHROM * 2);
  kinetochores.frustumCulled = false;
  group.add(kinetochores);

  let curPalette = initialPalette;

  function updateCell(time: number, values: Record<string, number>) {
    const basePhase = THREE.MathUtils.clamp(values.phase ?? 0.55, 0, 1);
    const chromCount = Math.max(
      4,
      Math.min(MAX_CHROM, Math.round(values.chromosomes ?? 8))
    );
    const spindleCount = Math.max(
      12,
      Math.min(MAX_SPINDLES, Math.round(values.spindles ?? 24))
    );
    const phase = THREE.MathUtils.clamp(
      basePhase + 0.08 * Math.sin(time * 0.65),
      0,
      1
    );

    const poleX = 2.0 + phase * 0.55;
    centroL.position.set(-poleX, 0, 0);
    centroR.position.set(poleX, 0, 0);

    // Deform cell membrane with cleavage furrow in anaphase/telophase
    const furrowDepth = Math.max(0, (phase - 0.35) / 0.65);
    const cAttr = cellGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < cAttr.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      const stretchX = 1.08 + phase * 0.32;
      const nx = bx / 2.5;
      const pinch = 1 - furrowDepth * 0.62 * Math.exp(-nx * nx * 6.5);
      cAttr.setXYZ(i, bx * stretchX, by * pinch * 0.86, bz * pinch * 0.86);
    }
    cAttr.needsUpdate = true;
    cellGeo.computeVertexNormals();

    // Update chromatids moving from metaphase equator to poles
    const sepX = Math.max(0.08, phase * 1.45);
    chromatids.count = chromCount * 2;
    kinetochores.count = chromCount * 2;
    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    for (let i = 0; i < chromCount; i++) {
      const angle = (i / chromCount) * Math.PI * 2;
      const rad = 0.42 + (i % 2) * 0.36;
      const cy = Math.cos(angle) * rad;
      const cz = Math.sin(angle) * rad;
      const tug = 0.14 * Math.sin(time * 2.2 + i);

      // Left chromatid
      _tmpObj.position.set(-sepX + tug * 0.25, cy, cz);
      _tmpObj.rotation.set(angle * 0.4, 0, Math.PI * 0.5 - phase * 0.35);
      _tmpObj.scale.set(1, 1, 1);
      _tmpObj.updateMatrix();
      chromatids.setMatrixAt(i * 2, _tmpObj.matrix);
      _tmpColor.copy(cOuter).lerp(cMid, (i % 3) * 0.45);
      chromatids.setColorAt(i * 2, _tmpColor);

      _tmpObj.position.set(-sepX + 0.04, cy, cz);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      kinetochores.setMatrixAt(i * 2, _tmpObj.matrix);

      // Right chromatid
      _tmpObj.position.set(sepX - tug * 0.25, cy, cz);
      _tmpObj.rotation.set(angle * 0.4, 0, -Math.PI * 0.5 + phase * 0.35);
      _tmpObj.scale.set(1, 1, 1);
      _tmpObj.updateMatrix();
      chromatids.setMatrixAt(i * 2 + 1, _tmpObj.matrix);
      _tmpColor.copy(cMid).lerp(cCore, (i % 3) * 0.45);
      chromatids.setColorAt(i * 2 + 1, _tmpColor);

      _tmpObj.position.set(sepX - 0.04, cy, cz);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      kinetochores.setMatrixAt(i * 2 + 1, _tmpObj.matrix);
    }
    chromatids.instanceMatrix.needsUpdate = true;
    if (chromatids.instanceColor) chromatids.instanceColor.needsUpdate = true;
    chromatids.computeBoundingSphere();

    kinetochores.instanceMatrix.needsUpdate = true;
    kinetochores.computeBoundingSphere();

    // Update arched spindle fibers from both poles
    const fAttr = fiberGeo.attributes.position as THREE.BufferAttribute;
    let ptr = 0;
    for (let s = 0; s < spindleCount; s++) {
      const a = (s / spindleCount) * Math.PI * 2;
      const isKineto = s < chromCount;
      const rad = isKineto
        ? 0.42 + (s % 2) * 0.36
        : 0.95 + ((s * 3) % 4) * 0.16;
      const targetY = Math.cos(a) * rad;
      const targetZ = Math.sin(a) * rad;
      const endXL = isKineto ? -sepX : 0.15;
      const endXR = isKineto ? sepX : -0.15;

      for (let side = 0; side < 2; side++) {
        const x0 = side === 0 ? -poleX : poleX;
        const x1 = side === 0 ? endXL : endXR;
        for (let k = 0; k < FIBER_STEPS; k++) {
          const t0 = k / FIBER_STEPS;
          const t1 = (k + 1) / FIBER_STEPS;
          const arch0 = Math.sin(t0 * Math.PI);
          const arch1 = Math.sin(t1 * Math.PI);
          const px0 = THREE.MathUtils.lerp(x0, x1, t0);
          const px1 = THREE.MathUtils.lerp(x0, x1, t1);
          const amp0 = isKineto ? t0 + 0.15 * arch0 : arch0;
          const amp1 = isKineto ? t1 + 0.15 * arch1 : arch1;
          fAttr.setXYZ(ptr++, px0, targetY * amp0, targetZ * amp0);
          fAttr.setXYZ(ptr++, px1, targetY * amp1, targetZ * amp1);
        }
      }
    }
    fAttr.needsUpdate = true;
    fiberGeo.setDrawRange(0, ptr);
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    cellMat.color.set(palette.outer);
    cellMat.emissive.set(palette.mid);
    centroMat.color.set(palette.core);
    centroMat.emissive.set(palette.core);
    fiberMat.color.set(palette.mid);
    chromMat.emissive.set(palette.outer);
    kinetoMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  updateCell(0, initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, centroL, [chromatids,0], [chromatids,1], centroR),
    updateGeometry(values) {
      updateCell(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      updateCell(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.7;
      updateCell(elapsed * speed, values);
      group.rotation.y = elapsed * 0.14 * speed;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 7. Neuronales Aktionspotenzial entlang eines Axons
// ============================================================================

export function buildAxon(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const AXON_LEN = 7.4;

  // Inner axon cylinder (vertex-colored by membrane potential Vm)
  const axonGeo = new THREE.CylinderGeometry(0.24, 0.24, AXON_LEN, 24, 96, false);
  axonGeo.rotateZ(Math.PI * 0.5);
  const aPos = axonGeo.attributes.position as THREE.BufferAttribute;
  const aCols = new Float32Array(aPos.count * 3);
  axonGeo.setAttribute('color', new THREE.BufferAttribute(aCols, 3));
  const axonMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.2,
  });
  const axonMesh = new THREE.Mesh(axonGeo, axonMat);
  group.add(axonMesh);

  // Schwann myelin sheath segments (LatheGeometry capsule profile)
  const MAX_SHEATHS = 7;
  const lathePts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    const r = 0.29 + 0.24 * Math.pow(Math.sin(u * Math.PI), 0.55);
    lathePts.push(new THREE.Vector2(r, (u - 0.5) * 1.0));
  }
  const myelinGeo = new THREE.LatheGeometry(lathePts, 24);
  myelinGeo.rotateZ(Math.PI * 0.5);
  const myelinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(initialPalette.outer),
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.14,
    roughness: 0.24,
    metalness: 0.08,
    transparent: true,
    opacity: 0.62,
  });
  const myelinMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < MAX_SHEATHS; i++) {
    const m = new THREE.Mesh(myelinGeo, myelinMat);
    myelinMeshes.push(m);
    group.add(m);
  }

  // Voltage-gated Na+/K+ channel protein collars at Nodes of Ranvier
  const MAX_NODES = 6;
  const channelGeo = new THREE.TorusGeometry(0.28, 0.032, 10, 24);
  channelGeo.rotateY(Math.PI * 0.5);
  const channelMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.6,
    roughness: 0.25,
  });
  const nodeRings = new THREE.InstancedMesh(channelGeo, channelMat, MAX_NODES);
  nodeRings.frustumCulled = false;
  group.add(nodeRings);

  // Propagating Vm(x) oscilloscope ribbon hovering above the axon
  const TRACE_N = 120;
  const tracePos = new Float32Array(TRACE_N * 3);
  const traceGeo = new THREE.BufferGeometry();
  traceGeo.setAttribute('position', new THREE.BufferAttribute(tracePos, 3));
  const traceMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.92,
  });
  const traceLine = new THREE.Line(traceGeo, traceMat);
  group.add(traceLine);

  // Saltatory Na+ / K+ ion flux particles around nodes
  const ION_COUNT = 96;
  const ionGeo = new THREE.SphereGeometry(0.045, 8, 8);
  const ionMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ionMesh = new THREE.InstancedMesh(ionGeo, ionMat, ION_COUNT);
  ionMesh.frustumCulled = false;
  group.add(ionMesh);

  let curPalette = initialPalette;
  const nodeXs: number[] = [];

  function actionPotential(dx: number, stim: number): number {
    // Asymmetric spike (+1 depolarization crest, followed by -0.35 hyperpolarization tail)
    const depol = Math.exp(-Math.pow((dx - 0.1) / 0.55, 2));
    const hyper = -0.32 * Math.exp(-Math.pow((dx + 1.05) / 0.72, 2));
    return (depol + hyper) * Math.min(1.35, stim);
  }

  function layoutSegments(values: Record<string, number>) {
    const nodes = Math.max(2, Math.min(MAX_NODES, Math.round(values.nodes ?? 4)));
    const myelin = THREE.MathUtils.clamp(values.myelin ?? 0.8, 0.25, 1.0);
    const sheaths = nodes + 1;
    const step = AXON_LEN / sheaths;
    nodeXs.length = 0;

    for (let i = 0; i < MAX_SHEATHS; i++) {
      const m = myelinMeshes[i];
      if (i < sheaths) {
        m.visible = true;
        const cx = -AXON_LEN * 0.5 + (i + 0.5) * step;
        m.position.set(cx, 0, 0);
        m.scale.set(step * 0.82 * myelin, 0.65 + myelin * 0.5, 0.65 + myelin * 0.5);
      } else {
        m.visible = false;
      }
    }

    nodeRings.count = nodes;
    for (let i = 0; i < nodes; i++) {
      const nx = -AXON_LEN * 0.5 + (i + 1) * step;
      nodeXs.push(nx);
      _tmpObj.position.set(nx, 0, 0);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1);
      _tmpObj.updateMatrix();
      nodeRings.setMatrixAt(i, _tmpObj.matrix);
      nodeRings.setColorAt(i, new THREE.Color(curPalette.mid));
    }
    nodeRings.instanceMatrix.needsUpdate = true;
    if (nodeRings.instanceColor) nodeRings.instanceColor.needsUpdate = true;
    nodeRings.computeBoundingSphere();
  }

  function updatePulse(time: number, values: Record<string, number>) {
    const stim = values.stimulus ?? 1.25;
    const myelin = values.myelin ?? 0.8;
    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    const waveSpeed = 1.3 + myelin * 1.4;
    const pulseX = -AXON_LEN * 0.52 + (((time * waveSpeed) % (AXON_LEN + 2.4)) + (AXON_LEN + 2.4)) % (AXON_LEN + 2.4) - 0.8;

    // Color axon vertices by local Vm(x)
    const colAttr = axonGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < aPos.count; i++) {
      const x = aPos.getX(i);
      const v = actionPotential(x - pulseX, stim);
      const norm = THREE.MathUtils.clamp((v + 0.35) / 1.45, 0, 1);
      if (norm < 0.4) {
        _tmpColor.copy(cOuter).multiplyScalar(0.55).lerp(cMid, norm / 0.4);
      } else {
        _tmpColor.copy(cMid).lerp(cCore, (norm - 0.4) / 0.6);
      }
      colAttr.setXYZ(i, _tmpColor.r, _tmpColor.g, _tmpColor.b);
    }
    colAttr.needsUpdate = true;

    // Update voltage oscilloscope trace above axon
    const tAttr = traceGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < TRACE_N; i++) {
      const x = -AXON_LEN * 0.5 + (i / (TRACE_N - 1)) * AXON_LEN;
      const v = actionPotential(x - pulseX, stim);
      tAttr.setXYZ(i, x, 0.95 + v * 0.95, 0);
    }
    tAttr.needsUpdate = true;

    // Flash Nodes of Ranvier + ion bursts as pulse passes each node
    for (let i = 0; i < nodeXs.length; i++) {
      const nx = nodeXs[i];
      const act = Math.max(0, actionPotential(nx - pulseX, stim));
      _tmpObj.position.set(nx, 0, 0);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1 + act * 0.32);
      _tmpObj.updateMatrix();
      nodeRings.setMatrixAt(i, _tmpObj.matrix);
      _tmpColor.copy(cMid).lerp(cCore, Math.min(1, act * 1.1));
      nodeRings.setColorAt(i, _tmpColor);
    }
    nodeRings.instanceMatrix.needsUpdate = true;
    if (nodeRings.instanceColor) nodeRings.instanceColor.needsUpdate = true;

    // Saltatory ion spray particles at active nodes
    const nCount = Math.max(1, nodeXs.length);
    for (let i = 0; i < ION_COUNT; i++) {
      const nodeIdx = i % nCount;
      const nx = nodeXs[nodeIdx];
      const act = Math.max(0.05, actionPotential(nx - pulseX, stim));
      const ang = (i * 2.39996) + time * 1.8;
      const burst = ((i * 0.19 + time * 1.6) % 1);
      const r = 0.25 + burst * (0.25 + act * 0.72);
      _tmpObj.position.set(
        nx + (burst - 0.5) * 0.22,
        Math.cos(ang) * r,
        Math.sin(ang) * r
      );
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar((0.5 + act * 0.9) * (1 - burst * 0.55));
      _tmpObj.updateMatrix();
      ionMesh.setMatrixAt(i, _tmpObj.matrix);
    }
    ionMesh.instanceMatrix.needsUpdate = true;
    ionMesh.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    myelinMat.color.set(palette.outer);
    myelinMat.emissive.set(palette.mid);
    channelMat.emissive.set(palette.core);
    traceMat.color.set(palette.core);
    ionMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  layoutSegments(initialValues);
  updatePulse(0, initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [nodeRings,1]),
    updateGeometry(values) {
      layoutSegments(values);
      updatePulse(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      layoutSegments(values);
      updatePulse(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 1.0;
      updatePulse(elapsed * speed, values);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 8. Bravais-Gitter (SC / BCC / FCC)
// ============================================================================

export function buildBravais(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_ATOMS = 140;
  const MAX_BONDS = 360;

  const atomGeo = new THREE.SphereGeometry(1, 20, 16);
  const atomMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.19,
    metalness: 0.29,
    clearcoat: 0.88,
    clearcoatRoughness: 0.15,
    transparent: true,
    opacity: 0.87,
  });
  const atomsMesh = new THREE.InstancedMesh(atomGeo, atomMat, MAX_ATOMS);
  atomsMesh.frustumCulled = false;
  group.add(atomsMesh);

  const bondGeo = new THREE.CylinderGeometry(0.021, 0.021, 1, 10);
  const bondMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.mid),
    roughness: 0.35,
    metalness: 0.45,
  });
  const bondsMesh = new THREE.InstancedMesh(bondGeo, bondMat, MAX_BONDS);
  bondsMesh.frustumCulled = false;
  group.add(bondsMesh);

  // Unit cell wireframe grid lines
  const gridGeo = new THREE.BufferGeometry();
  const gridMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.4,
  });
  const gridLines = new THREE.LineSegments(gridGeo, gridMat);
  group.add(gridLines);

  // Translucent (111) crystallographic Miller plane
  const millerGeo = new THREE.BufferGeometry();
  millerGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        1.5, -1.5, -1.5,
        -1.5, 1.5, -1.5,
        -1.5, -1.5, 1.5,
      ]),
      3
    )
  );
  millerGeo.computeVertexNormals();
  const millerMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const millerPlane = new THREE.Mesh(millerGeo, millerMat);
  millerPlane.userData.hideInWireframe = true;
  group.add(millerPlane);

  let curPalette = initialPalette;

  function buildLattice(values: Record<string, number>) {
    const lType = Math.max(0, Math.min(2, Math.round(values.latticeType ?? 2))); // 0=SC, 1=BCC, 2=FCC
    const cells = Math.max(1, Math.min(2, Math.round(values.cells ?? 1)));
    const radius = values.radius ?? 0.26;

    const span = 2.9;
    const step = span / cells;
    const offset = -span * 0.5;
    const pts: { p: THREE.Vector3; kind: number }[] = [];
    const seen = new Set<string>();

    function pushAtom(ix: number, iy: number, iz: number, kind: number) {
      const key = `${Math.round(ix * 2)}_${Math.round(iy * 2)}_${Math.round(iz * 2)}`;
      if (seen.has(key)) return;
      seen.add(key);
      pts.push({
        p: new THREE.Vector3(offset + ix * step, offset + iy * step, offset + iz * step),
        kind,
      });
    }

    for (let x = 0; x <= cells; x++) {
      for (let y = 0; y <= cells; y++) {
        for (let z = 0; z <= cells; z++) {
          pushAtom(x, y, z, 0);
        }
      }
    }
    if (lType === 1) {
      // BCC body centers
      for (let x = 0; x < cells; x++) {
        for (let y = 0; y < cells; y++) {
          for (let z = 0; z < cells; z++) {
            pushAtom(x + 0.5, y + 0.5, z + 0.5, 1);
          }
        }
      }
    } else if (lType === 2) {
      // FCC face centers
      for (let x = 0; x < cells; x++) {
        for (let y = 0; y < cells; y++) {
          for (let z = 0; z <= cells; z++) pushAtom(x + 0.5, y + 0.5, z, 1);
        }
      }
      for (let x = 0; x < cells; x++) {
        for (let y = 0; y <= cells; y++) {
          for (let z = 0; z < cells; z++) pushAtom(x + 0.5, y, z + 0.5, 1);
        }
      }
      for (let x = 0; x <= cells; x++) {
        for (let y = 0; y < cells; y++) {
          for (let z = 0; z < cells; z++) pushAtom(x, y + 0.5, z + 0.5, 1);
        }
      }
    }

    const cCorner = new THREE.Color(curPalette.outer);
    const cCenter = new THREE.Color(curPalette.core);
    const count = Math.min(MAX_ATOMS, pts.length);
    atomsMesh.count = count;
    const atomScale = radius * (cells === 2 ? 0.72 : 1.0);
    for (let i = 0; i < count; i++) {
      _tmpObj.position.copy(pts[i].p);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(atomScale);
      _tmpObj.updateMatrix();
      atomsMesh.setMatrixAt(i, _tmpObj.matrix);
      atomsMesh.setColorAt(i, pts[i].kind === 0 ? cCorner : cCenter);
    }
    atomsMesh.instanceMatrix.needsUpdate = true;
    if (atomsMesh.instanceColor) atomsMesh.instanceColor.needsUpdate = true;
    atomsMesh.computeBoundingSphere();

    // Nearest-neighbor bonds
    const maxDist =
      lType === 0
        ? step * 1.06
        : lType === 1
          ? step * Math.sqrt(3) * 0.54
          : step * Math.SQRT1_2 * 1.06;
    let bCount = 0;
    for (let i = 0; i < count && bCount < MAX_BONDS; i++) {
      for (let j = i + 1; j < count && bCount < MAX_BONDS; j++) {
        const d = pts[i].p.distanceTo(pts[j].p);
        if (d <= maxDist && d > 1e-3) {
          _tmpVec.copy(pts[i].p).add(pts[j].p).multiplyScalar(0.5);
          _tmpDir.copy(pts[j].p).sub(pts[i].p).normalize();
          _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
          _tmpObj.position.copy(_tmpVec);
          _tmpObj.quaternion.copy(_tmpQuat);
          _tmpObj.scale.set(1, d, 1);
          _tmpObj.updateMatrix();
          bondsMesh.setMatrixAt(bCount++, _tmpObj.matrix);
        }
      }
    }
    bondsMesh.count = bCount;
    bondsMesh.instanceMatrix.needsUpdate = true;
    bondsMesh.computeBoundingSphere();

    // Unit-cell cage wireframe
    const linePts: number[] = [];
    for (let a = 0; a <= cells; a++) {
      for (let b = 0; b <= cells; b++) {
        const ca = offset + a * step;
        const cb = offset + b * step;
        linePts.push(-span * 0.5, ca, cb, span * 0.5, ca, cb);
        linePts.push(ca, -span * 0.5, cb, ca, span * 0.5, cb);
        linePts.push(ca, cb, -span * 0.5, ca, cb, span * 0.5);
      }
    }
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(linePts, 3));
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    bondMat.color.set(palette.mid);
    gridMat.color.set(palette.outer);
    millerMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  buildLattice(initialValues);

  return {
    group,
    updateGeometry(values) {
      buildLattice(values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      buildLattice(values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.5;
      group.rotation.y = elapsed * 0.22 * speed;
      group.rotation.x = 0.25 + Math.sin(elapsed * 0.3 * speed) * 0.08;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 9. Graphen & Buckyball (C₆₀ Fulleren)
// ============================================================================

export function buildBuckyball(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const PHI = (1 + Math.sqrt(5)) / 2;

  // Exact 60 vertices of truncated icosahedron
  const rawC60: THREE.Vector3[] = [];
  const pushEvenPerms = (a: number, b: number, c: number) => {
    rawC60.push(new THREE.Vector3(a, b, c));
    rawC60.push(new THREE.Vector3(b, c, a));
    rawC60.push(new THREE.Vector3(c, a, b));
  };
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      pushEvenPerms(0, s1 * 1, s2 * 3 * PHI);
      for (const s3 of [-1, 1]) {
        pushEvenPerms(s1 * 1, s2 * (2 + PHI), s3 * 2 * PHI);
        pushEvenPerms(s1 * PHI, s2 * 2, s3 * (2 * PHI + 1));
      }
    }
  }
  const c60Verts = rawC60.map((v) => v.clone().normalize().multiplyScalar(2.15));

  // Find all 90 C60 nearest-neighbor edges
  let minEdge = Infinity;
  for (let i = 0; i < 60; i++) {
    for (let j = i + 1; j < 60; j++) {
      const d = c60Verts[i].distanceTo(c60Verts[j]);
      if (d < minEdge) minEdge = d;
    }
  }
  const c60Edges: [number, number][] = [];
  for (let i = 0; i < 60; i++) {
    for (let j = i + 1; j < 60; j++) {
      if (c60Verts[i].distanceTo(c60Verts[j]) < minEdge * 1.15) {
        c60Edges.push([i, j]);
      }
    }
  }

  // Exact 60-atom honeycomb Graphene lattice (10 cols x 6 rows)
  const graphVerts: THREE.Vector3[] = [];
  const aBond = 0.62;
  const cols = 10;
  const rows = 6;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = c * aBond * 1.5;
      const z = r * aBond * Math.sqrt(3) + (c % 2 === 1 ? aBond * Math.sqrt(3) * 0.5 : 0);
      graphVerts.push(new THREE.Vector3(x, 0, z));
    }
  }
  // Center graphene sheet around origin
  const gCenter = new THREE.Vector3();
  for (const v of graphVerts) gCenter.add(v);
  gCenter.divideScalar(graphVerts.length);
  for (const v of graphVerts) v.sub(gCenter);

  // Pair atoms smoothly by sorted azimuth/x order for nice morphing
  const c60Order = c60Verts
    .map((v, idx) => ({ idx, key: Math.atan2(v.z, v.x) + v.y * 0.5 }))
    .sort((a, b) => a.key - b.key)
    .map((o) => o.idx);
  const graphOrder = graphVerts
    .map((v, idx) => ({ idx, key: v.x * 1.3 + v.z * 0.45 }))
    .sort((a, b) => a.key - b.key)
    .map((o) => o.idx);

  const pairedGraphPos: THREE.Vector3[] = new Array(60);
  for (let k = 0; k < 60; k++) {
    pairedGraphPos[c60Order[k]] = graphVerts[graphOrder[k]];
  }

  // Graphene bonds mapped onto the paired atom indices
  const graphEdges: [number, number][] = [];
  for (let i = 0; i < 60; i++) {
    for (let j = i + 1; j < 60; j++) {
      if (pairedGraphPos[i].distanceTo(pairedGraphPos[j]) < aBond * 1.18) {
        graphEdges.push([i, j]);
      }
    }
  }

  const atomGeo = new THREE.SphereGeometry(0.11, 16, 12);
  const atomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.55,
  });
  const atomMesh = new THREE.InstancedMesh(atomGeo, atomMat, 60);
  atomMesh.frustumCulled = false;
  group.add(atomMesh);

  const bondGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 10);
  const c60BondMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.mid),
    roughness: 0.3,
    metalness: 0.35,
    transparent: true,
    opacity: 0.92,
  });
  const c60BondMesh = new THREE.InstancedMesh(bondGeo, c60BondMat, c60Edges.length);
  c60BondMesh.frustumCulled = false;
  group.add(c60BondMesh);

  const graphBondMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    roughness: 0.3,
    metalness: 0.35,
    transparent: true,
    opacity: 0.0,
  });
  const graphBondMesh = new THREE.InstancedMesh(bondGeo, graphBondMat, graphEdges.length);
  graphBondMesh.frustumCulled = false;
  group.add(graphBondMesh);

  // Inner icosahedral cage guide inside Buckyball
  const cageGeo = new THREE.IcosahedronGeometry(1.52, 0);
  const cageWire = new THREE.EdgesGeometry(cageGeo);
  const cageMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.25,
  });
  const innerCage = new THREE.LineSegments(cageWire, cageMat);
  cageGeo.dispose();
  group.add(innerCage);

  const curPos = c60Verts.map((v) => v.clone());
  let curPalette = initialPalette;

  function updateStructure(time: number, values: Record<string, number>) {
    const allotrope = THREE.MathUtils.clamp(values.allotrope ?? 0.15, 0, 1);
    const ripple = values.ripple ?? 0.22;
    const bondScale = values.bondScale ?? 1.0;

    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    for (let i = 0; i < 60; i++) {
      const a = c60Verts[i];
      const b = pairedGraphPos[i];
      curPos[i].copy(a).lerp(b, allotrope);
      // Phonon vibration / graphene ripple wave
      const wave =
        Math.sin(curPos[i].x * 1.45 + curPos[i].z * 1.15 - time * 2.4) *
        ripple *
        0.32;
      if (allotrope > 0.35) {
        curPos[i].y += wave * ((allotrope - 0.35) / 0.65);
      } else {
        curPos[i].addScaledVector(
          _tmpVec.copy(curPos[i]).normalize(),
          wave * 0.28
        );
      }

      _tmpObj.position.copy(curPos[i]);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(0.85 + 0.25 * bondScale);
      _tmpObj.updateMatrix();
      atomMesh.setMatrixAt(i, _tmpObj.matrix);

      const hNorm = THREE.MathUtils.clamp((curPos[i].y + 2.2) / 4.4, 0, 1);
      _tmpColor.copy(cOuter).lerp(cMid, hNorm).lerp(cCore, hNorm * hNorm);
      atomMesh.setColorAt(i, _tmpColor);
    }
    atomMesh.instanceMatrix.needsUpdate = true;
    if (atomMesh.instanceColor) atomMesh.instanceColor.needsUpdate = true;
    atomMesh.computeBoundingSphere();

    // Update C60 bonds (visible when allotrope < 0.7)
    const c60Weight = THREE.MathUtils.clamp(1 - allotrope * 1.5, 0, 1);
    c60BondMat.opacity = c60Weight * 0.92;
    c60BondMesh.visible = c60Weight > 0.02;
    if (c60BondMesh.visible) {
      for (let e = 0; e < c60Edges.length; e++) {
        const [i0, i1] = c60Edges[e];
        const p0 = curPos[i0];
        const p1 = curPos[i1];
        const dist = p0.distanceTo(p1);
        _tmpVec.copy(p0).add(p1).multiplyScalar(0.5);
        _tmpDir.copy(p1).sub(p0).normalize();
        _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
        _tmpObj.position.copy(_tmpVec);
        _tmpObj.quaternion.copy(_tmpQuat);
        _tmpObj.scale.set(bondScale, dist, bondScale);
        _tmpObj.updateMatrix();
        c60BondMesh.setMatrixAt(e, _tmpObj.matrix);
      }
      c60BondMesh.instanceMatrix.needsUpdate = true;
      c60BondMesh.computeBoundingSphere();
    }

    // Update Graphene bonds (visible when allotrope > 0.3)
    const graphWeight = THREE.MathUtils.clamp((allotrope - 0.3) / 0.7, 0, 1);
    graphBondMat.opacity = graphWeight * 0.92;
    graphBondMesh.visible = graphWeight > 0.02;
    if (graphBondMesh.visible) {
      for (let e = 0; e < graphEdges.length; e++) {
        const [i0, i1] = graphEdges[e];
        const p0 = curPos[i0];
        const p1 = curPos[i1];
        const dist = p0.distanceTo(p1);
        _tmpVec.copy(p0).add(p1).multiplyScalar(0.5);
        _tmpDir.copy(p1).sub(p0).normalize();
        _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
        _tmpObj.position.copy(_tmpVec);
        _tmpObj.quaternion.copy(_tmpQuat);
        _tmpObj.scale.set(bondScale, dist, bondScale);
        _tmpObj.updateMatrix();
        graphBondMesh.setMatrixAt(e, _tmpObj.matrix);
      }
      graphBondMesh.instanceMatrix.needsUpdate = true;
      graphBondMesh.computeBoundingSphere();
    }

    innerCage.visible = c60Weight > 0.15;
    cageMat.opacity = c60Weight * 0.28;
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    c60BondMat.color.set(palette.mid);
    graphBondMat.color.set(palette.core);
    cageMat.color.set(palette.outer);
  }

  refreshColors(initialPalette);
  updateStructure(0, initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [atomMesh,0], [atomMesh,1]),
    updateGeometry(values) {
      updateStructure(0, values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      updateStructure(0, values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.6;
      updateStructure(elapsed * speed, values);
      group.rotation.y = elapsed * 0.24 * speed;
      group.rotation.x = Math.sin(elapsed * 0.2 * speed) * 0.18;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ============================================================================
// 10. 3D-Quasikristall (Ikosaedrische 6D->3D Penrose-Projektion)
// ============================================================================

export function buildQuasicrystal(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const PHI = (1 + Math.sqrt(5)) / 2;

  // 6 icosahedral basis vectors in 3D parallel space (E_par) and orthogonal space (E_perp)
  const norm = 1 / Math.sqrt(1 + PHI * PHI);
  const ePar: THREE.Vector3[] = [
    new THREE.Vector3(1, PHI, 0).multiplyScalar(norm),
    new THREE.Vector3(-1, PHI, 0).multiplyScalar(norm),
    new THREE.Vector3(0, 1, PHI).multiplyScalar(norm),
    new THREE.Vector3(0, -1, PHI).multiplyScalar(norm),
    new THREE.Vector3(PHI, 0, 1).multiplyScalar(norm),
    new THREE.Vector3(PHI, 0, -1).multiplyScalar(norm),
  ];
  // Orthogonal complement vectors for acceptance window check
  const ePerp: THREE.Vector3[] = [
    new THREE.Vector3(PHI, -1, 0).multiplyScalar(norm),
    new THREE.Vector3(-PHI, -1, 0).multiplyScalar(norm),
    new THREE.Vector3(0, PHI, -1).multiplyScalar(norm),
    new THREE.Vector3(0, -PHI, -1).multiplyScalar(norm),
    new THREE.Vector3(-1, 0, PHI).multiplyScalar(norm),
    new THREE.Vector3(-1, 0, -PHI).multiplyScalar(norm),
  ];

  const MAX_NODES = 240;
  const MAX_EDGES = 640;

  const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.45,
  });
  const nodeMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_NODES);
  nodeMesh.frustumCulled = false;
  group.add(nodeMesh);

  const edgeGeo = new THREE.CylinderGeometry(0.022, 0.022, 1, 8);
  const edgeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.mid),
    roughness: 0.35,
    metalness: 0.3,
  });
  const edgeMesh = new THREE.InstancedMesh(edgeGeo, edgeMat, MAX_EDGES);
  edgeMesh.frustumCulled = false;
  group.add(edgeMesh);

  // Translucent golden-ratio Penrose/rhombic shell triangles
  let facetMesh: THREE.Mesh | null = null;
  const facetMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 5-fold diffraction symmetry rays
  const rayPts: THREE.Vector3[] = [];
  for (const v of ePar) {
    rayPts.push(v.clone().multiplyScalar(-3.1), v.clone().multiplyScalar(3.1));
  }
  const rayGeo = new THREE.BufferGeometry().setFromPoints(rayPts);
  const rayMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.core),
    transparent: true,
    opacity: 0.28,
  });
  const rayLines = new THREE.LineSegments(rayGeo, rayMat);
  rayLines.userData.hideInWireframe = true;
  group.add(rayLines);

  let curPalette = initialPalette;

  function buildQC(values: Record<string, number>) {
    const shells = Math.max(1, Math.min(3, Math.round(values.shells ?? 2)));
    const spread = values.spread ?? 1.05;
    const twist = values.twist ?? 0.35;

    if (facetMesh) {
      group.remove(facetMesh);
      facetMesh.geometry.dispose();
      facetMesh = null;
    }

    const lim = shells === 1 ? 1 : 2;
    const maxL1 = shells + 1;
    const perpLimit = 1.48 + shells * 0.26;
    const maxR = 2.95 * spread;

    const verts: { idx: number[]; p: THREE.Vector3; r: number }[] = [];
    const mapKey = new Map<string, number>();

    // Recursive generation over Z^6 bounded by L1 norm for fast deterministic speed
    const cur = [0, 0, 0, 0, 0, 0];
    function rec(dim: number, remL1: number) {
      if (dim === 6) {
        let px = 0;
        let py = 0;
        let pz = 0;
        let qx = 0;
        let qy = 0;
        let qz = 0;
        for (let k = 0; k < 6; k++) {
          const n = cur[k];
          if (n !== 0) {
            px += n * ePar[k].x;
            py += n * ePar[k].y;
            pz += n * ePar[k].z;
            qx += n * ePerp[k].x;
            qy += n * ePerp[k].y;
            qz += n * ePerp[k].z;
          }
        }
        const perpR = Math.sqrt(qx * qx + qy * qy + qz * qz);
        const parR = Math.sqrt(px * px + py * py + pz * pz) * spread * 0.85;
        if (perpR <= perpLimit && parR <= maxR && verts.length < MAX_NODES) {
          const p = new THREE.Vector3(px, py, pz).multiplyScalar(spread * 0.85);
          // Subtle chiral twist along 5-fold Y axis
          const ang = twist * p.y * 0.28;
          const ca = Math.cos(ang);
          const sa = Math.sin(ang);
          const rx = p.x * ca - p.z * sa;
          const rz = p.x * sa + p.z * ca;
          p.x = rx;
          p.z = rz;

          const key = cur.join(',');
          mapKey.set(key, verts.length);
          verts.push({ idx: cur.slice(), p, r: parR });
        }
        return;
      }
      const lo = Math.max(-lim, -remL1);
      const hi = Math.min(lim, remL1);
      for (let v = lo; v <= hi; v++) {
        cur[dim] = v;
        rec(dim + 1, remL1 - Math.abs(v));
      }
    }
    rec(0, maxL1);

    const cCore = new THREE.Color(curPalette.core);
    const cMid = new THREE.Color(curPalette.mid);
    const cOuter = new THREE.Color(curPalette.outer);

    nodeMesh.count = verts.length;
    for (let i = 0; i < verts.length; i++) {
      const t = THREE.MathUtils.clamp(verts[i].r / Math.max(0.5, maxR), 0, 1);
      _tmpObj.position.copy(verts[i].p);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(1.25 - t * 0.48);
      _tmpObj.updateMatrix();
      nodeMesh.setMatrixAt(i, _tmpObj.matrix);

      _tmpColor.copy(cCore).lerp(cMid, t).lerp(cOuter, t * t);
      nodeMesh.setColorAt(i, _tmpColor);
    }
    nodeMesh.instanceMatrix.needsUpdate = true;
    if (nodeMesh.instanceColor) nodeMesh.instanceColor.needsUpdate = true;
    nodeMesh.computeBoundingSphere();

    // Connect edges where Z^6 neighbors differ by 1 in exactly one dimension
    let eCount = 0;
    const triVerts: number[] = [];
    const triCols: number[] = [];
    const adj: number[][] = Array.from({ length: verts.length }, () => []);

    for (let i = 0; i < verts.length && eCount < MAX_EDGES; i++) {
      const idxA = verts[i].idx;
      for (let d = 0; d < 6; d++) {
        idxA[d] += 1;
        const k = idxA.join(',');
        idxA[d] -= 1;
        const j = mapKey.get(k);
        if (j !== undefined && eCount < MAX_EDGES) {
          adj[i].push(j);
          adj[j].push(i);
          const p0 = verts[i].p;
          const p1 = verts[j].p;
          const len = p0.distanceTo(p1);
          _tmpVec.copy(p0).add(p1).multiplyScalar(0.5);
          _tmpDir.copy(p1).sub(p0).normalize();
          _tmpQuat.setFromUnitVectors(_upAxis, _tmpDir);
          _tmpObj.position.copy(_tmpVec);
          _tmpObj.quaternion.copy(_tmpQuat);
          _tmpObj.scale.set(1, len, 1);
          _tmpObj.updateMatrix();
          edgeMesh.setMatrixAt(eCount++, _tmpObj.matrix);
        }
      }
    }
    edgeMesh.count = eCount;
    edgeMesh.instanceMatrix.needsUpdate = true;
    edgeMesh.computeBoundingSphere();

    // Build translucent rhombic face triangles from common 4-cycles in Z^6
    for (let i = 0; i < verts.length; i++) {
      const idxA = verts[i].idx;
      for (let d1 = 0; d1 < 5; d1++) {
        for (let d2 = d1 + 1; d2 < 6; d2++) {
          idxA[d1] += 1;
          const j1 = mapKey.get(idxA.join(','));
          idxA[d2] += 1;
          const j12 = mapKey.get(idxA.join(','));
          idxA[d1] -= 1;
          const j2 = mapKey.get(idxA.join(','));
          idxA[d2] -= 1;
          if (j1 !== undefined && j2 !== undefined && j12 !== undefined) {
            const a = verts[i].p;
            const b = verts[j1].p;
            const c = verts[j12].p;
            const d = verts[j2].p;
            const t = THREE.MathUtils.clamp(verts[i].r / Math.max(0.5, maxR), 0, 1);
            _tmpColor.copy(cCore).lerp(cMid, t).lerp(cOuter, t * t);
            triVerts.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
            triVerts.push(a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
            for (let q = 0; q < 6; q++) {
              triCols.push(_tmpColor.r, _tmpColor.g, _tmpColor.b);
            }
          }
        }
      }
    }

    if (triVerts.length > 0) {
      const fGeo = new THREE.BufferGeometry();
      fGeo.setAttribute('position', new THREE.Float32BufferAttribute(triVerts, 3));
      fGeo.setAttribute('color', new THREE.Float32BufferAttribute(triCols, 3));
      fGeo.computeVertexNormals();
      facetMesh = new THREE.Mesh(fGeo, facetMat);
      facetMesh.userData.hideInWireframe = true;
      group.add(facetMesh);
    }
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    edgeMat.color.set(palette.mid);
    rayMat.color.set(palette.core);
  }

  refreshColors(initialPalette);
  buildQC(initialValues);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [nodeMesh,0]),
    updateGeometry(values) {
      buildQC(values);
    },
    updatePalette(palette, values) {
      refreshColors(palette);
      buildQC(values);
    },
    updateFrame(elapsed, _delta, values) {
      const speed = values.speed ?? 0.55;
      group.rotation.y = elapsed * 0.2 * speed;
      group.rotation.x = Math.sin(elapsed * 0.25 * speed) * 0.16;
    },
    dispose() {
      disposeTree(group);
    },
  };
}
