import * as THREE from 'three';

/** Lage und halbe Ausdehnung eines Modells, ohne Beschriftungen und Ausreißer */
export interface ModelExtent {
  center: THREE.Vector3;
  half: THREE.Vector3;
}

export interface FlightPath {
  center: THREE.Vector3;
  /** Flugrichtung durch das Modell */
  along: THREE.Vector3;
  /** Richtung, in die die Schleifen ausholen */
  side: THREE.Vector3;
  reach: number;
  swing: number;
  /** Seitlicher Abstand zur Mitte, damit Sterne und Kerne nicht das Bild füllen */
  miss: number;
}

const SAMPLES = 400;
const TAU = Math.PI * 2;
/** So viele Runden vor der Mitte beginnt die Kamera, sich umzudrehen */
const TURN_EARLY = 0.05;

export function measureExtent(group: THREE.Object3D): ModelExtent | null {
  const axes: number[][] = [[], [], []];
  const point = new THREE.Vector3();
  const instance = new THREE.Matrix4();
  group.updateMatrixWorld(true);
  group.traverseVisible((obj) => {
    const mesh = obj as THREE.InstancedMesh;
    const position = mesh.geometry?.getAttribute?.('position');
    if ((obj as THREE.Sprite).isSprite || obj.userData.hideInWireframe || !position) return;
    const drawn = mesh.geometry.index ? position.count : Math.min(position.count, mesh.geometry.drawRange.count);
    const total = drawn * (mesh.isInstancedMesh ? mesh.count : 1);
    const step = Math.max(1, Math.ceil(total / SAMPLES));
    for (let i = 0; i < total; i += step) {
      point.fromBufferAttribute(position, i % drawn);
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(Math.floor(i / drawn), instance);
        point.applyMatrix4(instance);
      }
      point.applyMatrix4(obj.matrixWorld);
      if (!Number.isFinite(point.x + point.y + point.z)) continue;
      axes[0].push(point.x);
      axes[1].push(point.y);
      axes[2].push(point.z);
    }
  });
  if (axes[0].length < 8) return null;
  const range = axes.map((list) => {
    list.sort((a, b) => a - b);
    return [list[Math.floor(list.length * 0.02)], list[Math.floor(list.length * 0.98)]];
  });
  const at = (pick: (low: number, high: number) => number) =>
    new THREE.Vector3(...(range.map(([a, b]) => pick(a, b)) as [number, number, number]));
  return { center: at((a, b) => (a + b) / 2), half: at((a, b) => (b - a) / 2) };
}

/**
 * Legt eine liegende Acht durch die Mitte des Modells: hinein, hindurch, in
 * einer Schleife zurück. null, wenn das Modell eine aufrechte Tafel ist.
 */
export function planFlight(extent: ModelExtent, camera: THREE.Vector3): FlightPath | null {
  const { center, half } = extent;
  const longest = Math.max(half.x, half.y, half.z);
  if (longest < 0.2 || half.z < longest * 0.06) return null;

  const view = camera.clone().sub(center);
  const flat = new THREE.Vector3(view.x, 0, view.z);
  if (flat.lengthSq() < 1e-4) flat.set(0, 0, 1);
  flat.normalize();
  const wide = Math.max(half.x, half.z);
  // Bei deutlich länglichen Modellen der Länge nach fliegen, sonst vom Betrachter aus
  if (wide > 1.6 * Math.min(half.x, half.z)) {
    if (half.x > half.z) flat.set(Math.sign(view.x) || 1, 0, 0.25 * (Math.sign(view.z) || 1));
    else flat.set(0.25 * (Math.sign(view.x) || 1), 0, Math.sign(view.z) || 1);
    flat.normalize();
  }
  // Hohe Modelle steil von oben nach unten, flache Scheiben schräg durchstoßen
  const tilt = half.y > 1.4 * wide ? 0.85 : 0.32;
  const along = flat.clone().multiplyScalar(Math.cos(tilt));
  along.y = Math.sin(tilt);
  const side = new THREE.Vector3(0, 1, 0).cross(flat).normalize();
  const width = Math.abs(side.x) * half.x + Math.abs(side.z) * half.z;
  return {
    center: center.clone(),
    along,
    side,
    reach: Math.max(longest * 1.25 + 1.5, view.length() * 0.55),
    swing: width * 0.7 + 0.8,
    miss: Math.min(0.9, width * 0.28),
  };
}

/** Ort und Blickrichtung. `turn` zählt Runden: 0 und 1 liegen außen, 0,25 und 0,75 in der Mitte. */
export function flightAt(path: FlightPath, turn: number, position: THREE.Vector3, gaze: THREE.Vector3): void {
  const even = turn * TAU;
  // Innen langsamer, außen zügiger
  const t = even + 0.38 * Math.sin(2 * even);
  const x = path.reach * Math.cos(t);
  const y = path.swing * Math.sin(2 * t) + path.miss * Math.sin(t);

  // Schon im Modell ruhig umdrehen, damit es nie aus dem Bild gerät, dann wieder hinein
  const slant = Math.atan2(2 * path.swing, path.reach);
  const halves = (turn + 0.25 + TURN_EARLY) * 2;
  const [start, around, end] = Math.floor(halves) % 2 === 0
    ? [-slant, Math.PI, Math.PI + slant]
    : [Math.PI + slant, 0, -slant];
  let toModel = Math.atan2(-y, -x);
  if (toModel < -Math.PI / 2) toModel += TAU;
  const phase = (halves % 1) / 2;
  const back = THREE.MathUtils.lerp(around, toModel, THREE.MathUtils.smoothstep(phase, 0.1, 0.24));
  const turned = THREE.MathUtils.lerp(start, back, THREE.MathUtils.smoothstep(phase, 0, 0.21));
  const look = THREE.MathUtils.lerp(turned, end, THREE.MathUtils.smoothstep(phase, 0.36, 0.47));

  position.copy(path.center).addScaledVector(path.along, x).addScaledVector(path.side, y);
  gaze.set(0, 0, 0).addScaledVector(path.along, Math.cos(look)).addScaledVector(path.side, Math.sin(look)).normalize();
}
