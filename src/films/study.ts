import { POINT_TO_GALAXY as film } from './pointToGalaxy';
import { SQUARE_SIDES } from './fibonacciSquares';

export const stops = [
  {
    at: 16,
    ask: 'Welche Seite folgt auf 2 und 3?',
    choices: ['4', '5', '6'],
    correct: 1,
    hints: [
      'Die Differenz ist nicht immer 1. Addiere die beiden letzten Zahlen.',
      '2 + 3 = 5. Die nächsten Seiten sind 8 und 13.',
      'Multiplizieren ergibt 6. Welche Summe erhältst du?',
    ],
  },
  {
    at: 31,
    ask: 'Was nähert sich dem Goldenen Schnitt?',
    choices: ['Die Seitenlänge', 'Die Fläche', 'Das Seitenverhältnis'],
    correct: 2,
    hints: [
      'Die Quadrate werden immer größer. Suche eine Größe, die sich stabilisiert.',
      'Auch die Fläche nimmt weiter zu. Vergleiche stattdessen die Seiten.',
      '55 / 34 ≈ 1,618. Die Quotienten benachbarter Fibonacci-Zahlen nähern sich φ.',
    ],
  },
  {
    at: 50.5,
    ask: 'Welcher Winkel erzeugt drei Speichen?',
    choices: ['120°', '135°', '144°'],
    correct: 0,
    hints: [
      '3 · 120° = 360°. Der vierte Kern liegt wieder in der ersten Richtung.',
      '8 · 135° ergeben drei volle Runden. Das erzeugt acht Speichen.',
      '5 · 144° ergeben zwei volle Runden. Es entstehen fünf Speichen.',
    ],
  },
  {
    at: 59.4,
    ask: 'Welche Fibonacci-Zahl folgt auf 21 und 34?',
    choices: ['47', '55', '68'],
    correct: 1,
    hints: [
      '47 ist 34 + 13. Welche Zahl kommt unmittelbar vor 34?',
      '21 + 34 = 55. Diese Addition führt die Folge fort.',
      '68 ist das Doppelte von 34. Addiere die zwei verschiedenen Nachbarn.',
    ],
  },
  {
    at: 71.7,
    ask: 'Die Schale ist enger gewickelt. Wie musst du b ändern?',
    choices: ['Verkleinern', 'Vergrößern', 'Unverändert lassen'],
    correct: 0,
    hints: [
      'r(θ) = a · exp(bθ). Nach einer Runde ist θ = 2π. Ein kleineres b verkleinert den Faktor exp(2πb).',
      'Mit größerem b liegt die Linie nach einer Runde noch weiter außen.',
      'Der goldene Faktor 6,85 ist bereits zu groß. Verändere die Öffnung.',
    ],
  },
  {
    at: 94,
    ask: 'Wofür steht der Faktor 4,81 beim Sturm?',
    choices: ['Windgeschwindigkeit', 'Radiusverhältnis', 'Dauer einer Drehung'],
    correct: 1,
    hints: [
      'Die Kurve vergleicht Abstände vom Zentrum. Dafür braucht man keine Zeitmessung.',
      'Miss auf demselben Strahl zwei aufeinanderfolgende Windungen. Der äußere Radius ist etwa 4,81-mal so groß.',
      'Die Umdrehung bezeichnet den Weg auf der Kurve. Über die Dauer sagt die Zeichnung nichts aus.',
    ],
  },
  {
    at: 105,
    ask: 'Warum bleibt der Sturm aus dem Orbit so gut sichtbar?',
    choices: ['Die Erde schrumpft', 'Der Sturm ist im Bild vergrößert'],
    correct: 1,
    hints: [
      'Die Kamera entfernt sich. Achte auf den Hinweis zum Maßstab.',
      'Die Darstellung überhöht seine Größe, damit du ihn wiederfindest.',
    ],
  },
  {
    at: 126,
    ask: 'Welches Modell hat den größeren Radiusfaktor?',
    choices: ['Galaxie', 'Schale', 'Beide gleich'],
    correct: 0,
    hints: [
      '4,24 ist größer als 3,02. Der Galaxienarm öffnet sich in diesem Modell stärker.',
      'Die Schale erreicht rund 3,02, die Galaxie mehr als 4.',
      'Vergleiche die Werte nach einer ganzen Umdrehung.',
    ],
  },
  {
    at: 143,
    ask: 'Abschlussfrage · Was haben die vier Kurven gemeinsam?',
    choices: ['Dasselbe b', 'Dieselbe physikalische Ursache', 'Dieselbe Gleichungsfamilie'],
    correct: 2,
    hints: [
      'Die Ausgangswerte für b sind verschieden. Wir haben sie im Vergleich angeglichen.',
      'Das Wachstum einer Schale und eine Luftströmung haben unterschiedliche Ursachen.',
      'Alle vier Kurven folgen r(θ) = a · exp(bθ). Die goldene Spirale ist ein Sonderfall.',
    ],
  },
];

export const transcript = film.captions.map((c) => {
  const text = c.text;
  const body =
    typeof text === 'string'
      ? text
      : c.from === 51
        ? 'In der ersten Richtung zählen wir 21 Arme.'
        : c.from === 55
          ? 'In der anderen Richtung zählen wir 34 Arme.'
          : c.from < 18
            ? '1 + 1 = 2, 1 + 2 = 3, 2 + 3 = 5, 3 + 5 = 8.'
            : SQUARE_SIDES.slice(5)
                .map((n, i) => n + ' + ' + SQUARE_SIDES[i + 4] + ' = ' + (n + SQUARE_SIDES[i + 4]))
                .join(', ') + '. Das Verhältnis nähert sich 1,618.';
  return { ...c, body };
});
