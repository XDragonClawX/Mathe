import * as THREE from 'three';
import { PaletteConfig, PatternId } from '../patterns/types';
import {
  buildAizawa,
  buildBarnsley,
  buildChladni,
  buildGrowth,
  buildKlein,
  buildMandelbrot,
  buildPendulum,
  buildRossler,
  buildSpirograph,
  buildTesseract,
  buildUlam,
} from './extendedBuilders';

export interface PiStats {
  estimate: number;
  total: number;
  inside: number;
  polygonN: number;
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
  getPiStats?: () => PiStats;
  resetPi?: () => void;
  setWireframe?: (enabled: boolean, palette: PaletteConfig) => void;
  dispose: () => void;
}

// Reusable scratch objects to prevent per-frame allocations
const _dummy = new THREE.Object3D();
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _colA = new THREE.Color();
const _colB = new THREE.Color();
const _colC = new THREE.Color();
const _colOut = new THREE.Color();

function sampleGradient(t: number, palette: PaletteConfig, target: THREE.Color): THREE.Color {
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

function disposeObjectTree(group: THREE.Group): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  const disposeMat = (m: THREE.Material | undefined) => {
    if (m && !seenMat.has(m)) {
      seenMat.add(m);
      m.dispose();
    }
  };
  group.traverse((obj) => {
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
    disposeMat(obj.userData?.__solidMaterial as THREE.Material | undefined);
    disposeMat(obj.userData?.__wireMaterial as THREE.Material | undefined);
  });
}

const WIREFRAME_VERT = /* glsl */ `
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
      vec4 mvPos = viewMatrix * worldPos;
    #else
      vec4 worldPos = modelMatrix * localPos;
      vec4 mvPos = viewMatrix * worldPos;
    #endif

    vWorldPos = worldPos.xyz;
    vCamDist = length(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const WIREFRAME_FRAG = /* glsl */ `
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
  });
}

/**
 * Updates time and palette uniforms on every active golden-ratio wireframe glow shader.
 */
export function updateWireframeGlow(
  group: THREE.Group,
  elapsed: number,
  palette: PaletteConfig
): void {
  group.traverse((obj) => {
    const mat = (obj as THREE.Mesh & THREE.Line).material as
      | THREE.ShaderMaterial
      | undefined;
    if (mat && mat.isShaderMaterial && mat.uniforms?.uTime) {
      mat.uniforms.uTime.value = elapsed;
      if (mat.uniforms.uCore) mat.uniforms.uCore.value.set(palette.core);
      if (mat.uniforms.uMid) mat.uniforms.uMid.value.set(palette.mid);
      if (mat.uniforms.uOuter) mat.uniforms.uOuter.value.set(palette.outer);
    }
  });
}

/**
 * Switches all meshes and guide lines in a pattern sculpture cleanly between
 * full PBR solid shading and the dynamic golden-ratio wireframe glow shader.
 * Vertex colors & InstancedMesh instanceColors are preserved automatically.
 */
export function applyWireframeToGroup(
  group: THREE.Group,
  enabled: boolean,
  palette: PaletteConfig,
  elapsed = 0
): void {
  group.traverse((obj) => {
    if (obj.userData?.hideInWireframe) {
      obj.visible = !enabled;
      return;
    }

    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (!mesh.userData.__solidMaterial) {
        mesh.userData.__solidMaterial = mesh.material;
      }
      const solidMat = mesh.userData.__solidMaterial as THREE.Material & {
        color?: THREE.Color;
        vertexColors?: boolean;
        side?: THREE.Side;
        opacity?: number;
        transparent?: boolean;
      };

      if (enabled) {
        let wireMat = mesh.userData.__wireMaterial as
          | THREE.ShaderMaterial
          | undefined;
        const targetOpacity =
          typeof mesh.userData.wireOpacity === 'number'
            ? mesh.userData.wireOpacity
            : solidMat.transparent
              ? Math.max(0.5, solidMat.opacity ?? 0.65)
              : 0.78;
        const useVertexCols = Boolean(solidMat.vertexColors);
        const baseColor = useVertexCols
          ? new THREE.Color(0xffffff)
          : solidMat.color
            ? solidMat.color.clone()
            : new THREE.Color(palette.core);

        if (!wireMat) {
          wireMat = createWireframeGlowMaterial({
            baseColor,
            vertexColors: useVertexCols,
            opacity: targetOpacity,
            side: solidMat.side ?? THREE.FrontSide,
            palette,
            isLine: false,
          });
          mesh.userData.__wireMaterial = wireMat;
        } else {
          wireMat.uniforms.uBaseColor.value.copy(baseColor);
          wireMat.uniforms.uBaseOpacity.value = targetOpacity;
          wireMat.uniforms.uCore.value.set(palette.core);
          wireMat.uniforms.uMid.value.set(palette.mid);
          wireMat.uniforms.uOuter.value.set(palette.outer);
        }
        wireMat.uniforms.uTime.value = elapsed;
        mesh.material = wireMat;
      } else {
        mesh.material = solidMat;
      }
      return;
    }

    if ((obj as THREE.Line).isLine) {
      const line = obj as THREE.Line;
      if (!line.userData.__solidMaterial) {
        line.userData.__solidMaterial = line.material;
      }
      const solidMat = line.userData.__solidMaterial as THREE.LineBasicMaterial;
      if (enabled) {
        let wireMat = line.userData.__wireMaterial as
          | THREE.ShaderMaterial
          | undefined;
        const targetOpacity =
          typeof line.userData.wireOpacity === 'number'
            ? line.userData.wireOpacity
            : Math.min(1, (solidMat.opacity ?? 0.65) + 0.25);
        const useVertexCols = Boolean(solidMat.vertexColors);
        const baseColor = useVertexCols
          ? new THREE.Color(0xffffff)
          : solidMat.color
            ? solidMat.color.clone()
            : new THREE.Color(palette.core);

        if (!wireMat) {
          wireMat = createWireframeGlowMaterial({
            baseColor,
            vertexColors: useVertexCols,
            opacity: targetOpacity,
            side: THREE.FrontSide,
            palette,
            isLine: true,
          });
          line.userData.__wireMaterial = wireMat;
        } else {
          wireMat.uniforms.uBaseColor.value.copy(baseColor);
          wireMat.uniforms.uBaseOpacity.value = targetOpacity;
          wireMat.uniforms.uCore.value.set(palette.core);
          wireMat.uniforms.uMid.value.set(palette.mid);
          wireMat.uniforms.uOuter.value.set(palette.outer);
        }
        wireMat.uniforms.uTime.value = elapsed;
        line.material = wireMat;
      } else {
        line.material = solidMat;
      }
    }
  });
}

/* ============================================================================
 * 1. FIBONACCI / PHYLLOTAXIS
 * Sculpted metallic seed capsules arranged by divergence angle on a dome.
 * ============================================================================ */
