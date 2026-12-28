import type { PatternId } from '../patterns/types';

/** Ein Film ist eine Fahrt, deren Bild nur von der Filmzeit abhängt. So lässt er sich in beide Richtungen spulen. */
export interface FilmChapter {
  label: string;
  /** Beginn in Sekunden */
  from: number;
  /** Modell der App, das dieselbe Form zeigt */
  model?: { id: PatternId; name: string };
}

export interface FilmCaption {
  from: number;
  title: string;
  text: string | ((time: number) => string);
}

/** Farbe des Lichtscheins hinter der Form, zwischen den Einträgen fließend */
export interface FilmMood {
  from: number;
  color: string;
}

export interface FilmDef {
  id: string;
  title: string;
  /** Sekunden */
  duration: number;
  chapters: FilmChapter[];
  captions: FilmCaption[];
  moods: FilmMood[];
}

/** Der jeweils letzte Eintrag, der schon begonnen hat */
export function entryAt<T extends { from: number }>(entries: T[], time: number): T {
  let found = entries[0];
  for (const entry of entries) if (entry.from <= time) found = entry;
  return found;
}

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** 0 vor `a`, 1 nach `b`, dazwischen gleichmäßig */
export const linear = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));

/** Wie `linear`, aber mit weichem Anfang und Ende */
export function ramp(t: number, a: number, b: number): number {
  const x = linear(t, a, b);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** Einblenden zwischen a und b, ausblenden zwischen c und d */
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  ramp(t, a, b) * (1 - ramp(t, c, d));

export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
