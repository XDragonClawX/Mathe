import { connections } from '../patterns/knowledgeGraph';
import { perTurn } from './growth';
import { spectrum, intervals, lessons, sceneTime, orbitalViews, shadow } from './reference';
import { PATTERN_ORDER } from '../patterns/categories';
import { thirdSeries } from './thirdSeries';
import { thirdReading } from './thirdValues';
import { secondSeries } from './secondSeries';
import { reading } from './seriesValues';
import { PATTERN_MAP, type PatternId } from '../patterns/types';
import { ramp, type FilmDef } from './types';
import type { FilmTry } from './tries';
import { POINT_TO_GALAXY } from './pointToGalaxy';
import { stops, transcript } from './study';
import { TRIES } from './tries';

type Control = [label: string, min: number, max: number, step: number, start: number, tip: string];
type Scene = [
  model: PatternId,
  label: string,
  look: string,
  ask: string,
  right: string,
  wrong: string,
  why: string,
  control?: Control,
];
export const selectedModel = (n: number) => PATTERN_MAP[PATTERN_ORDER[n - 1]];
export function movie(
  id: string,
  title: string,
  tags: string[],
  level: string,
  preview: number,
  scenes: Scene[],
) {
  const tries: FilmTry[] = [];
  const film: FilmDef = { id, title, duration: 0, chapters: [], captions: [], moods: [] };
  const questions: typeof stops = [];
  scenes.forEach(([model, label, look, ask, right, wrong, why, control], i) => {
    const lesson = lessons[id][i];
    if (control) control = [...control];
    const from = film.duration,
      [len, pause] = lesson;
    if (id === 'sonne' && i === 4 && control)
      control[5] = 'Weiß gestrichelt bleibt v/v₀ = 1. Verdopple das Windtempo bei gleicher Drehung.';
    if (id === 'leben' && i === 5 && control)
      control[5] = 'Verdopple den Radius. Vergleiche die Ganghöhe mit dem blauen Ausgangsstrang.';
    if (id === 'universum' && i === 2)
      control = [
        'Zeit H₀Δt',
        0,
        1.35,
        0.01,
        0.65,
        'Setze den Zeitzeiger erst auf null. Vergleiche die Steigungen und dann die Abstände.',
      ];
    if (id === 'gravitation' && i === 8)
      look =
        'Zwei ruhende Uhren außerhalb einer kugelsymmetrischen, nicht rotierenden Masse starten gemeinsam. Vergleiche nach 15 s.';
    if (id === 'schwarzes-loch' && i === 7)
      look =
        'Neues System mit zwei Schwarzen Löchern. Vergleiche den Umlauf mit der schematischen Signalkurve.';
    if (id === 'vierte-dimension' && i === 4)
      look =
        'Von der Projektion zur Orientierung. Auf dem Möbiusband im Raum folgt der goldene Pfeil der Mittellinie.';
    if (id === 'primzahlen' && i === 5)
      look =
        'Für ζ(2) beginnt das Eulerprodukt mit (1−¼)⁻¹ · (1−⅑)⁻¹. Zur Vorbereitung auf komplexe Argumente verfolgen wir z → z².';
    if (id === 'leben' && i === 6)
      look =
        'Vom Doppelstrang zur Proteinkette. Die Faltung ist eine geometrische Illustration ohne berechnete Molekülkräfte.';
    if (id === 'unendlichkeit' && i === 3 && control) control[4] = 1 / 3;

    if (model === 'buckyball')
      control = [
        'Schnittanteil',
        0.05,
        0.45,
        0.001,
        1 / 3,
        'Wähle genau ⅓. Vergleiche die goldenen und türkisen Kanten.',
      ];
    if (model === 'lsystem' && i === 3)
      look =
        'Verfolge eine der beiden Kopien. Die markierte Reihe zeigt Anzahl und Länge der Teilintervalle.';
    if (model === 'orbital_p')
      why =
        'Die Dichte ist nicht negativ. In der Knotenebene ist ψ null. Eine Isofläche verbindet Punkte gleicher Dichte.';
    if (model === 'geodesics' && id === 'schwarzes-loch')
      look =
        'Schematische Lichtwege treffen von links ein. Verfolge die goldene Spur in der Nähe der Masse.';
    if (model === 'timedilation' && id === 'schwarzes-loch')
      look =
        'Zwei Versuche mit gemeinsamem Neustart. Die nahe Uhr sendet Pulse nach außen. Vergleiche die Abstände.';
    if (id === 'alles' && i === 11) {
      ask = 'Was verbindet Kreisbewegung, Sinuswelle und pulsierenden Stern?';
      right = 'Ihre Periodizität';
      wrong = 'Eine gemeinsame Kraft';
      look =
        'Die Karte wird zum Zeichen von PhiRaum. Denk an den Kreis, die Welle und die Schwingung des Sterns.';
    }
    if (id === 'unendlichkeit' && i === 3) {
      ask = 'Wie viele Intervalle bleiben nach drei Teilungen?';
      right = '8';
      wrong = '6';
      why =
        'Dreimal verdoppeln ergibt 8 Intervalle der Länge q³. Für getrennte Kopien gilt 2qᴰ = 1 und D = ln(2)/ln(1/q).';
    }
    film.duration += len;
    const choices = [wrong],
      hints = [lesson[4]];
    if (lesson[5]) {
      choices.push(lesson[5]);
      hints.push(lesson[6]!);
    }
    // Feste Mischung pro Kapitel für wiederholbare Aufgaben.
    const correct =
      Math.floor(Math.abs(Math.sin((i + 1) * 79 + id.length * 37)) * 907) % (choices.length + 1);
    choices.splice(correct, 0, right);
    hints.splice(correct, 0, why);
    if (id === 'bewegung' && i === 5)
      control = [
        'Zeitabstand h',
        0,
        2,
        0.01,
        0.5,
        'Nähere h an null an. Vergleiche die Sekante mit der gestrichelten Tangente.',
      ];
    if (id === 'bewegung' && i === 6)
      control = [
        'Zeit in s',
        0,
        1,
        0.01,
        0.5,
        'Lies Ort, Geschwindigkeit und Beschleunigung an derselben Zeitmarke ab.',
      ];
    if (id === 'planeten' && i === 5)
      control = [
        'Höhenversatz',
        0,
        0.6,
        0.01,
        0,
        'Starte bei null. Wie weit kannst du den Mond verschieben, bis der Kernschatten vorbeizieht?',
      ];
    if (id === 'quanten' && i === 5)
      control = [
        'Darstellung',
        1,
        5,
        1,
        2,
        'Vergleiche die Vorzeichen mit der Dichte. Wo bleibt der Wert immer null?',
      ];
    if (id === 'quanten' && i === 2)
      control = [
        'Spaltabstand',
        0.3,
        1.4,
        0.01,
        0.88,
        'Verdopple den Abstand von 0,5 auf 1. Vergleiche die Streifen im anschließenden Versuch.',
      ];
    film.chapters.push({ from, label, model: { id: model, name: PATTERN_MAP[model].shortLabel } });
    film.moods.push({ from, color: ['#153a4a', '#493225', '#203254'][i % 3] });
    [look, ask, why].forEach((text, j) =>
      film.captions.push({ from: from + [0, Math.floor(pause * 0.53), pause + 2][j], title: label, text }),
    );
    questions.push({
      at: from + pause,
      ask,
      correct,
      choices,
      hints,
    });
    if (control) {
      const [name, a, b, step, value, tip] = control;
      const fourier = id === 'kreis-zur-welle' && i === 5;
      const map = id === 'alles' && model === 'cosmicfractal';
      tries.push({
        id: model + '-' + i,
        from: from + (map ? 10 : 1),
        to: from + len - 1,
        button:
          id === 'zufall' && i === 6
            ? 'Verfahren vergleichen'
            : model === 'orbital_p'
              ? 'Ansicht wählen'
              : map
                ? 'Karte erkunden'
                : name + ' ändern',
        label: name,
        ends: [String(a), String(b)],
        step,
        modes: fourier
          ? ['Ungerade', 'Zusätzlich k = 2']
          : id === 'zufall' && i === 6
            ? ['Ecken', 'Streifen', 'Punkte']
            : model === 'helix'
              ? ['Radius', 'Ganghöhe', 'Windungen']
              : [],
        range: (mode) => [a, model === 'helix' && mode === 0 ? 2 : b],
        start: () => value,
        time: () => from + (map ? 24 : id === 'ordnung-zu-chaos' && i === 1 ? (len * 16) / 30 : pause - 2),
        growth: (v, mode = 0) => (fourier && mode ? -v : model === 'helix' ? mode * 10 + v : v),
        settled: from + len,
        title: (v, mode) =>
          model === 'buckyball' && v === 1 / 3
            ? 'Exakter Schnitt · ⅓'
            : model === 'orbital_p'
              ? orbitalViews[v - 1]
              : map
                ? v + ' · ' + selectedModel(v).shortLabel
                : (model === 'helix' ? ['Radius', 'Ganghöhe', 'Windungen'][mode] + ' ×' : name + ' ·') +
                  ' ' +
                  v.toLocaleString('de-DE', { maximumFractionDigits: 4 }),
        text: (v) => {
          if (map) {
            const link = connections(selectedModel(v).id)[0];
            if (link) return PATTERN_MAP[link.id].shortLabel + ' · ' + link.reason;
          }
          if (model === 'buckyball')
            return (
              'Schnittkante ' + decimal(v) + ' · Restkante ' + decimal(1 - 2 * v) + ' (alte Kante = 1)'
            );
          return tip;
        },
      });
    }
  });
  return {
    film,
    tags,
    level,
    preview,
    tries,
    stops: questions,
    transcript: film.captions.map((c) => ({ ...c, body: String(c.text) })),
  };
}
export const library = [
  movie('kreis-zur-welle', 'Vom Kreis zur Welle', ['Geometrie', 'Physik'], 'Einstieg', 14, [
    [
      'euler2d',
      'Der Schatten eines Kreises',
      'Folge dem goldenen Punkt. Seine Höhe zeichnet rechts eine Spur.',
      'Wie viele volle Wellen entstehen pro Umlauf?',
      'Eine',
      'Zwei',
      'Die Koordinaten sind cos(t) und sin(t). Nach 2π beginnt dieselbe Bewegung.',
      ['Frequenz', 1, 5, 1, 2, 'Zähle die Wellen auf derselben Strecke. Die Höhe bleibt gleich.'],
    ],
    [
      'helix',
      'Eine Kurve, zwei Ansichten',
      'Der Kreis wandert entlang einer Achse. Schau von vorn auf die Schraubenlinie.',
      'Was siehst du genau von der Seite?',
      'Eine Sinuskurve',
      'Eine Gerade',
      'Von vorn verschwindet die Tiefe. Von der Seite wird der Vorschub zur waagerechten Achse.',
    ],
    [
      'lissajous',
      'Zwei Schwingungen',
      'Jetzt schwingen beide Achsen. Horizontal dreimal, vertikal zweimal im selben Zeitabschnitt.',
      'Wann schließt sich die Figur sicher?',
      'Nach einer gemeinsamen Periode',
      'Nach jeder horizontalen Schwingung',
      'Bei x = sin(3t + φ) und y = sin(2t) wiederholen sich beide Werte nach 2π.',
      ['Phase in Grad', 0, 180, 1, 45, 'Verschiebe nur den Start der horizontalen Schwingung.'],
    ],
    [
      'spirograph',
      'Kreis im Kreis',
      'Ein kleiner Kreis rollt innen am großen ab. Der Stift sitzt neben seiner Mitte.',
      'Was zeichnet ein Stift genau in der kleinen Kreismitte?',
      'Einen Kreis',
      'Eine Gerade',
      'Die Mitte bleibt im Abstand R − r vom Zentrum. Erst der versetzte Stift zeichnet Bögen.',
      ['Stiftabstand', 0, 0.3, 0.01, 0.24, 'Schiebe den Stift von der Mitte zum Rand.'],
    ],
    [
      'wave',
      'Wenn Wellen sich treffen',
      'Die goldene Spur ist die Summe der beiden oberen Wellen.',
      'Was ergibt ein Wellenberg plus ein gleich tiefes Tal?',
      'Null',
      'Doppelte Höhe',
      'Man addiert die momentanen Auslenkungen mit Vorzeichen. Gegenphasige Wellen gleicher Amplitude löschen sich aus.',
      ['Phasendifferenz in Grad', 0, 180, 1, 90, 'Bei 180° treffen sich immer Berg und Tal.'],
    ],
    [
      'fourier',
      'Viele Kreise, ein Signal',
      'Jeder zusätzliche Zeiger dreht sich schneller. Die Spitze zeichnet rechts die Summe.',
      'Welche Frequenz folgt hier auf 1, 3 und 5?',
      '7',
      '6',
      'Die Summe sin(t) + sin(3t)/3 + sin(5t)/5 + … nähert sich einer Rechteckwelle.',
      [
        'Ungerade Zeiger',
        1,
        11,
        1,
        3,
        'Schalte den Zeiger mit doppelter Grundfrequenz hinzu. Vergleiche die beiden Hälften der Welle.',
      ],
    ],
    [
      'chladni',
      'Klang wird Form',
      'Zwei stehende Wellen überlagern sich auf einer Platte. Achte auf die goldenen Linien.',
      'Was bleibt an den Knoten immer gleich?',
      'Die Höhe ist null',
      'Die Geschwindigkeit ist maximal',
      'An Knoten schwingt die Platte nicht. Dort kann sich Sand zu Chladni-Figuren sammeln.',
      ['Modenzahl', 2, 7, 1, 4, 'Eine andere Schwingungsform verschiebt die Knoten.'],
    ],
  ]),
  movie('vierte-dimension', 'Vom Punkt in die vierte Dimension', ['Geometrie'], 'Vertiefung', 76, [
    [
      'linear2d',
      'Neue Richtungen',
      'Ein Punkt zieht eine Strecke. Die Strecke wandert quer zu sich selbst.',
      'Was entsteht, wenn das Quadrat senkrecht zu seiner Ebene wandert?',
      'Ein Würfel',
      'Ein größeres Quadrat',
      'Jede neue unabhängige Richtung ergänzt eine Koordinate. Aus (x, y) wird (x, y, z).',
    ],
    [
      'platonic',
      'Regelmäßige Körper',
      'Vergleiche Tetraeder, Würfel und Oktaeder. Schau auf die Kanten an einer Ecke.',
      'Welcher der drei hat vier Kanten an jeder Ecke?',
      'Das Oktaeder',
      'Der Würfel',
      'Am Oktaeder treffen vier Dreiecke zusammen. Am Würfel sind es drei Quadrate.',
    ],
    [
      'tesseract',
      'Ein vierter Weg',
      'Kopiere den Würfel in Richtung w und verbinde die passenden Ecken. Violett markiert die zweite Kopie.',
      'Wie viele Ecken hat der vierdimensionale Würfel?',
      '16',
      '12',
      'Zwei mal acht Ecken ergeben 16. Die acht neuen Verbindungen erhöhen die Kantenzahl von 24 auf 32.',
    ],
    [
      'tesseract',
      'Drehung im Unsichtbaren',
      'Wir drehen in der xw-Ebene und projizieren den Tesserakt in den Raum.',
      'Ändern die Kanten dabei in vier Dimensionen ihre Länge?',
      'Nein',
      'Ja',
      'Die Drehung erhält Längen. Erst die Projektion lässt Kanten verschieden lang erscheinen.',
      ['Drehwinkel in Grad', 0, 360, 1, 60, 'Verfolge dieselbe violette Ecke durch die Projektion.'],
    ],
    [
      'mobius',
      'Eine überraschende Rückkehr',
      'Zurück in drei Dimensionen. Folge der goldenen Markierung einmal um das verdrehte Band.',
      'Wohin zeigt sie nach einem Umlauf?',
      'Zur anderen Seite der Mittellinie',
      'In die Ausgangsrichtung',
      'Eine halbe Drehung vertauscht die Ränder. Erst nach zwei Runden stimmt die Richtung wieder.',
    ],
    [
      'klein',
      'Durch die eigene Wand',
      'Die Kleinsche Flasche schließt sich ohne Rand. Folge ihrem Hals durch die Wand.',
      'Ist die Kreuzung Teil der abstrakten Fläche?',
      'Nein',
      'Ja',
      'Im dreidimensionalen Bild durchdringen sich zwei Stücke. In vier Dimensionen lassen sie sich trennen.',
    ],
    [
      'torusknot',
      'Über oder unter?',
      'Ein Faden windet sich um einen Ring. Achte auf die Kreuzungen im Bild.',
      'Müssen sich die Fäden dort berühren?',
      'Nein',
      'Ja',
      'Die Projektion verliert Tiefe. Durch Drehen erkennst du, welcher Bogen vorn liegt.',
    ],
    [
      'hyperboloid',
      'Geraden formen eine Fläche',
      'Verfolge eine einzelne Linie zwischen den beiden Ringen des Hyperboloids.',
      'Sind die schrägen Erzeugenden gebogen?',
      'Nein',
      'Ja',
      'Zwei Familien gerader Linien bilden eine gekrümmte Fläche. Zum Schluss schrumpft das Bild wieder zum Punkt.',
    ],
  ]),
  movie('ordnung-zu-chaos', 'Wenn Ordnung zu Chaos wird', ['Physik', 'Kosmos'], 'Vertiefung', 77, [
    [
      'pendulum',
      'Ein regelmäßiger Takt',
      'Die Höhe der Kurve rechts zeigt den Pendelwinkel im Zeitverlauf.',
      'Wie oft wechselt der Winkel pro Periode das Vorzeichen?',
      'Zweimal',
      'Einmal',
      'Das Pendel durchquert die Ruhelage auf dem Hinweg und auf dem Rückweg.',
    ],
    [
      'pendulum',
      'Ein winziger Unterschied',
      'Zwei Doppelpendel starten oben bei 120° und 120,01°. Beide unteren Arme starten bei −90°.',
      'Was passiert hier mit dem kleinen Unterschied?',
      'Er kann stark anwachsen',
      'Er bleibt konstant',
      'Beide folgen denselben Gleichungen. Kleine Unterschiede im Startwinkel können die Vorhersage begrenzen.',
      [
        'Winkeldifferenz in Grad',
        0,
        0.1,
        0.001,
        0.01,
        'Vergleiche die Endpunkte nach gleicher Zeit. Bei null decken sich beide Bahnen.',
      ],
    ],
    [
      'lorenz',
      'Der Lorenz-Schmetterling',
      'Die Spur verbindet aufeinanderfolgende Zustände eines Systems. Beobachte die zwei Flügel.',
      'Wechselt die Bahn nach jeder Runde den Flügel?',
      'Nein',
      'Ja',
      'Die Bahn bleibt hier in einem begrenzten Bereich. Die Zahl der Umläufe pro Flügel variiert.',
    ],
    [
      'rossler',
      'Spirale mit Rückweg',
      'Beim Rössler-System dreht die Bahn viele Runden und hebt sich aus der Ebene.',
      'Liegt die gesamte Spur in einer Ebene?',
      'Nein',
      'Ja',
      'Der seitliche Blick zeigt die Faltung. Nahe Bahnen können sich beim Umlauf auseinanderziehen.',
    ],
    [
      'aizawa',
      'Ein Raum aus Bahnen',
      'Beim Aizawa-System wandert der Punkt um einen zentralen Durchgang.',
      'Wie viele Zustandsgrößen zeigt jeder Punkt?',
      'Drei',
      'Eine',
      'x, y und z entwickeln sich gleichzeitig. Die Spur zeichnet ihre gemeinsame Geschichte.',
    ],
    [
      'threebody',
      'Ein dritter Körper',
      'Zwei gleiche Massen kreisen. Dann beginnt ein zweiter Versuch mit einer dritten Masse.',
      'Welche Kräfte wirken jetzt auf die goldene Masse?',
      'Die Anziehung beider Partner',
      'Nur die des nächsten Partners',
      'Die beiden Kraftvektoren addieren sich. Schon drei Körper können komplizierte Bahnen erzeugen.',
    ],
    [
      'nbody',
      'Viele Wechselwirkungen',
      'Jeder Körper zieht jeden anderen an. Zähle die Paare bei vier Körpern.',
      'Wie viele verschiedene Paare gibt es bei vier Körpern?',
      '6',
      '12',
      'Jedes Paar zählt einmal. Bei n Körpern sind es n(n − 1)/2 Paare.',
    ],
    [
      'growth',
      'Chaos in einer Gleichung',
      'Für jeden Wert von r zeigt eine Spalte die späten Werte von xₙ₊₁ = r xₙ(1 − xₙ).',
      'Was bedeutet die erste Gabelung von links?',
      'Wechsel zwischen zwei Werten',
      'Endloses Wachstum',
      'Aus einem stabilen Wert werden zwei, dann vier. Weiter rechts liegen zwischen chaotischen Bereichen wieder regelmäßige Fenster.',
      ['Faktor r', 2.5, 4, 0.001, 3.55, 'Lies die markierte Spalte von unten nach oben.'],
    ],
  ]),
  movie('unendlichkeit', 'Die Geometrie des Unendlichen', ['Natur', 'Geometrie', 'Kosmos'], 'Aufbau', 44, [
    [
      'lsystem',
      'Eine Regel wächst',
      'Jeder Zweig trägt zwei kürzere Kopien. Zähle die Spitzen nach jedem Schritt.',
      'Wie viele Spitzen gibt es nach fünf Verzweigungen?',
      '32',
      '10',
      'Jede Stufe verdoppelt die Zahl der Spitzen. Nach n Stufen sind es 2ⁿ.',
      ['Verzweigungen', 1, 10, 1, 7, 'Vergleiche die Zahl der Spitzen mit der Tiefe des Baums.'],
    ],
    [
      'lsystem',
      'Hinein in den Ast',
      'Der Blick folgt immer wieder dem linken Teilbaum. Vergleiche seine Form mit dem ganzen Baum.',
      'Was bleibt beim Vergrößern erhalten?',
      'Der Winkel zwischen den Ästen',
      'Die absolute Länge',
      'Jede Kopie ist gedreht und verkleinert. Der Winkel bleibt gleich, die Länge sinkt um denselben Anteil.',
    ],
    [
      'barnsley',
      'Ein Farn aus Punkten',
      'Vier affine Abbildungen versetzen einen Punkt immer wieder. Aus seiner Spur entsteht ein Farn.',
      'Sind alle Blätter einzeln vorgezeichnet?',
      'Nein',
      'Ja',
      'Beim Barnsley-Farn bestimmt der Zufall die nächste Abbildung. Viele Schritte machen die gemeinsame Struktur sichtbar.',
    ],
    [
      'lsystem',
      'Wie viel Platz braucht ein Muster?',
      'Zwei getrennte Kopien mit Faktor q entstehen pro Schritt. Nach n Schritten beträgt ihre relative Länge qⁿ.',
      'Was passiert bei kleinerem q mit den Lücken?',
      'Sie werden größer',
      'Sie verschwinden',
      'Für diese getrennten, gleich skalierten Kopien gilt 2qᴰ = 1, also D = ln(2) / ln(1/q).',
      ['Faktor q', 0.2, 0.49, 0.01, 0.33, 'Vergleiche die Lücken auf benachbarten Stufen.'],
    ],
    [
      'mandelbrot',
      'Am Rand des Unendlichen',
      'Starte bei z = 0 und wiederhole z ↦ z² + c. Jeder Ort steht für eine komplexe Zahl c.',
      'Was bedeuten hohe Stellen in dieser Landschaft?',
      'Spätes oder kein Entkommen',
      'Schnelles Entkommen',
      'Die Höhe zählt Schritte bis |z| > 2. Nach endlich vielen Schritten bleibt offen, ob ein Punkt für immer bleibt.',
    ],
    [
      'voronoi',
      'Nachbarn statt Kopien',
      'Jede Voronoi-Zelle enthält die Orte, die ihrem Zentrum am nächsten liegen.',
      'Was gilt auf der gemeinsamen Kante zweier Zellen?',
      'Gleicher Abstand zu beiden Zentren',
      'Abstand null',
      'Die Kante liegt auf der Mittelsenkrechten. Hier bestimmt die Nähe zu den Zentren die Struktur.',
    ],
    [
      'cosmicfractal',
      'Wie weit reicht das Muster?',
      'Wir entfernen uns von einer simulierten Gruppe aus Punkten. Gruppen bilden größere Gruppen.',
      'Beweist dieses Bild eine unendliche Hierarchie im All?',
      'Nein',
      'Ja',
      'Das Modell hat endlich viele Stufen. Ähnliche Strukturen auf einigen Skalen belegen keine Selbstähnlichkeit auf allen Skalen.',
    ],
  ]),
  movie('bewegung', 'Vom Stillstand zur Bewegung', ['Analysis', 'Physik'], 'Einstieg', 137, [
    [
      'linear2d',
      'Eine Spur der Zeit',
      'Oben fährt ein Punkt auf einer Strecke. Unten wächst die Zeit nach rechts, der Ort nach oben.',
      'Wie verläuft die Kurve während einer Pause?',
      'Waagerecht',
      'Senkrecht',
      'Die Zeit läuft weiter, der Ort bleibt gleich. Die Steigung ist null.',
    ],
    [
      'linear2d',
      'Gleiche Wege in gleicher Zeit',
      'Vergleiche die Höhen der Stufen bei gleichen Zeitabständen.',
      'Was bedeutet eine konstante Steigung?',
      'Konstante Geschwindigkeit',
      'Konstante Zunahme der Geschwindigkeit',
      'Für s(t) = v·t ist die Steigung v. Eine steilere Gerade bedeutet hier eine schnellere Bewegung.',
      ['Geschwindigkeit', 0, 1, 0.05, 0.65, 'Beobachte, wie sich die Höhe der Stufen verändert.'],
    ],
    [
      'parabola2d',
      'Immer schneller',
      'Bei s(t) = t² wachsen die Wege in gleich langen Zeitabschnitten.',
      'Wie weit geht es von t = 1 bis t = 2?',
      'Drei Einheiten',
      'Zwei Einheiten',
      'Der Ort steigt von 1² auf 2². Die Differenz ist 4 − 1 = 3.',
    ],
    [
      'exponential2d',
      'Verdopplung',
      'Die goldene Kurve zeigt 2ᵗ. Vergleiche ihre Höhe in gleichen Zeitabständen.',
      'Was bleibt pro Zeiteinheit gleich?',
      'Der Faktor',
      'Die Differenz',
      'Auf 1 folgen 2, 4 und 8. Verdopplung bedeutet einen festen Faktor und wachsende Zuwächse.',
    ],
    [
      'plotter2d',
      'Zwei Punkte bestimmen eine Gerade',
      'Zurück zur Parabel. Die Goldlinie verbindet zwei Punkte mit Zeitabstand h.',
      'Was misst die Steigung der Sekante?',
      'Die mittlere Geschwindigkeit',
      'Den zurückgelegten Weg',
      'Die Steigung ist Δs / Δt. Je kleiner der Abstand, desto lokaler wird die Messung.',
      ['Zeitabstand h', 0.01, 2, 0.01, 1, 'Schiebe den zweiten Punkt bis dicht an den ersten.'],
    ],
    [
      'parabola2d',
      'Der Grenzwert',
      'Der zweite Punkt rückt an den ersten heran. Die Sekante nähert sich der Tangente.',
      'Welche Steigung hat s(t) = t² bei t = 1?',
      '2',
      '1',
      '( (1 + h)² − 1 ) / h = 2 + h. Für h → 0 bleibt die Momentangeschwindigkeit 2.',
    ],
    [
      'linear2d',
      'Vom Ort zur Beschleunigung',
      'Vergleiche von oben nach unten Ort, Geschwindigkeit und Beschleunigung. Jede Reihe hat ihre eigene Skala.',
      'Was ergibt die Ableitung von v(t) = 2t?',
      'Die Konstante 2',
      'Noch eine Parabel',
      'Aus s(t) = t² wird v(t) = 2t. Dessen Steigung ist die konstante Beschleunigung a = 2.',
    ],
    [
      'plotter2d',
      'Der Rückweg über die Fläche',
      'Die Streifen unter v(t) = 2t nähern die Ortsänderung an. Vergleiche sie mit dem Dreieck.',
      'Welche Angabe fehlt für den absoluten Ort?',
      'Der Startort',
      'Die Endgeschwindigkeit',
      'Die Fläche von 0 bis t ist t². Addiere s(0) und du erhältst s(t) = s(0) + t².',
      [
        'Streifen',
        2,
        64,
        1,
        12,
        'Die linken Rechtecke unterschätzen die Fläche. Verfeinere die Zerlegung.',
      ],
    ],
  ]),
  ...secondSeries.map((args) => movie(...args)),
  ...thirdSeries.map((args) => movie(...args)),
  {
    film: POINT_TO_GALAXY,
    tags: ['Natur', 'Kosmos'],
    level: 'Einstieg',
    preview: 0,
    tries: [
      ...TRIES,
      {
        id: 'vergleich',
        from: 129,
        to: 143.7,
        button: 'Spiralen vergleichen',
        label: 'Öffnung b',
        ends: ['0,10', '0,31'],
        step: 0.001,
        modes: [],
        range: () => [0.1, 0.31],
        start: () => 0.18,
        time: () => 135,
        title: (v) => 'Schale · b = ' + v.toFixed(3).replace('.', ',') + ' · Faktor ' + decimal(perTurn(v)),
        text: () =>
          'Verändere nur die Schalenkurve. Ab welchem b öffnet sie sich weiter als der Sturm? F = exp(2πb).',
      } as FilmTry,
    ],
    stops,
    transcript,
  },
];
export const historyKey = (id: string) => 'phiraum:film:' + id;
export function position(id: string) {
  try {
    return Number(localStorage.getItem(historyKey(id))) || 0;
  } catch {
    return 0;
  }
}

