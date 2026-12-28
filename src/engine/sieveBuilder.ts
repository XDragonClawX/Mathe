import * as THREE from 'three';
import { PaletteConfig } from '../patterns/types';
import {
  ActivePatternObject,
  disposeObjectTree,
  DragUpdateResult,
} from './builderShared';
import {
  buildTwinFlags,
  listTwinPairs,
  primeFactorHex,
  readPrimeFilter,
  TWIN_GOLD_HEX,
} from '../patterns/primeFilter';
import { buildPrimePickItem } from './pickInspector';

const MAX_N = 400;
const ATLAS_COLS = 20;
const CELL_PX = 64;

function factorColor(p: number): THREE.Color {
  return new THREE.Color(primeFactorHex(p));
}

function createNumberAtlas(): THREE.CanvasTexture {
  const size = ATLAS_COLS * CELL_PX;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.font = '700 28px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';

  for (let n = 1; n <= MAX_N; n++) {
    const idx = n - 1;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    const cx = col * CELL_PX + CELL_PX * 0.5;
    const cy = row * CELL_PX + CELL_PX * 0.52;
    ctx.fillText(String(n), cx, cy);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

/** Teilt am Trennpunkt, sonst am Leerzeichen, das der Mitte am nächsten liegt. */
function splitInTwo(text: string): string[] {
  const parts = text.split(' · ');
  if (parts.length === 2) return parts;
  const middle = text.length / 2;
  let cut = -1;
  for (let i = text.indexOf(' '); i >= 0; i = text.indexOf(' ', i + 1)) {
    if (cut < 0 || Math.abs(i - middle) < Math.abs(cut - middle)) cut = i;
  }
  return cut < 0 ? [text] : [text.slice(0, cut), text.slice(cut + 1)];
}

function makeBannerSprite() {
  const canvas = document.createElement('canvas');
  canvas.width = 560;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.renderOrder = 15;
  sprite.scale.set(5.4, 0.81, 1);

  let lastKey = '';
  const setText = (text: string, color: string) => {
    const key = `${text}|${color}`;
    if (key === lastKey) return;
    lastKey = key;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '600 27px "IBM Plex Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(7, 9, 14, 0.92)';
    ctx.fillStyle = color;
    const lines = ctx.measureText(text).width > canvas.width - 16 ? splitInTwo(text) : [text];
    const lineY = (i: number) => canvas.height * 0.5 + (i - (lines.length - 1) / 2) * 34;
    lines.forEach((line, i) => ctx.strokeText(line, canvas.width * 0.5, lineY(i)));
    lines.forEach((line, i) => ctx.fillText(line, canvas.width * 0.5, lineY(i)));
    tex.needsUpdate = true;
  };
  return {
    sprite,
    setText,
    dispose: () => {
      tex.dispose();
      mat.dispose();
    },
  };
}

function computeSpiralCoords(maxN: number): Array<[number, number]> {
  const coords: Array<[number, number]> = [[0, 0]]; // index 0 unused
  let x = 0;
  let z = 0;
  let dx = 1;
  let dz = 0;
  let segLen = 1;
  let segDone = 0;
  let turns = 0;
  for (let n = 1; n <= maxN; n++) {
    coords.push([x, z]);
    x += dx;
    z += dz;
    segDone++;
    if (segDone === segLen) {
      segDone = 0;
      const tmp = dx;
      dx = -dz;
      dz = tmp;
      turns++;
      if (turns % 2 === 0) segLen++;
    }
  }
  return coords;
}

const SPIRAL_COORDS = computeSpiralCoords(MAX_N);

function buildSieveTable(n: number): {
  spf: Uint16Array;
  primesUpToRoot: number[];
  primeCount: number;
} {
  const spf = new Uint16Array(n + 1);
  spf[0] = 1;
  spf[1] = 1;
  const root = Math.floor(Math.sqrt(n));
  const primesUpToRoot: number[] = [];
  for (let p = 2; p <= n; p++) {
    if (spf[p] === 0) {
      if (p <= root) primesUpToRoot.push(p);
      for (let m = p * p; m <= n; m += p) {
        if (spf[m] === 0) spf[m] = p;
      }
    }
  }
  let primeCount = 0;
  for (let k = 2; k <= n; k++) if (spf[k] === 0) primeCount++;
  return { spf, primesUpToRoot, primeCount };
}

export function buildSieve(
  initialValues: Record<string, number>,
  initialPalette: PaletteConfig
): ActivePatternObject {
  const group = new THREE.Group();

  // Subtle recessed base plate
  const plateGeo = new THREE.BoxGeometry(7.9, 0.08, 7.9);
  const plateMat = new THREE.MeshStandardMaterial({
    color: '#0c111b',
    roughness: 0.75,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
  });
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, -0.34, 0);
  group.add(plate);

  // Tile boxes (InstancedMesh)
  const tileGeo = new THREE.BoxGeometry(1, 1, 1);
  // Base at y = 0, top at y = 1
  tileGeo.translate(0, 0.5, 0);
  const tileMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.34,
    metalness: 0.28,
    emissive: new THREE.Color('#090d16'),
    emissiveIntensity: 0.4,
  });
  const tiles = new THREE.InstancedMesh(tileGeo, tileMat, MAX_N);
  tiles.frustumCulled = false;
  group.add(tiles);

  // Crisp per-tile top-face numbers via single atlas ShaderMaterial
  const atlasTex = createNumberAtlas();
  const labelGeo = new THREE.PlaneGeometry(0.92, 0.92);
  labelGeo.rotateX(-Math.PI / 2);

  const uvOffsets = new Float32Array(MAX_N * 2);
  for (let n = 1; n <= MAX_N; n++) {
    const idx = n - 1;
    const col = idx % ATLAS_COLS;
    const row = Math.floor(idx / ATLAS_COLS);
    uvOffsets[idx * 2] = col / ATLAS_COLS;
    // Flip row because CanvasTexture flipY = true by default
    uvOffsets[idx * 2 + 1] = 1 - (row + 1) / ATLAS_COLS;
  }
  const uvOffsetAttr = new THREE.InstancedBufferAttribute(uvOffsets, 2);
  const inkArray = new Float32Array(MAX_N * 4);
  for (let i = 0; i < MAX_N; i++) {
    inkArray[i * 4] = 1;
    inkArray[i * 4 + 1] = 1;
    inkArray[i * 4 + 2] = 1;
    inkArray[i * 4 + 3] = 1;
  }
  const inkAttr = new THREE.InstancedBufferAttribute(inkArray, 4);

  const labelMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: atlasTex },
      uCell: { value: 1 / ATLAS_COLS },
    },
    vertexShader: `
      attribute vec2 aUvOffset;
      attribute vec4 aInk;
      varying vec2 vUv;
      varying vec4 vInk;
      void main() {
        vUv = aUvOffset + uv * (1.0 / ${ATLAS_COLS}.0);
        vInk = aInk;
        vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec2 vUv;
      varying vec4 vInk;
      void main() {
        vec4 tex = texture2D(uMap, vUv);
        float a = tex.a * vInk.a;
        if (a < 0.04) discard;
        gl_FragColor = vec4(vInk.rgb, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });

  labelGeo.setAttribute('aUvOffset', uvOffsetAttr);
  labelGeo.setAttribute('aInk', inkAttr);
  const labels = new THREE.InstancedMesh(labelGeo, labelMat, MAX_N);
  labels.frustumCulled = false;
  labels.renderOrder = 4;
  labels.userData.hideInWireframe = true;
  group.add(labels);

  // Active prime ring marker
  const ringGeo = new THREE.RingGeometry(0.42, 0.56, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const activeRing = new THREE.Mesh(ringGeo, ringMat);
  activeRing.renderOrder = 5;
  group.add(activeRing);

  // Glowing hop arcs tracing multiples p -> 2p -> 3p ... (or p -> p^2 -> p^2+p)
  const MAX_ARC_PTS = 520;
  const arcPos = new Float32Array(MAX_ARC_PTS * 3);
  const arcGeo = new THREE.BufferGeometry();
  arcGeo.setAttribute('position', new THREE.BufferAttribute(arcPos, 3));
  arcGeo.setDrawRange(0, 0);
  const arcMat = new THREE.LineBasicMaterial({
    color: initialPalette.accentHex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    toneMapped: false,
  });
  const arcLine = new THREE.Line(arcGeo, arcMat);
  arcLine.frustumCulled = false;
  arcLine.renderOrder = 6;
  group.add(arcLine);

  // Golden twin-prime bridge segments connecting adjacent (p, p+2)
  const MAX_TWIN_VERTS = 900;
  const twinPos = new Float32Array(MAX_TWIN_VERTS * 3);
  const twinGeo = new THREE.BufferGeometry();
  twinGeo.setAttribute('position', new THREE.BufferAttribute(twinPos, 3));
  twinGeo.setDrawRange(0, 0);
  const twinMat = new THREE.LineBasicMaterial({
    color: TWIN_GOLD_HEX,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    toneMapped: false,
  });
  const twinLines = new THREE.LineSegments(twinGeo, twinMat);
  twinLines.frustumCulled = false;
  twinLines.renderOrder = 6;
  group.add(twinLines);

  // Floating status readout banner
  const banner = makeBannerSprite();
  banner.sprite.position.set(0, 0.9, 4.35);
  group.add(banner.sprite);

  // Smooth per-tile animation heights
  const tileHeights = new Float32Array(MAX_N + 1);
  tileHeights.fill(0.24);

  // State
  let curValues = { ...initialValues };
  let curPalette = initialPalette;
  let lastLimit = -1;
  let table = buildSieveTable(100);
  let waveTime = 0;
  let lastActiveHandlePos: [number, number, number] = [0, 0.6, 0];

  tiles.userData.resolvePick = (instanceId: number | undefined, worldPt: THREE.Vector3) => {
    if (instanceId === undefined) return null;
    const n = instanceId + 1;
    if (n < 1 || n > lastLimit) return null;
    return buildPrimePickItem('sieve', n, [worldPt.x, worldPt.y, worldPt.z], {
      limit: lastLimit,
    });
  };

  const dummy = new THREE.Object3D();
  const labelDummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  const primeCore = new THREE.Color();
  const primeMid = new THREE.Color();
  const accentCol = new THREE.Color();
  const oneColor = new THREE.Color('#202633');
  const openColor = new THREE.Color('#2b3446');
  const darkBase = new THREE.Color('#111621');
  const white = new THREE.Color('#ffffff');

  function getTileXZ(n: number, limit: number, layoutMorph: number): [number, number, number] {
    const cols = Math.ceil(Math.sqrt(limit));
    const rows = Math.ceil(limit / cols);
    const gridSpan = 7.1;
    const cellG = gridSpan / Math.max(cols, rows);
    const idx = n - 1;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const gx = (col - (cols - 1) * 0.5) * cellG;
    const gz = (row - (rows - 1) * 0.5) * cellG;

    // Normalized spiral coordinates fitting same span
    const maxRing = Math.ceil((Math.sqrt(limit) - 1) * 0.5);
    const cellS = gridSpan / Math.max(3, maxRing * 2 + 1.4);
    const [sxIdx, szIdx] = SPIRAL_COORDS[n] ?? [0, 0];
    const sx = sxIdx * cellS;
    const sz = szIdx * cellS;

    const x = gx + (sx - gx) * layoutMorph;
    const z = gz + (sz - gz) * layoutMorph;
    const cell = cellG + (cellS - cellG) * layoutMorph;
    return [x, z, cell];
  }

  function syncFrame(dt: number, playing: boolean) {
    const limit = Math.max(36, Math.min(MAX_N, Math.round(curValues.limit ?? 100)));
    if (limit !== lastLimit) {
      lastLimit = limit;
      table = buildSieveTable(limit);
      waveTime = 0;
    }

    const layoutMorph = Math.max(0, Math.min(1, curValues.layout ?? 0));
    const speed = Math.max(0, curValues.speed ?? 0.85);
    const userStep = Math.round(curValues.primeStep ?? 0);
    const { mode: filterMode, factor: filterFactor } = readPrimeFilter(curValues);
    const twinFlags = filterMode === 2 ? buildTwinFlags(limit) : null;
    const filterCol = factorColor(filterFactor);
    const goldCol = new THREE.Color(TWIN_GOLD_HEX);
    const root = Math.floor(Math.sqrt(limit));
    const primes = table.primesUpToRoot;

    primeCore.set(curPalette.core);
    primeMid.set(curPalette.mid);
    accentCol.set(curPalette.accentHex);

    // Determine active prime p, completed cap, and sweep progress [0..1]
    let activeP = 0;
    let completedCap = root;
    let waveProg = 1;
    let finished = false;
    let bannerText = '';
    let bannerHex = curPalette.core;

    if (filterMode === 1) {
      activeP = filterFactor;
      completedCap = 0;
      waveProg = 1;
      bannerHex = primeFactorHex(filterFactor);
      bannerText = `Filter: p = ${filterFactor} · ${Math.floor(limit / filterFactor)} Vielfache bis ${limit}`;
    } else if (filterMode === 2) {
      activeP = 0;
      completedCap = root;
      waveProg = 1;
      finished = true;
      bannerHex = TWIN_GOLD_HEX;
      const pairCount = listTwinPairs(limit).length;
      bannerText = `Filter: Zwillinge bis ${limit} · ${pairCount} Paare (p, p + 2)`;
    } else if (userStep === 0) {
      const perPrimeDur = 2.35;
      const holdDur = 3.2;
      const cycleDur = primes.length * perPrimeDur + holdDur;
      if (playing && speed > 0) {
        waveTime = (waveTime + dt * speed) % Math.max(1, cycleDur);
      }
      const phaseIdx = Math.floor(waveTime / perPrimeDur);
      if (phaseIdx < primes.length) {
        activeP = primes[phaseIdx];
        completedCap = phaseIdx === 0 ? 1 : primes[phaseIdx - 1];
        waveProg = (waveTime - phaseIdx * perPrimeDur) / perPrimeDur;
        const fc = factorColor(activeP);
        bannerHex = `#${fc.getHexString()}`;
        bannerText = `p = ${activeP} · streicht ab ${activeP * activeP} (${activeP}²)`;
      } else {
        activeP = 0;
        completedCap = root;
        waveProg = 1;
        finished = true;
        bannerHex = curPalette.core;
        bannerText = `Fertig (√${limit} ≈ ${Math.sqrt(limit).toFixed(1)}) · ${table.primeCount} Primzahlen`;
      }
    } else {
      if (playing && speed > 0) {
        waveTime = (waveTime + dt * speed * 0.48) % 1;
      }
      if (userStep === 1) {
        activeP = 0;
        completedCap = 1;
        waveProg = 0;
        bannerHex = curPalette.accentHex;
        bannerText = `Start: 1 ist weder prim noch zusammengesetzt`;
      } else if (userStep > root) {
        activeP = 0;
        completedCap = root;
        waveProg = 1;
        finished = true;
        bannerHex = curPalette.core;
        bannerText = `Fertig (√${limit} ≈ ${Math.sqrt(limit).toFixed(1)}) · ${table.primeCount} Primzahlen`;
      } else {
        // Largest prime <= userStep is the active wave if it's in primesUpToRoot
        const activeIdx = primes.findIndex((p) => p === userStep);
        if (activeIdx >= 0) {
          activeP = userStep;
          completedCap = activeIdx === 0 ? 1 : primes[activeIdx - 1];
          waveProg = Math.min(1, waveTime * 1.15);
          const fc = factorColor(activeP);
          bannerHex = `#${fc.getHexString()}`;
          bannerText = `p = ${activeP} · streicht Vielfache ab ${activeP * activeP}`;
        } else {
          activeP = 0;
          completedCap = userStep;
          waveProg = 1;
          let rem = 0;
          for (let k = 2; k <= limit; k++) {
            const s = table.spf[k];
            if (s === 0 || s > completedCap) rem++;
          }
          bannerHex = curPalette.core;
          bannerText = `Alle Faktoren ≤ ${userStep} gestrichen · ${rem} übrig`;
        }
      }
    }

    const activeMaxVal =
      activeP > 0 ? activeP * activeP + (limit - activeP * activeP) * waveProg : 0;
    const activeFactorCol = activeP > 0 ? factorColor(activeP) : accentCol;
    const damp = 1 - Math.exp(-Math.min(0.08, dt) * 10);
    const pulse = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * 4.2);
    const breathe = 0.5 + 0.5 * Math.sin((performance.now() / 1000) * 2.1);
    const tileCenters = new Map<number, [number, number, number]>();

    let arcCount = 0;
    let lastArcX = 0;
    let lastArcY = 0;
    let lastArcZ = 0;
    let hasPrevArc = false;
    let ringPlaced = false;

    const pushArcPoint = (px: number, py: number, pz: number) => {
      if (arcCount >= MAX_ARC_PTS) return;
      arcPos[arcCount * 3] = px;
      arcPos[arcCount * 3 + 1] = py;
      arcPos[arcCount * 3 + 2] = pz;
      arcCount++;
    };

    const connectArc = (tx: number, ty: number, tz: number) => {
      if (!hasPrevArc) {
        pushArcPoint(tx, ty, tz);
        hasPrevArc = true;
      } else {
        const dist = Math.hypot(tx - lastArcX, tz - lastArcZ);
        const hopH = Math.min(1.15, 0.25 + dist * 0.22);
        const segs = 4;
        for (let s = 1; s <= segs; s++) {
          const t = s / segs;
          const ax = lastArcX + (tx - lastArcX) * t;
          const az = lastArcZ + (tz - lastArcZ) * t;
          const ay = lastArcY + (ty - lastArcY) * t + Math.sin(t * Math.PI) * hopH;
          pushArcPoint(ax, ay, az);
        }
      }
      lastArcX = tx;
      lastArcY = ty;
      lastArcZ = tz;
    };

    // Keep track of tile positions for arc hops in numerical order
    for (let n = 1; n <= MAX_N; n++) {
      const idx = n - 1;
      if (n > limit) {
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        tiles.setMatrixAt(idx, dummy.matrix);
        labels.setMatrixAt(idx, dummy.matrix);
        inkArray[idx * 4 + 3] = 0;
        continue;
      }

      const [wx, wz, cell] = getTileXZ(n, limit, layoutMorph);
      const tileW = cell * 0.84;
      const spfVal = table.spf[n];

      // Determine tile visual role
      let targetH = 0.28;
      let inkAlpha = 0.82;
      let inkR = 0.92;
      let inkG = 0.94;
      let inkB = 0.98;

      if (filterMode === 1) {
        if (n === filterFactor) {
          targetH = 0.86 + 0.08 * pulse;
          tmpColor.copy(filterCol).lerp(white, 0.3);
          inkR = 0.04;
          inkG = 0.06;
          inkB = 0.1;
          inkAlpha = 1;
          activeRing.visible = true;
          activeRing.position.set(wx, targetH + 0.04, wz);
          activeRing.scale.setScalar(cell * (0.95 + 0.1 * pulse));
          ringMat.color.copy(filterCol);
          lastActiveHandlePos = [wx, targetH + 0.12, wz];
          ringPlaced = true;
          connectArc(wx, targetH + 0.08, wz);
        } else if (n % filterFactor === 0) {
          const isPrimeSq = n === filterFactor * filterFactor;
          targetH = isPrimeSq ? 0.64 : 0.48;
          tmpColor.copy(filterCol).lerp(white, isPrimeSq ? 0.2 : 0.04);
          inkR = 0.04;
          inkG = 0.06;
          inkB = 0.1;
          inkAlpha = 1;
          connectArc(wx, targetH + 0.06, wz);
        } else {
          targetH = 0.07;
          tmpColor.copy(darkBase).multiplyScalar(0.65);
          inkAlpha = 0.16;
        }
      } else if (filterMode === 2) {
        if (twinFlags?.[n] === 1) {
          targetH = 0.72 + 0.06 * pulse;
          tmpColor.copy(goldCol).lerp(white, 0.16 + 0.1 * pulse);
          inkR = 0.05;
          inkG = 0.06;
          inkB = 0.08;
          inkAlpha = 1;
        } else {
          targetH = 0.07;
          tmpColor.copy(darkBase).multiplyScalar(0.65);
          inkAlpha = 0.16;
        }
      } else if (n === 1) {
        targetH = 0.1;
        tmpColor.copy(oneColor);
        inkAlpha = 0.35;
      } else if (n === activeP) {
        targetH = 0.82 + 0.08 * pulse;
        tmpColor.copy(activeFactorCol).lerp(white, 0.28);
        inkR = 0.05;
        inkG = 0.07;
        inkB = 0.1;
        inkAlpha = 1;

        activeRing.visible = true;
        activeRing.position.set(wx, targetH + 0.04, wz);
        activeRing.scale.setScalar(cell * (0.95 + 0.1 * pulse));
        ringMat.color.copy(activeFactorCol);
        lastActiveHandlePos = [wx, targetH + 0.12, wz];
        ringPlaced = true;
        connectArc(wx, targetH + 0.08, wz);
      } else if (spfVal !== 0 && spfVal <= completedCap) {
        // Already eliminated by an earlier prime factor
        targetH = 0.09;
        tmpColor.copy(darkBase).lerp(factorColor(spfVal), 0.26);
        inkAlpha = 0.26;
      } else if (activeP > 0 && n > activeP && n % activeP === 0 && n <= activeMaxVal) {
        // Currently struck by active prime wave!
        const hitDist = Math.abs(activeMaxVal - n);
        const flash = Math.max(0, 1 - hitDist / Math.max(activeP * 2.2, 6));
        const isFirstElim = spfVal === activeP;
        if (isFirstElim) {
          targetH = 0.09 + 0.34 * flash;
          tmpColor.copy(darkBase).lerp(activeFactorCol, 0.32 + 0.65 * flash);
          inkAlpha = 0.3 + 0.7 * flash;
        } else {
          // Already struck earlier, faint pulse shows the hop landed here too
          targetH = 0.09 + 0.1 * flash;
          tmpColor.copy(darkBase).lerp(factorColor(spfVal), 0.24).lerp(activeFactorCol, 0.25 * flash);
          inkAlpha = 0.26 + 0.25 * flash;
        }
        if (n >= activeP * activeP && isFirstElim) {
          connectArc(wx, Math.max(0.28, targetH + 0.08), wz);
        }
      } else if (spfVal === 0 && (finished || (activeP > 0 && n < activeP) || completedCap >= root)) {
        // Confirmed prime!
        const wave = finished
          ? Math.sin(breathe * Math.PI * 2 - (n / limit) * 4.5) * 0.06
          : 0;
        targetH = 0.56 + wave;
        tmpColor.copy(primeMid).lerp(primeCore, 0.45 + 0.2 * (1 - n / limit));
        inkR = 0.04;
        inkG = 0.06;
        inkB = 0.1;
        inkAlpha = 1;
      } else if (spfVal === 0 && n <= completedCap) {
        targetH = 0.56;
        tmpColor.copy(primeMid).lerp(primeCore, 0.5);
        inkR = 0.04;
        inkG = 0.06;
        inkB = 0.1;
        inkAlpha = 1;
      } else {
        // Still open / uneliminated candidate
        targetH = 0.32;
        tmpColor.copy(openColor);
        inkAlpha = 0.85;
      }

      // Very gentle museum tilt lift from front (+z) to back (-z)
      const tiltLift = -wz * 0.04;
      const curH = tileHeights[n] + (targetH - tileHeights[n]) * damp;
      tileHeights[n] = curH;
      const topY = -0.28 + tiltLift + Math.max(0.06, curH + 0.28);
      if (filterMode === 2 && twinFlags?.[n] === 1) {
        tileCenters.set(n, [wx, topY + 0.06, wz]);
      }

      dummy.position.set(wx, -0.28 + tiltLift, wz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(tileW, Math.max(0.06, curH + 0.28), tileW);
      dummy.updateMatrix();
      tiles.setMatrixAt(idx, dummy.matrix);
      tiles.setColorAt(idx, tmpColor);

      labelDummy.position.set(wx, topY + 0.008, wz);
      labelDummy.rotation.set(0, 0, 0);
      labelDummy.scale.set(tileW * 0.82, 1, tileW * 0.82);
      labelDummy.updateMatrix();
      labels.setMatrixAt(idx, labelDummy.matrix);

      inkArray[idx * 4] = inkR;
      inkArray[idx * 4 + 1] = inkG;
      inkArray[idx * 4 + 2] = inkB;
      inkArray[idx * 4 + 3] = inkAlpha;
    }

    tiles.instanceMatrix.needsUpdate = true;
    if (tiles.instanceColor) tiles.instanceColor.needsUpdate = true;
    labels.instanceMatrix.needsUpdate = true;
    inkAttr.needsUpdate = true;

    activeRing.visible = ringPlaced;
    arcLine.visible = arcCount >= 2;
    if (arcCount >= 2) {
      arcMat.color.copy(activeFactorCol);
      arcGeo.attributes.position.needsUpdate = true;
      arcGeo.setDrawRange(0, arcCount);
    }

    twinLines.visible = filterMode === 2;
    if (filterMode === 2) {
      let tv = 0;
      for (const [a, b] of listTwinPairs(limit)) {
        const pa = tileCenters.get(a);
        const pb = tileCenters.get(b);
        if (!pa || !pb) continue;
        const segs = 6;
        for (let s = 0; s < segs && tv + 2 <= MAX_TWIN_VERTS; s++) {
          const t1 = s / segs;
          const t2 = (s + 1) / segs;
          twinPos[tv * 3] = pa[0] + (pb[0] - pa[0]) * t1;
          twinPos[tv * 3 + 1] = pa[1] + (pb[1] - pa[1]) * t1 + Math.sin(t1 * Math.PI) * 0.42;
          twinPos[tv * 3 + 2] = pa[2] + (pb[2] - pa[2]) * t1;
          tv++;
          twinPos[tv * 3] = pa[0] + (pb[0] - pa[0]) * t2;
          twinPos[tv * 3 + 1] = pa[1] + (pb[1] - pa[1]) * t2 + Math.sin(t2 * Math.PI) * 0.42;
          twinPos[tv * 3 + 2] = pa[2] + (pb[2] - pa[2]) * t2;
          tv++;
        }
      }
      twinGeo.attributes.position.needsUpdate = true;
      twinGeo.setDrawRange(0, tv);
    }

    banner.setText(bannerText, bannerHex);
  }

  syncFrame(0.016, true);

  return {
    group,
    updateGeometry: (values, palette) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame(0.016, false);
    },
    updatePalette: (palette) => {
      curPalette = palette;
      syncFrame(0.016, false);
    },
    updateFrame: (_elapsed, delta, values, palette, playing) => {
      curValues = { ...values };
      curPalette = palette;
      syncFrame(Math.min(0.08, delta), playing);
    },
    getCalloutAnchors: () => [
      [2.2, 0.85, -1.6],
      [-2.2, 0.7, 1.4],
    ],
    getDragHandles: () =>
      activeRing.visible
        ? [
            {
              id: 'sieveStep',
              label: 'Siebschritt p anpassen',
              position: lastActiveHandlePos,
              hitRadiusPx: 30,
              plane: 'camera',
            },
          ]
        : [],
    onDragHandle: (handleId, localPoint): DragUpdateResult | null => {
      if (handleId !== 'sieveStep') return null;
      const limit = Math.max(36, Math.min(MAX_N, Math.round(curValues.limit ?? 100)));
      const root = Math.floor(Math.sqrt(limit));
      const t = Math.max(0, Math.min(1, (localPoint.x + 3.6) / 7.2));
      const nextStep = Math.round(t * root);
      curValues.primeStep = nextStep;
      return {
        values: { primeStep: nextStep },
        readout: nextStep === 0 ? 'Auto-Sieb' : `Siebschritt p ≤ ${nextStep}`,
      };
    },
    dispose: () => {
      atlasTex.dispose();
      banner.dispose();
      disposeObjectTree(group);
    },
  };
}
