import { PatternDerivation } from './types';

export const NATURE_MATH_DERIVATIONS = {
  fibonacci: {
    keyEquation: 'rₙ = c√n   ·   θₙ = nα',
    principle: 'Gleich viel Fläche pro Kern',
    steps: [
      'Für n Kerne mit je einer Fläche A soll eine Kreisscheibe die Fläche nA haben. Aus πrₙ² = nA folgt rₙ = √(A/π) · √n.',
      'Drehe jeden neuen Kern um denselben Winkel α weiter. Nach n Schritten beträgt der gesamte Drehwinkel nα. Für die sichtbare Richtung zählen nur die Reste nach vollen Umdrehungen.',
      'Ist α/360° ein gekürzter Bruch p/q, wiederholt sich die Richtung nach q Schritten. Bei 135° ist der Bruch 3/8. Die acht Richtungen bilden acht Speichen.',
      'Für den goldenen Winkel gilt α = 360°/φ² ≈ 137,5078°. Die Näherungen 3/8, 5/13 und 8/21 zeigen, warum Fibonacci-Zahlen bei den Spiralreihen auftreten. Der Regler startet bei gerundeten 137,5°.',
    ],
    symbols: [
      { sym: 'n', meaning: 'Laufende Nummer des Kerns, beginnend bei 0' },
      { sym: 'c', meaning: 'Längenskala √(A/π) für die flache Scheibe' },
      { sym: 'α', meaning: 'Winkel zwischen zwei aufeinanderfolgenden Kernen' },
      { sym: 'θₙ', meaning: 'Gesamter Drehwinkel nach n Schritten' },
      { sym: 'φ', meaning: 'Goldener Schnitt (1 + √5) / 2' },
    ],
  },
  nautilus: {
    keyEquation: 'r(θ) = r₀ · e^(bθ)',
    principle: 'Eine Drehung skaliert die ganze Spirale',
    steps: [
      'Für gleiche Winkelschritte soll der Radius um denselben Anteil wachsen. Bei sehr kleinen Schritten bedeutet das dr/dθ = b · r.',
      'Teile durch r und integriere von 0 bis θ. Das ergibt ln(r/r₀) = bθ. Die Exponentialfunktion liefert r = r₀ · e^(bθ).',
      'Nach einer vollen Runde ist der Quotient r(θ + 2π) / r(θ) = e^(2πb). Er hängt nur von b ab. Die echte Schale kann von dieser idealisierten Spirale abweichen.',
    ],
    symbols: [
      { sym: 'r₀', meaning: 'Radius bei Winkel null' },
      { sym: 'θ', meaning: 'Winkel im Bogenmaß, 2π entspricht einer Runde' },
      { sym: 'b', meaning: 'Relative Wachstumsrate pro Radiant' },
    ],
  },
  rose: {
    keyEquation: 'u(θ) = |cos(nθ/2)|   ·   Δθ = 360°/n',
    principle: 'Aus einer Welle werden n Blattspitzen',
    steps: [
      'Die Modellkurve einer Schicht nutzt den Betrag einer Kosinuswelle. Die Spitzen liegen dort, wo der Betrag den Wert eins erreicht.',
      'Das passiert bei nθ/2 = kπ. Zwei benachbarte Spitzen liegen daher 2π/n auseinander. Auf eine Umdrehung passen genau n Spitzen.',
      'Das Modell formt aus u den Radius mit r = R · (0,34 + 0,72 · uᵖ). Der Exponent rundet die einzelnen Blätter. Jede weitere Schicht kann gedreht und gewölbt werden.',
    ],
    symbols: [
      { sym: 'n', meaning: 'Anzahl der Blätter in einer Schicht' },
      { sym: 'θ', meaning: 'Winkel relativ zum Beginn der Schicht' },
      { sym: 'k', meaning: 'Ganze Zahl, die eine Spitze nummeriert' },
      { sym: 'R, p', meaning: 'Größenfaktor und Formexponent der Schicht' },
    ],
  },
  lsystem: {
    keyEquation: 'Lₙ = L₀ qⁿ,   Lₙ₊₁ = q Lₙ',
    principle: 'Rekursive Längenskalierung und Verzweigung',
    steps: [
      'Starte mit der Länge L₀. Jede Verzweigung speichert die aktuelle Position und Richtung, damit mehrere Äste am selben Punkt beginnen.',
      'Ein Kindast erhält den Anteil q der Länge des Elternasts. Nach zwei Schritten sind es q · q · L₀. Wiederhole die Multiplikation n-mal.',
      'Für 0 < q < 1 werden spätere Äste kürzer. Der Drehwinkel verändert die Richtung, ohne diese Längenregel zu ändern.',
    ],
    symbols: [
      { sym: 'L₀', meaning: 'Ausgangslänge' },
      { sym: 'n', meaning: 'Tiefe der Verzweigung' },
      { sym: 'q', meaning: 'Längenfaktor je Stufe' },
    ],
  },
  barnsley: {
    keyEquation: 'xₙ₊₁ = Aᵢ xₙ + bᵢ   mit Wahrscheinlichkeit pᵢ',
    principle: 'Iteriertes Funktionensystem (IFS) als Kontraktions-Attraktor',
    steps: [
      'Vier affine Kontraktionen f₁…f₄ bilden den ganzen Farn verkleinert auf Stiel, Hauptwedel sowie linkes und rechtes Fiederblättchen ab.',
      'Sind alle vier Abbildungen in derselben Norm Kontraktionen, verkleinert auch die Vereinigung ihrer Bilder Abstände zwischen kompakten Mengen in der Hausdorff-Metrik. Der Fixpunktsatz liefert einen eindeutigen kompakten Attraktor.',
      'Beim Chaosspiel wählt man die Abbildungen mit festen positiven Gewichten, deren Summe eins ist. Häufigere Abbildungen erzeugen mehr Punkte in ihrem Bereich. Die Gewichte müssen nicht proportional zu den Flächen sein.',
    ],
    symbols: [
      { sym: 'Aᵢ', meaning: '2×2- bzw. 3×3-Skalierungs- und Rotationsmatrix' },
      { sym: 'pᵢ', meaning: 'Auswahlwahrscheinlichkeit für Abbildung fᵢ' },
    ],
  },
  helix: {
    keyEquation: 'P(t,δ) = (R cos(t+δ), h·t, R sin(t+δ))',
    principle: 'Zwei Schraubenlinien um eine Achse',
    steps: [
      'Die Koordinaten x und z erfüllen x² + z² = R². Von oben gesehen bewegt sich ein Punkt auf einem Kreis.',
      'Setze die Höhe y gleich h · t. Nach einer vollen Umdrehung um 2π ist der Punkt um 2πh gestiegen.',
      'Der zweite Strang hat bei derselben Höhe einen Winkelversatz δ. Im Modell beträgt er 2,41 Radiant. So entstehen eine breite und eine schmale Furche.',
    ],
    symbols: [
      { sym: 'R', meaning: 'Radius des Strangs' },
      { sym: 't', meaning: 'Drehwinkel im Bogenmaß' },
      { sym: 'h', meaning: 'Höhenzuwachs pro Radiant' },
      { sym: 'δ', meaning: 'Winkelversatz gegenüber dem ersten Strang' },
    ],
  },
  piRoll: {
    keyEquation: 'U = π · D   ⇔   π = U / D ≈ 3,14159…',
    principle: 'Proportionalität von Umfang und Durchmesser',
    steps: [
      'Jeder Kreis ist eine maßstäbliche Vergrößerung oder Verkleinerung des Einheitskreises.',
      'Deshalb wächst der Umfang U im exakt selben Verhältnis wie der Durchmesser D: Verdoppelt man D, verdoppelt sich auch U.',
      'Der feste Quotient U / D ist für alle Kreise identisch. Diese Naturkonstante heißt π.',
      'Beim Abrollen sieht man direkt: U = 1·D + 1·D + 1·D + 0,14159…·D.',
    ],
    symbols: [
      { sym: 'D', meaning: 'Durchmesser des Kreises (D = 2r)' },
      { sym: 'U', meaning: 'Kreisumfang (abgerollte Randlänge)' },
      { sym: 'π', meaning: 'Konstantes Verhältnis U / D ≈ 3,14159…' },
    ],
  },
  pi: {
    keyEquation: 'n · sin(π/n) < π < n · tan(π/n)',
    principle: 'Deterministische Intervallschachtelung nach Archimedes',
    steps: [
      'Ein Kreis mit Durchmesser D = 1 (Radius r = 1/2) hat den genauen Umfang π.',
      'Ein einbeschriebenes regelmäßiges n-Eck besteht aus n gleichen Sehnen der Länge sin(π/n). Sein Gesamtumfang ist U_innen = n · sin(π/n) < π.',
      'Ein umbeschriebenes regelmäßiges n-Eck berührt den Kreis mit n Tangentenstücken der Länge tan(π/n). Sein Gesamtumfang ist U_außen = n · tan(π/n) > π.',
      'Für wachsendes n streben beide Grenzen gegen π. Der Fehler schrumpft dabei ungefähr mit 1 / n².',
    ],
    symbols: [
      { sym: 'n', meaning: 'Eckenzahl der beiden regelmäßigen Vielecke' },
      { sym: 'U_innen', meaning: 'Untergrenze aus dem einbeschriebenen n-Eck' },
      { sym: 'U_außen', meaning: 'Obergrenze aus dem umbeschriebenen n-Eck' },
    ],
  },
  piArea: {
    keyEquation: 'A = (π · r) · r = π · r²   ·   π ≈ 4 · T / N',
    principle: 'Flächenumlegung und stochastische Flächenschätzung',
    steps: [
      'Zerteilt man einen Kreis in n gleich große Sektoren und legt sie abwechselnd mit der Spitze nach oben und unten, entsteht eine fast rechteckige Figur.',
      'Die Hälfte des Umfangs (π · r) bildet die eine Seite, die andere Hälfte die gegenüberliegende. Die Höhe nähert sich dem Radius r.',
      'Für n → ∞ erhält man ein exaktes Rechteck mit dem Flächeninhalt A = (π · r) · r = π · r².',
      'Im Viertelquadrat der Seitenlänge r bedeckt der Viertelkreis die Fläche π·r²/4. Der Anteil zufälliger Treffer T/N schätzt also π/4, und 4·T/N nähert π an.',
    ],
    symbols: [
      { sym: 'r', meaning: 'Kreisradius (zugleich Seitenlänge des Viertelquadrats)' },
      { sym: 'n', meaning: 'Anzahl der gleich großen Kuchenstücke' },
      { sym: 'T, N', meaning: 'Treffer im Viertelkreis und Gesamtzahl der Zufallspunkte' },
    ],
  },
  ulam: {
    keyEquation: 'n ∈ ℕ → (x(n), y(n)) auf Quadratspirale,   markiert falls prim(n)',
    principle: 'Diagonale Häufung durch primzahlreiche quadratische Polynome',
    steps: [
      'Auf einem diagonalen Strahl durch die Mitte wächst die Seitenlänge je Runde um zwei. Die quadratischen Eckzahlen (2k + 1)² und die weiteren Ecken im Abstand 2k liefern Folgen der Form 4k² + bk + c.',
      'Beispielsweise ergibt die Ecke (2k + 1)² − 2k für k = 1, 2, 3 die Zahlen 7, 21, 43. Manche Strahlen enthalten viele Primzahlen, aber schon 21 ist zusammengesetzt.',
      'Dadurch erscheinen auf der Spirale markante diagonale Linien hoher Primzahldichte statt gleichförmigen Rauschens.',
    ],
    symbols: [
      { sym: 'P(k)', meaning: 'Quadratisches Polynom entlang einer Spiral-Diagonalen' },
      { sym: 'prim(n)', meaning: 'Indikatorfunktion: 1 für Primzahlen, sonst 0' },
    ],
  },
  sieve: {
    keyEquation: 'Für p = 2, 3, 5, … ≤ √N: streiche k · p mit k ≥ p',
    principle: 'Ausschlussverfahren über den kleinsten Primfaktor bis zur Wurzel',
    steps: [
      'Jede zusammengesetzte Zahl n ≤ N lässt sich als Produkt n = a · b mit 2 ≤ a ≤ b schreiben.',
      'Wären beide Faktoren größer als √N, müsste ihr Produkt a · b > N sein – ein Widerspruch. Daher ist mindestens ein Teiler ≤ √N.',
      'Streiche die 1 vorab. Jede zusammengesetzte Zahl hat einen Primteiler bis √N. Nach dem Sieben bleiben ab 2 genau die Primzahlen übrig.',
      'Beginne bei p². Jedes kleinere Vielfache kp mit 2 ≤ k < p hat schon einen Primteiler kleiner als p. Die Primzahl p selbst bleibt stehen.',
    ],
    symbols: [
      { sym: 'N', meaning: 'Obergrenze der untersuchten natürlichen Zahlen' },
      { sym: 'p', meaning: 'Aktiver Primfaktor, dessen Vielfache entfernt werden' },
      { sym: '√N', meaning: 'Wurzelgrenze: Danach sind alle übrigen Zahlen prim' },
    ],
  },
  primeCount: {
    keyEquation: 'π(x) ~ x / ln(x)   ·   Li(x) = ∫₂ˣ dt / ln(t)',
    principle: 'Lokale Teilerstruktur trifft globale Primzahldichte',
    steps: [
      'Jede natürliche Zahl n > 1 besitzt mindestens zwei Teiler (1 und sich selbst). Genau dann, wenn es bei d(n) = 2 bleibt, ist n eine Primzahl.',
      'Die Stufenfunktion π(x) zählt alle Primzahlen ≤ x. Bei jeder Primzahl springt die Treppe um genau 1 nach oben.',
      'Nach dem Primzahlsatz von Hadamard und de la Vallée Poussin wächst π(x) langfristig genauso schnell wie x / ln(x) – die mittlere Dichte sinkt etwa wie 1 / ln(x).',
      'Das logarithmische Integral Li(x) summiert diese Dichte von 2 bis x auf und schmiegt sich meist noch deutlich enger an die Primzahl-Treppe an.',
    ],
    symbols: [
      { sym: 'd(n)', meaning: 'Anzahl der positiven Teiler von n (für Primzahlen gilt d = 2)' },
      { sym: 'π(x)', meaning: 'Exakte Anzahl aller Primzahlen bis x' },
      { sym: 'Li(x)', meaning: 'Logarithmisches Integral als präzise Näherung für π(x)' },
    ],
  },
  fibSphere: {
    keyEquation: 'yᵢ = 1 − 2i / (N − 1),   rᵢ = √(1 − yᵢ²),   θᵢ = i · Δθ',
    principle: 'Flächentreue Zylinderprojektion kombiniert mit dem Goldenen Winkel',
    steps: [
      'Wählt man die Höhe yᵢ gleichmäßig zwischen −1 und +1, besitzt jeder schmale Breitenstreifen derselben Höhe exakt denselben Flächeninhalt auf der Einheitskugel.',
      'Der zugehörige Kreisradius in Höhe yᵢ ist rᵢ = √(1 − yᵢ²), damit alle Punkte exakt auf x² + y² + z² = 1 liegen.',
      'Schreitet der Azimutwinkel θᵢ mit dem Goldenen Winkel Δθ = 360° · (1 − 1/φ) ≈ 137,508° fort, entstehen keine radialen Speichen und keine Ballungen an den Polen.',
      'Schiebt man zum Vergleich auf das Längen-/Breitengrad-Gitter um, schrumpfen die Kreisradien an Nord- und Südpol auf null – die Abstände kollabieren dort sichtbar.',
    ],
    symbols: [
      { sym: 'Δθ', meaning: 'Drehwinkel zwischen zwei aufeinanderfolgenden Punkten (Goldener Winkel ≈ 137,508°)' },
      { sym: 'yᵢ', meaning: 'Gleichmäßig verteilte Höhe auf der Einheitskugel von +1 bis −1' },
      { sym: 'rᵢ', meaning: 'Radius des Breitenkreises in Höhe yᵢ' },
    ],
  },
  growth: {
    keyEquation: 'E(t) = a e^(kt)   ·   G(t) = a + 3,8kt',
    principle: 'Gleiche Startwerte und verschiedene Zuwächse',
    steps: [
      'Die Gerade G gewinnt in jedem Zeitschritt 3,8k dazu. Bei der Exponentialkurve E multipliziert jeder Schritt den bisherigen Wert mit eᵏ.',
      'Für a > 0 und k > 0 wächst E schließlich schneller als jede Gerade. Um einen Schnittpunkt zu finden, löse a e^(kt) = a + 3,8kt numerisch. Der Startpunkt t = 0 gehört immer dazu.',
      'Die logistische Kurve der Szene ist L / (1 + (L/a − 1)e^(−1,6kt)). Bei t = 0 ergibt das a. Für große t nähert sie sich L.',
      'Bei halber Höhe ist der Nenner zwei. Für k > 0 und 0 < a < L folgt t = ln(L/a − 1)/(1,6k). Bei a > L/2 liegt dieser Zeitpunkt bereits vor dem Start.',
    ],
    symbols: [
      { sym: 't', meaning: 'Zeit in Modelleinheiten' },
      { sym: 'a', meaning: 'Gemeinsamer Anfangswert' },
      { sym: 'k', meaning: 'Rate des exponentiellen Wachstums' },
      { sym: 'L', meaning: 'Obergrenze der logistischen Kurve' },
    ],
  },
} satisfies Record<
  'fibonacci' | 'fibSphere' | 'nautilus' | 'rose' | 'lsystem' | 'barnsley' | 'helix' | 'piRoll' | 'pi' | 'piArea' | 'ulam' | 'sieve' | 'primeCount' | 'growth',
  PatternDerivation
>;
