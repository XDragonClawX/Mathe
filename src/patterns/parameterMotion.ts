import type { ParamDef } from './schema';

const PERIOD_MS = 12_000;
export interface Motion {
  start: number;
  phase: number;
  last: number;
}

export function startMotion(param: ParamDef, value: number, now: number): Motion {
  const u = Math.min(1, Math.max(0, (value - param.min) / (param.max - param.min)));
  return { start: now, phase: Math.acos(1 - 2 * u), last: value };
}

/** Alle Regler zum selben Zeitpunkt auswerten. Nur geänderte Schritte melden. */
export function advanceMotions(
  params: readonly ParamDef[],
  running: ReadonlyMap<string, Motion>,
  now: number
): Record<string, number> | null {
  let changes: Record<string, number> | null = null;
  for (const param of params) {
    const run = running.get(param.key);
    if (!run) continue;
    const angle = run.phase + ((now - run.start) / PERIOD_MS) * Math.PI * 2;
    const raw = param.min + (param.max - param.min) * 0.5 * (1 - Math.cos(angle));
    const stepped = param.step > 0
      ? param.min + Math.round((raw - param.min) / param.step) * param.step
      : raw;
    const value = Math.min(param.max, Math.max(param.min, Number(stepped.toFixed(6))));
    if (value === run.last) continue;
    run.last = value;
    (changes ??= {})[param.key] = value;
  }
  return changes;
}
