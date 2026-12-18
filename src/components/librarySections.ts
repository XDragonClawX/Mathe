import { Compass, LayoutGrid, CircleHelp } from 'lucide-react';

export const LIBRARY_SECTIONS = [
  { id: 'models', label: 'Modelle', icon: LayoutGrid },
  { id: 'questions', label: 'Fragen', icon: CircleHelp },
  { id: 'tours', label: 'Reisen', icon: Compass },
] as const;

export type LibrarySection = (typeof LIBRARY_SECTIONS)[number]['id'];
