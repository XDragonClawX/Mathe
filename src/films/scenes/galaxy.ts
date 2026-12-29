import * as THREE from 'three';
import { GOLDEN_GROWTH } from '../fibonacciSquares';
import { GALAXY_GROWTH } from '../growth';
import { CUE } from '../pointToGalaxy';
import { linear, mix, pulse, ramp } from '../types';
import { disposeGroup, FilmLine, SpiralOverlay, type FilmPart } from './shared';
import { armAngle, swirlGeometry } from './swirl';
import { WireMaterial } from './wire';

const ARMS = 2;
const STARS = typeof navigator!=='undefined' && navigator.hardwareConcurrency<=4?4200:9600;
const EDGE = 0.94;
/** Platz der Erde: weit draußen am Rand eines Arms */
const HOME = { r: 0.56, a: armAngle(0.56, GALAXY_GROWTH) + 0.35 };

function discGeometry(): THREE.BufferGeometry {
  const warm = new THREE.Color('#ffdca0'), cool = new THREE.Color('#7f9dff'), gap = new THREE.Color('#4a4f9a');
  const c = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  return swirlGeometry({
    growth: GALAXY_GROWTH,
    arms: ARMS,
    shape: (r, arm) => {
      const bulge = Math.exp(-((r / 0.13) ** 2));
      const band = smooth(arm, 0.35, 1);
      c.lerpColors(gap, cool, band).lerp(warm, Math.min(1, bulge + 0.35 * (1 - smooth(r, 0.1, 0.45))));
      return {
        z: 0.09 * bulge + 0.025 * band * (1 - r),
        color: c,
        alpha: Math.max(bulge, 0.16 + 0.6 * band) * (1 - smooth(r, 0.62, 1)),
      };
    },
  });
}

function starField(uniforms: { light: { value: number }; pixels: { value: number } }): THREE.Points {
  const place = new Float32Array(STARS * 3), tint = new Float32Array(STARS * 3), size = new Float32Array(STARS);
  // Fester Zufall, damit jeder Durchlauf gleich aussieht
  let seed = 11;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const spread = () => (random() + random() + random()) / 1.5 - 1;
  const warm = new THREE.Color('#ffd9a0'), cool = new THREE.Color('#a9c4ff'), rose = new THREE.Color('#ff9fb8');
  const c = new THREE.Color();
  for (let i = 0; i < STARS; i++) {
    const inBulge = i % 5 === 0;
    const r = inBulge ? 0.16 * Math.abs(spread()) + 0.005 : 0.1 + 0.88 * random() ** 0.8;
    const loose = i % 7 === 0 ? 1.3 : 0.34;
    const a = inBulge ? random() * Math.PI * 2
      : armAngle(r, GALAXY_GROWTH) + (i % ARMS) * ((Math.PI * 2) / ARMS) + spread() * loose;
    place.set([r * Math.cos(a), r * Math.sin(a), spread() * (inBulge ? 0.09 * Math.exp(-r * 8) : 0.045) + 0.02], i * 3);
    c.lerpColors(warm, cool, inBulge ? 0 : linear(r, 0.1, 0.5));
    if (!inBulge && i % 17 === 0) c.copy(rose);
    c.toArray(tint, i * 3);
    size[i] = 0.65 + 3.2 * random() ** 6;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(place, 3));
  geometry.setAttribute('tint', new THREE.BufferAttribute(tint, 3));
  geometry.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const stars = new THREE.Points(geometry, new THREE.ShaderMaterial({
    uniforms,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */`
      attribute vec3 tint;
      attribute float size;
      uniform float pixels;
      varying vec3 vTint;
      void main() {
        vTint = tint;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = size * pixels;
      }`,
    fragmentShader: /* glsl */`
      uniform float light;
      varying vec3 vTint;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vTint, light * smoothstep(0.5, 0.08, d));
      }`,
  }));
  stars.frustumCulled = false;
  stars.renderOrder = 1;
  return stars;
}