function buildFibonacci(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_COUNT = 900;

  // Sculpted seed teardrop via LatheGeometry (richer silhouette than spheres)
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.08, -0.09),
    new THREE.Vector2(0.115, 0.0),
    new THREE.Vector2(0.085, 0.11),
    new THREE.Vector2(0.025, 0.21),
    new THREE.Vector2(0.001, 0.24),
  ];
  const seedGeo = new THREE.LatheGeometry(profile, 14);
  const seedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.72,
  });

  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, MAX_COUNT);
  seeds.frustumCulled = false;
  seeds.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  seeds.userData.wireOpacity = 0.88;
  group.add(seeds);

  // Subtle guiding Fibonacci spiral line connecting inner-to-outer points (pre-allocated)
  const MAX_GUIDE = Math.ceil(MAX_COUNT / 8) + 2;
  const guideBuffer = new Float32Array(MAX_GUIDE * 3);
  const guideAttr = new THREE.BufferAttribute(guideBuffer, 3);
  const guideMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const guideGeo = new THREE.BufferGeometry();
  guideGeo.setAttribute('position', guideAttr);
  guideGeo.setDrawRange(0, 0);
  const guideLine = new THREE.Line(guideGeo, guideMat);
  guideLine.userData.wireOpacity = 0.58;
  group.add(guideLine);

  // Subtle equatorial base ring framing the phyllotaxis disc
  const rimGeo = new THREE.TorusGeometry(4.7, 0.018, 12, 128);
  const rimMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.85,
    transparent: true,
    opacity: 0.45,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = -0.35;
  rimMesh.userData.wireOpacity = 0.55;
  group.add(rimMesh);

  let phase = 0;
  // Smooth organic sunflower blooming state (auto-blooms gracefully on mount)
  let bloomProgress = 0.0;
  let bloomSpeed = 1.0;
  let autoBloom = true;
  let bloomLoop = false;
  let loopHoldTimer = 0;
  const BLOOM_DURATION = 5.4; // seconds for full graceful opening at 1.0x speed

  // Gentle botanical ease-out with subtle natural overshoot on individual seed unfurl
  function easeOutBackSoft(x: number): number {
    const c1 = 0.95;
    const c3 = c1 + 1;
    const xm = x - 1;
    return 1 + c3 * xm * xm * xm + c1 * xm * xm;
  }

  function easeOutCubic(x: number): number {
    const inv = 1 - x;
    return 1 - inv * inv * inv;
  }

  function applyLayout(
    values: Record<string, number>,
    palette: PaletteConfig,
    t: number
  ) {
    const count = Math.max(40, Math.min(MAX_COUNT, Math.round(values.count)));
    const angleRad = THREE.MathUtils.degToRad(values.angle);
    const dome = values.dome;
    const maxR = 4.45;
    const scaleNorm = maxR / Math.sqrt(count);
    const bp = Math.max(0, Math.min(1, bloomProgress));

    seeds.count = count;
    let guideIdx = 0;

    // Outer frame ring breathes delicately in sync with overall blossom radius
    const rimScale = 0.18 + 0.82 * easeOutCubic(Math.min(1, bp * 1.15));
    rimMesh.scale.setScalar(rimScale);
    rimMat.opacity = 0.12 + 0.34 * easeOutCubic(bp);

    for (let i = 0; i < count; i++) {
      const frac = i / count;

      // Staggered seed emergence: inner meristem buds first, outer spiral unfurls outward
      const birthStart = frac * 0.8;
      const birthWindow = 0.22;
      const rawLife = (bp - birthStart) / birthWindow;

      if (rawLife <= 0) {
        // Seed has not sprouted yet
        _dummy.position.set(0, dome * 1.25, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        seeds.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const life = Math.min(1, rawLife);
      const radialEase = easeOutCubic(life);
      const scaleEase = Math.max(0.001, easeOutBackSoft(life));

      // Subtle spiral unwind rotation as each seed opens from the center
      const unwindOffset = (1 - radialEase) * 0.85;
      const rTarget = scaleNorm * Math.sqrt(i + 0.5);
      const r = rTarget * (0.06 + 0.94 * radialEase);
      const theta = i * angleRad - unwindOffset;

      // Smooth parabolic dome or chalice curvature + gentle traveling ripple
      const wave =
        Math.sin(rTarget * 1.45 - t * 2.1) *
        0.16 *
        (0.25 + 0.75 * frac) *
        radialEase;
      const budLift = (1 - radialEase) * 0.52;
      const y = dome * (1.25 - frac * frac * 1.9 * radialEase) + wave + budLift;

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;

      _dummy.position.set(x, y, z);

      // Young buds stand nearly upright; mature seeds gracefully open along dome normal
      const openFactor = easeOutCubic(life);
      const slope = -dome * 3.8 * frac * 0.18 * openFactor - (1 - openFactor) * 0.08;
      _vecA.set(Math.cos(theta) * slope, 1, Math.sin(theta) * slope).normalize();
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);

      const baseSize =
        (0.58 + frac * 0.68) * (1 + 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase);
      const size = baseSize * scaleEase;
      _dummy.scale.set(size * 0.95, size * 1.05, size * 0.95);
      _dummy.updateMatrix();
      seeds.setMatrixAt(i, _dummy.matrix);

      // Newly emerging seeds glow warmly from the core before ripening to outer hue
      const ripen = easeOutCubic(life);
      const glowBoost = 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase;
      const colorPos = Math.min(1, Math.max(0, frac * 1.05 * ripen - glowBoost));
      sampleGradient(colorPos, palette, _colOut);
      seeds.setColorAt(i, _colOut);

      // Record every 8th sprouted seed for unfolding Fibonacci parastichy trace
      if (i % 8 === 0 && life > 0.2 && guideIdx < MAX_GUIDE) {
        guideAttr.setXYZ(guideIdx, x, y - 0.12, z);
        guideIdx++;
      }
    }
    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();

    guideAttr.needsUpdate = true;
    guideGeo.setDrawRange(0, guideIdx);
    rimMesh.position.y = dome * (1.25 - 1.9 * easeOutCubic(bp)) - 0.15;
  }

  let lastValues = initialValues;
  let lastPalette = initialPalette;

  applyLayout(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      lastValues = values;
      lastPalette = palette;
      applyLayout(values, palette, phase);
    },
    updatePalette(palette, values) {
      lastValues = values;
      lastPalette = palette;
      guideMat.color.set(palette.wire);
      rimMat.color.set(palette.wire);
      applyLayout(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      lastValues = values;
      lastPalette = palette;
      if (playing) {
        phase += delta * Math.max(0, values.speed);
        // Gentle golden spiral rotation slows slightly as flower reaches full bloom
        const spinBoost = autoBloom
          ? 0.14 + 0.1 * Math.min(2, bloomSpeed)
          : 0.08;
        group.rotation.y += delta * spinBoost * (0.35 + values.speed * 0.5);

        if (autoBloom) {
          bloomProgress += (delta * bloomSpeed) / BLOOM_DURATION;
          if (bloomProgress >= 1) {
            bloomProgress = 1;
            if (bloomLoop) {
              loopHoldTimer += delta;
              if (loopHoldTimer > 1.8) {
                loopHoldTimer = 0;
                bloomProgress = 0;
              }
            } else {
              autoBloom = false;
            }
          }
        }
      }
      applyLayout(values, palette, phase);
    },
    setBloomProgress(progress: number) {
      bloomProgress = Math.max(0, Math.min(1, progress));
      autoBloom = false;
      loopHoldTimer = 0;
      applyLayout(lastValues, lastPalette, phase);
    },
    replayBloom() {
      bloomProgress = 0;
      autoBloom = true;
      loopHoldTimer = 0;
    },
    setBloomLoop(loop: boolean) {
      bloomLoop = loop;
      if (loop && bloomProgress >= 1) {
        loopHoldTimer = 0;
        autoBloom = true;
      }
    },
    setBloomSpeed(speed: number) {
      bloomSpeed = Math.max(0.2, Math.min(3.0, speed));
    },
    getBloomProgress() {
      return bloomProgress;
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 2. NAUTILUS / LOGARITHMIC SPIRAL
 * Sculptural 3D tapering shell with metallic chamber septum rings.
 * ============================================================================ */
function buildNautilus(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.34,
    metalness: 0.42,
    clearcoat: 0.65,
    clearcoatRoughness: 0.25,
    side: THREE.DoubleSide,
  });
  let shellMesh = new THREE.Mesh(new THREE.BufferGeometry(), shellMat);
  shellMesh.userData.wireOpacity = 0.72;
  group.add(shellMesh);

  const wireMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.45,
  });
  const spineLine = new THREE.Line(new THREE.BufferGeometry(), wireMat);
  spineLine.userData.wireOpacity = 0.9;
  group.add(spineLine);

  const MAX_CHAMBERS = 64;
  const ringGeo = new THREE.TorusGeometry(1, 0.028, 10, 36);
  const ringMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.88,
  });
  const chambers = new THREE.InstancedMesh(ringGeo, ringMat, MAX_CHAMBERS);
  chambers.frustumCulled = false;
  chambers.userData.wireOpacity = 0.75;
  group.add(chambers);

  let animTime = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const b = values.growth;
    const turns = values.turns;
    const pitch = values.pitch;
    const chamberCount = Math.max(8, Math.min(MAX_CHAMBERS, Math.round(values.chambers)));

    const maxTheta = turns * Math.PI * 2;
    const uSegs = 140;
    const vSegs = 28;
    // Normalize radius so shell fits nicely regardless of growth rate
    const rawMaxR = Math.exp(b * maxTheta);
    const scaleFactor = 3.85 / rawMaxR;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const spinePts: number[] = [];

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.44 * (0.28 + 0.72 * u);
      const centerY = (u - 0.5) * pitch * 3.4;

      const cx = Math.cos(theta) * R;
      const cz = Math.sin(theta) * R;
      spinePts.push(cx, centerY, cz);

      // Subtle spiral rib modulation for tactile natural shell texture
      const rib = 1 + 0.045 * Math.sin(u * chamberCount * Math.PI * 2);

      // Local frame
      const radX = Math.cos(theta);
      const radZ = Math.sin(theta);

      sampleGradient(1 - u * 0.92, palette, _colOut);

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        const px = cx + radX * cosP * tubeR * rib;
        const py = centerY + sinP * tubeR * 1.12 * rib;
        const pz = cz + radZ * cosP * tubeR * rib;

        positions.push(px, py, pz);

        // Shade crest subtly brighter for sculptural readability
        const crestShade = 0.78 + 0.28 * Math.max(0, sinP * 0.6 + 0.4);
        colors.push(
          Math.min(1, _colOut.r * crestShade),
          Math.min(1, _colOut.g * crestShade),
          Math.min(1, _colOut.b * crestShade)
        );
      }
    }

    const row = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * row + j;
        const c = (i + 1) * row + j;
        const d = (i + 1) * row + (j + 1);
        const e = i * row + (j + 1);
        indices.push(a, c, e, c, d, e);
      }
    }

    const newGeo = new THREE.BufferGeometry();
    newGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    newGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    newGeo.setIndex(indices);
    newGeo.computeVertexNormals();

    shellMesh.geometry.dispose();
    shellMesh.geometry = newGeo;

    spineLine.geometry.dispose();
    spineLine.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(spinePts, 3)
    );

    // Metallic chamber septum rings along the spiral
    chambers.count = chamberCount;
    for (let i = 0; i < chamberCount; i++) {
      const u = (i + 1) / (chamberCount + 0.5);
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.46 * (0.28 + 0.72 * u);
      const cy = (u - 0.5) * pitch * 3.4;

      _dummy.position.set(Math.cos(theta) * R, cy, Math.sin(theta) * R);

      // Align torus normal with spiral tangent
      const dt = 0.01;
      const R2 = Math.exp(b * (theta + dt)) * scaleFactor;
      _vecA.set(
        Math.cos(theta + dt) * R2 - Math.cos(theta) * R,
        (dt / maxTheta) * pitch * 3.4,
        Math.sin(theta + dt) * R2 - Math.sin(theta) * R
      ).normalize();
      _vecB.set(0, 0, 1);
      _dummy.quaternion.setFromUnitVectors(_vecB, _vecA);
      _dummy.scale.set(tubeR, tubeR * 1.12, 1);
      _dummy.updateMatrix();
      chambers.setMatrixAt(i, _dummy.matrix);
    }
    chambers.instanceMatrix.needsUpdate = true;
    chambers.computeBoundingSphere();

    ringMat.color.set(palette.core);
    wireMat.color.set(palette.wire);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.22;
        group.rotation.x = Math.sin(animTime * 0.35) * 0.14;
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 3. HARMONIC WAVE FIELD
 * Animated 3D interference surface with fine crest wireframe overlay.
 * ============================================================================ */
