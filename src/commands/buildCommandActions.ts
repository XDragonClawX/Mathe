import type { CommandAction } from '../components/CommandPalette';

/** Was die Befehle für ihre Beschriftung wissen müssen */
export interface CommandState {
  playing: boolean;
  soundEnabled: boolean;
  is2D: boolean;
  has2DAnalysis: boolean;
  showTangent: boolean;
  showIntegral: boolean;
  wireframe: boolean;
  axesVisible: boolean;
  clippingEnabled: boolean;
  autoOrbit: boolean;
  measuring: boolean;
  glowEnabled: boolean;
  calloutsVisible: boolean;
  valuesOpen: boolean;
}

export interface CommandHandlers {
  handleTogglePlaying: () => void;
  handleToggleSound: () => void;
  handleResetCamera: () => void;
  handleResetGrowth: () => void;
  handleToggleTangent: () => void;
  handleToggleIntegral: () => void;
  handleToggleWireframe: () => void;
  handleToggleAxes: () => void;
  handleToggleClipping: () => void;
  handleToggleAutoOrbit: () => void;
  handleToggleMeasure: () => void;
  handleToggleGlow: () => void;
  handleToggleCallouts: () => void;
  toggleValues: () => void;
  toggleModelMenu: () => void;
  openLearn: () => void;
  openFilm: () => void;
  showShortcuts: () => void;
}

