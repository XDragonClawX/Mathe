import { lazy, memo, Suspense } from 'react';
import type { PatternId } from '../patterns/types';

interface Props {
  formula: string;
  /** Modell, dessen Eingabe und Ausgabe farbig gesetzt werden */
  model?: PatternId;
  className?: string;
  style?: React.CSSProperties;
}

function PlainFormula({ formula, className, style }: Props) {
  return <span className={`math-formula ${className ?? ''}`} style={style} role="math">{formula}</span>;
}

// Keep formulas readable while the typesetter loads or when the chunk is offline.
const Typeset = lazy(() => import('./TypesetFormula').catch(() => ({ default: PlainFormula })));

export const MathFormula = memo(function MathFormula(props: Props) {
  return <Suspense fallback={<PlainFormula {...props}/>}><Typeset {...props}/></Suspense>;
});
