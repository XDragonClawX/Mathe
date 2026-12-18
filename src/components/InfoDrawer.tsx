import React, { useState } from 'react';
import { BookOpen, FunctionSquare, Keyboard, X } from 'lucide-react';
import { PATTERN_DERIVATIONS } from '../patterns/derivations';
import { PaletteConfig, PatternDef } from '../patterns/types';

interface InfoDrawerProps {
  pattern: PatternDef;
  formula: string;
  palette: PaletteConfig;
  onShowShortcuts: () => void;
  onClose: () => void;
}

export const InfoDrawer: React.FC<InfoDrawerProps> = ({
  pattern,
  formula,
  palette,
  onShowShortcuts,
  onClose,
}) => {
  const [tab, setTab] = useState<'overview' | 'derivation'>('derivation');
  const deriv = PATTERN_DERIVATIONS[pattern.id];

  return (
    <aside
      aria-label="Erläuterung und Herleitung zum Muster"
      className="fixed top-[68px] right-3 sm:top-16 sm:right-5 z-30 flex flex-col w-[calc(100vw-24px)] max-w-md max-h-[calc(100dvh-100px)] rounded-2xl phi-glass-surface phi-spring-menu-header text-left overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.08] shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-display text-sm font-medium text-white">
              {pattern.title}
            </h2>
            <p
              className="font-mono-math mt-1 text-[11px] truncate"
              style={{ color: palette.accentHex }}
              title={formula}
            >
              {formula}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer shrink-0 rounded-lg hover:bg-white/[0.08]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Sub-tab switcher */}
        <div
          role="tablist"
          aria-label="Info-Ansichten"
          className="mt-3 grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.07]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'derivation'}
            onClick={() => setTab('derivation')}
            className={`inline-flex items-center justify-center gap-1.5 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'derivation'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <FunctionSquare
              className="w-3.5 h-3.5"
              style={tab === 'derivation' ? { color: palette.accentHex } : undefined}
              aria-hidden="true"
            />
            <span>Herleitung</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'overview'}
            onClick={() => setTab('overview')}
            className={`inline-flex items-center justify-center gap-1.5 h-7 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              tab === 'overview'
                ? 'bg-white/[0.12] text-white'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <BookOpen
              className="w-3.5 h-3.5"
              style={tab === 'overview' ? { color: palette.accentHex } : undefined}
              aria-hidden="true"
            />
            <span>Natur &amp; Kontext</span>
          </button>
        </div>
      </div>

      {/* Scrollable body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3.5 no-scrollbar">
        {tab === 'derivation' ? (
          <>
            <div
              className="rounded-xl bg-white/[0.04] border border-white/[0.08] p-3"
              style={{
                boxShadow: `inset 2px 0 0 0 ${palette.accentHex}`,
              }}
            >
              <div className="text-[10px] uppercase tracking-wider text-neutral-400">
                {deriv.principle}
              </div>
              <div className="font-mono-math mt-1.5 text-xs leading-relaxed text-white break-words">
                {deriv.keyEquation}
              </div>
            </div>

            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-2">
                Schrittweise Herleitung
              </h3>
              <ol className="space-y-2">
                {deriv.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-xs leading-relaxed text-neutral-200"
                  >
                    <span
                      className="font-mono-math shrink-0 mt-0.5 inline-flex items-center justify-center w-5 h-5 rounded-md text-[10px] font-semibold bg-white/[0.07]"
                      style={{ color: palette.accentHex }}
                    >
                      {idx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {deriv.symbols.length > 0 && (
              <div className="pt-2.5 border-t border-white/[0.08]">
                <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
                  Größen &amp; Symbole
                </h3>
                <dl className="space-y-1.5">
                  {deriv.symbols.map((s) => (
                    <div
                      key={s.sym}
                      className="flex items-baseline gap-2.5 text-xs"
                    >
                      <dt
                        className="font-mono-math shrink-0 min-w-[52px] font-medium"
                        style={{ color: palette.accentHex }}
                      >
                        {s.sym}
                      </dt>
                      <dd className="text-neutral-300 leading-snug">
                        {s.meaning}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </>
        ) : (
          <>
            <div>
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1.5">
                Phänomen &amp; Bedeutung
              </h3>
              <p className="text-xs leading-relaxed text-neutral-200">
                {pattern.natureNote}
              </p>
            </div>
            <div className="pt-2.5 border-t border-white/[0.08]">
              <h3 className="text-[11px] font-medium uppercase tracking-wider text-neutral-400 mb-1">
                Beispiele aus Natur &amp; Technik
              </h3>
              <p className="text-xs leading-relaxed text-neutral-300">
                {pattern.natureExamples}
              </p>
            </div>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 border-t border-white/[0.08] shrink-0 flex items-center justify-between">
        <button
          type="button"
          onClick={onShowShortcuts}
          className="inline-flex items-center gap-1.5 min-h-8 text-[11px] text-neutral-400 hover:text-white cursor-pointer rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
        >
          <Keyboard className="w-3.5 h-3.5" aria-hidden="true" />
          Tastenkürzel (?)
        </button>
        <span className="font-mono-math text-[10px] text-neutral-500">
          {pattern.subtitle}
        </span>
      </div>
    </aside>
  );
};
