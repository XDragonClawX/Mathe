import { PatternDerivation } from './types';

const ORBITAL_DERIVATION_COMMON = {
  keyEquation: 'ψₙₗₘ(r,θ,φ) = Rₙₗ(r) · Yₗᵐ(θ,φ),   [−(ℏ²/2μ)∇² − e²/(4πε₀r)]ψ = Eₙψ',
  principle: 'Separation der stationären Schrödinger-Gleichung im Coulomb-Potenzial',
  steps: [
    'Durch Kugelkoordinaten zerfällt Ĥψ = Eψ in ein Winkelproblem (Eigenfunktionen: Kugelflächenfunktionen Yₗᵐ mit Drehimpuls L² = ℏ²l(l+1)) und ein radiales Eigenwertproblem.',
    'Die effektive Zentrifugalbarriere l(l+1)/r² drängt Zustände mit l > 0 vom Kern weg; Normierbarkeit erzwingt abbrechende zugeordnete Laguerre-Polynome L_{n−l−1}^{2l+1}(2r/na₀).',
    'Beim Wasserstoff folgt näherungsweise Eₙ = −13,6 eV/n². Das Radialpolynom hat n − ℓ − 1 positive Nullstellen. Die übliche Zählung von ℓ Winkelknoten bezieht sich auf reelle Orbitalformen. Komplexe Faktoren exp(imφ) verschwinden für keinen Winkel φ.',
  ],
  symbols: [
    { sym: 'n, l, m', meaning: 'Haupt-, Drehimpuls- und Magnetquantenzahl' },
    { sym: 'a₀', meaning: 'Bohrscher Radius (≈ 52,9 pm)' },
    { sym: '|ψ|²', meaning: 'Räumliche Aufenthaltswahrscheinlichkeitsdichte' },
  ],
} satisfies PatternDerivation;

