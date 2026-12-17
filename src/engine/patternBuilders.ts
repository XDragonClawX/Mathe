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
import {
  buildAccretion,
  buildCmb,
  buildCosmicFractal,
  buildExpansion,
  buildGalaxy,
  buildGalaxyForm,
  buildGaussian,
  buildGeodesics,
  buildInflation,
  buildKepler,
  buildLightcurve,
  buildMontecarlo,
  buildNBody,
  buildParker,
  buildPulsation,
  buildVectorField,
  buildVoronoi,
} from './cosmosBuilders';
import {
  buildBhMerger,
  buildEclipse,
  buildGravWaves,
  buildHohmann,
  buildKerr,
  buildLagrange,
  buildPrecession,
  buildResonance,
  buildRetrograde,
  buildRoche,
  buildSaturnRings,
  buildThreeBody,
  buildTimeDilation,
} from './astroOrbitalBuilders';
import {
  buildAlfven,
  buildAnalemma,
  buildCme,
  buildDarkMatter,
  buildFriedmann,
  buildGalaxyMerge,
  buildHrd,
  buildKelvinHelmholtz,
  buildPlanck,
  buildPlummer,
  buildPulsar,
  buildSpacetime,
  buildSupernova,
} from './astroCosmosBuilders';
import {
  buildAxon,
  buildBloch,
  buildBravais,
  buildBuckyball,
  buildDoubleSlit,
  buildMitosis,
  buildOrbitals,
  buildProtein,
  buildQuasicrystal,
  buildTunneling,
} from './quantumBioCrystalBuilders';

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
 * Sculpted metallic seed capsules, parastichy spirals, receptacle cup & ray petals.
 * ============================================================================ */
