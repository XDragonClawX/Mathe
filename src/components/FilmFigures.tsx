import { GOLDEN_GROWTH, SQUARE_SIDES } from '../films/fibonacciSquares';
import { GALAXY_GROWTH, STORM_GROWTH, SHELL_GROWTH, perTurn } from '../films/growth';
import { mix, ramp, pulse } from '../films/types';

const tau = 2 * Math.PI;
const fmt = (n: number, d = 2) =>
  n.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const colors = ['#ffd17f', '#dcb2ff', '#80e6da', '#9fbaff'];
const curves = [GOLDEN_GROWTH, SHELL_GROWTH, STORM_GROWTH, GALAXY_GROWTH];
const angles = [120, 135, (360 * (3 - Math.sqrt(5))) / 2, 144];

function curve(b: number, n = 170) {
  return Array.from({ length: n }, (_, i) => {
    const a = -(1 - i / (n - 1)) * tau * 2.7;
    const r = 6.5 * Math.exp(b * (a + tau));
    return [r * Math.cos(a), -r * Math.sin(a)].map((x) => x.toFixed(2)).join(',');
  }).join(' ');
}

function Seeds({ angle }: { angle: number }) {
  return (
    <svg viewBox="-54 -54 108 108" aria-hidden="true">
      {Array.from({ length: 110 }, (_, i) => {
        const a = (i * angle * Math.PI) / 180,
          r = 4.5 * Math.sqrt(i + 1);
        return (
          <circle
            key={i}
            cx={r * Math.cos(a)}
            cy={-r * Math.sin(a)}
            r={1.75}
            fill={i < 4 ? '#ffe9bf' : 'currentColor'}
          />
        );
      })}
    </svg>
  );
}

