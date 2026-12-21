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
      'Für N ≥ 3 Punktmassen existieren nur 10 klassische Erhaltungsgrößen (Energie, Impuls, Drehimpuls, Schwerpunkt) bei 18 Phasenraumdimensionen.',
      'Deshalb existiert keine allgemeine geschlossene Lösung; symmetrische Spezialfälle wie Chenciners Achter-Bahn entstehen jedoch durch periodische Randwertsuche.',
      'Nahe Begegnungen führen zu extrem empfindlicher Abhängigkeit vom Anfangszustand.',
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
      'Der Verlet-/Leapfrog-Integrator erhält die Phasenraum-Struktur langfristig und verhindert künstliches Aufheizen der Gesamtenergie.',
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
      'Nullstellen des effektiven Potenzials ∇U_eff = 0 liefern genau fünf Gleichgewichtspunkte: L₁–L₃ kollinear (instabil, Sattelpunkte) und L₄, L₅ als gleichseitige Dreiecke.',
      'Ist das Massenverhältnis M₁/(M₁+M₂) < 0,0385, stabilisiert die Corioliskraft Bahnen dauerhaft um L₄ und L₅.',
    ],
    symbols: [
      { sym: 'U_eff', meaning: 'Effektives Roche-/Zentrifugalpotenzial' },
      { sym: 'ω', meaning: 'Gemeinsame Umlaufwinkelgeschwindigkeit' },
    ],
  },
  resonance: {
    keyEquation: 'p · n₂ − q · n₁ ≈ 0   (z. B. 4:2:1 Laplace-Resonanz)',
    principle: 'Wiederkehrende gravitative Konjunktionen in kommensurablen Umlaufzeiten',
    steps: [
      'Stehen mittlere Winkelgeschwindigkeiten n₁, n₂ im Verhältnis kleiner ganzer Zahlen p : q, treffen sich die Körper immer wieder an denselben Bahnpunkten.',
      'Diese periodischen Störungsstöße summieren sich kohärent auf und können entweder Orbits stabilisieren (Io–Europa–Ganymed, Neptun–Pluto) oder Lücken freiräumen (Kirkwood-Lücken).',
    ],
    symbols: [
      { sym: 'p, q', meaning: 'Ganzzahliges Umlaufverhältnis der Resonanz' },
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
    principle: 'Treibstoffminimaler Zweischub-Transfer über eine doppelt tangentiale Ellipse',
    steps: [
      'Aus der Vis-Viva-Gleichung v² = μ(2/r − 1/a) folgt, dass jede tangentiale Geschwindigkeitsänderung pro Δv den größtmöglichen Energiegewinn liefert.',
      'Die Transferellipse berührt r₁ im Periapsis und r₂ im Apoapsis nach der halben Umlaufzeit T_T/2 = π √(a_T³/μ).',
      'Ein zweiter Schub Δv₂ am Zielradius zirkularisiert den Orbit auf die höhere Kreisbahn.',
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
      'Setzt man diese Gezeitenstreckung gleich der Selbstanziehung Gm_m/r_m² (inklusive Flüssigkeitsverformung nach Roche), erhält man den kritischen Grenzabstand d_Roche.',
      'Unterschreitet ein Mond diese Grenze, wird er zu einem planetaren Ringsystem zerrissen.',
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
      'Das effektive Photonenpotenzial besitzt bei r_ph = 3GM/c² = 1,5 r_s ein instabiles Maximum: Streifende Strahlen kreisen dort beliebig oft.',
      'Für größere Stoßparameter b wächst der Ablenkwinkel Δθ ≈ 4GM/(c²b) auf das Doppelte des klassischen Newton-Wertes.',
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
      'Die off-diagonale Metrikkomponente g_{tφ} ≠ 0 koppelt Zeit und Azimutwinkel: Selbst lokal ruhende Teilchen werden mit der Winkelgeschwindigkeit ω_FD = −g_{tφ}/g_{φφ} mitgezogen.',
      'Zwischen äußerem Ereignishorizont r₊ und statischer Grenze r_ergo existiert kein zeitartiger Ruhe-Zustand — Energie lässt sich dort via Penrose-Prozess extrahieren.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Dimensionsloser Kerr-Drehimpulsparameter J/(Mc)' },
      { sym: 'r_ergo', meaning: 'Außenradius der abgeflachten Ergosphäre' },
    ],
  },
  accretion: {
    keyEquation: 'T(r) ∝ (GMṀ / (8πσ r³))^(1/4),   I_obs = I_em · (1 / (γ(1 − β cos θ)))³⁺ᵅ',
    principle: 'Viskose Scheibenerhitzung (Shakura–Sunyaev) + relativistisches Doppler-Beaming',
    steps: [
      'Einfallende Materie transportiert Drehimpuls über Magnetorotations-Turbulenz nach außen und strahlt die Hälfte der Gravitationsenergie als Schwarzkörperwärme ab ⇒ T(r) ∝ r^(−3/4).',
      'Weil die innere Scheibe relativistisch schnell v ≈ 0,3c…0,5c rotiert, verstärkt der relativistische Dopplerfaktor δ = [γ(1 − β cos θ)]⁻¹ die auf den Beobachter zulaufende Seite um δ³⁺ᵅ.',
    ],
    symbols: [
      { sym: 'Ṁ', meaning: 'Massenakkretionsrate' },
      { sym: 'δ', meaning: 'Relativistischer Doppler-Faktor für Beaming & Blauverschiebung' },
    ],
  },
  gravwaves: {
    keyEquation: 'h₊(t, r) = (2G / c⁴ r) · Q̈_{xx} ,   h_×(t, r) = (2G / c⁴ r) · Q̈_{xy}',
    principle: 'Linearisierte Einstein-Gleichungen: Quadrupol-Transversalwelle der Metrik',
    steps: [
      'Für kleine Störungen g_{μν} = η_{μν} + h_{μν} vereinfacht sich Einsteins Gleichung in TT-Eichung zur Wellengleichung □h_{μν} = −(16πG/c⁴)T_{μν}.',
      'Da Masse und Impuls erhalten bleiben, verschwinden Monopol- und Dipolstrahlung: Erst die zweite Zeitableitung des Massen-Quadrupolmoments Q̈ erzeugt Wellen.',
      'Die beiden Polarisationen + und × dehnen und stauchen Raumachsen senkrecht zur Ausbreitungsrichtung um 45° gegeneinander verdreht.',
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
      'Die abgestrahlte Quadrupolleistung P ∝ G⁴(m₁m₂)²(m₁+m₂)/(c⁵ r⁵) entzieht der Bahn Energie ⇒ Bahnradius r sinkt und Umlauffrequenz f steigt als (t_c − t)^(−3/8) zum charakteristischen „Chirp“.',
      'Am innersten stabilen Orbit stürzen die Horizonte zusammen und formen einen gemeinsamen, kurzzeitig deformierten Horizont.',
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
    principle: 'Kepler-Scherung und Lindblad-Resonanzen erzeugen die Cassini-Teilung',
    steps: [
      'Unzählige Eispartikel umkreisen Saturn auf nahezu kreisförmigen Keplerbahnen mit radial abfallender Winkelgeschwindigkeit ω ∝ r^(−3/2).',
      'Wo die Umlaufzeit genau im 2:1-Verhältnis zum Mond Mimas steht, regt eine innere Lindblad-Resonanz Bahnexzentrizitäten an und fegt eine rund 4.800 km breite Lücke (Cassini-Teilung) frei.',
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
      'In der relativen Sichtlinie r_Mars − r_Erde kehrt sich die scheinbare Winkelbewegung vor dem Sternhimmel um und beschreibt eine Rückwärtsschleife.',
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
      'Je nach aktuellem Mondabstand trifft entweder die Kernschattenspitze die Erde (totale Finsternis) oder endet knapp davor (ringförmig).',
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
