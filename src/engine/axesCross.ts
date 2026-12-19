import * as THREE from 'three';

export const AXIS_COLORS = {
  x: '#f06060',
  y: '#4fd18b',
  z: '#5aa2ff',
} as const;

const AXIS_GRADIENTS: Record<
  'x' | 'y' | 'z',
  {
    origin: string;
    mid: string;
    posEnd: string;
    negMid: string;
    negEnd: string;
  }
> = {
  x: {
    origin: '#f2c4c4',
    mid: AXIS_COLORS.x,
    posEnd: '#ff9b7a',
    negMid: '#9c3f58',
    negEnd: '#2e1a2c',
  },
  y: {
    origin: '#c4f0d8',
    mid: AXIS_COLORS.y,
    posEnd: '#7cf2c8',
    negMid: '#2b7d72',
    negEnd: '#142a30',
  },
  z: {
    origin: '#c4dcf8',
    mid: AXIS_COLORS.z,
    posEnd: '#89d4ff',
    negMid: '#3a5fa8',
    negEnd: '#151e38',
  },
};

export interface AxesCross {
  group: THREE.Group;
  dispose: () => void;
}

const GRADIENT_VERTEX_SHADER = /* glsl */ `
  varying float vT;
  void main() {
    vT = uv.y;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const POSITIVE_SHAFT_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorOrigin;
  uniform vec3 uColorMid;
  uniform vec3 uColorEnd;
  varying float vT;

  void main() {
    float t = clamp(vT, 0.0, 1.0);
    vec3 col = t < 0.28
      ? mix(uColorOrigin, uColorMid, smoothstep(0.0, 0.28, t))
      : mix(uColorMid, uColorEnd, smoothstep(0.45, 1.0, t));
    float alpha = mix(0.62, 0.96, smoothstep(0.0, 0.35, t));
    gl_FragColor = vec4(col, alpha);
  }
`;

const POSITIVE_CONE_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorBase;
  uniform vec3 uColorTip;
  varying float vT;

  void main() {
    float t = clamp(vT, 0.0, 1.0);
    vec3 col = mix(uColorBase, uColorTip, smoothstep(0.0, 1.0, t));
    float alpha = mix(0.95, 0.88, smoothstep(0.65, 1.0, t));
    gl_FragColor = vec4(col, alpha);
  }
`;

const NEGATIVE_SHAFT_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorStart;
  uniform vec3 uColorMid;
  uniform vec3 uColorEnd;
  varying float vT;

  void main() {
    float t = clamp(vT, 0.0, 1.0);
    vec3 col = t < 0.52
      ? mix(uColorStart, uColorMid, smoothstep(0.0, 0.52, t))
      : mix(uColorMid, uColorEnd, smoothstep(0.45, 1.0, t));
    float alpha = 0.52 * pow(1.0 - t, 1.65);
    gl_FragColor = vec4(col, alpha);
  }
`;

function createGradientMaterial(
  fragmentShader: string,
  uniforms: Record<string, THREE.IUniform>
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader: GRADIENT_VERTEX_SHADER,
    fragmentShader,
    uniforms,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
}

function createTextSprite(
  text: string,
  colorHex: string,
  height: number,
  options: {
    opacity?: number;
    fontWeight?: number;
    fontSize?: number;
    strokeWidth?: number;
    renderOrder?: number;
  } = {},
  textureCache: Map<string, THREE.CanvasTexture>
): { sprite: THREE.Sprite; dispose: () => void } {
  const {
    opacity = 1,
    fontWeight = 600,
    fontSize = 48,
    strokeWidth = 9,
    renderOrder = 21,
  } = options;
  const cacheKey = `${text}|${colorHex}|${fontWeight}|${fontSize}|${strokeWidth}`;
  let texture = textureCache.get(cacheKey);
  if (!texture) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = `${fontWeight} ${fontSize}px "IBM Plex Mono", ui-monospace, monospace`;
    ctx.font = font;
    const width = Math.max(64, Math.ceil(ctx.measureText(text).width) + 28);
    const canvasHeight = Math.max(64, Math.ceil(fontSize * 1.65));
    canvas.width = width;
    canvas.height = canvasHeight;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.88)';
    ctx.strokeText(text, width / 2, canvasHeight / 2 + 1);
    ctx.fillStyle = colorHex;
    ctx.fillText(text, width / 2, canvasHeight / 2 + 1);

    texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    textureCache.set(cacheKey, texture);
  }

  const img = texture.image as HTMLCanvasElement;
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set((height * img.width) / img.height, height, 1);
  sprite.renderOrder = renderOrder;

  return {
    sprite,
    dispose: () => {
      material.dispose();
    },
  };
}

