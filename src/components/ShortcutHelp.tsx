import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const SHORTCUTS: Array<[string, string]> = [
  ['Strg+K / /', 'Schnellsuche & Befehle'],
  ['Leertaste', 'Animation pausieren oder starten'],
  ['Strg+Z', 'Letzte Wertänderung rückgängig'],
  ['Strg+Y', 'Wertänderung wiederholen'],
  ['E', 'Lerneinstieg (Anwendung & Relevanz)'],
  ['L', 'Modellauswahl & Themen-Touren'],
  ['H', 'Werte ein- oder ausblenden'],
  ['R', 'Kamera zentrieren'],
  ['1 – 4', 'Kamera: Draufsicht, Frontal, Seite, Nah'],
  ['O', 'Modell drehen'],
  ['W', 'Drahtgitter'],
  ['A', 'Achsenkreuz (X, Y, Z)'],
  ['T', 'Tangente & Ableitung f′(x) (2D)'],
  ['I', 'Fläche / Integral ∫ (2D)'],
  ['S', 'Schnitt-Ebene umschalten'],
  ['D', '3D-Messwerkzeug umschalten'],
  ['P', 'Partikel'],
  ['C', 'Hinweise am Modell'],
  ['B', 'Glow'],
  ['G', 'φ-Spirale (Fibonacci und Nautilus)'],
  ['M', 'Klang'],
  ['F', 'Vollbild'],
  ['V', 'Vorführung starten oder beenden'],
  ['← →', 'Modell wechseln (in der Vorführung)'],
  ['?', 'Diese Übersicht'],
  ['Esc', 'Offenes Menü schließen'],
];

export const ShortcutHelp: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(e) => {
        // A click on the backdrop targets the dialog element itself
        if (e.target === e.currentTarget) onClose();
      }}
      aria-labelledby="phi-shortcuts-title"
      className="m-auto w-[calc(100vw-32px)] max-w-sm rounded-2xl phi-glass-surface phi-spring-modal p-0 text-neutral-200 backdrop:bg-black/55 backdrop:backdrop-blur-xs"
    >
      <div className="p-4">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
          <h2
            id="phi-shortcuts-title"
            className="font-display text-sm font-medium text-white"
          >
            Tastenkürzel
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schließen"
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-white/[0.08] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <dl className="mt-2.5 space-y-1.5 text-xs">
          {SHORTCUTS.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-3">
              <dt className="text-neutral-400">{label}</dt>
              <dd>
                <kbd className="font-mono-math rounded-md bg-white/[0.08] px-1.5 py-0.5 text-[12px] text-white">
                  {key}
                </kbd>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  );
};
