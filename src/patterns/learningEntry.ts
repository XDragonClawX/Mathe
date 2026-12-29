import { transferQuestions } from './transferQuestions';
import type { PatternId } from './schema';

export type LearningDomainId =
  | 'nature'
  | 'numbers'
  | 'calculus'
  | 'waves'
  | 'chaos'
  | 'cosmos';

export type LearningLevel = 'Einstieg' | 'Aufbau' | 'Vertiefung';

export interface LearningDomain {
  id: LearningDomainId;
  label: string;
  shortLabel: string;
  summary: string;
  everydayAnchor: string;
}

export interface FeaturedModelEntry {
  id: PatternId;
  domain: LearningDomainId;
  level: LearningLevel;
  everyday: string;
  relevance: string;
  tryHint: string;
  tourId?: string;
}

export interface LearningTrack {
  id: string;
  level: LearningLevel;
  title: string;
  audience: string;
  goal: string;
  description: string;
  stations: PatternId[];
  tourId?: string;
}

export type LearningFocusTopic = 'primes' | 'fibonacci';

export interface LearningQuizQuestion {
  id: string;
  domain: LearningDomainId;
  topic?: LearningFocusTopic;
  patternId: PatternId;
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  feedback?: Partial<Record<number,string>>;
  hint: string;
  explanation: string;
  actionLabel: string;
}

export interface NatureSpotlight {
  id: string;
  topic: LearningFocusTopic;
  patternId: PatternId;
  organism: string;
  ruleLabel: string;
  summary: string;
  comparisonFact: string;
  tryHint: string;
  quizId: string;
}

export interface LearningGlossaryTerm {
  id: string;
  term: string;
  domain: LearningDomainId;
  patternId: PatternId;
  definition: string;
  analogy: string;
}

export const LEARNING_STEPS = [
  {
    index: '01',
    title: 'Beobachten',
    text: 'Drehe das Modell frei im Raum, verändere einen Regler und schalte bei Bedarf den Ton dazu.',
  },
  {
    index: '02',
    title: 'Vergleichen',
    text: 'Teste eine gezielte Frage im Experiment, halte Zwischenstände fest und vergleiche Muster direkt.',
  },
  {
    index: '03',
    title: 'Verstehen',
    text: 'Öffne die schrittweise Herleitung und folge in der Wissenskarte den Verbindungen in andere Fächer.',
  },
  {
    index: '04',
    title: 'Prüfen',
    text: 'Sichere dein Verständnis im Alltags-Check und halte eigene Erkenntnisse direkt am Modell fest.',
  },
] as const;

export const LEARNING_DOMAINS: LearningDomain[] = [
  {
    id: 'nature',
    label: 'Natur, Design & Architektur',
    shortLabel: 'Natur & Design',
    summary:
      'Wachstumsregeln zeigen, wie Pflanzen, Schalen und moderne Ingenieurbauten mit minimalem Material maximalen Halt und optimale Raumnutzung erreichen.',
    everydayAnchor: 'Sonnenblumen, Fassaden, 3D-Druck, Solarfelder',
  },
  {
    id: 'numbers',
    label: 'Kryptografie, Zahlen & Natur',
    shortLabel: 'Zahlen & Daten',
    summary:
      'Primzahlen, Zufallsmethoden und Wachstumsgesetze sind nicht nur das Fundament von Verschlüsselung und Prognosen – auch in der Natur verhindern primzahlige Lebenszyklen schädliche Überschneidungen.',
    everydayAnchor: 'Periodische Zikaden, Online-Banking, Prüfverfahren, Statistik',
  },
  {
    id: 'calculus',
    label: 'Analyse, Planung & Optimierung',
    shortLabel: 'Analyse & Planung',
    summary:
      '2D-Funktionen machen Änderungsraten, Extremwerte und Flächen anschaulich – genau jene Werkzeuge, mit denen Bewegungen, Kosten und Messkurven untersucht werden.',
    everydayAnchor: 'Bremswege, Brückenbögen, Gewinnmaxima, Messdaten',
  },
  {
    id: 'waves',
    label: 'Klang, Signale & Material',
    shortLabel: 'Klang & Material',
    summary:
      'Schwingungen und Kristallgitter erklären, wie Musik komprimiert wird, Bilder entstehen und Atome Werkstoffe fest, leitend oder elastisch machen.',
    everydayAnchor: 'MP3 & JPEG, Noise-Cancelling, MRT, Halbleiter',
  },
  {
    id: 'chaos',
    label: 'Chaos, Wetter & Strukturen',
    shortLabel: 'Chaos & Struktur',
    summary:
      'Selbst einfache Regeln erzeugen komplexe, kaum vorhersagbare Dynamiken oder verblüffende Netzstrukturen – entscheidend für Klima, Mechanik und Netze.',
    everydayAnchor: 'Wetterbericht, Zellpackung, Versorgungsnetze, Grafik',
  },
  {
    id: 'cosmos',
    label: 'Raumfahrt, Quanten & Biologie',
    shortLabel: 'Raumfahrt & Physik',
    summary:
      'Vom GPS-Orbit über Quantencomputer bis zur Proteinfaltung verbinden diese Modelle Grundlagengesetze mit Schlüsseltechnologien der Gegenwart.',
    everydayAnchor: 'Navigation, Raumsonden, mRNA-Forschung, Sensorik',
  },
];

