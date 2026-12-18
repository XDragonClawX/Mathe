import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  disposeObjectTree,
  sampleGradient,
} from './builderShared';

const _tmpObj = new THREE.Object3D();
const _tmpCol = new THREE.Color();
const _colPos = new THREE.Color();
const _colNeg = new THREE.Color();
const _colMid = new THREE.Color();

function seededRand(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function factorial(k: number): number {
  let r = 1;
  for (let i = 2; i <= k; i++) r *= i;
  return r;
}

function assocLegendre(l: number, mAbs: number, x: number): number {
  const cx = Math.max(-1, Math.min(1, x));
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, 1 - cx * cx));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = cx * (2.0 * mAbs + 1.0) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll =
      ((2.0 * ll - 1.0) * cx * pmmp1 - (ll + mAbs - 1.0) * pmm) / (ll - mAbs);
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
    const next = ((2 * i - 1 + alpha - x) * l1 - (i - 1 + alpha) * l0) / i;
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
  const lagK = Math.max(0, n - l - 1);
  const radialNorm = Math.sqrt(
    Math.pow(2 / n, 3) * (factorial(lagK) / (2 * n * factorial(n + l)))
  );
  const radial =
    radialNorm *
    Math.exp(-rho * 0.5) *
    Math.pow(rho, l) *
    assocLaguerre(lagK, 2 * l + 1, rho);

  const mAbs = Math.abs(m);
  const normY = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - mAbs) / factorial(l + mAbs))
  );
  const plm = assocLegendre(l, mAbs, Math.cos(theta));
  let angular = normY * plm;
  if (m > 0) angular *= Math.SQRT2 * Math.cos(mAbs * phi);
  else if (m < 0) angular *= Math.SQRT2 * Math.sin(mAbs * phi);

  return radial * angular;
}

/** Exact analytical radial node radii r (in a0 units) for s-orbitals (l = 0, n = 1..4) */
function getSRadialNodes(n: number): number[] {
  if (n === 2) return [2];
  if (n === 3) return [1.5 * (3 - Math.sqrt(3)), 1.5 * (3 + Math.sqrt(3))];
  if (n === 4) return [1.869 * 2, 6.61 * 2, 15.521 * 2];
  return [];
}

interface SubshellSpec {
  fixedL: 0 | 1 | 2 | 3;
  minN: number;
  maxN: number;
  supportsCutaway?: boolean;
}

