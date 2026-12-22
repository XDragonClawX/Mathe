import { Matrix4, Vector3, type InstancedMesh, type Object3D } from 'three';

type Anchor = Object3D | [InstancedMesh, number] | null;

// Resolve only the requested landmarks. No mesh traversal and no new arrays per frame.
// Sparse slots intentionally retain their authored, model-space region.
export function trackLandmarks(group: Object3D, ...targets: Anchor[]) {
  const local = new Matrix4();
  const instance = new Matrix4();
  const position = new Vector3();
  const coordinates: Array<[number,number,number]> = [];
  return () => {
    local.copy(group.matrixWorld).invert();
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      if (!t) continue;
      const object = Array.isArray(t) ? t[0] : t;
      if (Array.isArray(t)) {
        const [mesh, index] = t;
        if (index >= mesh.count) {
          delete coordinates[i];
          continue;
        }
        mesh.getMatrixAt(index, instance);
        position.setFromMatrixPosition(instance);
      } else {
        position.set(0,0,0);
      }
      position.applyMatrix4(object.matrixWorld).applyMatrix4(local);
      const row = coordinates[i] ??= [0,0,0];
      row[0] = position.x;
      row[1] = position.y;
      row[2] = position.z;
    }
    return coordinates;
  };
}
