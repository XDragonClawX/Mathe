import React, { useState } from 'react';
import { Check, Download, Link as LinkIcon, GraduationCap } from 'lucide-react';
import { PaletteConfig } from '../patterns/types';
import { GroupTitle, MenuPanel, menuRowClass, SwitchRow } from './MenuPanel';

export const SHARE_MENU_TRIGGER_ID = 'phi-share-trigger';

export interface ImageOptions {
  longSide: number;
  transparent: boolean;
  labels: boolean;
}

const IMAGE_SIZES = [
  { longSide: 1920, label: 'Full HD' },
  { longSide: 3840, label: '4K' },
];

interface ShareMenuProps {
  link: string;
  palette: PaletteConfig;
  options: ImageOptions;
  onChangeOptions: (next: ImageOptions) => void;
  onSaveImage: () => Promise<void>;
  onClose: () => void;
}

export const ShareMenu: React.FC<ShareMenuProps> = ({
  link,
  palette,
  options,
  onChangeOptions,
  onSaveImage,
  onClose,
}) => {
  // Remembering the link itself makes the notice vanish once settings change
  const [copiedLink, setCopiedLink] = useState('');
  const [copyFailed, setCopyFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const copied = copiedLink === link;

  const lessonLink = `${link}${link.includes('?') ? '&' : '?'}start=unterricht`;
  const copy = async (text: string = link) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLink(text);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  };

  const save = async () => {
    setSaving(true);
    setSaveFailed(false);
    // Let the button repaint before the large render blocks the page
    await new Promise((resolve) => window.setTimeout(resolve, 50));
    try {
      await onSaveImage();
    } catch {
      setSaveFailed(true);
    }
    setSaving(false);
  };

  return (
    <MenuPanel
      id="phi-share-menu"
      title="Teilen"
      triggerId={SHARE_MENU_TRIGGER_ID}
      onClose={onClose}
    >
      <section className="mt-3">
        <GroupTitle>Link</GroupTitle>
        <p className="px-2 text-[12px] leading-relaxed text-neutral-400">
          Öffnet dieses Modell mit deinen Werten und deiner Farbstimmung.
        </p>
        <input
          type="text"
          readOnly
          value={link}
          aria-label="Link zur aktuellen Ansicht"
          onFocus={(e) => e.target.select()}
          className="mx-2 mt-2 w-[calc(100%-16px)] min-h-11 sm:min-h-8 rounded-lg bg-white/[0.05] border border-white/[0.1] px-2.5 font-mono-math text-[12px] text-neutral-200 select-text focus:outline-none focus:border-white/30"
        />
        <button type="button" onClick={() => copy()} className={`mt-1 ${menuRowClass}`}>
          <span className="flex-1 text-left">
            {copied ? 'Link kopiert' : 'Link kopieren'}
          </span>
          {copied ? (
            <Check
              className="w-3.5 h-3.5"
              style={{ color: palette.accentHex }}
              aria-hidden="true"
            />
          ) : (
            <LinkIcon className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          )}
        </button>
        <button type="button" onClick={() => copy(lessonLink)} className={menuRowClass}
          aria-describedby="phi-lesson-link-hint">
          <span className="flex-1 text-left">
            {copiedLink === lessonLink ? 'Unterrichtslink kopiert' : 'Unterrichtslink kopieren'}
          </span>
          {copiedLink === lessonLink ? (
            <Check className="w-3.5 h-3.5" style={{ color: palette.accentHex }} aria-hidden="true" />
          ) : (
            <GraduationCap className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
          )}
        </button>
        <p id="phi-lesson-link-hint" className="px-2 text-[12px] leading-relaxed text-neutral-400">
          Für die Klasse: öffnet das Modell mit der Erklärung, Aufgaben sind eingeschaltet.
        </p>
        <p role="status" className="sr-only">
          {copiedLink === lessonLink ? 'Unterrichtslink kopiert' : copied ? 'Link kopiert' : ''}
        </p>
        {copyFailed && (
          <p role="alert" className="px-2 text-[12px] text-red-300">
            Kopieren ging nicht. Markiere den Link oben und kopiere ihn selbst.
          </p>
        )}
      </section>

      <section className="mt-3 pt-2.5 border-t border-white/[0.08]">
        <GroupTitle>Bild</GroupTitle>
        <div
          role="group"
          aria-label="Bildgröße"
          className="grid grid-cols-2 gap-1 px-2 pb-1"
        >
          {IMAGE_SIZES.map(({ longSide, label }) => {
            const selected = options.longSide === longSide;
            return (
              <button
                key={longSide}
                type="button"
                aria-pressed={selected}
                onClick={() => onChangeOptions({ ...options, longSide })}
                className={`min-h-11 sm:min-h-8 rounded-lg text-xs cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/40 ${
                  selected
                    ? 'bg-white/[0.12] text-white'
                    : 'bg-white/[0.04] text-neutral-400 hover:text-white'
                }`}
                style={
                  selected
                    ? { boxShadow: `inset 0 0 0 1px ${palette.accentHex}` }
                    : undefined
                }
              >
                {label}
              </button>
            );
          })}
        </div>
        <SwitchRow
          label="Mit Beschriftung"
          checked={options.labels}
          palette={palette}
          onToggle={() => onChangeOptions({ ...options, labels: !options.labels })}
        />
        <SwitchRow
          label="Transparenter Hintergrund"
          checked={options.transparent}
          palette={palette}
          onToggle={() =>
            onChangeOptions({ ...options, transparent: !options.transparent })
          }
        />
        <button
          type="button"
          onClick={save}
          disabled={saving}
          className={`${menuRowClass} disabled:opacity-60 disabled:cursor-default`}
        >
          <span className="flex-1 text-left">
            {saving ? 'Bild wird erstellt …' : 'Bild speichern (PNG)'}
          </span>
          <Download className="w-3.5 h-3.5 text-neutral-400" aria-hidden="true" />
        </button>
        {saveFailed && (
          <p role="alert" className="px-2 text-[12px] text-red-300">
            Das Bild ließ sich nicht erstellen. Versuche es mit Full HD.
          </p>
        )}
      </section>
    </MenuPanel>
  );
};
