import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import {
  PALETTES,
  PaletteConfig,
  PaletteId,
  PATTERN_MAP,
  PatternId,
} from '../patterns/types';
import {
  ActivePatternObject,
  applyWireframeToGroup,
  createPatternObject,
  PiStats,
  updateWireframeGlow,
} from './patternBuilders';
import { createParticleField, ParticleField } from './particleField';
import { createSpatialStage, SpatialStage } from './spatialStage';

export interface BloomConfig {
  enabled: boolean;
  strength: number;
  radius: number;
  threshold: number;
  exposure: number;
}

export const DEFAULT_BLOOM_CONFIG: BloomConfig = {
  enabled: true,
  strength: 0.72,
  radius: 0.48,
  threshold: 0.38,
  exposure: 1.15,
};

export interface SceneCallbacks {
  onContextLost?: () => void;
  onContextRestored?: () => void;
  onWebGLUnavailable?: () => void;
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
  onPiUpdate?: (stats: PiStats) => void;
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
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private stage: SpatialStage;
  private particles: ParticleField;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  private activePattern: ActivePatternObject | null = null;
  private currentPatternId: PatternId;
  private currentPalette: PaletteConfig;
  private currentValues: Record<string, number>;
  private playing: boolean;
  private wireframe = false;
  private autoOrbit = true;
  private isUserDragging = false;
  private orbitResumeDelay = 0;
  private isSoftwareGl: boolean;
  private prefersReducedMotion: boolean;
  private bloomLoop = false;
  private bloomSpeed = 1.0;
  private lastBloomEmit = -1;
  private lastBloomEmitTime = 0;
  private lastPiEmitTime = 0;
  private lastPiEmitTotal = -1;

  private calloutAnchors: THREE.Vector3[] = [];
  private _projVec = new THREE.Vector3();
  private _orbitOffset = new THREE.Vector3();
  private _orbitSpherical = new THREE.Spherical();

  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;

  // Smooth exponential camera preset transition
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;

  // Pixels the scene sits right of center, to stay clear of the left column
  private viewShift = 0;
  private viewShiftGoal = 0;

