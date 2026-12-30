import type { FilmStage } from './filmStage';
import type { LiveListener, LiveStrands } from './liveStrands';
import { hasLiveMath } from '../patterns/liveIds';
import { createWorldBackdrop } from './worldBackdrop';
import { mixPoses, poseOf, type CameraMove, type CameraPose } from './cameraPath';
import { FlightPath, flightAt, measureExtent, planFlight } from './wireFlight';
import { worldFor } from '../patterns/worlds';
import { projectSound } from './projectSound';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { is2DPattern } from '../patterns/categories';
import {
  PALETTES,
  PaletteConfig,
  PaletteId,
  PATTERN_MAP,
  PatternId,
  sanitizePatternValues,
} from '../patterns/types';
import {
  DEFAULT_ANALYSIS_2D,
  type Analysis2DState,
  type Equation2DStats,
} from '../utils/equation2dStore';
import {
  ActivePatternObject,
  drawWireframe,
  createPatternObjectSyncIfReady,
  DragHandleSpec,
  DragUpdateResult,
  loadPatternPack,
  PiStats,
} from './patternBuilders';
import {
  CelestialRadianceRig,
  createCelestialRadianceRig,
} from './celestialRadiance';
import { detectDeviceQuality, DeviceQualityProfile } from './deviceTier';
import { MeasurementResult, MeasureTool } from './measureTool';
import type { ParticleField } from './particleField';
import type { QuantumStormLayer } from './quantumStorm';
import { AxesCross, createAxesCross } from './axesCross';
import { createSpatialStage, SpatialStage } from './spatialStage';
import { buildGenericPickItem, PickedItem } from './pickInspector';
import {
  Factor3DOverlay,
  FactorBarHit,
  FactorOverlayConfig,
  FactorOverlayMode,
} from './factor3DOverlay';

export type CameraPreset = 'default' | 'top' | 'front' | 'side' | 'close';
export type {
  FactorBarHit,
  FactorOverlayConfig,
  FactorOverlayMode,
  MeasurementResult,
  PickedItem,
};

export interface BloomConfig {
  enabled: boolean;
  strength: number;
  radius: number;
  threshold: number;
  exposure: number;
}

export const DEFAULT_WIREFRAME = true;

export const DEFAULT_BLOOM_CONFIG: BloomConfig = {
  enabled: true,
  strength: 0.35,
  radius: 0.48,
  threshold: 0.38,
  exposure: 1.15,
};

export type ClipAxis = 'x' | 'y' | 'z';

export interface ClippingConfig {
  enabled: boolean;
  axis: ClipAxis;
  offset: number;
  inverted: boolean;
}

export const DEFAULT_CLIPPING_CONFIG: ClippingConfig = {
  enabled: false,
  axis: 'x',
  offset: 0,
  inverted: false,
};

export interface DragHudState {
  active: boolean;
  label: string;
  readout?: string;
  screenX: number;
  screenY: number;
}

