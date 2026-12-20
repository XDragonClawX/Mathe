import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceDot,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  isPrimeSimple,
  listTwinPairs,
  primeFactorHex,
  primeLimitFor,
  readPrimeFilter,
  TWIN_GOLD_HEX,
} from '../patterns/primeFilter';
import { PaletteConfig, PatternId } from '../patterns/types';

type ChartView = 'density' | 'divisors' | 'gaps';

interface DensityPoint {
  x: number;
  pi: number;
  approx: number;
  li: number;
}

interface DivisorBin {
  label: string;
  count: number;
  isPrimeBin: boolean;
  hint: string;
}

interface GapBin {
  gap: string;
  count: number;
  isTwin: boolean;
}

interface PrimeAnalyticsChartProps {
  patternId: PatternId;
  values: Record<string, number>;
  palette: PaletteConfig;
}

function countDivisors(n: number): number {
  let total = 0;
  const r = Math.floor(Math.sqrt(n));
  for (let d = 1; d <= r; d++) {
    if (n % d === 0) total += d * d === n ? 1 : 2;
  }
  return total;
}

function computePrimeStats(maxN: number) {
  const limit = Math.max(20, Math.min(400, maxN));
  const primeFlags = new Uint8Array(limit + 1);
  const primes: number[] = [];

  for (let n = 2; n <= limit; n++) {
    if (isPrimeSimple(n)) {
      primeFlags[n] = 1;
      primes.push(n);
    }
  }

  // Density curve π(x) vs x/ln(x) vs numerical Li(x)
  const density: DensityPoint[] = [];
  let runningPi = 0;
  let runningLi = 0;
  const sampleStep = Math.max(1, Math.floor(limit / 36));
  for (let x = 2; x <= limit; x++) {
    if (primeFlags[x]) runningPi++;
    if (x > 2) {
      runningLi += 0.5 * (1 / Math.log(x - 1) + 1 / Math.log(x));
    }
    if (x === 2 || x === limit || x % sampleStep === 0) {
      density.push({
        x,
        pi: runningPi,
        approx: Number((x / Math.log(x)).toFixed(2)),
        li: Number(runningLi.toFixed(2)),
      });
    }
  }

  // Divisor count histogram (2 = primes)
  const bins = [
    { label: '2', count: 0, isPrimeBin: true, hint: 'Primzahlen' },
    { label: '3', count: 0, isPrimeBin: false, hint: 'Primquadrate (p²)' },
    { label: '4', count: 0, isPrimeBin: false, hint: 'p·q oder p³' },
    { label: '5–6', count: 0, isPrimeBin: false, hint: 'Zusammengesetzt' },
    { label: '7–8', count: 0, isPrimeBin: false, hint: 'Teilerreich' },
    { label: '9+', count: 0, isPrimeBin: false, hint: 'Hochkomposit' },
  ];
  for (let n = 2; n <= limit; n++) {
    const c = countDivisors(n);
    if (c === 2) bins[0].count++;
    else if (c === 3) bins[1].count++;
    else if (c === 4) bins[2].count++;
    else if (c <= 6) bins[3].count++;
    else if (c <= 8) bins[4].count++;
    else bins[5].count++;
  }

  // Prime gap histogram (2 = twin primes)
  const gapCounts = new Map<number, number>();
  for (let i = 1; i < primes.length; i++) {
    const g = primes[i] - primes[i - 1];
    const bucket = g >= 10 ? 10 : g;
    gapCounts.set(bucket, (gapCounts.get(bucket) ?? 0) + 1);
  }
  const gapKeys = [2, 4, 6, 8, 10];
  const gaps: GapBin[] = gapKeys.map((g) => ({
    gap: g === 10 ? '10+' : String(g),
    count: gapCounts.get(g) ?? 0,
    isTwin: g === 2,
  }));

  const twinCount = listTwinPairs(limit).length;
  const approxAtLimit = limit / Math.log(limit);

  return {
    limit,
    primeCount: primes.length,
    twinCount,
    approxAtLimit,
    density,
    divisors: bins as DivisorBin[],
    gaps,
  };
}

