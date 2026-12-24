import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import { ChevronDown, ChevronUp, Crosshair, Pin, RotateCcw } from 'lucide-react';
import { analysisHints } from '../patterns/callouts/analysisHints';
import { PATTERN_CALLOUTS } from '../patterns/callouts';
import { resolveCalloutText } from '../patterns/callouts/types';
import type { PaletteConfig, PatternId } from '../patterns/types';
import { MathFormula } from './MathFormula';

export interface ProjectedAnchor {
  x: number;
  y: number;
  z?: number;
  wx?: number;
  wy?: number;
  wz?: number;
  visible: boolean;
}

export interface TechCalloutsHandle {
  updateAnchors: (points: ProjectedAnchor[]) => void;
}

interface TechCalloutsProps {
  tangent?: boolean;
  integral?: boolean;
  anchorValues: Record<string, number>;
  onAnchorsChange: (anchors: Array<[number, number, number]>) => void;
  values: Record<string, number>;
  palette: PaletteConfig;
  visible: boolean;
  /** Whether the left column (values or model list) is open */
  sidebarOpen?: boolean;
  /** Current bottom bar height in px, for the lower safe-zone bound */
  dockHeight?: number;
  /** Safe-zone awareness for bottom-right live chart (Fibonacci / Pi) */
  hasRightChart?: boolean;
  /** Active model formula displayed when a box is expanded */
  formula?: string;
  /** Short model note displayed when a box is expanded */
  modelNote?: string;
  /** Model identifier to reset transient UI state on model change */
  patternId: PatternId;
  /** Smoothly flies the 3D camera onto the chosen callout anchor */
  onFocusAnchor?: (anchor: [number, number, number]) => void;
}

interface BoxState {
  x: number;
  y: number;
  settledX: number;
  settledY: number;
  isMoving: boolean;
  lastBw: number;
  lastBh: number;
  initialized: boolean;
}

interface DragState {
  idx: number;
  id: string;
  pointerId: number;
  startX: number;
  startY: number;
  originBoxX: number;
  originBoxY: number;
  moved: boolean;
}

const BASE_BOX_W = 214;
const EXPANDED_BOX_W = 272;
const GAP = 14;
const DEADZONE_PX = 10;
const SETTLE_PX = 2.4;

const fmtCoord = (n: number | undefined): string => {
  if (n === undefined || !Number.isFinite(n)) return '0,00';
  return n.toFixed(2).replace('.', ',');
};

