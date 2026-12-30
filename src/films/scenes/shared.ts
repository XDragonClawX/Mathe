import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { fitOf } from '../growth';

/** Sichtbare Fläche in der Bildebene */
export interface FilmView { w: number; h: number; reduced?:boolean; pixels?:number }

export interface FilmPart {
  group: THREE.Group;
  labels?: {point:THREE.Vector3; text:string; color:number}[]
  gap?:number;
  trial?:import('../thirdValues').PiTrial;
  /** `hand`: Wachstum der Spirale, das jemand am Regler eingestellt hat */
  update(time: number, view: FilmView, hand?: number): void;
  dispose(): void;
}

/** Linie mit gleicher Breite in Pixeln, egal wie weit der Film herauszoomt */
export class FilmLine {
  readonly mesh: Line2;
  private readonly material: LineMaterial;
  private readonly segments: number;

  constructor(points: number[], color: THREE.ColorRepresentation, width: number) {
    this.segments = points.length / 3 - 1;
    this.material = new LineMaterial({
      color, linewidth: width, transparent: true, depthWrite: false,
    });
    this.mesh = new Line2(new LineGeometry().setPositions(points), this.material);
    this.mesh.frustumCulled = false;
  }

  /** Anteil der gezeichneten Länge und Deckkraft */
  show(progress: number, opacity: number): void {
    const count = Math.ceil(this.segments * progress);
    this.mesh.visible = count > 0 && opacity > 0.004;
    this.mesh.geometry.instanceCount = count;
    this.material.opacity = opacity;
  }

  /** Punkte neu setzen, ohne Speicher neu anzulegen */
  move(point: (index: number, count: number) => readonly [number, number, number]): void {
    const start = this.mesh.geometry.attributes.instanceStart as THREE.InterleavedBufferAttribute;
    const data = start.data.array as Float32Array;
    for (let i = 0; i < this.segments; i++) {
      data.set(point(i, this.segments), i * 6);
      data.set(point(i + 1, this.segments), i * 6 + 3);
    }
    start.data.needsUpdate = true;
  }
}

const LOOSE = new THREE.Color('#ff9a1a').multiplyScalar(1.9);
const FITTING = new THREE.Color('#38e5d4').multiplyScalar(1.8);

/** Die Spirale zum Anlegen: hell, immer obenauf, mit veränderlichem Wachstum. Wo sie passt, wird sie grün. */
export class SpiralOverlay {
  private static readonly SPAN = 2.6 * Math.PI * 2;
  private readonly line = new FilmLine(
    new Array(261 * 3).fill(0), LOOSE, 5
  );
  readonly mesh = this.line.mesh;

  constructor() {
    this.mesh.renderOrder = 5;
    this.mesh.material.depthTest = false;
  }

  /** Vom Ende außen (Winkel und Radius) nach innen */
  bend(growth: number, target: number, endAngle: number, endRadius: number, z: number): void {
    this.mesh.material.color.lerpColors(LOOSE, FITTING, fitOf(growth, target));
    this.line.move((i, count) => {
      const back = SpiralOverlay.SPAN * (i / count);
      const r = endRadius * Math.exp(-growth * back);
      return [r * Math.cos(endAngle - back), r * Math.sin(endAngle - back), z];
    });
  }

  show(progress: number, opacity: number): void { this.line.show(progress, opacity); }
}

export function disposeGroup(group: THREE.Object3D): void {
  group.traverse(obj => {
    const mesh = obj as THREE.Mesh;
    mesh.geometry?.dispose();
    if ((obj as THREE.InstancedMesh).isInstancedMesh) (obj as THREE.InstancedMesh).dispose();
    const materials = mesh.material ? [mesh.material].flat() : [];
    materials.forEach(mat => {
      (mat as THREE.MeshBasicMaterial).map?.dispose();
      mat.dispose();
    });
  });
}