/**
 * Erstellt ein klares 3D-Achsenkreuz am Ursprung (0, 0, 0) mit farblichen
 * Markierungen für X (Rot), Y (Grün) und Z (Blau), sanften Farbverläufen an
 * positiven und negativen Achsenden sowie dezenten numerischen Markierungen.
 */
export function createAxesCross(length = 4.2): AxesCross {
  const group = new THREE.Group();
  group.name = 'phi-axes-cross';
  const disposables: Array<{ dispose: () => void }> = [];
  const textureCache = new Map<string, THREE.CanvasTexture>();

  const axes: Array<{
    key: 'x' | 'y' | 'z';
    label: string;
    color: string;
    dir: THREE.Vector3;
    posQuat: THREE.Quaternion;
    negQuat: THREE.Quaternion;
    tickDir: THREE.Vector3;
    labelOffsetDir: THREE.Vector3;
  }> = [
    {
      key: 'x',
      label: 'X',
      color: AXIS_COLORS.x,
      dir: new THREE.Vector3(1, 0, 0),
      posQuat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(1, 0, 0)
      ),
      negQuat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(-1, 0, 0)
      ),
      tickDir: new THREE.Vector3(0, 1, 0),
      labelOffsetDir: new THREE.Vector3(0, -1, 0),
    },
    {
      key: 'y',
      label: 'Y',
      color: AXIS_COLORS.y,
      dir: new THREE.Vector3(0, 1, 0),
      posQuat: new THREE.Quaternion(),
      negQuat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, -1, 0)
      ),
      tickDir: new THREE.Vector3(1, 0, 0),
      labelOffsetDir: new THREE.Vector3(-1, 0, 0),
    },
    {
      key: 'z',
      label: 'Z',
      color: AXIS_COLORS.z,
      dir: new THREE.Vector3(0, 0, 1),
      posQuat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, 1)
      ),
      negQuat: new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3(0, 0, -1)
      ),
      tickDir: new THREE.Vector3(0, 1, 0),
      labelOffsetDir: new THREE.Vector3(0, -1, 0),
    },
  ];

  const shaftLength = length - 0.12;
  const posShaftGeo = new THREE.CylinderGeometry(0.024, 0.017, shaftLength, 12, 1, false);
  const negShaftGeo = new THREE.CylinderGeometry(0.006, 0.016, length, 10, 1, false);
  const coneGeo = new THREE.ConeGeometry(0.08, 0.26, 16);
  const originGeo = new THREE.SphereGeometry(0.056, 16, 12);
  disposables.push(posShaftGeo, negShaftGeo, coneGeo, originGeo);

  const originMat = new THREE.MeshBasicMaterial({
    color: '#e8edf5',
    transparent: true,
    opacity: 0.9,
    toneMapped: false,
  });
  const originDot = new THREE.Mesh(originGeo, originMat);
  group.add(originDot);
  disposables.push(originMat);

  // Vertex-colored unit tick marks and soft core hairline along negative arms
  const linePositions: number[] = [];
  const lineColors: number[] = [];
  const tmpColor = new THREE.Color();
  const cOrigin = new THREE.Color();
  const cMid = new THREE.Color();
  const cPosEnd = new THREE.Color();
  const cNegMid = new THREE.Color();
  const cNegEnd = new THREE.Color();

  const pushSegment = (
    a: THREE.Vector3,
    b: THREE.Vector3,
    colorA: THREE.Color,
    colorB: THREE.Color,
    alphaA: number,
    alphaB = alphaA
  ) => {
    linePositions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    lineColors.push(
      colorA.r,
      colorA.g,
      colorA.b,
      alphaA,
      colorB.r,
      colorB.g,
      colorB.b,
      alphaB
    );
  };

  const p0 = new THREE.Vector3();
  const p1 = new THREE.Vector3();
  const tickHalf = 0.09;
  const softWhite = new THREE.Color('#eef2f7');
  const negSteps = 16;

  for (const axis of axes) {
    const grad = AXIS_GRADIENTS[axis.key];
    cOrigin.set(grad.origin);
    cMid.set(grad.mid);
    cPosEnd.set(grad.posEnd);
    cNegMid.set(grad.negMid);
    cNegEnd.set(grad.negEnd);
    const numColorHex = `#${cMid.clone().lerp(softWhite, 0.42).getHexString()}`;

    // Positive shaft with smooth origin -> mid -> bright highlight gradient
    const posShaftMat = createGradientMaterial(POSITIVE_SHAFT_FRAGMENT_SHADER, {
      uColorOrigin: { value: cOrigin.clone() },
      uColorMid: { value: cMid.clone() },
      uColorEnd: { value: cPosEnd.clone() },
    });
    disposables.push(posShaftMat);

    const posShaft = new THREE.Mesh(posShaftGeo, posShaftMat);
    posShaft.position.copy(axis.dir).multiplyScalar(shaftLength * 0.5);
    posShaft.quaternion.copy(axis.posQuat);
    group.add(posShaft);

    // Positive arrowhead cone seamlessly matching shaft tip into soft glow hue
    const coneMat = createGradientMaterial(POSITIVE_CONE_FRAGMENT_SHADER, {
      uColorBase: { value: cMid.clone().lerp(cPosEnd, 0.72) },
      uColorTip: { value: cPosEnd.clone().lerp(softWhite, 0.35) },
    });
    disposables.push(coneMat);

    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.copy(axis.dir).multiplyScalar(length);
    cone.quaternion.copy(axis.posQuat);
    group.add(cone);

    // Negative tapered shaft with smooth hue shift & soft fade-out toward -L
    const negShaftMat = createGradientMaterial(NEGATIVE_SHAFT_FRAGMENT_SHADER, {
      uColorStart: { value: cMid.clone().lerp(cOrigin, 0.2) },
      uColorMid: { value: cNegMid.clone() },
      uColorEnd: { value: cNegEnd.clone() },
    });
    disposables.push(negShaftMat);

    const negShaft = new THREE.Mesh(negShaftGeo, negShaftMat);
    negShaft.position.copy(axis.dir).multiplyScalar(-length * 0.5);
    negShaft.quaternion.copy(axis.negQuat);
    group.add(negShaft);

    // Multi-stop hairline reinforcement along negative arm for crisp sub-pixel fade
    const segColorA = new THREE.Color();
    const segColorB = new THREE.Color();
    for (let s = 0; s < negSteps; s++) {
      const t0 = s / negSteps;
      const t1 = (s + 1) / negSteps;
      p0.copy(axis.dir).multiplyScalar(-length * t0);
      p1.copy(axis.dir).multiplyScalar(-length * t1);
      if (t0 < 0.5) segColorA.copy(cMid).lerp(cNegMid, t0 * 2);
      else segColorA.copy(cNegMid).lerp(cNegEnd, (t0 - 0.5) * 2);
      if (t1 < 0.5) segColorB.copy(cMid).lerp(cNegMid, t1 * 2);
      else segColorB.copy(cNegMid).lerp(cNegEnd, (t1 - 0.5) * 2);
      const a0 = 0.42 * Math.pow(1 - t0, 1.55);
      const a1 = 0.42 * Math.pow(1 - t1, 1.55);
      pushSegment(p0, p1, segColorA, segColorB, a0, a1);
    }

    // Unit ticks & subtle numeric labels on positive & negative arms
    const maxTick = Math.floor(length - 0.5);
    for (let i = 1; i <= maxTick; i++) {
      const u = i / length;
      tmpColor.copy(cMid).lerp(cPosEnd, Math.max(0, (u - 0.3) / 0.7));
      p0.copy(axis.dir).multiplyScalar(i).addScaledVector(axis.tickDir, -tickHalf);
      p1.copy(axis.dir).multiplyScalar(i).addScaledVector(axis.tickDir, tickHalf);
      pushSegment(p0, p1, tmpColor, tmpColor, 0.76);

      const posLabel = createTextSprite(
        String(i),
        numColorHex,
        0.24,
        { opacity: 0.78, fontWeight: 500, fontSize: 44, strokeWidth: 8, renderOrder: 20 },
        textureCache
      );
      posLabel.sprite.position
        .copy(axis.dir)
        .multiplyScalar(i)
        .addScaledVector(axis.labelOffsetDir, 0.27);
      group.add(posLabel.sprite);
      disposables.push(posLabel);

      tmpColor.copy(cMid).lerp(cNegMid, Math.min(1, u * 1.15));
      p0.copy(axis.dir).multiplyScalar(-i).addScaledVector(axis.tickDir, -tickHalf * 0.78);
      p1.copy(axis.dir).multiplyScalar(-i).addScaledVector(axis.tickDir, tickHalf * 0.78);
      pushSegment(p0, p1, tmpColor, tmpColor, Math.max(0.14, 0.38 - i * 0.07));

      const negNumColorHex = `#${tmpColor.clone().lerp(softWhite, 0.45).getHexString()}`;
      const negLabel = createTextSprite(
        `−${i}`,
        negNumColorHex,
        0.22,
        {
          opacity: Math.max(0.28, 0.5 - i * 0.06),
          fontWeight: 500,
          fontSize: 44,
          strokeWidth: 8,
          renderOrder: 20,
        },
        textureCache
      );
      negLabel.sprite.position
        .copy(axis.dir)
        .multiplyScalar(-i)
        .addScaledVector(axis.labelOffsetDir, 0.27);
      group.add(negLabel.sprite);
      disposables.push(negLabel);
    }

    // Color-coded letter marker matched to the bright positive tip gradient
    const label = createTextSprite(
      axis.label,
      grad.posEnd,
      0.46,
      { opacity: 0.96, fontWeight: 700, fontSize: 58, strokeWidth: 11, renderOrder: 21 },
      textureCache
    );
    label.sprite.position.copy(axis.dir).multiplyScalar(length + 0.44);
    group.add(label.sprite);
    disposables.push(label);

    // Subtle negative axis marker harmonized with the cool faded negative end
    const negLabelColorHex = `#${cNegMid.clone().lerp(softWhite, 0.22).getHexString()}`;
    const negAxisLabel = createTextSprite(
      `−${axis.label}`,
      negLabelColorHex,
      0.3,
      { opacity: 0.48, fontWeight: 600, fontSize: 48, strokeWidth: 9, renderOrder: 20 },
      textureCache
    );
    negAxisLabel.sprite.position.copy(axis.dir).multiplyScalar(-(length + 0.32));
    group.add(negAxisLabel.sprite);
    disposables.push(negAxisLabel);
  }

  const linesGeo = new THREE.BufferGeometry();
  linesGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(linePositions, 3)
  );
  linesGeo.setAttribute(
    'color',
    new THREE.Float32BufferAttribute(lineColors, 4)
  );
  const linesMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  group.add(new THREE.LineSegments(linesGeo, linesMat));
  disposables.push(linesGeo, linesMat);

  return {
    group,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      textureCache.forEach((tex) => tex.dispose());
      textureCache.clear();
    },
  };
}
