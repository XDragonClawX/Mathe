import { PatternDerivation } from './types';

export const ASTRO_ORBITAL_DERIVATIONS = {
  kepler: {
    keyEquation: 'ΔA/Δt → ½ r² · dν/dt = h/2',
    principle: 'Gleiche Flächen in gleichen Zeiten',
    steps: [
      'Die Schwerkraft zeigt entlang der Verbindung zum Stern. Sie übt deshalb kein Drehmoment um ihn aus. Der Drehimpuls pro Masseneinheit h bleibt konstant.',
      'In sehr kurzer Zeit überstreicht der Radius r ein schmales Dreieck. Seine Fläche ist ungefähr ½ · r · rΔν. Teile durch Δt und lasse die Zeitspanne gegen null gehen.',
      'Das Ergebnis ist ½r² · dν/dt = h/2. Der Anteil der Geschwindigkeit quer zur Verbindungslinie beträgt h/r. Bei kleinerem Abstand ist er größer.',
      'Auf der Ellipse gilt r = a(1 − e²)/(1 + e cos ν). Bei ν = 0 liegt der nächste Punkt bei a(1 − e), gegenüber der fernste bei a(1 + e). Dort steht die Bewegung jeweils quer zur Verbindungslinie.',
      'Für die Position zur Zeit t löst das Modell die Kepler-Gleichung M = E − e sin E. Der Winkel M wächst gleichmäßig. Erst die Umrechnung über E ergibt die ungleichmäßige Bewegung auf der Ellipse.',
    ],
    symbols: [
      { sym: 'ΔA, Δt', meaning: 'Überstrichene Fläche und vergangene Zeit' },
      { sym: 'h', meaning: 'Drehimpuls pro Masseneinheit' },
      { sym: 'a, e', meaning: 'Große Halbachse und Exzentrizität' },
      { sym: 'r, ν', meaning: 'Sternabstand und Winkel ab dem sternnächsten Punkt' },
      { sym: 'M, E', meaning: 'Mittlere und exzentrische Anomalie, zwei Hilfswinkel der Kepler-Gleichung' },
    ],
  },
  threebody: {
    keyEquation: 'r̈ᵢ = −G · Σ_{j≠i} mⱼ · (rᵢ − rⱼ) / |rᵢ − rⱼ|³',
    principle: 'Nicht-integrables Dreikörperproblem & periodische Choreografien',
    steps: [
      'Die Anziehung durch j hat Betrag Gmⱼ/r² pro Masseneinheit. Der Einheitsvektor zum Nachbarn ist (rⱼ − rᵢ)/r. Zusammen erklären sie die dritte Potenz im Nenner.',
      'Addiere die beiden Beschleunigungspfeile für jeden Körper und aktualisiere Geschwindigkeiten und Positionen gemeinsam. Spezielle Anfangswerte erlauben periodische Achterbahnen.',
      'Kleine Änderungen der Startwerte können sich in chaotischen Bereichen verstärken. Die Erhaltungssätze allein liefern keine allgemeine Bahnform.',
    ],
    symbols: [
      { sym: 'mᵢ', meaning: 'Masse des i-ten Körpers' },
      { sym: 'G', meaning: 'Newtonsche Gravitationskonstante' },
    ],
  },
  nbody: {
    keyEquation: 'aᵢ = −G · Σ_{j≠i} mⱼ · (rᵢ − rⱼ) / (|rᵢ − rⱼ|² + ε²)^(3/2)',
    principle: 'Symplektische Integration (Leapfrog) mit Plummer-Softening ε',
    steps: [
      'Jeder Körper spürt die Vektorsumme der Newtonschen Anziehung aller anderen Massen.',
      'Das Softening ε verhindert numerische Singularitäten bei Fast-Kollisionen zweier Teilchen.',
      'Ein Verlet-Schritt verändert zuerst die Geschwindigkeit um einen halben Schritt, dann den Ort und danach erneut die Geschwindigkeit mit der neuen Beschleunigung. Bei fester kleiner Schrittweite bleibt die Energie oft näherungsweise erhalten. Bei engen Begegnungen ist das nicht garantiert.',
    ],
    symbols: [
      { sym: 'ε', meaning: 'Glättungsradius gegen singuläre Kraftspitzen' },
      { sym: 'aᵢ', meaning: 'Momentane Beschleunigung von Teilchen i' },
    ],
  },
  lagrange: {
    keyEquation: '∇U_eff(x, y) = 0   mit U_eff = −GM₁/r₁ − GM₂/r₂ − ½ω²(x² + y²)',
    principle: 'Kräftegleichgewicht aus Gravitation und Zentrifugalkraft im mitrotierenden System',
    steps: [
      'Im mit Winkelgeschwindigkeit ω rotierenden Bezugssystem zweier Massen M₁, M₂ wirken neben beiden Anziehungskräften die Zentrifugal- und Corioliskraft.',
      'Für einen ruhenden Begleiter verschwindet die Corioliskraft. Gesucht sind Nullstellen des Gradienten, also stationäre Stellen des effektiven Potenzials. Drei liegen auf der Verbindungslinie, zwei bilden mit den Massen gleichseitige Dreiecke.',
      'Im kreisförmigen eingeschränkten Dreikörperproblem lautet das lineare Stabilitätskriterium für L₄ und L₅ bei μ = min(M₁,M₂)/(M₁ + M₂) und μ > 0 genau 27μ(1 − μ) < 1. Das entspricht μ unter etwa 0,03852 und garantiert keine dauerhafte Stabilität bei beliebigen Störungen.',
    ],
    symbols: [
      { sym: 'U_eff', meaning: 'Effektives Roche-/Zentrifugalpotenzial' },
      { sym: 'ω', meaning: 'Gemeinsame Umlaufwinkelgeschwindigkeit' },
    ],
  },
  resonance: {
    keyEquation: 'T₁/T₂ = p/q   ⇔   p n₁ = q n₂   ⇔   q T₁ = p T₂',
    principle: 'Wiederkehrende gravitative Konjunktionen in kommensurablen Umlaufzeiten',
    steps: [
      'Kürze das Verhältnis der Umlaufzeiten auf p zu q. Nach qT₁ = pT₂ haben beide erstmals gleichzeitig ganze Runden geschafft. Bei 2 zu 3 sind das innen drei Runden und außen zwei.',
      'Ein nahezu ganzzahliges Verhältnis allein beweist keine dynamisch gebundene Resonanz. Dafür untersucht man zusätzlich, wie sich ein passender Resonanzwinkel entwickelt.',
    ],
    symbols: [
      { sym: 'p, q', meaning: 'Positive ganze Zahlen für das Verhältnis der Umlaufzeiten innen zu außen' },
      { sym: 'nᵢ', meaning: 'Mittlere Bahnbewegung 2π / Tᵢ' },
    ],
  },
  precession: {
    keyEquation: 'r(θ) = p / (1 + e cos((1 − s)θ))',
    principle: 'Warum sich die Richtung der Bahnspitze dreht',
    steps: [
      'Der Abstand r ist am kleinsten, wenn der Nenner am größten ist. Das ist bei cos((1 − s)θ) = 1 der Fall.',
      'Zwischen zwei solchen Punkten wächst das Argument des Kosinus um 2π. Also dreht sich der Radiusvektor um 2π/(1 − s).',
      'Ziehe eine volle Runde ab. Die zusätzliche Drehung ist 2πs/(1 − s) im Bogenmaß oder 360° · s/(1 − s) in Grad.',
      'Das ist die geometrische Modellregel. Bei einem schwachen relativistischen Effekt um eine kugelförmige Masse M gilt näherungsweise Δφ ≈ 6πGM/(pc²). Die Szene verstärkt den Effekt und begrenzt große Radien.',
    ],
    symbols: [
      { sym: 'p', meaning: 'Bahnparameter der Ellipse, p = a(1 − e²) mit großer Halbachse a' },
      { sym: 's', meaning: 'Dimensionsloser Regler für die Drehung' },
      { sym: 'e', meaning: 'Exzentrizität der Bahn' },
      { sym: 'θ', meaning: 'Winkel seit dem Start' },
      { sym: 'G, c', meaning: 'Gravitationskonstante und Lichtgeschwindigkeit' },
    ],
  },
  hohmann: {
    keyEquation: 'Δv₁ = √(μ/r₁)·(√(2r₂/(r₁+r₂)) − 1),   a_T = (r₁ + r₂) / 2',
    principle: 'Zwei tangentiale Schübe zwischen koplanaren Kreisbahnen',
    steps: [
      'Die Kreisbahn hat v₁ = √(μ/r₁). Setze a = (r₁ + r₂)/2 und r = r₁ in v² = μ(2/r − 1/a) ein. Die positive Wurzel minus v₁ ergibt den ersten Schub für r₂ > r₁.',
      'Die Transferellipse berührt r₁ im Periapsis und r₂ im Apoapsis nach der halben Umlaufzeit T_T/2 = π √(a_T³/μ).',
      'Am Ziel fehlt Δv₂ = √(μ/r₂) · (1 − √(2r₁/(r₁ + r₂))) zur Kreisgeschwindigkeit. Ein zusätzlicher Vorbeiflug gehört nicht zur idealen Hohmann-Bahn.',
    ],
    symbols: [
      { sym: 'r₁, r₂', meaning: 'Start- und Zielbahnradius' },
      { sym: 'μ', meaning: 'Gravitationsparameter G·M des Zentralkörpers' },
    ],
  },
  roche: {
    keyEquation: 'd_Roche ≈ 2,44 · R_M · (ρ_M / ρ_m)^(1/3)',
    principle: 'Gezeitenkraft eines Hauptkörpers übersteigt Eigengravitation des Begleiters',
    steps: [
      'Über einen Satelliten vom Radius r_m im Abstand d fällt das Gravitationsfeld mit 2GM_M·r_m / d³ unterschiedlich stark ab.',
      'Gleichsetzen mit Gm_m/r_m² und Einsetzen der Kugelmassen ergibt die grobe Schätzung d ≈ R_M(2ρ_M/ρ_m)^(1/3). Das erklärt die Dichteabhängigkeit, liefert aber nicht den Faktor 2,44.',
      'Der Faktor 2,44 stammt aus einem Modell eines verformbaren, synchron rotierenden Flüssigkeitsmondes auf Kreisbahn. Materialfestigkeit kann einen realen Mond auch weiter innen zusammenhalten.',
    ],
    symbols: [
      { sym: 'R_M', meaning: 'Radius des massereichen Zentralkörpers' },
      { sym: 'ρ_M, ρ_m', meaning: 'Mittlere Dichten von Zentralkörper und Mond' },
    ],
  },
  geodesics: {
    keyEquation: 'd²x^μ/dλ² + Γ^μ_{αβ} (dx^α/dλ)(dx^β/dλ) = 0   &   Δθ ≈ 4GM/(c²b)',
    principle: 'Nullgeodäten in gekrümmter Raumzeit & Photonensphäre bei r = 1,5 r_s',
    steps: [
      'Lichtstrahlen folgen lokal geradesten Weltlinien (ds² = 0) in der Schwarzschild-Metrik.',
      'Für das radiale Photonenpotenzial ist der Faktor (1 − rₛ/r)/r² entscheidend. Seine Ableitung (3rₛ − 2r)/r⁴ verschwindet bei 1,5rₛ. Dort liegt eine instabile Kreisbahn.',
      'Im schwachen Feld ist der Ablenkwinkel näherungsweise 4GM/(c²b). Bei größerem Stoßparameter b nimmt er ab. Nahe der Photonensphäre versagt diese Näherung.',
    ],
    symbols: [
      { sym: 'r_s', meaning: 'Schwarzschild-Radius 2GM/c²' },
      { sym: 'b', meaning: 'Stoßparameter (Abstand zum Zentrum im Unendlichen)' },
    ],
  },
  kerr: {
    keyEquation: 'r_± = M ± √(M² − a²),   r_ergo(θ) = M + √(M² − a² cos²θ)',
    principle: 'Rotierende Kerr-Raumzeit mit Frame-Dragging und Ergosphäre',
    steps: [
      'Setze G = c = 1 und a = J/M, also a* = a/M. Die Horizontgleichung r² − 2Mr + a² = 0 hat für |a*| ≤ 1 die Lösungen r₊ und r₋. Für a = 0 bleibt der äußere Horizont bei 2M.',
      'An der statischen Grenze gilt r² − 2Mr + a² cos²θ = 0. Die größere Lösung trifft den äußeren Horizont an den Polen. Dazwischen liegt außerhalb des Horizonts die Ergosphäre, wo kein Beobachter gegenüber der Ferne stillstehen kann.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Kerr-Längenparameter in geometrischen Einheiten' },
      { sym: 'a*', meaning: 'Dimensionsloser Spin des Reglers' },
      { sym: 'M', meaning: 'Masse in geometrischen Einheiten' },
      { sym: 'r_ergo', meaning: 'Äußere statische Grenze' },
    ],
  },
  accretion: {
    keyEquation: 'σT⁴ ≈ 3GMṀ/(8πr³),   δ = 1/[γ(1 − β cos θ)]',
    principle: 'Viskose Scheibenerhitzung (Shakura–Sunyaev) + relativistisches Doppler-Beaming',
    steps: [
      'Eine stationäre, optisch dicke, geometrisch dünne Keplerscheibe gibt Energie ab, während Drehimpuls nach außen übertragen wird. Fern vom Innenrand ist die Strahlungsleistung pro Fläche proportional zu r⁻³.',
      'Für Strahlung mit spektraler Intensität proportional zu ν^(−α) ergibt sich bei fester beobachteter Frequenz ein Faktor δ^(3+α). Dabei ist β = v/c und θ der Winkel zur Blickrichtung. Die Grafik illustriert den Effekt qualitativ.',
    ],
    symbols: [
      { sym: 'Ṁ', meaning: 'Massenakkretionsrate' },
      { sym: 'δ', meaning: 'Relativistischer Doppler-Faktor für Beaming & Blauverschiebung' },
    ],
  },
  gravwaves: {
    keyEquation: 'hᵀᵀᵢⱼ(t,r) ≈ 2G Q̈ᵀᵀᵢⱼ(t − r/c) / (c⁴r)',
    principle: 'Linearisierte Einstein-Gleichungen: Quadrupol-Transversalwelle der Metrik',
    steps: [
      'Vergleiche zwei senkrechte Durchmesser eines frei fallenden Rings. Bei einer schwachen Plus-Welle entlang der dritten Achse ändern sich ihre Längen relativ um etwa +h₊/2 und −h₊/2.',
      'Die Kreuzpolarisation zeigt dasselbe Muster um 45° gedreht. TT bezeichnet den Anteil quer zur Ausbreitung mit verschwindender Spur.',
      'Für eine isolierte, langsam bewegte Quelle ändern sich Gesamtmasse und Schwerpunktbewegung in führender Ordnung nicht durch innere Kräfte. Der erste strahlende Beitrag hängt von der zweiten Zeitableitung des Massenquadrupols ab.',
      'Im Fernfeld fällt die Amplitude wie 1/r. Der Zeitpunkt t − r/c berücksichtigt die Lichtlaufzeit. Für Ausbreitung entlang z liest man h₊ an der xx- und h× an der xy-Komponente des TT-Felds ab.',
    ],
    symbols: [
      { sym: 'h₊, h_×', meaning: 'Dimensionslose Dehnungsamplituden (Plus- und Kreuzmode)' },
      { sym: 'Q_{ij}', meaning: 'Spurfreies Massen-Quadrupolmoment der Quelle' },
    ],
  },
  bhmerger: {
    keyEquation: 'f_GW(t) ∝ (τ)^(-3/8)   mit   τ = t_c − t   (Masse ℳ_c)',
    principle: 'Inspiral durch Abstrahlung, Verschmelzung und Quasinormal-Ringdown',
    steps: [
      'Für eine fast kreisförmige Bahn gilt E ∝ −1/r und die abgestrahlte Leistung ist proportional zu r⁻⁵. Aus dE/dt = −P folgt dr/dt ∝ −r⁻³ und damit r⁴ ∝ τ. Die Kepler-Skalierung f ∝ r^(−3/2) ergibt f ∝ τ^(−3/8).',
      'Kurz vor der Verschmelzung versagt das Potenzgesetz. Die starke Wechselwirkung lässt sich nicht durch Fortsetzen der Näherung bis τ = 0 berechnen.',
      'Im Ringdown klingt dieser über gedämpfte quasinormale Schwingungen in ein ruhiges Kerr-Loch ab.',
    ],
    symbols: [
      { sym: 'ℳ_c', meaning: 'Chirp-Masse (m₁m₂)^(3/5) / (m₁+m₂)^(1/5)' },
      { sym: 'τ', meaning: 'Restzeit bis zur Verschmelzung t_c' },
    ],
  },
  timedilation: {
    keyEquation: 'dτ / dt = √(1 − r_s / r)   (Schwarzschild)',
    principle: 'Eigenzeit zwischen zwei Ereignissen hängt vom Gravitationspotenzial ab',
    steps: [
      'Für eine ruhende Uhr bei Radius r (dr = dΩ = 0) reduziert sich das Linienelement c²dτ² = (1 − r_s/r)c²dt².',
      'Teile durch c²dt² und ziehe die positive Wurzel. Bei festem Radius r wird dieser Faktor kleiner, wenn der Schwarzschildradius r_s mit der Masse wächst.',
      'Beispiel für Uhr A bei r = 1,5 und r_s = 1,3. In 10 Sekunden ferner Zeit vergehen dort 10 · √(1 − 1,3/1,5) ≈ 3,65 Sekunden. Die Formel für eine ruhende Uhr gilt nur außerhalb des Horizonts.',
    ],
    symbols: [
      { sym: 'dτ', meaning: 'Lokale Eigenzeit im Gravitationsfeld' },
      { sym: 'dt', meaning: 'Koordinatenzeit eines weit entfernten Beobachters' },
      { sym: 'r', meaning: 'Fester Radius der ruhenden Uhr' },
      { sym: 'r_s', meaning: 'Schwarzschildradius der Masse in denselben Einheiten wie r' },
      { sym: 'c', meaning: 'Lichtgeschwindigkeit im Vakuum' },
    ],
  },
  saturnrings: {
    keyEquation: 'ω(r) = √(GM / r³)   &   m·(ω(r) − ω_Mond) = ±κ(r)',
    principle: 'Kepler-Scherung und die Resonanz am äußeren Rand des B-Rings',
    steps: [
      'Unzählige Eispartikel umkreisen Saturn auf nahezu kreisförmigen Keplerbahnen mit radial abfallender Winkelgeschwindigkeit ω ∝ r^(−3/2).',
      'Am Außenrand des B-Rings laufen Teilchen ungefähr zweimal pro Umlauf des Mondes Mimas um Saturn. Die 2:1-Resonanz beeinflusst diesen Rand. Die gesamte Cassini-Teilung ist weder leer noch durch diese einzelne Gleichung erklärt.',
    ],
    symbols: [
      { sym: 'ω(r)', meaning: 'Keplersche Winkelgeschwindigkeit im Ringabstand r' },
      { sym: 'κ(r)', meaning: 'Epizykelfrequenz kleiner radialer Störungen' },
    ],
  },
  retrograde: {
    keyEquation: 'r_rel(t) = r_äußer(t) − r_inner(t),   λ_app = atan2(y_rel, x_rel)',
    principle: 'Projektionseffekt beim Überholen zweier koplanarer Keplerbahnen',
    steps: [
      'Da innere Planeten nach Keplers drittem Gesetz T² ∝ a³ deutlich schneller umlaufen (ω₁ > ω₂), überholt die Erde äußere Planeten wie Mars alle synodischen Perioden.',
      'Beim Überholen kann die scheinbare Winkelgeschwindigkeit der Sichtlinie vorübergehend ihr Vorzeichen wechseln. Im exakt ebenen Fall läuft der Punkt auf derselben Linie zurück. Erst ein Höhenunterschied ermöglicht eine Schleife am Himmel.',
    ],
    symbols: [
      { sym: 'λ_app', meaning: 'Scheinbare ekliptikale Länge am Nachthimmel' },
      { sym: 'r_rel', meaning: 'Differenzvektor Beobachter → Zielplanet' },
    ],
  },
  eclipse: {
    keyEquation: 'R_Umbra = R_Mond · d / (R_Sonne − R_Mond)   (Strahlensatz)',
    principle: 'Kegelgeometrie von Kernschatten (Umbra) und Halbschatten (Penumbra)',
    steps: [
      'Zwei gemeinsame äußere Tangenten zwischen Sonne (Radius R_⊙) und Mond (R_☾) laufen in einem Konuspunkt hinter dem Mond zusammen.',
      'Da Sonne etwa 400-mal größer und zugleich ~400-mal weiter entfernt ist als der Mond, erscheinen beide am Himmel fast identisch groß (≈ 0,5°).',
      'Bei zentraler Bedeckung ist die Finsternis total, wenn der Beobachter innerhalb des Kernschattens liegt. Hinter der Schattenspitze sieht er einen Ring. Die Länge in der Formel wird von der Mondmitte aus gemessen.',
    ],
    symbols: [
      { sym: 'R_Umbra', meaning: 'Länge des Kernschattenkegels hinter dem Mond' },
      { sym: 'd', meaning: 'Momentaner Abstand Sonne–Mond' },
    ],
  },
} satisfies Record<
  | 'kepler'
  | 'threebody'
  | 'nbody'
  | 'lagrange'
  | 'resonance'
  | 'precession'
  | 'hohmann'
  | 'roche'
  | 'geodesics'
  | 'kerr'
  | 'accretion'
  | 'gravwaves'
  | 'bhmerger'
  | 'timedilation'
  | 'saturnrings'
  | 'retrograde'
  | 'eclipse',
  PatternDerivation
>;
