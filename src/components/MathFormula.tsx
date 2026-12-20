import { memo, useMemo } from 'react';
import katex from 'katex';
import { formulaParts } from '../utils/mathTex';

const cache = new Map<string, string>();

function render(tex: string): string | null {
  const hit = cache.get(tex);
  if (hit !== undefined) return hit;
  try {
    const html = katex.renderToString(tex, { throwOnError: true, strict: 'ignore', output: 'html' });
    if (cache.size > 400) cache.clear();
    cache.set(tex, html);
    return html;
  } catch {
    return null;
  }
}

interface Props {
  formula: string;
  className?: string;
  style?: React.CSSProperties;
}

/** Setzt eine Formelzeile wie im Schulbuch. Teile, die KaTeX nicht kennt, bleiben Klartext. */
function MathFormulaInner({ formula, className, style }: Props) {
  const parts = useMemo(() => formulaParts(formula).map(p => ({ ...p, html: p.tex ? render(p.tex) : null })), [formula]);
  return (
    <span className={`math-formula${className ? ` ${className}` : ''}`} style={style} aria-label={formula} role="math">
      {parts.map((p, i) =>
        p.html
          ? <span key={i} className="math-part" aria-hidden="true" dangerouslySetInnerHTML={{ __html: p.html }}/>
          : <span key={i} className="math-part math-plain" aria-hidden="true">{p.text}</span>,
      )}
    </span>
  );
}

export const MathFormula = memo(MathFormulaInner);