export const FEATURED_MODELS: FeaturedModelEntry[] = [
  // Natur, Design & Architektur
  {
    id: 'fibonacci',
    domain: 'nature',
    level: 'Einstieg',
    everyday: 'Sonnenblumen, Tannenzapfen, platzsparende Solar- und Lichtpaneele',
    relevance:
      'Der Goldene Winkel von 137,5° verhindert Überlagerungen und nutzt eine runde Fläche ohne starres Raster fast lückenlos aus.',
    tryHint: 'Schiebe den Winkel von 137,5° auf 135° und beobachte die Speichen.',
    tourId: 'golden-nature',
  },
  {
    id: 'fibSphere',
    domain: 'nature',
    level: 'Einstieg',
    everyday: 'Wetter-Simulationen, 3D-Rendering, Antennen- und Mikrofonkugeln',
    relevance:
      'Überträgt das Fibonacci-Prinzip auf die Kugeloberfläche und löst die typische Ballung an den Polen eines Breitengrad-Gitters.',
    tryHint: 'Blende langsam zwischen Fibonacci-Kugel und Polargitter über.',
    tourId: 'golden-nature',
  },
  {
    id: 'nautilus',
    domain: 'nature',
    level: 'Einstieg',
    everyday: 'Schneckenschalen, Spiralrampen, Strömungsgehäuse und Turbinen',
    relevance:
      'Selbstähnliches Wachstum erlaubt es einer Form, größer zu werden, ohne ihre Proportionen zu verlieren.',
    tryHint: 'Öffne die Schnitt-Ebene (S) und vergleiche innere und äußere Kammern.',
    tourId: 'golden-nature',
  },
  {
    id: 'lsystem',
    domain: 'nature',
    level: 'Aufbau',
    everyday: 'Pflanzenwachstum, Verzweigungen von Lungen und Flüssen, Computergrafik',
    relevance:
      'Kurze, wiederholte Ersetzungsregeln sparen enorm viel Information und beschreiben dennoch komplexe lebende Strukturen.',
    tryHint: 'Erhöhe die Generationen Schritt für Schritt und suche wiederholte Zweige.',
    tourId: 'golden-nature',
  },
  {
    id: 'superformula',
    domain: 'nature',
    level: 'Aufbau',
    everyday: 'Produktdesign, Bionik, Formoptimierung von Gefäßen und Rotorblättern',
    relevance:
      'Eine einzige kompakte Gleichung erzeugt fließend Formen von Kreisen und Sternen bis zu organischen Hüllen.',
    tryHint: 'Variiere die Symmetriezahl und verfolge den Wechsel zwischen weich und kantig.',
  },

  // Kryptografie, Zahlen & Daten
  {
    id: 'sieve',
    domain: 'numbers',
    level: 'Einstieg',
    everyday: 'Grundlage moderner Primzahl-Tests, Informatikunterricht und Algorithmen',
    relevance:
      'Zeigt anschaulich, wie systematisches Ausschließen zusammengesetzte Zahlen entfernt und allein die Bausteine der Zahlen übrig lässt.',
    tryHint: 'Wähle im Filter einen Primfaktor (2–19) oder „Zwillinge“ und verfolge das Sieben ab p².',
  },
  {
    id: 'primeCount',
    domain: 'numbers',
    level: 'Aufbau',
    everyday: 'RSA-Verschlüsselung, Online-Banking, digitale Signaturen und Hashverfahren',
    relevance:
      'Primzahlen treten lokal unregelmäßig auf, folgen im Großen aber verlässlich dem Primzahlsatz x / ln(x). Mit Ton werden Primzahlen als reiner Klang hörbar.',
    tryHint: 'Schalte den Klang (M) ein und filtere gezielt nach Primfaktoren oder Zwillingsprimzahlen.',
  },
  {
    id: 'ulam',
    domain: 'numbers',
    level: 'Aufbau',
    everyday: 'Zahlentheoretische Mustererkennung und Visualisierung diskreter Folgen',
    relevance:
      'Eine schlichte Zahlenfolge enthüllt beim Aufwickeln unerwartete Diagonalen – ein klassisches Beispiel, wie Perspektivwechsel Struktur sichtbar macht.',
    tryHint: 'Filtere nach Vielfachen eines Primfaktors oder nach Zwillingen, um Musterlinien freizulegen.',
  },
  {
    id: 'piRoll',
    domain: 'numbers',
    level: 'Einstieg',
    everyday: 'Fahrradcomputer, Radumfang, Rohr- und Kabelmaße, Bogenmaß',
    relevance:
      'Macht π greifbar: Egal wie groß der Kreis ist, sein Umfang ist immer drei volle Durchmesser plus ein kurzes Stück von rund 0,1416 D.',
    tryHint: 'Zieh den Kreis an der Linie entlang und ändere danach den Durchmesser D.',
  },
  {
    id: 'pi',
    domain: 'numbers',
    level: 'Aufbau',
    everyday: 'Numerische Näherungsverfahren, Intervallschachtelung und Beweisideen',
    relevance:
      'Zeigt, wie Archimedes π ohne Zufall und Taschenrechner durch ein inneres und ein äußeres Vieleck beliebig genau einschnürte.',
    tryHint: 'Schalte das Einzelsegment ein und erhöhe n schrittweise von 6 bis 96.',
  },
  {
    id: 'piArea',
    domain: 'numbers',
    level: 'Aufbau',
    everyday: 'Flächenberechnung von Kreisen, Zylindern und Simulationen mit Zufall',
    relevance:
      'Macht zuerst die Flächenformel A = π·r² durch Zerlegen anschaulich und trennt sie sauber von der Monte-Carlo-Stichprobe im Viertelquadrat.',
    tryHint: 'Entfalte erst die Kuchenstücke und wechsle danach in Modus 1 (Viertelquadrat).',
  },
  {
    id: 'growth',
    domain: 'numbers',
    level: 'Einstieg',
    everyday: 'Zinseszins, Epidemieverläufe, Batteriealterung und Bevölkerungsgrenzen',
    relevance:
      'Wer lineares, exponentielles und begrenztes Wachstum unterscheidet, schätzt langfristige Entwicklungen im Alltag realistischer ein.',
    tryHint: 'Vergleiche den Moment, in dem die exponentielle Kurve die Gerade überholt.',
  },
  {
    id: 'montecarlo',
    domain: 'numbers',
    level: 'Vertiefung',
    everyday: 'Finanzrisiken, Strahlenschutz, Wetterensembles und Qualitätsprüfung',
    relevance:
      'Wo exakte Gleichungen zu schwer werden, liefern Tausende gezielte Stichproben belastbare Wahrscheinlichkeiten.',
    tryHint: 'Beobachte, wie die Streuung mit steigender Versuchszahl schrumpft.',
  },

  // Analyse, Planung & Optimierung
  {
    id: 'linear2d',
    domain: 'calculus',
    level: 'Einstieg',
    everyday: 'Tarife, konstante Geschwindigkeiten, Kosten- und Streckenplanung',
    relevance:
      'Steigung und Achsenabschnitt sind das einfachste mathematische Modell für gleichmäßige Zusammenhänge im Alltag.',
    tryHint: 'Ziehe direkt am y-Achsenabschnitt und schalte die Tangente (T) dazu.',
  },
  {
    id: 'parabola2d',
    domain: 'calculus',
    level: 'Einstieg',
    everyday: 'Wurf- und Bremsbahnen, Brückenbögen, Satellitenschüsseln, Scheinwerfer',
    relevance:
      'Der Scheitelpunkt bestimmt Extremwerte und Symmetrie sofort – ideal, um Optima und Nullstellen visuell zu verstehen.',
    tryHint: 'Ziehe den Scheitelpunkt über die x-Achse und beobachte die Nullstellen.',
  },
  {
    id: 'exponential2d',
    domain: 'calculus',
    level: 'Aufbau',
    everyday: 'Abkühlung, Ladekurven, Medikamentenabbau und verzinstes Kapital',
    relevance:
      'Jeder Schritt nach rechts vervielfacht den aktuellen Wert mit demselben Faktor – das Grundprinzip von Zuwachs und Zerfall.',
    tryHint: 'Teste positive und negative Raten und prüfe die Tangentensteigung (T).',
  },
  {
    id: 'plotter2d',
    domain: 'calculus',
    level: 'Aufbau',
    everyday: 'Messdaten auswerten, Kurvendiskussion, Bilanzflächen und Prognosen',
    relevance:
      'Vereint freie Formeleingabe mit Live-Ableitung (T) und animiertem Integral (I), sodass Änderung und Gesamtmenge direkt zusammenspielen.',
    tryHint: 'Drücke I für das Integral und ziehe eine Grenze langsam über die Kurve.',
  },
  {
    id: 'euler2d',
    domain: 'calculus',
    level: 'Vertiefung',
    everyday: 'Wechselstrom, Audiotechnik, Federschwingungen und Regelungstechnik',
    relevance:
      'Zeigt, warum kreisförmige Bewegung und Sinuswellen zwei Ansichten derselben Mathematik sind.',
    tryHint: 'Halte die Animation an und ziehe den Punkt rund um den Einheitskreis.',
  },

  // Klang, Signale & Material
  {
    id: 'fourier',
    domain: 'waves',
    level: 'Aufbau',
    everyday: 'MP3- und JPEG-Kompression, Kopfhörer mit Noise-Cancelling, MRT-Bilder',
    relevance:
      'Fast jedes Signal lässt sich in einfache Kreis- bzw. Sinusschwingungen zerlegen – die Grundlage der digitalen Signalverarbeitung.',
    tryHint: 'Wähle das Rechteck-Preset und beobachte, wie Kreise Kanten formen.',
    tourId: 'waves-crystals',
  },
  {
    id: 'chladni',
    domain: 'waves',
    level: 'Einstieg',
    everyday: 'Instrumentenbau (Geige, Gitarre), Raumakustik und Vibrationsprüfung',
    relevance:
      'Macht stehende Wellen und ihre ruhigen Knotenlinien sichtbar – genau dort, wo sich Material in Resonanz kaum bewegt.',
    tryHint: 'Ändere die Modenzahlen und verfolge die entstehenden Knotenmuster.',
    tourId: 'waves-crystals',
  },
  {
    id: 'wave',
    domain: 'waves',
    level: 'Aufbau',
    everyday: 'Mobilfunk, Ultraschall, Optik, Wasser- und Erdbebenwellen',
    relevance:
      'Überlagern sich Wellen, verstärken oder löschen sie sich aus – das gemeinsame Prinzip hinter Akustik, Licht und Funk.',
    tryHint: 'Variiere die Symmetrie und suche Bereiche ruhiger Auslöschung.',
    tourId: 'waves-crystals',
  },
  {
    id: 'bravais',
    domain: 'waves',
    level: 'Aufbau',
    everyday: 'Stahllegierungen, Silizium-Chips, Batteriematerialien und Salzkristalle',
    relevance:
      'Die Packungsart der Atome im Kleinen entscheidet über Härte, Schmelzpunkt und elektrische Leitfähigkeit im Großen.',
    tryHint: 'Wechsle zwischen SC, BCC und FCC und vergleiche die Dichte im Gitter.',
    tourId: 'order-in-matter',
  },
  {
    id: 'quasicrystal',
    domain: 'waves',
    level: 'Vertiefung',
    everyday: 'Reibungsarme Beschichtungen, spezielle Legierungen und Optikfilter',
    relevance:
      'Beweist, dass Fernordnung ohne einfache Wiederholung möglich ist – ein Durchbruch der modernen Materialforschung.',
    tryHint: 'Schalte die Schnitt-Ebene (S) hinzu und suche fünfzählige Symmetrien.',
    tourId: 'order-in-matter',
  },

  // Chaos, Wetter & Strukturen
  {
    id: 'lorenz',
    domain: 'chaos',
    level: 'Aufbau',
    everyday: 'Wettervorhersage, Klimamodelle, Strömungslehre und Konvektion',
    relevance:
      'Macht den Schmetterlingseffekt greifbar: Klare Naturgesetze garantieren keine langfristige Vorhersage, wenn winzige Abweichungen stark wachsen.',
    tryHint: 'Verfolge die Bahn beim Wechsel zwischen beiden Flügeln.',
    tourId: 'chaos-topology',
  },
  {
    id: 'pendulum',
    domain: 'chaos',
    level: 'Einstieg',
    everyday: 'Mechanische Kopplung, Brückenschwingungen und Roboterarme',
    relevance:
      'Schon zwei gekoppelte Gelenke genügen, um von ruhiger Ordnung in unvorhersehbares Chaos umzuschlagen.',
    tryHint: 'Starte bei geringer Energie und steigere sie langsam bis zum Überschlag.',
  },
  {
    id: 'mandelbrot',
    domain: 'chaos',
    level: 'Aufbau',
    everyday: 'Selbstähnlichkeit in Datenkompression, Antennen und prozeduralen Welten',
    relevance:
      'Eine winzige Iterationsformel erzeugt eine unerschöpfliche Grenze zwischen Stabilität und Flucht.',
    tryHint: 'Gehe in die Nahaufnahme (4) und erkunde den Grat der Form.',
    tourId: 'chaos-topology',
  },
  {
    id: 'mobius',
    domain: 'chaos',
    level: 'Einstieg',
    everyday: 'Verschleißarme Förderbänder, Tonband-Schleifen und kreative Architektur',
    relevance:
      'Ein einziges Band mit nur einer Seite zeigt, wie lokale Verknüpfung globale Eigenschaften überraschend verändert.',
    tryHint: 'Erhöhe die Verdrehungen von 1 auf 2 und vergleiche Seiten- und Randzahl.',
    tourId: 'chaos-topology',
  },
  {
    id: 'voronoi',
    domain: 'chaos',
    level: 'Aufbau',
    everyday: 'Mobilfunk-Zellen, Liefergebiete, Zellgewebe und Stadtplanung',
    relevance:
      'Ordnet jeden Ort automatisch dem nächstgelegenen Zentrum zu – ein Grundwerkzeug für Karten, Netze und Biologie.',
    tryHint: 'Beobachte, wie Zellen sich genau in der Mitte zwischen Zentren treffen.',
  },

  // Raumfahrt, Quanten & Biologie
  {
    id: 'kepler',
    domain: 'cosmos',
    level: 'Einstieg',
    everyday: 'Satellitenbahnen, GPS-Navigation, Kometen und Exoplaneten',
    relevance:
      'Ellipsen und wechselnde Bahngeschwindigkeiten erklären, wie Planeten und Satelliten ohne Antrieb auf stabilen Spuren bleiben.',
    tryHint: 'Erhöhe die Exzentrizität e und vergleiche das Tempo nahe und fern der Sonne.',
    tourId: 'cosmos-relativity',
  },
  {
    id: 'hohmann',
    domain: 'cosmos',
    level: 'Aufbau',
    everyday: 'Mond- und Marsmissionen sowie Bahnwechsel von Kommunikationssatelliten',
    relevance:
      'Zeigt den energiesparendsten Weg zwischen zwei Kreisbahnen – reale Raumfahrtplanung im Kleinen.',
    tryHint: 'Verändere den Zielradius und lies den veränderten Transferbedarf ab.',
  },
  {
    id: 'bhmerger',
    domain: 'cosmos',
    level: 'Vertiefung',
    everyday: 'Gravitationswellen-Observatorien (LIGO, Virgo) und Tests der Relativität',
    relevance:
      'Macht hör- und sichtbar, wie gewaltige Massen die Raumzeit selbst kräuseln und uns ein neues Fenster ins All öffnen.',
    tryHint: 'Schalte den Klang (M) ein, um den typischen Frequenzanstieg zu hören.',
    tourId: 'cosmos-relativity',
  },
  {
    id: 'doubleslit',
    domain: 'cosmos',
    level: 'Aufbau',
    everyday: 'Elektronenmikroskopie, Laserinterferometrie und Quantensensoren',
    relevance:
      'Der zentrale Schlüsselfund der Quantenphysik: Einzelne Quanten erzeugen durch Überlagerung helle und dunkle Interferenzstreifen.',
    tryHint: 'Verkleinere den Spaltabstand und miss die Breite der Streifen.',
    tourId: 'quantum-atom',
  },
  {
    id: 'bloch',
    domain: 'cosmos',
    level: 'Vertiefung',
    everyday: 'Quantencomputer, Qubit-Steuerung und Magnetresonanztomographie (MRT)',
    relevance:
      'Macht Superposition und Phase auf einer Kugeloberfläche lesbar statt hinter abstrakten Matrizen zu verstecken.',
    tryHint: 'Kippe den Polarwinkel θ auf 90° für eine gleichgewichtige Überlagerung.',
    tourId: 'quantum-atom',
  },
  {
    id: 'helix',
    domain: 'cosmos',
    level: 'Einstieg',
    everyday: 'Genetik, Diagnostik, Impfstoffentwicklung und forensische Analyse',
    relevance:
      'Die geometrische Doppelhelix macht stabile Speicherung und exaktes Kopieren von Erbinformation erst möglich.',
    tryHint: 'Wähle die Nahaufnahme (4) und folge den Basenpaaren zwischen den Strängen.',
    tourId: 'golden-nature',
  },
  {
    id: 'protein',
    domain: 'cosmos',
    level: 'Aufbau',
    everyday: 'Medikamentenentwicklung, Enzymtechnik und moderne Biotechnologie',
    relevance:
      'Erst durch die räumliche Faltung in Helices und Faltblätter erhält eine Kette aus Aminosäuren ihre biologische Wirkung.',
    tryHint: 'Blende zwischen α-Helix und β-Faltblatt über.',
    tourId: 'golden-nature',
  },
  {
    id: 'axon',
    domain: 'cosmos',
    level: 'Vertiefung',
    everyday: 'Neurowissenschaften, Neuroprothetik und Verständnis von Nervenimpulsen',
    relevance:
      'Zeigt, wie elektrische Signale durch Ionenströme über lange Strecken verlustfrei weitergeleitet werden.',
    tryHint: 'Verändere die Reizstärke und beobachte das Alles-oder-Nichts-Prinzip.',
  },
];

