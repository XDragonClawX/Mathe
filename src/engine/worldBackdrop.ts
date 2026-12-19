import * as THREE from 'three';
import type { World } from '../patterns/worlds';

// A single reusable background. All painting happens on world changes, never in the render loop.
export function createWorldBackdrop(eco: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = eco ? 768 : 1280;
  canvas.height = eco ? 480 : 800;
  const ctx = canvas.getContext('2d', { alpha: false });
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = THREE.LinearFilter;
  const plain = new THREE.Color(0x07090e);
  let previous = '';

  function draw({ backdrop, haze, edge }: World) {
    const key = backdrop + haze + edge;
    if (!ctx || previous === key) return;
    previous = key;
    let seed = 7193;
    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const c = ctx;
    const scale = canvas.width / 1280;
    c.setTransform(scale, 0, 0, scale, 0, 0);
    c.fillStyle = '#060911';
    c.fillRect(0, 0, 1280, 800);

    function glow(x: number, y: number, radius: number, color: string, alpha: number, ring = false) {
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, color);
      if (ring) {
        g.addColorStop(0.73, color + '42');
        g.addColorStop(0.87, color + 'cd');
      }
      g.addColorStop(1, color + '00');
      c.globalAlpha = alpha;
      c.fillStyle = g;
      c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }

    glow(470, 340, 670, haze, 0.26);
    glow(1000, 610, 520, edge, 0.14);
    if (backdrop === 'cosmos') {
      // A broken diagonal band, with most of the contrast away from the model.
      for (let i = 0; i < 420; i++) {
        const x = random() * 1440 - 80;
        const y = 735 - x * 0.48 + 48 * Math.sin(x / 88) + (random() + random() - 1) * 145;
        const color = i % 4 === 0 ? edge : i % 3 === 0 ? '#02040e' : haze;
        glow(x, y, 18 + random() * 119, color, 0.022 + random() * 0.048);
      }
      for (let i = 0; i < 1750; i++) {
        const x = random() * 1280;
        const y = random() * 800;
        const size = 0.55 + Math.pow(random(), 6) * 1.4;
        if (i % 79 === 0) {
          glow(x, y, 10, i % 2 ? '#78bcff' : '#ffc896', 0.33);
          glow(x, y, 2.4, '#ffffff', 1);
        }
        c.globalAlpha = 0.22 + random() * 0.57;
        c.fillStyle = i % 6 === 0 ? '#ffe4be' : '#b4d7ff';
        c.fillRect(x - size / 2, y - size / 2, size, size);
      }
    } else if (backdrop === 'forest' || backdrop === 'cells') {
      const cells = backdrop === 'cells';
      glow(160, 90, 560, cells ? edge : '#adc051', 0.18);
      for (let i = 0; i < 112; i++) {
        const x = random() * 1280;
        const y = random() * 800;
        if (Math.abs(x - 640) < 280) continue;
        glow(x, y, 4 + random() ** 2 * 88, i % 4 ? haze : edge, 0.05 + random() * 0.12, cells);
      }
      for (let i = 0; i < 95; i++) {
        glow(random() * 1280, random() * 800, random() * 4 + 1, '#fff3bf', random() * 0.45);
      }
    } else if (backdrop === 'prism') {
      for (let i = 0; i < 18; i++) {
        const x = i % 2 ? random() * 390 : 1280 - random() * 390;
        const y = random() * 980 - 90;
        const g = c.createLinearGradient(x, y, x + 120, y + 180);
        g.addColorStop(0, i % 3 ? haze : edge);
        g.addColorStop(1, '#01071200');
        c.globalAlpha = 0.13;
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 190, y + 330);
        c.lineTo(x - 130, y + 225);
        c.fill();
      }
    } else if (backdrop !== 'studio') {
      // Two pools of light, without markings that could be mistaken for data.
      c.save();
      c.translate(640, 400);
      c.rotate(backdrop === 'ink' ? -0.55 : 0.35);
      c.scale(1, backdrop === 'ink' ? 0.39 : 0.82);
      glow(-260, 0, 580, haze, 0.36);
      glow(360, 20, 485, edge, 0.26);
      c.restore();
    }
    const shade = c.createLinearGradient(0, 0, 0, 800);
    shade.addColorStop(0, '#02050bc0');
    shade.addColorStop(0.34, '#02050b00');
    shade.addColorStop(0.74, '#02050b00');
    shade.addColorStop(1, '#02050b90');
    c.globalAlpha = 1;
    c.fillStyle = shade;
    c.fillRect(0, 0, 1280, 800);
    texture.needsUpdate = true;
  }

  return {
    select(world: World, show: boolean) {
      if (!show || !ctx) return plain;
      draw(world);
      return texture;
    },
    resize(aspect: number) {
      const ratio = aspect / (canvas.width / canvas.height);
      texture.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio));
      texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
    },
    dispose() {
      texture.dispose();
    },
  };
}
