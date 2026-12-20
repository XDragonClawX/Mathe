import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { PaletteConfig } from '../patterns/types';

type SphereChartView = 'distances' | 'latitude';

interface DistanceBin {
  range: string;
  count: number;
  ratio: number;
  isTight: boolean;
}

interface LatitudeBin {
  lat: string;
  deg: number;
  density: number;
  ideal: number;
}

interface FibSphereChartProps {
  values: Record<string, number>;
  palette: PaletteConfig;
}

const GOLDEN_ANGLE_DEG = 137.50776405003785;

function computePolarPoint(i: number, n: number): [number, number, number] {
  const rings = Math.max(4, Math.round(Math.sqrt(n * 0.72)));
  const cols = Math.ceil(n / rings);
  const rIdx = Math.min(rings - 1, Math.floor(i / cols));
  const cIdx = i % cols;
  const lat = ((rIdx + 0.5) / rings) * Math.PI;
  const lon = (cIdx / cols) * Math.PI * 2;
  const y = Math.cos(lat);
  const rad = Math.sin(lat);
  return [Math.cos(lon) * rad, y, Math.sin(lon) * rad];
}

function analyzeSphere(count: number, angleDeg: number, morph: number) {
  // Sample capped at 260 points so nearest-neighbor stays silky fast during slider drags
  const n = Math.max(40, Math.min(260, Math.round(count)));
  const m = Math.max(0, Math.min(1, morph));
  const angleRad = (angleDeg * Math.PI) / 180;

  const pts: Array<[number, number, number]> = new Array(n);
  for (let i = 0; i < n; i++) {
    const fy = 1 - ((i + 0.5) / n) * 2;
    const fr = Math.sqrt(Math.max(0, 1 - fy * fy));
    const fTheta = i * angleRad;
    const fx = Math.cos(fTheta) * fr;
    const fz = Math.sin(fTheta) * fr;

    const [px, py, pz] = computePolarPoint(i, n);
    const x = fx + (px - fx) * m;
    const y = fy + (py - fy) * m;
    const z = fz + (pz - fz) * m;
    const len = Math.hypot(x, y, z) || 1;
    pts[i] = [x / len, y / len, z / len];
  }

  // Nearest-neighbor chord distance on the unit sphere
  const nnDists = new Float32Array(n);
  let sum = 0;
  let minD = Infinity;
  let maxD = 0;
  for (let i = 0; i < n; i++) {
    const [ax, ay, az] = pts[i];
    let best = Infinity;
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const dx = ax - pts[j][0];
      const dy = ay - pts[j][1];
      const dz = az - pts[j][2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 < best) best = d2;
    }
    const d = Math.sqrt(best);
    nnDists[i] = d;
    sum += d;
    if (d < minD) minD = d;
    if (d > maxD) maxD = d;
  }

  const mean = sum / n;
  let variance = 0;
  for (let i = 0; i < n; i++) {
    const diff = nnDists[i] - mean;
    variance += diff * diff;
  }
  const stdDev = Math.sqrt(variance / n);
  const cvPct = mean > 0 ? (stdDev / mean) * 100 : 0;

  // Normalize histogram relative to mean distance so changes in count stay comparable
  const BIN_COUNT = 8;
  const minRatio = 0.25;
  const maxRatio = 1.65;
  const step = (maxRatio - minRatio) / BIN_COUNT;
  const rawBins = new Array(BIN_COUNT).fill(0);
  for (let i = 0; i < n; i++) {
    const r = mean > 0 ? nnDists[i] / mean : 1;
    const idx = Math.max(0, Math.min(BIN_COUNT - 1, Math.floor((r - minRatio) / step)));
    rawBins[idx]++;
  }

  const distanceBins: DistanceBin[] = rawBins.map((c, idx) => {
    const center = minRatio + (idx + 0.5) * step;
    return {
      range: center.toFixed(1).replace('.', ','),
      count: c,
      ratio: Number(center.toFixed(2)),
      isTight: center >= 0.85 && center <= 1.2,
    };
  });

  // Equal-area latitude density check: compare point share in y = [-1, 1] bands
  const LAT_BANDS = 9;
  const bandCounts = new Array(LAT_BANDS).fill(0);
  for (let i = 0; i < n; i++) {
    const y = pts[i][1]; // -1 (Südpol) .. +1 (Nordpol)
    const idx = Math.max(0, Math.min(LAT_BANDS - 1, Math.floor(((y + 1) * 0.5) * LAT_BANDS)));
    bandCounts[idx]++;
  }
  const expectedPerBand = n / LAT_BANDS;
  const latitudeBins: LatitudeBin[] = bandCounts.map((c, idx) => {
    const yMid = -1 + ((idx + 0.5) / LAT_BANDS) * 2;
    const deg = Math.round((Math.asin(Math.max(-1, Math.min(1, yMid))) * 180) / Math.PI);
    return {
      lat: deg === 0 ? '0°' : `${deg > 0 ? '+' : ''}${deg}°`,
      deg,
      density: Math.round((c / expectedPerBand) * 100),
      ideal: 100,
    };
  });

  return {
    n,
    mean,
    minD,
    maxD,
    cvPct,
    ratio: maxD > 0 ? minD / maxD : 1,
    distanceBins,
    latitudeBins,
  };
}