export const LEARNING_TRACKS: LearningTrack[] = [
  {
    id: 'starter',
    level: 'Einstieg',
    title: 'Muster erkennen & staunen',
    audience: 'Ohne Vorkenntnisse · ca. 10 Min.',
    goal: 'Du erkennst, wie aus einfachen Wachstumsregeln und Symmetrien komplexe Muster entstehen.',
    description:
      'Starte mit anschaulichen Formen aus Natur, Geometrie und Zahlen. Jeder Klick zeigt sofort eine spürbare Ursache und Wirkung.',
    stations: ['fibonacci', 'fibSphere', 'nautilus', 'parabola2d'],
    tourId: 'golden-nature',
  },
  {
    id: 'primes',
    level: 'Aufbau',
    title: 'Primzahlen & digitale Sicherheit',
    audience: 'Zahlen & Informatik · ca. 12 Min.',
    goal: 'Du verstehst Siebverfahren, Teilerstrukturen, Zwillingsprimzahlen und die Rolle von Stichproben in der Praxis.',
    description:
      'Nutze den interaktiven Primfaktor- und Zwillingsfilter zusammen mit der Klang-Erkennung, um die Bausteine unserer Verschlüsselung sichtbar und hörbar zu machen.',
    stations: ['sieve', 'primeCount', 'ulam', 'montecarlo'],
  },
  {
    id: 'school',
    level: 'Aufbau',
    title: 'Formeln wirklich begreifen',
    audience: 'Schule & Studium · ca. 15 Min.',
    goal: 'Du verknüpfst Funktionsgleichungen, Tangentensteigung, animiertes Integral und Frequenzzerlegung sicher miteinander.',
    description:
      'Verbinde Funktionen, Ableitung, Integral und Wellen mit direkten Experimenten und nachvollziehbaren Herleitungen.',
    stations: ['linear2d', 'parabola2d', 'plotter2d', 'fourier'],
    tourId: 'waves-to-orbitals',
  },
  {
    id: 'deep',
    level: 'Vertiefung',
    title: 'Vernetzte Wissenschaft',
    audience: 'Neugierige & Fachvertiefung · ca. 15 Min.',
    goal: 'Du überträgst mathematische Kernideen wie Chaos, Bahnen und Superposition zwischen Physik, Raumfahrt und Biologie.',
    description:
      'Verfolge, wie dieselben Ideen vom Schmetterlingseffekt über Satellitenbahnen bis zu Quantenbits und Proteinen tragen.',
    stations: ['lorenz', 'hohmann', 'bloch', 'protein'],
    tourId: 'chaos-topology',
  },
];

