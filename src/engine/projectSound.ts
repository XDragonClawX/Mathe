import type { PerspectiveCamera, Vector3 } from 'three';

// Uses a scratch vector. The caller retains the original world coordinates.
export function projectSound(point: Vector3, camera: PerspectiveCamera) {
  const distance = point.distanceTo(camera.position);
  point.applyMatrix4(camera.matrixWorldInverse);
  const behind = point.z >= 0;
  point.applyMatrix4(camera.projectionMatrix);
  if (!Number.isFinite(point.x + distance)) return;
  return {
    pan: behind ? 0 : .8 * Math.tanh(point.x * 1.6),
    level: (behind ? .58 : 1) * (.44 + .56 / (1 + distance / 16)),
  };
}
