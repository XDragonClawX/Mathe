import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';

export interface MeasurementResult {
  active: boolean;
  pointCount: 0 | 1 | 2;
  pointA?: [number, number, number];
  pointB?: [number, number, number];
  distance: number | null;
  dx: number | null;
  dy: number | null;
  dz: number | null;
  radiusA: number | null;
  radiusB: number | null;
  angleDeg: number | null;
}

export class MeasureTool {
  public readonly group = new THREE.Group();

  private enabled = false;
  private pointCount: 0 | 1 | 2 = 0;
  private localA = new THREE.Vector3();
  private localB = new THREE.Vector3();
  private worldA = new THREE.Vector3();
  private worldB = new THREE.Vector3();
  private _invMat = new THREE.Matrix4();
  private _origin = new THREE.Vector3(0, 0, 0);

  private raycaster = new THREE.Raycaster();
  private ndc = new THREE.Vector2();

  private markerGeo: THREE.SphereGeometry;
  private ringGeo: THREE.RingGeometry;
  private markerAMat: THREE.MeshBasicMaterial;
  private markerBMat: THREE.MeshBasicMaterial;
  private ringMat: THREE.MeshBasicMaterial;
  private lineMat: THREE.LineBasicMaterial;
  private rayMat: THREE.LineBasicMaterial;

  private markerA: THREE.Mesh;
  private markerB: THREE.Mesh;
  private ringA: THREE.Mesh;
  private ringB: THREE.Mesh;
  private spanLine: THREE.Line;
  private rayALine: THREE.Line;
  private rayBLine: THREE.Line;