export const NATURE_SPOTLIGHTS: NatureSpotlight[] = [
  {
    id: 'nat-cicada',
    topic: 'primes',
    patternId: 'sieve',
    organism: 'Periodische Zikaden (Magicicada)',
    ruleLabel: '13- und 17-Jahres-Zyklen',
    summary:
      'Einige nordamerikanische Zikadenarten entwickeln sich 13 oder 17 Jahre lang unter der Erde und schlüpfen dann synchron. Da beide Zahlen prim sind, treffen ihre Schwärme extrem selten mit Fressfeinden im 2-, 3-, 4- oder 6-Jahres-Rhythmus zusammen.',
    comparisonFact:
      'Bei 12 Jahren fiele jedes 2., 3., 4. und 6. Jahr zusammen – bei 17 Jahren erst wieder nach 17 × 3 = 51 Jahren.',
    tryHint: 'Wähle im Sieb-Filter den Primfaktor 13 oder 17 und prüfe, wie dünn die Vielfachen liegen.',
    quizId: 'q-cicada-primes',
  },
  {
    id: 'nat-cicada-overlap',
    topic: 'primes',
    patternId: 'primeCount',
    organism: 'Konkurrenzvermeidung zweier Zikaden-Bruten',
    ruleLabel: 'Primzahl-Paar 13 & 17',
    summary:
      'Wenn zwei Populationen sich im 13- und 17-Jahres-Takt vermehren, teilen sie keinen gemeinsamen Teiler außer 1. Dadurch kreuzen sich ihre Massenjahre und die Konkurrenz um Bäume und Nahrung nur ein einziges Mal in über zwei Jahrhunderten.',
    comparisonFact:
      'kgV(13, 17) = 221 Jahre – im Vergleich zu kgV(12, 16) = 48 Jahre ist das fast fünffach seltener.',
    tryHint: 'Vergleiche in der Primzahl-Treppe die Teiler-Säulen von 12 (6 Teiler) mit 13 und 17 (je 2 Teiler).',
    quizId: 'q-prime-sound',
  },
  {
    id: 'nat-bamboo',
    topic: 'primes',
    patternId: 'ulam',
    organism: 'Massenblüte von Bambus & Käfer-Schwankungen',
    ruleLabel: 'Lange, teilerarme Intervalle',
    summary:
      'Viele Bambusarten blühen und samen erst nach Jahrzehnten synchron aus, um Samenfresser zwischen den Blütenjahren auszuhungern. Ähnlich wie in der Ulam-Spirale bleiben lange, regelmäßige Teiler-Rhythmen dabei bewusst unpassend zu kurzen Räuberzyklen.',
    comparisonFact:
      'Beobachtete Zyklen liegen oft bei schwer teilbaren Zeiträumen – etwa 31, 47 oder 60+ Jahren.',
    tryHint: 'Aktiviere in der Ulam-Spirale den Primfaktor-Filter (z. B. 2, 3, 5), um sofort zu sehen, wie dichte Teiler-Linien entstehen.',
    quizId: 'q-ulam-diagonals',
  },
  {
    id: 'nat-prime-petals',
    topic: 'primes',
    patternId: 'primeCount',
    organism: 'Blütenblätter von Wildpflanzen',
    ruleLabel: '3, 5, 13 & 21 statt glatter Vierteiler',
    summary:
      'Viele bekannte Blüten tragen genau 3 (Lilie, Schwertlilie), 5 (Wildrose, Hahnenfuß) oder 13 Blütenblätter (Kornblumen-/Korbblütler-Typen). Die Primzahlen 3, 5 und 13 sind zugleich Fibonacci-Zahlen und verhindern exakte Gegenüberstellungen in engen Rosetten.',
    comparisonFact:
      '3, 5 und 13 gehören sowohl zur Fibonacci-Folge als auch zu den Primzahlen.',
    tryHint: 'Nutze den Zwillings-Filter im Primzahl-Modell und höre per Taste M, wie sich 3, 5 und 13 rein gegen 4, 6 und 12 abheben.',
    quizId: 'q-twin-primes',
  },
  {
    id: 'nat-sunflower',
    topic: 'fibonacci',
    patternId: 'fibonacci',
    organism: 'Sonnenblume (Helianthus annuus)',
    ruleLabel: '34 / 55 oder 55 / 89 Spiralen',
    summary:
      'Im Blütenkorb einer Sonnenblume wächst jeder neue Kern um den Goldenen Winkel (≈ 137,5°) versetzt. Das Auge erkennt gegenläufige Spiralen (Parastichen), deren Anzahl fast immer aus benachbarten Fibonacci-Zahlen besteht.',
    comparisonFact:
      'Schon 2,5° Abweichung (135°) erzeugen acht starre Speichen und große Lücken am Außenrand.',
    tryHint: 'Verstelle den Winkel in der Fibonacci-Blüte zwischen 137,5° und 135° und zähle die Spiralreihen.',
    quizId: 'q-golden-angle',
  },
  {
    id: 'nat-pineapple',
    topic: 'fibonacci',
    patternId: 'fibonacci',
    organism: 'Ananas, Tannenzapfen & Artischocke',
    ruleLabel: '8 / 13 bzw. 5 / 8 Schuppenreihen',
    summary:
      'Auch räumlich übereinanderliegende Schuppen und Früchte folgen derselben Drehregel. So erhält jede Knospe möglichst viel Licht, Regenwasser und Platz zum Wachsen, ohne die Nachbarin abzudecken.',
    comparisonFact:
      'Typische Zapfen zeigen 8 Spiralen in die eine und 13 in die andere Richtung (8 : 13 ≈ 0,615).',
    tryHint: 'Erhöhe die Wölbung in der Blütenmitte, damit die Spiralen wie bei einem Zapfen oder einer Ananas ansteigen.',
    quizId: 'q-pineapple-fib',
  },
  {
    id: 'nat-radiolaria',
    topic: 'fibonacci',
    patternId: 'fibSphere',
    organism: 'Radiolarien, Pollenkörner & Kugelalgen',
    ruleLabel: 'Gleichmäßige Kugelpackung',
    summary:
      'Einzellige Radiolarien im Ozean und viele Pollenkörner ordnen Stacheln oder Poren möglichst gleichmäßig auf einer kugeligen Hülle an. Genau diese Symmetrie bildet die Fibonacci-Kugel nach, ohne an „Polen“ unnötige Schwachstellen zu ballen.',
    comparisonFact:
      'Auf einer Fibonacci-Kugel unterscheiden sich die Abstände benachbarter Punkte um weniger als wenige Prozent.',
    tryHint: 'Blende die Fibonacci-Kugel auf 100 % Polargitter über und vergleiche sofort die Dichte an den Polen.',
    quizId: 'q-fibsphere-pollen',
  },
  {
    id: 'nat-cactus',
    topic: 'fibonacci',
    patternId: 'fibSphere',
    organism: 'Kugelkaktus & Seeigel-Schale',
    ruleLabel: 'Minimale Abschattung auf der Kuppel',
    summary:
      'Auf einer kugeligen Oberfläche erhalten Stachelpolster (Areolen) oder Kalkplatten bei spiralförmiger Fibonacci-Verteilung rundum denselben Raum und optimale mechanische Stabilität gegenüber Wind, Druck und Sonne.',
    comparisonFact:
      'Im Vergleich zu geraden Meridian-Rippen verteilen sich Spannungen und Schatten gleichmäßiger um die Kuppel.',
    tryHint: 'Drehe die Fibonacci-Kugel aus der Polansicht in die Seitenansicht und verfolge die umlaufenden Bögen.',
    quizId: 'q-fibsphere-sun',
  },
];

