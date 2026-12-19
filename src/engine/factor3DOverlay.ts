import * as THREE from 'three';
import { factorizePrimePowers } from '../audio/primeHarmony';
import {
  isPrimeSimple,
  primeFactorHex,
  TWIN_GOLD_HEX,
} from '../patterns/primeFilter';

export type FactorOverlayMode = 'factors' | 'divisors';

export interface FactorOverlayConfig {
  position: [number, number, number];
  value: number;
  mode: FactorOverlayMode;
  accentHex: string;
}

export interface FactorBarHit {
  barValue: number;
  label: string;
  isPrime: boolean;
  mode: FactorOverlayMode;
}

function getDivisorsLimited(n: number, maxBars = 16): number[] {
  const out: number[] = [];
  const lim = Math.floor(Math.sqrt(n));
  for (let d = 1; d <= lim; d++) {
    if (n % d === 0) {
      out.push(d);
      if (d !== n / d) out.push(n / d);
    }
  }
  out.sort((a, b) => a - b);
  if (out.length <= maxBars) return out;
  // Keep 1, evenly sampled interior divisors, and n itself
  const picked: number[] = [out[0]];
  const step = (out.length - 1) / (maxBars - 1);
  for (let i = 1; i < maxBars - 1; i++) {
    picked.push(out[Math.round(i * step)]);
  }
  picked.push(out[out.length - 1]);
  return Array.from(new Set(picked)).sort((a, b) => a - b);
}

const SUP: Record<number, string> = {
  2: '²',
  3: '³',
  4: '⁴',
  5: '⁵',
  6: '⁶',
  7: '⁷',
  8: '⁸',
};

function makeLabelSprite(text: string, colorHex: string, small = false): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = small ? 128 : 160;
  canvas.height = small ? 56 : 64;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.font = small
    ? '600 28px "IBM Plex Mono", ui-monospace, monospace'
    : '700 32px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(7, 10, 18, 0.94)';
  ctx.strokeText(text, canvas.width * 0.5, canvas.height * 0.52);
  ctx.fillStyle = colorHex;
  ctx.fillText(text, canvas.width * 0.5, canvas.height * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 26;
  sprite.scale.set(small ? 0.56 : 0.72, small ? 0.25 : 0.29, 1);
  return sprite;
}

interface BarEntry {
  mesh: THREE.Mesh;
  cap?: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  label: THREE.Sprite;
  x: number;
  targetH: number;
  baseY: number;
  meta: FactorBarHit;
  pulseBoost: number;
}

/**
 * Interactive floating 3D bar chart positioned directly above the picked 3D element,
 * displaying either prime factor powers (p^e) or all divisors (d | n).
 */
export class Factor3DOverlay {
  public readonly group: THREE.Group;
  private content: THREE.Group;
  private barGeo: THREE.BoxGeometry;
  private capGeo: THREE.OctahedronGeometry;
  private bars: BarEntry[] = [];
  private activeKey = '';
  private animT = 1;
  private selectedBarValue: number | null = null;
  private pinMat: THREE.LineBasicMaterial;
  private plateMat: THREE.MeshBasicMaterial;
  private borderMat: THREE.LineBasicMaterial;
  private basePos = new THREE.Vector3();

  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.group.renderOrder = 20;

    this.content = new THREE.Group();
    this.group.add(this.content);

    // Base geometry with bottom at y=0, top at y=1 for clean vertical scaling
    this.barGeo = new THREE.BoxGeometry(1, 1, 1);
    this.barGeo.translate(0, 0.5, 0);
    this.capGeo = new THREE.OctahedronGeometry(0.085, 0);

