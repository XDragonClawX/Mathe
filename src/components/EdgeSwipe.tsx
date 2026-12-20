import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
  onPrevious: () => void;
  onNext: () => void;
}

type Side = 'left' | 'right';
interface Drag { side: Side; id: number; x: number; y: number; t: number }

/** Mindestweg nach innen, ab dem gewechselt wird (px). */
const DISTANCE = 56;

/**
 * Wischzonen am linken und rechten Rand (nur Handy). Sie liegen über der 3D-Bühne
 * und fangen jede Berührung ab, die am Rand beginnt. Drehen und Zoomen in der
 * Mitte bleiben so unberührt, und ein Wisch am Rand dreht das Modell nicht.
 * Wechsel wie beim Umblättern: vom rechten Rand nach links → nächstes Modell,
 * vom linken Rand nach rechts → vorheriges. Die Pfeile neben dem Titel bleiben
 * die zugängliche Alternative.
 */
export function EdgeSwipe({ onPrevious, onNext }: Props) {
  const drag = useRef<Drag | null>(null);
  const [pull, setPull] = useState<{ side: Side; progress: number } | null>(null);

  const start = (side: Side) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if (drag.current) return; // zweiter Finger: ignorieren
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* Zeiger schon beendet */ }
    drag.current = { side, id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
    setPull({ side, progress: 0 });
  };

  const inward = (d: Drag, e: ReactPointerEvent) => (d.side === 'left' ? e.clientX - d.x : d.x - e.clientX);

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = inward(d, e);
    const dy = Math.abs(e.clientY - d.y);
    // Senkrechte Bewegung zählt nicht als Wechsel
    setPull({ side: d.side, progress: dx > dy ? Math.min(1, Math.max(0, dx / DISTANCE)) : 0 });
  };

  const end = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    setPull(null);
    if (e.type === 'pointercancel') return;
    const dx = inward(d, e);
    const dy = Math.abs(e.clientY - d.y);
    const quick = performance.now() - d.t < 900;
    if (dx >= DISTANCE && dx > dy * 1.5 && quick) {
      navigator.vibrate?.(8);
      if (d.side === 'left') onPrevious();
      else onNext();
    }
  };

  const zone = (side: Side) => (
    <div
      className={`edge-swipe edge-swipe-${side}`}
      aria-hidden="true"
      onPointerDown={start(side)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onContextMenu={e => e.preventDefault()}
    >
      <span
        className="edge-swipe-cue"
        data-active={pull?.side === side || undefined}
        style={pull?.side === side ? { ['--pull' as string]: pull.progress } : undefined}
      >
        {side === 'left' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
      </span>
    </div>
  );

  return <>{zone('left')}{zone('right')}</>;
}
