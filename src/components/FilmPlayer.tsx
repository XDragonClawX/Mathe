import { useEffect, useRef, useState, type RefObject } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import type { FilmStage } from '../engine/filmStage';
import type { MathSceneController } from '../engine/MathSceneController';
import { POINT_TO_GALAXY as FILM } from '../films/pointToGalaxy';
import { entryAt } from '../films/types';
import './film.css';

interface FilmPlayerProps {
  controller: RefObject<MathSceneController | null>;
  onEnd: () => void;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Bild, Text und Zeitleiste eines Films. Ziehen im Bild hält an und dreht. */
export function FilmPlayer({ controller, onEnd }: FilmPlayerProps) {
  const film = useRef<FilmStage | null>(null);
  const slider = useRef<HTMLInputElement | null>(null);
  const time = useRef(0);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [playing, setPlaying] = useState(false);
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState(0);

  useEffect(() => {
    const scene = controller.current;
    let live = true;
    const onTime = (t: number, running: boolean) => {
      time.current = t;
      if (slider.current) {
        slider.current.value = String(t);
        slider.current.style.setProperty('--done', `${(t / FILM.duration) * 100}%`);
      }
      // React zeichnet nur neu, wenn sich davon etwas ändert
      const caption = entryAt(FILM.captions, t);
      setTitle(caption.title);
      setText(typeof caption.text === 'string' ? caption.text : caption.text(t));
      setChapter(FILM.chapters.indexOf(entryAt(FILM.chapters, t)));
      setPlaying(running);
    };
    if (!scene) {
      setState('failed');
      return;
    }
    scene.openFilm(onTime).then(
      stage => {
        if (!live) return;
        film.current = stage;
        setState(stage ? 'ready' : 'failed');
      },
      error => {
        console.error('[PhiRaum] Film konnte nicht geladen werden:', error);
        if (live) setState('failed');
      }
    );
    return () => {
      live = false;
      film.current = null;
      scene.closeFilm();
    };
  }, [controller]);

  const play = (running: boolean) => {
    film.current?.play(running);
    controller.current?.requestRender();
  };
  const seek = (t: number) => {
    // Gleich merken, damit zwei schnelle Tastendrücke zwei Szenen weit springen
    time.current = t;
    film.current?.seek(t);
    controller.current?.requestRender();
  };
  const jump = (step: 1 | -1) => {
    const now = time.current;
    const target = step > 0
      ? FILM.chapters.find(c => c.from > now + 0.05)?.from ?? FILM.duration
      // Kurz nach einem Szenenanfang geht es zur Szene davor
      : [...FILM.chapters].reverse().find(c => c.from < now - 1)?.from ?? 0;
    seek(target);
  };

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = e => {
    const onSlider = e.target === slider.current;
    if (e.key === 'Escape') onEnd();
    else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) play(!playing);
    else if (e.key === 'ArrowRight' && !onSlider) jump(1);
    else if (e.key === 'ArrowLeft' && !onSlider) jump(-1);
    else {
      // Die Kurztasten der Modelle gelten im Film nicht
      if (!e.ctrlKey && !e.metaKey && !e.altKey) e.stopPropagation();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
  };
  useEffect(() => {
    const listen = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener('keydown', listen, true);
    return () => window.removeEventListener('keydown', listen, true);
  }, []);

  const ended = !playing && time.current >= FILM.duration;
  const playLabel = playing ? 'Anhalten' : ended ? 'Von vorn' : 'Abspielen';

  return (
    <section className="film" aria-label={`Film: ${FILM.title}`}>
      <div
        className="film-stage"
        onPointerDown={e => {
          e.currentTarget.setPointerCapture(e.pointerId);
          play(false);
        }}
        onPointerMove={e => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          film.current?.turn(e.movementX * 0.006, e.movementY * 0.006);
          controller.current?.requestRender();
        }}
      />
      <button type="button" className="film-close" onClick={onEnd} aria-label="Film beenden" title="Film beenden (Esc)">
        <X size={20} aria-hidden="true" />
      </button>
      <div className="film-panel">
        <div className="film-caption">
          <h1>{state === 'failed' ? 'Der Film konnte nicht geladen werden' : title}</h1>
          <p>{state === 'failed' ? 'Bitte schließe ihn und versuche es noch einmal.' : text}</p>
        </div>
        <div className="film-controls" hidden={state !== 'ready'}>
          <button type="button" className="film-play" onClick={() => play(!playing)} aria-label={playLabel} title={`${playLabel} (Leertaste)`}>
            {playing ? <Pause size={20} aria-hidden="true" /> : ended
              ? <RotateCcw size={20} aria-hidden="true" /> : <Play size={20} aria-hidden="true" />}
          </button>
          <div className="film-track">
            <input
              ref={slider}
              type="range"
              min={0}
              max={FILM.duration}
              step={0.05}
              defaultValue={0}
              aria-label="Stelle im Film"
              aria-valuetext={`${clock(time.current)}, ${FILM.chapters[chapter].label}`}
              onPointerDown={() => play(false)}
              onInput={e => { play(false); seek(Number(e.currentTarget.value)); }}
            />
            <div className="film-chapters">
              {FILM.chapters.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  style={{ left: `${(c.from / FILM.duration) * 100}%` }}
                  aria-current={i === chapter ? 'step' : undefined}
                  onClick={() => seek(c.from)}
                >{c.label}</button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
