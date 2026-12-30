import { useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { Preview, nextFilm } from './FilmLibrary';
import { spiralNotes, numericAnswers, lessons, orbitalViews, goals } from '../films/reference';
import { FilmFigures, ChapterArt } from './FilmFigures';
import { library, historyKey, measurement } from '../films/library';
import { filmHash, filmStudy } from '../films/address';

import {
  Maximize,
  SkipBack,
  SkipForward,
  List,
  Settings,
  GraduationCap,
  Link,
  ArrowUpRight,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { FilmStage } from '../engine/filmStage';
import type { MathSceneController } from '../engine/MathSceneController';

import { selectedModel } from '../films/library';
import { type FilmTry } from '../films/tries';
import { filmTime } from '../films/address';
import type { PatternId } from '../patterns/types';
import { entryAt, ramp } from '../films/types';
import './film.css';

interface FilmPlayerProps {
  controller: RefObject<MathSceneController | null>;
  id: string;
  onEnd: () => void;
  onNext: (id: string) => void;
  onOpenModel: (id: PatternId, time: number, lesson?: boolean, study?: boolean) => void;
  onFullscreen: () => void;
}

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

interface Trying {
  item: FilmTry;
  mode: number;
  value: number;
}

/** Bild, Text und Zeitleiste eines Films. Ziehen im Bild hält an und dreht. */
export function FilmPlayer({ id, controller, onEnd, onNext, onOpenModel, onFullscreen }: FilmPlayerProps) {
  const {
    film: FILM,
    stops,
    tries: TRIES,
    transcript,
  } = library.find((m) => m.film.id === id) ?? library.at(-1)!;
  const [detail, setDetail] = useState(() => {
    try {
      return localStorage.getItem('phiraum:film:level') ?? 'Verstehen';
    } catch {
      return 'Verstehen';
    }
  });
  const [previewTime, setPreviewTime] = useState<number>();
  const [labels, setLabels] = useState<ReturnType<FilmStage['projectedLabels']>>([]);
  const [numberInput, setNumberInput] = useState('');
  const reference = lessons[id];
  const spiral = FILM.id === 'punkt-zur-galaxie';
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
  const [stamp, setStamp] = useState(0);
  const [attempt, retry] = useState(0);
  const [menu, setMenu] = useState<'chapters' | 'text' | 'settings'>();
  const [study, setStudy] = useState(() => filmStudy(location.hash));
  const [speed, setSpeed] = useState(study ? 0.6 : 1);
  const [reduced, setReduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [captions, setCaptions] = useState(true);
  const [copied, copy] = useState('');
  const [idle, setIdle] = useState(false);
  const idleTimer = useRef(0);
  const [quiz, setQuiz] = useState<(typeof stops)[number]>();
  const [answer, setAnswer] = useState<number>();
  const progress = useRef(new Set<number>());
  const mode = useRef(study);
  const settings = useRef({ speed, reduced });
  settings.current = { speed, reduced };
  const drawer = useRef<HTMLDialogElement>(null);
  const current = FILM.chapters[chapter];
  const lesson = reference?.[chapter];
  const trial = useRef<import('../films/thirdValues').PiTrial>([15, 15, 2400, 0]);
  const comparing = trying?.item.id === 'montecarlo-6';
  const orbital = trying?.item.id === 'orbital_p-5';
  const next = nextFilm(id);
  useEffect(() => {
    try {
      localStorage.setItem('phiraum:film:level', detail);
    } catch {}
  }, [detail]);
  const wake = () => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = window.setTimeout(() => setIdle(true), 3400);
  };
  useEffect(() => {
    wake();
    return () => clearTimeout(idleTimer.current);
  }, [playing, menu, trying, quiz]);
  useEffect(() => {
    const dialog = drawer.current;
    if (menu && dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, [menu]);
  useEffect(() => {
    if (film.current) {
      film.current.rate = speed;
      film.current.reduced = reduced;
      controller.current?.requestRender();
    }
  }, [speed, reduced, controller]);
  const schedule = (t: number) => {
    if (film.current)
      film.current.pauseAt = mode.current
        ? (stops.find((q) => q.at > t + 0.001 && !progress.current.has(q.at))?.at ?? Infinity)
        : Infinity;
  };

  useEffect(() => {
    const scene = controller.current;
    let live = true;
    let saved = -1;
    const onTime = (t: number, running: boolean) => {
      time.current = t;
      if (!spiral) setLabels(film.current?.projectedLabels() ?? []);
      if (saved !== Math.floor(t)) {
        saved = Math.floor(t);
        try {
          localStorage.setItem(historyKey(FILM.id), String(t));
        } catch {
          /* Privater Modus */
        }
      }
      setStamp(Math.floor(t * 20) / 20);
      if (!running && mode.current && film.current?.pauseAt === t) {
        const q = stops.find((x) => x.at === t);
        if (q && !progress.current.has(t)) {
          film.current.pauseAt = Infinity;
          setNumberInput('');
          setQuiz(q);
          setAnswer(undefined);
        }
      }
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
      setOffer(TRIES.find((item) => t >= item.from && t < item.to));
    };
    if (!scene) {
      setState('failed');
      return;
    }
    setState('loading');
    scene.openFilm(onTime, FILM).then(
      (stage) => {
        if (!live) return;
        film.current = stage;
        // Zurück vom Modell oder über einen Link mitten hinein: dort angehalten beginnen
        const at = filmTime(window.location.hash);
        if (stage && at !== undefined) {
          stage.play(
            new URLSearchParams(location.hash.split('?')[1]).has('weiter') && !settings.current.reduced,
          );
          stage.seek(at);
          scene.requestRender();
        }
        if (stage) {
          stage.rate = settings.current.speed;
          stage.reduced = settings.current.reduced;
          schedule(at ?? 0);
          scene.requestRender();
        }
        setState(stage ? 'ready' : 'failed');
      },
      (error) => {
        console.error('[PhiRaum] Film konnte nicht geladen werden:', error);
        if (live) setState('failed');
      },
    );
    return () => {
      live = false;
      cancelAnimationFrame(motion.current);
      film.current = null;
      scene.closeFilm();
    };
  }, [controller, attempt]);

  const play = (running: boolean) => {
    cancelAnimationFrame(motion.current);
    if (running) {
      setTurned(false);
      if (time.current >= FILM.duration) {
        progress.current.clear();
        schedule(0);
      } else schedule(time.current);
    }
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
    film.current?.setTrial();
    setTrying(null);
    setQuiz(undefined);
    setAnswer(undefined);
    const at = Math.min(FILM.duration, Math.max(0, t));
    schedule(at);
    show(at);
  };

  const glide = (from: number, to: number, apply: (x: number) => void) => {
    cancelAnimationFrame(motion.current);
    if (reduced) return apply(to);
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
    if (item.id === 'montecarlo-6') {
      trial.current[mode] = mode === 2 ? value * 200 : value + 3;
      film.current?.setTrial(trial.current);
    }
    if (item.id === 'doubleslit-2') film.current?.setGap(value);
    if (item.growth) film.current?.hold({ growth: item.growth(value, mode), until: item.settled! });
    show(item.time(value, mode));
  };
  const openTry = (item: FilmTry) => {
    trial.current = [15, 15, 2400, 0];
    play(false);
    if (film.current) {
      film.current.pauseAt = Infinity;
      film.current.resetView();
    }
    if (time.current < item.from || time.current >= item.to) show(item.from);
    const value = item.start(time.current);
    setTrying({ item, mode: 0, value });
    glide(time.current, item.time(value, 0), (t) => {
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
    if (comparing) {
      film.current?.setTrial();
      film.current?.hold(null);
    }
    play(running);
    setTrying(null);
  };
  const wasTrying = useRef(false);
  useEffect(() => {
    if (trying && !wasTrying.current) trySlider.current?.focus();
    // Nur, wenn der Fokus mit dem Regler verschwunden ist
    else if (!trying && wasTrying.current && document.activeElement === document.body)
      playButton.current?.focus();
    wasTrying.current = Boolean(trying);
  }, [trying]);

  const jump = (step: 1 | -1) => {
    const now = time.current;
    const target =
      step > 0
        ? (FILM.chapters.find((c) => c.from > now + 0.05)?.from ?? FILM.duration)
        : // Kurz nach einem Szenenanfang geht es zur Szene davor
          ([...FILM.chapters].reverse().find((c) => c.from < now - 1)?.from ?? 0);
    seek(target);
  };

  const pauseSeek = (t: number) => {
    play(false);
    seek(t);
    setMenu(undefined);
  };
  const openMenu = (tab: typeof menu) => {
    play(false);
    copy('');
    setMenu(tab);
  };
  const switchMode = () => {
    const enabled = !study;
    mode.current = enabled;
    setStudy(enabled);
    setSpeed(enabled ? 0.6 : 1);
    setQuiz(undefined);
    schedule(time.current);
  };
  const share = async () => {
    const url = new URL(location.href);
    url.hash = filmHash(time.current, study, FILM.id);
    try {
      await navigator.clipboard.writeText(url.href);
      copy('Link kopiert');
    } catch {
      copy(url.href);
    }
  };
  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  keys.current = (e) => {
    if (menu) {
      e.stopPropagation();
      if (e.key === 'Escape') {
        e.preventDefault();
        setMenu(undefined);
      }
      return;
    }
    if (quiz) {
      e.stopPropagation();
      if (e.key === 'Escape') {
        setQuiz(undefined);
        play(false);
      }
      return;
    }
    wake();
    const onSlider = e.target instanceof HTMLInputElement;
    if (e.key === 'Escape') {
      if (trying) leaveTry(false);
      else onEnd();
    } else if (e.key === ' ' && !(e.target instanceof HTMLButtonElement)) {
      if (trying) leaveTry(true);
      else play(!playing);
    } else if (e.key === 'ArrowRight' && !onSlider) jump(1);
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

  useEffect(() => {
    const pauseHidden = () => {
      if (document.hidden) play(false);
    };
    document.addEventListener('visibilitychange', pauseHidden);
    return () => document.removeEventListener('visibilitychange', pauseHidden);
  }, [controller]);
  const range = trying ? trying.item.range(trying.mode) : [0, 1];
  const { model } = FILM.chapters[chapter];
  const ended = !playing && stamp >= FILM.duration;
  const enter = (lesson = false) => onOpenModel(model?.id ?? 'nautilus', time.current, lesson, study);
  const hide = playing && idle && !menu && !quiz && !trying;
  const restart = () => {
    seek(0);
    play(true);
  };
  const closeQuiz = () => {
    if (quiz) {
      progress.current.add(quiz.at);
      if (answer === quiz.correct) {
        try {
          localStorage.setItem(historyKey(FILM.id) + ':quiz:' + quiz.at, '1');
        } catch {
          /* Privater Modus */
        }
      }
    }
    setQuiz(undefined);
    play(true);
  };
  const readout = comparing
    ? 'Δ = absoluter Fehler · Stichprobe ' + (trial.current[3] + 1)
    : measurement(
        FILM.id,
        stamp,
        trying?.item.growth?.(trying.value, trying.mode) ?? film.current?.manualValue,
      );
  const numeric = quiz && numericAnswers[id]?.[chapter];
  const numericTarget = numeric?.[0];
  const displayText = (body: string, at: number) => {
    if (detail === 'Verstehen') return body;
    const c = entryAt(FILM.chapters, at),
      k = FILM.chapters.indexOf(c),
      row = reference?.[k];
    if (spiral) {
      const [from, simple, deep] = spiralNotes[k];
      const caption = entryAt(FILM.captions, at);
      return caption.from === from ? (detail === 'Entdecken' ? simple : deep) : body;
    }
    if (!row) return body;
    if (detail === 'Entdecken' && at >= stops[k].at + 2) return row[2];
    if (detail === 'Vertiefen' && at >= stops[k].at + 2) return row[3];
    return body;
  };
  const chapterStops = (index: number) =>
    stops.filter(
      (q) => q.at >= FILM.chapters[index].from && q.at < (FILM.chapters[index + 1]?.from ?? FILM.duration),
    );
  const done = (index: number) => {
    try {
      const tasks = chapterStops(index);
      return (
        tasks.length > 0 &&
        tasks.every((q) => localStorage.getItem(historyKey(id) + ':quiz:' + q.at) === '1')
      );
    } catch {
      return false;
    }
  };

  const playLabel = playing ? 'Anhalten' : ended ? 'Von vorn' : 'Abspielen';

  return (
    <section
      className={'film' + (hide ? ' is-idle' : '')}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocus={wake}
      aria-label={`Film: ${FILM.title}`}
    >
      {!ended && captions && (
        <div className="film-labels" aria-hidden>
          {labels.map(({ x, y, color, text }, k) => (
            <span key={k} style={{ left: x + '%', top: y + '%', color }}>
              {text}
            </span>
          ))}
        </div>
      )}
      <div
        className="film-stage"
        onPointerDown={(e) => {
          if (quiz || ended) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          play(false);
        }}
        onPointerMove={(e) => {
          if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
          setTurned(true);
          film.current?.turn(e.movementX * 0.006, e.movementY * 0.006);
          controller.current?.requestRender();
        }}
      />
      {state === 'ready' && (
        <>
          {!quiz && !ended && spiral && (
            <FilmFigures
              compare={trying?.item.id === 'vergleich' ? trying.value : undefined}
              t={stamp}
              reduced={reduced}
            />
          )}
          {!trying && !quiz && (
            <div className="film-toolbar">
              <button onClick={() => openMenu('chapters')} aria-label="Kapitelübersicht">
                <List size={18} />
                <span>Kapitel</span>
              </button>
              <button
                onClick={switchMode}
                aria-label={
                  study ? 'Lernmodus aktiv, zum Kino wechseln' : 'Kino aktiv, zum Lernmodus wechseln'
                }
                aria-pressed={study}
                title="Zwischen Kino und Lernmodus wechseln"
              >
                {study ? 'Lernmodus' : 'Kino'}
              </button>
              <button onClick={() => openMenu('settings')} aria-label="Einstellungen">
                <Settings size={18} />
              </button>
              <button onClick={onFullscreen} aria-label="Vollbild umschalten">
                <Maximize size={17} />
              </button>
            </div>
          )}
        </>
      )}
      {state === 'loading' && (
        <div role="status" className="film-loading">
          Drahtgitter werden aufgebaut …
        </div>
      )}
      {state === 'failed' && (
        <button
          className="film-pill film-loading"
          onClick={() => {
            if (!controller.current) location.reload();
            else retry((n) => n + 1);
          }}
        >
          Erneut versuchen
        </button>
      )}
      <button
        type="button"
        className="film-close"
        onClick={onEnd}
        aria-label="Zur Filmbibliothek"
        title="Zur Filmbibliothek (Esc)"
      >
        <X size={20} aria-hidden="true" />
      </button>
      {state === 'ready' && !trying && !quiz && !ended && (offer || model || (turned && !playing)) && (
        <div className="film-offer">
          {offer && (
            <button type="button" className="film-pill" onClick={() => openTry(offer)}>
              <SlidersHorizontal size={18} aria-hidden="true" /> {offer.button}
            </button>
          )}
          {model && (
            <button
              type="button"
              className="film-pill"
              aria-label={`Modell öffnen: ${model.name}`}
              title={model.name}
              onClick={() => enter()}
            >
              Modell öffnen <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          )}
          {model && (
            <button
              className="film-pill film-learn"
              title={'Lernstudio · ' + model.name}
              aria-label={'Lernstudio öffnen: ' + model.name}
              onClick={() => enter(true)}
            >
              <GraduationCap size={18} />
              <span>Lernstudio</span>
            </button>
          )}
          {turned && !playing && (
            <button
              className="film-pill"
              onClick={() => {
                film.current?.resetView();
                setTurned(false);
                controller.current?.requestRender();
              }}
            >
              Ansicht zurücksetzen
            </button>
          )}
          {turned && !playing && (
            <button type="button" className="film-pill" onClick={() => play(true)}>
              <Play size={18} aria-hidden="true" /> Weiter
            </button>
          )}
        </div>
      )}
      {quiz && (
        <div className="film-question" role="region" aria-live="polite" aria-label="Denkpause">
          <small>
            {quiz === stops.at(-1) ? 'Wissenscheck' : 'Denkpause'} · {stops.indexOf(quiz) + 1} /{' '}
            {stops.length}
          </small>
          <h2>{quiz.ask}</h2>
          <div>
            {numeric ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!numberInput.trim()) return;
                  setAnswer(
                    Number(numberInput.replace(',', '.')) === numericTarget
                      ? quiz.correct
                      : (quiz.correct + 1) % quiz.choices.length,
                  );
                }}
              >
                <input
                  aria-label="Deine Zahl"
                  required
                  inputMode="decimal"
                  value={numberInput}
                  disabled={answer === quiz.correct}
                  onChange={(e) => {
                    setNumberInput(e.target.value);
                    setAnswer(undefined);
                  }}
                  placeholder="Zahl"
                />
                {id === 'quanten' ? ' %' : id === 'bewegung' ? ' m/s' : ' Runden'}{' '}
                <button disabled={answer === quiz.correct} className="film-pill">
                  Prüfen
                </button>
              </form>
            ) : (
              quiz.choices.map((choice, i) => (
                <button
                  key={i}
                  autoFocus={i === 0}
                  className="film-pill"
                  aria-pressed={answer === i}
                  disabled={answer === quiz.correct}
                  onClick={() => setAnswer(i)}
                >
                  {choice}
                </button>
              ))
            )}
          </div>
          {answer !== undefined && (
            <p role="status">
              {answer === quiz.correct ? 'Richtig! ' : 'Tipp · '}
              {numeric && answer !== quiz.correct ? numeric[1] : quiz.hints[answer]}
            </p>
          )}
          <button
            className="film-pill"
            onClick={() => {
              seek(current.from);
              play(true);
            }}
          >
            Nochmal ansehen
          </button>
          <button className="film-pill film-go" onClick={closeQuiz}>
            {answer === quiz.correct ? 'Weiter' : 'Überspringen'}
          </button>
        </div>
      )}
      {ended && (
        <div className="film-finish">
          {spiral && <ChapterArt index={9} />}
          <h1>PhiRaum</h1>
          <p>{FILM.title}</p>
          <div>
            <button className="film-pill film-go" onClick={() => enter()}>
              {spiral ? 'Spiralen erforschen' : 'Modell öffnen'}
            </button>
            <button className="film-pill" onClick={() => enter(true)}>
              Lernstudio starten
            </button>
            <button className="film-pill" onClick={restart}>
              <RotateCcw size={16} />
              Erneut ansehen
            </button>
            <button className="film-pill" onClick={() => onNext(next.id)}>
              Weiter zu {next.title.split(' – ')[0]}
            </button>
            <button className="film-pill" onClick={onEnd}>
              Filmbibliothek
            </button>
          </div>
        </div>
      )}
      <div className="film-panel" hidden={!!quiz}>
        <div className="film-caption" hidden={ended || (!captions && !trying && state === 'ready')}>
          {!trying && goals[id] && stamp < 6 && <div className="film-reading">{goals[id]}</div>}
          {readout && !quiz && state === 'ready' && <div className="film-reading">{readout}</div>}
          <h1>
            {state === 'failed'
              ? 'Der Film konnte nicht geladen werden'
              : trying
                ? comparing
                  ? 'π vergleichen'
                  : trying.item.title(trying.value, trying.mode)
                : title}
          </h1>
          <p>
            {state === 'failed'
              ? 'Prüfe die WebGL-Unterstützung oder versuche es erneut.'
              : trying
                ? comparing
                  ? 'Wähle ein Verfahren. Die beiden anderen bleiben beim Regeln unverändert.'
                  : trying.item.text(trying.value, trying.mode)
                : displayText(text, stamp)}
          </p>
        </div>
        {trying && (
          <div className={'film-try' + (orbital ? ' orbital-views' : '')}>
            {orbital ? (
              <div className="orbital-tabs">
                {orbitalViews.map((name, k) => (
                  <button
                    type="button"
                    className="film-pill"
                    key={name}
                    aria-pressed={trying.value === k + 1}
                    onClick={() => moveTry(k + 1)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="film-track">
                <input
                  ref={trySlider}
                  type="range"
                  min={range[0]}
                  max={range[1]}
                  step={trying.item.step}
                  value={trying.value}
                  style={
                    {
                      '--done': `${((trying.value - range[0]) / (range[1] - range[0])) * 100}%`,
                    } as CSSProperties
                  }
                  aria-label={comparing ? trying.item.modes[trying.mode] : trying.item.label}
                  aria-valuetext={
                    comparing
                      ? String(trial.current[trying.mode])
                      : trying.item.text(trying.value, trying.mode)
                  }
                  onChange={(e) => moveTry(Number(e.currentTarget.value))}
                />
                <div className="film-ends" aria-hidden="true">
                  <span>{comparing ? (trying.mode === 2 ? 200 : 4) : trying.item.ends[0]}</span>
                  <span>
                    {comparing
                      ? trying.item.modes[trying.mode] + ' · ' + trial.current[trying.mode]
                      : trying.item.label}
                  </span>
                  <span>
                    {comparing
                      ? trying.mode === 2
                        ? 8000
                        : 43
                      : trying.item.id === 'helix-5'
                        ? range[1]
                        : trying.item.ends[1]}
                  </span>
                </div>
              </div>
            )}
            <div className="film-actions">
              <button
                type="button"
                className="film-pill"
                aria-label="Experiment zurücksetzen"
                title="Experiment zurücksetzen"
                onClick={() => {
                  film.current?.resetView();
                  if (comparing) trial.current = [15, 15, 2400, 0];
                  moveTry(trying.item.start(time.current));
                }}
              >
                <RotateCcw size={15} />
              </button>
              {(trying.item.id === 'buckyball-3' || trying.item.id === 'lsystem-3') && (
                <button className="film-pill" onClick={() => moveTry(1 / 3)}>
                  Genau ⅓
                </button>
              )}
              {comparing && (
                <button
                  className="film-pill"
                  onClick={() => {
                    trial.current[3] = (trial.current[3] + 1) % 8;
                    moveTry(trying.value);
                  }}
                >
                  Neue Stichprobe
                </button>
              )}
              {trying.item.modes.map((name, mode) => (
                <button
                  key={name}
                  type="button"
                  className="film-pill"
                  aria-pressed={mode === trying.mode}
                  onClick={() => {
                    cancelAnimationFrame(motion.current);
                    applyTry({
                      ...trying,
                      mode,
                      value: comparing
                        ? mode === 2
                          ? trial.current[2] / 200
                          : trial.current[mode] - 3
                        : trying.item.id === 'fourier-5'
                          ? trying.value
                          : 1,
                    });
                  }}
                >
                  {name}
                </button>
              ))}
              {FILM.id === 'alles' && (
                <button
                  className="film-pill"
                  onClick={() => onOpenModel(selectedModel(trying.value).id, time.current, false, study)}
                >
                  Modell öffnen
                </button>
              )}
              {trying.item.answer !== undefined && (
                <button
                  type="button"
                  className="film-pill"
                  onClick={() =>
                    glide(trying.value, trying.item.answer!, (value) => applyTry({ ...trying, value }))
                  }
                >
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
          <button
            className="film-skip"
            aria-label="10 Sekunden zurück"
            onClick={() => seek(time.current - 10)}
          >
            <SkipBack size={14} />
            10
          </button>
          <button
            ref={playButton}
            type="button"
            className="film-play"
            onClick={() => play(!playing)}
            aria-label={playLabel}
            title={`${playLabel} (Leertaste)`}
          >
            {playing ? (
              <Pause size={20} aria-hidden="true" />
            ) : ended ? (
              <RotateCcw size={20} aria-hidden="true" />
            ) : (
              <Play size={20} aria-hidden="true" />
            )}
          </button>
          <button
            className="film-skip"
            aria-label="10 Sekunden vor"
            onClick={() => seek(time.current + 10)}
          >
            10
            <SkipForward size={14} />
          </button>
          <div
            className="film-track"
            onPointerLeave={() => setPreviewTime(undefined)}
            onPointerMove={(e) => {
              if (e.pointerType === 'touch' || e.buttons) return;
              const r = e.currentTarget.getBoundingClientRect();
              setPreviewTime(
                Math.max(
                  0,
                  Math.min(FILM.duration - 0.01, ((e.clientX - r.left) / r.width) * FILM.duration),
                ),
              );
            }}
          >
            {previewTime !== undefined && (
              <aside
                className="film-hover"
                style={{ left: 'clamp(72px,' + (100 * previewTime) / FILM.duration + '%,100% - 72px)' }}
              >
                {spiral ? (
                  <ChapterArt index={FILM.chapters.indexOf(entryAt(FILM.chapters, previewTime))} />
                ) : (
                  <Preview id={id} time={Math.max(0.01, Math.floor(previewTime))} stillFrame />
                )}
                {clock(previewTime)} · {entryAt(FILM.chapters, previewTime).label}
              </aside>
            )}
            <input
              ref={slider}
              type="range"
              min={0}
              max={FILM.duration}
              step={0.05}
              defaultValue={0}
              aria-label="Stelle im Film"
              aria-valuetext={`${clock(stamp)}, ${FILM.chapters[chapter].label}`}
              onPointerDown={() => play(false)}
              onInput={(e) => {
                play(false);
                seek(Number(e.currentTarget.value));
              }}
            />
            <div className="film-ticks" aria-hidden="true">
              {FILM.chapters.map((c) => (
                <i key={c.from} style={{ left: (c.from / FILM.duration) * 100 + '%' }} />
              ))}
              {TRIES.map((item) => (
                <b
                  key={item.id}
                  style={{
                    left: (item.from / FILM.duration) * 100 + '%',
                    width: ((item.to - item.from) / FILM.duration) * 100 + '%',
                  }}
                />
              ))}
            </div>
            <div className="film-meta">
              <span>{FILM.chapters[chapter].label}</span>
              <span>
                {clock(stamp)} / {clock(FILM.duration)}
              </span>
            </div>
          </div>
        </div>
      </div>
      {menu && (
        <dialog className="film-drawer" ref={drawer} onCancel={() => setMenu(undefined)}>
          <header>
            <h2>{menu === 'chapters' ? 'Kapitel' : menu === 'text' ? 'Transkript' : 'Einstellungen'}</h2>
            <button onClick={() => setMenu(undefined)} aria-label="Menü schließen">
              <X />
            </button>
          </header>
          {menu === 'chapters' ? (
            <>
              <p>
                {FILM.title} · {clock(FILM.duration)}
                <br />
                Türkise Abschnitte markieren Experimente.
              </p>
              <button
                className="film-row"
                onClick={() => {
                  chapterStops(chapter).forEach((q) => progress.current.delete(q.at));
                  pauseSeek(current.from);
                  play(true);
                }}
              >
                <RotateCcw size={18} />
                Kapitel wiederholen
              </button>
              {FILM.chapters.map((c, i) => (
                <button
                  className="film-row"
                  key={c.label}
                  aria-current={i === chapter ? 'step' : undefined}
                  onClick={() => pauseSeek(c.from)}
                >
                  {spiral ? (
                    <ChapterArt index={i} />
                  ) : (
                    <Preview
                      id={id}
                      time={c.from + ((FILM.chapters[i + 1]?.from ?? FILM.duration) - c.from) * 0.54}
                      stillFrame
                    />
                  )}
                  <div>
                    {c.label}
                    <small>
                      {done(i) ? '✓ Gelöst · ' : ''}
                      {TRIES.some(
                        (x) => x.from >= c.from && x.from < (FILM.chapters[i + 1]?.from ?? FILM.duration),
                      )
                        ? 'Experiment · '
                        : ''}
                      {c.model?.name}
                    </small>
                    {chapterStops(i).map((q) => (
                      <small key={q.at}>{q.ask}</small>
                    ))}
                  </div>
                  <span>{clock(c.from)}</span>
                </button>
              ))}
              <h3>Experimente</h3>
              {TRIES.map((item) => (
                <button
                  className="film-row"
                  key={item.id}
                  onClick={() => {
                    setMenu(undefined);
                    openTry(item);
                  }}
                >
                  {!spiral
                    ? item.button
                    : item.id === 'arme'
                      ? 'Arme zählen'
                      : item.id[0].toUpperCase() + item.id.slice(1)}
                  <span>{clock(item.from)}</span>
                </button>
              ))}
            </>
          ) : menu === 'text' ? (
            <>
              <button className="film-row" onClick={() => setMenu('settings')}>
                ← Einstellungen
              </button>
              {transcript.map((c) => (
                <button key={c.from} className="film-line" onClick={() => pauseSeek(c.from)}>
                  <b>
                    {clock(c.from)} · {c.title}
                  </b>
                  {displayText(c.body, c.from)}
                </button>
              ))}
            </>
          ) : (
            <>
              <label className="film-row">
                Erklärung
                <select value={detail} onChange={(e) => setDetail(e.target.value)}>
                  {['Entdecken', 'Verstehen', 'Vertiefen'].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <p>
                {spiral
                  ? detail === 'Verstehen'
                    ? transcript.find((c) => c.from === current.from)?.body
                    : spiralNotes[chapter][detail === 'Entdecken' ? 1 : 2]
                  : lesson
                    ? detail === 'Vertiefen'
                      ? lesson[3]
                      : detail === 'Entdecken'
                        ? lesson[2]
                        : transcript[chapter * 3].body
                    : 'Beobachtung, Frage und Auflösung im Film.'}
              </p>
              <button className="film-row" onClick={switchMode}>
                Lernmodus<span>{study ? 'An' : 'Aus'}</span>
              </button>
              <p>
                Im Lernmodus gibt es {stops.length} Denkpausen. Bei 0,6× dauert der Film{' '}
                {clock(FILM.duration / 0.6)} Minuten zuzüglich deiner Antworten.
              </p>
              <label className="film-row">
                Tempo
                <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
                  {[0.5, 0.6, 0.75, 1, 1.5].map((x) => (
                    <option key={x} value={x}>
                      {String(x).replace('.', ',')}×
                    </option>
                  ))}
                </select>
              </label>
              <button className="film-row" onClick={() => setCaptions(!captions)}>
                Untertitel<span>{captions ? 'An' : 'Aus'}</span>
              </button>
              <button className="film-row" onClick={() => setReduced(!reduced)}>
                Weniger Bewegung<span>{reduced ? 'An' : 'Aus'}</span>
              </button>
              <button className="film-row" onClick={() => setMenu('text')}>
                Transkript öffnen
              </button>
              <button className="film-row" onClick={share}>
                Link zur Filmstelle kopieren
                <Link size={16} />
              </button>
              <p role="status">{copied}</p>
              <p>
                Ziehe das Bild zum Drehen. Leertaste für Start und Pause, Pfeiltasten für Kapitel. Mit Esc
                verlässt du den Film.
              </p>
            </>
          )}
        </dialog>
      )}
    </section>
  );
}
