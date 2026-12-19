import { PatternDerivation } from './types';

const ORBITAL_DERIVATION_COMMON = {
  keyEquation: 'ψₙₗₘ(r,θ,φ) = Rₙₗ(r) · Yₗᵐ(θ,φ),   [−(ℏ²/2μ)∇² − e²/(4πε₀r)]ψ = Eₙψ',
  principle: 'Separation der stationären Schrödinger-Gleichung im Coulomb-Potenzial',
  steps: [
    'Durch Kugelkoordinaten zerfällt Ĥψ = Eψ in ein Winkelproblem (Eigenfunktionen: Kugelflächenfunktionen Yₗᵐ mit Drehimpuls L² = ℏ²l(l+1)) und ein radiales Eigenwertproblem.',
    'Die effektive Zentrifugalbarriere l(l+1)/r² drängt Zustände mit l > 0 vom Kern weg; Normierbarkeit erzwingt abbrechende zugeordnete Laguerre-Polynome L_{n−l−1}^{2l+1}(2r/na₀).',
    'Dies quantisiert die Bindungsenergie Eₙ = −13,6 eV / n² und erzeugt exakt n − l − 1 radiale sowie l winkelabhängige Knotenflächen.',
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
    principle: 'Drehimpulsfreie Grundlösungen (l = 0) mit n − 1 konzentrischen Kugelknoten',
    steps: [
      'Für l = 0 verschwindet die Zentrifugalbarriere l(l+1)/r²: Nur s-Elektronen besitzen eine endliche Aufenthaltsdichte direkt am Atomkern (|ψ(0)|² > 0).',
      'Weil Y₀⁰ = 1/√(4π) konstant ist, hängt ψ nur vom Radius r ab und ist perfekt kugelsymmetrisch.',
      'Die n − 1 Nullstellen des Laguerre-Polynoms L_{n−1}¹ definieren konzentrische Kugelschalen, an denen das Vorzeichen von ψ kippt.',
    ],
    symbols: [
      { sym: 'L_{n−1}¹', meaning: 'Zugeordnetes Laguerre-Polynom mit n − 1 radialen Knoten' },
      { sym: 'n', meaning: 'Hauptquantenzahl (Energieschale 1s..4s)' },
    ],
  },
  orbital_p: {
    keyEquation: 'ψₙ₁ₘ = Rₙ₁(r) · Y₁ᵐ(θ,φ)   mit   Y₁⁰ ∝ cos θ,   Y₁^{±1} ∝ sin θ · {cos φ, sin φ}',
    principle: 'Dipolare Eigenfunktionen (l = 1) mit exakt einer Knotenebene durch den Kern',
    steps: [
      'Bei l = 1 verschwindet Rₙ₁(0) = 0 am Kern; der radiale Knotenanteil besitzt n − 2 Nullstellen für r > 0.',
      'Die drei komplexen Eigenfunktionen m ∈ {−1, 0, +1} werden als reelle Linearkombinationen pₓ, pᵧ, p_z dargestellt.',
      'Jede p-Funktion teilt den Raum durch eine Ebene (x = 0, y = 0 oder z = 0) in zwei gegenphasige Keulen (+ / −).',
    ],
    symbols: [
      { sym: 'l = 1', meaning: 'Bahndrehimpuls-Quantenzahl (genau 1 Winkelknotenebene)' },
      { sym: 'm', meaning: 'Ausrichtung entlang y (m=−1), z (m=0) oder x (m=+1)' },
    ],
  },
  orbital_d: {
    keyEquation: 'Y₂⁰ ∝ (3 cos²θ − 1),   Y₂^{±1,±2} ∝ {sin θ cos θ, sin²θ}·e^{±imφ}',
    principle: 'Quadrupol-Harmonische (l = 2) mit zwei Knotenflächen bzw. 54,7°-Kegeln',
    steps: [
      'Fünf linear unabhängige Kugelflächenfunktionen (m = −2..+2) teilen den Raum durch exakt zwei winkelabhängige Knotenflächen.',
      'Für m = 0 liefert 3 cos²θ − 1 = 0 die charakteristischen Knotenkegel bei θ = arccos(±1/√3) ≈ 54,74° zwischen Doppelkeule und Äquator-Torus.',
      'Für m ≠ 0 stehen zwei orthogonale Knotenebenen senkrecht aufeinander und formen vierblättrige Kleeblatt-Keulen.',
    ],
    symbols: [
      { sym: '54,74°', meaning: 'Magischer Winkel der d_{z²}-Knotenkegel' },
      { sym: 'n − 3', meaning: 'Anzahl zusätzlicher radialer Schalenknoten' },
    ],
  },
  orbital_f: {
    keyEquation: 'Y₃⁰ ∝ cos θ (5 cos²θ − 3),   Y₃^{±1,±2,±3} ∝ P₃^{|m|}(cos θ)·{cos mφ, sin mφ}',
    principle: 'Oktupol-Harmonische (l = 3) mit sieben Entartungszuständen und 3 Winkelknoten',
    steps: [
      'Mit Bahndrehimpuls l = 3 existieren 2l + 1 = 7 orthogonale Zustände mit jeweils exakt drei Winkelknotenflächen.',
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
      'Klassisch würden sich Intensitäten addieren (I₁ + I₂). In der Quantenmechanik addieren sich die komplexen Amplituden ψ₁ + ψ₂ vor dem Betragsquadrat.',
      'Der Kreuzterm 2 Re(ψ₁* ψ₂) = 2|ψ₁||ψ₂| cos(Δφ) erzeugt helle konstruktive Maxima bei Δs = k·λ und Auslöschung bei (k + ½)·λ.',
      'Die endliche Spaltbreite b moduliert das Muster zusätzlich mit einer Einzelspalt-Beugungshüllkurve sinc².',
    ],
    symbols: [
      { sym: 'd, b', meaning: 'Spaltmittenabstand und einzelne Spaltbreite' },
      { sym: 'λ', meaning: 'De-Broglie- bzw. Lichtwellenlänge' },
    ],
  },
  bloch: {
    keyEquation: '|ψ⟩ = cos(θ/2)|0⟩ + e^(iφ)·sin(θ/2)|1⟩,   U(t) = exp(−i Ω t σ_x / 2)',
    principle: 'Geometrische Darstellung aller reinen Zweizustands-Qubits auf S²',
    steps: [
      'Ein normierter komplexer 2D-Vektor α|0⟩ + β|1⟩ besitzt nach Weglassen einer globalen Phase exakt zwei reelle Freiheitsgrade (θ, φ).',
      'Setzt man α = cos(θ/2) und β = e^(iφ)sin(θ/2), so liegt der Erwartungswert ⟨σ⟩ = (sin θ cos φ, sin θ sin φ, cos θ) auf der Einheitskugel.',
      'Unitäre Quantengatter entsprechen schlicht 3D-Rotationen dieses Bloch-Vektors um Achsen auf S².',
    ],
    symbols: [
      { sym: 'θ, φ', meaning: 'Polar- und Azimutwinkel auf der Bloch-Kugel' },
      { sym: 'Ω', meaning: 'Rabi-Präzessionsfrequenz unter einem Steuerpuls' },
    ],
  },
  tunneling: {
    keyEquation: 'ψ_II(x) = C·e^(−κx) + D·e^(+κx)   mit   κ = √(2m(V₀ − E)) / ℏ',
    principle: 'Stetigkeit von ψ und ψ′ erzwingt exponentiellen Durchgriff durch Barrieren',
    steps: [
      'Für Teilchenenergie E < V₀ wird das Argument der stationären Schrödinger-Gleichung ψ″ = +κ²ψ positiv.',
      'Statt zu oszillieren, fällt ψ innerhalb der Barriere exponentiell mit Abklingkonstante κ ab.',
      'Da ψ und dψ/dx an beiden Barriererändern stetig anschließen müssen, bleibt auf der Rückseite für endliche Breite a eine kleine laufende Welle mit Transmission T ≈ e^(−2κa).',
    ],
    symbols: [
      { sym: 'V₀, a', meaning: 'Potenzialhöhe und Breite der Barriere' },
      { sym: 'κ', meaning: 'Evaneszente Abklingrate innerhalb der Barriere' },
    ],
  },
  protein: {
    keyEquation: 'α-Helix: 3,6 Reste/Windung (φ≈−57°, ψ≈−47°);   β-Blatt: φ≈−130°, ψ≈+135°',
    principle: 'Ramachandran-Diederwinkel und Wasserstoffbrücken steuern Sekundärfaltung',
    steps: [
      'Da die Peptidbindung C–N partiellen Doppelbindungscharakter besitzt und planar ist, faltet sich die Kette primär über zwei Freiheitsgrade pro Rest (φ, ψ).',
      'Nur eng umgrenzte Winkelpaare vermeiden sterische Kollisionen und erlauben sättigende N–H···O=C Wasserstoffbrücken.',
      'Lokale Kopplung (i → i+4) bildet die steife α-Helix; langreichweitige Brücken zwischen gestreckten Strängen erzeugen β-Faltblätter.',
    ],
    symbols: [
      { sym: 'φ, ψ', meaning: 'Drehwinkel um N–Cα bzw. Cα–C im Peptidrückgrat' },
    ],
  },
  mitosis: {
    keyEquation: 'F_spindel = −k_MT · v_depoly + F_motor   (Kinetochor-Zugkraft)',
    principle: 'Bipolare Mikrotubuli-Symmetrie sichert fehlerfreie Chromosomentrennung',
    steps: [
      'Zwei gegenüberliegende Centrosomen bilden ein bipolares Spindelfeld aus dynamischen Mikrotubuli.',
      'Jedes Schwesterchromatid-Paar heftet über Kinetochore gegensinnig an beiden Polen an (Amphitelie) und ordnet sich im Kräftegleichgewicht in der Äquatorialebene.',
      'Nach Spaltung des Cohesins ziehen Depolymerisation und Motorproteine die identischen Chromatiden zu den Tochterpolen.',
    ],
    symbols: [
      { sym: 'v_depoly', meaning: 'Abbaugeschwindigkeit der Kinetochor-Mikrotubuli' },
    ],
  },
  axon: {
    keyEquation: 'C_m (dV/dt) = −g_Na m³h(V−E_Na) − g_K n⁴(V−E_K) − g_L(V−E_L) + I_ax',
    principle: 'Hodgkin-Huxley-Erregbarkeit & saltatorische Sprungleitung entlang Myelin',
    steps: [
      'Überschreitet die Membranspannung V eine Schwelle (~−55 mV), öffnen spannungsgesteuerte Na⁺-Kanäle positiv rückgekoppelt (m³) und treiben V auf +35 mV.',
      'Verzögert aktivierende K⁺-Kanäle (n⁴) und Na⁺-Inaktivierung (h) repolarisieren die Membran wieder auf das Ruhepotenzial (−70 mV).',
      'Myelinscheiden vergrößern die Kabel-Längenkonstante λ = √(r_m/r_i), sodass der Strom nahezu verlustfrei zum nächsten Ranvier-Schnürring springt.',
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
      'Kubische Gitter unterscheiden SC (1 Atom/Zelle, 52,4 %), BCC (2 Atome, 68,0 %) und FCC (4 Atome, 74,0 % dichteste Kugelpackung).',
      'Die Miller-Indizes (hkl) legen Netzebenenabstände d_(hkl) für Röntgenbeugung nach Bragg 2d sin θ = nλ fest.',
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
    keyEquation: 'r_∥ = P_∥ · n   mit n ∈ ℤ⁶   für   |P_⊥ · n| ∈ Fenster W',
    principle: 'Cut-and-Project-Verfahren aus einem periodischen 6D-Gitter nach ℝ³',
    steps: [
      'Kristallografisches Theorem: Periodische 3D-Gitter erlauben nur 1-, 2-, 3-, 4- und 6-zählige Drehachsen, niemals 5-zählige.',
      'Im sechsdimensionalen Raum existiert dagegen ein reguläres periodisches Hypergitter mit voller Ikosaeder-Symmetrie.',
      'Schneidet man einen schmalen Streifen entlang eines irrational im Goldenen Schnitt φ geneigten 3D-Unterraums und projiziert ihn hinein, entsteht eine lückenlose, streng geordnete, aber nicht-periodische Penrose-/Ammann-Struktur.',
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
