/** Direkte Links halten an der angegebenen Filmsekunde an. */
const FILM_HASH = '#/film/punkt-zur-galaxie';

export const filmHash = (time?: number, study = false) => {
  const params = new URLSearchParams();
  if (time !== undefined) params.set('t', String(Math.round(time * 100) / 100));
  if (study) params.set('lernen', '1');
  return FILM_HASH + (params.size ? '?' + params.toString() : '');
};
export const isFilmHash = (hash: string) => hash.startsWith('#/film/');
function options(hash: string) {
  return new URLSearchParams(isFilmHash(hash) ? hash.split('?')[1] : '');
}
export const filmStudy = (hash: string) => options(hash).get('lernen') === '1';
export function filmTime(hash: string): number | undefined {
  const raw = options(hash).get('t') ?? '';
  return /^\d+(?:\.\d+)?$/.test(raw) && Number.isFinite(Number(raw)) ? Number(raw) : undefined;
}
