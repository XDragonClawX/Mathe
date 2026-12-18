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
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.5,
  });

  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, MAX_COUNT);
  seeds.frustumCulled = false;
  seeds.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  seeds.userData.wireOpacity = 0.88;
  group.add(seeds);

  // Subtle apical floret crown tips sitting atop emerging/mature seeds
  const floretGeo = new THREE.OctahedronGeometry(0.036, 0);
  const floretMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.5,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.45,
  });
  const florets = new THREE.InstancedMesh(floretGeo, floretMat, MAX_COUNT);
  florets.frustumCulled = false;
  florets.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  florets.userData.wireOpacity = 0.65;
  group.add(florets);

  // Sculpted beveled botanical ray petals framing the outer Fibonacci perimeter
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.24, 0.22, 0.26, 0.88, 0.0, 1.38);
  petalShape.bezierCurveTo(-0.26, 0.88, -0.24, 0.22, 0, 0);
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  });
  petalGeo.translate(0, 0, -0.012);
  petalGeo.rotateX(Math.PI / 2); // Extend radially along +Z in local space
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.32,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, MAX_PETALS);
  petals.frustumCulled = false;
  petals.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_PETALS * 3),
    3
  );
  petals.userData.wireOpacity = 0.72;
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
    roughness: 0.65,
    metalness: 0.25,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const receptacle = new THREE.Mesh(recGeo, recMat);
  receptacle.userData.hideInWireframe = true;
  group.add(receptacle);

  // Twin counter-winding Parastichy Fibonacci spiral families (13 CW & 21 CCW arms)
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
    opacity: 0.42,
    depthWrite: false,
  });
  const paraLines = new THREE.LineSegments(paraGeo, paraMat);
  paraLines.userData.wireOpacity = 0.72;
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

  // Pre-allocated seed coordinates for parastichy connection lookups
  const seedPosX = new Float32Array(MAX_COUNT);
  const seedPosY = new Float32Array(MAX_COUNT);
  const seedPosZ = new Float32Array(MAX_COUNT);
  const seedLife = new Float32Array(MAX_COUNT);

  let phase = 0;
  let bloomProgress = 0.0;
  let bloomSpeed = 1.0;
  let autoBloom = true;
  let bloomLoop = false;
  let loopHoldTimer = 0;
  const BLOOM_DURATION = 5.4;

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
      sampleGradient(colorPos, palette, _colOut);
      seeds.setColorAt(i, _colOut);
      sampleGradient(Math.max(0, colorPos - 0.18), palette, _colOut);
      florets.setColorAt(i, _colOut);
    }
    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();

    florets.instanceMatrix.needsUpdate = true;
    if (florets.instanceColor) florets.instanceColor.needsUpdate = true;
    florets.computeBoundingSphere();

    // Update 13- and 21-parastichy Fibonacci spiral families connecting adjacent spiral seeds
    let segIdx = 0;
    _colA.set(palette.core);
    _colB.set(palette.outer);
    for (let i = 0; i < count && segIdx + 2 < MAX_PARA_SEGS; i++) {
      if (seedLife[i] < 0.25) continue;
      if (i + 13 < count && seedLife[i + 13] > 0.25) {
        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = seedPosY[i] - 0.06;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[i + 13];
        paraBuffer[p + 4] = seedPosY[i + 13] - 0.06;
        paraBuffer[p + 5] = seedPosZ[i + 13];
        paraColors[p] = _colA.r;
        paraColors[p + 1] = _colA.g;
        paraColors[p + 2] = _colA.b;
        paraColors[p + 3] = _colA.r;
        paraColors[p + 4] = _colA.g;
        paraColors[p + 5] = _colA.b;
        segIdx++;
      }
      if (i + 21 < count && seedLife[i + 21] > 0.25) {
        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = seedPosY[i] - 0.08;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[i + 21];
        paraBuffer[p + 4] = seedPosY[i + 21] - 0.08;
        paraBuffer[p + 5] = seedPosZ[i + 21];
        paraColors[p] = _colB.r;
        paraColors[p + 1] = _colB.g;
        paraColors[p + 2] = _colB.b;
        paraColors[p + 3] = _colB.r;
        paraColors[p + 4] = _colB.g;
        paraColors[p + 5] = _colB.b;
        segIdx++;
      }
    }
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
      const theta = p * angleRad + tier * 0.14;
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
      _dummy.scale.set(pScale, pScale, pScale);
      _dummy.updateMatrix();
      petals.setMatrixAt(p, _dummy.matrix);
      sampleGradient(0.76 + tier * 0.2, palette, _colOut);
      petals.setColorAt(p, _colOut);
    }
    petals.instanceMatrix.needsUpdate = true;
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
    petals.computeBoundingSphere();

    rimMesh.position.y = outerY - 0.15;
    floretMat.emissive.set(palette.core);
    recMat.color.set(palette.outer);
  }

  let lastValues = initialValues;
  let lastPalette = initialPalette;

  applyLayout(initialValues, initialPalette, 0);

  return {
    group,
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
      if (playing) {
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
      disposeObjectTree(group);
    },
  };
}