function buildFibonacci(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_COUNT = 900;
  const MAX_PETALS = 55;

  // Sculpted seed teardrop via LatheGeometry
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.082, -0.09),
    new THREE.Vector2(0.118, 0.0),
    new THREE.Vector2(0.088, 0.115),
    new THREE.Vector2(0.028, 0.215),
    new THREE.Vector2(0.001, 0.25),
  ];
  const seedGeo = new THREE.LatheGeometry(profile, 16);
  const seedMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.26,
    metalness: 0.72,
    clearcoat: 0.5,
  });

  const seeds = new THREE.InstancedMesh(seedGeo, seedMat, MAX_COUNT);
  seeds.frustumCulled = false;
  seeds.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  seeds.userData.wireOpacity = 0.88;
  group.add(seeds);

  // Subtle apical floret crown tips sitting atop emerging/mature seeds
  const floretGeo = new THREE.OctahedronGeometry(0.036, 0);
  const floretMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.2,
    metalness: 0.5,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.45,
  });
  const florets = new THREE.InstancedMesh(floretGeo, floretMat, MAX_COUNT);
  florets.frustumCulled = false;
  florets.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COUNT * 3),
    3
  );
  florets.userData.wireOpacity = 0.65;
  group.add(florets);

  // Sculpted beveled botanical ray petals framing the outer Fibonacci perimeter
  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(0.24, 0.22, 0.26, 0.88, 0.0, 1.38);
  petalShape.bezierCurveTo(-0.26, 0.88, -0.24, 0.22, 0, 0);
  const petalGeo = new THREE.ExtrudeGeometry(petalShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 14,
  });
  petalGeo.translate(0, 0, -0.012);
  petalGeo.rotateX(Math.PI / 2); // Extend radially along +Z in local space
  const petalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.32,
    clearcoat: 0.65,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
  });
  const petals = new THREE.InstancedMesh(petalGeo, petalMat, MAX_PETALS);
  petals.frustumCulled = false;
  petals.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_PETALS * 3),
    3
  );
  petals.userData.wireOpacity = 0.72;
  group.add(petals);

  // Domed botanical receptacle calyx base cradling the seed spiral
  const recProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.68),
    new THREE.Vector2(1.4, -0.58),
    new THREE.Vector2(3.1, -0.35),
    new THREE.Vector2(4.42, -0.08),
    new THREE.Vector2(4.56, 0.04),
    new THREE.Vector2(4.2, 0.06),
    new THREE.Vector2(2.4, 0.14),
    new THREE.Vector2(0.001, 0.18),
  ];
  const recGeo = new THREE.LatheGeometry(recProfile, 48);
  const recMat = new THREE.MeshStandardMaterial({
    color: initialPalette.outer,
    roughness: 0.65,
    metalness: 0.25,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  const receptacle = new THREE.Mesh(recGeo, recMat);
  receptacle.userData.hideInWireframe = true;
  group.add(receptacle);

  // Twin counter-winding Parastichy Fibonacci spiral families (13 CW & 21 CCW arms)
  const MAX_PARA_SEGS = 900 * 2;
  const paraBuffer = new Float32Array(MAX_PARA_SEGS * 6);
  const paraColors = new Float32Array(MAX_PARA_SEGS * 6);
  const paraPosAttr = new THREE.BufferAttribute(paraBuffer, 3);
  const paraColAttr = new THREE.BufferAttribute(paraColors, 3);
  const paraGeo = new THREE.BufferGeometry();
  paraGeo.setAttribute('position', paraPosAttr);
  paraGeo.setAttribute('color', paraColAttr);
  paraGeo.setDrawRange(0, 0);
  const paraMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const paraLines = new THREE.LineSegments(paraGeo, paraMat);
  paraLines.userData.wireOpacity = 0.72;
  group.add(paraLines);

  // Subtle equatorial base ring framing the phyllotaxis disc
  const rimGeo = new THREE.TorusGeometry(4.7, 0.02, 12, 128);
  const rimMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.85,
    transparent: true,
    opacity: 0.48,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.y = -0.35;
  rimMesh.userData.wireOpacity = 0.55;
  group.add(rimMesh);

  // Pre-allocated seed coordinates for parastichy connection lookups
  const seedPosX = new Float32Array(MAX_COUNT);
  const seedPosY = new Float32Array(MAX_COUNT);
  const seedPosZ = new Float32Array(MAX_COUNT);
  const seedLife = new Float32Array(MAX_COUNT);

  let phase = 0;
  let bloomProgress = 0.0;
  let bloomSpeed = 1.0;
  let autoBloom = true;
  let bloomLoop = false;
  let loopHoldTimer = 0;
  const BLOOM_DURATION = 5.4;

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
    florets.count = count;

    const rimScale = 0.18 + 0.82 * easeOutCubic(Math.min(1, bp * 1.15));
    rimMesh.scale.setScalar(rimScale);
    rimMat.opacity = 0.12 + 0.36 * easeOutCubic(bp);
    receptacle.scale.set(rimScale, 0.5 + 0.5 * Math.abs(dome), rimScale);
    receptacle.position.y = dome * (1.25 - 1.9 * easeOutCubic(bp)) - 0.12;

    for (let i = 0; i < count; i++) {
      const frac = i / count;
      const birthStart = frac * 0.8;
      const birthWindow = 0.22;
      const rawLife = (bp - birthStart) / birthWindow;

      if (rawLife <= 0) {
        seedLife[i] = 0;
        _dummy.position.set(0, dome * 1.25, 0);
        _dummy.scale.setScalar(0.0001);
        _dummy.updateMatrix();
        seeds.setMatrixAt(i, _dummy.matrix);
        florets.setMatrixAt(i, _dummy.matrix);
        continue;
      }

      const life = Math.min(1, rawLife);
      seedLife[i] = life;
      const radialEase = easeOutCubic(life);
      const scaleEase = Math.max(0.001, easeOutBackSoft(life));

      const unwindOffset = (1 - radialEase) * 0.85;
      const rTarget = scaleNorm * Math.sqrt(i + 0.5);
      const r = rTarget * (0.06 + 0.94 * radialEase);
      const theta = i * angleRad - unwindOffset;

      const wave =
        Math.sin(rTarget * 1.45 - t * 2.1) *
        0.16 *
        (0.25 + 0.75 * frac) *
        radialEase;
      const budLift = (1 - radialEase) * 0.52;
      const y = dome * (1.25 - frac * frac * 1.9 * radialEase) + wave + budLift;

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      seedPosX[i] = x;
      seedPosY[i] = y;
      seedPosZ[i] = z;

      _dummy.position.set(x, y, z);

      const openFactor = easeOutCubic(life);
      const slope = -dome * 3.8 * frac * 0.18 * openFactor - (1 - openFactor) * 0.08;
      _vecA.set(Math.cos(theta) * slope, 1, Math.sin(theta) * slope).normalize();
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);

      const baseSize =
        (0.58 + frac * 0.68) * (1 + 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase);
      const size = baseSize * scaleEase;
      _dummy.scale.set(size * 0.95, size * 1.08, size * 0.95);
      _dummy.updateMatrix();
      seeds.setMatrixAt(i, _dummy.matrix);

      // Floret crown perched at the seed tip
      _dummy.position.set(
        x + _vecA.x * 0.21 * size,
        y + _vecA.y * 0.21 * size,
        z + _vecA.z * 0.21 * size
      );
      _dummy.scale.setScalar(size * (0.65 + 0.45 * (1 - frac)));
      _dummy.updateMatrix();
      florets.setMatrixAt(i, _dummy.matrix);

      const ripen = easeOutCubic(life);
      const glowBoost = 0.08 * Math.sin(rTarget * 1.45 - t * 2.1) * radialEase;
      const colorPos = Math.min(1, Math.max(0, frac * 1.05 * ripen - glowBoost));
      sampleGradient(colorPos, palette, _colOut);
      seeds.setColorAt(i, _colOut);
      sampleGradient(Math.max(0, colorPos - 0.18), palette, _colOut);
      florets.setColorAt(i, _colOut);
    }
    seeds.instanceMatrix.needsUpdate = true;
    if (seeds.instanceColor) seeds.instanceColor.needsUpdate = true;
    seeds.computeBoundingSphere();

    florets.instanceMatrix.needsUpdate = true;
    if (florets.instanceColor) florets.instanceColor.needsUpdate = true;
    florets.computeBoundingSphere();

    // Update 13- and 21-parastichy Fibonacci spiral families connecting adjacent spiral seeds
    let segIdx = 0;
    _colA.set(palette.core);
    _colB.set(palette.outer);
    for (let i = 0; i < count && segIdx + 2 < MAX_PARA_SEGS; i++) {
      if (seedLife[i] < 0.25) continue;
      if (i + 13 < count && seedLife[i + 13] > 0.25) {
        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = seedPosY[i] - 0.06;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[i + 13];
        paraBuffer[p + 4] = seedPosY[i + 13] - 0.06;
        paraBuffer[p + 5] = seedPosZ[i + 13];
        paraColors[p] = _colA.r;
        paraColors[p + 1] = _colA.g;
        paraColors[p + 2] = _colA.b;
        paraColors[p + 3] = _colA.r;
        paraColors[p + 4] = _colA.g;
        paraColors[p + 5] = _colA.b;
        segIdx++;
      }
      if (i + 21 < count && seedLife[i + 21] > 0.25) {
        const p = segIdx * 6;
        paraBuffer[p] = seedPosX[i];
        paraBuffer[p + 1] = seedPosY[i] - 0.08;
        paraBuffer[p + 2] = seedPosZ[i];
        paraBuffer[p + 3] = seedPosX[i + 21];
        paraBuffer[p + 4] = seedPosY[i + 21] - 0.08;
        paraBuffer[p + 5] = seedPosZ[i + 21];
        paraColors[p] = _colB.r;
        paraColors[p + 1] = _colB.g;
        paraColors[p + 2] = _colB.b;
        paraColors[p + 3] = _colB.r;
        paraColors[p + 4] = _colB.g;
        paraColors[p + 5] = _colB.b;
        segIdx++;
      }
    }
    paraPosAttr.needsUpdate = true;
    paraColAttr.needsUpdate = true;
    paraGeo.setDrawRange(0, segIdx * 2);

    // Outer ray petals unfurl around rim in staggered Fibonacci sequence
    const petalLife = THREE.MathUtils.clamp((bp - 0.35) / 0.65, 0, 1);
    const petalEase = easeOutCubic(petalLife);
    petals.count = MAX_PETALS;
    const outerY = dome * (1.25 - 1.9 * easeOutCubic(bp));
    for (let p = 0; p < MAX_PETALS; p++) {
      const tier = p < 21 ? 0 : 1;
      const theta = p * angleRad + tier * 0.14;
      const rRing = (4.22 + tier * 0.18) * (0.25 + 0.75 * petalEase);
      const px = Math.cos(theta) * rRing;
      const pz = Math.sin(theta) * rRing;
      const waveP = Math.sin(theta * 3 - t * 1.4) * 0.08 * petalEase;
      _dummy.position.set(px, outerY - tier * 0.08 + waveP, pz);
      // Young petals curl upright toward center, mature petals open outward along dome rim
      const pitch = THREE.MathUtils.lerp(
        -1.15,
        0.18 + tier * 0.14 - dome * 0.16,
        petalEase
      );
      _dummy.rotation.set(0, -theta + Math.PI / 2, 0);
      _dummy.rotateX(pitch);
      const pScale = Math.max(0.001, petalEase * (tier === 0 ? 0.92 : 1.08));
      _dummy.scale.set(pScale, pScale, pScale);
      _dummy.updateMatrix();
      petals.setMatrixAt(p, _dummy.matrix);
      sampleGradient(0.76 + tier * 0.2, palette, _colOut);
      petals.setColorAt(p, _colOut);
    }
    petals.instanceMatrix.needsUpdate = true;
    if (petals.instanceColor) petals.instanceColor.needsUpdate = true;
    petals.computeBoundingSphere();

    rimMesh.position.y = outerY - 0.15;
    floretMat.emissive.set(palette.core);
    recMat.color.set(palette.outer);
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
      rimMat.color.set(palette.wire);
      applyLayout(values, palette, phase);
    },
    updateFrame(_elapsed, delta, values, palette, playing) {
      lastValues = values;
      lastPalette = palette;
      if (playing) {
        phase += delta * Math.max(0, values.speed);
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
 * Nacreous fluted shell, concave chamber septa, central siphuncle & φ-spokes.
 * ============================================================================ */
function buildNautilus(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  const shellMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.36,
    clearcoat: 0.85,
    clearcoatRoughness: 0.18,
    iridescence: 0.42,
    iridescenceIOR: 1.33,
    transparent: true,
    opacity: 0.72,
    depthWrite: true,
    side: THREE.DoubleSide,
  });
  const shellMesh = new THREE.Mesh(new THREE.BufferGeometry(), shellMat);
  shellMesh.userData.wireOpacity = 0.65;
  group.add(shellMesh);

  // Inner pearl-metallic siphuncle tube threading all chamber centers
  const siphoMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.9,
  });
  const siphoMesh = new THREE.Mesh(new THREE.BufferGeometry(), siphoMat);
  siphoMesh.userData.wireOpacity = 0.92;
  group.add(siphoMesh);

  // Outer logarithmic spine guide & radial φ-vector spokes
  const wireMat = new THREE.LineBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.48,
  });
  const spineLine = new THREE.Line(new THREE.BufferGeometry(), wireMat);
  spineLine.userData.wireOpacity = 0.9;
  group.add(spineLine);

  const spokeMat = new THREE.LineBasicMaterial({
    color: initialPalette.core,
    transparent: true,
    opacity: 0.34,
  });
  const spokeLines = new THREE.LineSegments(new THREE.BufferGeometry(), spokeMat);
  spokeLines.userData.wireOpacity = 0.72;
  group.add(spokeLines);

  const MAX_CHAMBERS = 64;
  // Metallic outer suture collar rings
  const ringGeo = new THREE.TorusGeometry(1, 0.026, 10, 42);
  const ringMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.9,
  });
  const chambers = new THREE.InstancedMesh(ringGeo, ringMat, MAX_CHAMBERS);
  chambers.frustumCulled = false;
  chambers.userData.wireOpacity = 0.78;
  group.add(chambers);

  // Concave nacreous internal septum walls (LatheGeometry saucer membrane)
  const septaProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.08, -0.18),
    new THREE.Vector2(0.32, -0.16),
    new THREE.Vector2(0.65, -0.1),
    new THREE.Vector2(0.92, -0.02),
    new THREE.Vector2(0.98, 0.01),
  ];
  const septaGeo = new THREE.LatheGeometry(septaProfile, 28);
  septaGeo.rotateX(Math.PI / 2); // Cup opens along +Z
  const septaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.55,
    clearcoat: 0.75,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
  });
  const septa = new THREE.InstancedMesh(septaGeo, septaMat, MAX_CHAMBERS);
  septa.frustumCulled = false;
  septa.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_CHAMBERS * 3),
    3
  );
  septa.userData.wireOpacity = 0.52;
  group.add(septa);

  // Flared sculptural aperture rim at the shell mouth
  const lipGeo = new THREE.TorusGeometry(1, 0.06, 14, 48);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    roughness: 0.18,
    metalness: 0.88,
    clearcoat: 0.9,
  });
  const lipMesh = new THREE.Mesh(lipGeo, lipMat);
  lipMesh.userData.wireOpacity = 0.88;
  group.add(lipMesh);

  let animTime = 0;

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const b = values.growth;
    const turns = values.turns;
    const pitch = values.pitch;
    const chamberCount = Math.max(8, Math.min(MAX_CHAMBERS, Math.round(values.chambers)));

    const maxTheta = turns * Math.PI * 2;
    const uSegs = 180;
    const vSegs = 34;
    const rawMaxR = Math.exp(b * maxTheta);
    const scaleFactor = 3.85 / rawMaxR;

    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const spinePts: number[] = [];
    const siphoCurvePts: THREE.Vector3[] = [];
    const spokePts: number[] = [];

    for (let i = 0; i <= uSegs; i++) {
      const u = i / uSegs;
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.44 * (0.28 + 0.72 * u);
      const centerY = (u - 0.5) * pitch * 3.4;

      const cx = Math.cos(theta) * R;
      const cz = Math.sin(theta) * R;
      spinePts.push(cx, centerY, cz);
      if (i % 3 === 0 || i === uSegs) {
        siphoCurvePts.push(new THREE.Vector3(cx, centerY, cz));
      }

      // Pronounced suture growth-band ribs + fine longitudinal striations
      const rib = 1 + 0.048 * Math.sin(u * chamberCount * Math.PI * 2);
      const radX = Math.cos(theta);
      const radZ = Math.sin(theta);

      sampleGradient(1 - u * 0.92, palette, _colOut);

      for (let j = 0; j <= vSegs; j++) {
        const v = j / vSegs;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        const flute = 1 + 0.022 * Math.cos(phi * 10);

        const px = cx + radX * cosP * tubeR * rib * flute;
        const py = centerY + sinP * tubeR * 1.12 * rib * flute;
        const pz = cz + radZ * cosP * tubeR * rib * flute;

        positions.push(px, py, pz);

        const crestShade =
          (0.74 + 0.3 * Math.max(0, sinP * 0.6 + 0.4)) *
          (0.92 + 0.1 * Math.sin(u * chamberCount * Math.PI * 2));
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

    // Continuous siphuncle pearl-tube through all chambers
    const siphoCurve = new THREE.CatmullRomCurve3(siphoCurvePts);
    siphoMesh.geometry.dispose();
    siphoMesh.geometry = new THREE.TubeGeometry(siphoCurve, 140, 0.055, 10, false);

    spineLine.geometry.dispose();
    spineLine.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(spinePts, 3)
    );

    // Quarter-turn logarithmic radial vectors r(θ) from central axis
    const quarterSteps = Math.max(4, Math.floor(turns * 4));
    for (let q = 1; q <= quarterSteps; q++) {
      const u = q / quarterSteps;
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const cy = (u - 0.5) * pitch * 3.4;
      spokePts.push(0, cy, 0, Math.cos(theta) * R, cy, Math.sin(theta) * R);
    }
    spokeLines.geometry.dispose();
    spokeLines.geometry = new THREE.BufferGeometry().setAttribute(
      'position',
      new THREE.Float32BufferAttribute(spokePts, 3)
    );

    // Metallic chamber suture rings & concave internal septa membranes
    chambers.count = chamberCount;
    septa.count = chamberCount;
    for (let i = 0; i < chamberCount; i++) {
      const u = (i + 1) / (chamberCount + 0.5);
      const theta = u * maxTheta;
      const R = Math.exp(b * theta) * scaleFactor;
      const tubeR = R * 0.45 * (0.28 + 0.72 * u);
      const cy = (u - 0.5) * pitch * 3.4;

      _dummy.position.set(Math.cos(theta) * R, cy, Math.sin(theta) * R);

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

      _dummy.scale.set(tubeR * 0.96, tubeR * 1.08, tubeR * 0.85);
      _dummy.updateMatrix();
      septa.setMatrixAt(i, _dummy.matrix);
      sampleGradient(1 - u * 0.88, palette, _colOut);
      septa.setColorAt(i, _colOut);
    }
    chambers.instanceMatrix.needsUpdate = true;
    chambers.computeBoundingSphere();
    septa.instanceMatrix.needsUpdate = true;
    if (septa.instanceColor) septa.instanceColor.needsUpdate = true;
    septa.computeBoundingSphere();

    // Aperture lip collar at shell mouth (u = 1)
    const mouthR = Math.exp(b * maxTheta) * scaleFactor;
    const mouthTubeR = mouthR * 0.45;
    const mouthY = 0.5 * pitch * 3.4;
    lipMesh.position.set(Math.cos(maxTheta) * mouthR, mouthY, Math.sin(maxTheta) * mouthR);
    const dtM = 0.01;
    const Rprev = Math.exp(b * (maxTheta - dtM)) * scaleFactor;
    _vecA.set(
      Math.cos(maxTheta) * mouthR - Math.cos(maxTheta - dtM) * Rprev,
      (dtM / maxTheta) * pitch * 3.4,
      Math.sin(maxTheta) * mouthR - Math.sin(maxTheta - dtM) * Rprev
    ).normalize();
    _vecB.set(0, 0, 1);
    lipMesh.quaternion.setFromUnitVectors(_vecB, _vecA);
    lipMesh.scale.set(mouthTubeR, mouthTubeR * 1.12, 1);

    ringMat.color.set(palette.core);
    lipMat.color.set(palette.core);
    siphoMat.color.set(palette.core);
    siphoMat.emissive.set(palette.mid);
    wireMat.color.set(palette.wire);
    spokeMat.color.set(palette.core);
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

  // Reusable curved stamen filament profile
  const filCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.24, 0),
    new THREE.Vector3(0.22, 0.44, 0),
    new THREE.Vector3(0.3, 0.52, 0),
  ]);
  const filamentGeo = new THREE.TubeGeometry(filCurve, 12, 0.014, 6, false);
  const antherGeo = new THREE.CapsuleGeometry(0.032, 0.055, 6, 8);
  antherGeo.rotateZ(Math.PI * 0.35);

  const sepalShape = new THREE.Shape();
  sepalShape.moveTo(0, 0);
  sepalShape.bezierCurveTo(0.26, 0.14, 0.32, 0.62, 0, 1.05);
  sepalShape.bezierCurveTo(-0.32, 0.62, -0.26, 0.14, 0, 0);
  const sepalGeo = new THREE.ExtrudeGeometry(sepalShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 10,
  });
  sepalGeo.rotateX(Math.PI * 0.56);

  function evalCupPoint(
    theta: number,
    rFrac: number,
    radiusBase: number,
    tierY: number,
    rotationOffset: number,
    n: number,
    layerFrac: number,
    out: THREE.Vector3
  ) {
    const lobe = Math.abs(Math.cos((n * theta) / 2));
    const rFull = radiusBase * (0.34 + 0.72 * Math.pow(lobe, 0.75 + layerFrac * 0.35));
    const r = rFull * rFrac;
    const cupY =
      (tierY - 0.85) * (1 - rFrac) +
      (tierY + Math.pow(rFull / 4.2, 1.8) * (1.25 + (1 - layerFrac) * 0.9) - 0.65) *
        Math.pow(rFrac, 0.92);
    out.set(
      Math.cos(theta + rotationOffset) * r,
      cupY,
      Math.sin(theta + rotationOffset) * r
    );
  }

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
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();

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
        opacity: 0.84 - frac * 0.24,
      });
      lineMatPool.push(lMat);
      const rimLine = new THREE.Line(curveGeo, lMat);
      rimLine.userData.tier = l;
      layerGroup.add(rimLine);

      // Delicate translucent petal ribbon connecting inner ring to outer lobe with iridescent sheen
      const positions: number[] = [];
      const indices: number[] = [];
      const innerScale = 0.24;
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
        roughness: 0.32,
        metalness: 0.38,
        clearcoat: 0.45,
        clearcoatRoughness: 0.28,
        iridescence: 0.22,
        transparent: true,
        opacity: 0.2 + (1 - frac) * 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      ribbonMatPool.push(ribMat);
      const ribMesh = new THREE.Mesh(ribGeo, ribMat);
      ribMesh.userData.wireOpacity = 0.48 + (1 - frac) * 0.24;
      ribMesh.userData.tier = l;
      layerGroup.add(ribMesh);

      // Organic branching botanical veins radiating along every petal lobe
      const veinPts: number[] = [];
      const lobeCount = Math.max(2, n);
      for (let k = 0; k < lobeCount; k++) {
        const centerTheta = (k / lobeCount) * Math.PI * 2;
        const veinSpan = (Math.PI / lobeCount) * 0.58;
        const veinBranches = [-0.65, -0.32, 0, 0.32, 0.65];
        for (const vb of veinBranches) {
          const th0 = centerTheta + vb * veinSpan * 0.35;
          const th1 = centerTheta + vb * veinSpan;
          const segs = 5;
          for (let s = 0; s < segs; s++) {
            const rf0 = 0.26 + (s / segs) * 0.68;
            const rf1 = 0.26 + ((s + 1) / segs) * 0.68;
            const t0 = THREE.MathUtils.lerp(th0, th1, s / segs);
            const t1 = THREE.MathUtils.lerp(th0, th1, (s + 1) / segs);
            evalCupPoint(t0, rf0, radiusBase, tierY, rotationOffset, n, frac, pA);
            evalCupPoint(t1, rf1, radiusBase, tierY, rotationOffset, n, frac, pB);
            veinPts.push(pA.x, pA.y + 0.008, pA.z, pB.x, pB.y + 0.008, pB.z);
          }
        }
      }
      const veinGeo = new THREE.BufferGeometry();
      veinGeo.setAttribute('position', new THREE.Float32BufferAttribute(veinPts, 3));
      const veinCol = _colOut.clone().lerp(new THREE.Color(palette.core), 0.35);
      const veinMat = new THREE.LineBasicMaterial({
        color: veinCol,
        transparent: true,
        opacity: 0.42 - frac * 0.14,
      });
      lineMatPool.push(veinMat);
      const veinLines = new THREE.LineSegments(veinGeo, veinMat);
      veinLines.userData.tier = l;
      layerGroup.add(veinLines);
    }

    // Calyx sepals cradling the blossom underside
    const sepalCount = Math.max(5, Math.min(9, n));
    const sepalMat = new THREE.MeshStandardMaterial({
      color: palette.outer,
      emissive: palette.wire,
      emissiveIntensity: 0.16,
      roughness: 0.48,
      metalness: 0.3,
    });
    const sepals = new THREE.InstancedMesh(sepalGeo, sepalMat, sepalCount);
    sepals.frustumCulled = false;
    sepals.userData.wireOpacity = 0.6;
    for (let s = 0; s < sepalCount; s++) {
      const ang = (s / sepalCount) * Math.PI * 2;
      _dummy.position.set(Math.cos(ang) * 0.48, -1.68, Math.sin(ang) * 0.48);
      _dummy.rotation.set(0, -ang + Math.PI / 2, 0);
      _dummy.scale.set(1.0, 1.0, 0.9 + openness * 0.35);
      _dummy.updateMatrix();
      sepals.setMatrixAt(s, _dummy.matrix);
    }
    sepals.instanceMatrix.needsUpdate = true;
    sepals.computeBoundingSphere();
    layerGroup.add(sepals);

    // Sculpted floral pistil & golden-angle ring of curved pollen stamens + anthers
    const coreGeo = new THREE.IcosahedronGeometry(0.32, 2);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: palette.core,
      emissive: palette.mid,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.62,
      clearcoat: 0.7,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.18;
    coreMesh.userData.wireOpacity = 0.88;
    layerGroup.add(coreMesh);

    const STAMEN_COUNT = Math.max(18, Math.min(34, n * 4));
    const filMat = new THREE.MeshStandardMaterial({
      color: palette.mid,
      emissive: palette.mid,
      emissiveIntensity: 0.22,
      roughness: 0.38,
      metalness: 0.45,
    });
    const antherMat = new THREE.MeshStandardMaterial({
      color: palette.core,
      emissive: palette.core,
      emissiveIntensity: 0.65,
      roughness: 0.2,
      metalness: 0.6,
    });
    const filaments = new THREE.InstancedMesh(filamentGeo, filMat, STAMEN_COUNT);
    const anthers = new THREE.InstancedMesh(antherGeo, antherMat, STAMEN_COUNT);
    filaments.frustumCulled = false;
    anthers.frustumCulled = false;
    filaments.userData.wireOpacity = 0.75;
    anthers.userData.wireOpacity = 0.95;

    for (let s = 0; s < STAMEN_COUNT; s++) {
      const ang = s * 2.39996323; // Golden angle
      const ringScale = 0.7 + (s / STAMEN_COUNT) * 0.65;
      const baseR = 0.2 + (s / STAMEN_COUNT) * 0.22;
      _dummy.position.set(Math.cos(ang) * baseR, 0.08, Math.sin(ang) * baseR);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.setScalar(ringScale);
      _dummy.updateMatrix();
      filaments.setMatrixAt(s, _dummy.matrix);

      // Tip of filament curve is at local (0.3, 0.52, 0) * ringScale rotated by -ang around Y
      const tipX = Math.cos(ang) * (baseR + 0.3 * ringScale);
      const tipY = 0.08 + 0.52 * ringScale;
      const tipZ = Math.sin(ang) * (baseR + 0.3 * ringScale);
      _dummy.position.set(tipX, tipY, tipZ);
      _dummy.rotation.set(0, -ang, 0);
      _dummy.scale.setScalar(0.85 + (s % 3) * 0.14);
      _dummy.updateMatrix();
      anthers.setMatrixAt(s, _dummy.matrix);
    }
    filaments.instanceMatrix.needsUpdate = true;
    anthers.instanceMatrix.needsUpdate = true;
    filaments.computeBoundingSphere();
    anthers.computeBoundingSphere();
    layerGroup.add(filaments, anthers);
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
        // Synchronized breathing harmonic motion across petal tiers
        layerGroup.children.forEach((child) => {
          const tier = child.userData.tier;
          if (typeof tier === 'number') {
            child.position.y = Math.sin(animTime * 1.15 - tier * 0.42) * 0.08;
          }
        });
      }
    },
    dispose() {
      filamentGeo.dispose();
      antherGeo.dispose();
      sepalGeo.dispose();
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

  // Translucent reference torus manifold + equatorial/meridian calibration rings
  const cageGeo = new THREE.TorusGeometry(R_MAJOR, R_MINOR, 24, 68);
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

  const majorSpineGeo = new THREE.TorusGeometry(R_MAJOR, 0.014, 6, 96);
  majorSpineGeo.rotateX(Math.PI / 2);
  const majorSpineMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.34,
  });
  const majorSpine = new THREE.Mesh(majorSpineGeo, majorSpineMat);
  group.add(majorSpine);

  let knotsGroup = new THREE.Group();
  group.add(knotsGroup);

  // Traveling energy beads + glowing outer shells
  const BEAD_COUNT = 18;
  const beadGeo = new THREE.SphereGeometry(0.11, 14, 14);
  const beadMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: initialPalette.core,
    emissiveIntensity: 1.25,
    roughness: 0.15,
  });
  const beads = new THREE.InstancedMesh(beadGeo, beadMat, BEAD_COUNT);
  beads.frustumCulled = false;
  beads.userData.wireOpacity = 0.9;
  group.add(beads);

  const beadHaloGeo = new THREE.TorusGeometry(0.17, 0.016, 8, 20);
  const beadHaloMat = new THREE.MeshBasicMaterial({
    color: initialPalette.mid,
    transparent: true,
    opacity: 0.72,
  });
  const beadHalos = new THREE.InstancedMesh(beadHaloGeo, beadHaloMat, BEAD_COUNT);
  beadHalos.frustumCulled = false;
  group.add(beadHalos);

  // Cross-sectional Frenet-Serret gauge collars along the knot
  const COLLAR_MAX = 42;
  const collarGeo = new THREE.TorusGeometry(1.0, 0.14, 8, 18);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: initialPalette.mid,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.85,
  });
  const collars = new THREE.InstancedMesh(collarGeo, collarMat, COLLAR_MAX);
  collars.frustumCulled = false;
  collars.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(COLLAR_MAX * 3),
    3
  );
  collars.userData.wireOpacity = 0.82;
  group.add(collars);

  let curves: THREE.CatmullRomCurve3[] = [];
  let phase = 0;
  const _tan = new THREE.Vector3();
  const _norm = new THREE.Vector3();
  const _binorm = new THREE.Vector3();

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
    const samples = Math.max(180, Math.min(400, 140 + (pSub + qSub) * 32));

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

      // Primary sculpted knot tube
      const tubeGeo = new THREE.TubeGeometry(curve, samples, tubeR, 18, true);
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
        roughness: 0.2,
        metalness: 0.78,
        clearcoat: 0.9,
        clearcoatRoughness: 0.14,
      });
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      tubeMesh.userData.wireOpacity = 0.84;
      knotsGroup.add(tubeMesh);

      // Twin helical surface guide veins coiled smoothly around the knot tube
      const frames = curve.computeFrenetFrames(samples, true);
      const veinTurns = (pSub + qSub) * 3;
      for (let vIdx = 0; vIdx < 2; vIdx++) {
        const ribPts: THREE.Vector3[] = [];
        const offsetAngle = vIdx * Math.PI;
        for (let i = 0; i < samples; i++) {
          const u = i / samples;
          const pt = curve.getPointAt(u);
          const angle = u * Math.PI * 2 * veinTurns + offsetAngle;
          const nVec = frames.normals[i];
          const bVec = frames.binormals[i];
          const rad = tubeR * 1.14;
          ribPts.push(
            new THREE.Vector3(
              pt.x + (nVec.x * Math.cos(angle) + bVec.x * Math.sin(angle)) * rad,
              pt.y + (nVec.y * Math.cos(angle) + bVec.y * Math.sin(angle)) * rad,
              pt.z + (nVec.z * Math.cos(angle) + bVec.z * Math.sin(angle)) * rad
            )
          );
        }
        const ribCurve = new THREE.CatmullRomCurve3(ribPts, true);
        const ribGeo = new THREE.TubeGeometry(ribCurve, samples, tubeR * 0.16, 6, true);
        const ribMat = new THREE.MeshStandardMaterial({
          color: vIdx === 0 ? palette.core : palette.mid,
          emissive: vIdx === 0 ? palette.core : palette.mid,
          emissiveIntensity: 0.42,
          roughness: 0.22,
          metalness: 0.72,
        });
        const ribMesh = new THREE.Mesh(ribGeo, ribMat);
        ribMesh.userData.wireOpacity = 0.72;
        knotsGroup.add(ribMesh);
      }
    }

    // Place Frenet-Serret collars evenly along the curves
    const collarCount = Math.min(COLLAR_MAX, Math.max(12, (p + q) * 3));
    collars.count = collarCount;
    const zAxis = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < collarCount; i++) {
      const curve = curves[i % curves.length];
      const u = i / collarCount;
      curve.getPointAt(u, _vecA);
      curve.getTangentAt(u, _tan).normalize();
      _dummy.position.copy(_vecA);
      _dummy.quaternion.setFromUnitVectors(zAxis, _tan);
      _dummy.scale.setScalar(tubeR * 1.26);
      _dummy.updateMatrix();
      collars.setMatrixAt(i, _dummy.matrix);
      sampleGradient((i / collarCount + 0.15) % 1, palette, _colOut);
      collars.setColorAt(i, _colOut);
    }
    collars.instanceMatrix.needsUpdate = true;
    if (collars.instanceColor) collars.instanceColor.needsUpdate = true;
    collars.computeBoundingSphere();

    // Meridian calibration rings around embedding torus
    const meridianMat = new THREE.MeshBasicMaterial({
      color: palette.wire,
      transparent: true,
      opacity: 0.22,
    });
    const meridians = 8;
    for (let m = 0; m < meridians; m++) {
      const ang = (m / meridians) * Math.PI * 2;
      const mGeo = new THREE.TorusGeometry(R_MINOR, 0.011, 6, 36);
      const mMesh = new THREE.Mesh(mGeo, meridianMat);
      mMesh.position.set(Math.cos(ang) * R_MAJOR, 0, Math.sin(ang) * R_MAJOR);
      mMesh.rotation.y = -ang;
      mMesh.userData.hideInWireframe = true;
      knotsGroup.add(mMesh);
    }

    cageMat.color.set(palette.wire);
    majorSpineMat.color.set(palette.wire);
    beadMat.color.set(palette.core);
    beadMat.emissive.set(palette.core);
    beadHaloMat.color.set(palette.mid);
    collarMat.emissive.set(palette.mid);
  }

  function updateBeads(t: number) {
    if (curves.length === 0) return;
    const zAxis = _norm.set(0, 0, 1);
    for (let i = 0; i < BEAD_COUNT; i++) {
      const curve = curves[i % curves.length];
      const u = ((t * 0.12 + i / BEAD_COUNT) % 1 + 1) % 1;
      curve.getPointAt(u, _vecA);
      curve.getTangentAt(u, _binorm).normalize();
      _dummy.position.copy(_vecA);
      _dummy.rotation.set(0, 0, 0);
      const s = 0.78 + (i % 3) * 0.18;
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      beads.setMatrixAt(i, _dummy.matrix);

      _dummy.quaternion.setFromUnitVectors(zAxis, _binorm);
      _dummy.scale.setScalar(s * 1.15);
      _dummy.updateMatrix();
      beadHalos.setMatrixAt(i, _dummy.matrix);
    }
    beads.instanceMatrix.needsUpdate = true;
    beadHalos.instanceMatrix.needsUpdate = true;
    beads.computeBoundingSphere();
    beadHalos.computeBoundingSphere();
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
 * Flared organic limbs, vascular fork collars, beveled 3-leaf whorls,
 * apical meristem buds, mirroring fractal root network & ascending sap flow.
 * ============================================================================ */
function buildLSystem(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_BRANCHES = 1350;
  const MAX_COLLARS = 650;
  const MAX_LEAVES = 1900;
  const MAX_BUDS = 750;
  const MAX_ROOTS = 64;
  const MAX_SAP = 180;

  // Organically flared limb segment via LatheGeometry (y ∈ [0, 1])
  const limbProfile: THREE.Vector2[] = [
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.02, 0.12),
    new THREE.Vector2(0.88, 0.45),
    new THREE.Vector2(0.75, 0.84),
    new THREE.Vector2(0.78, 0.96),
    new THREE.Vector2(0.66, 1.0),
  ];
  const branchGeo = new THREE.LatheGeometry(limbProfile, 12);
  const branchMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.48,
    metalness: 0.38,
  });
  const branches = new THREE.InstancedMesh(branchGeo, branchMat, MAX_BRANCHES);
  branches.frustumCulled = false;
  branches.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_BRANCHES * 3),
    3
  );
  branches.userData.wireOpacity = 0.85;
  group.add(branches);

  // Vascular node collars at every branch bifurcation
  const collarGeo = new THREE.TorusGeometry(1.02, 0.16, 8, 16);
  collarGeo.rotateX(Math.PI / 2);
  const collarMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.65,
  });
  const collars = new THREE.InstancedMesh(collarGeo, collarMat, MAX_COLLARS);
  collars.frustumCulled = false;
  collars.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_COLLARS * 3),
    3
  );
  collars.userData.wireOpacity = 0.78;
  group.add(collars);

  // Sculpted beveled botanical leaf blade (ExtrudeGeometry)
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.11, 0.12, 0.14, 0.34, 0.0, 0.54);
  leafShape.bezierCurveTo(-0.14, 0.34, -0.11, 0.12, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.006,
    bevelSegments: 1,
    curveSegments: 8,
  });
  leafGeo.translate(0, 0, -0.007);
  leafGeo.rotateX(Math.PI / 2); // Blade points along +Z
  const leafMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.22,
    clearcoat: 0.55,
    side: THREE.DoubleSide,
  });
  const leaves = new THREE.InstancedMesh(leafGeo, leafMat, MAX_LEAVES);
  leaves.frustumCulled = false;
  leaves.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_LEAVES * 3),
    3
  );
  leaves.userData.wireOpacity = 0.74;
  group.add(leaves);

  // Glowing apical meristem blossom buds nestled in terminal whorls
  const budGeo = new THREE.IcosahedronGeometry(0.068, 1);
  const budMat = new THREE.MeshStandardMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.3,
  });
  const buds = new THREE.InstancedMesh(budGeo, budMat, MAX_BUDS);
  buds.frustumCulled = false;
  buds.userData.wireOpacity = 0.92;
  group.add(buds);

  // Mirroring subterranean fractal root buttress network
  const roots = new THREE.InstancedMesh(branchGeo, branchMat, MAX_ROOTS);
  roots.frustumCulled = false;
  roots.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_ROOTS * 3),
    3
  );
  roots.userData.wireOpacity = 0.72;
  group.add(roots);

  // Bioluminescent sap / auxin flow pulses ascending the vascular tree
  const sapGeo = new THREE.SphereGeometry(0.042, 8, 8);
  const sapMat = new THREE.MeshBasicMaterial({ color: initialPalette.core });
  const sapPulses = new THREE.InstancedMesh(sapGeo, sapMat, MAX_SAP);
  sapPulses.frustumCulled = false;
  sapPulses.userData.wireOpacity = 0.95;
  group.add(sapPulses);

  // Tiered architectural astrolabe root-collar pedestal
  const baseGeo = new THREE.TorusGeometry(1.75, 0.022, 10, 84);
  baseGeo.rotateX(Math.PI / 2);
  const baseMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.8,
    transparent: true,
    opacity: 0.48,
  });
  const baseRing = new THREE.Mesh(baseGeo, baseMat);
  baseRing.position.y = -2.35;
  baseRing.userData.wireOpacity = 0.58;
  group.add(baseRing);

  const innerBaseGeo = new THREE.TorusGeometry(0.95, 0.015, 8, 64);
  innerBaseGeo.rotateX(Math.PI / 2);
  const innerBaseRing = new THREE.Mesh(innerBaseGeo, baseMat);
  innerBaseRing.position.y = -2.35;
  innerBaseRing.userData.wireOpacity = 0.52;
  group.add(innerBaseRing);

  const _dir = new THREE.Vector3();
  const _start = new THREE.Vector3();
  const _end = new THREE.Vector3();
  const _orthoA = new THREE.Vector3();
  const _orthoB = new THREE.Vector3();
  const _childDir = new THREE.Vector3();
  const _leafDir = new THREE.Vector3();
  const _qSpin = new THREE.Quaternion();
  const _qTilt = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);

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
    const sway = Math.sin(t * 0.9) * 0.03;

    const stack: Node[] = [
      {
        x: 0,
        y: -2.35,
        z: 0,
        dx: 0,
        dy: 1,
        dz: 0,
        len: 1.85,
        rad: 0.155,
        depth: 0,
      },
    ];

    let bCount = 0;
    let cCount = 0;
    let lCount = 0;
    let budCount = 0;
    let sapCount = 0;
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

      // Ascending bioluminescent sap droplet along trunk & main branches
      if (node.depth <= 3 && sapCount < MAX_SAP && easeLife > 0.35) {
        const sapU = (t * 0.55 + node.depth * 0.27 + bCount * 0.13) % 1;
        _dummy.position.copy(_start).lerp(_end, sapU);
        _dummy.quaternion.identity();
        const sScale = Math.max(0.35, 1.15 - node.depth * 0.22);
        _dummy.scale.setScalar(sScale);
        _dummy.updateMatrix();
        sapPulses.setMatrixAt(sapCount++, _dummy.matrix);
      }

      if (Math.abs(_dir.y) < 0.92) {
        _orthoA.set(0, 1, 0).cross(_dir).normalize();
      } else {
        _orthoA.set(1, 0, 0).cross(_dir).normalize();
      }
      _orthoB.copy(_dir).cross(_orthoA).normalize();

      // Add botanical 3-leaf phyllotaxis whorl on outer living twigs
      if (node.depth >= Math.max(1, gens - 2) && stageLife > 0.22) {
        const leafProgress = THREE.MathUtils.clamp((stageLife - 0.15) / 0.85, 0.05, 1);
        const whorlCount = node.depth >= gens - 1 ? 3 : 2;
        for (let lf = 0; lf < whorlCount && lCount < MAX_LEAVES; lf++) {
          const az = node.depth * 2.39996 + (lf / whorlCount) * Math.PI * 2 + bCount * 0.7;
          _qSpin.setFromAxisAngle(_dir, az);
          _qTilt.setFromAxisAngle(_orthoA, THREE.MathUtils.lerp(0.35, 1.05, leafProgress));
          _leafDir.copy(_dir).applyQuaternion(_qTilt).applyQuaternion(_qSpin).normalize();
          _dummy.position.copy(_end).addScaledVector(_dir, -effLen * 0.18 * (lf % 2));
          _dummy.quaternion.setFromUnitVectors(_zAxis, _leafDir);
          const lScale = (0.55 + leafProgress * 0.65) * (node.depth >= gens - 1 ? 0.92 : 1.08);
          _dummy.scale.setScalar(lScale);
          _dummy.updateMatrix();
          leaves.setMatrixAt(lCount, _dummy.matrix);
          sampleGradient(Math.max(0, 0.12 + (1 - colorT) * 0.45 - lf * 0.08), palette, _colOut);
          leaves.setColorAt(lCount, _colOut);
          lCount++;
        }
      }

      if (node.depth >= gens - 1 || stageLife < 0.28) {
        if (budCount < MAX_BUDS && node.depth >= Math.max(1, gens - 2)) {
          _dummy.position.copy(_end);
          _dummy.quaternion.identity();
          _dummy.scale.setScalar(0.55 + easeLife * 0.72);
          _dummy.updateMatrix();
          buds.setMatrixAt(budCount++, _dummy.matrix);
        }
        continue;
      }

      // Fork collar ring at branching node
      if (cCount < MAX_COLLARS && stageLife > 0.35) {
        _dummy.position.copy(_end);
        _dummy.quaternion.setFromUnitVectors(_up, _dir);
        _dummy.scale.set(effRad * 0.72, effRad * 0.72, effRad * 0.72);
        _dummy.updateMatrix();
        collars.setMatrixAt(cCount, _dummy.matrix);
        sampleGradient(Math.max(0, 0.9 - colorT * 0.8), palette, _colOut);
        collars.setColorAt(cCount, _colOut);
        cCount++;
      }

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

    // Mirroring fractal root buttress system radiating below base collar
    let rCount = 0;
    const rootEase = Math.min(1, growth * 1.45);
    const primaryRoots = 5;
    for (let r = 0; r < primaryRoots && rCount < MAX_ROOTS; r++) {
      const rAz = (r / primaryRoots) * Math.PI * 2 + 0.4;
      const tilt = 1.18;
      _dir.set(Math.cos(rAz) * Math.sin(tilt), -Math.cos(tilt), Math.sin(rAz) * Math.sin(tilt)).normalize();
      const rLen = 0.88 * rootEase;
      const rRad = 0.11 * (0.5 + 0.5 * rootEase);
      _dummy.position.set(0, -2.32, 0);
      _dummy.quaternion.setFromUnitVectors(_up, _dir);
      _dummy.scale.set(rRad, Math.max(0.01, rLen), rRad);
      _dummy.updateMatrix();
      roots.setMatrixAt(rCount, _dummy.matrix);
      sampleGradient(0.95, palette, _colOut);
      roots.setColorAt(rCount++, _colOut);

      _end.set(0, -2.32, 0).addScaledVector(_dir, rLen);
      for (let sr = 0; sr < 2 && rCount < MAX_ROOTS; sr++) {
        const subAz = rAz + (sr === 0 ? -0.45 : 0.45);
        _childDir.set(
          Math.cos(subAz) * 0.92,
          -0.38,
          Math.sin(subAz) * 0.92
        ).normalize();
        _dummy.position.copy(_end);
        _dummy.quaternion.setFromUnitVectors(_up, _childDir);
        _dummy.scale.set(rRad * 0.58, Math.max(0.01, rLen * 0.65), rRad * 0.58);
        _dummy.updateMatrix();
        roots.setMatrixAt(rCount, _dummy.matrix);
        sampleGradient(0.82, palette, _colOut);
        roots.setColorAt(rCount++, _colOut);
      }
    }

    branches.count = bCount;
    branches.instanceMatrix.needsUpdate = true;
    if (branches.instanceColor) branches.instanceColor.needsUpdate = true;
    branches.computeBoundingSphere();

    collars.count = cCount;
    collars.instanceMatrix.needsUpdate = true;
    if (collars.instanceColor) collars.instanceColor.needsUpdate = true;
    collars.computeBoundingSphere();

    leaves.count = lCount;
    leaves.instanceMatrix.needsUpdate = true;
    if (leaves.instanceColor) leaves.instanceColor.needsUpdate = true;
    leaves.computeBoundingSphere();

    buds.count = budCount;
    buds.instanceMatrix.needsUpdate = true;
    buds.computeBoundingSphere();

    roots.count = rCount;
    roots.instanceMatrix.needsUpdate = true;
    if (roots.instanceColor) roots.instanceColor.needsUpdate = true;
    roots.computeBoundingSphere();

    sapPulses.count = sapCount;
    sapPulses.instanceMatrix.needsUpdate = true;
    sapPulses.computeBoundingSphere();

    budMat.color.set(palette.core);
    budMat.emissive.set(palette.core);
    sapMat.color.set(palette.core);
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
 * Realistic B-DNA architecture: Major & Minor grooves (138° offset),
 * phosphate-oxygen hubs, beveled deoxyribose pentose rings, 5'→3' chevrons,
 * fused purine (6+5) & pyrimidine (6) bases with A=T (2) / G≡C (3) H-bonds.
 * ============================================================================ */
