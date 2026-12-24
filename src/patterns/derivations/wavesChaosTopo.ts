import { PatternDerivation } from './types';

export const WAVES_CHAOS_TOPO_DERIVATIONS = {
  lorenz: {
    keyEquation: 'dx/dt = σ(y−x),   dy/dt = x(ρ−z)−y,   dz/dt = xy − βz',
    principle: 'Volumenkontraktion und Stabilität im Lorenz-System',
    steps: [
      'Aus den Navier-Stokes- und Wärmeleitungsgleichungen für Rayleigh-Bénard-Konvektion leitete Lorenz durch Fourier-Modenabschneidung drei gekoppelte ODEs her.',
      'Die Divergenz ist −(σ + 1 + β). Für positive Parameter schrumpft ein kleines Phasenvolumen exponentiell. Einzelne Abstände können dabei wachsen.',
      'Für σ > β + 1 verlieren die beiden äußeren Gleichgewichte ihre lineare Stabilität bei ρ_H = σ(σ + β + 3)/(σ − β − 1). Bei σ = 10 und β = 8/3 ergibt das etwa 24,74. Diese Grenze allein beweist kein Chaos.',
    ],
    symbols: [
      { sym: 'σ', meaning: 'Prandtl-Zahl (Verhältnis Viskosität zu Wärmeleitung)' },
      { sym: 'ρ', meaning: 'Rayleigh-Zahl (Temperaturdifferenz-Antrieb)' },
      { sym: 'β', meaning: 'Geometriefaktor der Konvektionszelle (klassisch 8/3)' },
    ],
  },
  rossler: {
    keyEquation: 'dx/dt = −y − z,   dy/dt = x + ay,   dz/dt = b + z(x − c)',
    principle: 'Einfachster kontinuierlicher Spiral-Attraktor mit Faltmechanismus',
    steps: [
      'Ohne den Term −z hat der ebene lineare Teil die Eigenwerte (a ± √(a² − 4))/2. Für 0 < a < 2 beschreibt er eine nach außen laufende Spirale.',
      'Für positives z und b > 0 verstärkt x > c das Wachstum von z. Über −z nimmt die Geschwindigkeit in x-Richtung ab.',
      'Die Bahn kann dadurch zurückbiegen. Wiederholte Streckung und Faltung können bei passenden Parametern chaotische Bewegung erzeugen.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Anwachsrate der Spiralschwingung in der Grundebene' },
      { sym: 'b, c', meaning: 'Schwellenparameter der nichtlinearen z-Rückfaltung' },
    ],
  },
  aizawa: {
    keyEquation: 'ẋ = (z−b)x − dy,  ẏ = dx + (z−b)y,  ż = c + az − z³/3 − (x²+y²)(1+ez) + fzx³',
    principle: 'Drehung und radialer Wechsel im Aizawa-System',
    steps: [
      'In Zylinderkoordinaten rotiert (x, y) mit Winkelgeschwindigkeit d, während (z − b) den Radius radial nach außen oder innen drückt.',
      'Aus xẋ + yẏ = (z − b)(x² + y²) folgt für r > 0 die Gleichung ṙ = (z − b)r. Oberhalb von b wächst der Radius, unterhalb schrumpft er.',
      'Das Zusatzglied f·z·x³ bricht die reine Rotationssymmetrie und erzeugt ein komplex verflochtenes Apfel-Torus-Band.',
    ],
    symbols: [
      { sym: 'a, b, c', meaning: 'Steuerparameter für zentrale Strömung und Ringhöhe' },
      { sym: 'd', meaning: 'Azimutale Drehgeschwindigkeit im Phasenraum' },
    ],
  },
  pendulum: {
    keyEquation: 'L = ½(m₁+m₂)l₁²θ₁̇² + ½m₂l₂²θ₂̇² + m₂l₁l₂θ₁̇θ₂̇ cos(θ₁−θ₂) − V(θ₁,θ₂)',
    principle: 'Euler-Lagrange-Gleichungen im gekoppelten 4D-Phasenraum',
    steps: [
      'Aus den kartesischen Gelenkpositionen von Masse 1 und Masse 2 wird die kinetische Energie T und potenzielle Energie V = −(m₁+m₂)gl₁cosθ₁ − m₂gl₂cosθ₂ gebildet.',
      'Die Euler-Lagrange-Gleichungen d/dt(∂L/∂θ̇ᵢ) − ∂L/∂θᵢ = 0 führen auf ein stark nichtlinear gekoppeltes Gleichungssystem für θ̈₁ und θ̈₂.',
      'Bei chaotischen Bahnen können kleine Unterschiede der Anfangswinkel zeitweise annähernd exponentiell wachsen. Energie allein garantiert kein Chaos.',
    ],
    symbols: [
      { sym: 'θ₁, θ₂', meaning: 'Auslenkwinkel beider Pendelarme gegen die Vertikale' },
      { sym: 'l₁, l₂', meaning: 'Armlängen des oberen bzw. unteren Pendels' },
    ],
  },
  mandelbrot: {
    keyEquation: 'zₙ₊₁ = zₙ² + c   mit z₀ = 0,   c = x + i·y ∈ ℂ',
    principle: 'Fluchtradius und endliches Höhenrelief',
    steps: [
      'Für jeden komplexen Parameter c startet die Iteration bei z₀ = 0. Bleibt |zₙ| ≤ 2 für alle n, gehört c zur Mandelbrot-Menge M.',
      'Sobald |zₙ| > 2 überschritten wird, divergiert die Folge garantiert gegen unendlich.',
      'Die Fluchtzeit zählt die Schritte bis zum Überschreiten der Schranke. Sie kann für die Darstellung geglättet werden. Bei einer endlichen Schrittzahl bleiben nicht entkommene Punkte zunächst unentschieden.',
    ],
    symbols: [
      { sym: 'c', meaning: 'Komplexe Koordinate der Parameterebene' },
      { sym: 'zₙ', meaning: 'Iterierter komplexer Zustand im n-ten Schritt' },
    ],
  },
  cosmicfractal: {
    keyEquation: 'N(r) ∝ rᴰ   ·   N sᴰ = 1 im idealen Selbstähnlichkeitsmodell',
    principle: 'Hierarchische Skaleninvarianz über selbstähnliche Cluster-Kaskaden',
    steps: [
      'Die Zahl N(r) erfasster Punkte kann über einen begrenzten Skalenbereich wie rᴰ wachsen. D ist dann die Steigung von ln N(r) gegen ln r.',
      'Bei N getrennten, gleich skalierten Kopien mit Faktor 0 < s < 1 ergibt die Selbstähnlichkeitsbedingung N sᴰ = 1. Logarithmieren liefert D = ln N / ln(1/s). Bei Überlappung ist das keine gesicherte Hausdorffdimension der Szene.',
    ],
    symbols: [
      { sym: 'D_f', meaning: 'Hausdorff-/Fraktaldimension der Raumverteilung' },
      { sym: 's', meaning: 'Räumlicher Verkleinerungsfaktor pro Rekursionsstufe' },
    ],
  },
  wave: {
    keyEquation: 'y(r, θ, t) = A · cos(m·θ) · sin(k·r − ω·t) · e^(−α·r)',
    principle: 'Überlagerung radialer Wellenausbreitung und azimutaler Symmetriemoden',
    steps: [
      'Wir setzen einen Winkelanteil cos(mθ) und einen radial laufenden Sinus zusammen. Das ist ein anschaulicher Ansatz. Exakte radiale Eigenmoden der ebenen Wellengleichung benötigen im Allgemeinen Besselfunktionen.',
      'Der Faktor exp(−αr) schwächt die Amplitude zusätzlich ab. Er ist eine gewählte Dämpfung für das Modell.',
      'Nullstellen von cos(mθ) bilden m stehende Knotendurchmesser, während sin(kr − ωt) auslaufende Ringe zeigt.',
    ],
    symbols: [
      { sym: 'A', meaning: 'Maximale Wellenamplitude' },
      { sym: 'k, ω', meaning: 'Wellenzahl (2π/λ) und Kreisfrequenz' },
      { sym: 'm', meaning: 'Azimutale Modenordnung (Symmetriezahl)' },
    ],
  },
  fourier: {
    keyEquation: 'f(t) = Σₖ₌₁ᴺ cₖ · sin(k·ω·t + φₖ)',
    principle: 'Endliche Summe harmonischer Drehzeiger',
    steps: [
      'Die Sinus- und Kosinusfunktionen mit verschiedenen positiven ganzzahligen Frequenzen sind auf [0,2π] orthogonal. Damit lassen sich die Koeffizienten durch Projektion bestimmen. Für Signale mit Mittelwert ungleich null kommt ein konstanter Term hinzu.',
      'Jeder Zeiger cₖ exp(i(kωt + φₖ)) hat für cₖ ≥ 0 den Radius cₖ und den Startwinkel φₖ.',
      'Die senkrechte Projektion des Endpunkts ist genau die Summe der gewählten Sinusanteile. Sie nähert ein allgemeineres periodisches Signal nur an.',
    ],
    symbols: [
      { sym: 'cₖ', meaning: 'Amplitude der k-ten Harmonischen' },
      { sym: 'k', meaning: 'Vielfaches der Grundfrequenz ω' },
    ],
  },
  chladni: {
    keyEquation: 'cos(nπx/L)·cos(mπy/L) ± cos(mπx/L)·cos(nπy/L) = 0',
    principle: 'Knotenlinien durch Überlagerung zweier Moden',
    steps: [
      'Als idealisierte Musterbasis nehmen wir zwei Kosinusprodukte, die durch Vertauschen von n und m entstehen. Die tatsächlichen Eigenformen einer Platte hängen von ihren Randbedingungen ab.',
      'Im symmetrischen Modell haben beide Produkte dieselbe Summe n² + m². Bei der hier verwendeten Differenz sind genau die Orte mit gleichen Produktwerten Knoten.',
      'Sand wandert durch Vibration aus Bäuchen auf die ruhenden Knotenlinien w(x, y) = 0.',
    ],
    symbols: [
      { sym: 'n, m', meaning: 'Ganzzahlige Modenzahlen entlang x- und y-Achse' },
      { sym: 'w(x,y)', meaning: 'Lokale vertikale Auslenkungsamplitude der Platte' },
    ],
  },
  lissajous: {
    keyEquation: 'x(t) = sin(a·t + δ),   y(t) = sin(b·t),   z(t) = sin(c·t)',
    principle: 'Phasenraum-Kurve dreier orthogonaler harmonischer Oszillatoren',
    steps: [
      'Drei unabhängige Feder- bzw. Schwingkreise entlang x, y, z erzeugen jeweils reine Sinusschwingungen mit Frequenzen a, b, c.',
      'Bei positiven Frequenzen schließt sich die parametrisierte Bahn periodisch, wenn alle Frequenzquotienten rational sind. Dann gibt es ein T, für das aT, bT und cT jeweils ganze Vielfache von 2π sind.',
      'Die relative Phase δ steuert, ob sich Zweige kreuzen oder zu offenen Bändern auffächern.',
    ],
    symbols: [
      { sym: 'a, b, c', meaning: 'Ganzzahlige Frequenzverhältnisse der drei Raumachsen' },
      { sym: 'δ', meaning: 'Phasenverschiebung zwischen x- und y-Schwingung' },
    ],
  },
  spirograph: {
    keyEquation: 'z(t) = (R − r)·e^(it) + d·e^(−i·((R−r)/r)·t)',
    principle: 'Hypotrochoide beim Rollen im Inneren eines Kreises',
    steps: [
      'Der Mittelpunkt des kleinen Kreises läuft im Abstand R − r um die Mitte des großen Kreises. Es gilt R > r > 0.',
      'Der Kontaktpunkt ruht momentan. Die Geschwindigkeit (R − r)φ′ des Mittelpunkts und rψ′ durch die Eigendrehung heben sich dort auf. Daher ist ψ′ = −(R − r)φ′/r.',
      'Ist R/r = p/q vollständig gekürzt, passen nach q Umläufen des Mittelpunkts beide Winkel wieder zusammen. Bei d = 0 bleibt schon nach einem Umlauf ein geschlossener Kreis.',
    ],
    symbols: [
      { sym: 'R, r', meaning: 'Radius des festen Leitkreises bzw. des Rollkreises' },
      { sym: 'd', meaning: 'Abstand des Zeichenstifts vom Rollkreismittelpunkt' },
    ],
  },
  torusknot: {
    keyEquation: 'x = (R + r cos qφ) cos pφ,   y = r sin qφ,   z = (R + r cos qφ) sin pφ',
    principle: 'Windungszahlen und Mehrfachdurchläufe auf dem Torus',
    steps: [
      'Ein Torus wird durch großen Radius R und kleinen Schlauchradius r parametrisiert.',
      'Bei positiven ganzzahligen p und q schließt sich die Bahn bei 2π. Sind sie teilerfremd, wird sie einmal durchlaufen. Ist eine Windungszahl 1, ist der Knoten topologisch trivial.',
      'Ein gemeinsamer Teiler g größer als 1 führt in dieser einzelnen Parametrisierung zu g Durchläufen derselben Kurve. Für einen mehrteiligen Link braucht man weitere Startphasen.',
    ],
    symbols: [
      { sym: 'p, q', meaning: 'Windungszahlen um Längs- bzw. Querschnittsachse des Torus' },
      { sym: 'R, r', meaning: 'Großer Torusradius und kleiner Schlauchradius' },
    ],
  },
  mobius: {
    keyEquation: 'r(u,v) = ((R + v cos(ku/2)) cos u, v sin(ku/2), (R + v cos(ku/2)) sin u)',
    principle: 'Einseitiges oder zweiseitiges Band je nach Anzahl der Halbdrehungen',
    steps: [
      'Man identifiziert die beiden Enden eines Rechtecks [0, 2π] × [−w, w] mit einer Drehung um k·π.',
      'Bei ungeradem k kehrt ein Normalenvektor n nach einem vollen Umlauf u → u + 2π als −n zurück: Die Fläche hat nur eine Seite und genau eine Randkurve.',
      'Bei geradem k trifft jede Längskante beim Schließen wieder auf sich selbst. Es bleiben zwei Ränder und zwei Seiten.',
    ],
    symbols: [
      { sym: 'k', meaning: 'Anzahl der 180°-Verdrehungen entlang des Bandes' },
      { sym: 'u, v', meaning: 'Umlaufwinkel (0..2π) und Querschnittsposition (−w..w)' },
    ],
  },
  blockSeries: {
    keyEquation: 'ζ(s) = 1 + 1/2^s + 1/3^s + 1/4^s + …',
    principle: 'Unendliche Summen mit und ohne Grenzwert',
    steps: [
      'Der Turm aus n Blöcken hat die Höhe S = 1 + 1/2^s + … + 1/n^s. Alle Summanden sind positiv, deshalb wächst S mit jedem Block. Entweder bleibt S unter einer festen Schranke oder es übertrifft jede Zahl.',
      'Für s = 1 fasst man Gruppen zusammen: 1/3 + 1/4 > 1/2, dann 1/5 + 1/6 + 1/7 + 1/8 > 1/2. Jede Gruppe mit doppelt so vielen Blöcken bringt mehr als 1/2. Der Turm wächst also ohne Grenze, ungefähr wie ln(n) + 0,577.',
      'Für s > 1 vergleicht man mit der Fläche unter der Kurve 1/x^s ab x = 1. Sie ist 1/(s − 1). Deshalb bleibt der ganze Turm unter 1 + 1/(s − 1). Für s = 2 ist das 2, der genaue Grenzwert ist π²/6 ≈ 1,645.',
      'Jede Zahl n lässt sich auf genau eine Weise in Primzahlen zerlegen. Darum ist die Summe auch ein Produkt über alle Primzahlen p mit den Faktoren 1/(1 − 1/p^s). So kommen die Primzahlen in die Zeta-Funktion.',
    ],
    symbols: [
      { sym: 'S', meaning: 'Teilsumme, die Höhe des bisherigen Turms' },
      { sym: 's', meaning: 'Exponent, bestimmt wie schnell die Blöcke dünner werden' },
      { sym: 'ζ(s)', meaning: 'Grenzwert der Summe für s > 1' },
    ],
  },
  zeta: {
    keyEquation: 'ζ(s) = 1 + 1/2^s + 1/3^s + 1/4^s + …',
    principle: 'Fortsetzung einer unendlichen Summe in die komplexe Ebene',
    steps: [
      'Für reelle Zahlen s > 1 hat die Summe 1 + 1/2^s + 1/3^s + … einen endlichen Wert. Bei s = 2 ergibt sie π²/6. Mit s = σ + it wird jeder Summand zu einem Zeiger der Länge 1/n^σ, der sich beim Wachsen von t dreht.',
      'Für σ ≤ 1 läuft diese Summe nicht mehr auf einen Wert zu. Die Reihe mit wechselnden Vorzeichen 1 − 1/2^s + 1/3^s − … tut es noch für alle σ > 0. Teilt man sie durch 1 − 2^(1 − s), erhält man die einzige glatte Fortsetzung von ζ in diesen Bereich.',
      'Das Modell setzt s = σ + it ein und zeichnet den komplexen Wert ζ(s) quer zur Achse. Die Bahn trifft die Achse genau dann, wenn Real- und Imaginärteil zugleich null sind.',
      'Jede dieser Nullstellen liefert eine Welle im Fehler Li(x) − π(x) der Primzahl-Treppe. Wenn alle bei σ = ½ liegen, bleibt dieser Fehler so klein wie möglich. Genau das behauptet die Riemannsche Vermutung.',
    ],
    symbols: [
      { sym: 'ζ(s)', meaning: 'Riemannsche Zeta-Funktion' },
      { sym: 'σ', meaning: 'Realteil von s, für die Vermutung ist ½ entscheidend' },
      { sym: 't', meaning: 'Imaginärteil von s, aufgetragen entlang der Achse' },
    ],
  },
  conformal: {
    keyEquation: 'f(z + h) ≈ f(z) + f′(z) · h',
    principle: 'Komplexe Ableitung als Drehung und Streckung',
    steps: [
      'Eine komplexe Zahl z = x + iy ist ein Punkt der Ebene. Eine Funktion f schickt ihn zum Bildpunkt f(z). Das Modell zeigt f(z) = 1/z, z² und eᶻ. Beim Verformen mischt es (1 − t) · z + t · f(z).',
      'Hat f an der Stelle z eine komplexe Ableitung, gilt für einen kleinen Schritt h die Näherung f(z + h) ≈ f(z) + f′(z) · h. Jeder kleine Schritt wird also mit derselben Zahl f′(z) multipliziert.',
      'Multiplizieren mit einer komplexen Zahl ungleich null dreht alle Schritte um denselben Winkel und streckt sie um |f′(z)|. Der Winkel zwischen zwei Richtungen ändert sich deshalb nicht.',
      'Für 1/z ist |f′(z)| = 1/|z|². Für z² ist f′(z) = 2z. Im Nullpunkt wird die Ableitung null und die Regel gilt nicht mehr. Dort verdoppelt z² jeden Winkel.',
    ],
    symbols: [
      { sym: 'f(z)', meaning: 'Bildpunkt der komplexen Zahl z' },
      { sym: 'f′(z)', meaning: 'Komplexe Ableitung an der Stelle z' },
      { sym: '|f′|', meaning: 'Streckfaktor für sehr kleine Stücke' },
      { sym: 't', meaning: 'Grad der Verformung von 0 bis 1' },
    ],
  },
  klein: {
    keyEquation: 'x = (r + cos(u/2)sin v − sin(u/2)sin 2v) cos u   (Acht-Immersion)',
    principle: 'Geschlossene, randlose und nicht-orientierbare 2D-Mannigfaltigkeit',
    steps: [
      'Eine Kleinsche Flasche entsteht durch Verkleben zweier Möbiusbänder entlang ihres einzigen Randes — oder durch gegenläufige Identifikation der Rechteckkanten.',
      'In drei Dimensionen muss eine geschlossene Kleinsche Flasche sich selbst durchdringen. In vier Dimensionen ist eine Einbettung ohne Selbstschnitt möglich. Die angegebene Gleichung zeigt nur die x-Komponente.',
    ],
    symbols: [
      { sym: 'u, v', meaning: 'Toroidale und poloidale Parameter ∈ [0, 2π)' },
      { sym: 'r', meaning: 'Mittlerer Hauptradius der Schlaufe' },
    ],
  },
  tesseract: {
    keyEquation: 'p₃ = d₄ / (d₄ − w) · (x, y, z)   nach Rotation in (x, w) und (y, z)',
    principle: 'Zentralprojektion des 4D-Hyperwürfels [−1, 1]⁴ nach ℝ³',
    steps: [
      'Bei [−1,1]⁴ hat jede Koordinate zwei mögliche Eckwerte. Das ergibt 16 Ecken. Jede hat vier Nachbarn, also 16 · 4 / 2 = 32 Kanten. Für eine Quadratfläche wählt man zwei variable und zwei feste Koordinaten, also 6 · 4 = 24 Flächen.',
      'Eine Drehung in der (x, w)-Ebene mischt die sichtbaren Raumkoordinaten mit der vierten Dimension w.',
      'Die perspektivische Division durch (d₄ − w) skaliert w-nahe Würfelzellen größer als w-ferne – so entsteht der berühmte verschachtelte Doppelwürfel-Schatten.',
    ],
    symbols: [
      { sym: 'w', meaning: 'Vierte Raumkoordinate des Eckpunkts' },
      { sym: 'd₄', meaning: 'Betrachtungsabstand der 4D-Kamera entlang der w-Achse' },
    ],
  },
  hyperboloid: {
    keyEquation: 'x²/a² + z²/a² − y²/c² = 1',
    principle: 'Doppelt gekrümmte Regelfläche aus zwei Geradenscharen',
    steps: [
      'Verbindet man Punkte gleicher Teilung auf zwei parallelen Kreisen mit Verdrehung α, entsteht eine Schar gerader Linien p(t) = p₀ + t·v.',
      'Seien R der Ringradius und H der Höhenabstand. Drehe die Achsen so, dass die Enden bei (R cos(α/2), ±H/2, ±R sin(α/2)) liegen. Auf dem Stab bleibt x = R cos(α/2) und z = 2R sin(α/2)y/H.',
      'Damit ist x² + z² = a² + (2R sin(α/2)y/H)² mit a = R cos(α/2). Division durch a² liefert für 0 < α < π die Gleichung mit c = H/(2 tan(α/2)). Bei α = 0 entsteht ein Zylinder. Der Gegenwinkel liefert die zweite Geradenschar.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Taillenradius in der Ebene y = 0' },
      { sym: 'α', meaning: 'Verdrehungswinkel zwischen Boden- und Deckenring' },
    ],
  },
  superformula: {
    keyEquation: 'r(φ) = ( |cos(mφ/4)/a|^n₂ + |sin(mφ/4)/b|^n₃ )^(−1/n₁)',
    principle: 'Gielis-Verallgemeinerung der Superellipse in 3D-Kugelkoordinaten',
    steps: [
      'Für m = 4 und gleiche positive Exponenten p erhält man durch Einsetzen von x = r cos φ und y = r sin φ die Superellipse. Andere Parameter verändern die Kontur. Eine Drehung um 2π/m vertauscht die Beträge von Sinus und Kosinus und bewahrt die Form bei gleichen Achsen und gleichen inneren Exponenten.',
      'Das sphärische Produkt zweier Superformeln r₁(θ) und r₂(φ) erzeugt in 3D stufenlos Sterne, Kristalle, Seesterne und Radiolarien.',
    ],
    symbols: [
      { sym: 'm', meaning: 'Rotationssymmetrie-Zähligkeit' },
      { sym: 'n₁, n₂, n₃', meaning: 'Krümmungs- und Spitzenexponenten der Kontur' },
    ],
  },
  platonic: {
    keyEquation: 'E − K + F = 2   und   1/p + 1/q > 1/2',
    principle: 'Eulerscher Polyedersatz begrenzt reguläre konvexe Körper auf genau fünf',
    steps: [
      'Besteht jede Fläche aus p-Ecken und treffen sich q Flächen pro Ecke, gilt p·F = 2K und q·E = 2K.',
      'Einsetzen in Eulers Formel E − K + F = 2 ergibt 1/p + 1/q = 1/2 + 1/K > 1/2.',
      'Für p, q ≥ 3 existieren exakt fünf ganzzahlige Lösungen: (3,3) Tetraeder, (4,3) Würfel, (3,4) Oktaeder, (5,3) Dodekaeder und (3,5) Ikosaeder.',
    ],
    symbols: [
      { sym: 'E, K, F', meaning: 'Anzahl der Ecken, Kanten und Seitenflächen' },
      { sym: 'p, q', meaning: 'Eckenzahl pro Fläche bzw. Flächen pro Ecke' },
    ],
  },
} satisfies Record<
  | 'lorenz'
  | 'rossler'
  | 'aizawa'
  | 'pendulum'
  | 'mandelbrot'
  | 'cosmicfractal'
  | 'wave'
  | 'fourier'
  | 'chladni'
  | 'lissajous'
  | 'spirograph'
  | 'torusknot'
  | 'mobius'
  | 'klein'
  | 'conformal'
  | 'zeta'
  | 'blockSeries'
  | 'tesseract'
  | 'hyperboloid'
  | 'superformula'
  | 'platonic',
  PatternDerivation
>;