export const QUANTUM_BIO_CRYSTAL_DERIVATIONS = {
  orbitals: ORBITAL_DERIVATION_COMMON,
  orbital_s: {
    keyEquation: 'ψₙ₀₀(r) = Rₙ₀(r) · Y₀⁰,   Rₙ₀(r) ∝ e^(−r/na₀) · L_{n−1}¹(2r/na₀)',
    principle: 'Kugelsymmetrische s-Zustände und ihre radialen Knoten',
    steps: [
      'Für ℓ = 0 entfällt der Zentrifugalterm. Beim Wasserstoff haben nur s-Zustände am Kern eine von null verschiedene Dichte. Die Wahrscheinlichkeit in einer dünnen Schale enthält zusätzlich den Faktor r² und geht am Kern gegen null.',
      'Weil Y₀⁰ = 1/√(4π) konstant ist, hängt ψ nur vom Radius r ab und ist perfekt kugelsymmetrisch.',
      'Die n − 1 Nullstellen des Laguerre-Polynoms L_{n−1}¹ definieren konzentrische Kugelschalen, an denen das Vorzeichen von ψ kippt.',
    ],
    symbols: [
      { sym: 'L_{n−1}¹', meaning: 'Zugeordnetes Laguerre-Polynom mit n − 1 radialen Knoten' },
      { sym: 'n', meaning: 'Hauptquantenzahl (Energieschale 1s..4s)' },
    ],
  },
  orbital_p: {
    keyEquation: 'pₓ ∝ R sin θ cos φ,   pᵧ ∝ R sin θ sin φ,   p_z ∝ R cos θ',
    principle: 'Knotenebenen reeller p-Orbitale',
    steps: [
      'Bei l = 1 verschwindet Rₙ₁(0) = 0 am Kern; der radiale Knotenanteil besitzt n − 2 Nullstellen für r > 0.',
      'Die reellen pₓ- und pᵧ-Orbitale entstehen aus Kombinationen der komplexen Zustände mit m = ±1. p_z gehört zu m = 0. Die Vorzeichen des Reglers sind hier Bezeichnungen für reelle Formen.',
      'Jede p-Funktion teilt den Raum durch eine Ebene (x = 0, y = 0 oder z = 0) in zwei gegenphasige Keulen (+ / −).',
    ],
    symbols: [
      { sym: 'l = 1', meaning: 'Bahndrehimpuls-Quantenzahl (genau 1 Winkelknotenebene)' },
      { sym: 'm', meaning: 'Ausrichtung entlang y (m=−1), z (m=0) oder x (m=+1)' },
    ],
  },
  orbital_d: {
    keyEquation: 'd_z² ∝ R(3 cos²θ − 1),   d_xy ∝ R sin²θ sin(2φ)',
    principle: 'Knotenflächen reeller d-Orbitale',
    steps: [
      'Für ℓ = 2 gibt es fünf unabhängige Winkelzustände. Wir betrachten eine reelle Basis. Die Reglerwerte für die vierlappigen Formen bezeichnen Kombinationen der komplexen Zustände mit gleichem |m|.',
      'Für m = 0 liefert 3 cos²θ − 1 = 0 die Knotenkegel bei etwa 54,74° und 125,26° zur positiven Achse.',
      'Zum Beispiel verschwindet d_xy in den Ebenen x = 0 und y = 0. Sie begrenzen vier Bereiche mit abwechselndem Vorzeichen.',
    ],
    symbols: [
      { sym: '54,74°', meaning: 'Magischer Winkel der d_{z²}-Knotenkegel' },
      { sym: 'n − 3', meaning: 'Anzahl zusätzlicher radialer Schalenknoten' },
    ],
  },
  orbital_f: {
    keyEquation: 'f₀ ∝ R cos θ (5 cos²θ − 3),   f₃ ∝ R sin³θ cos(3φ)',
    principle: 'Sieben unabhängige reelle f-Orbitale und ihre Knoten',
    steps: [
      'Für ℓ = 3 gibt es sieben unabhängige Winkelzustände. Die gezeigten reellen Kombinationen haben drei Winkelknoten. Radiale Knoten werden getrennt gezählt.',
      'Bei m = 0 zerlegt cos θ (5 cos²θ − 3) = 0 den Raum durch die Äquatorebene θ = 90° und zwei Kegel bei θ ≈ 39,2° / 140,8° in Doppelkeule und zwei gegenphasige Ringe.',
      'Für |m| = 2 oder 3 schneiden drei Ebenen den Raum in acht Oktanten bzw. sechsblättrige Rosetten.',
    ],
    symbols: [
      { sym: 'l = 3', meaning: 'Dreifache Knotenaufspaltung (Oktupol-Symmetrie)' },
      { sym: 'P₃^{|m|}', meaning: 'Zugeordnetes Legendre-Polynom 3. Grades' },
    ],
  },
  doubleslit: {
    keyEquation: 'ψ = ψ₁ + ψ₂   ⇒   I(θ) = I₀ · cos²((π d sin θ)/λ) · sinc²((π b sin θ)/λ)',
    principle: 'Superposition zweier Teilwellen erzeugt Interferenz aus Wahrscheinlichkeitsamplituden',
    steps: [
      'Bei unabhängigen klassischen Teilchen addieren sich die Trefferzahlen. Kohärente klassische Wellen können dagegen schon durch Überlagerung helle und dunkle Streifen erzeugen.',
      'Sind die beiden Wege eines Quantenteilchens ununterscheidbar, addiere die Wahrscheinlichkeitsamplituden. Erst das Betragsquadrat von ψ₁ + ψ₂ liefert die Wahrscheinlichkeitsdichte.',
      'Der Kreuzterm 2 Re(ψ₁* ψ₂) = 2|ψ₁||ψ₂| cos(Δφ) erzeugt helle konstruktive Maxima bei Δs = k·λ und bei gleichen Beträgen vollständige Auslöschung bei Δs = (k + ½)·λ.',
      'Für zwei gleich breite, gleichmäßig und kohärent beleuchtete Spalte im Fernfeld ergibt die Integration über jeden Spalt die Hüllkurve sinc² mit sinc(u) = sin(u)/u und sinc(0) = 1. Ein Minimum der Hülle kann ein Interferenzmaximum unterdrücken.',
    ],
    symbols: [
      { sym: 'd, b', meaning: 'Spaltmittenabstand und einzelne Spaltbreite' },
      { sym: 'λ', meaning: 'De-Broglie- bzw. Lichtwellenlänge' },
    ],
  },
  bloch: {
    keyEquation: '|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)·sin(θ/2)|1⟩,   P(0) = cos²(θ/2)',
    principle: 'Geometrische Darstellung aller reinen Zweizustands-Qubits auf S²',
    steps: [
      'Nach Normierung und Weglassen einer globalen Phase genügen zwei Winkel für einen reinen Zustand. An den Polen ist der Azimut beliebig, weil dort alle Richtungen desselben Breitenkreises zusammenfallen.',
      'Setzt man α = cos(θ/2) und β = e^(iφ)sin(θ/2), so liegt der Erwartungswert ⟨σ⟩ = (sin θ cos φ, sin θ sin φ, cos θ) auf der Einheitskugel.',
      'Die Höhe z = cos θ bleibt bei einer Drehung um die Hochachse gleich. Bei θ = 90° ist z = 0, egal welchen Wert φ hat.',
    ],
    symbols: [
      { sym: 'θ, φ', meaning: 'Polar- und Azimutwinkel auf der Bloch-Kugel' },
      { sym: 'P(0)', meaning: 'Wahrscheinlichkeit für 0 bei einer Messung entlang z' },
    ],
  },
  tunneling: {
    keyEquation: 'ψ_II(x) = C·e^(−κx) + D·e^(+κx)   mit   κ = √(2m(V₀ − E)) / ℏ',
    principle: 'Stetigkeit von ψ und ψ′ erzwingt exponentiellen Durchgriff durch Barrieren',
    steps: [
      'In einer konstanten Barriere mit 0 < E < V₀ folgt durch Umstellen der stationären Schrödinger-Gleichung ψ″ = κ²ψ mit κ² = 2m(V₀ − E)/ℏ² > 0.',
      'Beide Exponentialfunktionen lösen diese Gleichung. In einer endlich breiten Barriere müssen im Allgemeinen beide Anteile berücksichtigt werden.',
      'Bei gleicher Masse auf beiden Seiten passen wir ψ und ψ′ an beiden Rändern stetig an. Für κa ≫ 1 fällt die Transmission bei fester Energie proportional zu exp(−2κa). Der energieabhängige Vorfaktor fehlt in der reinen Exponentialabschätzung.',
    ],
    symbols: [
      { sym: 'V₀, a', meaning: 'Potenzialhöhe und Breite der Barriere' },
      { sym: 'κ', meaning: 'Evaneszente Abklingrate innerhalb der Barriere' },
    ],
  },
  protein: {
    keyEquation: 'Δφ_Drehung = 360° / 3,6 = 100° pro Schritt',
    principle: 'Idealisierte Geometrie der Helix und des Faltblatts',
    steps: [
      'Die Winkel φ und ψ beschreiben Drehungen im Rückgrat. Sie sind von der Drehung um die Helixachse zu unterscheiden.',
      'Die idealisierte Helix hat ungefähr 3,6 Schritte pro Windung. Für k Schritte ist die Drehung daher ungefähr k · 100°.',
      'Beim Faltblatt liegen gestreckte Stränge nebeneinander. Die Darstellung vergleicht zwei geometrische Muster. Sie berechnet keinen energetischen Faltungsweg.',
    ],
    symbols: [
      { sym: 'φ, ψ', meaning: 'Drehwinkel um N–Cα bzw. Cα–C im Peptidrückgrat' },
    ],
  },
  mitosis: {
    keyEquation: 'D = x₂ − x₁,   M = (x₁ + x₂)/2   für x₂ ≥ x₁',
    principle: 'Abstand und Mittelpunkt zweier getrennter Chromatiden',
    steps: [
      'Wähle die Verbindung der beiden Pole als Achse und miss beide Positionen vom selben Ursprung aus.',
      'Die Differenz der Positionen ist der Abstand entlang dieser Achse. Ihr Mittelwert gibt die Lage des gemeinsamen Mittelpunkts an.',
      'Wandern beide gleich weit in entgegengesetzte Richtungen, bleibt der Mittelpunkt fest. Das ist eine kinematische Beschreibung. Sie sagt weder Kräfte noch eine fehlerfreie Teilung voraus.',
    ],
    symbols: [
      { sym: 'x₁, x₂', meaning: 'Positionen auf der Polachse' },
      { sym: 'D', meaning: 'Abstand' },
      { sym: 'M', meaning: 'Mittelpunkt' },
    ],
  },
  axon: {
    keyEquation: 'C_m (dV/dt) = −g_Na m³h(V−E_Na) − g_K n⁴(V−E_K) − g_L(V−E_L) + I_ax',
    principle: 'Hodgkin-Huxley-Erregbarkeit & saltatorische Sprungleitung entlang Myelin',
    steps: [
      'Die Membran speichert Ladung. Für konstante Kapazität pro Fläche ist die Änderung der Ladungsdichte gleich Cₘ dV/dt. Sie entspricht der Summe der ein- und ausfließenden Stromdichten.',
      'Jeder Ionenstrom hat einen Leitfähigkeitsfaktor und eine Spannungsdifferenz zum jeweiligen Umkehrpotential. Die Faktoren m, h und n beschreiben im Modell zeitabhängige Kanalzustände.',
      'Myelin verringert den Stromverlust zwischen Schnürringen. An den Schnürringen wird das Signal erneuert. Die einzelne Membrangleichung beschreibt nur die lokale Bilanz, keine vollständige Ausbreitungsrechnung.',
    ],
    symbols: [
      { sym: 'V', meaning: 'Transmembranpotenzial in Millivolt' },
      { sym: 'λ', meaning: 'Elektrotonische Längenkonstante des Axons' },
    ],
  },
  bravais: {
    keyEquation: 'R = n₁ a₁ + n₂ a₂ + n₃ a₃   (nᵢ ∈ ℤ),   d_(hkl) = a / √(h² + k² + l²)',
    principle: 'Translationsinvariante 3D-Raumgitter mit definierten Packungsdichten',
    steps: [
      'Ein Bravais-Gitter wird von drei linear unabhängigen Basisvektoren a₁, a₂, a₃ aufgespannt, sodass jeder Gitterpunkt physikalisch ununterscheidbar bleibt.',
      'Für die konventionelle kubische Zelle zählen acht Ecken je zu einem Achtel. Eine zusätzliche Mitte ergibt zwei Gitterpunkte bei BCC, sechs geteilte Flächenmitten ergeben vier bei FCC. Die Atomzahl hängt zusätzlich von der Basis ab.',
      'Im kubischen Gitter hat die Ebenennormale die Richtung (h,k,l). Der Abstand aufeinanderfolgender Ebenen hx + ky + lz = ja ist a/√(h²+k²+l²). Für andere Gittergeometrien gilt eine andere Abstandsformel.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Gitterkonstante der kubischen Elementarzelle' },
      { sym: '(hkl)', meaning: 'Millersche Indizes der Kristallebene' },
    ],
  },
  buckyball: {
    keyEquation: 'E − K + F = 2   ·   3E = 2K = 5F₅ + 6F₆',
    principle: 'Warum der Käfig zwölf Fünfecke braucht',
    steps: [
      'An jeder Ecke treffen drei Kanten zusammen. Jede Kante hat zwei Enden. Deshalb gilt 3E = 2K.',
      'Zähle nun die Ränder der Flächen. Weil jede Kante zu zwei Flächen gehört, gilt 5F₅ + 6F₆ = 2K.',
      'Der geschlossene Käfig hat die Form einer Kugeloberfläche. Multipliziere Eulers Formel mit sechs und setze 6E = 4K ein. Du erhältst 12 = 6F − 2K.',
      'Ersetze F durch F₅ + F₆ und 2K durch die Summe der Flächenränder. Die Sechsecke fallen heraus. Es bleibt F₅ = 12. Für 60 Ecken gibt es 90 Kanten und 20 Sechsecke.',
    ],
    symbols: [
      { sym: 'E, K, F', meaning: 'Anzahl der Ecken, Kanten und Flächen' },
      { sym: 'F₅, F₆', meaning: 'Anzahl der Fünfecke und Sechsecke' },
    ],
  },
  quasicrystal: {
    keyEquation: 'r∥ = P∥ n   mit n ∈ ℤ⁶ und P⊥ n ∈ W',
    principle: 'Cut-and-Project-Verfahren aus einem periodischen 6D-Gitter nach ℝ³',
    steps: [
      'Ein periodisches dreidimensionales Gitter erlaubt als Drehordnungen nur 1, 2, 3, 4 und 6. Für eine fünffache Symmetrie suchen wir daher einen anderen Aufbau.',
      'Ein geeignetes sechsdimensionales Gitter erlaubt eine Projektion mit Ikosaedersymmetrie. Jeder Gitterpunkt hat eine sichtbare und eine innere Projektion.',
      'Wähle nur Punkte, deren innere Projektion im Fenster W liegt. Bei geeigneter irrationaler Orientierung und geeignetem Fenster entsteht eine geordnete aperiodische Punktmenge. Eine Kachelung braucht zusätzliche Verbindungsregeln.',
    ],
    symbols: [
      { sym: 'P_∥, P_⊥', meaning: 'Orthogonale Projektionen in den physischen Raum bzw. Fensterraum' },
      { sym: 'φ', meaning: 'Irrationales Steigungsverhältnis (1 + √5)/2' },
    ],
  },
} satisfies Record<
  | 'orbitals'
  | 'orbital_s'
  | 'orbital_p'
  | 'orbital_d'
  | 'orbital_f'
  | 'doubleslit'
  | 'bloch'
  | 'tunneling'
  | 'protein'
  | 'mitosis'
  | 'axon'
  | 'bravais'
  | 'buckyball'
  | 'quasicrystal',
  PatternDerivation
>;
