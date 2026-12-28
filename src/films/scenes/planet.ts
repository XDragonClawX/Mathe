import * as THREE from 'three';
import { GOLDEN_GROWTH } from '../fibonacciSquares';
import { STORM_GROWTH } from '../growth';
import { CUE } from '../pointToGalaxy';
import { linear, mix, ramp } from '../types';
import { coastLines, isLand, onGlobe } from './coast';
import { disposeGroup, FilmLine, SpiralOverlay, type FilmPart } from './shared';
import { armAngle, swirlGeometry } from './swirl';
import { WireMaterial } from './wire';

/** Radius des Sturms im Verhältnis zur Erde, größer als in echt, damit man ihn wiederfindet */
const STORM_SIZE = 0.19;
/** Südlicher Indischer Ozean: Dort drehen sich Stürme im Uhrzeigersinn */
const STORM_AT = { lon: 68, lat: -18 };
const VIEW_AT = { lon: 40, lat: 0 };
const EDGE = 0.92;
const DOTS = 9000;
const RAD = Math.PI / 180;

function stormGeometry(): THREE.BufferGeometry {
  const gap = new THREE.Color('#5f8fc4'), cloud = new THREE.Color('#e6f0ff'), c = new THREE.Color();
  const smooth = THREE.MathUtils.smoothstep;
  return swirlGeometry({
    growth: STORM_GROWTH,
    arms: 3,
    shape: (r, arm, phase) => {
      const ragged = 0.5 + 0.25 * Math.sin(phase * 7 + r * 19) + 0.25 * Math.sin(phase * 11 - r * 31);
      const bands = smooth(arm + 0.22 * (ragged - 0.5), 0.3, 0.8);
      const core = 1 - smooth(r, 0.12, 0.42);
      const eye = smooth(r, 0.035, 0.075);
      const cover = Math.max(bands, core) * eye * (1 - smooth(r, 0.6 + 0.3 * arm, 1));
      const wall = Math.exp(-(((r - 0.095) / 0.05) ** 2));
      // Die Scheibe liegt auf der gekrümmten Erde
      const bend = Math.sqrt(1 / STORM_SIZE ** 2 - r * r) - 1 / STORM_SIZE;
      return {
        z: bend + 0.012 + (0.05 * cover + 0.05 * wall) * eye,
        color: c.lerpColors(gap, cloud, cover),
        alpha: cover * 0.96,
      };
    },
  });
}

/** Punkte auf dem Land, verteilt mit demselben Winkel wie die Kerne der Sonnenblume */
function landDots(material: THREE.Material): THREE.InstancedMesh {
  const places: THREE.Matrix4[] = [];
  const step = Math.PI * (3 - Math.sqrt(5));
  const out = new THREE.Vector3(), front = new THREE.Vector3(0, 0, 1);
  const turn = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < DOTS; i++) {
    const lat = Math.asin(1 - (2 * i + 1) / DOTS) / RAD;
    const lon = ((((i * step) / RAD) % 360) + 540) % 360 - 180;
    if (!isLand(lon, lat)) continue;
    out.set(...onGlobe(lon, lat));
    turn.setFromUnitVectors(front, out);
    places.push(new THREE.Matrix4().compose(out.multiplyScalar(1.003), turn, one));
  }
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.007, 10), material, places.length);
  places.forEach((place, i) => dots.setMatrixAt(i, place));
  dots.frustumCulled = false;
  return dots;
}

