import * as THREE from 'three';

const VERT = /* glsl */ `
  attribute vec2 grid;
  varying vec2 vGrid;
  varying vec3 vNormalView;
  varying vec3 vToEye;
  varying vec3 vTint;
  varying float vAlpha;
  uniform vec3 uColor;

  void main() {
    vGrid = grid;
    vTint = uColor;
    vAlpha = 1.0;
    #if defined(USE_COLOR_ALPHA)
      vTint *= color.rgb;
      vAlpha = color.a;
    #elif defined(USE_COLOR)
      vTint *= color;
    #endif
    #ifdef USE_INSTANCING_COLOR
      vTint *= instanceColor;
    #endif
    vec4 local = vec4(position, 1.0);
    vec3 bent = normal;
    #ifdef USE_INSTANCING
      local = instanceMatrix * local;
      bent = mat3(instanceMatrix) * bent;
    #endif
    vec4 view = modelViewMatrix * local;
    vNormalView = normalMatrix * bent;
    vToEye = -view.xyz;
    gl_Position = projectionMatrix * view;
  }
`;

const FRAG = /* glsl */ `
  varying vec2 vGrid;
  varying vec3 vNormalView;
  varying vec3 vToEye;
  varying vec3 vTint;
  varying float vAlpha;
  uniform float uShow;
  uniform float uLight;
  uniform float uFill;
  uniform float uWidth;
  uniform float uGlass;

  // Weiche Linien an den ganzen Zahlen, überall gleich viele Pixel breit.
  // Wo sie enger als ihre Breite liegen, bleibt ihre mittlere Helligkeit.
  float lines(float at) {
    float step = max(fwidth(at), 1e-6);
    float wide = min(uWidth * step, 0.5);
    float off = abs(fract(at - 0.5) - 0.5);
    float line = 1.0 - smoothstep(wide * 0.5 - step * 0.5, wide * 0.5 + step * 0.75, off);
    return mix(line, wide, smoothstep(0.25, 0.7, step));
  }

  void main() {
    vec3 n = normalize(vNormalView);
    if (!gl_FrontFacing) n = -n;
    vec3 eye = normalize(vToEye);

    // Hauptlicht links oben, Aufhellung rechts, Grundlicht: nichts versinkt im Schwarz
    float key = max(0.0, dot(n, normalize(vec3(-0.5, 0.65, 0.65))));
    float soft = max(0.0, dot(n, normalize(vec3(0.75, -0.25, 0.5))));
    float edge = pow(1.0 - abs(dot(n, eye)), 3.0);
    vec3 light = vec3(0.42) + key * vec3(0.82, 0.76, 0.66) + soft * vec3(0.2, 0.26, 0.36);

    float mesh = max(lines(vGrid.x), lines(vGrid.y));
    vec3 col = vTint * light * mix(uFill, 1.0, mesh);
    col += vec3(0.32, 0.5, 0.72) * edge * mix(0.12, 0.4, mesh);
    gl_FragColor = vec4(col * uLight, vAlpha * uShow * mix(1.0, max(mesh, 0.07 + 0.4 * edge), uGlass));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Drahtgitter mit Licht: helle Linien auf einer dunklen Fläche, die Verdecktes
 * verdeckt. Mit `glass` bleibt zwischen den Linien nur ein Hauch davon. Die Geometrie bringt im Attribut `grid` mit, wo die Linien laufen.
 */
export class WireMaterial extends THREE.ShaderMaterial {
  constructor(options: { width: number; fill: number; vertexColors?: boolean; color?: string; glass?: boolean; side?: THREE.Side }) {
    super({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms: {
        uColor: { value: new THREE.Color(options.color ?? '#ffffff') },
        uShow: { value: 1 }, uLight: { value: 1 }, uFill: { value: options.fill }, uWidth: { value: options.width },
        uGlass: { value: options.glass ? 1 : 0 },
      },
      vertexColors: options.vertexColors ?? false,
      side: options.side ?? THREE.DoubleSide,
      transparent: true,
    });
  }

  /** Einblenden: 0 unsichtbar, 1 ganz da */
  set show(value: number) { this.uniforms.uShow.value = value; }
  set light(value: number) { this.uniforms.uLight.value = value; }
  set fill(value: number) { this.uniforms.uFill.value = value; }
}

/** Weiches Licht hinter der Form, damit sie sich vom Schwarz abhebt */
export function createBackdrop(): THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial> {
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 vAt; void main() { vAt = position.xy; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */ `
      varying vec2 vAt;
      uniform float uAspect;
      uniform vec2 uCenter;
      uniform vec3 uTone;
      void main() {
        vec2 at = (vAt - uCenter) * vec2(max(uAspect, 0.7), 1.0);
        float glow = exp(-dot(at, at) * 1.1);
        vec3 col = mix(vec3(0.0018, 0.0026, 0.005), uTone, glow);
        // Feines Rauschen gegen sichtbare Stufen
        col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.0012;
        gl_FragColor = vec4(max(col, 0.0), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    uniforms: { uAspect: { value: 1 }, uCenter: { value: new THREE.Vector2(0, 0.18) }, uTone: { value: new THREE.Color() } },
    depthTest: false, depthWrite: false,
  }));
  backdrop.frustumCulled = false;
  backdrop.renderOrder = -100;
  return backdrop;
}