export function createGalaxy(): FilmPart {
  const group = new THREE.Group();
  const tilt = new THREE.Group();
  const spin = new THREE.Group();
  group.add(tilt);
  tilt.add(spin);

  const material = new WireMaterial({ width: 1.1, fill: 0.2, vertexColors: true });
  material.depthWrite = false;
  const disc = new THREE.Mesh(discGeometry(), material);
  const uniforms = { light: { value: 1 }, pixels: { value: 2 } };
  const stars = starField(uniforms);
  // Two braided dust lanes follow the logarithmic arms at slightly different depths.
  const lanes=Array.from({length:10},(_,i)=>{
    const line=new FilmLine(Array.from({length:241},(_,j)=>{
      const r=0.09+0.86*j/240;
      const a=armAngle(r,GALAXY_GROWTH)+Math.PI*(i%2)+0.34+0.022*i+0.015*Math.sin(j/9+i);
      return [r*Math.cos(a),r*Math.sin(a),0.043+0.004*i];
    }).flat(),i%3===0?'#687caa':'#201733',i%3===0?1:2.6);
    line.mesh.renderOrder=2;
    spin.add(line.mesh);
    return line;
  });
  const spiral = new SpiralOverlay();

  const circle: number[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    circle.push(0.03 * Math.cos(a), 0.03 * Math.sin(a), 0);
  }
  const home = new FilmLine(circle, '#ffffff', 2);
  home.mesh.position.set(HOME.r * Math.cos(HOME.a), HOME.r * Math.sin(HOME.a), 0.03);
  home.mesh.renderOrder = 4;
  spin.add(disc, stars, spiral.mesh, home.mesh);
  const at = new THREE.Vector3();

  return {
    group,
    update(t, view, hand) {
      const near = ramp(t, CUE.toGalaxy, CUE.galaxy);
      const show = ramp(t, CUE.toGalaxy + 0.5, CUE.galaxy - 1.2);
      const away = ramp(t, CUE.comparison, CUE.comparison+2);
      const fade = 1 - ramp(t, 129, 129.85);
      group.visible = show > 0.001 && fade > 0.001;
      if (!group.visible) return;
      material.show = show * fade;
      lanes.forEach(line=>line.show(1,0.42*show*fade));
      material.light = mix(1, 0.4, away);
      uniforms.light.value = 0.8 * show * fade;
      uniforms.pixels.value = 1.5 * Math.min(2, globalThis.devicePixelRatio || 1) * mix(1, 0.6, away);

      const fit = Math.min(view.w * 0.44, view.h * 0.31);
      const scale = fit * Math.exp((view.reduced?0.4:3) * (1 - near) - (view.reduced?0.4:4.4) * away);
      spin.scale.setScalar(scale);
      spin.rotation.z = (view.reduced?0:-0.036) * (t - CUE.toGalaxy);
      const flat = pulse(t, CUE.galaxy - 1.5, CUE.galaxySpiral + 0.4, CUE.comparison - 0.6, CUE.comparison+2 - 1);
      tilt.rotation.set((view.reduced?0:-1.22) * (1 - flat), 0, 0);

      // Die Erde sitzt in der Bildmitte, bis die ganze Galaxie zu sehen ist
      const settle = ramp(t, CUE.toGalaxy + 2.2, CUE.galaxy);
      const a = HOME.a + spin.rotation.z;
      at.set(HOME.r * Math.cos(a), HOME.r * Math.sin(a), 0.03).multiplyScalar(-scale * (1 - settle));
      spin.position.copy(at);
      group.position.z = -2.4 * (1 - near);
      home.show(1, pulse(t, CUE.galaxy - 2.2, CUE.galaxy - 1.2, CUE.galaxyDrawn - 0.8, CUE.galaxyDrawn));

      const growth = mix(hand ?? GOLDEN_GROWTH, GALAXY_GROWTH, ramp(t, CUE.galaxyRefit, CUE.galaxyRefitEnd));
      spiral.bend(growth, GALAXY_GROWTH, armAngle(EDGE, GALAXY_GROWTH), EDGE, 0.03);
      spiral.show(
        ramp(t, CUE.galaxySpiral, CUE.galaxyDrawn),
        linear(t, CUE.galaxySpiral, CUE.galaxySpiral + 0.3) * (1 - ramp(t, CUE.comparison - 0.8, CUE.comparison + 0.4))
      );
    },
    dispose: () => disposeGroup(group),
  };
}