export const FibSphereChart: React.FC<FibSphereChartProps> = ({
  values,
  palette,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [view, setView] = useState<SphereChartView>('distances');

  const count = Math.round(values.count ?? 240);
  const angle = values.angle ?? GOLDEN_ANGLE_DEG;
  const morph = values.morph ?? 0;

  const stats = useMemo(
    () => analyzeSphere(count, angle, morph),
    [count, angle, morph]
  );

  const isUniform = stats.cvPct < 12;
  const isCoolPalette =
    palette.id === 'ocean' ||
    palette.id === 'indigo' ||
    palette.id === 'aurora' ||
    palette.id === 'violet' ||
    palette.id === 'moss' ||
    palette.id === 'obsidian';
  const warnColor = isCoolPalette ? '#f0a875' : '#79b2c7';
  const statusColor = isUniform ? '#8ee0b5' : warnColor;

  return (
    <section
      aria-label="Abstands- und Dichtediagramm für Fibonacci-Kugel"
      className="fixed right-5 z-20 hidden md:block w-[304px] phi-glass-surface phi-spring-right transition-[transform,opacity] duration-200 ease-out bottom-[calc(var(--dock-h,46px)+28px)]"
    >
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

      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/[0.08]">
        <div className="min-w-0">
          <h2 className="text-[12px] font-medium text-neutral-200 truncate">
            Kugel-Abstandsanalyse
          </h2>
          <p className="font-mono-math text-[12px] text-neutral-400 truncate mt-0.5 tabular-nums">
            <span style={{ color: statusColor }}>
              Streuung {stats.cvPct.toFixed(1).replace('.', ',')}%
            </span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span>Min/Max {stats.ratio.toFixed(2).replace('.', ',')}</span>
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

      {!minimized && (
        <div className="px-2 pt-2 pb-2">
          <div
            className="mx-1 mb-2 flex items-center gap-0.5 p-0.5 rounded-md bg-white/[0.04] border border-white/[0.08]"
            role="group"
            aria-label="Ansicht wählen"
          >
            <button
              type="button"
              aria-pressed={view === 'distances'}
              onClick={() => setView('distances')}
              className={`flex-1 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                view === 'distances'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Nachbarabstände
            </button>
            <button
              type="button"
              aria-pressed={view === 'latitude'}
              onClick={() => setView('latitude')}
              className={`flex-1 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                view === 'latitude'
                  ? 'bg-white/[0.12] text-white'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              Breitengrad-Dichte
            </button>
          </div>

          <div className="h-[124px] w-full">
            {view === 'distances' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.distanceBins}
                  margin={{ top: 6, right: 6, bottom: 2, left: -24 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="range"
                    stroke="rgba(255,255,255,0.12)"
                    tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    tickLine={false}
                  />
                  <YAxis
                    stroke="rgba(255,255,255,0.12)"
                    tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as DistanceBin;
                      return (
                        <div className="phi-glass-surface rounded-lg px-2.5 py-1.5 text-[12px] font-mono-math tabular-nums">
                          <div className="text-neutral-300">
                            Abstand ≈ {pt.range} × Ø
                          </div>
                          <div style={{ color: pt.isTight ? palette.accentHex : warnColor }}>
                            {pt.count} Punkte
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                    {stats.distanceBins.map((entry) => (
                      <Cell
                        key={entry.range}
                        fill={entry.isTight ? palette.accentHex : warnColor}
                        fillOpacity={entry.isTight ? 0.9 : 0.72}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={stats.latitudeBins}
                  margin={{ top: 6, right: 8, bottom: 2, left: -24 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="lat"
                    stroke="rgba(255,255,255,0.12)"
                    tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `${v}%`}
                    stroke="rgba(255,255,255,0.12)"
                    tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeDasharray: '2 2' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as LatitudeBin;
                      return (
                        <div className="phi-glass-surface rounded-lg px-2.5 py-1.5 text-[12px] font-mono-math tabular-nums">
                          <div className="text-neutral-300">Breite {pt.lat}</div>
                          <div style={{ color: palette.accentHex }}>
                            Dichte: {pt.density}% (Ideal 100%)
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="density"
                    stroke={palette.accentHex}
                    strokeWidth={1.8}
                    fill={palette.accentHex}
                    fillOpacity={0.22}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-1 px-1 flex items-center justify-between text-[12px] text-neutral-400 gap-2">
            <span>
              {view === 'distances'
                ? isUniform
                  ? 'Sehr gleichmäßig verteilt'
                  : 'Ungleiche Abstände (Ballung)'
                : '100% = ideale Gleichverteilung'}
            </span>
            <span className="font-mono-math text-neutral-500 tabular-nums whitespace-nowrap">
              {Math.round(morph * 100)}% Polar
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
