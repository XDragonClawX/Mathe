import React, { useEffect, useRef, useState } from 'react';
import { Repeat } from 'lucide-react';

export interface NumericParamControlProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  unit?: string;
  accentHex: string;
  onChange: (value: number) => void;
  /** Optional scale factor for display/entry (e.g. 100 to show 0..1 as 0..100%) */
  displayScale?: number;
  /** Compact variant for dense grids like Fourier overtones */
  compact?: boolean;
  /** Allow free decimal precision beyond default decimals when typed via keyboard */
  allowExactDecimals?: boolean;
  title?: string;
  /** Layout variant: stacked (label/input above slider) or inline (horizontal bar) */
  layout?: 'stacked' | 'inline';
  labelClassName?: string;
  disabled?: boolean;
  /** Stellt die Eingabe der Funktion ein: Beschriftung in der Eingabefarbe */
  isInput?: boolean;
  /** Regler pendelt gerade automatisch */
  animating?: boolean;
  /** Schaltet das automatische Pendeln; ohne Angabe kein Knopf */
  onToggleAnimate?: () => void;
}

function formatDisplayValue(
  rawValue: number,
  decimals: number,
  displayScale: number,
  allowExactDecimals: boolean
): string {
  const scaled = rawValue * displayScale;
  if (!Number.isFinite(scaled)) return '0';

  if (decimals <= 0 && !allowExactDecimals) {
    return String(Math.round(scaled));
  }

  if (allowExactDecimals) {
    // Check if the user entered more precision than default `decimals`
    const fixed = Number(scaled.toFixed(decimals));
    if (Math.abs(scaled - fixed) > 1e-6) {
      // Preserve up to 4 decimals without trailing zeros
      const trimmed = scaled.toFixed(4).replace(/\.?0+$/, '');
      return trimmed.replace('.', ',');
    }
  }

  return scaled.toFixed(Math.max(0, decimals)).replace('.', ',');
}

