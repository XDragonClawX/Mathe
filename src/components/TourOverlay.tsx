import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Pause,
  Play,
  X,
} from 'lucide-react';
import { GuidedTour } from '../patterns/tours';
import { PaletteConfig, PATTERN_MAP } from '../patterns/types';

interface TourOverlayProps {
  tour: GuidedTour;
  stepIndex: number;
  autoAdvance: boolean;
  palette: PaletteConfig;
  shiftX: number;
  onStep: (delta: -1 | 1) => void;
  onJumpTo: (index: number) => void;
  onToggleAutoAdvance: () => void;
  onExit: () => void;
}

export const TourOverlay: React.FC<TourOverlayProps> = ({
  tour,
  stepIndex,
  autoAdvance,
  palette,
  shiftX,
  onStep,
  onJumpTo,
  onToggleAutoAdvance,
  onExit,
}) => {
  const stop = tour.stops[stepIndex];
  const total = tour.stops.length;

  useEffect(() => {
    if (!autoAdvance) return;
    const id = window.setTimeout(() => onStep(1), 11000);
    return () => window.clearTimeout(id);
  }, [autoAdvance, stepIndex, onStep]);

  if (!stop) return null;

  return (
    // Außen zentrieren, innen animieren: Die Einblend-Animation setzt selbst
    // `transform` und würde sonst die Zentrierung überschreiben
    <div
      className="journey-overlay pointer-events-none fixed z-20 top-[82px] sm:top-[84px] left-1/2 w-[calc(100vw-24px)] max-w-lg"
      style={{
        transform: `translateX(calc(-50% + ${shiftX}px))`,
      }}
    >
    <aside
      aria-label={`Themen-Tour: ${tour.title}`}
      className="pointer-events-auto w-full phi-glass-surface phi-spring-menu-header rounded-2xl px-4 py-3 text-left"
    >
      {/* Tour header & exit */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Compass
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: palette.accentHex }}
            aria-hidden="true"
          />
          <span
            className="text-[11px] font-medium uppercase tracking-wider truncate"
            style={{ color: palette.accentHex }}
          >
            Reise · {tour.title}
          </span>
          <span className="font-mono-math text-[11px] text-neutral-400 shrink-0">
            {stepIndex + 1}/{total}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onToggleAutoAdvance}
            title={
              autoAdvance
                ? 'Automatisches Weiterblättern pausieren'
                : 'Tour automatisch abspielen'
            }
            aria-label={
              autoAdvance ? 'Auto-Tour pausieren' : 'Auto-Tour starten'
            }
            className="inline-flex items-center gap-1 h-7 px-2 rounded-lg text-[11px] text-neutral-300 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {autoAdvance ? (
              <Pause className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Play className="w-3 h-3" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">
              {autoAdvance ? 'Pause' : 'Auto'}
            </span>
          </button>
          <button
            type="button"
            onClick={onExit}
            title="Tour beenden"
            aria-label="Tour beenden"
            className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Story content */}
      <h3 className="font-display mt-1.5 text-sm font-medium text-white">
        {PATTERN_MAP[stop.patternId].shortLabel} · {stop.headline.replace(/^\d+\.\s*/, '')}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-neutral-300">
        {stop.story}
      </p>
      <p
        className="mt-1.5 text-[11px] font-medium"
        style={{ color: palette.accentHex }}
      >
        {stop.highlightParam}
      </p>

      {/* Step dots & navigation */}
      <div className="mt-2.5 pt-2 border-t border-white/[0.08] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onStep(-1)}
          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs text-neutral-200 hover:text-white bg-white/[0.05] hover:bg-white/[0.1] transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Zurück
        </button>

        <div className="flex items-center gap-1.5" role="tablist" aria-label="Tour-Stationen">
          {tour.stops.map((s, idx) => {
            const active = idx === stepIndex;
            return (
              <button
                key={`${tour.id}-${s.patternId}-${idx}`}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Station ${idx + 1}: ${s.headline}`}
                onClick={() => onJumpTo(idx)}
                className="h-2 rounded-full transition-all cursor-pointer"
                style={{
                  width: active ? '18px' : '7px',
                  backgroundColor: active
                    ? palette.accentHex
                    : 'rgba(255,255,255,0.22)',
                }}
              />
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => onStep(1)}
          className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-xs font-medium text-white bg-white/[0.1] hover:bg-white/[0.16] transition-colors cursor-pointer"
          style={{
            boxShadow: `inset 0 0 0 1px ${palette.accentHex}55`,
          }}
        >
          {stepIndex === total - 1 ? 'Neu starten' : 'Weiter'}
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </aside>
    </div>
  );
};
