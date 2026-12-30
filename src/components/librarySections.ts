/** Umschalter in „Entdecken“. Die Reisen öffnen sich über „Lernen“. */
export const LIBRARY_SECTIONS = [
  { id: 'models', label: 'Modelle' },
  { id: 'questions', label: 'Fragen' },
] as const;

export type LibrarySection = (typeof LIBRARY_SECTIONS)[number]['id'] | 'tours';