export const LEARNING_QUIZ: LearningQuizQuestion[] = [
  {
    id: 'q-golden-angle',
    hint: 'Berechne, wie viele volle Runden acht Schritte zu je 135° ergeben.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibonacci',
    prompt: 'Warum ordnen Sonnenblumen ihre Kerne nahe 137,5° statt bei glatten 135° an?',
    options: [
      'Weil bei 135° gerade Speichen entstehen und Fläche verschenkt wird',
      'Weil Kerne nur im rechten Winkel wachsen können',
      'Weil 137,5° genau drei volle Umdrehungen teilt',
    ],
    correctIndex: 0,
    explanation:
      'Bei 135° trifft jeder achte Kern wieder dieselbe Richtung (8 × 135° = 1.080°). Der irrationale Goldene Winkel verhindert genau diese Speichenbildung.',
    actionLabel: 'In der Fibonacci-Blüte testen',
  },
  {
    id: 'q-pineapple-fib',
    hint: 'Schreibe die Folge auf, in der die letzten beiden Zahlen jeweils die nächste ergeben.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibonacci',
    prompt: 'Welche Zahlenpaare gegenläufiger Schuppen-Spiralen findest du typischerweise auf einer Ananas oder einem Tannenzapfen?',
    options: [
      'Fast immer benachbarte Fibonacci-Zahlen wie 5 & 8 oder 8 & 13',
      'Immer zwei exakt gleiche gerade Zahlen wie 10 & 10',
      'Nur Vielfache von 7 wie 7 & 14',
    ],
    correctIndex: 0,
    explanation:
      'Durch die konstante Drehung um rund 137,5° entstehen automatisch gegenläufige Spiralen (Parastichen), deren Zählungen aufeinanderfolgende Fibonacci-Zahlen sind.',
    actionLabel: 'Spirale in der Blüte zählen',
  },
  {
    id: 'q-fib-ratio',
    hint: 'Berechne 55 geteilt durch 34 und vergleiche die erste Nachkommastelle.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibonacci',
    prompt: 'Welcher Zahl nähert sich das Verhältnis zweier benachbarter Fibonacci-Zahlen (z. B. 55 ÷ 34 oder 89 ÷ 55)?',
    options: [
      'Der Kreiszahl π ≈ 3,142',
      'Dem Goldenen Schnitt φ ≈ 1,618',
      'Exakt der Zahl 2,000',
    ],
    correctIndex: 1,
    explanation:
      'Je weiter du in der Folge 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89 gehst, desto genauer nähert sich der Quotient dem Goldenen Schnitt φ = (1 + √5) / 2 ≈ 1,618.',
    actionLabel: 'Fibonacci-Blüte öffnen',
  },
  {
    id: 'q-fib-sphere',
    hint: 'Stell dir die Abstände der Längengrade auf einem Globus vor.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibSphere',
    prompt: 'Welches Problem eines klassischen Längen-/Breitengrad-Gitters löst die Fibonacci-Kugel?',
    options: [
      'Sie macht die Kugel größer bei gleicher Punktzahl',
      'Sie vermeidet die starke Punkt-Ballung an Nord- und Südpol',
      'Sie ersetzt gekrümmte Flächen durch Würfel',
    ],
    correctIndex: 1,
    explanation:
      'An den Polen schrumpfen Breitenkreise stark zusammen, sodass sich dort viele Gitterpunkte drängen. Die Fibonacci-Verteilung hält die Abstände nahezu konstant.',
    actionLabel: 'Auf der Fibonacci-Kugel vergleichen',
  },
  {
    id: 'q-fibsphere-pollen',
    hint: 'Suche eine annähernd kugelige Oberfläche mit vielen einzelnen Strukturen.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibSphere',
    prompt: 'Welches reale Naturbeispiel entspricht am ehesten dem Prinzip der Fibonacci-Kugel?',
    options: [
      'Stacheln und Poren auf kugeligen Radiolarien und Pollenkörnern',
      'Die rechteckigen Steine einer Ziegelmauer',
      'Gerade Baumstämme im dichten Wald',
    ],
    correctIndex: 0,
    explanation:
      'Kugelige Mikroorganismen wie Radiolarien oder Pollenkörner verteilen Poren und Stacheln möglichst gleichmäßig über die gesamte Hülle, damit keine Pol-Lücken entstehen.',
    actionLabel: 'Fibonacci-Kugel mit Polargitter vergleichen',
  },
  {
    id: 'q-fibsphere-sun',
    hint: 'Vergleiche gleichmäßig verteilte Punkte mit eng übereinanderliegenden Punkten.',
    domain: 'nature',
    topic: 'fibonacci',
    patternId: 'fibSphere',
    prompt: 'Welchen evolutionären Vorteil haben spiralförmige Punktverteilungen bei Kugelkaktus oder gewölbtem Blütenkopf?',
    options: [
      'Jeder Punkt erhält gleichmäßigen Platz, Licht und Stabilität',
      'Alle Stacheln wachsen genau an derselben Nordseite',
      'Die Pflanze verliert ihre Fähigkeit zur Verzweigung',
    ],
    correctIndex: 0,
    explanation:
      'Ohne polare Ballungen oder lange gerade Lücken sind Belastung, Sonnenlicht und Raum auf der gesamten Kuppel ausgewogen verteilt.',
    actionLabel: 'Kugel aus verschiedenen Blickwinkeln drehen',
  },
  {
    id: 'q-cicada-primes',
    hint: 'Vergleiche die ersten gemeinsamen Vielfachen von 12 und 3 mit denen von 13 und 3.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'sieve',
    prompt: 'Warum könnten 13- oder 17-jährige Lebenszyklen für periodische Zikaden vorteilhaft sein?',
    options: [
      'Weil sie genau 13 Monate pro Jahr erleben',
      'Weil Primzahlen selten mit 2-, 3-, 4- oder 6-Jahres-Zyklen von Räubern zusammenfallen',
      'Weil nur Primzahlen unter der Erde überleben können',
    ],
    correctIndex: 1,
    explanation:
      'Eine 12-Jahres-Zikade würde jedes 2., 3., 4. und 6. Jahr auf Räuberzyklen treffen. Bei 13 oder 17 Jahren verschiebt sich das gemeinsame Treffen um ein Vielfaches.',
    actionLabel: 'Primfaktoren 13 & 17 im Sieb prüfen',
  },
  {
    id: 'q-sieve-limit',
    hint: 'Suche die kleinste Primzahl, deren Quadrat größer als 100 ist.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'sieve',
    prompt: 'Du siebst alle Zahlen bis 100. Ab welcher Primzahl p brauchst du keine Vielfachen mehr neu zu streichen?',
    options: [
      'Ab p = 5, weil 5 · 5 schon groß genug ist',
      'Ab p = 11, weil 11² = 121 bereits über 100 liegt',
      'Erst ab p = 47, der Hälfte von 100',
    ],
    correctIndex: 1,
    explanation:
      'Jede zusammengesetzte Zahl bis 100 besitzt mindestens einen Primfaktor ≤ √100 = 10. Mit 2, 3, 5 und 7 sind alle Treffer bereits entfernt.',
    actionLabel: 'Im Primzahl-Sieb prüfen',
  },
  {
    id: 'q-twin-primes',
    hint: 'Bilde bei beiden Paaren jeweils die Differenz.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'primeCount',
    prompt: 'Woran erkennst du ein Primzahlzwilling-Paar wie (11, 13) oder (29, 31)?',
    options: [
      'Beide sind Primzahlen mit genau dem Abstand 2',
      'Beide haben genau vier positive Teiler',
      'Die größere Zahl ist das Doppelte der kleineren',
    ],
    correctIndex: 0,
    explanation:
      'Außer dem Paar (2, 3) sind alle Primzahlen ungerade. Der kleinstmögliche Abstand zwischen zwei ungeraden Primzahlen beträgt genau 2.',
    actionLabel: 'Mit dem Zwillings-Filter ansehen',
  },
  {
    id: 'q-prime-sound',
    hint: 'Zerlege 12 und 17 in Primfaktoren und vergleiche die Anzahl verschiedener Faktoren.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'primeCount',
    prompt: 'Woran unterscheidet die Klang-Erkennung (Sonifikation) eine Primzahl wie 17 von einer zusammengesetzten Zahl wie 12?',
    options: [
      'Die Primzahl erzeugt einen reinen Einzelton, 12 einen Akkord aus ihren Primfaktoren',
      'Die Primzahl ist völlig stumm',
      'Beide erzeugen exakt denselben Ton',
    ],
    correctIndex: 0,
    explanation:
      'Primzahlen lassen sich nicht weiter zerlegen und erklingen deshalb klar und rein. Zusammengesetzte Zahlen überlagern die Töne ihrer Teiler zu einem Akkord.',
    actionLabel: 'Ton (M) in der Primzahl-Treppe testen',
  },
  {
    id: 'q-prime-density',
    hint: 'Vergleiche den Anteil der Primzahlen bis 10 und bis 100. Unterscheide Anteil und Anzahl.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'primeCount',
    prompt: 'Wie verändert sich die durchschnittliche Dichte der Primzahlen, wenn du die Obergrenze N immer weiter vergrößerst?',
    options: [
      'Sie steigt immer schneller an',
      'Sie nimmt langsam ab (ungefähr wie 1 / ln N), aber es gibt dennoch unendlich viele Primzahlen',
      'Sie bricht ab N = 100 vollständig ab',
    ],
    correctIndex: 1,
    explanation:
      'Nach dem Primzahlsatz liegen bis N etwa N / ln(N) Primzahlen. Große Primzahlen werden also seltener – trotzdem bewies schon Euklid, dass sie nie enden.',
    actionLabel: 'Kurve x / ln(x) in der Treppe prüfen',
  },
  {
    id: 'q-ulam-diagonals',
    hint: 'Folge vom Zentrum aus mehreren schrägen Linien im Bild.',
    domain: 'numbers',
    topic: 'primes',
    patternId: 'ulam',
    prompt: 'Was wird sichtbar, wenn du natürliche Zahlen spiralförmig aufwickelst (Ulam-Spirale) und Primzahlen oder Faktoren hervorhebst?',
    options: [
      'Auffällige diagonale Häufungslinien statt reinem Zufallsrauschen',
      'Ein perfekter Kreis ohne jede Ecke',
      'Ausschließlich gerade Zahlen auf den Rändern',
    ],
    correctIndex: 0,
    explanation:
      'Quadratische Formeln wie n² + n + 41 erzeugen in der Ulam-Spirale auffallend viele Primzahlen auf Diagonalen – ein Muster, das im Zahlenstrahl leicht verborgen bleibt.',
    actionLabel: 'Filter in der Ulam-Spirale ausprobieren',
  },
  {
    id: 'q-integral-meaning',
    hint: 'Welche Einheit ergibt sich aus Metern pro Sekunde mal Sekunden?',
    domain: 'calculus',
    patternId: 'plotter2d',
    prompt: 'Was beschreibt die animierte Fläche zwischen einer Geschwindigkeitskurve v(t) ≥ 0 und der Zeitachse?',
    options: [
      'Die momentane Steigung an einem einzelnen Zeitpunkt',
      'Den in diesem Zeitraum insgesamt zurückgelegten Weg',
      'Den Schnittpunkt mit der y-Achse',
    ],
    correctIndex: 1,
    explanation:
      'Das Integral summiert viele kleine Streifen „Tempo × Zeitspanne“ auf und ergibt dadurch die Gesamtmenge – hier den zurückgelegten Weg.',
    actionLabel: 'Im Plotter das Integral (I) starten',
  },
  {
    id: 'q-parabola-vertex',
    hint: 'Wo liegt der tiefste Punkt im Verhältnis zur x-Achse?',
    domain: 'calculus',
    patternId: 'parabola2d',
    prompt: 'Eine nach oben geöffnete Parabel wird am Scheitelpunkt über die x-Achse angehoben. Wie viele reelle Nullstellen hat sie danach?',
    options: [
      'Zwei Nullstellen',
      'Genau eine Nullstelle',
      'Keine reelle Nullstelle',
    ],
    correctIndex: 2,
    explanation:
      'Liegt der tiefste Punkt (Scheitel) oberhalb von y = 0 und öffnet sich die Parabel nach oben, schneidet ihr Graph die x-Achse nicht mehr.',
    actionLabel: 'Scheitelpunkt im Modell ziehen',
  },
  {
    id: 'q-fourier-music',
    hint: 'Stell dir vor, du überlagerst einen Grundton mit mehreren Obertönen.',
    domain: 'waves',
    patternId: 'fourier',
    prompt: 'Warum eignet sich die Fourier-Zerlegung so gut für MP3-Kompression und Noise-Cancelling?',
    options: [
      'Weil jedes Signal in einfache Sinusschwingungen zerlegt werden kann',
      'Weil Musik nur aus einer einzigen festen Frequenz besteht',
      'Weil sie Dateien durch zufälliges Löschen verkleinert',
    ],
    correctIndex: 0,
    explanation:
      'Durch Zerlegung in Einzelfrequenzen lassen sich unhörbare Anteile entfernen (MP3) oder störende Töne gezielt mit Gegenwellen auslöschen.',
    actionLabel: 'Fourier-Kreise erkunden',
  },
  {
    id: 'q-chladni-nodes',
    hint: 'Wo werden die Körner kaum von der Platte hochgeschleudert?',
    domain: 'waves',
    patternId: 'chladni',
    prompt: 'Wo sammelt sich der Sand auf einer schwingenden Chladni-Platte?',
    options: [
      'An den Punkten mit maximaler Schwingungshöhe',
      'Entlang der ruhigen Knotenlinien mit Auslenkung null',
      'Immer exakt am äußersten Rand der Platte',
    ],
    correctIndex: 1,
    explanation:
      'An den schwingenden Stellen wird der Sand fortgeschleudert und bleibt erst auf den ruhigen Knotenlinien liegen – selbst wenn die Lautstärke steigt.',
    actionLabel: 'Knotenmuster in Chladni testen',
  },
  {
    id: 'q-lorenz-chaos',
    hint: 'Vergleiche zwei Bahnen mit sehr ähnlichen Startwerten nach mehreren Umläufen.',
    domain: 'chaos',
    patternId: 'lorenz',
    prompt: 'Warum sind Wetterprognosen über mehrere Wochen trotz klarer Naturgesetze unsicher?',
    options: [
      'Weil die Gesetze der Luft sich jeden Tag ändern',
      'Weil winzige Messunterschiede sich im System stark aufschaukeln',
      'Weil Computer nicht mit Dezimalzahlen rechnen können',
    ],
    correctIndex: 1,
    explanation:
      'Der Lorenz-Attraktor ist deterministisch, reagiert aber extrem empfindlich auf Anfangswerte – der sogenannte Schmetterlingseffekt.',
    actionLabel: 'Lorenz-Attraktor beobachten',
  },
  {
    id: 'q-mobius-sides',
    hint: 'Zeichne in Gedanken eine Mittellinie weiter, ohne den Stift abzuheben.',
    domain: 'chaos',
    patternId: 'mobius',
    prompt: 'Wie viele Seiten hat ein Möbiusband nach einer einzelnen halben Drehung (180°) vor dem Zusammenkleben?',
    options: [
      'Genau eine durchgehende Seite',
      'Zwei streng getrennte Seiten',
      'Drei Seiten mit einer Innenkammer',
    ],
    correctIndex: 0,
    explanation:
      'Nach einem Umlauf entlang des Bandes landest du auf der Rückseite deines Startpunkts. Erst nach zwei halben Drehungen entstehen wieder zwei getrennte Seiten.',
    actionLabel: 'Verdrehungen am Möbiusband ändern',
  },
  {
    id: 'q-kepler-speed',
    hint: 'Vergleiche gleich große überstrichene Flächen bei kleinem und großem Sonnenabstand.',
    domain: 'cosmos',
    patternId: 'kepler',
    prompt: 'Wo bewegt sich ein Planet auf einer elliptischen Umlaufbahn am schnellsten?',
    options: [
      'Am sonnenfernsten Punkt (Aphel)',
      'Am sonnennächsten Punkt (Perihel)',
      'Überall exakt gleich schnell',
    ],
    correctIndex: 1,
    explanation:
      'Nach dem zweiten Keplergesetz überstreicht der Leitstrahl in gleichen Zeiten gleiche Flächen – nahe der Sonne muss die Bahn deshalb schneller durchlaufen werden.',
    actionLabel: 'Exzentrizität bei Kepler erhöhen',
  },
  {
    id: 'q-bloch-superposition',
    hint: 'Suche die Punkte mit gleichem Abstand zu beiden Polen.',
    domain: 'cosmos',
    patternId: 'bloch',
    prompt: 'Wo liegt ein Qubit auf der Bloch-Kugel, wenn es 0 und 1 exakt gleich stark überlagert (50 % / 50 %)?',
    options: [
      'Genau auf dem Nordpol',
      'Genau auf dem Südpol',
      'Auf dem Äquator (θ = 90°)',
    ],
    correctIndex: 2,
    explanation:
      'Die Pole stehen für die reinen Zustände |0⟩ und |1⟩. Am Äquator ergibt eine Messung beide Ergebnisse mit jeweils 50 % Wahrscheinlichkeit.',
    actionLabel: 'Polarwinkel θ auf der Bloch-Kugel setzen',
  },
  ...transferQuestions.map(question => ({ ...question, actionLabel: 'Am Modell erkunden' })),
];

