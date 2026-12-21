import { PatternDerivation } from './types';

export const WAVES_CHAOS_TOPO_DERIVATIONS = {
  lorenz: {
    keyEquation: 'dx/dt = σ(y−x),   dy/dt = x(ρ−z)−y,   dz/dt = xy − βz',
    principle: 'Deterministisches 3D-System mit positiver Lyapunov-Divergenz',
    steps: [
      'Aus den Navier-Stokes- und Wärmeleitungsgleichungen für Rayleigh-Bénard-Konvektion leitete Lorenz durch Fourier-Modenabschneidung drei gekoppelte ODEs her.',
      'Die Divergenz ∂ẋ/∂x + ∂ẏ/∂y + ∂ż/∂z = −(σ + 1 + β) < 0 zeigt, dass jedes Phasenvolumen exponentiell auf ein Volumen null schrumpft.',
      'Für ρ > 24,74 werden beide Konvektions-Fixpunkte (±√(β(ρ−1)), ±√(β(ρ−1)), ρ−1) instabil; Trajektorien umkreisen abwechselnd beide Flügel auf einem fraktalen Seltsamen Attraktor (Dimension ≈ 2,06).',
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
      'In der (x, y)-Ebene treibt das lineare Subsystem mit a > 0 eine instabile Auswärtsspirale an.',
      'Sobald x die Schwelle c überschreitet, wächst z sprunghaft an und koppelt über −z in dx/dt zurück.',
      'Dadurch faltet sich die Bahn über einen Bogen zurück ins Zentrum — Streckung + Rückfaltung erzeugen ein Möbius-artiges Chaosband.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Anwachsrate der Spiralschwingung in der Grundebene' },
      { sym: 'b, c', meaning: 'Schwellenparameter der nichtlinearen z-Rückfaltung' },
    ],
  },
  aizawa: {
    keyEquation: 'ẋ = (z−b)x − dy,  ẏ = dx + (z−b)y,  ż = c + az − z³/3 − (x²+y²)(1+ez) + fzx³',
    principle: 'Rotationssymmetrischer Torus-Attraktor mit zentralem Jet',
    steps: [
      'In Zylinderkoordinaten rotiert (x, y) mit Winkelgeschwindigkeit d, während (z − b) den Radius radial nach außen oder innen drückt.',
      'Der kubische Term −z³/3 begrenzt z nach oben, während −(x² + y²)(1 + ez) äußere Bahnen zurück in den Innenkanal drückt.',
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
      'Ab ausreichender Energie sind benachbarte Anfangswinkel nicht mehr integrabel: Kleine Δθ₀ wachsen exponentiell an.',
    ],
    symbols: [
      { sym: 'θ₁, θ₂', meaning: 'Auslenkwinkel beider Pendelarme gegen die Vertikale' },
      { sym: 'l₁, l₂', meaning: 'Armlängen des oberen bzw. unteren Pendels' },
    ],
  },
  mandelbrot: {
    keyEquation: 'zₙ₊₁ = zₙ² + c   mit z₀ = 0,   c = x + i·y ∈ ℂ',
    principle: 'Fluchtzeit-Potential und 3D-Höhenrelief der Mandelbrot-Menge',
    steps: [
      'Für jeden komplexen Parameter c startet die Iteration bei z₀ = 0. Bleibt |zₙ| ≤ 2 für alle n, gehört c zur Mandelbrot-Menge M.',
      'Sobald |zₙ| > 2 überschritten wird, divergiert die Folge garantiert gegen unendlich.',
      'Die geglättete Fluchtzeit μ = n + 1 − ln(ln|zₙ|)/ln 2 nähert das elektrostatische Green-Potential um M an und bildet hier die 3D-Gebirgshöhe.',
    ],
    symbols: [
      { sym: 'c', meaning: 'Komplexe Koordinate der Parameterebene' },
      { sym: 'zₙ', meaning: 'Iterierter komplexer Zustand im n-ten Schritt' },
    ],
  },
  cosmicfractal: {
    keyEquation: 'N(r) ∝ r^(D_f)   mit fraktaler Dimension D_f ∈ (1, 3)',
    principle: 'Hierarchische Skaleninvarianz über selbstähnliche Cluster-Kaskaden',
    steps: [
      'Im Gegensatz zu glatten 3D-Körpern (Masse ∝ r³) wächst die Masse eines fraktalen Staub- oder Galaxiennetzes mit gebrochenem Exponenten D_f < 3.',
      'Durch rekursive Platzierung von Unterclustern mit festem Kontraktionsfaktor s und Multiplizität N gilt D_f = ln(N) / ln(1/s).',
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
      'Lösungen der 2D-Wellengleichung ∇²u = (1/c²)·∂²u/∂t² separieren in Polarkoordinaten in Winkelmoden cos(mθ) und radiale Schwingungsmoden.',
      'Der Dämpfungsterm e^(−αr) modelliert Energieverteilung über wachsende Kreisumfänge sowie Reibung im Medium.',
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
    principle: 'Spektrale Zerlegung beliebiger Signale durch orthogonale Drehzeiger',
    steps: [
      'Da die Basisfunktionen sin(kt) und cos(kt) auf [0, 2π] orthogonal sind, lassen sich periodische Kurven eindeutig in Oberschwingungen zerlegen.',
      'Geometrisch entspricht jedes Glied cₖ·e^(i·k·ω·t) einem Kreis vom Radius cₖ, der mit k-facher Winkelgeschwindigkeit auf dem vorherigen rotiert.',
      'Der Endpunkt der Epizykel-Kette zeichnet exakt die summierte Wellenform in Echtzeit nach.',
    ],
    symbols: [
      { sym: 'cₖ', meaning: 'Amplitude der k-ten Harmonischen' },
      { sym: 'k', meaning: 'Vielfaches der Grundfrequenz ω' },
    ],
  },
  chladni: {
    keyEquation: 'cos(nπx/L)·cos(mπy/L) ± cos(mπx/L)·cos(nπy/L) = 0',
    principle: 'Entartete Eigenmoden einer frei schwingenden quadratischen Platte',
    steps: [
      'Die Kirchhoffsche Plattengleichung ∇⁴w + (ρh/D)·∂²w/∂t² = 0 besitzt auf einem Quadrat die stehenden Basismode-Paare cos(nπx/L)cos(mπy/L).',
      'Weil (n, m) und (m, n) dieselbe Eigenfrequenz ωₙₘ besitzen, überlagern sie sich phasengleich (+) oder gegenphasig (−).',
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
      'Genau dann, wenn alle Frequenzverhältnisse rational sind (a:b:c ∈ ℚ), schließt sich die 3D-Bahn nach endlicher Zeit periodisch.',
      'Die relative Phase δ steuert, ob sich Zweige kreuzen oder zu offenen Bändern auffächern.',
    ],
    symbols: [
      { sym: 'a, b, c', meaning: 'Ganzzahlige Frequenzverhältnisse der drei Raumachsen' },
      { sym: 'δ', meaning: 'Phasenverschiebung zwischen x- und y-Schwingung' },
    ],
  },
  spirograph: {
    keyEquation: 'z(t) = (R − r)·e^(it) + d·e^(−i·((R−r)/r)·t)',
    principle: 'Rollkurve (Hypo- / Epitrochoide) ohne Schlupf auf zwei Kreisen',
    steps: [
      'Ein Rollkreis mit Radius r dreht sich schlupffrei im Inneren (oder Äußeren) eines Leitkreises vom Radius R.',
      'Die Bogenlängenbedingung R·φ = r·(φ + ψ) erzwingt die Gegenrotation ψ = −((R−r)/r)·φ des Zeigers.',
      'Die Zahl der Blütenblätter ergibt sich exakt aus dem gekürzten Zähler von R / ggT(R, r).',
    ],
    symbols: [
      { sym: 'R, r', meaning: 'Radius des festen Leitkreises bzw. des Rollkreises' },
      { sym: 'd', meaning: 'Abstand des Zeichenstifts vom Rollkreismittelpunkt' },
    ],
  },
  torusknot: {
    keyEquation: 'x = (R + r cos qφ) cos pφ,   y = r sin qφ,   z = (R + r cos qφ) sin pφ',
    principle: 'Geschlossene Einbettung einer (p, q)-Schraubenlinie auf T²',
    steps: [
      'Ein Torus wird durch großen Radius R und kleinen Schlauchradius r parametrisiert.',
      'Durchläuft der Winkel pφ den großen Umfang und qφ gleichzeitig den kleinen Querschnitt, schließt sich die Kurve genau dann ohne Selbstschnitt zu einem Knoten, wenn ggT(p, q) = 1 und |p|, |q| ≥ 2.',
    ],
    symbols: [
      { sym: 'p, q', meaning: 'Windungszahlen um Längs- bzw. Querschnittsachse des Torus' },
      { sym: 'R, r', meaning: 'Großer Torusradius und kleiner Schlauchradius' },
    ],
  },
  mobius: {
    keyEquation: 'r(u,v) = (R + v cos(ku/2))·(cos u, sin u) + v sin(ku/2)·ê_y',
    principle: 'Nicht-orientierbares Faserbündel über S¹ durch Halbdrehung',
    steps: [
      'Man identifiziert die beiden Enden eines Rechtecks [0, 2π] × [−w, w] mit einer Drehung um k·π.',
      'Bei ungeradem k kehrt ein Normalenvektor n nach einem vollen Umlauf u → u + 2π als −n zurück: Die Fläche hat nur eine Seite und genau eine Randkurve.',
    ],
    symbols: [
      { sym: 'k', meaning: 'Anzahl der 180°-Verdrehungen entlang des Bandes' },
      { sym: 'u, v', meaning: 'Umlaufwinkel (0..2π) und Querschnittsposition (−w..w)' },
    ],
  },
  klein: {
    keyEquation: 'x = (r + cos(u/2)sin v − sin(u/2)sin 2v) cos u   (Acht-Immersion)',
    principle: 'Geschlossene, randlose und nicht-orientierbare 2D-Mannigfaltigkeit',
    steps: [
      'Eine Kleinsche Flasche entsteht durch Verkleben zweier Möbiusbänder entlang ihres einzigen Randes — oder durch gegenläufige Identifikation der Rechteckkanten.',
      'In ℝ³ ist keine Einbettung ohne Selbstschnitt möglich. Jede 3D-Realisierung (wie die hier gezeigte Achter-Immersion) muss sich selbst durchdringen, erst in ℝ⁴ verschwindet der Selbstschnitt.',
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
      'Der 4D-Einheitswürfel besitzt 2⁴ = 16 Ecken, 32 Kanten, 24 Quadrate und 8 kubische Grenzzellen.',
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
      'Einsetzen in x² + z² − k²y² ergibt nach Elimination von t identisch den Wert 1: Jede Gerade liegt komplett auf der krummen Fläche.',
      'Umkehren des Drehwinkels (+α / −α) liefert die zweite, kreuzende Regelschar — statisch ideal für leichte Kühlturm- und Gitterschalen.',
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
      'Ausgehend vom Einheitskreis x² + y² = 1 ersetzt die Superellipse das Quadrat durch beliebige Exponenten p und erweitert dies auf m-zählige Winkelperiodik.',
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
  | 'tesseract'
  | 'hyperboloid'
  | 'superformula'
  | 'platonic',
  PatternDerivation
>;
