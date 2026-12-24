import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';

import type { Analysis2DState, Equation2DStats } from '../utils/equation2dStore';

export interface PiStats {
  estimate: number;
  total: number;
  inside: number;
  polygonN: number;
}

export interface DesiredCameraView {
  target: [number, number, number];
  distance: number;
}

export interface DragHandleSpec {
  id: string;
  label: string;
  position: [number, number, number];
  hitRadiusPx?: number;
  plane?: 'xy' | 'camera' | 'vertical';
}

export interface DragUpdateResult {
  values?: Record<string, number>;
  customFormula?: string;
  readout?: string;
}

export interface ActivePatternObject {
  group: THREE.Group;
  updateGeometry: (values: Record<string, number>, palette: PaletteConfig) => void;
  updatePalette: (palette: PaletteConfig, values: Record<string, number>) => void;
  updateFrame: (
    elapsed: number,
    delta: number,
    values: Record<string, number>,
    palette: PaletteConfig,
    playing: boolean
  ) => void;
  setBloomProgress?: (progress: number) => void;
  replayBloom?: () => void;
  setBloomLoop?: (loop: boolean) => void;
  setBloomSpeed?: (speed: number) => void;
  getBloomProgress?: () => number;
  /** Faktor für die Glow-Stärke, den das Modell gerade wünscht (1 = unverändert) */
  getBloomScale?: () => number;
  /** Fibonacci: Samen nach Spiralarm einfärben (0 = aus) */
  setSpiralMode?: (mode: 0 | 1 | 2) => void;
  /** Fibonacci: Erklärmodus „Samen für Samen“ */
  setStepExplain?: (active: boolean) => void;
  getStepExplain?: () => { seed: number; count: number; done: boolean } | null;
  audioInstances?: THREE.InstancedMesh;
  reportOrbits?: (emit: (phase: number, innerRate: number) => void) => void;
  getPiStats?: () => PiStats;
  resetPi?: () => void;
  getDesiredCameraView?: () => DesiredCameraView | null;
  /** true, solange das Modell flach ist und von vorn betrachtet werden soll */
  facesFront?: () => boolean;
  getEquation2DStats?: () => Equation2DStats;
  /** Live model-space landmarks for the guided lesson. */
  lessonPoints?: readonly THREE.Vector3[];
  lessonContours?: readonly (readonly THREE.Vector3[])[];
  seedPair?: () => readonly THREE.Vector3[];
  // Lesson coordinates stay in model space, independent of optional analysis overlays.
  getLessonAnchors?: () => Array<[number, number, number]>;
  getCalloutAnchors?: () => Array<[number, number, number]>;
  resetGrowth?: () => void;
  setAnalysis2D?: (next: Partial<Analysis2DState>) => void;
  /** Private example clock and standard formula while the guide is open. */
  setExample?: (active: boolean) => void;
  getDragHandles?: () => DragHandleSpec[];
  onDragHandle?: (
    handleId: string,
    localPoint: THREE.Vector3,
    isStart: boolean
  ) => DragUpdateResult | null;
  onDragEnd?: (handleId: string) => void;
  setWireframe?: (enabled: boolean, palette: PaletteConfig) => void;
  dispose: () => void;
}

// Reusable scratch objects to prevent per-frame allocations
export const _dummy = new THREE.Object3D();
export const _vecA = new THREE.Vector3();
export const _vecB = new THREE.Vector3();
export const _up = new THREE.Vector3(0, 1, 0);
export const _colA = new THREE.Color();
export const _colB = new THREE.Color();
export const _colC = new THREE.Color();
export const _colOut = new THREE.Color();

export function sampleGradient(
  t: number,
  palette: PaletteConfig,
  target: THREE.Color
): THREE.Color {
  const clamped = Math.max(0, Math.min(1, t));
  _colA.set(palette.core);
  _colB.set(palette.mid);
  _colC.set(palette.outer);
  if (clamped < 0.5) {
    target.copy(_colA).lerp(_colB, clamped * 2);
  } else {
    target.copy(_colB).lerp(_colC, (clamped - 0.5) * 2);
  }
  return target;
}

/**
 * Gibt alle GPU-Ressourcen eines Modells frei: Geometrien, Materialien und
 * die Instanzpuffer von InstancedMesh (die geometry.dispose() nicht erfasst).
 */
