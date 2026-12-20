import { ChevronDown, AudioLines } from 'lucide-react';
import type { PatternId } from '../patterns/schema';
import { presets, type Mix, type ProfileControls } from '../audio/preferences';
import { soundFor } from '../audio/soundscapes';
import { NumericParamControl } from './NumericParamControl';

interface Props extends ProfileControls {
  id: PatternId;
  accent: string;
  readout: string;
}

const curveHint = 'Erst 330 Hz, dann der Messwert. Höher heißt positiv, tiefer negativ, gleich hoch null. Ohne Werkzeug hörst du f(x), mit Tangente die Steigung, mit Integral die Flächenbilanz. Sind beide aktiv, wechseln sie sich ab.';
const dataHints: Partial<Record<PatternId, string>> = {
  linear2d: curveHint, exponential2d: curveHint, parabola2d: curveHint, plotter2d: curveHint,
  fibSphere: 'Je länger die direkte Strecke zwischen zwei abgetasteten Kugelpunkten, desto höher der zweite Ton. Verändere den Winkel und vergleiche.',
  primeCount: 'Ohne Filter und Sonde entspricht jeder Schritt zwischen zwei Primzahlen einem Halbton. Mit Sonde hörst du die gewählte Zahl.',
  sieve: 'Primzahlen klingen einzeln, zusammengesetzte Zahlen mehrstimmig. Vergleiche die Vielfachen.',
  ulam: 'Achte auf einzelne Töne für Primzahlen und Mehrklänge für zusammengesetzte Zahlen.',
};

const listening: Partial<Record<PatternId, string>> = {
  fibonacci: 'Im Modus „Samen für Samen“ spielt die Kalimba beim Wachsen. Die Harfe betont Samen nahe der Startrichtung.',
  resonance: 'Wenn ein Planet die Startlinie passiert, erklingt innen die Celesta und außen die Marimba.',
  fourier: 'Deine Regler mischen die Sinustöne. Einzelne Anschläge heben die aktiven Harmonischen hervor.',
  lorenz: 'Die Höhe der Bahn steuert die Tonhöhe. Der Klang wandert zwischen links und rechts.',
  doubleslit: 'Ein Ton tastet das Interferenzmuster ab. An hellen Streifen klingt er höher und lauter.',
  galaxy: 'Die Armzahl bestimmt die Tonsprünge, die Windung die Position im Stereofeld.',
};

export default function SoundPanel({ id, accent, readout, prefs, change, storageError }: Props) {
  const { selected, mixes, volume } = prefs;
  const { mode, atmosphere, warmth, melody } = mixes[selected];
  const adjust = (patch: Partial<Mix>) =>
    change({ ...prefs, mixes: { ...mixes, [selected]: { ...mixes[selected], ...patch } } });
  const { space, label } = soundFor(id);
  const ambient = mode === 'ambient';
  const chords = mode === 'harmony';
  const mixable = (ambient || chords) && id !== 'fourier';
  const percent = { min: 0, max: 1, step: .01, decimals: 0, displayScale: 100, layout: 'inline' as const,
    allowExactDecimals: false, unit: '%', accentHex: accent };
  return (
    <details className="group rounded-xl border border-white/10 bg-white/[0.03]">
      <summary className="flex items-center gap-2.5 px-3 py-2 cursor-pointer list-none rounded-xl" aria-label="Klangeinstellungen">
        <AudioLines aria-hidden="true" style={{ color: accent }}/>
        <span className="flex-1 min-w-0">
          <strong className="block text-[14px] font-medium" style={{ color: accent }}>
            {ambient ? space.name : chords ? 'Akkorde' : 'Daten-Sonifikation'}
          </strong>
          <span className="block text-xs text-neutral-300">{ambient ? label : chords ? 'Primfaktoren und Abstände' : 'Klarer Anschlag ohne Hall'}</span>
        </span>
        <ChevronDown className="group-open:rotate-180" aria-hidden="true"/>
      </summary>
      <div className="px-3 pb-3 space-y-2 [&_input[type=range]]:min-w-0">
        <div className="flex items-center gap-2">
          <select aria-label="Klangprofil" className="min-w-0 flex-1 rounded-lg bg-neutral-900 px-2 py-2 text-sm text-white"
            value={selected} onChange={e => change({ ...prefs, selected: e.target.value })}>
            {Object.keys(presets).map(name => <option key={name}>{name}</option>)}
          </select>
          <button type="button" className="px-1 py-2 text-xs text-neutral-300 hover:text-white"
            onClick={() => adjust(presets[selected])}>Profil zurücksetzen</button>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/25 p-1">
          {(['ambient', 'direct', 'harmony'] as const).map(key =>
            <button type="button" key={key} aria-pressed={mode === key} onClick={() => adjust({mode: key})}
              className="rounded-md py-2 text-neutral-300 aria-pressed:bg-white/15 aria-pressed:text-white">
              {key === 'ambient' ? 'Ambient' : key === 'harmony' ? 'Akkorde' : 'Daten'}
            </button>
          )}
        </div>
        <NumericParamControl {...percent} id="slider-ambient-volume" label="Lautstärke" value={volume} onChange={volume => change({...prefs, volume})}/>
        {mixable && <NumericParamControl {...percent} id="slider-atmosphere" label="Atmosphäre"
          value={atmosphere} onChange={atmosphere => adjust({ atmosphere })}/>}
        <NumericParamControl {...percent} id="slider-warmth" label="Wärme" value={warmth}
          onChange={warmth => adjust({ warmth })}/>
        {ambient && id !== 'fourier' && (
          <label className="flex items-center gap-2 py-1 text-sm">
            <input type="checkbox" checked={melody} style={{accentColor: accent}}
              onChange={e => adjust({ melody: e.target.checked })}/> Melodie beim Verstellen
          </label>
        )}
        <p className="text-xs text-neutral-400" role="status">{storageError
          ? 'Speichern nicht möglich. Die Einstellungen gelten für diese Sitzung.'
          : 'Jedes Profil merkt sich deine Änderungen in diesem Browser. Die Lautstärke gilt für alle Profile.'}</p>
        <p className="text-xs leading-normal text-neutral-300">{chords
          ? 'Primfaktoren prägen die Klangfarbe. Abstände bestimmen die Akkordstufe.'
          : !ambient
          ? dataHints[id] ?? 'Die Grundstimmung bleibt bei einem Farbwechsel gleich. Die einzelnen Töne erklingen ohne Echo.'
          : listening[id] ?? 'Stelle die Atmosphäre auf 0 %, um die Instrumente ohne Grundklang, Hall und Echo zu hören.'}</p>
        {['fibSphere', 'resonance', 'fibonacci'].includes(id) && (
          <p className="text-xs text-neutral-300">
            {id === 'fibonacci' ? 'Bei „Samen für Samen“' : id === 'resonance' ? 'Bei den Planeten' : 'Auf der Kugel'}
            {' '}folgt der Klang der Position im Bild. Dreh das Modell mit Kopfhörern und achte auf links und rechts.
          </p>
        )}
        {ambient && melody && id !== 'fourier' && (
          <p className="text-xs leading-normal text-neutral-300">
            Beweg einen Regler langsam hin und zurück. Die Melodie folgt dem Wert.
            Größere Bewegungen betonen den Anschlag. Halte inne und hör auf den Schlusston.
          </p>
        )}
        <div className="font-mono-math text-[12px] break-words" style={{color:accent}}>{readout || 'Aktiv'}</div>
      </div>
    </details>
  );
}
