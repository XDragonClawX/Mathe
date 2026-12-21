import { additionalExamples } from './learningExamples';
import type { PatternId } from './schema';

export const levels = [
  ['intro', 'Entdecken'],
  ['observe', 'Verstehen'],
  ['math', 'Vertiefen'],
] as const;
export type Level = typeof levels[number][0];
export type Preference = Level | 'auto';
export const preferenceKey = 'phiraum.readingLevel.v1';

export function loadPreference(): Preference {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return levels.find(([id]) => id === saved)?.[0] ?? 'auto';
  } catch { return 'auto'; }
}

export function recommendedLevel(experiment: boolean, questions: readonly {id: string}[],
  solved?: ReadonlySet<string>): Level {
  if (!experiment) return 'intro';
  return questions.length && questions.every(q => solved?.has(q.id)) ? 'math' : 'observe';
}

export interface Example {
  bridge: string;
  explore: string;
  explain: string;
  problem: string;
  solution: string;
}
export const examples: Record<PatternId, Example> = {
  ...additionalExamples,
  fibonacci: {
    bridge: 'Für eine Wiederholung nach n Schritten muss n · α = 360° · k gelten. Bei 135° ist α/360° = 3/8. Der gekürzte Nenner 8 gibt die kleinste Schrittzahl an.',
    explore: 'Stell dir vor, du legst Sonnenblumenkerne im Kreis aus. Nach jedem Kern drehst du dich gleich weit und gehst ein Stück nach außen. Wann siehst du Speichen wie bei einem Fahrrad?',
    explain: 'Zähle acht Schritte. Bei 135° sind das 1 080°, also genau drei Runden. Bei 137,5° kommst du 20° weiter. Deshalb trifft der achte Schritt die alte Richtung nicht mehr.',
    problem: 'Der Regler zeigt 137,5°. Nach wie vielen Schritten wiederholt sich die Richtung exakt? Was ändert sich beim exakten Goldenen Winkel?',
    solution: '137,5 / 360 = 55 / 144. Der Bruch ist vollständig gekürzt. Nach 144 Schritten sind 55 Runden vollendet. Beim exakten Goldenen Winkel ist der Anteil 1/φ² irrational. Keine positive ganze Schrittzahl ergibt eine volle Zahl von Runden.',
  },
  parabola2d: {
    bridge: 'Setze h + t und h − t ein. Beide liefern at² + k. Die Symmetrieachse ist daher x = h und die Steigung 2a(x − h) verschwindet dort.',
    explore: 'Stell dir eine Schüssel vor. Dreh sie auf den Kopf. Was wird aus ihrem tiefsten Punkt? Suche denselben Wechsel an der Kurve.',
    explain: 'In der Grundform f(x) = a(x − h)² + k ist das Quadrat nie negativ. Bei a > 0 liegen alle anderen Punkte höher als der Scheitel, bei a < 0 tiefer. Bei a = 0 bleibt eine waagerechte Gerade.',
    problem: 'Wann berührt eine Parabel die x-Achse genau einmal? Begründe es ohne Zeichnung.',
    solution: 'Für a ≠ 0 gilt (x − h)² = −k/a. Genau eine reelle Lösung gibt es bei k = 0. Dann ist x = h eine doppelte Nullstelle und f′(h) = 0.',
  },
  fourier: {
    bridge: 'Die Phase von sin(nt) nimmt in einer Periode um 2π zu. Aus nT = 2π folgt T = 2π/n für die n-te Harmonische.',
    explore: 'Zeichne in Gedanken eine Welle mit dem Finger nach. Stell dir vor, auf jedem großen Bogen sitzen mehrere kleine Wellen. Wie verändert sich die Spitze?',
    explain: 'Die Amplitude verändert die Höhe. Eine zusätzliche Schwingung verändert die Form. Die dritte Harmonische schafft in der Zeit eines Grundtons drei Schwingungen.',
    problem: 'Vergleiche sin(t) und sin(t) + sin(3t)/3 bei t = π/2. Was folgt für die Höhe an dieser Stelle?',
    solution: 'sin(π/2) = 1 und sin(3π/2) = −1. Die Summe ist 2/3. Hier wird die Welle niedriger, obwohl ein weiterer Ton hinzukommt.',
  },
  resonance: {
    bridge: 'Bei gleichförmigen Umläufen mit Perioden Tᵢ und Tₐ wächst der Vorsprung pro Zeit um 1/Tᵢ − 1/Tₐ Runden. Der Kehrwert gibt die Zeit bis zum nächsten Überholen an.',
    explore: 'Zwei Läufer starten nebeneinander auf Kreisbahnen. Der innere läuft schneller. Wann stehen beide wieder gleichzeitig an ihren Startlinien?',
    explain: 'Schafft der innere Planet drei Runden, während der äußere zwei schafft, sind beide wieder am Start. Ein Überholen kann schon früher stattfinden.',
    problem: 'Im Modell legt der innere Planet fünf Runden zurück, während der äußere drei schafft. Wie oft überholt er ihn bis zur Rückkehr einschließlich des Endpunkts?',
    solution: 'Der Vorsprung wächst von null auf 5 − 3 = 2 Runden. Bei jeder vollen Runde Vorsprung gibt es eine neue gemeinsame Richtung. Das passiert zweimal, nach der halben und der ganzen Zeit.',
  },
  lorenz: {
    bridge: 'Ein Gleichgewicht verlangt, dass alle drei Änderungsraten verschwinden. Schon die erste Gleichung σ(y − x) = 0 schränkt bei σ > 0 die Suche auf die Ebene y = x ein.',
    explore: 'Die Spur erinnert an zwei Schmetterlingsflügel. Verfolge eine einzige Runde. Kannst du erraten, nach wie vielen Runden die Spur die Seite wechselt?',
    explain: 'Eine andere Startposition verändert den Anfang der Reise. Mit ρ änderst du dagegen die Bewegungsregel selbst. Halte die beiden Versuche auseinander, wenn du Bahnen vergleichst.',
    problem: 'Setze im Lorenz-System alle drei Ableitungen auf null. Wann gibt es neben dem Ursprung zwei weitere Gleichgewichte?',
    solution: 'Für σ, β > 0 folgt y = x. Bei x ≠ 0 gilt dann z = ρ − 1 und x² = β(ρ − 1). Für ρ > 1 gibt es zwei Lösungen. Bei der einen ist x = y positiv, bei der anderen negativ.',
  },
};
