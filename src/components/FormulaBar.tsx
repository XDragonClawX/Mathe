import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  GripVertical,
  PencilLine,
  RotateCcw,
} from 'lucide-react';
import type { PaletteConfig, PatternId } from '../patterns/types';
import {
  EXPONENTIAL_FORMULA_PRESETS,
  LINEAR_FORMULA_PRESETS,
  PARABOLA_FORMULA_PRESETS,
  PLOTTER_FORMULA_PRESETS,
} from '../utils/formulaParser';

interface FormulaBarProps {
  patternId: PatternId;
  palette: PaletteConfig;
  formulaInput: string;
  formulaError: string | null;
  onChangeFormula: (expr: string) => void;
  onSelectFormulaPreset: (expr: string) => void;
  onResetGrowth: () => void;
  dockHeight: number;
}

interface Offset {
  x: number;
  y: number;
}

const STORAGE_KEY = 'phiraum.formulaBarOffset.v1';

function loadSavedOffset(): Offset {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw) as Partial<Offset>;
    if (typeof parsed.x === 'number' && typeof parsed.y === 'number') {
      return {
        x: Number.isFinite(parsed.x) ? parsed.x : 0,
        y: Number.isFinite(parsed.y) ? parsed.y : 0,
      };
    }
  } catch {
    // Ignore storage errors in restricted browsing contexts
  }
  return { x: 0, y: 0 };
}

function saveOffset(offset: Offset): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(offset));
  } catch {
    // Ignore storage errors
  }
}

