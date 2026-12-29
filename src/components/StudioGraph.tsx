import { num, reading, type StudioId } from '../patterns/studio';

const teal = '#76e0d1',
  gold = '#ffc978',
  violet = '#c4a4ff';
const seq = (length: number) => Array.from({ length }, (_, i) => i);
const path = (d: string, color = teal, width = 3) => (
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
);
const dot = (cx: number, cy: number, color = gold) => (
  <circle cx={cx} cy={cy} r="5.5" fill={color} stroke="#102333" strokeWidth="2" />
);

function Wheel({ n }: { n: number }) {
  const x = 58 + Math.PI * 0.94 * n;
  return (
    <>
      {path('M 28 184 H 398', '#547183', 1)}
      {seq(4).map((i) => (
        <g key={i} transform={'translate(' + (58 + i * 94) + ' 184)'}>
          {path('M0 0v9', '#b4c8d6', 2)}
          <text y="31">{i} m</text>
        </g>
      ))}
      {path('M58 184 H' + x, gold, 5)}
      <g transform={'translate(' + x + ' 137) rotate(' + n * 3.6 + ')'}>
        <circle r="47" fill="#163943" stroke={teal} strokeWidth="3" />
        {seq(6).map((i) => (
          <path key={i} d="M0 0V47" transform={'rotate(' + i * 60 + ')'} stroke="#56828b" />
        ))}
        {path('M0 0V47', gold)}
        {dot(0, 47)}
        {dot(0, 0, teal)}
      </g>
      <text x="210" y="260" fill={gold}>
        Strecke pro Runde · π × 1 m
      </text>
    </>
  );
}

function Seeds({ n }: { n: number }) {
  return (
    <g transform="translate(210 150)">
      {[50, 95, 140].map((r) => (
        <circle key={r} r={r} fill="none" stroke="#264150" strokeDasharray="3 5" />
      ))}
      {seq(240).map((i) => {
        const a = (i * n * Math.PI) / 180,
          r = Math.sqrt(i + 1) * 8.8;
        return (
          <circle
            key={i}
            cx={r * Math.cos(a)}
            cy={-r * Math.sin(a)}
            r={i < 8 ? 4.7 : 3.6}
            fill={i < 8 ? gold : teal}
            opacity={i < 8 ? 1 : 0.98 - i / 720}
          />
        );
      })}
    </g>
  );
}

function Axes({ id, n }: { id: StudioId; n: number }) {
  const bike = id === 'linear2d',
    bowl = id === 'parabola2d';
  const [ox, oy, sx, sy] = bike ? [43, 258, 104, 24] : bowl ? [210, 215, 42, 38] : [127, 150, 99, 99];
  const x = (t: number) => ox + t * sx,
    y = (v: number) => oy - v * sy;
  const f = (t: number) => (bike ? n * t + 3 : bowl ? (t - n) ** 2 - 1 : Math.sin(t));
  const xTicks = bike ? [0, 1, 2, 3] : bowl ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-1, 0, 1, 2];
  const yTicks = bike ? [1, 2, 3, 4, 5, 6, 7, 8, 9] : bowl ? [-1, 1, 2, 3, 4] : [-1, 1];
  const curve = seq(421)
    .map((i) => [(i - ox) / sx, i])
    .filter(([t]) => !bike || t >= 0)
    .map(([t, i], j) => (j ? 'L' : 'M') + i + ' ' + y(f(t)))
    .join(' ');
  return (
    <>
      {xTicks.map((t) => (
        <g key={t}>
          {path('M' + x(t) + ' 18V273', '#23394a', 1)}
          <text x={x(t) - (t === 0 ? 12 : 0)} y={oy + 20}>
            {t}
          </text>
        </g>
      ))}
      {yTicks.map((v) => (
        <g key={v}>
          {path('M15 ' + y(v) + 'H401', '#23394a', 1)}
          <text x={ox - 19} y={y(v) + 5}>
            {v}
          </text>
        </g>
      ))}
      {path('M15 ' + oy + 'H401 M' + ox + ' 15V274', '#7592a5', 1.3)}
      <text x={ox + 18} y="21">
        {bike ? '€' : 'y'}
      </text>
      <text x="391" y={oy - 10}>
        {bike ? 'Std.' : 'x'}
      </text>
      {!bike && !bowl && (
        <path
          d={'M0 ' + y(-ox / sx) + 'L300 ' + y((300 - ox) / sx)}
          stroke={violet}
          strokeWidth="2"
          strokeDasharray="6 5"
        />
      )}
      {path(curve)}
      {bike ? (
        <>
          {path('M' + ox + ' ' + y(3) + 'H' + x(2) + 'V' + y(f(2)), gold, 2)}
          {dot(ox, y(3), teal)}
          {dot(x(2), y(f(2)))}
          <text x={x(2)} y={y(f(2)) - 15} fill={gold}>
            {num(f(2))} €
          </text>
        </>
      ) : bowl ? (
        <>
          <path d={'M' + x(n) + ' 20V254'} stroke={gold} strokeDasharray="4 5" />
          {dot(x(n), y(-1))}
          <text x={x(n)} y="282" fill={gold}>
            S({num(n)} | −1)
          </text>
        </>
      ) : (
        <>
          {path(
            'M0 ' + y(((-ox / sx) * f(n)) / n) + 'L400 ' + y((((400 - ox) / sx) * f(n)) / n),
            gold,
            2,
          )}
          {dot(ox, oy)}
          {dot(x(n), y(f(n)))}
          <text x={x(n) + 17} y={y(f(n)) - 12} fill={gold}>
            B
          </text>
        </>
      )}
    </>
  );
}
export function StudioGraph({ id, n }: { id: StudioId; n: number }) {
  const [formula, summary] = reading(id, n);
  return (
    <figure>
      <svg viewBox="0 0 420 300" role="img" aria-label={summary}>
        {id === 'piRoll' ? (
          <Wheel n={n} />
        ) : id === 'fibonacci' ? (
          <Seeds n={n} />
        ) : (
          <Axes id={id} n={n} />
        )}
      </svg>
      <figcaption>
        <strong>{formula}</strong>
        <span>{summary}</span>
      </figcaption>
    </figure>
  );
}
