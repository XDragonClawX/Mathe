import { trackLandmarks } from './lessonAnchors';
import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import type { ActivePatternObject } from './patternBuilders';
import { disposeObjectTree } from './builderShared';

const _dummy = new THREE.Object3D();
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
  return new THREE.Mesh(
    new THREE.SphereGeometry(radius, 18, 14),
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
}

// ---------------------------------------------------------------------------
// 1. Analemma, Achsenpräzession & Milanković-Zyklen
// ---------------------------------------------------------------------------
export function buildAnalemma(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const earthPivot = new THREE.Group();
  group.add(earthPivot);

  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 24, 20),
    new THREE.MeshStandardMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.outer,
      emissiveIntensity: 0.35,
      roughness: 0.36,
    })
  );
  earth.userData.wireOpacity = 0.85;
  const earthAtmo = createHaloSprite(initialPalette.mid, 0.51, 0.16);
  const earthEqRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.75, 0.012, 6, 48),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.45 })
  );
  earthEqRing.rotation.x = Math.PI / 2;
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -1.6, 0),
    new THREE.Vector3(0, 2.75, 0),
  ]);
  const axisLine = new THREE.Line(
    axisGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.9 })
  );
  const axisTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.06, 0.16, 10),
    new THREE.MeshBasicMaterial({ color: initialPalette.core })
  );
  axisTip.position.set(0, 2.75, 0);
  earthPivot.add(earth, earthAtmo, earthEqRing, axisLine, axisTip);

  // Celestial sphere + ecliptic & celestial equator reference rings
  const celSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 24, 16),
    new THREE.MeshBasicMaterial({
      color: initialPalette.wire,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
    })
  );
  const eclipticRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.014, 6, 96),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.35 })
  );
  eclipticRing.rotation.x = Math.PI / 2;
  group.add(celSphere, eclipticRing);

  // Precession cone & top precession track ring
  const coneGeo = new THREE.ConeGeometry(1.15, 2.5, 32, 1, true);
  coneGeo.translate(0, -1.25, 0);
  coneGeo.rotateX(Math.PI);
  const precessCone = new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    })
  );
  const precessTrack = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.014, 6, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.65 })
  );
  precessTrack.rotation.x = Math.PI / 2;
  precessTrack.position.y = 2.5;
  group.add(precessCone, precessTrack);

  // Glowing 3D TubeGeometry for the figure-8 analemma curve + solstice/equinox markers
  const analemmaGroup = new THREE.Group();
  group.add(analemmaGroup);

  const sunMarker = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 14),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    })
  );
  const sunHalo = createHaloSprite(initialPalette.core, 0.28, 0.35);
  group.add(sunMarker, sunHalo);

  // Sightline ray from Earth center to Sun position on celestial dome
  const sightGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0, 2.85),
  ]);
  const sightLine = new THREE.Line(
    sightGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.55 })
  );
  group.add(sightLine);

  let phase = 0;

  function analemmaPoint(
    t: number,
    tiltRad: number,
    ecc: number,
    out: THREE.Vector3
  ): THREE.Vector3 {
    const lambda = t * Math.PI * 2;
    const dec = Math.asin(Math.sin(tiltRad) * Math.sin(lambda));
    const eot =
      -2.0 * ecc * Math.sin(lambda - 0.25) +
      Math.tan(tiltRad * 0.5) ** 2 * Math.sin(2 * lambda) * 1.45;
    const R = 2.85;
    const ra = eot * 0.55;
    out.set(
      R * Math.cos(dec) * Math.sin(ra),
      R * Math.sin(dec),
      R * Math.cos(dec) * Math.cos(ra)
    );
    return out;
  }

  function rebuild(v: Record<string, number>, pal: PaletteConfig): void {
    const tiltRad = ((v.axialTilt ?? 23) * Math.PI) / 180;
    const ecc = v.eccentricity ?? 0.16;

    (earth.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (earth.material as THREE.MeshStandardMaterial).emissive.set(pal.outer);
    (earthAtmo.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (earthEqRing.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (celSphere.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (eclipticRing.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (precessCone.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (precessTrack.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (axisLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (axisTip.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (sunMarker.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (sunMarker.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (sunHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (sightLine.material as THREE.LineBasicMaterial).color.set(pal.core);

    while (analemmaGroup.children.length > 0) {
      const c = analemmaGroup.children[0] as THREE.Mesh;
      analemmaGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const N = 160;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      const p = new THREE.Vector3();
      analemmaPoint(t, tiltRad, ecc, p);
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tubeGeo = new THREE.TubeGeometry(curve, N, 0.032, 8, true);
    applyTubeColors(tubeGeo, pal, 8, N);
    const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ vertexColors: true }));
    mesh.userData.wireOpacity = 0.92;
    analemmaGroup.add(mesh);

    // Solstice & equinox beacons (t = 0, 0.25, 0.5, 0.75)
    for (const st of [0, 0.25, 0.5, 0.75]) {
      const mp = new THREE.Vector3();
      analemmaPoint(st, tiltRad, ecc, mp);
      const marker = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.085, 0),
        new THREE.MeshBasicMaterial({ color: st === 0.25 || st === 0.75 ? pal.core : pal.mid })
      );
      marker.position.copy(mp);
      analemmaGroup.add(marker);
    }

    const coneScale = Math.tan(tiltRad) / Math.tan((23 * Math.PI) / 180);
    precessCone.scale.set(coneScale, 1, coneScale);
    precessTrack.scale.set(coneScale, coneScale, 1);
  }

  function animate(v: Record<string, number>, tPhase: number): void {
    const tiltRad = ((v.axialTilt ?? 23) * Math.PI) / 180;
    const ecc = v.eccentricity ?? 0.16;
    const precess = v.precess ?? 0.65;

    const pAngle = tPhase * precess * 0.85;
    earthPivot.rotation.set(tiltRad * Math.cos(pAngle), 0, tiltRad * Math.sin(pAngle));
    earth.rotation.y = tPhase * 1.4;

    const sunT = (tPhase * 0.16) % 1;
    analemmaPoint(sunT, tiltRad, ecc, sunMarker.position);
    sunHalo.position.copy(sunMarker.position);

    const sp = sightGeo.attributes.position as THREE.BufferAttribute;
    sp.setXYZ(1, sunMarker.position.x, sunMarker.position.y, sunMarker.position.z);
    sp.needsUpdate = true;
  }

  rebuild(initialValues, initialPalette);
  animate(initialValues, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, sunMarker, axisTip),
    updateGeometry(v, p) {
      rebuild(v, p);
      animate(v, phase);
    },
    updatePalette(p, v) {
      rebuild(v, p);
      animate(v, phase);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.85);
      animate(v, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 2. Galaxienkollision & Gezeitenarme
// ---------------------------------------------------------------------------
export function buildGalaxyMerge(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STARS = 2400;

  const starGeo = new THREE.SphereGeometry(0.042, 6, 5);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const starsMesh = new THREE.InstancedMesh(starGeo, starMat, MAX_STARS);
  starsMesh.frustumCulled = false;
  starsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 3), 3);
  starsMesh.userData.wireOpacity = 0.9;
  group.add(starsMesh);

  const coreA = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 20, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );
  const coreB = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 20, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.mid,
      emissiveIntensity: 1.3,
      roughness: 0.2,
    })
  );
  const haloA = createHaloSprite(initialPalette.core, 0.52, 0.34);
  const haloB = createHaloSprite(initialPalette.mid, 0.44, 0.3);
  const diskRingA = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.3 })
  );
  diskRingA.rotation.x = Math.PI / 2;
  const diskRingB = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.28 })
  );
  diskRingB.rotation.x = Math.PI / 2;
  group.add(coreA, coreB, haloA, haloB, diskRingA, diskRingB);

  // Parabolic encounter trajectory guide + tidal bridge line
  const trajA = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.01, 6, 72, Math.PI),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.26 })
  );
  trajA.rotation.x = Math.PI / 2;
  const trajB = new THREE.Mesh(
    new THREE.TorusGeometry(1.8, 0.01, 6, 72, Math.PI),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.26 })
  );
  trajB.rotation.x = Math.PI / 2;
  trajB.rotation.z = Math.PI;
  group.add(trajA, trajB);

  const rand = seededRand(4038);
  const starSeeds = Array.from({ length: MAX_STARS }, (_, i) => ({
    gal: i % 2,
    r: 0.22 + Math.pow(rand(), 0.72) * 1.9,
    angle: rand() * Math.PI * 2,
    zOff: (rand() - 0.5) * 0.24,
    isTail: rand() > 0.58,
    knot: rand() > 0.88,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const count = Math.min(MAX_STARS, Math.round(v.stars ?? 1600));
    const sepBase = v.separation ?? 0.52;
    const tidal = v.tidalTail ?? 0.9;

    (coreA.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (coreA.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (coreB.material as THREE.MeshStandardMaterial).color.set(pal.mid);
    (coreB.material as THREE.MeshStandardMaterial).emissive.set(pal.mid);
    (haloA.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (haloB.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (diskRingA.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (diskRingB.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (trajA.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (trajB.material as THREE.MeshBasicMaterial).color.set(pal.wire);

    const osc = 0.5 + 0.5 * Math.cos(tPhase * 0.45);
    const sep = (0.25 + sepBase * 2.2) * (0.35 + 0.65 * osc);
    const orbitAng = tPhase * 0.55;

    const ax = Math.cos(orbitAng) * sep * 0.9;
    const az = Math.sin(orbitAng) * sep * 0.7;
    const ay = Math.sin(orbitAng * 0.7) * 0.35;
    coreA.position.set(ax, ay, az);
    coreB.position.set(-ax * 0.95, -ay * 0.95, -az * 0.95);
    haloA.position.copy(coreA.position);
    haloB.position.copy(coreB.position);
    diskRingA.position.copy(coreA.position);
    diskRingB.position.copy(coreB.position);
    diskRingA.rotation.set(Math.PI / 2 + 0.25, 0, orbitAng * 0.4);
    diskRingB.rotation.set(Math.PI / 2 - 0.32, 0, -orbitAng * 0.4);

    const closeFactor = Math.max(0.15, 1.35 - sep * 0.42) * tidal;

    starsMesh.count = count;
    for (let i = 0; i < count; i++) {
      const s = starSeeds[i];
      const cx = s.gal === 0 ? coreA.position.x : coreB.position.x;
      const cy = s.gal === 0 ? coreA.position.y : coreB.position.y;
      const cz = s.gal === 0 ? coreA.position.z : coreB.position.z;

      const spinRate = 1.6 / (0.35 + s.r);
      const a = s.angle + tPhase * spinRate + (s.gal === 1 ? 0.8 : 0);

      let px = cx + Math.cos(a) * s.r;
      let pz = cz + Math.sin(a) * s.r;
      let py = cy + s.zOff * (s.gal === 0 ? 1 : -1) + Math.sin(a) * s.r * (s.gal === 0 ? 0.28 : -0.35);

      if (s.isTail) {
        const sign = s.gal === 0 ? 1 : -1;
        const tailLen = s.r * closeFactor * 1.45;
        const tailCurve = orbitAng + sign * (0.6 + s.r * 0.65);
        px += Math.cos(tailCurve) * tailLen;
        pz += Math.sin(tailCurve) * tailLen;
        py += Math.sin(s.r * 2.1) * closeFactor * 0.35 * sign;
      }

      _dummy.position.set(px, py, pz);
      const sc = s.knot ? 1.65 : s.isTail ? 0.85 : 1.15 - s.r * 0.22;
      _dummy.scale.setScalar(Math.max(0.45, sc));
      _dummy.updateMatrix();
      starsMesh.setMatrixAt(i, _dummy.matrix);

      sampleGrad(Math.min(1, s.r / 2.2), pal, _colOut);
      starsMesh.setColorAt(i, _colOut);
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, coreA, null, coreB),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.85);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 3. Dunkle-Materie-Halo & Galaktische Rotationskurve (NFW)
// ---------------------------------------------------------------------------
export function buildDarkMatter(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const haloShell = new THREE.Mesh(
    new THREE.SphereGeometry(3.2, 24, 18),
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
    })
  );
  haloShell.userData.wireOpacity = 0.25;
  group.add(haloShell);

  // Inner luminous galactic bulge & orthogonal halo scale rings
  const coreBulge = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 18, 14),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.25,
      roughness: 0.2,
    })
  );
  const coreHalo = createHaloSprite(initialPalette.core, 0.58, 0.3);
  const scaleRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.015, 6, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.45 })
  );
  scaleRing.rotation.x = Math.PI / 2;
  group.add(coreBulge, coreHalo, scaleRing);

  const HALO_COUNT = 800;
  const haloGeo = new THREE.SphereGeometry(0.04, 6, 5);
  const haloPts = new THREE.InstancedMesh(
    haloGeo,
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 }),
    HALO_COUNT
  );
  haloPts.frustumCulled = false;
  haloPts.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HALO_COUNT * 3), 3);
  group.add(haloPts);

  const DISK_COUNT = 600;
  const diskMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.036, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    DISK_COUNT
  );
  diskMesh.frustumCulled = false;
  diskMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(DISK_COUNT * 3), 3);
  group.add(diskMesh);

  // 3D rotation curve graph frame + vertical radial drop ticks
  const CURVE_N = 90;
  const nfwCurvePts = new Float32Array(CURVE_N * 3);
  const kepCurvePts = new Float32Array(CURVE_N * 3);
  const nfwGeo = new THREE.BufferGeometry();
  nfwGeo.setAttribute('position', new THREE.BufferAttribute(nfwCurvePts, 3));
  const kepGeo = new THREE.BufferGeometry();
  kepGeo.setAttribute('position', new THREE.BufferAttribute(kepCurvePts, 3));

  const nfwLine = new THREE.Line(
    nfwGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.98 })
  );
  const kepLine = new THREE.Line(
    kepGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.62 })
  );
  const graphAxes = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0.15, 2.35, 0),
      new THREE.Vector3(0.15, 0.45, 0),
      new THREE.Vector3(3.35, 0.45, 0),
    ]),
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.48 })
  );
  group.add(nfwLine, kepLine, graphAxes);

  // Radial drop-ticks linking the disk plane to the rotation curve
  const dropPos = new Float32Array(6 * 6);
  const dropGeo = new THREE.BufferGeometry();
  dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
  const dropTicks = new THREE.LineSegments(
    dropGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.35 })
  );
  group.add(dropTicks);

  const rand = seededRand(8871);
  const haloData = Array.from({ length: HALO_COUNT }, () => {
    const r = 0.35 + Math.pow(rand(), 1.15) * 2.9;
    const th = Math.acos(2 * rand() - 1);
    const ph = rand() * Math.PI * 2;
    return { r, th, ph, speed: (rand() - 0.5) * 0.45 };
  });
  const diskData = Array.from({ length: DISK_COUNT }, () => ({
    r: 0.25 + Math.pow(rand(), 0.75) * 2.4,
    ang: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 0.14,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const haloMass = v.haloMass ?? 1.1;
    const rs = v.scaleR ?? 1.25;

    (haloShell.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (coreBulge.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (coreBulge.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (coreHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (scaleRing.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (nfwLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (kepLine.material as THREE.LineBasicMaterial).color.set(pal.wire);
    (graphAxes.material as THREE.LineBasicMaterial).color.set(pal.wire);
    (dropTicks.material as THREE.LineBasicMaterial).color.set(pal.mid);

    haloShell.scale.setScalar(0.85 + rs * 0.25);
    scaleRing.scale.setScalar(rs / 1.25);

    const dp = dropGeo.attributes.position as THREE.BufferAttribute;
    let dIdx = 0;

    for (let i = 0; i < CURVE_N; i++) {
      const r = 0.18 + (i / (CURVE_N - 1)) * 3.1;
      const vBaryon = Math.sqrt(r / Math.pow(r * r + 0.35, 1.5)) * 1.45;
      const x = r / rs;
      const mNFW = Math.log(1 + x) - x / (1 + x);
      const vHalo = Math.sqrt((haloMass * 2.2 * Math.max(0, mNFW)) / r);
      const vTotal = Math.sqrt(vBaryon * vBaryon + vHalo * vHalo);

      nfwCurvePts[i * 3] = r;
      nfwCurvePts[i * 3 + 1] = 0.5 + vTotal * 0.95;
      nfwCurvePts[i * 3 + 2] = 0;

      kepCurvePts[i * 3] = r;
      kepCurvePts[i * 3 + 1] = 0.5 + vBaryon * 0.95;
      kepCurvePts[i * 3 + 2] = 0;

      if (i % 16 === 8 && dIdx < 6) {
        dp.setXYZ(dIdx * 2, r, 0, 0);
        dp.setXYZ(dIdx * 2 + 1, r, 0.5 + vTotal * 0.95, 0);
        dIdx++;
      }
    }
    nfwGeo.attributes.position.needsUpdate = true;
    kepGeo.attributes.position.needsUpdate = true;
    dp.needsUpdate = true;

    for (let i = 0; i < HALO_COUNT; i++) {
      const h = haloData[i];
      const rad = h.r * (0.75 + rs * 0.24);
      const ph = h.ph + tPhase * h.speed;
      _dummy.position.set(
        rad * Math.sin(h.th) * Math.cos(ph),
        rad * Math.cos(h.th),
        rad * Math.sin(h.th) * Math.sin(ph)
      );
      _dummy.scale.setScalar(0.65 + haloMass * 0.45);
      _dummy.updateMatrix();
      haloPts.setMatrixAt(i, _dummy.matrix);
      sampleGrad(0.45 + 0.55 * (h.r / 3.2), pal, _colOut);
      haloPts.setColorAt(i, _colOut);
    }
    haloPts.instanceMatrix.needsUpdate = true;
    if (haloPts.instanceColor) haloPts.instanceColor.needsUpdate = true;

    for (let i = 0; i < DISK_COUNT; i++) {
      const d = diskData[i];
      const x = d.r / rs;
      const mNFW = Math.log(1 + x) - x / (1 + x);
      const vCirc = Math.sqrt(1.2 / (d.r + 0.35) + (haloMass * 2.1 * Math.max(0, mNFW)) / d.r);
      const ang = d.ang + tPhase * (vCirc / d.r) * 0.85;
      _dummy.position.set(Math.cos(ang) * d.r, d.y, Math.sin(ang) * d.r);
      _dummy.scale.setScalar(1.0);
      _dummy.updateMatrix();
      diskMesh.setMatrixAt(i, _dummy.matrix);
      sampleGrad((d.r / 2.65) * 0.65, pal, _colOut);
      diskMesh.setColorAt(i, _colOut);
    }
    diskMesh.instanceMatrix.needsUpdate = true;
    if (diskMesh.instanceColor) diskMesh.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [haloPts,0], [diskMesh,0]),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.85);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 4. Plummer- & Sérsic-Dichteprofil (Kugelsternhaufen)
// ---------------------------------------------------------------------------
export function buildPlummer(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STARS = 2200;

  const starsMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 7, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_STARS
  );
  starsMesh.frustumCulled = false;
  starsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 3), 3);
  starsMesh.userData.wireOpacity = 0.9;
  group.add(starsMesh);

  const coreHalo = createHaloSprite(initialPalette.core, 0.72, 0.34);
  const coreShell = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 22, 16),
    new THREE.MeshBasicMaterial({
      color: initialPalette.wire,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
    })
  );
  const halfMassShell = new THREE.Mesh(
    new THREE.SphereGeometry(1.305, 18, 12),
    new THREE.MeshBasicMaterial({
      color: initialPalette.mid,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    })
  );
  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.0, 0.012, 6, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.4 })
  );
  eqRing.rotation.x = Math.PI / 2;
  group.add(coreHalo, coreShell, halfMassShell, eqRing);

  const rand = seededRand(513);
  const seeds = Array.from({ length: MAX_STARS }, () => ({
    u: Math.max(0.01, Math.min(0.96, rand())),
    th: Math.acos(2 * rand() - 1),
    ph: rand() * Math.PI * 2,
    incl: (rand() - 0.5) * 0.5,
    dir: rand() > 0.5 ? 1 : -1,
    giant: rand() > 0.94,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const count = Math.min(MAX_STARS, Math.round(v.stars ?? 1300));
    const a = v.coreRadius ?? 0.9;
    const sersic = v.sersic ?? 1.8;

    (coreHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (coreShell.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (halfMassShell.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (eqRing.material as THREE.MeshBasicMaterial).color.set(pal.core);

    coreHalo.scale.setScalar(a * 0.95);
    coreShell.scale.setScalar(a);
    halfMassShell.scale.setScalar(a);
    eqRing.scale.setScalar(a);

    starsMesh.count = count;
    for (let i = 0; i < count; i++) {
      const s = seeds[i];
      const plummerR = a / Math.sqrt(Math.pow(s.u, -2 / 3) - 1);
      const shapedR = Math.min(3.5, plummerR * Math.pow(s.u + 0.12, (sersic - 1.8) * 0.18));
      const omega = (1.15 / Math.pow(shapedR * shapedR + a * a, 0.75)) * s.dir;
      const ph = s.ph + tPhase * omega;
      const th = s.th + Math.sin(tPhase * 0.5 + s.ph) * s.incl * 0.25;

      _dummy.position.set(
        shapedR * Math.sin(th) * Math.cos(ph),
        shapedR * Math.cos(th),
        shapedR * Math.sin(th) * Math.sin(ph)
      );
      const baseSc = Math.max(0.45, 1.25 - shapedR * 0.22);
      _dummy.scale.setScalar(s.giant ? baseSc * 1.55 : baseSc);
      _dummy.updateMatrix();
      starsMesh.setMatrixAt(i, _dummy.matrix);

      sampleGrad(Math.min(1, shapedR / 2.8), pal, _colOut);
      starsMesh.setColorAt(i, _colOut);
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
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
      if (playing) phase += delta * (v.speed ?? 0.75);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 5. Friedmann-Gleichungen (ΛCDM, Big Crunch & Big Rip)
// ---------------------------------------------------------------------------
export function buildFriedmann(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const N = 120;

  const curvesGroup = new THREE.Group();
  group.add(curvesGroup);

  const makeSphere = (colorHex: string) => {
    const s = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.6, 2),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        wireframe: true,
        transparent: true,
        opacity: 0.55,
      })
    );
    s.userData.wireOpacity = 0.55;
    group.add(s);
    return s;
  };

  const lcdmSphere = makeSphere(initialPalette.core);
  const crunchSphere = makeSphere(initialPalette.outer);
  const ripSphere = makeSphere(initialPalette.mid);

  const grid = new THREE.GridHelper(6.6, 12, initialPalette.wire, initialPalette.wire);
  grid.position.y = -1.6;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.24;
  group.add(grid);

  // Moving cosmic time-slice vertical marker frame
  const timeBar = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -1.6, -1.45),
      new THREE.Vector3(0, -1.6, 1.45),
    ]),
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.5 })
  );
  group.add(timeBar);

  let phase = 0;

  function scaleFactor(u: number, oM: number, oL: number, mode: 'lcdm' | 'crunch' | 'rip'): number {
    if (mode === 'crunch') {
      const peak = Math.max(0.8, 2.5 - oM * 0.65);
      return Math.max(0.05, Math.sin(u * Math.PI) * peak);
    }
    if (mode === 'rip') {
      const blow = Math.max(0.25, oL + 0.8);
      return Math.min(3.5, 0.2 + 0.35 * u + 0.14 * Math.exp(u * 2.1 * blow));
    }
    const accel = Math.max(-0.3, oL);
    return Math.max(0.06, 0.9 * Math.pow(u + 0.03, 0.66) * Math.exp(accel * u * 0.72));
  }

  function rebuildCurves(v: Record<string, number>, pal: PaletteConfig): void {
    const oL = v.omegaL ?? 0.7;
    const oM = v.omegaM ?? 0.3;

    (lcdmSphere.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (crunchSphere.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (ripSphere.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (timeBar.material as THREE.LineBasicMaterial).color.set(pal.core);

    while (curvesGroup.children.length > 0) {
      const c = curvesGroup.children[0] as THREE.Mesh;
      curvesGroup.remove(c);
      c.geometry.dispose();
      (c.material as THREE.Material).dispose();
    }

    const specs: Array<{ mode: 'lcdm' | 'crunch' | 'rip'; z: number; col: string }> = [
      { mode: 'lcdm', z: 0, col: pal.core },
      { mode: 'crunch', z: -1.2, col: pal.outer },
      { mode: 'rip', z: 1.2, col: pal.mid },
    ];

    for (const sp of specs) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const x = -3.1 + u * 6.2;
        const y = -1.55 + scaleFactor(u, oM, oL, sp.mode) * 0.92;
        pts.push(new THREE.Vector3(x, y, sp.z));
      }
      const tubeGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N, 0.034, 8, false);
      const mesh = new THREE.Mesh(tubeGeo, new THREE.MeshBasicMaterial({ color: sp.col }));
      mesh.userData.wireOpacity = 0.9;
      curvesGroup.add(mesh);
    }
  }

  function animate(v: Record<string, number>, tPhase: number): void {
    const oL = v.omegaL ?? 0.7;
    const oM = v.omegaM ?? 0.3;
    const uNow = (tPhase * 0.22) % 1;
    const xNow = -3.1 + uNow * 6.2;

    const aL = scaleFactor(uNow, oM, oL, 'lcdm');
    lcdmSphere.position.set(xNow, -1.55 + aL * 0.92, 0);
    lcdmSphere.scale.setScalar(0.28 + aL * 0.26);
    lcdmSphere.rotation.y = tPhase * 0.5;

    const aC = scaleFactor(uNow, oM, oL, 'crunch');
    crunchSphere.position.set(xNow, -1.55 + aC * 0.92, -1.2);
    crunchSphere.scale.setScalar(0.2 + aC * 0.24);
    crunchSphere.rotation.y = -tPhase * 0.5;

    const aR = scaleFactor(uNow, oM, oL, 'rip');
    ripSphere.position.set(xNow, -1.55 + aR * 0.92, 1.2);
    ripSphere.scale.setScalar(0.26 + aR * 0.24);
    ripSphere.rotation.y = tPhase * 0.65;

    timeBar.position.x = xNow;
  }

  rebuildCurves(initialValues, initialPalette);
  animate(initialValues, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, lcdmSphere, crunchSphere, ripSphere),
    updateGeometry(v, p) {
      rebuildCurves(v, p);
      animate(v, phase);
    },
    updatePalette(p, v) {
      rebuildCurves(v, p);
      animate(v, phase);
    },
    updateFrame(_e, delta, v, _p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.7);
      animate(v, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 6. Raumzeitdiagramm · Lichtkegel & Ereignishorizont
// ---------------------------------------------------------------------------
export function buildSpacetime(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const futureCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 2.3, 36, 8, true),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
    })
  );
  futureCone.position.y = 1.15;
  futureCone.rotation.x = Math.PI;
  futureCone.userData.wireOpacity = 0.5;

  const futureShell = new THREE.Mesh(
    new THREE.ConeGeometry(2.28, 2.28, 36, 1, true),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  futureShell.position.y = 1.15;
  futureShell.rotation.x = Math.PI;

  const pastCone = new THREE.Mesh(
    new THREE.ConeGeometry(2.3, 2.3, 36, 8, true),
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      wireframe: true,
      transparent: true,
      opacity: 0.36,
    })
  );
  pastCone.position.y = -1.15;
  pastCone.userData.wireOpacity = 0.42;

  const pastShell = new THREE.Mesh(
    new THREE.ConeGeometry(2.28, 2.28, 36, 1, true),
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  pastShell.position.y = -1.15;

  // Rim rings on past & future cones
  const futureRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.02, 8, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.72 })
  );
  futureRim.rotation.x = Math.PI / 2;
  futureRim.position.y = 2.3;

  const pastRim = new THREE.Mesh(
    new THREE.TorusGeometry(2.3, 0.018, 8, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.outer, transparent: true, opacity: 0.55 })
  );
  pastRim.rotation.x = Math.PI / 2;
  pastRim.position.y = -2.3;

  const presentPlane = new THREE.Mesh(
    new THREE.RingGeometry(0.12, 2.85, 48, 5),
    new THREE.MeshBasicMaterial({
      color: initialPalette.wire,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
      side: THREE.DoubleSide,
    })
  );
  presentPlane.rotation.x = Math.PI / 2;

  // Orthogonal spacetime axes ct, x, z
  const axesGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-3.0, 0, 0),
    new THREE.Vector3(3.0, 0, 0),
    new THREE.Vector3(0, -2.6, 0),
    new THREE.Vector3(0, 2.6, 0),
    new THREE.Vector3(0, 0, -3.0),
    new THREE.Vector3(0, 0, 3.0),
  ]);
  const axesLines = new THREE.LineSegments(
    axesGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.36 })
  );

  const originNode = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 18, 14),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.5,
    })
  );
  const originHalo = createHaloSprite(initialPalette.core, 0.32, 0.35);

  const worldGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -2.5, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 2.5, 0),
  ]);
  const worldLine = new THREE.Line(
    worldGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.96 })
  );
  const observerBead = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid })
  );

  const pulses: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.0, 0.018, 6, 48),
      new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = Math.PI / 2;
    pulses.push(ring);
    group.add(ring);
  }

  group.add(
    futureCone,
    futureShell,
    pastCone,
    pastShell,
    futureRim,
    pastRim,
    presentPlane,
    axesLines,
    originNode,
    originHalo,
    worldLine,
    observerBead
  );

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const slope = v.tilt ?? 1.0;
    const beta = v.velocity ?? 0.42;

    (futureCone.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (futureShell.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (futureRim.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (pastCone.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (pastShell.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (pastRim.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (presentPlane.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (axesLines.material as THREE.LineBasicMaterial).color.set(pal.wire);
    (originNode.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (originNode.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (originHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (worldLine.material as THREE.LineBasicMaterial).color.set(pal.mid);
    (observerBead.material as THREE.MeshBasicMaterial).color.set(pal.mid);

    futureCone.scale.set(slope, 1, slope);
    futureShell.scale.set(slope, 1, slope);
    futureRim.scale.setScalar(slope);
    pastCone.scale.set(slope, 1, slope);
    pastShell.scale.set(slope, 1, slope);
    pastRim.scale.setScalar(slope);

    const pos = worldGeo.attributes.position as THREE.BufferAttribute;
    pos.setXYZ(0, -beta * 2.4 * slope, -2.4, 0);
    pos.setXYZ(1, 0, 0, 0);
    pos.setXYZ(2, beta * 2.4 * slope, 2.4, 0);
    pos.needsUpdate = true;

    const obsU = ((tPhase * 0.35) % 2) - 1;
    observerBead.position.set(beta * 2.4 * slope * obsU, 2.4 * obsU, 0);

    for (let i = 0; i < pulses.length; i++) {
      const u = (tPhase * 0.45 + i / pulses.length) % 1;
      const y = u * 2.25;
      const r = Math.max(0.05, y * slope);
      pulses[i].position.y = y;
      pulses[i].scale.setScalar(r);
      const mat = pulses[i].material as THREE.MeshBasicMaterial;
      mat.color.set(pal.core);
      mat.opacity = (1 - u) * 0.85;
    }
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, null, observerBead),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.75);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 7. Pulsarmodell · Rotierender Neutronenstern
// ---------------------------------------------------------------------------
export function buildPulsar(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const spinAxis = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, -2.95, 0),
      new THREE.Vector3(0, 2.95, 0),
    ]),
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.48 })
  );
  // Light-cylinder equatorial boundary ring + pulsating pulsar-wind shock shell
  const lightCyl = new THREE.Mesh(
    new THREE.TorusGeometry(2.45, 0.014, 6, 84),
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.32 })
  );
  lightCyl.rotation.x = Math.PI / 2;

  const pwnShell = new THREE.Mesh(
    new THREE.SphereGeometry(2.85, 28, 20),
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    })
  );
  pwnShell.userData.hideInWireframe = true;
  group.add(spinAxis, lightCyl, pwnShell);

  const magPivot = new THREE.Group();
  group.add(magPivot);

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(0.44, 28, 22),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    })
  );
  star.userData.wireOpacity = 0.95;
  const starHalo = createHaloSprite(initialPalette.core, 0.68, 0.34);
  magPivot.add(star, starHalo);

  // Inner bright core beam + wider outer synchrotron halo cones
  const beamMatOuter = new THREE.MeshBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const beamMatInner = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const northGeo = new THREE.ConeGeometry(1.0, 3.45, 24, 1, true);
  northGeo.translate(0, -1.725, 0);
  northGeo.rotateX(Math.PI);
  const northBeam = new THREE.Mesh(northGeo, beamMatOuter);
  const northInner = new THREE.Mesh(northGeo, beamMatInner);
  northInner.scale.set(0.5, 1, 0.5);

  const southGeo = new THREE.ConeGeometry(1.0, 3.45, 24, 1, true);
  southGeo.translate(0, -1.725, 0);
  const southBeam = new THREE.Mesh(southGeo, beamMatOuter);
  const southInner = new THREE.Mesh(southGeo, beamMatInner);
  southInner.scale.set(0.5, 1, 0.5);

  // Synchrotron beam shock rings pulsing outward along both polar cones
  const SYNC_RINGS = 6;
  const syncRingGeo = new THREE.TorusGeometry(0.45, 0.014, 8, 28);
  syncRingGeo.rotateX(Math.PI / 2);
  const syncRingMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const syncRings = new THREE.InstancedMesh(syncRingGeo, syncRingMat, SYNC_RINGS);
  syncRings.frustumCulled = false;

  // Helical synchrotron radiation ribbons inside both cones
  const synchHelices: THREE.Line[] = [];
  const synchHelixMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.56,
  });
  for (let pole = -1; pole <= 1; pole += 2) {
    for (let s = 0; s < 2; s++) {
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 40; k++) {
        const u = k / 40;
        const y = pole * (0.44 + u * 2.95);
        const r = 0.08 + u * 0.44;
        const ang = u * Math.PI * 6 + s * Math.PI;
        pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
      }
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), synchHelixMat);
      synchHelices.push(line);
      magPivot.add(line);
    }
  }

  // Magnetic pole caps
  const capGeo = new THREE.TorusGeometry(0.18, 0.025, 8, 24);
  capGeo.rotateX(Math.PI / 2);
  const capN = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
  capN.position.y = 0.41;
  const capS = new THREE.Mesh(capGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
  capS.position.y = -0.41;

  magPivot.add(northBeam, northInner, southBeam, southInner, syncRings, capN, capS);

  // Magnetic dipole loops + curved open Goldreich-Julian field lines beyond light cylinder
  const loops: THREE.Line[] = [];
  for (let i = 0; i < 12; i++) {
    const phi = (i / 12) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 44; j++) {
      const theta = 0.12 + (j / 44) * (Math.PI - 0.24);
      const r = 2.05 * Math.sin(theta) * Math.sin(theta);
      pts.push(
        new THREE.Vector3(
          r * Math.sin(theta) * Math.cos(phi),
          r * Math.cos(theta),
          r * Math.sin(theta) * Math.sin(phi)
        )
      );
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.78 })
    );
    loops.push(line);
    magPivot.add(line);
  }

  // Spiral relativistic pulsar wind particles streaming radially
  const WIND_N = 220;
  const wind = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.032, 5, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    WIND_N
  );
  wind.frustumCulled = false;
  wind.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(WIND_N * 3), 3);
  group.add(wind);
  const rand = seededRand(531);
  const windSeeds = Array.from({ length: WIND_N }, () => ({
    u: rand(),
    phi: rand() * Math.PI * 2,
    y: (rand() - 0.5) * 0.45,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const tiltRad = ((v.tilt ?? 34) * Math.PI) / 180;
    const beamWidth = v.beamWidth ?? 0.34;
    const spin = v.spin ?? 1.35;

    (spinAxis.material as THREE.LineBasicMaterial).color.set(pal.wire);
    (lightCyl.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (pwnShell.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (star.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (star.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (starHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    beamMatOuter.color.set(pal.mid);
    beamMatInner.color.set(pal.core);
    syncRingMat.color.set(pal.core);
    synchHelixMat.color.set(pal.core);
    (capN.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (capS.material as THREE.MeshBasicMaterial).color.set(pal.core);
    loops.forEach((l) => (l.material as THREE.LineBasicMaterial).color.set(pal.mid));

    const beamScale = beamWidth * 2.5;
    northBeam.scale.set(beamScale, 1, beamScale);
    southBeam.scale.set(beamScale, 1, beamScale);
    northInner.scale.set(beamScale * 0.48, 1, beamScale * 0.48);
    southInner.scale.set(beamScale * 0.48, 1, beamScale * 0.48);
    synchHelices.forEach((h) => h.scale.set(beamScale * 0.72, 1, beamScale * 0.72));

    // Pulsating synchrotron shock rings shooting out of both poles
    for (let i = 0; i < SYNC_RINGS; i++) {
      const pole = i % 2 === 0 ? 1 : -1;
      const u = ((Math.floor(i / 2) / 3) + tPhase * spin * 0.65) % 1;
      const y = pole * (0.5 + u * 2.85);
      const rScale = (0.28 + u * 1.65) * beamScale * 0.78;
      _dummy.position.set(0, y, 0);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(rScale);
      _dummy.updateMatrix();
      syncRings.setMatrixAt(i, _dummy.matrix);
    }
    syncRings.instanceMatrix.needsUpdate = true;
    syncRings.computeBoundingSphere();

    // Pulsating PWN outer shock shell synchronized to beam rotation
    const pulseWave = 0.96 + 0.06 * Math.sin(tPhase * spin * 4.8);
    pwnShell.scale.setScalar(pulseWave);

    magPivot.rotation.set(0, tPhase * spin * 2.4, tiltRad);

    for (let i = 0; i < WIND_N; i++) {
      const w = windSeeds[i];
      const prog = (w.u + tPhase * spin * 0.32) % 1;
      const r = 0.65 + prog * 2.75;
      const ang = w.phi - prog * 2.6 + tPhase * spin * 0.6;
      _dummy.position.set(Math.cos(ang) * r, w.y * (1 - prog * 0.4), Math.sin(ang) * r);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.setScalar(1.0 - prog * 0.55);
      _dummy.updateMatrix();
      wind.setMatrixAt(i, _dummy.matrix);
      sampleGrad(prog, pal, _colOut);
      wind.setColorAt(i, _colOut);
    }
    wind.instanceMatrix.needsUpdate = true;
    if (wind.instanceColor) wind.instanceColor.needsUpdate = true;
    wind.computeBoundingSphere();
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
      if (playing) phase += delta;
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 8. Sedov-Taylor-Modell · Supernova-Stoßwelle
// ---------------------------------------------------------------------------
export function buildSupernova(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_FIL = 1200;

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 16),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.7,
    })
  );
  const coreHalo = createHaloSprite(initialPalette.core, 0.42, 0.46);
  group.add(core, coreHalo);

  // Outer forward Sedov shockwave + contact discontinuity + reverse-shock shell + SN1987A rings
  const shockShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.0, 3),
    new THREE.MeshBasicMaterial({
      color: initialPalette.outer,
      wireframe: true,
      transparent: true,
      opacity: 0.34,
    })
  );
  shockShell.userData.wireOpacity = 0.44;

  const contactShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.82, 3),
    new THREE.MeshPhysicalMaterial({
      color: initialPalette.mid,
      emissive: initialPalette.mid,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.14,
      roughness: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  contactShell.userData.hideInWireframe = true;

  const reverseShell = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.55, 2),
    new THREE.MeshBasicMaterial({
      color: initialPalette.mid,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    })
  );

  // Bipolar synchrotron radiation cones + pulsar-wind torus
  const synchMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const synchConeGeo = new THREE.ConeGeometry(0.58, 2.75, 20, 1, true);
  synchConeGeo.translate(0, -1.375, 0);
  const synchNorth = new THREE.Mesh(synchConeGeo, synchMat);
  synchNorth.rotation.x = Math.PI;
  const synchSouth = new THREE.Mesh(synchConeGeo, synchMat);
  const synchGroup = new THREE.Group();
  synchGroup.add(synchNorth, synchSouth);
  synchGroup.rotation.z = 0.45;
  group.add(synchGroup);

  const eqRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.02, 8, 72),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.52 })
  );
  eqRing.rotation.x = Math.PI / 2.6;
  const outerRingN = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.012, 8, 56),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.36 })
  );
  outerRingN.position.y = 0.48;
  outerRingN.rotation.x = Math.PI / 2.6;
  const outerRingS = new THREE.Mesh(
    new THREE.TorusGeometry(0.68, 0.012, 8, 56),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.36 })
  );
  outerRingS.position.y = -0.48;
  outerRingS.rotation.x = Math.PI / 2.6;
  group.add(shockShell, contactShell, reverseShell, eqRing, outerRingN, outerRingS);

  const ejecta = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.042, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_FIL
  );
  ejecta.frustumCulled = false;
  ejecta.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_FIL * 3), 3);
  group.add(ejecta);

  // Radial Rayleigh-Taylor filament shock streaks + Crab-like magnetic web
  const STREAK_N = 120;
  const streakPos = new Float32Array(STREAK_N * 6);
  const streakGeo = new THREE.BufferGeometry();
  streakGeo.setAttribute('position', new THREE.BufferAttribute(streakPos, 3));
  const streaks = new THREE.LineSegments(
    streakGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.38 })
  );
  streaks.frustumCulled = false;
  group.add(streaks);

  const rand = seededRand(1572);
  const filSeeds = Array.from({ length: MAX_FIL }, () => {
    const th = Math.acos(2 * rand() - 1);
    const ph = rand() * Math.PI * 2;
    return {
      dx: Math.sin(th) * Math.cos(ph),
      dy: Math.cos(th),
      dz: Math.sin(th) * Math.sin(ph),
      rFrac: 0.45 + rand() * 0.55,
      clump: 0.78 + 0.34 * Math.sin(th * 6) * Math.cos(ph * 5),
    };
  });

  let phase = 0.35;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const energy = v.energy ?? 1.15;
    const count = Math.min(MAX_FIL, Math.round(v.filaments ?? 550));

    (core.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (core.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (coreHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (shockShell.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (contactShell.material as THREE.MeshPhysicalMaterial).color.set(pal.mid);
    (contactShell.material as THREE.MeshPhysicalMaterial).emissive.set(pal.mid);
    (reverseShell.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    synchMat.color.set(pal.core);
    (eqRing.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (outerRingN.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (outerRingS.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (streaks.material as THREE.LineBasicMaterial).color.set(pal.mid);

    const tCycle = 0.08 + ((tPhase * 0.25) % 1) * 2.4;
    const R = Math.min(3.35, 1.9 * Math.pow(energy, 0.2) * Math.pow(tCycle, 0.4));
    const pulse = 1 + 0.045 * Math.sin(tPhase * 6.5);

    shockShell.scale.setScalar(R * pulse);
    shockShell.rotation.y = tPhase * 0.2;
    contactShell.scale.setScalar(R * (0.98 + 0.04 * Math.cos(tPhase * 5.2)));
    contactShell.rotation.y = -tPhase * 0.14;
    reverseShell.scale.setScalar(R);
    reverseShell.rotation.y = -tPhase * 0.25;
    eqRing.scale.setScalar(Math.max(0.4, R * 0.72));
    outerRingN.scale.setScalar(Math.max(0.35, R * 0.65));
    outerRingS.scale.setScalar(Math.max(0.35, R * 0.65));
    synchGroup.scale.setScalar(0.55 + R * 0.32);
    synchGroup.rotation.y = tPhase * 0.65;
    synchMat.opacity = 0.18 + 0.12 * Math.sin(tPhase * 4.5);

    const sp = streakGeo.attributes.position as THREE.BufferAttribute;
    ejecta.count = count;
    for (let i = 0; i < count; i++) {
      const f = filSeeds[i];
      const rad = R * f.rFrac * f.clump;
      _dummy.position.set(f.dx * rad, f.dy * rad, f.dz * rad);
      _dummy.scale.setScalar(0.65 + (1 - f.rFrac) * 0.85);
      _dummy.updateMatrix();
      ejecta.setMatrixAt(i, _dummy.matrix);
      sampleGrad(f.rFrac, pal, _colOut);
      ejecta.setColorAt(i, _colOut);

      if (i < STREAK_N) {
        const innerR = rad * 0.48;
        sp.setXYZ(i * 2, f.dx * innerR, f.dy * innerR, f.dz * innerR);
        sp.setXYZ(i * 2 + 1, f.dx * rad, f.dy * rad, f.dz * rad);
      }
    }
    sp.needsUpdate = true;
    ejecta.instanceMatrix.needsUpdate = true;
    if (ejecta.instanceColor) ejecta.instanceColor.needsUpdate = true;
    ejecta.computeBoundingSphere();
  }

  update(initialValues, initialPalette, phase);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [ejecta,0], [ejecta,1]),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.85);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 9. Plancksches Strahlungsgesetz & Wiensche Verschiebung
// ---------------------------------------------------------------------------
export function buildPlanck(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const NX = 76;
  const NZ = 26;

  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(NX * NZ * 3);
  const colors = new Float32Array(NX * NZ * 3);
  const indices: number[] = [];

  for (let iz = 0; iz < NZ - 1; iz++) {
    for (let ix = 0; ix < NX - 1; ix++) {
      const a = iz * NX + ix;
      const b = a + 1;
      const c = a + NX;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.15,
      side: THREE.DoubleSide,
    })
  );
  mesh.userData.wireOpacity = 0.78;
  group.add(mesh);

  // Subtle isotherm wireframe overlay + spectral grid floor
  const wireMesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, wireframe: true, transparent: true, opacity: 0.14 })
  );
  const grid = new THREE.GridHelper(6.4, 14, initialPalette.wire, initialPalette.wire);
  grid.position.y = -1.28;
  (grid.material as THREE.Material).transparent = true;
  (grid.material as THREE.Material).opacity = 0.2;
  group.add(wireMesh, grid);

  // Visible-spectrum rainbow band along bottom front (380-750nm region)
  const visBand = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 4.6),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.14, side: THREE.DoubleSide })
  );
  visBand.rotation.x = Math.PI / 2;
  visBand.position.set(-2.05, -1.24, 0);
  group.add(visBand);

  const wienPts = new Float32Array(NZ * 3);
  const wienGeo = new THREE.BufferGeometry();
  wienGeo.setAttribute('position', new THREE.BufferAttribute(wienPts, 3));
  const wienLine = new THREE.Line(
    wienGeo,
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.98 })
  );
  const wienBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, emissive: initialPalette.core, emissiveIntensity: 1.4 })
  );
  group.add(wienLine, wienBeacon);

  let phase = 0;

  function planckVal(lamMicron: number, tempK: number): number {
    const x = 14388 / (lamMicron * tempK);
    if (x > 40) return 0;
    return (1 / (Math.pow(lamMicron, 5) * (Math.exp(x) - 1))) * 0.00018;
  }

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const tMax = v.tempMax ?? 7500;
    const contrast = v.contrast ?? 0.95;
    (wienLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (wireMesh.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (visBand.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (wienBeacon.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (wienBeacon.material as THREE.MeshStandardMaterial).emissive.set(pal.core);

    const tMin = 2800;
    const peakRef = Math.max(0.01, planckVal(2898 / tMax, tMax));

    for (let iz = 0; iz < NZ; iz++) {
      const tz = iz / (NZ - 1);
      const T = tMin + tz * (tMax - tMin);
      const z = -2.3 + tz * 4.6;

      let maxY = -10;
      let maxX = 0;

      for (let ix = 0; ix < NX; ix++) {
        const tx = ix / (NX - 1);
        const lam = 0.18 + tx * 2.4;
        const x = -3.0 + tx * 6.0;
        const val = planckVal(lam, T) / peakRef;
        const pulse = 1 + 0.06 * Math.sin(tPhase * 2.0 + tz * 4.0);
        const y = -1.25 + Math.pow(val, 0.55) * 2.6 * contrast * pulse;

        const idx = iz * NX + ix;
        positions[idx * 3] = x;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = z;

        if (y > maxY) {
          maxY = y;
          maxX = x;
        }

        sampleGrad(1 - tx, pal, _colOut);
        colors[idx * 3] = _colOut.r;
        colors[idx * 3 + 1] = _colOut.g;
        colors[idx * 3 + 2] = _colOut.b;
      }

      wienPts[iz * 3] = maxX;
      wienPts[iz * 3 + 1] = maxY + 0.06;
      wienPts[iz * 3 + 2] = z;
    }

    const bIdx = Math.min(NZ - 1, Math.floor(((tPhase * 0.28) % 1) * (NZ - 1)));
    wienBeacon.position.set(wienPts[bIdx * 3], wienPts[bIdx * 3 + 1], wienPts[bIdx * 3 + 2]);

    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();
    wienGeo.attributes.position.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, wienBeacon),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.5);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 10. Hertzsprung-Russell-Diagramm & Entwicklungspfade (3D)
// ---------------------------------------------------------------------------
export function buildHrd(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STARS = 1800;

  const starsMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    MAX_STARS
  );
  starsMesh.frustumCulled = false;
  starsMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 3), 3);
  starsMesh.userData.wireOpacity = 0.85;
  group.add(starsMesh);

  const box = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(5.6, 4.4, 2.8)),
    new THREE.LineBasicMaterial({ color: initialPalette.wire, transparent: true, opacity: 0.28 })
  );
  const floorGrid = new THREE.GridHelper(5.6, 7, initialPalette.wire, initialPalette.wire);
  floorGrid.position.y = -2.2;
  (floorGrid.material as THREE.Material).transparent = true;
  (floorGrid.material as THREE.Material).opacity = 0.2;
  group.add(box, floorGrid);

  const trackPts = [
    new THREE.Vector3(-0.2, -0.1, 0),
    new THREE.Vector3(0.7, 0.25, 0.2),
    new THREE.Vector3(1.5, 0.85, 0.5),
    new THREE.Vector3(1.85, 1.35, 0.75),
    new THREE.Vector3(-0.6, 1.0, 0.1),
    new THREE.Vector3(-1.55, -1.25, -0.65),
  ];
  const trackCurve = new THREE.CatmullRomCurve3(trackPts);
  const trackLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(trackCurve.getPoints(90)),
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.92 })
  );
  const trackStar = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 12),
    new THREE.MeshStandardMaterial({ color: initialPalette.core, emissive: initialPalette.core, emissiveIntensity: 1.4 })
  );
  const trackHalo = createHaloSprite(initialPalette.core, 0.24, 0.35);
  group.add(trackLine, trackStar, trackHalo);

  const rand = seededRand(1911);
  const starSeeds = Array.from({ length: MAX_STARS }, () => ({
    u: rand(),
    spread: (rand() - 0.5) * 0.35,
    kind: rand(),
    phaseOff: rand() * Math.PI * 2,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const count = Math.min(MAX_STARS, Math.round(v.stars ?? 1100));
    const ageSpread = v.ageSpread ?? 0.5;

    (box.material as THREE.LineBasicMaterial).color.set(pal.wire);
    (trackLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (trackStar.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (trackStar.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (trackHalo.material as THREE.MeshBasicMaterial).color.set(pal.core);

    const trackT = (tPhase * 0.18) % 1;
    trackCurve.getPointAt(trackT, trackStar.position);
    trackHalo.position.copy(trackStar.position);

    starsMesh.count = count;
    const msCutoff = 1 - ageSpread * 0.35;

    for (let i = 0; i < count; i++) {
      const s = starSeeds[i];
      let x = 0;
      let y = 0;
      let z = 0;
      let radScale = 1.0;
      let tempT = 0.5;

      if (s.kind < msCutoff * 0.78) {
        x = -2.3 + s.u * 4.5 + s.spread * 0.45;
        y = 1.85 - s.u * 3.55 + s.spread * 0.38;
        z = (1 - s.u) * 0.8 - 0.3 + s.spread * 0.45;
        radScale = 1.25 - s.u * 0.6;
        tempT = s.u;
      } else if (s.kind < 0.92) {
        x = 1.0 + s.u * 1.45 + s.spread * 0.35;
        y = 0.3 + s.u * 1.6 + s.spread * 0.3;
        z = 0.45 + s.u * 0.65 + s.spread * 0.2;
        radScale = 1.55 + s.u * 1.1;
        tempT = 0.78 + s.u * 0.22;
      } else {
        x = -2.1 + s.u * 1.25 + s.spread * 0.3;
        y = -1.6 + s.u * 0.65 + s.spread * 0.25;
        z = -0.85 + s.spread * 0.2;
        radScale = 0.52;
        tempT = 0.08 + s.u * 0.15;
      }

      const breathe = 1 + 0.08 * Math.sin(tPhase * 1.6 + s.phaseOff);
      _dummy.position.set(x, y, z);
      _dummy.scale.setScalar(radScale * breathe);
      _dummy.updateMatrix();
      starsMesh.setMatrixAt(i, _dummy.matrix);

      sampleGrad(tempT, pal, _colOut);
      starsMesh.setColorAt(i, _colOut);
    }
    starsMesh.instanceMatrix.needsUpdate = true;
    if (starsMesh.instanceColor) starsMesh.instanceColor.needsUpdate = true;
    group.rotation.y = Math.sin(tPhase * 0.22) * 0.28;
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
      if (playing) phase += delta * (v.speed ?? 0.55);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 11. Magnetohydrodynamik · Alfvén-Wellen & Magnetosphäre
// ---------------------------------------------------------------------------
export function buildAlfven(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_TUBES = 14;
  const SEG_N = 90;

  const coreBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 18),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.0,
      roughness: 0.28,
    })
  );
  coreBody.userData.wireOpacity = 0.85;
  const coreAtmo = createHaloSprite(initialPalette.core, 0.56, 0.22);

  // Polar aurora oval rings & equatorial plasma sheet
  const auroraN = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 6, 36),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.85 })
  );
  auroraN.rotation.x = Math.PI / 2;
  auroraN.position.y = 0.39;
  const auroraS = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 6, 36),
    new THREE.MeshBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.85 })
  );
  auroraS.rotation.x = Math.PI / 2;
  auroraS.position.y = -0.39;

  const eqSheet = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 2.85, 64),
    new THREE.MeshBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.1, side: THREE.DoubleSide })
  );
  eqSheet.rotation.x = Math.PI / 2;
  group.add(coreBody, coreAtmo, auroraN, auroraS, eqSheet);

  const lines: THREE.Line[] = [];
  const linePos: Float32Array[] = [];
  for (let i = 0; i < MAX_TUBES; i++) {
    const buf = new Float32Array(SEG_N * 3);
    linePos.push(buf);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.9 })
    );
    line.frustumCulled = false;
    lines.push(line);
    group.add(line);
  }

  const crests = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.065, 8, 6),
    new THREE.MeshBasicMaterial({ color: initialPalette.core }),
    MAX_TUBES * 2
  );
  crests.frustumCulled = false;
  group.add(crests);

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const amp = v.amplitude ?? 0.38;
    const tension = v.tension ?? 1.3;
    const tubes = Math.min(MAX_TUBES, Math.round(v.fluxTubes ?? 8));

    (coreBody.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (coreBody.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (coreAtmo.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (auroraN.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (auroraS.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (eqSheet.material as THREE.MeshBasicMaterial).color.set(pal.mid);
    (crests.material as THREE.MeshBasicMaterial).color.set(pal.core);

    const vA = tension * 2.1;
    let cIdx = 0;

    for (let i = 0; i < MAX_TUBES; i++) {
      const line = lines[i];
      line.visible = i < tubes;
      if (!line.visible) continue;

      const phi = (i / tubes) * Math.PI * 2;
      const shellR = 2.6 + (i % 2) * 0.55;
      sampleGrad((i % 2) * 0.45, pal, _colOut);
      (line.material as THREE.LineBasicMaterial).color.copy(_colOut);

      const buf = linePos[i];
      for (let j = 0; j < SEG_N; j++) {
        const s = j / (SEG_N - 1);
        const theta = 0.16 + s * (Math.PI - 0.32);
        const rBase = shellR * Math.sin(theta) * Math.sin(theta);

        const env = Math.sin(theta);
        const wave = amp * env * Math.sin(s * 12.0 - tPhase * vA + phi * 0.5);
        const phiPerturbed = phi + wave * 0.65;
        const rPerturbed = rBase + wave * 0.35;

        buf[j * 3] = rPerturbed * Math.sin(theta) * Math.cos(phiPerturbed);
        buf[j * 3 + 1] = rPerturbed * Math.cos(theta);
        buf[j * 3 + 2] = rPerturbed * Math.sin(theta) * Math.sin(phiPerturbed);
      }
      line.geometry.attributes.position.needsUpdate = true;

      for (let k = 0; k < 2; k++) {
        const sTrack = (tPhase * vA * 0.08 + k * 0.5 + i * 0.07) % 1;
        const idx = Math.min(SEG_N - 1, Math.floor(sTrack * (SEG_N - 1)));
        _dummy.position.set(buf[idx * 3], buf[idx * 3 + 1], buf[idx * 3 + 2]);
        _dummy.scale.setScalar(1.0);
        _dummy.updateMatrix();
        crests.setMatrixAt(cIdx++, _dummy.matrix);
      }
    }
    crests.count = cIdx;
    crests.instanceMatrix.needsUpdate = true;
  }

  update(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, [crests,0]),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 1.0);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 12. Kelvin-Helmholtz- & Rayleigh-Taylor-Instabilität
// ---------------------------------------------------------------------------
export function buildKelvinHelmholtz(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const NX = 140;
  const NZ = 22;

  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(NX * NZ * 3);
  const cols = new Float32Array(NX * NZ * 3);
  const indices: number[] = [];
  for (let iz = 0; iz < NZ - 1; iz++) {
    for (let ix = 0; ix < NX - 1; ix++) {
      const a = iz * NX + ix;
      const b = a + 1;
      const c = a + NX;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

  const sheet = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.2,
      side: THREE.DoubleSide,
    })
  );
  sheet.userData.wireOpacity = 0.78;
  const wireSheet = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ color: initialPalette.wire, wireframe: true, transparent: true, opacity: 0.16 })
  );
  group.add(sheet, wireSheet);

  // Upper & lower bounding shear-flow planes + counter-flow arrows
  const upperLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.4, 1.35, 0),
      new THREE.Vector3(3.4, 1.35, 0),
    ]),
    new THREE.LineBasicMaterial({ color: initialPalette.core, transparent: true, opacity: 0.48 })
  );
  const lowerLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(3.4, -1.35, 0),
      new THREE.Vector3(-3.4, -1.35, 0),
    ]),
    new THREE.LineBasicMaterial({ color: initialPalette.outer, transparent: true, opacity: 0.48 })
  );
  const arrowGeo = new THREE.ConeGeometry(0.08, 0.24, 10);
  const upperArrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: initialPalette.core }));
  upperArrow.rotation.z = -Math.PI / 2;
  upperArrow.position.set(3.4, 1.35, 0);
  const lowerArrow = new THREE.Mesh(arrowGeo, new THREE.MeshBasicMaterial({ color: initialPalette.outer }));
  lowerArrow.rotation.z = Math.PI / 2;
  lowerArrow.position.set(-3.4, -1.35, 0);
  group.add(upperLine, lowerLine, upperArrow, lowerArrow);

  const STREAM_COUNT = 320;
  const tracers = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.045, 7, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    STREAM_COUNT
  );
  tracers.frustumCulled = false;
  tracers.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(STREAM_COUNT * 3), 3);
  group.add(tracers);

  const rand = seededRand(772);
  const tracerSeeds = Array.from({ length: STREAM_COUNT }, (_, i) => ({
    u: rand(),
    z: (rand() - 0.5) * 2.3,
    layer: i % 2 === 0 ? 1 : -1,
  }));

  let phase = 0;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const shear = v.shear ?? 1.25;
    const waves = Math.round(v.waves ?? 4);
    const curl = v.curl ?? 0.55;

    (wireSheet.material as THREE.MeshBasicMaterial).color.set(pal.wire);
    (upperLine.material as THREE.LineBasicMaterial).color.set(pal.core);
    (upperArrow.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (lowerLine.material as THREE.LineBasicMaterial).color.set(pal.outer);
    (lowerArrow.material as THREE.MeshBasicMaterial).color.set(pal.outer);

    for (let iz = 0; iz < NZ; iz++) {
      const z = -1.2 + (iz / (NZ - 1)) * 2.4;
      for (let ix = 0; ix < NX; ix++) {
        const u = ix / (NX - 1);
        const baseX = -3.4 + u * 6.8;
        const k = waves * Math.PI * 2;
        const theta = u * k - tPhase * shear * 1.4 + z * 0.45;
        const rollX = Math.sin(theta) * curl * 0.45;
        const rollY = Math.sin(theta - curl * Math.cos(theta) * 1.25) * (0.42 + curl * 0.65);

        const idx = iz * NX + ix;
        pos[idx * 3] = baseX + rollX;
        pos[idx * 3 + 1] = rollY;
        pos[idx * 3 + 2] = z;

        const gradT = 0.5 + 0.5 * Math.sin(theta);
        sampleGrad(gradT, pal, _colOut);
        cols[idx * 3] = _colOut.r;
        cols[idx * 3 + 1] = _colOut.g;
        cols[idx * 3 + 2] = _colOut.b;
      }
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.color.needsUpdate = true;
    geo.computeVertexNormals();

    for (let i = 0; i < STREAM_COUNT; i++) {
      const tr = tracerSeeds[i];
      const u = ((tr.u + tPhase * shear * 0.08 * tr.layer) % 1 + 1) % 1;
      const baseX = -3.4 + u * 6.8;
      const k = waves * Math.PI * 2;
      const theta = u * k - tPhase * shear * 1.4 + tr.z * 0.45;
      const yOff = tr.layer * 0.72 + Math.sin(theta) * curl * 0.55;
      _dummy.position.set(baseX, yOff, tr.z);
      _dummy.scale.setScalar(1.0);
      _dummy.updateMatrix();
      tracers.setMatrixAt(i, _dummy.matrix);
      sampleGrad(tr.layer > 0 ? 0.12 : 0.88, pal, _colOut);
      tracers.setColorAt(i, _colOut);
    }
    tracers.instanceMatrix.needsUpdate = true;
    if (tracers.instanceColor) tracers.instanceColor.needsUpdate = true;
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
      if (playing) phase += delta * (v.speed ?? 0.9);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}

// ---------------------------------------------------------------------------
// 13. Koronaler Massenauswurf & Magnetische Rekonnexion (CME)
// ---------------------------------------------------------------------------
export function buildCme(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const sun = new THREE.Mesh(
    new THREE.SphereGeometry(0.95, 28, 22),
    new THREE.MeshStandardMaterial({
      color: initialPalette.core,
      emissive: initialPalette.core,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    })
  );
  sun.position.set(-1.6, 0, 0);
  sun.userData.wireOpacity = 0.88;
  const sunCorona = createHaloSprite(initialPalette.core, 1.28, 0.26);
  sunCorona.position.copy(sun.position);
  group.add(sun, sunCorona);

  // Active bipolar sunspot pair at eruption base
  const spotGeo = new THREE.SphereGeometry(0.08, 10, 8);
  const spotN = new THREE.Mesh(spotGeo, new THREE.MeshBasicMaterial({ color: initialPalette.outer }));
  spotN.position.set(-0.7, 0.24, 0.14);
  const spotS = new THREE.Mesh(spotGeo, new THREE.MeshBasicMaterial({ color: initialPalette.outer }));
  spotS.position.set(-0.7, -0.24, -0.14);
  group.add(spotN, spotS);

  // Leading fast-mode MHD bow shock front ahead of the CME
  const shockArc = new THREE.Mesh(
    new THREE.SphereGeometry(1.15, 24, 16, -Math.PI * 0.42, Math.PI * 0.84, 0.35, Math.PI - 0.7),
    new THREE.MeshBasicMaterial({
      color: initialPalette.core,
      wireframe: true,
      transparent: true,
      opacity: 0.28,
    })
  );
  group.add(shockArc);

  const ROPE_COUNT = 9;
  const SEG_N = 64;
  const ropes: THREE.Line[] = [];
  const ropePos: Float32Array[] = [];
  for (let i = 0; i < ROPE_COUNT; i++) {
    const buf = new Float32Array(SEG_N * 3);
    ropePos.push(buf);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(buf, 3));
    const line = new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: initialPalette.mid, transparent: true, opacity: 0.94 })
    );
    line.frustumCulled = false;
    ropes.push(line);
    group.add(line);
  }

  const PLASMA_N = 520;
  const plasma = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.046, 6, 5),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    PLASMA_N
  );
  plasma.frustumCulled = false;
  plasma.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(PLASMA_N * 3), 3);
  group.add(plasma);

  const rand = seededRand(2024);
  const plasmaSeeds = Array.from({ length: PLASMA_N }, () => ({
    u: rand(),
    spreadY: (rand() - 0.5) * 1.4,
    spreadZ: (rand() - 0.5) * 1.4,
    ang: rand() * Math.PI * 2,
  }));

  let phase = 0.2;

  function update(v: Record<string, number>, pal: PaletteConfig, tPhase: number): void {
    const twist = v.twist ?? 1.35;
    const eruption = v.eruption ?? 0.95;

    (sun.material as THREE.MeshStandardMaterial).color.set(pal.core);
    (sun.material as THREE.MeshStandardMaterial).emissive.set(pal.core);
    (sunCorona.material as THREE.MeshBasicMaterial).color.set(pal.core);
    (spotN.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (spotS.material as THREE.MeshBasicMaterial).color.set(pal.outer);
    (shockArc.material as THREE.MeshBasicMaterial).color.set(pal.core);

    const cycle = (tPhase * 0.28) % 1;
    const reach = 1.1 + eruption * 2.5 * Math.sin(cycle * Math.PI * 0.85);
    shockArc.position.set(-0.7 + reach * 0.72, 0, 0);
    shockArc.scale.setScalar(0.55 + reach * 0.42);

    for (let i = 0; i < ROPE_COUNT; i++) {
      const f = (i / (ROPE_COUNT - 1)) * 2 - 1;
      sampleGrad(Math.abs(f) * 0.8, pal, _colOut);
      (ropes[i].material as THREE.LineBasicMaterial).color.copy(_colOut);

      const buf = ropePos[i];
      for (let j = 0; j < SEG_N; j++) {
        const s = j / (SEG_N - 1);
        const archX = -0.8 + Math.sin(s * Math.PI) * reach;
        const archY = (s - 0.5) * 1.15 + Math.cos(s * Math.PI * 4 * twist + i) * 0.14 * twist;
        const archZ = f * 0.45 + Math.sin(s * Math.PI * 4 * twist + i) * 0.18 * twist;
        buf[j * 3] = archX;
        buf[j * 3 + 1] = archY;
        buf[j * 3 + 2] = archZ;
      }
      ropes[i].geometry.attributes.position.needsUpdate = true;
    }

    for (let i = 0; i < PLASMA_N; i++) {
      const p = plasmaSeeds[i];
      const prog = (cycle + p.u * 0.35) % 1;
      const dist = prog * (1.5 + eruption * 2.9);
      const coneScale = 0.25 + prog * 1.15;
      _dummy.position.set(
        -0.65 + dist,
        p.spreadY * coneScale + Math.sin(prog * 5 + p.ang) * 0.12,
        p.spreadZ * coneScale + Math.cos(prog * 5 + p.ang) * 0.12
      );
      _dummy.scale.setScalar(Math.max(0.35, (1 - prog * 0.5) * 1.1));
      _dummy.updateMatrix();
      plasma.setMatrixAt(i, _dummy.matrix);
      sampleGrad(prog, pal, _colOut);
      plasma.setColorAt(i, _colOut);
    }
    plasma.instanceMatrix.needsUpdate = true;
    if (plasma.instanceColor) plasma.instanceColor.needsUpdate = true;
  }

  update(initialValues, initialPalette, phase);

  return {
    group,
    getLessonAnchors: trackLandmarks(group, spotN, shockArc),
    updateGeometry(v, p) {
      update(v, p, phase);
    },
    updatePalette(p, v) {
      update(v, p, phase);
    },
    updateFrame(_e, delta, v, p, playing) {
      if (playing) phase += delta * (v.speed ?? 0.95);
      update(v, p, phase);
    },
    dispose() {
      disposeTree(group);
    },
  };
}