export const FormulaBar: React.FC<FormulaBarProps> = ({
  patternId,
  palette,
  formulaInput,
  formulaError,
  onChangeFormula,
  onSelectFormulaPreset,
  onResetGrowth,
  dockHeight,
}) => {
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [offset, setOffset] = useState<Offset>(loadSavedOffset);
  const [dragging, setDragging] = useState(false);

  const barRef = useRef<HTMLDivElement | null>(null);
  const presetBoxRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);

  const presets =
    patternId === 'exponential2d'
      ? EXPONENTIAL_FORMULA_PRESETS
      : patternId === 'parabola2d'
        ? PARABOLA_FORMULA_PRESETS
        : patternId === 'plotter2d'
          ? PLOTTER_FORMULA_PRESETS
          : LINEAR_FORMULA_PRESETS;

  const placeholder =
    patternId === 'exponential2d'
      ? '0.6*exp(0.32*x)'
      : patternId === 'parabola2d'
        ? '0.35*(x - 1)^2 - 1.5'
        : patternId === 'plotter2d'
          ? '0.2*x^3 - 1.2*x + 0.5'
          : '0.75*x + 1';

  const clampOffset = useCallback(
    (candidate: Offset): Offset => {
      const el = barRef.current;
      if (!el) return candidate;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      const margin = 12;
      const baseBottom = dockHeight + 34;

      const maxX = Math.max(0, (vw - width) / 2 - margin);
      const minY = -(vh - baseBottom - height - 68);
      const maxY = 4;

      return {
        x: Math.max(-maxX, Math.min(maxX, candidate.x)),
        y: Math.max(Math.min(0, minY), Math.min(maxY, candidate.y)),
      };
    },
    [dockHeight]
  );

  useEffect(() => {
    setPresetsOpen(false);
  }, [patternId]);

  useEffect(() => {
    const onResize = () => {
      setOffset((prev) => clampOffset(prev));
    };
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [clampOffset]);

  useEffect(() => {
    if (!presetsOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (presetBoxRef.current && !presetBoxRef.current.contains(e.target as Node)) {
        setPresetsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPresetsOpen(false);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [presetsOpen]);

  const handleDragStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable
    }
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
    };
    setDragging(true);
  };

  const handleDragMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const next = clampOffset({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
    setOffset(next);
  };

  const handleDragEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const finalOffset = clampOffset({
      x: drag.originX + (e.clientX - drag.startX),
      y: drag.originY + (e.clientY - drag.startY),
    });
    dragStateRef.current = null;
    setDragging(false);
    setOffset(finalOffset);
    saveOffset(finalOffset);
  };

  const handleResetPosition = () => {
    const reset = { x: 0, y: 0 };
    setOffset(reset);
    saveOffset(reset);
  };

  return (
    <div
      ref={barRef}
      className="formula-editor fixed z-[21] left-1/2 max-w-[calc(100vw-20px)] pointer-events-auto select-none"
      style={{
        bottom: `calc(${dockHeight}px + var(--floor, 18px) + 16px)`,
        transform: `translate3d(calc(-50% + ${offset.x}px), ${offset.y}px, 0)`,
      }}
    >
      {formulaError && (
        <p
          role="alert"
          className="mb-1.5 inline-flex items-center gap-1.5 text-[12px] text-red-200 bg-[#0b101b]/95 px-3 py-1 rounded-lg border border-red-400/50 shadow-lg"
        >
          <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-300" aria-hidden="true" />
          <span>{formulaError}</span>
        </p>
      )}

      <div
        className={`flex flex-col rounded-xl px-2.5 py-2 sm:px-3.5 sm:py-2.5 border formula-editor-box transition-shadow bg-[#0b111d]/88 backdrop-blur-md ${
          formulaError
            ? 'border-red-400/80 shadow-[0_0_0_2px_rgba(248,113,113,0.18)]'
            : dragging
              ? 'ring-2 ring-white/30'
              : 'focus-within:ring-2 focus-within:ring-white/30'
        }`}
        style={
          formulaError
            ? undefined
            : {
                borderColor: `${palette.accentHex}75`,
                boxShadow: `0 12px 34px rgba(0, 0, 0, 0.42), inset 0 0 0 1px ${palette.accentHex}24`,
              }
        }
      >
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            onDoubleClick={handleResetPosition}
            title="Verschieben (Doppelklick: zurücksetzen)"
            aria-label="Formelfenster verschieben"
            className={`inline-flex items-center justify-center w-6 h-8 -ml-1 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] touch-none shrink-0 ${
              dragging ? 'cursor-grabbing text-white bg-white/[0.1]' : 'cursor-grab'
            }`}
          >
            <GripVertical className="w-4 h-4" aria-hidden="true" />
          </button>

          <PencilLine
            className="w-4 h-4 shrink-0 hidden sm:block"
            style={{ color: formulaError ? 'var(--formula-error)' : 'var(--accent)' }}
            aria-hidden="true"
          />

          <label
            htmlFor="phi-floating-formula"
            className="font-mono-math text-sm sm:text-[15px] font-semibold text-neutral-100 whitespace-nowrap shrink-0 select-none"
          >
            <span className="role-out">f</span>(<span className="role-in">x</span>) =
          </label>

          <input
            id="phi-floating-formula"
            type="text"
            value={formulaInput}
            onChange={(e) => onChangeFormula(e.target.value)}
            onKeyDown={(e) => e.stopPropagation()}
            spellCheck={false}
            autoComplete="off"
            aria-label="Mathematische Formel eingeben"
            aria-invalid={Boolean(formulaError)}
            placeholder={placeholder}
            className="font-mono-math w-36 sm:w-68 md:w-80 py-0.5 bg-transparent text-sm sm:text-[15px] font-semibold tracking-tight focus:outline-none placeholder:text-neutral-500 select-text"
            style={{
              color: formulaError ? 'var(--formula-error)' : 'var(--accent)',
            }}
          />

          <div ref={presetBoxRef} className="relative flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPresetsOpen((prev) => !prev)}
              aria-expanded={presetsOpen}
              title="Formel-Vorlagen wählen"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-neutral-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Vorlagen</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${presetsOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {presetsOpen && (
              <div
                role="menu"
                aria-label="Formel-Vorlagen"
                className="phi-glass-surface absolute right-0 bottom-full mb-2.5 w-72 rounded-xl p-1.5 z-40 shadow-2xl"
              >
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectFormulaPreset(p.expr);
                      setPresetsOpen(false);
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs text-neutral-200 hover:text-white hover:bg-white/[0.08] transition-colors cursor-pointer flex flex-col gap-0.5"
                  >
                    <span className="font-medium">{p.label.split(' (')[0]}</span>
                    <span
                      className="font-mono-math text-[12px]"
                      style={{ color: 'var(--accent)' }}
                    >
                      f(x) = {p.expr}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onResetGrowth}
            title="Wachstum und Kamera-Zoom neu starten (t = 0)"
            aria-label="Wachstum neu starten"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] text-xs font-medium text-neutral-200 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">t = 0</span>
          </button>
        </div>

        <p className="mt-1 hidden sm:block pl-7 text-[11px] text-neutral-300/80">
          Eigene Formel eintippen · z. B. <span className="font-mono-math text-neutral-200">sin(x)</span> oder <span className="font-mono-math text-neutral-200">0.5*x^2 - 2</span> · am Griff verschiebbar
        </p>
      </div>
    </div>
  );
};
