import { FORMULA_ROLES } from '../patterns/formulaRoles';
import type { PatternId } from '../patterns/types';

/** Erklärt die beiden festen Farben. Erscheint nur bei Modellen mit Eingabe und Ausgabe. */
export function RoleLegend({ id }: { id: PatternId }) {
  const roles = FORMULA_ROLES[id];
  if (!roles) return null;
  return (
    <p className="role-legend">
      <span className="role-in">Eingabe: {roles.inName}</span>
      <span className="role-out">Ausgabe: {roles.outName}</span>
    </p>
  );
}
