import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react';
import { PaletteConfig, PatternDef } from '../patterns/types';
import { MathFormula } from './MathFormula';

export interface PresentationSettings {
  /** Label of a model category, empty for all models */
  group: string;
  /** Seconds per model, 0 switches only by hand */
  seconds: number;
  /** Kamera fliegt durch das Drahtgitter der räumlichen Modelle */
  flight: boolean;
}

export const PRESENTATION_SECONDS = [10, 20, 40, 60, 0];
const IDLE_MS = 3000;

interface PresentationProps {
  pattern: PatternDef;
  formula: string;
  palette: PaletteConfig;
  seconds: number;
  onStep: (step: 1 | -1) => void;
  onEnd: () => void;
}

const buttonClass =
  'inline-flex items-center justify-center gap-1.5 min-w-11 h-11 px-3 rounded-xl text-xs font-medium text-neutral-200 hover:text-white hover:bg-white/[0.1] cursor-pointer whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50';

/** Replaces all menus: model name below, controls only while the mouse moves. */
export const Presentation: React.FC<PresentationProps> = ({
  pattern,
  formula,
  palette,
  seconds,
  onStep,
  onEnd,
}) => {
  const [idle, setIdle] = useState(false);
  const [holding, setHolding] = useState(false);
  const barRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let timer = 0;
    const wake = () => {
      setIdle(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        // Keep the bar while somebody operates it by keyboard
        if (!barRef.current?.querySelector(':focus-visible')) setIdle(true);
      }, IDLE_MS);
    };
    const events = ['pointermove', 'pointerdown', 'keydown'] as const;
    events.forEach((e) => window.addEventListener(e, wake));
    wake();
    return () => {
      window.clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, wake));
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('cursor-idle', idle);
    return () => document.body.classList.remove('cursor-idle');
  }, [idle]);

  useEffect(() => {
    if (seconds === 0 || holding) return;
    const timer = window.setTimeout(() => onStep(1), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [pattern.id, seconds, holding, onStep]);

  // Projectors and exhibition screens should not fall asleep
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let ended = false;
    const request = async () => {
      if (document.visibilityState !== 'visible' || !navigator.wakeLock) return;
      try {
        const next = await navigator.wakeLock.request('screen');
        if (ended) next.release();
        else lock = next;
      } catch {
        // For example on low battery. The presentation works without it.
      }
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      ended = true;
      document.removeEventListener('visibilitychange', request);
      lock?.release();
    };
  }, []);

  return (
    <>
      {/* Hält Titel und Formel lesbar, wenn das Drahtgitter dicht vor der Kamera leuchtet */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 h-56 z-10 bg-gradient-to-t from-black/90 via-black/65 to-transparent" />
      <div className="pointer-events-none fixed left-5 right-5 bottom-5 sm:left-8 sm:bottom-8 z-20">
        <h1 className="font-display text-xl sm:text-3xl font-medium text-white">
          {pattern.title}
        </h1>
        <p
          className="math-on-stage mt-1 text-sm sm:text-xl"
          style={{ color: palette.accentHex }}
        >
          <MathFormula formula={formula} model={pattern.id}/>
        </p>
      </div>

      <div
        ref={barRef}
        role="toolbar"
        aria-label="Vorführung"
        className={`fixed top-5 left-1/2 -translate-x-1/2 z-30 flex items-center gap-1 p-1 rounded-2xl phi-glass-surface transition-opacity duration-200 ${
          idle ? 'opacity-0 pointer-events-none' : 'opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => onStep(-1)}
          aria-label="Vorheriges Modell"
          title="Vorheriges Modell (←)"
          className={buttonClass}
        >
          <ChevronLeft className="w-4 h-4" aria-hidden="true" />
        </button>
        {seconds > 0 && (
          <button
            type="button"
            onClick={() => setHolding((prev) => !prev)}
            title={holding ? 'Automatischen Wechsel fortsetzen' : 'Bei diesem Modell bleiben'}
            className={buttonClass}
          >
            {holding ? (
              <Play className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Pause className="w-4 h-4" aria-hidden="true" />
            )}
            {holding ? 'Weiter' : 'Anhalten'}
          </button>
        )}
        <button
          type="button"
          onClick={() => onStep(1)}
          aria-label="Nächstes Modell"
          title="Nächstes Modell (→)"
          className={buttonClass}
        >
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onEnd}
          title="Vorführung beenden (Esc)"
          className={buttonClass}
        >
          <X className="w-4 h-4" aria-hidden="true" />
          Beenden
        </button>
      </div>
    </>
  );
};