  constructor(palette: PaletteConfig) {
    this.group.visible = false;

    this.markerGeo = new THREE.SphereGeometry(0.085, 16, 12);
    this.ringGeo = new THREE.RingGeometry(0.13, 0.175, 28);

    this.markerAMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(palette.core),
      depthTest: false,
    });
    this.markerBMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(palette.accentHex),
      depthTest: false,
    });
    this.ringMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(palette.accentHex),
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthTest: false,
    });

    this.markerA = new THREE.Mesh(this.markerGeo, this.markerAMat);
    this.markerB = new THREE.Mesh(this.markerGeo, this.markerBMat);
    this.ringA = new THREE.Mesh(this.ringGeo, this.ringMat);
    this.ringB = new THREE.Mesh(this.ringGeo, this.ringMat);
    this.markerA.renderOrder = 10;
    this.markerB.renderOrder = 10;
    this.ringA.renderOrder = 10;
    this.ringB.renderOrder = 10;

    const spanGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    this.lineMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(palette.accentHex),
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    this.spanLine = new THREE.Line(spanGeo, this.lineMat);
    this.spanLine.renderOrder = 9;
    this.spanLine.frustumCulled = false;

    const rayAGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    const rayBGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
    ]);
    this.rayMat = new THREE.LineBasicMaterial({
      color: new THREE.Color(palette.mid),
      transparent: true,
      opacity: 0.45,
      depthTest: false,
    });
    this.rayALine = new THREE.Line(rayAGeo, this.rayMat);
    this.rayBLine = new THREE.Line(rayBGeo, this.rayMat);
    this.rayALine.renderOrder = 8;
    this.rayBLine.renderOrder = 8;
    this.rayALine.frustumCulled = false;
    this.rayBLine.frustumCulled = false;

    this.group.add(
      this.rayALine,
      this.rayBLine,
      this.spanLine,
      this.markerA,
      this.markerB,
      this.ringA,
      this.ringB
    );
    this.syncVisibility();
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.clear();
    } else {
      this.group.visible = true;
      this.syncVisibility();
    }
  }

  public clear(): void {
    this.pointCount = 0;
    this.syncVisibility();
  }

  public updatePalette(palette: PaletteConfig): void {
    this.markerAMat.color.set(palette.core);
    this.markerBMat.color.set(palette.accentHex);
    this.ringMat.color.set(palette.accentHex);
    this.lineMat.color.set(palette.accentHex);
    this.rayMat.color.set(palette.mid);
  }

  private syncVisibility(): void {
    this.group.visible = this.enabled && this.pointCount > 0;
    this.markerA.visible = this.pointCount >= 1;
    this.ringA.visible = this.pointCount >= 1;
    this.rayALine.visible = this.pointCount === 2;
    this.markerB.visible = this.pointCount === 2;
    this.ringB.visible = this.pointCount === 2;
    this.spanLine.visible = this.pointCount === 2;
    this.rayBLine.visible = this.pointCount === 2;
  }

  public pickPoint(
    ndcX: number,
    ndcY: number,
    camera: THREE.Camera,
    patternGroup: THREE.Group | null
  ): boolean {
    if (!this.enabled || !patternGroup) return false;

    patternGroup.updateMatrixWorld(true);
    this.ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this.ndc, camera);

    // Two-pass raycast so both dense surfaces and delicate curves/clouds pick smoothly
    this.raycaster.params.Points.threshold = 0.18;
    this.raycaster.params.Line.threshold = 0.14;
    let hits = this.raycaster.intersectObject(patternGroup, true);

    if (hits.length === 0) {
      this.raycaster.params.Points.threshold = 0.42;
      this.raycaster.params.Line.threshold = 0.34;
      hits = this.raycaster.intersectObject(patternGroup, true);
    }

    if (hits.length === 0) return false;

    const worldHit = hits[0].point.clone();
    this._invMat.copy(patternGroup.matrixWorld).invert();
    const localHit = worldHit.applyMatrix4(this._invMat);

    if (this.pointCount === 0 || this.pointCount === 2) {
      this.localA.copy(localHit);
      this.pointCount = 1;
    } else {
      this.localB.copy(localHit);
      this.pointCount = 2;
    }

    this.update(camera, patternGroup);
    this.syncVisibility();
    return true;
  }

  public update(camera: THREE.Camera, patternGroup: THREE.Group | null): void {
    if (!this.enabled || this.pointCount === 0) return;

    if (patternGroup) {
      patternGroup.updateMatrixWorld(true);
      this.worldA.copy(this.localA).applyMatrix4(patternGroup.matrixWorld);
      this.worldB.copy(this.localB).applyMatrix4(patternGroup.matrixWorld);
    } else {
      this.worldA.copy(this.localA);
      this.worldB.copy(this.localB);
    }

    this.markerA.position.copy(this.worldA);
    this.ringA.position.copy(this.worldA);
    this.ringA.quaternion.copy(camera.quaternion);

    if (this.pointCount === 2) {
      this.markerB.position.copy(this.worldB);
      this.ringB.position.copy(this.worldB);
      this.ringB.quaternion.copy(camera.quaternion);

      const spanAttr = this.spanLine.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      spanAttr.setXYZ(0, this.worldA.x, this.worldA.y, this.worldA.z);
      spanAttr.setXYZ(1, this.worldB.x, this.worldB.y, this.worldB.z);
      spanAttr.needsUpdate = true;

      const rayAAttr = this.rayALine.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      rayAAttr.setXYZ(0, 0, 0, 0);
      rayAAttr.setXYZ(1, this.worldA.x, this.worldA.y, this.worldA.z);
      rayAAttr.needsUpdate = true;

      const rayBAttr = this.rayBLine.geometry.getAttribute(
        'position'
      ) as THREE.BufferAttribute;
      rayBAttr.setXYZ(0, 0, 0, 0);
      rayBAttr.setXYZ(1, this.worldB.x, this.worldB.y, this.worldB.z);
      rayBAttr.needsUpdate = true;
    }
  }

  public getResult(): MeasurementResult {
    if (!this.enabled) {
      return {
        active: false,
        pointCount: 0,
        distance: null,
        dx: null,
        dy: null,
        dz: null,
        radiusA: null,
        radiusB: null,
        angleDeg: null,
      };
    }

    if (this.pointCount === 0) {
      return {
        active: true,
        pointCount: 0,
        distance: null,
        dx: null,
        dy: null,
        dz: null,
        radiusA: null,
        radiusB: null,
        angleDeg: null,
      };
    }

    const rA = this.localA.distanceTo(this._origin);
    if (this.pointCount === 1) {
      return {
        active: true,
        pointCount: 1,
        pointA: [this.localA.x, this.localA.y, this.localA.z],
        distance: null,
        dx: null,
        dy: null,
        dz: null,
        radiusA: rA,
        radiusB: null,
        angleDeg: null,
      };
    }

    const dist = this.localA.distanceTo(this.localB);
    const rB = this.localB.distanceTo(this._origin);
    let angleDeg: number | null = null;
    if (rA > 1e-4 && rB > 1e-4) {
      const cosA = THREE.MathUtils.clamp(
        this.localA.dot(this.localB) / (rA * rB),
        -1,
        1
      );
      angleDeg = THREE.MathUtils.radToDeg(Math.acos(cosA));
    }

    return {
      active: true,
      pointCount: 2,
      pointA: [this.localA.x, this.localA.y, this.localA.z],
      pointB: [this.localB.x, this.localB.y, this.localB.z],
      distance: dist,
      dx: Math.abs(this.localB.x - this.localA.x),
      dy: Math.abs(this.localB.y - this.localA.y),
      dz: Math.abs(this.localB.z - this.localA.z),
      radiusA: rA,
      radiusB: rB,
      angleDeg,
    };
  }

  public dispose(): void {
    this.markerGeo.dispose();
    this.ringGeo.dispose();
    this.markerAMat.dispose();
    this.markerBMat.dispose();
    this.ringMat.dispose();
    this.lineMat.dispose();
    this.rayMat.dispose();
    this.spanLine.geometry.dispose();
    this.rayALine.geometry.dispose();
    this.rayBLine.geometry.dispose();
  }
}
