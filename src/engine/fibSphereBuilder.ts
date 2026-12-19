import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  disposeObjectTree,
} from './builderShared';
import { buildFibSpherePickItem } from './pickInspector';

const MAX_N = 800;
const SPHERE_R = 2.65;
const K_NEIGHBORS = 5;

function makeReadoutSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 76;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 14;
  sprite.scale.set(4.9, 0.66, 1);

  let lastKey = '';
  const setText = (text: string, color: string) => {
    const key = `${text}|${color}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 25px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.92)';
    ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.5);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width * 0.5, canvas.height * 0.5);
    tex.needsUpdate = true;
  };
  return {
    sprite,
    setText,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

/** Generate the classical latitude/longitude grid positions for direct comparison. */
function computePolarPoint(i: number, n: number): [number, number, number] {
  const rings = Math.max(4, Math.round(Math.sqrt(n * 0.72)));
  const cols = Math.ceil(n / rings);
  const rIdx = Math.min(rings - 1, Math.floor(i / cols));
  const cIdx = i % cols;
  const lat = ((rIdx + 0.5) / rings) * Math.PI; // 0 (north) .. PI (south)
  const lon = (cIdx / cols) * Math.PI * 2;
  const y = Math.cos(lat);
  const rad = Math.sin(lat);
  return [Math.cos(lon) * rad, y, Math.sin(lon) * rad];
}

export function buildFibSphere(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const rotor = new THREE.Group();
  group.add(rotor);

  // Dark obsidian translucent inner globe for clean front-vs-back contrast
  const coreGeo = new THREE.SphereGeometry(SPHERE_R * 0.975, 48, 36);
  const coreMat = new THREE.MeshStandardMaterial({
    color: '#0d1320',
    roughness: 0.58,
    metalness: 0.35,
    transparent: true,
    opacity: 0.78,
  });
  const coreSphere = new THREE.Mesh(coreGeo, coreMat);
  rotor.add(coreSphere);

  // Subtle equator & meridian guide rings
  const ringPts: number[] = [];
  const SEGS = 96;
  for (let i = 0; i < SEGS; i++) {
    const a1 = (i / SEGS) * Math.PI * 2;
    const a2 = ((i + 1) / SEGS) * Math.PI * 2;
    const r = SPHERE_R * 1.004;
    // Equator
    ringPts.push(Math.cos(a1) * r, 0, Math.sin(a1) * r);
    ringPts.push(Math.cos(a2) * r, 0, Math.sin(a2) * r);
    // Prime meridian
    ringPts.push(Math.cos(a1) * r, Math.sin(a1) * r, 0);
    ringPts.push(Math.cos(a2) * r, Math.sin(a2) * r, 0);
  }
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute('position', new THREE.Float32BufferAttribute(ringPts, 3));
  const guideMat = new THREE.LineBasicMaterial({
    color: '#4e6080',
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  rotor.add(new THREE.LineSegments(guideGeo, guideMat));

  // Lattice nodes (InstancedMesh)
  const nodeGeo = new THREE.SphereGeometry(0.068, 14, 12);
  const nodeMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_N);
  nodes.frustumCulled = false;
  nodes.renderOrder = 4;
  rotor.add(nodes);

  // Subtle Fibonacci generating spiral thread (connects i -> i + 1)
  const SPIRAL_SAMPLES = (MAX_N - 1) * 3;
  const spiralPos = new Float32Array((SPIRAL_SAMPLES + 1) * 3);
  const spiralGeo = new THREE.BufferGeometry();
  spiralGeo.setAttribute('position', new THREE.BufferAttribute(spiralPos, 3));
  spiralGeo.setDrawRange(0, 0);
  const spiralMat = new THREE.LineBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    toneMapped: false,
  });
  const spiralLine = new THREE.Line(spiralGeo, spiralMat);
  spiralLine.frustumCulled = false;
  spiralLine.renderOrder = 2;
  rotor.add(spiralLine);

  // Dynamic Nearest-Neighbor geodesic mesh colored by edge crowding
  const MAX_EDGE_VERTS = MAX_N * K_NEIGHBORS * 2;
  const edgePos = new Float32Array(MAX_EDGE_VERTS * 3);
  const edgeCol = new Float32Array(MAX_EDGE_VERTS * 3);
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute('position', new THREE.BufferAttribute(edgePos, 3));
  edgeGeo.setAttribute('color', new THREE.BufferAttribute(edgeCol, 3));
  edgeGeo.setDrawRange(0, 0);
  const edgeMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    toneMapped: false,
  });
  const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
  edgeLines.frustumCulled = false;
  edgeLines.renderOrder = 3;
  rotor.add(edgeLines);

  // Clean bottom uniformity readout
  const readout = makeReadoutSprite();
  readout.sprite.position.set(0, -SPHERE_R - 0.62, 0);
  group.add(readout.sprite);

  // Scratch allocations
  const pts = new Float32Array(MAX_N * 3);
  const dummy = new THREE.Object3D();
  const cCore = new THREE.Color();
  const cMid = new THREE.Color();
  const cOuter = new THREE.Color();
  const cAccent = new THREE.Color();
  const cHot = new THREE.Color('#ff5f6d');
  const tmpCol = new THREE.Color();

  // State
  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let lastKey = '';
  let lastUniformity = 94;
  let spinAngle = 0;
  let lastN = 240;
  let lastIdealDist = 0.6;
  let lastMorph = 0;
  let lastAngleDeg = 137.5;
  let lastNearestDist: Float32Array = new Float32Array(MAX_N);

  nodes.userData.resolvePick = (instanceId: number | undefined, worldPt: THREE.Vector3) => {
    if (instanceId === undefined || instanceId < 0 || instanceId >= lastN) return null;
    const lx = pts[instanceId * 3];
    const ly = pts[instanceId * 3 + 1];
    const lz = pts[instanceId * 3 + 2];
    return buildFibSpherePickItem(
      instanceId,
      lastN,
      [lx, ly, lz],
      [worldPt.x, worldPt.y, worldPt.z],
      lastNearestDist[instanceId] ?? lastIdealDist,
      lastIdealDist,
      lastMorph,
      lastAngleDeg
    );
  };

  function rebuild() {
    const n = Math.max(40, Math.min(MAX_N, Math.round(curValues.count ?? 240)));
    const morph = Math.max(0, Math.min(1, curValues.morph ?? 0));
    const angleDeg = curValues.angle ?? 137.5;
    const angleRad = (angleDeg * Math.PI) / 180;
    const showNet = (curValues.net ?? 1) >= 0.5;
    const showSpiral = (curValues.spiral ?? 1) >= 0.5;

    cCore.set(curPalette.core);
    cMid.set(curPalette.mid);
    cOuter.set(curPalette.outer);
    cAccent.set(curPalette.accentHex);
    spiralMat.color.copy(cAccent);

    // Compute unit-sphere positions blended between Fibonacci lattice and Polar grid
    for (let i = 0; i < n; i++) {
      const yF = 1 - (i / Math.max(1, n - 1)) * 2;
      const rF = Math.sqrt(Math.max(0, 1 - yF * yF));
      const thetaF = i * angleRad;
      const fx = Math.cos(thetaF) * rF;
      const fy = yF;
      const fz = Math.sin(thetaF) * rF;

      const [px, py, pz] = computePolarPoint(i, n);

      let bx = fx + (px - fx) * morph;
      let by = fy + (py - fy) * morph;
      let bz = fz + (pz - fz) * morph;
      const invLen = 1 / Math.max(1e-5, Math.hypot(bx, by, bz));
      bx *= invLen;
      by *= invLen;
      bz *= invLen;

      pts[i * 3] = bx * SPHERE_R;
      pts[i * 3 + 1] = by * SPHERE_R;
      pts[i * 3 + 2] = bz * SPHERE_R;
    }

    // Ideal average spacing on sphere of radius SPHERE_R with n points
    const idealDist = SPHERE_R * Math.sqrt((4 * Math.PI) / n);

    // Measure local crowding via nearest neighbor distance
    const nearestDist = new Float32Array(n);
    const drawNet = showNet;
    let minAll = Infinity;
    let avgNear = 0;
    let edgeVerts = 0;

    // Fast neighbor search (for N=240..800, direct upper-triangle pass stays crisp)
    const bestIdx = new Int16Array(K_NEIGHBORS);
    const bestD2 = new Float32Array(K_NEIGHBORS);
    const dedup = new Set<number>();

    for (let i = 0; i < n; i++) {
      const xi = pts[i * 3];
      const yi = pts[i * 3 + 1];
      const zi = pts[i * 3 + 2];

      for (let k = 0; k < K_NEIGHBORS; k++) {
        bestIdx[k] = -1;
        bestD2[k] = Infinity;
      }

      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dx = pts[j * 3] - xi;
        const dy = pts[j * 3 + 1] - yi;
        const dz = pts[j * 3 + 2] - zi;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= bestD2[K_NEIGHBORS - 1]) continue;
        let pos = K_NEIGHBORS - 1;
        while (pos > 0 && d2 < bestD2[pos - 1]) {
          bestD2[pos] = bestD2[pos - 1];
          bestIdx[pos] = bestIdx[pos - 1];
          pos--;
        }
        bestD2[pos] = d2;
        bestIdx[pos] = j;
      }

      const d0 = Math.sqrt(bestD2[0]);
      nearestDist[i] = d0;
      if (d0 < minAll) minAll = d0;
      avgNear += d0;

      if (drawNet) {
        const kDraw = n > 500 ? 4 : K_NEIGHBORS;
        for (let k = 0; k < kDraw; k++) {
          const j = bestIdx[k];
          if (j < 0) continue;
          const a = i < j ? i : j;
          const b = i < j ? j : i;
          const pairKey = a * 1024 + b;
          if (dedup.has(pairKey)) continue;
          dedup.add(pairKey);

          const dist = Math.sqrt(bestD2[k]);
          // Only drop extremely long wrap links
          if (dist > idealDist * 2.15) continue;

          if (edgeVerts + 2 > MAX_EDGE_VERTS) break;
          const crowd = Math.max(0, Math.min(1, (0.76 - dist / idealDist) / 0.55));
          tmpCol.copy(cAccent).lerp(cHot, crowd);

          const o = edgeVerts * 3;
          edgePos[o] = xi;
          edgePos[o + 1] = yi;
          edgePos[o + 2] = zi;
          edgePos[o + 3] = pts[j * 3];
          edgePos[o + 4] = pts[j * 3 + 1];
          edgePos[o + 5] = pts[j * 3 + 2];
          edgeCol[o] = tmpCol.r;
          edgeCol[o + 1] = tmpCol.g;
          edgeCol[o + 2] = tmpCol.b;
          edgeCol[o + 3] = tmpCol.r;
          edgeCol[o + 4] = tmpCol.g;
          edgeCol[o + 5] = tmpCol.b;
          edgeVerts += 2;
        }
      }
    }

    avgNear /= Math.max(1, n);
    lastUniformity = Math.round(Math.max(0, Math.min(100, (minAll / Math.max(1e-4, avgNear)) * 100)));
    lastN = n;
    lastIdealDist = idealDist;
    lastMorph = morph;
    lastAngleDeg = angleDeg;
    lastNearestDist = nearestDist;

    edgeLines.visible = showNet;
    if (showNet) {
      edgeGeo.attributes.position.needsUpdate = true;
      edgeGeo.attributes.color.needsUpdate = true;
      edgeGeo.setDrawRange(0, edgeVerts);
    }

    // Update node transforms & heat/latitude coloring
    const nodeScale = Math.max(0.55, Math.min(1.45, Math.sqrt(240 / n)));
    for (let i = 0; i < MAX_N; i++) {
      if (i >= n) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        nodes.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const x = pts[i * 3];
      const y = pts[i * 3 + 1];
      const z = pts[i * 3 + 2];
      const latT = (y / SPHERE_R + 1) * 0.5;
      const crowd = Math.max(0, Math.min(1, (0.76 - nearestDist[i] / idealDist) / 0.52));

      if (latT < 0.5) {
        tmpCol.copy(cOuter).lerp(cMid, latT * 2);
      } else {
        tmpCol.copy(cMid).lerp(cCore, (latT - 0.5) * 2);
      }
      if (crowd > 0.05) {
        tmpCol.lerp(cHot, crowd * 0.92);
      }

      dummy.position.set(x, y, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(nodeScale * (1 + crowd * 0.25));
      dummy.updateMatrix();
      nodes.setMatrixAt(i, dummy.matrix);
      nodes.setColorAt(i, tmpCol);
    }
    nodes.instanceMatrix.needsUpdate = true;
    if (nodes.instanceColor) nodes.instanceColor.needsUpdate = true;

    // Generating Fibonacci spiral thread
    const spiralAlpha = showSpiral ? Math.max(0, (1 - morph * 1.4)) * 0.36 : 0;
    spiralLine.visible = spiralAlpha > 0.02;
    if (spiralLine.visible) {
      spiralMat.opacity = spiralAlpha;
      let sv = 0;
      const sub = 3;
      const nLine = Math.min(n - 1, Math.floor(SPIRAL_SAMPLES / sub));
      for (let i = 0; i < nLine; i++) {
        const y0 = 1 - (i / Math.max(1, n - 1)) * 2;
        const y1 = 1 - ((i + 1) / Math.max(1, n - 1)) * 2;
        const t0 = i * angleRad;
        const t1 = (i + 1) * angleRad;
        for (let s = 0; s < sub; s++) {
          const u = s / sub;
          const yu = y0 + (y1 - y0) * u;
          const ru = Math.sqrt(Math.max(0, 1 - yu * yu)) * (SPHERE_R * 1.003);
          const tu = t0 + (t1 - t0) * u;
          spiralPos[sv * 3] = Math.cos(tu) * ru;
          spiralPos[sv * 3 + 1] = yu * (SPHERE_R * 1.003);
          spiralPos[sv * 3 + 2] = Math.sin(tu) * ru;
          sv++;
        }
      }
      spiralPos[sv * 3] = pts[(n - 1) * 3];
      spiralPos[sv * 3 + 1] = pts[(n - 1) * 3 + 1];
      spiralPos[sv * 3 + 2] = pts[(n - 1) * 3 + 2];
      sv++;
      spiralGeo.attributes.position.needsUpdate = true;
      spiralGeo.setDrawRange(0, sv);
    }

    const modeName = morph < 0.05 ? 'Fibonacci' : morph > 0.95 ? 'Polargitter' : `Mix ${Math.round(morph * 100)}%`;
    readout.setText(
      `${modeName} · Gleichmäßigkeit ${lastUniformity}%`,
      lastUniformity < 45 ? '#ff7c88' : curPalette.core
    );
  }

  function makeKey(v: Record<string, number>, p: PaletteConfig): string {
    return `${Math.round(v.count ?? 240)}|${(v.morph ?? 0).toFixed(2)}|${(v.angle ?? 137.5).toFixed(2)}|${Math.round(v.net ?? 1)}|${Math.round(v.spiral ?? 1)}|${p.id}`;
  }

  lastKey = makeKey(curValues, curPalette);
  rebuild();

  return {
    group,
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      const k = makeKey(curValues, curPalette);
      if (k !== lastKey) {
        lastKey = k;
        rebuild();
      }
    },
    updatePalette: (palette) => {
      curPalette = palette;
      lastKey = makeKey(curValues, curPalette);
      rebuild();
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      const k = makeKey(curValues, curPalette);
      if (k !== lastKey) {
        lastKey = k;
        rebuild();
      }
      if (playing) {
        const sp = Math.max(0, curValues.speed ?? 0.35);
        spinAngle += Math.min(0.08, delta) * sp * 0.42;
        rotor.rotation.y = spinAngle;
        rotor.rotation.x = Math.sin(spinAngle * 0.35) * 0.14;
      }
    },
    audioInstances: nodes,
    getCalloutAnchors: () => [
      [2.4, 1.3, 1.4],
      [0, 3.05, 0],
    ],
    dispose: () => {
      readout.dispose();
      disposeObjectTree(group);
    },
  };
}
