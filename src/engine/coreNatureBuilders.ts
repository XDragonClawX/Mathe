import { ROLE_IN_COLOR, ROLE_OUT_COLOR } from '../patterns/formulaRoles';
import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  PiStats,
  _colA,
  _colB,
  _colC,
  _colOut,
  _dummy,
  _up,
  _vecA,
  _vecB,
  disposeObjectTree,
  sampleGradient,
} from './builderShared';
import { MAX_SERIES_TERMS, fourierHarmonics, seriesTerms } from '../patterns/fourierSeries';

export function buildNautilus(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.36,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    iridescence: 0.42,
    iridescenceIOR: 1.33,
    transparent: true,
    opacity: 0.72,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  const shellMesh = new THREE.Mesh(new THREE.BufferGeometry(), shellMat);
  shellMesh.userData.wireOpacity = 0.65;
  group.add(shellMesh);

  const siphoMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.9,
  });
  const siphoMesh = new THREE.Mesh(new THREE.BufferGeometry(), siphoMat);
  siphoMesh.userData.wireOpacity = 0.92;
  group.add(siphoMesh);

  const wireMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.48,
  });
  const spineLine = new THREE.Line(new THREE.BufferGeometry(), wireMat);
  spineLine.userData.wireOpacity = 0.9;
  group.add(spineLine);

  const spokeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.34,
  });
  const spokeLines = new THREE.LineSegments(new THREE.BufferGeometry(), spokeMat);
  spokeLines.userData.wireOpacity = 0.72;
  group.add(spokeLines);

  const MAX_CHAMBERS = 64;
  const ringGeo = new THREE.TorusGeometry(1, 0.026, 10, 42);
  const ringMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.9,
  });
  const chambers = new THREE.InstancedMesh(ringGeo, ringMat, MAX_CHAMBERS);
  chambers.frustumCulled = false;
  chambers.userData.wireOpacity = 0.78;
  group.add(chambers);

  const septaProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.08, -0.18),
    new THREE.Vector2(0.32, -0.16),
    new THREE.Vector2(0.65, -0.1),
    new THREE.Vector2(0.92, -0.02),
    new THREE.Vector2(0.98, 0.01),
  ];
  const septaGeo = new THREE.LatheGeometry(septaProfile, 28);
  septaGeo.rotateX(Math.PI / 2);
  const septaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });
  const septa = new THREE.InstancedMesh(septaGeo, septaMat, MAX_CHAMBERS);
  septa.frustumCulled = false;
  septa.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_CHAMBERS * 3),
    3
  );
  septa.userData.wireOpacity = 0.52;
  group.add(septa);

  const lipGeo = new THREE.TorusGeometry(1, 0.06, 14, 48);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.9,
  });
  const lipMesh = new THREE.Mesh(lipGeo, lipMat);
  lipMesh.userData.wireOpacity = 0.88;
  group.add(lipMesh);

  let animTime = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const b = values.growth;
    const turns = values.turns;
    const pitch = values.pitch;
    const chamberCount = Math.max(8, Math.min(MAX_CHAMBERS, Math.round(values.chambers)));

    const maxTheta = turns * Math.PI * 2;
    const uSegs = 180;
    const vSegs = 34;
    const rawMaxR = Math.exp(b * maxTheta);
    const scaleFactor = 3.85 / rawMaxR;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const spinePts: number[] = [];
    const siphoCurvePts: THREE.Vector3[] = [];
    const spokePts: number[] = [];

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.44 * (0.28 + 0.72 * u);
      const centerY = (u - 0.5) * pitch * 3.4;

      const cx = Math.cos(theta) * R;
      const cz = Math.sin(theta) * R;
      spinePts.push(cx, centerY, cz);
      if (i % 3 === 0 || i === uSegs) {
        siphoCurvePts.push(new THREE.Vector3(cx, centerY, cz));
      }

      const rib = 1 + 0.048 * Math.sin(u * chamberCount * Math.PI * 2);
      const radX = Math.cos(theta);
      const radZ = Math.sin(theta);

      sampleGradient(1 - u * 0.92, palette, _colOut);

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        const flute = 1 + 0.022 * Math.cos(phi * 10);

        const px = cx + radX * cosP * tubeR * rib * flute;
        const py = centerY + sinP * tubeR * 1.12 * rib * flute;
        const pz = cz + radZ * cosP * tubeR * rib * flute;

        positions.push(px, py, pz);

        const crestShade =
          (0.74 + 0.3 * Math.max(0, sinP * 0.6 + 0.4)) *
          (0.92 + 0.1 * Math.sin(u * chamberCount * Math.PI * 2));
        colors.push(
          Math.min(1, _colOut.r * crestShade),
          Math.min(1, _colOut.g * crestShade),
          Math.min(1, _colOut.b * crestShade)
        );
      }
    }

    const row = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * row + j;
        const c = (i + 1) * row + j;
        const d = (i + 1) * row + (j + 1);
        const e = i * row + (j + 1);
        indices.push(a, c, e, c, d, e);
      }
    }

    const newGeo = new THREE.BufferGeometry();
    newGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    newGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    newGeo.setIndex(indices);
    newGeo.computeVertexNormals();

    shellMesh.geometry.dispose();
    shellMesh.geometry = newGeo;

    const siphoCurve = new THREE.CatmullRomCurve3(siphoCurvePts);
    siphoMesh.geometry.dispose();
    siphoMesh.geometry = new THREE.TubeGeometry(siphoCurve, 140, 0.055, 10, false);

    spineLine.geometry.dispose();
    spineLine.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(spinePts, 3)
    );

    const quarterSteps = Math.max(4, Math.floor(turns * 4));
    for (let q = 1; q <= quarterSteps; q++) {
      const u = q / quarterSteps;
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const cy = (u - 0.5) * pitch * 3.4;
      spokePts.push(0, cy, 0, Math.cos(theta) * R, cy, Math.sin(theta) * R);
    }
    spokeLines.geometry.dispose();
    spokeLines.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(spokePts, 3)
    );

    chambers.count = chamberCount;
    septa.count = chamberCount;
    for (let i = 0; i < chamberCount; i++) {
      const u = (i + 1) / (chamberCount + 0.5);
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.45 * (0.28 + 0.72 * u);
      const cy = (u - 0.5) * pitch * 3.4;

      _dummy.position.set(Math.cos(theta) * R, cy, Math.sin(theta) * R);

      const dt = 0.01;
      const R2 = Math.exp(b * (theta + dt)) * scaleFactor;
      _vecA.set(
        Math.cos(theta + dt) * R2 - Math.cos(theta) * R,
        (dt / maxTheta) * pitch * 3.4,
        Math.sin(theta + dt) * R2 - Math.sin(theta) * R
      ).normalize();
      _vecB.set(0, 0, 1);
      _dummy.quaternion.setFromUnitVectors(_vecB, _vecA);
      _dummy.scale.set(tubeR, tubeR * 1.12, 1);
      _dummy.updateMatrix();
      chambers.setMatrixAt(i, _dummy.matrix);

      _dummy.scale.set(tubeR * 0.96, tubeR * 1.08, tubeR * 0.85);
      _dummy.updateMatrix();
      septa.setMatrixAt(i, _dummy.matrix);
      sampleGradient(1 - u * 0.88, palette, _colOut);
      septa.setColorAt(i, _colOut);
    }
    chambers.instanceMatrix.needsUpdate = true;
    chambers.computeBoundingSphere();
    septa.instanceMatrix.needsUpdate = true;
    if (septa.instanceColor) septa.instanceColor.needsUpdate = true;
    septa.computeBoundingSphere();

    const mouthR = Math.exp(b * maxTheta) * scaleFactor;
    const mouthTubeR = mouthR * 0.45;
    const mouthY = 0.5 * pitch * 3.4;
    lipMesh.position.set(Math.cos(maxTheta) * mouthR, mouthY, Math.sin(maxTheta) * mouthR);
    const dtM = 0.01;
    const Rprev = Math.exp(b * (maxTheta - dtM)) * scaleFactor;
    _vecA.set(
      Math.cos(maxTheta) * mouthR - Math.cos(maxTheta - dtM) * Rprev,
      (dtM / maxTheta) * pitch * 3.4,
      Math.sin(maxTheta) * mouthR - Math.sin(maxTheta - dtM) * Rprev
    ).normalize();
    _vecB.set(0, 0, 1);
    lipMesh.quaternion.setFromUnitVectors(_vecB, _vecA);
    lipMesh.scale.set(mouthTubeR, mouthTubeR * 1.12, 1);

    ringMat.color.set(palette.core);
    lipMat.color.set(palette.core);
    siphoMat.color.set(palette.core);
    siphoMat.emissive.set(palette.mid);
    wireMat.color.set(palette.wire);
    spokeMat.color.set(palette.core);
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
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.22;
        group.rotation.x = Math.sin(animTime * 0.35) * 0.14;
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildWave(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SEGMENTS = 84;
  const SIZE = 11.4;

  const surfaceGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
  surfaceGeo.rotateX(-Math.PI / 2);

  const posAttr = surfaceGeo.attributes.position as THREE.BufferAttribute;
  const vertexCount = posAttr.count;
  const colorArray = new Float32Array(vertexCount * 3);
  surfaceGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

  const surfaceMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });
  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceMesh.userData.wireOpacity = 0.84;
  group.add(surfaceMesh);

  const wireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const wireMesh = new THREE.Mesh(surfaceGeo, wireMat);
  wireMesh.position.y = 0.018;
  wireMesh.userData.hideInWireframe = true;
  group.add(wireMesh);

  const baseR = new Float32Array(vertexCount);
  const baseTheta = new Float32Array(vertexCount);
  for (let i = 0; i < vertexCount; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    baseR[i] = Math.hypot(x, z);
    baseTheta[i] = Math.atan2(z, x);
  }

  let phase = 0;
  let peakPos: [number, number, number] = [0, 0, 0];

  function deform(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const amp = values.amplitude;
    const freq = values.frequency;
    const sym = Math.round(values.symmetry);
    const colors = surfaceGeo.attributes.color as THREE.BufferAttribute;

    let bestY = -Infinity;
    let bestX = 0;
    let bestZ = 0;

    for (let i = 0; i < vertexCount; i++) {
      const r = baseR[i];
      const theta = baseTheta[i];
      const falloff = Math.exp(-r * 0.17);
      const edgeFade = Math.max(0, 1 - Math.pow(r / 6.3, 6));
      const angular = sym === 0 ? 1 : Math.cos(sym * theta);
      const h = amp * Math.sin(freq * r - t * 2.2) * angular * falloff * edgeFade;

      posAttr.setY(i, h);
      if (r < 3.4 && h > bestY) {
        bestY = h;
        bestX = posAttr.getX(i);
        bestZ = posAttr.getZ(i);
      }

      const normH = (h / Math.max(0.2, amp) + 1) * 0.5;
      sampleGradient(1 - normH, palette, _colOut);
      const brightness = 0.25 + 0.75 * edgeFade;
      colors.setXYZ(
        i,
        _colOut.r * brightness,
        _colOut.g * brightness,
        _colOut.b * brightness
      );
    }

    peakPos = [bestX, Number.isFinite(bestY) ? bestY : amp * 0.65, bestZ];
    posAttr.needsUpdate = true;
    colors.needsUpdate = true;
    surfaceGeo.computeVertexNormals();
  }

  deform(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: () => [peakPos],
    updateGeometry(values, palette) {
      deform(values, palette, phase);
    },
    updatePalette(palette, values) {
      wireMat.color.set(palette.wire);
      deform(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta * values.speed;
        group.rotation.y += delta * 0.05;
      }
      deform(values, palette, phase);
    },
    getDragHandles() {
      return [
        {
          id: 'crest',
          label: 'Wellenamplitude A ziehen',
          position: peakPos,
          hitRadiusPx: 30,
          plane: 'vertical',
        },
      ];
    },
    onDragHandle(handleId, localPoint) {
      if (handleId !== 'crest') return null;
      const nextAmp = Math.max(
        0.25,
        Math.min(2.6, Math.round(Math.abs(localPoint.y) * 20) / 20)
      );
      return {
        values: { amplitude: nextAmp },
        readout: `A = ${nextAmp.toFixed(2).replace('.', ',')}`,
      };
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildLissajous(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const tubeMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const tubeMesh = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tubeMesh.userData.wireOpacity = 0.86;
  group.add(tubeMesh);

  const haloMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.22,
  });
  const haloLine = new THREE.Line(new THREE.BufferGeometry(), haloMat);
  haloLine.scale.setScalar(1.18);
  haloLine.userData.wireOpacity = 0.5;
  group.add(haloLine);

  const BEAD_COUNT = 12;
  const beadGeo = new THREE.SphereGeometry(0.11, 16, 16);
  const beadMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
  });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  group.add(beads);

  let currentCurve: THREE.CatmullRomCurve3 | null = null;
  let phase = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const a = Math.round(values.freqA);
    const b = Math.round(values.freqB);
    const c = Math.round(values.freqC);
    const deltaRad = THREE.MathUtils.degToRad(values.phase);

    const pts: THREE.Vector3[] = [];
    const samples = 420;
    const scale = 3.25;

    for (let i = 0; i < samples; i++) {
      const t = (i / samples) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.sin(a * t + deltaRad) * scale,
          Math.sin(b * t) * (scale * 0.78),
          Math.sin(c * t) * scale
        )
      );
    }

    currentCurve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const newTubeGeo = new THREE.TubeGeometry(currentCurve, 360, 0.085, 14, true);

    const pos = newTubeGeo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const yNorm = (pos.getY(i) / (scale * 0.78) + 1) * 0.5;
      const grad = 0.5 + 0.5 * Math.sin(yNorm * Math.PI);
      sampleGradient(1 - yNorm * 0.85 - grad * 0.1, palette, _colOut);
      cols[i * 3] = _colOut.r;
      cols[i * 3 + 1] = _colOut.g;
      cols[i * 3 + 2] = _colOut.b;
    }
    newTubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    tubeMesh.geometry.dispose();
    tubeMesh.geometry = newTubeGeo;

    haloLine.geometry.dispose();
    haloLine.geometry = new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]);
    haloMat.color.set(palette.wire);
    beadMat.color.set(palette.core);
  }

  function updateBeads(t: number) {
    if (!currentCurve) return;
    for (let i = 0; i < BEAD_COUNT; i++) {
      const u = ((t * 0.14 + i / BEAD_COUNT) % 1 + 1) % 1;
      currentCurve.getPointAt(u, _vecA);
      _dummy.position.copy(_vecA);
      const s = 0.7 + 0.55 * (1 - (i % 3) * 0.25);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      beads.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.computeBoundingSphere();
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
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.18;
      }
      updateBeads(phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildLorenz(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const STEPS = 2800;
  const linePositions = new Float32Array(STEPS * 3);
  const lineColors = new Float32Array(STEPS * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });
  const trajectory = new THREE.Line(lineGeo, lineMat);
  group.add(trajectory);

  const tubeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.65,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const tubeMesh = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tubeMesh.userData.wireOpacity = 0.8;
  group.add(tubeMesh);

  // Each fading tail follows integration samples. Stop at index zero to avoid a chord
  // across the attractor when an animated marker wraps to the start.
  const STREAM_COUNT = 18;
  const TAIL = 18;
  const trailGeo = new THREE.BufferGeometry();
  const trailPos = new THREE.BufferAttribute(new Float32Array(STREAM_COUNT * TAIL * 6), 3);
  trailPos.setUsage(THREE.DynamicDrawUsage);
  const trailColor = new THREE.BufferAttribute(new Float32Array(trailPos.array.length), 3);
  trailGeo.setAttribute('position', trailPos);
  trailGeo.setAttribute('color', trailColor);
  const tails = new THREE.LineSegments(trailGeo, new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  }));
  tails.frustumCulled = false;
  group.add(tails);
  const pGeo = new THREE.SphereGeometry(0.066, 10, 8);
  const pMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const stream = new THREE.InstancedMesh(pGeo, pMat, STREAM_COUNT);
  stream.frustumCulled = false;
  group.add(stream);

  let phase = 0;

  function integrate(values: Record<string, number>, palette: PaletteConfig) {
    const sigma = values.sigma;
    const rho = values.rho;
    const beta = values.beta;

    let x = 0.1;
    let y = 0.0;
    let z = 0.0;
    const dt = 0.0068;
    const scale = 0.175;
    const zOffset = Math.max(12, rho * 0.88);

    for (let i = 0; i < 400; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
    }

    const pos = lineGeo.attributes.position as THREE.BufferAttribute;
    const col = lineGeo.attributes.color as THREE.BufferAttribute;
    const tubePts: THREE.Vector3[] = [];

    for (let i = 0; i < STEPS; i++) {
      const k1x = sigma * (y - x);
      const k1y = x * (rho - z) - y;
      const k1z = x * y - beta * z;

      const mx = x + k1x * dt * 0.5;
      const my = y + k1y * dt * 0.5;
      const mz = z + k1z * dt * 0.5;

      const k2x = sigma * (my - mx);
      const k2y = mx * (rho - mz) - my;
      const k2z = mx * my - beta * mz;

      x += k2x * dt;
      y += k2y * dt;
      z += k2z * dt;

      if (!Number.isFinite(x) || Math.abs(x) > 80) {
        x = 0.1;
        y = 0.0;
        z = 0.0;
      }

      const px = x * scale;
      const py = (z - zOffset) * scale + 0.35;
      const pz = y * scale;

      pos.setXYZ(i, px, py, pz);

      const speedMag = Math.min(1, Math.hypot(k2x, k2y, k2z) / 315);
      sampleGradient(1 - speedMag * 0.85, palette, _colOut);
      col.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);

      if (i % 4 === 0 || i === STEPS - 1) {
        tubePts.push(new THREE.Vector3(px, py, pz));
      }
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    lineGeo.computeBoundingSphere();

    if (tubePts.length > 6) {
      const curve = new THREE.CatmullRomCurve3(tubePts);
      curve.arcLengthDivisions = STEPS;
      const segments = 720;
      const newTube = new THREE.TubeGeometry(curve, segments, 0.019, 4, false);
      const tPos = newTube.attributes.position as THREE.BufferAttribute;
      const tCols = new Float32Array(tPos.count * 3);
      for (let ring = 0; ring <= segments; ring++) {
        const t = curve.getUtoTmapping(ring / segments, 0);
        const sample = Math.round(t * (STEPS - 1));
        for (let side = 0; side < 5; side++) {
          const base = (ring * 5 + side) * 3;
          tCols[base] = col.getX(sample);
          tCols[base + 1] = col.getY(sample);
          tCols[base + 2] = col.getZ(sample);
        }
      }
      newTube.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
      tubeMesh.geometry.dispose();
      tubeMesh.geometry = newTube;
    }

    pMat.color.set(palette.core);
    for (let i = 0; i < trailColor.count; i++) {
      const age = (Math.floor(i / 2) % TAIL + (i % 2)) / TAIL;
      _colOut.set(palette.core).multiplyScalar(1.6 * (1 - age) ** 2);
      trailColor.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);
    }
    trailColor.needsUpdate = true;
  }

  function updateParticles(t: number) {
    const pos = lineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < STREAM_COUNT; i++) {
      const idx =
        Math.floor(((t * 140 + (i / STREAM_COUNT) * STEPS) % STEPS + STEPS) % STEPS);
      _dummy.position.set(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
      _dummy.scale.setScalar(0.65 + (i % 3) * 0.25);
      _dummy.updateMatrix();
      stream.setMatrixAt(i, _dummy.matrix);
      for (let j = 0; j < TAIL; j++) {
        const vert = (i * TAIL + j) * 2;
        trailPos.copyAt(vert, pos, Math.max(0, idx - j));
        trailPos.copyAt(vert + 1, pos, Math.max(0, idx - j - 1));
      }
    }
    trailPos.needsUpdate = true;
    stream.instanceMatrix.needsUpdate = true;
    stream.computeBoundingSphere();
  }

  integrate(initialValues, initialPalette);
  updateParticles(0);

  return {
    group,
    updateGeometry(values, palette) {
      integrate(values, palette);
      updateParticles(phase);
    },
    updatePalette(palette, values) {
      integrate(values, palette);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        phase += delta * Math.max(0, values.speed);
        group.rotation.y += delta * 0.14 * (0.4 + values.speed * 0.4);
        updateParticles(phase);
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildRose(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  let layerGroup = new THREE.Group();
  group.add(layerGroup);

  const lineMatPool: THREE.LineBasicMaterial[] = [];
  const ribbonMatPool: THREE.MeshPhysicalMaterial[] = [];
  let animTime = 0;

  const filCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.24, 0),
    new THREE.Vector3(0.22, 0.44, 0),
    new THREE.Vector3(0.3, 0.52, 0),
  ]);
  const filamentGeo = new THREE.TubeGeometry(filCurve, 12, 0.014, 6, false);
  const antherGeo = new THREE.CapsuleGeometry(0.032, 0.055, 6, 8);
  antherGeo.rotateZ(Math.PI * 0.35);

  const sepalShape = new THREE.Shape();
  sepalShape.moveTo(0, 0);
  sepalShape.bezierCurveTo(0.26, 0.14, 0.32, 0.62, 0, 1.05);
  sepalShape.bezierCurveTo(-0.32, 0.62, -0.26, 0.14, 0, 0);
  const sepalGeo = new THREE.ExtrudeGeometry(sepalShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  sepalGeo.rotateX(Math.PI * 0.56);

  function evalCupPoint(
    theta: number,
    rFrac: number,
    radiusBase: number,
    tierY: number,
    rotationOffset: number,
    n: number,
    layerFrac: number,
    out: THREE.Vector3
  ) {
    const lobe = Math.abs(Math.cos((n * theta) / 2));
    const rFull = radiusBase * (0.34 + 0.72 * Math.pow(lobe, 0.75 + layerFrac * 0.35));
    const r = rFull * rFrac;
    const cupY =
      (tierY - 0.85) * (1 - rFrac) +
      (tierY + Math.pow(rFull / 4.2, 1.8) * (1.25 + (1 - layerFrac) * 0.9) - 0.65) *
        Math.pow(rFrac, 0.92);
    out.set(
      Math.cos(theta + rotationOffset) * r,
      cupY,
      Math.sin(theta + rotationOffset) * r
    );
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    disposeObjectTree(layerGroup);
    group.remove(layerGroup);
    layerGroup = new THREE.Group();
    group.add(layerGroup);
    lineMatPool.length = 0;
    ribbonMatPool.length = 0;

    const n = Math.round(values.petals);
    const layers = Math.max(3, Math.round(values.layers));
    const twist = values.twist;
    const openness = values.openness;

    const samples = 240;
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();

    for (let l = 0; l < layers; l++) {
      const frac = l / Math.max(1, layers - 1);
      const radiusBase = 1.05 + frac * 3.15 * openness;
      const tierY = (0.5 - frac) * 2.15 + Math.sin(frac * Math.PI) * 0.4;
      const rotationOffset = l * twist * (Math.PI / Math.max(2, n));

      sampleGradient(frac, palette, _colOut);

      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= samples; i++) {
        const theta = (i / samples) * Math.PI * 2;
        const lobe = Math.abs(Math.cos((n * theta) / 2));
        const r = radiusBase * (0.34 + 0.72 * Math.pow(lobe, 0.75 + frac * 0.35));
        const cupY =
          tierY + Math.pow(r / 4.2, 1.8) * (1.25 + (1 - frac) * 0.9) - 0.65;
        pts.push(
          new THREE.Vector3(
            Math.cos(theta + rotationOffset) * r,
            cupY,
            Math.sin(theta + rotationOffset) * r
          )
        );
      }

      const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lMat = new THREE.LineBasicMaterial({
        color: _colOut.clone(),
        transparent: true,
        opacity: 0.84 - frac * 0.24,
      });
      lineMatPool.push(lMat);
      const rimLine = new THREE.Line(curveGeo, lMat);
      rimLine.userData.tier = l;
      layerGroup.add(rimLine);

      const positions: number[] = [];
      const indices: number[] = [];
      const innerScale = 0.24;
      for (let i = 0; i <= samples; i++) {
        const p = pts[i];
        positions.push(
          p.x * innerScale,
          tierY - 0.85,
          p.z * innerScale,
          p.x,
          p.y,
          p.z
        );
        if (i < samples) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const ribGeo = new THREE.BufferGeometry();
      ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      ribGeo.setIndex(indices);
      ribGeo.computeVertexNormals();

      const ribMat = new THREE.MeshPhysicalMaterial({
        color: _colOut.clone(),
        roughness: 0.32,
        metalness: 0.38,
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
        iridescence: 0.22,
        transparent: true,
        opacity: 0.2 + (1 - frac) * 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      ribbonMatPool.push(ribMat);
      const ribMesh = new THREE.Mesh(ribGeo, ribMat);
      ribMesh.userData.wireOpacity = 0.48 + (1 - frac) * 0.24;
      ribMesh.userData.tier = l;
      layerGroup.add(ribMesh);

      const veinPts: number[] = [];
      const lobeCount = Math.max(2, n);
      for (let k = 0; k < lobeCount; k++) {
        const centerTheta = (k / lobeCount) * Math.PI * 2;
        const veinSpan = (Math.PI / lobeCount) * 0.58;
        const veinBranches = [-0.65, -0.32, 0, 0.32, 0.65];
        for (const vb of veinBranches) {
          const th0 = centerTheta + vb * veinSpan * 0.35;
          const th1 = centerTheta + vb * veinSpan;
          const segs = 5;
          for (let s = 0; s < segs; s++) {
            const rf0 = 0.26 + (s / segs) * 0.68;
            const rf1 = 0.26 + ((s + 1) / segs) * 0.68;
            const t0 = THREE.MathUtils.lerp(th0, th1, s / segs);
            const t1 = THREE.MathUtils.lerp(th0, th1, (s + 1) / segs);
            evalCupPoint(t0, rf0, radiusBase, tierY, rotationOffset, n, frac, pA);
            evalCupPoint(t1, rf1, radiusBase, tierY, rotationOffset, n, frac, pB);
            veinPts.push(pA.x, pA.y + 0.008, pA.z, pB.x, pB.y + 0.008, pB.z);
          }
        }
      }
      const veinGeo = new THREE.BufferGeometry();
      veinGeo.setAttribute('position', new THREE.Float32BufferAttribute(veinPts, 3));
      const veinCol = _colOut.clone().lerp(new THREE.Color(palette.core), 0.35);
      const veinMat = new THREE.LineBasicMaterial({
        color: veinCol,
        transparent: true,
        opacity: 0.42 - frac * 0.14,
      });
      lineMatPool.push(veinMat);
      const veinLines = new THREE.LineSegments(veinGeo, veinMat);
      veinLines.userData.tier = l;
      layerGroup.add(veinLines);
    }

    const sepalCount = Math.max(5, Math.min(9, n));
    const sepalMat = new THREE.MeshStandardMaterial({
      color: palette.outer,
      emissive: palette.wire,
      emissiveIntensity: 0.16,
      roughness: 0.48,
      metalness: 0.3,
    });
    const sepals = new THREE.InstancedMesh(sepalGeo, sepalMat, sepalCount);
    sepals.frustumCulled = false;
    sepals.userData.wireOpacity = 0.6;
    for (let s = 0; s < sepalCount; s++) {
      const ang = (s / sepalCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(ang) * 0.48, -1.68, Math.sin(ang) * 0.48);
      _dummy.rotation.set(0, -ang + Math.PI / 2, 0);
      _dummy.scale.set(1.0, 1.0, 0.9 + openness * 0.35);
      _dummy.updateMatrix();
      sepals.setMatrixAt(s, _dummy.matrix);
    }
    sepals.instanceMatrix.needsUpdate = true;
    sepals.computeBoundingSphere();
    layerGroup.add(sepals);

    const coreGeo = new THREE.IcosahedronGeometry(0.32, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: palette.core,
      emissive: palette.mid,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.62,
      clearcoat: 0.7,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.18;
    coreMesh.userData.wireOpacity = 0.88;
    layerGroup.add(coreMesh);

    const STAMEN_COUNT = Math.max(18, Math.min(34, n * 4));
    const filMat = new THREE.MeshStandardMaterial({
      color: palette.mid,
      emissive: palette.mid,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.45,
    });
    const antherMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      emissive: palette.core,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    });
    const filaments = new THREE.InstancedMesh(filamentGeo, filMat, STAMEN_COUNT);
    const anthers = new THREE.InstancedMesh(antherGeo, antherMat, STAMEN_COUNT);
    filaments.frustumCulled = false;
    anthers.frustumCulled = false;
    filaments.userData.wireOpacity = 0.75;
    anthers.userData.wireOpacity = 0.95;

    for (let s = 0; s < STAMEN_COUNT; s++) {
      const ang = s * 2.39996323;
      const ringScale = 0.7 + (s / STAMEN_COUNT) * 0.65;
      const baseR = 0.2 + (s / STAMEN_COUNT) * 0.22;
      _dummy.position.set(Math.cos(ang) * baseR, 0.08, Math.sin(ang) * baseR);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.setScalar(ringScale);
      _dummy.updateMatrix();
      filaments.setMatrixAt(s, _dummy.matrix);

      const tipX = Math.cos(ang) * (baseR + 0.3 * ringScale);
      const tipY = 0.08 + 0.52 * ringScale;
      const tipZ = Math.sin(ang) * (baseR + 0.3 * ringScale);
      _dummy.position.set(tipX, tipY, tipZ);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.setScalar(0.85 + (s % 3) * 0.14);
      _dummy.updateMatrix();
      anthers.setMatrixAt(s, _dummy.matrix);
    }
    filaments.instanceMatrix.needsUpdate = true;
    anthers.instanceMatrix.needsUpdate = true;
    filaments.computeBoundingSphere();
    anthers.computeBoundingSphere();
    layerGroup.add(filaments, anthers);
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
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.16;
        layerGroup.children.forEach((child) => {
          const tier = child.userData.tier;
          if (typeof tier === 'number') {
            child.position.y = Math.sin(animTime * 1.15 - tier * 0.42) * 0.08;
          }
        });
      }
    },
    dispose() {
      filamentGeo.dispose();
      antherGeo.dispose();
      sepalGeo.dispose();
      disposeObjectTree(group);
    },
  };
}