export const TechCallouts = forwardRef<TechCalloutsHandle, TechCalloutsProps>(
  (
    {
      tangent = false, integral = false, anchorValues,
      onAnchorsChange,
      values,
      palette,
      visible,
      sidebarOpen = false,
      dockHeight = 46,
      hasRightChart = false,
      formula,
      modelNote,
      patternId,
      onFocusAnchor,
    },
    ref
  ) => {
    const analysis = tangent || integral;
    const specs = React.useMemo(() => analysis
      ? analysisHints(tangent, integral, formula) : PATTERN_CALLOUTS[patternId], [analysis, tangent, integral, patternId, formula]);
    useEffect(() => {
      if (visible) onAnchorsChange(specs.map(spec => spec.anchor(anchorValues)));
    }, [visible, specs, anchorValues, onAnchorsChange]);
    useEffect(() => {
      if (visible) return () => onAnchorsChange([]);
    }, [visible, onAnchorsChange]);

    const svgRef = useRef<SVGSVGElement | null>(null);
    const lineRefs = useRef<Array<SVGPolylineElement | null>>([]);
    const edgeDotRefs = useRef<Array<SVGCircleElement | null>>([]);
    const ringRefs = useRef<Array<SVGCircleElement | null>>([]);
    const focusRingRefs = useRef<Array<SVGCircleElement | null>>([]);
    const dotRefs = useRef<Array<SVGCircleElement | null>>([]);
    const boxRefs = useRef<Array<HTMLDivElement | null>>([]);
    const coordRefs = useRef<Array<HTMLSpanElement | null>>([]);

    const [hoveredId, setHoveredId] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});

    // Imperative state updated at 60fps with zero React re-renders
    const posRef = useRef<BoxState[]>([]);
    const manualPosRef = useRef<Record<string, { x: number; y: number }>>({});
    const dragRef = useRef<DragState | null>(null);
    const activeFocusRef = useRef<{ hovered: string | null; expanded: string | null }>({
      hovered: null,
      expanded: null,
    });
    const layoutRef = useRef({
      sidebarOpen,
      dockHeight,
      hasRightChart,
    });

    activeFocusRef.current.hovered = hoveredId;
    activeFocusRef.current.expanded = expandedId;
    layoutRef.current = { sidebarOpen, dockHeight, hasRightChart };

    // Reset transient box positions & expansion cleanly when switching models
    useEffect(() => {
      posRef.current = [];
      manualPosRef.current = {};
      dragRef.current = null;
      setExpandedId(null);
      setHoveredId(null);
      setPinnedIds({});
    }, [patternId, specs]);

    // Clear cached positions when callouts are hidden so re-showing snaps cleanly
    useEffect(() => {
      if (!visible) {
        posRef.current = [];
      }
    }, [visible]);

    const handleResetPin = (id: string, e: React.MouseEvent | React.KeyboardEvent) => {
      e.stopPropagation();
      delete manualPosRef.current[id];
      setPinnedIds((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    };

    const handlePointerDown = (
      idx: number,
      id: string,
      e: React.PointerEvent<HTMLDivElement>
    ) => {
      // Ignore clicks on inner interactive buttons
      if ((e.target as HTMLElement).closest('button[data-callout-action]')) {
        return;
      }
      if (e.button !== 0) return;
      const boxState = posRef.current[idx];
      if (!boxState) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragRef.current = {
        idx,
        id,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originBoxX: boxState.settledX,
        originBoxY: boxState.settledY,
        moved: false,
      };
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      if (!drag.moved && Math.hypot(dx, dy) > 5) {
        drag.moved = true;
      }
      if (drag.moved) {
        const w = svgRef.current?.clientWidth || window.innerWidth;
        const h = svgRef.current?.clientHeight || window.innerHeight;
        const boxEl = boxRefs.current[drag.idx];
        const bw = boxEl?.offsetWidth || BASE_BOX_W;
        const bh = boxEl?.offsetHeight || 78;
        const { sidebarOpen: sb, dockHeight: dh } = layoutRef.current;
        const minX = sb ? 330 : 16;
        const maxX = Math.max(minX, w - bw - 16);
        const minY = 86;
        const maxY = Math.max(minY, h - bh - (dh + 30));

        const nx = Math.round(Math.max(minX, Math.min(maxX, drag.originBoxX + dx)));
        const ny = Math.round(Math.max(minY, Math.min(maxY, drag.originBoxY + dy)));

        manualPosRef.current[drag.id] = { x: nx, y: ny };
        posRef.current[drag.idx] = {
          x: nx,
          y: ny,
          settledX: nx,
          settledY: ny,
          isMoving: false,
          lastBw: bw,
          lastBh: bh,
          initialized: true,
        };
      }
    };

    const handlePointerUp = (
      id: string,
      e: React.PointerEvent<HTMLDivElement>
    ) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if already released
      }
      const wasDragged = drag.moved;
      dragRef.current = null;
      if (wasDragged) {
        setPinnedIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
      } else if (!(e.target as HTMLElement).closest('button[data-callout-action]')) {
        setExpandedId((prev) => (prev === id ? null : id));
      }
    };

    useImperativeHandle(ref, () => ({
      updateAnchors(points: ProjectedAnchor[]) {
        const svg = svgRef.current;
        if (!svg) return;
        const w = svg.clientWidth || window.innerWidth;
        const h = svg.clientHeight || window.innerHeight;
        if (w < 60 || h < 60) return;

        const { sidebarOpen: sb, dockHeight: dh, hasRightChart: rc } =
          layoutRef.current;
        const { hovered, expanded } = activeFocusRef.current;
        const hasFocus = hovered !== null || expanded !== null;

        // Safe floating zone bounds keeping clear of header, left drawer, dock & right chart
        const minX = sb ? 330 : 22;
        const maxX = w - 22;
        const minY = 86;
        const maxY = h - (dh + 36);
        const safeCenterX = (minX + maxX) * 0.5;
        const safeCenterY = (minY + maxY) * 0.5;

        // Reserve bottom-right live chart zone on Fibonacci / Pi
        const chartLeft = w - 318;
        const chartTop = h - (dh + 28 + 200);

        // Step 1: Compute target coordinates for every box
        const targets: Array<{
          tx: number;
          ty: number;
          bw: number;
          bh: number;
          ax: number;
          ay: number;
          ndcZ: number;
          visible: boolean;
        }> = specs.map((spec, idx) => {
          const pt = points[idx];
          const box = boxRefs.current[idx];
          const bw =
            box && box.offsetWidth > 0
              ? box.offsetWidth
              : expanded === spec.id
              ? EXPANDED_BOX_W
              : BASE_BOX_W;
          const bh =
            box && box.offsetHeight > 0
              ? box.offsetHeight
              : expanded === spec.id
              ? 198
              : 78;

          const visiblePt = Boolean(pt && pt.visible);
          const ax = pt ? Math.max(minX + 12, Math.min(maxX - 12, pt.x)) : safeCenterX;
          const ay = pt ? Math.max(minY + 12, Math.min(maxY - 12, pt.y)) : safeCenterY;
          const ndcZ = pt?.z ?? 0;

          // Update live world coordinates text inside expanded card without React re-render
          const coordEl = coordRefs.current[idx];
          if (coordEl && pt) {
            coordEl.textContent = `${fmtCoord(pt.wx)} · ${fmtCoord(pt.wy)} · ${fmtCoord(pt.wz)}`;
          }

          const manual = manualPosRef.current[spec.id];
          if (manual) {
            return {
              tx: Math.max(minX, Math.min(maxX - bw, manual.x)),
              ty: Math.max(minY, Math.min(maxY - bh, manual.y)),
              bw,
              bh,
              ax,
              ay,
              ndcZ,
              visible: visiblePt,
            };
          }

          // Blend live anchor tracking with gentle radial outward offset so boxes orbit smoothly
          // around the 3D form while keeping the sculpture unobstructed.
          const isLeft = spec.side === 'left';
          const bandY = (spec.slotY / 100) * h;

          // Direction from visual safe-zone center to projected anchor
          const vx = ax - safeCenterX;
          const vy = ay - safeCenterY;
          const vLen = Math.hypot(vx, vy) || 1;
          const dirX = vx / vLen;
          const dirY = vy / vLen;

          // Dynamic horizontal placement glides smoothly with anchor X while respecting preferred side
          const sideAnchorX = isLeft
            ? Math.min(ax - bw - 54, Math.max(minX, safeCenterX - 310 - bw * 0.5))
            : Math.max(ax + 54, Math.min(maxX - bw, safeCenterX + 310 - bw * 0.5));

          const radialBiasX = ax + dirX * 130 - bw * 0.5;
          let tx = sideAnchorX * 0.68 + radialBiasX * 0.32;

          // Dynamic vertical placement follows 3D landmark elevation smoothly
          let ty = ay * 0.58 + bandY * 0.42 + dirY * 18 - bh * 0.5;

          // Clamp gently into safe zone
          tx = Math.max(minX, Math.min(maxX - bw, tx));
          ty = Math.max(minY, Math.min(maxY - bh, ty));

          // Avoid colliding with the bottom-right live chart (Fibonacci / Pi)
          if (rc && tx + bw > chartLeft && ty + bh > chartTop) {
            const liftY = chartTop - bh - 14;
            if (liftY >= minY) {
              ty = liftY;
            } else {
              tx = Math.max(minX, chartLeft - bw - 14);
            }
          }

          return { tx, ty, bw, bh, ax, ay, ndcZ, visible: visiblePt };
        });

        // Step 2: Iterative vertical/horizontal collision avoidance between boxes
        for (let pass = 0; pass < 3; pass++) {
          for (let i = 0; i < targets.length; i++) {
            for (let j = i + 1; j < targets.length; j++) {
              const a = targets[i];
              const b = targets[j];
              const aPinned = Boolean(manualPosRef.current[specs[i].id]);
              const bPinned = Boolean(manualPosRef.current[specs[j].id]);
              if (aPinned && bPinned) continue;

              const overlapX = Math.min(a.tx + a.bw + GAP, b.tx + b.bw + GAP) - Math.max(a.tx, b.tx);
              const overlapY = Math.min(a.ty + a.bh + GAP, b.ty + b.bh + GAP) - Math.max(a.ty, b.ty);
              if (overlapX > 0 && overlapY > 0) {
                const aCenterY = a.ty + a.bh * 0.5;
                const bCenterY = b.ty + b.bh * 0.5;
                const pushSign = aCenterY <= bCenterY ? -1 : 1;
                const shift = overlapY + 2;

                if (aPinned) {
                  b.ty = Math.max(minY, Math.min(maxY - b.bh, b.ty - pushSign * shift));
                } else if (bPinned) {
                  a.ty = Math.max(minY, Math.min(maxY - a.bh, a.ty + pushSign * shift));
                } else {
                  a.ty = Math.max(minY, Math.min(maxY - a.bh, a.ty + pushSign * shift * 0.5));
                  b.ty = Math.max(minY, Math.min(maxY - b.bh, b.ty - pushSign * shift * 0.5));
                }
              }
            }
          }
        }

        // Step 3: Deadzone-filtered smooth glide + strict integer pixel snapping for razor-sharp text
        specs.forEach((spec, idx) => {
          const t = targets[idx];
          const box = boxRefs.current[idx];
          const line = lineRefs.current[idx];
          const edgeDot = edgeDotRefs.current[idx];
          const ring = ringRefs.current[idx];
          const focusRing = focusRingRefs.current[idx];
          const dot = dotRefs.current[idx];
          if (!box) return;
          // Ungültige Messwerte (z. B. beim schnellen Modellwechsel) nicht
          // übernehmen: NaN bliebe sonst dauerhaft in der Position stecken
          if (
            !t ||
            ![t.tx, t.ty, t.ax, t.ay, t.bw, t.bh].every(Number.isFinite)
          ) {
            box.style.opacity = '0';
            for (const el of [line, edgeDot, ring, focusRing, dot]) {
              if (el) el.style.opacity = '0';
            }
            return;
          }
          const stored = posRef.current[idx];
          if (stored && !(Number.isFinite(stored.x) && Number.isFinite(stored.y))) {
            delete posRef.current[idx];
          }

          const current = posRef.current[idx];
          const isManual = Boolean(manualPosRef.current[spec.id]);
          const isDraggingThis = dragRef.current?.idx === idx && dragRef.current.moved;
          const sizeChanged = current
            ? t.bw !== current.lastBw || t.bh !== current.lastBh
            : false;

          let renderX: number;
          let renderY: number;

          if (!current || !current.initialized || isDraggingThis || isManual) {
            const ix = Math.round(t.tx);
            const iy = Math.round(t.ty);
            renderX = ix;
            renderY = iy;
            posRef.current[idx] = {
              x: ix,
              y: iy,
              settledX: ix,
              settledY: iy,
              isMoving: false,
              lastBw: t.bw,
              lastBh: t.bh,
              initialized: true,
            };
          } else if (!current.isMoving) {
            const drift = Math.hypot(
              t.tx - current.settledX,
              t.ty - current.settledY
            );
            if (drift <= DEADZONE_PX && !sizeChanged) {
              // Locked cleanly on integer pixel inside deadzone
              renderX = current.settledX;
              renderY = current.settledY;
            } else {
              const nx = current.x + (t.tx - current.x) * 0.18;
              const ny = current.y + (t.ty - current.y) * 0.18;
              if (Math.hypot(t.tx - nx, t.ty - ny) <= SETTLE_PX) {
                const ix = Math.round(t.tx);
                const iy = Math.round(t.ty);
                renderX = ix;
                renderY = iy;
                posRef.current[idx] = {
                  x: ix,
                  y: iy,
                  settledX: ix,
                  settledY: iy,
                  isMoving: false,
                  lastBw: t.bw,
                  lastBh: t.bh,
                  initialized: true,
                };
              } else {
                const ix = Math.round(nx);
                const iy = Math.round(ny);
                renderX = ix;
                renderY = iy;
                posRef.current[idx] = {
                  x: nx,
                  y: ny,
                  settledX: ix,
                  settledY: iy,
                  isMoving: true,
                  lastBw: t.bw,
                  lastBh: t.bh,
                  initialized: true,
                };
              }
            }
          } else {
            const nx = current.x + (t.tx - current.x) * 0.18;
            const ny = current.y + (t.ty - current.y) * 0.18;
            if (Math.hypot(t.tx - nx, t.ty - ny) <= SETTLE_PX) {
              const ix = Math.round(t.tx);
              const iy = Math.round(t.ty);
              renderX = ix;
              renderY = iy;
              posRef.current[idx] = {
                x: ix,
                y: iy,
                settledX: ix,
                settledY: iy,
                isMoving: false,
                lastBw: t.bw,
                lastBh: t.bh,
                initialized: true,
              };
            } else {
              const ix = Math.round(nx);
              const iy = Math.round(ny);
              renderX = ix;
              renderY = iy;
              posRef.current[idx] = {
                x: nx,
                y: ny,
                settledX: ix,
                settledY: iy,
                isMoving: true,
                lastBw: t.bw,
                lastBh: t.bh,
                initialized: true,
              };
            }
          }

          const isHighlighted = hovered === spec.id || expanded === spec.id;
          // Spatial depth cue is expressed strictly on the SVG leader/reticle, never by fading or scaling card text
          const depthT = Math.max(0, Math.min(1, (1 - t.ndcZ) * 0.5));

          box.style.transform = `translate3d(${renderX}px, ${renderY}px, 0)`;
          box.style.opacity = t.visible ? '1' : '0';
          box.style.pointerEvents = t.visible ? 'auto' : 'none';

          if (!line || !ring || !dot || !edgeDot || !focusRing) return;

          if (!t.visible) {
            line.style.opacity = '0';
            edgeDot.style.opacity = '0';
            ring.style.opacity = '0';
            focusRing.style.opacity = '0';
            dot.style.opacity = '0';
            return;
          }

          // Connect leader line smoothly from the exact snapped box edge to the 60fps 3D anchor
          const boxCenterX = renderX + t.bw * 0.5;
          const anchorIsRight = t.ax >= boxCenterX;
          const edgeX = anchorIsRight ? renderX + t.bw : renderX;
          const edgeY = renderY + Math.min(38, t.bh * 0.5);

          const dx = t.ax - edgeX;
          const elbowOffset = Math.max(18, Math.min(48, Math.abs(dx) * 0.34));
          const elbowX = anchorIsRight
            ? Math.min(t.ax - 8, edgeX + elbowOffset)
            : Math.max(t.ax + 8, edgeX - elbowOffset);

          line.setAttribute(
            'points',
            `${t.ax.toFixed(1)},${t.ay.toFixed(1)} ${elbowX.toFixed(1)},${edgeY.toFixed(1)} ${edgeX.toFixed(1)},${edgeY.toFixed(1)}`
          );
          line.setAttribute('stroke-width', isHighlighted ? '1.35' : '0.9');
          line.style.opacity = isHighlighted ? '0.95' : hasFocus ? '0.2' : (0.34 + depthT * 0.3).toFixed(3);

          edgeDot.setAttribute('cx', edgeX.toFixed(1));
          edgeDot.setAttribute('cy', edgeY.toFixed(1));
          edgeDot.style.opacity = isHighlighted ? '1' : hasFocus ? '0.25' : '0.72';

          ring.setAttribute('cx', t.ax.toFixed(1));
          ring.setAttribute('cy', t.ay.toFixed(1));
          ring.setAttribute('r', isHighlighted ? '7.5' : '5.2');
          ring.style.opacity = isHighlighted ? '1' : hasFocus ? '0.28' : (0.62 + depthT * 0.3).toFixed(3);

          focusRing.setAttribute('cx', t.ax.toFixed(1));
          focusRing.setAttribute('cy', t.ay.toFixed(1));
          focusRing.style.opacity = isHighlighted ? '0.45' : '0';

          dot.setAttribute('cx', t.ax.toFixed(1));
          dot.setAttribute('cy', t.ay.toFixed(1));
          dot.style.opacity = isHighlighted ? '1' : hasFocus ? '0.35' : '1';
        });
      },
    }));

    if (!visible) return null;

    return (
      <>
      {analysis && (
        <aside aria-label="Rechenhinweise" className="analysis-mobile md:hidden">
          {specs.map(spec => (
            <details key={spec.id} name="analysis-help">
              <summary>{spec.label} · {spec.value(values)}</summary>
              <p>{spec.detail(values)}</p>
              <strong>{resolveCalloutText(spec.subFormula,values)}</strong>
              <p>{resolveCalloutText(spec.note,values)}</p>
            </details>
          ))}
        </aside>
      )}
      <div
        className="pointer-events-none fixed inset-0 z-10 hidden md:block overflow-hidden"
        aria-label="Dynamische Callout-Boxen"
        data-capture
      >
        {/* Hairline SVG Leader Lines & Anchor Reticles */}
        <svg
          ref={svgRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          fill="none"
          aria-hidden="true"
        >
          {specs.map((spec, idx) => (
            <g key={spec.id}>
              <polyline
                ref={(el) => {
                  lineRefs.current[idx] = el;
                }}
                stroke={palette.accentHex}
                strokeWidth={0.9}
                strokeLinejoin="round"
                opacity={0}
              />
              <circle
                ref={(el) => {
                  edgeDotRefs.current[idx] = el;
                }}
                r={2}
                fill={palette.accentHex}
                opacity={0}
              />
              <circle
                ref={(el) => {
                  focusRingRefs.current[idx] = el;
                }}
                r={12.5}
                stroke={palette.accentHex}
                strokeWidth={0.8}
                strokeDasharray="3 3"
                opacity={0}
              />
              <circle
                ref={(el) => {
                  ringRefs.current[idx] = el;
                }}
                r={5.2}
                stroke={palette.accentHex}
                strokeWidth={0.95}
                fill="#07090e"
                fillOpacity={0.7}
                opacity={0}
              />
              <circle
                ref={(el) => {
                  dotRefs.current[idx] = el;
                }}
                r={1.7}
                fill={palette.core}
                opacity={0}
              />
            </g>
          ))}
        </svg>

        {/* Dynamic 3D-Tracked Interactive Callout Boxes */}
        {specs.map((spec, idx) => {
          const isExpanded = expandedId === spec.id;
          const isHovered = hoveredId === spec.id;
          const isPinned = Boolean(pinnedIds[spec.id]);
          const active = isExpanded || isHovered;

          return (
            <div
              key={spec.id}
              ref={(el) => {
                boxRefs.current[idx] = el;
              }}
              role="region"
              aria-label={`Callout ${spec.label}`}
              title={`${spec.label} · Klick für Details · Ziehen zum Fixieren · C zum Ein-/Ausblenden`}
              onPointerEnter={() => setHoveredId(spec.id)}
              onPointerLeave={() =>
                setHoveredId((prev) => (prev === spec.id ? null : prev))
              }
              onPointerDown={(e) => handlePointerDown(idx, spec.id, e)}
              onPointerMove={handlePointerMove}
              onPointerUp={(e) => handlePointerUp(spec.id, e)}
              onDoubleClick={(e) => handleResetPin(spec.id, e)}
              className={`pointer-events-auto absolute top-0 left-0 text-left origin-top-left cursor-grab active:cursor-grabbing select-none rounded-[3px] border px-3.5 py-2.5 antialiased transition-[width,border-color,box-shadow] duration-200 ease-out ${
                isExpanded
                  ? 'w-[272px] phi-callout-glass-active z-20'
                  : active
                  ? 'w-[214px] phi-callout-glass-active z-10'
                  : 'w-[214px] phi-callout-glass'
              }`}
              style={{
                ['--panel-glow' as string]: palette.accentHex,
                transform: 'translate3d(-9999px, -9999px, 0)',
                opacity: 0,
              }}
            >
              {/* Crisp optical corner L-brackets */}
              <span
                className="pointer-events-none absolute -top-px -left-px w-2 h-2 border-t border-l transition-opacity duration-150"
                style={{
                  borderColor: palette.accentHex,
                  opacity: active ? 1 : 0.85,
                }}
              />
              <span
                className="pointer-events-none absolute -top-px -right-px w-2 h-2 border-t border-r transition-opacity duration-150"
                style={{
                  borderColor: palette.accentHex,
                  opacity: active ? 1 : 0.85,
                }}
              />
              <span
                className="pointer-events-none absolute -bottom-px -left-px w-2 h-2 border-b border-l transition-opacity duration-150"
                style={{
                  borderColor: palette.accentHex,
                  opacity: active ? 1 : 0.85,
                }}
              />
              <span
                className="pointer-events-none absolute -bottom-px -right-px w-2 h-2 border-b border-r transition-opacity duration-150"
                style={{
                  borderColor: palette.accentHex,
                  opacity: active ? 1 : 0.85,
                }}
              />

              {/* Header row: Label + Pin / Number / Expand toggle */}
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-medium tracking-wide text-neutral-200 truncate">
                  {spec.label}
                </span>
                <div className="flex items-center gap-1 shrink-0">
                  {isPinned && (
                    <button
                      type="button"
                      data-callout-action="unpin"
                      onClick={(e) => handleResetPin(spec.id, e)}
                      title="Automatische Verfolgung wiederherstellen"
                      aria-label={`Position von ${spec.label} lösen`}
                      className="inline-flex items-center justify-center p-0.5 rounded text-neutral-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <Pin
                        className="w-3 h-3"
                        style={{ color: palette.accentHex }}
                        aria-hidden="true"
                      />
                    </button>
                  )}
                  {!analysis && <button
                    type="button"
                    data-callout-action="focus"
                    onClick={(e) => {
                      e.stopPropagation();
                      onFocusAnchor?.(spec.anchor(values));
                    }}
                    title="Kamera auf diesen Punkt fokussieren"
                    aria-label={`${spec.label} in 3D fokussieren`}
                    className="p-0.5 rounded text-neutral-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>}
                  <span
                    className="font-mono-math text-[12px] font-medium"
                    style={{ color: palette.accentHex }}
                  >
                    0{idx + 1}
                  </span>
                  <button
                    type="button"
                    data-callout-action="toggle"
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedId((prev) => (prev === spec.id ? null : spec.id));
                    }}
                    aria-expanded={isExpanded}
                    aria-label={
                      isExpanded
                        ? `${spec.label} einklappen`
                        : `${spec.label} erweitern`
                    }
                    className="p-0.5 -mr-1 rounded text-neutral-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Live Value */}
              <div className="font-mono-math mt-1 text-[14px] leading-snug font-semibold text-white break-words">
                {spec.value(values)}
              </div>

              {/* Concise Live Subline */}
              <div className="mt-0.5 text-[12px] leading-snug text-neutral-300 truncate">
                {spec.detail(values)}
              </div>

              {/* Expandable Dynamic Detail Drawer */}
              {isExpanded && (
                <div className="mt-2.5 pt-2.5 border-t border-white/15 space-y-2">
                  {(spec.subFormula || formula) && (
                    <div
                      className="text-[14px] leading-snug break-words"
                      style={{ color: palette.accentHex }}
                    >
                      <MathFormula formula={resolveCalloutText(spec.subFormula, values) ?? formula ?? ""} model={patternId}/>
                    </div>
                  )}
                  {(spec.note || modelNote) && (
                    <p className="text-[12px] leading-relaxed text-neutral-200">
                      {resolveCalloutText(spec.note, values) ?? modelNote}
                    </p>
                  )}
                  <div hidden={analysis} className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/10 text-[12px] font-mono-math text-neutral-400">
                    <span>XYZ</span>
                    <span
                      ref={(el) => {
                        coordRefs.current[idx] = el;
                      }}
                      className="text-neutral-100 tabular-nums"
                    >
                      0,00 · 0,00 · 0,00
                    </span>
                  </div>
                  {isPinned && (
                    <button
                      type="button"
                      data-callout-action="reset-pos"
                      onClick={(e) => handleResetPin(spec.id, e)}
                      className="mt-1 inline-flex items-center gap-1.5 text-[12px] text-neutral-300 hover:text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      <span>Wieder automatisch verfolgen</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
      </>
    );
  }
);

TechCallouts.displayName = 'TechCallouts';
