/** Filme haben eine eigene Adresse. `?t=46` öffnet sie angehalten an dieser Stelle. */
const FILM_HASH = '#/film/punkt-zur-galaxie';

export const filmHash = (time?: number) =>
  time === undefined ? FILM_HASH : `${FILM_HASH}?t=${Math.round(time * 100) / 100}`;

export const isFilmHash = (hash: string) => hash.startsWith('#/film/');

export function filmTime(hash: string): number | undefined {
  const match = /^#\/film\/[^?]*\?t=(\d+(?:\.\d+)?)$/.exec(hash);
  return match ? Number(match[1]) : undefined;
}
