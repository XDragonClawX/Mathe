import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';

export interface QuantumStormLayer {
  group: THREE.Group;
  setEnabled: (enabled: boolean) => void;
  isEnabled: () => boolean;
  isActive: () => boolean;
  setPixelRatio: (ratio: number) => void;
  onPointerMove: (ndcX: number, ndcY: number, camera: THREE.Camera, target: THREE.Vector3) => void;
  onPointerImpulse: (ndcX: number, ndcY: number, camera: THREE.Camera, target: THREE.Vector3) => void;
  onPointerLeave: () => void;
  updatePalette: (palette: PaletteConfig) => void;
  update: (
    elapsed: number,
    delta: number,
    camera: THREE.Camera,
    target: THREE.Vector3,
    playing: boolean,
    reducedMotion: boolean
  ) => void;
  dispose: () => void;
}

const STORM_VERT = /* glsl */ `
  attribute float aEnergy;
  attribute float aSeed;

  uniform float uPixelRatio;
  uniform float uTime;

  varying float vEnergy;
  varying float vSeed;

  void main() {
    vEnergy = aEnergy;
    vSeed = aSeed;

    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPos.z);

    float twinkle = 0.84 + 0.16 * sin(uTime * 2.6 + aSeed * 31.4159);
    float baseSize = mix(11.0, 29.0, clamp(aEnergy, 0.0, 1.0)) * twinkle;
    gl_PointSize = clamp((baseSize * uPixelRatio) / dist, 1.5, 42.0);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const STORM_FRAG = /* glsl */ `
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uOuter;
  uniform float uGlobalBoost;

  varying float vEnergy;
  varying float vSeed;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Quantum core + subtle interference halo ring when excited by pointer velocity
    float core = exp(-d * d * 7.5);
    float ring = exp(-pow((d - 0.56) * 5.2, 2.0)) * smoothstep(0.12, 0.85, vEnergy) * 0.65;
    float alpha = (core * (0.45 + 0.55 * vEnergy) + ring) * (0.38 + 0.62 * uGlobalBoost);

    vec3 col = mix(uOuter, uMid, smoothstep(0.05, 0.55, vEnergy + vSeed * 0.25));
    col = mix(col, uCore, smoothstep(0.4, 1.0, vEnergy));

    gl_FragColor = vec4(col * (1.1 + 0.85 * vEnergy), clamp(alpha, 0.0, 0.95));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const WEB_VERT = /* glsl */ `
  attribute float aLinkEnergy;
  attribute float aLineT;

  varying float vLinkEnergy;
  varying float vLineT;

  void main() {
    vLinkEnergy = aLinkEnergy;
    vLineT = aLineT;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const WEB_FRAG = /* glsl */ `
  uniform float uTime;
  uniform float uGlobalBoost;
  uniform vec3 uCore;
  uniform vec3 uMid;
  uniform vec3 uOuter;

  varying float vLinkEnergy;
  varying float vLineT;

  void main() {
    // Traveling quantum wave packet along each entangled filament
    float waveA = 0.5 + 0.5 * sin(vLineT * 10.0 - uTime * 5.8 + vLinkEnergy * 6.2831);
    float waveB = 0.5 + 0.5 * cos(vLineT * 16.0 + uTime * 4.1);
    float packet = mix(0.45, 1.0, waveA * 0.7 + waveB * 0.3);

    // Taper smoothly toward endpoints slightly for organic filament tension
    float endSoft = 0.55 + 0.45 * sin(vLineT * 3.14159265);

    vec3 col = mix(uOuter, uMid, smoothstep(0.05, 0.5, vLinkEnergy));
    col = mix(col, uCore, smoothstep(0.4, 1.0, vLinkEnergy));

    float alpha = (0.06 + 0.72 * vLinkEnergy) * packet * endSoft * (0.42 + 0.58 * uGlobalBoost);
    if (alpha <= 0.004) discard;

    gl_FragColor = vec4(col * (1.05 + 0.8 * vLinkEnergy), clamp(alpha, 0.0, 0.92));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function createQuantumStorm(
  initialPalette: PaletteConfig,
  pixelRatio = 1,
  densityScale = 1
): QuantumStormLayer {
  const group = new THREE.Group();
  let enabled = true;

  const NODE_COUNT = Math.max(80, Math.round(260 * densityScale));
  const WEB_NODE_COUNT = Math.max(40, Math.round(120 * densityScale)); // Subset evaluated for pairwise entanglement links
  const MAX_LINKS = Math.max(96, Math.round(320 * densityScale));
  const SUB_SEGS = 1;

  // Particle simulation buffers
  const pos = new Float32Array(NODE_COUNT * 3);
  const vel = new Float32Array(NODE_COUNT * 3);
  const anchor = new Float32Array(NODE_COUNT * 3);
  const energy = new Float32Array(NODE_COUNT);
  const seed = new Float32Array(NODE_COUNT);
  const orbitRate = new Float32Array(NODE_COUNT);

  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < NODE_COUNT; i++) {
    const u = (i + 0.5) / NODE_COUNT;
    const h1 = (i * 0.61803398875) % 1;
    const h2 = (i * 0.38196601125 + 0.19) % 1;
    const yNorm = 1 - u * 2;
    const radShell = Math.sqrt(Math.max(0, 1 - yNorm * yNorm));
    const theta = goldenAngle * i + h1 * 0.5;

    // Distribute around the 3D scene envelope (clear of core, spanning deep space)
    const r = 2.6 + h2 * 5.8;
    const ax = Math.cos(theta) * radShell * r;
    const ay = yNorm * r * 0.72 + 0.2;
    const az = Math.sin(theta) * radShell * r;

    anchor[i * 3] = ax;
    anchor[i * 3 + 1] = ay;
    anchor[i * 3 + 2] = az;

    pos[i * 3] = ax;
    pos[i * 3 + 1] = ay;
    pos[i * 3 + 2] = az;

    seed[i] = h1;
    energy[i] = 0.08 * h2;
    orbitRate[i] = (i % 2 === 0 ? 1 : -1) * (0.04 + h1 * 0.07);
  }

  const stormGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(pos, 3);
  const energyAttr = new THREE.BufferAttribute(energy, 1);
  stormGeo.setAttribute('position', posAttr);
  stormGeo.setAttribute('aEnergy', energyAttr);
  stormGeo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));

  const stormMat = new THREE.ShaderMaterial({
    vertexShader: STORM_VERT,
    fragmentShader: STORM_FRAG,
    uniforms: {
      uPixelRatio: { value: pixelRatio },
      uTime: { value: 0 },
      uGlobalBoost: { value: 0 },
      uCore: { value: new THREE.Color(initialPalette.core) },
      uMid: { value: new THREE.Color(initialPalette.mid) },
      uOuter: { value: new THREE.Color(initialPalette.outer) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const stormPoints = new THREE.Points(stormGeo, stormMat);
  stormPoints.frustumCulled = false;
  stormPoints.renderOrder = 3;
  group.add(stormPoints);

  // Entanglement web line geometry (MAX_LINKS * SUB_SEGS segments)
  const vertsPerLink = SUB_SEGS * 2;
  const webPositions = new Float32Array(MAX_LINKS * vertsPerLink * 3);
  const webEnergies = new Float32Array(MAX_LINKS * vertsPerLink);
  const webLineT = new Float32Array(MAX_LINKS * vertsPerLink);
  for (let l = 0; l < MAX_LINKS; l++) {
    const base = l * vertsPerLink;
    for (let s = 0; s < SUB_SEGS; s++) {
      webLineT[base + s * 2] = s / SUB_SEGS;
      webLineT[base + s * 2 + 1] = (s + 1) / SUB_SEGS;
    }
  }

  const webGeo = new THREE.BufferGeometry();
  const webPosAttr = new THREE.BufferAttribute(webPositions, 3);
  const webEnergyAttr = new THREE.BufferAttribute(webEnergies, 1);
  webGeo.setAttribute('position', webPosAttr);
  webGeo.setAttribute('aLinkEnergy', webEnergyAttr);
  webGeo.setAttribute('aLineT', new THREE.BufferAttribute(webLineT, 1));
  webGeo.setDrawRange(0, 0);

  const webMat = new THREE.ShaderMaterial({
    vertexShader: WEB_VERT,
    fragmentShader: WEB_FRAG,
    uniforms: {
      uTime: { value: 0 },
      uGlobalBoost: { value: 0 },
      uCore: { value: new THREE.Color(initialPalette.core) },
      uMid: { value: new THREE.Color(initialPalette.mid) },
      uOuter: { value: new THREE.Color(initialPalette.outer) },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const webLines = new THREE.LineSegments(webGeo, webMat);
  webLines.frustumCulled = false;
  webLines.renderOrder = 2;
  group.add(webLines);

  // Zero-GC pointer projection & velocity tracking
  const _raycaster = new THREE.Raycaster();
  const _ndc = new THREE.Vector2();
  const _plane = new THREE.Plane();
  const _planeNormal = new THREE.Vector3();
  const _worldPointer = new THREE.Vector3();
  const _prevWorldPointer = new THREE.Vector3();
  const _pointerVel = new THREE.Vector3();
  const _camForward = new THREE.Vector3();
  const _toNode = new THREE.Vector3();
  const _swirl = new THREE.Vector3();
  const _colCore = new THREE.Color();
  const _colMid = new THREE.Color();
  const _colOuter = new THREE.Color();

  let hasPointer = false;
  let hasKineticMotion = false;
  let lastPointerTime = 0;
  let pointerSpeedNorm = 0;
  let impulseStrength = 0;
  let shaderTime = 0;
  let orbitTime = 0;

  function projectPointer(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    target: THREE.Vector3,
    out: THREE.Vector3
  ): boolean {
    _ndc.set(ndcX, ndcY);
    _raycaster.setFromCamera(_ndc, camera);
    _planeNormal.copy(camera.position).sub(target);
    if (_planeNormal.lengthSq() < 1e-6) {
      _planeNormal.set(0, 0, 1);
    } else {
      _planeNormal.normalize();
    }
    _plane.setFromNormalAndCoplanarPoint(_planeNormal, target);
    return _raycaster.ray.intersectPlane(_plane, out) !== null;
  }

  return {
    group,
    setEnabled(next: boolean) {
      enabled = next;
      group.visible = next;
    },
    isEnabled() {
      return enabled;
    },
    isActive() {
      return (
        enabled &&
        (pointerSpeedNorm > 0.015 ||
          impulseStrength > 0.015 ||
          _pointerVel.lengthSq() > 0.02 ||
          hasKineticMotion)
      );
    },
    setPixelRatio(ratio: number) {
      stormMat.uniforms.uPixelRatio.value = ratio;
    },
    onPointerMove(ndcX, ndcY, camera, target) {
      const now = performance.now();
      if (!projectPointer(ndcX, ndcY, camera, target, _worldPointer)) {
        return;
      }

      if (!hasPointer) {
        _prevWorldPointer.copy(_worldPointer);
        _pointerVel.set(0, 0, 0);
        hasPointer = true;
        lastPointerTime = now;
        return;
      }

      const dt = Math.max(0.004, Math.min(0.08, (now - lastPointerTime) / 1000));
      lastPointerTime = now;

      const vx = (_worldPointer.x - _prevWorldPointer.x) / dt;
      const vy = (_worldPointer.y - _prevWorldPointer.y) / dt;
      const vz = (_worldPointer.z - _prevWorldPointer.z) / dt;

      // Clamp extreme spikes & blend smoothly into 3D pointer velocity
      const mag = Math.hypot(vx, vy, vz);
      const maxVel = 36;
      const scale = mag > maxVel ? maxVel / mag : 1;

      _pointerVel.x = THREE.MathUtils.lerp(_pointerVel.x, vx * scale, 0.55);
      _pointerVel.y = THREE.MathUtils.lerp(_pointerVel.y, vy * scale, 0.55);
      _pointerVel.z = THREE.MathUtils.lerp(_pointerVel.z, vz * scale, 0.55);
      _prevWorldPointer.copy(_worldPointer);

      const speed = _pointerVel.length();
      pointerSpeedNorm = Math.max(
        pointerSpeedNorm,
        THREE.MathUtils.clamp(speed / 18, 0, 1.35)
      );
    },
    onPointerImpulse(ndcX, ndcY, camera, target) {
      if (projectPointer(ndcX, ndcY, camera, target, _worldPointer)) {
        hasPointer = true;
        _prevWorldPointer.copy(_worldPointer);
        impulseStrength = 1.0;
        pointerSpeedNorm = Math.max(pointerSpeedNorm, 0.85);
      }
    },
    onPointerLeave() {
      hasPointer = false;
    },
    updatePalette(palette: PaletteConfig) {
      _colCore.set(palette.core);
      _colMid.set(palette.mid);
      _colOuter.set(palette.outer);
      stormMat.uniforms.uCore.value.copy(_colCore);
      stormMat.uniforms.uMid.value.copy(_colMid);
      stormMat.uniforms.uOuter.value.copy(_colOuter);
      webMat.uniforms.uCore.value.copy(_colCore);
      webMat.uniforms.uMid.value.copy(_colMid);
      webMat.uniforms.uOuter.value.copy(_colOuter);
    },
    update(_elapsed, delta, camera, _target, playing, reducedMotion) {
      if (!enabled) return;

      const dt = Math.min(0.04, delta);

      // Decay pointer energy & velocity smoothly when mouse slows or leaves
      const decayRate = hasPointer ? 3.2 : 4.5;
      pointerSpeedNorm = THREE.MathUtils.damp(pointerSpeedNorm, 0, decayRate, dt);
      impulseStrength = THREE.MathUtils.damp(impulseStrength, 0, 5.5, dt);
      const velDamp = Math.exp(-3.8 * dt);
      _pointerVel.multiplyScalar(velDamp);

      if (reducedMotion) {
        pointerSpeedNorm = 0;
        impulseStrength = 0;
      }

      _camForward.copy(camera.position).normalize();
      const pointerSpeed = _pointerVel.length();
      const activeWake = hasPointer && (pointerSpeed > 0.25 || impulseStrength > 0.05);
      const influenceRadius = 3.8 + pointerSpeedNorm * 2.2;
      const influenceSq = influenceRadius * influenceRadius;

      if (playing && !reducedMotion) {
        orbitTime += dt;
      }
      if (!reducedMotion) {
        shaderTime += dt;
      }

      const simTime = orbitTime;
      const stiffness = 2.4;
      const damping = Math.exp(-2.85 * dt);
      let maxVelSq = 0;

      for (let i = 0; i < NODE_COUNT; i++) {
        const ix = i * 3;
        const iy = ix + 1;
        const iz = ix + 2;

        // Slowly orbiting harmonic equilibrium point in 3D space
        const rotAng = simTime * orbitRate[i];
        const cosA = Math.cos(rotAng);
        const sinA = Math.sin(rotAng);
        const ax0 = anchor[ix];
        const az0 = anchor[iz];
        const eqX = ax0 * cosA - az0 * sinA;
        const eqY = anchor[iy] + Math.sin(simTime * 0.7 + seed[i] * 6.28) * 0.28;
        const eqZ = ax0 * sinA + az0 * cosA;

        // Elastic restoring force back toward quantum orbital equilibrium
        let fx = (eqX - pos[ix]) * stiffness;
        let fy = (eqY - pos[iy]) * stiffness;
        let fz = (eqZ - pos[iz]) * stiffness;

        let targetEnergy = 0.04 + 0.05 * Math.sin(simTime * 1.4 + seed[i] * 9.0);

        if (activeWake && !reducedMotion) {
          _toNode.set(
            pos[ix] - _worldPointer.x,
            pos[iy] - _worldPointer.y,
            pos[iz] - _worldPointer.z
          );
          const dSq = _toNode.lengthSq();
          if (dSq < influenceSq) {
            const dist = Math.sqrt(dSq) + 0.001;
            const falloff = Math.pow(1 - dist / influenceRadius, 1.55);

            // 1) Drag wake in direction of 3D mouse velocity
            const wakeGain = 1.65 * falloff;
            fx += _pointerVel.x * wakeGain;
            fy += _pointerVel.y * wakeGain;
            fz += _pointerVel.z * wakeGain;

            // 2) Swirling Lorentz / curl eddy perpendicular to view & radial offset
            _swirl.crossVectors(_camForward, _toNode).normalize();
            const swirlForce = (2.8 + pointerSpeed * 0.55) * falloff;
            fx += _swirl.x * swirlForce;
            fy += _swirl.y * swirlForce;
            fz += _swirl.z * swirlForce;

            // 3) Click impulse spherical shockwave
            if (impulseStrength > 0.03) {
              const push = (10.5 * impulseStrength * falloff) / Math.max(0.55, dist);
              fx += _toNode.x * push;
              fy += _toNode.y * push;
              fz += _toNode.z * push;
            }

            targetEnergy = Math.max(
              targetEnergy,
              Math.min(1.0, falloff * (0.45 + pointerSpeedNorm * 0.9 + impulseStrength * 0.7))
            );
          }
        }

        if (!reducedMotion) {
          vel[ix] = (vel[ix] + fx * dt) * damping;
          vel[iy] = (vel[iy] + fy * dt) * damping;
          vel[iz] = (vel[iz] + fz * dt) * damping;

          pos[ix] += vel[ix] * dt;
          pos[iy] += vel[iy] * dt;
          pos[iz] += vel[iz] * dt;
        } else {
          pos[ix] = eqX;
          pos[iy] = eqY;
          pos[iz] = eqZ;
        }

        const velSq = vel[ix] * vel[ix] + vel[iy] * vel[iy] + vel[iz] * vel[iz];
        if (velSq > maxVelSq) maxVelSq = velSq;
        const speedExc = Math.min(1, Math.sqrt(velSq) * 0.16);
        const nextE = Math.max(targetEnergy, speedExc);
        energy[i] = THREE.MathUtils.damp(energy[i], nextE, nextE > energy[i] ? 14 : 3.2, dt);
      }

      hasKineticMotion = !reducedMotion && maxVelSq > 0.0025;
      posAttr.needsUpdate = true;
      energyAttr.needsUpdate = true;

      // Build dynamic quantum entanglement web connections
      const maxLinkDist = 2.05 + pointerSpeedNorm * 1.65;
      const maxLinkDistSq = maxLinkDist * maxLinkDist;
      let linkCount = 0;

      for (let i = 0; i < WEB_NODE_COUNT && linkCount < MAX_LINKS; i++) {
        const ax = pos[i * 3];
        const ay = pos[i * 3 + 1];
        const az = pos[i * 3 + 2];
        const ei = energy[i];

        for (let j = i + 1; j < WEB_NODE_COUNT && linkCount < MAX_LINKS; j++) {
          const bx = pos[j * 3];
          const by = pos[j * 3 + 1];
          const bz = pos[j * 3 + 2];
          const dx = bx - ax;
          const dy = by - ay;
          const dz = bz - az;
          const dSq = dx * dx + dy * dy + dz * dz;

          if (dSq < maxLinkDistSq) {
            const distFade = 1 - Math.sqrt(dSq) / maxLinkDist;
            const pairEnergy = Math.max(ei, energy[j]);
            const linkStrength = distFade * (0.14 + 0.86 * pairEnergy);

            // Skip ultra-faint ambient threads if link pool is getting full
            if (linkCount > MAX_LINKS * 0.65 && linkStrength < 0.14) continue;

            const baseVert = linkCount * vertsPerLink;
            for (let s = 0; s < SUB_SEGS; s++) {
              const t0 = s / SUB_SEGS;
              const t1 = (s + 1) / SUB_SEGS;
              const v0 = baseVert + s * 2;
              const v1 = v0 + 1;
              const p0 = v0 * 3;
              const p1 = v1 * 3;

              webPositions[p0] = ax + dx * t0;
              webPositions[p0 + 1] = ay + dy * t0;
              webPositions[p0 + 2] = az + dz * t0;

              webPositions[p1] = ax + dx * t1;
              webPositions[p1 + 1] = ay + dy * t1;
              webPositions[p1 + 2] = az + dz * t1;

              webEnergies[v0] = linkStrength;
              webEnergies[v1] = linkStrength;
            }
            linkCount++;
          }
        }
      }

      webGeo.setDrawRange(0, linkCount * vertsPerLink);
      webPosAttr.needsUpdate = true;
      webEnergyAttr.needsUpdate = true;

      const globalBoost = THREE.MathUtils.clamp(pointerSpeedNorm + impulseStrength * 0.6, 0, 1);
      stormMat.uniforms.uTime.value = shaderTime;
      stormMat.uniforms.uGlobalBoost.value = globalBoost;

      webMat.uniforms.uTime.value = shaderTime;
      webMat.uniforms.uGlobalBoost.value = globalBoost;
    },
    dispose() {
      stormGeo.dispose();
      stormMat.dispose();
      webGeo.dispose();
      webMat.dispose();
    },
  };
}
