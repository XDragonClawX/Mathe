import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { PaletteConfig, PatternId } from '../patterns/types';

export const TOPIC_LIVE_CHART_PATTERNS = new Set<PatternId>([
  'fourier',
  'lorenz',
  'rossler',
  'pendulum',
  'doubleslit',
  'tunneling',
  'gaussian',
  'bloch',
  'kepler',
  'planck',
  'wave',
]);

export function hasTopicLiveChart(id: PatternId): boolean {
  return TOPIC_LIVE_CHART_PATTERNS.has(id);
}

interface XYPoint {
  x: number;
  y: number;
}

interface ChartModel {
  title: string;
  subtitle: string;
  kind: 'area' | 'line' | 'fourier' | 'bloch';
  data: XYPoint[];
  harmonics?: Array<{ k: string; val: number }>;
  bars?: Array<{ state: string; pct: number }>;
  xUnit?: string;
  yZeroLine?: boolean;
  refLineX?: number;
  refDot?: { x: number; y: number };
}

interface TopicLiveChartProps {
  patternId: PatternId;
  values: Record<string, number>;
  palette: PaletteConfig;
}

export const TopicLiveChart: React.FC<TopicLiveChartProps> = ({
  patternId,
  values,
  palette,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [fourierTab, setFourierTab] = useState<'wave' | 'spectrum'>('wave');

  const model = useMemo<ChartModel>(() => {
    switch (patternId) {
      case 'fourier': {
        const freq = values.frequency ?? 1.0;
        const amp = values.amplitude ?? 1.25;
        const harmonics = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => ({
          k: `h${k}`,
          val: Number((values[`h${k}`] ?? (k === 1 ? 1 : 0)).toFixed(2)),
        }));
        const data: XYPoint[] = [];
        for (let i = 0; i <= 72; i++) {
          const t = (i / 72) * Math.PI * 2;
          let y = 0;
          for (let k = 1; k <= 8; k++) {
            const hk = values[`h${k}`] ?? (k === 1 ? 1 : 0);
            y += hk * Math.sin(k * freq * t);
          }
          data.push({
            x: Number((t / Math.PI).toFixed(2)),
            y: Number((y * amp * 0.6).toFixed(3)),
          });
        }
        const activeCount = harmonics.filter((h) => h.val > 0.02).length;
        return {
          title: 'Fourier-Synthese',
          subtitle: `${activeCount} Harmonische · f=${freq.toFixed(1).replace('.', ',')}`,
          kind: 'fourier',
          data,
          harmonics,
          xUnit: 'π',
          yZeroLine: true,
        };
      }

      case 'lorenz': {
        const sigma = values.sigma ?? 10;
        const rho = values.rho ?? 28;
        const beta = values.beta ?? 2.67;
        let x = 0.1;
        let y = 0;
        let z = 0;
        const dt = 0.012;
        const data: XYPoint[] = [];
        for (let i = 0; i < 420; i++) {
          const dx = sigma * (y - x);
          const dy = x * (rho - z) - y;
          const dz = x * y - beta * z;
          x += dx * dt;
          y += dy * dt;
          z += dz * dt;
          if (!Number.isFinite(x) || Math.abs(x) > 120) break;
          if (i >= 40 && i % 2 === 0) {
            data.push({ x: Number(x.toFixed(2)), y: Number(z.toFixed(2)) });
          }
        }
        return {
          title: 'Lorenz-Phasenraum',
          subtitle: `σ=${sigma.toFixed(1)} · ρ=${rho.toFixed(1)}`,
          kind: 'line',
          data,
        };
      }

      case 'rossler': {
        const a = values.a ?? 0.2;
        const b = values.b ?? 0.2;
        const c = values.c ?? 5.7;
        let x = 0.1;
        let y = 0;
        let z = 0;
        const dt = 0.04;
        const data: XYPoint[] = [];
        for (let i = 0; i < 460; i++) {
          const dx = -y - z;
          const dy = x + a * y;
          const dz = b + z * (x - c);
          x += dx * dt;
          y += dy * dt;
          z += dz * dt;
          if (!Number.isFinite(x) || Math.abs(x) > 80) break;
          if (i >= 80 && i % 2 === 0) {
            data.push({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)) });
          }
        }
        return {
          title: 'Rössler-Projektion',
          subtitle: `a=${a.toFixed(2)} · c=${c.toFixed(1)}`,
          kind: 'line',
          data,
        };
      }

      case 'pendulum': {
        const l1 = 1.75;
        const l2 = Math.max(0.6, values.length2 ?? 1.5);
        const m1 = 1;
        const m2 = Math.max(0.3, values.mass2 ?? 1.0);
        const g = Math.max(2, values.gravity ?? 9.81);
        let a1 = 2.26;
        let a2 = 2.89;
        let w1 = 0;
        let w2 = 0;
        const dt = 0.015;
        const data: XYPoint[] = [];
        for (let i = 0; i < 240; i++) {
          const d = a1 - a2;
          const denom = 2 * m1 + m2 - m2 * Math.cos(2 * d);
          const acc1 =
            (-g * (2 * m1 + m2) * Math.sin(a1) -
              m2 * g * Math.sin(a1 - 2 * a2) -
              2 * Math.sin(d) * m2 * (w2 * w2 * l2 + w1 * w1 * l1 * Math.cos(d))) /
            (l1 * denom);
          const acc2 =
            (2 *
              Math.sin(d) *
              (w1 * w1 * l1 * (m1 + m2) +
                g * (m1 + m2) * Math.cos(a1) +
                w2 * w2 * l2 * m2 * Math.cos(d))) /
            (l2 * denom);
          w1 += acc1 * dt;
          w2 += acc2 * dt;
          a1 += w1 * dt;
          a2 += w2 * dt;
          if (!Number.isFinite(w2) || Math.abs(w2) > 40) break;
          if (i % 4 === 0) {
            data.push({
              x: Number(((a2 * 180) / Math.PI).toFixed(0)),
              y: Number(w2.toFixed(2)),
            });
          }
        }
        return {
          title: 'Doppelpendel-Phase',
          subtitle: `l₂=${l2.toFixed(2)} · m₂=${m2.toFixed(1)}`,
          kind: 'line',
          data,
          xUnit: '°',
          yZeroLine: true,
        };
      }

      case 'doubleslit': {
        const sep = values.slitSep ?? 1.15;
        const width = Math.max(0.08, values.slitWidth ?? 0.28);
        const wl = Math.max(0.25, values.wavelength ?? 0.62);
        const data: XYPoint[] = [];
        for (let s = -40; s <= 40; s++) {
          const theta = s * 0.032;
          const beta = (Math.PI * width * Math.sin(theta)) / wl;
          const alpha = (Math.PI * sep * Math.sin(theta)) / wl;
          const env = Math.abs(beta) < 1e-4 ? 1 : Math.pow(Math.sin(beta) / beta, 2);
          const interf = Math.pow(Math.cos(alpha), 2);
          data.push({
            x: Number((theta * 57.3).toFixed(1)),
            y: Number((env * interf * 100).toFixed(1)),
          });
        }
        return {
          title: 'Interferenzmuster',
          subtitle: `d=${sep.toFixed(2)} · λ=${wl.toFixed(2)}`,
          kind: 'area',
          data,
          xUnit: '°',
        };
      }

      case 'tunneling': {
        const eCur = values.energy ?? 1.05;
        const bv = Math.max(0.4, values.barrierV ?? 1.5);
        const data: XYPoint[] = [];
        for (let k = 1; k <= 40; k++) {
          const e = (k / 40) * Math.max(2.6, bv * 1.45);
          const t =
            e >= bv
              ? 1 - 0.14 * Math.exp(-(e - bv) * 2.1)
              : Math.exp(-Math.sqrt(Math.max(0.001, bv - e)) * 2.3);
          data.push({
            x: Number(e.toFixed(2)),
            y: Number((t * 100).toFixed(1)),
          });
        }
        const tCur =
          eCur >= bv
            ? 1 - 0.14 * Math.exp(-(eCur - bv) * 2.1)
            : Math.exp(-Math.sqrt(Math.max(0.001, bv - eCur)) * 2.3);
        return {
          title: 'Transmission T(E)',
          subtitle: `T = ${(tCur * 100).toFixed(0)} % · V₀=${bv.toFixed(1)}`,
          kind: 'area',
          data,
          refLineX: Number(bv.toFixed(2)),
          refDot: {
            x: Number(eCur.toFixed(2)),
            y: Number((tCur * 100).toFixed(1)),
          },
        };
      }

      case 'gaussian': {
        const sigma = Math.max(0.25, values.sigma ?? 0.65);
        const data: XYPoint[] = [];
        for (let s = -32; s <= 32; s++) {
          const x = (s / 32) * 3.0;
          const p =
            (1 / (sigma * Math.sqrt(2 * Math.PI))) *
            Math.exp(-(x * x) / (2 * sigma * sigma));
          data.push({ x: Number(x.toFixed(2)), y: Number(p.toFixed(3)) });
        }
        return {
          title: 'Gauß-Verteilung',
          subtitle: `σ = ${sigma.toFixed(2).replace('.', ',')}`,
          kind: 'area',
          data,
        };
      }

      case 'bloch': {
        const thetaDeg = values.theta ?? 54;
        const rad = (thetaDeg * Math.PI) / 180;
        const p0 = Math.cos(rad * 0.5) ** 2 * 100;
        const p1 = Math.sin(rad * 0.5) ** 2 * 100;
        return {
          title: 'Messwahrscheinlichkeit',
          subtitle: `θ = ${Math.round(thetaDeg)}°`,
          kind: 'bloch',
          data: [],
          bars: [
            { state: '|0⟩', pct: Number(p0.toFixed(1)) },
            { state: '|1⟩', pct: Number(p1.toFixed(1)) },
          ],
        };
      }

      case 'kepler': {
        const ecc = Math.max(0, Math.min(0.92, values.eccentricity ?? 0.58));
        const data: XYPoint[] = [];
        for (let d = 0; d <= 360; d += 12) {
          const th = (d * Math.PI) / 180;
          const r = (1 - ecc * ecc) / (1 + ecc * Math.cos(th));
          const v = Math.sqrt(Math.max(0.01, 2 / r - 1));
          data.push({ x: d, y: Number(v.toFixed(2)) });
        }
        return {
          title: 'Bahngeschwindigkeit',
          subtitle: `Exzentrizität e = ${ecc.toFixed(2).replace('.', ',')}`,
          kind: 'area',
          data,
          xUnit: '°',
        };
      }

      case 'planck': {
        const temp = Math.max(1500, Math.min(12000, values.temperature ?? 5800));
        let maxB = 1e-9;
        const raw: XYPoint[] = [];
        for (let nm = 200; nm <= 2200; nm += 80) {
          const lamM = nm * 1e-9;
          const x = 0.014388 / (lamM * temp);
          const b = x > 60 ? 0 : 1 / (Math.pow(nm / 500, 5) * (Math.exp(x) - 1));
          if (b > maxB) maxB = b;
          raw.push({ x: nm, y: b });
        }
        const data = raw.map((r) => ({
          x: r.x,
          y: Number(((r.y / maxB) * 100).toFixed(1)),
        }));
        const peakNm = Math.round(2897772 / temp);
        return {
          title: 'Planck-Spektrum',
          subtitle: `T=${Math.round(temp)} K · λₘₐₓ≈${peakNm} nm`,
          kind: 'area',
          data,
        };
      }

      case 'wave':
      default: {
        const sym = Math.max(1, Math.round(values.symmetry ?? 3));
        const freq = values.frequency ?? 1.75;
        const data: XYPoint[] = [];
        for (let i = 0; i <= 48; i++) {
          const r = (i / 48) * 4.5;
          const a =
            Math.cos(r * freq * 2.1) *
            Math.exp(-r * 0.18) *
            (0.65 + 0.35 * Math.cos(sym));
          data.push({ x: Number(r.toFixed(2)), y: Number(a.toFixed(3)) });
        }
        return {
          title: 'Wellenprofil',
          subtitle: `Symmetrie ${sym} · f=${freq.toFixed(2)}`,
          kind: 'area',
          data,
          yZeroLine: true,
        };
      }
    }
  }, [patternId, values]);

  return (
    <section
      aria-label={model.title}
      className="relative w-[276px] sm:w-[296px] rounded-xl phi-glass-surface border border-white/[0.12] text-neutral-100 shadow-2xl overflow-hidden"
    >
      {/* Optical corner L-brackets */}
      <span
        className="pointer-events-none absolute top-1.5 left-1.5 h-2.5 w-2.5 border-t border-l"
        style={{ borderColor: `${palette.accentHex}88` }}
      />
      <span
        className="pointer-events-none absolute top-1.5 right-1.5 h-2.5 w-2.5 border-t border-r"
        style={{ borderColor: `${palette.accentHex}88` }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 left-1.5 h-2.5 w-2.5 border-b border-l"
        style={{ borderColor: `${palette.accentHex}88` }}
      />
      <span
        className="pointer-events-none absolute bottom-1.5 right-1.5 h-2.5 w-2.5 border-b border-r"
        style={{ borderColor: `${palette.accentHex}88` }}
      />

      <button
        type="button"
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-white/[0.04] transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <div className="text-[11px] font-semibold tracking-tight text-white truncate">
            {model.title}
          </div>
          <div className="text-[10px] font-mono-math text-neutral-400 tabular-nums truncate">
            {model.subtitle}
          </div>
        </div>
        {collapsed ? (
          <ChevronUp className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
        )}
      </button>

      {!collapsed && (
        <div className="px-2.5 pb-2.5 space-y-2 border-t border-white/[0.07] pt-2">
          {model.kind === 'fourier' && (
            <div className="flex items-center gap-1 rounded-md bg-white/[0.04] p-0.5 border border-white/[0.07]">
              {(
                [
                  ['wave', 'Wellenform'],
                  ['spectrum', 'Spektrum h₁–h₈'],
                ] as const
              ).map(([tab, label]) => (
                <button
                  key={tab}
                  type="button"
                  aria-pressed={fourierTab === tab}
                  onClick={() => setFourierTab(tab)}
                  className={`flex-1 py-0.5 px-1.5 rounded text-[10px] font-medium transition-colors cursor-pointer ${
                    fourierTab === tab
                      ? 'bg-white/[0.14] text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          <div className="h-[138px] w-full">
            {model.kind === 'fourier' && fourierTab === 'spectrum' && model.harmonics ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={model.harmonics} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="k" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 1.5]} tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: 'rgba(10,14,22,0.95)',
                      border: '1px solid rgba(255,255,255,0.14)',
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  />
                  <Bar dataKey="val" name="Amplitude" radius={[3, 3, 0, 0]} fill={palette.accentHex} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            ) : model.kind === 'bloch' && model.bars ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={model.bars} margin={{ top: 6, right: 12, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="state" tick={{ fill: '#e2e8f0', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} unit="%" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Bar dataKey="pct" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                    <Cell fill={palette.accentHex} />
                    <Cell fill="#ffd166" />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : model.kind === 'line' ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={model.data} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" />
                  <XAxis
                    dataKey="x"
                    type="number"
                    domain={['dataMin', 'dataMax']}
                    unit={model.xUnit}
                    tick={{ fill: '#94a3b8', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                  {model.yZeroLine && <ReferenceLine y={0} stroke="rgba(255,255,255,0.18)" />}
                  <Line
                    type="monotone"
                    dataKey="y"
                    stroke={palette.accentHex}
                    strokeWidth={1.4}
                    dot={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={model.data} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis
                    dataKey="x"
                    unit={model.xUnit}
                    tick={{ fill: '#94a3b8', fontSize: 9 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                  {model.yZeroLine && <ReferenceLine y={0} stroke="rgba(255,255,255,0.18)" />}
                  {model.refLineX !== undefined && (
                    <ReferenceLine x={model.refLineX} stroke="#ffd166" strokeDasharray="3 3" />
                  )}
                  {model.refDot && (
                    <ReferenceDot x={model.refDot.x} y={model.refDot.y} r={4} fill="#ffd166" stroke="#090d16" />
                  )}
                  <Area
                    type="monotone"
                    dataKey="y"
                    stroke={palette.accentHex}
                    fill={`${palette.accentHex}2e`}
                    strokeWidth={1.8}
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
