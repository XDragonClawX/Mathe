import React from 'react';
import { RotateCcw, Ruler, X } from 'lucide-react';
import { MeasurementResult } from '../engine/MathSceneController';
import { PaletteConfig } from '../patterns/types';

interface MeasureOverlayProps {
  measurement: MeasurementResult;
  palette: PaletteConfig;
  shiftX: number;
  dockHeight: number;
  onClear: () => void;
  onClose: () => void;
}

const fmt = (n: number | null | undefined, digits = 2): string => {
  if (n === null || n === undefined || !Number.isFinite(n)) return '–';
  return n.toFixed(digits).replace('.', ',');
};

export const MeasureOverlay: React.FC<MeasureOverlayProps> = ({
  measurement,
  palette,
  shiftX,
  dockHeight,
  onClear,
  onClose,
}) => {
  if (!measurement.active) return null;

  return (
    <aside
      aria-label="3D-Messwerkzeug"
      className="pointer-events-auto fixed z-20 left-1/2 phi-glass-surface phi-spring-dock rounded-2xl px-3.5 py-2.5 text-xs text-neutral-200 max-w-[calc(100vw-24px)]"
      style={{
        bottom: `${dockHeight + 28}px`,
        transform: `translateX(calc(-50% + ${shiftX}px))`,
      }}
    >
      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-white/[0.08]"
            style={{ color: palette.accentHex }}
          >
            <Ruler className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          {measurement.pointCount === 0 && (
            <span className="text-neutral-300">
              <strong className="font-medium text-white">3D-Messen:</strong> Zwei
              Punkte am Modell anklicken
            </span>
          )}
          {measurement.pointCount === 1 && (
            <span className="text-neutral-300">
              Punkt A{' '}
              <span className="font-mono-math text-white">
                (r = {fmt(measurement.radiusA)})
              </span>{' '}
              · Zweiten Punkt wählen
            </span>
          )}
          {measurement.pointCount === 2 && (
            <div className="flex items-center gap-3 flex-wrap">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Abstand d
                </span>
                <span
                  className="font-mono-math text-sm font-semibold tabular-nums"
                  style={{ color: palette.accentHex }}
                >
                  {fmt(measurement.distance, 3)}
                </span>
              </div>
              <span className="w-px h-6 bg-white/10" aria-hidden="true" />
              <div>
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  Δx · Δy · Δz
                </span>
                <span className="font-mono-math text-[11px] text-neutral-100 tabular-nums">
                  {fmt(measurement.dx)} · {fmt(measurement.dy)} ·{' '}
                  {fmt(measurement.dz)}
                </span>
              </div>
              <span className="hidden sm:block w-px h-6 bg-white/10" aria-hidden="true" />
              <div className="hidden sm:block">
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 block">
                  ∠ AOB / rₐ·rᵦ
                </span>
                <span className="font-mono-math text-[11px] text-neutral-100 tabular-nums">
                  {fmt(measurement.angleDeg, 1)}° · {fmt(measurement.radiusA)} /{' '}
                  {fmt(measurement.radiusB)}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1 ml-auto shrink-0">
          {measurement.pointCount > 0 && (
            <button
              type="button"
              onClick={onClear}
              title="Messpunkte zurücksetzen"
              aria-label="Messpunkte zurücksetzen"
              className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            title="Messmodus beenden (D)"
            aria-label="Messmodus beenden"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
};
