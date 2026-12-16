import { PatternId } from './types';

export interface CalloutSpec {
  id: string;
  /** Local/world 3D anchor point attached to a landmark on the sculpture */
  anchor: (v: Record<string, number>) => [number, number, number];
  /** Screen-space box offset relative to viewport center-quadrant side */
  side: 'left' | 'right';
  /** Vertical anchor band in viewport percent (keeps clear of header & dock) */
  slotY: number;
  /** Title line (plain concise German) */
  label: string;
  /** Primary numeric / formula readout */
  value: (v: Record<string, number>) => string;
  /** Quiet explanatory subline */
  detail: (v: Record<string, number>) => string;
}

const fmt = (n: number, dec = 2) => n.toFixed(dec).replace('.', ',');

export const PATTERN_CALLOUTS: Record<PatternId, CalloutSpec[]> = {
  fibonacci: [
    {
      id: 'fib-angle',
      anchor: (v) => [3.4, Math.max(-0.6, v.dome * 0.15), 1.4],
      side: 'right',
      slotY: 28,
      label: 'Goldener Winkel',
      value: (v) => `${fmt(v.angle, 2)}°`,
      detail: (v) => {
        const diff = Math.abs(v.angle - 137.508);
        return diff < 0.08
          ? 'Optimum · φ ≈ 1,618'
          : `Δ ${fmt(diff, 2)}° zum Optimum`;
      },
    },
    {
      id: 'fib-core',
      anchor: (v) => [-0.4, Math.max(-0.2, v.dome * 1.15), 0.2],
      side: 'left',
      slotY: 32,
      label: 'Spiral-Kern',
      value: (v) => `${Math.round(v.count)} Elemente`,
      detail: (v) => {
        const bp = v._bloom ?? 1;
        const pct = Math.round(bp * 100);
        if (bp < 0.25) return `Knospe · Wachstum ${pct} %`;
        if (bp < 0.96) return `Aufblühen · Wachstum ${pct} %`;
        return 'Volle Blüte · rₙ = c · √n';
      },
    },
    {
      id: 'fib-dome',
      anchor: (v) => [2.2, Math.max(-1.6, v.dome * -0.55), -2.4],
      side: 'right',
      slotY: 56,
      label: 'Raumkrümmung',
      value: (v) => `k = ${fmt(v.dome, 2)}`,
      detail: (v) =>
        v.dome > 0.2
          ? 'Konvexe Kuppel'
          : v.dome < -0.2
          ? 'Konkaver Kelch'
          : 'Ebene Scheibe',
    },
  ],
  nautilus: [
    {
      id: 'naut-growth',
      anchor: () => [3.4, 0.7, 0.8],
      side: 'right',
      slotY: 29,
      label: 'Wachstumsfaktor',
      value: (v) => `b = ${fmt(v.growth, 3)}`,
      detail: () => 'r(θ) = a · e^(b·θ)',
    },
    {
      id: 'naut-chambers',
      anchor: () => [-2.2, 0.2, 1.4],
      side: 'left',
      slotY: 34,
      label: 'Kammer-Septen',
      value: (v) => `${Math.round(v.chambers)} Segmente`,
      detail: (v) => `${fmt(v.turns, 1)} Windungen`,
    },
    {
      id: 'naut-pitch',
      anchor: (v) => [1.4, Math.min(1.6, v.pitch * 0.9), -1.8],
      side: 'right',
      slotY: 56,
      label: 'Raumhöhe',
      value: (v) => `h = ${fmt(v.pitch, 2)}`,
      detail: () => 'Selbstähnliche Helix',
    },
  ],
  wave: [
    {
      id: 'wave-amp',
      anchor: (v) => [2.1, Math.min(1.9, v.amplitude * 0.65), 1.4],
      side: 'right',
      slotY: 27,
      label: 'Wellenkamm',
      value: (v) => `A = ${fmt(v.amplitude, 2)}`,
      detail: (v) => `k = ${fmt(v.frequency, 2)} rad/m`,
    },
    {
      id: 'wave-sym',
      anchor: () => [-2.5, 0.15, 0.8],
      side: 'left',
      slotY: 35,
      label: 'Symmetrie',
      value: (v) => `m = ${Math.round(v.symmetry)}`,
      detail: (v) =>
        Math.round(v.symmetry) === 0
          ? 'Konzentrische Ringe'
          : `${Math.round(v.symmetry) * 2} Knotenlinien`,
    },
    {
      id: 'wave-decay',
      anchor: () => [3.6, -0.1, -1.6],
      side: 'right',
      slotY: 56,
      label: 'Hüllkurve',
      value: () => 'e^(−0,17·r)',
      detail: () => 'Radiale Dämpfung',
    },
  ],
  lissajous: [
    {
      id: 'lis-ratio',
      anchor: () => [2.2, 1.5, 1.1],
      side: 'right',
      slotY: 28,
      label: 'Frequenz-Triade',
      value: (v) =>
        `${Math.round(v.freqA)} : ${Math.round(v.freqB)} : ${Math.round(v.freqC)}`,
      detail: () => 'Harmonisches Intervall',
    },
    {
      id: 'lis-phase',
      anchor: () => [-2.4, 0.25, 0.9],
      side: 'left',
      slotY: 36,
      label: 'Phasenverschiebung',
      value: (v) => `δ = ${Math.round(v.phase)}°`,
      detail: () => 'Räumliche Verdrehung',
    },
    {
      id: 'lis-orbit',
      anchor: () => [1.9, -1.6, -1.2],
      side: 'right',
      slotY: 56,
      label: 'Resonanzbahn',
      value: () => 'T = 2π',
      detail: () => 'Geschlossene 3D-Kurve',
    },
  ],
  lorenz: [
    {
      id: 'lor-rho',
      anchor: () => [2.6, 0.7, 0.6],
      side: 'right',
      slotY: 29,
      label: 'Konvektions-Pol',
      value: (v) => `ρ = ${fmt(v.rho, 1)}`,
      detail: () => 'Rechter Attraktor-Flügel',
    },
    {
      id: 'lor-sigma',
      anchor: () => [-2.6, 0.9, -0.4],
      side: 'left',
      slotY: 33,
      label: 'System-Parameter',
      value: (v) => `σ = ${fmt(v.sigma, 1)} · β = ${fmt(v.beta, 2)}`,
      detail: () => 'RK2-Echtzeitintegration',
    },
    {
      id: 'lor-saddle',
      anchor: () => [0.2, -1.9, 0.6],
      side: 'right',
      slotY: 57,
      label: 'Sattelpunkt',
      value: () => 'Chaos-Schwelle',
      detail: () => 'Deterministisch · aperiodisch',
    },
  ],
  rose: [
    {
      id: 'rose-petals',
      anchor: (v) => [2.4 * v.openness, 0.25, 1.3],
      side: 'right',
      slotY: 28,
      label: 'Blatt-Symmetrie',
      value: (v) => `n = ${Math.round(v.petals)}`,
      detail: () => 'r(θ) = |cos(nθ / 2)|',
    },
    {
      id: 'rose-layers',
      anchor: () => [-1.9, 0.6, 0.8],
      side: 'left',
      slotY: 33,
      label: 'Schicht-Staffelung',
      value: (v) => `${Math.round(v.layers)} Ebenen`,
      detail: (v) => `Δφ = ${fmt(v.twist, 2)} rad`,
    },
    {
      id: 'rose-open',
      anchor: (v) => [2.1, -0.85, -1.8 * Math.min(1.3, v.openness)],
      side: 'right',
      slotY: 56,
      label: 'Kelch-Öffnung',
      value: (v) => `s = ${fmt(v.openness, 2)}`,
      detail: () => 'Organische Krümmung',
    },
  ],
  fourier: [
    {
      id: 'fou-epi',
      anchor: () => [-3.35, 1.35, 0],
      side: 'left',
      slotY: 27,
      label: 'Epizykel-Kette',
      value: (v) => {
        let count = 0;
        for (let k = 1; k <= 8; k++) if ((v[`h${k}`] ?? 0) > 0.02) count++;
        return `${count} / 8 Obertöne`;
      },
      detail: (v) => `f₀ = ${fmt(v.frequency, 2)}× · Additiv`,
    },
    {
      id: 'fou-wave',
      anchor: (v) => [1.5, Math.min(1.8, v.amplitude * 0.72), 0.3],
      side: 'right',
      slotY: 27,
      label: 'Überlagerung',
      value: (v) => `A = ${fmt(v.amplitude, 2)}`,
      detail: (v) => `Helix-Tiefe ${Math.round((v.helix ?? 0) * 100)} %`,
    },
    {
      id: 'fou-sum',
      anchor: () => [4.5, -0.25, 0.2],
      side: 'right',
      slotY: 52,
      label: 'Summenwelle',
      value: () => 'y(t) = Σ hₖ·sin(kωt)',
      detail: () => 'Klangfarbe in Echtzeit',
    },
  ],
  torusknot: [
    {
      id: 'tk-pq',
      anchor: () => [2.6, 1.15, 0.9],
      side: 'right',
      slotY: 28,
      label: 'Knotentyp',
      value: (v) => `T(${Math.round(v.p)}, ${Math.round(v.q)})`,
      detail: (v) => {
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const comp = gcd(Math.round(v.p), Math.round(v.q));
        return comp === 1 ? '1 geschlossene Bahn' : `${comp} verschränkte Ringe`;
      },
    },
    {
      id: 'tk-torus',
      anchor: () => [-2.4, 0.1, 1.2],
      side: 'left',
      slotY: 34,
      label: 'Torus-Träger',
      value: () => 'R = 2,45 · r = 1,05',
      detail: () => 'Parametrische Einbettung',
    },
    {
      id: 'tk-tube',
      anchor: () => [1.9, -1.25, -1.4],
      side: 'right',
      slotY: 56,
      label: 'Rohrprofil',
      value: (v) => `ρ = ${fmt(v.tube, 2)}`,
      detail: () => '3D-Frenet-Hüllrohr',
    },
  ],
  mobius: [
    {
      id: 'mob-twist',
      anchor: () => [2.7, 0.9, 0.8],
      side: 'right',
      slotY: 28,
      label: 'Halbdrehungen',
      value: (v) => `k = ${Math.round(v.twists)}`,
      detail: (v) =>
        Math.round(v.twists) % 2 === 1
          ? 'Nicht-orientierbar · 1 Seite'
          : 'Orientierbar · 2 Seiten',
    },
    {
      id: 'mob-edge',
      anchor: () => [-2.5, -0.1, 1.3],
      side: 'left',
      slotY: 34,
      label: 'Randkurve',
      value: (v) => (Math.round(v.twists) % 2 === 1 ? 'L = 4π (einfach)' : '2 getrennte Ränder'),
      detail: (v) => `Breite b = ${fmt(v.width, 2)}`,
    },
    {
      id: 'mob-ripple',
      anchor: () => [1.8, -0.9, -1.6],
      side: 'right',
      slotY: 56,
      label: 'Rand-Welle',
      value: (v) => `δ = ${fmt(v.ripple, 2)}`,
      detail: () => 'Harmonische Torsion',
    },
  ],
  superformula: [
    {
      id: 'sup-sym',
      anchor: () => [2.3, 1.1, 1.1],
      side: 'right',
      slotY: 28,
      label: 'Rotationssymmetrie',
      value: (v) => `m = ${Math.round(v.symmetry)}`,
      detail: () => 'Sphärisches Produkt r₁·r₂',
    },
    {
      id: 'sup-exp',
      anchor: () => [-2.2, 0.25, 1.3],
      side: 'left',
      slotY: 34,
      label: 'Formexponenten',
      value: (v) => `n₁ = ${fmt(v.n1, 2)} · n₂ = ${fmt(v.n2, 2)}`,
      detail: (v) => (v.n1 < 1.1 ? 'Stern- & Blütenform' : 'Gerundete Zellform'),
    },
    {
      id: 'sup-pulse',
      anchor: () => [1.8, -1.2, -1.4],
      side: 'right',
      slotY: 56,
      label: 'Morphogenese',
      value: (v) => `${fmt(v.pulse, 2)}× Atmung`,
      detail: () => 'Gielis-Superellipsoid',
    },
  ],
  lsystem: [
    {
      id: 'ls-gen',
      anchor: () => [0, 1.9, 0.4],
      side: 'right',
      slotY: 27,
      label: 'Verzweigung',
      value: (v) => `${Math.round(v.generations)} Generationen`,
      detail: (v) => `Astwinkel ${Math.round(v.angle)}°`,
    },
    {
      id: 'ls-ratio',
      anchor: () => [-1.6, 0.4, 0.6],
      side: 'left',
      slotY: 34,
      label: 'Skalierung',
      value: (v) => `r = ${fmt(v.ratio, 2)}`,
      detail: () => 'Selbstähnliche Krone',
    },
    {
      id: 'ls-growth',
      anchor: () => [1.3, -1.6, 0.4],
      side: 'right',
      slotY: 56,
      label: 'Wachstumsphase',
      value: (v) => `${Math.round((v.growth ?? 1) * 100)} %`,
      detail: () => 'Rekursive L-System-Regel',
    },
  ],
  helix: [
    {
      id: 'hx-turns',
      anchor: () => [1.55, 1.6, 0.5],
      side: 'right',
      slotY: 28,
      label: 'Ganghöhe',
      value: (v) => `${fmt(v.turns, 1)} Windungen`,
      detail: () => 'Rechtsgängige Doppelhelix',
    },
    {
      id: 'hx-rungs',
      anchor: () => [-1.4, 0.1, 0.8],
      side: 'left',
      slotY: 34,
      label: 'Basenpaare',
      value: (v) => `${Math.round(v.rungs)} Sprossen`,
      detail: (v) => `Radius R = ${fmt(v.radius, 2)}`,
    },
    {
      id: 'hx-anti',
      anchor: () => [1.2, -1.6, -0.7],
      side: 'right',
      slotY: 56,
      label: 'Strangsymmetrie',
      value: () => 'Δφ = 180°',
      detail: () => 'Antiparallele Rückgrate',
    },
  ],
  hyperboloid: [
    {
      id: 'hy-twist',
      anchor: () => [1.9, 1.6, 0.9],
      side: 'right',
      slotY: 28,
      label: 'Torsionswinkel',
      value: (v) => `Δφ = ${Math.round(v.twist)}°`,
      detail: () => 'Doppelte Regelfläche',
    },
    {
      id: 'hy-struts',
      anchor: () => [-1.8, 0.0, 0.8],
      side: 'left',
      slotY: 34,
      label: 'Stabwerk',
      value: (v) => `${Math.round(v.struts) * 2} Geraden`,
      detail: (v) => `Höhe h = ${fmt(v.height, 1)}`,
    },
    {
      id: 'hy-waist',
      anchor: (v) => {
        const w = v.waist * Math.cos((v.twist * Math.PI) / 360);
        return [Math.max(0.4, w), 0, -0.6];
      },
      side: 'right',
      slotY: 56,
      label: 'Taillenkreis',
      value: (v) => `r₀ = ${fmt(v.waist * Math.cos((v.twist * Math.PI) / 360), 2)}`,
      detail: () => 'r₀ = R · cos(Δφ / 2)',
    },
  ],
  platonic: [
    {
      id: 'pl-euler',
      anchor: () => [1.9, 1.3, 0.9],
      side: 'right',
      slotY: 28,
      label: 'Eulersche Zahl',
      value: () => 'E − K + F = 2',
      detail: (v) => {
        const names = ['Tetraeder', 'Oktaeder', 'Ikosaeder', 'Dodekaeder'];
        return names[Math.max(0, Math.min(3, Math.round(v.order)))];
      },
    },
    {
      id: 'pl-dual',
      anchor: () => [-2.1, 0.1, 0.9],
      side: 'left',
      slotY: 34,
      label: 'Dual-Körper',
      value: (v) => `${Math.round((v.dual ?? 0) * 100)} % sichtbar`,
      detail: () => 'Konjugiertes Kantengitter',
    },
    {
      id: 'pl-exp',
      anchor: () => [1.6, -1.3, -1.1],
      side: 'right',
      slotY: 56,
      label: 'Facetten-Spreizung',
      value: (v) => `δ = ${fmt(v.explode, 2)}`,
      detail: (v) => `Teilungsebene ${Math.round(v.detail)}`,
    },
  ],
  pi: [
    {
      id: 'pi-mc',
      anchor: () => [2.1, 0.55, 0.8],
      side: 'right',
      slotY: 28,
      label: 'Monte-Carlo-Wert',
      value: (v) =>
        (v._piTotal ?? 0) > 0
          ? `π ≈ ${(v._piEst ?? Math.PI).toFixed(5).replace('.', ',')}`
          : 'Starte …',
      detail: (v) => {
        const diff = Math.abs((v._piEst ?? Math.PI) - Math.PI);
        return (v._piTotal ?? 0) > 0
          ? `Δ ${diff.toFixed(5).replace('.', ',')} · ${Math.round(v._piTotal ?? 0)} Pkt.`
          : '4 · Treffer / Gesamt';
      },
    },
    {
      id: 'pi-arch',
      anchor: () => [-2.85, 0.1, 1.3],
      side: 'left',
      slotY: 32,
      label: 'Archimedes-Grenzen',
      value: (v) => {
        const n = Math.max(3, Math.round(v.polygon ?? 10));
        const low = n * Math.sin(Math.PI / n);
        const high = n * Math.tan(Math.PI / n);
        return `${fmt(low, 3)} < π < ${fmt(high, 3)}`;
      },
      detail: (v) => `${Math.round(v.polygon ?? 10)}-Eck innen & außen`,
    },
    {
      id: 'pi-ratio',
      anchor: () => [2.5, -0.25, -2.1],
      side: 'right',
      slotY: 56,
      label: 'Trefferquote',
      value: (v) => {
        const total = v._piTotal ?? 0;
        const inside = v._piInside ?? 0;
        const pct = total > 0 ? (inside / total) * 100 : 78.5;
        return `${fmt(pct, 1)} % im Kreis`;
      },
      detail: () => 'Sollwert: π/4 ≈ 78,5 %',
    },
  ],
  growth: [
    {
      id: 'gr-exp',
      anchor: () => [2.4, 2.2, -1.2],
      side: 'right',
      slotY: 26,
      label: 'Exponentiell',
      value: (v) => `k = ${fmt(v.rate, 2)}`,
      detail: () => 'f(t) = a · e^(k·t)',
    },
    {
      id: 'gr-logi',
      anchor: () => [1.8, 0.9, 0.0],
      side: 'right',
      slotY: 52,
      label: 'Logistische Grenze',
      value: (v) => `L = ${fmt(v.limit, 1)}`,
      detail: () => 'Asymptotische Sättigung',
    },
    {
      id: 'gr-lin',
      anchor: () => [-2.2, -0.4, 1.3],
      side: 'left',
      slotY: 42,
      label: 'Startwert',
      value: (v) => `a = ${fmt(v.start, 1)}`,
      detail: () => 'Linear · Log · Gompertz',
    },
  ],
  ulam: [
    {
      id: 'ul-n',
      anchor: () => [2.2, 1.1, 0.9],
      side: 'right',
      slotY: 30,
      label: 'Gitterumfang',
      value: (v) => {
        const s = Math.round(v.size);
        return `${s * s} Zahlen`;
      },
      detail: (v) => `${Math.round(v.size)} × ${Math.round(v.size)} Spirale`,
    },
    {
      id: 'ul-diag',
      anchor: () => [-2.0, 0.6, -1.2],
      side: 'left',
      slotY: 36,
      label: 'Primzahl-Diagonalen',
      value: () => 'n² + n + 41',
      detail: () => 'Eulers Primzahlpolynom',
    },
  ],
  rossler: [
    {
      id: 'ro-eq',
      anchor: () => [1.9, 1.6, 0.4],
      side: 'right',
      slotY: 28,
      label: 'Faltungsschwelle',
      value: (v) => `c = ${fmt(v.c, 1)}`,
      detail: () => 'Rückführung in die Spiralebene',
    },
    {
      id: 'ro-ab',
      anchor: () => [-2.1, -0.3, 0.9],
      side: 'left',
      slotY: 42,
      label: 'Systemparameter',
      value: (v) => `a=${fmt(v.a, 2)} · b=${fmt(v.b, 2)}`,
      detail: () => 'RK4-Phasenraumintegration',
    },
  ],
  aizawa: [
    {
      id: 'ai-pol',
      anchor: () => [0.2, 2.2, 0.2],
      side: 'right',
      slotY: 26,
      label: 'Polare Wirbelachse',
      value: (v) => `a = ${fmt(v.a, 2)}`,
      detail: () => 'Toroidale Strömungsrückkehr',
    },
    {
      id: 'ai-str',
      anchor: () => [-2.0, -0.2, 0.8],
      side: 'left',
      slotY: 44,
      label: 'Asymmetrie',
      value: (v) => `b=${fmt(v.b, 2)} · e=${fmt(v.e, 2)}`,
      detail: () => 'Nichtlineare Kopplung',
    },
  ],
  pendulum: [
    {
      id: 'pe-chaos',
      anchor: () => [0, 1.8, 0],
      side: 'right',
      slotY: 26,
      label: 'Aufhängung',
      value: (v) => `g = ${fmt(v.gravity, 1)} m/s²`,
      detail: () => 'Gekoppelte Energieerhaltung',
    },
    {
      id: 'pe-arm',
      anchor: () => [-1.6, -1.2, 0.4],
      side: 'left',
      slotY: 50,
      label: 'Unterer Arm',
      value: (v) => `L₂ = ${fmt(v.length2, 2)} · m₂ = ${fmt(v.mass2, 1)}`,
      detail: () => 'Sensibel gegen Anfangswinkel',
    },
  ],
  barnsley: [
    {
      id: 'ba-ifs',
      anchor: () => [1.3, 2.1, 0.2],
      side: 'right',
      slotY: 28,
      label: 'IFS-Punkte',
      value: (v) => `${Math.round(v.density)} Punkte`,
      detail: () => '4 affine Wahrscheinlichkeitsregeln',
    },
    {
      id: 'ba-curl',
      anchor: () => [-1.2, 0.4, 0.4],
      side: 'left',
      slotY: 44,
      label: 'Wölbung',
      value: (v) => `${fmt(v.curl, 2)}`,
      detail: () => 'Selbstähnliche Fiederstruktur',
    },
  ],
  mandelbrot: [
    {
      id: 'mb-it',
      anchor: () => [1.9, 1.4, -0.5],
      side: 'right',
      slotY: 28,
      label: 'Fluchtzeit-Tiefe',
      value: (v) => `${Math.round(v.iterations)} Iterationen`,
      detail: () => 'zₙ₊₁ = zₙ² + c',
    },
    {
      id: 'mb-morph',
      anchor: () => [-2.0, 0.5, 1.1],
      side: 'left',
      slotY: 42,
      label: 'Menge',
      value: (v) =>
        v.juliaMode > 0.05
          ? `Julia (${Math.round(v.juliaMode * 100)} %)`
          : 'Mandelbrot',
      detail: (v) => `cᵢ = ${fmt(v.juliaIm, 2)}`,
    },
  ],
  spirograph: [
    {
      id: 'sp-ratio',
      anchor: () => [2.2, 0.3, 0.8],
      side: 'right',
      slotY: 30,
      label: 'Übersetzung',
      value: (v) => `R=${Math.round(v.outerR)} : r=${Math.round(v.innerR)}`,
      detail: (v) => `Stiftabstand d = ${fmt(v.pen, 1)}`,
    },
    {
      id: 'sp-type',
      anchor: () => [-2.2, 0.1, -0.8],
      side: 'left',
      slotY: 42,
      label: 'Hypotrochoide',
      value: () => 'Rollkurve',
      detail: () => 'Innen abrollender Kreis',
    },
  ],
  chladni: [
    {
      id: 'ch-modes',
      anchor: () => [2.0, 0.5, 1.1],
      side: 'right',
      slotY: 30,
      label: 'Modenpaar',
      value: (v) => `(${Math.round(v.modeN)}, ${Math.round(v.modeM)})`,
      detail: () => 'Knotenlinien mit Amplitude 0',
    },
    {
      id: 'ch-sand',
      anchor: () => [-2.1, 0.3, -1.0],
      side: 'left',
      slotY: 42,
      label: 'Resonanzpartikel',
      value: (v) => `A = ${fmt(v.amp, 2)}`,
      detail: () => 'Stehende Plattenwelle',
    },
  ],
  klein: [
    {
      id: 'kl-topo',
      anchor: () => [1.9, 1.6, 0.2],
      side: 'right',
      slotY: 28,
      label: 'Topologie',
      value: () => 'χ = 0',
      detail: () => '1 Seite · ohne Rand',
    },
    {
      id: 'kl-rad',
      anchor: () => [-1.9, -0.4, 0.6],
      side: 'left',
      slotY: 44,
      label: 'Achter-Immersion',
      value: (v) => `R = ${fmt(v.radius, 2)}`,
      detail: () => 'Einbettung im ℝ³',
    },
  ],
  tesseract: [
    {
      id: 'te-4d',
      anchor: () => [1.8, 1.5, 0.5],
      side: 'right',
      slotY: 28,
      label: 'Hyperwürfel',
      value: () => '16 E · 32 K · 24 F',
      detail: () => '8 Würfelzellen im ℝ⁴',
    },
    {
      id: 'te-proj',
      anchor: () => [-1.9, -0.5, 0.8],
      side: 'left',
      slotY: 44,
      label: 'Projektion',
      value: (v) => `d = ${fmt(v.distance, 1)}`,
      detail: (v) => `XW ${fmt(v.rotXW, 2)} · YZ ${fmt(v.rotYZ, 2)}`,
    },
  ],
};