const decimal = (x: number) => x.toFixed(2).replace('.', ',');
export function measurement(id: string, time: number, hand?: number) {
  time = sceneTime(id, time);
  if (id === 'planeten' && Math.floor(time / 30) === 5 && hand !== undefined)
    return (
      'Versatz ' +
      decimal(hand) +
      ' · ' +
      (hand === 0 ? 'zentral' : shadow(hand).hit ? 'Kernschatten trifft' : 'Kernschatten verfehlt')
    );
  if (id === 'sonne' && time >= 120 && time < 150)
    return 'v/v₀ = ' + decimal(hand ?? 0.65 + 0.5 - 0.5 * Math.cos((time % 30) * 0.26));
  if (id === 'planeten' && time >= 30 && time < 90) {
    const ratio = time < 60 ? 3 : (hand ?? 9);
    const progress = time < 60 ? (time - 30) / 15 : hand === undefined ? (time - 60) / 30 : 1;
    return 'Innen ' + decimal(progress * ratio) + ' · Außen ' + decimal(progress * 2) + ' Umdrehungen';
  }
  const i = Math.floor(time / 30),
    t = time % 30;
  const extra = reading(id, time, hand) ?? thirdReading(id, time, hand);
  if (extra) return extra;
  if (id === 'kreis-zur-welle') {
    if (!i) {
      const a = t * 1.65 * (hand ?? 1);
      return 'cos = ' + decimal(Math.cos(a)) + '   ·   sin = ' + decimal(Math.sin(a));
    }
    if (i === 2)
      return '3 : 2   ·   φ = ' + Math.round(hand ?? (0.8 * Math.sin(t * 0.4) * 180) / Math.PI) + '°';
    if (i === 4) return 'Δφ = ' + Math.round(hand ?? 90 * (1 - Math.cos(t * 0.35))) + '°';
    if (i === 5) return 'Frequenzen   ' + spectrum(t, hand).join(' · ');
  }
  if (id === 'ordnung-zu-chaos') {
    if (i === 1)
      return 't = ' + decimal(t) + ' s   ·   Δθ₀ = ' + (hand ?? 0.01).toLocaleString('de-DE') + '°';
    if (i === 7) return 'r = ' + decimal(hand ?? 2.5 + t / 20);
  }
  if (id === 'unendlichkeit' && i === 3) {
    const { q } = intervals(t, hand);
    if (hand === undefined && t < 16) return 'q = ⅓ · zwei Kopien pro Schritt';
    return 'q = ' + decimal(q) + '   ·   D = ' + decimal(Math.log(2) / Math.log(1 / q));
  }
  if (id === 'bewegung') {
    const x = 0.5 - 0.5 * Math.cos(t * 0.45);
    if (i === 1) return 't = ' + decimal(x) + '   ·   s = ' + decimal(x * (hand ?? 0.65));
    if (i === 2 || i === 3)
      return 't = ' + decimal(3 * x) + '   ·   s = ' + decimal(i === 2 ? 9 * x * x : 2 ** (3 * x));
    if (i === 4 || i === 5) {
      const h = hand ?? (i === 4 ? 1 + 0.94 * Math.sin(t * 0.3) : 2 * (1 - ramp(t, 1, 24)));
      return 'h = ' + decimal(h) + '   ·   Steigung = ' + decimal(2 + h);
    }
    if (i === 6) {
      const t = hand ?? x;
      return (
        't = ' +
        decimal(t) +
        ' s · s = ' +
        decimal(t * t) +
        ' m · v = ' +
        decimal(2 * t) +
        ' m/s · a = 2 m/s²'
      );
    }
    if (i === 7) {
      const n = hand ?? 2 + Math.floor(60 * (t / 30) ** 2);
      return 't = 1   ·   ' + n + ' Streifen   ·   Summe = ' + decimal(1 - 1 / n);
    }
  }
}
