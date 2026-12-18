import { CameraPreset } from '../engine/MathSceneController';
import { PaletteId, PatternId } from './types';

export interface TourStop {
  patternId: PatternId;
  headline: string;
  story: string;
  highlightParam: string;
  values?: Record<string, number>;
  paletteId?: PaletteId;
  cameraPreset?: CameraPreset;
}

export interface GuidedTour {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  stops: TourStop[];
}

export const GUIDED_TOURS: GuidedTour[] = [
  {
    id: 'golden-nature',
    title: 'Goldener Schnitt & Natur',
    subtitle: 'Warum Pflanzen, Schneckenhäuser und DNA denselben Bauprinzipien folgen.',
    level: 'Einsteiger · 6 Stationen',
    stops: [
      {
        patternId: 'fibonacci',
        headline: '1. Der magische Winkel 137,5°',
        story:
          'Drehst du jedes neue Samenkorn um 137,5°, entstehen lückenlose Spiralen ganz ohne Überlappung. Schon eine Abweichung um 1° lässt die Ordnung in schmale Speichen zerfallen.',
        highlightParam: 'Teste den Regler „Divergenzwinkel“ zwischen 136° und 139°.',
        values: { angle: 137.5, count: 520, dome: 0.85 },
        paletteId: 'amber',
        cameraPreset: 'default',
      },
      {
        patternId: 'nautilus',
        headline: '2. Selbstähnliches Wachstum',
        story:
          'Der Nautilus vergrößert jede neue Kammer um denselben Faktor. So behält seine Schale lebenslang genau dieselbe Form – eine logarithmische Spirale.',
        highlightParam: 'Beobachte mit der Schnitt-Ebene (Taste S) die inneren Kammern.',
        values: { growth: 0.176, turns: 3.3, pitch: 0.45 },
        paletteId: 'ocean',
        cameraPreset: 'default',
      },
      {
        patternId: 'rose',
        headline: '3. Symmetrie durch Polarwellen',
        story:
          'Einfache Kosinusfunktionen im Polarkoordinatensystem erzeugen symmetrische Blütenblätter inklusive Blattadern und Staubfäden.',
        highlightParam: 'Verändere die „Blütenblätter“-Zahl zwischen gerade und ungerade.',
        values: { petals: 6, openness: 0.95 },
        paletteId: 'rose',
        cameraPreset: 'top',
      },
      {
        patternId: 'lsystem',
        headline: '4. Fraktale Baupläne',
        story:
          'Bäume speichern keine Position jedes einzelnen Blattes, sondern kurze Wachstumsregeln, die sich an jedem Ast wiederholen.',
        highlightParam: 'Regle „Verzweigungswinkel“ und „Wachstum“ stufenlos.',
        paletteId: 'moss',
        cameraPreset: 'default',
      },
      {
        patternId: 'helix',
        headline: '5. Die Doppelhelix des Lebens',
        story:
          'Zwei gegenläufige Zucker-Phosphat-Rückgrate winden sich im Abstand von 3,4 nm pro Drehung und werden durch exakte Basenpaare stabilisiert.',
        highlightParam: 'Nutze „Nahaufnahme“ (Taste 4) für die Wasserstoffbrücken.',
        paletteId: 'aurora',
        cameraPreset: 'close',
      },
      {
        patternId: 'protein',
        headline: '6. Vom Faden zur 3D-Maschine',
        story:
          'Erst die Faltung in α-Helices und β-Faltblätter verleiht einer Aminosäurekette ihre biologische Funktion im Körper.',
        highlightParam: 'Blende zwischen α-Helix und β-Faltblatt über.',
        values: { foldMix: 0.25 },
        paletteId: 'violet',
        cameraPreset: 'default',
      },
    ],
  },
  {
    id: 'quantum-atom',
    title: 'Reise durch das Quanten-Atom',
    subtitle: 'Wie Wahrscheinlichkeitswellen Atome, Orbitale und Qubits formen.',
    level: 'Physik-Basis · 6 Stationen',
    stops: [
      {
        patternId: 'orbital_s',
        headline: '1. Das kugelförmige s-Orbital',
        story:
          'Ohne Bahndrehimpuls (l = 0) ist die Elektronenwolke rundum symmetrisch. Ab n = 2 trennen kugelförmige Knotenflächen innere und äußere Schalen.',
        highlightParam: 'Erhöhe Hauptquantenzahl n auf 3 und öffne den Schalen-Einblick.',
        values: { n: 3, cutaway: 0.4, density: 1900 },
        paletteId: 'ocean',
        cameraPreset: 'default',
      },
      {
        patternId: 'orbital_p',
        headline: '2. Gerichtete p-Hanteln',
        story:
          'Ab l = 1 spaltet eine Knotenebene genau durch den Atomkern zwei Hantelkeulen mit entgegengesetzter Phase (+ und −).',
        highlightParam: 'Wechsle Magnetzahl m (−1, 0, +1) für die Raumachsen.',
        values: { n: 3, m: 0, density: 1850 },
        paletteId: 'indigo',
        cameraPreset: 'default',
      },
      {
        patternId: 'orbital_d',
        headline: '3. d-Kleeblätter & der Ring-Torus',
        story:
          'd-Orbitale bilden vierblättrige Rosetten oder – bei m = 0 – eine Doppelkeule mit charakteristischem Äquator-Ring zwischen zwei 54,7°-Knotenkegeln.',
        highlightParam: 'Vergleiche m = 0 (Torus) mit m = 2 (Kleeblatt).',
        values: { n: 3, m: 0, density: 2000 },
        paletteId: 'violet',
        cameraPreset: 'default',
      },
      {
        patternId: 'orbital_f',
        headline: '4. Komplexe f-Oktupole',
        story:
          'Drei Winkelknoten teilen den Raum in sechs bis acht Lappen – verantwortlich für den besonderen Magnetismus Seltener Erden.',
        highlightParam: 'Variiere m von −3 bis +3 für alle sieben f-Zustände.',
        values: { n: 4, m: 0, density: 2100 },
        paletteId: 'crimson',
        cameraPreset: 'default',
      },
      {
        patternId: 'doubleslit',
        headline: '5. Welle & Interferenz am Doppelspalt',
        story:
          'Jedes Quant läuft als Wahrscheinlichkeitswelle durch beide Öffnungen gleichzeitig und erzeugt auf dem Schirm helle und dunkle Streifen.',
        highlightParam: 'Verkleinere den Spaltabstand und beobachte die Streifenbreite.',
        paletteId: 'aurora',
        cameraPreset: 'top',
      },
      {
        patternId: 'bloch',
        headline: '6. Das Qubit auf der Bloch-Kugel',
        story:
          'Während klassische Bits nur 0 oder 1 kennen, bewegt sich ein Quantenzustand stufenlos über die gesamte Oberfläche einer Einheitskugel.',
        highlightParam: 'Kippe Polarwinkel θ auf 90° für reine Superposition.',
        values: { theta: 54, phi: 45 },
        paletteId: 'amber',
        cameraPreset: 'default',
      },
    ],
  },
  {
    id: 'cosmos-relativity',
    title: 'Schwarze Löcher & Kosmos',
    subtitle: 'Von Kepler-Bahnen bis zum Verschmelzen zweier Singularitäten.',
    level: 'Astrophysik · 5 Stationen',
    stops: [
      {
        patternId: 'kepler',
        headline: '1. Ellipsen statt Kreisbahnen',
        story:
          'Planeten bewegen sich auf Ellipsen und rasen nahe der Sonne (Perihel) deutlich schneller als fernab im Aphel.',
        highlightParam: 'Erhöhe die Exzentrizität e für eine extreme Kometenbahn.',
        values: { eccentricity: 0.58 },
        paletteId: 'amber',
        cameraPreset: 'top',
      },
      {
        patternId: 'accretion',
        headline: '2. Glutheiße Akkretionsscheibe',
        story:
          'Reibung erhitzt einfallendes Gas auf Millionen Kelvin, während relativistisches Doppler-Beaming die auf uns zuströmende Seite heller strahlen lässt.',
        highlightParam: 'Klicke auf einen Callout-Fokus (Fadenkreuz) für die Scheibenkante.',
        paletteId: 'solar',
        cameraPreset: 'default',
      },
      {
        patternId: 'kerr',
        headline: '3. Rotierende Raumzeit (Kerr)',
        story:
          'Ein schnell rotierendes Schwarzes Loch reißt die Raumzeit selbst mit (Frame-Dragging) und krümmt Photonenbahnen in den inneren Photonenring.',
        highlightParam: 'Schalte die Schnitt-Ebene (S) zu, um in die Ergosphäre zu blicken.',
        paletteId: 'crimson',
        cameraPreset: 'default',
      },
      {
        patternId: 'bhmerger',
        headline: '4. Gravitationswellen-Chirp',
        story:
          'Zwei einander umkreisende Schwarze Löcher verlieren Energie als Raumzeit-Kräuselung, rasen immer schneller zusammen und verschmelzen.',
        highlightParam: 'Aktiviere „Klang“ (M) für den echten Chirp-Frequenzanstieg!',
        paletteId: 'indigo',
        cameraPreset: 'default',
      },
      {
        patternId: 'galaxy',
        headline: '5. Spiralgalaxie als Dichtewelle',
        story:
          'Galaktische Spiralarme sind keine starren Speichen, sondern Dichtewellen, in denen Gas zu leuchtenden H-II-Sternentstehungsgebieten verdichtet wird.',
        highlightParam: 'Wechsle zwischen 2 und 4 Spiralarmen.',
        values: { arms: 2, pitch: 0.23 },
        paletteId: 'aurora',
        cameraPreset: 'default',
      },
    ],
  },
  {
    id: 'chaos-topology',
    title: 'Chaos, Fraktale & 4D-Topologie',
    subtitle: 'Schmetterlingseffekt, einseitige Flächen und vierdimensionale Schatten.',
    level: 'Mathematik · 5 Stationen',
    stops: [
      {
        patternId: 'lorenz',
        headline: '1. Der Lorenz-Attraktor',
        story:
          'Obwohl jede Bahn streng deterministisch ist, springt sie unvorhersagbar zwischen zwei Flügeln – das Sinnbild des Schmetterlingseffekts.',
        highlightParam: 'Miss mit dem 3D-Lineal (D) den Abstand beider Flügelzentren.',
        paletteId: 'copper',
        cameraPreset: 'default',
      },
      {
        patternId: 'mandelbrot',
        headline: '2. Unendliche Grenze im Komplexen',
        story:
          'Die einfache Iterationsvorschrift z → z² + c erzeugt ein Gebirge von grenzenloser Selbstähnlichkeit und Detailtiefe.',
        highlightParam: 'Wechsle in „Nahaufnahme“ (Taste 4) an den Gebirgskamm.',
        paletteId: 'violet',
        cameraPreset: 'default',
      },
      {
        patternId: 'torusknot',
        headline: '3. Verknotete Raumkurven',
        story:
          'Ein (p, q)-Torusknoten windet sich p-mal um die große und q-mal um die kleine Torusachse – ohne sich jemals selbst zu schneiden.',
        highlightParam: 'Wähle teilerfremde Zahlen für p und q.',
        values: { p: 3, q: 5 },
        paletteId: 'ocean',
        cameraPreset: 'default',
      },
      {
        patternId: 'mobius',
        headline: '4. Nur eine Seite, nur ein Rand',
        story:
          'Drehst du einen Papierstreifen um 180° vor dem Verkleben, gibt es kein Oben und Unten mehr: Eine Ameise erreicht jeden Punkt ohne Kantenübertritt.',
        highlightParam: 'Erhöhe die Verdrehungen von 1 auf 3.',
        values: { twists: 1 },
        paletteId: 'alabaster',
        cameraPreset: 'default',
      },
      {
        patternId: 'tesseract',
        headline: '5. Schatten eines 4D-Würfels',
        story:
          'Wie ein 3D-Würfel einen 2D-Schatten wirft, projizieren wir hier einen vierdimensionalen Hyperwürfel mit 16 Ecken und 8 Grenz-Zellen in unseren 3D-Raum.',
        highlightParam: 'Drehe in die Frontalansicht (Taste 2) für die reine Symmetrie.',
        paletteId: 'indigo',
        cameraPreset: 'default',
      },
    ],
  },
  {
    id: 'waves-crystals',
    title: 'Wellen, Klang & Kristalle',
    subtitle: 'Wie Schwingungen Muster malen und Atome feste Materie ordnen.',
    level: 'Strukturphysik · 5 Stationen',
    stops: [
      {
        patternId: 'wave',
        headline: '1. Stehende Wellen & Interferenz',
        story:
          'Überlagern sich radiale und azimutale Wellen, entstehen ruhige Knotenlinien neben schwingenden Wellenbergen.',
        highlightParam: 'Ändere die Rotationssymmetrie und beobachte die Knoten.',
        paletteId: 'ocean',
        cameraPreset: 'default',
      },
      {
        patternId: 'fourier',
        headline: '2. Jede Kurve aus Kreisen',
        story:
          'Fourier bewies, dass sich jede periodische Kurve aus rotierenden Epizyklen (Sinus + Kosinus) exakt zusammensetzen lässt.',
        highlightParam: 'Teste das Rechteck- oder Sägezahn-Preset im Werte-Panel.',
        paletteId: 'amber',
        cameraPreset: 'front',
      },
      {
        patternId: 'chladni',
        headline: '3. Sichtbare Akustik (Chladni)',
        story:
          'Sandkörner auf einer schwingenden Metallplatte wandern genau dorthin, wo die Amplitude null bleibt – reine Geometrie aus Resonanz.',
        highlightParam: 'Variiere die Modenzahlen n und m.',
        paletteId: 'alabaster',
        cameraPreset: 'top',
      },
      {
        patternId: 'bravais',
        headline: '4. Bravais-Kristallgitter',
        story:
          'Metalle und Salze ordnen Atome periodisch in Elementarzellen (SC, BCC, FCC) – erkennbar an den dichtest gepackten Miller-Ebenen.',
        highlightParam: 'Schalte zwischen kubisch-primitiv, BCC und FCC um.',
        paletteId: 'copper',
        cameraPreset: 'default',
      },
      {
        patternId: 'quasicrystal',
        headline: '5. Aperiodische Quasikristalle',
        story:
          'Anders als normale Kristalle besitzen Quasikristalle verbotene 5-zählige Symmetrie im Goldenen Schnitt φ – erzeugt durch Projektion aus 6D.',
        highlightParam: 'Erkunde das Innere mit der Schnitt-Ebene (S).',
        paletteId: 'aurora',
        cameraPreset: 'default',
      },
    ],
  },
];
