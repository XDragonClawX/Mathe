import * as THREE from 'three';
import { GOLDEN_GROWTH } from '../fibonacciSquares';
import { SHELL_GROWTH } from '../growth';
import { CUE } from '../pointToGalaxy';
import { linear, mix, ramp } from '../types';
import { disposeGroup, FilmLine, SpiralOverlay, type FilmPart } from './shared';
import { WireMaterial } from './wire';

const TAU = Math.PI * 2;
const TURNS = 4.2;
const END = 0.95;
const INNER = Math.exp(-SHELL_GROWTH * TAU);
const CHAMBERS_PER_TURN = 15;
/** Der offene Wohnraum am Ende hat keine Kammerwände */
const LIVING = 0.36 * TAU;

const wall = (theta: number) => Math.exp(SHELL_GROWTH * (theta - END));

/** Aufgeschnittene Röhre: nur die hintere Hälfte, man sieht hinein */
function shellGeometry(): THREE.BufferGeometry {
  const rows = 460, cols = 22;
  const positions: number[] = [], colors: number[] = [], grid: number[] = [], index: number[] = [];
  const rim = new THREE.Color('#ffe2b8'), pearl = new THREE.Color('#e8a98c'), deep = new THREE.Color('#8f7fc4');
  const c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const theta = END - TURNS * TAU * (1 - j / rows);
    const r = wall(theta), mid = (r * (1 + INNER)) / 2, half = (r * (1 - INNER)) / 2;
    for (let i = 0; i <= cols; i++) {
      const u = (i / cols) * Math.PI;
      const radius = mid + half * Math.cos(u);
      positions.push(radius * Math.cos(theta), radius * Math.sin(theta), -half * 1.15 * Math.sin(u));
      const depth = Math.sin(u);
      if (depth < 0.5) c.lerpColors(rim, pearl, depth * 2);
      else c.lerpColors(pearl, deep, (depth - 0.5) * 1.5);
      colors.push(c.r, c.g, c.b);
      grid.push(((theta - END) / TAU) * CHAMBERS_PER_TURN * 3, (i / cols) * 10);
      if (j < rows && i < cols) {
        const p = j * (cols + 1) + i, q = p + cols + 1;
        index.push(p, p + 1, q, q, p + 1, q + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('grid', new THREE.Float32BufferAttribute(grid, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Gewölbte Kammerwände, hohl zur Öffnung hin */
function septaGeometry(): THREE.BufferGeometry {
  const rows = 14, cols = 6;
  const positions: number[] = [], colors: number[] = [], grid: number[] = [], index: number[] = [];
  const front = new THREE.Color('#ffe9c8'), back = new THREE.Color('#c98fa0');
  const c = new THREE.Color();
  const count = Math.floor(((TURNS - 0.6) * TAU - LIVING) / (TAU / CHAMBERS_PER_TURN));
  for (let s = 0; s < count; s++) {
    const theta = END - LIVING - (s * TAU) / CHAMBERS_PER_TURN;
    const base = positions.length / 3;
    for (let j = 0; j <= rows; j++) {
      const q = (2 * j) / rows - 1;
      for (let i = 0; i <= cols; i++) {
        const depth = i / cols;
        const reach = Math.sqrt(1 - q * q);
        const bulge = (1 - q * q) * (1 - 0.5 * depth * depth);
        const a = theta - 0.34 * bulge - 0.1 * (1 - q);
        const r = wall(a), half = (r * (1 - INNER)) / 2;
        const radius = (r * (1 + INNER)) / 2 + half * q;
        positions.push(radius * Math.cos(a), radius * Math.sin(a), -half * 1.15 * reach * depth);
        c.lerpColors(front, back, depth);
        colors.push(c.r, c.g, c.b);
        grid.push((j / rows) * 6, depth * 3);
        if (j < rows && i < cols) {
          const p = base + j * (cols + 1) + i, n = p + cols + 1;
          index.push(p, p + 1, n, n, p + 1, n + 1);
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('grid', new THREE.Float32BufferAttribute(grid, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createNautilus(): FilmPart {
  const group = new THREE.Group();
  const shell = new THREE.Group();
  group.add(shell);

  const material = new WireMaterial({ width: 1.3, fill: 0.15, vertexColors: true });
  const body = new THREE.Mesh(shellGeometry(), material);
  shell.add(body, new THREE.Mesh(septaGeometry(), material));

  const edge: number[] = [];
  for (let i = 0; i <= 420; i++) {
    const theta = END - TURNS * TAU * (1 - i / 420);
    edge.push(wall(theta) * Math.cos(theta), wall(theta) * Math.sin(theta), 0.002);
  }
  const rim = new FilmLine(edge, '#ffe6c2', 2.4);
  const spiral = new SpiralOverlay();
  const reference = new SpiralOverlay();
  reference.bend(GOLDEN_GROWTH,SHELL_GROWTH,END,1,0.025);
  reference.mesh.material.linewidth=2.2;
  shell.add(rim.mesh, spiral.mesh,reference.mesh);

  body.geometry.computeBoundingBox();
  const box = body.geometry.boundingBox!;
  const width = box.max.x - box.min.x, height = box.max.y - box.min.y;
  const center = box.getCenter(new THREE.Vector3());

  return {
    group,
    update(t, view, hand) {
      const near = ramp(t, CUE.toShell, CUE.shell);
      const light = ramp(t, CUE.toShell + 0.4, CUE.shell - 1.2);
      const away = ramp(t, CUE.toStorm, CUE.storm);
      const fade = 1 - linear(away, 0.85, 0.98);
      group.visible = light > 0.001 && fade > 0.001;
      if (!group.visible) return;
      material.show = light * fade;
      rim.show(1, 0.55 * light * (1 - linear(away, 0.2, 0.7)));

      reference.show(1,ramp(t,CUE.refit,CUE.refitEnd)*(1-ramp(t,78,79)));
      const growth = mix(hand ?? GOLDEN_GROWTH, SHELL_GROWTH, ramp(t, CUE.refit, CUE.refitEnd));
      // Beide Spiralen treffen sich am Rand der Öffnung
      spiral.bend(growth, SHELL_GROWTH, END, 1, 0.02);
      spiral.show(
        ramp(t, CUE.spiral, CUE.spiralDrawn),
        linear(t, CUE.spiral, CUE.spiral + 0.3) * (1 - ramp(t, CUE.toStorm - 0.6, CUE.toStorm + 0.6))
      );

      const fit = Math.min((view.w * 0.82) / width, (view.h * 0.56) / height);
      const scale = fit * Math.exp((view.reduced?0.35:3.2) * (1 - near) - (view.reduced?0.5:4) * away);
      shell.scale.setScalar(scale);
      shell.rotation.z = view.reduced?0:-1.5 * (1 - near) - 1.2 * away;
      // Erst liegt die Blüte in der Mitte der Windungen, dann rückt die Schale ins Bild
      const settle = ramp(t, CUE.toShell + 2.4, CUE.shell) * (1 - ramp(t, CUE.toStorm, CUE.storm - 1.5));
      shell.position.set(-center.x * scale * settle, -center.y * scale * settle, -0.05);
      const calm = 1 - ramp(t, CUE.spiral - 0.5, CUE.spiral + 0.5);
      group.rotation.set(-0.16 * near * calm, 0.42 * near * calm, 0);
    },
    dispose: () => disposeGroup(group),
  };
}
