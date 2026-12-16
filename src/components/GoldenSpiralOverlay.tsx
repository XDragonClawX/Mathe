import { CSSProperties, useEffect, useMemo, useState } from 'react';
import {
  FlipHorizontal2,
  RotateCw,
  SlidersHorizontal,
  Target,
  X,
} from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

export interface GoldenSpiralOverlayProps {
  visible: boolean;
  palette: PaletteConfig;
  dockCollapsed: boolean;
}

const PHI = (1 + Math.sqrt(5)) / 2;
const INV_PHI = 1 / PHI;
const LOG_B = (2 * Math.log(PHI)) / Math.PI; // ~0.3063489625 per radian (×φ every 90°)
const GOLDEN_ANGLE_RAD = (Math.PI * (3 - Math.sqrt(5))); // 137.507764°

// Asymptotic pole (golden eye) of the canonical [0..φ] × [0..1] rectangle
// Intersection of main diagonal (0,0)-(φ,1) and inner diagonal (φ,0)-(1,1)
const POLE_X = (PHI * PHI) / Math.sqrt(5); // ~1.1708203932
const POLE_Y = PHI / Math.sqrt(5); // ~0.7236067977

// Starting vector from pole to bottom-left corner (0, 1)
const START_DX = 0 - POLE_X;
const START_DY = 1 - POLE_Y;
const START_R = Math.hypot(START_DX, START_DY);
const START_THETA = Math.atan2(START_DY, START_DX);

interface SquareDef {
  x: number;
  y: number;
  size: number;
  arcPath: string;
  cornerX: number;
  cornerY: number;
  label?: string;
}

interface GoldenGeometry {
  squares: SquareDef[];
  spiralPath: string;
  outerDiagonal: [number, number, number, number];
  innerDiagonal: [number, number, number, number];
  cornerDots: Array<{ x: number; y: number; step: number }>;
}

/**
 * Generates exact unit-height canonical golden rectangle geometry in [0..φ] × [0..1].
 * Scaled cleanly into viewport pixels via SVG transform so there is zero drift at any DPR.
 */
function buildGoldenGeometry(): GoldenGeometry {
  const squares: SquareDef[] = [];
  const cornerDots: Array<{ x: number; y: number; step: number }> = [
    { x: 0, y: 1, step: 0 },
  ];

  let rx = 0;
  let ry = 0;
  let rw = PHI;
  let rh = 1;

  for (let i = 0; i < 9; i++) {
    const dir = i % 4;
    if (dir === 0) {
      // Left square
      const s = rh;
      const sx = rx;
      const sy = ry;
      const startX = sx;
      const startY = sy + s;
      const endX = sx + s;
      const endY = sy;
      squares.push({
        x: sx,
        y: sy,
        size: s,
        arcPath: `M ${startX.toFixed(6)} ${startY.toFixed(6)} A ${s.toFixed(6)} ${s.toFixed(6)} 0 0 1 ${endX.toFixed(6)} ${endY.toFixed(6)}`,
        cornerX: endX,
        cornerY: endY,
        label: i < 4 ? `φ⁰` : undefined,
      });
      cornerDots.push({ x: endX, y: endY, step: i + 1 });
      rx += s;
      rw -= s;
    } else if (dir === 1) {
      // Top square
      const s = rw;
      const sx = rx;
      const sy = ry;
      const startX = sx;
      const startY = sy;
      const endX = sx + s;
      const endY = sy + s;
      squares.push({
        x: sx,
        y: sy,
        size: s,
        arcPath: `M ${startX.toFixed(6)} ${startY.toFixed(6)} A ${s.toFixed(6)} ${s.toFixed(6)} 0 0 1 ${endX.toFixed(6)} ${endY.toFixed(6)}`,
        cornerX: endX,
        cornerY: endY,
        label: i < 4 ? `φ⁻¹` : undefined,
      });
      cornerDots.push({ x: endX, y: endY, step: i + 1 });
      ry += s;
      rh -= s;
    } else if (dir === 2) {
      // Right square
      const s = rh;
      const sx = rx + rw - s;
      const sy = ry;
      const startX = sx + s;
      const startY = sy;
      const endX = sx;
      const endY = sy + s;
      squares.push({
        x: sx,
        y: sy,
        size: s,
        arcPath: `M ${startX.toFixed(6)} ${startY.toFixed(6)} A ${s.toFixed(6)} ${s.toFixed(6)} 0 0 1 ${endX.toFixed(6)} ${endY.toFixed(6)}`,
        cornerX: endX,
        cornerY: endY,
        label: i < 4 ? `φ⁻²` : undefined,
      });
      cornerDots.push({ x: endX, y: endY, step: i + 1 });
      rw -= s;
    } else {
      // Bottom square
      const s = rw;
      const sx = rx;
      const sy = ry + rh - s;
      const startX = sx + s;
      const startY = sy + s;
      const endX = sx;
      const endY = sy;
      squares.push({
        x: sx,
        y: sy,
        size: s,
        arcPath: `M ${startX.toFixed(6)} ${startY.toFixed(6)} A ${s.toFixed(6)} ${s.toFixed(6)} 0 0 1 ${endX.toFixed(6)} ${endY.toFixed(6)}`,
        cornerX: endX,
        cornerY: endY,
        label: i < 4 ? `φ⁻³` : undefined,
      });
      cornerDots.push({ x: endX, y: endY, step: i + 1 });
      rh -= s;
    }
  }

  // True continuous golden logarithmic spiral: r(t) = START_R · e^(-LOG_B · t)
  // Clockwise (y-down) spiral passes through every exact golden rectangle corner.
  const tMin = -Math.PI * 0.48;
  const tMax = Math.PI * 5.0;
  const segments = 340;
  const parts: string[] = [];
  for (let s = 0; s <= segments; s++) {
    const t = tMin + (s / segments) * (tMax - tMin);
    const r = START_R * Math.exp(-LOG_B * t);
    const angle = START_THETA + t;
    const x = POLE_X + r * Math.cos(angle);
    const y = POLE_Y + r * Math.sin(angle);
    parts.push(`${s === 0 ? 'M' : 'L'} ${x.toFixed(5)} ${y.toFixed(5)}`);
  }

  return {
    squares,
    spiralPath: parts.join(' '),
    outerDiagonal: [0, 0, PHI, 1],
    innerDiagonal: [PHI, 0, 1, 1],
    cornerDots: cornerDots.slice(0, 6),
  };
}