function buildOrbitalSubshell(
  spec: SubshellSpec,
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_POINTS = 2600;

  const dotGeo = new THREE.IcosahedronGeometry(0.044, 1);
  const dotMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cloudMesh = new THREE.InstancedMesh(dotGeo, dotMat, MAX_POINTS);
  cloudMesh.frustumCulled = false;
  cloudMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(cloudMesh);

  // Nucleus + inner quantum core glow
  const nucleusGeo = new THREE.SphereGeometry(0.13, 24, 18);
  const nucleusMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(initialPalette.core),
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 1.75,
    roughness: 0.22,
    metalness: 0.25,
  });
  const nucleus = new THREE.Mesh(nucleusGeo, nucleusMat);
  group.add(nucleus);

  // Orthogonal reference coordinate rings
  const ringPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 2.95, 0, Math.sin(a) * 2.95));
  }
  const refGeo = new THREE.BufferGeometry().setFromPoints(ringPts);
  const refMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.mid),
    transparent: true,
    opacity: 0.22,
  });
  const eqRing = new THREE.Line(refGeo, refMat);
  eqRing.userData.hideInWireframe = true;
  group.add(eqRing);

  const vertRing = new THREE.Line(refGeo, refMat);
  vertRing.rotation.x = Math.PI * 0.5;
  vertRing.userData.hideInWireframe = true;
  group.add(vertRing);

  // Group for dynamic angular/radial nodal surfaces
  const nodalGroup = new THREE.Group();
  nodalGroup.userData.hideInWireframe = true;
  group.add(nodalGroup);

  const nodalPlaneMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.09,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const nodalEdgeMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(initialPalette.outer),
    transparent: true,
    opacity: 0.34,
  });

  const posX = new Float32Array(MAX_POINTS);
  const posY = new Float32Array(MAX_POINTS);
  const posZ = new Float32Array(MAX_POINTS);
  const signs = new Int8Array(MAX_POINTS);
  const amps = new Float32Array(MAX_POINTS);
  const phases = new Float32Array(MAX_POINTS);
  let activeCount = 1800;
  let curPalette = initialPalette;

  function clearNodalGuides() {
    while (nodalGroup.children.length > 0) {
      const child = nodalGroup.children[0];
      nodalGroup.remove(child);
      const geom = (child as THREE.Mesh).geometry;
      if (geom) geom.dispose();
    }
  }

  function addNodalDisc(rx: number, ry: number, rz: number, radius = 2.85) {
    const discGeo = new THREE.RingGeometry(0.18, radius, 56, 1);
    const mesh = new THREE.Mesh(discGeo, nodalPlaneMat);
    mesh.rotation.set(rx, ry, rz);
    nodalGroup.add(mesh);

    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, 0));
    }
    const edgeGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const edge = new THREE.Line(edgeGeo, nodalEdgeMat);
    edge.rotation.set(rx, ry, rz);
    nodalGroup.add(edge);
  }

  function addNodalCone(cosThetaVal: number, maxVisR = 2.75) {
    const angle = Math.acos(THREE.MathUtils.clamp(cosThetaVal, -0.99, 0.99));
    const h = maxVisR * Math.cos(angle);
    const r = maxVisR * Math.sin(angle);
    for (const dir of [1, -1]) {
      const coneGeo = new THREE.ConeGeometry(r, h, 40, 1, true);
      coneGeo.translate(0, -h * 0.5, 0);
      if (dir === -1) {
        coneGeo.rotateX(Math.PI);
      }
      const cone = new THREE.Mesh(coneGeo, nodalPlaneMat);
      nodalGroup.add(cone);
    }
  }

  function rebuildNodalGuides(n: number, m: number, visScale: number) {
    clearNodalGuides();
    const l = spec.fixedL;

    if (l === 0) {
      // Concentric glowing rings showing exact radial nodal spheres for 2s, 3s, 4s
      const nodes = getSRadialNodes(n);
      for (const rNode of nodes) {
        const rVis = rNode * visScale;
        if (rVis > 0.2 && rVis < 3.1) {
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            pts.push(new THREE.Vector3(Math.cos(a) * rVis, 0, Math.sin(a) * rVis));
          }
          const g = new THREE.BufferGeometry().setFromPoints(pts);
          const l1 = new THREE.Line(g, nodalEdgeMat);
          const l2 = new THREE.Line(g, nodalEdgeMat);
          l2.rotation.x = Math.PI * 0.5;
          nodalGroup.add(l1, l2);
        }
      }
      return;
    }

    if (l === 1) {
      // m=0: Y=0 (XZ plane); m=1: X=0 (YZ plane); m=-1: Z=0 (XY plane)
      if (m === 0) addNodalDisc(Math.PI * 0.5, 0, 0);
      else if (m === 1) addNodalDisc(0, Math.PI * 0.5, 0);
      else addNodalDisc(0, 0, 0);
      return;
    }

    if (l === 2) {
      if (m === 0) {
        addNodalCone(1 / Math.sqrt(3));
      } else if (Math.abs(m) === 1) {
        addNodalDisc(Math.PI * 0.5, 0, 0);
        addNodalDisc(0, m === 1 ? Math.PI * 0.5 : 0, 0);
      } else if (m === -2) {
        addNodalDisc(0, Math.PI * 0.5, 0);
        addNodalDisc(0, 0, 0);
      } else {
        addNodalDisc(0, Math.PI * 0.25, 0);
        addNodalDisc(0, -Math.PI * 0.25, 0);
      }
      return;
    }

    if (l === 3) {
      const mAbs = Math.abs(m);
      if (mAbs === 0) {
        addNodalDisc(Math.PI * 0.5, 0, 0);
        addNodalCone(Math.sqrt(3 / 5));
      } else if (mAbs === 1) {
        addNodalDisc(0, m > 0 ? Math.PI * 0.5 : 0, 0);
        addNodalCone(1 / Math.sqrt(5));
      } else if (mAbs === 2) {
        addNodalDisc(Math.PI * 0.5, 0, 0);
        if (m < 0) {
          addNodalDisc(0, Math.PI * 0.5, 0);
          addNodalDisc(0, 0, 0);
        } else {
          addNodalDisc(0, Math.PI * 0.25, 0);
          addNodalDisc(0, -Math.PI * 0.25, 0);
        }
      } else {
        const offset = m > 0 ? Math.PI / 6 : 0;
        for (let k = 0; k < 3; k++) {
          addNodalDisc(0, offset + (k * Math.PI) / 3, 0);
        }
      }
    }
  }

  function sampleOrbital(values: Record<string, number>) {
    const l = spec.fixedL;
    const n = Math.max(spec.minN, Math.min(spec.maxN, Math.round(values.n ?? spec.minN)));
    const mRaw = Math.round(values.m ?? 0);
    const m = l === 0 ? 0 : Math.max(-l, Math.min(l, mRaw));
    const cutaway = spec.supportsCutaway
      ? THREE.MathUtils.clamp(values.cutaway ?? 0.35, 0, 1)
      : 0;

    activeCount = Math.max(
      400,
      Math.min(MAX_POINTS, Math.round(values.density ?? 1800))
    );

    const rMaxPhys = n * n * 2.15 + 3.2;
    const visScale = 2.95 / rMaxPhys;
    const rng = seededRand(2027 + n * 101 + l * 43 + (m + 7) * 19);

    // Quick peak estimate for balanced rejection sampling
    let maxProb = 1e-12;
    for (let i = 0; i < 650; i++) {
      const rr = Math.pow(rng(), 0.72) * rMaxPhys * 0.9;
      const th = Math.acos(2 * rng() - 1);
      const ph = rng() * Math.PI * 2;
      const val = hydrogenPsi(n, l, m, rr, th, ph);
      const p = val * val * rr * rr;
      if (p > maxProb) maxProb = p;
    }

    const cutMaxPhi = cutaway * Math.PI * 1.15;
    let count = 0;
    let guard = 0;
    while (count < activeCount && guard < activeCount * 90) {
      guard++;
      const rr = Math.pow(rng(), 0.68) * rMaxPhys;
      const cosT = 2 * rng() - 1;
      const th = Math.acos(cosT);
      const ph = rng() * Math.PI * 2;

      if (cutaway > 0.02 && ph < cutMaxPhi && cosT > -0.25) {
        continue;
      }

      const psi = hydrogenPsi(n, l, m, rr, th, ph);
      const prob = (psi * psi * rr * rr) / maxProb;
      if (rng() < Math.min(1, prob * 1.18)) {
        const sinT = Math.sin(th);
        const rVis = rr * visScale;
        posX[count] = rVis * sinT * Math.cos(ph);
        posY[count] = rVis * cosT;
        posZ[count] = rVis * sinT * Math.sin(ph);
        signs[count] = psi >= 0 ? 1 : -1;
        amps[count] = Math.min(1, Math.pow(prob, 0.42));
        phases[count] = rng() * Math.PI * 2;
        count++;
      }
    }
    activeCount = count;
    cloudMesh.count = activeCount;
    rebuildNodalGuides(n, m, visScale);
    applyInstances(0);
  }

  function applyInstances(time: number) {
    _colPos.set(curPalette.core);
    _colNeg.set(curPalette.outer);
    _colMid.set(curPalette.mid);

    for (let i = 0; i < activeCount; i++) {
      const shimmer = 0.8 + 0.25 * Math.sin(time * 2.1 + phases[i]);
      const sc = (0.5 + amps[i] * 1.15) * shimmer;
      _tmpObj.position.set(posX[i], posY[i], posZ[i]);
      _tmpObj.rotation.set(0, 0, 0);
      _tmpObj.scale.setScalar(sc);
      _tmpObj.updateMatrix();
      cloudMesh.setMatrixAt(i, _tmpObj.matrix);

      if (signs[i] > 0) {
        _tmpCol.copy(_colPos).lerp(_colMid, 0.25);
      } else {
        _tmpCol.copy(_colNeg).lerp(_colMid, 0.2);
      }
      _tmpCol.multiplyScalar(0.75 + 0.48 * amps[i] * shimmer);
      cloudMesh.setColorAt(i, _tmpCol);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;
    if (cloudMesh.instanceColor) cloudMesh.instanceColor.needsUpdate = true;
    cloudMesh.computeBoundingSphere();
  }

  function refreshColors(palette: PaletteConfig) {
    curPalette = palette;
    sampleGradient(0.15, palette, _tmpCol);
    nucleusMat.color.copy(_tmpCol);
    nucleusMat.emissive.copy(_tmpCol);
    refMat.color.set(palette.mid);
    nodalPlaneMat.color.set(palette.outer);
    nodalEdgeMat.color.set(palette.outer);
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
    updateFrame(elapsed, _delta, values, _palette, playing) {
      const speed = values.speed ?? 0.7;
      if (playing) {
        applyInstances(elapsed * speed);
        group.rotation.y = elapsed * 0.16 * speed;
        const pulse = 1 + 0.14 * Math.sin(elapsed * 2.3 * Math.max(0.2, speed));
        nucleus.scale.setScalar(pulse);
      }
    },
    dispose() {
      clearNodalGuides();
      nodalPlaneMat.dispose();
      nodalEdgeMat.dispose();
      disposeObjectTree(group);
    },
  };
}

export function buildOrbitalS(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildOrbitalSubshell(
    { fixedL: 0, minN: 1, maxN: 4, supportsCutaway: true },
    values,
    palette
  );
}

export function buildOrbitalP(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildOrbitalSubshell(
    { fixedL: 1, minN: 2, maxN: 4 },
    values,
    palette
  );
}

export function buildOrbitalD(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildOrbitalSubshell(
    { fixedL: 2, minN: 3, maxN: 5 },
    values,
    palette
  );
}

export function buildOrbitalF(
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  return buildOrbitalSubshell(
    { fixedL: 3, minN: 4, maxN: 5 },
    values,
    palette
  );
}
