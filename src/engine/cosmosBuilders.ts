import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';
import { disposeObjectTree } from './builderShared';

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

function applyTubeColors(
  geo: THREE.TubeGeometry,
  palette: PaletteConfig,
  radialSegs: number,
  tubularSegs: number,
  reverse = false
): void {
  const count = geo.attributes.position.count;
  const cols = new Float32Array(count * 3);
  for (let i = 0; i <= tubularSegs; i++) {
    const t = reverse ? 1 - i / tubularSegs : i / tubularSegs;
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

// Associated Legendre polynomial P_l^m(x) for real spherical harmonics
function legendreP(l: number, m: number, x: number): number {
  let pmm = 1.0;
  if (m > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)));
    let fact = 1.0;
    for (let i = 1; i <= m; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === m) return pmm;
  let pmmp1 = x * (2 * m + 1) * pmm;
  if (l === m + 1) return pmmp1;
  let pll = 0;
  for (let ll = m + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + m - 1) * pmm) / (ll - m);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function realSphericalHarmonic(l: number, m: number, theta: number, phi: number): number {
  const absM = Math.min(l, Math.abs(m));
  const norm = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - absM) / factorial(l + absM))
  );
  const plm = legendreP(l, absM, Math.cos(theta));
  if (absM === 0) return norm * plm;
  return Math.SQRT2 * norm * plm * Math.cos(absM * phi);
}