    this.pinMat = new THREE.LineBasicMaterial({
      color: '#ffd166',
      transparent: true,
      opacity: 0.72,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    this.plateMat = new THREE.MeshBasicMaterial({
      color: '#0a0f1c',
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.borderMat = new THREE.LineBasicMaterial({
      color: '#5de0f5',
      transparent: true,
      opacity: 0.75,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
  }

  private clearContent(): void {
    this.content.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry !== this.barGeo && mesh.geometry !== this.capGeo) {
          mesh.geometry.dispose();
        }
        const mat = mesh.material;
        if (
          mat &&
          !Array.isArray(mat) &&
          mat !== this.plateMat
        ) {
          mat.dispose();
        }
      } else if ((obj as THREE.Line).isLine) {
        const line = obj as THREE.Line;
        line.geometry.dispose();
      } else if ((obj as THREE.Sprite).isSprite) {
        const sm = (obj as THREE.Sprite).material as THREE.SpriteMaterial;
        sm.map?.dispose();
        sm.dispose();
      }
    });
    while (this.content.children.length > 0) {
      this.content.remove(this.content.children[0]);
    }
    this.bars = [];
  }

  public update(config: FactorOverlayConfig | null): void {
    if (!config || !Number.isFinite(config.value) || config.value < 2) {
      this.group.visible = false;
      this.activeKey = '';
      this.selectedBarValue = null;
      this.clearContent();
      return;
    }

    const n = Math.round(config.value);
    const key = `${n}|${config.mode}|${config.position[0].toFixed(2)}|${config.position[1].toFixed(2)}|${config.position[2].toFixed(2)}|${config.accentHex}`;
    this.basePos.set(config.position[0], config.position[1], config.position[2]);
    this.group.position.copy(this.basePos);
    this.group.visible = true;

    if (key === this.activeKey) return;
    this.activeKey = key;
    this.selectedBarValue = null;
    this.animT = 0;
    this.clearContent();

    const liftY = 0.78;
    const isFactors = config.mode === 'factors';
    const rawItems: Array<{
      value: number;
      heightNorm: number;
      colorHex: string;
      label: string;
      isPrime: boolean;
    }> = [];

    if (isFactors) {
      const parts = factorizePrimePowers(n);
      const maxExp = Math.max(1, ...parts.map((p) => p.exp));
      const maxLog = Math.max(1, ...parts.map((p) => Math.log2(p.factor) * p.exp));
      for (const { factor, exp } of parts) {
        const hNorm =
          parts.length === 1
            ? 0.92
            : 0.34 + 0.66 * (0.52 * (exp / maxExp) + 0.48 * ((Math.log2(factor) * exp) / maxLog));
        const text = exp > 1 ? `${factor}${SUP[exp] ?? `^${exp}`}` : `${factor}`;
        rawItems.push({
          value: factor,
          heightNorm: hNorm,
          colorHex: primeFactorHex(factor),
          label: text,
          isPrime: true,
        });
      }
    } else {
      const divs = getDivisorsLimited(n, 16);
      const maxLog = Math.max(1, Math.log(n));
      for (const d of divs) {
        const prim = isPrimeSimple(d);
        const hNorm =
          d === 1
            ? 0.16
            : 0.22 + 0.78 * (Math.log(d) / maxLog);
        const colHex =
          d === 1
            ? '#64748b'
            : prim
              ? TWIN_GOLD_HEX
              : config.accentHex;
        rawItems.push({
          value: d,
          heightNorm: hNorm,
          colorHex: colHex,
          label: String(d),
          isPrime: prim,
        });
      }
    }

    const count = rawItems.length;
    const spacing = count > 10 ? 0.28 : count > 6 ? 0.36 : 0.48;
    const barW = Math.min(0.26, spacing * 0.62);
    const totalW = Math.max(0.9, (count - 1) * spacing + barW + 0.42);
    const maxBarH = isFactors ? 1.55 : 1.4;

    // Anchor line from picked 3D element up to chart deck
    const pinGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Vector3(0, liftY, 0),
    ]);
    this.pinMat.color.set(isPrimeSimple(n) ? TWIN_GOLD_HEX : config.accentHex);
    const pinLine = new THREE.Line(pinGeo, this.pinMat);
    pinLine.renderOrder = 20;
    this.content.add(pinLine);

    // Floating translucent platform deck
    const deckGeo = new THREE.BoxGeometry(totalW, 0.04, 0.56);
    const deckMesh = new THREE.Mesh(deckGeo, this.plateMat);
    deckMesh.position.set(0, liftY - 0.02, 0);
    deckMesh.renderOrder = 21;
    this.content.add(deckMesh);

    const edgeGeo = new THREE.EdgesGeometry(deckGeo);
    this.borderMat.color.set(isPrimeSimple(n) ? TWIN_GOLD_HEX : config.accentHex);
    const edgeLines = new THREE.LineSegments(edgeGeo, this.borderMat);
    edgeLines.position.copy(deckMesh.position);
    edgeLines.renderOrder = 22;
    this.content.add(edgeLines);

