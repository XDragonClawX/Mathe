import { useEffect, useRef, useState } from 'react';
import { Clapperboard, Play, X, GraduationCap, ChevronDown } from 'lucide-react';
import { library, position, historyKey } from '../films/library';
import { sceneTime, paths } from '../films/reference';
import { draw } from '../films/scenes/drawing';
import './library.css';

const clock = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export function Preview({
  id,
  time,
  stillFrame = false,
}: {
  id: string;
  time: number;
  stillFrame?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!,
      ctx = canvas.getContext('2d')!;
    if (!ctx) return;
    let frame = 0,
      last = 0,
      elapsed = 0;
    const still = stillFrame || matchMedia('(prefers-reduced-motion: reduce)').matches;
    function render(now: number) {
      if (now - last > 65 || !last) {
        elapsed += Math.min(90, now - last) / 1000;
        last = now;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 800, 330);
        const scale = id === 'kreis-zur-welle' || id === 'bewegung' ? 158 : 139;
        ctx.setTransform(scale, 0, 0, -scale, 400, 165);
        ctx.lineWidth = stillFrame ? 0.032 : 0.012;
        ctx.lineCap = 'round';
        if (time) {
          draw(
            {
              line([x, y], [a, b], c) {
                ctx.strokeStyle = '#' + c.toString(16);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(a, b);
                ctx.stroke();
              },
              dot([x, y], c) {
                ctx.fillStyle = '#' + c.toString(16);
                ctx.beginPath();
                ctx.arc(x, y, 0.032, 0, 7);
                ctx.fill();
              },
            },
            id,
            stillFrame ? sceneTime(id, time) : time + 3 * Math.sin(elapsed * 0.29),
          );
        } else {
          for (let j = 0; j < 620; j++) {
            const a = j * 2.399963 + elapsed * 0.12,
              r = Math.sqrt(j / 620) * 1.06;
            ctx.fillStyle = j % 3 ? '#ffc980' : '#69dfd3';
            ctx.beginPath();
            ctx.arc(r * Math.cos(a), r * Math.sin(a), 0.017, 0, 7);
            ctx.fill();
          }
        }
      }
      if (!still) frame = requestAnimationFrame(render);
    }
    const observer = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) render(performance.now());
    });
    observer.observe(canvas);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [id, time, stillFrame]);
  return <canvas aria-hidden ref={ref} width="800" height="330" />;
}
const recent = 'Filme 06–10',
  last = 'Filme 11–17';
let currentFilter = 'Alle';
function route(tag: string) {
  return paths[tag]?.map((id) => library.find((item) => item.film.id === id)!) ?? library;
}
export function nextFilm(id: string) {
  const list = route(currentFilter);
  const index = list.findIndex((item) => item.film.id === id);
  return list[(index + 1) % list.length].film;
}
export default function FilmLibrary({
  onStart,
  onClose,
}: {
  onStart: (id: string, t?: number, study?: boolean, resume?: boolean) => void;
  onClose: () => void;
}) {
  const [tag, setTag] = useState(currentFilter);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="cinema"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      aria-labelledby="cinemaTitle"
    >
      <div className="cinema-inner">
        <header>
          <span>
            <Clapperboard size={19} /> PhiRaum &nbsp; / &nbsp; Filmbibliothek
          </span>
          <button aria-label="Filmbibliothek schließen" onClick={onClose}>
            <X size={21} />
          </button>
        </header>
        <h1 id="cinemaTitle">
          Mathematik in <em>Bewegung</em>
        </h1>
        <p>
          Wähle einen Film oder starte den Lernmodus mit Denkpausen. Du kannst jedes Drahtgitter drehen.
        </p>
        <nav aria-label="Filmthemen">
          {['Alle', recent, last, 'Zahlen', 'Geometrie', 'Physik', 'Natur', 'Kosmos', 'Analysis'].map(
            (t) => (
              <button
                key={t}
                aria-pressed={t === tag}
                onClick={() => {
                  currentFilter = t;
                  setTag(t);
                }}
              >
                {t}
              </button>
            ),
          )}
          <select
            aria-label="Lernweg"
            className="cinema-route"
            value={paths[tag] ? tag : ''}
            onChange={(event) => {
              currentFilter = event.target.value || 'Alle';
              setTag(currentFilter);
            }}
          >
            <option value="">Lernwege</option>
            {Object.keys(paths).map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </nav>
        <div className="cinema-grid">
          {route(tag).map((item) => {
            const { film, tags, level, preview, stops } = item,
              i = library.indexOf(item);
            if (
              tag === last
                ? i < 10 || i >= 17
                : tag === recent
                  ? i < 5 || i >= 10
                  : !paths[tag] && tag !== 'Alle' && !tags.includes(tag)
            )
              return null;
            let solved = 0;
            try {
              solved = stops.filter(
                (q) => localStorage.getItem(historyKey(film.id) + ':quiz:' + q.at) === '1',
              ).length;
            } catch {
              /* Privater Modus */
            }
            const t = position(film.id),
              resume = t >= 1 && t < film.duration;
            return (
              <article key={film.id}>
                <button
                  className="cinema-art"
                  onClick={() => onStart(film.id, resume ? t : undefined, false, resume)}
                  aria-label={(resume ? 'Fortsetzen: ' : 'Abspielen: ') + film.title}
                >
                  <Preview id={film.id} time={preview} />
                  <span>{preview ? String(i + 1).padStart(2, '0') : 'Original'}</span>
                  <b>{clock(film.duration)}</b>
                  <i style={{ width: Math.min(100, (t / film.duration) * 100) + '%' }} />
                </button>
                <section>
                  <small>
                    {level} &nbsp; · &nbsp; {film.id === 'alles' ? 'Finale' : tags.join(' / ')}
                  </small>
                  <h2>{film.title.split(' – ')[0]}</h2>
                  <div>
                    <button onClick={() => onStart(film.id, resume ? t : undefined, false, resume)}>
                      <Play size={14} fill="currentColor" />
                      {resume ? 'Weiter bei ' + clock(t) : t ? 'Nochmal' : 'Ansehen'}
                    </button>
                    <button onClick={() => onStart(film.id, undefined, true)}>
                      <GraduationCap size={17} />
                      Lernmodus
                    </button>
                  </div>
                  <details>
                    <summary>
                      {film.chapters.length} Kapitel{' '}
                      {solved > 0 && (
                        <span>
                          {solved}/{stops.length} gelöst
                        </span>
                      )}
                      <ChevronDown size={16} />
                    </summary>
                    {film.chapters.map((c) => (
                      <button key={c.from} onClick={() => onStart(film.id, c.from)}>
                        <time>{clock(c.from)}</time>
                        {c.label}
                      </button>
                    ))}
                  </details>
                </section>
              </article>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
