import * as THREE from 'three';

export interface Swirl {
  /** Wachstum: r = e^(growth · Winkel) */
  growth: number;
  arms: number;
  /** Höhe und Farbe (rgb und Deckkraft) aus Abstand und Lage im Arm (1 = Mitte, 0 = Lücke) */
  shape: (r: number, arm: number, phase: number) => { z: number; color: THREE.Color; alpha: number };
}

/** Winkel, bei dem Arm 0 den Abstand r erreicht */
export const armAngle = (r: number, growth: number) => Math.log(r) / growth;

/** Wirbelscheibe mit Radius 1. Die Linien des Gitters laufen mit den Armen. */
export function swirlGeometry({ growth, arms, shape }: Swirl): THREE.BufferGeometry {
  const rows = 120, cols = 240, inner = Math.log(0.02);
  const positions: number[] = [], colors: number[] = [], grid: number[] = [], index: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const log = inner * (1 - j / rows), r = Math.exp(log);
    for (let i = 0; i <= cols; i++) {
      const theta = (i / cols) * Math.PI * 2;
      const phase = theta - log / growth;
      const { z, color, alpha } = shape(r, 0.5 + 0.5 * Math.cos(arms * phase), phase);
      positions.push(r * Math.cos(theta), r * Math.sin(theta), z);
      colors.push(color.r, color.g, color.b, alpha);
      grid.push((phase / (Math.PI * 2)) * 36, log * 7);
      if (j < rows && i < cols) {
        const p = j * (cols + 1) + i, q = p + cols + 1;
        index.push(p, q, p + 1, q, q + 1, p + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  geometry.setAttribute('grid', new THREE.Float32BufferAttribute(grid, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}
