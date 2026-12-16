import { useEffect, useMemo, useState } from 'react';
import { PaletteConfig } from '../patterns/types';
import { SpiralSettings } from './SpiralControls';

export interface GoldenSpiralOverlayProps {
  visible: boolean;
  palette: PaletteConfig;
  /** Current height of the bottom bar in px, so the guide stays above it */
  dockHeight: number;
  /** Horizontal shift of the 3D view in px, so the guide stays on the model */
  shiftX: number;
  settings: SpiralSettings;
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
  dockHeight,
  shiftX,
  settings,
}: GoldenSpiralOverlayProps) {
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  const {
    rotationDeg,
    mirrored,
    centerMode,
    showSubdivision,
    showGoldenRays,
    scalePct,
    opacityPct,
  } = settings;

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
  const cx = w * 0.5 + shiftX;
  // Center the guide in the free area between header and dock
  const cy = (64 + h - dockHeight - 16) / 2;

  // Base unit size H in viewport pixels such that golden rect φ·H × H fits comfortably
  const availW = Math.max(220, w - 120 - 2 * shiftX);
  const availH = Math.max(180, h - dockHeight - 130);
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
        data-capture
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
    </>
  );
}