export function disposeObjectTree(group: THREE.Object3D): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const disposeMat = (m: THREE.Material | undefined) => {
    if (m && !seenMat.has(m)) {
      seenMat.add(m);
      m.dispose();
    }
  };
  group.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      (obj as THREE.InstancedMesh).dispose();
    }
    const anyObj = obj as THREE.Mesh & THREE.Line & THREE.Points;
    if (anyObj.geometry && !seenGeo.has(anyObj.geometry)) {
      seenGeo.add(anyObj.geometry);
      anyObj.geometry.dispose();
    }
    if (anyObj.material) {
      const mats = Array.isArray(anyObj.material)
        ? anyObj.material
        : [anyObj.material];
      mats.forEach((m) => disposeMat(m));
    }
  });
}

const WIREFRAME_VERT = /* glsl */ `
  #include <clipping_planes_pars_vertex>
  varying vec3 vWorldPos;
  varying float vCamDist;
  varying vec3 vTint;

  uniform vec3 uBaseColor;

  void main() {
    vTint = uBaseColor;
    #ifdef USE_COLOR
      vTint *= color;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint *= instanceColor;
    #endif

    vec4 localPos = vec4(position, 1.0);
    #ifdef USE_INSTANCING
      vec4 instPos = instanceMatrix * localPos;
      vec4 worldPos = modelMatrix * instPos;
      vec4 mvPosition = viewMatrix * worldPos;
    #else
      vec4 worldPos = modelMatrix * localPos;
      vec4 mvPosition = viewMatrix * worldPos;
    #endif

    vWorldPos = worldPos.xyz;
    vCamDist = length(cameraPosition - worldPos.xyz);
    #include <clipping_planes_vertex>
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const WIREFRAME_FRAG = /* glsl */ `
  #include <clipping_planes_pars_fragment>
  varying vec3 vWorldPos;
  varying float vCamDist;
  varying vec3 vTint;

  uniform float uTime;
  uniform float uBaseOpacity;
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uOuter;
  uniform float uIsLine;

  const float PHI = 1.61803398875;
  const float INV_PHI = 0.61803398875;

  void main() {
    #include <clipping_planes_fragment>
    // Multi-layered golden-ratio harmonic pulse traveling in 3D space
    float rad = length(vWorldPos);
    float angle = (abs(vWorldPos.x) + abs(vWorldPos.z) > 1e-4)
      ? atan(vWorldPos.z, vWorldPos.x)
      : 0.0;
    float radialWave = 0.5 + 0.5 * sin(rad * PHI * 1.15 - uTime * 1.18);
    float spiralWave = 0.5 + 0.5 * sin(
      angle * 2.0 + vWorldPos.y * PHI * 1.25 + uTime * INV_PHI * 1.55 + radialWave * PHI
    );
    float pulse = pow(max(0.0, mix(radialWave, spiralWave, INV_PHI)), 1.25);
    float crest = smoothstep(0.58, 0.99, pulse);

    // Distance-aware intensity & color shift around optimal orbital range
    float distNorm = clamp((vCamDist - 4.2) / 18.0, 0.0, 1.0);
    float nearBoost = mix(1.22, 0.58, distNorm);

    // Soft palette gradient guided by φ-wave and camera distance
    vec3 grad = mix(uOuter, uMid, smoothstep(0.05, 0.62, pulse));
    grad = mix(grad, uCore, clamp(crest * 0.78 + (1.0 - distNorm) * 0.24, 0.0, 1.0));

    // Blend mesh/vertex/instance tint seamlessly with the golden glow gradient
    vec3 col = mix(grad, vTint * (0.7 + 0.78 * pulse), 0.48);
    col += uCore * crest * (0.36 + 0.16 * uIsLine) * nearBoost;

    // Gentle additive attenuation so intersecting wireframe edges glow cleanly
    float densityScale = mix(0.62, 0.88, uIsLine);
    float alpha = clamp(
      uBaseOpacity * densityScale * (0.48 + 0.66 * pulse) * mix(1.12, 0.56, distNorm),
      0.06,
      0.95
    );

    gl_FragColor = vec4(col * mix(0.88, 1.18, nearBoost), alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createWireframeGlowMaterial(options: {
  baseColor: THREE.Color;
  vertexColors: boolean;
  opacity: number;
  side: THREE.Side;
  palette: PaletteConfig;
  isLine: boolean;
}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: WIREFRAME_VERT,
    fragmentShader: WIREFRAME_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uBaseOpacity: { value: options.opacity },
      uBaseColor: { value: options.baseColor.clone() },
      uCore: { value: new THREE.Color(options.palette.core) },
      uMid: { value: new THREE.Color(options.palette.mid) },
      uOuter: { value: new THREE.Color(options.palette.outer) },
      uIsLine: { value: options.isLine ? 1.0 : 0.0 },
    },
    vertexColors: options.vertexColors,
    wireframe: !options.isLine,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: options.side,
    clipping: true,
  });
}

