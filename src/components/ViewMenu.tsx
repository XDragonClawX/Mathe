import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, Compass, X } from 'lucide-react';
import { BloomConfig } from '../engine/MathSceneController';
import {
  PALETTE_LIST,
  PaletteConfig,
  PALETTES,
  PaletteId,
} from '../patterns/types';
import { BloomSettings } from './BloomSettings';

export const VIEW_MENU_TRIGGER_ID = 'phi-view-trigger';

interface ViewMenuProps {
  paletteId: PaletteId;
  wireframe: boolean;
  particlesVisible: boolean;
  gridVisible: boolean;
  calloutsVisible: boolean;
  autoOrbit: boolean;
  bloomConfig: BloomConfig;
  onSelectPalette: (id: PaletteId) => void;
  onToggleWireframe: () => void;
  onToggleParticles: () => void;
  onToggleGrid: () => void;
  onToggleCallouts: () => void;
  onToggleAutoOrbit: () => void;
  onChangeBloomConfig: (next: BloomConfig) => void;
  onResetCamera: () => void;
  onClose: () => void;
}

interface SwitchRowProps {
  label: string;
  shortcut?: string;
  checked: boolean;
  palette: PaletteConfig;
  onToggle: () => void;
  className?: string;
}

const SwitchRow: React.FC<SwitchRowProps> = ({
  label,
  shortcut,
  checked,
  palette,
  onToggle,
  className = 'flex',
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={onToggle}
    className={`${className} w-full min-h-11 sm:min-h-8 items-center gap-2 px-2 rounded-lg text-xs text-neutral-200 hover:bg-white/[0.06] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40`}
  >
    <span className="flex-1 text-left">{label}</span>
    {shortcut && (
      <kbd
        className="hidden sm:inline font-mono-math text-[10px] text-neutral-500"
        aria-hidden="true"
      >
        {shortcut}
      </kbd>
    )}
    <span
      className="relative w-7 h-4 rounded-full shrink-0 transition-colors"
      style={{
        backgroundColor: checked ? palette.accentHex : 'rgba(255,255,255,0.14)',
      }}
      aria-hidden="true"
    >
      <span
        className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${
          checked ? 'translate-x-3' : ''
        }`}
      />
    </span>
  </button>
);

const GroupTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="px-2 mb-1 text-[11px] font-medium text-neutral-500">
    {children}
  </h3>
);

export const ViewMenu: React.FC<ViewMenuProps> = ({
  paletteId,
  wireframe,
  particlesVisible,
  gridVisible,
  calloutsVisible,
  autoOrbit,
  bloomConfig,
  onSelectPalette,
  onToggleWireframe,
  onToggleParticles,
  onToggleGrid,
  onToggleCallouts,
  onToggleAutoOrbit,
  onChangeBloomConfig,
  onResetCamera,
  onClose,
}) => {
  const palette = PALETTES[paletteId];
  const [glowSettingsOpen, setGlowSettingsOpen] = useState(false);
  const panelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Return focus to the trigger if it was inside the menu
  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) {
      document.getElementById(VIEW_MENU_TRIGGER_ID)?.focus();
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Escape inside a number field only cancels that edit
      const typing = (e.target as HTMLElement).matches('input[type="text"]');
      if (e.key === 'Escape' && !typing) close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (document.getElementById(VIEW_MENU_TRIGGER_ID)?.contains(target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose]);

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50 sm:hidden" aria-hidden="true" />
      <aside
        ref={panelRef}
        id="phi-view-menu"
        aria-label="Ansicht"
        className="fixed z-40 overflow-y-auto bg-[#0b0e15]/97 border border-white/12 p-3 inset-x-0 bottom-0 max-h-[75dvh] rounded-t-2xl sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-16 sm:w-[300px] sm:max-h-[calc(100dvh-84px)] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <h2 className="px-2 font-display text-sm font-medium text-white">
            Ansicht
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label="Ansicht schließen"
            className="inline-flex items-center justify-center w-11 h-11 -my-2 sm:w-7 sm:h-7 sm:my-0 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <section className="mt-3">
          <GroupTitle>Darstellung</GroupTitle>
          <div
            className="grid grid-cols-6 gap-1 px-1 pb-1"
            role="group"
            aria-label={`Farbstimmung: ${palette.label}`}
          >
            {PALETTE_LIST.map((item) => {
              const selected = item.id === paletteId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => onSelectPalette(item.id)}
                  className="h-11 sm:h-9 flex items-center justify-center rounded-lg hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50"
                  style={
                    selected
                      ? { boxShadow: `inset 0 0 0 1px ${item.accentHex}` }
                      : undefined
                  }
                >
                  <span
                    className="w-6 h-6 rounded-full block"
                    style={{
                      background: `linear-gradient(135deg, ${item.outer} 0%, ${item.mid} 55%, ${item.core} 100%)`,
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
          <p className="px-2 pb-1 text-[11px] text-neutral-400">
            Farbstimmung:{' '}
            <span style={{ color: palette.accentHex }}>{palette.label}</span>
          </p>
          <SwitchRow label="Drahtgitter" shortcut="W" checked={wireframe} palette={palette} onToggle={onToggleWireframe} />
          <SwitchRow label="Partikel" shortcut="P" checked={particlesVisible} palette={palette} onToggle={onToggleParticles} />
          <SwitchRow label="Raumraster" checked={gridVisible} palette={palette} onToggle={onToggleGrid} />
          {/* Callout boxes are only drawn from the md breakpoint up */}
          <SwitchRow label="Callouts" shortcut="C" checked={calloutsVisible} palette={palette} onToggle={onToggleCallouts} className="hidden md:flex" />
        </section>

        <section className="mt-3 pt-2.5 border-t border-white/[0.08]">
          <GroupTitle>Effekte</GroupTitle>
          <SwitchRow
            label="Glow"
            shortcut="B"
            checked={bloomConfig.enabled}
            palette={palette}
            onToggle={() =>
              onChangeBloomConfig({ ...bloomConfig, enabled: !bloomConfig.enabled })
            }
          />
          <button
            type="button"
            aria-expanded={glowSettingsOpen}
            onClick={() => setGlowSettingsOpen((prev) => !prev)}
            className="w-full min-h-11 sm:min-h-8 flex items-center gap-2 px-2 rounded-lg text-xs text-neutral-400 hover:text-white hover:bg-white/[0.06] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <span className="flex-1 text-left">Glow anpassen</span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${glowSettingsOpen ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
          {glowSettingsOpen && (
            <BloomSettings
              config={bloomConfig}
              palette={palette}
              onChange={onChangeBloomConfig}
            />
          )}
        </section>

        <section className="mt-3 pt-2.5 border-t border-white/[0.08]">
          <GroupTitle>Kamera</GroupTitle>
          <SwitchRow label="Auto-Orbit" shortcut="O" checked={autoOrbit} palette={palette} onToggle={onToggleAutoOrbit} />
          <button
            type="button"
            onClick={onResetCamera}
            className="w-full min-h-11 sm:min-h-8 flex items-center gap-2 px-2 rounded-lg text-xs text-neutral-200 hover:bg-white/[0.06] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <span className="flex-1 text-left">Ansicht zurücksetzen</span>
            <kbd
              className="hidden sm:inline font-mono-math text-[10px] text-neutral-500"
              aria-hidden="true"
            >
              R
            </kbd>
            <Compass className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          </button>
        </section>
      </aside>
    </>
  );
};
