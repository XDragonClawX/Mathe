import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PaletteConfig } from '../patterns/types';

const PHI = (1 + Math.sqrt(5)) / 2; // ≈ 1.61803398875
const GOLDEN_ANGLE = 137.508;
// Precomputed Fibonacci sequence for real convergent ratio calculation
const FIB = [1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987];

interface GrowthPoint {
  pct: number;
  growth: number;
  divergence: number;
  ratio: number;
  seedCount: number;
}

interface FibonacciGrowthChartProps {
  bloomProgress: number;
  angle: number;
  count: number;
  dome: number;
  palette: PaletteConfig;
  dockCollapsed: boolean;
}

function computeSeries(angle: number, count: number, dome: number): GrowthPoint[] {
  const steps = 25;
  const angleOffset = Math.abs(angle - GOLDEN_ANGLE);
  // Subtle exponential steepness shaped by spatial dome curvature
  const expK = 3.2 + Math.max(-0.8, Math.min(1.4, dome * 0.55));
  const denom = Math.pow(PHI, expK) - 1;
  const pts: GrowthPoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const p = i / steps;
    const pct = Math.round(p * 100);

    // Normalized exponential growth rate based on golden ratio Φ^(k·p)
    const growth = denom > 0 ? ((Math.pow(PHI, expK * p) - 1) / denom) * 100 : p * 100;

    // Real Fibonacci convergent ratio F(n+1)/F(n) approaching φ ≈ 1.618
    const fibIdx = Math.min(FIB.length - 2, Math.max(1, Math.round(1 + p * 12)));
    const ratio = FIB[fibIdx + 1] / FIB[fibIdx];
    const ratioErr = Math.abs(ratio - PHI) * 100;

    // Divergence combines natural F(n+1)/F(n) oscillation decay + live user angle deviation
    const angleDrift = angleOffset * (2.6 + 6.8 * p);
    const divergence = Math.min(100, ratioErr * 1.45 + angleDrift);

    pts.push({
      pct,
      growth: Number(growth.toFixed(1)),
      divergence: Number(divergence.toFixed(1)),
      ratio: Number(ratio.toFixed(4)),
      seedCount: Math.round(count * p),
    });
  }
  return pts;
}