// ---------------------------------------------------------------------------
// 1. Logarithmische Spirale — Idealisiert dargestellte Spiralgalaxie
// ---------------------------------------------------------------------------
export function buildGalaxy(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STARS = 2200;
  const MAX_DUST = 520;
  const MAX_HII = 96;

  // Galactic central bar + luminous core bulge + supermassive nucleus
  const coreKernel = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 16, 14),
    new THREE.MeshBasicMaterial({ color: initialPalette.core })
  );
  const bulgeGeo = new THREE.SphereGeometry(0.62, 26, 20);
  const bulgeMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 0.95,
    roughness: 0.25,
    metalness: 0.15,
  });
  const bulge = new THREE.Mesh(bulgeGeo, bulgeMat);
  bulge.scale.set(1.25, 0.58, 1.0);
  bulge.userData.wireOpacity = 0.85;
  group.add(coreKernel, bulge);

  const starGeo = new THREE.SphereGeometry(0.04, 6, 6);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const stars = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
  stars.frustumCulled = false;
  stars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 3), 3);
  stars.userData.wireOpacity = 0.85;
  group.add(stars);

  // Volumetric dark/warm dust filaments along inner concave spiral edges
  const dustGeo = new THREE.DodecahedronGeometry(0.13, 1);
  const dustMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const dustClouds = new THREE.InstancedMesh(dustGeo, dustMat, MAX_DUST);
  dustClouds.frustumCulled = false;
  dustClouds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DUST * 3), 3);
  dustClouds.userData.hideInWireframe = true;
  group.add(dustClouds);

  // Glowing H-II star-forming emission nebula knots & OB association halos
  const hiiGeo = new THREE.IcosahedronGeometry(0.088, 1);
  const hiiMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const hiiKnots = new THREE.InstancedMesh(hiiGeo, hiiMat, MAX_HII);
  hiiKnots.frustumCulled = false;
  hiiKnots.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_HII * 3), 3);
  hiiKnots.userData.wireOpacity = 0.9;
  group.add(hiiKnots);

  const armTubesGroup = new THREE.Group();
  group.add(armTubesGroup);

  const haloGeo = new THREE.TorusGeometry(3.85, 0.015, 8, 96);
  haloGeo.rotateX(Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.25,
  });
  const haloRing = new THREE.Mesh(haloGeo, haloMat);
  group.add(haloRing);

  const rand = seededRand(4207);
  const starSeeds = Array.from({ length: MAX_STARS }, () => ({
    u: Math.pow(rand(), 0.72),
    armPick: Math.floor(rand() * 12),
    scatter: (rand() - 0.5) * 0.55,
    zOff: (rand() - 0.5) * 0.34,
    size: 0.55 + rand() * 0.95,
    inBulge: rand() < 0.2,
    inGlobular: rand() < 0.05,
    haloPhi: rand() * Math.PI * 2,
    haloCost: (rand() - 0.5) * 2,
  }));

  const dustSeeds = Array.from({ length: MAX_DUST }, () => ({
    u: 0.08 + rand() * 0.86,
    armPick: Math.floor(rand() * 12),
    jitter: (rand() - 0.5) * 0.16,
    zOff: (rand() - 0.5) * 0.12,
    sx: 1.1 + rand() * 1.4,
    sy: 0.35 + rand() * 0.35,
    sz: 0.7 + rand() * 0.9,
  }));

  const hiiSeeds = Array.from({ length: MAX_HII }, () => ({
    u: 0.14 + rand() * 0.8,
    armPick: Math.floor(rand() * 12),
    offset: (rand() - 0.5) * 0.22,
    zOff: (rand() - 0.5) * 0.14,
    size: 0.65 + rand() * 1.1,
    phase: rand() * Math.PI * 2,
  }));

  const _hiiTint = new THREE.Color(0xff72b6);
  const _dustDark = new THREE.Color(0x160f19);

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const arms = Math.max(2, Math.min(6, Math.round(v.arms ?? 2)));
    const pitch = v.pitch ?? 0.23;
    const bulgeScale = v.bulge ?? 0.65;

    bulge.scale.set(1.38 * bulgeScale, 0.54 * bulgeScale, 0.95 * bulgeScale);
    coreKernel.scale.setScalar(0.75 + bulgeScale * 0.4);
    (coreKernel.material as THREE.MeshBasicMaterial).color.set(pal.core);
    bulgeMat.color.set(pal.core);
    bulgeMat.emissive.set(pal.mid);
    haloMat.color.set(pal.wire);

    while (armTubesGroup.children.length > 0) {
      const child = armTubesGroup.children[0] as THREE.Mesh;
      armTubesGroup.remove(child);
      child.geometry.dispose();
      (child.material as THREE.Material).dispose();
    }

    const thetaMax = (1.15 / Math.max(0.14, pitch)) * 1.45;
    for (let a = 0; a < arms; a++) {
      const baseAngle = (a / arms) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      const dustPts: THREE.Vector3[] = [];
      const steps = 72;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const th = u * thetaMax;
        const r = Math.min(3.85, 0.32 * Math.exp(pitch * th));
        const ang = baseAngle + th;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, Math.sin(u * Math.PI) * 0.04, Math.sin(ang) * r));
        // Inner trailing dust spine slightly inside the bright star-forming ridge
        const dR = Math.max(0.2, r * 0.91);
        const dAng = ang - 0.08;
        dustPts.push(new THREE.Vector3(Math.cos(dAng) * dR, 0, Math.sin(dAng) * dR));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 72, 0.03, 7, false);
      applyTubeColors(tubeGeo, pal, 7, 72);
      const tubeMat = new THREE.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.72,
      });
      const mesh = new THREE.Mesh(tubeGeo, tubeMat);
      mesh.userData.wireOpacity = 0.85;
      armTubesGroup.add(mesh);

      const dustCurve = new THREE.CatmullRomCurve3(dustPts);
      const dustSpineGeo = new THREE.TubeGeometry(dustCurve, 64, 0.018, 5, false);
      const dustSpineMat = new THREE.MeshBasicMaterial({
        color: pal.outer,
        transparent: true,
        opacity: 0.44,
      });
      const dustLine = new THREE.Mesh(dustSpineGeo, dustSpineMat);
      dustLine.userData.hideInWireframe = true;
      armTubesGroup.add(dustLine);
    }

    for (let i = 0; i < MAX_STARS; i++) {
      const s = starSeeds[i];
      if (s.inGlobular) {
        const r = 1.6 + s.u * 2.1;
        const sinT = Math.sqrt(Math.max(0, 1 - s.haloCost * s.haloCost));
        _dummy.position.set(
          Math.cos(s.haloPhi) * sinT * r,
          s.haloCost * r * 0.72,
          Math.sin(s.haloPhi) * sinT * r
        );
        sampleGrad(0.25 + s.u * 0.65, pal, _colOut);
      } else if (s.inBulge) {
        const r = Math.pow(s.u, 1.4) * 1.15 * bulgeScale;
        const sinT = Math.sqrt(Math.max(0, 1 - s.haloCost * s.haloCost));
        _dummy.position.set(
          Math.cos(s.haloPhi) * sinT * r * 1.32,
          s.haloCost * r * 0.52,
          Math.sin(s.haloPhi) * sinT * r
        );
        sampleGrad(r / (1.5 * Math.max(0.3, bulgeScale)), pal, _colOut);
      } else {
        const armIdx = s.armPick % arms;
        const baseAngle = (armIdx / arms) * Math.PI * 2;
        const th = s.u * thetaMax;
        const rBase = Math.min(3.85, 0.32 * Math.exp(pitch * th));
        const spread = s.scatter * (0.28 + s.u * 0.95);
        const ang = baseAngle + th + spread * 0.45;
        const r = Math.max(0.15, rBase + spread * 0.42);
        const thickness = s.zOff * (1 - s.u * 0.65);
        _dummy.position.set(Math.cos(ang) * r, thickness, Math.sin(ang) * r);
        sampleGrad(Math.min(1, r / 3.85), pal, _colOut);
      }
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(s.size);
      _dummy.updateMatrix();
      stars.setMatrixAt(i, _dummy.matrix);
      stars.setColorAt(i, _colOut);
    }
    stars.instanceMatrix.needsUpdate = true;
    if (stars.instanceColor) stars.instanceColor.needsUpdate = true;
    stars.computeBoundingSphere();

    // Volumetric dust lanes hugging the inner shock edge of each spiral arm
    for (let i = 0; i < MAX_DUST; i++) {
      const d = dustSeeds[i];
      const armIdx = d.armPick % arms;
      const baseAngle = (armIdx / arms) * Math.PI * 2;
      const th = d.u * thetaMax;
      const rBase = Math.min(3.65, 0.32 * Math.exp(pitch * th));
      const r = Math.max(0.24, rBase * 0.9 + d.jitter);
      const ang = baseAngle + th - 0.08 + d.jitter * 0.25;
      _dummy.position.set(Math.cos(ang) * r, d.zOff, Math.sin(ang) * r);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.set(d.sx, d.sy, d.sz);
      _dummy.updateMatrix();
      dustClouds.setMatrixAt(i, _dummy.matrix);
      sampleGrad(0.75 + d.u * 0.25, pal, _colOut);
      _colOut.lerp(_dustDark, 0.62);
      dustClouds.setColorAt(i, _colOut);
    }
    dustClouds.instanceMatrix.needsUpdate = true;
    if (dustClouds.instanceColor) dustClouds.instanceColor.needsUpdate = true;
    dustClouds.computeBoundingSphere();

    // H-II star-forming nebula knots along outer spiral arm crests
    for (let i = 0; i < MAX_HII; i++) {
      const h = hiiSeeds[i];
      const armIdx = h.armPick % arms;
      const baseAngle = (armIdx / arms) * Math.PI * 2;
      const th = h.u * thetaMax;
      const r = Math.min(3.8, 0.32 * Math.exp(pitch * th) + h.offset);
      const ang = baseAngle + th + h.offset * 0.12;
      _dummy.position.set(Math.cos(ang) * r, h.zOff, Math.sin(ang) * r);
      _dummy.rotation.set(h.phase, h.phase * 0.7, 0);
      _dummy.scale.setScalar(h.size);
      _dummy.updateMatrix();
      hiiKnots.setMatrixAt(i, _dummy.matrix);
      sampleGrad(h.u * 0.6, pal, _colOut);
      _colOut.lerp(_hiiTint, 0.48);
      hiiKnots.setColorAt(i, _colOut);
    }
    hiiKnots.instanceMatrix.needsUpdate = true;
    if (hiiKnots.instanceColor) hiiKnots.instanceColor.needsUpdate = true;
    hiiKnots.computeBoundingSphere();
  }

  rebuild(initialValues, initialPalette);
  group.rotation.x = 0.22;

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(elapsed, delta, v, _p, playing) {
      if (playing) {
        group.rotation.y += delta * 0.28 * (v.speed ?? 0.85);
        hiiMat.opacity = 0.66 + 0.18 * Math.sin(elapsed * 2.4);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Archimedische Spirale — Vereinfachte Parker-Spirale (Sonnenwind)
// ---------------------------------------------------------------------------
export function buildParker(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_PLASMA = 480;

  const sunGeo = new THREE.SphereGeometry(0.42, 24, 20);
  const sunMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 1.15,
    roughness: 0.2,
    metalness: 0.1,
  });
  const sun = new THREE.Mesh(sunGeo, sunMat);
  sun.userData.wireOpacity = 0.9;
  group.add(sun);

  // Ballerina-skirt current sheet surface
  const R_SEG = 42;
  const A_SEG = 84;
  const sheetGeo = new THREE.BufferGeometry();
  const sheetVerts = new Float32Array((R_SEG + 1) * (A_SEG + 1) * 3);
  const sheetCols = new Float32Array((R_SEG + 1) * (A_SEG + 1) * 3);
  const indices: number[] = [];
  for (let r = 0; r < R_SEG; r++) {
    for (let a = 0; a < A_SEG; a++) {
      const i0 = r * (A_SEG + 1) + a;
      const i1 = i0 + 1;
      const i2 = i0 + (A_SEG + 1);
      const i3 = i2 + 1;
      indices.push(i0, i2, i1, i1, i2, i3);
    }
  }
  sheetGeo.setIndex(indices);
  sheetGeo.setAttribute('position', new THREE.BufferAttribute(sheetVerts, 3));
  sheetGeo.setAttribute('color', new THREE.BufferAttribute(sheetCols, 3));
  const sheetMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.45,
    metalness: 0.25,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.56,
  });
  const sheetMesh = new THREE.Mesh(sheetGeo, sheetMat);
  sheetMesh.userData.wireOpacity = 0.65;
  group.add(sheetMesh);

  const linesGroup = new THREE.Group();
  group.add(linesGroup);

  const plasmaGeo = new THREE.SphereGeometry(0.045, 6, 6);
  const plasmaMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const plasma = new THREE.InstancedMesh(plasmaGeo, plasmaMat, MAX_PLASMA);
  plasma.frustumCulled = false;
  plasma.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PLASMA * 3), 3);
  group.add(plasma);

  const rand = seededRand(8123);
  const plasmaSeeds = Array.from({ length: MAX_PLASMA }, (_, idx) => ({
    offset: rand(),
    streamIdx: idx % 16,
    jitter: (rand() - 0.5) * 0.08,
  }));

  let phase = 0;

  function updateSheet(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const wind = v.wind ?? 1.05;
    const rot = v.rotation ?? 1.4;
    const tilt = v.tilt ?? 0.45;
    const k = rot / Math.max(0.3, wind);
    const pos = sheetGeo.attributes.position as THREE.BufferAttribute;
    const col = sheetGeo.attributes.color as THREE.BufferAttribute;

    let ptr = 0;
    for (let ri = 0; ri <= R_SEG; ri++) {
      const u = ri / R_SEG;
      const rad = 0.42 + u * 3.55;
      sampleGrad(u, pal, _colOut);
      for (let ai = 0; ai <= A_SEG; ai++) {
        const phi = (ai / A_SEG) * Math.PI * 2;
        const y = tilt * Math.sin(phi - k * rad + tPhase) * (0.3 + u * 0.85);
        pos.array[ptr] = Math.cos(phi) * rad;
        pos.array[ptr + 1] = y;
        pos.array[ptr + 2] = Math.sin(phi) * rad;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    sheetGeo.computeVertexNormals();
  }

  function rebuildLines(v: Record<string, number>, pal: PaletteConfig): void {
    const wind = v.wind ?? 1.05;
    const rot = v.rotation ?? 1.4;
    const tilt = v.tilt ?? 0.45;
    const streams = Math.max(4, Math.min(16, Math.round(v.streams ?? 8)));
    const k = rot / Math.max(0.3, wind);

    sunMat.color.set(pal.core);
    sunMat.emissive.set(pal.mid);

    while (linesGroup.children.length > 0) {
      const c = linesGroup.children[0] as THREE.Mesh;
      linesGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    for (let s = 0; s < streams; s++) {
      const theta0 = (s / streams) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      const steps = 54;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const r = 0.44 + u * 3.5;
        const ang = theta0 - k * r;
        const y = tilt * Math.sin(theta0 - k * r) * (0.2 + u * 0.7) * (s % 2 === 0 ? 1 : -0.6);
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 54, 0.024, 6, false);
      applyTubeColors(geo, pal, 6, 54);
      const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
      const tube = new THREE.Mesh(geo, mat);
      tube.userData.wireOpacity = 0.85;
      linesGroup.add(tube);
    }
  }

  function updatePlasma(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const wind = v.wind ?? 1.05;
    const rot = v.rotation ?? 1.4;
    const tilt = v.tilt ?? 0.45;
    const streams = Math.max(4, Math.min(16, Math.round(v.streams ?? 8)));
    const k = rot / Math.max(0.3, wind);

    for (let i = 0; i < MAX_PLASMA; i++) {
      const s = plasmaSeeds[i];
      const u = (s.offset + tPhase * 0.14 * wind) % 1;
      const stream = s.streamIdx % streams;
      const theta0 = (stream / streams) * Math.PI * 2;
      const r = 0.45 + u * 3.48;
      const ang = theta0 - k * r + s.jitter;
      const y = tilt * Math.sin(theta0 - k * r) * (0.2 + u * 0.7) * (stream % 2 === 0 ? 1 : -0.6);
      _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
      _dummy.scale.setScalar((1 - u * 0.45) * 0.9);
      _dummy.updateMatrix();
      plasma.setMatrixAt(i, _dummy.matrix);
      sampleGrad(u, pal, _colOut);
      plasma.setColorAt(i, _colOut);
    }
    plasma.instanceMatrix.needsUpdate = true;
    if (plasma.instanceColor) plasma.instanceColor.needsUpdate = true;
  }

  rebuildLines(initialValues, initialPalette);
  updateSheet(initialValues, initialPalette, 0);
  updatePlasma(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(v, p) {
      rebuildLines(v, p);
      updateSheet(v, p, phase);
      updatePlasma(v, p, phase);
    },
    updatePalette(p, v) {
      rebuildLines(v, p);
      updateSheet(v, p, phase);
      updatePlasma(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.rotation ?? 1.4);
        group.rotation.y += delta * 0.18;
      }
      updateSheet(v, p, phase * 0.65);
      updatePlasma(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Exponentialfunktion — Kosmische Inflation
// ---------------------------------------------------------------------------
export function buildInflation(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const T_SEG = 56;
  const R_SEG = 48;

  const hornGeo = new THREE.BufferGeometry();
  const verts = new Float32Array((T_SEG + 1) * (R_SEG + 1) * 3);
  const cols = new Float32Array((T_SEG + 1) * (R_SEG + 1) * 3);
  const idx: number[] = [];
  for (let i = 0; i < T_SEG; i++) {
    for (let j = 0; j < R_SEG; j++) {
      const a = i * (R_SEG + 1) + j;
      const b = a + 1;
      const c = a + (R_SEG + 1);
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  hornGeo.setIndex(idx);
  hornGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  hornGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

  const hornMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.45,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.72,
  });
  const hornMesh = new THREE.Mesh(hornGeo, hornMat);
  hornMesh.userData.wireOpacity = 0.85;
  group.add(hornMesh);

  const wireSkinMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.24,
  });
  const wireSkin = new THREE.Mesh(hornGeo, wireSkinMat);
  group.add(wireSkin);

  const ringsGroup = new THREE.Group();
  group.add(ringsGroup);

  const pulseRingGeo = new THREE.TorusGeometry(1, 0.028, 8, 64);
  const pulseRingMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  group.add(pulseRing);

  let phase = 0;

  function radiusAt(u: number, h: number, n: number): number {
    return 0.14 * Math.exp(u * Math.min(4.2, h * n * 0.88));
  }

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const h = v.hubble ?? 1.05;
    const n = v.efolds ?? 3.6;
    const curv = v.curvature ?? 0.7;

    wireSkinMat.color.set(pal.wire);
    pulseRingMat.color.set(pal.core);

    const pos = hornGeo.attributes.position as THREE.BufferAttribute;
    const col = hornGeo.attributes.color as THREE.BufferAttribute;
    const maxR = Math.max(1.2, radiusAt(1, h, n));
    const normScale = 3.1 / maxR;

    let ptr = 0;
    for (let i = 0; i <= T_SEG; i++) {
      const u = i / T_SEG;
      const x = -3.8 + u * 7.6;
      const rad = Math.max(0.1, radiusAt(u, h, n) * normScale);
      sampleGrad(u, pal, _colOut);
      for (let j = 0; j <= R_SEG; j++) {
        const phi = (j / R_SEG) * Math.PI * 2;
        const ripple = 1 + curv * 0.05 * Math.sin(phi * 4 + u * 6);
        pos.array[ptr] = x;
        pos.array[ptr + 1] = Math.cos(phi) * rad * ripple;
        pos.array[ptr + 2] = Math.sin(phi) * rad * ripple;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    hornGeo.computeVertexNormals();

    while (ringsGroup.children.length > 0) {
      const c = ringsGroup.children[0] as THREE.Mesh;
      ringsGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const ringCount = Math.max(4, Math.round(4 + curv * 4));
    for (let r = 0; r < ringCount; r++) {
      const u = (r + 1) / (ringCount + 0.3);
      const x = -3.8 + u * 7.6;
      const rad = Math.max(0.12, radiusAt(u, h, n) * normScale);
      const rg = new THREE.TorusGeometry(rad, 0.02, 8, 56);
      rg.rotateY(Math.PI / 2);
      sampleGrad(u, pal, _colOut);
      const rm = new THREE.MeshBasicMaterial({ color: _colOut.clone() });
      const mesh = new THREE.Mesh(rg, rm);
      mesh.position.x = x;
      mesh.userData.wireOpacity = 0.85;
      ringsGroup.add(mesh);
    }
  }

  function updatePulse(v: Record<string, number>, tPhase: number): void {
    const h = v.hubble ?? 1.05;
    const n = v.efolds ?? 3.6;
    const u = (tPhase * 0.22) % 1;
    const maxR = Math.max(1.2, radiusAt(1, h, n));
    const normScale = 3.1 / maxR;
    const rad = Math.max(0.12, radiusAt(u, h, n) * normScale);
    pulseRing.position.x = -3.8 + u * 7.6;
    pulseRing.rotation.y = Math.PI / 2;
    pulseRing.scale.set(rad, rad, 1);
  }

  rebuild(initialValues, initialPalette);
  updatePulse(initialValues, 0);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
      updatePulse(v, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.8);
        group.rotation.y = Math.sin(phase * 0.25) * 0.22;
        group.rotation.x = Math.cos(phase * 0.2) * 0.08;
      }
      updatePulse(v, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Potenzfunktion — Kosmische Expansion (a(t) ∝ t^n & Hubble-Flucht)
// ---------------------------------------------------------------------------
export function buildExpansion(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_NODES = 120;

  const nodeGeo = new THREE.IcosahedronGeometry(0.095, 1);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.35,
  });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_NODES);
  nodes.frustumCulled = false;
  nodes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_NODES * 3), 3);
  nodes.userData.wireOpacity = 0.88;
  group.add(nodes);

  // Expanding nested cubic lattice shells
  const shellGroup = new THREE.Group();
  group.add(shellGroup);

  // Power-law curve ribbon comparing t^n
  const curveGroup = new THREE.Group();
  group.add(curveGroup);

  const rand = seededRand(9941);
  const comoving = Array.from({ length: MAX_NODES }, () => ({
    x: (rand() - 0.5) * 2.2,
    y: (rand() - 0.5) * 2.2,
    z: (rand() - 0.5) * 2.2,
    size: 0.65 + rand() * 0.75,
  }));

  let phase = 0;

  function buildCurve(v: Record<string, number>, pal: PaletteConfig): void {
    const n = v.exponent ?? 0.67;
    const scale = v.scale ?? 1.0;

    while (curveGroup.children.length > 0) {
      const c = curveGroup.children[0] as THREE.Mesh;
      curveGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const pts: THREE.Vector3[] = [];
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = -1.9 + Math.pow(t, n) * scale * 2.4;
      pts.push(new THREE.Vector3(-3.4 + t * 6.8, y, -2.5));
    }
    const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.04, 8, false);
    applyTubeColors(tubeGeo, pal, 8, 60);
    const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    tube.userData.wireOpacity = 0.9;
    curveGroup.add(tube);

    while (shellGroup.children.length > 0) {
      const c = shellGroup.children[0] as THREE.LineSegments;
      shellGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }
    for (let k = 0; k < 3; k++) {
      const box = new THREE.BoxGeometry(1, 1, 1);
      const edges = new THREE.EdgesGeometry(box);
      box.dispose();
      sampleGrad(k / 2, pal, _colOut);
      const ls = new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({
          color: _colOut.clone(),
          transparent: true,
          opacity: 0.38 - k * 0.08,
        })
      );
      shellGroup.add(ls);
    }
  }

  function updateExpansion(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const n = v.exponent ?? 0.67;
    const scale = v.scale ?? 1.0;
    const count = Math.max(24, Math.min(MAX_NODES, Math.round(v.nodes ?? 64)));
    nodes.count = count;

    const cycle = (tPhase * 0.24) % 1;
    const tNorm = 0.14 + cycle * 0.86;
    const aFactor = 0.65 + Math.pow(tNorm, n) * scale * 2.15;

    for (let i = 0; i < count; i++) {
      const p = comoving[i];
      _dummy.position.set(p.x * aFactor, p.y * aFactor, p.z * aFactor);
      const dist = Math.hypot(p.x, p.y, p.z) / 1.9;
      _dummy.scale.setScalar(p.size);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i, _dummy.matrix);
      sampleGrad(Math.min(1, dist * 0.85), pal, _colOut);
      nodes.setColorAt(i, _colOut);
    }
    nodes.instanceMatrix.needsUpdate = true;
    if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

    shellGroup.children.forEach((child, idx) => {
      const s = aFactor * (1.2 + idx * 0.65);
      child.scale.set(s, s, s);
    });
  }

  buildCurve(initialValues, initialPalette);
  updateExpansion(initialValues, initialPalette, 0.4);

  return {
    group,
    updateGeometry(v, p) {
      buildCurve(v, p);
      updateExpansion(v, p, phase);
    },
    updatePalette(p, v) {
      buildCurve(v, p);
      updateExpansion(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.75);
        group.rotation.y += delta * 0.15;
      }
      updateExpansion(v, p, phase + 0.45);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Ellipse — Keplersche Umlaufbahn (2. Keplersches Gesetz & Brennpunkt)
// ---------------------------------------------------------------------------
export function buildKepler(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const orbitGroup = new THREE.Group();
  group.add(orbitGroup);

  const starGeo = new THREE.SphereGeometry(0.32, 22, 18);
  const starMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 1.2,
    roughness: 0.2,
    metalness: 0.1,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  star.userData.wireOpacity = 0.9;
  orbitGroup.add(star);

  const planetGeo = new THREE.SphereGeometry(0.18, 18, 16);
  const planetMat = new THREE.MeshStandardMaterial({
    color: initialPalette.mid,
    emissive: initialPalette.outer,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.45,
  });
  const planet = new THREE.Mesh(planetGeo, planetMat);
  planet.userData.wireOpacity = 0.9;
  orbitGroup.add(planet);

  // Equal-area sector fan swept from focus
  const SECTOR_STEPS = 20;
  const sectorGeo = new THREE.BufferGeometry();
  const sectorVerts = new Float32Array((SECTOR_STEPS + 2) * 3);
  const sectorIdx: number[] = [];
  for (let i = 1; i <= SECTOR_STEPS; i++) {
    sectorIdx.push(0, i, i + 1);
  }
  sectorGeo.setIndex(sectorIdx);
  sectorGeo.setAttribute('position', new THREE.BufferAttribute(sectorVerts, 3));
  const sectorMat = new THREE.MeshBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
  });
  const sectorMesh = new THREE.Mesh(sectorGeo, sectorMat);
  orbitGroup.add(sectorMesh);

  // Radius vector line from focus to planet
  const radiusLineGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(),
    new THREE.Vector3(1, 0, 0),
  ]);
  const radiusLineMat = new THREE.LineBasicMaterial({ color: initialPalette.core });
  const radiusLine = new THREE.Line(radiusLineGeo, radiusLineMat);
  orbitGroup.add(radiusLine);

  const ellipseGroup = new THREE.Group();
  orbitGroup.add(ellipseGroup);

  // Reference ecliptic circle
  const refGeo = new THREE.TorusGeometry(3.2, 0.014, 6, 84);
  refGeo.rotateX(Math.PI / 2);
  const refMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.24,
  });
  const refCircle = new THREE.Mesh(refGeo, refMat);
  group.add(refCircle);

  let meanAnomaly = 0;

  function solveKepler(M: number, e: number): number {
    let E = M;
    for (let k = 0; k < 6; k++) {
      E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    }
    return E;
  }

  function posAtE(E: number, a: number, e: number, target: THREE.Vector3): THREE.Vector3 {
    const b = a * Math.sqrt(Math.max(0.02, 1 - e * e));
    target.set(a * (Math.cos(E) - e), 0, b * Math.sin(E));
    return target;
  }

  const periapsis = new THREE.Vector3();
  let semiMajor = 3.1;
  function rebuildOrbit(v: Record<string, number>, pal: PaletteConfig): void {
    const e = Math.min(0.84, Math.max(0, v.eccentricity ?? 0.58));
    const a = v.semiMajor ?? 3.1;
    const inc = ((v.inclination ?? 18) * Math.PI) / 180;

    orbitGroup.rotation.z = inc;
    semiMajor = a;
    periapsis.set(a * (1 - e), 0, 0).applyQuaternion(orbitGroup.quaternion);
    starMat.color.set(pal.core);
    starMat.emissive.set(pal.mid);
    planetMat.color.set(pal.mid);
    planetMat.emissive.set(pal.outer);
    sectorMat.color.set(pal.mid);
    radiusLineMat.color.set(pal.core);
    refMat.color.set(pal.wire);

    while (ellipseGroup.children.length > 0) {
      const c = ellipseGroup.children[0] as THREE.Mesh;
      ellipseGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const pts: THREE.Vector3[] = [];
    const steps = 96;
    for (let i = 0; i < steps; i++) {
      const E = (i / steps) * Math.PI * 2;
      pts.push(posAtE(E, a, e, new THREE.Vector3()));
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tubeGeo = new THREE.TubeGeometry(curve, 96, 0.036, 8, true);
    applyTubeColors(tubeGeo, pal, 8, 96);
    const tube = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    tube.userData.wireOpacity = 0.88;
    ellipseGroup.add(tube);
  }

  function updatePlanet(v: Record<string, number>, M: number): void {
    const e = Math.min(0.84, Math.max(0, v.eccentricity ?? 0.58));
    const a = v.semiMajor ?? 3.1;
    const E = solveKepler(M, e);
    posAtE(E, a, e, _vecA);
    planet.position.copy(_vecA);

    const linePos = radiusLineGeo.attributes.position as THREE.BufferAttribute;
    linePos.setXYZ(0, 0, 0, 0);
    linePos.setXYZ(1, _vecA.x, _vecA.y, _vecA.z);
    linePos.needsUpdate = true;

    const secPos = sectorGeo.attributes.position as THREE.BufferAttribute;
    secPos.setXYZ(0, 0, 0, 0);
    const spanM = 0.48;
    for (let i = 0; i <= SECTOR_STEPS; i++) {
      const mSample = M - spanM * (1 - i / SECTOR_STEPS);
      const eSample = solveKepler(mSample, e);
      posAtE(eSample, a, e, _vecB);
      secPos.setXYZ(i + 1, _vecB.x, _vecB.y, _vecB.z);
    }
    secPos.needsUpdate = true;
  }

  rebuildOrbit(initialValues, initialPalette);
  updatePlanet(initialValues, 0);

  return {
    group,
    getBloomScale: () => 0.36,
    getDragHandles: () => [{
      id: 'periapsis', label: 'Sternnächsten Punkt ziehen',
      position: [periapsis.x, periapsis.y, periapsis.z],
      hitRadiusPx: 24, plane: 'xy',
    }],
    onDragHandle(id, point) {
      if (id !== 'periapsis') return null;
      // Auf die geneigte Hauptachse projizieren. Der Brennpunkt bleibt beim Stern.
      const r = point.dot(periapsis) / periapsis.length();
      const eccentricity = THREE.MathUtils.clamp(Math.round((1 - r / semiMajor) * 50) / 50, 0, 0.82);
      return { values: { eccentricity }, readout: `e = ${eccentricity.toFixed(2).replace('.', ',')}` };
    },
    updateGeometry(v, p) {
      rebuildOrbit(v, p);
      updatePlanet(v, meanAnomaly);
    },
    updatePalette(p, v) {
      rebuildOrbit(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        meanAnomaly += delta * 1.15 * (v.speed ?? 0.9);
      }
      updatePlanet(v, meanAnomaly);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Sinusfunktion — Radialgeschwindigkeit & Pulsation (Cepheid + Doppler)
// ---------------------------------------------------------------------------
export function buildPulsation(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const starGeo = new THREE.IcosahedronGeometry(1.15, 3);
  const starMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 0.95,
    roughness: 0.3,
    metalness: 0.2,
  });
  const star = new THREE.Mesh(starGeo, starMat);
  star.position.x = -2.2;
  star.userData.wireOpacity = 0.92;
  group.add(star);

  const shellGeo = new THREE.IcosahedronGeometry(1.42, 2);
  const shellMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.32,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.position.x = -2.2;
  group.add(shell);

  // Sinusoidal RV ribbon extending to the right
  const W_SEG = 96;
  const ribbonGeo = new THREE.BufferGeometry();
  const ribbonVerts = new Float32Array((W_SEG + 1) * 2 * 3);
  const ribbonCols = new Float32Array((W_SEG + 1) * 2 * 3);
  const idx: number[] = [];
  for (let i = 0; i < W_SEG; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  ribbonGeo.setIndex(idx);
  ribbonGeo.setAttribute('position', new THREE.BufferAttribute(ribbonVerts, 3));
  ribbonGeo.setAttribute('color', new THREE.BufferAttribute(ribbonCols, 3));
  const ribbonMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const ribbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbon.userData.wireOpacity = 0.85;
  group.add(ribbon);

  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.3, 0, 0),
    new THREE.Vector3(4.3, 0, 0),
  ]);
  const axisMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.4,
  });
  group.add(new THREE.Line(axisGeo, axisMat));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const amp = v.amplitude ?? 0.34;
    const freq = v.freq ?? 1.6;
    const doppler = v.doppler ?? 1.0;

    const pulse = Math.sin(tPhase * freq);
    const s = 1 + amp * pulse;
    star.scale.setScalar(s);
    shell.scale.setScalar(1 + amp * 0.65 * Math.sin(tPhase * freq - 0.5));
    starMat.color.set(pal.core);
    starMat.emissive.set(pal.mid);
    shellMat.color.set(pal.wire);
    axisMat.color.set(pal.wire);

    const pos = ribbonGeo.attributes.position as THREE.BufferAttribute;
    const col = ribbonGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i <= W_SEG; i++) {
      const u = i / W_SEG;
      const x = -0.3 + u * 4.6;
      const waveVal = Math.sin(tPhase * freq - u * 4.5 * freq);
      const y = waveVal * doppler * 1.25;
      const colorT = 0.5 - waveVal * 0.48;
      sampleGrad(colorT, pal, _colOut);

      pos.setXYZ(i * 2, x, y, -0.32);
      pos.setXYZ(i * 2 + 1, x, y, 0.32);
      col.setXYZ(i * 2, _colOut.r, _colOut.g, _colOut.b);
      col.setXYZ(i * 2 + 1, _colOut.r, _colOut.g, _colOut.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    ribbonGeo.computeVertexNormals();
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * 1.8 * (v.speed ?? 0.9);
        star.rotation.y += delta * 0.25;
        shell.rotation.y -= delta * 0.15;
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Fourier-Transformation — Astronomische Lichtkurve & Leistungsspektrum
// ---------------------------------------------------------------------------
export function buildLightcurve(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SAMPLES = 120;
  const BARS = 36;

  // Foreground light curve ribbon
  const curveGeo = new THREE.BufferGeometry();
  const verts = new Float32Array((SAMPLES + 1) * 2 * 3);
  const cols = new Float32Array((SAMPLES + 1) * 2 * 3);
  const idx: number[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    const a = i * 2;
    idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
  }
  curveGeo.setIndex(idx);
  curveGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  curveGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const curveMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.3,
    side: THREE.DoubleSide,
  });
  const curveMesh = new THREE.Mesh(curveGeo, curveMat);
  curveMesh.userData.wireOpacity = 0.85;
  group.add(curveMesh);

  // Background FFT spectrum bars
  const barGeo = new THREE.BoxGeometry(0.14, 1, 0.26);
  barGeo.translate(0, 0.5, 0);
  const barMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.45,
  });
  const bars = new THREE.InstancedMesh(barGeo, barMat, BARS);
  bars.frustumCulled = false;
  bars.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BARS * 3), 3);
  bars.userData.wireOpacity = 0.9;
  group.add(bars);

  const floorGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-4.0, -1.2, -1.3),
    new THREE.Vector3(4.0, -1.2, -1.3),
  ]);
  const floorMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.4,
  });
  group.add(new THREE.Line(floorGeo, floorMat));

  let phase = 0;

  function evalSignal(t: number, period: number, harmonics: number, noise: number): number {
    let val = 0;
    const baseFreq = (Math.PI * 2) / Math.max(0.6, period);
    for (let k = 1; k <= harmonics; k++) {
      // Transit-like odd+even decay profile
      val += (Math.cos(k * baseFreq * t) / Math.pow(k, 0.85)) * 0.72;
    }
    const n = Math.sin(t * 23.7) * Math.cos(t * 11.3) * noise * 1.4;
    return val * 0.7 + n;
  }

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const period = v.period ?? 2.4;
    const harmonics = Math.max(1, Math.min(7, Math.round(v.harmonics ?? 4)));
    const noise = v.noise ?? 0.12;
    floorMat.color.set(pal.wire);

    const pos = curveGeo.attributes.position as THREE.BufferAttribute;
    const col = curveGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i <= SAMPLES; i++) {
      const u = i / SAMPLES;
      const x = -3.9 + u * 7.8;
      const y = evalSignal(u * 8 + tPhase * 0.8, period, harmonics, noise) + 0.55;
      sampleGrad(Math.max(0, Math.min(1, 1 - (y + 0.8) * 0.42)), pal, _colOut);
      pos.setXYZ(i * 2, x, y, 1.05);
      pos.setXYZ(i * 2 + 1, x, y, 1.45);
      col.setXYZ(i * 2, _colOut.r, _colOut.g, _colOut.b);
      col.setXYZ(i * 2 + 1, _colOut.r, _colOut.g, _colOut.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    curveGeo.computeVertexNormals();

    // Compute discrete Fourier power magnitudes across frequency bins
    const f0 = 1 / Math.max(0.6, period);
    for (let b = 0; b < BARS; b++) {
      const freq = 0.15 + (b / BARS) * 3.2;
      let power = noise * 0.35 * (0.6 + 0.4 * Math.sin(b * 3.1 + tPhase));
      for (let k = 1; k <= harmonics; k++) {
        const df = (freq - k * f0) / 0.11;
        power += Math.exp(-df * df) * (2.6 / Math.pow(k, 0.72));
      }
      const h = Math.max(0.08, Math.min(2.8, power));
      _dummy.position.set(-3.8 + (b / (BARS - 1)) * 7.6, -1.2, -1.3);
      _dummy.scale.set(1, h, 1);
      _dummy.updateMatrix();
      bars.setMatrixAt(b, _dummy.matrix);
      sampleGrad(1 - Math.min(1, h / 2.6), pal, _colOut);
      bars.setColorAt(b, _colOut);
    }
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.85);
        group.rotation.y = Math.sin(phase * 0.22) * 0.18;
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Fraktale — Hierarchische kosmische Strukturen
// ---------------------------------------------------------------------------
export function buildCosmicFractal(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_NODES = 1200;

  const nodeGeo = new THREE.OctahedronGeometry(1, 1);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.4,
  });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_NODES);
  nodes.frustumCulled = false;
  nodes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_NODES * 3), 3);
  nodes.userData.wireOpacity = 0.88;
  group.add(nodes);

  const linkMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.36,
  });
  const linkGeo = new THREE.BufferGeometry();
  const links = new THREE.LineSegments(linkGeo, linkMat);
  group.add(links);

  // 7 octahedral + center sub-cluster directions for cosmic Cantor dust
  const DIRS: Array<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [0, 0, 0],
  ];

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const depth = Math.max(1, Math.min(3, Math.round(v.depth ?? 3)));
    const spread = v.spread ?? 0.42;
    const twist = v.twist ?? 0.35;
    linkMat.color.set(pal.wire);

    const leafPositions: Array<{ x: number; y: number; z: number; r: number; lvl: number }> = [];
    const lineVerts: number[] = [];

    function recurse(cx: number, cy: number, cz: number, scale: number, lvl: number, angOffset: number): void {
      if (lvl >= depth) {
        leafPositions.push({ x: cx, y: cy, z: cz, r: Math.max(0.055, scale * 0.24), lvl });
        return;
      }
      const step = scale * (1.28 - spread * 0.4);
      const cosT = Math.cos(angOffset);
      const sinT = Math.sin(angOffset);
      for (const [dx, dy, dz] of DIRS) {
        const rx = dx * cosT - dz * sinT;
        const rz = dx * sinT + dz * cosT;
        const nx = cx + rx * step;
        const ny = cy + dy * step;
        const nz = cz + rz * step;
        if (dx !== 0 || dy !== 0 || dz !== 0) {
          lineVerts.push(cx, cy, cz, nx, ny, nz);
        }
        recurse(nx, ny, nz, scale * spread, lvl + 1, angOffset + twist);
      }
    }

    recurse(0, 0, 0, 1.95, 0, 0);

    const count = Math.min(MAX_NODES, leafPositions.length);
    nodes.count = count;
    for (let i = 0; i < count; i++) {
      const p = leafPositions[i];
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(p.r);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i, _dummy.matrix);
      const dist = Math.hypot(p.x, p.y, p.z) / 3.4;
      sampleGrad(Math.min(1, dist), pal, _colOut);
      nodes.setColorAt(i, _colOut);
    }
    nodes.instanceMatrix.needsUpdate = true;
    if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

    // Alten GPU-Puffer freigeben, bevor das Attribut ersetzt wird (sonst Leck je Reglerschritt)
    linkGeo.dispose();
    linkGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        group.rotation.y += delta * 0.22 * (v.speed ?? 0.65);
        group.rotation.x += delta * 0.08 * (v.speed ?? 0.65);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Monte-Carlo-Verfahren — Strahlungstransport & Photonenstreuung