  private resizeObserver: ResizeObserver;
  private callbacks: SceneCallbacks;
  private handleContextLost: (e: Event) => void;
  private handleContextRestored: () => void;
  private handleControlsStart: () => void;
  private handleControlsEnd: () => void;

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
    this.prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x07090e);
    this.scene.fog = new THREE.FogExp2(0x07090e, 0.022);

    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);
    const pDef = PATTERN_MAP[initialPattern];
    this.camera.position.set(...pDef.cameraPosition);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.bloomConfig.exposure;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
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
          samples: this.renderer.capabilities.isWebGL2 ? 4 : 0,
        }
      );
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
      this.composer.addPass(new RenderPass(this.scene, this.camera));

      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(width, height),
        this.bloomConfig.strength,
        this.bloomConfig.radius,
        this.bloomConfig.threshold
      );
      this.bloomPass.enabled = this.bloomConfig.enabled;
      this.composer.addPass(this.bloomPass);

      this.outputPass = new OutputPass();
      this.composer.addPass(this.outputPass);
    }

    // Zero-dependency procedural studio environment reflections for metallic forms
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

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
    this.scene.add(this.stage.ambientDust);

    // Reactive two-layer mathematical particle field
    this.particles = createParticleField(this.currentPalette);
    this.scene.add(this.particles.group);

    // Smooth OrbitControls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 28;
    this.controls.maxPolarAngle = Math.PI * 0.86;
    this.controls.target.set(...pDef.cameraTarget);
    this.controls.update();

    // Cancel automated camera transition & yield auto-orbit when user interacts
    this.handleControlsStart = () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
      this.isUserDragging = true;
      this.orbitResumeDelay = 1.6;
    };
    this.handleControlsEnd = () => {
      this.isUserDragging = false;
      this.orbitResumeDelay = 1.6;
    };
    this.controls.addEventListener('start', this.handleControlsStart);
    this.controls.addEventListener('end', this.handleControlsEnd);

    // WebGL context safety handlers
    this.handleContextLost = (e: Event) => {
      e.preventDefault();
      this.stopLoop();
      this.callbacks.onContextLost?.();
    };
    this.handleContextRestored = () => {
      this.callbacks.onContextRestored?.();
      this.lastTime = performance.now();
      this.scheduleNextFrame();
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

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Observe container resize smoothly
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    // Begin animation loop
    this.lastTime = performance.now();
    this.tick();
  }

  private mountPattern(id: PatternId, values: Record<string, number>): void {
    if (this.activePattern) {
      this.scene.remove(this.activePattern.group);
      this.activePattern.dispose();
      this.activePattern = null;
    }
    this.currentPatternId = id;
    this.currentValues = { ...values };
    this.activePattern = createPatternObject(
      id,
      this.currentValues,
      this.currentPalette
    );
    this.activePattern.setBloomLoop?.(this.bloomLoop);
    this.activePattern.setBloomSpeed?.(this.bloomSpeed);
    this.lastBloomEmit = -1;
    if (this.wireframe) {
      applyWireframeToGroup(
        this.activePattern.group,
        true,
        this.currentPalette,
        this.elapsed
      );
    }
    this.scene.add(this.activePattern.group);
  }

  public setPattern(id: PatternId, values: Record<string, number>): void {
    if (id === this.currentPatternId) {
      this.updateValues(values);
      return;
    }
    this.mountPattern(id, values);
    const pDef = PATTERN_MAP[id];
    this.cameraGoalPos = new THREE.Vector3(...pDef.cameraPosition);
    this.cameraGoalTarget = new THREE.Vector3(...pDef.cameraTarget);
  }

  public updateValues(values: Record<string, number>): void {
    this.currentValues = { ...values };
    this.activePattern?.updateGeometry(this.currentValues, this.currentPalette);
    if (this.wireframe && this.activePattern) {
      applyWireframeToGroup(
        this.activePattern.group,
        true,
        this.currentPalette,
        this.elapsed
      );
    }
  }

  /**
   * Values that change every frame (microphone). Models read them while
   * animating, so geometry is only rebuilt when the plate figure changes.
   */
  public setLiveValues(id: PatternId, values: Record<string, number>): void {
    if (id !== this.currentPatternId) return;
    const figureChanged =
      values.modeN !== this.currentValues.modeN ||
      values.modeM !== this.currentValues.modeM;
    if (figureChanged) {
      this.updateValues(values);
    } else {
      this.currentValues = { ...values };
    }
  }

  public setPalette(paletteId: PaletteId): void {
    this.currentPalette = PALETTES[paletteId];
    this.keyLight.color.setHex(this.currentPalette.keyLight);
    this.rimLight.color.setHex(this.currentPalette.rimLight);
    this.stage.updatePalette(this.currentPalette.wire);
    this.particles.updatePalette(this.currentPalette);
    this.activePattern?.updatePalette(this.currentPalette, this.currentValues);
    if (this.wireframe && this.activePattern) {
      applyWireframeToGroup(
        this.activePattern.group,
        true,
        this.currentPalette,
        this.elapsed
      );
    }
  }

  public setWireframe(enabled: boolean): void {
    this.wireframe = enabled;
    if (this.activePattern) {
      applyWireframeToGroup(
        this.activePattern.group,
        enabled,
        this.currentPalette,
        this.elapsed
      );
    }
  }

  public setPlaying(playing: boolean): void {
    this.playing = playing;
  }

  public setGridVisible(visible: boolean): void {
    this.stage.group.visible = visible;
  }

  public setParticlesVisible(visible: boolean): void {
    this.particles.setVisible(visible);
  }

  public setAutoOrbit(enabled: boolean): void {
    this.autoOrbit = enabled;
    if (enabled) {
      this.orbitResumeDelay = 0;
    }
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
      this.bloomPass.strength = this.bloomConfig.strength;
      this.bloomPass.radius = this.bloomConfig.radius;
      this.bloomPass.threshold = this.bloomConfig.threshold;
    }
  }

  public setCalloutAnchors(anchors: Array<[number, number, number]>): void {
    this.calloutAnchors = anchors.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  }

  public setBloomProgress(progress: number): void {
    this.activePattern?.setBloomProgress?.(progress);
    this.lastBloomEmit = progress;
    this.callbacks.onBloomChange?.(progress);
  }

  public replayBloom(): void {
    this.activePattern?.replayBloom?.();
    this.lastBloomEmit = 0;
    this.callbacks.onBloomChange?.(0);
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
  }

  public resetCamera(): void {
    const pDef = PATTERN_MAP[this.currentPatternId];
    this.cameraGoalPos = new THREE.Vector3(...pDef.cameraPosition);
    this.cameraGoalTarget = new THREE.Vector3(...pDef.cameraTarget);
  }

  /** Glides the scene sideways by this many pixels. */
  public setViewShift(pixels: number): void {
    this.viewShiftGoal = pixels;
  }

  public getViewShift(): number {
    return this.viewShift;
  }

  private applyViewShift(pixels: number): void {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    // Also updates the aspect ratio and the projection matrix
    this.camera.setViewOffset(width, height, -pixels, 0, width, height);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.applyViewShift(this.viewShift);
    this.renderer.setSize(width, height);
    if (this.composer) {
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(width, height);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(width, height);
    }
  }

  private stopLoop(): void {
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private projectCalloutAnchors(): void {
    const cb = this.callbacks.onProjectAnchors;
    if (!cb || this.calloutAnchors.length === 0) return;
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const patternObj = this.activePattern?.group;
    const points = this.calloutAnchors.map((localPt) => {
      this._projVec.copy(localPt);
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
      return {
        x: (this._projVec.x * 0.5 + 0.5) * width,
        y: (-this._projVec.y * 0.5 + 0.5) * height,
        z: this._projVec.z,
        wx,
        wy,
        wz,
        visible,
      };
    });
    cb(points);
  }

  private drawFrame(): void {
    if (
      this.composer &&
      this.bloomConfig.enabled &&
      this.bloomConfig.strength > 0.001
    ) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private setRenderScale(pixelRatio: number): void {
    this.renderer.setPixelRatio(pixelRatio);
    this.composer?.setPixelRatio(pixelRatio);
  }

  /**
   * Renders the current view once at a higher resolution.
   * `longSide` is the length of the longer image edge in pixels.
   * The model is centered, whatever the view shift on screen.
   */
  public captureImage(longSide: number, transparent: boolean): HTMLCanvasElement {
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
        hide(this.stage.ambientDust);
        this.scene.background = new THREE.Color(0x000000);
      }
      this.drawFrame();

      const source = this.renderer.domElement;
      const image = document.createElement('canvas');
      image.width = source.width;
      image.height = source.height;
      const ctx = image.getContext('2d');
      if (!ctx) throw new Error('Bild zu groß für dieses Gerät');
      ctx.drawImage(source, 0, 0);

      if (transparent) {
        // Additive materials only add light, which the colors already contain
        this.scene.traverseVisible((obj) => {
          const material = (obj as THREE.Mesh).material as THREE.Material | undefined;
          if (material?.blending === THREE.AdditiveBlending) hidden.push(obj);
        });
        hidden.forEach((obj) => (obj.visible = false));
        this.applyTransparency(ctx, image.width, image.height);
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

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const delta = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    const activePlay = this.playing && !this.prefersReducedMotion;
    if (activePlay) {
      this.elapsed += delta;
    }

    // Smooth camera damping transitions when switching patterns / resetting
    if (this.cameraGoalPos && this.cameraGoalTarget) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.cameraGoalPos.x,
        lambda,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.cameraGoalPos.y,
        lambda,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.cameraGoalPos.z,
        lambda,
        delta
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.cameraGoalTarget.x,
        lambda,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.cameraGoalTarget.y,
        lambda,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.cameraGoalTarget.z,
        lambda,
        delta
      );

      if (
        this.camera.position.distanceTo(this.cameraGoalPos) < 0.04 &&
        this.controls.target.distanceTo(this.cameraGoalTarget) < 0.04
      ) {
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    } else if (this.autoOrbit && !this.prefersReducedMotion && !this.isUserDragging) {
      if (this.orbitResumeDelay > 0) {
        this.orbitResumeDelay = Math.max(0, this.orbitResumeDelay - delta);
      } else {
        // Gentle, serene orbital revolution around the mathematical center
        this._orbitOffset.copy(this.camera.position).sub(this.controls.target);
        this._orbitSpherical.setFromVector3(this._orbitOffset);
        this._orbitSpherical.theta += delta * 0.13;
        // Subtle vertical horizon breathing clamped safely above/below poles
        this._orbitSpherical.phi = THREE.MathUtils.clamp(
          this._orbitSpherical.phi + Math.sin(this.elapsed * 0.22) * delta * 0.018,
          0.22,
          Math.PI * 0.82
        );
        this._orbitOffset.setFromSpherical(this._orbitSpherical);
        this.camera.position.copy(this.controls.target).add(this._orbitOffset);
      }
    }

    if (this.viewShift !== this.viewShiftGoal) {
      const next = THREE.MathUtils.damp(this.viewShift, this.viewShiftGoal, 9, delta);
      this.viewShift =
        this.prefersReducedMotion || Math.abs(next - this.viewShiftGoal) < 0.5
          ? this.viewShiftGoal
          : next;
      this.applyViewShift(this.viewShift);
    }

    this.controls.update();
    this.stage.update(this.elapsed);
    this.particles.update(
      this.elapsed,
      delta,
      this.currentPatternId,
      this.currentValues,
      activePlay
    );
    this.activePattern?.updateFrame(
      this.elapsed,
      delta,
      this.currentValues,
      this.currentPalette,
      activePlay
    );

    if (this.wireframe && this.activePattern) {
      updateWireframeGlow(
        this.activePattern.group,
        this.elapsed,
        this.currentPalette
      );
    }

    this.drawFrame();
    this.projectCalloutAnchors();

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

    if (this.activePattern?.getPiStats && this.callbacks.onPiUpdate) {
      const stats = this.activePattern.getPiStats();
      if (stats.total !== this.lastPiEmitTotal && now - this.lastPiEmitTime > 120) {
        this.lastPiEmitTotal = stats.total;
        this.lastPiEmitTime = now;
        this.callbacks.onPiUpdate(stats);
      }
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    this.stopLoop();
    this.resizeObserver.disconnect();
    this.controls.removeEventListener('start', this.handleControlsStart);
    this.controls.removeEventListener('end', this.handleControlsEnd);
    this.controls.dispose();
    this.renderer.domElement.removeEventListener(
      'webglcontextlost',
      this.handleContextLost
    );
    this.renderer.domElement.removeEventListener(
      'webglcontextrestored',
      this.handleContextRestored
    );
    if (this.activePattern) {
      this.scene.remove(this.activePattern.group);
      this.activePattern.dispose();
    }
    this.particles.dispose();
    this.stage.dispose();
    if (this.scene.environment) {
      this.scene.environment.dispose();
    }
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
