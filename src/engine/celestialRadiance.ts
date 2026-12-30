import * as THREE from 'three';
import { PALETTE_LIST, PaletteConfig, PatternId } from '../patterns/types';

const CHROMA_PALETTES: PaletteConfig[] = PALETTE_LIST.slice(0, 10);

export type CelestialArchetype =
  | 'stellar'
  | 'relativistic'
  | 'galactic'
  | 'cosmic'
  | 'planetary'
  | 'spectral';

export type PulseMode =
  | 'steady'
  | 'cepheid'
  | 'pulsar'
  | 'accretion'
  | 'merger'
  | 'flare'
  | 'nebula';

export interface CelestialProfile {
  archetype: CelestialArchetype;
  pulseMode: PulseMode;
  coreIntensity: number;
  coronaIntensity: number;
  rayIntensity: number;
  rayScale: number;
  jetWeight: number;
  /** Optional local-space luminous center resolver */
  getLocalCenter?: (values: Record<string, number>, out: THREE.Vector3) => void;
  /** Optional local-space jet/eruption axis resolver (unit vector) */
  getJetAxis?: (
    values: Record<string, number>,
    elapsed: number,
    out: THREE.Vector3
  ) => void;
}

function flammY(r: number, rs: number): number {
  const safeR = Math.max(rs, r);
  const zTop = 2 * Math.sqrt(rs * (4.1 - rs));
  return 2 * Math.sqrt(rs * (safeR - rs)) - zTop + 0.35;
}