// ---------------------------------------------------------------------------
export function buildMontecarlo(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_PHOTONS = 120;
  const RADIUS = 2.65;

  const coreGeo = new THREE.SphereGeometry(0.28, 18, 16);
  const coreMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.userData.wireOpacity = 0.9;
  group.add(core);

  const shellGeo = new THREE.IcosahedronGeometry(RADIUS, 2);
  const shellMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.22,
  });
  const shell = new THREE.Mesh(shellGeo, shellMat);
  group.add(shell);

  const tracksGroup = new THREE.Group();
  group.add(tracksGroup);

  const dotGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const dotMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, MAX_PHOTONS);
  dots.frustumCulled = false;
  group.add(dots);

  let photonPaths: THREE.Vector3[][] = [];
  let phase = 0;

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const count = Math.max(20, Math.min(MAX_PHOTONS, Math.round(v.photons ?? 65)));
    const tau = v.opacity ?? 1.6;
    const g = Math.max(-0.5, Math.min(0.85, v.anisotropy ?? 0.45));

    coreMat.color.set(pal.core);
    coreMat.emissive.set(pal.mid);
    shellMat.color.set(pal.wire);
    dotMat.color.set(pal.core);

    while (tracksGroup.children.length > 0) {
      const c = tracksGroup.children[0] as THREE.Line;
      tracksGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const rand = seededRand(5051 + Math.round(tau * 100) + Math.round(g * 100));
    photonPaths = [];
    const mfp = RADIUS / (1.2 + tau * 1.9);

    for (let i = 0; i < count; i++) {
      const path: THREE.Vector3[] = [new THREE.Vector3(0, 0, 0)];
      let x = 0;
      let y = 0;
      let z = 0;
      let dx = rand() - 0.5;
      let dy = rand() - 0.5;
      let dz = rand() - 0.5;
      let len = Math.hypot(dx, dy, dz) || 1;
      dx /= len;
      dy /= len;
      dz /= len;

      for (let s = 0; s < 22; s++) {
        const step = -mfp * Math.log(Math.max(0.05, rand()));
        x += dx * step;
        y += dy * step;
        z += dz * step;
        const r = Math.hypot(x, y, z);
        if (r >= RADIUS) {
          const clampScale = RADIUS / r;
          path.push(new THREE.Vector3(x * clampScale, y * clampScale, z * clampScale));
          break;
        }
        path.push(new THREE.Vector3(x, y, z));
        // Henyey-Greenstein inspired directional perturbation
        const rx = rand() - 0.5;
        const ry = rand() - 0.5;
        const rz = rand() - 0.5;
        const mix = 1 - Math.max(0, g) * 0.72;
        dx = dx * (1 - mix) + rx * mix;
        dy = dy * (1 - mix) + ry * mix;
        dz = dz * (1 - mix) + rz * mix;
        len = Math.hypot(dx, dy, dz) || 1;
        dx /= len;
        dy /= len;
        dz /= len;
      }

      photonPaths.push(path);
      const geo = new THREE.BufferGeometry().setFromPoints(path);
      const colArr = new Float32Array(path.length * 3);
      for (let p = 0; p < path.length; p++) {
        const rNorm = path[p].length() / RADIUS;
        sampleGrad(rNorm, pal, _colOut);
        colArr[p * 3] = _colOut.r;
        colArr[p * 3 + 1] = _colOut.g;
        colArr[p * 3 + 2] = _colOut.b;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(colArr, 3));
      const line = new THREE.Line(
        geo,
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.42,
        })
      );
      tracksGroup.add(line);
    }
    dots.count = count;
  }

  function updatePhotons(tPhase: number): void {
    const n = photonPaths.length;
    dots.count = n;
    for (let i = 0; i < n; i++) {
      const path = photonPaths[i];
      if (path.length < 2) continue;
      const prog = ((tPhase * 0.45 + i / n) % 1) * (path.length - 1);
      const seg = Math.floor(prog);
      const frac = prog - seg;
      const a = path[seg];
      const b = path[Math.min(path.length - 1, seg + 1)];
      _dummy.position.lerpVectors(a, b, frac);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      dots.setMatrixAt(i, _dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  updatePhotons(0);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
      updatePhotons(phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.9);
        group.rotation.y += delta * 0.16;
      }
      updatePhotons(phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 10. Gaußsche Verteilung — Spektrallinien & Geschwindigkeitsverteilungen
// ---------------------------------------------------------------------------
export function buildGaussian(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const U_SEG = 72;
  const V_SEG = 44;

  const surfGeo = new THREE.BufferGeometry();
  const verts = new Float32Array((U_SEG + 1) * (V_SEG + 1) * 3);
  const cols = new Float32Array((U_SEG + 1) * (V_SEG + 1) * 3);
  const idx: number[] = [];
  for (let i = 0; i < U_SEG; i++) {
    for (let j = 0; j < V_SEG; j++) {
      const a = i * (V_SEG + 1) + j;
      idx.push(a, a + (V_SEG + 1), a + 1, a + 1, a + (V_SEG + 1), a + (V_SEG + 1) + 1);
    }
  }
  surfGeo.setIndex(idx);
  surfGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  surfGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

  const surfMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.35,
    side: THREE.DoubleSide,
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

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const sigma = v.sigma ?? 0.65;
    const shift = v.shift ?? 0.0;
    const lines = Math.max(1, Math.min(4, Math.round(v.lines ?? 3)));
    wireMat.color.set(pal.wire);

    const pos = surfGeo.attributes.position as THREE.BufferAttribute;
    const col = surfGeo.attributes.color as THREE.BufferAttribute;
    const centers = [-2.0, 0.0, 1.8, -0.95];
    const amps = [1.5, 2.35, 1.85, 1.25];

    let ptr = 0;
    for (let i = 0; i <= U_SEG; i++) {
      const x = -3.8 + (i / U_SEG) * 7.6;
      for (let j = 0; j <= V_SEG; j++) {
        const z = -2.4 + (j / V_SEG) * 4.8;
        const tempFactor = 0.72 + ((z + 2.4) / 4.8) * 0.75;
        const sigEff = sigma * tempFactor * (1 + 0.06 * Math.sin(tPhase));
        let y = 0;
        for (let l = 0; l < lines; l++) {
          const c = centers[l] + shift;
          const dx = x - c;
          y += amps[l] * Math.exp(-(dx * dx) / (2 * sigEff * sigEff));
        }
        const envZ = Math.exp(-(z * z) / 6.5);
        const h = y * envZ;
        sampleGrad(1 - Math.min(1, h / 2.35), pal, _colOut);

        pos.array[ptr] = x;
        pos.array[ptr + 1] = h - 0.85;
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
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * 1.4 * (v.speed ?? 0.7);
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
// 11. Voronoi-Diagramm — Kosmisches Materie- & Void-Netzwerk
// ---------------------------------------------------------------------------
export function buildVoronoi(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_GAL = 180;

  const voidGeo = new THREE.SphereGeometry(0.11, 10, 10);
  const voidMat = new THREE.MeshBasicMaterial({
    color: initialPalette.outer,
    transparent: true,
    opacity: 0.65,
  });
  const voidCores = new THREE.InstancedMesh(voidGeo, voidMat, 40);
  voidCores.frustumCulled = false;
  group.add(voidCores);

  const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.5,
  });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_GAL);
  nodes.frustumCulled = false;
  nodes.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_GAL * 3), 3);
  nodes.userData.wireOpacity = 0.9;
  group.add(nodes);

  const filGroup = new THREE.Group();
  group.add(filGroup);

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const cells = Math.max(10, Math.min(30, Math.round(v.cells ?? 18)));
    const dispersion = v.dispersion ?? 0.72;
    const filament = v.filament ?? 0.85;
    voidMat.color.set(pal.outer);

    const rand = seededRand(3377 + cells * 13);
    // Generate void centers
    const seeds: THREE.Vector3[] = [];
    for (let i = 0; i < cells; i++) {
      const gx = ((i % 3) - 1) * 1.9;
      const gy = ((Math.floor(i / 3) % 3) - 1) * 1.7;
      const gz = ((Math.floor(i / 9) % 3) - 1) * 1.9;
      seeds.push(
        new THREE.Vector3(
          gx * (1 - dispersion * 0.4) + (rand() - 0.5) * 3.8 * dispersion,
          gy * (1 - dispersion * 0.4) + (rand() - 0.5) * 3.0 * dispersion,
          gz * (1 - dispersion * 0.4) + (rand() - 0.5) * 3.8 * dispersion
        )
      );
    }

    voidCores.count = cells;
    for (let i = 0; i < cells; i++) {
      _dummy.position.copy(seeds[i]);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      voidCores.setMatrixAt(i, _dummy.matrix);
    }
    voidCores.instanceMatrix.needsUpdate = true;

    // Sample 3D space to find ridge points equidistant to >= 2 nearest void centers (Voronoi walls/filaments)
    const wallPts: THREE.Vector3[] = [];
    const sampleRand = seededRand(8819);
    for (let s = 0; s < 3200 && wallPts.length < MAX_GAL; s++) {
      const px = (sampleRand() - 0.5) * 6.2;
      const py = (sampleRand() - 0.5) * 4.8;
      const pz = (sampleRand() - 0.5) * 6.2;
      let d1 = 1e9;
      let d2 = 1e9;
      let d3 = 1e9;
      for (let i = 0; i < cells; i++) {
        const dx = px - seeds[i].x;
        const dy = py - seeds[i].y;
        const dz = pz - seeds[i].z;
        const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (d < d1) {
          d3 = d2;
          d2 = d1;
          d1 = d;
        } else if (d < d2) {
          d3 = d2;
          d2 = d;
        } else if (d < d3) {
          d3 = d;
        }
      }
      if (d2 - d1 < 0.28 && d3 - d1 < 0.55) {
        wallPts.push(new THREE.Vector3(px, py, pz));
      }
    }

    nodes.count = wallPts.length;
    for (let i = 0; i < wallPts.length; i++) {
      _dummy.position.copy(wallPts[i]);
      _dummy.scale.setScalar(0.75 + filament * 0.45);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i, _dummy.matrix);
      sampleGrad(Math.min(1, wallPts[i].length() / 3.8), pal, _colOut);
      nodes.setColorAt(i, _colOut);
    }
    nodes.instanceMatrix.needsUpdate = true;
    if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

    while (filGroup.children.length > 0) {
      const c = filGroup.children[0] as THREE.LineSegments;
      filGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    // Connect nearby Voronoi filament nodes
    const lineVerts: number[] = [];
    const lineCols: number[] = [];
    const maxDist = 1.45 + filament * 0.45;
    for (let i = 0; i < wallPts.length; i++) {
      let linksCount = 0;
      for (let j = i + 1; j < wallPts.length && linksCount < 4; j++) {
        const d = wallPts[i].distanceTo(wallPts[j]);
        if (d < maxDist) {
          lineVerts.push(
            wallPts[i].x,
            wallPts[i].y,
            wallPts[i].z,
            wallPts[j].x,
            wallPts[j].y,
            wallPts[j].z
          );
          sampleGrad(Math.min(1, wallPts[i].length() / 3.8), pal, _colA);
          sampleGrad(Math.min(1, wallPts[j].length() / 3.8), pal, _colB);
          lineCols.push(_colA.r, _colA.g, _colA.b, _colB.r, _colB.g, _colB.b);
          linksCount++;
        }
      }
    }
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(lineVerts, 3));
    fg.setAttribute('color', new THREE.Float32BufferAttribute(lineCols, 3));
    const fl = new THREE.LineSegments(
      fg,
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.78,
      })
    );
    filGroup.add(fl);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        group.rotation.y += delta * 0.18 * (v.speed ?? 0.55);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 12. Fluiddynamik — Akkretionsscheibe & Polare Jets
