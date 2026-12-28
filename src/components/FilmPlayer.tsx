import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { ArrowUpRight, Pause, Play, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import type { FilmStage } from '../engine/filmStage';
import type { MathSceneController } from '../engine/MathSceneController';
import { POINT_TO_GALAXY as FILM } from '../films/pointToGalaxy';
import { tryAt, type FilmTry } from '../films/tries';
import { filmTime } from '../films/address';
import type { PatternId } from '../patterns/types';
import { entryAt, ramp } from '../films/types';
import './film.css';

interface FilmPlayerProps {
  controller: RefObject<MathSceneController | null>;
  onEnd: () => void;
  onOpenModel: (id: PatternId, time: number) => void;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

interface Trying { item: FilmTry; mode: number; value: number }

/** Bild, Text und Zeitleiste eines Films. Ziehen im Bild hält an und dreht. */
export function FilmPlayer({ controller, onEnd, onOpenModel }: FilmPlayerProps) {
  const film = useRef<FilmStage | null>(null);
  const slider = useRef<HTMLInputElement | null>(null);
  const time = useRef(0);
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [playing, setPlaying] = useState(false);
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [chapter, setChapter] = useState(0);
  const [offer, setOffer] = useState<FilmTry>();
  const [trying, setTrying] = useState<Trying | null>(null);
  const [turned, setTurned] = useState(false);
  const trySlider = useRef<HTMLInputElement | null>(null);
  const playButton = useRef<HTMLButtonElement | null>(null);
  const motion = useRef(0);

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
      setOffer(tryAt(t));
    };
    if (!scene) {
      setState('failed');
      return;
    }
    scene.openFilm(onTime).then(
      stage => {
        if (!live) return;
        film.current = stage;
        // Zurück vom Modell oder über einen Link mitten hinein: dort angehalten beginnen
        const at = filmTime(window.location.hash);
        if (stage && at !== undefined) {
          stage.play(false);
          stage.seek(at);
          scene.requestRender();
        }
        setState(stage ? 'ready' : 'failed');
      },
      error => {
        console.error('[PhiRaum] Film konnte nicht geladen werden:', error);
        if (live) setState('failed');
      }
    );
    return () => {
      live = false;
      cancelAnimationFrame(motion.current);
      film.current = null;
      scene.closeFilm();
    };
  }, [controller]);

  const play = (running: boolean) => {
    cancelAnimationFrame(motion.current);
    if (running) setTurned(false);
    film.current?.play(running);
    controller.current?.requestRender();
  };
  const show = (t: number) => {
    // Gleich merken, damit zwei schnelle Tastendrücke zwei Szenen weit springen
    time.current = t;
    film.current?.seek(t);
    controller.current?.requestRender();
  };
  /** Spulen von Hand beendet das Eingreifen */
  const seek = (t: number) => {
    cancelAnimationFrame(motion.current);
    film.current?.hold(null);
    setTrying(null);
    show(t);
  };

  const glide = (from: number, to: number, apply: (x: number) => void) => {
    cancelAnimationFrame(motion.current);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return apply(to);
    const begin = performance.now();
    const step = (now: number) => {
      const k = ramp(now - begin, 0, 700);
      apply(k === 1 ? to : from + (to - from) * k);
      if (k < 1) motion.current = requestAnimationFrame(step);
    };
    motion.current = requestAnimationFrame(step);
  };
  const applyTry = (next: Trying) => {
    const { item, mode, value } = next;
    setTrying(next);
    if (item.growth) film.current?.hold({ growth: item.growth(value), until: item.settled! });
    show(item.time(value, mode));
  };
  const openTry = (item: FilmTry) => {
    play(false);
    const value = item.start(time.current);
    setTrying({ item, mode: 0, value });
    glide(time.current, item.time(value, 0), t => {
      // Erst an der richtigen Stelle gilt der eigene Wert
      if (t === item.time(value, 0)) applyTry({ item, mode: 0, value });
      else show(t);
    });
  };
  const moveTry = (value: number) => {
    cancelAnimationFrame(motion.current);
    if (trying) applyTry({ ...trying, value });
  };
  const leaveTry = (running: boolean) => {
    play(running);
    setTrying(null);
  };
  const wasTrying = useRef(false);
  useEffect(() => {
    if (trying && !wasTrying.current) trySlider.current?.focus();
    // Nur, wenn der Fokus mit dem Regler verschwunden ist
    else if (!trying && wasTrying.current && document.activeElement === document.body) playButton.current?.focus();
    wasTrying.current = Boolean(trying);
  }, [trying]);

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
    const onSlider = e.target instanceof HTMLInputElement;
    if (e.key === 'Escape') {
      if (trying) leaveTry(false);
      else onEnd();
    } else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      if (trying) leaveTry(true);
      else play(!playing);
    }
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

  const range = trying ? trying.item.range(trying.mode) : [0, 1];
  const { model } = FILM.chapters[chapter];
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
          setTurned(true);
          film.current?.turn(e.movementX * 0.006, e.movementY * 0.006);
          controller.current?.requestRender();
        }}
      />
      <button type="button" className="film-close" onClick={onEnd} aria-label="Film beenden" title="Film beenden (Esc)">
        <X size={20} aria-hidden="true" />
      </button>
      {state === 'ready' && !trying && (offer || model || (turned && !playing)) && (
        <div className="film-offer">
          {offer && (
            <button type="button" className="film-pill" onClick={() => openTry(offer)}>
              <SlidersHorizontal size={18} aria-hidden="true" /> {offer.button}
            </button>
          )}
          {model && (
            <button type="button" className="film-pill" aria-label={`Modell öffnen: ${model.name}`} title={model.name}
              onClick={() => onOpenModel(model.id, time.current)}>
              Modell öffnen <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          )}
          {turned && !playing && (
            <button type="button" className="film-pill" onClick={() => play(true)}>
              <Play size={18} aria-hidden="true" /> Weiter
            </button>
          )}
        </div>
      )}
      <div className="film-panel">
        <div className="film-caption">
          <h1>{state === 'failed' ? 'Der Film konnte nicht geladen werden'
            : trying ? trying.item.title(trying.value, trying.mode) : title}</h1>
          <p>{state === 'failed' ? 'Bitte schließe ihn und versuche es noch einmal.'
            : trying ? trying.item.text(trying.value, trying.mode) : text}</p>
        </div>
        {trying && (
          <div className="film-try">
            <div className="film-track">
              <input
                ref={trySlider}
                type="range"
                min={range[0]}
                max={range[1]}
                step={trying.item.step}
                value={trying.value}
                style={{ '--done': `${((trying.value - range[0]) / (range[1] - range[0])) * 100}%` } as CSSProperties}
                aria-label={trying.item.label}
                aria-valuetext={trying.item.text(trying.value, trying.mode)}
                onChange={e => moveTry(Number(e.currentTarget.value))}
              />
              <div className="film-ends" aria-hidden="true">
                <span>{trying.item.ends[0]}</span>
                <span>{trying.item.label}</span>
                <span>{trying.item.ends[1]}</span>
              </div>
            </div>
            <div className="film-actions">
              {trying.item.modes.map((name, mode) => (
                <button
                  key={name}
                  type="button"
                  className="film-pill"
                  aria-pressed={mode === trying.mode}
                  onClick={() => {
                    cancelAnimationFrame(motion.current);
                    applyTry({ ...trying, mode, value: 1 });
                  }}
                >{name}</button>
              ))}
              {trying.item.answer !== undefined && (
                <button type="button" className="film-pill" onClick={() => glide(trying.value, trying.item.answer!, value => applyTry({ ...trying, value }))}>
                  Auflösen
                </button>
              )}
              <button type="button" className="film-pill film-go" onClick={() => leaveTry(true)}>
                <Play size={18} aria-hidden="true" /> Weiter
              </button>
            </div>
          </div>
        )}
        <div className="film-controls" hidden={state !== 'ready' || Boolean(trying)}>
          <button ref={playButton} type="button" className="film-play" onClick={() => play(!playing)} aria-label={playLabel} title={`${playLabel} (Leertaste)`}>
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
