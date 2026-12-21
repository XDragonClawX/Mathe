import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  _colA,
  _colB,
  _colOut,
  _dummy,
  _up,
  _vecA,
  disposeObjectTree,
  sampleGradient,
} from './builderShared';
import { LabelPool } from './labelSprites';
import {
  SpiralMode,
  spiralFamilies,
  stepSeedsAt,
} from '../patterns/phyllotaxis';

export interface StepExplainState {
  /** Nummer des Samens, der gerade gesetzt wird (ab 1) */
  seed: number;
  count: number;
  done: boolean;
}

export function buildFibonacci(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_COUNT = 900;
  const MAX_PETALS = 55;

  // Sculpted seed teardrop via LatheGeometry
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.082, -0.09),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.088, 0.115),
    new THREE.Vector2(0.028, 0.215),
    new THREE.Vector2(0.001, 0.25),
  ];
  const seedGeo = new THREE.LatheGeometry(profile, 16);
  const seedMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.59,
    metalness: 0.04,
    clearcoat: 0.12,
  });

  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, MAX_COUNT);
  seeds.frustumCulled = false;
  seeds.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  seeds.userData.wireOpacity = 0.42;
  group.add(seeds);

  // Subtle apical floret crown tips sitting atop emerging/mature seeds
  const floretGeo = new THREE.OctahedronGeometry(0.036, 0);
  const floretMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.5,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.22,
  });
  const florets = new THREE.InstancedMesh(floretGeo, floretMat, MAX_COUNT);
  florets.frustumCulled = false;
  florets.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  florets.userData.wireOpacity = 0.32;
  group.add(florets);

  // One shared curved surface for both whorls. Fold each ray along its midrib.
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const rows = 16;
  const cols = 10;
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const envelope = Math.pow(Math.sin(Math.PI * t), 0.66);
    const width = 0.008 + (0.32 + t * 0.14) * envelope;
    for (let k = 0; k <= cols; k++) {
      const u = (2 * k) / cols - 1;
      const ridge = Math.cos(u * Math.PI * 4);
      const fold = (u * u * 0.13 + ridge * 0.012 - 0.035 * Math.exp(-36 * u * u)) * envelope;
      const arch = 0.14 * Math.sin(t * Math.PI) - 0.18 * t ** 3;
      positions.push(u * width + 0.065 * t * t, arch + fold + u * t * 0.075, t * 1.53);
      const light = (0.36 + 0.64 * Math.sqrt(t)) * (0.9 + 0.09 * ridge);
      colors.push(light, light * (0.62 + 0.38 * t), light * (0.5 + 0.5 * t));
      if (j < rows && k < cols) {
        const a = j * (cols + 1) + k;
        const b = a + cols + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  petalGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  petalGeo.setIndex(indices);
  petalGeo.computeVertexNormals();
  const petalMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.67, side: THREE.DoubleSide,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, MAX_PETALS);
  petals.frustumCulled = false;
  petals.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_PETALS * 3),
    3
  );
  petals.userData.wireOpacity = 0.44;
  group.add(petals);

  // Domed botanical receptacle calyx base cradling the seed spiral
  const recProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.68),
    new THREE.Vector2(1.4, -0.58),
    new THREE.Vector2(3.1, -0.35),
    new THREE.Vector2(4.42, -0.08),
    new THREE.Vector2(4.56, 0.04),
    new THREE.Vector2(4.2, 0.06),
    new THREE.Vector2(2.4, 0.14),
    new THREE.Vector2(0.001, 0.18),
  ];
  const recGeo = new THREE.LatheGeometry(recProfile, 48);
  const recMat = new THREE.MeshStandardMaterial({
    color: initialPalette.outer,
    roughness: 0.76,
    metalness: 0.08,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const receptacle = new THREE.Mesh(recGeo, recMat);
  receptacle.userData.hideInWireframe = true;
  group.add(receptacle);

  // Twin counter-winding Parastichy Fibonacci spiral families (3D luminous tubes + crisp centerlines)
  const strandGeo = new THREE.CylinderGeometry(1, 1, 1, 6, 1, true);
  const strandMatA = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const paraStrandsA = new THREE.InstancedMesh(strandGeo, strandMatA, MAX_COUNT);
  paraStrandsA.frustumCulled = false;
  paraStrandsA.count = 0;
  paraStrandsA.renderOrder = 4;
  paraStrandsA.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  paraStrandsA.userData.wireOpacity = 1.0;
  group.add(paraStrandsA);

  const strandMatB = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    toneMapped: false,
  });
  const paraStrandsB = new THREE.InstancedMesh(strandGeo, strandMatB, MAX_COUNT);
  paraStrandsB.frustumCulled = false;
  paraStrandsB.count = 0;
  paraStrandsB.renderOrder = 3;
  paraStrandsB.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  paraStrandsB.userData.wireOpacity = 0.9;
  group.add(paraStrandsB);

  const MAX_PARA_SEGS = 900 * 2;
  const paraBuffer = new Float32Array(MAX_PARA_SEGS * 6);
  const paraColors = new Float32Array(MAX_PARA_SEGS * 6);
  const paraPosAttr = new THREE.BufferAttribute(paraBuffer, 3);
  const paraColAttr = new THREE.BufferAttribute(paraColors, 3);
  const paraGeo = new THREE.BufferGeometry();
  paraGeo.setAttribute('position', paraPosAttr);
  paraGeo.setAttribute('color', paraColAttr);
  paraGeo.setDrawRange(0, 0);
  const paraMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    toneMapped: false,
  });
  const paraLines = new THREE.LineSegments(paraGeo, paraMat);
  paraLines.renderOrder = 5;
  paraLines.userData.wireOpacity = 1.0;
  group.add(paraLines);

  // Subtle equatorial base ring framing the phyllotaxis disc
  const rimGeo = new THREE.TorusGeometry(4.7, 0.02, 12, 128);
  const rimMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.85,
    transparent: true,
    opacity: 0.48,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = -0.35;
  rimMesh.userData.wireOpacity = 0.55;
  group.add(rimMesh);

  // Erklärmodus: Setzarm, vorheriger Arm und Winkelbogen
  const ARC_SEGS = 40;
  const makeGuide = (points: number, opacity: number) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(points * 3), 3)
    );
    const mat = new THREE.LineBasicMaterial({
      color: initialPalette.core,
      transparent: true,
      opacity,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const line = new THREE.Line(geo, mat);
    line.renderOrder = 15;
    line.visible = false;
    line.userData.hideInWireframe = true;
    group.add(line);
    return line;
  };
  const armLine = makeGuide(2, 0.95);
  const prevArmLine = makeGuide(2, 0.4);
  const arcLine = makeGuide(ARC_SEGS + 1, 0.9);
  const labels = new LabelPool(110);
  group.add(labels.group);

  const setLine = (
    line: THREE.Line,
    pts: Array<[number, number, number]>,
    opacity: number
  ) => {
    const attr = line.geometry.getAttribute('position') as THREE.BufferAttribute;
    pts.forEach((p, i) => attr.setXYZ(i, p[0], p[1], p[2]));
    attr.needsUpdate = true;
    line.geometry.setDrawRange(0, pts.length);
    line.geometry.computeBoundingSphere();
    (line.material as THREE.LineBasicMaterial).opacity = opacity;
    line.visible = opacity > 0.01;
  };

  // Pre-allocated seed coordinates for parastichy connection lookups
  const seedPosX = new Float32Array(MAX_COUNT);
  const seedPosY = new Float32Array(MAX_COUNT);
  const seedPosZ = new Float32Array(MAX_COUNT);
  const seedLife = new Float32Array(MAX_COUNT);

  let phase = 0;
  let bloomProgress = 1;
  let bloomSpeed = 1.0;
  let autoBloom = false;
  let bloomLoop = false;
  let loopHoldTimer = 0;
  const BLOOM_DURATION = 5.4;

  let spiralMode: SpiralMode = 0;
  let stepActive = false;
  let stepTime = 0;
  let stepShown = 0;
  let zoom = 1;
  // Der Glow überstrahlt sonst Farben und Zahlen
  const normalBloom = 0.095;
  const seedCenter = new THREE.Color('#502311');
  const seedRim = new THREE.Color('#df8222');
  const gold = new THREE.Color('#ffb105');
  const lemon = new THREE.Color('#ffdd30');
  let bloomScale = normalBloom;
  let lastCount = Math.round(initialValues.count ?? 520);
  const armRank = new Int16Array(160);
  const armOrder: number[] = [];
  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _dir = new THREE.Vector3();
  const _white = new THREE.Color('#ffffff');
  const _accentTmp = new THREE.Color();

  function easeOutBackSoft(x: number): number {
    const c1 = 0.95;
    const c3 = c1 + 1;
    const xm = x - 1;
    return 1 + c3 * xm * xm * xm + c1 * xm * xm;
  }

  function easeOutCubic(x: number): number {
    const inv = 1 - x;
    return 1 - inv * inv * inv;
  }

  function applyLayout(
    values: Record<string, number>,
    palette: PaletteConfig,
    t: number
  ) {
    const count = Math.max(40, Math.min(MAX_COUNT, Math.round(values.count)));
    const angleRad = THREE.MathUtils.degToRad(values.angle);
    const dome = values.dome;
    const maxR = 4.45;
    const scaleNorm = maxR / Math.sqrt(count);
    const bp = Math.max(0, Math.min(1, bloomProgress));

    seeds.count = count;
    florets.count = count;
    lastCount = count;
    group.scale.setScalar(zoom);
    labels.setColor(palette.core);
    labels.begin();

    const stepping = stepActive && stepShown < count;
    const natural = palette.id === 'amber' || palette.id === 'solar';
    rimMesh.visible = !stepping && spiralMode > 0;
    receptacle.visible = !stepping;
    if (stepping) {
      applyStepLayout(count, angleRad, dome, scaleNorm, palette);
      labels.end();
      return;
    }
    armLine.visible = false;
    prevArmLine.visible = false;
    arcLine.visible = false;

    const rimScale = 0.18 + 0.82 * easeOutCubic(Math.min(1, bp * 1.15));
    rimMesh.scale.setScalar(rimScale);
    rimMat.opacity = 0.12 + 0.36 * easeOutCubic(bp);
    receptacle.scale.set(rimScale, 0.5 + 0.5 * Math.abs(dome), rimScale);
    receptacle.position.y = dome * (1.25 - 1.9 * easeOutCubic(bp)) - 0.12;

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const birthStart = frac * 0.8;
      const birthWindow = 0.22;
      const rawLife = (bp - birthStart) / birthWindow;

      if (rawLife <= 0) {
        seedLife[i] = 0;
        _dummy.position.set(0, dome * 1.25, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        seeds.setMatrixAt(i, _dummy.matrix);
        florets.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const life = Math.min(1, rawLife);
      seedLife[i] = life;
      const radialEase = easeOutCubic(life);
      const scaleEase = Math.max(0.001, easeOutBackSoft(life));

      const unwindOffset = (1 - radialEase) * 0.85;
      const rTarget = scaleNorm * Math.sqrt(i + 0.5);
      const r = rTarget * (0.06 + 0.94 * radialEase);
      const theta = i * angleRad - unwindOffset;

      const wave =
        Math.sin(rTarget * 1.45 - t * 2.1) *
        0.16 *
        (0.25 + 0.75 * frac) *
        radialEase;
      const budLift = (1 - radialEase) * 0.52;
      const y = dome * (1.25 - frac * frac * 1.9 * radialEase) + wave + budLift;

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      seedPosX[i] = x;
      seedPosY[i] = y;
      seedPosZ[i] = z;

      _dummy.position.set(x, y, z);

      const openFactor = easeOutCubic(life);
      const slope = -dome * 3.8 * frac * 0.18 * openFactor - (1 - openFactor) * 0.08;
      _vecA.set(Math.cos(theta) * slope, 1, Math.sin(theta) * slope).normalize();
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);

      const baseSize =
        (0.58 + frac * 0.68) * (1 + 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase);
      const size = baseSize * scaleEase;
      _dummy.scale.set(size * 0.95, size * 1.08, size * 0.95);
      _dummy.updateMatrix();
      seeds.setMatrixAt(i, _dummy.matrix);

      // Floret crown perched at the seed tip
      _dummy.position.set(
        x + _vecA.x * 0.21 * size,
        y + _vecA.y * 0.21 * size,
        z + _vecA.z * 0.21 * size
      );
      _dummy.scale.setScalar(size * (0.65 + 0.45 * (1 - frac)));
      _dummy.updateMatrix();
      florets.setMatrixAt(i, _dummy.matrix);

      const ripen = easeOutCubic(life);
      const glowBoost = 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase;
      const colorPos = Math.min(1, Math.max(0, frac * 1.05 * ripen - glowBoost));
      if (natural) {
        _colOut.copy(seedCenter).lerp(seedRim, colorPos ** 2).multiplyScalar(0.75 + 0.25 * Math.sin(i * 4.14));
      } else sampleGradient(colorPos, palette, _colOut);
      seeds.setColorAt(i, _colOut);
      if (natural) _colOut.copy(gold).lerp(lemon, colorPos);
      else sampleGradient(Math.max(0, colorPos - 0.18), palette, _colOut);
      florets.setColorAt(i, _colOut);
    }
    const families = spiralFamilies(count, values.angle);
    const highlight = spiralMode > 0 ? families[spiralMode - 1].step : 0;
    if (highlight > 0) colorArms(count, angleRad, highlight, scaleNorm, palette);

    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();

    florets.instanceMatrix.needsUpdate = true;
    if (florets.instanceColor) florets.instanceColor.needsUpdate = true;
    florets.computeBoundingSphere();

    // Die beiden am Rand sichtbaren Spiralfamilien (z. B. 21 und 34 Arme).
    // Als 3D-Lichtbänder oberhalb der Samen, damit beide Spiralrichtungen sofort ins Auge fallen.
    const stepA = highlight || families[0].step;
    const stepB = highlight ? 0 : families[1].step;
    paraMat.opacity = highlight ? 0.96 : 0.78;
    strandMatA.opacity = highlight ? 0.96 : 0.88;
    strandMatB.opacity = 0.72;
    let segIdx = 0;
    let tubeAIdx = 0;
    let tubeBIdx = 0;
    _colA.set(palette.core).lerp(_white, 0.28);
    _colB.setHex(palette.rimLight).lerp(_accentTmp.set(palette.accentHex), 0.35);

    const placeStrand = (
      mesh: THREE.InstancedMesh,
      index: number,
      x1: number,
      y1: number,
      z1: number,
      x2: number,
      y2: number,
      z2: number,
      radius: number,
      color: THREE.Color
    ) => {
      _pA.set(x1, y1, z1);
      _pB.set(x2, y2, z2);
      _dir.subVectors(_pB, _pA);
      const len = _dir.length();
      if (len < 1e-4) return false;
      _dummy.position.addVectors(_pA, _pB).multiplyScalar(0.5);
      _dummy.quaternion.setFromUnitVectors(_up, _dir.divideScalar(len));
      _dummy.scale.set(radius, len * 1.03, radius);
      _dummy.updateMatrix();
      mesh.setMatrixAt(index, _dummy.matrix);
      mesh.setColorAt(index, color);
      return true;
    };

    for (let i = 0; i < count && segIdx + 2 < MAX_PARA_SEGS; i++) {
      const lifeI = seedLife[i];
      if (lifeI < 0.25) continue;
      const fracI = i / count;
      if (highlight) {
        armColor(armRank[i % highlight], palette, _colA);
      }
      const nextA = i + stepA;
      if (nextA < count && seedLife[nextA] > 0.25) {
        const lifeMin = Math.min(lifeI, seedLife[nextA]);
        const fracJ = nextA / count;
        const liftI = (highlight ? 0.19 : 0.16) + 0.08 * fracI;
        const liftJ = (highlight ? 0.19 : 0.16) + 0.08 * fracJ;
        const y1 = seedPosY[i] + liftI;
        const y2 = seedPosY[nextA] + liftJ;

        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = y1;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[nextA];
        paraBuffer[p + 4] = y2;
        paraBuffer[p + 5] = seedPosZ[nextA];
        paraColors[p] = _colA.r;
        paraColors[p + 1] = _colA.g;
        paraColors[p + 2] = _colA.b;
        paraColors[p + 3] = _colA.r;
        paraColors[p + 4] = _colA.g;
        paraColors[p + 5] = _colA.b;
        segIdx++;

        const rA = (highlight ? 0.022 + 0.022 * fracI : 0.013 + 0.015 * fracI) * lifeMin;
        if (
          tubeAIdx < MAX_COUNT &&
          placeStrand(
            paraStrandsA,
            tubeAIdx,
            seedPosX[i],
            y1,
            seedPosZ[i],
            seedPosX[nextA],
            y2,
            seedPosZ[nextA],
            rA,
            _colA
          )
        ) {
          tubeAIdx++;
        }
      }
      const nextB = i + stepB;
      if (stepB && nextB < count && seedLife[nextB] > 0.25) {
        const lifeMin = Math.min(lifeI, seedLife[nextB]);
        const fracJ = nextB / count;
        const liftI = 0.11 + 0.06 * fracI;
        const liftJ = 0.11 + 0.06 * fracJ;
        const y1 = seedPosY[i] + liftI;
        const y2 = seedPosY[nextB] + liftJ;

        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = y1;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[nextB];
        paraBuffer[p + 4] = y2;
        paraBuffer[p + 5] = seedPosZ[nextB];
        paraColors[p] = _colB.r;
        paraColors[p + 1] = _colB.g;
        paraColors[p + 2] = _colB.b;
        paraColors[p + 3] = _colB.r;
        paraColors[p + 4] = _colB.g;
        paraColors[p + 5] = _colB.b;
        segIdx++;

        const rB = (0.01 + 0.012 * fracI) * lifeMin;
        if (
          tubeBIdx < MAX_COUNT &&
          placeStrand(
            paraStrandsB,
            tubeBIdx,
            seedPosX[i],
            y1,
            seedPosZ[i],
            seedPosX[nextB],
            y2,
            seedPosZ[nextB],
            rB,
            _colB
          )
        ) {
          tubeBIdx++;
        }
      }
    }
    paraStrandsA.count = tubeAIdx;
    paraStrandsA.instanceMatrix.needsUpdate = true;
    if (paraStrandsA.instanceColor) paraStrandsA.instanceColor.needsUpdate = true;
    paraStrandsA.computeBoundingSphere();

    paraStrandsB.count = tubeBIdx;
    paraStrandsB.instanceMatrix.needsUpdate = true;
    if (paraStrandsB.instanceColor) paraStrandsB.instanceColor.needsUpdate = true;
    paraStrandsB.computeBoundingSphere();

    paraPosAttr.needsUpdate = true;
    paraColAttr.needsUpdate = true;
    paraGeo.setDrawRange(0, segIdx * 2);

    // Outer ray petals unfurl around rim in staggered Fibonacci sequence
    const petalLife = THREE.MathUtils.clamp((bp - 0.35) / 0.65, 0, 1);
    const petalEase = easeOutCubic(petalLife);
    petals.count = MAX_PETALS;
    const outerY = dome * (1.25 - 1.9 * easeOutCubic(bp));
    for (let p = 0; p < MAX_PETALS; p++) {
      const tier = p < 21 ? 0 : 1;
      const theta = p * angleRad + tier * 0.045;
      const rRing = (4.22 + tier * 0.18) * (0.25 + 0.75 * petalEase);
      const px = Math.cos(theta) * rRing;
      const pz = Math.sin(theta) * rRing;
      const waveP = Math.sin(theta * 3 - t * 1.4) * 0.08 * petalEase;
      _dummy.position.set(px, outerY - tier * 0.08 + waveP, pz);
      // Young petals curl upright toward center, mature petals open outward along dome rim
      const pitch = THREE.MathUtils.lerp(
        -1.15,
        0.18 + tier * 0.14 - dome * 0.16,
        petalEase
      );
      _dummy.rotation.set(0, -theta + Math.PI / 2, 0);
      _dummy.rotateX(pitch);
      const pScale = Math.max(0.001, petalEase * (tier === 0 ? 0.92 : 1.08));
      _dummy.scale.set(pScale * 1.13, pScale, pScale * (1.04 + 0.09 * Math.cos(p * 7.3)));
      _dummy.updateMatrix();
      petals.setMatrixAt(p, _dummy.matrix);
      if (natural) _colOut.copy(gold).lerp(lemon, tier ? 0.17 : 0.85);
      else sampleGradient(0.25 + tier * 0.32, palette, _colOut);
      _colOut.multiplyScalar(0.9 + 0.1 * Math.sin(2.4 * p));
      petals.setColorAt(p, _colOut);
    }
    petals.instanceMatrix.needsUpdate = true;
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
    petals.computeBoundingSphere();

    rimMesh.position.y = outerY - 0.15;
    floretMat.emissive.set(palette.core);
    recMat.color.set(natural ? '#362010' : palette.outer);
    labels.end();
  }

  /** Farbe eines Spiralarms: abwechselnd hell und dunkel, Arm 1 leuchtet */
  function armColor(rank: number, palette: PaletteConfig, target: THREE.Color) {
    if (rank === 0) return target.set(palette.wire).lerp(_colOut.set('#ffffff'), 0.35);
    return rank % 2 === 0 ? target.set(palette.core) : target.set(palette.outer);
  }

  /**
   * Samen nach Spiralarm einfärben (Arm = Samennummer modulo `step`) und die
   * Arme am Rand der Reihe nach rund um die Blume nummerieren.
   */
  function colorArms(
    count: number,
    angleRad: number,
    step: number,
    scaleNorm: number,
    palette: PaletteConfig
  ) {
    armOrder.length = 0;
    for (let j = 0; j < step; j++) armOrder.push(j);
    const outerIndex = (j: number) => j + step * Math.floor((count - 1 - j) / step);
    const angleOf = (j: number) => {
      const a = (outerIndex(j) * angleRad) % (Math.PI * 2);
      return a < 0 ? a + Math.PI * 2 : a;
    };
    armOrder.sort((a, b) => angleOf(a) - angleOf(b));
    armOrder.forEach((j, rank) => {
      armRank[j] = rank;
    });

    for (let i = 0; i < count; i++) {
      if (seedLife[i] <= 0) continue;
      armColor(armRank[i % step], palette, _colOut);
      seeds.setColorAt(i, _colOut);
      _colOut.multiplyScalar(0.7);
      florets.setColorAt(i, _colOut);
    }

    // Zahlen erst, wenn die Blume ausgewachsen ist
    for (let rank = 0; rank < armOrder.length; rank++) {
      const i = outerIndex(armOrder[rank]);
      if (seedLife[i] < 0.6) continue;
      const theta = i * angleRad;
      const r = scaleNorm * Math.sqrt(i + 0.5) + 0.5;
      labels.place(
        String(rank + 1),
        Math.cos(theta) * r,
        seedPosY[i] + 0.12,
        Math.sin(theta) * r,
        0.34,
        Math.min(1, (seedLife[i] - 0.6) / 0.3)
      );
    }
  }

  /**
   * Erklärmodus: Samen erscheinen einzeln. Ein Arm dreht sich jeweils um den
   * Winkel weiter, dann wird der nächste Samen gesetzt. Das Modell zoomt mit,
   * damit die ersten Samen groß zu sehen sind.
   */
  function applyStepLayout(
    count: number,
    angleRad: number,
    dome: number,
    scaleNorm: number,
    palette: PaletteConfig
  ) {
    const n = Math.min(stepShown, count);
    const k = Math.min(count - 1, Math.floor(n));
    const frac = n - Math.floor(n);
    const sweep = easeOutCubic(Math.min(1, frac * 1.7));
    const pop = Math.max(0, Math.min(1, (frac - 0.45) / 0.45));
    const centerY = dome * 1.25;
    const labelFade = Math.max(0, Math.min(1, 1 - (n - 21) / 13));
    const guideFade = Math.max(0, Math.min(1, 1 - (n - 30) / 14));
    const inv = 1 / zoom;

    for (let i = 0; i < count; i++) {
      const visible = i < k || (i === k && pop > 0);
      if (!visible) {
        seedLife[i] = 0;
        _dummy.position.set(0, centerY, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        seeds.setMatrixAt(i, _dummy.matrix);
        florets.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      seedLife[i] = 1;
      const frac = i / count;
      const r = scaleNorm * Math.sqrt(i + 0.5);
      const theta = i * angleRad;
      const y = dome * (1.25 - frac * frac * 1.9);
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      seedPosX[i] = x;
      seedPosY[i] = y;
      seedPosZ[i] = z;

      const slope = -dome * 3.8 * frac * 0.18;
      _vecA.set(Math.cos(theta) * slope, 1, Math.sin(theta) * slope).normalize();
      _dummy.position.set(x, y, z);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      const size = (0.58 + frac * 0.68) * (i === k ? easeOutBackSoft(pop) : 1);
      _dummy.scale.set(size * 0.95, size * 1.08, size * 0.95);
      _dummy.updateMatrix();
      seeds.setMatrixAt(i, _dummy.matrix);
      _dummy.position.set(x + _vecA.x * 0.21 * size, y + _vecA.y * 0.21 * size, z + _vecA.z * 0.21 * size);
      _dummy.scale.setScalar(size * (0.65 + 0.45 * (1 - frac)));
      _dummy.updateMatrix();
      florets.setMatrixAt(i, _dummy.matrix);

      if (i === k) {
        _colOut.set(palette.wire).lerp(_colA.set('#ffffff'), 0.4);
      } else {
        sampleGradient(Math.min(1, frac * 1.05), palette, _colOut);
      }
      seeds.setColorAt(i, _colOut);
      sampleGradient(Math.max(0, frac - 0.18), palette, _colOut);
      florets.setColorAt(i, _colOut);

      if (i <= k && labelFade > 0 && i < 34) {
        labels.place(String(i + 1), x, y + 0.28 * inv + 0.1, z, 0.3 * inv, labelFade * (i === k ? pop : 1));
      }
    }
    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();
    florets.instanceMatrix.needsUpdate = true;
    if (florets.instanceColor) florets.instanceColor.needsUpdate = true;
    florets.computeBoundingSphere();

    petals.count = 0;
    paraStrandsA.count = 0;
    paraStrandsB.count = 0;
    paraGeo.setDrawRange(0, 0);

    // Setzarm dreht vom vorigen Samen um den Winkel weiter
    const rK = scaleNorm * Math.sqrt(k + 0.5);
    const prevTheta = (k - 1) * angleRad;
    const armTheta = k === 0 ? 0 : prevTheta + angleRad * sweep;
    const armLen = Math.max(rK * 1.18, 0.7 * inv);
    const gy = centerY + 0.05;
    (armLine.material as THREE.LineBasicMaterial).color.set(palette.wire);
    setLine(armLine, [[0, gy, 0], [Math.cos(armTheta) * armLen, gy, Math.sin(armTheta) * armLen]], 0.95 * guideFade);
    (arcLine.material as THREE.LineBasicMaterial).color.set(palette.core);
    (prevArmLine.material as THREE.LineBasicMaterial).color.set(palette.core);
    if (k === 0) {
      prevArmLine.visible = false;
      arcLine.visible = false;
      return;
    }
    setLine(prevArmLine, [[0, gy, 0], [Math.cos(prevTheta) * armLen, gy, Math.sin(prevTheta) * armLen]], 0.42 * guideFade);

    const arcR = Math.max(armLen * 0.5, 0.45 * inv);
    const arcPts: Array<[number, number, number]> = [];
    for (let s = 0; s <= ARC_SEGS; s++) {
      const a = prevTheta + (angleRad * sweep * s) / ARC_SEGS;
      arcPts.push([Math.cos(a) * arcR, gy, Math.sin(a) * arcR]);
    }
    setLine(arcLine, arcPts, 0.9 * guideFade);
    if (sweep > 0.15) {
      const mid = prevTheta + (angleRad * sweep) / 2;
      const deg = (THREE.MathUtils.radToDeg(angleRad * sweep)).toFixed(1).replace('.', ',');
      const lr = arcR + 0.34 * inv;
      labels.place(`${deg}°`, Math.cos(mid) * lr, gy + 0.05, Math.sin(mid) * lr, 0.3 * inv, guideFade);
    }
  }

  let lastValues = initialValues;
  let lastPalette = initialPalette;

  applyLayout(initialValues, initialPalette, 0);
  const pair = [new THREE.Vector3(), new THREE.Vector3()];
  return {
    group,
    seedPair() {
      let i = Math.max(1, Math.floor(lastCount * 0.42));
      while (i > 1 && seedLife[i] < 0.99) i--;
      if (seedLife[i] < 0.99) return [];
      pair[0].set(seedPosX[i-1], seedPosY[i-1], seedPosZ[i-1]);
      pair[1].set(seedPosX[i], seedPosY[i], seedPosZ[i]);
      return pair;
    },
    updateGeometry(values, palette) {
      lastValues = values;
      lastPalette = palette;
      applyLayout(values, palette, phase);
    },
    updatePalette(palette, values) {
      lastValues = values;
      lastPalette = palette;
      rimMat.color.set(palette.wire);
      applyLayout(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      lastValues = values;
      lastPalette = palette;
      const stepping = stepActive && stepShown < lastCount;
      if (stepActive) {
        if (playing && stepping) {
          stepTime += delta;
          stepShown = Math.min(lastCount, stepSeedsAt(stepTime));
        }
      }
      const scaleNorm = 4.45 / Math.sqrt(lastCount);
      const zoomTarget = stepping
        ? Math.max(1, Math.min(6, 2.4 / (scaleNorm * Math.sqrt(stepShown + 3))))
        : 1;
      zoom += (zoomTarget - zoom) * (1 - Math.exp(-delta * 3.5));
      const bloomTarget = stepActive || spiralMode > 0 ? 0.08 : normalBloom;
      bloomScale += (bloomTarget - bloomScale) * (1 - Math.exp(-delta * 4));
      if (Math.abs(bloomTarget - bloomScale) < 0.005) bloomScale = bloomTarget;
      if (Math.abs(zoomTarget - zoom) < 0.002) zoom = zoomTarget;
      if (playing && !stepping) {
        phase += delta * Math.max(0, values.speed);
        const spinBoost = autoBloom
          ? 0.14 + 0.1 * Math.min(2, bloomSpeed)
          : 0.08;
        group.rotation.y += delta * spinBoost * (0.35 + values.speed * 0.5);

        if (autoBloom) {
          bloomProgress += (delta * bloomSpeed) / BLOOM_DURATION;
          if (bloomProgress >= 1) {
            bloomProgress = 1;
            if (bloomLoop) {
              loopHoldTimer += delta;
              if (loopHoldTimer > 1.8) {
                loopHoldTimer = 0;
                bloomProgress = 0;
              }
            } else {
              autoBloom = false;
            }
          }
        }
      }
      applyLayout(values, palette, phase);
    },
    setBloomProgress(progress: number) {
      bloomProgress = Math.max(0, Math.min(1, progress));
      autoBloom = false;
      loopHoldTimer = 0;
      applyLayout(lastValues, lastPalette, phase);
    },
    replayBloom() {
      bloomProgress = 0;
      autoBloom = true;
      loopHoldTimer = 0;
    },
    setBloomLoop(loop: boolean) {
      bloomLoop = loop;
      if (loop && bloomProgress >= 1) {
        loopHoldTimer = 0;
        autoBloom = true;
      }
    },
    setBloomSpeed(speed: number) {
      bloomSpeed = Math.max(0.2, Math.min(3.0, speed));
    },
    getBloomProgress() {
      return bloomProgress;
    },
    getBloomScale() {
      return bloomScale;
    },
    setSpiralMode(mode: SpiralMode) {
      spiralMode = mode;
      applyLayout(lastValues, lastPalette, phase);
    },
    audioInstances: seeds,
    setStepExplain(active: boolean) {
      stepActive = active;
      stepTime = 0;
      stepShown = 0;
      if (active) {
        bloomProgress = 1;
        autoBloom = false;
        group.rotation.y = 0;
      }
      applyLayout(lastValues, lastPalette, phase);
    },
    getStepExplain(): StepExplainState | null {
      if (!stepActive) return null;
      return {
        seed: Math.min(lastCount, Math.floor(stepShown) + 1),
        count: lastCount,
        done: stepShown >= lastCount,
      };
    },
    getDragHandles() {
      const dome = lastValues.dome ?? 0.85;
      const apexY =
        seedLife[0] > 0 ? seedPosY[0] : dome * 1.25;
      return [
        {
          id: 'domeCenter',
          label: 'Raumkrümmung k ziehen',
          position: [0, apexY, 0],
          hitRadiusPx: 28,
          plane: 'vertical',
        },
      ];
    },
    onDragHandle(handleId, localPoint) {
      if (handleId !== 'domeCenter') return null;
      const nextDome = Math.max(
        -1.0,
        Math.min(2.2, Math.round((localPoint.y / 1.25) * 20) / 20)
      );
      return {
        values: { dome: nextDome },
        readout: `Krümmung k = ${nextDome.toFixed(2).replace('.', ',')}`,
      };
    },
    dispose() {
      labels.dispose();
      disposeObjectTree(group);
    },
  };
}