export const LEARNING_GLOSSARY: LearningGlossaryTerm[] = [
  {
    id: 'g-golden-angle',
    term: 'Goldener Winkel (≈ 137,5°)',
    domain: 'nature',
    patternId: 'fibonacci',
    definition: 'Teilt den Vollkreis im Verhältnis des Goldenen Schnitts, sodass sich keine Richtung früh wiederholt.',
    analogy: 'Wie Sitzplätze im Rundkino, bei denen jeder neue Gast die größtmögliche Lücke nutzt.',
  },
  {
    id: 'g-fib-sphere',
    term: 'Fibonacci-Kugel',
    domain: 'nature',
    patternId: 'fibSphere',
    definition: 'Punktverteilung auf einer Kugeloberfläche mit nahezu überall gleichem Abstand zwischen Nachbarn.',
    analogy: 'Wie gleichmäßig verteilte Messbojen über die gesamte Erdkugel statt dicht gedrängt am Pol.',
  },
  {
    id: 'g-self-similarity',
    term: 'Selbstähnlichkeit',
    domain: 'nature',
    patternId: 'nautilus',
    definition: 'Eigenschaft von Formen, bei Vergrößerung oder in ihren Teilen wieder dasselbe Muster zu zeigen.',
    analogy: 'Ein kleiner Zweig eines Farnblatts sieht fast wie eine Miniatur des ganzen Blatts aus.',
  },
  {
    id: 'g-prime-number',
    term: 'Primzahl',
    domain: 'numbers',
    patternId: 'sieve',
    definition: 'Natürliche Zahl größer als 1, die genau zwei positive Teiler besitzt: 1 und sich selbst.',
    analogy: 'Die unteilbaren Grundbausteine (Atome) der Multiplikation.',
  },
  {
    id: 'g-twin-prime',
    term: 'Zwillingsprimzahlen',
    domain: 'numbers',
    patternId: 'primeCount',
    definition: 'Zwei Primzahlen mit der Differenz 2, etwa (5, 7), (17, 19) oder (41, 43).',
    analogy: 'Zwei direkte Nachbarn auf den ungeraden Hausnummern einer Straße.',
  },
  {
    id: 'g-prime-theorem',
    term: 'Primzahlsatz (x / ln x)',
    domain: 'numbers',
    patternId: 'primeCount',
    definition: 'Beschreibt näherungsweise, wie viele Primzahlen unterhalb einer großen Grenze x liegen.',
    analogy: 'Wie eine Bevölkerungsdichte: Einzelne Orte wirken zufällig, der Gesamttrend ist klar.',
  },
  {
    id: 'g-monte-carlo',
    term: 'Monte-Carlo-Methode',
    domain: 'numbers',
    patternId: 'montecarlo',
    definition: 'Löst schwierige Rechen- oder Wahrscheinlichkeitsprobleme durch viele gezielte Zufallsstichproben.',
    analogy: 'Die Größe eines Sees abschätzen, indem man blind Steine auf eine Karte wirft und Treffer zählt.',
  },
  {
    id: 'g-tangent',
    term: 'Tangente & Ableitung',
    domain: 'calculus',
    patternId: 'linear2d',
    definition: 'Die Tangente berührt eine Kurve in einem Punkt; ihre Steigung zeigt die momentane Änderungsrate.',
    analogy: 'Der Tacho im Auto: Er zeigt die Geschwindigkeit genau in diesem Augenblick, nicht den Schnitt.',
  },
  {
    id: 'g-integral',
    term: 'Bestimmtes Integral',
    domain: 'calculus',
    patternId: 'plotter2d',
    definition: 'Berechnet die orientierte Fläche zwischen Funktionskurve und x-Achse zwischen zwei Grenzen.',
    analogy: 'Der Kilometerzähler, der alle kleinen Wegabschnitte einer Fahrt zusammenrechnet.',
  },
  {
    id: 'g-vertex',
    term: 'Scheitelpunkt',
    domain: 'calculus',
    patternId: 'parabola2d',
    definition: 'Der tiefste oder höchste Punkt einer Parabel und zugleich ihr Symmetriezentrum.',
    analogy: 'Der höchste Punkt eines geworfenen Balls, bevor er wieder fällt.',
  },
  {
    id: 'g-fourier',
    term: 'Fourier-Zerlegung',
    domain: 'waves',
    patternId: 'fourier',
    definition: 'Stellt ein komplexes periodisches Signal als Summe einfacher Sinus- und Kosinusschwingungen dar.',
    analogy: 'Einen Klavierakkord im Ohr in seine einzelnen Töne zerlegen.',
  },
  {
    id: 'g-node-line',
    term: 'Knotenlinie',
    domain: 'waves',
    patternId: 'chladni',
    definition: 'Bereich einer stehenden Welle, der dauerhaft in Ruhe bleibt, während Nachbarbereiche schwingen.',
    analogy: 'Der unbewegte Mittelpunkt einer Wippe, während beide Enden auf und ab gehen.',
  },
  {
    id: 'g-interference',
    term: 'Interferenz',
    domain: 'waves',
    patternId: 'wave',
    definition: 'Überlagerung von zwei oder mehr Wellen, die sich verstärken oder gegenseitig auslöschen können.',
    analogy: 'Zwei Steine im Teich: Dort, wo Berg auf Berg trifft, wird die Welle doppelt so hoch.',
  },
  {
    id: 'g-butterfly',
    term: 'Schmetterlingseffekt',
    domain: 'chaos',
    patternId: 'lorenz',
    definition: 'Starke Empfindlichkeit mancher Systeme gegenüber kleinsten Änderungen der Anfangsbedingungen.',
    analogy: 'Ein minimal anderer Abstoßwinkel beim Billard führt nach wenigen Banden zu völlig anderen Bahnen.',
  },
  {
    id: 'g-voronoi',
    term: 'Voronoi-Zelle',
    domain: 'chaos',
    patternId: 'voronoi',
    definition: 'Gebiet aller Punkte, die einem bestimmten Zentrum näher liegen als jedem anderen.',
    analogy: 'Der Einzugsbereich der jeweils nächstgelegenen Feuerwehrwache.',
  },
  {
    id: 'g-eccentricity',
    term: 'Exzentrizität (e)',
    domain: 'cosmos',
    patternId: 'kepler',
    definition: 'Maß dafür, wie stark eine Ellipse von einem perfekten Kreis (e = 0) abweicht.',
    analogy: 'Ein fast rundes Gummiband (e ≈ 0) versus eine lang gezogene Rennbahn (e nahe 1).',
  },
  {
    id: 'g-hohmann',
    term: 'Hohmann-Transfer',
    domain: 'cosmos',
    patternId: 'hohmann',
    definition: 'Energiesparende Übergangsellipse zwischen zwei konzentrischen Kreisbahnen mit zwei kurzen Impulsen.',
    analogy: 'Mit kurzem Gasstoß auf eine Überholspur wechseln und erst am Ziel wieder einspuren.',
  },
  {
    id: 'g-superposition',
    term: 'Superposition',
    domain: 'cosmos',
    patternId: 'bloch',
    definition: 'Quantenzustand, in dem sich mehrere Möglichkeiten gleichzeitig mit festen Wahrscheinlichkeiten überlagern.',
    analogy: 'Eine drehende Münze, die erst beim Auffangen eindeutig Kopf oder Zahl zeigt.',
  },
];

