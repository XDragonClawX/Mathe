import { harmonicAmp } from '../patterns/fourierSeries';
import * as THREE from 'three';
import { PaletteConfig, PatternId } from '../patterns/types';

export interface ParticleField {
  group: THREE.Group;
  setVisible: (visible: boolean) => void;
  updatePalette: (palette: PaletteConfig) => void;
  update: (
    elapsed: number,
    delta: number,
    patternId: PatternId,
    values: Record<string, number>,
    playing: boolean
  ) => void;
  dispose: () => void;
}

/**
 * Generates a soft luminous radial glow disc procedurally (zero external assets).
 */
function createParticleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  grad.addColorStop(0.22, 'rgba(255, 255, 255, 0.72)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds a two-layer spatial particle system:
 * 1) Primary reactive stream (460 glowing particles) shaped by the active pattern.
 * 2) Soft deep ambient field (240 atmospheric particles) for rich 3D parallax.
 */
export function createParticleField(
  initialPalette: PaletteConfig,
  densityScale = 1
): ParticleField {
  const group = new THREE.Group();
  const glowTex = createParticleTexture();

  const _cA = new THREE.Color();
  const _cB = new THREE.Color();
  const _cC = new THREE.Color();
  const _cOut = new THREE.Color();

  // --- Layer 1: Reactive mathematical particle swarm ---
  const SWARM_COUNT = Math.max(120, Math.round(460 * densityScale));
  const swarmPos = new Float32Array(SWARM_COUNT * 3);
  const swarmCol = new Float32Array(SWARM_COUNT * 3);
  const swarmSeed = new Float32Array(SWARM_COUNT);
  const swarmPhase = new Float32Array(SWARM_COUNT);
  const swarmHeight = new Float32Array(SWARM_COUNT);

  for (let i = 0; i < SWARM_COUNT; i++) {
    // Deterministic low-discrepancy distribution via golden-ratio hashing
    const u = (i * 0.61803398875) % 1;
    const v = (i * 0.38196601125 + 0.13) % 1;
    const w = (i * 0.75487766624 + 0.29) % 1;
    swarmSeed[i] = u;
    swarmPhase[i] = v * Math.PI * 2;
    swarmHeight[i] = w;
  }

  const swarmGeo = new THREE.BufferGeometry();
  const swarmPosAttr = new THREE.BufferAttribute(swarmPos, 3);
  const swarmColAttr = new THREE.BufferAttribute(swarmCol, 3);
  swarmGeo.setAttribute('position', swarmPosAttr);
  swarmGeo.setAttribute('color', swarmColAttr);

  const swarmMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.24,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const swarmPoints = new THREE.Points(swarmGeo, swarmMat);
  swarmPoints.frustumCulled = false;
  group.add(swarmPoints);

  // --- Layer 2: Soft deep parallax motes ---
  const DEEP_COUNT = Math.max(60, Math.round(240 * densityScale));
  const deepPos = new Float32Array(DEEP_COUNT * 3);
  const deepCol = new Float32Array(DEEP_COUNT * 3);
  const deepBaseY = new Float32Array(DEEP_COUNT);
  const deepPhase = new Float32Array(DEEP_COUNT);

  for (let i = 0; i < DEEP_COUNT; i++) {
    const u = (i * 0.75487766624 + 0.05) % 1;
    const v = (i * 0.56984029099 + 0.41) % 1;
    const w = (i * 0.61803398875 + 0.22) % 1;
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 6.2 + w * 11.5;

    deepPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    deepBaseY[i] = r * Math.cos(phi) * 0.62 + 0.6;
    deepPos[i * 3 + 1] = deepBaseY[i];
    deepPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    deepPhase[i] = w * Math.PI * 2;
  }

  const deepGeo = new THREE.BufferGeometry();
  const deepPosAttr = new THREE.BufferAttribute(deepPos, 3);
  const deepColAttr = new THREE.BufferAttribute(deepCol, 3);
  deepGeo.setAttribute('position', deepPosAttr);
  deepGeo.setAttribute('color', deepColAttr);

  const deepMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.14,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const deepPoints = new THREE.Points(deepGeo, deepMat);
  deepPoints.frustumCulled = false;
  group.add(deepPoints);

  function applyPalette(palette: PaletteConfig) {
    _cA.set(palette.core);
    _cB.set(palette.mid);
    _cC.set(palette.outer);

    for (let i = 0; i < SWARM_COUNT; i++) {
      const t = swarmSeed[i];
      if (t < 0.55) {
        _cOut.copy(_cA).lerp(_cB, t / 0.55);
      } else {
        _cOut.copy(_cB).lerp(_cC, (t - 0.55) / 0.45);
      }
      // Slight natural brightness variance
      const dim = 0.65 + 0.45 * swarmHeight[i];
      swarmColAttr.setXYZ(
        i,
        Math.min(1, _cOut.r * dim),
        Math.min(1, _cOut.g * dim),
        Math.min(1, _cOut.b * dim)
      );
    }
    swarmColAttr.needsUpdate = true;

    for (let i = 0; i < DEEP_COUNT; i++) {
      const t = (i / DEEP_COUNT) * 0.8;
      _cOut.copy(_cA).lerp(_cC, t);
      deepColAttr.setXYZ(i, _cOut.r, _cOut.g, _cOut.b);
    }
    deepColAttr.needsUpdate = true;
  }

  let flowTime = 0;

  function updateSwarm(
    t: number,
    patternId: PatternId,
    values: Record<string, number>
  ) {
    switch (patternId) {
      case 'fibonacci': {
        // Golden-angle floating pollen spores spiraling gently upward above the disc
        const angleRad = THREE.MathUtils.degToRad(values.angle ?? 137.5);
        const dome = values.dome ?? 0.85;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const cycle = (swarmHeight[i] + t * 0.14) % 1;
          const rBase = 0.6 + Math.sqrt(swarmSeed[i]) * 4.9;
          const r = rBase * (0.88 + cycle * 0.36);
          const theta = i * angleRad * 0.25 + t * 0.22 + cycle * 0.7;
          const x = Math.cos(theta) * r;
          const z = Math.sin(theta) * r;
          const y =
            dome * (0.45 - swarmSeed[i] * 0.9) -
            0.35 +
            cycle * 4.2 +
            Math.sin(t * 1.1 + swarmPhase[i]) * 0.18;
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'nautilus': {
        // Luminous ocean motes drifting along the logarithmic spiral chamber stream
        const growth = values.growth ?? 0.176;
        const turns = values.turns ?? 3.3;
        const pitch = values.pitch ?? 0.45;
        const maxTheta = turns * Math.PI * 2;
        const normR = 4.4 / Math.exp(growth * maxTheta);
        for (let i = 0; i < SWARM_COUNT; i++) {
          const u = (swarmSeed[i] + t * 0.08) % 1;
          const theta = u * maxTheta + swarmPhase[i] * 0.08;
          const R = Math.exp(growth * theta) * normR;
          const spread = 0.55 + u * 1.15;
          const swirl = swarmPhase[i] + t * 0.9;
          const x = Math.cos(theta) * R + Math.cos(swirl) * spread * (swarmHeight[i] - 0.5) * 1.8;
          const y = (u - 0.5) * pitch * 3.6 + Math.sin(swirl) * spread * 0.75;
          const z = Math.sin(theta) * R + Math.sin(swirl * 0.8) * spread * (swarmHeight[i] - 0.5) * 1.8;
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'wave': {
        // Delicate mist droplets floating & bobbing above harmonic wave crests
        const amp = values.amplitude ?? 1.35;
        const freq = values.frequency ?? 1.75;
        const sym = Math.round(values.symmetry ?? 3);
        for (let i = 0; i < SWARM_COUNT; i++) {
          const r = 0.4 + Math.sqrt(swarmSeed[i]) * 5.8;
          const theta = swarmPhase[i] + t * 0.11;
          const x = Math.cos(theta) * r;
          const z = Math.sin(theta) * r;
          const angular = sym === 0 ? 1 : Math.cos(sym * theta);
          const waveY =
            amp * Math.sin(freq * r - t * 1.45) * angular * Math.exp(-r * 0.16);
          const floatLift = ((swarmHeight[i] + t * 0.09) % 1) * 1.9 + 0.25;
          swarmPosAttr.setXYZ(i, x, waveY + floatLift, z);
        }
        break;
      }

      case 'lissajous': {
        // Harmonic resonance motes tracing softly dispersed Lissajous phase orbits
        const a = Math.round(values.freqA ?? 3);
        const b = Math.round(values.freqB ?? 4);
        const c = Math.round(values.freqC ?? 5);
        const deltaRad = THREE.MathUtils.degToRad(values.phase ?? 52);
        for (let i = 0; i < SWARM_COUNT; i++) {
          const u = swarmPhase[i] + t * (0.28 + swarmSeed[i] * 0.14);
          const spread = 3.15 + swarmHeight[i] * 1.65;
          const x = Math.sin(a * u + deltaRad) * spread;
          const y = Math.sin(b * u) * (spread * 0.72);
          const z = Math.sin(c * u) * spread;
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'lorenz': {
        // Atmospheric butterfly sparks orbiting around both dual-lobe poles
        for (let i = 0; i < SWARM_COUNT; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          const angle = swarmPhase[i] + t * (0.55 + swarmSeed[i] * 0.5) * side;
          const radius = 1.2 + swarmSeed[i] * 3.1;
          const x = side * 1.95 + Math.cos(angle) * radius;
          const y =
            Math.sin(angle * 1.3 + swarmHeight[i] * 3) * (radius * 0.65) +
            Math.sin(t * 0.6 + swarmPhase[i]) * 0.5;
          const z = Math.sin(angle) * (radius * 0.85);
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'rose': {
        // Floating botanical shimmer arranged softly along polar rose petals
        const n = Math.round(values.petals ?? 6);
        const open = values.openness ?? 0.95;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const cycle = (swarmHeight[i] + t * 0.1) % 1;
          const theta = swarmPhase[i] + t * 0.16;
          const lobe = Math.abs(Math.cos((n * theta) / 2));
          const r = (0.7 + swarmSeed[i] * 3.9 * open) * (0.55 + 0.65 * lobe);
          const y = -0.8 + cycle * 3.6 + lobe * 0.65;
          swarmPosAttr.setXYZ(i, Math.cos(theta) * r, y, Math.sin(theta) * r);
        }
        break;
      }

      case 'fourier': {
        // Traveling resonance dust gliding from the epicycles along the wave stream
        const amp = values.amplitude ?? 1.25;
        const freq = values.frequency ?? 1.0;
        const helix = values.helix ?? 0.45;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const u = (swarmSeed[i] + t * 0.085) % 1;
          const x = -3.8 + u * 9.8;
          const env = 0.4 + Math.sin(u * Math.PI) * 0.9;
          const sampleT = t * 1.2 - u * 7.2;
          const h1 = harmonicAmp(values, 1);
          const h3 = harmonicAmp(values, 3);
          const waveY =
            (h1 * Math.sin(freq * sampleT) + h3 * Math.sin(3 * freq * sampleT)) * amp;
          const spreadAngle = swarmPhase[i] + t * 0.7;
          const rad = (0.35 + swarmHeight[i] * 1.65) * env;
          const y = waveY + Math.sin(spreadAngle) * rad;
          const z =
            Math.cos(freq * sampleT) * amp * helix * 0.75 +
            Math.cos(spreadAngle) * rad * 0.8;
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'torusknot': {
        // Luminous orbital dust swirling smoothly along the torus knot envelope
        const p = Math.max(1, Math.round(values.p ?? 3));
        const q = Math.max(1, Math.round(values.q ?? 5));
        const sp = values.speed ?? 0.75;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const u = swarmPhase[i] + t * (0.24 + sp * 0.2);
          const rMinor = 1.15 + swarmHeight[i] * 0.95;
          const rMajor = 2.45 + (swarmSeed[i] - 0.5) * 0.6;
          const rLocal = rMajor + Math.cos(q * u) * rMinor;
          const x = rLocal * Math.cos(p * u);
          const z = rLocal * Math.sin(p * u);
          const y = Math.sin(q * u) * rMinor;
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'mobius': {
        // Twisted ribbon dust gliding around the one-sided Möbius loop
        const twists = Math.max(1, Math.round(values.twists ?? 1));
        const halfW = (values.width ?? 1.2) * 1.15;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const theta = swarmPhase[i] + t * 0.34;
          const halfA = (twists * theta) / 2;
          const s = (swarmSeed[i] * 2 - 1) * halfW * 1.35;
          const lift = (swarmHeight[i] - 0.5) * 0.9;
          const r = 2.85 + s * Math.cos(halfA) + lift * Math.sin(halfA);
          const x = r * Math.cos(theta);
          const z = r * Math.sin(theta);
          const y = s * Math.sin(halfA) - lift * Math.cos(halfA);
          swarmPosAttr.setXYZ(i, x, y, z);
        }
        break;
      }

      case 'superformula': {
        // Orbital halo motes forming a delicate breathing radiolarian shell
        const m = Math.round(values.symmetry ?? 6);
        for (let i = 0; i < SWARM_COUNT; i++) {
          const theta = swarmPhase[i] + t * 0.22;
          const phi = (swarmHeight[i] - 0.5) * Math.PI * 0.92;
          const lobe = 0.72 + 0.38 * Math.abs(Math.cos((m * theta) / 4));
          const r = (3.4 + swarmSeed[i] * 1.45) * lobe;
          const cp = Math.cos(phi);
          swarmPosAttr.setXYZ(
            i,
            r * cp * Math.cos(theta),
            r * Math.sin(phi),
            r * cp * Math.sin(theta)
          );
        }
        break;
      }

      case 'lsystem': {
        // Gentle sunlit pollen drifting upward through the fractal canopy
        const growth = Math.max(0.2, values.growth ?? 1);
        for (let i = 0; i < SWARM_COUNT; i++) {
          const cycle = (swarmHeight[i] + t * 0.1) % 1;
          const r = (0.4 + Math.sqrt(swarmSeed[i]) * 3.8) * (0.45 + 0.55 * growth);
          const theta = swarmPhase[i] + t * 0.14 + Math.sin(cycle * Math.PI) * 0.35;
          const y = -2.1 + cycle * (5.2 * growth + 1.0);
          swarmPosAttr.setXYZ(i, Math.cos(theta) * r, y, Math.sin(theta) * r);
        }
        break;
      }

      case 'helix': {
        // Twin spiraling bioluminescent particles rising along the DNA double helix
        const radius = (values.radius ?? 1.55) + 0.45;
        const turns = values.turns ?? 2.6;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const strand = i % 2 === 0 ? 0 : Math.PI;
          const u = (swarmHeight[i] + t * 0.08) % 1;
          const theta = u * turns * Math.PI * 2 + strand + swarmPhase[i] * 0.1;
          const r = radius + (swarmSeed[i] - 0.5) * 0.85;
          const y = (u - 0.5) * 6.8;
          swarmPosAttr.setXYZ(i, Math.cos(theta) * r, y, Math.sin(theta) * r);
        }
        break;
      }

      case 'hyperboloid': {
        // Straight-ruled light dust flowing diagonally along the hyperboloid waist
        const twistRad = THREE.MathUtils.degToRad(values.twist ?? 112);
        const R = values.waist ?? 2.35;
        const H = values.height ?? 4.5;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const sign = i % 2 === 0 ? 1 : -1;
          const v = (swarmHeight[i] + t * 0.16) % 1;
          const a0 = swarmPhase[i] + t * 0.12;
          const bx = Math.cos(a0) * R;
          const bz = Math.sin(a0) * R;
          const tx = Math.cos(a0 + twistRad * sign) * R;
          const tz = Math.sin(a0 + twistRad * sign) * R;
          const pad = 1 + (swarmSeed[i] - 0.5) * 0.25;
          swarmPosAttr.setXYZ(
            i,
            (bx + (tx - bx) * v) * pad,
            (-0.5 + v) * H,
            (bz + (tz - bz) * v) * pad
          );
        }
        break;
      }

      case 'platonic': {
        // Spherical harmonic aura orbiting gently around the crystal polyhedron
        for (let i = 0; i < SWARM_COUNT; i++) {
          const theta = swarmPhase[i] + t * 0.22 * (i % 2 === 0 ? 1 : -0.75);
          const phi = Math.acos(2 * swarmSeed[i] - 1);
          const r = 3.25 + swarmHeight[i] * 1.4 + Math.sin(t * 0.9 + swarmPhase[i]) * 0.18;
          const sp = Math.sin(phi);
          swarmPosAttr.setXYZ(
            i,
            r * sp * Math.cos(theta),
            r * Math.cos(phi),
            r * sp * Math.sin(theta)
          );
        }
        break;
      }

      case 'piRoll':
      case 'pi':
      case 'piArea': {
        // Soft distant ring motes keeping the flat diagram calm and unobstructed
        for (let i = 0; i < SWARM_COUNT; i++) {
          const cycle = (swarmHeight[i] + t * 0.08) % 1;
          const theta = swarmPhase[i] + t * 0.1;
          const ringR = 5.4 + (swarmSeed[i] - 0.5) * 1.1;
          const y = -0.8 + cycle * 2.2;
          swarmPosAttr.setXYZ(i, Math.cos(theta) * ringR, y, -2.5 + Math.sin(theta) * 0.8);
        }
        break;
      }

      default: {
        // Gentle harmonic orbital aura adapted cleanly for extended 3D models
        const flow = patternId === 'rossler' || patternId === 'aizawa' ? 0.34 : 0.18;
        const spread =
          patternId === 'growth' || patternId === 'mandelbrot' || patternId === 'chladni'
            ? 4.1
            : 3.35;
        for (let i = 0; i < SWARM_COUNT; i++) {
          const theta = swarmPhase[i] + t * flow * (i % 2 === 0 ? 1 : -0.7);
          const phi = Math.acos(2 * swarmSeed[i] - 1);
          const r = spread + swarmHeight[i] * 1.15 + Math.sin(t * 0.7 + swarmPhase[i]) * 0.22;
          const sp = Math.sin(phi);
          swarmPosAttr.setXYZ(
            i,
            r * sp * Math.cos(theta),
            r * Math.cos(phi) * 0.65,
            r * sp * Math.sin(theta)
          );
        }
        break;
      }
    }

    swarmPosAttr.needsUpdate = true;

    // Gentle deep parallax vertical drift
    for (let i = 0; i < DEEP_COUNT; i++) {
      deepPosAttr.setY(
        i,
        deepBaseY[i] + Math.sin(t * 0.35 + deepPhase[i]) * 0.42
      );
    }
    deepPosAttr.needsUpdate = true;
    deepPoints.rotation.y = t * 0.018;
  }

  applyPalette(initialPalette);
  updateSwarm(0, 'fibonacci', {});

  return {
    group,
    setVisible(visible: boolean) {
      group.visible = visible;
    },
    updatePalette(palette: PaletteConfig) {
      applyPalette(palette);
    },
    update(_elapsed, delta, patternId, values, playing) {
      if (!group.visible) return;
      if (playing) {
        flowTime += delta;
      }
      updateSwarm(flowTime, patternId, values);
    },
    dispose() {
      swarmGeo.dispose();
      swarmMat.dispose();
      deepGeo.dispose();
      deepMat.dispose();
      glowTex.dispose();
    },
  };
}
