import React, { useState } from 'react';
import { ChevronDown, MonitorPlay, Share2 } from 'lucide-react';
import {
  BloomConfig,
  CameraPreset,
  ClipAxis,
  ClippingConfig,
} from '../engine/MathSceneController';
import { AXIS_COLORS } from '../engine/axesCross';
import { MODEL_CATEGORIES } from '../patterns/categories';
import {
  PALETTE_GROUP_LABELS,
  PALETTE_GROUP_ORDER,
  PALETTES,
  PALETTES_BY_GROUP,
  PaletteConfig,
  PaletteId,
} from '../patterns/types';
import { BloomSettings } from './BloomSettings';
import {
  GroupTitle,
  MenuPanel,
  menuRowClass,
  ShortcutHint,
  SwitchRow,
} from './MenuPanel';
import { NumericParamControl } from './NumericParamControl';
import { PRESENTATION_SECONDS, PresentationSettings } from './Presentation';
import {
  CAMERA_MENU_TRIGGER_ID,
  CLIP_MENU_TRIGGER_ID,
  LOOK_MENU_TRIGGER_ID,
  SHOW_MENU_TRIGGER_ID,
  TANGENT_MENU_TRIGGER_ID,
  VIEW_MENU_TRIGGER_ID,
} from './ViewBar';
import { useUiTheme } from '../hooks/useUiTheme';
import { useTasksEnabled } from '../hooks/useTasksEnabled';

interface Scenery {
  worldColors: boolean;
  toggleColors: () => void;
  backdrop: boolean;
  toggleBackdrop: () => void;
}

function ViewGroup({ title, subtitle, active, initial, children }: {
  title: string; subtitle?: string; active?: boolean; initial?: boolean; children: React.ReactNode;
}) {
  return <details name="view-options" open={initial} onToggle={event => {
    const group = event.currentTarget;
    if (group.open) group.querySelector('summary')?.scrollIntoView({block:'nearest'});
  }}>
    <summary><span>{title}{subtitle && <small>{subtitle}</small>}</span>
      {active && <small>Aktiv</small>}<ChevronDown size={16} aria-hidden="true"/>
    </summary>
    {children}
  </details>;
}

interface ViewMenuProps {
  expandedTools: boolean;
  onToggleTools: () => void;
  scenery: Scenery;
  paletteId: PaletteId;
  wireframe: boolean;
  particlesVisible: boolean;
  gridVisible: boolean;
  axesVisible: boolean;
  calloutsVisible: boolean;
  liveOn?: boolean;
  onToggleLive?: () => void;
  autoOrbit: boolean;
  bloomConfig: BloomConfig;
  godRaysEnabled: boolean;
  godRayColorShift: boolean;
  quantumWebEnabled: boolean;
  clippingConfig: ClippingConfig;
  measureEnabled: boolean;
  onChangeClippingConfig: (next: ClippingConfig) => void;
  onToggleMeasure: () => void;
  onSelectPalette: (id: PaletteId) => void;
  onToggleWireframe: () => void;
  onToggleParticles: () => void;
  onToggleGrid: () => void;
  onToggleAxes: () => void;
  onToggleCallouts: () => void;
  onToggleAutoOrbit: () => void;
  onChangeBloomConfig: (next: BloomConfig) => void;
  onToggleGodRays: () => void;
  onToggleGodRayColorShift: () => void;
  onToggleQuantumWeb: () => void;
  onApplyCameraPreset: (preset: CameraPreset) => void;
  is2D?: boolean;
  has2DAnalysis?: boolean;
  showTangent?: boolean;
  animateTangent?: boolean;
  tangentSpeed?: number;
  showIntegral?: boolean;
  onToggleTangent?: () => void;
  onToggleAnimateTangent?: () => void;
  onChangeTangentSpeed?: (next: number) => void;
  onToggleIntegral?: () => void;
  onReset2DGrowth?: () => void;
  onResetCamera?: () => void;
  /** Fehlt bei Modellen ohne Diagramm */
  onToggleChart?: () => void;
  showChart?: boolean;
  onClose: () => void;
}

