import React, { useState } from 'react';
import { ChevronDown, Compass, MonitorPlay } from 'lucide-react';
import { BloomConfig } from '../engine/MathSceneController';
import { MODEL_CATEGORIES } from '../patterns/categories';
import { PALETTE_LIST, PALETTES, PaletteId } from '../patterns/types';
import { BloomSettings } from './BloomSettings';
import {
  GroupTitle,
  MenuPanel,
  menuRowClass,
  ShortcutHint,
  SwitchRow,
} from './MenuPanel';
import { PRESENTATION_SECONDS, PresentationSettings } from './Presentation';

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
  fullscreen: boolean;
  presentation: PresentationSettings;
  onToggleFullscreen: () => void;
  onChangePresentation: (next: PresentationSettings) => void;
  onStartPresentation: () => void;
  onClose: () => void;
}

const selectClass =
  'min-h-11 sm:min-h-8 w-[170px] rounded-lg bg-[#151a24] border border-white/12 px-2 text-xs text-neutral-100 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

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
  fullscreen,
  presentation,
  onToggleFullscreen,
  onChangePresentation,
  onStartPresentation,
  onClose,
}) => {
  const palette = PALETTES[paletteId];
  const [glowSettingsOpen, setGlowSettingsOpen] = useState(false);

  return (
    <MenuPanel
      id="phi-view-menu"
      title="Ansicht"
      triggerId={VIEW_MENU_TRIGGER_ID}
      onClose={onClose}
    >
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
          className={menuRowClass}
        >
          <span className="flex-1 text-left">Ansicht zurücksetzen</span>
          <ShortcutHint>R</ShortcutHint>
          <Compass className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
        </button>
      </section>

      <section className="mt-3 pt-2.5 border-t border-white/[0.08]">
        <GroupTitle>Vorführung</GroupTitle>
        {document.fullscreenEnabled && (
          <SwitchRow label="Vollbild" shortcut="F" checked={fullscreen} palette={palette} onToggle={onToggleFullscreen} />
        )}
        <label className="flex items-center gap-2 px-2 py-0.5 text-xs text-neutral-200">
          <span className="flex-1">Modelle</span>
          <select
            value={presentation.group}
            onChange={(e) =>
              onChangePresentation({ ...presentation, group: e.target.value })
            }
            className={selectClass}
          >
            <option value="">Alle</option>
            {MODEL_CATEGORIES.map((c) => (
              <option key={c.label}>{c.label}</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 px-2 py-0.5 text-xs text-neutral-200">
          <span className="flex-1">Wechsel</span>
          <select
            value={presentation.seconds}
            onChange={(e) =>
              onChangePresentation({ ...presentation, seconds: Number(e.target.value) })
            }
            className={selectClass}
          >
            {PRESENTATION_SECONDS.map((s) => (
              <option key={s} value={s}>
                {s === 0 ? 'Von Hand' : `Alle ${s} Sekunden`}
              </option>
            ))}
          </select>
        </label>
        <button type="button" onClick={onStartPresentation} className={menuRowClass}>
          <span className="flex-1 text-left">Vorführung starten</span>
          <ShortcutHint>V</ShortcutHint>
          <MonitorPlay className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
        </button>
      </section>
    </MenuPanel>
  );
};
