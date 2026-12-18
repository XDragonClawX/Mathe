export type CalloutTextValue = string | ((v: Record<string, number>) => string);

export interface CalloutSpec {
  id: string;
  /** Local/world 3D anchor point attached to a landmark on the sculpture */
  anchor: (v: Record<string, number>) => [number, number, number];
  /** Screen-space box offset relative to viewport center-quadrant side */
  side: 'left' | 'right';
  /** Vertical anchor band in viewport percent (keeps clear of header & dock) */
  slotY: number;
  /** Title line (plain concise German) */
  label: string;
  /** Primary numeric / formula readout */
  value: (v: Record<string, number>) => string;
  /** Quiet explanatory subline */
  detail: (v: Record<string, number>) => string;
  /** Optional landmark-specific formula or relation shown when expanded */
  subFormula?: CalloutTextValue;
  /** Unique, landmark- and model-specific German explanation shown when expanded */
  note: CalloutTextValue;
}

export const fmt = (n: number, dec = 2) => n.toFixed(dec).replace('.', ',');

export function resolveCalloutText(
  text: CalloutTextValue | undefined,
  values: Record<string, number>
): string | undefined {
  if (text === undefined) return undefined;
  return typeof text === 'function' ? text(values) : text;
}
