import * as THREE from 'three';
import { CUE } from '../pointToGalaxy';
import { pulse, ramp } from '../types';
import { disposeGroup, FilmLine, type FilmPart } from './shared';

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
  const ray = new FilmLine(Array.from({length:81},(_,i)=>[i/80,0,0]).flat(),'#ffd279',3);
  const ring = new FilmLine(Array.from({length:97},(_,i)=>[Math.cos(i*Math.PI/48),Math.sin(i*Math.PI/48),0]).flat(),'#ffc565',1.5);
  group.add(dust, point,ray.mesh,ring.mesh);

  return {
    group,
    update(t,view) {
      const k=ramp(t,3.3,7);
      const size=Math.min(view.w*0.8,view.h*0.54)*0.45;
      const a=view.reduced?0:0.18;
      const x=-size*0.5*(Math.cos(a)-Math.sin(a)), y=-size*0.5*(Math.cos(a)+Math.sin(a));
      ray.mesh.position.set(x*k,y*k,0);
      ray.mesh.rotation.z=a;
      ray.mesh.scale.setScalar(size);
      ray.show(k,1-ramp(t,7,7.6));
      point.position.set((x+size*Math.cos(a))*k*(1-ramp(t,7.6,9)),(y+size*Math.sin(a))*k*(1-ramp(t,7.6,9)),0);
      ring.mesh.scale.setScalar(0.01+2*ramp(t,1.3,3.9));
      ring.show(1,pulse(t,1.3,1.7,1.8,3.9));
      uniforms.light.value=0.75*ramp(t,0,5)*(1-0.72*ramp(t,129,130));

      // Das Herauszoomen der Szenen, in natürlichen Logarithmen
      uniforms.zoom.value = 4 * ramp(t, CUE.squares, CUE.squaresEnd)
        + 3.2 * (ramp(t, CUE.toShell, CUE.shell) + ramp(t, CUE.toStorm, CUE.storm) + ramp(t, CUE.toEarth, CUE.earth)
          + ramp(t, CUE.toGalaxy, CUE.galaxy) + ramp(t, CUE.toPoint, CUE.point)) + t * 0.012;
      if(view.reduced)uniforms.zoom.value=0;
      uniforms.scale.value = Math.min(2, window.devicePixelRatio || 1);
      // Der Punkt vom Anfang ist auch der Punkt am Ende
      const glow = pulse(t, 0.2, 1.8, CUE.squares, CUE.squares + 0.5) + pulse(t, CUE.point - 1, CUE.point,146.2,147.2);
      point.visible = glow > 0.001;
      point.scale.setScalar(Math.max(0.0001, 0.055 * glow * (1 + 0.08 * Math.sin(t * 3))));
    },
    dispose: () => disposeGroup(group),
  };
}