const CELESTIAL_PROFILES: Partial<Record<PatternId, CelestialProfile>> = {
  // --- Himmelsmechanik & Bahnen ---
  kepler: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.5,
    coronaIntensity: 3.4,
    rayIntensity: 0.72,
    rayScale: 1.05,
    jetWeight: 0.08,
  },
  threebody: {
    archetype: 'planetary',
    pulseMode: 'steady',
    coreIntensity: 5.2,
    coronaIntensity: 2.8,
    rayIntensity: 0.44,
    rayScale: 0.92,
    jetWeight: 0.05,
  },
  nbody: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 5.8,
    coronaIntensity: 3.1,
    rayIntensity: 0.56,
    rayScale: 1.1,
    jetWeight: 0.06,
  },
  lagrange: {
    archetype: 'planetary',
    pulseMode: 'steady',
    coreIntensity: 6.4,
    coronaIntensity: 2.8,
    rayIntensity: 0.52,
    rayScale: 0.96,
    jetWeight: 0.05,
    getLocalCenter: (_v, out) => out.set(-0.25, 0.34, 0),
  },
  resonance: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.2,
    coronaIntensity: 3.2,
    rayIntensity: 0.68,
    rayScale: 1.04,
    jetWeight: 0.08,
  },
  precession: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.0,
    coronaIntensity: 3.0,
    rayIntensity: 0.66,
    rayScale: 1.0,
    jetWeight: 0.08,
  },
  hohmann: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.4,
    coronaIntensity: 3.2,
    rayIntensity: 0.7,
    rayScale: 1.02,
    jetWeight: 0.06,
  },
  roche: {
    archetype: 'planetary',
    pulseMode: 'steady',
    coreIntensity: 5.4,
    coronaIntensity: 2.9,
    rayIntensity: 0.45,
    rayScale: 0.9,
    jetWeight: 0.12,
  },

  // --- Relativität & Schwarze Löcher ---
  geodesics: {
    archetype: 'relativistic',
    pulseMode: 'accretion',
    coreIntensity: 6.8,
    coronaIntensity: 3.6,
    rayIntensity: 0.74,
    rayScale: 1.0,
    jetWeight: 0.52,
    getLocalCenter: (v, out) => {
      const rs = Math.max(0.32, Math.min(1.45, v.mass ?? 0.85));
      out.set(0, flammY(rs, rs), 0);
    },
  },
  kerr: {
    archetype: 'relativistic',
    pulseMode: 'accretion',
    coreIntensity: 8.6,
    coronaIntensity: 4.5,
    rayIntensity: 0.92,
    rayScale: 1.22,
    jetWeight: 0.94,
  },
  accretion: {
    archetype: 'relativistic',
    pulseMode: 'accretion',
    coreIntensity: 8.4,
    coronaIntensity: 4.4,
    rayIntensity: 0.9,
    rayScale: 1.2,
    jetWeight: 0.92,
  },
  gravwaves: {
    archetype: 'relativistic',
    pulseMode: 'accretion',
    coreIntensity: 6.4,
    coronaIntensity: 3.5,
    rayIntensity: 0.62,
    rayScale: 1.02,
    jetWeight: 0.42,
    getLocalCenter: (_v, out) => out.set(0, 0.18, 0),
  },
  bhmerger: {
    archetype: 'relativistic',
    pulseMode: 'merger',
    coreIntensity: 9.2,
    coronaIntensity: 4.8,
    rayIntensity: 0.96,
    rayScale: 1.26,
    jetWeight: 0.95,
  },
  timedilation: {
    archetype: 'relativistic',
    pulseMode: 'accretion',
    coreIntensity: 6.6,
    coronaIntensity: 3.4,
    rayIntensity: 0.65,
    rayScale: 0.96,
    jetWeight: 0.56,
    getLocalCenter: (v, out) => {
      const depth = Math.max(0.12, v.gravity ?? 0.38);
      out.set(0, (-1.85 / 0.35) * depth * 0.32 - 0.1, 0);
    },
  },

  // --- Galaxien & Strukturen ---
  galaxy: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 7.4,
    coronaIntensity: 4.0,
    rayIntensity: 0.19,
    rayScale: 0.66,
    jetWeight: 0.04,
  },
  galaxyform: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 6.8,
    coronaIntensity: 3.8,
    rayIntensity: 0.64,
    rayScale: 1.15,
    jetWeight: 0.12,
  },
  galaxymerge: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 6.6,
    coronaIntensity: 3.8,
    rayIntensity: 0.62,
    rayScale: 1.15,
    jetWeight: 0.15,
  },
  darkmatter: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 6.4,
    coronaIntensity: 3.6,
    rayIntensity: 0.58,
    rayScale: 1.1,
    jetWeight: 0.1,
  },
  plummer: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 7.6,
    coronaIntensity: 3.9,
    rayIntensity: 0.74,
    rayScale: 1.16,
    jetWeight: 0.08,
  },
  voronoi: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 4.6,
    coronaIntensity: 3.2,
    rayIntensity: 0.42,
    rayScale: 1.05,
    jetWeight: 0.05,
  },
  cosmicfractal: {
    archetype: 'galactic',
    pulseMode: 'nebula',
    coreIntensity: 5.5,
    coronaIntensity: 3.2,
    rayIntensity: 0.52,
    rayScale: 1.08,
    jetWeight: 0.08,
  },

  // --- Kosmologie & Raumzeit ---
  inflation: {
    archetype: 'cosmic',
    pulseMode: 'flare',
    coreIntensity: 8.4,
    coronaIntensity: 4.4,
    rayIntensity: 0.88,
    rayScale: 1.24,
    jetWeight: 0.12,
  },
  expansion: {
    archetype: 'cosmic',
    pulseMode: 'nebula',
    coreIntensity: 6.8,
    coronaIntensity: 3.8,
    rayIntensity: 0.7,
    rayScale: 1.16,
    jetWeight: 0.08,
  },
  friedmann: {
    archetype: 'cosmic',
    pulseMode: 'nebula',
    coreIntensity: 3.8,
    coronaIntensity: 2.2,
    rayIntensity: 0.3,
    rayScale: 0.86,
    jetWeight: 0.04,
  },
  spacetime: {
    archetype: 'cosmic',
    pulseMode: 'steady',
    coreIntensity: 6.5,
    coronaIntensity: 3.4,
    rayIntensity: 0.68,
    rayScale: 1.05,
    jetWeight: 0.48,
  },
  cmb: {
    archetype: 'cosmic',
    pulseMode: 'nebula',
    coreIntensity: 5.8,
    coronaIntensity: 3.4,
    rayIntensity: 0.54,
    rayScale: 1.08,
    jetWeight: 0.06,
  },

  // --- Sterne & Strahlung ---
  pulsar: {
    archetype: 'relativistic',
    pulseMode: 'pulsar',
    coreIntensity: 9.0,
    coronaIntensity: 4.6,
    rayIntensity: 0.98,
    rayScale: 1.28,
    jetWeight: 0.98,
    getJetAxis: (v, elapsed, out) => {
      const tilt = THREE.MathUtils.degToRad(v.tilt ?? 32);
      const spin = elapsed * (v.spin ?? 2.8) * 1.4;
      out
        .set(
          Math.sin(tilt) * Math.cos(spin),
          Math.cos(tilt),
          Math.sin(tilt) * Math.sin(spin)
        )
        .normalize();
    },
  },
  supernova: {
    archetype: 'stellar',
    pulseMode: 'flare',
    coreIntensity: 9.4,
    coronaIntensity: 4.8,
    rayIntensity: 0.96,
    rayScale: 1.3,
    jetWeight: 0.28,
  },
  pulsation: {
    archetype: 'stellar',
    pulseMode: 'cepheid',
    coreIntensity: 8.2,
    coronaIntensity: 3.8,
    rayIntensity: 0.82,
    rayScale: 1.08,
    jetWeight: 0.08,
    getLocalCenter: (_v, out) => out.set(-2.2, 0, 0),
  },
  planck: {
    archetype: 'spectral',
    pulseMode: 'steady',
    coreIntensity: 3.6,
    coronaIntensity: 2.0,
    rayIntensity: 0.26,
    rayScale: 0.82,
    jetWeight: 0.04,
  },
  hrd: {
    archetype: 'spectral',
    pulseMode: 'nebula',
    coreIntensity: 3.8,
    coronaIntensity: 2.2,
    rayIntensity: 0.28,
    rayScale: 0.85,
    jetWeight: 0.04,
  },
  gaussian: {
    archetype: 'spectral',
    pulseMode: 'steady',
    coreIntensity: 3.2,
    coronaIntensity: 1.9,
    rayIntensity: 0.24,
    rayScale: 0.82,
    jetWeight: 0.04,
  },
  montecarlo: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.4,
    coronaIntensity: 3.5,
    rayIntensity: 0.76,
    rayScale: 1.05,
    jetWeight: 0.08,
  },

  // --- Planetensysteme ---
  saturnrings: {
    archetype: 'planetary',
    pulseMode: 'steady',
    coreIntensity: 5.4,
    coronaIntensity: 2.8,
    rayIntensity: 0.42,
    rayScale: 0.92,
    jetWeight: 0.12,
  },
  retrograde: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 7.0,
    coronaIntensity: 3.1,
    rayIntensity: 0.68,
    rayScale: 1.02,
    jetWeight: 0.06,
  },
  eclipse: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 9.2,
    coronaIntensity: 4.0,
    rayIntensity: 0.88,
    rayScale: 1.12,
    jetWeight: 0.22,
    getLocalCenter: (_v, out) => out.set(-2.9, 0, 0),
    getJetAxis: (_v, _e, out) => out.set(1, 0, 0),
  },
  analemma: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 6.8,
    coronaIntensity: 3.0,
    rayIntensity: 0.62,
    rayScale: 0.98,
    jetWeight: 0.06,
  },
  lightcurve: {
    archetype: 'spectral',
    pulseMode: 'steady',
    coreIntensity: 3.4,
    coronaIntensity: 1.9,
    rayIntensity: 0.25,
    rayScale: 0.8,
    jetWeight: 0.04,
    getLocalCenter: (_v, out) => out.set(0, 0.15, 0),
  },

  // --- Plasma & Magnetfelder ---
  parker: {
    archetype: 'stellar',
    pulseMode: 'flare',
    coreIntensity: 8.0,
    coronaIntensity: 3.8,
    rayIntensity: 0.84,
    rayScale: 1.12,
    jetWeight: 0.18,
  },
  vectorfield: {
    archetype: 'stellar',
    pulseMode: 'steady',
    coreIntensity: 6.6,
    coronaIntensity: 3.2,
    rayIntensity: 0.64,
    rayScale: 1.0,
    jetWeight: 0.22,
  },
  alfven: {
    archetype: 'planetary',
    pulseMode: 'flare',
    coreIntensity: 6.2,
    coronaIntensity: 3.4,
    rayIntensity: 0.62,
    rayScale: 1.02,
    jetWeight: 0.45,
  },
  kelvinhelmholtz: {
    archetype: 'spectral',
    pulseMode: 'steady',
    coreIntensity: 3.2,
    coronaIntensity: 2.0,
    rayIntensity: 0.24,
    rayScale: 0.85,
    jetWeight: 0.06,
  },
  cme: {
    archetype: 'stellar',
    pulseMode: 'flare',
    coreIntensity: 8.8,
    coronaIntensity: 4.2,
    rayIntensity: 0.9,
    rayScale: 1.18,
    jetWeight: 0.82,
    getLocalCenter: (_v, out) => out.set(-1.6, 0, 0),
    getJetAxis: (_v, _e, out) => out.set(1, 0, 0),
  },
};