export const FibonacciGrowthChart: React.FC<FibonacciGrowthChartProps> = ({
  bloomProgress,
  angle,
  count,
  dome,
  palette,
  dockCollapsed,
}) => {
  const [minimized, setMinimized] = useState(false);

  const data = useMemo(() => computeSeries(angle, count, dome), [angle, count, dome]);

  // Snap current bloom readout cleanly to nearest interpolated point
  const clampedBloom = Math.max(0, Math.min(1, bloomProgress));
  const currentPct = Math.round(clampedBloom * 100);
  const currentPoint = useMemo(() => {
    const idx = Math.min(data.length - 1, Math.round(clampedBloom * (data.length - 1)));
    return data[idx] ?? data[0];
  }, [data, clampedBloom]);

  // High-contrast secondary curve hue for dark obsidian canvas
  const isCoolPalette =
    palette.id === 'ocean' ||
    palette.id === 'indigo' ||
    palette.id === 'aurora' ||
    palette.id === 'violet' ||
    palette.id === 'moss' ||
    palette.id === 'obsidian';
  const divergenceColor = isCoolPalette ? '#e2c088' : '#79b2c7';

  return (
    <section
      aria-label="Fibonacci Wachstums- und Divergenzdiagramm"
      className={`fixed right-5 z-20 hidden md:block w-[278px] bg-[#0a0d14]/90 border border-white/[0.12] transition-all duration-200 ease-out ${
        dockCollapsed ? 'bottom-[74px]' : 'bottom-[218px]'
      }`}
    >
      {/* Delicate optical corner L-brackets matching TechCallouts */}
      <span
        className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l"
        style={{ borderColor: palette.accentHex }}
      />
      <span
        className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r"
        style={{ borderColor: palette.accentHex }}
      />
      <span
        className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l"
        style={{ borderColor: palette.accentHex }}
      />
      <span
        className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r"
        style={{ borderColor: palette.accentHex }}
      />

      {/* Header bar with live numeric metrics & collapse toggle */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/[0.08]">
        <div className="min-w-0">
          <h2 className="text-[11px] font-medium text-neutral-200 truncate">
            Wachstum &amp; φ-Divergenz
          </h2>
          <p className="font-mono-math text-[10px] text-neutral-400 truncate mt-0.5">
            <span style={{ color: palette.accentHex }}>
              {currentPoint.growth.toFixed(0)}%
            </span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span style={{ color: divergenceColor }}>
              Δ {currentPoint.divergence.toFixed(1)}
            </span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span>{currentPoint.ratio.toFixed(3).replace('.', ',')}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={() => setMinimized((prev) => !prev)}
          aria-expanded={!minimized}
          aria-label={minimized ? 'Diagramm öffnen' : 'Diagramm minimieren'}
          className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
        >
          {minimized ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Real-time Recharts Line Graph */}
      {!minimized && (
        <div className="px-2 pt-2.5 pb-2">
          <div className="h-[118px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data}
                margin={{ top: 6, right: 8, bottom: 2, left: -24 }}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="2 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="pct"
                  type="number"
                  domain={[0, 100]}
                  ticks={[0, 25, 50, 75, 100]}
                  tickFormatter={(v) => `${v}%`}
                  stroke="rgba(255,255,255,0.12)"
                  tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  ticks={[0, 50, 100]}
                  stroke="rgba(255,255,255,0.12)"
                  tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeDasharray: '2 2' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as GrowthPoint;
                    return (
                      <div className="bg-[#080a10]/95 border border-white/15 px-2.5 py-1.5 text-[10px] font-mono-math shadow-lg">
                        <div className="text-neutral-400 mb-0.5">
                          Phase {pt.pct}% · {pt.seedCount} Kerne
                        </div>
                        <div style={{ color: palette.accentHex }}>
                          Wachstum: {pt.growth.toFixed(1).replace('.', ',')}%
                        </div>
                        <div style={{ color: divergenceColor }}>
                          Divergenz: {pt.divergence.toFixed(1).replace('.', ',')}
                        </div>
                        <div className="text-neutral-300">
                          Fₙ₊₁/Fₙ: {pt.ratio.toFixed(4).replace('.', ',')}
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine
                  x={currentPoint.pct}
                  stroke={palette.accentHex}
                  strokeOpacity={0.55}
                  strokeDasharray="2 2"
                />
                <Line
                  type="monotone"
                  dataKey="growth"
                  name="Wachstum"
                  stroke={palette.accentHex}
                  strokeWidth={1.85}
                  dot={false}
                  activeDot={{ r: 3, fill: palette.accentHex, stroke: '#07090e' }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="divergence"
                  name="Divergenz"
                  stroke={divergenceColor}
                  strokeWidth={1.5}
                  strokeDasharray="3 2"
                  dot={false}
                  activeDot={{ r: 3, fill: divergenceColor, stroke: '#07090e' }}
                  isAnimationActive={false}
                />
                <ReferenceDot
                  x={currentPoint.pct}
                  y={currentPoint.growth}
                  r={3.5}
                  fill={palette.core}
                  stroke={palette.accentHex}
                  strokeWidth={1.5}
                  ifOverflow="extendDomain"
                />
                <ReferenceDot
                  x={currentPoint.pct}
                  y={currentPoint.divergence}
                  r={3}
                  fill={divergenceColor}
                  stroke="#07090e"
                  strokeWidth={1}
                  ifOverflow="extendDomain"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Minimal unboxed legend */}
          <div className="mt-1 px-1 flex items-center justify-between text-[10px] text-neutral-400">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-[2px]"
                  style={{ backgroundColor: palette.accentHex }}
                />
                <span>Wachstum φˣ</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-[1.5px] border-t border-dashed"
                  style={{ borderColor: divergenceColor }}
                />
                <span>Divergenz</span>
              </span>
            </div>
            <span className="font-mono-math text-neutral-500">{currentPct}%</span>
          </div>
        </div>
      )}
    </section>
  );
};
