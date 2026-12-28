import React, { useEffect, useRef } from 'react';
import {
  Axis3d,
  Box,
  Compass,
  ChartSpline,
  FlaskConical,
  SlidersVertical,
  LucideIcon,
  Maximize,
  Minimize,
  MonitorPlay,
  Orbit,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sigma,
  SlidersHorizontal,
  Tag,
  TrendingUp,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

export const VIEW_MENU_TRIGGER_ID = 'phi-view-trigger';
export const LOOK_MENU_TRIGGER_ID = 'phi-look-trigger';
export const SHOW_MENU_TRIGGER_ID = 'phi-show-trigger';
export const CLIP_MENU_TRIGGER_ID = 'phi-clip-trigger';
export const CAMERA_MENU_TRIGGER_ID = 'phi-camera-trigger';
export const TANGENT_MENU_TRIGGER_ID = 'phi-tangent-trigger';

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
  className = '',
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
      className={`scene-tool ${className} ${active ? "is-active" : ""}`}
    >
      <Icon
        size={18}
        style={active ? { color: palette.accentHex } : undefined}
        aria-hidden="true"
      />
      <span className="tool-name">
        {label}
      </span>
    </button>
  );
};

const Divider = () => <span className="tool-divider" aria-hidden="true" />;

interface ViewBarProps {
  palette: PaletteConfig;
  is2D: boolean;
  has2DAnalysis: boolean;
  showTangent: boolean;
  expandedTools: boolean;
  tangentMenuOpen: boolean;
  showIntegral: boolean;
  onToggleTangentMenu: () => void;
  onToggleIntegral: () => void;
  playing: boolean;
  soundEnabled: boolean;
  hasChart: boolean;
  showChart: boolean;
  onToggleChart: () => void;
  wireframe: boolean;
  axesVisible: boolean;
  calloutsVisible: boolean;
  autoOrbit: boolean;
  fullscreen: boolean;
  valuesOpen: boolean;
  labOpen: boolean;
  onToggleLab?: () => void;
  viewMenuOpen: boolean;
  lookMenuOpen: boolean;
  showMenuOpen: boolean;
  clipEnabled: boolean;
  clipMenuOpen: boolean;
  cameraMenuOpen: boolean;
  onTogglePlaying: () => void;
  onToggleSound: () => void;
  onToggleWireframe: () => void;
  onToggleAxes: () => void;
  onToggleCallouts: () => void;
  liveOn: boolean;
  /** Fehlt bei Modellen ohne Live-Rechnung */
  onToggleLive?: () => void;
  onToggleAutoOrbit: () => void;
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
    <nav className="scene-dock" aria-label="Modell steuern">
      <div ref={surfaceRef} className="scene-tools" data-expanded={props.expandedTools}>
        <ToolButton label={playing ? 'Pause' : 'Start'} icon={playing ? Pause : Play}
          hint={playing ? 'Animation pausieren' : 'Animation starten'} shortcut="Leertaste"
          palette={palette} onClick={props.onTogglePlaying} className="play-control" />
        {props.onToggleLab && <ToolButton label="Experiment" icon={FlaskConical} palette={palette}
          id="lab-trigger" expanded={props.labOpen} onClick={props.onToggleLab} />}
        <ToolButton label="Parameter" icon={SlidersHorizontal} palette={palette} expanded={props.valuesOpen}
          onClick={props.onToggleValues} className="compact-tool" id="phi-compact-controls" />
        <ToolButton label="Klang" icon={soundEnabled ? Volume2 : VolumeX} shortcut="M" palette={palette}
          pressed={soundEnabled} onClick={props.onToggleSound} />
        <Divider />
        {props.is2D ? (
          <>
            {props.has2DAnalysis && (
              <>
                <ToolButton
                  id={TANGENT_MENU_TRIGGER_ID}
                  className="wide-tool"
                  label="Tangente"
                  icon={TrendingUp}
                  hint="Tangente, Wandern & Geschwindigkeit öffnen"
                  shortcut="T"
                  palette={palette}
                  pressed={props.showTangent}
                  expanded={props.tangentMenuOpen}
                  onClick={props.onToggleTangentMenu}
                />
                <ToolButton
                  className="wide-tool"
                  label="Integral"
                  icon={Sigma}
                  hint="Fläche unter der Kurve ∫ f(x) dx hervorheben"
                  shortcut="I"
                  palette={palette}
                  pressed={props.showIntegral}
                  onClick={props.onToggleIntegral}
                />
              </>
            )}
            <ToolButton label="Neustart" icon={RotateCcw} palette={palette} onClick={props.onReset2DGrowth} className="wide-tool" />
            <ToolButton label="Zentrieren" icon={Compass} shortcut="R" palette={palette} onClick={props.onResetCamera} className="wide-tool" />
          </>
        ) : (
          <>
            <ToolButton label="Drehen" icon={Orbit} shortcut="O" palette={palette} pressed={props.autoOrbit} onClick={props.onToggleAutoOrbit} className="wide-tool" />
            <ToolButton label="Kamera" id={CAMERA_MENU_TRIGGER_ID} icon={Compass} palette={palette} expanded={props.cameraMenuOpen} onClick={props.onToggleCameraMenu} className="extra-tool" />
          </>
        )}
        <ToolButton label="Farbe" icon={Palette} id={LOOK_MENU_TRIGGER_ID} palette={palette} expanded={props.lookMenuOpen} onClick={props.onToggleLookMenu} className="wide-tool" />
        {!props.is2D && <ToolButton label="Drahtgitter" icon={Box} shortcut="W" palette={palette} pressed={props.wireframe} onClick={props.onToggleWireframe} className="wide-tool" />}
        {!props.is2D && <ToolButton label="Achsen" icon={Axis3d} hint="3D-Achsenkreuz (X, Y, Z)" shortcut="A" palette={palette} pressed={props.axesVisible} onClick={props.onToggleAxes} className="extra-tool" />}
        {!props.is2D && <ToolButton label="Schnitt" icon={Scissors} id={CLIP_MENU_TRIGGER_ID} palette={palette} pressed={props.clipEnabled} expanded={props.clipMenuOpen} onClick={props.onToggleClipMenu} className="extra-tool" />}
        <ToolButton label="Hinweise" icon={Tag} shortcut="C" palette={palette} pressed={props.calloutsVisible} onClick={props.onToggleCallouts} className="wide-tool" />
        {props.onToggleLive && <ToolButton label="Rechnung" icon={Sigma} hint="Live-Rechnung: Formel mit laufenden Werten" palette={palette} pressed={props.liveOn} onClick={props.onToggleLive} className="wide-tool" />}
        {props.hasChart && <ToolButton label="Diagramm" icon={ChartSpline} palette={palette} pressed={props.showChart} onClick={props.onToggleChart} className="chart-tool" />}
        <Divider />
        <ToolButton label="Ansicht" icon={SlidersVertical} id={VIEW_MENU_TRIGGER_ID} palette={palette} expanded={props.viewMenuOpen}
          hint="Ansicht, Effekte, Messen und Vorführung" onClick={props.onToggleViewMenu} />
        <ToolButton label="Vorführen" icon={MonitorPlay} id={SHOW_MENU_TRIGGER_ID} palette={palette} expanded={props.showMenuOpen} onClick={props.onToggleShowMenu} className="extra-tool" />
        {document.fullscreenEnabled && (
          <ToolButton label="Vollbild" icon={fullscreen ? Minimize : Maximize} shortcut="F" palette={palette} pressed={fullscreen}
            onClick={props.onToggleFullscreen} className="extra-tool" />
        )}
      </div>
    </nav>
  );
};