// ---------------------------------------------------------------------------
export function buildAccretion(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const PARCELS = 1400;

  // Compact relativistic core + event horizon shadow + photon sphere ring
  const coreGeo = new THREE.SphereGeometry(0.38, 24, 20);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    emissive: initialPalette.core,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.8,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.userData.wireOpacity = 0.9;
  group.add(core);

  const iscoRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.022, 10, 72),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity: 0.88,
    })
  );
  iscoRing.rotation.x = Math.PI / 2;
  group.add(iscoRing);

  // Gravitational-lensing warped photon-ring halo arches (upper & lower Einstein arcs)
  const lensArcMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const upperArcPts: THREE.Vector3[] = [];
  const lowerArcPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 56; i++) {
    const t = (i / 56) * Math.PI;
    const x = Math.cos(t) * (1.28 + 0.18 * Math.sin(t));
    const y = Math.sin(t) * 1.15;
    const z = -Math.sin(t) * 0.42;
    upperArcPts.push(new THREE.Vector3(x, y, z));
    lowerArcPts.push(new THREE.Vector3(x, -y * 0.82, z));
  }
  const upperArcMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(upperArcPts), 56, 0.024, 6, false),
    lensArcMat
  );
  const lowerArcMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(lowerArcPts), 56, 0.02, 6, false),
    lensArcMat
  );
  group.add(upperArcMesh, lowerArcMesh);

  // Doppler-beamed continuous inner plasma disk ribbon (vertex-colored approaching blue/bright vs receding red/dim)
  const DISK_R_SEGS = 28;
  const DISK_T_SEGS = 72;
  const diskGeo = new THREE.RingGeometry(0.62, 3.65, DISK_T_SEGS, DISK_R_SEGS);
  diskGeo.rotateX(-Math.PI / 2);
  const diskCols = new Float32Array(diskGeo.attributes.position.count * 3);
  diskGeo.setAttribute('color', new THREE.BufferAttribute(diskCols, 3));
  const diskRibbonMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const diskRibbon = new THREE.Mesh(diskGeo, diskRibbonMat);
  diskRibbon.userData.hideInWireframe = true;
  group.add(diskRibbon);

  const parcelGeo = new THREE.SphereGeometry(0.048, 6, 6);
  const parcelMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const disk = new THREE.InstancedMesh(parcelGeo, parcelMat, PARCELS);
  disk.frustumCulled = false;
  disk.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PARCELS * 3), 3);
  disk.userData.wireOpacity = 0.85;
  group.add(disk);

  // Twin relativistic polar jets + helical Blandford-Znajek magnetic field coils
  const jetGeoTop = new THREE.ConeGeometry(0.44, 3.3, 20, 8, true);
  jetGeoTop.translate(0, 1.65, 0);
  jetGeoTop.rotateX(Math.PI);
  const jetMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const jetTop = new THREE.Mesh(jetGeoTop, jetMat);
  jetTop.position.y = 3.4;
  group.add(jetTop);

  const jetBot = new THREE.Mesh(jetGeoTop, jetMat);
  jetBot.rotation.z = Math.PI;
  jetBot.position.y = -3.4;
  group.add(jetBot);

  const jetHelixGroup = new THREE.Group();
  const helixMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.52,
  });
  for (let h = 0; h < 2; h++) {
    const sign = h === 0 ? 1 : -1;
    for (let strand = 0; strand < 2; strand++) {
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s <= 48; s++) {
        const u = s / 48;
        const y = sign * (0.42 + u * 2.95);
        const r = 0.14 + u * 0.42;
        const ang = u * Math.PI * 5 + strand * Math.PI;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      jetHelixGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), helixMat));
    }
  }
  group.add(jetHelixGroup);

  const rand = seededRand(6119);
  const parcels = Array.from({ length: PARCELS }, () => ({
    r: 0.62 + Math.pow(rand(), 0.92) * 3.1,
    theta0: rand() * Math.PI * 2,
    yPhase: rand() * Math.PI * 2,
    yAmp: (rand() - 0.5) * 0.85,
    size: 0.62 + rand() * 0.82,
  }));

  const _dopplerBlue = new THREE.Color(0xc8ecff);
  const _dopplerRed = new THREE.Color(0x5b1f1a);
  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const spin = v.spin ?? 1.25;
    const thickness = v.thickness ?? 0.42;
    const jet = v.jet ?? 0.9;
    const turb = v.turbulence ?? 0.45;

    coreMat.emissive.set(pal.core);
    (iscoRing.material as THREE.MeshBasicMaterial).color.set(pal.core);
    lensArcMat.color.set(pal.core);
    jetMat.color.set(pal.core);
    helixMat.color.set(pal.core);
    jetMat.opacity = Math.min(0.65, 0.08 + jet * 0.32);

    const jetScaleY = Math.max(0.01, jet);
    jetTop.visible = jet > 0.05;
    jetBot.visible = jet > 0.05;
    jetHelixGroup.visible = jet > 0.05;
    jetTop.scale.set(0.45 + jet * 0.35, jetScaleY, 0.45 + jet * 0.35);
    jetTop.position.y = 3.3 * jetScaleY;
    jetBot.scale.set(0.45 + jet * 0.35, jetScaleY, 0.45 + jet * 0.35);
    jetBot.position.y = -3.3 * jetScaleY;
    jetHelixGroup.scale.set(0.75 + jet * 0.25, jetScaleY, 0.75 + jet * 0.25);

    // Update Doppler-beamed continuous disk ribbon vertex colors
    const dPos = diskGeo.attributes.position as THREE.BufferAttribute;
    const dCol = diskGeo.attributes.color as THREE.BufferAttribute;
    const rotY = group.rotation.y;
    for (let i = 0; i < dPos.count; i++) {
      const lx = dPos.getX(i);
      const lz = dPos.getZ(i);
      const r = Math.hypot(lx, lz);
      const wx = lx * Math.cos(rotY) + lz * Math.sin(rotY);
      // Approaching left (-X) side boosted & blueshifted; receding (+X) dimmed & redshifted
      const doppler = THREE.MathUtils.clamp(-wx / Math.max(0.7, r), -1, 1);
      sampleGrad(Math.min(1, (r - 0.62) / 3.05), pal, _colOut);
      if (doppler > 0) {
        _colOut.lerp(_dopplerBlue, doppler * 0.42);
        _colOut.multiplyScalar(1 + doppler * 0.55);
      } else {
        _colOut.lerp(_dopplerRed, -doppler * 0.45);
        _colOut.multiplyScalar(1 + doppler * 0.48);
      }
      dCol.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    dCol.needsUpdate = true;

    for (let i = 0; i < PARCELS; i++) {
      const p = parcels[i];
      // Keplerian differential rotation omega(r) ~ r^(-3/2)
      const omega = spin * 1.45 * Math.pow(p.r, -1.5);
      const ang = p.theta0 + tPhase * omega;
      const radialFlare = 0.25 + (p.r / 3.75) * 0.9;
      const waveY =
        p.yAmp * thickness * radialFlare +
        turb * 0.22 * Math.sin(ang * 3 + p.yPhase + tPhase * 2.2);
      const dr = turb * 0.14 * Math.sin(ang * 2 - tPhase * 1.8 + p.yPhase);
      const r = Math.max(0.55, p.r + dr);

      const px = Math.cos(ang) * r;
      const pz = Math.sin(ang) * r;
      const wx = px * Math.cos(rotY) + pz * Math.sin(rotY);
      const doppler = THREE.MathUtils.clamp(-wx / Math.max(0.65, r), -1, 1);

      _dummy.position.set(px, waveY, pz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(p.size * (1 + doppler * 0.22));
      _dummy.updateMatrix();
      disk.setMatrixAt(i, _dummy.matrix);

      sampleGrad(Math.min(1, (r - 0.55) / 3.2), pal, _colOut);
      if (doppler > 0) {
        _colOut.lerp(_dopplerBlue, doppler * 0.44);
        _colOut.multiplyScalar(1 + doppler * 0.52);
      } else {
        _colOut.lerp(_dopplerRed, -doppler * 0.42);
        _colOut.multiplyScalar(1 + doppler * 0.45);
      }
      disk.setColorAt(i, _colOut);
    }
    disk.instanceMatrix.needsUpdate = true;
    if (disk.instanceColor) disk.instanceColor.needsUpdate = true;
    disk.computeBoundingSphere();
  }

  update(initialValues, initialPalette, 0);
  group.rotation.x = 0.24;

  return {
    group,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.12;
        jetHelixGroup.rotation.y += delta * 1.4;
      }
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 13. Partikelsysteme — Galaxienbildung (Kollaps & Balkenspirale)
// ---------------------------------------------------------------------------
export function buildGalaxyForm(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_PARTS = 2400;

  const pGeo = new THREE.SphereGeometry(0.045, 6, 6);
  const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(pGeo, pMat, MAX_PARTS);
  mesh.frustumCulled = false;
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTS * 3), 3);
  mesh.userData.wireOpacity = 0.85;
  group.add(mesh);

  const rand = seededRand(1204);
  const particles = Array.from({ length: MAX_PARTS }, () => {
    const phi = rand() * Math.PI * 2;
    const cosT = rand() * 2 - 1;
    const sinT = Math.sqrt(Math.max(0, 1 - cosT * cosT));
    const haloR = 0.4 + Math.pow(rand(), 0.7) * 3.5;
    return {
      hx: Math.cos(phi) * sinT * haloR,
      hy: cosT * haloR * 0.88,
      hz: Math.sin(phi) * sinT * haloR,
      diskR: 0.25 + Math.pow(rand(), 0.85) * 3.3,
      phi,
      size: 0.55 + rand() * 0.9,
      isTidal: rand() < 0.14,
    };
  });

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const count = Math.max(600, Math.min(MAX_PARTS, Math.round(v.count ?? 1500)));
    const collapse = Math.max(0, Math.min(1, v.collapse ?? 0.65));
    const bar = v.bar ?? 0.55;
    mesh.count = count;

    for (let i = 0; i < count; i++) {
      const p = particles[i];
      const omega = 0.8 + 1.8 / (0.6 + p.diskR);
      const ang = p.phi + tPhase * omega * (0.25 + collapse * 0.85) + (p.isTidal ? p.diskR * 0.65 : 0);
      const barStretch = p.diskR < 1.65 ? 1 + bar * 0.55 * Math.cos(ang * 2) : 1;
      const dx = Math.cos(ang) * p.diskR * barStretch;
      const dz = Math.sin(ang) * p.diskR / Math.max(0.65, 1 + (barStretch - 1) * 0.4);
      const dy = p.hy * 0.08 * (1 + (1 - collapse) * 3.2);

      const x = THREE.MathUtils.lerp(p.hx, dx, collapse);
      const y = THREE.MathUtils.lerp(p.hy, dy, collapse);
      const z = THREE.MathUtils.lerp(p.hz, dz, collapse);

      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(p.size);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);

      const rNorm = Math.min(1, Math.hypot(x, y, z) / 3.4);
      sampleGrad(rNorm, pal, _colOut);
      mesh.setColorAt(i, _colOut);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);
  group.rotation.x = 0.28;

  return {
    group,
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.9);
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
// 14. Numerische DGL — Echtzeit-N-Körper-Simulation (Velocity-Verlet)
// ---------------------------------------------------------------------------
export function buildNBody(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_BODIES = 10;
  const TRAIL_LEN = 75;

  const bodyGeo = new THREE.SphereGeometry(0.18, 16, 14);
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.35,
  });
  const bodiesMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_BODIES);
  bodiesMesh.frustumCulled = false;
  bodiesMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_BODIES * 3), 3);
  bodiesMesh.userData.wireOpacity = 0.92;
  group.add(bodiesMesh);

  const trails: THREE.Line[] = [];
  const trailBufs: Float32Array[] = [];
  for (let i = 0; i < MAX_BODIES; i++) {
    const buf = new Float32Array(TRAIL_LEN * 3);
    trailBufs.push(buf);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
    const mat = new THREE.LineBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity: 0.65,
    });
    const line = new THREE.Line(geo, mat);
    line.frustumCulled = false;
    trails.push(line);
    group.add(line);
  }

  interface BodyState {
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    ax: number;
    ay: number;
    az: number;
    mass: number;
  }

  let state: BodyState[] = [];
  let lastCount = -1;

  function resetBodies(count: number, pal: PaletteConfig): void {
    lastCount = count;
    const rand = seededRand(7403 + count * 17);
    state = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2;
      const r = i === 0 ? 0.2 : 1.55 + (i % 3) * 0.52;
      const mass = i === 0 ? 2.4 : 0.75 + rand() * 0.6;
      const speed = i === 0 ? 0.12 : Math.sqrt(2.2 / r) * 0.78;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r;
      const y = (rand() - 0.5) * 0.9;
      state.push({
        x,
        y,
        z,
        vx: -Math.sin(ang) * speed,
        vy: (rand() - 0.5) * 0.35,
        vz: Math.cos(ang) * speed,
        ax: 0,
        ay: 0,
        az: 0,
        mass,
      });

      const buf = trailBufs[i];
      for (let t = 0; t < TRAIL_LEN; t++) {
        buf[t * 3] = x;
        buf[t * 3 + 1] = y;
        buf[t * 3 + 2] = z;
      }
      trails[i].visible = true;
      sampleGrad(i / Math.max(1, count - 1), pal, _colOut);
      (trails[i].material as THREE.LineBasicMaterial).color.copy(_colOut);
    }
    for (let i = count; i < MAX_BODIES; i++) {
      trails[i].visible = false;
    }
    bodiesMesh.count = count;
  }

  function stepSimulation(dt: number, G: number, eps2: number): void {
    const n = state.length;
    const computeAcc = () => {
      for (let i = 0; i < n; i++) {
        state[i].ax = -state[i].x * 0.08;
        state[i].ay = -state[i].y * 0.08;
        state[i].az = -state[i].z * 0.08;
      }
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const dx = state[j].x - state[i].x;
          const dy = state[j].y - state[i].y;
          const dz = state[j].z - state[i].z;
          const d2 = dx * dx + dy * dy + dz * dz + eps2;
          const inv = G / (d2 * Math.sqrt(d2));
          state[i].ax += dx * inv * state[j].mass;
          state[i].ay += dy * inv * state[j].mass;
          state[i].az += dz * inv * state[j].mass;
          state[j].ax -= dx * inv * state[i].mass;
          state[j].ay -= dy * inv * state[i].mass;
          state[j].az -= dz * inv * state[i].mass;
        }
      }
    };

    computeAcc();
    for (let i = 0; i < n; i++) {
      const b = state[i];
      b.vx += 0.5 * b.ax * dt;
      b.vy += 0.5 * b.ay * dt;
      b.vz += 0.5 * b.az * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
    }
    computeAcc();
    for (let i = 0; i < n; i++) {
      const b = state[i];
      b.vx += 0.5 * b.ax * dt;
      b.vy += 0.5 * b.ay * dt;
      b.vz += 0.5 * b.az * dt;
    }
  }

  function syncVisuals(pal: PaletteConfig, shiftTrail: boolean): void {
    const n = state.length;
    bodiesMesh.count = n;
    for (let i = 0; i < n; i++) {
      const b = state[i];
      _dummy.position.set(b.x, b.y, b.z);
      _dummy.scale.setScalar(Math.pow(b.mass, 0.35));
      _dummy.updateMatrix();
      bodiesMesh.setMatrixAt(i, _dummy.matrix);
      sampleGrad(i / Math.max(1, n - 1), pal, _colOut);
      bodiesMesh.setColorAt(i, _colOut);

      if (shiftTrail) {
        const buf = trailBufs[i];
        buf.copyWithin(3, 0, (TRAIL_LEN - 1) * 3);
        buf[0] = b.x;
        buf[1] = b.y;
        buf[2] = b.z;
        trails[i].geometry.attributes.position.needsUpdate = true;
      }
      (trails[i].material as THREE.LineBasicMaterial).color.copy(_colOut);
    }
    bodiesMesh.instanceMatrix.needsUpdate = true;
    if (bodiesMesh.instanceColor) bodiesMesh.instanceColor.needsUpdate = true;
  }

  resetBodies(
    Math.max(3, Math.min(MAX_BODIES, Math.round(initialValues.bodies ?? 6) || 6)),
    initialPalette
  );
  for (let w = 0; w < 24; w++) {
    stepSimulation(0.02, initialValues.gravity ?? 1.15, (initialValues.softening ?? 0.45) ** 2);
    syncVisuals(initialPalette, true);
  }

  return {
    group,
    updateGeometry(v, p) {
      const n = Math.max(3, Math.min(MAX_BODIES, Math.round(v.bodies ?? 6)));
      if (n !== lastCount) {
        resetBodies(n, p);
      }
      syncVisuals(p, false);
    },
    updatePalette(p) {
      syncVisuals(p, false);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (!playing) return;
      const spd = v.speed ?? 0.95;
      const G = v.gravity ?? 1.15;
      const eps = v.softening ?? 0.45;
      const subSteps = 3;
      const dt = Math.min(0.03, delta * spd) / subSteps;
      for (let s = 0; s < subSteps; s++) {
        stepSimulation(dt, G, eps * eps);
      }
      // Numerisch entgleist (NaN/Unendlich)? Neu starten statt einzufrieren.
      if (state.some((b) => !Number.isFinite(b.x + b.y + b.z + b.vx + b.vy + b.vz))) {
        resetBodies(lastCount, p);
      }
      syncVisuals(p, true);
      group.rotation.y += delta * 0.1;
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 15. Vektorfelder — Gravitation & Magnetisches Dipolfeld
// ---------------------------------------------------------------------------
export function buildVectorField(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const fieldGroup = new THREE.Group();
  group.add(fieldGroup);

  const coreGeo = new THREE.SphereGeometry(0.45, 22, 18);
  const coreMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.mid,
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.45,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.userData.wireOpacity = 0.9;
  fieldGroup.add(core);

  const linesGroup = new THREE.Group();
  fieldGroup.add(linesGroup);

  const MAX_ARROWS = 260;
  const arrowGeo = new THREE.ConeGeometry(0.065, 0.24, 6);
  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.4,
  });
  const arrows = new THREE.InstancedMesh(arrowGeo, arrowMat, MAX_ARROWS);
  arrows.frustumCulled = false;
  arrows.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_ARROWS * 3), 3);
  arrows.userData.wireOpacity = 0.88;
  fieldGroup.add(arrows);

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const dipole = v.dipole ?? 1.15;
    const density = Math.max(6, Math.min(18, Math.round(v.density ?? 12)));
    const tilt = ((v.tilt ?? 20) * Math.PI) / 180;

    fieldGroup.rotation.z = tilt;
    coreMat.color.set(pal.core);
    coreMat.emissive.set(pal.mid);

    while (linesGroup.children.length > 0) {
      const c = linesGroup.children[0] as THREE.Mesh;
      linesGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    // Dipole field line equation: r(theta) = R_eq * sin^2(theta)
    const rShells = [2.2 * dipole, 3.25 * dipole];
    let arrowIdx = 0;

    for (let sIdx = 0; sIdx < rShells.length; sIdx++) {
      const rEq = Math.min(3.9, Math.max(1.4, rShells[sIdx]));
      for (let i = 0; i < density; i++) {
        const phi = (i / density) * Math.PI * 2;
        const pts: THREE.Vector3[] = [];
        const steps = 40;
        for (let k = 0; k <= steps; k++) {
          const theta = 0.16 + (k / steps) * (Math.PI - 0.32);
          const sinT = Math.sin(theta);
          const r = Math.max(0.45, rEq * sinT * sinT);
          pts.push(
            new THREE.Vector3(
              r * sinT * Math.cos(phi),
              r * Math.cos(theta),
              r * sinT * Math.sin(phi)
            )
          );
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 40, 0.018, 6, false);
        applyTubeColors(geo, pal, 6, 40);
        const tube = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }));
        tube.userData.wireOpacity = 0.85;
        linesGroup.add(tube);

        // Place vector cones along field line
        for (const tSample of [0.22, 0.5, 0.78]) {
          if (arrowIdx >= MAX_ARROWS) break;
          curve.getPointAt(tSample, _vecA);
          curve.getTangentAt(tSample, _vecB).normalize();
          _dummy.position.copy(_vecA);
          _dummy.quaternion.setFromUnitVectors(_up, _vecB);
          _dummy.scale.setScalar(sIdx === 0 ? 0.95 : 0.78);
          _dummy.updateMatrix();
          arrows.setMatrixAt(arrowIdx, _dummy.matrix);
          sampleGrad(sIdx === 0 ? 0.25 : 0.75, pal, _colOut);
          arrows.setColorAt(arrowIdx, _colOut);
          arrowIdx++;
        }
      }
    }
    arrows.count = arrowIdx;
    arrows.instanceMatrix.needsUpdate = true;
    if (arrows.instanceColor) arrows.instanceColor.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        group.rotation.y += delta * 0.24 * (v.speed ?? 0.8);
      }
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 16. Geodäten — Lichtbahnen in gekrümmter Raumzeit (Flammsches Paraboloid)
// ---------------------------------------------------------------------------
export function buildGeodesics(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R_SEG = 38;
  const A_SEG = 64;

  // Schwarzschild event horizon sphere
  const bhGeo = new THREE.SphereGeometry(0.42, 22, 18);
  const bhMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    emissive: initialPalette.outer,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.8,
  });
  const blackHole = new THREE.Mesh(bhGeo, bhMat);
  blackHole.userData.wireOpacity = 0.85;
  group.add(blackHole);

  const photonGeo = new THREE.TorusGeometry(0.75, 0.024, 8, 72);
  photonGeo.rotateX(Math.PI / 2);
  const photonMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const photonRing = new THREE.Mesh(photonGeo, photonMat);
  group.add(photonRing);

  // Flamm's paraboloid embedding grid
  const wellGeo = new THREE.BufferGeometry();
  const wellVerts = new Float32Array((R_SEG + 1) * (A_SEG + 1) * 3);
  const wellCols = new Float32Array((R_SEG + 1) * (A_SEG + 1) * 3);
  const idx: number[] = [];
  for (let i = 0; i < R_SEG; i++) {
    for (let j = 0; j < A_SEG; j++) {
      const a = i * (A_SEG + 1) + j;
      idx.push(a, a + (A_SEG + 1), a + 1, a + 1, a + (A_SEG + 1), a + (A_SEG + 1) + 1);
    }
  }
  wellGeo.setIndex(idx);
  wellGeo.setAttribute('position', new THREE.BufferAttribute(wellVerts, 3));
  wellGeo.setAttribute('color', new THREE.BufferAttribute(wellCols, 3));
  const wellMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.4,
    metalness: 0.45,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.56,
  });
  const wellMesh = new THREE.Mesh(wellGeo, wellMat);
  wellMesh.userData.wireOpacity = 0.85;
  group.add(wellMesh);

  const wellWireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.28,
  });
  group.add(new THREE.Mesh(wellGeo, wellWireMat));

  const raysGroup = new THREE.Group();
  group.add(raysGroup);

  const photonDotsGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const photonDotsMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const photonDots = new THREE.InstancedMesh(photonDotsGeo, photonDotsMat, 24);
  photonDots.frustumCulled = false;
  group.add(photonDots);

  let rayCurves: THREE.CatmullRomCurve3[] = [];
  let phase = 0;

  function flammY(r: number, rs: number): number {
    const safeR = Math.max(rs, r);
    const zTop = 2 * Math.sqrt(rs * (4.1 - rs));
    return 2 * Math.sqrt(rs * (safeR - rs)) - zTop + 0.35;
  }

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const rs = Math.max(0.32, Math.min(1.45, v.mass ?? 0.85));
    const rays = Math.max(6, Math.min(20, Math.round(v.rays ?? 12)));
    const impact = v.impact ?? 1.25;

    bhMat.emissive.set(pal.outer);
    photonMat.color.set(pal.core);
    wellWireMat.color.set(pal.wire);
    photonDotsMat.color.set(pal.core);

    blackHole.scale.setScalar(rs * 1.15);
    blackHole.position.y = flammY(rs, rs);
    photonRing.scale.setScalar(rs * 1.5);
    photonRing.position.y = flammY(rs * 1.5, rs) + 0.04;

    const pos = wellGeo.attributes.position as THREE.BufferAttribute;
    const col = wellGeo.attributes.color as THREE.BufferAttribute;
    let ptr = 0;
    for (let ri = 0; ri <= R_SEG; ri++) {
      const u = ri / R_SEG;
      const r = rs + u * (4.1 - rs);
      const y = flammY(r, rs);
      sampleGrad(u, pal, _colOut);
      for (let ai = 0; ai <= A_SEG; ai++) {
        const phi = (ai / A_SEG) * Math.PI * 2;
        pos.array[ptr] = Math.cos(phi) * r;
        pos.array[ptr + 1] = y;
        pos.array[ptr + 2] = Math.sin(phi) * r;
        col.array[ptr] = _colOut.r;
        col.array[ptr + 1] = _colOut.g;
        col.array[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    wellGeo.computeVertexNormals();

    while (raysGroup.children.length > 0) {
      const c = raysGroup.children[0] as THREE.Mesh;
      raysGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    rayCurves = [];
    for (let rIdx = 0; rIdx < rays; rIdx++) {
      const sideSign = rIdx % 2 === 0 ? 1 : -1;
      const lane = Math.floor(rIdx / 2);
      const b = sideSign * (0.45 * impact + lane * 0.34);
      let px = -4.0;
      let pz = b;
      let vx = 1.0;
      let vz = 0.0;
      const pts: THREE.Vector3[] = [];
      for (let s = 0; s < 95; s++) {
        const rad = Math.hypot(px, pz);
        if (rad < rs * 0.96 || rad > 4.4) break;
        const y = flammY(rad, rs) + 0.07;
        pts.push(new THREE.Vector3(px, y, pz));
        // Relativistic 1/r^3 light-bending acceleration
        const bend = (2.2 * rs) / Math.pow(Math.max(0.45, rad), 3.1);
        vx -= px * bend * 0.095;
        vz -= pz * bend * 0.095;
        const vLen = Math.hypot(vx, vz) || 1;
        vx /= vLen;
        vz /= vLen;
        px += vx * 0.095;
        pz += vz * 0.095;
      }
      if (pts.length >= 4) {
        const curve = new THREE.CatmullRomCurve3(pts);
        rayCurves.push(curve);
        const tubeGeo = new THREE.TubeGeometry(curve, 52, 0.022, 6, false);
        applyTubeColors(tubeGeo, pal, 6, 52);
        const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
        mesh.userData.wireOpacity = 0.88;
        raysGroup.add(mesh);
      }
    }
  }

  function updatePhotons(tPhase: number): void {
    photonDots.count = rayCurves.length;
    for (let i = 0; i < rayCurves.length; i++) {
      const u = (tPhase * 0.42 + i * 0.09) % 1;
      rayCurves[i].getPointAt(u, _dummy.position);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      photonDots.setMatrixAt(i, _dummy.matrix);
    }
    photonDots.instanceMatrix.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  updatePhotons(0);

  return {
    group,
    updateGeometry(v, p) {
      rebuild(v, p);
      updatePhotons(phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.85);
        group.rotation.y += delta * 0.14;
      }
      updatePhotons(phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 17. Kugelflächenfunktionen — Kosmische Hintergrundstrahlung (CMB Y_l^m)
// ---------------------------------------------------------------------------
export function buildCmb(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const sphereGeo = new THREE.SphereGeometry(1.95, 96, 64);
  const posAttr = sphereGeo.attributes.position as THREE.BufferAttribute;
  const baseDirs = new Float32Array(posAttr.array.length);
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const len = Math.hypot(x, y, z) || 1;
    baseDirs[i * 3] = x / len;
    baseDirs[i * 3 + 1] = y / len;
    baseDirs[i * 3 + 2] = z / len;
  }
  sphereGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(posAttr.array.length), 3));

  const sphereMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.32,
    metalness: 0.28,
  });
  const sphere = new THREE.Mesh(sphereGeo, sphereMat);
  sphere.userData.wireOpacity = 0.88;
  group.add(sphere);

  const wireGeo = new THREE.TorusGeometry(2.45, 0.014, 8, 96);
  wireGeo.rotateX(Math.PI / 2);
  const wireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.35,
  });
  const eqRing = new THREE.Mesh(wireGeo, wireMat);
  group.add(eqRing);

  const meridianRing = new THREE.Mesh(wireGeo, wireMat);
  meridianRing.rotation.z = Math.PI / 2;
  group.add(meridianRing);

  let phase = 0;

  function deform(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const l = Math.max(1, Math.min(9, Math.round(v.degreeL ?? 5)));
    const m = Math.max(0, Math.min(l, Math.round(v.orderM ?? 3)));
    const relief = v.relief ?? 0.28;
    wireMat.color.set(pal.wire);

    const colAttr = sphereGeo.attributes.color as THREE.BufferAttribute;
    const count = posAttr.count;
    // Normalize amplitude visually across multipoles
    const gain = 1.65 + l * 0.14;

    for (let i = 0; i < count; i++) {
      const dx = baseDirs[i * 3];
      const dy = baseDirs[i * 3 + 1];
      const dz = baseDirs[i * 3 + 2];
      const theta = Math.acos(Math.max(-1, Math.min(1, dy)));
      const phi = Math.atan2(dz, dx) + tPhase * 0.22;

      const ylm = realSphericalHarmonic(l, m, theta, phi);
      // Secondary acoustic mode for rich CMB-like interference texture
      const ySecondary =
        0.38 * realSphericalHarmonic(Math.max(1, l - 2), Math.min(Math.max(1, l - 2), m + 1), theta, phi * 1.3 - 0.8);
      const val = Math.max(-1, Math.min(1, (ylm + ySecondary) * gain));
      const r = 1.95 * (1 + val * relief);

      posAttr.setXYZ(i, dx * r, dy * r, dz * r);
      // Hot spot = core, cold spot = outer
      sampleGrad(0.5 - val * 0.5, pal, _colOut);
      colAttr.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    sphereGeo.computeVertexNormals();
  }

  deform(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(v, p) {
      deform(v, p, phase);
    },
    updatePalette(p, v) {
      deform(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) {
        phase += delta * (v.speed ?? 0.7);
        group.rotation.y += delta * 0.2;
      }
      deform(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}
