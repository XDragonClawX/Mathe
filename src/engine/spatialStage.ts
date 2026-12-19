import * as THREE from 'three';

export interface SpatialStage {
  group: THREE.Group;
  updatePalette: (wireHex: string) => void;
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
 * faint hairline axes, and elevated tick marks.
 */
export function createSpatialStage(): SpatialStage {
  const group = new THREE.Group();
  const baseY = -3.35;

  const disposables: Array<{ dispose: () => void }> = [];


  // Subtle floor plane halo directly under the sculpture
  const glowTex = createRadialGlowTexture();
  disposables.push(glowTex);
  const haloGeo = new THREE.PlaneGeometry(24, 24);
  const haloMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0x3b4859,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.rotation.x = -Math.PI / 2;
  haloMesh.position.y = baseY - 0.02;
  group.add(haloMesh);
  disposables.push(haloGeo, haloMat);

  // One line draw for the whole reference frame. Alpha is per vertex, so the
  // edges fade without extra meshes. These are scene units, not model data.
  const positions: number[] = [];
  const colors: number[] = [];
  function segment(x: number, y: number, z: number, u: number, v: number, w: number,
                   strength: number, end = strength) {
    positions.push(x, baseY + y, z, u, baseY + v, w);
    colors.push(1, 1, 1, strength, 1, 1, 1, end);
  }
  for (const radius of [2.2, 4.4, 6.6, 8.8]) {
    const strength = radius === 4.4 ? 0.11 : radius === 8.8 ? 0.04 : 0.067;
    for (let i = 0; i < 144; i++) {
      const a = i * Math.PI / 72;
      const b = (i + 1) * Math.PI / 72;
      segment(radius * Math.cos(a), 0, radius * Math.sin(a),
              radius * Math.cos(b), 0, radius * Math.sin(b), strength);
    }
  }
  for (const sign of [-1, 1]) {
    segment(0, 0, 0, 12 * sign, 0, 0, 0.24, 0);
    segment(0, 0, 0, 0, 0, 12 * sign, 0.24, 0);
    for (let i = 1; i <= 8; i++) {
      const d = i * sign;
      const h = i % 2 ? 0.058 : 0.095;
      segment(d, 0, -h, d, 0, h, 0.17);
      segment(-h, 0, d, h, 0, d, 0.17);
    }
  }
  segment(0, 0, 0, 0, 3.35, 0, 0.27, 0);
  for (let y = 0.5; y < 3; y += 0.5) segment(-0.06, y, 0, 0.06, y, 0, 0.21 - y * 0.06);
  for (let i = 0; i < 72; i++) {
    const a = i * Math.PI / 36;
    const x = Math.cos(a), z = Math.sin(a);
    const r = i % 6 === 0 ? 6.88 : 6.73;
    segment(6.6 * x, 0, 6.6 * z, r * x, 0, r * z, i % 6 === 0 ? 0.25 : 0.13);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  const mat = new THREE.LineBasicMaterial({
    vertexColors: true, transparent: true, depthWrite: false,
  });
  group.add(new THREE.LineSegments(geo, mat));
  disposables.push(geo, mat);

  return {
    group,
    updatePalette(wireHex: string) {
      const c = new THREE.Color(wireHex);
      mat.color.copy(c).lerp(new THREE.Color(0x9caec6), 0.45);
      haloMat.color.copy(c).lerp(new THREE.Color(0x283240), 0.55);
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
