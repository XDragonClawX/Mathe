import React, { useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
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
import { PiStats } from '../engine/patternBuilders';
import { PaletteConfig } from '../patterns/types';

export interface PiHistoryPoint {
  sample: number;
  est: number;
}

interface PiConvergenceChartProps {
  stats: PiStats;
  history: PiHistoryPoint[];
  polygonN: number;
  palette: PaletteConfig;
  dockCollapsed: boolean;
  onReset: () => void;
}

export const PiConvergenceChart: React.FC<PiConvergenceChartProps> = ({
  stats,
  history,
  polygonN,
  palette,
  dockCollapsed,
  onReset,
}) => {
  const [minimized, setMinimized] = useState(false);

  const hasData = stats.total > 0 && history.length > 0;
  const est = hasData ? stats.estimate : Math.PI;
  const err = hasData ? Math.abs(est - Math.PI) : 0;

  const lowBound = polygonN * Math.sin(Math.PI / polygonN);
  const highBound = polygonN * Math.tan(Math.PI / polygonN);
  const latestPt = hasData ? history[history.length - 1] : null;

  // Dynamic Y domain that gently tightens around π as the estimate stabilizes
  const yPad = stats.total > 800 ? 0.38 : 0.72;
  const yMin = Number((Math.PI - yPad).toFixed(2));
  const yMax = Number((Math.PI + yPad).toFixed(2));

  const isCoolPalette =
    palette.id === 'ocean' ||
    palette.id === 'indigo' ||
    palette.id === 'aurora' ||
    palette.id === 'violet' ||
    palette.id === 'moss' ||
    palette.id === 'obsidian';
  const refLineColor = isCoolPalette ? '#e2c088' : '#79b2c7';

  return (
    <section
      aria-label="Live Konvergenzdiagramm für Pi"
      className={`fixed right-5 z-20 hidden md:block w-[290px] bg-[#0a0d14]/90 border border-white/[0.12] transition-all duration-200 ease-out ${
        dockCollapsed ? 'bottom-[74px]' : 'bottom-[198px]'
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

      {/* Header bar with live Pi estimate & reset/collapse buttons */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/[0.08]">
        <div className="min-w-0">
          <h2 className="text-[11px] font-medium text-neutral-200 truncate">
            Pi-Konvergenz (fortlaufend)
          </h2>
          <p className="font-mono-math text-[10px] text-neutral-400 truncate mt-0.5">
            <span style={{ color: palette.accentHex }}>
              {hasData ? `π ≈ ${est.toFixed(5).replace('.', ',')}` : 'Warte auf Punkte …'}
            </span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span>Δ {err.toFixed(4).replace('.', ',')}</span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span>N={stats.total.toLocaleString('de-DE')}</span>
          </p>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onReset}
            title="Stichprobe neu starten"
            aria-label="Stichprobe neu starten"
            className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMinimized((prev) => !prev)}
            aria-expanded={!minimized}
            aria-label={minimized ? 'Diagramm öffnen' : 'Diagramm minimieren'}
            className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            {minimized ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Real-time Recharts Convergence Graph */}
      {!minimized && (
        <div className="px-2 pt-2.5 pb-2">
          <div className="h-[118px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={history}
                margin={{ top: 6, right: 8, bottom: 2, left: -18 }}
              >
                <CartesianGrid
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray="2 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="sample"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  tickCount={4}
                  tickFormatter={(v) =>
                    v >= 1000 ? `${(v / 1000).toFixed(1)}k` : `${Math.round(v)}`
                  }
                  stroke="rgba(255,255,255,0.12)"
                  tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[yMin, yMax]}
                  ticks={[Number((Math.PI - yPad * 0.5).toFixed(2)), 3.14, Number((Math.PI + yPad * 0.5).toFixed(2))]}
                  tickFormatter={(v) => Number(v).toFixed(2).replace('.', ',')}
                  stroke="rgba(255,255,255,0.12)"
                  tick={{ fill: '#7a8290', fontSize: 9, fontFamily: 'IBM Plex Mono' }}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeDasharray: '2 2' }}
                  content={({ active, payload }) => {
                    if (!active || !payload || !payload.length) return null;
                    const pt = payload[0].payload as PiHistoryPoint;
                    return (
                      <div className="bg-[#080a10]/95 border border-white/15 px-2.5 py-1.5 text-[10px] font-mono-math shadow-lg">
                        <div className="text-neutral-400 mb-0.5">
                          N = {pt.sample.toLocaleString('de-DE')} Punkte
                        </div>
                        <div style={{ color: palette.accentHex }}>
                          π ≈ {pt.est.toFixed(5).replace('.', ',')}
                        </div>
                        <div style={{ color: refLineColor }}>
                          Soll: 3,14159
                        </div>
                      </div>
                    );
                  }}
                />
                <ReferenceLine
                  y={Math.PI}
                  stroke={refLineColor}
                  strokeOpacity={0.78}
                  strokeDasharray="3 2"
                />
                <Line
                  type="monotone"
                  dataKey="est"
                  stroke={palette.accentHex}
                  strokeWidth={1.85}
                  dot={false}
                  activeDot={{ r: 3, fill: palette.accentHex, stroke: '#07090e' }}
                  isAnimationActive={false}
                />
                {latestPt && (
                  <ReferenceDot
                    x={latestPt.sample}
                    y={Math.max(yMin, Math.min(yMax, latestPt.est))}
                    r={3.5}
                    fill={palette.core}
                    stroke={palette.accentHex}
                    strokeWidth={1.5}
                    ifOverflow="extendDomain"
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Minimal unboxed legend & Archimedes bounds */}
          <div className="mt-1 px-1 flex items-center justify-between text-[10px] text-neutral-400 gap-2">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-[2px]"
                  style={{ backgroundColor: palette.accentHex }}
                />
                <span>Schätzung</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block w-2.5 h-[1.5px] border-t border-dashed"
                  style={{ borderColor: refLineColor }}
                />
                <span>π = 3,1416</span>
              </span>
            </div>
            <span className="font-mono-math text-[9px] text-neutral-500 whitespace-nowrap">
              {lowBound.toFixed(2).replace('.', ',')}–{highBound.toFixed(2).replace('.', ',')}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
