import { useEffect, type RefObject } from 'react';

/**
 * Solange das Modell mit der Maus oder dem Finger gedreht wird, treten Titel
 * und Bedienleiste zurück. Gesetzt wird nur ein Attribut am <html>, kein React-State.
 */
export function useStageFocus(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    let down = false;
    let moved = 0;
    let release: number | undefined;
    const onDown = () => { down = true; moved = 0; window.clearTimeout(release); };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      moved += Math.abs(e.movementX) + Math.abs(e.movementY);
      if (moved > 24) root.dataset.orbiting = 'true';
    };
    const onUp = () => {
      down = false;
      window.clearTimeout(release);
      release = window.setTimeout(() => { delete root.dataset.orbiting; }, 700);
    };
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.clearTimeout(release);
      delete root.dataset.orbiting;
    };
  }, [ref]);
}