/** Wirbelsturm und Erde sind ein Stück: Der Film zoomt vom Sturm auf den Planeten hinaus */
export function createPlanet(): FilmPart {
  const group = new THREE.Group();
  const globe = new THREE.Group();
  group.add(globe);

  const sphere = new THREE.SphereGeometry(1, 144, 96);
  const uv = sphere.attributes.uv;
  sphere.setAttribute('grid', new THREE.Float32BufferAttribute(
    Array.from({ length: uv.count }, (_, i) => [uv.getX(i) * 36, uv.getY(i) * 18]).flat(), 2
  ));
  // Durchsichtige Kugel: erst das Gitter der Rückseite, dann nur ihre Tiefe,
  // damit die Küsten hinten verdeckt bleiben, dann das vordere Gitter
  const far = new WireMaterial({ width: 1, fill: 0.03, color: '#2c5f9e', glass: true, side: THREE.BackSide });
  far.light = 0.75;
  far.depthWrite = false;
  const depth = new THREE.MeshBasicMaterial({ colorWrite: false });
  const sea = new WireMaterial({ width: 1.1, fill: 0.03, color: '#3a78bd', glass: true, side: THREE.FrontSide });
  const body = [far, depth, sea].map((material, i) => {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1 + i * 0.1;
    // Undurchsichtiges käme sonst vor allem Durchsichtigen an die Reihe
    material.transparent = true;
    return mesh;
  });

  const dotMaterial = new THREE.MeshBasicMaterial({ color: '#a9d66f', transparent: true, depthWrite: false });
  const dots = landDots(dotMaterial);
  dots.renderOrder = 2;
  globe.add(...body, dots);
  const coasts = coastLines(1.003).map(points => new FilmLine(points, '#f2dfa8', 1.5));
  coasts.forEach(line => { line.mesh.renderOrder = 2; globe.add(line.mesh); });

  const anchor = new THREE.Group();
  anchor.position.set(...onGlobe(STORM_AT.lon, STORM_AT.lat));
  anchor.rotation.set(-STORM_AT.lat * RAD, STORM_AT.lon * RAD, 0, 'YXZ');
  anchor.scale.setScalar(STORM_SIZE);
  globe.add(anchor);
  const spin = new THREE.Group();
  anchor.add(spin);
  const clouds = new WireMaterial({ width: 1.2, fill: 0.2, vertexColors: true });
  const storm = new THREE.Mesh(stormGeometry(), clouds);
  storm.renderOrder = 3;
  const spiral = new SpiralOverlay();
  spin.add(storm, spiral.mesh);

  return {
    group,
    update(t, view, hand) {
      const near = ramp(t, CUE.toStorm, CUE.storm);
      const show = ramp(t, CUE.toStorm + 0.3, CUE.storm - 1.4);
      const out = ramp(t, CUE.toEarth, CUE.earth);
      const away = ramp(t, CUE.toGalaxy, CUE.galaxy);
      const fade = 1 - linear(away, 0.9, 0.99);
      group.visible = show > 0.001 && fade > 0.001;
      if (!group.visible) return;
      sea.show = far.show = clouds.show = show * fade;
      dotMaterial.opacity = 0.42 * show * fade;
      coasts.forEach(line => line.show(1, 0.7 * show * fade));

      const close = Math.min(view.w * 0.42, view.h * 0.29) / STORM_SIZE;
      const whole = Math.min(view.w * 0.38, view.h * 0.265);
      const scale = close * (whole / close) ** out * Math.exp(2.4 * (1 - near) - 4.6 * away);
      globe.scale.setScalar(scale);
      // Anfangs liegt der Sturm in der Bildmitte, am Ende der ganze Planet
      globe.position.z = -scale * (1 - out) - 2.4 * (1 - near);
      const lon = mix(STORM_AT.lon, VIEW_AT.lon, out) - 24 * ramp(t, CUE.earth - 1, CUE.galaxy);
      const lat = mix(STORM_AT.lat, VIEW_AT.lat, out);
      globe.rotation.set(lat * RAD, -lon * RAD, 0);

      spin.rotation.z = -0.22 * (t - CUE.toStorm);
      const growth = mix(hand ?? GOLDEN_GROWTH, STORM_GROWTH, ramp(t, CUE.stormRefit, CUE.stormRefitEnd));
      spiral.bend(growth, STORM_GROWTH, armAngle(EDGE, STORM_GROWTH), EDGE, 0.08);
      spiral.show(
        ramp(t, CUE.stormSpiral, CUE.stormDrawn),
        linear(t, CUE.stormSpiral, CUE.stormSpiral + 0.3) * (1 - ramp(t, CUE.toEarth - 0.6, CUE.toEarth + 0.6))
      );
      // Schräg hereinkommen, zum Vergleichen gerade von oben
      group.rotation.x = -0.5 * (1 - ramp(t, CUE.storm - 2, CUE.stormSpiral + 0.3)) * near;
    },
    dispose: () => disposeGroup(group),
  };
}