export interface SceneCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onWebGLUnavailable?: () => void;
  /** Ein Modell konnte nicht geladen werden ('load') oder ist beim Zeichnen abgestürzt ('runtime'). */
  onPatternError?: (id: PatternId, kind: 'load' | 'runtime') => void;
  onProjectAnchors?: (
    points: Array<{
      x: number;
      y: number;
      z?: number;
      wx?: number;
      wy?: number;
      wz?: number;
      visible: boolean;
    }>
  ) => void;
  onBloomChange?: (progress: number) => void;
  onAudioFrame?: () => void;
  onOrbitPhase?: (phase: number, innerRate: number) => void;
  /** Fibonacci-Erklärmodus: aktueller Samen, null wenn aus */
  onStepExplainChange?: (
    state: { seed: number; count: number; done: boolean } | null
  ) => void;
  onPiUpdate?: (stats: PiStats) => void;
  on2DUpdate?: (stats: Equation2DStats) => void;
  onMeasurementChange?: (result: MeasurementResult) => void;
  onInteractiveUpdate?: (update: DragUpdateResult) => void;
  onDragStateChange?: (state: DragHudState | null) => void;
  onPickItem?: (item: PickedItem | null) => void;
  onPickFactorBar?: (hit: FactorBarHit) => void;
}

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class MathSceneController {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private outputPass: OutputPass | null = null;
  private bloomConfig: BloomConfig = { ...DEFAULT_BLOOM_CONFIG };
  private scene: THREE.Scene;
  private environmentTarget: THREE.WebGLRenderTarget | null = null;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private stage: SpatialStage;
  private axesCross: AxesCross;
  private particles?: ParticleField;
  private celestialRadiance: CelestialRadianceRig;
  private quantumStorm?: QuantumStormLayer;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private activePattern: ActivePatternObject | null = null;
  private currentPatternId: PatternId;
  private currentPalette: PaletteConfig;
  private currentValues: Record<string, number>;
  private playing: boolean;
  private wireframe = DEFAULT_WIREFRAME;
  private clippingConfig: ClippingConfig = { ...DEFAULT_CLIPPING_CONFIG };
  private clipPlane = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 0);
  private clipGuideGroup: THREE.Group;
  private clipGuideFillMat: THREE.MeshBasicMaterial;
  private clipGuideLineMat: THREE.LineBasicMaterial;
  private measureTool: MeasureTool;
  private pickRaycaster = new THREE.Raycaster();
  private pickNdc = new THREE.Vector2();
  private pickIndicator: THREE.Group;
  private pickRingMat: THREE.MeshBasicMaterial;
  private pickCoreMat: THREE.MeshBasicMaterial;
  private factorOverlay: Factor3DOverlay;
  private pointerDownPos: { x: number; y: number } | null = null;
  private autoOrbit = true;
  private isUserDragging = false;
  private orbitResumeDelay = 0;
  private isSoftwareGl: boolean;
  private quality: DeviceQualityProfile;
  private prefersReducedMotion: boolean;
  private reducedMotionMq: MediaQueryList | null = null;
  private bloomLoop = false;
  private bloomSpeed = 1.0;
  private lastBloomEmit = -1;
  private lastBloomEmitTime = 0;
  private spiralMode: 0 | 1 | 2 = 0;
  private patternBloomScale = 1;
  private lastStepKey = '';
  private lastPiEmitTime = 0;
  private lastPiEmitTotal = -1;
  private last2DEmitTime = 0;
  private gridVisibleFlag = true;
  private axesVisibleFlag = false;
  private analysis2DState: Partial<Analysis2DState> = {
    showTangent: DEFAULT_ANALYSIS_2D.showTangent,
    animateTangent: DEFAULT_ANALYSIS_2D.animateTangent,
    tangentSpeed: DEFAULT_ANALYSIS_2D.tangentSpeed,
    showIntegral: DEFAULT_ANALYSIS_2D.showIntegral,
  };
  private mapOpen = false;
  private examplePlaying: boolean | null = null;
  private backdrop: ReturnType<typeof createWorldBackdrop>;
  private backdropVisible = true;
  private film: FilmStage | null = null;
  private filmToken = 0;
  private renderPass: RenderPass | null = null;
  private live: LiveStrands | null = null;
  private liveListener: LiveListener | null = null;
  private createLive: typeof import('./liveStrands').createLiveStrands | null = null;
  private worldBloom = 1;
  private userOverrode2DZoom = false;
  private defaultFog = new THREE.FogExp2(0x07090e, 0.022);

  private calloutAnchors: THREE.Vector3[] = [];
  private _projVec = new THREE.Vector3();
  private _orbitOffset = new THREE.Vector3();
  private _orbitSpherical = new THREE.Spherical();

  // Second-order spherical spring-physics camera transition state
  private camTransitionActive = false;
  private _curTarget = new THREE.Vector3();
  private _goalTarget = new THREE.Vector3();
  private _targetVel = new THREE.Vector3();
  private _curOffset = new THREE.Vector3();
  private _goalOffset = new THREE.Vector3();
  private _curSph = new THREE.Spherical();
  private _goalSph = new THREE.Spherical();
  private camSphVelRadius = 0;
  private camSphVelPhi = 0;
  private camSphVelTheta = 0;
  private currentAutoOrbitRate = 0;

  private frameId = 0;
  private pendingFence: WebGLSync | null = null;
  private disposed = false;
  private contextLost = false;
  private lastTime = 0;
  private elapsed = 0;
  private renderRequested = true;
  private frameScheduled = false;
  private initialized = false;
  private isTicking = false;
  private tabHidden =
    typeof document !== 'undefined' && document.visibilityState === 'hidden';
  private mountToken = 0;
  private tickErrorStreak = 0;
  /** Kamera-Faktor für schmale Bildschirme (Hochformat), siehe computeFramingScale */
  private framingScale = 1;
  private fpsAccumTime = 0;
  private fpsFrameCount = 0;
  private adaptiveDowngraded = false;

  // Pixels the scene sits right of center, to stay clear of the left column
  private viewShift = 0;
  private viewShiftGoal = 0;
  /** 0 bis 1: wie weit das Bild einer Karte am oberen Rand ausweicht */
  private topInset = 0;
  private topInsetGoal = 0;

  private dragIndicator: THREE.Group;
  private dragRingMat: THREE.MeshBasicMaterial;
  private dragCoreMat: THREE.MeshBasicMaterial;
  private hoveredHandleId: string | null = null;
  private guidedHandleId: string | null = null;
  private activeDragHandle: DragHandleSpec | null = null;
  private activeDragPointerId: number | null = null;
  private activeDragPlane = new THREE.Plane();
  private dragRaycaster = new THREE.Raycaster();
  private _dragNdc = new THREE.Vector2();
  private _dragHitWorld = new THREE.Vector3();
  private _dragHitLocal = new THREE.Vector3();
  private _dragHandleWorld = new THREE.Vector3();
  private _dragInvMatrix = new THREE.Matrix4();
  private _dragNormal = new THREE.Vector3();
  private lastDragReadout: string | undefined;

  private resizeObserver: ResizeObserver;
  private callbacks: SceneCallbacks;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;
  private handleControlsStart: () => void;
  private handleControlsEnd: () => void;
  private handleControlsChange: () => void;
  private handleVisibilityChange: () => void;
  private handleReducedMotionChange: (e: MediaQueryListEvent) => void;
  private handlePointerMove: (e: PointerEvent) => void;
  private handlePointerDown: (e: PointerEvent) => void;
  private handlePointerUp: (e: PointerEvent) => void;
  private handlePointerLeave: () => void;

  constructor(
    container: HTMLElement,
    initialPattern: PatternId,
    initialValues: Record<string, number>,
    initialPaletteId: PaletteId,
    initialPlaying: boolean,
    callbacks: SceneCallbacks = {}
  ) {
    this.container = container;
    this.currentPatternId = initialPattern;
    this.currentValues = { ...initialValues };
    this.currentPalette = PALETTES[initialPaletteId];
    this.playing = initialPlaying;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.quality = detectDeviceQuality(this.isSoftwareGl);
    this.reducedMotionMq = window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
    this.prefersReducedMotion = Boolean(this.reducedMotionMq?.matches);

    if (this.quality.disableBloomByDefault) {
      this.bloomConfig.enabled = false;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.scene = new THREE.Scene();
    this.backdrop = createWorldBackdrop(this.quality.tier === 'eco');
    this.backdrop.resize(width / height);
    this.scene.fog = is2DPattern(initialPattern) ? null : this.defaultFog;

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    const pDef = PATTERN_MAP[initialPattern];
    this.framingScale = MathSceneController.computeFramingScale(width, height);
    this.defaultFog.density = 0.022 / this.framingScale;
    this.camera.position
      .set(...pDef.cameraPosition)
      .sub(new THREE.Vector3(...pDef.cameraTarget))
      .multiplyScalar(this.framingScale)
      .add(new THREE.Vector3(...pDef.cameraTarget));

    const targetDpr = Math.min(window.devicePixelRatio || 1, this.quality.maxDpr);
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.quality.tier !== 'eco',
      powerPreference:
        this.quality.tier === 'eco' ? 'low-power' : 'high-performance',
    });
    this.renderer.localClippingEnabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.bloomConfig.exposure;
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    // Hardware-WebGL HDR Post-Processing Composer (Bloom + ACES Output)
    if (!this.isSoftwareGl) {
      const pixelRatio = this.renderer.getPixelRatio();
      const rt = new THREE.WebGLRenderTarget(
        Math.max(1, Math.floor(width * pixelRatio)),
        Math.max(1, Math.floor(height * pixelRatio)),
        {
          type: THREE.HalfFloatType,
          samples: this.renderer.capabilities.isWebGL2
            ? this.quality.msaaSamples
            : 0,
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
      this.renderPass = new RenderPass(this.scene, this.camera);
      this.composer.addPass(this.renderPass);

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        this.effectiveBloomStrength(width, height),
        this.effectiveBloomRadius(width, height),
        this.bloomConfig.threshold
      );
      this.bloomPass.enabled =
        this.bloomConfig.enabled && this.bloomConfig.strength > 0.001;
      this.composer.addPass(this.bloomPass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    // Zero-dependency procedural studio environment reflections for metallic forms
    this.buildEnvironment();

    // Balanced three-point warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xaabbd1, 0x161922, 0.72);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight(this.currentPalette.keyLight, 2.2);
    this.keyLight.position.set(8, 12, 9);
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(this.currentPalette.rimLight, 1.35);
    this.rimLight.position.set(-9, 5, -8);
    this.scene.add(this.rimLight);

    const fillLight = new THREE.DirectionalLight(0x6e7b8f, 0.55);
    fillLight.position.set(-6, -4, 7);
    this.scene.add(fillLight);

    // Architectural spatial reference stage
    this.stage = createSpatialStage();
    this.stage.updatePalette(this.currentPalette.wire);
    this.scene.add(this.stage.group);

    // Toggleable 3D coordinate axes cross (X red, Y green, Z blue)
    this.axesCross = createAxesCross();
    this.axesCross.group.visible = false;
    this.scene.add(this.axesCross.group);

    // Dynamic center point lights & volumetric god-rays for celestial models
    this.celestialRadiance = createCelestialRadianceRig(this.currentPalette);
    this.scene.add(this.celestialRadiance.coreLight);
    this.scene.add(this.celestialRadiance.coronaLight);
    this.scene.add(this.celestialRadiance.godRayGroup);

    // 3D cross-section guide plane
    this.clipGuideGroup = new THREE.Group();
    const guidePlaneGeo = new THREE.PlaneGeometry(7.0, 7.0);
    this.clipGuideFillMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.currentPalette.accentHex),
      transparent: true,
      opacity: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const guideFill = new THREE.Mesh(guidePlaneGeo, this.clipGuideFillMat);
    const guideEdgeGeo = new THREE.EdgesGeometry(guidePlaneGeo);
    this.clipGuideLineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.currentPalette.accentHex),
      transparent: true,
      opacity: 0.65,
    });
    const guideOutline = new THREE.LineSegments(guideEdgeGeo, this.clipGuideLineMat);
    this.clipGuideGroup.add(guideFill, guideOutline);
    this.clipGuideGroup.visible = false;
    this.scene.add(this.clipGuideGroup);
    this.updateClipPlaneAndGuide();

    // Interactive 3D point-to-point distance & angle measurement tool
    this.measureTool = new MeasureTool(this.currentPalette);
    this.scene.add(this.measureTool.group);

    // Subtle glowing selection reticle marking clicked 3D elements
    this.pickIndicator = new THREE.Group();
    const pickRingGeo = new THREE.RingGeometry(0.18, 0.24, 32);
    this.pickRingMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffd166'),
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const pickRing = new THREE.Mesh(pickRingGeo, this.pickRingMat);
    pickRing.renderOrder = 22;
    const pickCoreGeo = new THREE.SphereGeometry(0.055, 12, 10);
    this.pickCoreMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#ffffff'),
      transparent: true,
      opacity: 0.96,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const pickCore = new THREE.Mesh(pickCoreGeo, this.pickCoreMat);
    pickCore.renderOrder = 23;
    this.pickIndicator.add(pickRing, pickCore);
    this.pickIndicator.visible = false;
    this.scene.add(this.pickIndicator);

    // Interactive floating 3D prime-factor / divisor bar chart above picked point
    this.factorOverlay = new Factor3DOverlay();
    this.scene.add(this.factorOverlay.group);

    // Subtle distance-invariant highlight ring for interactive 2D/3D drag handles
    this.dragIndicator = new THREE.Group();
    const dragRingGeo = new THREE.RingGeometry(0.95, 1.32, 32);
    this.dragRingMat = new THREE.MeshBasicMaterial({
      color: this.currentPalette.accentHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    });
    const dragCoreGeo = new THREE.SphereGeometry(0.36, 16, 14);
    this.dragCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      depthTest: false,
      depthWrite: false,
    });
    const dragRing = new THREE.Mesh(dragRingGeo, this.dragRingMat);
    const dragCore = new THREE.Mesh(dragCoreGeo, this.dragCoreMat);
    this.dragIndicator.add(dragRing, dragCore);
    this.dragIndicator.renderOrder = 12;
    this.dragIndicator.visible = false;
    this.scene.add(this.dragIndicator);

    // Smooth OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 2.4;
    this.controls.maxDistance = 28 * this.framingScale;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.target.set(...pDef.cameraTarget);
    this.controls.update();

    // Cancel automated camera transition & yield auto-orbit when user interacts
    this.handleControlsStart = () => {
      this.journey = null;
      this.cancelCameraTransition();
      this.currentAutoOrbitRate = 0;
      this.isUserDragging = true;
      if (is2DPattern(this.currentPatternId)) {
        this.userOverrode2DZoom = true;
      }
      this.orbitResumeDelay = 1.6;
      this.requestRender();
    };
    this.handleControlsEnd = () => {
      this.isUserDragging = false;
      this.orbitResumeDelay = 1.6;
      this.requestRender();
    };
    this.handleControlsChange = () => {
      if (!this.isTicking) {
        this.requestRender();
      }
    };
    this.controls.addEventListener('start', this.handleControlsStart);
    this.controls.addEventListener('end', this.handleControlsEnd);
    this.controls.addEventListener('change', this.handleControlsChange);

    // Pause loop cleanly when browser tab is hidden & adapt when reduced-motion changes
    this.handleVisibilityChange = () => {
      this.tabHidden = document.visibilityState === 'hidden';
      if (this.tabHidden) {
        this.stopLoop();
      } else {
        this.lastTime = performance.now();
        this.requestRender();
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibilityChange);
    }
    this.handleReducedMotionChange = (e: MediaQueryListEvent) => {
      this.prefersReducedMotion = e.matches;
      if (this.prefersReducedMotion) {
        this.cancelCameraTransition();
      }
      this.requestRender();
    };
    this.reducedMotionMq?.addEventListener(
      'change',
      this.handleReducedMotionChange
    );

    // Pointer velocity tracking + priority interactive handle hover & drag
    const toNdc = (e: PointerEvent): [number, number] | null => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      return [
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      ];
    };

    const hitTestHandle = (
      clientX: number,
      clientY: number,
      isTouch: boolean
    ): DragHandleSpec | null => {
      if (this.measureTool.isEnabled() || this.examplePlaying !== null) return null;
      const handles = this.activePattern?.getDragHandles?.();
      if (!handles || handles.length === 0) return null;
      const rect = this.renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const groupMatrix = this.activePattern?.group.matrixWorld;
      let best: DragHandleSpec | null = null;
      let bestDist = Infinity;

      for (const h of handles) {
        this._dragHandleWorld.set(h.position[0], h.position[1], h.position[2]);
        if (groupMatrix) {
          this._dragHandleWorld.applyMatrix4(groupMatrix);
        }
        this._projVec.copy(this._dragHandleWorld).project(this.camera);
        if (this._projVec.z < -1 || this._projVec.z > 1) continue;
        const sx = (this._projVec.x * 0.5 + 0.5) * rect.width;
        const sy = (-this._projVec.y * 0.5 + 0.5) * rect.height;
        const dist = Math.hypot(px - sx, py - sy);
        const radius = (h.hitRadiusPx ?? 24) + (isTouch ? 12 : 0);
        if (dist <= radius && dist < bestDist) {
          bestDist = dist;
          best = h;
        }
      }
      return best;
    };

    const applyDragAtPointer = (e: PointerEvent, isStart: boolean) => {
      if (!this.activeDragHandle || !this.activePattern?.onDragHandle) return;
      const ndc = toNdc(e);
      if (!ndc) return;
      this._dragNdc.set(ndc[0], ndc[1]);
      this.dragRaycaster.setFromCamera(this._dragNdc, this.camera);
      if (!this.dragRaycaster.ray.intersectPlane(this.activeDragPlane, this._dragHitWorld)) {
        return;
      }
      this._dragHitLocal.copy(this._dragHitWorld);
      this._dragInvMatrix.copy(this.activePattern.group.matrixWorld).invert();
      this._dragHitLocal.applyMatrix4(this._dragInvMatrix);

      const res = this.activePattern.onDragHandle(
        this.activeDragHandle.id,
        this._dragHitLocal,
        isStart
      );
      if (res) {
        // Beim Ziehen können mehrere Pixel denselben gerundeten Wert ergeben.
        // Dann die Geometrie dieser beiden Modelle nicht erneut aufbauen.
        const sameStep = (this.currentPatternId === 'hyperboloid' || this.currentPatternId === 'kepler')
          && res.values && Object.entries(res.values).every(([k, v]) => this.currentValues[k] === v);
        if (res.values && !sameStep) {
          this.currentValues = sanitizePatternValues(this.currentPatternId, {
            ...this.currentValues,
            ...res.values,
          });
        }
        if (!sameStep) {
          this.guardPattern('drag', (p) => p.updateGeometry(this.currentValues, this.currentPalette));
          this.callbacks.onInteractiveUpdate?.(res);
        }
        if (res.readout !== undefined) {
          this.lastDragReadout = res.readout;
        }
      }
      this.callbacks.onDragStateChange?.({
        active: true,
        label: this.activeDragHandle.label,
        readout: this.lastDragReadout,
        screenX: e.clientX,
        screenY: e.clientY,
      });
      this.requestRender();
    };

    const finishDrag = (e?: PointerEvent) => {
      if (!this.activeDragHandle) return;
      const endedId = this.activeDragHandle.id;
      this.activeDragHandle = null;
      if (
        this.activeDragPointerId !== null &&
        this.renderer.domElement.hasPointerCapture?.(this.activeDragPointerId)
      ) {
        try {
          this.renderer.domElement.releasePointerCapture(this.activeDragPointerId);
        } catch {
          // Ignore if already released
        }
      }
      this.activeDragPointerId = null;
      this.controls.enabled = true;
      this.isUserDragging = false;
      this.activePattern?.onDragEnd?.(endedId);
      this.lastDragReadout = undefined;
      this.callbacks.onDragStateChange?.(null);

      if (e) {
        const hover = hitTestHandle(e.clientX, e.clientY, e.pointerType === 'touch');
        this.hoveredHandleId = hover?.id ?? null;
        this.renderer.domElement.style.cursor = this.measureTool.isEnabled()
          ? 'crosshair'
          : hover
            ? 'grab'
            : '';
      } else {
        this.hoveredHandleId = null;
        this.renderer.domElement.style.cursor = this.measureTool.isEnabled()
          ? 'crosshair'
          : '';
      }
      this.requestRender();
    };

    this.handlePointerMove = (e: PointerEvent) => {
      if (this.activeDragHandle) {
        if (e.pointerId === this.activeDragPointerId) applyDragAtPointer(e, false);
        return;
      }

      const ndc = toNdc(e);
      if (ndc) {
        this.quantumStorm?.onPointerMove(ndc[0], ndc[1], this.camera, this.controls.target);
        if (this.quantumStorm && !this.prefersReducedMotion) {
          this.requestRender();
        }
      }

      const hover = hitTestHandle(e.clientX, e.clientY, e.pointerType === 'touch');
      const nextId = hover?.id ?? null;
      if (nextId !== this.hoveredHandleId) {
        this.hoveredHandleId = nextId;
        this.renderer.domElement.style.cursor = this.measureTool.isEnabled()
          ? 'crosshair'
          : hover
            ? 'grab'
            : '';
        if (hover) {
          this.callbacks.onDragStateChange?.({
            active: false,
            label: hover.label,
            screenX: e.clientX,
            screenY: e.clientY,
          });
        } else {
          this.callbacks.onDragStateChange?.(null);
        }
        this.requestRender();
      } else if (hover) {
        this.callbacks.onDragStateChange?.({
          active: false,
          label: hover.label,
          screenX: e.clientX,
          screenY: e.clientY,
        });
      }
    };

    this.handlePointerDown = (e: PointerEvent) => {
      if (this.activeDragHandle) return;
      if (e.button === 0) {
        const hit = hitTestHandle(e.clientX, e.clientY, e.pointerType === 'touch');
        if (hit && this.activePattern?.onDragHandle) {
          e.stopImmediatePropagation();
          this.journey = null;
          this.cancelCameraTransition();
          this.activeDragHandle = hit;
          this.hoveredHandleId = hit.id;
          this.activeDragPointerId = e.pointerId;
          this.controls.enabled = false;
          this.isUserDragging = true;
          this.renderer.domElement.style.cursor = 'grabbing';
          try {
            this.renderer.domElement.setPointerCapture?.(e.pointerId);
          } catch {
            // Synthetic events may not carry active pointer ids
          }

          this._dragHandleWorld.set(hit.position[0], hit.position[1], hit.position[2]);
          this._dragHandleWorld.applyMatrix4(this.activePattern.group.matrixWorld);

          if (hit.plane === 'xy') {
            this._dragNormal.set(0, 0, 1);
          } else if (hit.plane === 'vertical') {
            this._dragNormal
              .copy(this.camera.position)
              .sub(this._dragHandleWorld)
              .setY(0);
            if (this._dragNormal.lengthSq() < 1e-4) this._dragNormal.set(0, 0, 1);
            this._dragNormal.normalize();
          } else {
            this.camera.getWorldDirection(this._dragNormal).negate();
          }
          this.activeDragPlane.setFromNormalAndCoplanarPoint(
            this._dragNormal,
            this._dragHandleWorld
          );
          applyDragAtPointer(e, true);
          return;
        }
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
      }
      const ndc = toNdc(e);
      if (ndc) {
        this.quantumStorm?.onPointerImpulse(ndc[0], ndc[1], this.camera, this.controls.target);
        if (this.quantumStorm && !this.prefersReducedMotion) {
          this.requestRender();
        }
      }
    };

    this.handlePointerUp = (e: PointerEvent) => {
      if (this.activeDragHandle) {
        if (e.pointerId === this.activeDragPointerId) finishDrag(e);
        return;
      }
      if (e.button !== 0 || !this.pointerDownPos) return;
      const moved = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      this.pointerDownPos = null;
      if (moved < 5 && this.measureTool.isEnabled()) {
        const ndc = toNdc(e);
        if (
          ndc &&
          this.measureTool.pickPoint(
            ndc[0],
            ndc[1],
            this.camera,
            this.activePattern?.group ?? null
          )
        ) {
          this.callbacks.onMeasurementChange?.(this.measureTool.getResult());
          this.requestRender();
        }
      } else if (moved < 5 && !this.live && !this.measureTool.isEnabled() && this.activePattern?.group) {
        const ndc = toNdc(e);
        if (ndc) {
          this.pickNdc.set(ndc[0], ndc[1]);
          this.pickRaycaster.setFromCamera(this.pickNdc, this.camera);

          // Check clicks on interactive floating 3D factor/divisor bars first
          if (this.factorOverlay.group.visible) {
            const barHits = this.pickRaycaster.intersectObject(
              this.factorOverlay.group,
              true
            );
            for (const bh of barHits) {
              const meta = bh.object.userData?.factorBarHit as FactorBarHit | undefined;
              if (meta) {
                this.factorOverlay.highlightBar(meta.barValue);
                this.callbacks.onPickFactorBar?.(meta);
                this.requestRender();
                return;
              }
            }
          }

          const hits = this.pickRaycaster.intersectObject(this.activePattern.group, true);
          let resolved: PickedItem | null = null;
          let fallbackPt: THREE.Vector3 | null = null;
          for (const h of hits) {
            const resolver = h.object.userData?.resolvePick as
              | ((instanceId: number | undefined, pt: THREE.Vector3) => PickedItem | null)
              | undefined;
            if (typeof resolver === 'function') {
              const item = resolver(h.instanceId, h.point);
              if (item) {
                resolved = item;
                break;
              }
            } else if (
              !fallbackPt &&
              (h.object as THREE.Mesh).isMesh &&
              h.object.visible &&
              !h.object.userData?.hideInWireframe
            ) {
              fallbackPt = h.point.clone();
            }
          }
          if (!resolved && fallbackPt) {
            resolved = buildGenericPickItem(this.currentPatternId, [
              fallbackPt.x,
              fallbackPt.y,
              fallbackPt.z,
            ]);
          }
          if (resolved) {
            this.pickIndicator.position.set(
              resolved.position[0],
              resolved.position[1],
              resolved.position[2]
            );
            this.pickIndicator.quaternion.copy(this.camera.quaternion);
            this.pickIndicator.visible = true;
            this.pickRingMat.color.set(
              resolved.kind === 'prime' && resolved.isPrime
                ? '#ffd166'
                : this.currentPalette.accentHex
            );
            this.callbacks.onPickItem?.(resolved);
          } else {
            this.pickIndicator.visible = false;
            this.callbacks.onPickItem?.(null);
          }
          this.requestRender();
        }
      }
    };

    this.handlePointerLeave = () => {
      this.pointerDownPos = null;
      this.quantumStorm?.onPointerLeave();
      if (!this.activeDragHandle && this.hoveredHandleId) {
        this.hoveredHandleId = null;
        this.renderer.domElement.style.cursor = this.measureTool.isEnabled()
          ? 'crosshair'
          : '';
        this.callbacks.onDragStateChange?.(null);
        this.requestRender();
      }
    };
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.addEventListener('lostpointercapture', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointerleave', this.handlePointerLeave);

    // WebGL context safety handlers
    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      this.stopLoop();
      this.callbacks.onContextLost?.();
    };
    this.handleContextRestored = () => {
      this.contextLost = false;
      // Die Umgebungsspiegelung liegt nur auf der Grafikkarte und ist nach dem
      // Verlust leer: neu erzeugen, sonst wirken Metallflächen schwarz.
      try {
        this.buildEnvironment();
      } catch (err) {
        console.error('[PhiRaum] Umgebungstextur nach Wiederherstellung fehlgeschlagen:', err);
      }
      this.callbacks.onContextRestored?.();
      this.lastTime = performance.now();
      this.requestRender();
    };
    this.renderer.domElement.addEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.addEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );

    // Mount initial pattern sculpture
    this.mountPattern(initialPattern, initialValues);
    this.celestialRadiance.update(
      this.currentPatternId,
      this.currentValues,
      this.currentPalette,
      this.activePattern?.group ?? null,
      this.camera,
      this.elapsed,
      0.016,
      this.playing
    );

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Observe container resize smoothly
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Der erste synchrone Tick startet genau eine Bildschleife.
    this.initialized = true;
    this.lastTime = performance.now();
    this.tick();
  }

  /** Erzeugt die Studio-Umgebung für Spiegelungen (auch nach Kontextverlust). */
  private buildEnvironment(): void {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    try {
      const next = pmrem.fromScene(room, 0.04);
      const old = this.environmentTarget;
      this.environmentTarget = next;
      this.scene.environment = next.texture;
      old?.dispose();
    } finally {
      room.dispose();
      pmrem.dispose();
    }
  }

  /** Ein einziger Freigabepfad für Wechsel, Fehler und Abbau der Szene. */
  private detachPattern(): void {
    const previous = this.activePattern;
    this.activePattern = null;
    if (!previous) return;
    this.scene.remove(previous.group);
    try {
      previous.dispose();
    } catch (err) {
      console.error('[PhiRaum] Aufräumen des Modells fehlgeschlagen:', err);
    }
  }

  private installMountedPattern(pattern: ActivePatternObject): void {
    this.detachPattern();
    this.activePattern = pattern;
    if (this.examplePlaying !== null) {
      pattern.setExample?.(true);
      if (pattern.setExample) pattern.updateGeometry(this.currentValues, this.currentPalette);
    }
    this.activePattern.setBloomLoop?.(this.bloomLoop);
    this.activePattern.setBloomSpeed?.(this.bloomSpeed);
    this.activePattern.setSpiralMode?.(this.spiralMode);
    this.activePattern.setAnalysis2D?.(this.analysis2DState);
    this.lastBloomEmit = -1;
    this.applyClippingToActivePattern();
    this.stage.group.visible =
      this.gridVisibleFlag && !is2DPattern(this.currentPatternId);
    this.axesCross.group.visible =
      this.axesVisibleFlag && !is2DPattern(this.currentPatternId);
    this.scene.add(this.activePattern.group);
  }

  private mountPattern(id: PatternId, values: Record<string, number>): void {
    const token = ++this.mountToken;
    this.currentPatternId = id;
    const world = worldFor(id);
    this.scene.background = this.backdrop.select(world, this.backdropVisible);
    this.keyLight.intensity = world.key;
    this.rimLight.intensity = world.rim;
    this.worldBloom = world.bloom;
    this.currentValues = sanitizePatternValues(id, values);
    this.userOverrode2DZoom = false;
    this.scene.fog = is2DPattern(id) ? null : this.defaultFog;
    this.stage.group.visible = this.gridVisibleFlag && !is2DPattern(id);
    this.axesCross.group.visible = this.axesVisibleFlag && !is2DPattern(id);
    if (!is2DPattern(id)) {
      this.controls.maxDistance = 28 * this.framingScale;
      if (this.camera.far !== 120) {
        this.camera.far = 120;
        this.camera.updateProjectionMatrix();
      }
    }

    try {
      const ready = createPatternObjectSyncIfReady(id, this.currentValues, this.currentPalette);
      if (ready) {
        this.installMountedPattern(ready);
        this.requestRender();
        return;
      }
    } catch (err) {
      this.handleMountFailure(id, err);
      return;
    }

    // Während des Imports darf das alte Modell keine neuen Werte erhalten.
    this.detachPattern();
    this.requestRender();
    loadPatternPack(id)
      .then(() => {
        if (this.disposed || token !== this.mountToken || id !== this.currentPatternId) return;
        try {
          const loaded = createPatternObjectSyncIfReady(id, this.currentValues, this.currentPalette);
          if (!loaded) throw new Error('Modellpaket fehlt: ' + id);
          this.installMountedPattern(loaded);
          this.requestRender();
        } catch (err) {
          this.handleMountFailure(id, err);
        }
      })
      .catch((err) => {
        if (this.disposed || token !== this.mountToken) return;
        console.error(`[PhiRaum] Modell "${id}" konnte nicht geladen werden:`, err);
        this.callbacks.onPatternError?.(id, 'load');
      });
  }

  /** Aufbau eines Modells ist fehlgeschlagen: altes Modell entfernen, Hinweis melden. */
  private handleMountFailure(id: PatternId, err: unknown): void {
    console.error(`[PhiRaum] Modell "${id}" konnte nicht aufgebaut werden:`, err);
    this.detachPattern();
    this.callbacks.onPatternError?.(id, 'runtime');
    this.requestRender();
  }

  public getBloomConfig(): BloomConfig {
    return { ...this.bloomConfig };
  }

  public requestRender(): void {
    this.renderRequested = true;
    if (
      !this.initialized ||
      this.disposed ||
      this.contextLost ||
      this.tabHidden ||
      this.frameScheduled ||
      this.isTicking
    ) {
      return;
    }
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  public setMapOpen(open: boolean): void {
    this.mapOpen = open;
    if (open) this.stopLoop();
    else {
      this.lastTime = performance.now();
      this.requestRender();
    }
  }

  public setBackdropVisible(visible: boolean): void {
    this.backdropVisible = visible;
    this.scene.background = this.backdrop.select(worldFor(this.currentPatternId), visible);
    this.requestRender();
  }

  public setPattern(id: PatternId, values: Record<string, number>, paletteId?: PaletteId): void {
    this.examplePlaying = null;
    this.activePattern?.setExample?.(false);
    if (paletteId) this.applyPalette(paletteId, id === this.currentPatternId);
    if (id === this.currentPatternId) {
      this.updateValues(values);
      return;
    }
    if (this.activeDragPointerId !== null) {
      const pointer = this.activeDragPointerId;
      this.activeDragPointerId = null;
      this.isUserDragging = false;
      if (this.renderer.domElement.hasPointerCapture(pointer)) this.renderer.domElement.releasePointerCapture(pointer);
    }
    this.activeDragHandle = null;
    this.hoveredHandleId = null;
    this.controls.enabled = true;
    this.callbacks.onDragStateChange?.(null);
    this.clearPick();
    if (this.measureTool.isEnabled()) {
      this.measureTool.clear();
      this.callbacks.onMeasurementChange?.(this.measureTool.getResult());
    }
    this.mountPattern(id, values);
    const pDef = PATTERN_MAP[id];
    this.beginCameraTransition(pDef.cameraPosition, pDef.cameraTarget, true);
  }

  private readonly soundPoint = new THREE.Vector3();
  private readonly soundMatrix = new THREE.Matrix4();

  public locateSound(id: string, source: number | readonly number[]) {
    if (id !== this.currentPatternId) return;
    const point = this.soundPoint;
    if (typeof source === 'number') {
      const mesh = this.activePattern?.audioInstances;
      if (!mesh || source < 0 || source >= mesh.count) return;
      mesh.getMatrixAt(source, this.soundMatrix);
      mesh.updateWorldMatrix(true, false);
      point.setFromMatrixPosition(this.soundMatrix).applyMatrix4(mesh.matrixWorld);
    } else {
      point.set(source[0], source[1], source[2]);
    }
    this.camera.updateMatrixWorld();
    return projectSound(point, this.camera);
  }

  public clearPick(): void {
    this.pickIndicator.visible = false;
    this.factorOverlay.update(null);
    this.callbacks.onPickItem?.(null);
    this.requestRender();
  }

  public setFactorOverlay(config: FactorOverlayConfig | null): void {
    this.factorOverlay.update(config);
    this.requestRender();
  }

  public updateValues(values: Record<string, number>): void {
    this.currentValues = sanitizePatternValues(this.currentPatternId, values);
    this.guardPattern('updateGeometry', (p) =>
      p.updateGeometry(this.currentValues, this.currentPalette)
    );
    this.applyClippingToActivePattern();
    this.requestRender();
  }

  public refreshActiveGeometry(): void {
    this.guardPattern('updateGeometry', (p) =>
      p.updateGeometry(this.currentValues, this.currentPalette)
    );
    this.requestRender();
  }

  public reset2DGrowth(): void {
    this.userOverrode2DZoom = false;
    this.activePattern?.resetGrowth?.();
    const pDef = PATTERN_MAP[this.currentPatternId];
    this.controls.maxDistance = 60;
    this.beginCameraTransition(pDef.cameraPosition, pDef.cameraTarget, false);
    this.requestRender();
  }

  /**
   * Values that change every frame (microphone). Models read them while
   * animating, so geometry is only rebuilt when the plate figure changes.
   */
  public setLiveValues(id: PatternId, values: Record<string, number>): void {
    if (id !== this.currentPatternId || this.examplePlaying !== null) return;
    const live = sanitizePatternValues(id, values);
    const figureChanged =
      live.modeN !== this.currentValues.modeN ||
      live.modeM !== this.currentValues.modeM;
    if (figureChanged) {
      this.updateValues(live);
    } else {
      this.currentValues = live;
      this.requestRender();
    }
  }

  public setPalette(paletteId: PaletteId): void {
    this.applyPalette(paletteId, true);
  }

  private applyPalette(paletteId: PaletteId, updateModel: boolean): void {
    if (this.currentPalette === PALETTES[paletteId]) return;
    this.currentPalette = PALETTES[paletteId];
    this.keyLight.color.setHex(this.currentPalette.keyLight);
    this.rimLight.color.setHex(this.currentPalette.rimLight);
    this.stage.updatePalette(this.currentPalette.wire);
    this.particles?.updatePalette(this.currentPalette);
    this.celestialRadiance.updatePalette(this.currentPalette);
    this.quantumStorm?.updatePalette(this.currentPalette);
    this.clipGuideFillMat.color.set(this.currentPalette.accentHex);
    this.clipGuideLineMat.color.set(this.currentPalette.accentHex);
    this.dragRingMat.color.set(this.currentPalette.accentHex);
    this.measureTool.updatePalette(this.currentPalette);
    if (!updateModel) return;
    this.guardPattern('updatePalette', (p) =>
      p.updatePalette(this.currentPalette, this.currentValues)
    );
    this.applyClippingToActivePattern();
    this.requestRender();
  }

  public setWireframe(enabled: boolean): void {
    this.wireframe = enabled;
    this.requestRender();
  }

  public setClippingConfig(config: ClippingConfig): void {
    this.clippingConfig = {
      enabled: config.enabled,
      axis: config.axis,
      offset: THREE.MathUtils.clamp(config.offset, -3.5, 3.5),
      inverted: config.inverted,
    };
    this.updateClipPlaneAndGuide();
    this.applyClippingToActivePattern();
    this.requestRender();
  }

  private updateClipPlaneAndGuide(): void {
    const { enabled, axis, offset, inverted } = this.clippingConfig;
    const sign = inverted ? 1 : -1;

    if (axis === 'x') {
      this.clipPlane.normal.set(sign, 0, 0);
      this.clipGuideGroup.rotation.set(0, Math.PI * 0.5, 0);
      this.clipGuideGroup.position.set(offset, 0, 0);
    } else if (axis === 'y') {
      this.clipPlane.normal.set(0, sign, 0);
      this.clipGuideGroup.rotation.set(-Math.PI * 0.5, 0, 0);
      this.clipGuideGroup.position.set(0, offset, 0);
    } else {
      this.clipPlane.normal.set(0, 0, sign);
      this.clipGuideGroup.rotation.set(0, 0, 0);
      this.clipGuideGroup.position.set(0, 0, offset);
    }
    this.clipPlane.constant = inverted ? -offset : offset;
    this.clipGuideGroup.visible = enabled;
  }

  private applyClippingToActivePattern(): void {
    if (!this.activePattern) return;
    const enabled = this.clippingConfig.enabled;
    const planes = enabled ? [this.clipPlane] : null;

    const applyMat = (m: THREE.Material | undefined) => {
      if (!m) return;
      if (m.userData.__origSide === undefined) {
        m.userData.__origSide = m.side;
      }
      const prevApplied = Boolean(m.userData.__clipApplied);
      if (enabled) {
        m.clippingPlanes = planes;
        m.clipShadows = true;
        m.side = THREE.DoubleSide;
        m.userData.__clipApplied = true;
      } else {
        m.clippingPlanes = null;
        m.side = m.userData.__origSide as THREE.Side;
        m.userData.__clipApplied = false;
      }
      if (prevApplied !== enabled) {
        m.needsUpdate = true;
      }
    };

    this.activePattern.group.traverse((obj) => {
      const mat = (obj as THREE.Mesh).material as
        | THREE.Material
        | THREE.Material[]
        | undefined;
      if (Array.isArray(mat)) {
        for (const item of mat) applyMat(item);
      } else {
        applyMat(mat);
      }
    });
  }

  private lessonFrame?: (model: ActivePatternObject, camera: THREE.Camera) => void;

  public trackLesson(draw: NonNullable<MathSceneController['lessonFrame']>) {
    this.lessonFrame = draw;
    this.requestRender();
    return () => { if (this.lessonFrame === draw) this.lessonFrame = undefined; };
  }

  public showExample(id: PatternId, values: Record<string, number>, active: boolean): void {
    if (id !== this.currentPatternId || this.disposed) return;
    if (!active && this.examplePlaying === null) return;
    this.examplePlaying = active ? (this.examplePlaying ?? true) : null;
    this.hoveredHandleId = null;
    this.activePattern?.setExample?.(active);
    this.updateValues(values);
  }

  public playExample(playing: boolean): void {
    if (this.examplePlaying === null) return;
    this.examplePlaying = playing;
    this.requestRender();
  }

  public setPlaying(playing: boolean): void {
    this.playing = playing;
    this.fpsAccumTime = 0;
    this.fpsFrameCount = 0;
    this.requestRender();
  }

  public setGridVisible(visible: boolean): void {
    this.gridVisibleFlag = visible;
    this.stage.group.visible = visible && !is2DPattern(this.currentPatternId);
    this.requestRender();
  }

  public setAxesVisible(visible: boolean): void {
    this.axesVisibleFlag = visible;
    this.axesCross.group.visible = visible && !is2DPattern(this.currentPatternId);
    this.requestRender();
  }

  public setAnalysis2D(next: Partial<Analysis2DState>): void {
    this.analysis2DState = { ...this.analysis2DState, ...next };
    this.activePattern?.setAnalysis2D?.(next);
    this.requestRender();
  }

  // Only allocate buffers and textures while the layer is requested. A quick
  // second toggle can cancel the request before the module finishes loading.
  public async mountLayer(key: 'particles' | 'quantumStorm', signal: AbortSignal): Promise<void> {
    if (key === 'particles') {
      const { createParticleField } = await import('./particleField');
      if (signal.aborted || this.disposed || this.particles) return;
      this.particles = createParticleField(this.currentPalette, this.quality.particleScale);
    } else {
      const { createQuantumStorm } = await import('./quantumStorm');
      if (signal.aborted || this.disposed || this.quantumStorm) return;
      this.quantumStorm = createQuantumStorm(
        this.currentPalette, this.renderer.getPixelRatio(), this.quality.quantumScale
      );
    }
    const layer = this[key]!;
    this.scene.add(layer.group);
    signal.addEventListener('abort', () => {
      if (this.disposed || this[key] !== layer) return;
      this.scene.remove(layer.group);
      this[key] = undefined;
      layer.dispose();
      this.requestRender();
    }, { once: true });
    this.requestRender();
  }

  public setGodRaysEnabled(enabled: boolean): void {
    this.celestialRadiance.setEnabled(enabled);
    this.requestRender();
  }

  public setGodRayColorShift(enabled: boolean): void {
    this.celestialRadiance.setColorShiftEnabled(enabled);
    this.requestRender();
  }

  public setGuidedHandle(id: string | null): void {
    this.guidedHandleId = id;
    this.requestRender();
  }

  public setAutoOrbit(enabled: boolean): void {
    // Wer „Drehen“ umschaltet, will selbst bestimmen
    if (enabled !== this.autoOrbit) this.journey = null;
    this.autoOrbit = enabled;
    if (enabled) {
      this.orbitResumeDelay = 0;
    }
    this.requestRender();
  }

  public setBloomConfig(config: BloomConfig): void {
    this.bloomConfig = {
      enabled: config.enabled,
      strength: Math.max(0, Math.min(2.5, config.strength)),
      radius: Math.max(0, Math.min(1.2, config.radius)),
      threshold: Math.max(0, Math.min(1, config.threshold)),
      exposure: Math.max(0.6, Math.min(1.8, config.exposure)),
    };
    this.renderer.toneMappingExposure = this.bloomConfig.exposure;
    if (this.bloomPass) {
      this.bloomPass.enabled =
        this.bloomConfig.enabled && this.bloomConfig.strength > 0.001;
      this.bloomPass.strength = this.effectiveBloomStrength();
      this.bloomPass.radius = this.effectiveBloomRadius();
      this.bloomPass.threshold = this.bloomConfig.threshold;
    }
    this.requestRender();
  }

  public setCalloutAnchors(anchors: Array<[number, number, number]>): void {
    this.calloutAnchors = anchors.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    this.requestRender();
  }

  public setBloomProgress(progress: number): void {
    this.activePattern?.setBloomProgress?.(progress);
    this.lastBloomEmit = progress;
    this.callbacks.onBloomChange?.(progress);
    this.requestRender();
  }

  public replayBloom(): void {
    this.activePattern?.replayBloom?.();
    this.lastBloomEmit = 0;
    this.callbacks.onBloomChange?.(0);
    this.requestRender();
  }

  public setSpiralMode(mode: 0 | 1 | 2): void {
    this.spiralMode = mode;
    this.activePattern?.setSpiralMode?.(mode);
    this.requestRender();
  }

  /** Startet oder beendet den Erklärmodus; false, wenn das Modell ihn nicht kennt */
  public setStepExplain(active: boolean): boolean {
    if (!this.activePattern?.setStepExplain) return false;
    this.activePattern.setStepExplain(active);
    this.requestRender();
    return true;
  }

  public setBloomLoop(loop: boolean): void {
    this.bloomLoop = loop;
    this.activePattern?.setBloomLoop?.(loop);
  }

  public setBloomSpeed(speed: number): void {
    this.bloomSpeed = Math.max(0.2, Math.min(3.0, speed));
    this.activePattern?.setBloomSpeed?.(this.bloomSpeed);
  }

  public resetPi(): void {
    this.activePattern?.resetPi?.();
    this.lastPiEmitTotal = -1;
    this.lastPiEmitTime = 0;
    this.callbacks.onPiUpdate?.({
      estimate: 0,
      total: 0,
      inside: 0,
      polygonN: Math.max(3, Math.round(this.currentValues.polygon ?? 10)),
    });
    this.requestRender();
  }

  public resetCamera(): void {
    this.journey = null;
    this.userOverrode2DZoom = false;
    const pDef = PATTERN_MAP[this.currentPatternId];
    this.beginCameraTransition(pDef.cameraPosition, pDef.cameraTarget, false);
    this.requestRender();
  }

  public applyCameraPreset(preset: CameraPreset): void {
    this.journey = null;
    const pDef = PATTERN_MAP[this.currentPatternId];
    const [tx, ty, tz] = pDef.cameraTarget;
    const baseDist = Math.max(
      4.0,
      Math.hypot(
        pDef.cameraPosition[0] - tx,
        pDef.cameraPosition[1] - ty,
        pDef.cameraPosition[2] - tz
      )
    );
    switch (preset) {
      case 'default':
        this.userOverrode2DZoom = false;
        this.beginCameraTransition(pDef.cameraPosition, pDef.cameraTarget, false);
        break;
      case 'top':
        this.beginCameraTransition(
          [tx, ty + baseDist * 1.05, tz + 0.04],
          [tx, ty, tz],
          false
        );
        break;
      case 'front':
        this.beginCameraTransition(
          [tx, ty + baseDist * 0.08, tz + baseDist],
          [tx, ty, tz],
          false
        );
        break;
      case 'side':
        this.beginCameraTransition(
          [tx + baseDist, ty + baseDist * 0.08, tz],
          [tx, ty, tz],
          false
        );
        break;
      case 'close': {
        const curT = this.controls.target;
        const dir = this.camera.position.clone().sub(curT);
        if (dir.lengthSq() < 1e-4) {
          dir.set(
            pDef.cameraPosition[0] - tx,
            pDef.cameraPosition[1] - ty,
            pDef.cameraPosition[2] - tz
          );
        }
        dir.normalize().multiplyScalar(Math.max(2.7, baseDist * 0.52));
        this.beginCameraTransition(
          [curT.x + dir.x, curT.y + dir.y, curT.z + dir.z],
          [curT.x, curT.y, curT.z],
          false
        );
        break;
      }
    }
    this.requestRender();
  }

  public focusLocalPoint(
    localPt: [number, number, number],
    distance = 3.8
  ): void {
    this.journey = null;
    const worldTarget = new THREE.Vector3(localPt[0], localPt[1], localPt[2]);
    if (this.activePattern?.group) {
      this.activePattern.group.updateMatrixWorld(true);
      worldTarget.applyMatrix4(this.activePattern.group.matrixWorld);
    }
    const dir = this.camera.position.clone().sub(this.controls.target);
    if (dir.lengthSq() < 1e-4) dir.set(0.6, 0.45, 1);
    dir.normalize();
    // Slight upward lift so focused landmarks read cleanly above the dock
    dir.y = Math.max(0.18, dir.y);
    dir.normalize().multiplyScalar(Math.max(2.6, distance));

    this.beginCameraTransition(
      [worldTarget.x + dir.x, worldTarget.y + dir.y, worldTarget.z + dir.z],
      [worldTarget.x, worldTarget.y, worldTarget.z],
      false
    );
    this.requestRender();
  }

  public setMeasureEnabled(enabled: boolean): void {
    this.measureTool.setEnabled(enabled);
    this.callbacks.onMeasurementChange?.(this.measureTool.getResult());
    this.requestRender();
  }

  public clearMeasurement(): void {
    this.measureTool.clear();
    this.callbacks.onMeasurementChange?.(this.measureTool.getResult());
    this.requestRender();
  }

  private cancelCameraTransition(): void {
    this.camTransitionActive = false;
    this.camSphVelRadius = 0;
    this.camSphVelPhi = 0;
    this.camSphVelTheta = 0;
    this._targetVel.set(0, 0, 0);
  }

  private beginCameraTransition(
    goalPos: [number, number, number],
    goalTarget: [number, number, number],
    isModelSwitch: boolean
  ): void {
    this._goalTarget.set(goalTarget[0], goalTarget[1], goalTarget[2]);
    this._goalOffset
      .set(goalPos[0], goalPos[1], goalPos[2])
      .sub(this._goalTarget);
    this._goalSph.setFromVector3(this._goalOffset);
    // Kamerapositionen sind für Querformat gedacht: im Hochformat weiter weg
    this._goalSph.radius = THREE.MathUtils.clamp(
      this._goalSph.radius * this.framingScale,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    this._goalSph.phi = THREE.MathUtils.clamp(
      this._goalSph.phi,
      0.12,
      this.controls.maxPolarAngle
    );

    if (this.prefersReducedMotion) {
      this.cancelCameraTransition();
      this.controls.target.copy(this._goalTarget);
      this._goalOffset.setFromSpherical(this._goalSph);
      this.camera.position.copy(this._goalTarget).add(this._goalOffset);
      this.controls.update();
      return;
    }

    if (!this.camTransitionActive) {
      // Flush any residual OrbitControls fling delta cleanly before capturing pose
      if (this.controls.enableDamping) {
        this.controls.enableDamping = false;
        this.controls.update();
        this.controls.enableDamping = true;
      }
      this._curTarget.copy(this.controls.target);
      this._curOffset.copy(this.camera.position).sub(this._curTarget);
      this._curSph.setFromVector3(this._curOffset);
      this._targetVel.set(0, 0, 0);
      this.camSphVelRadius = 0;
      this.camSphVelPhi = 0;
      this.camSphVelTheta =
        this.autoOrbit && !this.isUserDragging && this.orbitResumeDelay <= 0
          ? this.currentAutoOrbitRate
          : 0;
    }

    // Wrap target azimuth into [-PI, PI] relative to current theta for shortest orbital arc
    const tau = Math.PI * 2;
    const dTheta =
      ((((this._goalSph.theta - this._curSph.theta + Math.PI) % tau) + tau) %
        tau) -
      Math.PI;
    this._goalSph.theta = this._curSph.theta + dTheta;

    // Subtle spatial pull-back impulse on large model-to-model sweeps for cinematic depth
    if (isModelSwitch) {
      const dPhi = this._goalSph.phi - this._curSph.phi;
      const angularTravel = Math.hypot(dTheta, dPhi);
      if (angularTravel > 0.25 && Math.abs(this.camSphVelRadius) < 0.6) {
        this.camSphVelRadius += Math.min(2.6, angularTravel * 1.1);
      }
    }

    this.camTransitionActive = true;
  }

  /** Kamerafahrt der aktuellen Reisestation */
  private journey: {
    id: PatternId;
    moves: CameraMove[];
    index: number;
    time: number;
    from: CameraPose | null;
  } | null = null;
  /** Sekunden für einen Durchflug in der Vorführung, 0 = kein Flug */
  private flightSeconds = 0;
  private flight: {
    pattern: ActivePatternObject;
    path: FlightPath | null;
    time: number;
    /** Ruhezeit, nachdem jemand selbst gedreht hat */
    wait: number;
    fromPosition: THREE.Vector3 | null;
    /** Kamera hat die Startansicht verlassen, auch wenn danach jemand selbst dreht */
    flown: boolean;
    fromGaze: THREE.Vector3;
  } | null = null;
  private readonly _flightGaze = new THREE.Vector3();
  private readonly _spritePos = new THREE.Vector3();
  private frontPattern: ActivePatternObject | null = null;
  private frontView = false;
  private frontTurn = 0;

  private stepCameraSpring(delta: number): void {
    const subSteps = 4;
    const dt = delta / subSteps;

    // Spherical orbit spring: unhurried cosmic weight with crisp, minimal-overshoot settle
    const omegaAngle = 5.0;
    const zetaAngle = 0.92;
    const kAngle = omegaAngle * omegaAngle;
    const cAngle = 2 * zetaAngle * omegaAngle;

    const omegaRad = 4.6;
    const zetaRad = 0.94;
    const kRad = omegaRad * omegaRad;
    const cRad = 2 * zetaRad * omegaRad;

    // Focal target spring arrives smoothly alongside the orbital sweep
    const omegaTarget = 6.0;
    const zetaTarget = 0.96;
    const kTarget = omegaTarget * omegaTarget;
    const cTarget = 2 * zetaTarget * omegaTarget;

    for (let s = 0; s < subSteps; s++) {
      const aRad =
        kRad * (this._goalSph.radius - this._curSph.radius) -
        cRad * this.camSphVelRadius;
      this.camSphVelRadius += aRad * dt;
      this._curSph.radius = THREE.MathUtils.clamp(
        this._curSph.radius + this.camSphVelRadius * dt,
        this.controls.minDistance,
        this.controls.maxDistance
      );

      const aPhi =
        kAngle * (this._goalSph.phi - this._curSph.phi) -
        cAngle * this.camSphVelPhi;
      this.camSphVelPhi += aPhi * dt;
      this._curSph.phi = THREE.MathUtils.clamp(
        this._curSph.phi + this.camSphVelPhi * dt,
        0.1,
        this.controls.maxPolarAngle
      );

      const aTheta =
        kAngle * (this._goalSph.theta - this._curSph.theta) -
        cAngle * this.camSphVelTheta;
      this.camSphVelTheta += aTheta * dt;
      this._curSph.theta += this.camSphVelTheta * dt;

      const ax =
        kTarget * (this._goalTarget.x - this._curTarget.x) -
        cTarget * this._targetVel.x;
      const ay =
        kTarget * (this._goalTarget.y - this._curTarget.y) -
        cTarget * this._targetVel.y;
      const az =
        kTarget * (this._goalTarget.z - this._curTarget.z) -
        cTarget * this._targetVel.z;
      this._targetVel.x += ax * dt;
      this._targetVel.y += ay * dt;
      this._targetVel.z += az * dt;
      this._curTarget.x += this._targetVel.x * dt;
      this._curTarget.y += this._targetVel.y * dt;
      this._curTarget.z += this._targetVel.z * dt;
    }

    this._curOffset.setFromSpherical(this._curSph);
    this.controls.target.copy(this._curTarget);
    this.camera.position.copy(this._curTarget).add(this._curOffset);
    this.camera.lookAt(this.controls.target);

    const posErr =
      Math.abs(this._goalSph.radius - this._curSph.radius) +
      (Math.abs(this._goalSph.phi - this._curSph.phi) +
        Math.abs(this._goalSph.theta - this._curSph.theta)) *
        this._curSph.radius +
      this._curTarget.distanceTo(this._goalTarget);
    const velMag =
      Math.abs(this.camSphVelRadius) +
      (Math.abs(this.camSphVelPhi) + Math.abs(this.camSphVelTheta)) *
        this._curSph.radius +
      this._targetVel.length();

    if (posErr < 0.015 && velMag < 0.03) {
      this._goalOffset.setFromSpherical(this._goalSph);
      this.controls.target.copy(this._goalTarget);
      this.camera.position.copy(this._goalTarget).add(this._goalOffset);
      this.camera.lookAt(this.controls.target);
      this.controls.update();
      this.cancelCameraTransition();
      this.currentAutoOrbitRate = 0;
    }
  }

  /** Glides the scene sideways by this many pixels. */
  public setViewShift(pixels: number): void {
    this.viewShiftGoal = pixels;
    this.requestRender();
  }

  /** Macht oben Platz für die Karte einer geführten Reise. */
  /** 1: Karte liegt oben, das Modell rückt nach unten. −1: Karte liegt unten. */
  public setInset(side: -1 | 0 | 1): void {
    this.topInsetGoal = side;
    this.requestRender();
  }

  public getViewShift(): number {
    return this.viewShift;
  }

  private applyViewShift(pixels: number): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    // Also updates the aspect ratio and the projection matrix
    // Ein größerer Ausschnitt wirkt wie Herauszoomen, ohne die Kamera zu bewegen
    const wide = width >= height;
    const zoomOut = 1 + (wide ? 0.32 : 0.08) * Math.abs(this.topInset);
    const down = (wide ? 0.09 : 0.13) * height * this.topInset;
    this.camera.setViewOffset(
      width,
      height,
      (width * (1 - zoomOut)) / 2 - pixels * zoomOut,
      (height * (1 - zoomOut)) / 2 - down * zoomOut,
      width * zoomOut,
      height * zoomOut
    );
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.applyViewShift(this.viewShift);
    this.backdrop.resize(width / height);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
      this.bloomPass.strength = this.effectiveBloomStrength(width, height);
      this.bloomPass.radius = this.effectiveBloomRadius(width, height);
    }
    this.updateFraming(width, height);
    this.film?.resize(width, height);
    this.requestRender();
  }

  /**
   * Faktor für den Kameraabstand. Die Modelle sind für Querformat (≈ 1,25 : 1
   * und breiter) eingerichtet. Bei schmaleren Bildschirmen wird der seitliche
   * Blickwinkel enger und das Modell abgeschnitten, also rückt die Kamera
   * zurück (gedämpft, damit das Modell im Hochformat nicht winzig wird).
   */
  private static computeFramingScale(width: number, height: number): number {
    const aspect = width / Math.max(1, height);
    if (aspect >= 1.25) return 1;
    return Math.min(2.4, Math.pow(1.25 / aspect, 0.8));
  }

  /**
   * Wie stark der Glow auf diesem Bildschirm wirkt (0.45 bis 1).
   * Der Bloom streut in Pixeln: Auf schmalen Bildschirmen deckt er einen
   * viel größeren Teil des Modells ab und überstrahlt es.
   */
  private bloomScreenFactor(
    width = this.container.clientWidth,
    height = this.container.clientHeight
  ): number {
    return Math.max(0.45, Math.min(1, Math.min(width, height) / 820));
  }

  private effectiveBloomStrength(
    width = this.container.clientWidth,
    height = this.container.clientHeight
  ): number {
    return (
      this.bloomConfig.strength *
      this.bloomScreenFactor(width, height) *
      this.patternBloomScale
    );
  }

  private effectiveBloomRadius(
    width = this.container.clientWidth,
    height = this.container.clientHeight
  ): number {
    const f = this.bloomScreenFactor(width, height);
    return this.bloomConfig.radius * (0.5 + 0.5 * f);
  }

  /** Passt Kameraabstand und Nebel an, wenn sich das Seitenverhältnis ändert. */
  private updateFraming(width: number, height: number): void {
    const next = MathSceneController.computeFramingScale(width, height);
    if (Math.abs(next - this.framingScale) < 0.02) return;
    const ratio = next / this.framingScale;
    this.framingScale = next;
    this.defaultFog.density = 0.022 / next;
    if (!is2DPattern(this.currentPatternId)) {
      this.controls.maxDistance = 28 * next;
    }
    if (this.camTransitionActive) {
      this._goalSph.radius = THREE.MathUtils.clamp(
        this._goalSph.radius * ratio,
        this.controls.minDistance,
        this.controls.maxDistance
      );
    } else {
      this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
      this._orbitOffset.multiplyScalar(ratio);
      this.camera.position.copy(this.controls.target).add(this._orbitOffset);
      this.controls.update();
    }
  }

  /**
   * Startet eine ruhige Kamerafahrt, sobald das Modell da ist. Eigenes Drehen,
   * Zoomen oder Ziehen beendet sie sofort. null bricht ab und kehrt zurück.
   */
  public setJourney(id: PatternId, moves: CameraMove[] | undefined): void;
  public setJourney(id: null): void;
  public setJourney(id: PatternId | null, moves?: CameraMove[]): void {
    const running = this.journey;
    this.journey = id && moves?.length ? { id, moves, index: 0, time: 0, from: null } : null;
    if (!id && running?.from && running.id === this.currentPatternId) {
      const { cameraPosition, cameraTarget } = PATTERN_MAP[this.currentPatternId];
      this.beginCameraTransition(cameraPosition, cameraTarget, false);
    }
    this.requestRender();
  }

  private journeyPose(move: CameraMove): CameraPose {
    const { cameraPosition, cameraTarget } = PATTERN_MAP[this.currentPatternId];
    const pose = poseOf(move, cameraPosition, cameraTarget);
    pose.radius = THREE.MathUtils.clamp(
      pose.radius * this.framingScale,
      this.controls.minDistance,
      this.controls.maxDistance
    );
    pose.phi = THREE.MathUtils.clamp(pose.phi, 0.08, this.controls.maxPolarAngle);
    return pose;
  }

  private applyPose(pose: CameraPose): void {
    this.controls.target.set(...pose.target);
    this._orbitSpherical.set(pose.radius, pose.phi, pose.theta);
    this._orbitOffset.setFromSpherical(this._orbitSpherical);
    this.camera.position.copy(this.controls.target).add(this._orbitOffset);
    this.camera.lookAt(this.controls.target);
  }

  /** Führt die Kamerafahrt fort. Liefert true, solange sie die Kamera hält. */
  private stepJourney(delta: number, playing: boolean): boolean {
    const journey = this.journey;
    if (!journey || journey.id !== this.currentPatternId || !this.activePattern) return false;
    if (this.isUserDragging) {
      this.journey = null;
      return false;
    }
    this.frontTurn = 0;
    const last = journey.moves.length - 1;
    if (this.prefersReducedMotion) {
      // Ohne Fahrt direkt zur wichtigen Ansicht
      if (!journey.from) {
        journey.from = this.journeyPose(journey.moves[last]);
        this.applyPose(journey.from);
      }
      return true;
    }
    if (!playing) return true;
    if (!journey.from) {
      this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
      this._orbitSpherical.setFromVector3(this._orbitOffset);
      journey.from = {
        theta: this._orbitSpherical.theta,
        phi: this._orbitSpherical.phi,
        radius: this._orbitSpherical.radius,
        target: this.controls.target.toArray(),
      };
    }
    journey.time += delta;
    const move = journey.moves[journey.index];
    const goal = this.journeyPose(move);
    const done = journey.time >= move.seconds;
    if (done && journey.index < last) {
      journey.from = goal;
      journey.index++;
      journey.time = 0;
    }
    const pose = done ? goal : mixPoses(journey.from, goal, journey.time / move.seconds);
    if (done && journey.index === last && this.autoOrbit) {
      // Am Ziel nur noch leicht schwanken, damit die Ansicht erhalten bleibt
      pose.theta += 0.07 * Math.sin((journey.time - move.seconds) * 0.35);
    }
    this.applyPose(pose);
    return true;
  }

  /** Vorführung: fliegt durch das Drahtgitter. 0 beendet den Flug und kehrt zurück. */
  public setFlight(secondsPerPass: number): void {
    const flown = this.flight?.flown;
    this.flightSeconds = secondsPerPass;
    if (!secondsPerPass) {
      this.flight = null;
      if (flown) {
        const { cameraPosition, cameraTarget } = PATTERN_MAP[this.currentPatternId];
        this.beginCameraTransition(cameraPosition, cameraTarget, false);
      }
    }
    this.requestRender();
  }

  /** Plant für jedes neue Modell eine eigene Bahn. Flache Tafeln bekommen keine. */
  private prepareFlight(): void {
    const pattern = this.activePattern;
    if (!this.flightSeconds || this.prefersReducedMotion || !pattern) {
      this.flight = null;
      return;
    }
    if (this.flight?.pattern === pattern) return;
    const { cameraPosition } = PATTERN_MAP[this.currentPatternId];
    const extent = pattern.facesFront?.() ? null : measureExtent(pattern.group);
    this._flightGaze.set(...cameraPosition);
    this.flight = {
      pattern,
      path: extent && planFlight(extent, this._flightGaze),
      time: 0,
      wait: 0,
      fromPosition: null,
      flown: false,
      fromGaze: new THREE.Vector3(),
    };
  }

  /** Liefert true, solange der Flug die Kamera führt. */
  private stepFlight(delta: number, playing: boolean): boolean {
    const flight = this.flight;
    if (!flight?.path) return false;
    if (this.isUserDragging) {
      flight.fromPosition = null;
      flight.time = 0;
      flight.wait = 5;
      return false;
    }
    if (!playing) return Boolean(flight.fromPosition);
    if (flight.wait > 0) {
      flight.wait -= delta;
      return false;
    }
    this.frontTurn = 0;
    if (!flight.fromPosition) {
      flight.fromPosition = this.camera.position.clone();
      flight.flown = true;
      this.camera.getWorldDirection(flight.fromGaze);
    }
    flight.time += delta;
    const position = this.camera.position;
    flightAt(flight.path, flight.time / (2 * this.flightSeconds), position, this._flightGaze);
    const joined = THREE.MathUtils.smootherstep(flight.time, 0, 3);
    if (joined < 1) {
      position.lerpVectors(flight.fromPosition, position, joined);
      this._flightGaze.lerpVectors(flight.fromGaze, this._flightGaze, joined).normalize();
    }
    // Der Drehpunkt liegt immer vor der Kamera, damit eigenes Drehen nahtlos übernimmt
    this.controls.target
      .copy(position)
      .addScaledVector(this._flightGaze, Math.max(3, position.distanceTo(flight.path.center)));
    this.camera.lookAt(this.controls.target);
    return true;
  }

  /** Schilder und Leuchtpunkte direkt vor der Kamera würden das Bild verdecken. */
  private hideNearSprites(): THREE.Object3D[] {
    const near: THREE.Object3D[] = [];
    this.activePattern?.group.traverseVisible((obj) => {
      if (!(obj as THREE.Sprite).isSprite) return;
      obj.getWorldPosition(this._spritePos);
      if (this._spritePos.distanceTo(this.camera.position) < 1.4 + obj.scale.y) near.push(obj);
    });
    near.forEach((obj) => (obj.visible = false));
    return near;
  }

  /** Merkt, wann ein Modell flach wird oder sich wieder in den Raum öffnet. */
  private trackFrontView(): void {
    const pattern = this.activePattern;
    const flat = pattern?.facesFront?.() ?? false;
    if (pattern !== this.frontPattern) {
      this.frontPattern = pattern;
      this.frontView = false;
      this.frontTurn = 0;
    }
    // Sobald jemand selbst dreht, gehört die Kamera ihm
    if (this.isUserDragging) this.frontTurn = 0;
    if (flat === this.frontView) return;
    this.frontView = flat;
    this.frontTurn = 2;
  }

  /** Schwenkt einmalig nach vorn oder zurück in den Startwinkel des Modells. */
  private stepFrontTurn(delta: number): void {
    this.frontTurn = Math.max(0, this.frontTurn - delta);
    // Wer weniger Bewegung wünscht, bekommt den Blickwechsel ohne Schwenk
    const speed = this.prefersReducedMotion ? 1000 : 3;
    let theta = 0;
    let phi = Math.PI / 2 - 0.05;
    if (!this.frontView) {
      const { cameraPosition, cameraTarget } = PATTERN_MAP[this.currentPatternId];
      this._orbitOffset.set(...cameraPosition);
      this._orbitOffset.x -= cameraTarget[0];
      this._orbitOffset.y -= cameraTarget[1];
      this._orbitOffset.z -= cameraTarget[2];
      this._orbitSpherical.setFromVector3(this._orbitOffset);
      ({ theta, phi } = this._orbitSpherical);
    }
    this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
    this._orbitSpherical.setFromVector3(this._orbitOffset);
    this._orbitSpherical.theta = THREE.MathUtils.damp(this._orbitSpherical.theta, theta, speed, delta);
    this._orbitSpherical.phi = THREE.MathUtils.damp(this._orbitSpherical.phi, phi, speed, delta);
    this._orbitOffset.setFromSpherical(this._orbitSpherical);
    this.camera.position.copy(this.controls.target).add(this._orbitOffset);
    this.controls.update();
  }

  private stopLoop(): void {
    if (!this.frameScheduled) return;
    if (this.isSoftwareGl) {
      window.clearTimeout(this.frameId);
      this.releaseFence();
    } else {
      cancelAnimationFrame(this.frameId);
    }
    this.frameScheduled = false;
  }

  private releaseFence(): void {
    if (!this.pendingFence) return;
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl.isContextLost()) gl.deleteSync(this.pendingFence);
    this.pendingFence = null;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      this.pendingFence = sync;
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          this.releaseFence();
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          this.releaseFence();
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed || this.contextLost || this.tabHidden || this.mapOpen || this.frameScheduled) return;
    this.frameScheduled = true;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private projectCalloutAnchors(): void {
    const cb = this.callbacks.onProjectAnchors;
    if (!cb || !this.calloutAnchors.length) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const dynamicAnchors = this.activePattern?.getCalloutAnchors?.();
    const count = dynamicAnchors
      ? dynamicAnchors.length
      : this.calloutAnchors.length;
    if (count === 0) return;

    const patternObj = this.activePattern?.group;
    const points: Array<{
      x: number;
      y: number;
      z: number;
      wx: number;
      wy: number;
      wz: number;
      visible: boolean;
    }> = new Array(count);

    for (let i = 0; i < count; i++) {
      if (dynamicAnchors) {
        const [lx, ly, lz] = dynamicAnchors[i];
        this._projVec.set(lx, ly, lz);
      } else {
        this._projVec.copy(this.calloutAnchors[i]);
      }
      if (patternObj) {
        this._projVec.applyMatrix4(patternObj.matrixWorld);
      }
      const wx = this._projVec.x;
      const wy = this._projVec.y;
      const wz = this._projVec.z;
      this._projVec.project(this.camera);
      const visible =
        this._projVec.z >= -1 &&
        this._projVec.z <= 1 &&
        Number.isFinite(this._projVec.x) &&
        Number.isFinite(this._projVec.y);
      points[i] = {
        x: (this._projVec.x * 0.5 + 0.5) * width,
        y: (-this._projVec.y * 0.5 + 0.5) * height,
        z: this._projVec.z,
        wx,
        wy,
        wz,
        visible,
      };
    }
    cb(points);
  }

  private withDisplayMaterials(draw: () => void): void {
    if (this.flight?.path && this.activePattern) {
      const near = this.hideNearSprites();
      try {
        drawWireframe(this.activePattern.group, this.currentPalette, this.elapsed, draw);
      } finally {
        near.forEach((obj) => (obj.visible = true));
      }
    } else if (this.wireframe && this.activePattern) {
      drawWireframe(this.activePattern.group, this.currentPalette, this.elapsed, draw);
    } else {
      draw();
    }
  }

  private drawFrame(): void {
    this.withDisplayMaterials(this.renderScene);
  }

  private renderScene = (): void => {
    const bloomActive =
      this.bloomConfig.enabled && this.bloomConfig.strength > 0.001;
    if (this.composer && bloomActive) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  /** Zeigt statt des Modells einen Film. Das Modell bleibt im Hintergrund bereit. */
  public async openFilm(onTime: NonNullable<FilmStage['onTime']>,def?:FilmStage['film']): Promise<FilmStage | null> {
    const token = ++this.filmToken;
    const { createFilm } = await import('../films/createFilm');
    const film = await createFilm(def);
    if (this.disposed || token !== this.filmToken) {
      film.dispose();
      return null;
    }
    this.film = film;
    film.onTime = onTime;
    film.resize(Math.max(1, this.container.clientWidth), Math.max(1, this.container.clientHeight));
    film.play(!this.prefersReducedMotion);
    this.requestRender();
    return film;
  }

  /** Zeigt das Modell als Fadenbündel mit verfolgtem Punkt. null schaltet zurück. */
  public setLive(listener: LiveListener | null, onError?: () => void): void {
    this.liveListener = listener;
    if (!listener) this.removeLive();
    else if (!this.createLive) {
      import('./liveStrands').then(module => {
        this.createLive = module.createLiveStrands;
        this.requestRender();
      }, error => {
        console.error('[PhiRaum] Live-Rechnung:', error);
        if (this.liveListener === listener) onError?.();
      });
    }
    this.requestRender();
  }

  public holdLive(at: number | null): void {
    this.live?.hold(at);
    this.requestRender();
  }

  private removeLive(): void {
    if (!this.live) return;
    this.scene.remove(this.live.group);
    this.live.dispose();
    this.live = null;
    if (this.activePattern) this.activePattern.group.visible = true;
  }

  private updateLive(delta: number, playing: boolean): void {
    const pattern = this.activePattern;
    if (this.live && (!pattern || this.live.id !== this.currentPatternId)) this.removeLive();
    if (!pattern || !this.liveListener || !this.createLive || !hasLiveMath(this.currentPatternId)) return;
    if (!this.live) {
      this.live = this.createLive(this.currentPatternId, this.container.clientWidth >= 768);
      this.scene.add(this.live.group);
    }
    pattern.group.visible = false;
    pattern.group.updateMatrixWorld();
    this.live.update(delta, playing, this.currentValues, this.currentPalette, pattern.group.matrixWorld);
  }

  public closeFilm(): void {
    this.filmToken++;
    if (!this.film) return;
    this.film.dispose();
    this.film = null;
    if (this.renderPass) {
      this.renderPass.scene = this.scene;
      this.renderPass.camera = this.camera;
    }
    if (this.bloomPass) this.bloomPass.threshold = this.bloomConfig.threshold;
    this.handleResize();
  }

  private drawFilm(film: FilmStage): void {
    if (this.composer && this.renderPass && this.bloomPass?.enabled) {
      this.renderPass.scene = film.scene;
      this.renderPass.camera = film.camera;
      this.bloomPass.strength = film.glow * this.bloomScreenFactor();
      this.bloomPass.threshold = 0.6;
      this.composer.render();
    } else {
      this.renderer.render(film.scene, film.camera);
    }
  }

  private setRenderScale(pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.composer?.setPixelRatio(pixelRatio);
    this.quantumStorm?.setPixelRatio(pixelRatio);
  }

  /**
   * Renders the current view once at a higher resolution.
   * `longSide` is the length of the longer image edge in pixels.
   * The model is centered, whatever the view shift on screen.
   */
  public captureImage(longSide: number, transparent: boolean): HTMLCanvasElement {
    // Schwache Geräte: 4K braucht ein Vielfaches des Grafikspeichers und kann
    // die 3D-Ansicht kosten. Dort höchstens Full HD.
    const safeSide = this.quality.tier === 'eco' ? Math.min(longSide, 1920) : longSide;
    try {
      return this.captureImageAt(safeSide, transparent);
    } catch (err) {
      if (safeSide <= 1920) throw err;
      console.warn('[PhiRaum] Bild in voller Größe fehlgeschlagen, versuche Full HD:', err);
      return this.captureImageAt(1920, transparent);
    }
  }

  private captureImageAt(longSide: number, transparent: boolean): HTMLCanvasElement {
    const size = this.renderer.getSize(new THREE.Vector2());
    const screenRatio = this.renderer.getPixelRatio();
    const maxSide = Math.min(longSide, this.renderer.capabilities.maxTextureSize);
    const background = this.scene.background;
    const hidden: THREE.Object3D[] = [];
    const hide = (obj: THREE.Object3D) => {
      if (!obj.visible) return;
      obj.visible = false;
      hidden.push(obj);
    };

    try {
      this.applyViewShift(0);
      this.setRenderScale(maxSide / Math.max(size.x, size.y));
      // The glow blur has a fixed pixel radius, so keep it at screen size
      this.bloomPass?.setSize(size.x * screenRatio, size.y * screenRatio);
      if (transparent) {
        hide(this.stage.group);
        this.scene.background = new THREE.Color(0x000000);
      }
      this.drawFrame();
      if (this.renderer.getContext().isContextLost()) {
        throw new Error('Grafik-Kontext beim Bildexport verloren');
      }

      const source = this.renderer.domElement;
      const image = document.createElement('canvas');
      image.width = source.width;
      image.height = source.height;
      const ctx = image.getContext('2d');
      if (!ctx) throw new Error('Bild zu groß für dieses Gerät');
      ctx.drawImage(source, 0, 0);

      if (transparent) {
        // Additive materials only add light, which the colors already contain
        this.withDisplayMaterials(() => {
          this.scene.traverseVisible((obj) => {
            const material = (obj as THREE.Mesh).material as THREE.Material | undefined;
            if (material?.blending === THREE.AdditiveBlending) hidden.push(obj);
          });
          hidden.forEach((obj) => (obj.visible = false));
          this.applyTransparency(ctx, image.width, image.height);
        });
      }
      return image;
    } finally {
      hidden.forEach((obj) => (obj.visible = true));
      this.scene.background = background;
      this.applyViewShift(this.viewShift);
      this.setRenderScale(screenRatio);
      this.drawFrame();
    }
  }

  /** Solid surfaces stay opaque, glow on black turns into translucent light. */
  private applyTransparency(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number
  ): void {
    const target = new THREE.WebGLRenderTarget(width, height, { samples: 4 });
    const clearColor = this.renderer.getClearColor(new THREE.Color());
    const clearAlpha = this.renderer.getClearAlpha();
    const coverage = new Uint8Array(width * height * 4);
    try {
      this.scene.background = null;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, this.camera);
      this.renderer.readRenderTargetPixels(target, 0, 0, width, height, coverage);
    } finally {
      this.renderer.setRenderTarget(null);
      this.renderer.setClearColor(clearColor, clearAlpha);
      target.dispose();
    }

    const pixels = ctx.getImageData(0, 0, width, height);
    const { data } = pixels;
    for (let y = 0; y < height; y++) {
      // WebGL rows run from bottom to top
      let from = (height - 1 - y) * width * 4;
      let to = y * width * 4;
      for (let x = 0; x < width; x++, from += 4, to += 4) {
        const alpha = Math.max(coverage[from + 3], data[to], data[to + 1], data[to + 2]);
        if (alpha > 0) {
          data[to] = (data[to] * 255) / alpha;
          data[to + 1] = (data[to + 1] * 255) / alpha;
          data[to + 2] = (data[to + 2] * 255) / alpha;
        }
        data[to + 3] = alpha;
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  /** Lightweight adaptive quality downscale if sustained frame rate drops below 24 fps */
  private watchFrameRate(frameSeconds: number): void {
    if (this.adaptiveDowngraded || this.isSoftwareGl) return;
    // Lange Frames mitzählen, einzelne Unterbrechungen begrenzen.
    this.fpsAccumTime += Math.min(frameSeconds, 0.25);
    this.fpsFrameCount++;
    if (this.fpsAccumTime >= 1.8 && this.fpsFrameCount >= 18) {
      const fps = this.fpsFrameCount / this.fpsAccumTime;
      if (fps < 24 && this.renderer.getPixelRatio() > 1) {
        this.adaptiveDowngraded = true;
        this.setRenderScale(1);
        const w = Math.max(1, this.container.clientWidth);
        const h = Math.max(1, this.container.clientHeight);
        this.bloomPass?.setSize(w, h);
      } else {
        this.fpsAccumTime = 0;
        this.fpsFrameCount = 0;
      }
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    this.frameScheduled = false;
    if (this.contextLost || this.tabHidden || this.mapOpen) return;

    this.isTicking = true;
    this.renderRequested = false;

    try {
      const now = performance.now();
      const frameSeconds = Math.max(0.001, (now - this.lastTime) / 1000);
      const delta = Math.min(0.05, frameSeconds);
      this.lastTime = now;

      if (this.film) {
        const running = this.film.update(Math.min(0.25, frameSeconds));
        if (running) this.watchFrameRate(frameSeconds);
        this.drawFilm(this.film);
        if (running || this.renderRequested) this.scheduleNextFrame();
        this.tickErrorStreak = 0;
        return;
      }

      const activePlay = (this.examplePlaying ?? this.playing) && !this.prefersReducedMotion;
      if (activePlay) {
        this.elapsed += delta;

        this.watchFrameRate(frameSeconds);
      }

      // Second-order spherical spring transitions when switching patterns / resetting
      this.trackFrontView();
      this.prepareFlight();
      if (this.camTransitionActive) {
        this.stepCameraSpring(delta);
      } else if (this.stepFlight(delta, activePlay)) {
        this.currentAutoOrbitRate = 0;
      } else if (this.stepJourney(delta, activePlay)) {
        this.currentAutoOrbitRate = 0;
      } else if (this.frontTurn > 0 && !this.isUserDragging) {
        this.stepFrontTurn(delta);
      } else if (
        activePlay &&
        this.examplePlaying === null && this.autoOrbit &&
        !this.isUserDragging &&
        !is2DPattern(this.currentPatternId)
      ) {
        if (this.orbitResumeDelay > 0) {
          this.orbitResumeDelay = Math.max(0, this.orbitResumeDelay - delta);
          this.currentAutoOrbitRate = 0;
        } else {
          // Smoothly ramp into serene orbital revolution around the mathematical center
          this.currentAutoOrbitRate = THREE.MathUtils.damp(
            this.currentAutoOrbitRate,
            0.13,
            2.8,
            delta
          );
          this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
          this._orbitSpherical.setFromVector3(this._orbitOffset);
          if (this.activePattern?.facesFront?.()) {
            // Flache Ebene: nur sanft hin und her schwenken, nie auf die Kante drehen
            this._orbitSpherical.theta = THREE.MathUtils.damp(
              this._orbitSpherical.theta,
              0.3 * Math.sin(this.elapsed * 0.25),
              0.8,
              delta
            );
          } else {
            this._orbitSpherical.theta += delta * this.currentAutoOrbitRate;
          }
          // Subtle vertical horizon breathing clamped safely above/below poles
          this._orbitSpherical.phi = THREE.MathUtils.clamp(
            this._orbitSpherical.phi + Math.sin(this.elapsed * 0.22) * delta * 0.018,
            0.22,
            Math.PI * 0.82
          );
          this._orbitOffset.setFromSpherical(this._orbitSpherical);
          this.camera.position.copy(this.controls.target).add(this._orbitOffset);
        }
      } else {
        this.currentAutoOrbitRate = 0;
      }

      const wasViewShifting =
        this.viewShift !== this.viewShiftGoal || this.topInset !== this.topInsetGoal;
      if (wasViewShifting) {
        const inset = THREE.MathUtils.damp(this.topInset, this.topInsetGoal, 6, delta);
        this.topInset =
          this.prefersReducedMotion || Math.abs(inset - this.topInsetGoal) < 0.002
            ? this.topInsetGoal
            : inset;
        const next = THREE.MathUtils.damp(this.viewShift, this.viewShiftGoal, 9, delta);
        this.viewShift =
          this.prefersReducedMotion || Math.abs(next - this.viewShiftGoal) < 0.5
            ? this.viewShiftGoal
            : next;
        this.applyViewShift(this.viewShift);
      }

      let controlsChanged = false;
      if (!this.camTransitionActive) {
        controlsChanged = this.controls.update();
      }
      this.particles?.update(
        this.elapsed,
        delta,
        this.currentPatternId,
        this.currentValues,
        activePlay
      );
      this.guardPattern('updateFrame', (p) =>
        p.updateFrame(
          this.elapsed,
          delta,
          this.currentValues,
          this.currentPalette,
          activePlay
        )
      );

      this.updateLive(delta, activePlay);

      // Continuous smooth zoom-out for endless 2D growth models
      // Formeln wie exp(100*x) liefern sonst Entfernungen um 1e26 oder NaN:
      // Kamerawunsch begrenzen, damit die Ansicht bedienbar bleibt.
      const rawView = this.activePattern?.getDesiredCameraView?.();
      const desired2DView =
        rawView &&
        Number.isFinite(rawView.distance) &&
        rawView.target.every((v) => Number.isFinite(v))
          ? {
              distance: THREE.MathUtils.clamp(
                rawView.distance * this.framingScale,
                2.5,
                400
              ),
              target: rawView.target.map((v) =>
                THREE.MathUtils.clamp(v, -1000, 1000)
              ) as [number, number, number],
            }
          : null;
      if (desired2DView) {
        const neededFar = Math.max(240, desired2DView.distance * 8);
        if (this.camera.far < neededFar) {
          this.camera.far = neededFar * 1.5;
          this.camera.updateProjectionMatrix();
        }
        this.controls.maxDistance = Math.max(60, desired2DView.distance * 3.0);

        if (
          activePlay &&
          !this.camTransitionActive &&
          !this.userOverrode2DZoom &&
          !this.isUserDragging
        ) {
          const [gx, gy, gz] = desired2DView.target;
          const k = this.prefersReducedMotion ? 20 : 4.2;
          this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, gx, k, delta);
          this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, gy, k, delta);
          this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, gz, k, delta);

          this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
          const curDist = Math.max(2.5, this._orbitOffset.length());
          if (curDist < 1e-4) this._orbitOffset.set(0, 0, 1);
          this._orbitOffset.normalize();
          const nextDist = THREE.MathUtils.damp(
            curDist,
            desired2DView.distance,
            k,
            delta
          );
          this.camera.position
            .copy(this.controls.target)
            .addScaledVector(this._orbitOffset, nextDist);
        }
      }

      this.celestialRadiance.update(
        this.currentPatternId,
        this.currentValues,
        this.currentPalette,
        this.activePattern?.group ?? null,
        this.camera,
        this.elapsed,
        delta,
        activePlay,
        Boolean(this.flight?.fromPosition)
      );
      this.quantumStorm?.update(
        this.elapsed,
        delta,
        this.camera,
        this.controls.target,
        activePlay,
        this.prefersReducedMotion
      );

      this.measureTool.update(this.camera, this.activePattern?.group ?? null);

      const targetHighlightId = this.activeDragHandle?.id ?? this.hoveredHandleId ?? this.guidedHandleId;
      if (targetHighlightId && this.activePattern?.getDragHandles) {
        const handle = this.activePattern
          .getDragHandles()
          .find((h) => h.id === targetHighlightId);
        if (handle) {
          this._dragHandleWorld.set(
            handle.position[0],
            handle.position[1],
            handle.position[2]
          );
          this._dragHandleWorld.applyMatrix4(this.activePattern.group.matrixWorld);
          const camDist = this.camera.position.distanceTo(this._dragHandleWorld);
          this.dragIndicator.position.copy(this._dragHandleWorld);
          this.dragIndicator.quaternion.copy(this.camera.quaternion);
          this.dragIndicator.scale.setScalar(
            Math.max(0.08, camDist * (this.activeDragHandle ? 0.025 : 0.021))
          );
          this.dragRingMat.opacity = this.activeDragHandle ? 1.0 : 0.78;
          this.dragIndicator.visible = true;
        } else {
          this.dragIndicator.visible = false;
        }
      } else {
        this.dragIndicator.visible = false;
      }

      if (this.pickIndicator.visible) {
        const pickDist = this.camera.position.distanceTo(this.pickIndicator.position);
        this.pickIndicator.quaternion.copy(this.camera.quaternion);
        this.pickIndicator.scale.setScalar(Math.max(0.45, Math.min(2.2, pickDist * 0.085)));
      }

      if (this.factorOverlay.tick(delta, this.camera)) {
        this.requestRender();
      }

      this.drawFrame();
      if (this.lessonFrame && this.activePattern) {
        try { this.lessonFrame(this.activePattern, this.camera); }
        catch (error) {
          this.lessonFrame = undefined;
          console.warn('Modellhinweis ausgeblendet', error);
        }
      }
      this.projectCalloutAnchors();
      if (this.live && this.liveListener) {
        this.liveListener(this.live.frame(this.camera, this.container.clientWidth, this.container.clientHeight));
      }
      this.callbacks.onAudioFrame?.();
      if (activePlay && this.callbacks.onOrbitPhase) {
        this.activePattern?.reportOrbits?.(this.callbacks.onOrbitPhase);
      }

      if (this.activePattern?.getBloomProgress && this.callbacks.onBloomChange) {
        const bp = this.activePattern.getBloomProgress();
        if (
          Math.abs(bp - this.lastBloomEmit) > 0.004 &&
          (now - this.lastBloomEmitTime > 75 || bp === 0 || bp === 1)
        ) {
          this.lastBloomEmit = bp;
          this.lastBloomEmitTime = now;
          this.callbacks.onBloomChange(bp);
        }
      }

      const wantedBloom = this.activePattern?.getBloomScale?.() ?? this.worldBloom;
      if (Math.abs(wantedBloom - this.patternBloomScale) > 0.004) {
        this.patternBloomScale = wantedBloom;
        if (this.bloomPass) this.bloomPass.strength = this.effectiveBloomStrength();
        this.renderRequested = true;
      }

      if (this.callbacks.onStepExplainChange) {
        const st = this.activePattern?.getStepExplain?.() ?? null;
        const key = st ? `${st.seed}/${st.count}/${st.done}` : '';
        if (key !== this.lastStepKey) {
          this.lastStepKey = key;
          this.callbacks.onStepExplainChange(st);
        }
      }

      if (this.activePattern?.getPiStats && this.callbacks.onPiUpdate) {
        const stats = this.activePattern.getPiStats();
        if (stats.total !== this.lastPiEmitTotal && now - this.lastPiEmitTime > 120) {
          this.lastPiEmitTotal = stats.total;
          this.lastPiEmitTime = now;
          this.callbacks.onPiUpdate(stats);
        }
      }

      if (this.activePattern?.getEquation2DStats && this.callbacks.on2DUpdate) {
        if (now - this.last2DEmitTime > 95) {
          this.last2DEmitTime = now;
          this.callbacks.on2DUpdate(this.activePattern.getEquation2DStats());
        }
      }

      const needsAnotherFrame =
        !this.tabHidden &&
        (activePlay ||
          this.camTransitionActive ||
          this.frontTurn > 0 ||
          this.isUserDragging ||
          wasViewShifting ||
          this.viewShift !== this.viewShiftGoal ||
          this.topInset !== this.topInsetGoal ||
          controlsChanged ||
          this.quantumStorm?.isActive() ||
          this.renderRequested);

      if (needsAnotherFrame) {
        this.scheduleNextFrame();
      }
      this.tickErrorStreak = 0;
    } catch (err) {
      // Ein Fehler darf die Bildschleife nicht anhalten. Wiederholt er sich,
      // wird das aktive Modell entfernt; nach 5 Fehlern in Folge wird pausiert.
      this.tickErrorStreak++;
      console.error('[PhiRaum] Fehler im Bildaufbau:', err);
      if (this.activePattern && !this.film && this.tickErrorStreak >= 2) {
        this.failActivePattern(err, 'render');
      }
      if (this.tickErrorStreak <= 5) {
        this.renderRequested = true;
        this.scheduleNextFrame();
      }
    } finally {
      this.isTicking = false;
    }
  };

  /** Führt einen Modell-Aufruf aus; wirft das Modell, wird es entfernt statt die App anzuhalten. */
  private guardPattern(
    where: string,
    fn: (pattern: ActivePatternObject) => void
  ): void {
    const pattern = this.activePattern;
    if (!pattern) return;
    try {
      fn(pattern);
    } catch (err) {
      if (this.activePattern === pattern) this.failActivePattern(err, where);
    }
  }

  private failActivePattern(err: unknown, where: string): void {
    console.error(
      `[PhiRaum] Modell "${this.currentPatternId}" abgestürzt (${where}):`,
      err
    );
    this.detachPattern();
    this.callbacks.onPatternError?.(this.currentPatternId, 'runtime');
    this.requestRender();
  }

  /** Lädt das aktuelle Modell neu, z. B. nach einem Lade- oder Laufzeitfehler. */
  public retryPattern(): void {
    if (this.disposed) return;
    this.mountPattern(this.currentPatternId, this.currentValues);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.film?.dispose();
    this.film = null;
    this.setLive(null);
    this.lessonFrame = undefined;
    this.stopLoop();
    this.resizeObserver.disconnect();
    if (typeof document !== 'undefined') {
      document.removeEventListener(
        'visibilitychange',
        this.handleVisibilityChange
      );
    }
    this.reducedMotionMq?.removeEventListener(
      'change',
      this.handleReducedMotionChange
    );
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.removeEventListener('end', this.handleControlsEnd);
    this.controls.removeEventListener('change', this.handleControlsChange);
    this.controls.dispose();
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown, {
      capture: true,
    });
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('lostpointercapture', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    this.detachPattern();
    this.particles?.dispose();
    this.celestialRadiance.dispose();
    this.quantumStorm?.dispose();
    this.stage.dispose();
    this.axesCross.dispose();
    this.backdrop.dispose();
    this.measureTool.dispose();
    this.pickIndicator.traverse((obj) => {
      const geo = (obj as THREE.Mesh).geometry;
      if (geo) geo.dispose();
    });
    this.pickRingMat.dispose();
    this.pickCoreMat.dispose();
    this.factorOverlay.dispose();
    this.dragIndicator.traverse((obj) => {
      const geo = (obj as THREE.Mesh).geometry;
      if (geo) geo.dispose();
    });
    this.dragRingMat.dispose();
    this.dragCoreMat.dispose();
    this.clipGuideGroup.traverse((obj) => {
      const geo = (obj as THREE.Mesh).geometry;
      if (geo) geo.dispose();
    });
    this.clipGuideFillMat.dispose();
    this.clipGuideLineMat.dispose();
    this.scene.environment = null;
    this.environmentTarget?.dispose();
    this.environmentTarget = null;
    this.bloomPass?.dispose();
    this.outputPass?.dispose();
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.outputPass = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
