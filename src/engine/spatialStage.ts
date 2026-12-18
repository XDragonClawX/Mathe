import * as THREE from 'three';

export interface SpatialStage {
  group: THREE.Group;
  ambientDust: THREE.Points;
  updatePalette: (wireHex: string) => void;
  update: (elapsed: number) => void;
  dispose: () => void;
}

/**
 * Generates a subtle radial gradient shadow / glow disc texture procedurally.
 */
function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.04,
    size / 2,
    size / 2,
    size * 0.5
  );
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.045)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds an architectural dark spatial reference plane: concentric polar rings,
 * faint hairline axes, elevated tick marks, and sparse ambient dust particles.
 */
export function createSpatialStage(dustScale = 1): SpatialStage {
  const group = new THREE.Group();
  const baseY = -3.35;

  const disposables: Array<{ dispose: () => void }> = [];
  const lineMaterials: THREE.LineBasicMaterial[] = [];

  // Subtle floor plane halo directly under the sculpture
  const glowTex = createRadialGlowTexture();
  disposables.push(glowTex);
  const haloGeo = new THREE.PlaneGeometry(24, 24);
  const haloMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0x3b4859,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = baseY - 0.02;
  group.add(haloMesh);
  disposables.push(haloGeo, haloMat);

  // Concentric polar rings
  const ringRadii = [2.2, 4.4, 6.6, 9.0, 11.8];
  const segments = 128;
  ringRadii.forEach((radius, idx) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xb9935a,
      transparent: true,
      opacity: idx === 1 || idx === 3 ? 0.16 : 0.085,
      depthWrite: false,
    });
    const line = new THREE.LineLoop(geo, mat);
    line.position.y = baseY;
    group.add(line);
    disposables.push(geo, mat);
    lineMaterials.push(mat);
  });

  // Radial angular guide spokes (every 30 degrees)
  const spokePositions: number[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const isMajor = i % 3 === 0;
    const inner = isMajor ? 0.35 : 2.2;
    const outer = isMajor ? 12.6 : 9.0;
    spokePositions.push(
      Math.cos(a) * inner,
      baseY,
      Math.sin(a) * inner,
      Math.cos(a) * outer,
      baseY,
      Math.sin(a) * outer
    );
  }
  const spokeGeo = new THREE.BufferGeometry();
  spokeGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(spokePositions, 3)
  );
  const spokeMat = new THREE.LineBasicMaterial({
    color: 0x8fa0b5,
    transparent: true,
    opacity: 0.085,
    depthWrite: false,
  });
  const spokes = new THREE.LineSegments(spokeGeo, spokeMat);
  group.add(spokes);
  disposables.push(spokeGeo, spokeMat);

  // Outer elevation ring ticks for architectural instrument feel
  const tickPositions: number[] = [];
  const tickCount = 72;
  for (let i = 0; i < tickCount; i++) {
    const a = (i / tickCount) * Math.PI * 2;
    const major = i % 6 === 0;
    const r0 = 6.6;
    const r1 = major ? 6.92 : 6.76;
    const h = major ? 0.14 : 0.05;
    tickPositions.push(
      Math.cos(a) * r0,
      baseY,
      Math.sin(a) * r0,
      Math.cos(a) * r1,
      baseY + h,
      Math.sin(a) * r1
    );
  }
  const tickGeo = new THREE.BufferGeometry();
  tickGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(tickPositions, 3)
  );
  const tickMat = new THREE.LineBasicMaterial({
    color: 0xb9935a,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(tickGeo, tickMat));
  disposables.push(tickGeo, tickMat);
  lineMaterials.push(tickMat);

  // Faint vertical datum axis in center
  const axisGeo = new THREE.BufferGeometry();
  axisGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([0, baseY, 0, 0, baseY + 1.0, 0], 3)
  );
  const axisMat = new THREE.LineBasicMaterial({
    color: 0xd0d7e2,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  group.add(new THREE.LineSegments(axisGeo, axisMat));
  disposables.push(axisGeo, axisMat);

  // Ambient spatial dust (spherical shell)
  const dustCount = Math.max(80, Math.round(340 * dustScale));
  const dustPos = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    // Deterministic pseudo-random distribution using golden ratio hash
    const u = ((i * 0.61803398875) % 1);
    const v = ((i * 0.38196601125 + 0.17) % 1);
    const w = ((i * 0.75487766624) % 1);
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 9.5 + w * 18;
    dustPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    dustPos[i * 3 + 1] = r * Math.cos(phi) * 0.75 + 1.0;
    dustPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({
    color: 0xd9e1ec,
    size: 0.085,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const ambientDust = new THREE.Points(dustGeo, dustMat);
  disposables.push(dustGeo, dustMat);

  return {
    group,
    ambientDust,
    updatePalette(wireHex: string) {
      const c = new THREE.Color(wireHex);
      lineMaterials.forEach((m) => m.color.copy(c));
      haloMat.color.copy(c).lerp(new THREE.Color(0x283240), 0.55);
    },
    update(elapsed: number) {
      ambientDust.rotation.y = elapsed * 0.015;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
