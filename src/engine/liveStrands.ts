import * as THREE from 'three';
import { LIVE_MODELS, type LivePath, type LiveReading } from '../patterns/liveMath';
import type { PaletteConfig, PatternId } from '../patterns/types';
import { sampleGradient } from './builderShared';

export interface LiveFrame extends LiveReading {
  u: number;
  held: boolean;
  /** Fünf Punkte entlang der Kurve, der mittlere ist der verfolgte */
  table: LiveReading[];
  screen: { x: number; y: number; visible: boolean };
}
export type LiveListener = (frame: LiveFrame) => void;

const HEAD_COUNT = 36;
const TABLE_GAP = 0.012;
const GUIDE_POINTS = 4;
const wrap = (u: number) => ((u % 1) + 1) % 1;

/** Zeichnet die Fäden, die wandernden Lichter und die Hilfslinie eines Modells. */
export function createLiveStrands(id: PatternId, dense: boolean) {
  const model = LIVE_MODELS[id]!;
  const strandCount = dense ? model.strands : Math.round(model.strands * 0.55);
  const group = new THREE.Group();
  group.matrixAutoUpdate = false;

  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: {
      head: { value: 0 },
      closed: { value: model.closed ? 1 : 0 },
      tail: { value: model.tail ?? (model.closed ? 0.085 : 0.05) },
      pulses: { value: model.closed ? 3 : 1 },
      base: { value: model.base ?? (model.closed ? 0.13 : 0.07) },
      bright: { value: 0.85 },
    },
    vertexShader: `
      attribute vec3 tint;
      attribute vec2 along; // x: Stelle auf dem Faden, y: Versatz des Fadens
      varying vec3 vTint;
      varying float vU, vShift, vDepth;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        vec4 mid = modelViewMatrix * vec4(0., 0., 0., 1.);
        gl_Position = projectionMatrix * mv;
        vTint = tint; vU = along.x; vShift = along.y;
        vDepth = clamp(.5 + (mv.z - mid.z) / 7., 0., 1.);
      }`,
    fragmentShader: `
      uniform float head, closed, tail, pulses, base, bright;
      varying vec3 vTint;
      varying float vU, vShift, vDepth;
      void main() {
        float behind = head - vU + vShift;
        behind = closed > .5 ? fract(behind * pulses) / pulses : behind;
        float glow = behind < 0. ? 0. : exp(-behind / tail);
        float near = mix(.35, 1., vDepth);
        gl_FragColor = vec4(vTint * (.75 + .5 * glow), (base + bright * glow) * near);
        #include <colorspace_fragment>
      }`,
  });
  const lines = new THREE.LineSegments(new THREE.BufferGeometry(), material);
  lines.frustumCulled = false;
  group.add(lines);

  const headCount = model.heads === 'together' ? strandCount : HEAD_COUNT;
  const headGeometry = new THREE.BufferGeometry();
  const headPlaces = new THREE.BufferAttribute(new Float32Array(headCount * 3), 3);
  headPlaces.setUsage(THREE.DynamicDrawUsage);
  headGeometry.setAttribute('position', headPlaces);
  const headMaterial = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { tone: { value: new THREE.Color() }, height: { value: 1 } },
    vertexShader: `
      uniform float height;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(.17 * height * projectionMatrix[1][1] / max(.1, -2. * mv.z), 3., 26.);
      }`,
    fragmentShader: `
      uniform vec3 tone;
      void main() {
        float r = length(gl_PointCoord * 2. - 1.);
        float light = pow(max(0., 1. - r), 2.5);
        gl_FragColor = vec4(tone, light * .8);
        #include <colorspace_fragment>
      }`,
  });
  const heads = new THREE.Points(headGeometry, headMaterial);
  heads.frustumCulled = false;
  const viewport = new THREE.Vector4();
  heads.onBeforeRender = renderer => {
    headMaterial.uniforms.height.value = renderer.getCurrentViewport(viewport).w;
  };
  group.add(heads);

  const guideGeometry = new THREE.BufferGeometry();
  const guidePlaces = new THREE.BufferAttribute(new Float32Array(GUIDE_POINTS * 3), 3);
  guideGeometry.setAttribute('position', guidePlaces);
  const guideMaterial = new THREE.LineBasicMaterial({
    color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false, depthWrite: false,
  });
  const guide = new THREE.Line(guideGeometry, guideMaterial);
  guide.frustumCulled = false;
  guide.renderOrder = 2;
  group.add(guide);

  let path: LivePath;
  let key = '';
  let u = model.closed ? 0.04 : 0.12;
  let held = false;
  const spot = new THREE.Vector3();
  const color = new THREE.Color();

  function rebuild(values: Record<string, number>, palette: PaletteConfig) {
    path = model.build(values, strandCount);
    const { strands, samples, positions } = path;
    const tint = new Float32Array(positions.length);
    const along = new Float32Array(strands * samples * 2);
    const index = new Uint32Array(strands * (samples - 1) * 2);
    let n = 0;
    for (let j = 0; j < strands; j++) {
      sampleGradient(0.08 + 0.84 * (j / Math.max(1, strands - 1)), palette, color);
      // Leichter Farbwechsel quer zum Bündel, damit sich die Fäden unterscheiden
      color.offsetHSL(((j * 0.618) % 1 - 0.5) * 0.24, 0.12, 0);
      const shift = model.closed ? 0.05 * Math.sin(j * 1.7) : 0;
      for (let i = 0; i < samples; i++) {
        const v = j * samples + i;
        color.toArray(tint, v * 3);
        along[v * 2] = i / (samples - 1);
        along[v * 2 + 1] = shift;
        if (i) { index[n++] = v - 1; index[n++] = v; }
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
    geometry.setAttribute('along', new THREE.BufferAttribute(along, 2));
    geometry.setIndex(new THREE.BufferAttribute(index, 1));
    lines.geometry.dispose();
    lines.geometry = geometry;
    headMaterial.uniforms.tone.value.set(palette.core);
  }

  function placeHeads() {
    const { samples, positions, strands } = path;
    for (let k = 0; k < headCount; k++) {
      const strand = model.heads === 'together' ? k : (k * 7) % strands;
      const at = model.heads === 'together' ? u : wrap(u * (1 + (k % 3) * 0.5) + k / headCount);
      const f = at * (samples - 1);
      const i = Math.min(samples - 2, Math.floor(f));
      const a = (strand * samples + i) * 3;
      const m = f - i;
      headPlaces.setXYZ(k,
        positions[a] + (positions[a + 3] - positions[a]) * m,
        positions[a + 1] + (positions[a + 4] - positions[a + 1]) * m,
        positions[a + 2] + (positions[a + 5] - positions[a + 2]) * m);
    }
    headPlaces.needsUpdate = true;
  }

  return {
    id, group,
    /** Punkt festhalten und an eine Stelle setzen. null lässt ihn weiterlaufen. */
    hold(at: number | null) {
      held = at !== null;
      if (at !== null) u = Math.min(1, Math.max(0, at));
    },
    update(delta: number, playing: boolean, values: Record<string, number>, palette: PaletteConfig, home: THREE.Matrix4) {
      const next = Object.keys(values).filter(k => k !== 'speed').map(k => values[k]).join() + palette.id;
      if (next !== key) { key = next; rebuild(values, palette); }
      if (playing && !held) u = wrap(u + (delta * Math.max(0, values.speed ?? 1)) / model.seconds);
      material.uniforms.head.value = u;
      placeHeads();
      const points = path.read(u).guide;
      for (let i = 0; i < GUIDE_POINTS; i++) guidePlaces.setXYZ(i, ...points[Math.min(i, points.length - 1)]);
      guidePlaces.needsUpdate = true;
      group.matrix.copy(home);
      group.matrixWorldNeedsUpdate = true;
    },
    frame(camera: THREE.Camera, width: number, height: number): LiveFrame {
      const now = path.read(u);
      spot.set(...now.place).applyMatrix4(group.matrix).project(camera);
      return {
        ...now, u, held,
        table: [-2, -1, 0, 1, 2].map(k => {
          const at = u + k * TABLE_GAP;
          return path.read(model.closed ? wrap(at) : Math.min(1, Math.max(0, at)));
        }),
        screen: {
          x: (spot.x * 0.5 + 0.5) * width, y: (0.5 - spot.y * 0.5) * height,
          visible: Math.abs(spot.z) <= 1,
        },
      };
    },
    dispose() {
      for (const part of [lines, heads, guide]) part.geometry.dispose();
      material.dispose();
      headMaterial.dispose();
      guideMaterial.dispose();
    },
  };
}

export type LiveStrands = ReturnType<typeof createLiveStrands>;
