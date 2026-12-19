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
    keyEquation: 'F → F[+F]F[−F]F   (rekursive Lindenmayer-Grammatik)',
    principle: 'Parallele String-Ersetzung mit Schildkröten-Geometrie in 3D',
    steps: [
      'Ein Axiom-String kodiert Stammabschnitte (F) sowie Stapelspeicher-Marken ([ sichern, ] zurückspringen).',
      'In jeder Generation werden alle Symbole gleichzeitig nach deterministischen oder leicht stochastischen Produktionsregeln ersetzt.',
      'Eine 3D-Turtle interpretiert Drehoperatoren (+, −, &, ^, /, \\) über Rotationsmatrizen und skaliert Astlängen nach da Vincis Flächenregel r_parent² ≈ Σ r_child².',
    ],
    symbols: [
      { sym: 'F', meaning: 'Wachstumsschritt in aktueller Ausrichtung' },
      { sym: '[ , ]', meaning: 'Verzweigungspunkt auf dem Stack sichern / wiederherstellen' },
    ],
  },
  barnsley: {
    keyEquation: 'xₙ₊₁ = Aᵢ xₙ + bᵢ   mit Wahrscheinlichkeit pᵢ',
    principle: 'Iteriertes Funktionensystem (IFS) als Kontraktions-Attraktor',
    steps: [
      'Vier affine Kontraktionen f₁…f₄ bilden den ganzen Farn verkleinert auf Stiel, Hauptwedel sowie linkes und rechtes Fiederblättchen ab.',
      'Da alle Eigenwerte Betrag < 1 haben, existiert nach dem Banachschen Fixpunktsatz genau eine eindeutige kompakte Grenzmenge (der Fraktal-Attraktor).',
      'Das Chaos-Spiel wählt pro Punkt zufällig fᵢ mit Gewicht pᵢ proportional zur Determinanten-Flächenschrumpfung |det Aᵢ|.',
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
  pi: {
    keyEquation: 'π ≈ 4 · T/N   ·   Uₙ/D = n sin(π/n)',
    principle: 'Zwei unabhängige Näherungen für π',
    steps: [
      'Ein Kreis mit Radius R hat die Fläche πR². Das umschließende Quadrat hat Seitenlänge 2R und die Fläche 4R². Der Kreis bedeckt also den Anteil π/4.',
      'Verteile N Punkte gleichmäßig und unabhängig im Quadrat. Der Anteil T/N der Kreistreffer schätzt π/4. Die typische statistische Abweichung sinkt wie 1/√N.',
      'Verbinde n gleichmäßig verteilte Kreispunkte. Eine Seite hat die Länge 2R sin(π/n), denn sie ist die Sehne zum Winkel 2π/n.',
      'Der Umfang des Vielecks geteilt durch den Durchmesser ist n sin(π/n). Weil sin(x)/x für kleine x gegen eins geht, nähert sich dieser Quotient π.',
    ],
    symbols: [
      { sym: 'T, N', meaning: 'Treffer im Kreis und Gesamtzahl der Punkte' },
      { sym: 'R, D', meaning: 'Radius und Durchmesser D = 2R' },
      { sym: 'Uₙ', meaning: 'Umfang des einbeschriebenen regelmäßigen n-Ecks' },
    ],
  },
  ulam: {
    keyEquation: 'n ∈ ℕ → (x(n), y(n)) auf Quadratspirale,   markiert falls prim(n)',
    principle: 'Diagonale Häufung durch primzahlreiche quadratische Polynome',
    steps: [
      'Schreibt man die natürlichen Zahlen auf einer spiralförmigen Gitterbahn nach außen, liegen auf jeder Diagonalen Werte quadratischer Polynome P(k) = 4k² + b·k + c.',
      'Einige dieser Polynome – etwa Eulers berühmtes k² + k + 41 – meiden kleine Teiler wie 2, 3 oder 5 über weite Strecken.',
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
      'Sobald man alle Vielfachen der Primzahlen p ≤ √N entfernt hat, können alle übrigen Zahlen keinen echten Teiler mehr besitzen und sind garantiert prim.',
      'Das Streichen beginnt sogar erst bei p², weil kleinere Vielfache wie 2p oder 3p schon durch frühere Siebschritte getroffen wurden.',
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
      'Bei halber Höhe ist der Nenner gleich zwei. Daraus folgt t = ln(L/a − 1)/(1,6k). Die Exponentialkurve ist dagegen nur in der Zeichnung nach oben begrenzt.',
    ],
    symbols: [
      { sym: 't', meaning: 'Zeit in Modelleinheiten' },
      { sym: 'a', meaning: 'Gemeinsamer Anfangswert' },
      { sym: 'k', meaning: 'Rate des exponentiellen Wachstums' },
      { sym: 'L', meaning: 'Obergrenze der logistischen Kurve' },
    ],
  },
} satisfies Record<
  'fibonacci' | 'fibSphere' | 'nautilus' | 'rose' | 'lsystem' | 'barnsley' | 'helix' | 'pi' | 'ulam' | 'sieve' | 'primeCount' | 'growth',
  PatternDerivation
>;
