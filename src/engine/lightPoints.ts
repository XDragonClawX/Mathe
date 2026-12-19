import * as THREE from 'three';

/** One vertex per sample. The halo fades within the point, without transparent sphere faces. */
export function lightPoints(capacity: number, style: 'star' | 'sample' | 'dust') {
  const geometry = new THREE.BufferGeometry();
  const positions = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
  const colors = new THREE.BufferAttribute(new Float32Array(capacity * 3), 3);
  const sizes = new THREE.BufferAttribute(new Float32Array(capacity * 2), 2);
  geometry.setAttribute('position', positions);
  geometry.setAttribute('tint', colors);
  geometry.setAttribute('sizePhase', sizes);
  const falloff = {
    star: '0.24 * halo + 0.98 * center',
    sample: '0.235 * halo + 0.59 * center',
    dust: '0.14 * halo',
  };
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, clipping: true,
    uniforms: {
      height: { value: 1 }, time: { value: 0 }, pulse: { value: style === 'sample' ? 0.13 : 0 },
    },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      attribute vec3 tint;
      attribute vec2 sizePhase;
      uniform float height, time, pulse;
      varying vec3 vTint;
      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.);
        gl_Position = projectionMatrix * mvPosition;
        #include <clipping_planes_vertex>
        float shimmer = 1. + pulse * sin(time * 2.1 + sizePhase.y);
        float pixelScale = height * projectionMatrix[1][1] / max(0.1, -2. * mvPosition.z);
        gl_PointSize = clamp(sizePhase.x * pixelScale * shimmer, 2., 80.);
        vTint = tint * shimmer;
      }`,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      varying vec3 vTint;
      void main() {
        #include <clipping_planes_fragment>
        vec2 p = gl_PointCoord * 2. - 1.;
        float r2 = dot(p,p);
        float halo = pow(max(0., 1. - r2), 3.);
        float center = exp(-32. * r2);
        gl_FragColor = vec4(vTint, ${falloff[style]});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const points = new THREE.Points(geometry, material);
  const viewport = new THREE.Vector4();
  points.onBeforeRender = renderer => {
    material.uniforms.height.value = renderer.getCurrentViewport(viewport).w;
  };
  return {
    points,
    set(i: number, x: number, y: number, z: number, color: THREE.Color, diameter: number, phase = 0) {
      positions.setXYZ(i, x, y, z);
      colors.setXYZ(i, color.r, color.g, color.b);
      sizes.setXY(i, diameter, phase);
    },
    finish(count: number) {
      geometry.setDrawRange(0, count);
      positions.needsUpdate = colors.needsUpdate = sizes.needsUpdate = true;
      geometry.computeBoundingSphere();
    },
    animate(time: number) {
      material.uniforms.time.value = time;
    },
  };
}