export const LEARNING_QUIZ_IDS: ReadonlySet<string> = new Set(
  LEARNING_QUIZ.map((q) => q.id)
);

export function domainById(id: LearningDomainId): LearningDomain {
  return LEARNING_DOMAINS.find((d) => d.id === id) ?? LEARNING_DOMAINS[0];
}

export function featuredModelById(id: PatternId): FeaturedModelEntry | undefined {
  return FEATURED_MODELS.find((m) => m.id === id);
}

export function tracksForModel(id: PatternId): LearningTrack[] {
  return LEARNING_TRACKS.filter((t) => t.stations.includes(id));
}

export function natureSpotlightsForModel(id: PatternId): NatureSpotlight[] {
  return NATURE_SPOTLIGHTS.filter((s) => s.patternId === id);
}

export function quizQuestionsForModel(id: PatternId): LearningQuizQuestion[] {
  return LEARNING_QUIZ.filter((q) => q.patternId === id);
}

// Visits are useful for orientation. Only activities count towards completion.
export function learningPlan(stations: readonly PatternId[], discoveries: ReadonlySet<PatternId>,
  quizSolved: ReadonlySet<string>) {
  const tasks = stations.flatMap(id => [
    { id, question: undefined, done: discoveries.has(id) },
    ...quizQuestionsForModel(id).map(question => ({ id, question, done: quizSolved.has(question.id) })),
  ]);
  const done = tasks.filter(task => task.done).length;
  const experiments = stations.filter(id => discoveries.has(id)).length;
  return {
    tasks, next: tasks.find(task => !task.done),
    done, total: tasks.length, experiments, checks: done - experiments,
    percent: tasks.length ? Math.round(100 * done / tasks.length) : 0,
  };
}