function parseLocalizedNumber(text: string): number | null {
  const cleaned = text.trim().replace(/\s+/g, '').replace(',', '.');
  if (cleaned === '' || cleaned === '-' || cleaned === '.' || cleaned === '-.') {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export const NumericParamControl: React.FC<NumericParamControlProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  decimals = 0,
  unit = '',
  accentHex,
  onChange,
  displayScale = 1,
  compact = false,
  allowExactDecimals = true,
  title,
  layout = 'stacked',
  labelClassName,
  disabled = false,
  isInput = false,
  animating = false,
  onToggleAnimate,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [invalid, setInvalid] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRef = useRef(false);

  const scaledMin = min * displayScale;
  const scaledMax = max * displayScale;
  const scaledStep = step * displayScale;

  const formattedValue = formatDisplayValue(
    value,
    decimals,
    displayScale,
    allowExactDecimals && decimals > 0
  );

  // Keep draft aligned if value changes externally while not actively editing
  useEffect(() => {
    if (!editing) {
      setDraft(formattedValue);
      setInvalid(false);
    }
  }, [formattedValue, editing]);

  const commitValue = (rawText: string) => {
    const parsedScaled = parseLocalizedNumber(rawText);
    if (parsedScaled === null) {
      setInvalid(false);
      setDraft(formattedValue);
      return;
    }

    const clampedScaled = Math.max(scaledMin, Math.min(scaledMax, parsedScaled));
    let nextValue = clampedScaled / displayScale;

    if (decimals <= 0 && !allowExactDecimals) {
      nextValue = Math.round(nextValue);
    } else if (decimals <= 0 && Math.abs(step) >= 1) {
      // Strictly integer-stepped parameters (count, petals, polygon, order, etc.)
      nextValue = Math.round(nextValue);
    } else {
      // Avoid floating-point artifacts like 137.50800000000002
      nextValue = Number(nextValue.toFixed(6));
    }

    nextValue = Math.max(min, Math.min(max, nextValue));
    setInvalid(false);
    onChange(nextValue);
    setDraft(
      formatDisplayValue(
        nextValue,
        decimals,
        displayScale,
        allowExactDecimals && decimals > 0
      )
    );
  };

  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    cancelledRef.current = false;
    setEditing(true);
    setDraft(formattedValue);
    setInvalid(false);
    // Select full value on focus for effortless keyboard replacement
    requestAnimationFrame(() => {
      e.target.select();
    });
  };

  const handleBlur = () => {
    setEditing(false);
    if (cancelledRef.current) {
      cancelledRef.current = false;
      setDraft(formattedValue);
      setInvalid(false);
      return;
    }
    commitValue(draft);
  };

  const handleChangeText = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setDraft(text);
    const parsed = parseLocalizedNumber(text);
    setInvalid(text.trim() !== '' && text.trim() !== '-' && parsed === null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      commitValue(draft);
      setEditing(false);
      inputRef.current?.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      cancelledRef.current = true;
      setDraft(formattedValue);
      setInvalid(false);
      setEditing(false);
      inputRef.current?.blur();
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      e.stopPropagation();
      const base = parseLocalizedNumber(draft);
      const currentScaled = base !== null ? base : value * displayScale;
      const mult = e.shiftKey ? 10 : 1;
      const dir = e.key === 'ArrowUp' ? 1 : -1;
      const nextScaled = Math.max(
        scaledMin,
        Math.min(scaledMax, currentScaled + dir * scaledStep * mult)
      );
      let nextValue = nextScaled / displayScale;
      if (decimals <= 0 && Math.abs(step) >= 1) {
        nextValue = Math.round(nextValue);
      } else {
        nextValue = Number(nextValue.toFixed(6));
      }
      nextValue = Math.max(min, Math.min(max, nextValue));
      onChange(nextValue);
      const formattedNext = formatDisplayValue(
        nextValue,
        decimals,
        displayScale,
        allowExactDecimals && decimals > 0
      );
      setDraft(formattedNext);
      setInvalid(false);
    }
  };

  const progress =
    max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  // Compute comfortable ch width based on bounds + decimals
  const maxAbs = Math.max(Math.abs(scaledMin), Math.abs(scaledMax));
  const intDigits = Math.max(1, Math.floor(Math.log10(Math.max(1, maxAbs))) + 1);
  const hasSign = scaledMin < 0 ? 1 : 0;
  const fracPart = decimals > 0 ? decimals + 1 : 0;
  const inputWidthCh = Math.max(compact ? 4 : 4.5, Math.min(8.5, intDigits + hasSign + fracPart + 0.8));

  const numericBox = (
    <div
      className={`inline-flex items-center shrink-0 rounded-md border transition-colors ${
        editing
          ? invalid
            ? 'bg-red-500/12 border-red-400/60'
            : 'bg-white/[0.11] border-white/25'
          : 'bg-white/[0.04] border-transparent hover:bg-white/[0.08] hover:border-white/12'
      } ${compact ? 'px-1 py-0.5' : 'px-1.5 py-0.5'}`}
      style={
        editing && !invalid
          ? { boxShadow: `0 0 0 1px ${accentHex}44` }
          : undefined
      }
    >
      <input
        ref={inputRef}
        type="text"
        inputMode="decimal"
        aria-label={`${label} (Zahlenwert)`}
        title={`Exakten Wert eingeben (${formatDisplayValue(min, decimals, displayScale, false)}–${formatDisplayValue(max, decimals, displayScale, false)}${unit}). Eingabe bestätigt, ↑/↓ passt schrittweise an.`}
        value={editing ? draft : formattedValue}
        disabled={disabled}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChangeText}
        onKeyDown={handleKeyDown}
        className={`font-mono-math bg-transparent text-right text-neutral-100 focus:outline-none ${
          compact ? 'text-[12px]' : 'text-[12px]'
        }`}
        style={{ width: `${inputWidthCh}ch` }}
      />
      {unit && (
        <span
          className={`font-mono-math text-neutral-400 ml-0.5 select-none pointer-events-none ${
            compact ? 'text-[12px]' : 'text-[12px]'
          }`}
        >
          {unit}
        </span>
      )}
    </div>
  );

  if (layout === 'inline') {
    return (
      <div className={`flex items-center gap-2.5 min-w-0${disabled ? ' opacity-50' : ''}`}>
        <label
          htmlFor={id}
          title={title}
          className={
            labelClassName ??
            'text-[12px] text-neutral-400 whitespace-nowrap shrink-0'
          }
        >
          {label}
        </label>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="phi-slider"
          style={
            {
              '--slider-progress': `${progress}%`,
            } as React.CSSProperties
          }
        />
        {numericBox}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-0.5 min-w-0${disabled ? ' opacity-50' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          title={title}
          className={
            labelClassName ??
            (compact
              ? 'font-mono-math text-[12px] text-neutral-400 whitespace-nowrap truncate'
              : 'text-[12px] font-medium text-neutral-300 truncate')
          }
        >
          {isInput && <span className="role-dot" title="Eingabe" aria-hidden="true"/>}{label}
        </label>
        <span className="flex items-center gap-1 shrink-0">
          {onToggleAnimate && !disabled && (
            <button
              type="button"
              onClick={onToggleAnimate}
              aria-pressed={animating}
              aria-label={`${label} automatisch hin und her bewegen`}
              title={animating ? 'Pendeln anhalten' : 'Regler automatisch pendeln lassen'}
              className={`inline-flex h-6 w-6 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
                animating
                  ? 'bg-white/[0.12]'
                  : 'text-neutral-500 hover:text-white hover:bg-white/[0.08]'
              }`}
              style={animating ? { color: accentHex } : undefined}
            >
              <Repeat
                className={`w-3 h-3${animating ? ' motion-safe:animate-pulse' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
          {numericBox}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="phi-slider"
        style={
          {
            '--slider-progress': `${progress}%`,
          } as React.CSSProperties
        }
      />
    </div>
  );
};