const selectClass =
  'min-h-11 sm:min-h-8 w-[170px] rounded-lg bg-[#151a24] border border-white/12 px-2 text-xs text-neutral-100 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

const PalettePicker: React.FC<{
  scenery: Scenery;
  paletteId: PaletteId;
  onSelect: (id: PaletteId) => void;
}> = ({ scenery, paletteId, onSelect }) => {
  const palette = PALETTES[paletteId];
  return (
    <>
      <div className="space-y-1.5 pb-1" role="group" aria-label={`Farbstimmung: ${palette.label}`}>
        {PALETTE_GROUP_ORDER.map((groupKey) => {
          const items = PALETTES_BY_GROUP[groupKey];
          const groupLabel = PALETTE_GROUP_LABELS[groupKey];
          return (
            <div key={groupKey}>
              <div className="px-2 pb-0.5 text-[12px] font-medium tracking-wide text-neutral-500">
                {groupLabel}
              </div>
              <div className="grid grid-cols-6 gap-1 px-1" aria-label={groupLabel}>
                {items.map((item) => {
                  const selected = item.id === paletteId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected}
                      aria-label={`${item.label} (${groupLabel})`}
                      title={`${item.label} · ${groupLabel}`}
                      onClick={() => onSelect(item.id)}
                      className="h-10 sm:h-8 flex items-center justify-center rounded-lg hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50 transition-colors"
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
                          boxShadow:
                            groupKey === 'neon'
                              ? `0 0 8px ${item.accentHex}55`
                              : undefined,
                        }}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="px-2 pt-0.5 pb-1 text-[12px] text-neutral-400">
        {scenery.worldColors ? 'Automatisch' : 'Fest gewählt'} ·{' '}
        <span style={{ color: palette.accentHex }}>{palette.label}</span>
        <span className="text-neutral-500"> · {PALETTE_GROUP_LABELS[palette.group]}</span>
      </p>
      <SwitchRow label="Themenfarben" checked={scenery.worldColors} onToggle={scenery.toggleColors} palette={palette} />
      <SwitchRow label="Hintergrund" checked={scenery.backdrop} onToggle={scenery.toggleBackdrop} palette={palette} />
    </>
  );
};

/** Helle Oberfläche für Beamer und helle Räume */
const ThemeSwitch: React.FC<{ palette: Parameters<typeof SwitchRow>[0]['palette'] }> = ({ palette }) => {
  const { theme, toggle } = useUiTheme();
  return <SwitchRow label="Helle Oberfläche (Beamer)" checked={theme === 'light'} onToggle={toggle} palette={palette} />;
};

/** Aufgaben und Experimente für die ganze App ein- oder ausblenden */
const TasksSwitch: React.FC<{ palette: Parameters<typeof SwitchRow>[0]['palette'] }> = ({ palette }) => {
  const { enabled, toggle } = useTasksEnabled();
  return <SwitchRow label="Aufgaben und Experimente" checked={enabled} onToggle={toggle} palette={palette} />;
};

const PresentationOptions: React.FC<{
  palette: PaletteConfig;
  settings: PresentationSettings;
  onChange: (next: PresentationSettings) => void;
  onStart: () => void;
}> = ({ palette, settings, onChange, onStart }) => (
  <>
    <button type="button" onClick={onStart} className="door-item">
      <MonitorPlay size={19} aria-hidden="true" /><span>Vorführung starten<small>Modelle laufen von selbst durch</small></span>
      <ShortcutHint>V</ShortcutHint>
    </button>
    <label className="flex items-center gap-2 px-2 py-0.5 text-xs text-neutral-200">
      <span className="flex-1">Modelle</span>
      <select
        value={settings.group}
        onChange={(e) =>
          onChange({ ...settings, group: e.target.value })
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
        value={settings.seconds}
        onChange={(e) =>
          onChange({ ...settings, seconds: Number(e.target.value) })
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
    <SwitchRow
      label="Flug durch das Drahtgitter"
      checked={settings.flight}
      palette={palette}
      onToggle={() => onChange({ ...settings, flight: !settings.flight })}
    />
  </>
);

/** Colors and glow fine-tuning, opened from the bottom bar. */
export const LookMenu: React.FC<{
  scenery: Scenery;
  paletteId: PaletteId;
  bloomConfig: BloomConfig;
  godRaysEnabled: boolean;
  godRayColorShift: boolean;
  quantumWebEnabled: boolean;
  onSelectPalette: (id: PaletteId) => void;
  onChangeBloomConfig: (next: BloomConfig) => void;
  onToggleGodRays: () => void;
  onToggleGodRayColorShift: () => void;
  onToggleQuantumWeb: () => void;
  onClose: () => void;
}> = ({
  paletteId,
  bloomConfig,
  godRaysEnabled,
  godRayColorShift,
  quantumWebEnabled,
  scenery,
  onSelectPalette,
  onChangeBloomConfig,
  onToggleGodRays,
  onToggleGodRayColorShift,
  onToggleQuantumWeb,
  onClose,
}) => {
  const palette = PALETTES[paletteId];
  return (
    <MenuPanel
      id="phi-look-menu"
      title="Farbe und Glow"
      triggerId={LOOK_MENU_TRIGGER_ID}
      placement="toolbar"
      onClose={onClose}
    >
      <section className="mt-3">
        <GroupTitle>Farbstimmung</GroupTitle>
        <PalettePicker scenery={scenery} paletteId={paletteId} onSelect={onSelectPalette} />
      </section>
      <section className="mt-2 pt-2.5 border-t border-white/[0.08]">
        <GroupTitle>Licht &amp; Glow</GroupTitle>
        <div className="mb-2 space-y-0.5">
          <SwitchRow
            label="Lichtstrahlen"
            checked={godRaysEnabled}
            palette={palette}
            onToggle={onToggleGodRays}
          />
          {godRaysEnabled && (
            <SwitchRow
              label="Distanz-Farbwechsel"
              checked={godRayColorShift}
              palette={palette}
              onToggle={onToggleGodRayColorShift}
            />
          )}
          <SwitchRow
            label="Quantennetz"
            checked={quantumWebEnabled}
            palette={palette}
            onToggle={onToggleQuantumWeb}
          />
        </div>
        <BloomSettings
          config={bloomConfig}
          palette={palette}
          onChange={onChangeBloomConfig}
        />
      </section>
    </MenuPanel>
  );
};

/** „Vorführen“ in der Kopfzeile: zeigen, Beamer, weitergeben. */
export const ShowMenu: React.FC<{
  palette: PaletteConfig;
  presentation: PresentationSettings;
  fullscreen: boolean;
  onToggleFullscreen: () => void;
  onChangePresentation: (next: PresentationSettings) => void;
  onStartPresentation: () => void;
  onShare: () => void;
  onClose: () => void;
}> = ({ palette, presentation, fullscreen, onToggleFullscreen, onChangePresentation, onStartPresentation, onShare, onClose }) => (
  <MenuPanel
    id="phi-show-menu"
    title="Vorführen"
    triggerId={SHOW_MENU_TRIGGER_ID}
    onClose={onClose}
  >
    <div className="mt-2 space-y-1">
      <PresentationOptions
        palette={palette}
        settings={presentation}
        onChange={onChangePresentation}
        onStart={onStartPresentation}
      />
    </div>
    <div className="mt-2 pt-2 border-t border-white/[0.08]">
      {document.fullscreenEnabled && (
        <SwitchRow label="Vollbild" shortcut="F" checked={fullscreen} palette={palette} onToggle={onToggleFullscreen} />
      )}
      <ThemeSwitch palette={palette} />
    </div>
    <button type="button" className="door-item mt-2" onClick={onShare}>
      <Share2 size={19} aria-hidden="true" /><span>Teilen<small>Link, Unterrichtslink oder Bild</small></span>
    </button>
  </MenuPanel>
);

const CLIP_AXES: ClipAxis[] = ['x', 'y', 'z'];

const ClipControls: React.FC<{
  config: ClippingConfig;
  palette: PaletteConfig;
  onChange: (next: ClippingConfig) => void;
}> = ({ config, palette, onChange }) => (
  <div
    className="space-y-2.5"
    style={{ '--slider-accent': palette.accentHex } as React.CSSProperties}
  >
    <SwitchRow
      label="Schnitt-Ebene aktiv"
      shortcut="S"
      checked={config.enabled}
      palette={palette}
      onToggle={() => onChange({ ...config, enabled: !config.enabled })}
    />

    <div className="flex items-center justify-between gap-2 px-2">
      <span className="text-xs text-neutral-300">Schnittebene</span>
      <div role="group" aria-label="Schnittachse" className="flex items-center gap-1">
        {CLIP_AXES.map((ax) => {
          const active = config.axis === ax;
          return (
            <button
              key={ax}
              type="button"
              aria-pressed={active}
              onClick={() => onChange({ ...config, axis: ax, enabled: true })}
              className={`w-8 h-7 rounded-md text-xs font-mono-math uppercase transition-colors cursor-pointer ${
                active
                  ? 'bg-white/[0.14] text-white'
                  : 'text-neutral-400 hover:text-white hover:bg-white/[0.06]'
              }`}
              style={
                active ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}77` } : undefined
              }
            >
              {ax}
            </button>
          );
        })}
      </div>
    </div>

    <div className="px-2">
      <NumericParamControl
        id="slider-clip-offset"
        label="Position"
        value={config.offset}
        min={-3.5}
        max={3.5}
        step={0.05}
        decimals={2}
        accentHex={palette.accentHex}
        onChange={(next) => onChange({ ...config, offset: next, enabled: true })}
      />
    </div>

    <SwitchRow
      label="Seite umkehren"
      checked={config.inverted}
      palette={palette}
      onToggle={() => onChange({ ...config, inverted: !config.inverted, enabled: true })}
    />
  </div>
);

/** 3D cross-section controls, opened from the bottom bar. */
export const ClipMenu: React.FC<{
  paletteId: PaletteId;
  config: ClippingConfig;
  onChange: (next: ClippingConfig) => void;
  onClose: () => void;
}> = ({ paletteId, config, onChange, onClose }) => {
  const palette = PALETTES[paletteId];
  return (
    <MenuPanel
      id="phi-clip-menu"
      title="Schnitt-Ebene (3D)"
      triggerId={CLIP_MENU_TRIGGER_ID}
      placement="toolbar"
      onClose={onClose}
    >
      <div className="mt-2.5">
        <ClipControls config={config} palette={palette} onChange={onChange} />
      </div>
    </MenuPanel>
  );
};

const TangentControls: React.FC<{
  showTangent: boolean;
  animateTangent: boolean;
  tangentSpeed: number;
  palette: PaletteConfig;
  onToggleTangent: () => void;
  onToggleAnimateTangent: () => void;
  onChangeTangentSpeed: (next: number) => void;
  idPrefix: string;
}> = ({
  showTangent,
  animateTangent,
  tangentSpeed,
  palette,
  onToggleTangent,
  onToggleAnimateTangent,
  onChangeTangentSpeed,
  idPrefix,
}) => (
  <div className="space-y-2">
    <SwitchRow
      label="Tangente & Steigungsdreieck"
      shortcut="T"
      checked={showTangent}
      palette={palette}
      onToggle={onToggleTangent}
    />
    <SwitchRow
      label="Wandern"
      checked={animateTangent}
      palette={palette}
      onToggle={onToggleAnimateTangent}
    />
    <div className={`px-2 pt-0.5 ${!showTangent || !animateTangent ? 'opacity-50' : ''}`}>
      <NumericParamControl
        id={`${idPrefix}-tangent-speed`}
        label="Geschwindigkeit"
        value={tangentSpeed}
        min={0.2}
        max={3.0}
        step={0.1}
        decimals={1}
        unit="×"
        accentHex={palette.accentHex}
        onChange={onChangeTangentSpeed}
      />
    </div>
  </div>
);

/** Tangent, wandering motion, and speed controls, opened from the bottom bar. */
export const TangentMenu: React.FC<{
  paletteId: PaletteId;
  showTangent: boolean;
  animateTangent: boolean;
  tangentSpeed: number;
  onToggleTangent: () => void;
  onToggleAnimateTangent: () => void;
  onChangeTangentSpeed: (next: number) => void;
  onClose: () => void;
}> = ({
  paletteId,
  showTangent,
  animateTangent,
  tangentSpeed,
  onToggleTangent,
  onToggleAnimateTangent,
  onChangeTangentSpeed,
  onClose,
}) => {
  const palette = PALETTES[paletteId];
  return (
    <MenuPanel
      id="phi-tangent-menu"
      title="Tangente"
      triggerId={TANGENT_MENU_TRIGGER_ID}
      placement="toolbar"
      onClose={onClose}
    >
      <div className="mt-2.5">
        <TangentControls
          idPrefix="menu"
          showTangent={showTangent}
          animateTangent={animateTangent}
          tangentSpeed={tangentSpeed}
          palette={palette}
          onToggleTangent={onToggleTangent}
          onToggleAnimateTangent={onToggleAnimateTangent}
          onChangeTangentSpeed={onChangeTangentSpeed}
        />
      </div>
    </MenuPanel>
  );
};

const CAMERA_PRESETS: Array<{ id: CameraPreset; label: string; key?: string }> = [
  { id: 'default', label: 'Standard', key: 'R' },
  { id: 'top', label: 'Draufsicht', key: '1' },
  { id: 'front', label: 'Frontal', key: '2' },
  { id: 'side', label: 'Seite', key: '3' },
  { id: 'close', label: 'Nahaufnahme', key: '4' },
];

const CameraPresetGrid: React.FC<{
  palette: PaletteConfig;
  onSelect: (preset: CameraPreset) => void;
}> = ({ palette, onSelect }) => (
  <div className="grid grid-cols-2 gap-1.5 px-1">
    {CAMERA_PRESETS.map((preset, idx) => (
      <button
        key={preset.id}
        type="button"
        onClick={() => onSelect(preset.id)}
        className={`flex items-center justify-between gap-2 px-2.5 h-9 rounded-lg text-xs text-neutral-200 bg-white/[0.04] hover:bg-white/[0.09] hover:text-white transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
          idx === 0 ? 'col-span-2' : ''
        }`}
        style={
          idx === 0
            ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}44` }
            : undefined
        }
      >
        <span>{preset.label}</span>
        {preset.key && <ShortcutHint>{preset.key}</ShortcutHint>}
      </button>
    ))}
  </div>
);

/** Camera view presets & quick orbit controls, opened from the bottom bar. */
export const CameraMenu: React.FC<{
  paletteId: PaletteId;
  autoOrbit: boolean;
  onToggleAutoOrbit: () => void;
  onSelectPreset: (preset: CameraPreset) => void;
  onClose: () => void;
}> = ({ paletteId, autoOrbit, onToggleAutoOrbit, onSelectPreset, onClose }) => {
  const palette = PALETTES[paletteId];
  return (
    <MenuPanel
      id="phi-camera-menu"
      title="Kamera & Perspektive"
      triggerId={CAMERA_MENU_TRIGGER_ID}
      placement="toolbar"
      onClose={onClose}
    >
      <div className="mt-2.5 space-y-2.5">
        <CameraPresetGrid
          palette={palette}
          onSelect={(preset) => {
            onSelectPreset(preset);
            onClose();
          }}
        />
        <div className="pt-2 border-t border-white/[0.08]">
          <SwitchRow
            label="Auto-Orbit"
            shortcut="O"
            checked={autoOrbit}
            palette={palette}
            onToggle={onToggleAutoOrbit}
          />
        </div>
      </div>
    </MenuPanel>
  );
};

/** All view options in one sheet for phones, where the bar has no room. */
export const ViewMenu: React.FC<ViewMenuProps> = ({
  expandedTools,
  onToggleTools,
  paletteId,
  wireframe,
  particlesVisible,
  gridVisible,
  axesVisible,
  calloutsVisible,
  liveOn = false,
  onToggleLive,
  autoOrbit,
  bloomConfig,
  godRaysEnabled,
  godRayColorShift,
  quantumWebEnabled,
  clippingConfig,
  measureEnabled,
  onChangeClippingConfig,
  onToggleMeasure,
  scenery,
  onSelectPalette,
  onToggleWireframe,
  onToggleParticles,
  onToggleGrid,
  onToggleAxes,
  onToggleCallouts,
  onToggleAutoOrbit,
  onChangeBloomConfig,
  onToggleGodRays,
  onToggleGodRayColorShift,
  onToggleQuantumWeb,
  onApplyCameraPreset,
  is2D = false,
  has2DAnalysis = false,
  showTangent = false,
  animateTangent = false,
  tangentSpeed = 1.0,
  showIntegral = false,
  onToggleTangent,
  onToggleAnimateTangent,
  onChangeTangentSpeed,
  onToggleIntegral,
  onReset2DGrowth,
  onResetCamera,
  onToggleChart,
  showChart = false,
  onClose,
}) => {
  const palette = PALETTES[paletteId];
  const [glowSettingsOpen, setGlowSettingsOpen] = useState(false);

  const analysis = (
      <ViewGroup title={has2DAnalysis ? 'Tangente, Integral und Messen' : is2D ? 'Abstand messen' : 'Messen und Schneiden'} initial={has2DAnalysis} active={measureEnabled || (!is2D && clippingConfig.enabled) || (has2DAnalysis && (showTangent || showIntegral))}>
        {is2D && has2DAnalysis && onToggleTangent && onToggleIntegral && (
          <>
            {onToggleAnimateTangent && onChangeTangentSpeed ? (
              <TangentControls
                idPrefix="view"
                showTangent={showTangent}
                animateTangent={animateTangent}
                tangentSpeed={tangentSpeed}
                palette={palette}
                onToggleTangent={onToggleTangent}
                onToggleAnimateTangent={onToggleAnimateTangent}
                onChangeTangentSpeed={onChangeTangentSpeed}
              />
            ) : (
              <SwitchRow
                label="Tangente & Ableitung f′(x)"
                shortcut="T"
                checked={showTangent}
                palette={palette}
                onToggle={onToggleTangent}
              />
            )}
            <SwitchRow
              label="Fläche / Integral ∫ f(x) dx"
              shortcut="I"
              checked={showIntegral}
              palette={palette}
              onToggle={onToggleIntegral}
            />
            {(showTangent || showIntegral) && <SwitchRow label="Rechenhinweise" className="flex md:hidden"
              checked={calloutsVisible} palette={palette} onToggle={onToggleCallouts} />}
          </>
        )}
        <SwitchRow
          label={is2D ? 'Abstand messen' : '3D-Abstand messen'}
          shortcut="D"
          checked={measureEnabled}
          palette={palette}
          onToggle={onToggleMeasure}
        />
        {!is2D && (
          <ClipControls
            config={clippingConfig}
            palette={palette}
            onChange={onChangeClippingConfig}
          />
        )}
      </ViewGroup>
  );
  return (
    <MenuPanel
      id="phi-view-menu"
      placement="toolbar"
      title="Ansicht"
      triggerId={VIEW_MENU_TRIGGER_ID}
      onClose={onClose}
    >
      <div className="view-groups">
      {has2DAnalysis && analysis}
      <ViewGroup title={is2D ? 'Darstellung' : 'Drahtgitter und Achsen'} initial={!has2DAnalysis}>
        {!is2D && (
          <SwitchRow label="Drahtgitter" shortcut="W" checked={wireframe} palette={palette} onToggle={onToggleWireframe} />
        )}
        <SwitchRow label="Partikel" shortcut="P" checked={particlesVisible} palette={palette} onToggle={onToggleParticles} />
        {!is2D && <SwitchRow label="Raumraster" checked={gridVisible} palette={palette} onToggle={onToggleGrid} />}
        {!is2D && (
          <>
            <SwitchRow
              label="Achsenkreuz (X, Y, Z)"
              shortcut="A"
              checked={axesVisible}
              palette={palette}
              onToggle={onToggleAxes}
            />
            {axesVisible && (
              <div className="flex items-center gap-3 px-2 pt-0.5 pb-1 text-[12px] font-mono-math text-neutral-300" aria-label="Achsenfarben">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: AXIS_COLORS.x }} aria-hidden="true" />
                  X
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: AXIS_COLORS.y }} aria-hidden="true" />
                  Y
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: AXIS_COLORS.z }} aria-hidden="true" />
                  Z
                </span>
              </div>
            )}
          </>
        )}
        {onToggleChart && <SwitchRow label="Diagramm" checked={showChart} palette={palette} onToggle={onToggleChart} className="hidden md:flex" />}
        {onToggleLive && <SwitchRow label="Live-Rechnung" checked={liveOn} palette={palette} onToggle={onToggleLive} />}
        {/* Callout boxes are only drawn from the md breakpoint up */}
        <SwitchRow label="Hinweise am Modell" shortcut="C" checked={calloutsVisible} palette={palette} onToggle={onToggleCallouts} className="hidden md:flex" />
      </ViewGroup>
      {!has2DAnalysis && analysis}
      <ViewGroup title="Farbe und Hintergrund" subtitle={palette.label}>
        <PalettePicker scenery={scenery} paletteId={paletteId} onSelect={onSelectPalette} />
      </ViewGroup>
      <ViewGroup title="Licht und Glow">
        {!is2D && (
          <>
            <SwitchRow
              label="Lichtstrahlen"
              checked={godRaysEnabled}
              palette={palette}
              onToggle={onToggleGodRays}
            />
            {godRaysEnabled && (
              <SwitchRow
                label="Distanz-Farbwechsel"
                checked={godRayColorShift}
                palette={palette}
                onToggle={onToggleGodRayColorShift}
              />
            )}
            <SwitchRow
              label="Quantennetz"
              checked={quantumWebEnabled}
              palette={palette}
              onToggle={onToggleQuantumWeb}
            />
          </>
        )}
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
          <div className="phi-spring-section">
            <BloomSettings
              config={bloomConfig}
              palette={palette}
              onChange={onChangeBloomConfig}
            />
          </div>
        )}
      </ViewGroup>
      <ViewGroup title={is2D ? 'Zentrieren und Neustart' : 'Kamera und Drehung'}>
        {is2D ? (
          <div className="space-y-1">
            {onReset2DGrowth && (
              <button
                type="button"
                onClick={() => {
                  onReset2DGrowth();
                  onClose();
                }}
                className={menuRowClass}
              >
                <span className="flex-1 text-left">Wachstum / Winkel (t = 0)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onResetCamera ? onResetCamera() : onApplyCameraPreset('default');
                onClose();
              }}
              className={menuRowClass}
            >
              <span className="flex-1 text-left">2D-Ansicht zentrieren</span>
              <ShortcutHint>R</ShortcutHint>
            </button>
          </div>
        ) : (
          <>
            <CameraPresetGrid palette={palette} onSelect={onApplyCameraPreset} />
            <div className="mt-1.5">
              <SwitchRow label="Drehen" shortcut="O" checked={autoOrbit} palette={palette} onToggle={onToggleAutoOrbit} />
            </div>
          </>
        )}
      </ViewGroup>
      <ViewGroup title="Bedienung und Lernen">
        <TasksSwitch palette={palette} />
        <SwitchRow label="Erweiterte Werkzeugleiste" className="hidden min-[1161px]:flex"
          checked={expandedTools} palette={palette} onToggle={onToggleTools} />
      </ViewGroup>
      </div>
    </MenuPanel>
  );
};
