import * as THREE from 'three';
import { spiralBeads } from '../fibonacciSquares';
import { armsAt, CUE } from '../pointToGalaxy';
import { linear, mix, pulse, ramp } from '../types';
import { disposeGroup, type FilmPart, type FilmView } from './shared';
import { WireMaterial } from './wire';

const SEEDS = 520;
const PETALS = 34;
const SEPALS = 21;
const ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Radius der Scheibe mit den Kernen */
export const discRadius = (view: FilmView) => Math.min(view.w * 0.25, view.h * 0.178);

/** So weit reicht die goldene Spirale, aus der die Kerne kommen, gemessen an der Scheibe */
const SPIRAL = 1.7;
export const spiralRadius = (view: FilmView) => discRadius(view) * SPIRAL;

/** Reihenfolge der Arme rund um den Rand: rank[Kern modulo Anzahl] */
function armRanks(arms: number): number[] {
  const turn = (m: number) => (m * ANGLE) % (Math.PI * 2);
  const order = Array.from({ length: arms }, (_, m) => m).sort((a, b) => turn(a) - turn(b));
  const rank: number[] = [];
  order.forEach((m, i) => { rank[m] = i; });
  return rank;
}

/** Gewölbtes Blütenblatt entlang +y, Länge 1 */
function petalGeometry(inner: string, outer: string): THREE.BufferGeometry {
  const rows = 18, cols = 8;
  const positions: number[] = [], colors: number[] = [], grid: number[] = [], index: number[] = [];
  const a = new THREE.Color(inner), b = new THREE.Color(outer), c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    const width = 0.018 + 0.15 * Math.sin(Math.PI * v ** 0.8) ** 0.75 * (1 - 0.25 * v);
    for (let i = 0; i <= cols; i++) {
      const u = (2 * i) / cols - 1;
      const ridge = Math.cos(u * Math.PI * 3);
      positions.push(u * width, v, 0.2 * Math.sin(v * 2.5) * v + u * u * 0.05 + ridge * 0.008);
      c.lerpColors(a, b, Math.min(1, v * 1.5)).multiplyScalar(0.86 + 0.14 * ridge);
      colors.push(c.r, c.g, c.b);
      grid.push((i / cols) * 4, v * 9);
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

export function createSunflower(): FilmPart {
  const group = new THREE.Group();
  const flower = new THREE.Group();
  group.add(flower);

  const seedGeometry = new THREE.LatheGeometry([
    [0.001, 0.62], [0.16, 0.5], [0.34, 0.22], [0.42, -0.1], [0.3, -0.4], [0.001, -0.5],
  ].map(([x, y]) => new THREE.Vector2(x, y)), 12).rotateX(Math.PI / 2);
  // Sechs Längslinien und zwei Ringe, mehr trägt ein so kleiner Kern nicht
  const uv = seedGeometry.attributes.uv;
  seedGeometry.setAttribute('grid', new THREE.Float32BufferAttribute(
    Array.from({ length: uv.count }, (_, i) => [uv.getX(i) * 6, uv.getY(i) * 2.5]).flat(), 2
  ));
  const seedMaterial = new WireMaterial({ width: 1.1, fill: 0.16 });
  const seeds = new THREE.InstancedMesh(seedGeometry, seedMaterial, SEEDS);
  seeds.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(SEEDS * 3), 3);

  const petalMaterial = new WireMaterial({ width: 1.3, fill: 0.15, vertexColors: true });
  const petals = new THREE.InstancedMesh(petalGeometry('#ff7a1a', '#ffc83a'), petalMaterial, PETALS);
  const sepals = new THREE.InstancedMesh(petalGeometry('#3f9a58', '#a5e070'), petalMaterial, SEPALS);
  // Boden zwischen den Kernen, sonst scheint die Schale hindurch
  const base = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64), new THREE.MeshBasicMaterial({ color: '#070504' })
  );
  base.position.z = -0.03;
  flower.add(base);
  [seeds, petals, sepals].forEach(mesh => { mesh.frustumCulled = false; flower.add(mesh); });

  const guides = new THREE.Group();
  flower.add(guides);
  const familyLines=[21,34].flatMap(step=>Array.from({length:step},(_,k)=>{
    const pts=[];
    for(let i=k;i<SEEDS-35;i+=step){
      const r=Math.sqrt((SEEDS-i)/SEEDS);
      pts.push(new THREE.Vector3(r*Math.cos(i*ANGLE),r*Math.sin(i*ANGLE),0.17));
    }
    const geometry=new THREE.BufferGeometry().setFromPoints(new THREE.CatmullRomCurve3(pts).getPoints(48));
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:step===21?'#ffc45c':'#59f2e4',transparent:true,depthWrite:false}));
    guides.add(line);
    return line;
  }));
  const ranks = { 21: armRanks(21), 34: armRanks(34) };
  const young = new THREE.Color('#b5e06a'), middle = new THREE.Color('#e08a3a'), old = new THREE.Color('#ffc45c');
  const armColors = {
    21: ['#ffbb40', '#ffde8a'].map(c => new THREE.Color(c)),
    34: ['#58f1e0', '#43bad0'].map(c => new THREE.Color(c)),
  };
  const matrix = new THREE.Matrix4(), color = new THREE.Color(), dark = new THREE.Color('#4a3626');
  const at = new THREE.Vector3(), size = new THREE.Vector3();
  const turn = new THREE.Quaternion(), euler = new THREE.Euler();
  const put = (mesh: THREE.InstancedMesh, i: number, scale: number) =>
    mesh.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(euler), size.setScalar(Math.max(1e-5, scale))));

  // Jeder Kern bekommt einen Platz auf der Spirale: innen bleibt innen. Von dort
  // nimmt er den kürzeren Weg herum zu seinem Platz in der Blüte.
  const { beads } = spiralBeads(SEEDS);
  const cream = new THREE.Color('#ffe9bf');
  const TAU = Math.PI * 2;
  const places = Array.from({ length: SEEDS }, (_, i) => {
    const age = SEEDS - i;
    const u = (age - 1) / (SEEDS - 1);
    const bead = beads[age - 1];
    const way = i * ANGLE - bead.a;
    return { age, u, from: bead, r: Math.sqrt(age / SEEDS), way: way - Math.round(way / TAU) * TAU };
  });

  function placeSeeds(t: number): void {
    const arms: 21 | 34 = t < CUE.arms34 - 0.3 ? 21 : 34;
    const from = arms === 21 ? CUE.arms21 : CUE.arms34;
    const strength = arms === 21
      ? pulse(t, from - 0.7, from, CUE.arms34 - 0.9, CUE.arms34 - 0.3)
      : pulse(t, from - 0.3, from + 0.2, CUE.armsEnd - 0.7, CUE.armsEnd);
    const lit = armsAt(t, from, arms);
    for (let i = 0; i < SEEDS; i++) {
      const { age, u, from: bead, r: home, way } = places[i];
      // Die Spirale zerfällt in Kerne, von innen her suchen sie ihren Platz
      const delay=age<6?age*0.13:0.78+0.58*Math.sqrt(u);
      const born = ramp(t, CUE.seeds + delay, CUE.seeds + delay + 0.28);
      const go = ramp(t, CUE.seeds + 0.9 + 1.4 * u, CUE.seeds + 3.9 + 1.4 * u);
      const r = mix(bead.r * SPIRAL, home, go);
      const a = bead.a + way * go;
      at.set(r * Math.cos(a), r * Math.sin(a), go * (0.13 * (1 - home * home) - 0.1 * Math.exp(-home * home * 22)));
      euler.set(0, 0, a);
      put(seeds, i, born * mix(0.03, 0.082 * linear(age, 0, 9) * (0.72 + 0.28 * home), go));
      if (home < 0.55) color.lerpColors(young, middle, home / 0.55);
      else color.lerpColors(middle, old, (home - 0.55) / 0.45);
      color.lerp(cream, 1 - go);
      if (strength > 0) {
        const rank = ranks[arms][i % arms];
        const own = rank < lit ? armColors[arms][rank % armColors[arms].length] : dark;
        color.lerp(own, strength * 0.92);
      }
      if(t>=58) color.lerp(dark,pulse(t,58,58.4,59.6,60)*0.84);
      seeds.setColorAt(i, color);
    }
    seeds.instanceMatrix.needsUpdate = true;
    seeds.instanceColor!.needsUpdate = true;
  }

  function placeLeaves(mesh: THREE.InstancedMesh, t: number, count: number, length: number, z: number, delay: number): void {
    for (let i = 0; i < count; i++) {
      // Rundum versetzt öffnen, nicht alle auf einmal
      const wait = delay + (((i * 13) % count) / count) * 1.4;
      const open = ramp(t, CUE.petals + wait, CUE.petalsEnd - 1.6 + wait);
      const a = ((i + (mesh === sepals ? 0.5 : 0)) / count) * Math.PI * 2;
      const uneven = Math.sin(i * 12.9898) * 0.5;
      at.set(0.9 * Math.cos(a), 0.9 * Math.sin(a), z + 0.03 * (i % 2));
      // Geschlossen stehen die Blätter nach vorn, offen liegen sie nach außen
      euler.set(mix(1.35, 0.1 + uneven * 0.12, open), 0, a - Math.PI / 2 + uneven * 0.06, 'ZXY');
      put(mesh, i, length * (0.92 + uneven * 0.14) * open);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    update(t, view) {
      const away = ramp(t, CUE.toShell, CUE.shell);
      group.visible = t > CUE.seeds && away < 0.999;
      if (!group.visible) return;
      placeSeeds(t);
      const both=pulse(t,58,58.4,59.7,60.6);
      guides.visible=both>0;
      familyLines.forEach(l=>l.material.opacity=both*0.85);
      placeLeaves(petals, t, PETALS, 0.8, -0.02, 0);
      placeLeaves(sepals, t, SEPALS, 0.88, -0.1, 0.2);
      const counting = pulse(t, CUE.arms21 - 0.8, CUE.arms21, CUE.armsEnd - 0.6, CUE.armsEnd + 0.4);
      base.scale.setScalar(Math.max(1e-4, 0.97 * Math.sqrt(ramp(t, CUE.seeds + 3, CUE.seedsEnd - 0.4))));
      // Als Perlen auf der Spirale und beim Zählen füllen sich die Kerne, die Blätter treten etwas zurück
      const string = 1 - ramp(t, CUE.seeds + 1.5, CUE.seeds + 4);
      seedMaterial.fill = Math.max(mix(0.16, 0.75, counting), string);
      petalMaterial.light = mix(1, 0.75, counting);
      // Mit der Schale schrumpfen, bis nur ein heller Punkt bleibt
      flower.scale.setScalar(discRadius(view) * (1-0.995*pulse(t,47.9,48.25,50.7,51)) * Math.exp((view.reduced?-0.8:-3.6) * away));
      // Von schräg vorn ansehen, zum Zählen gerade von oben
      const lean = pulse(t, CUE.seeds + 2.5, CUE.petalsEnd - 1, CUE.arms21 - 1.2, CUE.arms21);
      flower.rotation.set(view.reduced?0:-0.65 * lean, 0, view.reduced?0:0.25 * lean);
    },
    dispose: () => disposeGroup(group),
  };
}