function buildWave(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const SEGMENTS = 84;
  const SIZE = 11.4;

  const surfaceGeo = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);
  surfaceGeo.rotateX(-Math.PI / 2);

  const posAttr = surfaceGeo.attributes.position as THREE.BufferAttribute;
  const vertexCount = posAttr.count;
  const colorArray = new Float32Array(vertexCount * 3);
  surfaceGeo.setAttribute('color', new THREE.BufferAttribute(colorArray, 3));

  const surfaceMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.48,
    side: THREE.DoubleSide,
  });
  const surfaceMesh = new THREE.Mesh(surfaceGeo, surfaceMat);
  surfaceMesh.userData.wireOpacity = 0.84;
  group.add(surfaceMesh);

  // Delicate floating wireframe layer echoing topological contour lines
  const wireMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
  });
  const wireMesh = new THREE.Mesh(surfaceGeo, wireMat);
  wireMesh.position.y = 0.018;
  wireMesh.userData.hideInWireframe = true;
  group.add(wireMesh);

  // Precompute polar coordinates for each grid vertex
  const baseR = new Float32Array(vertexCount);
  const baseTheta = new Float32Array(vertexCount);
  for (let i = 0; i < vertexCount; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    baseR[i] = Math.hypot(x, z);
    baseTheta[i] = Math.atan2(z, x);
  }

  let phase = 0;

  function deform(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const amp = values.amplitude;
    const freq = values.frequency;
    const sym = Math.round(values.symmetry);
    const colors = surfaceGeo.attributes.color as THREE.BufferAttribute;

    for (let i = 0; i < vertexCount; i++) {
      const r = baseR[i];
      const theta = baseTheta[i];
      const falloff = Math.exp(-r * 0.17);
      const edgeFade = Math.max(0, 1 - Math.pow(r / 6.3, 6));
      const angular = sym === 0 ? 1 : Math.cos(sym * theta);
      const h = amp * Math.sin(freq * r - t * 2.2) * angular * falloff * edgeFade;

      posAttr.setY(i, h);

      const normH = (h / Math.max(0.2, amp) + 1) * 0.5;
      sampleGradient(1 - normH, palette, _colOut);
      // Subtly dim outer rim into obsidian void
      const brightness = 0.25 + 0.75 * edgeFade;
      colors.setXYZ(
        i,
        _colOut.r * brightness,
        _colOut.g * brightness,
        _colOut.b * brightness
      );
    }

    posAttr.needsUpdate = true;
    colors.needsUpdate = true;
    surfaceGeo.computeVertexNormals();
  }

  deform(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      deform(values, palette, phase);
    },
    updatePalette(palette, values) {
      wireMat.color.set(palette.wire);
      deform(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta * values.speed;
        group.rotation.y += delta * 0.05;
      }
      deform(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 4. LISSAJOUS 3D HARMONIC KNOT
 * Metallic vertex-colored tube with animated tracer beads orbiting the path.
 * ============================================================================ */
function buildLissajous(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const tubeMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
  });
  const tubeMesh = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tubeMesh.userData.wireOpacity = 0.86;
  group.add(tubeMesh);

  // Faint secondary wireframe halo showing harmonic shadow
  const haloMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.22,
  });
  const haloLine = new THREE.Line(new THREE.BufferGeometry(), haloMat);
  haloLine.scale.setScalar(1.18);
  haloLine.userData.wireOpacity = 0.5;
  group.add(haloLine);

  // Animated tracer beads gliding along the knot
  const BEAD_COUNT = 12;
  const beadGeo = new THREE.SphereGeometry(0.11, 16, 16);
  const beadMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
  });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  group.add(beads);

  let currentCurve: THREE.CatmullRomCurve3 | null = null;
  let phase = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const a = Math.round(values.freqA);
    const b = Math.round(values.freqB);
    const c = Math.round(values.freqC);
    const deltaRad = THREE.MathUtils.degToRad(values.phase);

    const pts: THREE.Vector3[] = [];
    const samples = 420;
    const scale = 3.25;

    for (let i = 0; i < samples; i++) {
      const t = (i / samples) * Math.PI * 2;
      pts.push(
        new THREE.Vector3(
          Math.sin(a * t + deltaRad) * scale,
          Math.sin(b * t) * (scale * 0.78),
          Math.sin(c * t) * scale
        )
      );
    }

    currentCurve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
    const newTubeGeo = new THREE.TubeGeometry(currentCurve, 360, 0.085, 14, true);

    const pos = newTubeGeo.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const yNorm = (pos.getY(i) / (scale * 0.78) + 1) * 0.5;
      const grad = 0.5 + 0.5 * Math.sin(yNorm * Math.PI);
      sampleGradient(1 - yNorm * 0.85 - grad * 0.1, palette, _colOut);
      cols[i * 3] = _colOut.r;
      cols[i * 3 + 1] = _colOut.g;
      cols[i * 3 + 2] = _colOut.b;
    }
    newTubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

    tubeMesh.geometry.dispose();
    tubeMesh.geometry = newTubeGeo;

    haloLine.geometry.dispose();
    haloLine.geometry = new THREE.BufferGeometry().setFromPoints([...pts, pts[0]]);
    haloMat.color.set(palette.wire);
    beadMat.color.set(palette.core);
  }

  function updateBeads(t: number) {
    if (!currentCurve) return;
    for (let i = 0; i < BEAD_COUNT; i++) {
      const u = ((t * 0.14 + i / BEAD_COUNT) % 1 + 1) % 1;
      currentCurve.getPointAt(u, _vecA);
      _dummy.position.copy(_vecA);
      const s = 0.7 + 0.55 * (1 - (i % 3) * 0.25);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      beads.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.computeBoundingSphere();
  }

  rebuild(initialValues, initialPalette);
  updateBeads(0);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
      updateBeads(phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.18;
      }
      updateBeads(phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 5. LORENZ ATTRACTOR
 * Real-time RK4 chaotic butterfly ribbon with flowing stream particles.
 * ============================================================================ */
function buildLorenz(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const STEPS = 2800;
  const linePositions = new Float32Array(STEPS * 3);
  const lineColors = new Float32Array(STEPS * 3);
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  lineGeo.setAttribute('color', new THREE.BufferAttribute(lineColors, 3));

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
  });
  const trajectory = new THREE.Line(lineGeo, lineMat);
  group.add(trajectory);

  // Subtle translucent tube along core segment for 3D light reflection
  const tubeMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.3,
    metalness: 0.65,
    transparent: true,
    opacity: 0.42,
  });
  const tubeMesh = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tubeMesh.userData.wireOpacity = 0.8;
  group.add(tubeMesh);

  // Flowing stream particles racing along the chaotic orbit
  const STREAM_COUNT = 28;
  const pGeo = new THREE.SphereGeometry(0.085, 12, 12);
  const pMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const stream = new THREE.InstancedMesh(pGeo, pMat, STREAM_COUNT);
  stream.frustumCulled = false;
  group.add(stream);

  let phase = 0;

  function integrate(values: Record<string, number>, palette: PaletteConfig) {
    const sigma = values.sigma;
    const rho = values.rho;
    const beta = values.beta;

    let x = 0.1;
    let y = 0.0;
    let z = 0.0;
    const dt = 0.0068;
    const scale = 0.175;
    const zOffset = Math.max(12, rho * 0.88);

    // Warm-up steps so initial transient settles cleanly onto the attractor
    for (let i = 0; i < 400; i++) {
      const dx = sigma * (y - x);
      const dy = x * (rho - z) - y;
      const dz = x * y - beta * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
    }

    const pos = lineGeo.attributes.position as THREE.BufferAttribute;
    const col = lineGeo.attributes.color as THREE.BufferAttribute;
    const tubePts: THREE.Vector3[] = [];

    for (let i = 0; i < STEPS; i++) {
      // RK2 midpoint integration for crisp stability across parameter ranges
      const k1x = sigma * (y - x);
      const k1y = x * (rho - z) - y;
      const k1z = x * y - beta * z;

      const mx = x + k1x * dt * 0.5;
      const my = y + k1y * dt * 0.5;
      const mz = z + k1z * dt * 0.5;

      const k2x = sigma * (my - mx);
      const k2y = mx * (rho - mz) - my;
      const k2z = mx * my - beta * mz;

      x += k2x * dt;
      y += k2y * dt;
      z += k2z * dt;

      // Clamp gracefully if user picks extreme values
      if (!Number.isFinite(x) || Math.abs(x) > 80) {
        x = 0.1;
        y = 0.0;
        z = 0.0;
      }

      const px = x * scale;
      const py = (z - zOffset) * scale + 0.35;
      const pz = y * scale;

      pos.setXYZ(i, px, py, pz);

      const speedMag = Math.min(1, Math.hypot(k2x, k2y, k2z) / 95);
      sampleGradient(1 - speedMag * 0.85, palette, _colOut);
      col.setXYZ(i, _colOut.r, _colOut.g, _colOut.b);

      if (i % 7 === 0 && tubePts.length < 240) {
        tubePts.push(new THREE.Vector3(px, py, pz));
      }
    }

    pos.needsUpdate = true;
    col.needsUpdate = true;
    lineGeo.computeBoundingSphere();

    if (tubePts.length > 6) {
      const curve = new THREE.CatmullRomCurve3(tubePts);
      const newTube = new THREE.TubeGeometry(curve, 220, 0.038, 6, false);
      const tPos = newTube.attributes.position as THREE.BufferAttribute;
      const tCols = new Float32Array(tPos.count * 3);
      for (let i = 0; i < tPos.count; i++) {
        const yNorm = THREE.MathUtils.clamp((tPos.getY(i) + 2.8) / 5.6, 0, 1);
        sampleGradient(1 - yNorm, palette, _colOut);
        tCols[i * 3] = _colOut.r;
        tCols[i * 3 + 1] = _colOut.g;
        tCols[i * 3 + 2] = _colOut.b;
      }
      newTube.setAttribute('color', new THREE.BufferAttribute(tCols, 3));
      tubeMesh.geometry.dispose();
      tubeMesh.geometry = newTube;
    }

    pMat.color.set(palette.core);
  }

  function updateParticles(t: number) {
    const pos = lineGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < STREAM_COUNT; i++) {
      const idx =
        Math.floor(((t * 140 + (i / STREAM_COUNT) * STEPS) % STEPS + STEPS) % STEPS);
      _dummy.position.set(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
      _dummy.scale.setScalar(0.65 + (i % 3) * 0.25);
      _dummy.updateMatrix();
      stream.setMatrixAt(i, _dummy.matrix);
    }
    stream.instanceMatrix.needsUpdate = true;
    stream.computeBoundingSphere();
  }

  integrate(initialValues, initialPalette);
  updateParticles(0);

  return {
    group,
    updateGeometry(values, palette) {
      integrate(values, palette);
      updateParticles(phase);
    },
    updatePalette(palette, values) {
      integrate(values, palette);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        phase += delta * Math.max(0, values.speed);
        group.rotation.y += delta * 0.14 * (0.4 + values.speed * 0.4);
      }
      updateParticles(phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 6. RHODONEA & LAYERED BOTANICAL ROSE
 * Organic 3D polar petals stacked in counter-rotating harmonic tiers.
 * ============================================================================ */
function buildRose(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  let layerGroup = new THREE.Group();
  group.add(layerGroup);

  const lineMatPool: THREE.LineBasicMaterial[] = [];
  const ribbonMatPool: THREE.MeshPhysicalMaterial[] = [];
  let animTime = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    // Clear previous layers safely
    disposeObjectTree(layerGroup);
    group.remove(layerGroup);
    layerGroup = new THREE.Group();
    group.add(layerGroup);
    lineMatPool.length = 0;
    ribbonMatPool.length = 0;

    const n = Math.round(values.petals);
    const layers = Math.max(3, Math.round(values.layers));
    const twist = values.twist;
    const openness = values.openness;

    const samples = 240;

    for (let l = 0; l < layers; l++) {
      const frac = l / Math.max(1, layers - 1);
      const radiusBase = 1.05 + frac * 3.15 * openness;
      const tierY = (0.5 - frac) * 2.15 + Math.sin(frac * Math.PI) * 0.4;
      const rotationOffset = l * twist * (Math.PI / Math.max(2, n));

      sampleGradient(frac, palette, _colOut);

      // Sculptural glowing rim curve
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= samples; i++) {
        const theta = (i / samples) * Math.PI * 2;
        const lobe = Math.abs(Math.cos((n * theta) / 2));
        const r = radiusBase * (0.34 + 0.72 * Math.pow(lobe, 0.75 + frac * 0.35));
        const cupY =
          tierY + Math.pow(r / 4.2, 1.8) * (1.25 + (1 - frac) * 0.9) - 0.65;
        pts.push(
          new THREE.Vector3(
            Math.cos(theta + rotationOffset) * r,
            cupY,
            Math.sin(theta + rotationOffset) * r
          )
        );
      }

      const curveGeo = new THREE.BufferGeometry().setFromPoints(pts);
      const lMat = new THREE.LineBasicMaterial({
        color: _colOut.clone(),
        transparent: true,
        opacity: 0.78 - frac * 0.25,
      });
      lineMatPool.push(lMat);
      layerGroup.add(new THREE.Line(curveGeo, lMat));

      // Delicate translucent petal ribbon connecting inner ring to outer lobe
      const positions: number[] = [];
      const indices: number[] = [];
      const innerScale = 0.26;
      for (let i = 0; i <= samples; i++) {
        const p = pts[i];
        positions.push(
          p.x * innerScale,
          tierY - 0.85,
          p.z * innerScale,
          p.x,
          p.y,
          p.z
        );
        if (i < samples) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const ribGeo = new THREE.BufferGeometry();
      ribGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      ribGeo.setIndex(indices);
      ribGeo.computeVertexNormals();

      const ribMat = new THREE.MeshPhysicalMaterial({
        color: _colOut.clone(),
        roughness: 0.35,
        metalness: 0.45,
        transparent: true,
        opacity: 0.16 + (1 - frac) * 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      ribbonMatPool.push(ribMat);
      const ribMesh = new THREE.Mesh(ribGeo, ribMat);
      ribMesh.userData.wireOpacity = 0.48 + (1 - frac) * 0.24;
      layerGroup.add(ribMesh);
    }

    // Glowing golden stamen core
    const coreGeo = new THREE.IcosahedronGeometry(0.32, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      emissive: palette.mid,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.7,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.22;
    coreMesh.userData.wireOpacity = 0.85;
    layerGroup.add(coreMesh);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.16;
        // Subtle breathing harmonic motion across layers
        layerGroup.children.forEach((child, idx) => {
          const tier = Math.floor(idx / 2);
          child.position.y = Math.sin(animTime * 1.15 - tier * 0.42) * 0.08;
        });
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 7. FOURIER SERIES & CONFIGURABLE HARMONIC OVERTONES
 * Rotating epicycle tower connected to a 3D extruded wave & harmonic ribbon.
 * ============================================================================ */
function buildFourier(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_H = 8;
  const WAVE_SAMPLES = 220;
  const EPIC_X = -3.35;
  const WAVE_START_X = -1.15;
  const WAVE_LEN = 6.55;

  // Unit circle geometry reused for each harmonic epicycle ring
  const ringSegs = 72;
  const unitPts: THREE.Vector3[] = [];
  for (let i = 0; i < ringSegs; i++) {
    const a = (i / ringSegs) * Math.PI * 2;
    unitPts.push(new THREE.Vector3(Math.cos(a), Math.sin(a), 0));
  }
  const unitCircleGeo = new THREE.BufferGeometry().setFromPoints(unitPts);

  const rings: THREE.LineLoop[] = [];
  const ringMats: THREE.LineBasicMaterial[] = [];
  for (let i = 0; i < MAX_H; i++) {
    const mat = new THREE.LineBasicMaterial({
      color: initialPalette.wire,
      transparent: true,
      opacity: 0.42 - i * 0.032,
      depthWrite: false,
    });
    const loop = new THREE.LineLoop(unitCircleGeo, mat);
    rings.push(loop);
    ringMats.push(mat);
    group.add(loop);
  }

  // Radius vector arms connecting cumulative epicycle centers
  const armBuf = new Float32Array(MAX_H * 2 * 3);
  const armAttr = new THREE.BufferAttribute(armBuf, 3);
  const armGeo = new THREE.BufferGeometry();
  armGeo.setAttribute('position', armAttr);
  armGeo.setDrawRange(0, 0);
  const armMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.9,
  });
  const arms = new THREE.LineSegments(armGeo, armMat);
  group.add(arms);

  // Pivot joint spheres (center + tip of each active epicycle)
  const jointGeo = new THREE.SphereGeometry(0.065, 12, 12);
  const jointMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.85,
  });
  const joints = new THREE.InstancedMesh(jointGeo, jointMat, MAX_H + 1);
  joints.frustumCulled = false;
  group.add(joints);

  // Luminous tip writing head on the final epicycle
  const tipGeo = new THREE.SphereGeometry(0.115, 16, 16);
  const tipMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const tipSphere = new THREE.Mesh(tipGeo, tipMat);
  group.add(tipSphere);

  // Connecting bridge line from epicycle tip to leading edge of wave
  const bridgeBuf = new Float32Array(2 * 3);
  const bridgeAttr = new THREE.BufferAttribute(bridgeBuf, 3);
  const bridgeGeo = new THREE.BufferGeometry();
  bridgeGeo.setAttribute('position', bridgeAttr);
  const bridgeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
  });
  const bridgeLine = new THREE.Line(bridgeGeo, bridgeMat);
  group.add(bridgeLine);

  // Equilibrium datum axis running down the wave center
  const axisGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(WAVE_START_X, 0, 0),
    new THREE.Vector3(WAVE_START_X + WAVE_LEN, 0, 0),
  ]);
  const axisMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  group.add(new THREE.Line(axisGeo, axisMat));

  // Leading marker bead at wave origin
  const waveHead = new THREE.Mesh(tipGeo, tipMat);
  waveHead.scale.setScalar(0.8);
  group.add(waveHead);

  // Primary summed Fourier 3D wave curve (pre-allocated)
  const wavePos = new Float32Array(WAVE_SAMPLES * 3);
  const waveCol = new Float32Array(WAVE_SAMPLES * 3);
  const wavePosAttr = new THREE.BufferAttribute(wavePos, 3);
  const waveColAttr = new THREE.BufferAttribute(waveCol, 3);
  const waveGeo = new THREE.BufferGeometry();
  waveGeo.setAttribute('position', wavePosAttr);
  waveGeo.setAttribute('color', waveColAttr);
  const waveMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.96,
  });
  const waveLine = new THREE.Line(waveGeo, waveMat);
  group.add(waveLine);

  // Sculptural translucent harmonic ribbon connecting equilibrium axis to summed curve
  const ribPos = new Float32Array(WAVE_SAMPLES * 2 * 3);
  const ribCol = new Float32Array(WAVE_SAMPLES * 2 * 3);
  const ribIndices: number[] = [];
  for (let i = 0; i < WAVE_SAMPLES - 1; i++) {
    const a = i * 2;
    ribIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const ribPosAttr = new THREE.BufferAttribute(ribPos, 3);
  const ribColAttr = new THREE.BufferAttribute(ribCol, 3);
  const ribGeo = new THREE.BufferGeometry();
  ribGeo.setAttribute('position', ribPosAttr);
  ribGeo.setAttribute('color', ribColAttr);
  ribGeo.setIndex(ribIndices);
  const ribMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.35,
    metalness: 0.35,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribMesh = new THREE.Mesh(ribGeo, ribMat);
  ribMesh.userData.wireOpacity = 0.68;
  group.add(ribMesh);

  let phase = 0;
  let activeColorHex = initialPalette.core;

  function applyColors(palette: PaletteConfig) {
    activeColorHex = palette.core;
    ringMats.forEach((mat, idx) => {
      sampleGradient(idx / MAX_H, palette, _colOut);
      mat.color.copy(_colOut);
    });
    armMat.color.set(palette.core);
    jointMat.color.set(palette.core);
    tipMat.color.set(palette.core);
    bridgeMat.color.set(palette.core);
    axisMat.color.set(palette.wire);
  }

  function updateFourier(
    values: Record<string, number>,
    palette: PaletteConfig,
    t: number
  ) {
    if (activeColorHex !== palette.core) {
      applyColors(palette);
    }

    const baseAmp = values.amplitude ?? 1.25;
    const freq = values.frequency ?? 1.0;
    const helix = values.helix ?? 0.45;

    // Collect configured overtones h1..h8
    const amps: number[] = [];
    for (let k = 1; k <= MAX_H; k++) {
      amps.push(values[`h${k}`] ?? 0);
    }

    // Update epicycle stack starting at (EPIC_X, 0, 0)
    let cx = EPIC_X;
    let cy = 0;
    let cz = 0;
    let armIdx = 0;
    let jointIdx = 0;

    // Root joint at center of fundamental circle
    _dummy.position.set(cx, cy, cz);
    _dummy.scale.setScalar(1.0);
    _dummy.updateMatrix();
    joints.setMatrixAt(jointIdx++, _dummy.matrix);

    for (let i = 0; i < MAX_H; i++) {
      const k = i + 1;
      const r = amps[i] * baseAmp;
      if (r <= 0.015) {
        rings[i].visible = false;
        continue;
      }

      rings[i].visible = true;
      rings[i].position.set(cx, cy, cz);
      rings[i].scale.set(r, r, 1);

      const angle = k * freq * t;
      const nx = cx + Math.cos(angle) * r;
      const ny = cy + Math.sin(angle) * r;
      // Optional 3D depth offset along Z creates a sculptural helical rotation
      const nz = cz + Math.cos(angle) * r * helix * 0.25;

      armAttr.setXYZ(armIdx++, cx, cy, cz);
      armAttr.setXYZ(armIdx++, nx, ny, nz);

      cx = nx;
      cy = ny;
      cz = nz;

      _dummy.position.set(cx, cy, cz);
      _dummy.scale.setScalar(0.82 - i * 0.04);
      _dummy.updateMatrix();
      joints.setMatrixAt(jointIdx++, _dummy.matrix);
    }

    joints.count = jointIdx;
    joints.instanceMatrix.needsUpdate = true;
    joints.computeBoundingSphere();

    armAttr.needsUpdate = true;
    armGeo.setDrawRange(0, armIdx);

    tipSphere.position.set(cx, cy, cz);

    // Exact wave Y/Z value at t (synchronized with tip height & helical depth)
    let headY = 0;
    let headZ = 0;
    for (let i = 0; i < MAX_H; i++) {
      const r = amps[i] * baseAmp;
      if (r <= 0.015) continue;
      const angle = (i + 1) * freq * t;
      headY += Math.sin(angle) * r;
      headZ += Math.cos(angle) * r * helix * 0.92;
    }

    waveHead.position.set(WAVE_START_X, headY, headZ);
    bridgeAttr.setXYZ(0, cx, cy, cz);
    bridgeAttr.setXYZ(1, WAVE_START_X, headY, headZ);
    bridgeAttr.needsUpdate = true;

    // Extrude traveling Fourier wave & ribbon from WAVE_START_X rightward
    const timeSpan = 7.4;
    for (let i = 0; i < WAVE_SAMPLES; i++) {
      const u = i / (WAVE_SAMPLES - 1);
      const x = WAVE_START_X + u * WAVE_LEN;
      const sampleT = t - u * timeSpan;

      let y = 0;
      let z = 0;
      for (let h = 0; h < MAX_H; h++) {
        const r = amps[h] * baseAmp;
        if (r <= 0.015) continue;
        const a = (h + 1) * freq * sampleT;
        y += Math.sin(a) * r;
        z += Math.cos(a) * r * helix * 0.92;
      }

      wavePosAttr.setXYZ(i, x, y, z);

      // Subtle color gradient along wave distance & height
      const fade = 1 - u * 0.72;
      const hNorm = THREE.MathUtils.clamp((y / (baseAmp * 1.65) + 1) * 0.5, 0, 1);
      sampleGradient(1 - hNorm * 0.85, palette, _colOut);
      waveColAttr.setXYZ(i, _colOut.r * fade, _colOut.g * fade, _colOut.b * fade);

      // Ribbon pair: equilibrium axis -> wave point
      const rIdx = i * 2;
      ribPosAttr.setXYZ(rIdx, x, 0, 0);
      ribPosAttr.setXYZ(rIdx + 1, x, y, z);
      ribColAttr.setXYZ(
        rIdx,
        _colOut.r * fade * 0.25,
        _colOut.g * fade * 0.25,
        _colOut.b * fade * 0.25
      );
      ribColAttr.setXYZ(
        rIdx + 1,
        _colOut.r * fade * 0.9,
        _colOut.g * fade * 0.9,
        _colOut.b * fade * 0.9
      );
    }

    wavePosAttr.needsUpdate = true;
    waveColAttr.needsUpdate = true;
    ribPosAttr.needsUpdate = true;
    ribColAttr.needsUpdate = true;
  }

  applyColors(initialPalette);
  updateFourier(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      updateFourier(values, palette, phase);
    },
    updatePalette(palette, values) {
      applyColors(palette);
      updateFourier(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta * (values.speed ?? 0.85) * 1.35;
      }
      updateFourier(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 8. TORUS KNOT (p, q)
 * Sculptural braided metallic knot(s) on a faint torus lattice cage.
 * Automatically renders all gcd(p, q) interlocked components.
 * ============================================================================ */
function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return Math.max(1, x);
}

function buildTorusKnot(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R_MAJOR = 2.45;
  const R_MINOR = 1.05;

  // Delicate translucent reference torus cage revealing the embedding manifold
  const cageGeo = new THREE.TorusGeometry(R_MAJOR, R_MINOR, 18, 54);
  cageGeo.rotateX(Math.PI / 2);
  const cageMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });
  const cageMesh = new THREE.Mesh(cageGeo, cageMat);
  cageMesh.userData.hideInWireframe = true;
  group.add(cageMesh);

  let knotsGroup = new THREE.Group();
  group.add(knotsGroup);

  const BEAD_COUNT = 16;
  const beadGeo = new THREE.SphereGeometry(0.115, 14, 14);
  const beadMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  beads.userData.wireOpacity = 0.9;
  group.add(beads);

  let curves: THREE.CatmullRomCurve3[] = [];
  let phase = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    disposeObjectTree(knotsGroup);
    group.remove(knotsGroup);
    knotsGroup = new THREE.Group();
    group.add(knotsGroup);

    const p = Math.max(1, Math.round(values.p ?? 3));
    const q = Math.max(1, Math.round(values.q ?? 5));
    const tubeR = Math.max(0.06, Math.min(0.32, values.tube ?? 0.17));
    const comp = gcdInt(p, q);
    const pSub = p / comp;
    const qSub = q / comp;

    curves = [];
    const samples = Math.max(160, Math.min(360, 120 + (pSub + qSub) * 28));

    for (let c = 0; c < comp; c++) {
      const phaseShift = (c / comp) * Math.PI * 2;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i < samples; i++) {
        const t = (i / samples) * Math.PI * 2;
        const rLocal = R_MAJOR + Math.cos(qSub * t + phaseShift) * R_MINOR;
        const x = rLocal * Math.cos(pSub * t);
        const z = rLocal * Math.sin(pSub * t);
        const y = Math.sin(qSub * t + phaseShift) * R_MINOR;
        pts.push(new THREE.Vector3(x, y, z));
      }

      const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
      curves.push(curve);

      const tubeGeo = new THREE.TubeGeometry(curve, samples, tubeR, 14, true);
      const pos = tubeGeo.attributes.position as THREE.BufferAttribute;
      const cols = new Float32Array(pos.count * 3);
      for (let i = 0; i < pos.count; i++) {
        const yNorm = THREE.MathUtils.clamp((pos.getY(i) / R_MINOR + 1) * 0.5, 0, 1);
        const compShift = comp > 1 ? (c / comp) * 0.35 : 0;
        const g = ((1 - yNorm) * 0.72 + compShift) % 1;
        sampleGradient(g, palette, _colOut);
        cols[i * 3] = _colOut.r;
        cols[i * 3 + 1] = _colOut.g;
        cols[i * 3 + 2] = _colOut.b;
      }
      tubeGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));

      const tubeMat = new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.24,
        metalness: 0.74,
        clearcoat: 0.8,
        clearcoatRoughness: 0.16,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.userData.wireOpacity = 0.84;
      knotsGroup.add(tubeMesh);
    }

    cageMat.color.set(palette.wire);
    beadMat.color.set(palette.core);
  }

  function updateBeads(t: number) {
    if (curves.length === 0) return;
    for (let i = 0; i < BEAD_COUNT; i++) {
      const curve = curves[i % curves.length];
      const u = ((t * 0.12 + i / BEAD_COUNT) % 1 + 1) % 1;
      curve.getPointAt(u, _vecA);
      _dummy.position.copy(_vecA);
      _dummy.scale.setScalar(0.75 + (i % 3) * 0.18);
      _dummy.updateMatrix();
      beads.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beads.computeBoundingSphere();
  }

  rebuild(initialValues, initialPalette);
  updateBeads(0);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
      updateBeads(phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
      updateBeads(phase);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.75);
        phase += delta * sp;
        group.rotation.y += delta * 0.18 * (0.35 + sp * 0.55);
      }
      updateBeads(phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 9. MÖBIUS BAND & TORSION
 * Non-orientable twisted ribbon with continuous boundary curve & normal marker.
 * ============================================================================ */
function buildMobius(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R_BASE = 2.85;
  const U_SEGS = 160;
  const V_SEGS = 22;
  const VERT_COUNT = (U_SEGS + 1) * (V_SEGS + 1);

  const posBuf = new Float32Array(VERT_COUNT * 3);
  const colBuf = new Float32Array(VERT_COUNT * 3);
  const posAttr = new THREE.BufferAttribute(posBuf, 3);
  const colAttr = new THREE.BufferAttribute(colBuf, 3);
  const indices: number[] = [];
  const row = V_SEGS + 1;
  for (let i = 0; i < U_SEGS; i++) {
    for (let j = 0; j < V_SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }
  const ribbonGeo = new THREE.BufferGeometry();
  ribbonGeo.setAttribute('position', posAttr);
  ribbonGeo.setAttribute('color', colAttr);
  ribbonGeo.setIndex(indices);

  const ribbonMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.62,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    side: THREE.DoubleSide,
  });
  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.userData.wireOpacity = 0.82;
  group.add(ribbonMesh);

  // Subtle glowing boundary edge curve(s) with pre-allocated buffers
  const edgeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.86,
  });
  const edgeBufA = new Float32Array((U_SEGS * 2 + 1) * 3);
  const edgeAttrA = new THREE.BufferAttribute(edgeBufA, 3);
  const edgeGeoA = new THREE.BufferGeometry();
  edgeGeoA.setAttribute('position', edgeAttrA);
  const edgeLineA = new THREE.Line(edgeGeoA, edgeMat);

  const edgeBufB = new Float32Array((U_SEGS + 1) * 3);
  const edgeAttrB = new THREE.BufferAttribute(edgeBufB, 3);
  const edgeGeoB = new THREE.BufferGeometry();
  edgeGeoB.setAttribute('position', edgeAttrB);
  const edgeLineB = new THREE.Line(edgeGeoB, edgeMat);

  edgeLineA.userData.wireOpacity = 0.96;
  edgeLineB.userData.wireOpacity = 0.96;
  group.add(edgeLineA, edgeLineB);

  // Orientation marker rod + sphere riding the centerline to illustrate flipping
  const markerGroup = new THREE.Group();
  const rodGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.75, 10);
  rodGeo.translate(0, 0.375, 0);
  const rodMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const rodMesh = new THREE.Mesh(rodGeo, rodMat);
  const tipGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const tipMesh = new THREE.Mesh(tipGeo, rodMat);
  tipMesh.position.y = 0.78;
  markerGroup.add(rodMesh, tipMesh);
  markerGroup.userData.wireOpacity = 0.92;
  group.add(markerGroup);

  const _tangent = new THREE.Vector3();
  const _across = new THREE.Vector3();
  const _normal = new THREE.Vector3();

  let phase = 0;

  function evalPoint(
    u: number,
    s: number,
    twists: number,
    halfW: number,
    ripple: number,
    t: number,
    target: THREE.Vector3
  ): THREE.Vector3 {
    const theta = u * Math.PI * 2;
    const halfAngle = (twists * theta) / 2;
    const wave = ripple * Math.sin(theta * 3 - t * 2.1);
    const localS = s * halfW;
    const r = R_BASE + localS * Math.cos(halfAngle) + wave * 0.65;
    const x = r * Math.cos(theta);
    const z = r * Math.sin(theta);
    const y = localS * Math.sin(halfAngle) + wave * Math.cos(halfAngle);
    return target.set(x, y, z);
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const twists = Math.max(1, Math.round(values.twists ?? 1));
    const halfW = Math.max(0.4, (values.width ?? 1.2) * 0.95);
    const ripple = values.ripple ?? 0.14;

    let ptr = 0;
    for (let i = 0; i <= U_SEGS; i++) {
      const u = i / U_SEGS;
      for (let j = 0; j <= V_SEGS; j++) {
        const v = j / V_SEGS;
        const s = v * 2 - 1;
        evalPoint(u, s, twists, halfW, ripple, t, _vecA);
        posBuf[ptr] = _vecA.x;
        posBuf[ptr + 1] = _vecA.y;
        posBuf[ptr + 2] = _vecA.z;

        const grad = 0.2 + 0.72 * (0.5 + 0.5 * Math.sin(u * Math.PI * 2));
        const edgeBoost = Math.pow(Math.abs(s), 1.6) * 0.25;
        sampleGradient(Math.max(0, Math.min(1, grad - edgeBoost)), palette, _colOut);
        colBuf[ptr] = _colOut.r;
        colBuf[ptr + 1] = _colOut.g;
        colBuf[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    ribbonGeo.computeVertexNormals();

    // Boundary curve(s): single continuous 4π curve when odd twists
    if (twists % 2 === 1) {
      const countA = U_SEGS * 2 + 1;
      for (let i = 0; i < countA; i++) {
        evalPoint(i / U_SEGS, 1, twists, halfW, ripple, t, _vecA);
        edgeAttrA.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
      }
      edgeAttrA.needsUpdate = true;
      edgeGeoA.setDrawRange(0, countA);
      edgeLineB.visible = false;
    } else {
      const count = U_SEGS + 1;
      for (let i = 0; i < count; i++) {
        const u = i / U_SEGS;
        evalPoint(u, 1, twists, halfW, ripple, t, _vecA);
        edgeAttrA.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
        evalPoint(u, -1, twists, halfW, ripple, t, _vecA);
        edgeAttrB.setXYZ(i, _vecA.x, _vecA.y, _vecA.z);
      }
      edgeAttrA.needsUpdate = true;
      edgeAttrB.needsUpdate = true;
      edgeGeoA.setDrawRange(0, count);
      edgeGeoB.setDrawRange(0, count);
      edgeLineB.visible = true;
    }

    // Update orientation normal marker riding smoothly along centerline
    const uMark = (t * 0.16) % 1;
    evalPoint(uMark, 0, twists, halfW, ripple, t, _vecA);
    evalPoint(uMark, 0.2, twists, halfW, ripple, t, _vecB);
    evalPoint(uMark + 0.004, 0, twists, halfW, ripple, t, _tangent).sub(_vecA).normalize();
    _across.copy(_vecB).sub(_vecA).normalize();
    _normal.crossVectors(_tangent, _across).normalize();
    markerGroup.position.copy(_vecA);
    markerGroup.quaternion.setFromUnitVectors(_up, _normal);

    edgeMat.color.set(palette.core);
    rodMat.color.set(palette.core);
  }

  rebuild(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette, phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.7);
        phase += delta * sp;
        group.rotation.y += delta * 0.16 * (0.35 + sp * 0.55);
      }
      rebuild(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 10. GIELIS 3D SUPERFORMULA
 * Spherical product r₁(θ)·r₂(φ) morphing between stars, diatoms, and shells.
 * Zero per-frame allocations on pre-allocated vertex & color buffers.
 * ============================================================================ */
function superEval(angle: number, m: number, n1: number, n2: number, n3: number): number {
  const t1 = Math.pow(Math.abs(Math.cos((m * angle) / 4)), n2);
  const t2 = Math.pow(Math.abs(Math.sin((m * angle) / 4)), n3);
  const sum = t1 + t2;
  if (sum < 1e-6) return 0.1;
  return THREE.MathUtils.clamp(Math.pow(sum, -1 / Math.max(0.2, n1)), 0.08, 2.1);
}

function buildSuperformula(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const LON_SEGS = 96;
  const LAT_SEGS = 56;
  const VERT_COUNT = (LON_SEGS + 1) * (LAT_SEGS + 1);

  const posBuf = new Float32Array(VERT_COUNT * 3);
  const colBuf = new Float32Array(VERT_COUNT * 3);
  const posAttr = new THREE.BufferAttribute(posBuf, 3);
  const colAttr = new THREE.BufferAttribute(colBuf, 3);
  const indices: number[] = [];

  const row = LAT_SEGS + 1;
  for (let i = 0; i < LON_SEGS; i++) {
    for (let j = 0; j < LAT_SEGS; j++) {
      const a = i * row + j;
      const b = (i + 1) * row + j;
      const c = (i + 1) * row + (j + 1);
      const d = i * row + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', posAttr);
  geo.setAttribute('color', colAttr);
  geo.setIndex(indices);

  const mat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.58,
    clearcoat: 0.75,
    clearcoatRoughness: 0.22,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.wireOpacity = 0.85;
  group.add(mesh);

  // Subtle floating wireframe skin echoing geodesic radiolarian structure
  const wireSkinMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    wireframe: true,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
  });
  const wireSkin = new THREE.Mesh(geo, wireSkinMat);
  wireSkin.scale.setScalar(1.012);
  wireSkin.userData.hideInWireframe = true;
  group.add(wireSkin);

  // Pre-allocated trig & radius lookup tables for zero-GC per-frame updates
  const r1Arr = new Float32Array(LON_SEGS + 1);
  const cosThetaArr = new Float32Array(LON_SEGS + 1);
  const sinThetaArr = new Float32Array(LON_SEGS + 1);
  for (let i = 0; i <= LON_SEGS; i++) {
    const theta = -Math.PI + (i / LON_SEGS) * Math.PI * 2;
    cosThetaArr[i] = Math.cos(theta);
    sinThetaArr[i] = Math.sin(theta);
  }
  const r2Arr = new Float32Array(LAT_SEGS + 1);
  const cosPhiArr = new Float32Array(LAT_SEGS + 1);
  const sinPhiArr = new Float32Array(LAT_SEGS + 1);
  for (let j = 0; j <= LAT_SEGS; j++) {
    const phi = -Math.PI / 2 + (j / LAT_SEGS) * Math.PI;
    cosPhiArr[j] = Math.cos(phi);
    sinPhiArr[j] = Math.sin(phi);
  }

  let phase = 0;

  function deform(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const m = Math.round(values.symmetry ?? 6);
    const pulse = values.pulse ?? 0.75;
    const breath = Math.sin(t * 0.85) * 0.18 * pulse;
    const n1 = Math.max(0.28, (values.n1 ?? 0.85) + breath * 0.65);
    const n2 = Math.max(0.35, (values.n2 ?? 1.85) - breath * 0.45);
    const n3 = n2;

    for (let i = 0; i <= LON_SEGS; i++) {
      const theta = -Math.PI + (i / LON_SEGS) * Math.PI * 2;
      r1Arr[i] = superEval(theta, m, n1, n2, n3);
    }

    let maxRad = 0.001;
    const latM = Math.max(2, Math.round(m * 0.66));
    for (let j = 0; j <= LAT_SEGS; j++) {
      const phi = -Math.PI / 2 + (j / LAT_SEGS) * Math.PI;
      r2Arr[j] = superEval(phi, latM, n1, n2, n3);
    }

    for (let i = 0; i <= LON_SEGS; i++) {
      for (let j = 0; j <= LAT_SEGS; j++) {
        const rad = r1Arr[i] * r2Arr[j];
        if (rad > maxRad) maxRad = rad;
      }
    }
    const normScale = 3.05 / Math.max(0.5, maxRad);

    let ptr = 0;
    for (let i = 0; i <= LON_SEGS; i++) {
      const r1 = r1Arr[i];
      const ct = cosThetaArr[i];
      const st = sinThetaArr[i];
      for (let j = 0; j <= LAT_SEGS; j++) {
        const r2 = r2Arr[j];
        const cp = cosPhiArr[j];
        const sp = sinPhiArr[j];
        const rRaw = r1 * r2;
        const r = rRaw * normScale;

        const x = r * cp * ct;
        const z = r * cp * st;
        const y = r * sp;

        posBuf[ptr] = x;
        posBuf[ptr + 1] = y;
        posBuf[ptr + 2] = z;

        const radNorm = THREE.MathUtils.clamp(rRaw / maxRad, 0, 1);
        sampleGradient(1 - radNorm * 0.92, palette, _colOut);
        colBuf[ptr] = _colOut.r;
        colBuf[ptr + 1] = _colOut.g;
        colBuf[ptr + 2] = _colOut.b;
        ptr += 3;
      }
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    geo.computeVertexNormals();
    wireSkinMat.color.set(palette.wire);
  }

  deform(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      deform(values, palette, phase);
    },
    updatePalette(palette, values) {
      deform(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.22;
        group.rotation.x = Math.sin(phase * 0.28) * 0.16;
      }
      deform(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 11. L-SYSTEM & FRACTAL GROWTH TREE
 * 3-way 3D golden-twist recursive botanical branching with terminal buds.
 * ============================================================================ */
function buildLSystem(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_BRANCHES = 1200;
  const MAX_BUDS = 800;

  const branchGeo = new THREE.CylinderGeometry(0.68, 1.0, 1.0, 7, 1);
  branchGeo.translate(0, 0.5, 0);
  const branchMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.48,
  });
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, MAX_BRANCHES);
  branches.frustumCulled = false;
  branches.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_BRANCHES * 3),
    3
  );
  branches.userData.wireOpacity = 0.85;
  group.add(branches);

  const budGeo = new THREE.SphereGeometry(0.085, 10, 10);
  const budMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const buds = new THREE.InstancedMesh(budGeo, budMat, MAX_BUDS);
  buds.frustumCulled = false;
  buds.userData.wireOpacity = 0.9;
  group.add(buds);

  // Subtle base soil ring anchoring the trunk
  const baseGeo = new THREE.TorusGeometry(1.65, 0.02, 10, 72);
  baseGeo.rotateX(Math.PI / 2);
  const baseMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.8,
    transparent: true,
    opacity: 0.45,
  });
  const baseRing = new THREE.Mesh(baseGeo, baseMat);
  baseRing.position.y = -2.35;
  baseRing.userData.wireOpacity = 0.58;
  group.add(baseRing);

  const _dir = new THREE.Vector3();
  const _start = new THREE.Vector3();
  const _end = new THREE.Vector3();
  const _orthoA = new THREE.Vector3();
  const _orthoB = new THREE.Vector3();
  const _childDir = new THREE.Vector3();
  const _qSpin = new THREE.Quaternion();
  const _qTilt = new THREE.Quaternion();

  let phase = 0;

  interface Node {
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    len: number;
    rad: number;
    depth: number;
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig, t: number) {
    const gens = Math.max(2, Math.min(6, Math.round(values.generations ?? 5)));
    const angleRad = THREE.MathUtils.degToRad(values.angle ?? 28);
    const ratio = values.ratio ?? 0.72;
    const growth = Math.max(0.08, Math.min(1, values.growth ?? 1));
    const sway = Math.sin(t * 0.9) * 0.032;

    const stack: Node[] = [
      {
        x: 0,
        y: -2.35,
        z: 0,
        dx: 0,
        dy: 1,
        dz: 0,
        len: 1.85,
        rad: 0.145,
        depth: 0,
      },
    ];

    let bCount = 0;
    let budCount = 0;
    const maxDepthFloat = growth * gens;

    while (stack.length > 0 && bCount < MAX_BRANCHES) {
      const node = stack.pop()!;
      if (node.depth > maxDepthFloat) continue;

      const stageLife = Math.min(1, maxDepthFloat - node.depth);
      const easeLife = 1 - Math.pow(1 - stageLife, 3);
      const swayShift = sway * (node.depth + 0.5) * 0.55;

      _dir.set(node.dx + swayShift, node.dy, node.dz).normalize();
      _start.set(node.x, node.y, node.z);
      const effLen = node.len * easeLife;
      const effRad = node.rad * (0.45 + 0.55 * easeLife);

      _dummy.position.copy(_start);
      _dummy.quaternion.setFromUnitVectors(_up, _dir);
      _dummy.scale.set(effRad, Math.max(0.01, effLen), effRad);
      _dummy.updateMatrix();
      branches.setMatrixAt(bCount, _dummy.matrix);

      const colorT = node.depth / Math.max(1, gens);
      sampleGradient(1 - colorT * 0.92, palette, _colOut);
      branches.setColorAt(bCount, _colOut);
      bCount++;

      _end.copy(_start).addScaledVector(_dir, effLen);

      if (node.depth >= gens - 1 || stageLife < 0.28) {
        if (budCount < MAX_BUDS && node.depth >= Math.max(1, gens - 2)) {
          _dummy.position.copy(_end);
          _dummy.scale.setScalar(0.55 + easeLife * 0.65);
          _dummy.updateMatrix();
          buds.setMatrixAt(budCount++, _dummy.matrix);
        }
        continue;
      }

      // Build stable orthonormal basis around parent branch direction
      if (Math.abs(_dir.y) < 0.92) {
        _orthoA.set(0, 1, 0).cross(_dir).normalize();
      } else {
        _orthoA.set(1, 0, 0).cross(_dir).normalize();
      }
      _orthoB.copy(_dir).cross(_orthoA).normalize();

      const childBranches = node.depth >= 4 ? 2 : 3;
      const goldenTwist = node.depth * 2.3999632 + 0.35;
      for (let k = 0; k < childBranches; k++) {
        const az = goldenTwist + (k / childBranches) * Math.PI * 2;
        _qSpin.setFromAxisAngle(_dir, az);
        _qTilt.setFromAxisAngle(_orthoA, angleRad * (0.9 + 0.14 * ((k + node.depth) % 2)));
        _childDir.copy(_dir).applyQuaternion(_qTilt).applyQuaternion(_qSpin).normalize();
        stack.push({
          x: _end.x,
          y: _end.y,
          z: _end.z,
          dx: _childDir.x,
          dy: _childDir.y,
          dz: _childDir.z,
          len: node.len * ratio,
          rad: node.rad * 0.64,
          depth: node.depth + 1,
        });
      }
    }

    branches.count = bCount;
    branches.instanceMatrix.needsUpdate = true;
    if (branches.instanceColor) branches.instanceColor.needsUpdate = true;
    branches.computeBoundingSphere();

    buds.count = budCount;
    buds.instanceMatrix.needsUpdate = true;
    buds.computeBoundingSphere();

    budMat.color.set(palette.core);
    baseMat.color.set(palette.wire);
  }

  rebuild(initialValues, initialPalette, 0);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette, phase);
    },
    updatePalette(palette, values) {
      rebuild(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      if (playing) {
        phase += delta;
        group.rotation.y += delta * 0.14;
      }
      rebuild(values, palette, phase);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 12. DNA DOUBLE HELIX
 * Antiparallel metallic strands connected by dual-tone base-pair rungs.
 * ============================================================================ */
function buildHelix(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_RUNGS = 56;
  const HEIGHT = 6.2;

  const strandMatA = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.78,
    clearcoat: 0.85,
  });
  const strandMatB = new THREE.MeshPhysicalMaterial({
    color: initialPalette.mid,
    roughness: 0.24,
    metalness: 0.72,
    clearcoat: 0.8,
  });
  const strandMeshA = new THREE.Mesh(new THREE.BufferGeometry(), strandMatA);
  const strandMeshB = new THREE.Mesh(new THREE.BufferGeometry(), strandMatB);
  strandMeshA.userData.wireOpacity = 0.88;
  strandMeshB.userData.wireOpacity = 0.82;
  group.add(strandMeshA, strandMeshB);

  // Dual-tone base-pair half-rungs
  const rungGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.0, 8);
  rungGeo.rotateZ(Math.PI / 2);
  const rungMatA = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.28,
    metalness: 0.55,
  });
  const rungMatB = new THREE.MeshStandardMaterial({
    color: initialPalette.outer,
    roughness: 0.28,
    metalness: 0.55,
  });
  const rungsA = new THREE.InstancedMesh(rungGeo, rungMatA, MAX_RUNGS);
  const rungsB = new THREE.InstancedMesh(rungGeo, rungMatB, MAX_RUNGS);
  rungsA.frustumCulled = false;
  rungsB.frustumCulled = false;
  rungsA.userData.wireOpacity = 0.82;
  rungsB.userData.wireOpacity = 0.82;
  group.add(rungsA, rungsB);

  // Nucleotide spheres along both strands
  const nodeGeo = new THREE.SphereGeometry(0.125, 12, 12);
  const nodeMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const nodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_RUNGS * 2);
  nodes.frustumCulled = false;
  nodes.userData.wireOpacity = 0.9;
  group.add(nodes);

  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const turns = values.turns ?? 2.6;
    const radius = values.radius ?? 1.55;
    const rungCount = Math.max(10, Math.min(MAX_RUNGS, Math.round(values.rungs ?? 30)));
    const maxAngle = turns * Math.PI * 2;

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const curveSamples = 140;
    for (let i = 0; i <= curveSamples; i++) {
      const u = i / curveSamples;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      ptsA.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
      ptsB.push(
        new THREE.Vector3(
          Math.cos(theta + Math.PI) * radius,
          y,
          Math.sin(theta + Math.PI) * radius
        )
      );
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    strandMeshA.geometry.dispose();
    strandMeshB.geometry.dispose();
    strandMeshA.geometry = new THREE.TubeGeometry(curveA, 180, 0.085, 12, false);
    strandMeshB.geometry = new THREE.TubeGeometry(curveB, 180, 0.085, 12, false);

    rungsA.count = rungCount;
    rungsB.count = rungCount;
    nodes.count = rungCount * 2;

    for (let i = 0; i < rungCount; i++) {
      const u = (i + 0.5) / rungCount;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      _pA.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      _pB.set(Math.cos(theta + Math.PI) * radius, y, Math.sin(theta + Math.PI) * radius);

      // Direction vector from A to B
      _vecA.copy(_pB).sub(_pA);
      const halfLen = _vecA.length() * 0.46;
      _vecA.normalize();
      _dummy.quaternion.setFromUnitVectors(_xAxis, _vecA);

      // First half-rung near strand A
      _dummy.position.copy(_pA).addScaledVector(_vecA, halfLen * 0.52);
      _dummy.scale.set(halfLen, 1, 1);
      _dummy.updateMatrix();
      rungsA.setMatrixAt(i, _dummy.matrix);

      // Second half-rung near strand B
      _dummy.position.copy(_pB).addScaledVector(_vecA, -halfLen * 0.52);
      _dummy.scale.set(halfLen, 1, 1);
      _dummy.updateMatrix();
      rungsB.setMatrixAt(i, _dummy.matrix);

      // Nucleotide beads
      _dummy.quaternion.identity();
      _dummy.scale.setScalar(1);
      _dummy.position.copy(_pA);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(_pB);
      _dummy.updateMatrix();
      nodes.setMatrixAt(i * 2 + 1, _dummy.matrix);
    }

    rungsA.instanceMatrix.needsUpdate = true;
    rungsB.instanceMatrix.needsUpdate = true;
    nodes.instanceMatrix.needsUpdate = true;
    rungsA.computeBoundingSphere();
    rungsB.computeBoundingSphere();
    nodes.computeBoundingSphere();

    strandMatA.color.set(palette.core);
    strandMatB.color.set(palette.mid);
    rungMatA.color.set(palette.mid);
    rungMatB.color.set(palette.outer);
    nodeMat.color.set(palette.core);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.7);
        group.rotation.y += delta * 0.34 * (0.2 + sp * 0.8);
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 13. ONE-SHEETED HYPERBOLOID (RULED SURFACE)
 * Doubly curved saddle formed purely by two counter-twisted families of lines.
 * ============================================================================ */