    // Header title sprite above bars
    const titleSprite = makeLabelSprite(
      isFactors ? `Faktoren von ${n}` : `Teiler von ${n}`,
      '#e2e8f0',
      true
    );
    titleSprite.position.set(0, liftY + maxBarH + 0.46, 0);
    titleSprite.scale.set(1.45, 0.3, 1);
    this.content.add(titleSprite);

    // Build interactive columns
    rawItems.forEach((item, idx) => {
      const x = (idx - (count - 1) * 0.5) * spacing;
      const targetH = Math.max(0.18, item.heightNorm * maxBarH);
      const col = new THREE.Color(item.colorHex);
      const mat = new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: item.isPrime ? 0.58 : 0.34,
        roughness: 0.28,
        metalness: 0.32,
        transparent: true,
        opacity: 0.96,
      });

      const mesh = new THREE.Mesh(this.barGeo, mat);
      mesh.position.set(x, liftY, 0);
      mesh.scale.set(barW, 0.001, barW);
      mesh.renderOrder = 23;
      const meta: FactorBarHit = {
        barValue: item.value,
        label: item.label,
        isPrime: item.isPrime,
        mode: config.mode,
      };
      mesh.userData.factorBarHit = meta;
      this.content.add(mesh);

      let cap: THREE.Mesh | undefined;
      if (item.isPrime) {
        const capMat = new THREE.MeshBasicMaterial({
          color: item.colorHex,
          toneMapped: false,
        });
        cap = new THREE.Mesh(this.capGeo, capMat);
        cap.position.set(x, liftY + 0.14, 0);
        cap.scale.setScalar(0.85);
        cap.renderOrder = 24;
        this.content.add(cap);
      }

      const label = makeLabelSprite(item.label, item.colorHex, count > 9);
      label.position.set(x, liftY + 0.25, 0);
      this.content.add(label);

      this.bars.push({
        mesh,
        cap,
        mat,
        label,
        x,
        targetH,
        baseY: liftY,
        meta,
        pulseBoost: 0,
      });
    });
  }

  public highlightBar(barValue: number): void {
    this.selectedBarValue = barValue;
    for (const b of this.bars) {
      if (b.meta.barValue === barValue) {
        b.pulseBoost = 1;
      }
    }
  }

  /**
   * Aligns the chart horizontally toward the camera while keeping bars upright,
   * and animates the spring grow-in & selected-bar pulse.
   */
  public tick(dt: number, camera: THREE.Camera): boolean {
    if (!this.group.visible) return false;
    let animating = false;

    // Rotate chart horizontally around Y to always face the viewer cleanly
    const dx = camera.position.x - this.group.position.x;
    const dz = camera.position.z - this.group.position.z;
    if (dx * dx + dz * dz > 1e-4) {
      this.content.rotation.y = Math.atan2(dx, dz);
    }

    if (this.animT < 1) {
      this.animT = Math.min(1, this.animT + Math.min(0.08, dt) * 4.2);
      animating = true;
    }
    const eased = 1 - Math.pow(1 - this.animT, 3);

    for (const b of this.bars) {
      if (b.pulseBoost > 0.005) {
        b.pulseBoost = Math.max(0, b.pulseBoost - Math.min(0.08, dt) * 2.2);
        animating = true;
      }
      const isSelected = this.selectedBarValue === b.meta.barValue;
      const h = Math.max(0.01, b.targetH * eased * (1 + b.pulseBoost * 0.14));
      b.mesh.scale.y = h;
      if (b.cap) {
        b.cap.position.set(b.x, b.baseY + h + 0.13, 0);
        b.cap.scale.setScalar(0.85 + b.pulseBoost * 0.3);
      }
      b.label.position.y = b.baseY + h + (b.cap ? 0.35 : 0.23);
      b.mat.emissiveIntensity =
        (b.meta.isPrime ? 0.58 : 0.34) + (isSelected ? 0.42 : 0) + b.pulseBoost * 0.65;
    }

    return animating;
  }

  public dispose(): void {
    this.clearContent();
    this.barGeo.dispose();
    this.capGeo.dispose();
    this.pinMat.dispose();
    this.plateMat.dispose();
    this.borderMat.dispose();
  }
}
