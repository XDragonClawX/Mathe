import * as THREE from 'three';

/**
 * Ein Vorrat an Text-Schildern im 3D-Raum (Zahlen, Winkel).
 * Jeder Text wird einmal auf ein Canvas gezeichnet und als Textur
 * wiederverwendet; die Schilder selbst werden nur verschoben.
 */
export class LabelPool {
  readonly group = new THREE.Group();
  private readonly sprites: THREE.Sprite[] = [];
  private readonly textures = new Map<string, THREE.CanvasTexture>();
  private readonly texts: string[] = [];
  private used = 0;

  constructor(max: number, private color = '#f3ead8') {
    this.group.userData.hideInWireframe = true;
    for (let i = 0; i < max; i++) {
      const mat = new THREE.SpriteMaterial({
        transparent: true,
        depthTest: false,
        depthWrite: false,
        toneMapped: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.visible = false;
      sprite.renderOrder = 20;
      this.sprites.push(sprite);
      this.texts.push('');
      this.group.add(sprite);
    }
  }

  setColor(color: string): void {
    if (color === this.color) return;
    this.color = color;
    this.textures.forEach((t) => t.dispose());
    this.textures.clear();
    this.texts.fill('');
  }

  /** Vor jedem Bild aufrufen, danach die Schilder mit `place` setzen */
  begin(): void {
    this.used = 0;
  }

  place(
    text: string,
    x: number,
    y: number,
    z: number,
    height: number,
    opacity = 1,
    color = this.color
  ): void {
    if (this.used >= this.sprites.length || opacity <= 0.01) return;
    const i = this.used++;
    const sprite = this.sprites[i];
    const mat = sprite.material;
    const key = `${color}|${text}`;
    if (this.texts[i] !== key) {
      this.texts[i] = key;
      mat.map = this.texture(text, color);
      mat.needsUpdate = true;
    }
    const img = mat.map!.image as HTMLCanvasElement;
    sprite.scale.set((height * img.width) / img.height, height, 1);
    sprite.position.set(x, y, z);
    mat.opacity = opacity;
    sprite.visible = true;
  }

  /** Nicht gesetzte Schilder ausblenden */
  end(): void {
    for (let i = this.used; i < this.sprites.length; i++) {
      this.sprites[i].visible = false;
    }
  }

  dispose(): void {
    this.textures.forEach((t) => t.dispose());
    this.textures.clear();
    this.sprites.forEach((s) => s.material.dispose());
  }

  private texture(text: string, color: string): THREE.CanvasTexture {
    const key = `${color}|${text}`;
    const cached = this.textures.get(key);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d')!;
    const font = '600 44px "IBM Plex Mono", ui-monospace, monospace';
    ctx.font = font;
    const w = Math.ceil(ctx.measureText(text).width) + 28;
    canvas.width = Math.max(64, w);
    canvas.height = 64;
    ctx.font = font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Dunkler Rand, damit die Zahl auch über hellen Samen lesbar bleibt
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.85)';
    ctx.strokeText(text, canvas.width / 2, 34);
    ctx.fillStyle = color;
    ctx.fillText(text, canvas.width / 2, 34);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this.textures.set(key, tex);
    return tex;
  }
}
