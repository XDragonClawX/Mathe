import * as THREE from 'three';
import { CUE } from '../pointToGalaxy';
import { pulse, ramp } from '../types';
import { disposeGroup, type FilmPart } from './shared';

const COUNT = 420;

/** Leuchtender Anfangspunkt und Staub, der beim Herauszoomen nach innen zieht */
export function createDust(): FilmPart {
  const group = new THREE.Group();
  const place = new Float32Array(COUNT * 3);
  const look = new Float32Array(COUNT * 2);
  // Fester Zufall, damit jeder Durchlauf gleich aussieht
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < COUNT; i++) {
    const a = random() * Math.PI * 2;
    place.set([Math.cos(a), Math.sin(a), random()], i * 3);
    look.set([0.5 + random() ** 4 * 2.4, random()], i * 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geometry.setAttribute('look', new THREE.BufferAttribute(look, 2));
  const uniforms = { zoom: { value: 0 }, scale: { value: 1 }, light: { value: 1 } };
  const dust = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: /* glsl */`
      attribute vec2 look;
      uniform float zoom;
      uniform float scale;
      varying float vAlpha;
      varying float vTint;
      void main() {
        float f = fract(position.z - zoom * 0.16);
        float r = 0.5 * exp(f * 3.4);
        vAlpha = smoothstep(0.0, 0.3, f) * smoothstep(1.0, 0.85, f) * (0.2 + 0.5 * look.y);
        vTint = look.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position.xy * r, -5.0, 1.0);
        gl_PointSize = look.x * 2.2 * scale;
      }`,
    fragmentShader: /* glsl */`
      uniform float light;
      varying float vAlpha;
      varying float vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        vec3 tint = mix(vec3(0.55, 0.7, 1.0), vec3(1.0, 0.8, 0.5), step(0.55, vTint));
        gl_FragColor = vec4(tint, vAlpha * light * smoothstep(0.5, 0.1, d));
      }`,
  }));
  dust.frustumCulled = false;
  dust.renderOrder = -10;

  const point = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 16),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.7, 2.1) })
  );
  group.add(dust, point);

  return {
    group,
    update(t) {
      // Das Herauszoomen der Szenen, in natürlichen Logarithmen
      uniforms.zoom.value = 4 * ramp(t, CUE.squares, CUE.squaresEnd)
        + 3.2 * (ramp(t, CUE.toShell, CUE.shell) + ramp(t, CUE.toStorm, CUE.storm) + ramp(t, CUE.toEarth, CUE.earth)
          + ramp(t, CUE.toGalaxy, CUE.galaxy) + ramp(t, CUE.toPoint, CUE.point)) + t * 0.012;
      uniforms.scale.value = Math.min(2, window.devicePixelRatio || 1);
      // Der Punkt vom Anfang ist auch der Punkt am Ende
      const glow = pulse(t, 0.2, 1.8, CUE.squares, CUE.squares + 2.4) + ramp(t, CUE.point - 1.6, CUE.point);
      point.visible = glow > 0.001;
      point.scale.setScalar(Math.max(0.0001, 0.055 * glow * (1 + 0.08 * Math.sin(t * 3))));
    },
    dispose: () => disposeGroup(group),
  };
}
