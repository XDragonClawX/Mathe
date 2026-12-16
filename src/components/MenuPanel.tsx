import React, { useCallback, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { PaletteConfig } from '../patterns/types';

interface SwitchRowProps {
  label: string;
  shortcut?: string;
  checked: boolean;
  palette: PaletteConfig;
  onToggle: () => void;
  className?: string;
}

export const SwitchRow: React.FC<SwitchRowProps> = ({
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
    {shortcut && <ShortcutHint>{shortcut}</ShortcutHint>}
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

export const ShortcutHint: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => (
  <kbd
    className="hidden sm:inline font-mono-math text-[10px] text-neutral-500"
    aria-hidden="true"
  >
    {children}
  </kbd>
);

export const GroupTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h3 className="px-2 mb-1 text-[11px] font-medium text-neutral-500">
    {children}
  </h3>
);

export const menuRowClass =
  'w-full min-h-11 sm:min-h-8 flex items-center gap-2 px-2 rounded-lg text-xs text-neutral-200 hover:bg-white/[0.06] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40';

interface MenuPanelProps {
  id: string;
  title: string;
  /** Button that opened the menu and gets the focus back */
  triggerId: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Shell of the top-right menus: popover on desktop, bottom sheet on phones. */
export const MenuPanel: React.FC<MenuPanelProps> = ({
  id,
  title,
  triggerId,
  onClose,
  children,
}) => {
  const panelRef = useRef<HTMLElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  // Return focus to the trigger if it was inside the menu
  const close = useCallback(() => {
    if (panelRef.current?.contains(document.activeElement)) {
      document.getElementById(triggerId)?.focus();
    }
    onClose();
  }, [onClose, triggerId]);

  useEffect(() => {
    closeButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // Escape inside a number field only cancels that edit
      const typing = (e.target as HTMLElement).matches(
        'input[type="text"]:not([readonly])'
      );
      if (e.key === 'Escape' && !typing) close();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target)) return;
      if (document.getElementById(triggerId)?.contains(target)) return;
      onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [onClose, triggerId]);

  return (
    <>
      <div className="fixed inset-0 z-30 bg-black/50 sm:hidden" aria-hidden="true" />
      <aside
        ref={panelRef}
        id={id}
        aria-label={title}
        className="fixed z-40 overflow-y-auto bg-[#0b0e15]/97 border border-white/12 p-3 inset-x-0 bottom-0 max-h-[75dvh] rounded-t-2xl sm:inset-x-auto sm:bottom-auto sm:right-5 sm:top-16 sm:w-[300px] sm:max-h-[calc(100dvh-84px)] sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/[0.08]">
          <h2 className="px-2 font-display text-sm font-medium text-white">
            {title}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={close}
            aria-label={`${title} schließen`}
            className="inline-flex items-center justify-center w-11 h-11 -my-2 sm:w-7 sm:h-7 sm:my-0 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        {children}
      </aside>
    </>
  );
};