const CANONICAL_LABELS = ['φ⁰', 'φ⁻¹', 'φ⁻²', 'φ⁻³'];

export function GoldenSpiralOverlay({
  visible,
  palette,
  dockCollapsed,
}: GoldenSpiralOverlayProps) {
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [mirrored, setMirrored] = useState<boolean>(false);
  const [centerMode, setCenterMode] = useState<'pole' | 'frame'>('frame');
  const [showSubdivision, setShowSubdivision] = useState<boolean>(true);
  const [showGoldenRays, setShowGoldenRays] = useState<boolean>(false);
  const [scalePct, setScalePct] = useState<number>(92);
  const [opacityPct, setOpacityPct] = useState<number>(72);
  const [controlsOpen, setControlsOpen] = useState<boolean>(true);

  const geometry = useMemo(() => buildGoldenGeometry(), []);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Build exact golden-angle (137.508°) rays and golden-ratio concentric rings around pole
  const polarGuides = useMemo(() => {
    const rayCount = 8;
    const maxR = 1.65;
    const rays: Array<{ x2: number; y2: number; index: number }> = [];
    for (let k = 0; k < rayCount; k++) {
      const a = START_THETA + k * GOLDEN_ANGLE_RAD;
      rays.push({
        x2: POLE_X + maxR * Math.cos(a),
        y2: POLE_Y + maxR * Math.sin(a),
        index: k,
      });
    }
    const ringScales = [
      INV_PHI * INV_PHI * INV_PHI,
      INV_PHI * INV_PHI,
      INV_PHI,
      1,
    ];
    return { rays, ringScales };
  }, []);

  if (!visible) return null;

  const { w, h } = viewport;
  const cx = w * 0.5;
  // Slightly raise center when bottom dock is expanded so the guide frames the 3D subject
  const cy = dockCollapsed ? h * 0.5 : h * 0.455;

  // Base unit size H in viewport pixels such that golden rect φ·H × H fits comfortably
  const availW = Math.max(220, w - 120);
  const availH = Math.max(180, h - (dockCollapsed ? 140 : 280));
  const baseH = Math.min(availH, availW / PHI);
  const pxScale = baseH * (scalePct / 100);

  // Anchor point mapped to screen center (cx, cy)
  const anchorX = centerMode === 'pole' ? POLE_X : PHI * 0.5;
  const anchorY = centerMode === 'pole' ? POLE_Y : 0.5;

  const mirrorSign = mirrored ? -1 : 1;
  const transform = `translate(${cx.toFixed(2)}, ${cy.toFixed(2)}) rotate(${rotationDeg}) scale(${(pxScale * mirrorSign).toFixed(4)}, ${pxScale.toFixed(4)}) translate(${(-anchorX).toFixed(5)}, ${(-anchorY).toFixed(5)})`;

  // Hairline stroke widths compensated for coordinate scale so lines stay exact CSS pixels
  const hairThin = 0.85 / pxScale;
  const hairMed = 1.15 / pxScale;
  const hairBold = 1.6 / pxScale;
  const dashPattern = `${(4 / pxScale).toFixed(5)} ${(4 / pxScale).toFixed(5)}`;
  const dashSubtle = `${(2.5 / pxScale).toFixed(5)} ${(4.5 / pxScale).toFixed(5)}`;
  const fontScale = 10 / pxScale;
  const dotRadius = 3.2 / pxScale;
  const poleRingRadius = 6.5 / pxScale;

  // Keep annotations upright even when mirrored or rotated
  const textUnflip = (tx: number, ty: number) =>
    `translate(${tx.toFixed(5)}, ${ty.toFixed(5)}) scale(${mirrorSign}, 1) rotate(${-rotationDeg})`;

  const masterOpacity = Math.max(0.15, Math.min(1, opacityPct / 100));

  return (
    <>
      {/* Full-Viewport Precision 2D SVG Golden Ratio Spiral Guide */}
      <div
        className="pointer-events-none fixed inset-0 z-[11] overflow-hidden"
        aria-hidden="true"
      >
        <svg
          width={w}
          height={h}
          viewBox={`0 0 ${w} ${h}`}
          className="block w-full h-full"
          fill="none"
          style={{ opacity: masterOpacity }}
        >
          <g transform={transform}>
            {/* Optional Classical Golden Rectangle Subdivision & Diagonals */}
            {showSubdivision && (
              <g>
                {/* Outer Golden Rectangle frame */}
                <rect
                  x={0}
                  y={0}
                  width={PHI}
                  height={1}
                  stroke="#07090e"
                  strokeOpacity={0.5}
                  strokeWidth={hairBold * 1.9}
                />
                <rect
                  x={0}
                  y={0}
                  width={PHI}
                  height={1}
                  stroke={palette.accentHex}
                  strokeOpacity={0.62}
                  strokeWidth={hairMed}
                />

                {/* Recursive subdivision squares */}
                {geometry.squares.map((sq, idx) => (
                  <rect
                    key={`sq-${idx}`}
                    x={sq.x}
                    y={sq.y}
                    width={sq.size}
                    height={sq.size}
                    stroke={palette.core}
                    strokeOpacity={Math.max(0.12, 0.36 - idx * 0.032)}
                    strokeWidth={hairThin}
                  />
                ))}

                {/* Construction diagonals locating the exact asymptotic golden eye */}
                <line
                  x1={geometry.outerDiagonal[0]}
                  y1={geometry.outerDiagonal[1]}
                  x2={geometry.outerDiagonal[2]}
                  y2={geometry.outerDiagonal[3]}
                  stroke={palette.core}
                  strokeOpacity={0.22}
                  strokeWidth={hairThin}
                  strokeDasharray={dashSubtle}
                />
                <line
                  x1={geometry.innerDiagonal[0]}
                  y1={geometry.innerDiagonal[1]}
                  x2={geometry.innerDiagonal[2]}
                  y2={geometry.innerDiagonal[3]}
                  stroke={palette.core}
                  strokeOpacity={0.22}
                  strokeWidth={hairThin}
                  strokeDasharray={dashSubtle}
                />

                {/* Subtle Fibonacci quarter-circle approximation arcs for visual comparison */}
                {geometry.squares.slice(0, 6).map((sq, idx) => (
                  <path
                    key={`arc-${idx}`}
                    d={sq.arcPath}
                    stroke={palette.core}
                    strokeOpacity={Math.max(0.1, 0.32 - idx * 0.035)}
                    strokeWidth={hairThin}
                    strokeDasharray={dashPattern}
                  />
                ))}

                {/* Corner intersection nodes along the logarithmic curve */}
                {geometry.cornerDots.map((dot) => (
                  <circle
                    key={`dot-${dot.step}`}
                    cx={dot.x}
                    cy={dot.y}
                    r={dotRadius * 0.72}
                    fill="#07090e"
                    stroke={palette.accentHex}
                    strokeWidth={hairThin}
                    strokeOpacity={0.78}
                  />
                ))}

                {/* Subtle canonical dimension labels */}
                <g transform={textUnflip(PHI * 0.5, -10 / pxScale)}>
                  <text
                    textAnchor="middle"
                    fill={palette.accentHex}
                    fillOpacity={0.82}
                    fontSize={fontScale}
                    fontFamily="var(--font-mono)"
                  >
                    1 : φ ≈ 1.6180
                  </text>
                </g>
                <g transform={textUnflip(-10 / pxScale, 0.5)}>
                  <text
                    textAnchor="end"
                    dominantBaseline="middle"
                    fill={palette.core}
                    fillOpacity={0.62}
                    fontSize={fontScale * 0.92}
                    fontFamily="var(--font-mono)"
                  >
                    1.000
                  </text>
                </g>
                <g transform={textUnflip(PHI + 10 / pxScale, 0.5)}>
                  <text
                    textAnchor="start"
                    dominantBaseline="middle"
                    fill={palette.core}
                    fillOpacity={0.5}
                    fontSize={fontScale * 0.85}
                    fontFamily="var(--font-mono)"
                  >
                    b ≈ 0.3063
                  </text>
                </g>

                {/* Square order labels for the first 4 golden ratios */}
                {geometry.squares.slice(0, 4).map((sq, idx) => (
                  <g
                    key={`lbl-${idx}`}
                    transform={textUnflip(
                      sq.x + 10 / pxScale,
                      sq.y + 13 / pxScale
                    )}
                  >
                    <text
                      textAnchor="start"
                      fill={palette.core}
                      fillOpacity={Math.max(0.32, 0.58 - idx * 0.08)}
                      fontSize={fontScale * 0.88}
                      fontFamily="var(--font-mono)"
                    >
                      {CANONICAL_LABELS[idx]}
                    </text>
                  </g>
                ))}
              </g>
            )}

            {/* Optional Polar Golden-Ratio Rings & 137.508° Divergence Rays */}
            {showGoldenRays && (
              <g>
                {polarGuides.ringScales.map((mult, idx) => (
                  <circle
                    key={`ring-${idx}`}
                    cx={POLE_X}
                    cy={POLE_Y}
                    r={START_R * mult * INV_PHI}
                    stroke={palette.accentHex}
                    strokeOpacity={0.22 + idx * 0.04}
                    strokeWidth={hairThin}
                    strokeDasharray={dashSubtle}
                  />
                ))}
                {polarGuides.rays.map((ray) => (
                  <line
                    key={`ray-${ray.index}`}
                    x1={POLE_X}
                    y1={POLE_Y}
                    x2={ray.x2}
                    y2={ray.y2}
                    stroke={palette.core}
                    strokeOpacity={ray.index === 0 ? 0.42 : 0.22}
                    strokeWidth={hairThin}
                  />
                ))}
                <g transform={textUnflip(POLE_X + 12 / pxScale, POLE_Y - 14 / pxScale)}>
                  <text
                    textAnchor="start"
                    fill={palette.core}
                    fillOpacity={0.78}
                    fontSize={fontScale * 0.9}
                    fontFamily="var(--font-mono)"
                  >
                    137.508°
                  </text>
                </g>
              </g>
            )}

            {/* Primary True Logarithmic Golden Spiral (two-pass for legibility over bright 3D highlights) */}
            <path
              d={geometry.spiralPath}
              stroke="#07090e"
              strokeOpacity={0.62}
              strokeWidth={hairBold * 2.2}
              strokeLinecap="round"
            />
            <path
              d={geometry.spiralPath}
              stroke={palette.accentHex}
              strokeOpacity={0.96}
              strokeWidth={hairBold}
              strokeLinecap="round"
            />

            {/* Golden Eye (Asymptotic Pole) Crosshair Reticle */}
            <g>
              <line
                x1={POLE_X - poleRingRadius * 1.9}
                y1={POLE_Y}
                x2={POLE_X + poleRingRadius * 1.9}
                y2={POLE_Y}
                stroke={palette.core}
                strokeOpacity={0.8}
                strokeWidth={hairThin}
              />
              <line
                x1={POLE_X}
                y1={POLE_Y - poleRingRadius * 1.9}
                x2={POLE_X}
                y2={POLE_Y + poleRingRadius * 1.9}
                stroke={palette.core}
                strokeOpacity={0.8}
                strokeWidth={hairThin}
              />
              <circle
                cx={POLE_X}
                cy={POLE_Y}
                r={poleRingRadius}
                stroke={palette.accentHex}
                strokeWidth={hairMed}
                fill="#07090e"
                fillOpacity={0.55}
              />
              <circle
                cx={POLE_X}
                cy={POLE_Y}
                r={dotRadius * 0.58}
                fill={palette.core}
              />
            </g>
          </g>
        </svg>
      </div>

      {/* Compact Comparative Calibration Strip (top-center, solid translucent obsidian — no backdrop-filter) */}
      <div className="fixed top-16 left-1/2 -translate-x-1/2 z-20 max-w-[calc(100vw-32px)]">
        {!controlsOpen ? (
          <button
            type="button"
            onClick={() => setControlsOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0a0d14]/90 border border-white/12 px-2.5 py-1 text-[11px] font-medium text-neutral-300 hover:text-white hover:border-white/22 transition-colors cursor-pointer"
          >
            <SlidersHorizontal
              className="w-3 h-3"
              aria-hidden="true"
              style={{ color: palette.accentHex }}
            />
            <span className="font-mono-math">φ = 1.618</span>
          </button>
        ) : (
          <div
            role="group"
            aria-label="Ausrichtung der Goldenen Spirale"
            className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 rounded-xl bg-[#0a0d14]/92 border border-white/12 px-3 py-1.5 text-[11px] text-neutral-300"
          >
            <span
              className="font-mono-math text-[10px] tracking-wide whitespace-nowrap"
              style={{ color: palette.accentHex }}
            >
              r = a·e^(0.306θ)
            </span>

            <span className="hidden sm:inline-block h-3.5 w-px bg-white/12" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setRotationDeg((prev) => (prev + 90) % 360)}
              title="Um 90° drehen"
              aria-label={`Um 90 Grad drehen (aktuell ${rotationDeg} Grad)`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCw className="w-3 h-3" aria-hidden="true" />
              <span className="font-mono-math text-[10px]">{rotationDeg}°</span>
            </button>

            <button
              type="button"
              onClick={() => setMirrored((prev) => !prev)}
              aria-pressed={mirrored}
              title="Horizontal spiegeln"
              aria-label="Spirale horizontal spiegeln"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                mirrored
                  ? 'bg-white/12 text-white'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <FlipHorizontal2 className="w-3 h-3" aria-hidden="true" />
              <span className="hidden sm:inline text-[10px]">Spiegeln</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setCenterMode((prev) => (prev === 'frame' ? 'pole' : 'frame'))
              }
              title="Zentrierung zwischen Goldenem Auge und Rechteck wechseln"
              aria-label="Zentrierung wechseln"
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                centerMode === 'pole'
                  ? 'bg-white/12 text-white'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Target className="w-3 h-3" aria-hidden="true" />
              <span className="text-[10px]">
                {centerMode === 'pole' ? 'Auge' : 'Rechteck'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowSubdivision((prev) => !prev)}
              aria-pressed={showSubdivision}
              title="Goldenes Rechteck ein-/ausblenden"
              className={`px-1.5 py-0.5 rounded text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                showSubdivision
                  ? 'bg-white/12 text-white'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              Quadrate
            </button>

            <button
              type="button"
              onClick={() => setShowGoldenRays((prev) => !prev)}
              aria-pressed={showGoldenRays}
              title="137,508° Strahlen & φ-Ringe ein-/ausblenden"
              className={`px-1.5 py-0.5 rounded text-[10px] transition-colors cursor-pointer whitespace-nowrap ${
                showGoldenRays
                  ? 'bg-white/12 text-white'
                  : 'text-neutral-400 hover:bg-white/10 hover:text-white'
              }`}
            >
              137.5°
            </button>

            <span className="hidden md:inline-block h-3.5 w-px bg-white/12" aria-hidden="true" />

            <label className="hidden md:inline-flex items-center gap-1.5 text-[10px] text-neutral-400 whitespace-nowrap">
              <span>Größe</span>
              <input
                type="range"
                min={45}
                max={145}
                step={1}
                value={scalePct}
                onChange={(e) => setScalePct(Number(e.target.value))}
                aria-label="Skalierung der Goldenen Spirale"
                className="phi-slider w-16"
                style={
                  {
                    '--slider-accent': palette.accentHex,
                    '--slider-progress': `${((scalePct - 45) / 100) * 100}%`,
                  } as CSSProperties
                }
              />
            </label>

            <label className="hidden md:inline-flex items-center gap-1.5 text-[10px] text-neutral-400 whitespace-nowrap">
              <span>Deckkraft</span>
              <input
                type="range"
                min={25}
                max={100}
                step={1}
                value={opacityPct}
                onChange={(e) => setOpacityPct(Number(e.target.value))}
                aria-label="Deckkraft der Goldenen Spirale"
                className="phi-slider w-14"
                style={
                  {
                    '--slider-accent': palette.accentHex,
                    '--slider-progress': `${((opacityPct - 25) / 75) * 100}%`,
                  } as CSSProperties
                }
              />
            </label>

            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              title="Kalibrierleiste einklappen"
              aria-label="Kalibrierleiste einklappen"
              className="p-0.5 text-neutral-500 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </>
  );
}