export function ChapterArt({ index }: { index: number }) {
  const tint = colors[index % 4];
  if (index === 3) return <Seeds angle={angles[2]} />;
  return (
    <svg viewBox="-54 -54 108 108" fill="none" stroke={tint} strokeWidth="2" aria-hidden="true">
      {index === 0 ? (
        <circle r="7" fill={tint} />
      ) : index === 1 ? (
        <>
          <rect x="-45" y="-28" width="90" height="56" />
          <path d="M11 -28V28M11 6H45M24 6V28" />
        </>
      ) : index === 6 ? (
        <>
          <circle r="42" />
          {[14, 30].map((r) => (
            <g key={r}>
              <ellipse rx={r} ry="42" />
              <ellipse ry={r} rx="42" />
            </g>
          ))}
        </>
      ) : index === 9 ? (
        <Rosette />
      ) : (
        Array.from({ length: index === 7 ? 2 : index === 5 ? 3 : index === 8 ? 4 : 1 }, (_, i) => (
          <polyline
            key={i}
            points={curve(
              curves[index === 4 ? 1 : index === 5 ? 2 : index === 7 ? 3 : index === 8 ? i : 0],
              68,
            )}
            transform={'rotate(' + i * (index === 7 ? 180 : index === 5 ? 120 : 90) + ')'}
          />
        ))
      )}
    </svg>
  );
}
function Rosette() {
  return (
    <>
      {Array.from({ length: 13 }, (_, i) => (
        <ellipse key={i} cy="-20" rx="14" ry="25" transform={'rotate(' + (i * 360) / 13 + ')'} />
      ))}
    </>
  );
}
export function FilmFigures({ t, reduced, compare }: { t: number; reduced: boolean; compare?: number }) {
  if (t >= 26.9 && t < 32)
    return (
      <div className="ff-ratios" style={{ opacity: pulse(t, 26.9, 27.3, 31.6, 32) }}>
        {SQUARE_SIDES.slice(2).map((v, i) => {
          const n = v + SQUARE_SIDES[i + 1];
          return (
            <span key={v} style={{ opacity: reduced ? 1 : ramp(t, 27 + i * 0.36, 27.4 + i * 0.36) }}>
              {n} / {v} <b>{fmt(n / v, 3)}</b>
            </span>
          );
        })}
      </div>
    );
  if (t >= 44 && t < 48)
    return (
      <div className="ff-angle">
        <svg viewBox="-55 -55 110 110" fill="none" stroke="#ffe2a1" strokeWidth="1.2">
          <path d="M47 0H0L-34.66 -31.75" />
          <path
            d="M30 0A30 30 0 0 0 -22.12 -20.27"
            pathLength="1"
            strokeDasharray="1"
            strokeDashoffset={reduced ? 0 : 1 - ramp(t, 44, 45.7)}
          />
          <circle r="3" cx="47" fill="#ffcf72" />
          <circle r="3" cx="-34.66" cy="-31.75" fill="#80e6da" />
        </svg>
        <b>≈ 137,508°</b>
      </div>
    );
  if (t >= 48 && t < 51)
    return (
      <div className="ff-grid" style={{ opacity: pulse(t, 48, 48.22, 50.75, 51) }}>
        {angles.map((a, i) => (
          <div key={a} style={{ color: colors[i] }}>
            <Seeds angle={a} />
            <b>
              {i === 2 ? '≈ ' : ''}
              {fmt(a, i === 2 ? 3 : 0)}°
            </b>
            <span>{['3 Speichen', '8 Speichen', 'Goldener Winkel', '5 Speichen'][i]}</span>
          </div>
        ))}
      </div>
    );
  if (t >= 129 && t < 144.7) {
    const k = reduced ? (t >= 140 ? 1 : 0) : ramp(t, 135, 140);
    return (
      <div className="ff-grid ff-compare" style={{ opacity: pulse(t, 129, 130, 143.7, 144.7) }}>
        {curves.map((b, i) => {
          const rate = compare === undefined ? mix(b, GOLDEN_GROWTH, k) : i === 1 ? compare : b;
          return (
            <div key={i} style={{ color: colors[i] }}>
              <b>{['Goldene Spirale', 'Schale', 'Sturm', 'Galaxie'][i]}</b>
              <svg viewBox="-51 -51 102 102" fill="none" stroke="currentColor">
                {[15, 30, 46].map((r) => (
                  <circle key={r} r={r} opacity=".22" strokeDasharray="1 2" />
                ))}
                <path d="M-46 0H46M0 -46V46" opacity=".24" strokeWidth=".6" />
                <polyline points={curve(rate)} strokeWidth="1.65" strokeLinecap="round" />
                <path d="M0 0H47" strokeDasharray="2 2" opacity=".8" />
                <circle r="6.5" opacity=".55" />
                {[6.5, 6.5 * perTurn(rate)].map((r) => (
                  <circle key={r} cx={r} r="1.8" fill="currentColor" />
                ))}
              </svg>
              <span>b ≈ {fmt(rate, 3)}</span>
              <b>× {fmt(perTurn(rate))}</b>
            </div>
          );
        })}
        <strong>r(θ) = a · exp(bθ)</strong>
      </div>
    );
  }
  if (t >= 144 && t < 150)
    return (
      <div className="ff-logo">
        <svg viewBox="-60 -60 120 120" stroke="#85ebdf" strokeWidth=".85" fill="none">
          <g opacity={ramp(t, 146.8, 148.5)}>
            <Rosette />
          </g>
          {Array.from({ length: 260 }, (_, i) => {
            const a = (i * tau) / 13,
              q = (Math.floor(i / 13) * tau) / 20;
            const k = ramp(t, 145.9, 147.9),
              r = reduced ? 0 : (1 - ramp(t, 144, 146)) * 54 * Math.exp(-0.15 * (i % 20));
            const x = 14 * Math.cos(q),
              y = 25 * Math.sin(q) - 20;
            return (
              <circle
                key={i}
                cx={r * Math.cos(i) + k * (x * Math.cos(a) - y * Math.sin(a))}
                cy={r * Math.sin(i) + k * (x * Math.sin(a) + y * Math.cos(a))}
                r=".62"
                stroke="none"
                fill="#ffe4a8"
                opacity={pulse(t, 144, 144.6, 147.5, 149)}
              />
            );
          })}
        </svg>
      </div>
    );
  return null;
}