export const PrimeAnalyticsChart: React.FC<PrimeAnalyticsChartProps> = ({
  patternId,
  values,
  palette,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [view, setView] = useState<ChartView>('density');

  const rawLimit = primeLimitFor(patternId, values);
  // Keep density/divisor analytics responsive even when Ulam spiral is 51×51 = 2601
  const chartLimit = patternId === 'ulam' ? Math.min(rawLimit, 400) : rawLimit;
  const { mode: filterMode, factor: filterFactor } = readPrimeFilter(values);

  const stats = useMemo(() => computePrimeStats(chartLimit), [chartLimit]);

  const probe = patternId === 'primeCount' ? Math.round(values.probe ?? 0) : 0;
  const probePoint = useMemo(() => {
    if (probe < 2 || probe > stats.limit) return null;
    let count = 0;
    for (let x = 2; x <= probe; x++) if (isPrimeSimple(x)) count++;
    return { x: probe, pi: count };
  }, [probe, stats.limit]);

  const isCoolPalette =
    palette.id === 'ocean' ||
    palette.id === 'indigo' ||
    palette.id === 'aurora' ||
    palette.id === 'violet' ||
    palette.id === 'moss' ||
    palette.id === 'obsidian';
  const approxColor = isCoolPalette ? '#e2c088' : '#79b2c7';
  const liColor = '#93c5fd';

  const filterSummary =
    filterMode === 1
      ? `Filter p=${filterFactor} · ${Math.floor(rawLimit / filterFactor)}×`
      : filterMode === 2
        ? `Zwillinge · ${listTwinPairs(rawLimit).length} Paare`
        : `${stats.primeCount} prim · ${stats.twinCount} Zwillinge`;

  return (
    <section
      aria-label="Live Analyse-Diagramm für Primzahlen"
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
            Primzahl-Analyse (N={stats.limit})
          </h2>
          <p className="font-mono-math text-[12px] text-neutral-400 truncate mt-0.5 tabular-nums">
            <span
              style={{
                color:
                  filterMode === 1
                    ? primeFactorHex(filterFactor)
                    : filterMode === 2
                      ? TWIN_GOLD_HEX
                      : palette.accentHex,
              }}
            >
              {filterSummary}
            </span>
            <span className="mx-1.5 text-neutral-600" aria-hidden="true">
              ·
            </span>
            <span>x/ln(x) ≈ {stats.approxAtLimit.toFixed(1).replace('.', ',')}</span>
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
            {(
              [
                ['density', 'Dichte'],
                ['divisors', 'Teiler'],
                ['gaps', 'Lücken'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => setView(id)}
                className={`flex-1 py-1 text-[12px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  view === id
                    ? 'bg-white/[0.12] text-white'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="h-[124px] w-full">
            {view === 'density' && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart
                  data={stats.density}
                  margin={{ top: 6, right: 8, bottom: 2, left: -24 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="x"
                    type="number"
                    domain={[2, stats.limit]}
                    tickCount={4}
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
                    cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeDasharray: '2 2' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const pt = payload[0].payload as DensityPoint;
                      return (
                        <div className="phi-glass-surface rounded-lg px-2.5 py-1.5 text-[12px] font-mono-math tabular-nums">
                          <div className="text-neutral-400 mb-0.5">Grenze x = {pt.x}</div>
                          <div style={{ color: palette.accentHex }}>π(x) = {pt.pi}</div>
                          <div style={{ color: approxColor }}>
                            x / ln(x) = {pt.approx.toFixed(1).replace('.', ',')}
                          </div>
                          <div style={{ color: liColor }}>
                            Li(x) = {pt.li.toFixed(1).replace('.', ',')}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Line
                    type="stepAfter"
                    dataKey="pi"
                    stroke={palette.accentHex}
                    strokeWidth={1.85}
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="approx"
                    stroke={approxColor}
                    strokeWidth={1.4}
                    strokeDasharray="3 2"
                    dot={false}
                    isAnimationActive={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="li"
                    stroke={liColor}
                    strokeWidth={1.2}
                    strokeOpacity={0.85}
                    dot={false}
                    isAnimationActive={false}
                  />
                  {probePoint && (
                    <ReferenceDot
                      x={probePoint.x}
                      y={probePoint.pi}
                      r={3.5}
                      fill={palette.core}
                      stroke={palette.accentHex}
                      strokeWidth={1.5}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            )}

            {view === 'divisors' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.divisors}
                  margin={{ top: 6, right: 6, bottom: 2, left: -24 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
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
                      const pt = payload[0].payload as DivisorBin;
                      return (
                        <div className="phi-glass-surface rounded-lg px-2.5 py-1.5 text-[12px] font-mono-math tabular-nums">
                          <div className="text-neutral-300">
                            {pt.label} Teiler · {pt.hint}
                          </div>
                          <div style={{ color: pt.isPrimeBin ? TWIN_GOLD_HEX : palette.accentHex }}>
                            {pt.count} Zahlen bis {stats.limit}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                    {stats.divisors.map((entry) => (
                      <Cell
                        key={entry.label}
                        fill={entry.isPrimeBin ? TWIN_GOLD_HEX : palette.accentHex}
                        fillOpacity={entry.isPrimeBin ? 0.92 : 0.62}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}

            {view === 'gaps' && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stats.gaps}
                  margin={{ top: 6, right: 6, bottom: 2, left: -24 }}
                >
                  <CartesianGrid
                    stroke="rgba(255,255,255,0.06)"
                    strokeDasharray="2 3"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="gap"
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
                      const pt = payload[0].payload as GapBin;
                      return (
                        <div className="phi-glass-surface rounded-lg px-2.5 py-1.5 text-[12px] font-mono-math tabular-nums">
                          <div className="text-neutral-300">
                            Abstand Δp = {pt.gap}
                            {pt.isTwin ? ' (Zwillinge)' : ''}
                          </div>
                          <div style={{ color: pt.isTwin ? TWIN_GOLD_HEX : palette.accentHex }}>
                            {pt.count} Paare
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[3, 3, 0, 0]} isAnimationActive={false}>
                    {stats.gaps.map((entry) => (
                      <Cell
                        key={entry.gap}
                        fill={entry.isTwin ? TWIN_GOLD_HEX : palette.accentHex}
                        fillOpacity={entry.isTwin ? 0.95 : 0.62}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="mt-1 px-1 flex items-center justify-between text-[12px] text-neutral-400 gap-2">
            {view === 'density' ? (
              <>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="inline-block w-2 h-[2px]"
                      style={{ backgroundColor: palette.accentHex }}
                    />
                    π(x)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="inline-block w-2 h-[1.5px] border-t border-dashed"
                      style={{ borderColor: approxColor }}
                    />
                    x/ln(x)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span
                      className="inline-block w-2 h-[1.5px]"
                      style={{ backgroundColor: liColor }}
                    />
                    Li(x)
                  </span>
                </div>
                {patternId === 'ulam' && rawLimit > 400 && (
                  <span className="font-mono-math text-[12px] text-neutral-500">
                    bis 400
                  </span>
                )}
              </>
            ) : view === 'divisors' ? (
              <>
                <span>Gold = genau 2 Teiler (Primzahlen)</span>
                <span className="font-mono-math text-neutral-500 tabular-nums">
                  {Math.round((stats.primeCount / Math.max(1, stats.limit - 1)) * 100)}%
                </span>
              </>
            ) : (
              <>
                <span>Gold = Abstand 2 (Zwillinge)</span>
                <span className="font-mono-math text-neutral-500 tabular-nums">
                  {stats.twinCount} Paare
                </span>
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