// Mesh- und Linienmaterial bleiben Eigentum des Modells. Die Shader leben
// höchstens so lange wie das zugehörige Material, auch bei Geometriewechseln.
const wireVariants = new WeakMap<THREE.Material, Map<number, THREE.ShaderMaterial>>();

function wireMaterial(
  solid: THREE.Material & { color?: THREE.Color },
  line: boolean,
  override: number | undefined,
  palette: PaletteConfig,
  elapsed: number
): THREE.ShaderMaterial {
  let variants = wireVariants.get(solid);
  if (!variants) {
    const owned = new Map<number, THREE.ShaderMaterial>();
    variants = owned;
    wireVariants.set(solid, owned);
    function release() {
      solid.removeEventListener('dispose', release);
      wireVariants.delete(solid);
      for (const mat of owned.values()) mat.dispose();
      owned.clear();
    }
    solid.addEventListener('dispose', release);
  }
  // Ein Material kann für mehrere Objekte mit unterschiedlicher Deckkraft
  // verwendet werden. Animierte Materialwerte gehören nicht in den Schlüssel.
  const key = line ? -(2 + (override ?? -1)) : 2 + (override ?? -1);
  let wire = variants.get(key);
  const opacity = override ?? (line
    ? Math.min(1, solid.opacity + 0.25)
    : solid.transparent ? Math.max(0.5, solid.opacity) : 0.78);
  if (!wire) {
    wire = createWireframeGlowMaterial({
      baseColor: new THREE.Color(),
      vertexColors: solid.vertexColors,
      opacity, side: solid.side, palette, isLine: line,
    });
    variants.set(key, wire);
  }
  if (wire.side !== solid.side || wire.vertexColors !== solid.vertexColors ||
      wire.clippingPlanes?.length !== solid.clippingPlanes?.length) {
    wire.side = solid.side;
    wire.vertexColors = solid.vertexColors;
    wire.needsUpdate = true;
  }
  wire.clippingPlanes = solid.clippingPlanes;
  wire.clipShadows = solid.clipShadows;
  const u = wire.uniforms;
  u.uTime.value = elapsed;
  u.uBaseOpacity.value = opacity;
  if (solid.vertexColors) u.uBaseColor.value.setHex(0xffffff);
  else if (solid.color) u.uBaseColor.value.copy(solid.color);
  else u.uBaseColor.value.set(palette.core);
  if (wire.userData.palette !== palette) {
    u.uCore.value.set(palette.core);
    u.uMid.value.set(palette.mid);
    u.uOuter.value.set(palette.outer);
    wire.userData.palette = palette;
  }
  return wire;
}

/** Nur der synchrone Zeichenaufruf sieht die Shader. Modellcode benötigt
 * z. B. MeshStandardMaterial.color und .emissive auch im Drahtgittermodus. */
export function drawWireframe(
  group: THREE.Group,
  palette: PaletteConfig,
  elapsed: number,
  draw: () => void
): void {
  const changed: (THREE.Mesh | THREE.Line)[] = [];
  const originals: (THREE.Material | THREE.Material[])[] = [];
  const hidden: THREE.Object3D[] = [];
  try {
    group.traverseVisible((obj) => {
      if (obj.userData.hideInWireframe) {
        hidden.push(obj);
        obj.visible = false;
        return;
      }
      const line = Boolean((obj as THREE.Line).isLine);
      if (!line && !(obj as THREE.Mesh).isMesh) return;
      const item = obj as THREE.Mesh | THREE.Line;
      const solid = item.material;
      const override = item.userData.wireOpacity;
      changed.push(item);
      originals.push(solid);
      item.material = Array.isArray(solid)
        ? solid.map((mat) => wireMaterial(mat, line, override, palette, elapsed))
        : wireMaterial(solid, line, override, palette, elapsed);
    });
    draw();
  } finally {
    for (let i = 0; i < changed.length; i++) changed[i].material = originals[i];
    for (const obj of hidden) obj.visible = true;
  }
}