export function isCelestialPattern(id: PatternId): boolean {
  return id in CELESTIAL_PROFILES;
}

const RAY_CONE_VERT = /* glsl */ `
  attribute float aAxial;
  attribute float aPhase;
  attribute float aIsJet;

  uniform float uRayScale;
  uniform float uJetWeight;

  varying float vAxial;
  varying float vPhase;
  varying float vIsJet;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vAxial = aAxial;
    vPhase = aPhase;
    vIsJet = aIsJet;

    float jetReach = mix(1.0, mix(0.82, 1.38, uJetWeight), aIsJet);
    vec3 scaledPos = position * uRayScale * jetReach;

    vec4 worldPos = modelMatrix * vec4(scaledPos, 1.0);
    vNormalW = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const RAY_CONE_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uJetWeight;
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uOuter;
  uniform vec3 uShiftAccent;
  uniform float uShiftMix;

  varying float vAxial;
  varying float vPhase;
  varying float vIsJet;
  varying vec3 vNormalW;
  varying vec3 vViewDir;

  void main() {
    vec3 n = normalize(vNormalW);
    vec3 v = normalize(vViewDir);

    // Smooth volumetric edge falloff so cone silhouettes dissolve into mist
    float ndv = abs(dot(n, v));
    float fresnel = pow(ndv, 1.9);

    // Fade softly near origin apex and taper gently into deep space
    float axialFade = smoothstep(0.0, 0.16, vAxial) * pow(max(0.0, 1.0 - vAxial), 1.95);

    // Outward-streaming cosmic dust & plasma striations
    float streamA = 0.62 + 0.38 * sin(vAxial * 11.5 - uTime * (1.25 + vPhase * 0.85) + vPhase * 6.28318);
    float streamB = 0.72 + 0.28 * cos(vAxial * 19.0 - uTime * 1.9 + vPhase * 12.566);
    float stream = streamA * streamB;

    // Emphasize bipolar/eruption jets on active relativistic & flare models
    float jetBoost = mix(
      mix(1.0, 0.52, uJetWeight * 0.6),
      mix(0.65, 1.95, uJetWeight),
      vIsJet
    );

    vec3 col = mix(uCore, uMid, smoothstep(0.04, 0.48, vAxial));
    col = mix(col, uOuter, smoothstep(0.45, 0.96, vAxial));
    vec3 shiftedCol = mix(uCore, uShiftAccent, smoothstep(0.04, 0.52, vAxial));
    shiftedCol = mix(shiftedCol, uMid, smoothstep(0.55, 0.96, vAxial));
    col = mix(col, shiftedCol, uShiftMix);

    float alpha = clamp(fresnel * axialFade * stream * jetBoost * uIntensity * 0.24, 0.0, 0.85);
    if (alpha <= 0.001) discard;

    gl_FragColor = vec4(col * 1.25, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const CREPUSCULAR_VERT = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const CREPUSCULAR_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uJetWeight;
  uniform vec2 uJetScreenDir;
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uOuter;
  uniform vec3 uShiftAccent;
  uniform float uShiftMix;

  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r >= 1.0) discard;

    float ang = atan(p.y, p.x);

    // Interfering multi-octave rotating god-ray shafts
    float ray1 = pow(0.5 + 0.5 * cos(ang * 7.0 + uTime * 0.14), 3.0);
    float ray2 = pow(0.5 + 0.5 * cos(ang * 13.0 - uTime * 0.22 + 1.25), 4.2);
    float ray3 = pow(0.5 + 0.5 * cos(ang * 23.0 + uTime * 0.34 - r * 2.4), 5.5);
    float shafts = ray1 * 0.48 + ray2 * 0.34 + ray3 * 0.26;

    // Outward drifting cosmic scattering ripples
    float dustWave = 0.8 + 0.2 * sin(r * 13.0 - uTime * 1.45 + ang * 3.0);

    // Projected bipolar / directional jet flare in billboard plane
    vec2 dirNorm = normalize(p + vec2(1e-5, 0.0));
    float jetAlign = abs(dot(dirNorm, normalize(uJetScreenDir + vec2(1e-5, 0.0))));
    float jetBeam = pow(jetAlign, mix(5.0, 14.0, uJetWeight)) * uJetWeight * 0.92;

    // Exponential atmospheric scattering + clean circular outer falloff
    float coreGlow = exp(-r * 7.6) * 0.55;
    float scatterTail = exp(-r * 2.55) / (0.16 + r * 1.38);
    float edgeMask = smoothstep(1.0, 0.22, r);
    float innerSoft = smoothstep(0.0, 0.06, r);

    float lum = (coreGlow + scatterTail * innerSoft * (0.22 + 0.85 * shafts * dustWave + jetBeam)) * edgeMask;
    float alpha = clamp(lum * uIntensity * 0.44, 0.0, 0.9);
    if (alpha <= 0.001) discard;

    vec3 col = mix(uCore, uMid, smoothstep(0.05, 0.42, r));
    col = mix(col, uOuter, smoothstep(0.38, 0.92, r));
    vec3 shiftedCol = mix(uCore, uShiftAccent, smoothstep(0.06, 0.48, r));
    shiftedCol = mix(shiftedCol, uMid, smoothstep(0.46, 0.92, r));
    col = mix(col, shiftedCol, uShiftMix);

    gl_FragColor = vec4(col * 1.35, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function buildVolumetricRayConesGeometry(): THREE.BufferGeometry {
  const directions: Array<{ dir: THREE.Vector3; len: number; halfAngle: number; isJet: number }> = [
    // Bipolar axial jet cones (+Y / -Y in rig local space)
    { dir: new THREE.Vector3(0, 1, 0), len: 6.2, halfAngle: 0.21, isJet: 1 },
    { dir: new THREE.Vector3(0, -1, 0), len: 6.2, halfAngle: 0.21, isJet: 1 },
  ];

  // 14 golden-sphere isotropic volumetric god-ray cones
  const ISO_COUNT = 14;
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < ISO_COUNT; i++) {
    const y = 1 - ((i + 0.5) / ISO_COUNT) * 2;
    const rad = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const dir = new THREE.Vector3(Math.cos(theta) * rad, y, Math.sin(theta) * rad).normalize();
    const len = 3.8 + ((i * 0.6180339887) % 1) * 1.9;
    const halfAngle = 0.24 + ((i * 0.3819660112) % 1) * 0.14;
    directions.push({ dir, len, halfAngle, isJet: 0 });
  }

  const RAD_SEGS = 14;
  const AXIAL_SEGS = 6;

  const positions: number[] = [];
  const normals: number[] = [];
  const axials: number[] = [];
  const phases: number[] = [];
  const isJets: number[] = [];
  const indices: number[] = [];

  const up = new THREE.Vector3(0, 1, 0);
  const alt = new THREE.Vector3(1, 0, 0);
  const tangent = new THREE.Vector3();
  const bitangent = new THREE.Vector3();
  const worldPt = new THREE.Vector3();
  const norm = new THREE.Vector3();

  let vertOffset = 0;

  directions.forEach((ray, rayIdx) => {
    const ref = Math.abs(ray.dir.dot(up)) > 0.92 ? alt : up;
    tangent.crossVectors(ray.dir, ref).normalize();
    bitangent.crossVectors(ray.dir, tangent).normalize();

    const phase = (rayIdx * 0.61803398875) % 1;
    const r0 = 0.05;
    const r1 = ray.len * Math.tan(ray.halfAngle);

    for (let ai = 0; ai <= AXIAL_SEGS; ai++) {
      const t = ai / AXIAL_SEGS;
      const dist = 0.08 + t * ray.len;
      const radius = THREE.MathUtils.lerp(r0, r1, t);

      for (let ri = 0; ri <= RAD_SEGS; ri++) {
        const phi = (ri / RAD_SEGS) * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);

        worldPt
          .copy(ray.dir)
          .multiplyScalar(dist)
          .addScaledVector(tangent, cosP * radius)
          .addScaledVector(bitangent, sinP * radius);

        norm
          .copy(tangent)
          .multiplyScalar(cosP)
          .addScaledVector(bitangent, sinP)
          .addScaledVector(ray.dir, -Math.tan(ray.halfAngle) * 0.65)
          .normalize();

        positions.push(worldPt.x, worldPt.y, worldPt.z);
        normals.push(norm.x, norm.y, norm.z);
        axials.push(t);
        phases.push(phase);
        isJets.push(ray.isJet);
      }
    }

    const rowStride = RAD_SEGS + 1;
    for (let ai = 0; ai < AXIAL_SEGS; ai++) {
      for (let ri = 0; ri < RAD_SEGS; ri++) {
        const a = vertOffset + ai * rowStride + ri;
        const b = a + rowStride;
        const c = a + 1;
        const d = b + 1;
        indices.push(a, b, c, c, b, d);
      }
    }

    vertOffset += (AXIAL_SEGS + 1) * (RAD_SEGS + 1);
  });

  const geo = new THREE.BufferGeometry();
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('aAxial', new THREE.Float32BufferAttribute(axials, 1));
  geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
  geo.setAttribute('aIsJet', new THREE.Float32BufferAttribute(isJets, 1));
  geo.computeBoundingSphere();
  return geo;
}

export interface CelestialRadianceRig {
  /** Dynamic primary & secondary point lights added permanently to the scene */
  coreLight: THREE.PointLight;
  coronaLight: THREE.PointLight;
  /** Group holding the 3D volumetric ray cones + crepuscular scatter plane */
  godRayGroup: THREE.Group;
  setEnabled: (enabled: boolean) => void;
  isEnabled: () => boolean;
  setColorShiftEnabled: (enabled: boolean) => void;
  isColorShiftEnabled: () => boolean;
  updatePalette: (palette: PaletteConfig) => void;
  update: (
    patternId: PatternId,
    values: Record<string, number>,
    palette: PaletteConfig,
    patternGroup: THREE.Group | null,
    camera: THREE.Camera,
    elapsed: number,
    delta: number,
    playing: boolean,
    /** Durchflug: Strahlen nahe am Stern dämpfen, sonst wird das Bild weiß */
    flying?: boolean
  ) => void;
  dispose: () => void;
}

export function createCelestialRadianceRig(
  initialPalette: PaletteConfig
): CelestialRadianceRig {
  let enabled = true;
  let colorShiftEnabled = true;
  let currentGain = 0;
  let currentJetWeight = 0;
  let currentRayScale = 1;
  let currentShiftMix = 1;
  let smoothedCamDist = -1;
  let lastProfile: CelestialProfile | null = null;

  // Permanent scene point lights (zero shader recompilation on model switch)
  const coreLight = new THREE.PointLight(initialPalette.core, 0, 26, 1.25);
  const coronaLight = new THREE.PointLight(initialPalette.mid, 0, 36, 1.0);

  const godRayGroup = new THREE.Group();
  godRayGroup.visible = false;

  const conesGeo = buildVolumetricRayConesGeometry();
  const conesMat = new THREE.ShaderMaterial({
    vertexShader: RAY_CONE_VERT,
    fragmentShader: RAY_CONE_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uRayScale: { value: 1 },
      uJetWeight: { value: 0.1 },
      uCore: { value: new THREE.Color(initialPalette.core) },
      uMid: { value: new THREE.Color(initialPalette.mid) },
      uOuter: { value: new THREE.Color(initialPalette.outer) },
      uShiftAccent: { value: new THREE.Color(initialPalette.accentHex) },
      uShiftMix: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.FrontSide,
    blending: THREE.AdditiveBlending,
  });
  const conesMesh = new THREE.Mesh(conesGeo, conesMat);
  conesMesh.frustumCulled = false;
  conesMesh.renderOrder = 4;
  godRayGroup.add(conesMesh);

  const discGeo = new THREE.PlaneGeometry(10.8, 10.8, 1, 1);
  const discMat = new THREE.ShaderMaterial({
    vertexShader: CREPUSCULAR_VERT,
    fragmentShader: CREPUSCULAR_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uJetWeight: { value: 0.1 },
      uJetScreenDir: { value: new THREE.Vector2(0, 1) },
      uCore: { value: new THREE.Color(initialPalette.core) },
      uMid: { value: new THREE.Color(initialPalette.mid) },
      uOuter: { value: new THREE.Color(initialPalette.outer) },
      uShiftAccent: { value: new THREE.Color(initialPalette.accentHex) },
      uShiftMix: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const discMesh = new THREE.Mesh(discGeo, discMat);
  discMesh.frustumCulled = false;
  discMesh.renderOrder = 5;
  godRayGroup.add(discMesh);

  // Reusable scratch math objects (zero per-frame GC)
  const _localCenter = new THREE.Vector3();
  const _worldCenter = new THREE.Vector3();
  const _localAxis = new THREE.Vector3();
  const _worldAxis = new THREE.Vector3();
  const _upY = new THREE.Vector3(0, 1, 0);
  const _camRight = new THREE.Vector3();
  const _camUp = new THREE.Vector3();
  const _colCore = new THREE.Color();
  const _colMid = new THREE.Color();
  const _colOuter = new THREE.Color();
  const _colShiftA = new THREE.Color();
  const _colShiftB = new THREE.Color();
  const _colShiftOut = new THREE.Color();
  const _colMidNext = new THREE.Color();
  const _colCoreNext = new THREE.Color();
  const _rotQuat = new THREE.Quaternion();
  const _invParentQuat = new THREE.Quaternion();

  function applyPalette(palette: PaletteConfig): void {
    _colCore.set(palette.core);
    _colMid.set(palette.mid);
    _colOuter.set(palette.outer);
    coreLight.color.copy(_colCore);
    coronaLight.color.copy(_colMid);
    conesMat.uniforms.uCore.value.copy(_colCore);
    conesMat.uniforms.uMid.value.copy(_colMid);
    conesMat.uniforms.uOuter.value.copy(_colOuter);
    discMat.uniforms.uCore.value.copy(_colCore);
    discMat.uniforms.uMid.value.copy(_colMid);
    discMat.uniforms.uOuter.value.copy(_colOuter);
  }

  function computePulse(
    mode: PulseMode,
    values: Record<string, number>,
    t: number
  ): number {
    switch (mode) {
      case 'cepheid': {
        const freq = values.frequency ?? 1.8;
        const amp = values.amp ?? 0.35;
        return 1.0 + Math.sin(t * freq * 2.5) * (0.38 + amp * 0.45);
      }
      case 'pulsar': {
        const spin = values.spin ?? 2.8;
        const sweep = Math.pow(0.5 + 0.5 * Math.sin(t * spin * 2.2), 3.0);
        return 0.84 + sweep * 0.46;
      }
      case 'accretion':
        return 0.94 + 0.14 * Math.sin(t * 3.7) + 0.08 * Math.cos(t * 7.1);
      case 'merger': {
        const cycle = (t * 0.35) % 1;
        const peak = Math.exp(-Math.pow((cycle - 0.72) / 0.12, 2));
        return 0.8 + peak * 0.65 + 0.08 * Math.sin(t * 6.2);
      }
      case 'flare':
        return 0.92 + 0.18 * Math.sin(t * 2.1) + 0.1 * Math.sin(t * 5.3);
      case 'nebula':
        return 0.95 + 0.08 * Math.sin(t * 0.9) + 0.04 * Math.cos(t * 1.9);
      case 'steady':
      default:
        return 0.96 + 0.07 * Math.sin(t * 1.35) + 0.03 * Math.sin(t * 3.1);
    }
  }

  return {
    coreLight,
    coronaLight,
    godRayGroup,
    setEnabled(next: boolean) {
      enabled = next;
    },
    isEnabled() {
      return enabled;
    },
    setColorShiftEnabled(next: boolean) {
      colorShiftEnabled = next;
    },
    isColorShiftEnabled() {
      return colorShiftEnabled;
    },
    updatePalette(palette: PaletteConfig) {
      applyPalette(palette);
    },
    update(
      patternId,
      values,
      palette,
      patternGroup,
      camera,
      elapsed,
      delta,
      _playing,
      flying = false
    ) {
      const profile = CELESTIAL_PROFILES[patternId];
      const targetGain = profile ? 1 : 0;

      currentGain = THREE.MathUtils.damp(currentGain, targetGain, 6.5, delta);

      if (!profile && currentGain < 0.005) {
        currentGain = 0;
        lastProfile = null;
        coreLight.intensity = 0;
        coronaLight.intensity = 0;
        godRayGroup.visible = false;
        return;
      }

      if (profile) {
        lastProfile = profile;
        if (profile.getLocalCenter) {
          profile.getLocalCenter(values, _localCenter);
        } else {
          _localCenter.set(0, 0, 0);
        }

        if (patternGroup) {
          patternGroup.updateMatrixWorld();
          _worldCenter.copy(_localCenter).applyMatrix4(patternGroup.matrixWorld);
        } else {
          _worldCenter.copy(_localCenter);
        }

        if (profile.getJetAxis) {
          profile.getJetAxis(values, elapsed, _localAxis);
        } else {
          _localAxis.set(0, 1, 0);
        }
        if (patternGroup) {
          patternGroup.getWorldQuaternion(_invParentQuat);
          _worldAxis.copy(_localAxis).applyQuaternion(_invParentQuat).normalize();
        } else {
          _worldAxis.copy(_localAxis).normalize();
        }

        currentJetWeight = THREE.MathUtils.damp(
          currentJetWeight,
          profile.jetWeight,
          7.0,
          delta
        );
        currentRayScale = THREE.MathUtils.damp(
          currentRayScale,
          profile.rayScale,
          7.0,
          delta
        );
      }

      const activeProfile = profile ?? lastProfile;
      const pulse = activeProfile
        ? computePulse(activeProfile.pulseMode, values, elapsed)
        : 1.0;

      // Camera-distance-driven cyclic shift across palette accent hues
      const rawDist = camera.position.distanceTo(_worldCenter);
      smoothedCamDist =
        smoothedCamDist < 0
          ? rawDist
          : THREE.MathUtils.damp(smoothedCamDist, rawDist, 6.5, delta);

      currentShiftMix = THREE.MathUtils.damp(
        currentShiftMix,
        colorShiftEnabled ? 1 : 0,
        6.5,
        delta
      );

      const distNorm = THREE.MathUtils.clamp((smoothedCamDist - 4.5) / 18.0, 0, 1);
      const foundIdx = CHROMA_PALETTES.findIndex((p) => p.id === palette.id);
      const baseIdx = foundIdx >= 0 ? foundIdx : 0;
      const len = CHROMA_PALETTES.length;
      const cycleFloat = (baseIdx + distNorm * len * 1.15) % len;
      const idxA = Math.floor(cycleFloat) % len;
      const idxB = (idxA + 1) % len;
      const frac = cycleFloat - Math.floor(cycleFloat);

      const palA = CHROMA_PALETTES[idxA];
      const palB = CHROMA_PALETTES[idxB];
      _colShiftA.set(palA.accentHex);
      _colShiftB.set(palB.accentHex);
      _colShiftOut.copy(_colShiftA).lerp(_colShiftB, frac);

      _colCore.set(palA.core);
      _colCoreNext.set(palB.core);
      _colCore.lerp(_colCoreNext, frac);

      _colMid.set(palA.mid);
      _colMidNext.set(palB.mid);
      _colMid.lerp(_colMidNext, frac);

      // Update dynamic point lights at exact celestial core
      coreLight.position.copy(_worldCenter);
      coronaLight.position
        .copy(_worldCenter)
        .addScaledVector(_worldAxis, 0.28);

      const coreI = activeProfile ? activeProfile.coreIntensity : 0;
      const coronaI = activeProfile ? activeProfile.coronaIntensity : 0;
      coreLight.intensity = coreI * pulse * currentGain;
      coronaLight.intensity = coronaI * (0.9 + 0.1 * pulse) * currentGain;

      // Subtle color-temperature breathing on core point light + distance tint on corona light
      _colShiftA.set(palette.core);
      _colShiftB.set(palette.mid);
      coreLight.color
        .copy(_colShiftA)
        .lerp(_colShiftB, Math.max(0, 1 - pulse) * 0.25);
      coronaLight.color
        .copy(_colShiftB)
        .lerp(_colShiftOut, currentShiftMix * 0.65);

      // Update 3D volumetric god-ray rig
      const rayActive = enabled && currentGain > 0.01;
      godRayGroup.visible = rayActive;
      if (!rayActive) return;

      godRayGroup.position.copy(_worldCenter);

      // Orient cone cluster so polar jet cones match the celestial axis
      _rotQuat.setFromUnitVectors(_upY, _worldAxis);
      conesMesh.quaternion.copy(_rotQuat);
      if (!activeProfile || activeProfile.pulseMode !== 'pulsar') {
        conesMesh.rotateY(elapsed * 0.08);
      }

      // Billboard crepuscular scatter plane cleanly toward camera
      discMesh.quaternion.copy(camera.quaternion);
      const discScale = currentRayScale * (0.95 + 0.06 * pulse);
      discMesh.scale.setScalar(discScale);

      // Project world jet axis onto camera billboard 2D basis
      _camRight.set(1, 0, 0).applyQuaternion(camera.quaternion);
      _camUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
      const projX = _worldAxis.dot(_camRight);
      const projY = _worldAxis.dot(_camUp);
      discMat.uniforms.uJetScreenDir.value.set(projX, projY);

      const rayIntensity = (activeProfile ? activeProfile.rayIntensity : 0) * pulse * currentGain *
        (flying ? THREE.MathUtils.smoothstep(rawDist, 1, 11) : 1);
      conesMat.uniforms.uTime.value = elapsed;
      conesMat.uniforms.uIntensity.value = rayIntensity;
      conesMat.uniforms.uRayScale.value = currentRayScale;
      conesMat.uniforms.uJetWeight.value = currentJetWeight;
      conesMat.uniforms.uShiftAccent.value.copy(_colShiftOut);
      conesMat.uniforms.uShiftMix.value = currentShiftMix;
      conesMat.uniforms.uCore.value.copy(_colShiftA).lerp(_colCore, currentShiftMix * 0.6);
      conesMat.uniforms.uMid.value.copy(_colShiftB).lerp(_colMid, currentShiftMix);

      discMat.uniforms.uTime.value = elapsed;
      discMat.uniforms.uIntensity.value = rayIntensity;
      discMat.uniforms.uJetWeight.value = currentJetWeight;
      discMat.uniforms.uShiftAccent.value.copy(_colShiftOut);
      discMat.uniforms.uShiftMix.value = currentShiftMix;
      discMat.uniforms.uCore.value.copy(_colShiftA).lerp(_colCore, currentShiftMix * 0.6);
      discMat.uniforms.uMid.value.copy(_colShiftB).lerp(_colMid, currentShiftMix);
    },
    dispose() {
      conesGeo.dispose();
      conesMat.dispose();
      discGeo.dispose();
      discMat.dispose();
    },
  };
}
