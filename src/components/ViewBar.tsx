import React, { useEffect, useRef } from 'react';
import {
  Box,
  Compass,
  Eye,
  Grid3x3,
  LucideIcon,
  Maximize,
  Minimize,
  MonitorPlay,
  Orbit,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Ruler,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

export const VIEW_MENU_TRIGGER_ID = 'phi-view-trigger';
export const LOOK_MENU_TRIGGER_ID = 'phi-look-trigger';
export const SHOW_MENU_TRIGGER_ID = 'phi-show-trigger';
export const CLIP_MENU_TRIGGER_ID = 'phi-clip-trigger';
export const CAMERA_MENU_TRIGGER_ID = 'phi-camera-trigger';

interface ToolButtonProps {
  id?: string;
  label: string;
  icon: LucideIcon;
  /** Longer explanation for the tooltip */
  hint?: string;
  shortcut?: string;
  palette: PaletteConfig;
  /** Set for on/off switches */
  pressed?: boolean;
  /** Set for buttons that open a panel */
  expanded?: boolean;
  onClick: () => void;
  className?: string;
}

const ToolButton: React.FC<ToolButtonProps> = ({
  id,
  label,
  icon: Icon,
  hint = label,
  shortcut,
  palette,
  pressed,
  expanded,
  onClick,
  className = 'inline-flex',
}) => {
  const active = pressed || expanded;
  return (
    <button
      id={id}
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      aria-expanded={expanded}
      title={shortcut ? `${hint} (${shortcut})` : hint}
      className={`${className} flex-1 min-[480px]:flex-none flex-col items-center justify-center gap-1 h-12 min-[480px]:h-10 md:h-12 min-[480px]:w-[38px] sm:w-10 md:w-[58px] rounded-lg transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/50 ${
        active
          ? 'bg-white/[0.1] text-white'
          : 'text-neutral-400 hover:text-white hover:bg-white/[0.06]'
      }`}
    >
      <Icon
        className="w-4 h-4 shrink-0"
        style={active ? { color: palette.accentHex } : undefined}
        aria-hidden="true"
      />
      <span className="min-[480px]:hidden md:block text-[10px] leading-none whitespace-nowrap">
        {label}
      </span>
    </button>
  );
};

const Divider = () => (
  <span className="hidden min-[480px]:block w-px h-7 mx-0.5 sm:mx-1 bg-white/10 shrink-0" aria-hidden="true" />
);

interface ViewBarProps {
  palette: PaletteConfig;
  is2D: boolean;
  playing: boolean;
  soundEnabled: boolean;
  glow: boolean;
  wireframe: boolean;
  particlesVisible: boolean;
  gridVisible: boolean;
  calloutsVisible: boolean;
  autoOrbit: boolean;
  fullscreen: boolean;
  valuesOpen: boolean;
  viewMenuOpen: boolean;
  lookMenuOpen: boolean;
  showMenuOpen: boolean;
  clipEnabled: boolean;
  clipMenuOpen: boolean;
  measureEnabled: boolean;
  cameraMenuOpen: boolean;
  onTogglePlaying: () => void;
  onToggleSound: () => void;
  onToggleGlow: () => void;
  onToggleWireframe: () => void;
  onToggleParticles: () => void;
  onToggleGrid: () => void;
  onToggleCallouts: () => void;
  onToggleAutoOrbit: () => void;
  onToggleMeasure: () => void;
  onToggleCameraMenu: () => void;
  onResetCamera: () => void;
  onReset2DGrowth: () => void;
  onToggleFullscreen: () => void;
  onToggleValues: () => void;
  onToggleViewMenu: () => void;
  onToggleLookMenu: () => void;
  onToggleShowMenu: () => void;
  onToggleClipMenu: () => void;
  /** Reports the bar height so panels and overlays can keep clear of it */
  onHeightChange: (height: number) => void;
}

/** Bottom bar: playback and every view switch, one click each. */
export const ViewBar: React.FC<ViewBarProps> = (props) => {
  const { palette, playing, soundEnabled, fullscreen, onHeightChange } = props;
  const surfaceRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const observer = new ResizeObserver(() => onHeightChange(surface.offsetHeight));
    observer.observe(surface);
    return () => observer.disconnect();
  }, [onHeightChange]);

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-4 z-20 flex justify-center">
      <div
        ref={surfaceRef}
        className="pointer-events-auto flex items-center gap-0.5 w-full min-[480px]:w-auto p-1 rounded-2xl phi-glass-surface phi-spring-dock"
      >
        <ToolButton
          label="Werte"
          icon={SlidersHorizontal}
          palette={palette}
          expanded={props.valuesOpen}
          onClick={props.onToggleValues}
          className="inline-flex min-[480px]:hidden"
        />

        <div role="group" aria-label="Wiedergabe" className="contents">
          <ToolButton
            label={playing ? 'Pause' : 'Start'}
            icon={playing ? Pause : Play}
            hint={playing ? 'Animation pausieren' : 'Animation starten'}
            shortcut="Leertaste"
            palette={palette}
            onClick={props.onTogglePlaying}
          />
          <ToolButton
            label="Klang"
            icon={soundEnabled ? Volume2 : VolumeX}
            shortcut="M"
            palette={palette}
            pressed={soundEnabled}
            onClick={props.onToggleSound}
          />
        </div>

        {/* Phones have no room for the switches and open them as a sheet */}
        <ToolButton
          id={VIEW_MENU_TRIGGER_ID}
          label="Ansicht"
          icon={Eye}
          palette={palette}
          expanded={props.viewMenuOpen}
          onClick={props.onToggleViewMenu}
          className="inline-flex min-[480px]:hidden"
        />

        <Divider />

        <div role="group" aria-label="Ansicht" className="hidden min-[480px]:flex items-center gap-0.5">
          <ToolButton
            id={LOOK_MENU_TRIGGER_ID}
            label="Farbe"
            icon={Palette}
            hint="Farbstimmung und Glow anpassen"
            palette={palette}
            expanded={props.lookMenuOpen}
            onClick={props.onToggleLookMenu}
          />
          <ToolButton label="Glow" icon={Sun} shortcut="B" palette={palette} pressed={props.glow} onClick={props.onToggleGlow} />
          {!props.is2D && (
            <>
              <ToolButton label="Drahtgitter" icon={Box} shortcut="W" palette={palette} pressed={props.wireframe} onClick={props.onToggleWireframe} />
              <ToolButton
                id={CLIP_MENU_TRIGGER_ID}
                label="Schnitt"
                icon={Scissors}
                hint="3D-Schnittebene konfigurieren (S zum Umschalten)"
                shortcut="S"
                palette={palette}
                pressed={props.clipEnabled}
                expanded={props.clipMenuOpen}
                onClick={props.onToggleClipMenu}
              />
            </>
          )}
          <ToolButton
            label="Messen"
            icon={Ruler}
            hint={props.is2D ? 'Abstände und Winkel in der Ebene messen' : '3D-Abstände und Winkel am Modell messen'}
            shortcut="D"
            palette={palette}
            pressed={props.measureEnabled}
            onClick={props.onToggleMeasure}
          />
          <ToolButton label="Partikel" icon={Sparkles} shortcut="P" palette={palette} pressed={props.particlesVisible} onClick={props.onToggleParticles} />
          <ToolButton label="Raster" icon={Grid3x3} hint="Raumraster" palette={palette} pressed={props.gridVisible} onClick={props.onToggleGrid} />
          {/* Callout boxes are only drawn from the md breakpoint up */}
          <ToolButton label="Callouts" icon={Tag} hint="Beschriftungen am Modell" shortcut="C" palette={palette} pressed={props.calloutsVisible} onClick={props.onToggleCallouts} className="hidden md:inline-flex" />
          {props.is2D ? (
            <>
              <ToolButton
                label="t = 0"
                icon={RotateCcw}
                hint="Wachstum und Winkel zurücksetzen (t = 0)"
                palette={palette}
                onClick={props.onReset2DGrowth}
              />
              <ToolButton
                label="Zentrieren"
                icon={Compass}
                hint="2D-Ansicht zentrieren"
                shortcut="R"
                palette={palette}
                onClick={props.onResetCamera}
              />
            </>
          ) : (
            <>
              <ToolButton label="Drehen" icon={Orbit} hint="Modell langsam drehen (Auto-Orbit)" shortcut="O" palette={palette} pressed={props.autoOrbit} onClick={props.onToggleAutoOrbit} />
              <ToolButton
                id={CAMERA_MENU_TRIGGER_ID}
                label="Kamera"
                icon={Compass}
                hint="Kamera-Presets & Fokus (R zum Zentrieren)"
                shortcut="R"
                palette={palette}
                expanded={props.cameraMenuOpen}
                onClick={props.onToggleCameraMenu}
              />
            </>
          )}
        </div>

        <Divider />

        <div role="group" aria-label="Präsentieren" className="hidden min-[480px]:flex items-center gap-0.5">
          {document.fullscreenEnabled && (
            <ToolButton label="Vollbild" icon={fullscreen ? Minimize : Maximize} shortcut="F" palette={palette} pressed={fullscreen} onClick={props.onToggleFullscreen} />
          )}
          <ToolButton
            id={SHOW_MENU_TRIGGER_ID}
            label="Vorführen"
            icon={MonitorPlay}
            hint="Modelle automatisch vorführen"
            palette={palette}
            expanded={props.showMenuOpen}
            onClick={props.onToggleShowMenu}
          />
        </div>
      </div>
    </div>
  );
};