function buildHyperboloid(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_STRUTS = 64;

  const strutGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 6);
  const strutMatA = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.25,
    metalness: 0.78,
  });
  const strutMatB = new THREE.MeshStandardMaterial({
    color: initialPalette.mid,
    roughness: 0.28,
    metalness: 0.74,
  });
  const strutsA = new THREE.InstancedMesh(strutGeo, strutMatA, MAX_STRUTS);
  const strutsB = new THREE.InstancedMesh(strutGeo, strutMatB, MAX_STRUTS);
  strutsA.frustumCulled = false;
  strutsB.frustumCulled = false;
  strutsA.userData.wireOpacity = 0.88;
  strutsB.userData.wireOpacity = 0.76;
  group.add(strutsA, strutsB);

  // Top, bottom & waist reference collar rings
  const ringGeo = new THREE.TorusGeometry(1, 0.028, 12, 96);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.22,
    metalness: 0.88,
  });
  const topRing = new THREE.Mesh(ringGeo, ringMat);
  const botRing = new THREE.Mesh(ringGeo, ringMat);
  const waistMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.65,
  });
  const waistRing = new THREE.Mesh(ringGeo, waistMat);
  topRing.userData.wireOpacity = 0.85;
  botRing.userData.wireOpacity = 0.85;
  waistRing.userData.wireOpacity = 0.85;
  group.add(topRing, botRing, waistRing);

  // Delicate translucent saddle skin (hidden in wireframe to expose pure lines)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.outer,
    roughness: 0.35,
    metalness: 0.35,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const skinMesh = new THREE.Mesh(new THREE.BufferGeometry(), skinMat);
  skinMesh.userData.hideInWireframe = true;
  group.add(skinMesh);

  const _top = new THREE.Vector3();
  const _bot = new THREE.Vector3();

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const twistRad = THREE.MathUtils.degToRad(values.twist ?? 112);
    const R = values.waist ?? 2.35;
    const count = Math.max(12, Math.min(MAX_STRUTS, Math.round(values.struts ?? 36)));
    const H = values.height ?? 4.5;
    const halfH = H * 0.5;
    const waistR = Math.max(0.18, R * Math.abs(Math.cos(twistRad * 0.5)));

    topRing.position.y = halfH;
    topRing.scale.setScalar(R);
    botRing.position.y = -halfH;
    botRing.scale.setScalar(R);
    waistRing.scale.set(waistR, 0.7, waistR);

    strutsA.count = count;
    strutsB.count = count;

    for (let i = 0; i < count; i++) {
      const a0 = (i / count) * Math.PI * 2;
      // Family A (+twist)
      _bot.set(Math.cos(a0) * R, -halfH, Math.sin(a0) * R);
      _top.set(Math.cos(a0 + twistRad) * R, halfH, Math.sin(a0 + twistRad) * R);
      _vecA.copy(_top).sub(_bot);
      const lenA = _vecA.length();
      _vecA.normalize();
      _dummy.position.copy(_bot).addScaledVector(_vecA, lenA * 0.5);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.scale.set(1, lenA, 1);
      _dummy.updateMatrix();
      strutsA.setMatrixAt(i, _dummy.matrix);

      // Family B (-twist)
      _top.set(Math.cos(a0 - twistRad) * R, halfH, Math.sin(a0 - twistRad) * R);
      _vecA.copy(_top).sub(_bot);
      const lenB = _vecA.length();
      _vecA.normalize();
      _dummy.position.copy(_bot).addScaledVector(_vecA, lenB * 0.5);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.scale.set(1, lenB, 1);
      _dummy.updateMatrix();
      strutsB.setMatrixAt(i, _dummy.matrix);
    }

    strutsA.instanceMatrix.needsUpdate = true;
    strutsB.instanceMatrix.needsUpdate = true;
    strutsA.computeBoundingSphere();
    strutsB.computeBoundingSphere();

    // Update thin saddle skin via exact ruling interpolation
    const uSegs = 64;
    const vSegs = 20;
    const positions = new Float32Array((uSegs + 1) * (vSegs + 1) * 3);
    const indices: number[] = [];
    let ptr = 0;
    for (let i = 0; i <= uSegs; i++) {
      const a0 = (i / uSegs) * Math.PI * 2;
      const bx = Math.cos(a0) * R;
      const bz = Math.sin(a0) * R;
      const tx = Math.cos(a0 + twistRad) * R;
      const tz = Math.sin(a0 + twistRad) * R;
      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        positions[ptr++] = bx + (tx - bx) * v;
        positions[ptr++] = -halfH + H * v;
        positions[ptr++] = bz + (tz - bz) * v;
      }
    }
    const row = vSegs + 1;
    for (let i = 0; i < uSegs; i++) {
      for (let j = 0; j < vSegs; j++) {
        const a = i * row + j;
        const b = (i + 1) * row + j;
        const c = (i + 1) * row + (j + 1);
        const d = i * row + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    sGeo.setIndex(indices);
    sGeo.computeVertexNormals();
    skinMesh.geometry.dispose();
    skinMesh.geometry = sGeo;

    strutMatA.color.set(palette.core);
    strutMatB.color.set(palette.mid);
    ringMat.color.set(palette.core);
    waistMat.color.set(palette.wire);
    skinMat.color.set(palette.outer);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, _values, _palette, playing) {
      if (playing) {
        group.rotation.y += delta * 0.22;
      }
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 14. PLATONIC & GEODESIC POLYHEDRA WITH DUAL LATTICE
 * Regular symmetric solids with exploded facets, crisp edges & dual wireframe.
 * ============================================================================ */
function buildPlatonic(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const facetMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.24,
    metalness: 0.62,
    clearcoat: 0.85,
    clearcoatRoughness: 0.16,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const facetMesh = new THREE.Mesh(new THREE.BufferGeometry(), facetMat);
  facetMesh.userData.wireOpacity = 0.82;
  group.add(facetMesh);

  const edgeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.65,
  });
  const edgeLines = new THREE.LineSegments(new THREE.BufferGeometry(), edgeMat);
  edgeLines.userData.wireOpacity = 0.94;
  group.add(edgeLines);

  // Nested counter-rotating dual polyhedron wireframe cage
  const dualMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.55,
  });
  const dualLines = new THREE.LineSegments(new THREE.BufferGeometry(), dualMat);
  dualLines.userData.wireOpacity = 0.82;
  group.add(dualLines);

  // Inner luminous core jewel
  const coreGeo = new THREE.OctahedronGeometry(0.45, 0);
  const coreMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    wireframe: true,
    transparent: true,
    opacity: 0.45,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.userData.wireOpacity = 0.72;
  group.add(coreMesh);

  let basePositions: Float32Array = new Float32Array(0);
  let faceNormals: Float32Array = new Float32Array(0);
  let animTime = 0;

  function makeSolidGeo(order: number, detail: number, radius: number): THREE.BufferGeometry {
    switch (order) {
      case 0:
        return new THREE.TetrahedronGeometry(radius, detail);
      case 1:
        return new THREE.OctahedronGeometry(radius, detail);
      case 3:
        return new THREE.DodecahedronGeometry(radius, detail);
      case 2:
      default:
        return new THREE.IcosahedronGeometry(radius, detail);
    }
  }

  function makeDualGeo(order: number, radius: number): THREE.BufferGeometry {
    // Classical dual pairing: Tetra↔Tetra, Octa↔Cube, Icosa↔Dodeca
    switch (order) {
      case 0: {
        const g = new THREE.TetrahedronGeometry(radius, 0);
        g.rotateY(Math.PI / 2);
        g.rotateZ(Math.PI);
        return g;
      }
      case 1:
        return new THREE.BoxGeometry(radius * 1.18, radius * 1.18, radius * 1.18);
      case 3:
        return new THREE.IcosahedronGeometry(radius * 0.96, 0);
      case 2:
      default:
        return new THREE.DodecahedronGeometry(radius * 1.02, 0);
    }
  }

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const order = Math.max(0, Math.min(3, Math.round(values.order ?? 2)));
    const detail = Math.max(0, Math.min(2, Math.round(values.detail ?? 1)));
    const dualAmt = Math.max(0, Math.min(1, values.dual ?? 0.75));

    const solidRaw = makeSolidGeo(order, detail, 2.35);
    const geo = solidRaw.index ? solidRaw.toNonIndexed() : solidRaw.clone();
    solidRaw.dispose();

    const posAttr = geo.attributes.position as THREE.BufferAttribute;
    basePositions = new Float32Array(posAttr.array.length);
    basePositions.set(posAttr.array as Float32Array);

    const triCount = posAttr.count / 3;
    faceNormals = new Float32Array(triCount * 3);
    const cols = new Float32Array(posAttr.count * 3);

    for (let t = 0; t < triCount; t++) {
      const i0 = t * 3;
      const x0 = basePositions[i0 * 3];
      const y0 = basePositions[i0 * 3 + 1];
      const z0 = basePositions[i0 * 3 + 2];
      const x1 = basePositions[(i0 + 1) * 3];
      const y1 = basePositions[(i0 + 1) * 3 + 1];
      const z1 = basePositions[(i0 + 1) * 3 + 2];
      const x2 = basePositions[(i0 + 2) * 3];
      const y2 = basePositions[(i0 + 2) * 3 + 1];
      const z2 = basePositions[(i0 + 2) * 3 + 2];

      // Centroid outward vector gives clean radial facet explosion
      _vecA.set((x0 + x1 + x2) / 3, (y0 + y1 + y2) / 3, (z0 + z1 + z2) / 3).normalize();
      faceNormals[t * 3] = _vecA.x;
      faceNormals[t * 3 + 1] = _vecA.y;
      faceNormals[t * 3 + 2] = _vecA.z;

      const grad = THREE.MathUtils.clamp((_vecA.y + 1) * 0.5, 0, 1);
      sampleGradient(1 - grad * 0.85, palette, _colOut);
      for (let v = 0; v < 3; v++) {
        const idx = (i0 + v) * 3;
        cols[idx] = _colOut.r;
        cols[idx + 1] = _colOut.g;
        cols[idx + 2] = _colOut.b;
      }
    }

    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.computeVertexNormals();

    facetMesh.geometry.dispose();
    facetMesh.geometry = geo;

    edgeLines.geometry.dispose();
    edgeLines.geometry = new THREE.EdgesGeometry(geo, 12);

    const dGeo = makeDualGeo(order, 3.15);
    dualLines.geometry.dispose();
    dualLines.geometry = new THREE.EdgesGeometry(dGeo);
    dGeo.dispose();
    dualLines.visible = dualAmt > 0.02;
    dualMat.opacity = dualAmt * 0.72;
    dualLines.userData.wireOpacity = Math.max(0.15, dualAmt * 0.88);

    edgeMat.color.set(palette.core);
    dualMat.color.set(palette.core);
    coreMat.color.set(palette.core);

    applyExplode(values.explode ?? 0.16, 0);
  }

  function applyExplode(explode: number, breath: number) {
    const posAttr = facetMesh.geometry.attributes.position as THREE.BufferAttribute | undefined;
    if (!posAttr || basePositions.length === 0) return;
    const dist = Math.max(0, explode * 1.1 + breath * 0.14);
    const triCount = faceNormals.length / 3;
    for (let t = 0; t < triCount; t++) {
      const nx = faceNormals[t * 3] * dist;
      const ny = faceNormals[t * 3 + 1] * dist;
      const nz = faceNormals[t * 3 + 2] * dist;
      const base = t * 9;
      for (let v = 0; v < 3; v++) {
        const o = base + v * 3;
        posAttr.array[o] = basePositions[o] + nx;
        posAttr.array[o + 1] = basePositions[o + 1] + ny;
        posAttr.array[o + 2] = basePositions[o + 2] + nz;
      }
    }
    posAttr.needsUpdate = true;
    edgeLines.scale.setScalar(1 + dist * 0.42);
  }

  rebuild(initialValues, initialPalette);

  return {
    group,
    updateGeometry(values, palette) {
      rebuild(values, palette);
    },
    updatePalette(palette, values) {
      rebuild(values, palette);
    },
    updateFrame(_elapsed, delta, values, _palette, playing) {
      if (playing) {
        animTime += delta;
        group.rotation.y += delta * 0.2;
        dualLines.rotation.y -= delta * 0.36;
        dualLines.rotation.x += delta * 0.14;
        coreMesh.rotation.y -= delta * 0.55;
        coreMesh.rotation.z += delta * 0.28;
      }
      applyExplode(values.explode ?? 0.16, Math.sin(animTime * 1.15) * 0.5 + 0.5);
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

/* ============================================================================
 * 15. CONTINUOUS π APPROXIMATION (MONTE-CARLO + ARCHIMEDES POLYGONS)
 * Live infinite dartboard sampling + inscribed/circumscribed regular n-gons.
 * ============================================================================ */
function buildPi(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const R = 3.15;
  const MAX_DOTS = 2200;

  // Subtle dark obsidian target slab framing the [-R, R]² Monte-Carlo square
  const plateGeo = new THREE.PlaneGeometry(R * 2, R * 2);
  plateGeo.rotateX(-Math.PI / 2);
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0x0c1018,
    roughness: 0.72,
    metalness: 0.35,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const plateMesh = new THREE.Mesh(plateGeo, plateMat);
  plateMesh.position.y = -0.35;
  plateMesh.userData.hideInWireframe = true;
  group.add(plateMesh);

  // Outer precision square frame
  const sqPts = [
    new THREE.Vector3(-R, 0, -R),
    new THREE.Vector3(R, 0, -R),
    new THREE.Vector3(R, 0, R),
    new THREE.Vector3(-R, 0, R),
  ];
  const sqGeo = new THREE.BufferGeometry().setFromPoints(sqPts);
  const sqMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.72,
  });
  const sqLoop = new THREE.LineLoop(sqGeo, sqMat);
  sqLoop.userData.wireOpacity = 0.92;
  group.add(sqLoop);

  // Delicate axis crosshairs through circle center
  const axisPts = [
    new THREE.Vector3(-R, -0.02, 0),
    new THREE.Vector3(R, -0.02, 0),
    new THREE.Vector3(0, -0.02, -R),
    new THREE.Vector3(0, -0.02, R),
  ];
  const axisGeo = new THREE.BufferGeometry().setFromPoints(axisPts);
  const axisMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.28,
  });
  const axisLines = new THREE.LineSegments(axisGeo, axisMat);
  axisLines.userData.wireOpacity = 0.48;
  group.add(axisLines);

  // Exact inscribed unit-circle metallic reference ring
  const circleGeo = new THREE.TorusGeometry(R, 0.032, 12, 128);
  circleGeo.rotateX(Math.PI / 2);
  const circleMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.85,
  });
  const circleRing = new THREE.Mesh(circleGeo, circleMat);
  circleRing.userData.wireOpacity = 0.92;
  group.add(circleRing);

  // Archimedes inscribed (inner) & circumscribed (outer) regular n-gons
  const MAX_POLY = 65;
  const innerBuf = new Float32Array(MAX_POLY * 3);
  const outerBuf = new Float32Array(MAX_POLY * 3);
  const innerAttr = new THREE.BufferAttribute(innerBuf, 3);
  const outerAttr = new THREE.BufferAttribute(outerBuf, 3);
  const innerGeo = new THREE.BufferGeometry();
  const outerGeo = new THREE.BufferGeometry();
  innerGeo.setAttribute('position', innerAttr);
  outerGeo.setAttribute('position', outerAttr);

  const innerMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.88,
  });
  const outerMat = new THREE.LineBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.78,
  });
  const innerPoly = new THREE.LineLoop(innerGeo, innerMat);
  const outerPoly = new THREE.LineLoop(outerGeo, outerMat);
  innerPoly.position.y = 0.05;
  outerPoly.position.y = 0.09;
  innerPoly.userData.wireOpacity = 0.98;
  outerPoly.userData.wireOpacity = 0.95;
  group.add(innerPoly, outerPoly);

  // Subtle vertical equilibrium center pin
  const pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.35, 8);
  const pinMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.48,
  });
  const pinMesh = new THREE.Mesh(pinGeo, pinMat);
  pinMesh.position.y = 0.15;
  pinMesh.userData.wireOpacity = 0.72;
  group.add(pinMesh);

  // Continuous Monte-Carlo sample pool (ring buffer for infinite runtime)
  const dotGeo = new THREE.OctahedronGeometry(0.072, 1);
  const dotMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25,
    metalness: 0.55,
  });
  const dots = new THREE.InstancedMesh(dotGeo, dotMat, MAX_DOTS);
  dots.frustumCulled = false;
  dots.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_DOTS * 3),
    3
  );
  dots.userData.wireOpacity = 0.9;
  group.add(dots);

  const dotX = new Float32Array(MAX_DOTS);
  const dotZ = new Float32Array(MAX_DOTS);
  const dotInside = new Uint8Array(MAX_DOTS);
  const dotAge = new Float32Array(MAX_DOTS);
  const dotRand = new Float32Array(MAX_DOTS);

  let visibleCount = 0;
  let writeIdx = 0;
  let totalSamples = 0;
  let insideSamples = 0;
  let spawnAccum = 0;
  let lastPolygonN = -1;

  function updatePolygons(nRaw: number) {
    const n = Math.max(3, Math.min(64, Math.round(nRaw)));
    if (n === lastPolygonN) return;
    lastPolygonN = n;
    const outerR = R / Math.cos(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 - Math.PI / 2;
      innerAttr.setXYZ(i, Math.cos(a) * R, 0, Math.sin(a) * R);
      outerAttr.setXYZ(i, Math.cos(a) * outerR, 0, Math.sin(a) * outerR);
    }
    innerAttr.needsUpdate = true;
    outerAttr.needsUpdate = true;
    innerGeo.setDrawRange(0, n);
    outerGeo.setDrawRange(0, n);
  }

  function applyPaletteColors(palette: PaletteConfig) {
    sqMat.color.set(palette.wire);
    axisMat.color.set(palette.wire);
    circleMat.color.set(palette.core);
    innerMat.color.set(palette.core);
    outerMat.color.set(palette.accentHex);
    pinMat.color.set(palette.core);

    _colA.set(palette.core);
    _colB.set(palette.mid);
    _colC.set(palette.outer);
    for (let i = 0; i < visibleCount; i++) {
      if (dotInside[i]) {
        _colOut.copy(_colA).lerp(_colB, dotRand[i] * 0.65);
      } else {
        _colOut.copy(_colC).multiplyScalar(0.75 + dotRand[i] * 0.25);
      }
      dots.setColorAt(i, _colOut);
    }
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  }

  function spawnOne(palette: PaletteConfig) {
    const ux = Math.random() * 2 - 1;
    const uz = Math.random() * 2 - 1;
    const isInside = ux * ux + uz * uz <= 1.0;

    totalSamples++;
    if (isInside) insideSamples++;

    const idx = writeIdx;
    writeIdx = (writeIdx + 1) % MAX_DOTS;
    if (visibleCount < MAX_DOTS) visibleCount++;

    dotX[idx] = ux * R;
    dotZ[idx] = uz * R;
    dotInside[idx] = isInside ? 1 : 0;
    dotAge[idx] = 0;
    dotRand[idx] = Math.random();

    _colA.set(palette.core);
    _colB.set(palette.mid);
    _colC.set(palette.outer);
    if (isInside) {
      _colOut.copy(_colA).lerp(_colB, dotRand[idx] * 0.65);
    } else {
      _colOut.copy(_colC).multiplyScalar(0.75 + dotRand[idx] * 0.25);
    }
    dots.setColorAt(idx, _colOut);
    if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
  }

  function refreshMatrices(delta: number, relief: number) {
    dots.count = visibleCount;
    for (let i = 0; i < visibleCount; i++) {
      const age = Math.min(1, dotAge[i] + delta * 3.8);
      dotAge[i] = age;
      const ease = 1 - Math.pow(1 - age, 3);
      const isIn = dotInside[i] === 1;

      const targetY = isIn
        ? relief * 0.42 + (1 - dotX[i] * dotX[i] / (R * R) - dotZ[i] * dotZ[i] / (R * R)) * relief * 0.18
        : -relief * 0.24 - 0.08;
      // Newly spawned points drop gently from above into the plane
      const y = targetY + (1 - ease) * 1.45;
      const scale = (isIn ? 1.08 : 0.78) * (0.25 + 0.75 * ease);

      _dummy.position.set(dotX[i], y, dotZ[i]);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      dots.setMatrixAt(i, _dummy.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
    dots.computeBoundingSphere();
  }

  function resetSamples(palette: PaletteConfig) {
    visibleCount = 0;
    writeIdx = 0;
    totalSamples = 0;
    insideSamples = 0;
    spawnAccum = 0;
    // Seed a handful of immediate points so the viewport feels alive right away
    for (let i = 0; i < 48; i++) {
      spawnOne(palette);
      dotAge[i] = 1;
    }
    dots.count = visibleCount;
    refreshMatrices(0, initialValues.relief ?? 0.72);
  }

  updatePolygons(initialValues.polygon ?? 10);
  applyPaletteColors(initialPalette);
  resetSamples(initialPalette);

  return {
    group,
    updateGeometry(values) {
      updatePolygons(values.polygon ?? 10);
      refreshMatrices(0, values.relief ?? 0.72);
    },
    updatePalette(palette, values) {
      updatePolygons(values.polygon ?? 10);
      applyPaletteColors(palette);
      refreshMatrices(0, values.relief ?? 0.72);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      updatePolygons(values.polygon ?? 10);
      const relief = values.relief ?? 0.72;
      if (playing) {
        const sp = Math.max(0, values.speed ?? 0.45);
        group.rotation.y += delta * 0.14 * sp;

        const rate = Math.max(5, Math.min(280, values.rate ?? 70));
        spawnAccum += delta * rate;
        let toSpawn = Math.floor(spawnAccum);
        if (toSpawn > 0) {
          spawnAccum -= toSpawn;
          // Cap per-frame burst for smooth rendering on software WebGL
          if (toSpawn > 24) toSpawn = 24;
          for (let k = 0; k < toSpawn; k++) {
            spawnOne(palette);
          }
        }
        refreshMatrices(delta, relief);
      } else {
        refreshMatrices(0, relief);
      }
    },
    getPiStats(): PiStats {
      return {
        estimate: totalSamples > 0 ? (4 * insideSamples) / totalSamples : 0,
        total: totalSamples,
        inside: insideSamples,
        polygonN: Math.max(3, Math.round(lastPolygonN)),
      };
    },
    resetPi() {
      visibleCount = 0;
      writeIdx = 0;
      totalSamples = 0;
      insideSamples = 0;
      spawnAccum = 0;
      dots.count = 0;
      dots.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      disposeObjectTree(group);
    },
  };
}

export function createPatternObject(
  id: PatternId,
  values: Record<string, number>,
  palette: PaletteConfig
): ActivePatternObject {
  switch (id) {
    case 'fibonacci':
      return buildFibonacci(values, palette);
    case 'nautilus':
      return buildNautilus(values, palette);
    case 'wave':
      return buildWave(values, palette);
    case 'lissajous':
      return buildLissajous(values, palette);
    case 'lorenz':
      return buildLorenz(values, palette);
    case 'rose':
      return buildRose(values, palette);
    case 'fourier':
      return buildFourier(values, palette);
    case 'torusknot':
      return buildTorusKnot(values, palette);
    case 'mobius':
      return buildMobius(values, palette);
    case 'superformula':
      return buildSuperformula(values, palette);
    case 'lsystem':
      return buildLSystem(values, palette);
    case 'helix':
      return buildHelix(values, palette);
    case 'hyperboloid':
      return buildHyperboloid(values, palette);
    case 'platonic':
      return buildPlatonic(values, palette);
    case 'pi':
      return buildPi(values, palette);
    case 'growth':
      return buildGrowth(values, palette);
    case 'ulam':
      return buildUlam(values, palette);
    case 'rossler':
      return buildRossler(values, palette);
    case 'aizawa':
      return buildAizawa(values, palette);
    case 'pendulum':
      return buildPendulum(values, palette);
    case 'barnsley':
      return buildBarnsley(values, palette);
    case 'mandelbrot':
      return buildMandelbrot(values, palette);
    case 'spirograph':
      return buildSpirograph(values, palette);
    case 'chladni':
      return buildChladni(values, palette);
    case 'klein':
      return buildKlein(values, palette);
    case 'tesseract':
      return buildTesseract(values, palette);
  }
}