function buildHelix(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();
  const MAX_RUNGS = 56;
  const HEIGHT = 6.2;
  const GROOVE_ANGLE = 2.41; // ~138° B-DNA Major/Minor groove asymmetry

  // Antiparallel phosphodiester ribbon backbones
  const strandMatA = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    roughness: 0.2,
    metalness: 0.82,
    clearcoat: 0.9,
  });
  const strandMatB = new THREE.MeshPhysicalMaterial({
    color: initialPalette.mid,
    roughness: 0.22,
    metalness: 0.76,
    clearcoat: 0.85,
  });
  const strandMeshA = new THREE.Mesh(new THREE.BufferGeometry(), strandMatA);
  const strandMeshB = new THREE.Mesh(new THREE.BufferGeometry(), strandMatB);
  strandMeshA.userData.wireOpacity = 0.88;
  strandMeshB.userData.wireOpacity = 0.84;
  group.add(strandMeshA, strandMeshB);

  // Sculpted tetrahedral phosphate hubs (PO4-) along both backbones
  const phosphateGeo = new THREE.IcosahedronGeometry(0.105, 1);
  const phosphateMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.core,
    emissive: new THREE.Color(initialPalette.mid),
    emissiveIntensity: 0.25,
    roughness: 0.18,
    metalness: 0.85,
    clearcoat: 0.9,
  });
  const phosphates = new THREE.InstancedMesh(phosphateGeo, phosphateMat, MAX_RUNGS * 2);
  phosphates.frustumCulled = false;
  phosphates.userData.wireOpacity = 0.92;
  group.add(phosphates);

  // Non-bridging oxygen satellites bonded radially to each phosphate hub
  const oxyGeo = new THREE.SphereGeometry(0.044, 8, 8);
  const oxyMat = new THREE.MeshStandardMaterial({
    color: initialPalette.outer,
    emissive: new THREE.Color(initialPalette.core),
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.65,
  });
  const oxygens = new THREE.InstancedMesh(oxyGeo, oxyMat, MAX_RUNGS * 4);
  oxygens.frustumCulled = false;
  oxygens.userData.wireOpacity = 0.78;
  group.add(oxygens);

  // Deoxyribose 5-membered pentose sugar ring (ExtrudeGeometry with hollow core)
  const pentShape = new THREE.Shape();
  const pRad = 0.125;
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
    const x = Math.cos(a) * pRad;
    const y = Math.sin(a) * pRad;
    if (k === 0) pentShape.moveTo(x, y);
    else pentShape.lineTo(x, y);
  }
  pentShape.closePath();
  const pentHole = new THREE.Path();
  pentHole.absarc(0, 0, 0.048, 0, Math.PI * 2, true);
  pentShape.holes.push(pentHole);
  const sugarGeo = new THREE.ExtrudeGeometry(pentShape, {
    depth: 0.042,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  sugarGeo.translate(0, 0, -0.021);
  const sugarMat = new THREE.MeshPhysicalMaterial({
    color: initialPalette.mid,
    roughness: 0.26,
    metalness: 0.68,
    clearcoat: 0.75,
  });
  const sugars = new THREE.InstancedMesh(sugarGeo, sugarMat, MAX_RUNGS * 2);
  sugars.frustumCulled = false;
  sugars.userData.wireOpacity = 0.85;
  group.add(sugars);

  // 5' -> 3' Antiparallel polarity collar chevrons on strands
  const chevronGeo = new THREE.ConeGeometry(0.088, 0.16, 10);
  const chevronMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.22,
    metalness: 0.8,
  });
  const chevrons = new THREE.InstancedMesh(chevronGeo, chevronMat, MAX_RUNGS * 2);
  chevrons.frustumCulled = false;
  chevrons.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 2 * 3),
    3
  );
  chevrons.userData.wireOpacity = 0.88;
  group.add(chevrons);

  // Purine (A, G): fused double-ring (hexagon + pentagon) extruded slab along +X ∈ [0, 1]
  const purineShape = new THREE.Shape();
  purineShape.moveTo(0.0, 0.0);
  purineShape.lineTo(0.18, 0.16);
  purineShape.lineTo(0.46, 0.16);
  purineShape.lineTo(0.62, 0.09);
  purineShape.lineTo(0.88, 0.14);
  purineShape.lineTo(1.0, 0.0);
  purineShape.lineTo(0.88, -0.14);
  purineShape.lineTo(0.62, -0.09);
  purineShape.lineTo(0.46, -0.16);
  purineShape.lineTo(0.18, -0.16);
  purineShape.closePath();
  const purineGeo = new THREE.ExtrudeGeometry(purineShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  purineGeo.translate(0, 0, -0.018);

  // Pyrimidine (T, C): single hexagonal ring slab along +X ∈ [0, 1]
  const pyrShape = new THREE.Shape();
  pyrShape.moveTo(0.0, 0.0);
  pyrShape.lineTo(0.24, 0.155);
  pyrShape.lineTo(0.76, 0.155);
  pyrShape.lineTo(1.0, 0.0);
  pyrShape.lineTo(0.76, -0.155);
  pyrShape.lineTo(0.24, -0.155);
  pyrShape.closePath();
  const pyrGeo = new THREE.ExtrudeGeometry(pyrShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  pyrGeo.translate(0, 0, -0.018);

  const baseMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.28,
    metalness: 0.52,
    clearcoat: 0.72,
  });
  const purines = new THREE.InstancedMesh(purineGeo, baseMat, MAX_RUNGS);
  const pyrimidines = new THREE.InstancedMesh(pyrGeo, baseMat, MAX_RUNGS);
  purines.frustumCulled = false;
  pyrimidines.frustumCulled = false;
  purines.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 3),
    3
  );
  pyrimidines.instanceColor = new THREE.InstancedBufferAttribute(
    new Float32Array(MAX_RUNGS * 3),
    3
  );
  purines.userData.wireOpacity = 0.86;
  pyrimidines.userData.wireOpacity = 0.86;
  group.add(purines, pyrimidines);

  // Glycosidic C1'-N bond stems joining each pentose ring to its nitrogenous base
  const bondGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.0, 8);
  bondGeo.rotateZ(Math.PI / 2);
  const bondMat = new THREE.MeshStandardMaterial({
    color: initialPalette.wire,
    roughness: 0.35,
    metalness: 0.7,
  });
  const glycosidicBonds = new THREE.InstancedMesh(bondGeo, bondMat, MAX_RUNGS * 2);
  glycosidicBonds.frustumCulled = false;
  glycosidicBonds.userData.wireOpacity = 0.75;
  group.add(glycosidicBonds);

  // Hydrogen bond bridges: 2 for A=T, 3 for G≡C (up to 3 * 2 dashes per rung)
  const hBondGeo = new THREE.CapsuleGeometry(0.016, 0.055, 4, 8);
  hBondGeo.rotateZ(Math.PI / 2);
  const hBondMat = new THREE.MeshBasicMaterial({
    color: initialPalette.core,
  });
  const hBonds = new THREE.InstancedMesh(hBondGeo, hBondMat, MAX_RUNGS * 6);
  hBonds.frustumCulled = false;
  hBonds.userData.wireOpacity = 0.95;
  group.add(hBonds);

  // Central helical axis spindle & major-groove electrostatic spiral guide
  const axisGeo = new THREE.CylinderGeometry(0.014, 0.014, HEIGHT + 0.7, 8);
  const axisMat = new THREE.MeshBasicMaterial({
    color: initialPalette.wire,
    transparent: true,
    opacity: 0.28,
  });
  const axisMesh = new THREE.Mesh(axisGeo, axisMat);
  axisMesh.userData.wireOpacity = 0.55;
  group.add(axisMesh);

  const capRingGeo = new THREE.TorusGeometry(1, 0.016, 8, 72);
  capRingGeo.rotateX(Math.PI / 2);
  const topCapRing = new THREE.Mesh(capRingGeo, axisMat);
  const botCapRing = new THREE.Mesh(capRingGeo, axisMat);
  topCapRing.position.y = HEIGHT * 0.5 + 0.15;
  botCapRing.position.y = -HEIGHT * 0.5 - 0.15;
  group.add(topCapRing, botCapRing);

  const grooveGuideMat = new THREE.LineBasicMaterial({
    color: initialPalette.outer,
    transparent: true,
    opacity: 0.3,
  });
  const grooveGuide = new THREE.Line(new THREE.BufferGeometry(), grooveGuideMat);
  grooveGuide.userData.wireOpacity = 0.52;
  group.add(grooveGuide);

  const _pA = new THREE.Vector3();
  const _pB = new THREE.Vector3();
  const _tanA = new THREE.Vector3();
  const _tanB = new THREE.Vector3();
  const _radA = new THREE.Vector3();
  const _radB = new THREE.Vector3();
  const _chord = new THREE.Vector3();
  const _perp = new THREE.Vector3();
  const _xAxis = new THREE.Vector3(1, 0, 0);
  const _qTwist = new THREE.Quaternion();

  // Deterministic biological base-pair pattern (0: A=T, 1: G≡C, 2: T=A, 3: C≡G)
  const SEQ_PATTERN = [0, 1, 2, 1, 3, 0, 3, 2, 1, 0, 2, 3, 1, 3, 0, 2];

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    const turns = values.turns ?? 2.6;
    const radius = values.radius ?? 1.55;
    const rungCount = Math.max(10, Math.min(MAX_RUNGS, Math.round(values.rungs ?? 30)));
    const maxAngle = turns * Math.PI * 2;
    const dyDu = HEIGHT;
    const dThetaDu = maxAngle;

    const ptsA: THREE.Vector3[] = [];
    const ptsB: THREE.Vector3[] = [];
    const groovePts: THREE.Vector3[] = [];
    const curveSamples = 180;
    for (let i = 0; i <= curveSamples; i++) {
      const u = i / curveSamples;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      ptsA.push(new THREE.Vector3(Math.cos(theta) * radius, y, Math.sin(theta) * radius));
      ptsB.push(
        new THREE.Vector3(
          Math.cos(theta + GROOVE_ANGLE) * radius,
          y,
          Math.sin(theta + GROOVE_ANGLE) * radius
        )
      );
      const majorTheta = theta + GROOVE_ANGLE + (Math.PI * 2 - GROOVE_ANGLE) * 0.5;
      groovePts.push(
        new THREE.Vector3(
          Math.cos(majorTheta) * (radius * 0.86),
          y,
          Math.sin(majorTheta) * (radius * 0.86)
        )
      );
    }

    const curveA = new THREE.CatmullRomCurve3(ptsA);
    const curveB = new THREE.CatmullRomCurve3(ptsB);
    strandMeshA.geometry.dispose();
    strandMeshB.geometry.dispose();
    strandMeshA.geometry = new THREE.TubeGeometry(curveA, 220, 0.052, 14, false);
    strandMeshB.geometry = new THREE.TubeGeometry(curveB, 220, 0.052, 14, false);

    grooveGuide.geometry.dispose();
    grooveGuide.geometry = new THREE.BufferGeometry().setFromPoints(groovePts);

    topCapRing.scale.setScalar(radius * 1.06);
    botCapRing.scale.setScalar(radius * 1.06);

    phosphates.count = rungCount * 2;
    oxygens.count = rungCount * 4;
    sugars.count = rungCount * 2;
    chevrons.count = rungCount * 2;
    purines.count = rungCount;
    pyrimidines.count = rungCount;
    glycosidicBonds.count = rungCount * 2;

    let hCount = 0;

    for (let i = 0; i < rungCount; i++) {
      const u = (i + 0.5) / rungCount;
      const theta = u * maxAngle;
      const y = (u - 0.5) * HEIGHT;
      _pA.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);
      _pB.set(
        Math.cos(theta + GROOVE_ANGLE) * radius,
        y,
        Math.sin(theta + GROOVE_ANGLE) * radius
      );

      _radA.set(Math.cos(theta), 0, Math.sin(theta)).normalize();
      _radB.set(Math.cos(theta + GROOVE_ANGLE), 0, Math.sin(theta + GROOVE_ANGLE)).normalize();

      // Exact helix tangents along Strand A (+5'->3') and Strand B (-3'<-5')
      _tanA
        .set(-Math.sin(theta) * radius * dThetaDu, dyDu, Math.cos(theta) * radius * dThetaDu)
        .normalize();
      _tanB
        .set(
          -Math.sin(theta + GROOVE_ANGLE) * radius * dThetaDu,
          dyDu,
          Math.cos(theta + GROOVE_ANGLE) * radius * dThetaDu
        )
        .normalize();

      // 1) Phosphate hubs (PO4-) + 2 non-bridging oxygen satellites per nucleotide
      _dummy.position.copy(_pA);
      _dummy.quaternion.setFromUnitVectors(_up, _tanA);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      phosphates.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(_pB);
      _dummy.quaternion.setFromUnitVectors(_up, _tanB);
      _dummy.updateMatrix();
      phosphates.setMatrixAt(i * 2 + 1, _dummy.matrix);

      // Two tetrahedral oxygen atoms projecting outward from each phosphate
      for (let side = 0; side < 2; side++) {
        const pHub = side === 0 ? _pA : _pB;
        const radDir = side === 0 ? _radA : _radB;
        const tanDir = side === 0 ? _tanA : _tanB;
        for (let ox = 0; ox < 2; ox++) {
          const sign = ox === 0 ? 1 : -1;
          _vecA
            .copy(radDir)
            .multiplyScalar(0.115)
            .addScaledVector(tanDir, sign * 0.075);
          _dummy.position.copy(pHub).add(_vecA);
          _dummy.quaternion.identity();
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          oxygens.setMatrixAt(i * 4 + side * 2 + ox, _dummy.matrix);
        }
      }

      // 2) Deoxyribose pentose rings stepped slightly inward & along backbone toward base C1'
      _chord.copy(_pB).sub(_pA);
      const chordLen = _chord.length();
      const chordDir = _chord.clone().normalize();
      _perp.crossVectors(chordDir, _up).normalize();

      const sugarPosA = _pA
        .clone()
        .addScaledVector(chordDir, 0.24)
        .addScaledVector(_tanA, 0.09);
      const sugarPosB = _pB
        .clone()
        .addScaledVector(chordDir, -0.24)
        .addScaledVector(_tanB, -0.09);

      _dummy.position.copy(sugarPosA);
      _dummy.quaternion.setFromUnitVectors(_up, chordDir);
      _dummy.rotateX(0.45);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      sugars.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(sugarPosB);
      _dummy.quaternion.setFromUnitVectors(_up, chordDir);
      _dummy.rotateX(-0.45);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      sugars.setMatrixAt(i * 2 + 1, _dummy.matrix);

      // 3) 5' -> 3' Antiparallel polarity collar chevrons midway between phosphates
      const chevPosA = _pA.clone().addScaledVector(_tanA, -0.24);
      _dummy.position.copy(chevPosA);
      _dummy.quaternion.setFromUnitVectors(_up, _tanA);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      chevrons.setMatrixAt(i * 2, _dummy.matrix);
      chevrons.setColorAt(i * 2, _colA.set(palette.core));

      const chevPosB = _pB.clone().addScaledVector(_tanB, 0.24);
      _vecA.copy(_tanB).negate(); // Antiparallel!
      _dummy.position.copy(chevPosB);
      _dummy.quaternion.setFromUnitVectors(_up, _vecA);
      _dummy.updateMatrix();
      chevrons.setMatrixAt(i * 2 + 1, _dummy.matrix);
      chevrons.setColorAt(i * 2 + 1, _colB.set(palette.mid));

      // 4) Complementary Purine (6+5 rings) & Pyrimidine (6 ring) Base Pairs + H-Bonds
      const seqCode = SEQ_PATTERN[i % SEQ_PATTERN.length];
      const isGC = seqCode === 1 || seqCode === 3; // G≡C has 3 H-bonds, A=T has 2 H-bonds
      const purineOnA = seqCode === 0 || seqCode === 1;

      const innerSpan = Math.max(0.45, chordLen - 0.56);
      const purineLen = innerSpan * 0.52;
      const pyrLen = innerSpan * 0.34;

      // Glycosidic C1'-N bond stems from sugar ring into base plane
      const startA = _pA.clone().addScaledVector(chordDir, 0.14);
      const startB = _pB.clone().addScaledVector(chordDir, -0.14);
      const baseOriginA = _pA.clone().addScaledVector(chordDir, 0.3);
      const baseOriginB = _pB.clone().addScaledVector(chordDir, -0.3);

      _dummy.position.copy(startA).lerp(baseOriginA, 0.5);
      _dummy.quaternion.setFromUnitVectors(_xAxis, chordDir);
      _dummy.scale.set(0.22, 1, 1);
      _dummy.updateMatrix();
      glycosidicBonds.setMatrixAt(i * 2, _dummy.matrix);

      _dummy.position.copy(startB).lerp(baseOriginB, 0.5);
      _dummy.scale.set(0.22, 1, 1);
      _dummy.updateMatrix();
      glycosidicBonds.setMatrixAt(i * 2 + 1, _dummy.matrix);

      // Assign distinct harmonious base hues (A, T, G, C) from palette gradient
      const colPurine = sampleGradient(isGC ? 0.12 : 0.34, palette, new THREE.Color());
      const colPyr = sampleGradient(isGC ? 0.88 : 0.66, palette, new THREE.Color());

      const dirFromA = chordDir;
      const dirFromB = _vecB.copy(chordDir).negate();
      const propellerTwist = 0.13; // ~7.5° realistic B-DNA base propeller twist

      if (purineOnA) {
        _dummy.position.copy(baseOriginA);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromA);
        _qTwist.setFromAxisAngle(_xAxis, propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(purineLen, 1, 1);
        _dummy.updateMatrix();
        purines.setMatrixAt(i, _dummy.matrix);

        _dummy.position.copy(baseOriginB);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromB);
        _qTwist.setFromAxisAngle(_xAxis, -propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(pyrLen, 1, 1);
        _dummy.updateMatrix();
        pyrimidines.setMatrixAt(i, _dummy.matrix);
      } else {
        _dummy.position.copy(baseOriginB);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromB);
        _qTwist.setFromAxisAngle(_xAxis, propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(purineLen, 1, 1);
        _dummy.updateMatrix();
        purines.setMatrixAt(i, _dummy.matrix);

        _dummy.position.copy(baseOriginA);
        _dummy.quaternion.setFromUnitVectors(_xAxis, dirFromA);
        _qTwist.setFromAxisAngle(_xAxis, -propellerTwist);
        _dummy.quaternion.multiply(_qTwist);
        _dummy.scale.set(pyrLen, 1, 1);
        _dummy.updateMatrix();
        pyrimidines.setMatrixAt(i, _dummy.matrix);
      }
      purines.setColorAt(i, colPurine);
      pyrimidines.setColorAt(i, colPyr);

      // 5) Hydrogen bond bridges spanning the central gap (2 for A=T, 3 for G≡C)
      const gapCenterFrac = purineOnA ? 0.59 : 0.41;
      const gapCenter = baseOriginA.clone().lerp(baseOriginB, gapCenterFrac);
      const bondCount = isGC ? 3 : 2;
      for (let hb = 0; hb < bondCount; hb++) {
        const latOffset =
          bondCount === 3 ? (hb - 1) * 0.082 : (hb === 0 ? -0.055 : 0.055);
        for (let dash = 0; dash < 2; dash++) {
          const axOffset = dash === 0 ? -0.045 : 0.045;
          _dummy.position
            .copy(gapCenter)
            .addScaledVector(chordDir, axOffset)
            .addScaledVector(_perp, latOffset);
          _dummy.quaternion.setFromUnitVectors(_xAxis, chordDir);
          _dummy.scale.setScalar(1);
          _dummy.updateMatrix();
          hBonds.setMatrixAt(hCount++, _dummy.matrix);
        }
      }
    }

    hBonds.count = hCount;
    phosphates.instanceMatrix.needsUpdate = true;
    oxygens.instanceMatrix.needsUpdate = true;
    sugars.instanceMatrix.needsUpdate = true;
    chevrons.instanceMatrix.needsUpdate = true;
    if (chevrons.instanceColor) chevrons.instanceColor.needsUpdate = true;
    purines.instanceMatrix.needsUpdate = true;
    pyrimidines.instanceMatrix.needsUpdate = true;
    if (purines.instanceColor) purines.instanceColor.needsUpdate = true;
    if (pyrimidines.instanceColor) pyrimidines.instanceColor.needsUpdate = true;
    glycosidicBonds.instanceMatrix.needsUpdate = true;
    hBonds.instanceMatrix.needsUpdate = true;

    phosphates.computeBoundingSphere();
    oxygens.computeBoundingSphere();
    sugars.computeBoundingSphere();
    chevrons.computeBoundingSphere();
    purines.computeBoundingSphere();
    pyrimidines.computeBoundingSphere();
    glycosidicBonds.computeBoundingSphere();
    hBonds.computeBoundingSphere();

    strandMatA.color.set(palette.core);
    strandMatB.color.set(palette.mid);
    phosphateMat.color.set(palette.core);
    phosphateMat.emissive.set(palette.mid);
    oxyMat.color.set(palette.outer);
    oxyMat.emissive.set(palette.core);
    sugarMat.color.set(palette.mid);
    bondMat.color.set(palette.wire);
    hBondMat.color.set(palette.core);
    axisMat.color.set(palette.wire);
    grooveGuideMat.color.set(palette.outer);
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
    case 'galaxy':
      return buildGalaxy(values, palette);
    case 'parker':
      return buildParker(values, palette);
    case 'inflation':
      return buildInflation(values, palette);
    case 'expansion':
      return buildExpansion(values, palette);
    case 'kepler':
      return buildKepler(values, palette);
    case 'pulsation':
      return buildPulsation(values, palette);
    case 'lightcurve':
      return buildLightcurve(values, palette);
    case 'cosmicfractal':
      return buildCosmicFractal(values, palette);
    case 'montecarlo':
      return buildMontecarlo(values, palette);
    case 'gaussian':
      return buildGaussian(values, palette);
    case 'voronoi':
      return buildVoronoi(values, palette);
    case 'accretion':
      return buildAccretion(values, palette);
    case 'galaxyform':
      return buildGalaxyForm(values, palette);
    case 'nbody':
      return buildNBody(values, palette);
    case 'vectorfield':
      return buildVectorField(values, palette);
    case 'geodesics':
      return buildGeodesics(values, palette);
    case 'cmb':
      return buildCmb(values, palette);
    case 'threebody':
      return buildThreeBody(values, palette);
    case 'lagrange':
      return buildLagrange(values, palette);
    case 'resonance':
      return buildResonance(values, palette);
    case 'precession':
      return buildPrecession(values, palette);
    case 'hohmann':
      return buildHohmann(values, palette);
    case 'roche':
      return buildRoche(values, palette);
    case 'kerr':
      return buildKerr(values, palette);
    case 'gravwaves':
      return buildGravWaves(values, palette);
    case 'bhmerger':
      return buildBhMerger(values, palette);
    case 'timedilation':
      return buildTimeDilation(values, palette);
    case 'galaxymerge':
      return buildGalaxyMerge(values, palette);
    case 'darkmatter':
      return buildDarkMatter(values, palette);
    case 'plummer':
      return buildPlummer(values, palette);
    case 'friedmann':
      return buildFriedmann(values, palette);
    case 'spacetime':
      return buildSpacetime(values, palette);
    case 'pulsar':
      return buildPulsar(values, palette);
    case 'supernova':
      return buildSupernova(values, palette);
    case 'planck':
      return buildPlanck(values, palette);
    case 'hrd':
      return buildHrd(values, palette);
    case 'saturnrings':
      return buildSaturnRings(values, palette);
    case 'retrograde':
      return buildRetrograde(values, palette);
    case 'eclipse':
      return buildEclipse(values, palette);
    case 'analemma':
      return buildAnalemma(values, palette);
    case 'alfven':
      return buildAlfven(values, palette);
    case 'kelvinhelmholtz':
      return buildKelvinHelmholtz(values, palette);
    case 'cme':
      return buildCme(values, palette);
    case 'orbitals':
      return buildOrbitals(values, palette);
    case 'doubleslit':
      return buildDoubleSlit(values, palette);
    case 'bloch':
      return buildBloch(values, palette);
    case 'tunneling':
      return buildTunneling(values, palette);
    case 'protein':
      return buildProtein(values, palette);
    case 'mitosis':
      return buildMitosis(values, palette);
    case 'axon':
      return buildAxon(values, palette);
    case 'bravais':
      return buildBravais(values, palette);
    case 'buckyball':
      return buildBuckyball(values, palette);
    case 'quasicrystal':
      return buildQuasicrystal(values, palette);
  }
}
