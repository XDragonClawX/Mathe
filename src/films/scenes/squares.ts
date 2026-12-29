import * as THREE from 'three';
import { layoutSquares, spiralBeads, spiralCenter, SQUARE_SIDES } from '../fibonacciSquares';
import { CUE, squaresAt } from '../pointToGalaxy';
import { linear, mix, ramp } from '../types';
import { spiralRadius } from './sunflower';
import { disposeGroup, FilmLine, type FilmPart } from './shared';

const GOLD = new THREE.Color('#d9a953');
const CREAM = new THREE.Color('#ffe9bf').multiplyScalar(1.25);
const STEPS = 24;

function numberTexture(text: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.font = '400 150px "Source Serif 4 Variable", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f2dcb0';
  ctx.fillText(text, 128, 138);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

/** Feines Raster: so viele Kästchen je Seite, wie das Quadrat lang ist */
function gridGeometry(side: number): THREE.BufferGeometry {
  const points: number[] = [];
  for (let i = 1; i < side; i++) points.push(i, 0, 0, i, side, 0, 0, i, 0, side, i, 0);
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
}

export function createSquares(): FilmPart {
  const group = new THREE.Group();
  const board = new THREE.Group();
  group.add(board);
  const { squares, boxes } = layoutSquares();
  const [cx, cy] = spiralCenter();
  const { reach } = spiralBeads(2);

  const tiles = squares.map(sq => {
    const { x0, y0, x1, y1, side } = sq;
    // Der Rand wächst vom Eintritt des Bogens aus
    const corner = [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
    const outline: number[] = [];
    for (let e = 0; e < 4; e++) {
      for (let i = 0; i < STEPS; i++) {
        const k = i / STEPS;
        outline.push(mix(corner[e][0], corner[e + 1][0], k), mix(corner[e][1], corner[e + 1][1], k), 0);
      }
    }
    outline.push(x0, y0, 0);
    const frame = new FilmLine(outline, GOLD, 1.7);

    const arc: number[] = [];
    for (let i = 0; i <= STEPS * 3; i++) {
      const a = sq.start + (i / (STEPS * 3)) * (Math.PI / 2);
      arc.push(sq.cx + side * Math.cos(a), sq.cy + side * Math.sin(a), 0);
    }
    const curve = new FilmLine(arc, CREAM, 4);
    curve.mesh.renderOrder = 3;

    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(side, side),
      new THREE.MeshBasicMaterial({ color: '#16335c', transparent: true, depthWrite: false })
    );
    fill.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
    fill.renderOrder = -1;

    const grid = new THREE.LineSegments(
      gridGeometry(side),
      new THREE.LineBasicMaterial({ color: '#5d86c4', transparent: true, depthWrite: false })
    );
    grid.position.set(x0, y0, 0);

    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(side * 0.46, side * 0.46),
      new THREE.MeshBasicMaterial({ map: numberTexture(String(side)), transparent: true, depthWrite: false })
    );
    // Neben den Bogen, zur Ecke seines Mittelpunkts hin
    label.position.set(
      fill.position.x + (sq.cx - fill.position.x) * 0.3,
      fill.position.y + (sq.cy - fill.position.y) * 0.3, 0
    );
    label.renderOrder = 2;
    board.add(fill, grid, frame.mesh, curve.mesh, label);
    return { frame, curve, fill, grid, label };
  });

  return {
    group,
    update(t, view) {
      const n = squaresAt(t);
      // Erst treten die Quadrate ab, dann löst sich die Linie in Kerne auf
      const fade = 1 - ramp(t, CUE.seeds, CUE.seeds + 1);
      const frames = 1 - ramp(t, 35, CUE.seeds - 0.1);
      group.visible = n > 0 && fade > 0.001;
      if (!group.visible) return;

      tiles.forEach(({ frame, curve, fill, grid, label }, k) => {
        const own = n - k;
        const settled = linear(own, 0.4, 1);
        const pair = n>=2 && n<tiles.length && [Math.floor(n)-1,Math.floor(n)-2].includes(k);
        fill.material.color.set(pair?'#93511a':'#16335c');
        // Ältere Quadrate treten zurück, damit das neue auffällt
        const near = mix(1, 0.8, linear(own, 1.5, 4));
        frame.show((k===0?0.25:0)+(k===0?0.75:1)*ramp(own, 0, 0.75), 0.9 * near * frames);
        curve.show(ramp(t,31.5+k*0.39,32.1+k*0.39), fade);
        fill.material.opacity = 0.6 * settled * frames;
        grid.material.opacity = 0.42 * settled * near * frames;
        label.material.opacity = settled * near * frames;
        fill.visible = grid.visible = label.visible = settled * frames > 0.001;
      });

      // Ausschnitt: das bisherige Rechteck, zum Schluss die Mitte der Spirale
      const at = Math.max(0, Math.min(boxes.length - 1, n - 0.52));
      const k = ramp(at % 1, 0, 1);
      const from = boxes[Math.floor(at)];
      const to = boxes[Math.min(boxes.length - 1, Math.floor(at) + 1)];
      const fit = (b: typeof from) =>
        Math.min((view.w * 0.8) / (b.x1 - b.x0), (view.h * 0.54) / (b.y1 - b.y0));
      let scale = fit(from) * (fit(to) / fit(from)) ** k;
      let x = mix(from.x0 + from.x1, to.x0 + to.x1, k) / 2;
      let y = mix(from.y0 + from.y1, to.y0 + to.y1, k) / 2;
      // Gleich zu Beginn nicht bildfüllend
      scale *= mix(0.45, 1, ramp(n, 0, 3));

      // Ab hier liegt die Linie genau unter den Kernen aus sunflower.ts
      const into = ramp(t, 35, CUE.seeds);
      scale = scale * (spiralRadius(view) / reach / scale) ** into;
      x = mix(x, cx, into);
      y = mix(y, cy, into);

      const roll = (view.reduced?0:0.18) * (1 - ramp(n, 0, SQUARE_SIDES.length));
      board.scale.setScalar(scale);
      board.rotation.z = roll;
      board.position.set(
        -scale * (x * Math.cos(roll) - y * Math.sin(roll)),
        -scale * (x * Math.sin(roll) + y * Math.cos(roll)), 0
      );
    },
    dispose: () => disposeGroup(group),
  };
}