/** Befehle der Schnellsuche (Strg+K), abhängig vom aktuellen Zustand. */
export function buildCommandActions(
  st: CommandState,
  a: CommandHandlers
): CommandAction[] {
  const list: CommandAction[] = [
    {
      id: 'toggle-play',
      label: st.playing ? 'Animation pausieren' : 'Animation starten',
      detail: 'Zeitentwicklung der Szene umschalten',
      shortcut: 'Leertaste',
      keywords: 'play pause start stopp animation',
      run: a.handleTogglePlaying,
    },
    {
      id: 'toggle-sound',
      label: st.soundEnabled ? 'Klang ausschalten' : 'Klang einschalten',
      detail: 'Mathematische Sonifikation der Parameter',
      shortcut: 'M',
      keywords: 'ton musik audio sound stumm',
      run: a.handleToggleSound,
    },
    {
      id: 'reset-camera',
      label: st.is2D ? '2D-Ansicht zentrieren' : 'Kamera zentrieren',
      detail: 'Auf die Standardperspektive zurücksetzen',
      shortcut: 'R',
      keywords: 'kamera reset zentrieren fokus ansicht',
      run: a.handleResetCamera,
    },
  ];
  if (st.is2D) {
    if (st.has2DAnalysis) {
      list.push(
        {
          id: 'toggle-tangent',
          label: st.showTangent
            ? 'Tangente & Ableitung ausblenden'
            : 'Tangente & Ableitung anzeigen',
          detail: 'Steigung f′(x) und Tangente live an der Kurve bewegen',
          shortcut: 'T',
          keywords: 'tangente ableitung steigung differential kurve 2d',
          run: a.handleToggleTangent,
        },
        {
          id: 'toggle-integral',
          label: st.showIntegral
            ? 'Fläche / Integral ausblenden'
            : 'Fläche / Integral hervorheben',
          detail: 'Bestimmtes Integral ∫ f(x) dx mit ziehbaren Grenzen a und b',
          shortcut: 'I',
          keywords: 'integral fläche stammfunktion grenzen 2d',
          run: a.handleToggleIntegral,
        }
      );
    }
    list.push({
      id: 'reset-2d-growth',
      label: 'Wachstum & Winkel zurücksetzen (t = 0)',
      detail: '2D-Fortschritt und Kamera-Zoom neu starten',
      keywords: 'reset 2d wachstum t=0 neu starten',
      run: a.handleResetGrowth,
    });
  } else {
    list.push(
      {
        id: 'toggle-wireframe',
        label: st.wireframe ? 'Drahtgitter ausschalten' : 'Drahtgitter einschalten',
        detail: 'Geometrie-Netz sichtbar machen',
        shortcut: 'W',
        keywords: 'wireframe gitter netz 3d',
        run: a.handleToggleWireframe,
      },
      {
        id: 'toggle-axes',
        label: st.axesVisible ? 'Achsenkreuz ausblenden' : 'Achsenkreuz einblenden',
        detail: 'Farbige Raumachsen X (Rot), Y (Grün) und Z (Blau)',
        shortcut: 'A',
        keywords: 'achsen achsenkreuz koordinaten xyz ursprung 3d',
        run: a.handleToggleAxes,
      },
      {
        id: 'toggle-clipping',
        label: st.clippingEnabled
          ? 'Schnitt-Ebene ausblenden'
          : 'Schnitt-Ebene einblenden',
        detail: '3D-Querschnitt durch das Modell',
        shortcut: 'S',
        keywords: 'querschnitt schnitt clipping',
        run: a.handleToggleClipping,
      },
      {
        id: 'toggle-orbit',
        label: st.autoOrbit ? 'Auto-Orbit anhalten' : 'Auto-Orbit starten',
        detail: 'Automatische Kameradrehung umschalten',
        shortcut: 'O',
        keywords: 'drehen orbit rotation kamera',
        run: a.handleToggleAutoOrbit,
      }
    );
  }
  list.push(
    {
      id: 'toggle-measure',
      label: st.measuring ? 'Messwerkzeug beenden' : 'Abstände messen',
      detail: 'Zwei Punkte auf dem Modell anklicken',
      shortcut: 'D',
      keywords: 'messen abstand winkel distanz lineal',
      run: a.handleToggleMeasure,
    },
    {
      id: 'toggle-glow',
      label: st.glowEnabled ? 'Glow ausschalten' : 'Glow einschalten',
      detail: 'Lichtschein und Bloom-Effekt umschalten',
      shortcut: 'B',
      keywords: 'glow bloom licht leuchten',
      run: a.handleToggleGlow,
    },
    {
      id: 'toggle-callouts',
      label: st.calloutsVisible ? 'Hinweise ausblenden' : 'Hinweise einblenden',
      detail: 'Formel-Beschriftungen im Sichtfeld',
      shortcut: 'C',
      keywords: 'callouts beschriftung labels hinweise',
      run: a.handleToggleCallouts,
    },
    {
      id: 'toggle-values',
      label: st.valuesOpen ? 'Werte-Leiste einklappen' : 'Werte-Leiste öffnen',
      detail: 'Parameter und Regler links anzeigen',
      shortcut: 'H',
      keywords: 'werte regler parameter schieberegler',
      run: a.toggleValues,
    },
    {
      id: 'open-learn',
      label: 'Lerneinstieg öffnen',
      detail: 'Anwendung, Relevanz und Lernpfade entdecken',
      shortcut: 'E',
      keywords: 'einstieg lernen alltag anwendung relevanz pfad start',
      run: a.openLearn,
    },
    {
      id: 'open-film',
      label: 'Filmbibliothek öffnen',
      detail: '18 interaktive Filme mit Kapiteln und Lernmodus',
      keywords: 'film filme primzahlen zufall materie sonne planeten kräfte finale gravitation universum quanten leben schwarzes loch chaos welle dimension unendlichkeit bewegung video fibonacci sonnenblume nautilus sturm galaxie',
      run: a.openFilm,
    },
    {
      id: 'toggle-models',
      label: 'Modellauswahl & Touren öffnen',
      detail: 'Alle Kategorien und Themen-Touren',
      shortcut: 'L',
      keywords: 'modelle kategorien touren katalog',
      run: a.toggleModelMenu,
    },
    {
      id: 'show-shortcuts',
      label: 'Tastenkürzel anzeigen',
      detail: 'Alle verfügbaren Kürzel im Überblick',
      shortcut: '?',
      keywords: 'hilfe tasten shortcuts',
      run: a.showShortcuts,
    }
  );  return list;
}
