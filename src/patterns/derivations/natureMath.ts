import { PatternDerivation } from './types';

export const NATURE_MATH_DERIVATIONS = {
  fibonacci: {
    keyEquation: 'rₙ = c · √n ,   θₙ = n · 2π · (1 − 1/φ)',
    principle: 'Vogel-Modell für dichteste Scheibenpackung ohne Vorzugsrichtung',
    steps: [
      'Jeder neue Samen erhält die gleiche Fläche A₀; die Gesamtfläche nach n Samen wächst linear: π rₙ² = n · A₀ ⇒ rₙ ∝ √n.',
      'Um Strahlenbildung zu vermeiden, darf das Winkelverhältnis α/(2π) nicht gut durch einfache Brüche p/q annäherbar sein.',
      'Die am schlechtesten rational approximierbare Zahl ist der Goldene Schnitt φ = (1 + √5)/2 mit Kettenbruch [1; 1, 1, 1, …].',
      'Daraus folgt der Goldene Divergenzwinkel α = 360° / φ² ≈ 137,5077°, unter dem Parastichen genau den Fibonacci-Zahlen folgen.',
    ],
    symbols: [
      { sym: 'rₙ', meaning: 'Radialer Abstand des n-ten Samens vom Zentrum' },
      { sym: 'φ', meaning: 'Goldener Schnitt (1 + √5)/2 ≈ 1,618034' },
      { sym: 'θₙ', meaning: 'Azimutwinkel in Bogenmaß nach n Wachstumsschritten' },
    ],
  },
  nautilus: {
    keyEquation: 'r(θ) = r₀ · e^(b·θ)',
    principle: 'Selbstähnliches Wachstum bei konstanter Tangentenwinkel-Geometrie',
    steps: [
      'Soll eine Schalenkurve bei jeder Größenzunahme geometrisch ähnlich bleiben, muss die relative Zuwachsrate dr / (r · dθ) = b konstant sein.',
      'Integration über θ liefert ln(r/r₀) = b · θ bzw. exponentielles Wachstum r(θ) = r₀ · e^(b·θ).',
      'Der Steigungswinkel ψ zwischen Radiusvektor und Kurventangente erfüllt tan ψ = r / (dr/dθ) = 1/b = const.',
      'Beim Nautilus wächst jede Kammer pro 90°-Drehung um den Faktor φ ⇒ b = (2/π)·ln φ ≈ 0,306 (bzw. skaliert im 3D-Kammermodell).',
    ],
    symbols: [
      { sym: 'b', meaning: 'Logarithmische Wachstumskonstante pro Radiant' },
      { sym: 'r₀', meaning: 'Anfangsradius am embryonalen Kern' },
      { sym: 'ψ', meaning: 'Konstanter Winkel zwischen Radiusstrahl und Tangente' },
    ],
  },
  rose: {
    keyEquation: 'r(θ) = a · cos(k · θ)',
    principle: 'Polare Stehwelle entlang des Umfangs mit k-zähliger Symmetrie',
    steps: [
      'In Polarkoordinaten führt eine periodische Radialmodulation cos(k·θ) abwechselnd zu positiven und negativen Radien.',
      'Ist k ganzzahlig und ungerade, wird jedes Blatt nach π durch negatives r doppelt überstrichen ⇒ genau k Blütenblätter.',
      'Ist k ganzzahlig und gerade, schließen sich beide Umlaufhälften getrennt ⇒ genau 2k symmetrische Blätter.',
      'Die 3D-Wölbung erhebt y(r, θ) proportional zu r² · (1 − cos(k·θ)) und erzeugt so organische Kelchblätter mit Aderung.',
    ],
    symbols: [
      { sym: 'k', meaning: 'Frequenzparameter der Winkelmodulation' },
      { sym: 'a', meaning: 'Maximaler Blütenradius (Öffnungsweite)' },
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
    keyEquation: 'r₁(t) = (R cos ωt, h·t, R sin ωt),   r₂(t) = r₁(t + Δφ)',
    principle: 'Zwei phasenverschobene Schraubenlinien mit komplementären Basenbrücken',
    steps: [
      'Konstante Krümmung κ und Torsion τ erzwingen in 3D nach den Frenet-Serret-Gleichungen exakt eine zylindrische Helix.',
      'Bei B-DNA winden sich zwei antiparallele Zucker-Phosphat-Stränge mit Ganghöhe P = 3,4 nm und ~10,5 Basenpaaren pro Windung.',
      'Der Phasenversatz von etwa 140° zwischen beiden Strängen erzeugt die charakteristische ungleiche Breite aus großer und kleiner Furche.',
    ],
    symbols: [
      { sym: 'R', meaning: 'Helixradius (bei B-DNA ca. 1 nm)' },
      { sym: 'h', meaning: 'Axiale Steighöhe pro Radiant' },
      { sym: 'Δφ', meaning: 'Asymmetrischer Winkelversatz (Große/Kleine Furche)' },
    ],
  },
  pi: {
    keyEquation: 'π ≈ 4 · N_innen / N_gesamt   (Monte Carlo)   &   Uₙ = n · sin(π/n)',
    principle: 'Geometrische Wahrscheinlichkeit im Einheitskreis und Polygon-Ausschöpfung',
    steps: [
      'Ein Viertel- oder Einheitskreis vom Radius R = 1 besitzt die Fläche A_Kreis = π, sein umschreibendes Quadrat die Fläche A_Quadrat = 4.',
      'Gleichverteilte Zufallspunkte (x, y) ∈ [−1, 1]² fallen mit Wahrscheinlichkeit p = π/4 in x² + y² ≤ 1; nach dem Gesetz der großen Zahlen konvergiert 4·(Treffer/Gesamt) mit Fehler O(1/√N) gegen π.',
      'Parallel liefert das einbeschriebene regelmäßige n-Eck nach Archimedes den Umfang 2n·sin(π/n) → 2π für n → ∞ mit Fehler O(1/n²).',
    ],
    symbols: [
      { sym: 'N_innen', meaning: 'Anzahl zufälliger Punkte innerhalb x² + y² ≤ 1' },
      { sym: 'n', meaning: 'Eckenzahl des Archimedes-Polygons' },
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
  growth: {
    keyEquation: 'f(n) ∈ { log n, √n, n, n log n, n², 2ⁿ }',
    principle: 'Asymptotische Wachstumsordnungen der Algorithmik und Natur',
    steps: [
      'Vergleicht zwei Funktionen f(n) und g(n) über ihren Grenzquotienten lim_(n→∞) f(n)/g(n).',
      'Während log₂ n bei Verdopplung von n nur um 1 wächst, explodiert 2ⁿ durch ständige Verdopplung bereits bei moderaten n über jede polynomiale Schranke.',
      'Im 3D-Raum werden die Kurven auf logarithmisch skalierter Basis vergleichbar dargestellt.',
    ],
    symbols: [
      { sym: 'n', meaning: 'Eingabegröße bzw. Wachstumsgeneration' },
      { sym: 'O(·)', meaning: 'Landau-Symbol für die obere Schranke des Wachstums' },
    ],
  },
} satisfies Record<
  'fibonacci' | 'nautilus' | 'rose' | 'lsystem' | 'barnsley' | 'helix' | 'pi' | 'ulam' | 'growth',
  PatternDerivation
>;
