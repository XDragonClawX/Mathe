/** Eine Etappe einer Kamerafahrt. Fehlende Angaben kommen aus der Startansicht des Modells. */
export interface CameraMove {
  /** Blickrichtung in Grad: 0 = von vorn, 90 = von rechts */
  angle?: number;
  /** Höhe über dem Horizont in Grad: 0 = waagerecht, 90 = von oben */
  tilt?: number;
  /** Abstand im Verhältnis zur Startansicht: 0,5 = halb so weit weg */
  zoom?: number;
  /** Punkt, auf den die Kamera schaut */
  target?: [number, number, number];
  /** Dauer in Sekunden */
  seconds: number;
}

export interface CameraPose {
  theta: number;
  phi: number;
  radius: number;
  target: [number, number, number];
}

const RAD = Math.PI / 180;

export function poseOf(
  move: CameraMove,
  position: readonly [number, number, number],
  target: readonly [number, number, number]
): CameraPose {
  const [x, y, z] = position.map((n, i) => n - target[i]);
  const radius = Math.hypot(x, y, z);
  return {
    theta: move.angle === undefined ? Math.atan2(x, z) : move.angle * RAD,
    phi: move.tilt === undefined ? Math.acos(y / radius) : (90 - move.tilt) * RAD,
    radius: radius * (move.zoom ?? 1),
    target: move.target ?? [target[0], target[1], target[2]],
  };
}

/** Weiches Anfahren und Abbremsen */
function ease(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function mixPoses(from: CameraPose, to: CameraPose, progress: number): CameraPose {
  const k = ease(Math.max(0, Math.min(1, progress)));
  const mix = (a: number, b: number) => a + (b - a) * k;
  const tau = Math.PI * 2;
  // Immer den kürzeren Weg um das Modell nehmen
  const turn = ((((to.theta - from.theta + Math.PI) % tau) + tau) % tau) - Math.PI;
  return {
    theta: from.theta + turn * k,
    phi: mix(from.phi, to.phi),
    // Gleichmäßiger Zoom: Verhältnis statt Differenz
    radius: from.radius * (to.radius / from.radius) ** k,
    target: [
      mix(from.target[0], to.target[0]),
      mix(from.target[1], to.target[1]),
      mix(from.target[2], to.target[2]),
    ],
  };
}
