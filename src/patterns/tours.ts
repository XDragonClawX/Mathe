import type { CameraMove } from '../engine/cameraPath';
import { PaletteId, PatternId } from './types';

export interface TourStop {
  patternId: PatternId;
  headline: string;
  story: string;
  highlightParam: string;
  values?: Record<string, number>;
  paletteId?: PaletteId;
  /** Ruhige Kamerafahrt zur Stelle, um die es im Text geht. Ohne Angabe dreht sich das Modell nur. */
  camera?: CameraMove[];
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
          'Bei etwa 137,5° verteilen sich die Kerne auf viele Richtungen. Folge den sichtbaren Reihen einmal nach links und einmal nach rechts.',
        highlightParam: 'Wechsle mit dem Regler „Winkel“ zwischen 137,5° und 135°.',
        values: { angle: 137.5, count: 520, dome: 0.85 },
        paletteId: 'amber',
        camera: [{ tilt: 84, zoom: 0.72, seconds: 9 }],
      },
      {
        patternId: 'nautilus',
        headline: '2. Selbstähnliches Wachstum',
        story:
          'Im Modell wächst der Radius pro Runde um denselben Faktor. Eine logarithmische Spirale beschreibt die Form vieler Schalen näherungsweise.',
        highlightParam: 'Beobachte mit der Schnitt-Ebene (Taste S) die inneren Kammern.',
        values: { growth: 0.176, turns: 3.3, pitch: 0.45 },
        paletteId: 'ocean',
        camera: [{ angle: 0, tilt: 12, zoom: 0.8, seconds: 9 }],
      },
      {
        patternId: 'rose',
        headline: '3. Symmetrie durch Polarwellen',
        story:
          'Einfache Kosinusfunktionen im Polarkoordinatensystem erzeugen symmetrische Blütenblätter inklusive Blattadern und Staubfäden.',
        highlightParam: 'Verändere die „Blütenblätter“-Zahl zwischen gerade und ungerade.',
        values: { petals: 6, openness: 0.95 },
        paletteId: 'rose',
        camera: [{ tilt: 84, zoom: 0.85, seconds: 8 }],
      },
      {
        patternId: 'lsystem',
        headline: '4. Fraktale Baupläne',
        story:
          'Bäume speichern keine Position jedes einzelnen Blattes, sondern kurze Wachstumsregeln, die sich an jedem Ast wiederholen.',
        highlightParam: 'Regle „Verzweigungswinkel“ und „Wachstum“ stufenlos.',
        paletteId: 'moss',
        camera: [{ tilt: 4, zoom: 0.62, target: [0, 1.6, 0], seconds: 9 }],
      },
      {
        patternId: 'helix',
        headline: '5. Die Doppelhelix des Lebens',
        story:
          'Zwei gegenläufige Zucker-Phosphat-Rückgrate winden sich im Abstand von 3,4 nm pro Drehung und werden durch exakte Basenpaare stabilisiert.',
        highlightParam: 'Nutze „Nahaufnahme“ (Taste 4) für die Wasserstoffbrücken.',
        paletteId: 'aurora',
        camera: [{ tilt: 6, zoom: 0.5, seconds: 9 }],
      },
      {
        patternId: 'protein',
        headline: '6. Vom Faden zur 3D-Maschine',
        story:
          'Erst die Faltung in α-Helices und β-Faltblätter verleiht einer Aminosäurekette ihre biologische Funktion im Körper.',
        highlightParam: 'Blende zwischen α-Helix und β-Faltblatt über.',
        values: { foldMix: 0.25 },
        paletteId: 'violet',
      },
    ],
  },
  {
    id: 'prime-rhythm',
    title: 'Der Rhythmus der Primzahlen',
    subtitle: 'Wie hängen Primzahlen, eine unendliche Summe und Wellen zusammen?',
    level: 'Vertiefung · 6 Stationen',
    stops: [
      {
        patternId: 'primeCount', headline: 'Eine Treppe ohne Muster',
        story: 'Jede Primzahl hebt die Treppe um eine Stufe. Wann die nächste kommt, wirkt zufällig. Trotzdem folgt die ganze Treppe einer glatten Kurve.',
        highlightParam: 'Erhöhe den Weitblick. Ab wann siehst du keine Stufen mehr?',
        values: { limit: 120, far: 0, error: 0, probe: 0, curves: 2, twins: 0 },
        camera: [{ angle: -18, tilt: 14, zoom: 0.45, target: [-3.4, 0.4, 0], seconds: 3.5 }, { angle: 0, tilt: 16, zoom: 1.05, seconds: 6 }],
      },
      {
        patternId: 'primeCount', headline: 'Was übrig bleibt',
        story: 'Zieht man die Treppe von der glatten Kurve ab, bleibt eine zittrige Linie. Dieses Zittern ist der Rhythmus, dem wir jetzt nachgehen.',
        highlightParam: 'Stelle die Fehlerkurve auf 2. Bleibt der Fehler unter der Grenze?',
        values: { limit: 100, far: 4, error: 1, probe: 0, curves: 2, twins: 0 },
        camera: [{ angle: 0, tilt: 6, zoom: 0.95, seconds: 6 }],
      },
      {
        patternId: 'blockSeries', headline: 'Eine Summe voller Primzahlen',
        story: 'Der Turm hat die Höhe 1 + 1/2ˢ + 1/3ˢ + … Euler fand heraus, dass man dieselbe Zahl allein aus den Primzahlen berechnen kann.',
        highlightParam: 'Senke den Exponenten s langsam auf 1. Was geschieht mit der Decke?',
        values: { s: 2, terms: 30, spread: 0 },
        camera: [{ angle: 14, tilt: 4, zoom: 0.95, seconds: 2.5 }, { angle: 14, tilt: 3, zoom: 0.6, target: [0.5, 1.9, 0], seconds: 6.5 }],
      },
      {
        patternId: 'conformal', headline: 'Zahlen werden zu Punkten',
        story: 'Riemann setzte für s komplexe Zahlen ein. Das sind Punkte in einer Ebene. Eine Funktion verschiebt dann jeden Punkt und verbiegt das ganze Gitter.',
        highlightParam: 'Bewege die Verformung von 0 bis 1 und verfolge das kleine Dreieck.',
        values: { func: 0, morph: 1 },
        camera: [{ angle: 0, tilt: 3, zoom: 0.72, target: [-0.6, 0.5, 0], seconds: 8 }],
      },
      {
        patternId: 'zeta', headline: 'Die Bahn trifft die Mitte',
        story: 'Setzt man in Eulers Summe, passend fortgesetzt, die Werte ½ + it ein, entsteht diese Bahn. Wo sie die Achse trifft, liegt eine Nullstelle.',
        highlightParam: 'Verschiebe σ von 0,5 auf 0,6. Wie viele Treffer bleiben übrig?',
        values: { height: 40, sigma: 0.5, probe: 0, flat: 0 },
        camera: [{ angle: 75, tilt: 10, zoom: 0.95, seconds: 4 }, { angle: 2, tilt: 2, zoom: 0.95, target: [0, 0, 0], seconds: 6.5 }],
      },
      {
        patternId: 'fourier', headline: 'Aus Wellen wird das Zittern',
        story: 'Jede Nullstelle steuert eine Welle zum Fehler der Primzahl-Treppe bei. Hier siehst du das Prinzip mit acht einfachen Tönen. Offen ist bis heute, ob alle Nullstellen mit 0 < σ < 1 bei σ = ½ liegen.',
        highlightParam: 'Ändere einzelne Töne. Wie zittrig kannst du die Summe machen?',
        values: { terms: 0, h1: 0.6, h2: 0.35, h3: 0.5, h4: 0.2, h5: 0.4, h6: 0.15, h7: 0.3, h8: 0.25 },
        camera: [{ angle: 22, tilt: 8, zoom: 0.95, seconds: 8 }],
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
      },
      {
        patternId: 'orbital_p',
        headline: '2. Gerichtete p-Hanteln',
        story:
          'Ab l = 1 spaltet eine Knotenebene genau durch den Atomkern zwei Hantelkeulen mit entgegengesetzter Phase (+ und −).',
        highlightParam: 'Wechsle Magnetzahl m (−1, 0, +1) für die Raumachsen.',
        values: { n: 3, m: 0, density: 1900 },
        paletteId: 'indigo',
        camera: [{ angle: 0, tilt: 4, zoom: 0.8, seconds: 8 }],
      },
      {
        patternId: 'orbital_d',
        headline: '3. d-Kleeblätter & der Ring-Torus',
        story:
          'd-Orbitale bilden vierblättrige Rosetten oder – bei m = 0 – eine Doppelkeule mit charakteristischem Äquator-Ring zwischen zwei 54,7°-Knotenkegeln.',
        highlightParam: 'Vergleiche m = 0 (Torus) mit m = 2 (Kleeblatt).',
        values: { n: 3, m: 0, density: 2000 },
        paletteId: 'violet',
        camera: [{ angle: 10, tilt: 70, zoom: 0.85, seconds: 9 }],
      },
      {
        patternId: 'orbital_f',
        headline: '4. Komplexe f-Oktupole',
        story:
          'Drei Winkelknoten teilen den Raum in sechs bis acht Lappen – verantwortlich für den besonderen Magnetismus Seltener Erden.',
        highlightParam: 'Variiere m von −3 bis +3 für alle sieben f-Zustände.',
        values: { n: 4, m: 0, density: 2100 },
        paletteId: 'crimson',
      },
      {
        patternId: 'doubleslit',
        headline: '5. Welle & Interferenz am Doppelspalt',
        story:
          'Jedes Quant läuft als Wahrscheinlichkeitswelle durch beide Öffnungen gleichzeitig und erzeugt auf dem Schirm helle und dunkle Streifen.',
        highlightParam: 'Verkleinere den Spaltabstand und beobachte die Streifenbreite.',
        paletteId: 'aurora',
        camera: [{ tilt: 84, seconds: 7 }],
      },
      {
        patternId: 'bloch',
        headline: '6. Das Qubit auf der Bloch-Kugel',
        story:
          'Während klassische Bits nur 0 oder 1 kennen, bewegt sich ein Quantenzustand stufenlos über die gesamte Oberfläche einer Einheitskugel.',
        highlightParam: 'Kippe Polarwinkel θ auf 90° für reine Superposition.',
        values: { theta: 54, phi: 45 },
        paletteId: 'amber',
        camera: [{ angle: 20, tilt: 8, zoom: 0.85, seconds: 8 }],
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
        camera: [{ tilt: 84, seconds: 8 }],
      },
      {
        patternId: 'accretion',
        headline: '2. Glutheiße Akkretionsscheibe',
        story:
          'Reibung erhitzt einfallendes Gas auf Millionen Kelvin, während relativistisches Doppler-Beaming die auf uns zuströmende Seite heller strahlen lässt.',
        highlightParam: 'Klicke auf einen Callout-Fokus (Fadenkreuz) für die Scheibenkante.',
        paletteId: 'solar',
        camera: [{ angle: 10, tilt: 5, zoom: 0.8, seconds: 9 }],
      },
      {
        patternId: 'kerr',
        headline: '3. Rotierende Raumzeit (Kerr)',
        story:
          'Ein schnell rotierendes Schwarzes Loch reißt die Raumzeit selbst mit (Frame-Dragging) und krümmt Photonenbahnen in den inneren Photonenring.',
        highlightParam: 'Schalte die Schnitt-Ebene (S) zu, um in die Ergosphäre zu blicken.',
        paletteId: 'crimson',
        camera: [{ tilt: 72, zoom: 0.8, seconds: 9 }],
      },
      {
        patternId: 'bhmerger',
        headline: '4. Gravitationswellen-Chirp',
        story:
          'Zwei einander umkreisende Schwarze Löcher verlieren Energie als Raumzeit-Kräuselung, rasen immer schneller zusammen und verschmelzen.',
        highlightParam: 'Aktiviere „Klang“ (M) für den echten Chirp-Frequenzanstieg!',
        paletteId: 'indigo',
        camera: [{ tilt: 62, zoom: 0.9, seconds: 9 }],
      },
      {
        patternId: 'galaxy',
        headline: '5. Spiralgalaxie als Dichtewelle',
        story:
          'Galaktische Spiralarme sind keine starren Speichen, sondern Dichtewellen, in denen Gas zu leuchtenden H-II-Sternentstehungsgebieten verdichtet wird.',
        highlightParam: 'Wechsle zwischen 2 und 4 Spiralarmen.',
        values: { arms: 2, pitch: 0.23 },
        paletteId: 'aurora',
        camera: [{ angle: 60, tilt: 8, zoom: 0.8, seconds: 5 }, { angle: 0, tilt: 78, zoom: 0.95, seconds: 6 }],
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
        camera: [{ angle: 35, tilt: 6, zoom: 0.75, seconds: 9 }],
      },
      {
        patternId: 'mandelbrot',
        headline: '2. Unendliche Grenze im Komplexen',
        story:
          'Die einfache Iterationsvorschrift z → z² + c erzeugt ein Gebirge von grenzenloser Selbstähnlichkeit und Detailtiefe.',
        highlightParam: 'Wechsle in „Nahaufnahme“ (Taste 4) an den Gebirgskamm.',
        paletteId: 'violet',
        camera: [{ angle: 10, tilt: 62, zoom: 0.8, seconds: 9 }],
      },
      {
        patternId: 'torusknot',
        headline: '3. Verknotete Raumkurven',
        story:
          'Ein (p, q)-Torusknoten windet sich p-mal um die große und q-mal um die kleine Torusachse – ohne sich jemals selbst zu schneiden.',
        highlightParam: 'Wähle teilerfremde Zahlen für p und q.',
        values: { p: 3, q: 5 },
        paletteId: 'ocean',
        camera: [{ tilt: 80, zoom: 0.85, seconds: 9 }],
      },
      {
        patternId: 'mobius',
        headline: '4. Nur eine Seite, nur ein Rand',
        story:
          'Drehst du einen Papierstreifen um 180° vor dem Verkleben, gibt es kein Oben und Unten mehr: Eine Ameise erreicht jeden Punkt ohne Kantenübertritt.',
        highlightParam: 'Erhöhe die Verdrehungen von 1 auf 3.',
        values: { twists: 1 },
        paletteId: 'alabaster',
        camera: [{ angle: 80, tilt: 14, zoom: 0.7, seconds: 9 }],
      },
      {
        patternId: 'tesseract',
        headline: '5. Schatten eines 4D-Würfels',
        story:
          'Wie ein 3D-Würfel einen 2D-Schatten wirft, projizieren wir hier einen vierdimensionalen Hyperwürfel mit 16 Ecken und 8 Grenz-Zellen in unseren 3D-Raum.',
        highlightParam: 'Drehe in die Frontalansicht (Taste 2) für die reine Symmetrie.',
        paletteId: 'indigo',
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
        camera: [{ angle: 20, tilt: 10, zoom: 0.72, seconds: 9 }],
      },
      {
        patternId: 'fourier',
        headline: '2. Jede Kurve aus Kreisen',
        story:
          'Fourier bewies, dass sich jede periodische Kurve aus rotierenden Epizyklen (Sinus + Kosinus) exakt zusammensetzen lässt.',
        highlightParam: 'Teste das Rechteck- oder Sägezahn-Preset im Werte-Panel.',
        paletteId: 'amber',
        camera: [{ angle: 0, tilt: 5, seconds: 7 }],
      },
      {
        patternId: 'chladni',
        headline: '3. Sichtbare Akustik (Chladni)',
        story:
          'Sandkörner auf einer schwingenden Metallplatte wandern genau dorthin, wo die Amplitude null bleibt – reine Geometrie aus Resonanz.',
        highlightParam: 'Variiere die Modenzahlen n und m.',
        paletteId: 'alabaster',
        camera: [{ tilt: 84, zoom: 0.9, seconds: 8 }],
      },
      {
        patternId: 'bravais',
        headline: '4. Bravais-Kristallgitter',
        story:
          'Metalle und Salze ordnen Atome periodisch in Elementarzellen (SC, BCC, FCC) – erkennbar an den dichtest gepackten Miller-Ebenen.',
        highlightParam: 'Schalte zwischen kubisch-primitiv, BCC und FCC um.',
        paletteId: 'copper',
        camera: [{ angle: 0, tilt: 3, zoom: 0.9, seconds: 9 }],
      },
      {
        patternId: 'quasicrystal',
        headline: '5. Aperiodische Quasikristalle',
        story:
          'Anders als normale Kristalle besitzen Quasikristalle verbotene 5-zählige Symmetrie im Goldenen Schnitt φ – erzeugt durch Projektion aus 6D.',
        highlightParam: 'Erkunde das Innere mit der Schnitt-Ebene (S).',
        paletteId: 'aurora',
        camera: [{ angle: 30, tilt: 60, zoom: 0.85, seconds: 9 }],
      },
    ],
  },
  {
    id: 'spirals-across-scales',
    title: 'Von der Blüte zur Galaxie',
    subtitle: 'Welche Spiralen sehen nur ähnlich aus, welche folgen derselben Regel?',
    level: 'Einsteiger · 5 Stationen',
    stops: [
      {
        patternId: 'fibonacci', headline: 'Reihen aus einzelnen Kernen',
        story: 'Jeder Kern bekommt seinen eigenen Platz. Erst dein Auge verbindet benachbarte Kerne zu gebogenen Reihen.',
        highlightParam: 'Vergleiche 137,5° mit 135°. Wann entstehen gerade Speichen?',
        camera: [{ tilt: 84, zoom: 0.72, seconds: 9 }],
      },
      {
        patternId: 'nautilus', headline: 'Eine Schale wächst',
        story: 'Bei der Schale kannst du einer durchgehenden Kurve folgen. In diesem Modell wächst der Radius bei jeder vollen Runde um denselben Faktor.',
        highlightParam: 'Erhöhe das Wachstum. Was geschieht mit der äußeren Windung?',
        camera: [{ angle: 0, tilt: 12, zoom: 0.8, seconds: 9 }],
      },
      {
        patternId: 'galaxy', headline: 'Eine Formel auf anderer Skala',
        story: 'Eine logarithmische Spirale kann auch einen Galaxienarm annähern. Sie beschreibt seine Form. Warum sich dort Sterne sammeln, ist eine andere Frage.',
        highlightParam: 'Verändere die Steigung b. Wie eng wickeln sich die Arme um den Kern?',
        camera: [{ angle: 0, tilt: 78, zoom: 0.95, seconds: 9 }],
      },
      {
        patternId: 'galaxyform', headline: 'Aus der Wolke zur Scheibe',
        story: 'Die Gravitation zieht Materie zusammen. Während die Wolke schrumpft, spielt ihre Drehung eine immer größere Rolle. Das Modell zeigt eine mögliche Entwicklung.',
        highlightParam: 'Erhöhe den Kollapsgrad langsam und beobachte die Scheibe von der Seite.',
      },
      {
        patternId: 'nbody', headline: 'Viele Körper, eine Wechselwirkung',
        story: 'Hier bewegen sich die Körper unter ihrer gegenseitigen Anziehung. Schon wenige Körper können Bahnen erzeugen, die sich kaum wiederholen.',
        highlightParam: 'Ändere G. Vergleiche die Ablenkung bei nahen Begegnungen.',
      },
    ],
  },
  {
    id: 'waves-to-orbitals',
    title: 'Vom Klang zum Atom',
    subtitle: 'Was haben eine schwingende Platte und ein Wasserstoffatom gemeinsam?',
    level: 'Vertiefung · 5 Stationen',
    stops: [
      {
        patternId: 'fourier', headline: 'Eine Welle aus vielen Tönen',
        story: 'Addierst du Schwingungen, können sich ihre Ausschläge verstärken oder ausgleichen. So entstehen aus einfachen Wellen komplexe Formen.',
        highlightParam: 'Ändere den Grundton und verfolge die Abstände der Wellenberge.',
        camera: [{ angle: 0, tilt: 5, seconds: 7 }],
      },
      {
        patternId: 'wave', headline: 'Vom Verlauf zur Fläche',
        story: 'Auch auf einer Fläche wandern Wellenberge und Täler. Stell dir vor, eine zweite Welle kommt ihnen entgegen.',
        highlightParam: 'Erhöhe die Amplitude. Was ändert sich an der Höhe, was am Abstand?',
        camera: [{ angle: 20, tilt: 10, zoom: 0.72, seconds: 9 }],
      },
      {
        patternId: 'chladni', headline: 'Wo die Platte still bleibt',
        story: 'Bei einer stehenden Welle bleiben manche Stellen in Ruhe. Sand auf einer schwingenden Platte sammelt sich entlang dieser Knotenlinien.',
        highlightParam: 'Wechsle den Modus n. Wo bilden sich neue Linien?',
        camera: [{ tilt: 84, zoom: 0.9, seconds: 8 }],
      },
      {
        patternId: 'orbitals', headline: 'Knoten im Raum',
        story: 'Auch eine quantenmechanische Wellenfunktion kann Knoten haben. Dort verschwindet die Aufenthaltswahrscheinlichkeitsdichte des Elektrons.',
        highlightParam: 'Wähle n = 2 und vergleiche l = 0 mit l = 1.',
      },
      {
        patternId: 'orbital_p', headline: 'Die Lücke zwischen zwei Lappen',
        story: 'Beim dargestellten reellen p-Orbital verläuft eine Knotenebene durch den Kern. Die Punkte sind Stichproben aus einer Verteilung.',
        highlightParam: 'Erhöhe die Punktdichte und drehe die Ansicht. Bleibt die Lücke?',
        camera: [{ angle: 0, tilt: 4, zoom: 0.8, seconds: 8 }],
      },
    ],
  },
  {
    id: 'order-in-matter',
    title: 'Von der DNA zum Kristall',
    subtitle: 'Wie viel Wiederholung braucht eine geordnete Struktur?',
    level: 'Entdecken · 5 Stationen',
    stops: [
      {
        patternId: 'helix', headline: 'Drehen und verschieben',
        story: 'Folge einem Strang der Doppelhelix. Seine Form wiederholt sich nach einer Umdrehung ein Stück weiter entlang der Achse.',
        highlightParam: 'Ändere die Windungszahl. Wie eng liegen die Windungen?',
        camera: [{ tilt: 6, zoom: 0.5, seconds: 9 }],
      },
      {
        patternId: 'protein', headline: 'Eine Kette, zwei Faltungen',
        story: 'Auch Abschnitte einer Proteinkette können eine Helix bilden. Bei einem Faltblatt liegen gestreckte Abschnitte nebeneinander.',
        highlightParam: 'Vergleiche die beiden Enden des Reglers für Helix und Faltblatt.',
      },
      {
        patternId: 'buckyball', headline: 'Vom Käfig zur Fläche',
        story: 'Hier bestimmt die Anordnung der Kohlenstoffatome die Form. Fünfecke zwischen Sechsecken helfen dabei, den Käfig zu schließen.',
        highlightParam: 'Wechsle von C₆₀ zu Graphen. Wo findest du nur noch Sechsecke?',
      },
      {
        patternId: 'bravais', headline: 'Ein Baustein genügt',
        story: 'Das regelmäßige Muster von Graphen lässt sich in zwei Richtungen fortsetzen. Ein räumliches Kristallgitter besitzt drei unabhängige Verschiebungsrichtungen.',
        highlightParam: 'Erhöhe die Zahl der Elementarzellen und suche denselben Baustein wieder.',
        camera: [{ angle: 0, tilt: 3, zoom: 0.9, seconds: 9 }],
      },
      {
        patternId: 'quasicrystal', headline: 'Ordnung ohne Wiederholung',
        story: 'Ein Quasikristall hat Ordnung über große Entfernungen. Dennoch lässt sich das gesamte Muster durch keine Verschiebung um eine positive Strecke auf sich selbst legen.',
        highlightParam: 'Ändere die Projektion und suche fünfzählige Symmetrien.',
        camera: [{ angle: 30, tilt: 60, zoom: 0.85, seconds: 9 }],
      },
    ],
  },
];