export function buildFourier(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_H = MAX_SERIES_TERMS;
  // Fein genug für den 99. Oberton der Rechteck-Reihe
  const WAVE_SAMPLES = 961;
  // Das Band darunter braucht nur jede vierte Stützstelle
  const RIB_STEP = 4;
  const RIB_SAMPLES = (WAVE_SAMPLES - 1) / RIB_STEP + 1;
  const EPIC_X = -3.35;
  const WAVE_START_X = -1.15;
  const WAVE_LEN = 6.55;

  const ringSegs = 72;
  const unitPts: THREE.Vector3[] = [];
  for (let i = 0; i < ringSegs; i++) {
    const a = (i / ringSegs) * Math.PI * 2;
    unitPts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  }
  const unitCircleGeo = new THREE.BufferGeometry().setFromPoints(unitPts);

  const rings: THREE.LineLoop[] = [];
  const ringMats: THREE.LineBasicMaterial[] = [];
  for (let i = 0; i < MAX_H; i++) {
    const mat = new THREE.LineBasicMaterial({
      color: initialPalette.wire,
      transparent: true,
      opacity: Math.max(0.14, 0.42 - i * 0.032),
      depthWrite: false,
    });
    const loop = new THREE.LineLoop(unitCircleGeo, mat);
    rings.push(loop);
    ringMats.push(mat);
    group.add(loop);
  }

  const armBuf = new Float32Array(MAX_H * 2 * 3);
  const armAttr = new THREE.BufferAttribute(armBuf, 3);
  const armGeo = new THREE.BufferGeometry();
  armGeo.setAttribute('position', armAttr);
  armGeo.setDrawRange(0, 0);
  const armMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.9,
  });
  const arms = new THREE.LineSegments(armGeo, armMat);
  group.add(arms);

  const jointGeo = new THREE.SphereGeometry(0.065, 12, 12);
  const jointMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.85,
  });
  const joints = new THREE.InstancedMesh(jointGeo, jointMat, MAX_H + 1);
  joints.frustumCulled = false;
  group.add(joints);

  const tipGeo = new THREE.SphereGeometry(0.115, 16, 16);
  // Höhe des Zeigers = Ausgabe y, waagerechte Achse = Eingabe t
  const tipMat = new THREE.MeshBasicMaterial({ color: ROLE_OUT_COLOR });
  const tipSphere = new THREE.Mesh(tipGeo, tipMat);
  group.add(tipSphere);

  const bridgeBuf = new Float32Array(2 * 3);
  const bridgeAttr = new THREE.BufferAttribute(bridgeBuf, 3);
  const bridgeGeo = new THREE.BufferGeometry();
  bridgeGeo.setAttribute('position', bridgeAttr);
  const bridgeMat = new THREE.LineBasicMaterial({
    color: ROLE_OUT_COLOR,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const bridgeLine = new THREE.Line(bridgeGeo, bridgeMat);
  group.add(bridgeLine);

  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(WAVE_START_X, 0, 0),
    new THREE.Vector3(WAVE_START_X + WAVE_LEN, 0, 0),
  ]);
  const axisMat = new THREE.LineBasicMaterial({
    color: ROLE_IN_COLOR,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
  });
  group.add(new THREE.Line(axisGeo, axisMat));

  const waveHead = new THREE.Mesh(tipGeo, tipMat);
  waveHead.scale.setScalar(0.8);
  group.add(waveHead);

  const wavePos = new Float32Array(WAVE_SAMPLES * 3);
  const waveCol = new Float32Array(WAVE_SAMPLES * 3);
  const wavePosAttr = new THREE.BufferAttribute(wavePos, 3);
  const waveColAttr = new THREE.BufferAttribute(waveCol, 3);
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', wavePosAttr);
  waveGeo.setAttribute('color', waveColAttr);
  const waveMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
  });
  const waveLine = new THREE.Line(waveGeo, waveMat);
  group.add(waveLine);

  const ribPos = new Float32Array(RIB_SAMPLES * 2 * 3);
  const ribCol = new Float32Array(RIB_SAMPLES * 2 * 3);
  const ribIndices: number[] = [];
  for (let i = 0; i < RIB_SAMPLES - 1; i++) {
    const a = i * 2;
    ribIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const ribPosAttr = new THREE.BufferAttribute(ribPos, 3);
  const ribColAttr = new THREE.BufferAttribute(ribCol, 3);
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', ribPosAttr);
  ribGeo.setAttribute('color', ribColAttr);
  ribGeo.setIndex(ribIndices);
  const ribMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.35,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribMesh = new THREE.Mesh(ribGeo, ribMat);
  ribMesh.userData.wireOpacity = 0.68;
  group.add(ribMesh);

  let phase = 0;
  let isDraggingPhase = false;
  let activeColorHex = initialPalette.core;

  function applyColors(palette: PaletteConfig) {
    activeColorHex = palette.core;
    ringMats.forEach((mat, idx) => {
      sampleGradient(Math.min(1, idx / 8), palette, _colOut);
      mat.color.copy(_colOut);
    });
    armMat.color.set(palette.core);
    jointMat.color.set(palette.core);
  }

  function updateFourier(
    values: Record<string, number>,
    palette: PaletteConfig,
    t: number
  ) {
    if (activeColorHex !== palette.core) {
      applyColors(palette);
    }

    const baseAmp = values.amplitude ?? 1.25;
    const freq = values.frequency ?? 1.0;
    const helix = values.helix ?? 0.45;

    const terms = seriesTerms(values);
    // Freie Töne dürfen unhörbar klein wegfallen, Reihenglieder nicht.
    const harmonics = fourierHarmonics(values)
      .map(({ k, amp }) => ({ k, r: amp * baseAmp }))
      .filter(({ r }) => r > (terms > 0 ? 0 : 0.015));

    let cx = EPIC_X;
    let cy = 0;
    let cz = 0;
    let armIdx = 0;
    let jointIdx = 0;

    _dummy.position.set(cx, cy, cz);
    _dummy.scale.setScalar(1.0);
    _dummy.updateMatrix();
    joints.setMatrixAt(jointIdx++, _dummy.matrix);

    for (let i = 0; i < MAX_H; i++) {
      const harmonic = harmonics[i];
      rings[i].visible = harmonic !== undefined;
      if (!harmonic) continue;
      const { k, r } = harmonic;
      rings[i].position.set(cx, cy, cz);
      rings[i].scale.set(r, r, 1);

      const angle = k * freq * t;
      const nx = cx + Math.cos(angle) * r;
      const ny = cy + Math.sin(angle) * r;
      const nz = cz + Math.cos(angle) * r * helix * 0.25;

      armAttr.setXYZ(armIdx++, cx, cy, cz);
      armAttr.setXYZ(armIdx++, nx, ny, nz);

      cx = nx;
      cy = ny;
      cz = nz;

      _dummy.position.set(cx, cy, cz);
      _dummy.scale.setScalar(terms > 0 ? Math.max(0.1, 0.82 / Math.sqrt(k)) : 0.82 - (k - 1) * 0.04);
      _dummy.updateMatrix();
      joints.setMatrixAt(jointIdx++, _dummy.matrix);
    }

    joints.count = jointIdx;
    joints.instanceMatrix.needsUpdate = true;
    joints.computeBoundingSphere();

    armAttr.needsUpdate = true;
    armGeo.setDrawRange(0, armIdx);

    tipSphere.position.set(cx, cy, cz);

    let headY = 0;
    let headZ = 0;
    for (const { k, r } of harmonics) {
      const angle = k * freq * t;
      headY += Math.sin(angle) * r;
      headZ += Math.cos(angle) * r * helix * 0.92;
    }

    waveHead.position.set(WAVE_START_X, headY, headZ);
    bridgeAttr.setXYZ(0, cx, cy, cz);
    bridgeAttr.setXYZ(1, WAVE_START_X, headY, headZ);
    bridgeAttr.needsUpdate = true;

    const timeSpan = 7.4;
    for (let i = 0; i < WAVE_SAMPLES; i++) {
      const u = i / (WAVE_SAMPLES - 1);
      const x = WAVE_START_X + u * WAVE_LEN;
      const sampleT = t - u * timeSpan;

      let y = 0;
      let z = 0;
      // cos/sin der Vielfachen durch Weiterdrehen statt je Glied neu berechnet
      const c1 = Math.cos(freq * sampleT);
      const s1 = Math.sin(freq * sampleT);
      let c = 1;
      let s = 0;
      let at = 0;
      for (const { k, r } of harmonics) {
        for (; at < k; at++) {
          const next = c * c1 - s * s1;
          s = s * c1 + c * s1;
          c = next;
        }
        y += s * r;
        z += c * r * helix * 0.92;
      }

      wavePosAttr.setXYZ(i, x, y, z);

      const fade = 1 - u * 0.72;
      const hNorm = THREE.MathUtils.clamp((y / (baseAmp * 1.65) + 1) * 0.5, 0, 1);
      sampleGradient(1 - hNorm * 0.85, palette, _colOut);
      waveColAttr.setXYZ(i, _colOut.r * fade, _colOut.g * fade, _colOut.b * fade);

      if (i % RIB_STEP !== 0) continue;
      const rIdx = (i / RIB_STEP) * 2;
      ribPosAttr.setXYZ(rIdx, x, 0, 0);
      ribPosAttr.setXYZ(rIdx + 1, x, y, z);
      ribColAttr.setXYZ(
        rIdx,
        _colOut.r * fade * 0.25,
        _colOut.g * fade * 0.25,
        _colOut.b * fade * 0.25
      );
      ribColAttr.setXYZ(
        rIdx + 1,
        _colOut.r * fade * 0.9,
        _colOut.g * fade * 0.9,
        _colOut.b * fade * 0.9
      );
    }

    wavePosAttr.needsUpdate = true;
    waveColAttr.needsUpdate = true;
    ribPosAttr.needsUpdate = true;
    ribColAttr.needsUpdate = true;
  }

  applyColors(initialPalette);
  updateFourier(initialValues, initialPalette, 0);

  return {
    group,
    getLessonAnchors: () => [tipSphere.position.toArray(), waveHead.position.toArray(), waveHead.position.toArray()],
    updateGeometry(values, palette) {
      updateFourier(values, palette, phase);
    },
    updatePalette(palette, values) {
      applyColors(palette);
      updateFourier(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing && !isDraggingPhase) {
        phase += delta * (values.speed ?? 0.85) * 1.35;
      }
      updateFourier(values, palette, phase);
    },
    getDragHandles() {
      return [
        {
          id: 'waveHead',
          label: 'Fourier-Amplitude A ziehen',
          position: [
            waveHead.position.x,
            waveHead.position.y,
            waveHead.position.z,
          ],
          hitRadiusPx: 28,
          plane: 'camera',
        },
        {
          id: 'epicTip',
          label: 'Epizykel-Phase φ drehen',
          position: [
            tipSphere.position.x,
            tipSphere.position.y,
            tipSphere.position.z,
          ],
          hitRadiusPx: 28,
          plane: 'xy',
        },
      ];
    },
    onDragHandle(handleId, localPoint) {
      if (handleId === 'waveHead') {
        const radial = Math.hypot(localPoint.y, localPoint.z);
        const nextAmp = Math.max(
          0.4,
          Math.min(2.0, Math.round(Math.max(0.4, radial * 1.1) * 20) / 20)
        );
        return {
          values: { amplitude: nextAmp },
          readout: `A = ${nextAmp.toFixed(2).replace('.', ',')}`,
        };
      }
      if (handleId === 'epicTip') {
        isDraggingPhase = true;
        phase = Math.atan2(localPoint.y, localPoint.x - EPIC_X);
        let deg = Math.round(THREE.MathUtils.radToDeg(phase));
        if (deg < 0) deg += 360;
        return {
          readout: `Phase = ${deg}°`,
        };
      }
      return null;
    },
    onDragEnd() {
      isDraggingPhase = false;
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildLSystem(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_BRANCHES = 1350;
  const MAX_COLLARS = 650;
  const MAX_LEAVES = 1900;
  const MAX_BUDS = 750;
  const MAX_ROOTS = 64;
  const MAX_SAP = 180;

  const limbProfile: THREE.Vector2[] = [
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.02, 0.12),
    new THREE.Vector2(0.88, 0.45),
    new THREE.Vector2(0.75, 0.84),
    new THREE.Vector2(0.78, 0.96),
    new THREE.Vector2(0.66, 1.0),
  ];
  const branchGeo = new THREE.LatheGeometry(limbProfile, 12);
  const branchMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.38,
  });
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, MAX_BRANCHES);
  branches.frustumCulled = false;
  branches.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_BRANCHES * 3),
    3
  );
  branches.userData.wireOpacity = 0.85;
  group.add(branches);

  const collarGeo = new THREE.TorusGeometry(1.02, 0.16, 8, 16);
  collarGeo.rotateX(Math.PI / 2);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.65,
  });
  const collars = new THREE.InstancedMesh(collarGeo, collarMat, MAX_COLLARS);
  collars.frustumCulled = false;
  collars.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COLLARS * 3),
    3
  );
  collars.userData.wireOpacity = 0.78;
  group.add(collars);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.11, 0.12, 0.14, 0.34, 0.0, 0.54);
  leafShape.bezierCurveTo(-0.14, 0.34, -0.11, 0.12, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 8,
  });
  leafGeo.translate(0, 0, -0.007);
  leafGeo.rotateX(Math.PI / 2);
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leaves.frustumCulled = false;
  leaves.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_LEAVES * 3),
    3
  );
  leaves.userData.wireOpacity = 0.74;
  group.add(leaves);

  const budGeo = new THREE.IcosahedronGeometry(0.068, 1);
  const budMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });
  const buds = new THREE.InstancedMesh(budGeo, budMat, MAX_BUDS);
  buds.frustumCulled = false;
  buds.userData.wireOpacity = 0.92;
  group.add(buds);

  const roots = new THREE.InstancedMesh(branchGeo, branchMat, MAX_ROOTS);
  roots.frustumCulled = false;
  roots.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_ROOTS * 3),
    3
  );
  roots.userData.wireOpacity = 0.72;
  group.add(roots);

  const sapGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const sapMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const sapPulses = new THREE.InstancedMesh(sapGeo, sapMat, MAX_SAP);
  sapPulses.frustumCulled = false;
  sapPulses.userData.wireOpacity = 0.95;
  group.add(sapPulses);

  const baseGeo = new THREE.TorusGeometry(1.75, 0.022, 10, 84);
  baseGeo.rotateX(Math.PI / 2);
  const baseMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.8,
    transparent: true,
    opacity: 0.48,
  });
  const baseRing = new THREE.Mesh(baseGeo, baseMat);
  baseRing.position.y = -2.35;
  baseRing.userData.wireOpacity = 0.58;
  group.add(baseRing);

  const innerBaseGeo = new THREE.TorusGeometry(0.95, 0.015, 8, 64);
  innerBaseGeo.rotateX(Math.PI / 2);
  const innerBaseRing = new THREE.Mesh(innerBaseGeo, baseMat);
  innerBaseRing.position.y = -2.35;
  innerBaseRing.userData.wireOpacity = 0.52;
  group.add(innerBaseRing);

  const _dir = new THREE.Vector3();
  const _start = new THREE.Vector3();
  const _end = new THREE.Vector3();
  const _orthoA = new THREE.Vector3();
  const _orthoB = new THREE.Vector3();
  const _childDir = new THREE.Vector3();
  const _leafDir = new THREE.Vector3();
  const _qSpin = new THREE.Quaternion();
  const _qTilt = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);

  let phase = 0;

  interface Node {
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    len: number;
    rad: number;
    depth: number;
  }

  const forks = Array.from({ length: 4 }, () => new THREE.Vector3());
  function rebuild(values: Record<string, number>, palette: PaletteConfig, t: number) {
    let nextFork = 0;
    for (const point of forks) point.set(0, -2.35, 0);
    const gens = Math.max(2, Math.min(6, Math.round(values.generations ?? 5)));
    const angleRad = THREE.MathUtils.degToRad(values.angle ?? 28);
    const ratio = values.ratio ?? 0.72;
    const growth = Math.max(0.08, Math.min(1, values.growth ?? 1));
    const sway = Math.sin(t * 0.9) * 0.03;

    const stack: Node[] = [
      {
        x: 0,
        y: -2.35,
        z: 0,
        dx: 0,
        dy: 1,
        dz: 0,
        len: 1.85,
        rad: 0.155,
        depth: 0,
      },
    ];

    let bCount = 0;
    let cCount = 0;
    let lCount = 0;
    let budCount = 0;
    let sapCount = 0;
    const maxDepthFloat = growth * gens;

    while (stack.length > 0 && bCount < MAX_BRANCHES) {
      const node = stack.pop()!;
      if (node.depth > maxDepthFloat) continue;

      const stageLife = Math.min(1, maxDepthFloat - node.depth);
      const easeLife = 1 - Math.pow(1 - stageLife, 3);
      const swayShift = sway * (node.depth + 0.5) * 0.55;

      _dir.set(node.dx + swayShift, node.dy, node.dz).normalize();
      _start.set(node.x, node.y, node.z);
      const effLen = node.len * easeLife;
      const effRad = node.rad * (0.45 + 0.55 * easeLife);

      _dummy.position.copy(_start);
      _dummy.quaternion.setFromUnitVectors(_up, _dir);
      _dummy.scale.set(effRad, Math.max(0.01, effLen), effRad);
      _dummy.updateMatrix();
      branches.setMatrixAt(bCount, _dummy.matrix);

      const colorT = node.depth / Math.max(1, gens);
      sampleGradient(1 - colorT * 0.92, palette, _colOut);
      branches.setColorAt(bCount, _colOut);
      bCount++;

      _end.copy(_start).addScaledVector(_dir, effLen);
      if (node.depth === nextFork && nextFork < forks.length) {
        for (let j = nextFork++; j < forks.length; j++) forks[j].copy(_end);
      }

      if (node.depth <= 3 && sapCount < MAX_SAP && easeLife > 0.35) {
        const sapU = (t * 0.55 + node.depth * 0.27 + bCount * 0.13) % 1;
        _dummy.position.copy(_start).lerp(_end, sapU);
        _dummy.quaternion.identity();
        const sScale = Math.max(0.35, 1.15 - node.depth * 0.22);
        _dummy.scale.setScalar(sScale);
        _dummy.updateMatrix();
        sapPulses.setMatrixAt(sapCount++, _dummy.matrix);
      }

      if (Math.abs(_dir.y) < 0.92) {
        _orthoA.set(0, 1, 0).cross(_dir).normalize();
      } else {
        _orthoA.set(1, 0, 0).cross(_dir).normalize();
      }
      _orthoB.copy(_dir).cross(_orthoA).normalize();

      if (node.depth >= Math.max(1, gens - 2) && stageLife > 0.22) {
        const leafProgress = THREE.MathUtils.clamp((stageLife - 0.15) / 0.85, 0.05, 1);
        const whorlCount = node.depth >= gens - 1 ? 3 : 2;
        for (let lf = 0; lf < whorlCount && lCount < MAX_LEAVES; lf++) {
          const az = node.depth * 2.39996 + (lf / whorlCount) * Math.PI * 2 + bCount * 0.7;
          _qSpin.setFromAxisAngle(_dir, az);
          _qTilt.setFromAxisAngle(_orthoA, THREE.MathUtils.lerp(0.35, 1.05, leafProgress));
          _leafDir.copy(_dir).applyQuaternion(_qTilt).applyQuaternion(_qSpin).normalize();
          _dummy.position.copy(_end).addScaledVector(_dir, -effLen * 0.18 * (lf % 2));
          _dummy.quaternion.setFromUnitVectors(_zAxis, _leafDir);
          const lScale = (0.55 + leafProgress * 0.65) * (node.depth >= gens - 1 ? 0.92 : 1.08);
          _dummy.scale.setScalar(lScale);
          _dummy.updateMatrix();
          leaves.setMatrixAt(lCount, _dummy.matrix);
          sampleGradient(Math.max(0, 0.12 + (1 - colorT) * 0.45 - lf * 0.08), palette, _colOut);
          leaves.setColorAt(lCount, _colOut);
          lCount++;
        }
      }

      if (node.depth >= gens - 1 || stageLife < 0.28) {
        if (budCount < MAX_BUDS && node.depth >= Math.max(1, gens - 2)) {
          _dummy.position.copy(_end);
          _dummy.quaternion.identity();
          _dummy.scale.setScalar(0.55 + easeLife * 0.72);
          _dummy.updateMatrix();
          buds.setMatrixAt(budCount++, _dummy.matrix);
        }
        continue;
      }

      if (cCount < MAX_COLLARS && stageLife > 0.35) {
        _dummy.position.copy(_end);
        _dummy.quaternion.setFromUnitVectors(_up, _dir);
        _dummy.scale.set(effRad * 0.72, effRad * 0.72, effRad * 0.72);
        _dummy.updateMatrix();
        collars.setMatrixAt(cCount, _dummy.matrix);
        sampleGradient(Math.max(0, 0.9 - colorT * 0.8), palette, _colOut);
        collars.setColorAt(cCount, _colOut);
        cCount++;
      }

      const childBranches = node.depth >= 4 ? 2 : 3;
      const goldenTwist = node.depth * 2.3999632 + 0.35;
      for (let k = 0; k < childBranches; k++) {
        const az = goldenTwist + (k / childBranches) * Math.PI * 2;
        _qSpin.setFromAxisAngle(_dir, az);
        _qTilt.setFromAxisAngle(_orthoA, angleRad * (0.9 + 0.14 * ((k + node.depth) % 2)));
        _childDir.copy(_dir).applyQuaternion(_qTilt).applyQuaternion(_qSpin).normalize();
        stack.push({
          x: _end.x,
          y: _end.y,
          z: _end.z,
          dx: _childDir.x,
          dy: _childDir.y,
          dz: _childDir.z,
          len: node.len * ratio,
          rad: node.rad * 0.64,
          depth: node.depth + 1,
        });
      }
    }

    let rCount = 0;
    const rootEase = Math.min(1, growth * 1.45);
    const primaryRoots = 5;
    for (let r = 0; r < primaryRoots && rCount < MAX_ROOTS; r++) {
      const rAz = (r / primaryRoots) * Math.PI * 2 + 0.4;
      const tilt = 1.18;
      _dir.set(Math.cos(rAz) * Math.sin(tilt), -Math.cos(tilt), Math.sin(rAz) * Math.sin(tilt)).normalize();
      const rLen = 0.88 * rootEase;
      const rRad = 0.11 * (0.5 + 0.5 * rootEase);
      _dummy.position.set(0, -2.32, 0);
      _dummy.quaternion.setFromUnitVectors(_up, _dir);
      _dummy.scale.set(rRad, Math.max(0.01, rLen), rRad);
      _dummy.updateMatrix();
      roots.setMatrixAt(rCount, _dummy.matrix);
      sampleGradient(0.95, palette, _colOut);
      roots.setColorAt(rCount++, _colOut);

      _end.set(0, -2.32, 0).addScaledVector(_dir, rLen);
      for (let sr = 0; sr < 2 && rCount < MAX_ROOTS; sr++) {
        const subAz = rAz + (sr === 0 ? -0.45 : 0.45);
        _childDir.set(
          Math.cos(subAz) * 0.92,
          -0.38,
          Math.sin(subAz) * 0.92
        ).normalize();
        _dummy.position.copy(_end);
        _dummy.quaternion.setFromUnitVectors(_up, _childDir);
        _dummy.scale.set(rRad * 0.58, Math.max(0.01, rLen * 0.65), rRad * 0.58);
        _dummy.updateMatrix();
        roots.setMatrixAt(rCount, _dummy.matrix);
        sampleGradient(0.82, palette, _colOut);
        roots.setColorAt(rCount++, _colOut);
      }
    }

    branches.count = bCount;
    branches.instanceMatrix.needsUpdate = true;
    if (branches.instanceColor) branches.instanceColor.needsUpdate = true;
    branches.computeBoundingSphere();

    collars.count = cCount;
    collars.instanceMatrix.needsUpdate = true;
    if (collars.instanceColor) collars.instanceColor.needsUpdate = true;
    collars.computeBoundingSphere();

    leaves.count = lCount;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    leaves.computeBoundingSphere();

    buds.count = budCount;
    buds.instanceMatrix.needsUpdate = true;
    buds.computeBoundingSphere();

    roots.count = rCount;
    roots.instanceMatrix.needsUpdate = true;
    if (roots.instanceColor) roots.instanceColor.needsUpdate = true;
    roots.computeBoundingSphere();

    sapPulses.count = sapCount;
    sapPulses.instanceMatrix.needsUpdate = true;
    sapPulses.computeBoundingSphere();

    budMat.color.set(palette.core);
    budMat.emissive.set(palette.core);
    sapMat.color.set(palette.core);
    baseMat.color.set(palette.wire);
  }

  rebuild(initialValues, initialPalette, 0);

  return {
    group,
    lessonPoints: forks,
    updateGeometry(values, palette) {
      rebuild(values, palette, phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.14;
      }
      rebuild(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildHelix(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_RUNGS = 56;
  const HEIGHT = 6.2;
  const GROOVE_ANGLE = 2.41;

  const strandMatA = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.82,
    clearcoat: 0.9,
  });
  const strandMatB = new THREE.MeshPhysicalMaterial({
    color: initialPalette.mid,
    roughness: 0.22,
    metalness: 0.76,
    clearcoat: 0.85,
  });
  const strandMeshA = new THREE.Mesh(new THREE.BufferGeometry(), strandMatA);
  const strandMeshB = new THREE.Mesh(new THREE.BufferGeometry(), strandMatB);
  strandMeshA.userData.wireOpacity = 0.88;
  strandMeshB.userData.wireOpacity = 0.84;
  group.add(strandMeshA, strandMeshB);

  const phosphateGeo = new THREE.IcosahedronGeometry(0.105, 1);
  const phosphateMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.85,
    clearcoat: 0.9,
  });
  const phosphates = new THREE.InstancedMesh(phosphateGeo, phosphateMat, MAX_RUNGS * 2);
  phosphates.frustumCulled = false;
  phosphates.userData.wireOpacity = 0.92;
  group.add(phosphates);

  const oxyGeo = new THREE.SphereGeometry(0.044, 8, 8);
  const oxyMat = new THREE.MeshStandardMaterial({
    color: initialPalette.outer,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.65,
  });
  const oxygens = new THREE.InstancedMesh(oxyGeo, oxyMat, MAX_RUNGS * 4);
  oxygens.frustumCulled = false;
  oxygens.userData.wireOpacity = 0.78;
  group.add(oxygens);

  const pentShape = new THREE.Shape();
  const pRad = 0.125;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * pRad;
    const y = Math.sin(a) * pRad;
    if (k === 0) pentShape.moveTo(x, y);
    else pentShape.lineTo(x, y);
  }
  pentShape.closePath();
  const pentHole = new THREE.Path();
  pentHole.absarc(0, 0, 0.048, 0, Math.PI * 2, true);
  pentShape.holes.push(pentHole);
  const sugarGeo = new THREE.ExtrudeGeometry(pentShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  sugarGeo.translate(0, 0, -0.021);
  const sugarMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.mid,
    roughness: 0.26,
    metalness: 0.68,
    clearcoat: 0.75,
  });
  const sugars = new THREE.InstancedMesh(sugarGeo, sugarMat, MAX_RUNGS * 2);
  sugars.frustumCulled = false;
  sugars.userData.wireOpacity = 0.85;
  group.add(sugars);

  const chevronGeo = new THREE.ConeGeometry(0.088, 0.16, 10);
  const chevronMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.8,
  });
  const chevrons = new THREE.InstancedMesh(chevronGeo, chevronMat, MAX_RUNGS * 2);
  chevrons.frustumCulled = false;
  chevrons.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 2 * 3),
    3
  );
  chevrons.userData.wireOpacity = 0.88;
  group.add(chevrons);

  const purineShape = new THREE.Shape();
  purineShape.moveTo(0.0, 0.0);
  purineShape.lineTo(0.18, 0.16);
  purineShape.lineTo(0.46, 0.16);
  purineShape.lineTo(0.62, 0.09);
  purineShape.lineTo(0.88, 0.14);
  purineShape.lineTo(1.0, 0.0);
  purineShape.lineTo(0.88, -0.14);
  purineShape.lineTo(0.62, -0.09);
  purineShape.lineTo(0.46, -0.16);
  purineShape.lineTo(0.18, -0.16);
  purineShape.closePath();
  const purineGeo = new THREE.ExtrudeGeometry(purineShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  purineGeo.translate(0, 0, -0.018);

  const pyrShape = new THREE.Shape();
  pyrShape.moveTo(0.0, 0.0);
  pyrShape.lineTo(0.24, 0.155);
  pyrShape.lineTo(0.76, 0.155);
  pyrShape.lineTo(1.0, 0.0);
  pyrShape.lineTo(0.76, -0.155);
  pyrShape.lineTo(0.24, -0.155);
  pyrShape.closePath();
  const pyrGeo = new THREE.ExtrudeGeometry(pyrShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  pyrGeo.translate(0, 0, -0.018);

  const baseMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.16,
    clearcoat: 0.28,
  });
  const purines = new THREE.InstancedMesh(purineGeo, baseMat, MAX_RUNGS);
  const pyrimidines = new THREE.InstancedMesh(pyrGeo, baseMat, MAX_RUNGS);
  purines.frustumCulled = false;
  pyrimidines.frustumCulled = false;
  purines.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 3),
    3
  );
  pyrimidines.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 3),
    3
  );
  purines.userData.wireOpacity = 0.86;
  pyrimidines.userData.wireOpacity = 0.86;
  group.add(purines, pyrimidines);

  const bondGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8);
  bondGeo.rotateZ(Math.PI / 2);
  const bondMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.7,
  });
  const glycosidicBonds = new THREE.InstancedMesh(bondGeo, bondMat, MAX_RUNGS * 2);
  glycosidicBonds.frustumCulled = false;
  glycosidicBonds.userData.wireOpacity = 0.75;
  group.add(glycosidicBonds);

  const hBondGeo = new THREE.CapsuleGeometry(0.016, 0.055, 4, 8);
  hBondGeo.rotateZ(Math.PI / 2);
  const hBondMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
  });
  const hBonds = new THREE.InstancedMesh(hBondGeo, hBondMat, MAX_RUNGS * 6);
  hBonds.frustumCulled = false;
  hBonds.userData.wireOpacity = 0.95;
  group.add(hBonds);

  const axisGeo = new THREE.CylinderGeometry(0.014, 0.014, HEIGHT + 0.7, 8);
  const axisMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.28,
  });
  const axisMesh = new THREE.Mesh(axisGeo, axisMat);
  axisMesh.userData.wireOpacity = 0.55;
  group.add(axisMesh);

  const capRingGeo = new THREE.TorusGeometry(1, 0.016, 8, 72);
  capRingGeo.rotateX(Math.PI / 2);
  const topCapRing = new THREE.Mesh(capRingGeo, axisMat);
  const botCapRing = new THREE.Mesh(capRingGeo, axisMat);
  topCapRing.position.y = HEIGHT * 0.5 + 0.15;
  botCapRing.position.y = -HEIGHT * 0.5 - 0.15;
  group.add(topCapRing, botCapRing);

  const grooveGuideMat = new THREE.LineBasicMaterial({
    color: initialPalette.outer,
    transparent: true,
    opacity: 0.3,
  });
  const grooveGuide = new THREE.Line(new THREE.BufferGeometry(), grooveGuideMat);
  grooveGuide.userData.wireOpacity = 0.52;
  group.add(grooveGuide);

  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _tanA = new THREE.Vector3();
  const _tanB = new THREE.Vector3();
  const _radA = new THREE.Vector3();
  const _radB = new THREE.Vector3();
  const _chord = new THREE.Vector3();
  const _perp = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);
  const _qTwist = new THREE.Quaternion();

  const SEQ_PATTERN = [0, 1, 2, 1, 3, 0, 3, 2, 1, 0, 2, 3, 1, 3, 0, 2];

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const turns = values.turns ?? 2.6;
    const radius = values.radius ?? 1.55;
    const rungCount = Math.max(10, Math.min(MAX_RUNGS, Math.round(values.rungs ?? 30)));
    const maxAngle = turns * Math.PI * 2;
    const dyDu = HEIGHT;
    const dThetaDu = maxAngle;

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const groovePts: THREE.Vector3[] = [];
    const curveSamples = 180;
    for (let i = 0; i <= curveSamples; i++) {
      const u = i / curveSamples;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      ptsA.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
      ptsB.push(
        new THREE.Vector3(
          Math.cos(theta + GROOVE_ANGLE) * radius,
          y,
          Math.sin(theta + GROOVE_ANGLE) * radius
        )
      );
      const majorTheta = theta + GROOVE_ANGLE + (Math.PI * 2 - GROOVE_ANGLE) * 0.5;
      groovePts.push(
        new THREE.Vector3(
          Math.cos(majorTheta) * (radius * 0.86),
          y,
          Math.sin(majorTheta) * (radius * 0.86)
        )
      );
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    strandMeshA.geometry.dispose();
    strandMeshB.geometry.dispose();
    strandMeshA.geometry = new THREE.TubeGeometry(curveA, 220, 0.052, 14, false);
    strandMeshB.geometry = new THREE.TubeGeometry(curveB, 220, 0.052, 14, false);

    grooveGuide.geometry.dispose();
    grooveGuide.geometry = new THREE.BufferGeometry().setFromPoints(groovePts);

    topCapRing.scale.setScalar(radius * 1.06);
    botCapRing.scale.setScalar(radius * 1.06);

    phosphates.count = rungCount * 2;
    oxygens.count = rungCount * 4;
    sugars.count = rungCount * 2;
    chevrons.count = rungCount * 2;
    purines.count = rungCount;
    pyrimidines.count = rungCount;
    glycosidicBonds.count = rungCount * 2;

    let hCount = 0;

    for (let i = 0; i < rungCount; i++) {
      const u = (i + 0.5) / rungCount;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      _pA.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      _pB.set(
        Math.cos(theta + GROOVE_ANGLE) * radius,
        y,
        Math.sin(theta + GROOVE_ANGLE) * radius
      );

      _radA.set(Math.cos(theta), 0, Math.sin(theta)).normalize();
      _radB.set(Math.cos(theta + GROOVE_ANGLE), 0, Math.sin(theta + GROOVE_ANGLE)).normalize();

      _tanA
        .set(-Math.sin(theta) * radius * dThetaDu, dyDu, Math.cos(theta) * radius * dThetaDu)
        .normalize();
      _tanB
        .set(
          -Math.sin(theta + GROOVE_ANGLE) * radius * dThetaDu,
          dyDu,
          Math.cos(theta + GROOVE_ANGLE) * radius * dThetaDu
        )
        .normalize();

      _dummy.position.copy(_pA);
      _dummy.quaternion.setFromUnitVectors(_up, _tanA);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      phosphates.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(_pB);
      _dummy.quaternion.setFromUnitVectors(_up, _tanB);
      _dummy.updateMatrix();
      phosphates.setMatrixAt(i * 2 + 1, _dummy.matrix);

      for (let side = 0; side < 2; side++) {
        const pHub = side === 0 ? _pA : _pB;
        const radDir = side === 0 ? _radA : _radB;
        const tanDir = side === 0 ? _tanA : _tanB;
        for (let ox = 0; ox < 2; ox++) {
          const sign = ox === 0 ? 1 : -1;
          _vecA
            .copy(radDir)
            .multiplyScalar(0.115)
            .addScaledVector(tanDir, sign * 0.075);
          _dummy.position.copy(pHub).add(_vecA);
          _dummy.quaternion.identity();
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          oxygens.setMatrixAt(i * 4 + side * 2 + ox, _dummy.matrix);
        }
      }

      _chord.copy(_pB).sub(_pA);
      const chordLen = _chord.length();
      const chordDir = _chord.clone().normalize();
      _perp.crossVectors(chordDir, _up).normalize();

      const sugarPosA = _pA
        .clone()
        .addScaledVector(chordDir, 0.24)
        .addScaledVector(_tanA, 0.09);
      const sugarPosB = _pB
        .clone()
        .addScaledVector(chordDir, -0.24)
        .addScaledVector(_tanB, -0.09);

      _dummy.position.copy(sugarPosA);
      _dummy.quaternion.setFromUnitVectors(_up, chordDir);
      _dummy.rotateX(0.45);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      sugars.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(sugarPosB);
      _dummy.quaternion.setFromUnitVectors(_up, chordDir);
      _dummy.rotateX(-0.45);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      sugars.setMatrixAt(i * 2 + 1, _dummy.matrix);

      const chevPosA = _pA.clone().addScaledVector(_tanA, -0.24);
      _dummy.position.copy(chevPosA);
      _dummy.quaternion.setFromUnitVectors(_up, _tanA);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      chevrons.setMatrixAt(i * 2, _dummy.matrix);
      chevrons.setColorAt(i * 2, _colA.set(palette.core));

      const chevPosB = _pB.clone().addScaledVector(_tanB, 0.24);
      _vecA.copy(_tanB).negate();
      _dummy.position.copy(chevPosB);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.updateMatrix();
      chevrons.setMatrixAt(i * 2 + 1, _dummy.matrix);
      chevrons.setColorAt(i * 2 + 1, _colB.set(palette.mid));

      const seqCode = SEQ_PATTERN[i % SEQ_PATTERN.length];
      const isGC = seqCode === 1 || seqCode === 3;
      const purineOnA = seqCode === 0 || seqCode === 1;

      const innerSpan = Math.max(0.45, chordLen - 0.56);
      const purineLen = innerSpan * 0.52;
      const pyrLen = innerSpan * 0.34;

      const startA = _pA.clone().addScaledVector(chordDir, 0.14);
      const startB = _pB.clone().addScaledVector(chordDir, -0.14);
      const baseOriginA = _pA.clone().addScaledVector(chordDir, 0.3);
      const baseOriginB = _pB.clone().addScaledVector(chordDir, -0.3);

      _dummy.position.copy(startA).lerp(baseOriginA, 0.5);
      _dummy.quaternion.setFromUnitVectors(_xAxis, chordDir);
      _dummy.scale.set(0.22, 1, 1);
      _dummy.updateMatrix();
      glycosidicBonds.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(startB).lerp(baseOriginB, 0.5);
      _dummy.scale.set(0.22, 1, 1);
      _dummy.updateMatrix();
      glycosidicBonds.setMatrixAt(i * 2 + 1, _dummy.matrix);

      const colPurine = sampleGradient(isGC ? 0.12 : 0.34, palette, new THREE.Color());
      const colPyr = sampleGradient(isGC ? 0.88 : 0.66, palette, new THREE.Color());

      const dirFromA = chordDir;
      const dirFromB = _vecB.copy(chordDir).negate();
      const propellerTwist = 0.13;

      if (purineOnA) {
        _dummy.position.copy(baseOriginA);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromA);
        _qTwist.setFromAxisAngle(_xAxis, propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(purineLen, 1, 1);
        _dummy.updateMatrix();
        purines.setMatrixAt(i, _dummy.matrix);

        _dummy.position.copy(baseOriginB);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromB);
        _qTwist.setFromAxisAngle(_xAxis, -propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(pyrLen, 1, 1);
        _dummy.updateMatrix();
        pyrimidines.setMatrixAt(i, _dummy.matrix);
      } else {
        _dummy.position.copy(baseOriginB);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromB);
        _qTwist.setFromAxisAngle(_xAxis, propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(purineLen, 1, 1);
        _dummy.updateMatrix();
        purines.setMatrixAt(i, _dummy.matrix);

        _dummy.position.copy(baseOriginA);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromA);
        _qTwist.setFromAxisAngle(_xAxis, -propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(pyrLen, 1, 1);
        _dummy.updateMatrix();
        pyrimidines.setMatrixAt(i, _dummy.matrix);
      }
      if (palette.id === 'aurora') {
        colPurine.set(isGC ? '#00999c' : '#7363bd');
        colPyr.set(isGC ? '#e89442' : '#cf547d');
      }
      purines.setColorAt(i, colPurine);
      pyrimidines.setColorAt(i, colPyr);

      const gapCenterFrac = purineOnA ? 0.59 : 0.41;
      const gapCenter = baseOriginA.clone().lerp(baseOriginB, gapCenterFrac);
      const bondCount = isGC ? 3 : 2;
      for (let hb = 0; hb < bondCount; hb++) {
        const latOffset =
          bondCount === 3 ? (hb - 1) * 0.082 : (hb === 0 ? -0.055 : 0.055);
        for (let dash = 0; dash < 2; dash++) {
          const axOffset = dash === 0 ? -0.045 : 0.045;
          _dummy.position
            .copy(gapCenter)
            .addScaledVector(chordDir, axOffset)
            .addScaledVector(_perp, latOffset);
          _dummy.quaternion.setFromUnitVectors(_xAxis, chordDir);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          hBonds.setMatrixAt(hCount++, _dummy.matrix);
        }
      }
    }

    hBonds.count = hCount;
    phosphates.instanceMatrix.needsUpdate = true;
    oxygens.instanceMatrix.needsUpdate = true;
    sugars.instanceMatrix.needsUpdate = true;
    chevrons.instanceMatrix.needsUpdate = true;
    if (chevrons.instanceColor) chevrons.instanceColor.needsUpdate = true;
    purines.instanceMatrix.needsUpdate = true;
    pyrimidines.instanceMatrix.needsUpdate = true;
    if (purines.instanceColor) purines.instanceColor.needsUpdate = true;
    if (pyrimidines.instanceColor) pyrimidines.instanceColor.needsUpdate = true;
    glycosidicBonds.instanceMatrix.needsUpdate = true;
    hBonds.instanceMatrix.needsUpdate = true;

    phosphates.computeBoundingSphere();
    oxygens.computeBoundingSphere();
    sugars.computeBoundingSphere();
    chevrons.computeBoundingSphere();
    purines.computeBoundingSphere();
    pyrimidines.computeBoundingSphere();
    glycosidicBonds.computeBoundingSphere();
    hBonds.computeBoundingSphere();

    strandMatA.color.set(palette.id === 'aurora' ? '#47cbba' : palette.core);
    strandMatB.color.set(palette.id === 'aurora' ? '#9972ec' : palette.mid);
    phosphateMat.color.set(palette.core);
    phosphateMat.emissive.set(palette.mid);
    oxyMat.color.set(palette.outer);
    oxyMat.emissive.set(palette.core);
    sugarMat.color.set(palette.mid);
    bondMat.color.set(palette.wire);
    hBondMat.color.set(palette.core);
    axisMat.color.set(palette.wire);
    grooveGuideMat.color.set(palette.outer);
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
        const sp = Math.max(0, values.speed ?? 0.7);
        group.rotation.y += delta * 0.34 * (0.2 + sp * 0.8);
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function buildPi(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R = 3.15;
  const MAX_DOTS = 2200;

  const plateGeo = new THREE.PlaneGeometry(R * 2, R * 2);
  plateGeo.rotateX(-Math.PI / 2);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x0c1018,
    roughness: 0.72,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  plateMesh.position.y = -0.35;
  plateMesh.userData.hideInWireframe = true;
  group.add(plateMesh);

  const sqPts = [
    new THREE.Vector3(-R, 0, -R),
    new THREE.Vector3(R, 0, -R),
    new THREE.Vector3(R, 0, R),
    new THREE.Vector3(-R, 0, R),
  ];
  const sqGeo = new THREE.BufferGeometry().setFromPoints(sqPts);
  const sqMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.72,
  });
  const sqLoop = new THREE.LineLoop(sqGeo, sqMat);
  sqLoop.userData.wireOpacity = 0.92;
  group.add(sqLoop);

  const axisPts = [
    new THREE.Vector3(-R, -0.02, 0),
    new THREE.Vector3(R, -0.02, 0),
    new THREE.Vector3(0, -0.02, -R),
    new THREE.Vector3(0, -0.02, R),
  ];
  const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPts);
  const axisMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.28,
  });
  const axisLines = new THREE.LineSegments(axisGeo, axisMat);
  axisLines.userData.wireOpacity = 0.48;
  group.add(axisLines);

  const circleGeo = new THREE.TorusGeometry(R, 0.032, 12, 128);
  circleGeo.rotateX(Math.PI / 2);
  const circleMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.85,
  });
  const circleRing = new THREE.Mesh(circleGeo, circleMat);
  circleRing.userData.wireOpacity = 0.92;
  group.add(circleRing);

  const MAX_POLY = 65;
  const innerBuf = new Float32Array(MAX_POLY * 3);
  const outerBuf = new Float32Array(MAX_POLY * 3);
  const innerAttr = new THREE.BufferAttribute(innerBuf, 3);
  const outerAttr = new THREE.BufferAttribute(outerBuf, 3);
  const innerGeo = new THREE.BufferGeometry();
  const outerGeo = new THREE.BufferGeometry();
  innerGeo.setAttribute('position', innerAttr);
  outerGeo.setAttribute('position', outerAttr);

  const innerMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.88,
  });
  const outerMat = new THREE.LineBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.78,
  });
  const innerPoly = new THREE.LineLoop(innerGeo, innerMat);
  const outerPoly = new THREE.LineLoop(outerGeo, outerMat);
  innerPoly.position.y = 0.05;
  outerPoly.position.y = 0.09;
  innerPoly.userData.wireOpacity = 0.98;
  outerPoly.userData.wireOpacity = 0.95;
  group.add(innerPoly, outerPoly);

  const pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8);
  const pinMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.48,
  });
  const pinMesh = new THREE.Mesh(pinGeo, pinMat);
  pinMesh.position.y = 0.15;
  pinMesh.userData.wireOpacity = 0.72;
  group.add(pinMesh);

  const dotGeo = new THREE.OctahedronGeometry(0.072, 1);
  const dotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.55,
  });
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, MAX_DOTS);
  dots.frustumCulled = false;
  dots.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_DOTS * 3),
    3
  );
  dots.userData.wireOpacity = 0.9;
  group.add(dots);

  const dotX = new Float32Array(MAX_DOTS);
  const dotZ = new Float32Array(MAX_DOTS);
  const dotInside = new Uint8Array(MAX_DOTS);
  const dotAge = new Float32Array(MAX_DOTS);
  const dotRand = new Float32Array(MAX_DOTS);

  let visibleCount = 0;
  let writeIdx = 0;
  let totalSamples = 0;
  let insideSamples = 0;
  let spawnAccum = 0;
  let lastPolygonN = -1;

  function updatePolygons(nRaw: number) {
    const n = Math.max(3, Math.min(64, Math.round(nRaw)));
    if (n === lastPolygonN) return;
    lastPolygonN = n;
    const outerR = R / Math.cos(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      innerAttr.setXYZ(i, Math.cos(a) * R, 0, Math.sin(a) * R);
      outerAttr.setXYZ(i, Math.cos(a) * outerR, 0, Math.sin(a) * outerR);
    }
    innerAttr.needsUpdate = true;
    outerAttr.needsUpdate = true;
    innerGeo.setDrawRange(0, n);
    outerGeo.setDrawRange(0, n);
  }

  function applyPaletteColors(palette: PaletteConfig) {
    sqMat.color.set(palette.wire);
    axisMat.color.set(palette.wire);
    circleMat.color.set(palette.core);
    innerMat.color.set(palette.core);
    outerMat.color.set(palette.accentHex);
    pinMat.color.set(palette.core);

    _colA.set(palette.core);
    _colB.set(palette.mid);
    _colC.set(palette.outer);
    for (let i = 0; i < visibleCount; i++) {
      if (dotInside[i]) {
        _colOut.copy(_colA).lerp(_colB, dotRand[i] * 0.65);
      } else {
        _colOut.copy(_colC).multiplyScalar(0.75 + dotRand[i] * 0.25);
      }
      dots.setColorAt(i, _colOut);
    }
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  }

  function spawnOne(palette: PaletteConfig) {
    const ux = Math.random() * 2 - 1;
    const uz = Math.random() * 2 - 1;
    const isInside = ux * ux + uz * uz <= 1.0;

    totalSamples++;
    if (isInside) insideSamples++;

    const idx = writeIdx;
    writeIdx = (writeIdx + 1) % MAX_DOTS;
    if (visibleCount < MAX_DOTS) visibleCount++;

    dotX[idx] = ux * R;
    dotZ[idx] = uz * R;
    dotInside[idx] = isInside ? 1 : 0;
    dotAge[idx] = 0;
    dotRand[idx] = Math.random();

    _colA.set(palette.core);
    _colB.set(palette.mid);
    _colC.set(palette.outer);
    if (isInside) {
      _colOut.copy(_colA).lerp(_colB, dotRand[idx] * 0.65);
    } else {
      _colOut.copy(_colC).multiplyScalar(0.75 + dotRand[idx] * 0.25);
    }
    dots.setColorAt(idx, _colOut);
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  }

  function refreshMatrices(delta: number, relief: number) {
    dots.count = visibleCount;
    for (let i = 0; i < visibleCount; i++) {
      const age = Math.min(1, dotAge[i] + delta * 3.8);
      dotAge[i] = age;
      const ease = 1 - Math.pow(1 - age, 3);
      const isIn = dotInside[i] === 1;

      const targetY = isIn
        ? relief * 0.42 + (1 - (dotX[i] * dotX[i]) / (R * R) - (dotZ[i] * dotZ[i]) / (R * R)) * relief * 0.18
        : -relief * 0.24 - 0.08;
      const y = targetY + (1 - ease) * 1.45;
      const scale = (isIn ? 1.08 : 0.78) * (0.25 + 0.75 * ease);

      _dummy.position.set(dotX[i], y, dotZ[i]);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      dots.setMatrixAt(i, _dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
    dots.computeBoundingSphere();
  }

  function resetSamples(palette: PaletteConfig) {
    visibleCount = 0;
    writeIdx = 0;
    totalSamples = 0;
    insideSamples = 0;
    spawnAccum = 0;
    for (let i = 0; i < 48; i++) {
      spawnOne(palette);
      dotAge[i] = 1;
    }
    dots.count = visibleCount;
    refreshMatrices(0, initialValues.relief ?? 0.72);
  }

  updatePolygons(initialValues.polygon ?? 10);
  applyPaletteColors(initialPalette);
  resetSamples(initialPalette);

  return {
    group,
    updateGeometry(values) {
      updatePolygons(values.polygon ?? 10);
      refreshMatrices(0, values.relief ?? 0.72);
    },
    updatePalette(palette, values) {
      updatePolygons(values.polygon ?? 10);
      applyPaletteColors(palette);
      refreshMatrices(0, values.relief ?? 0.72);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      updatePolygons(values.polygon ?? 10);
      const relief = values.relief ?? 0.72;
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.45);
        group.rotation.y += delta * 0.14 * sp;

        const rate = Math.max(5, Math.min(280, values.rate ?? 70));
        spawnAccum += delta * rate;
        let toSpawn = Math.floor(spawnAccum);
        if (toSpawn > 0) {
          spawnAccum -= toSpawn;
          if (toSpawn > 24) toSpawn = 24;
          for (let k = 0; k < toSpawn; k++) {
            spawnOne(palette);
          }
        }
        refreshMatrices(delta, relief);
      } else {
        refreshMatrices(0, relief);
      }
    },
    getPiStats(): PiStats {
      return {
        estimate: totalSamples > 0 ? (4 * insideSamples) / totalSamples : 0,
        total: totalSamples,
        inside: insideSamples,
        polygonN: Math.max(3, Math.round(lastPolygonN)),
      };
    },
    resetPi() {
      visibleCount = 0;
      writeIdx = 0;
      totalSamples = 0;
      insideSamples = 0;
      spawnAccum = 0;
      dots.count = 0;
      dots.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export { buildPiRoll, buildPiArchimedes, buildPiArea } from './piModelsBuilder';

