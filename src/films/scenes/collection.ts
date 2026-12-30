import { sceneTime } from '../reference';
import * as THREE from 'three';
import { draw, type Ink } from './drawing';
import type { FilmPart } from './shared';
import type { Point } from './dynamics';
import { ramp, type FilmDef } from '../types';

export function collection(film: FilmDef): FilmPart {
  const group = new THREE.Group(),
    colors = new Map<number, THREE.Color>();
  function batch(size: number) {
    const geo = new THREE.BufferGeometry();
    const positions = new THREE.BufferAttribute(new Float32Array(32000 * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    const rgb = new THREE.BufferAttribute(new Float32Array(32000 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', positions);
    geo.setAttribute('color', rgb);
    const opts = { vertexColors: true, transparent: true, depthWrite: false, toneMapped: false };
    const obj = size
      ? new THREE.Points(geo, new THREE.PointsMaterial({ ...opts, size, sizeAttenuation: false }))
      : new THREE.LineSegments(geo, new THREE.LineBasicMaterial(opts));
    obj.frustumCulled = false;
    group.add(obj);
    let n = 0;
    return {
      put([x, y, z = 0]: Point, c: number) {
        if (!colors.has(c)) colors.set(c, new THREE.Color(c));
        const col = colors.get(c)!;
        positions.setXYZ(n, x, y, z);
        const factor = c === 0x497b9b ? 0.72 : Math.max(0.5, Math.min(1, 1 + z * 0.37));
        rgb.setXYZ(n++, col.r * factor, col.g * factor, col.b * factor);
      },
      finish(opacity: number) {
        obj.material.opacity = opacity;
        geo.setDrawRange(0, n);
        for (const attr of [positions, rgb]) {
          attr.clearUpdateRanges();
          if (n) {
            attr.addUpdateRange(0, n * 3);
            attr.needsUpdate = true;
          }
        }
        n = 0;
      },
      dispose() {
        geo.dispose();
        obj.material.dispose();
      },
    };
  }
  const lines = batch(0),
    dots = batch(2),
    markers = batch(8),
    all = [lines, dots, markers];
  const labels: NonNullable<FilmPart['labels']> = [];
  const ink: Ink = {
    label([x, y, z = 0], text, color = 0xe7f5ff) {
      labels.push({ point: new THREE.Vector3(x, y, z), text, color });
    },
    line(a, b, c) {
      lines.put(a, c);
      lines.put(b, c);
    },
    dot(p, c, big) {
      (big ? markers : dots).put(p, c);
    },
  };
  return {
    group,
    labels,
    update(t, view, hand) {
      group.scale.setScalar(Math.min(view.w * 0.305, view.h * 0.26));
      const clock = sceneTime(film.id, Math.min(film.duration - 0.001, t));
      labels.length = 0;
      ink.compact = (view.pixels ?? 1000) < 620;
      ink.gap = this.gap;
      ink.trial = this.trial;
      draw(ink, film.id, clock, hand, view.reduced);
      const local = clock % 30;
      // Auch beim direkten Kapitelsprung bleibt das Motiv sichtbar.
      const fade =
        view.reduced || t === film.duration ? 1 : 0.58 + 0.42 * ramp(Math.min(local, 30 - local), 0, 0.7);
      all.forEach((b) => b.finish(fade));
    },
    dispose() {
      all.forEach((b) => b.dispose());
    },
  };
}
