import { PatternDerivation } from './types';

export const ASTRO_COSMOS_DERIVATIONS = {
  galaxy: {
    keyEquation: 'r(θ) = r₀ exp(bθ),   b = tan i',
    principle: 'Lin-Shu-Dichtewellentheorie für langlebige galaktische Spiralarme',
    steps: [
      'Würden Spiralarme rein materiell mitrotieren, wickelte differentielle Rotation (ω ∝ 1/r) sie in wenigen Umläufen auf.',
      'Eine mögliche Erklärung sind Dichtewellen mit annähernd konstanter Mustergeschwindigkeit Ω_p. Andere Galaxien zeigen kurzlebige oder durch Begegnungen angeregte Arme.',
      'Für die dargestellte logarithmische Spirale gilt bei einem Winkelzuwachs Δθ stets derselbe Faktor exp(bΔθ). Das erklärt die Form, legt aber keine Dynamik der Sterne fest.',
    ],
    symbols: [
      { sym: 'i', meaning: 'Steigungswinkel (Pitch Angle) der Spiralarme' },
      { sym: 'Ω_p', meaning: 'Konstante Mustergeschwindigkeit der Dichtewelle' },
    ],
  },
  galaxyform: {
    keyEquation: 'j = |r × v|,   τ_dyn ≈ 1/√(Gρ)',
    principle: 'Dissipativer Kollaps einer Gaswolke zur Drehimpuls-Scheibe',
    steps: [
      'Eine irreguläre Protogalaxie besitzt einen kleinen Anfangs-Drehimpuls L aus Gezeitendrehmomenten.',
      'Gas kann durch Strahlung Energie verlieren. Ohne äußeres Drehmoment bleibt der Gesamtdrehimpuls erhalten, obwohl einzelne Gasanteile Drehimpuls austauschen können.',
      'Gas sinkt entlang der Drehachse bis zur Äquatorebene zusammen und stabilisiert sich radial bei r_eq im Zentrifugalgleichgewicht.',
    ],
    symbols: [
      { sym: 'τ_dyn', meaning: 'Dynamische Zeitskala' },
      { sym: 'j', meaning: 'Betrag des Drehimpulses pro Masseneinheit' },
      { sym: 'ρ', meaning: 'Mittlere Massendichte' },
    ],
  },
  galaxymerge: {
    keyEquation: 'F_df ≈ −(4π G² M² ρ(<v) ln Λ / v²) · v̂',
    principle: 'Gezeitenschweife und dynamische Reibung bei Galaxienkollisionen',
    steps: [
      'Obwohl Sterne kaum direkt kollidieren, lenkt jeder Kern dunkle Materie und Sterne hinter sich zu einer gravitativen Nachlaufschleppe ab.',
      'Im idealisierten homogenen, isotropen Hintergrund zählt hier die Massendichte ρ(<v) der langsameren Teilchen. Die Kraft wirkt entgegen der Bewegung. Eine Verschmelzung und die Form der Restgalaxie hängen auch von Bahn und innerem Aufbau ab.',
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
      'Wähle als Ansatz Φ = −GM/√(r² + a²) mit a > 0. Das Potential bleibt im Zentrum endlich und nähert sich außen −GM/r. Diese Bedingungen allein legen die Form nicht eindeutig fest.',
      'Es folgt Φ′ = GMr/(r² + a²)^(3/2). Die kugelsymmetrische Poisson-Gleichung liefert 4πGρ = (r²Φ′)′/r² = 3GMa²/(r² + a²)^(5/2). Für r = 0 gilt der stetige Grenzwert.',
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
      'Vergleiche die quadrierten Abstände eines Ortes x zu zwei Zentren. Beim Subtrahieren kürzt sich der Term ‖x‖² heraus.',
      'Gleicher Abstand ergibt 2x·(pⱼ − pᵢ) = ‖pⱼ‖² − ‖pᵢ‖². Das ist die Mittelsenkrechte in der Ebene oder eine Mittelsenkrechtenebene im Raum.',
      'Der Schnitt aller näheren Halbräume ist die Zelle. Wände und Kanten erinnern an kosmische Strukturen. Ihre physikalische Entstehung folgt nicht aus der geometrischen Konstruktion.',
    ],
    symbols: [
      { sym: 'pᵢ', meaning: 'Saatpunkt (Zentrum) des i-ten kosmischen Voids' },
      { sym: 'V(pᵢ)', meaning: 'Konvexes Voronoi-Polyeder der Leerraumzelle' },
    ],
  },
  inflation: {
    keyEquation: 'H² ≈ (8πG/3) V(φ)   ⇒   a(t) ≈ a₀ exp(Ht)   (c = 1)',
    principle: 'Exponentielle Raumexpansion getrieben durch ein dominantes Skalarfeld (Inflaton)',
    steps: [
      'Rollt das Inflatonfeld φ extrem langsam entlang eines flachen Potenzials V(φ) (Slow-Roll: φ̇² ≪ V), wirkt V(φ) wie eine riesige temporäre Vakuumenergie (w ≈ −1).',
      'Bei annähernd konstantem positivem H gilt da/a ≈ H dt. Integration ergibt ln(a/a₀) ≈ HΔt. Für N e-Faltungen ist der Faktor exp(N). Eine feste Dauer folgt daraus ohne H nicht.',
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
      'Betrachte zwei mit der Expansion mitbewegte Galaxien und vernachlässige ihre Eigenbewegung. Bei konstantem Koordinatenabstand χ ist ihr räumlicher Abstand zur Zeit t gleich d(t) = a(t)χ.',
      'Differentiation nach t ergibt die Fluchtgeschwindigkeit v = ȧ·χ = (ȧ/a)·d = H(t)·d proportional zur Entfernung.',
      'Auch Lichtwellenlängen λ dehnen sich exakt im Verhältnis des Skalenfaktors a(t) zur kosmologischen Rotverschiebung z.',
    ],
    symbols: [
      { sym: 'H₀', meaning: 'Heutige Expansionsrate' },
      { sym: 'z', meaning: 'Kosmologische Rotverschiebung (λ_empfangen − λ_gesendet)/λ_gesendet' },
    ],
  },
  friedmann: {
    keyEquation: '(ȧ/a)² = H₀² [ Ω_m a⁻³ + Ω_r a⁻⁴ + Ω_k a⁻² + Ω_Λ ]',
    principle: 'Dynamische Gleichung der kosmologischen Expansion aus Einsteins Feldgleichungen',
    steps: [
      'Der Skalenfaktor a vergleicht den damaligen räumlichen Abstand zweier mitbewegter Orte mit ihrem heutigen Abstand. Bei a = 0,5 war der räumliche Abstand halb so groß.',
      'Die Steigung ȧ misst die Änderung pro Zeit. Durch Division durch a erhält man die relative Wachstumsrate H. Die Friedmann-Gleichung verknüpft H² mit dem Inhalt und der Krümmung eines räumlich homogenen und isotropen Universums.',
      'Materie verdünnt wie a⁻³ (Volumen), Strahlung wegen Rotverschiebung wie a⁻⁴, während Dunkle Energie Ω_Λ konstant bleibt.',
      'Bei positivem ΩΛ und Ω_m sind Materie- und Λ-Term für a³ = Ω_m/ΩΛ gleich groß. Das ist ein Vergleich der Beiträge zu H². Für eine spätere Umkehr reicht die Angabe von Ω_m allein nicht aus. Die gezeichneten Kurven zeigen schematische Verläufe.',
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
      'Beim letzten Streuen prägen Dichte, Bewegung und Gravitation das beobachtete Temperaturmuster. Auf dem Weg zu uns kommen weitere Einflüsse hinzu.',
      'Auf der Kugel zerlegen wir das Muster in orthogonale Funktionen Yℓᵐ mit −ℓ ≤ m ≤ ℓ. Für ℓ > 0 ist 180°/ℓ eine grobe Winkelskala. Die Szene zeigt ein vereinfachtes Beispiel.',
    ],
    symbols: [
      { sym: 'l, m', meaning: 'Multipolgrad und azimutale Ordnung' },
      { sym: 'Y_l^m', meaning: 'Orthonormierte Kugelflächenfunktionen auf der Himmelskugel' },
    ],
  },
  pulsar: {
    keyEquation: '−dE/dt ∝ |m̈|² ∝ B²R⁶Ω⁴ sin²α',
    principle: 'Rotierender Magnetdipol und Sichtbarkeit von Pulsen',
    steps: [
      'Die zur Drehachse parallele Dipolkomponente bleibt konstant. Der senkrechte Anteil m sin α rotiert mit Ω. Zweimaliges Ableiten liefert den Betrag m Ω² sin α.',
      'Die abgestrahlte Leistung eines idealen Vakuumdipols ist proportional zum Quadrat dieses Betrags. Mit m ∝ BR³ folgt die angegebene Skalierung. Ein beobachteter Puls setzt zusätzlich voraus, dass der Strahlenkegel die Sichtlinie trifft.',
    ],
    symbols: [
      { sym: 'α', meaning: 'Neigungswinkel zwischen Magnet- und Rotationsachse' },
      { sym: 'Ω', meaning: 'Winkelgeschwindigkeit des Neutronensterns' },
    ],
  },
  supernova: {
    keyEquation: 'Rₛ(t) = ξ (E/ρ₀)^(1/5) t^(2/5)',
    principle: 'Selbstähnliche Stoßwellen-Expansion einer Sternexplosion ins interstellare Gas',
    steps: [
      'In der frühen freien Expansionsphase übertrifft die Ejektamasse das verdrängte Gas (R ∝ t).',
      'Wenn die aufgesammelte Masse überwiegt, die Dichte außen konstant ist und Strahlungsverluste klein bleiben, ist die Energie näherungsweise konstant.',
      'Aus [E/ρ₀] = L⁵/T² folgt [Et²/ρ₀] = L⁵. Die fünfte Wurzel ist eine Länge. Der dimensionslose Faktor ξ hängt von den Gaseigenschaften ab.',
    ],
    symbols: [
      { sym: 'E', meaning: 'Freigesetzte kinetische Explosionsenergie (~10⁴⁴ J)' },
      { sym: 'ρ₀', meaning: 'Dichte des umgebenden interstellaren Mediums' },
    ],
  },
  pulsation: {
    keyEquation: 'R(t) = R₀ + ΔR sin(ωt),   T = 2π/ω',
    principle: 'Vom periodischen Radius zur Schwingungsdauer',
    steps: [
      'Als Grundmodell betrachten wir eine radiale Schwingung. Der Radius liegt zwischen R₀ − ΔR und R₀ + ΔR.',
      'Aus der Ableitung R′ = ωΔR cos(ωt) folgt, dass der Rand an den beiden Umkehrpunkten momentan ruht. Bei maximaler Geschwindigkeit durchläuft er die Mittellage.',
      'Lokale Schwingungen auf der Oberfläche können zusätzlich eine Winkelabhängigkeit besitzen. Die einfache Sinusfunktion erklärt den Grundtakt, nicht den Antrieb des Sterns.',
    ],
    symbols: [
      { sym: 'R₀', meaning: 'Mittlerer Radius' },
      { sym: 'ΔR', meaning: 'Amplitude' },
      { sym: 'ω', meaning: 'Kreisfrequenz' },
    ],
  },
  planck: {
    keyEquation: 'B_λ(T) = (2hc² / λ⁵) · 1 / (e^(hc/(λ k_B T)) − 1),   λ_max·T = const.',
    principle: 'Quantisierte Hohlraummoden lösen die klassische Ultraviolett-Katastrophe',
    steps: [
      'Klassische Äquipartition wies jeder Stehwelle k_B·T Energie zu ⇒ unendliche Energiedichte bei kurzen Wellenlängen.',
      'Max Planck postulierte diskrete Energiepakete E = n·h·ν: Hochfrequente Moden (hν ≫ k_B T) werden exponentiell unterdrückt.',
      'Für das Maximum pro Wellenlängenintervall setze dB_λ/dλ = 0. Es folgt λ_max T ≈ 2898 μm·K. Das Integral der spektralen Strahldichte über λ ergibt σT⁴/π. Erst die Winkelintegration über die Halbkugel liefert die Ausstrahlung σT⁴.',
    ],
    symbols: [
      { sym: 'T', meaning: 'Absolute Oberflächentemperatur in Kelvin' },
      { sym: 'h, k_B', meaning: 'Plancksches Wirkungsquantum und Boltzmann-Konstante' },
    ],
  },
  hrd: {
    keyEquation: 'L = 4πR²σT_eff⁴',
    principle: 'Stefan-Boltzmann-Beziehung ordnet Sternentwicklung in Leuchtkraft-Temperatur-Ebene',
    steps: [
      'Die Strahlungsleistung pro Fläche beträgt σT_eff⁴. Multipliziere sie mit der Kugelfläche. Nach R aufgelöst folgt R = √(L/(4πσ))/T_eff². Im doppelt logarithmischen Diagramm sind Linien konstanten Radius gerade.',
      'Sterne mit Wasserstofffusion im Kern bilden die Hauptreihe. Ein kühler, trotzdem leuchtkräftiger Stern muss groß sein. Ein heißer, lichtschwacher Weißer Zwerg ist klein. Der weitere Entwicklungsweg hängt von der Sternmasse ab.',
    ],
    symbols: [
      { sym: 'L', meaning: 'Bolometrische Leuchtkraft in Sonnenleuchtkräften L_⊙' },
      { sym: 'T_eff', meaning: 'Effektive Photosphärentemperatur' },
    ],
  },
  gaussian: {
    keyEquation: 'I(x) = A · exp(−(x − μ)² / (2σ²))',
    principle: 'Eine einzelne Spektrallinie im Querschnitt',
    steps: [
      'Wähle eine einzelne Linie und betrachte einen festen Querschnitt zu einem Zeitpunkt. Miss den Abstand x − μ zur Mitte in Einheiten der dort wirksamen Breite σ.',
      'Das Quadrat des Abstands liefert links und rechts dieselbe Intensität. In der Mitte ist der Exponent null und der Wert A. Mehrere Linien addieren sich im Modell.',
    ],
    symbols: [
      { sym: 'μ', meaning: 'Position der Linienmitte' },
      { sym: 'A', meaning: 'Spitzenwert der einzelnen Linie' },
      { sym: 'σ', meaning: 'Wirksame Breite in diesem Querschnitt' },
    ],
  },
  montecarlo: {
    keyEquation: 's_free = −ln(ξ) / κρ,   P_scatter = 1 − e^(−τ)',
    principle: 'Stochastischer Strahlungstransport durch zufällige optische Weglängen',
    steps: [
      'Bei konstanter Streurate μ = κρ pro Länge beträgt die Wahrscheinlichkeit für eine freie Strecke über s hinaus exp(−μs). Setze diese Wahrscheinlichkeit gleich einer gleichverteilten Zufallszahl ξ. Logarithmieren ergibt s = −ln(ξ)/μ.',
      'Die optische Tiefe ist τ = μs. Bei reiner Streuung ist 1 − exp(−τ) die Wahrscheinlichkeit mindestens einer Streuung auf dem Weg. Im diffusen Grenzfall wächst die typische Schrittzahl bei isotroper Streuung wie τ². Die Dauer hängt zusätzlich von der mittleren freien Weglänge ab. Die Szene verwendet für die Wegskala ℓ = R/(1,2 + 1,9τ) und begrenzt die Zufallszahl nach unten auf 0,05. Das verkürzt sehr lange Wege gegenüber dem Idealmodell.',
    ],
    symbols: [
      { sym: 'τ', meaning: 'Optische Tiefe des Mediums entlang des Wegs' },
      { sym: 'ξ', meaning: 'Gleichverteilte Zufallszahl ∈ (0, 1]' },
    ],
  },
  analemma: {
    keyEquation: 'sin δ = sin ε sin λ,   Δt = scheinbare − mittlere Sonnenzeit',
    principle: 'Überlagerung von Achsneigung ε = 23,44° und Kepler-Exzentrizität e = 0,0167',
    steps: [
      'Projiziere die Richtung zur Sonne auf die Erdachse. Der Anteil sin ε sin λ ist gleich sin δ. Die Deklination ist der Winkel zum Himmelsäquator. Die Sonnenhöhe über dem Horizont hängt zusätzlich vom Standort und der Tageszeit ab.',
      'Die horizontale Ost-West-Verschiebung (Zeitgleichung) addiert zwei Effekte: ungleichmäßige Bahngeschwindigkeit (Periode 1 Jahr) und Ekliptik-Projektion auf den Äquator (Periode ½ Jahr).',
      'Bei erdähnlichen Parametern bilden die jährliche und die halbjährliche Komponente zusammen mit der Deklination eine unsymmetrische Acht. Bei anderen Einstellungen kann die Form abweichen.',
    ],
    symbols: [
      { sym: 'ε', meaning: 'Schiefe der Ekliptik (≈ 23,44°)' },
      { sym: 'δ', meaning: 'Sonnendeklination über dem Himmelsäquator' },
    ],
  },
  lightcurve: {
    keyEquation: 'S(t) = Σ Aₖ cos(2πkt/P) + η(t)',
    principle: 'Perioden und Teilschwingungen einer synthetischen Lichtkurve',
    steps: [
      'Der Grundton wiederholt sich nach P. Die k-te Schwingung durchläuft in derselben Zeit k Perioden. Deshalb wiederholt sich auch die Summe ohne Rauschterm nach P.',
      'Die Amplituden fallen in der Szene wie k^(−0,85). Weitere Anteile ändern die Form innerhalb der Periode. Der zusätzliche Störterm η kann die Wiederholung verdecken.',
      'Ein Planetentransit ist eine andere Anwendung einer Lichtkurve. Im vereinfachten Transitmodell entspricht der relative Lichtverlust dem verdeckten Flächenanteil. Die synthetische Kurve hier ist keine Anpassung an einen Transit.',
    ],
    symbols: [
      { sym: 'P', meaning: 'Grundperiode' },
      { sym: 'k', meaning: 'Nummer der Harmonischen' },
      { sym: 'Aₖ', meaning: 'Amplitude der k-ten Schwingung' },
      { sym: 'η', meaning: 'Simulierte Störung' },
    ],
  },
  parker: {
    keyEquation: 'r − r₀ = −(v_sw / Ω) · (φ − φ₀)',
    principle: 'Radial ausströmender Sonnenwind + Sonnenrotation formen Archimedische Spirale',
    steps: [
      'Plasma verlässt die Korona nahezu radial mit Geschwindigkeit v_sw, während sein magnetischer Fußpunkt fest auf der mit Ω rotierenden Sonne verankert bleibt.',
      'Seit dem Austritt sind Δt = (r − r₀)/v_sw vergangen. In dieser Zeit hat sich die Sonne um ΩΔt weitergedreht. Relativ zum momentanen Fußpunkt ergibt sich Δφ = −Ω(r − r₀)/v_sw.',
    ],
    symbols: [
      { sym: 'v_sw', meaning: 'Radiale Geschwindigkeit des Sonnenwinds' },
      { sym: 'Ω', meaning: 'Winkelgeschwindigkeit der Sonnenrotation' },
    ],
  },
  vectorfield: {
    keyEquation: 'B(r) = (μ₀ / 4π) · [ 3(m·r̂)r̂ − m ] / r³   &   dr/ds = B / |B|',
    principle: 'Feldlinienintegration eines magnetischen Dipol- und Multipolfeldes',
    steps: [
      'Aus dem Vektorpotenzial A = (μ₀/4π)·(m × r)/r³ folgt per Rotation B = ∇ × A das exakte Dipolfeld.',
      'Für das reine Dipolfeld ist B_r/B_θ = 2 cot θ. Die Tangentenrichtung liefert dr/r = 2 cot θ dθ. Integration ergibt ln r = 2 ln(sin θ) + const. und damit r = L sin²θ. L ist hier der Äquatorabstand.',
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
      'Bei kleinen Querbewegungen ξ entlang eines homogenen Felds gilt ρ ∂²ξ/∂t² = (B₀²/μ₀) ∂²ξ/∂s². Einsetzen einer Sinuswelle ergibt ω² = k∥² B₀²/(μ₀ρ). Für die positive Ausbreitungsrichtung folgt die angegebene Geschwindigkeit.',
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
      'Für zwei inkompressible, reibungsfreie Halbräume ohne Schwerkraft und Oberflächenspannung ergibt die Druckanpassung ρ₁(ω − ku₁)² + ρ₂(ω − ku₂)² = 0. Magnetische Kräfte sind hier ausgeklammert.',
      'Löse die quadratische Gleichung für k > 0. Der Realteil ist k mal der gewichtete Mittelwert ū = (ρ₁u₁ + ρ₂u₂)/(ρ₁ + ρ₂). Der positive Imaginärteil gibt die Wachstumsrate an. Das spätere Aufrollen liegt außerhalb der linearen Näherung.',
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
      'Die Bewegungsgleichung bilanziert Druckgradient, magnetische Kraft und Gravitation pro Volumen. Bei idealer Leitfähigkeit bleibt der magnetische Fluss durch eine mitbewegte Fläche erhalten.',
      'Rekonnexion verändert die Verbindung der Feldlinien. In dieser Zone versagt die ideale Flusserhaltung. Ein ausreichend schneller Auswurf kann eine Stoßwelle treiben, wenn er das lokale schnelle magnetosonische Tempo relativ zum Plasma überschreitet.',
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
