import { PatternDerivation } from './types';

export const ASTRO_COSMOS_DERIVATIONS = {
  galaxy: {
    keyEquation: 'r(θ) = r₀ · e^(b·θ),   Φ_eff = Φ₀ + ε·cos(m(θ − Ω_p t − ln r / tan i))',
    principle: 'Lin-Shu-Dichtewellentheorie für langlebige galaktische Spiralarme',
    steps: [
      'Würden Spiralarme rein materiell mitrotieren, wickelte differentielle Rotation (ω ∝ 1/r) sie in wenigen Umläufen auf.',
      'Stattdessen propagiert eine gravitative Dichtewelle mit konstanter Muster-Winkelgeschwindigkeit Ω_p durch die Scheibe.',
      'Sterne und Gas werden beim Durchqueren der Arme komprimiert: Leuchtende O/B-Sterne und H-II-Nebel markieren die Schockkante der Spiralarme.',
    ],
    symbols: [
      { sym: 'i', meaning: 'Steigungswinkel (Pitch Angle) der Spiralarme' },
      { sym: 'Ω_p', meaning: 'Konstante Mustergeschwindigkeit der Dichtewelle' },
    ],
  },
  galaxyform: {
    keyEquation: 'L_coll ∝ |r × v|,   τ_dyn ≈ 1 / √(G·ρ)',
    principle: 'Dissipativer Kollaps einer Gaswolke zur Drehimpuls-Scheibe',
    steps: [
      'Eine irreguläre Protogalaxie besitzt einen kleinen Anfangs-Drehimpuls L aus Gezeitendrehmomenten.',
      'Durch Gasreibung (Strahlungskühlung) verliert die Wolke Energie, während Gesamtdrehimpuls L erhalten bleibt.',
      'Gas sinkt entlang der Drehachse bis zur Äquatorebene zusammen und stabilisiert sich radial bei r_eq im Zentrifugalgleichgewicht.',
    ],
    symbols: [
      { sym: 'τ_dyn', meaning: 'Dynamische Freifall-Zeitskala' },
      { sym: 'L', meaning: 'Erhaltener Gesamtdrehimpuls der Protogalaxie' },
    ],
  },
  galaxymerge: {
    keyEquation: 'F_df ≈ −(4π G² M² ρ ln Λ / v²) · v̂   (Chandrasekhar-Reibung)',
    principle: 'Gezeitenschweife und dynamische Reibung bei Galaxienkollisionen',
    steps: [
      'Obwohl Sterne kaum direkt kollidieren, lenkt jeder Kern dunkle Materie und Sterne hinter sich zu einer gravitativen Nachlaufschleppe ab.',
      'Diese dynamische Reibung bremst die Relativgeschwindigkeit ab und lässt beide Kerne spiralförmig zu einer elliptischen Restgalaxie verschmelzen.',
    ],
    symbols: [
      { sym: 'F_df', meaning: 'Bremsende dynamische Reibungskraft' },
      { sym: 'ln Λ', meaning: 'Coulomb-Logarithmus der Stoßparameter-Skalen' },
    ],
  },
  darkmatter: {
    keyEquation: 'v²(r) = G · M(r) / r',
    principle: 'Von der Bahngeschwindigkeit zur eingeschlossenen Masse',
    steps: [
      'Für eine Kreisbahn ist die nach innen gerichtete Beschleunigung v²/r. Bei kugelsymmetrischer Verteilung liefert die Anziehung GM(r)/r². Gleichsetzen ergibt die Formel.',
      'Außerhalb einer begrenzten Massenverteilung ist M(r) nahezu konstant. Dann fällt die Geschwindigkeit mit 1/√r.',
      'Bleibt v dagegen über einen Bereich annähernd gleich, so muss dort M(r) ungefähr proportional zu r wachsen. Das deutet auf weitere Masse in diesem Bereich hin.',
      'Die Szene ergänzt einen ausgedehnten Halo. Für das verwendete NFW-Profil wächst sein Massenbeitrag wie ln(1+x) − x/(1+x). Die resultierende Kurve kann über einen begrenzten Bereich flach sein.',
    ],
    symbols: [
      { sym: 'G', meaning: 'Gravitationskonstante' },
      { sym: 'M(r)', meaning: 'Innerhalb des Radius r liegende Masse' },
      { sym: 'v', meaning: 'Geschwindigkeit auf einer Kreisbahn' },
      { sym: 'x', meaning: 'Radius geteilt durch den Skalenradius des Halos' },
    ],
  },
  plummer: {
    keyEquation: 'Φ(r) = −GM / √(r² + a²),   ρ(r) = (3M / (4πa³)) · (1 + r²/a²)^(−5/2)',
    principle: 'Selbstkonsistente polytrope Dichtelösung (n = 5) für Kugelsternhaufen',
    steps: [
      'Aus der sphärischen Poisson-Gleichung ∇²Φ = 4πGρ für ein endliches Potenzial ohne zentrale Singularität erhält man das Plummer-Potenzial Φ = −GM/√(r²+a²).',
      'Zweimalige Differentiation liefert ρ(r) ∝ (1 + r²/a²)^(−5/2) mit glattem Kernradius a und schneller Konvergenz zur Gesamtmasse M.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Plummer-Kernradius (Halbmassenradius ≈ 1,305 a)' },
      { sym: 'Φ(r)', meaning: 'Glattes Gravitationspotenzial am Zentrum' },
    ],
  },
  voronoi: {
    keyEquation: 'V(pᵢ) = { x ∈ ℝ³ : ‖x − pᵢ‖ ≤ ‖x − pⱼ‖ ∀ j }',
    principle: 'Raumaufteilung in Zellwände um expandierende kosmische Leerräume (Voids)',
    steps: [
      'Unterdense Regionen (Voids) im frühen Universum expandieren schneller als ihre Umgebung und schieben Materie vor sich her.',
      'Wo benachbarte Voids aufeinandertreffen, verdichtet sich Materie auf den gemeinsamen Mittelsenkrechten-Flächen (Voronoi-Wände) und Kanten (Filamente).',
      'An den Schnittpunkten mehrerer Filamente entstehen die massereichsten Galaxienhaufen.',
    ],
    symbols: [
      { sym: 'pᵢ', meaning: 'Saatpunkt (Zentrum) des i-ten kosmischen Voids' },
      { sym: 'V(pᵢ)', meaning: 'Konvexes Voronoi-Polyeder der Leerraumzelle' },
    ],
  },
  inflation: {
    keyEquation: 'H² = (8πG/3) V(φ) ≈ const.   ⇒   a(t) ∝ e^(H·t)',
    principle: 'Exponentielle Raumexpansion getrieben durch ein dominantes Skalarfeld (Inflaton)',
    steps: [
      'Rollt das Inflatonfeld φ extrem langsam entlang eines flachen Potenzials V(φ) (Slow-Roll: φ̇² ≪ V), wirkt V(φ) wie eine riesige temporäre Vakuumenergie (w ≈ −1).',
      'Die erste Friedmann-Gleichung (ȧ/a)² = const. integriert direkt zu a(t) = a₀·e^(H·t): In 10⁻³² s wächst das Universum um mindestens e⁶⁰.',
      'Dies glättet Raumkrümmung (Flachheitsproblem) und dehnt Quantenfluktuationen auf kosmische Horizontgrößen.',
    ],
    symbols: [
      { sym: 'a(t)', meaning: 'Kosmologischer Skalenfaktor zur Zeit t' },
      { sym: 'H', meaning: 'Quasi-konstante Hubble-Rate während der Inflation' },
    ],
  },
  expansion: {
    keyEquation: 'v_H = H₀ · d   &   1 + z = a(t₀) / a(t_em)',
    principle: 'Metrische Dehnung des Raumgitters führt zum Hubble-Lemaître-Gesetz',
    steps: [
      'Im homogenen, isotropen FLRW-Universum bleibt die mitbewegte Koordinate χ jeder Galaxie fest, während der physische Abstand d(t) = a(t)·χ wächst.',
      'Differentiation nach t ergibt die Fluchtgeschwindigkeit v = ȧ·χ = (ȧ/a)·d = H(t)·d proportional zur Entfernung.',
      'Auch Lichtwellenlängen λ dehnen sich exakt im Verhältnis des Skalenfaktors a(t) zur kosmologischen Rotverschiebung z.',
    ],
    symbols: [
      { sym: 'H₀', meaning: 'Heutige Expansionsrate (≈ 67–73 km/s/Mpc)' },
      { sym: 'z', meaning: 'Kosmologische Rotverschiebung Δλ / λ₀' },
    ],
  },
  friedmann: {
    keyEquation: '(ȧ/a)² = H₀² [ Ω_m a⁻³ + Ω_r a⁻⁴ + Ω_k a⁻² + Ω_Λ ]',
    principle: 'Dynamische Gleichung der kosmologischen Expansion aus Einsteins Feldgleichungen',
    steps: [
      'Setzt man das maximale symmetrische Robertson-Walker-Linienelement in Einsteins Gleichungen ein, bestimmt der Energieinhalt direkt das Schicksal von a(t).',
      'Materie verdünnt wie a⁻³ (Volumen), Strahlung wegen Rotverschiebung wie a⁻⁴, während Dunkle Energie Ω_Λ konstant bleibt.',
      'Ab a > (Ω_m/Ω_Λ)^(1/3) dominiert Ω_Λ und erzwingt beschleunigte Expansion (ä > 0); große Ω_m > 1 würden zum Big Crunch führen.',
    ],
    symbols: [
      { sym: 'Ω_m, Ω_Λ', meaning: 'Dichteparameter für Materie bzw. Dunkle Energie' },
      { sym: 'Ω_k', meaning: 'Krümmungsbeitrag 1 − Ω_gesamt' },
    ],
  },
  spacetime: {
    keyEquation: 's² = c²Δt² − Δx² − Δy² − Δz²',
    principle: 'Die Grenze zwischen erreichbaren und unerreichbaren Ereignissen',
    steps: [
      'Ein Lichtsignal legt in der Zeit Δt die Strecke c · Δt zurück. Das Quadrat des räumlichen Abstands ist Δx² + Δy² + Δz².',
      'Setzt du beide Entfernungen gleich, erhältst du s² = 0. Für jedes positive Δt entsteht eine Kugel. Im Modell ist eine Raumrichtung weggelassen, deshalb siehst du einen Kreis.',
      'Alle Kreise zusammen bilden den Zukunftslichtkegel. Für Δt > 0 und s² > 0 reicht auch ein langsameres Signal. Für s² < 0 liegt das Ereignis außerhalb des Kegels.',
      'Eine gleichförmige Bewegung entlang x erfüllt Δx = vΔt. Zeichnest du cΔt senkrecht auf, ergibt sich die seitliche Verschiebung pro Höheneinheit aus β = v/c.',
    ],
    symbols: [
      { sym: 's²', meaning: 'Raumzeitintervall in flacher Raumzeit, hier mit positivem Zeitanteil' },
      { sym: 'c', meaning: 'Lichtgeschwindigkeit im Vakuum' },
      { sym: 'Δt', meaning: 'Zeitunterschied der Ereignisse' },
      { sym: 'Δx, Δy, Δz', meaning: 'Abstände entlang der Raumachsen' },
      { sym: 'β', meaning: 'Geschwindigkeit als Anteil der Lichtgeschwindigkeit' },
    ],
  },
  cmb: {
    keyEquation: 'ΔT/T(θ, φ) = Σ_{l,m} a_{lm} · Y_l^m(θ, φ)',
    principle: 'Kugelflächen-Multipolentwicklung akustischer Baryon-Photon-Oszillationen',
    steps: [
      'Vor der Rekombination (t ≈ 380.000 Jahre) schwangen heißes Plasma und Photonen als gekoppeltes akustisches Fluid in Potenzialmulden Dunkler Materie.',
      'Nach dem Entkoppeln frieren diese Dichteschwankungen auf der „Last Scattering Surface“ ein.',
      'Die Temperaturkarte auf S² wird nach orthogonalen Kugelflächenfunktionen Y_l^m zerlegt, wobei Multipolordnung l der Winkelskala θ ≈ 180°/l entspricht.',
    ],
    symbols: [
      { sym: 'l, m', meaning: 'Multipolgrad und azimutale Ordnung' },
      { sym: 'Y_l^m', meaning: 'Orthonormierte Kugelflächenfunktionen auf der Himmelskugel' },
    ],
  },
  pulsar: {
    keyEquation: 'dE/dt = −(2 / (3c³)) · |m̈|² ∝ −B² R⁶ Ω⁴ sin²α',
    principle: 'Schrägstehender magnetischer Rotator mit periodischen Synchrotron-Strahlen',
    steps: [
      'Beim Kernkollaps bleibt magnetischer Fluss Φ = B·R² erhalten: B wächst auf ~10⁸ T und die Rotation beschleunigt via Drehimpulserhaltung auf Millisekunden.',
      'Ist die Magnetachse um Winkel α gegen die Drehachse geneigt, überstreichen zwei schmale Radiokegel wie ein Leuchtturm periodisch unsere Sichtlinie.',
    ],
    symbols: [
      { sym: 'α', meaning: 'Neigungswinkel zwischen Magnet- und Rotationsachse' },
      { sym: 'Ω', meaning: 'Winkelgeschwindigkeit des Neutronensterns' },
    ],
  },
  supernova: {
    keyEquation: 'R_s(t) ≈ (E / ρ₀)^(1/5) · t^(2/5)   (Sedov-Taylor-Lösung)',
    principle: 'Selbstähnliche Stoßwellen-Expansion einer Sternexplosion ins interstellare Gas',
    steps: [
      'In der frühen freien Expansionsphase übertrifft die Ejektamasse das verdrängte Gas (R ∝ t).',
      'Sobald das aufgesammelte interstellare Medium überwiegt, bestimmt nur noch Explosionsenergie E und Außendichte ρ₀ die Dynamik.',
      'Dimensionsanalyse von [E/ρ₀] = L⁵/T² führt eindeutig auf das berühmte Sedov-Taylor-Gesetz R(t) ∝ t^(2/5).',
    ],
    symbols: [
      { sym: 'E', meaning: 'Freigesetzte kinetische Explosionsenergie (~10⁴⁴ J)' },
      { sym: 'ρ₀', meaning: 'Dichte des umgebenden interstellaren Mediums' },
    ],
  },
  pulsation: {
    keyEquation: 'δr(θ,φ,t) = Re[ R_nl(r) · Y_l^m(θ,φ) · e^(iωt) ]',
    principle: 'Nicht-radiale Eigenmoden eines Sterns durch Kappa-Opazitätsmechanismus',
    steps: [
      'Periodische Kompression ändert Opazität κ in Helium-/Wasserstoff-Ionisationszonen (κ-Mechanismus) und staut Strahlungsdruck zyklisch auf.',
      'Die dreidimensionale Oberflächenschwingung lässt sich in p-Moden (Druckwellen) und g-Moden (Schwerewellen) entlang der Kugelflächenfunktionen Y_l^m zerlegen.',
    ],
    symbols: [
      { sym: 'l, m', meaning: 'Grad und azimutale Ordnung der Sternschwingung' },
      { sym: 'ω', meaning: 'Eigenfrequenz der akustischen Mode' },
    ],
  },
  planck: {
    keyEquation: 'B_λ(T) = (2hc² / λ⁵) · 1 / (e^(hc/(λ k_B T)) − 1),   λ_max·T = const.',
    principle: 'Quantisierte Hohlraummoden lösen die klassische Ultraviolett-Katastrophe',
    steps: [
      'Klassische Äquipartition wies jeder Stehwelle k_B·T Energie zu ⇒ unendliche Energiedichte bei kurzen Wellenlängen.',
      'Max Planck postulierte diskrete Energiepakete E = n·h·ν: Hochfrequente Moden (hν ≫ k_B T) werden exponentiell unterdrückt.',
      'Maximumbestimmung dB_λ/dλ = 0 liefert Wiens Verschiebungsgesetz λ_max·T ≈ 2898 μm·K; Integration über λ ergibt σ·T⁴.',
    ],
    symbols: [
      { sym: 'T', meaning: 'Absolute Oberflächentemperatur in Kelvin' },
      { sym: 'h, k_B', meaning: 'Plancksches Wirkungsquantum und Boltzmann-Konstante' },
    ],
  },
  hrd: {
    keyEquation: 'L = 4π R² σ T_eff⁴   &   L ∝ M^(3,5)   (Hauptreihe)',
    principle: 'Stefan-Boltzmann-Beziehung ordnet Sternentwicklung in Leuchtkraft-Temperatur-Ebene',
    steps: [
      'Trägt man Leuchtkraft L gegen effektive Temperatur T_eff (nach links steigend) auf, liegen alle Linien gleichen Radius R auf Diagonalen R ∝ √L / T².',
      'Sterne im Wasserstoffbrennen bilden die schmale Hauptreihe; nach Kernbrennstoff-Erschöpfung bläht die Hülle zu kühlen Riesen auf, während ausgebrannte Kerne als heiße, winzige Weiße Zwerge abkühlen.',
    ],
    symbols: [
      { sym: 'L', meaning: 'Bolometrische Leuchtkraft in Sonnenleuchtkräften L_⊙' },
      { sym: 'T_eff', meaning: 'Effektive Photosphärentemperatur' },
    ],
  },
  gaussian: {
    keyEquation: 'f(x, y) = (1 / (2π σ²)) · exp(−(x² + y²) / (2σ²))',
    principle: 'Zentraler Grenzwertsatz & minimale Orts-Impuls-Unschärfe',
    steps: [
      'Addiert man viele unabhängige kleine Messfehler oder Streuprozesse mit endlicher Varianz σ², konvergiert die Summe gegen die Gaußverteilung.',
      'Bei optischer Abbildung bildet sie die Beugungs-Punktspreizfunktion (PSF), deren Breite σ das Auflösungsvermögen begrenzt.',
    ],
    symbols: [
      { sym: 'σ', meaning: 'Standardabweichung (Breite des Maximums)' },
    ],
  },
  montecarlo: {
    keyEquation: 's_free = −ln(ξ) / κρ,   P_scatter = 1 − e^(−τ)',
    principle: 'Stochastischer Strahlungstransport durch zufällige optische Weglängen',
    steps: [
      'Ein Photon legt zwischen Streuereignissen eine exponentiell verteilte freie Weglänge zurück, gesampelt über Inversionsmethode −ln(ξ)/σn.',
      'Bei hoher optischer Tiefe τ > 1 diffundiert das Photon über viele Zufallswinkel (Random Walk), sodass mittlere Verweilzeit quadratisch mit τ skaliert.',
    ],
    symbols: [
      { sym: 'τ', meaning: 'Optische Tiefe des Mediums entlang des Wegs' },
      { sym: 'ξ', meaning: 'Gleichverteilte Zufallszahl ∈ (0, 1]' },
    ],
  },
  analemma: {
    keyEquation: 'Δt_EoT ≈ −7,655 sin M + 9,873 sin(2M + 3,59),   δ = arcsin(sin ε sin λ)',
    principle: 'Überlagerung von Achsneigung ε = 23,44° und Kepler-Exzentrizität e = 0,0167',
    steps: [
      'Die vertikale Sonnenhöhe (Deklination δ) schwingt durch die Erdachs-Neigung ε jahreszeitlich zwischen ±23,44°.',
      'Die horizontale Ost-West-Verschiebung (Zeitgleichung) addiert zwei Effekte: ungleichmäßige Bahngeschwindigkeit (Periode 1 Jahr) und Ekliptik-Projektion auf den Äquator (Periode ½ Jahr).',
      'Beide Schwingungen mit Frequenzverhältnis 1:2 formen eine schiefe Acht am Mittagshimmel.',
    ],
    symbols: [
      { sym: 'ε', meaning: 'Schiefe der Ekliptik (≈ 23,44°)' },
      { sym: 'δ', meaning: 'Sonnendeklination über dem Himmelsäquator' },
    ],
  },
  lightcurve: {
    keyEquation: 'ΔF / F ≈ (R_p / R_*)²   (Transit-Tiefe bei Exoplaneten)',
    principle: 'Geometrische Flächenabschattung misst Planetenradius direkt aus der Helligkeit',
    steps: [
      'Zieht ein dunkler Planet vom Radius R_p vor einer Sternscheibe vom Radius R_* vorbei, sinkt die gemessene Flussdichte genau um das Flächenverhältnis (π R_p²)/(π R_*²).',
      'Aus der Transitdauer und Ingres-/Egress-Steigung lassen sich zusätzlich Bahnneigung und Stern-Dichte bestimmen.',
    ],
    symbols: [
      { sym: 'R_p, R_*', meaning: 'Radien von Exoplanet und Wirtsstern' },
      { sym: 'ΔF / F', meaning: 'Relative Helligkeitsabnahme während des Transits' },
    ],
  },
  parker: {
    keyEquation: 'r − r₀ = −(v_sw / Ω) · (φ − φ₀)',
    principle: 'Radial ausströmender Sonnenwind + Sonnenrotation formen Archimedische Spirale',
    steps: [
      'Plasma verlässt die Korona nahezu radial mit Geschwindigkeit v_sw, während sein magnetischer Fußpunkt fest auf der mit Ω rotierenden Sonne verankert bleibt.',
      'Durch eingefrorenes Magnetfeld (Alfvén-Theorem) verknüpft jeder Radius r den Winkel Δφ = −(Ω/v_sw)·r linear zur Archimedischen Parker-Spirale.',
    ],
    symbols: [
      { sym: 'v_sw', meaning: 'Radiale Sonnenwind-Geschwindigkeit' },
      { sym: 'Ω', meaning: 'Siderische Rotationsrate der Sonne (~25 Tage)' },
    ],
  },
  vectorfield: {
    keyEquation: 'B(r) = (μ₀ / 4π) · [ 3(m·r̂)r̂ − m ] / r³   &   dr/ds = B / |B|',
    principle: 'Feldlinienintegration eines magnetischen Dipol- und Multipolfeldes',
    steps: [
      'Aus dem Vektorpotenzial A = (μ₀/4π)·(m × r)/r³ folgt per Rotation B = ∇ × A das exakte Dipolfeld.',
      'In Kugelkoordinaten führt die Feldliniengleichung dr/r = B_r/B_θ dθ direkt auf die geschlossene L-Schalen-Gleichung r(θ) = L · sin²θ.',
    ],
    symbols: [
      { sym: 'm', meaning: 'Magnetisches Dipolmoment im Zentrum' },
      { sym: 'L', meaning: 'McIlwain-Parameter (Äquatorabstand der Feldlinie)' },
    ],
  },
  alfven: {
    keyEquation: 'v_A = B₀ / √(μ₀ ρ),   ω = k_∥ · v_A',
    principle: 'Magnetische Spannung B²/μ₀ lässt eingefrorene Plasma-Feldlinien wie Saiten schwingen',
    steps: [
      'In idealer Magnetohydrodynamik (MHD) sind Magnetfeld und leitfähiges Plasma aneinander gekoppelt.',
      'Eine transversale Auslenkung krümmt die Feldlinie; die magnetische Rückstellspannung J × B wirkt analog zur Spannkraft einer schwingenden Saite mit Massebelag ρ.',
    ],
    symbols: [
      { sym: 'v_A', meaning: 'Alfvén-Geschwindigkeit entlang des Magnetfelds B₀' },
      { sym: 'ρ', meaning: 'Plasmamassendichte' },
    ],
  },
  kelvinhelmholtz: {
    keyEquation: 'ω = k·ū ± i·k·√(ρ₁ρ₂) / (ρ₁ + ρ₂) · |u₁ − u₂|',
    principle: 'Scherungsinstabilität zwischen zwei unterschiedlich schnellen Fluidschichten',
    steps: [
      'Wölbt sich die Grenzfläche zwischen schneller und langsamer Strömung leicht auf, beschleunigt der Bernoulli-Effekt das Fluid über dem Kamm und senkt dort den Druck.',
      'Dieser Unterdruck zieht die Welle noch weiter hoch, bis nichtlineares Aufrollen periodische Wirbelstraßen formt.',
    ],
    symbols: [
      { sym: 'u₁ − u₂', meaning: 'Scherungs-Geschwindigkeitsdifferenz der Schichten' },
      { sym: 'k', meaning: 'Wellenzahl der Grenzflächen-Störung' },
    ],
  },
  cme: {
    keyEquation: 'ρ (dv/dt) = −∇p + J × B + ρg,   Φ = ∫ B · dA = const. (ideale MHD, mitbewegte Fläche)',
    principle: 'Magnetische Flussseil-Eruption treibt Plasmawolke durch die Heliosphäre',
    steps: [
      'Verdrillte koronale Magnetbögen verlieren durch Rekonnexion ihr Gleichgewicht und beschleunigen ein geschlossenes Flussseil per Lorentz-Kraft J × B nach außen.',
      'Bei Überschallgeschwindigkeit relativ zum Sonnenwind bildet sich vor dem Ejekta-Bogen eine leuchtende Bugstoßwelle.',
    ],
    symbols: [
      { sym: 'J × B', meaning: 'Treibende magnetische Lorentz-Kraft' },
      { sym: 'p', meaning: 'Thermischer Plasmadruck im Flussseil' },
    ],
  },
} satisfies Record<
  | 'galaxy'
  | 'galaxyform'
  | 'galaxymerge'
  | 'darkmatter'
  | 'plummer'
  | 'voronoi'
  | 'inflation'
  | 'expansion'
  | 'friedmann'
  | 'spacetime'
  | 'cmb'
  | 'pulsar'
  | 'supernova'
  | 'pulsation'
  | 'planck'
  | 'hrd'
  | 'gaussian'
  | 'montecarlo'
  | 'analemma'
  | 'lightcurve'
  | 'parker'
  | 'vectorfield'
  | 'alfven'
  | 'kelvinhelmholtz'
  | 'cme',
  PatternDerivation
>;
