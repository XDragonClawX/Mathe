import { PatternDef } from '../schema';

export const ASTRO_PHYSICS_PATTERNS: PatternDef[] = [
  {
    id: 'threebody',
    shortLabel: 'Dreikörperproblem',
    title: 'Dreikörperproblem · Periodische & Chaotische Bahnen',
    subtitle: 'Gravitative Choreographien und Instabilität dreier Massen',
    natureNote:
      'Schon drei wechselseitig angezogene Himmelskörper können hochsensible, chaotische Bahnen durchlaufen – oder auf exakt abgestimmten periodischen Figuren wie der Achter-Choreographie stabil tanzen.',
    natureExamples: 'Alpha Centauri, Hierarchische Dreifachsterne, Lagrange-Konfigurationen',
    params: [
      { key: 'massRatio', label: 'Massenverhältnis', min: 0.5, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'perturb', label: 'Chaos-Störung', min: 0.0, max: 0.45, step: 0.01, defaultValue: 0.04, decimals: 2 },
      { key: 'gravity', label: 'Gravitation G', min: 0.6, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r̈ᵢ = −G Σ mⱼ(rᵢ−rⱼ)/|rᵢ−rⱼ|³ · Störung ${v.perturb.toFixed(2)}`,
    cameraPosition: [5.8, 5.2, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'lagrange',
    shortLabel: 'Lagrange-Punkte',
    title: 'Lagrange-Punkte & Effektives Gravitationspotential',
    subtitle: 'Fünf Gleichgewichtspunkte L₁–L₅ im rotierenden Zweikörpersystem',
    natureNote:
      'Im mitrotierenden Bezugssystem zweier Himmelskörper überlagern sich Anziehungskraft und Zentrifugalpotential zu einer Sattellandschaft mit fünf stationären Lagrange-Punkten.',
    natureExamples: 'James-Webb-Teleskop (L₂), Jupiter-Trojaner (L₄/L₅), SOHO (L₁)',
    params: [
      { key: 'mu', label: 'Massenanteil μ', min: 0.05, max: 0.35, step: 0.01, defaultValue: 0.16, decimals: 2 },
      { key: 'depth', label: 'Potentialtiefe', min: 0.5, max: 1.8, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'omega', label: 'Rotation', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Φ_eff(r) = −(1−μ)/r₁ − μ/r₂ − ½ω²r² · μ = ${v.mu.toFixed(2)}`,
    cameraPosition: [6.2, 5.0, 7.0],
    cameraTarget: [0, -0.2, 0],
  },
  {
    id: 'resonance',
    shortLabel: 'Bahnresonanzen',
    title: 'Bahnresonanzen · Synchronisierte Planetenbahnen',
    subtitle: 'Geometrische Symmetrien ganzzahliger Umlaufverhältnisse',
    natureNote:
      'Stehen Umlaufzeiten in einfachen ganzzahligen Verhältnissen wie 2:1 oder 3:2, treffen sich die Planeten regelmäßig an denselben Bahnpunkten und zeichnen symmetrische Rosetten im Raum.',
    natureExamples: 'Jupitermonde Io–Europa–Ganymed (4:2:1), TRAPPIST-1, Neptun–Pluto (3:2)',
    params: [
      { key: 'ratioA', label: 'Innen-Takt p', min: 1, max: 5, step: 1, defaultValue: 2, decimals: 0 },
      { key: 'ratioB', label: 'Außen-Takt q', min: 2, max: 7, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'planets', label: 'Körper', min: 2, max: 4, step: 1, defaultValue: 3, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `T₁ : T₂ = ${Math.round(v.ratioA)} : ${Math.max(Math.round(v.ratioA) + 1, Math.round(v.ratioB))} · ${Math.round(v.planets)} Planeten`,
    cameraPosition: [5.4, 5.8, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'precession',
    shortLabel: 'Periheldrehung',
    title: 'Periheldrehung · Relativistische Rosettenbahn',
    subtitle: 'Langsame Apsidendrehung in gekrümmter Raumzeit',
    natureNote:
      'Durch die Abweichung vom reinen 1/r²-Kraftgesetz in der Allgemeinen Relativitätstheorie schließt sich eine Planetenellipse nicht – das Perihel wandert pro Umlauf um Δφ vorwärts.',
    natureExamples: 'Merkur-Periheldrehung (43″/Jh.), Doppelpulsar PSR B1913+16, S2 um Sgr A*',
    params: [
      { key: 'eccentricity', label: 'Exzentrizität e', min: 0.2, max: 0.78, step: 0.02, defaultValue: 0.56, decimals: 2 },
        { key: 'shift', label: 'Drehfaktor s', min: 0.04, max: 0.45, step: 0.01, defaultValue: 0.18, decimals: 2 },
      { key: 'orbits', label: 'Umläufe', min: 4, max: 14, step: 1, defaultValue: 9, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r(θ) = p / (1 + ${v.eccentricity.toFixed(2)}·cos((1−${v.shift.toFixed(2)})θ))`,
    cameraPosition: [5.6, 5.4, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'hohmann',
    shortLabel: 'Hohmann & Swing-by',
    title: 'Hohmann-Transfer & Gravitations-Swing-by',
    subtitle: 'Energieoptimierte Übergangsbahn zwischen zwei Umlaufbahnen',
    natureNote:
      'Eine halbe Transferellipse berührt Ausgangs- und Zielbahn tangential mit minimalem Treibstoffbedarf; nahe einem massereichen Planeten lenkt zusätzlich ein Swing-by-Manöver die Sonde um.',
    natureExamples: 'Mars-Transferbahnen, Voyager Grand Tour, Cassini-Huygens',
    params: [
      { key: 'rInner', label: 'Innenbahn r₁', min: 0.9, max: 1.9, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'rOuter', label: 'Außenbahn r₂', min: 2.3, max: 3.8, step: 0.05, defaultValue: 3.25, decimals: 2 },
      { key: 'slingshot', label: 'Swing-by-Boost', min: 0, max: 1.0, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `a_T = (${v.rInner.toFixed(2)} + ${v.rOuter.toFixed(2)}) / 2 = ${((v.rInner + v.rOuter) / 2).toFixed(2)} AE`,
    cameraPosition: [5.6, 5.6, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'roche',
    shortLabel: 'Roche-Grenze',
    title: 'Gezeitenkräfte & Roche-Grenze',
    subtitle: 'Elongation und Zerfall eines Mondes im Gezeitenfeld',
    natureNote:
      'Unterschreitet ein locker gebundener Mond die Roche-Grenze seines Planeten, übersteigen die Gezeitenkräfte seine eigene Schwerkraft – er wird gedehnt und zu einem Ringsystem zerrissen.',
    natureExamples: 'Entstehung der Saturnringe, Komet Shoemaker-Levy 9, Phobos',
    params: [
      { key: 'distance', label: 'Abstand r / R_R', min: 0.65, max: 1.85, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'tidal', label: 'Gezeitenstärke', min: 0.3, max: 1.6, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `d_R ≈ 2,44·R·(ρ_M/ρ_m)^(1/3) · r = ${v.distance.toFixed(2)}·d_R`,
    cameraPosition: [5.8, 4.6, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'kerr',
    shortLabel: 'Kerr & Frame-Dragging',
    title: 'Kerr-Metrik & Lense-Thirring-Frame-Dragging',
    subtitle: 'Mitführung der Raumzeit durch ein rotierendes Schwarzes Loch',
    natureNote:
      'Ein rotierendes Schwarzes Loch reißt die Raumzeit innerhalb seiner abgeplatteten Ergosphäre mit sich. Selbst Licht und Teilchen werden unaufhaltsam in Drehrichtung mitgeschleppt.',
    natureExamples: 'Supermassereiches Schwarzes Loch M87*, Cygnus X-1, Quasare',
    params: [
      { key: 'spin', label: 'Kerr-Spin a*', min: 0.1, max: 0.99, step: 0.02, defaultValue: 0.88, decimals: 2 },
      { key: 'ergo', label: 'Ergosphäre', min: 0.5, max: 1.4, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'streams', label: 'Geodäten', min: 6, max: 16, step: 2, defaultValue: 10, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r_E(θ) = M + √(M² − a²cos²θ) · a* = ${v.spin.toFixed(2)}`,
    cameraPosition: [5.8, 4.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'gravwaves',
    shortLabel: 'Gravitationswellen',
    title: 'Gravitationswellen · Quadrupol-Raumzeitwelle',
    subtitle: 'Spiralende Ausbreitung von Raumzeitverzerrungen zweier Massen',
    natureNote:
      'Umkreisen sich zwei kompakte Objekte, strahlen sie periodische Krümmungswellen ab, die den Raum senkrecht zur Ausbreitungsrichtung wechselweise strecken und stauchen.',
    natureExamples: 'GW150914 (LIGO/Virgo), Doppelpulsare, LISA-Weltrauminterferometer',
    params: [
      { key: 'amplitude', label: 'Dehnung h', min: 0.15, max: 1.1, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'freq', label: 'Frequenz', min: 0.8, max: 3.5, step: 0.1, defaultValue: 2.0, decimals: 1 },
      { key: 'damping', label: '1/r-Abfall', min: 0.1, max: 0.6, step: 0.02, defaultValue: 0.25, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `h₊(r,t) ∝ (h₀/r)·cos(2φ − ωt) · h₀ = ${v.amplitude.toFixed(2)}`,
    cameraPosition: [6.4, 5.0, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'bhmerger',
    shortLabel: 'SL-Verschmelzung',
    title: 'Schwarze-Loch-Verschmelzung · Inspiral & Ringdown',
    subtitle: 'Annäherung, Verschmelzung und Ausschwingen zweier Horizonte',
    natureNote:
      'Durch Energieverlust via Gravitationswellen schrumpft der Abstand beider Schwarzen Löcher immer schneller (Inspiral), bis ein gemeinsamer Horizont entsteht und als Ringdown nachschwingt.',
    natureExamples: 'GW150914 (36 + 29 M☉), GW190521, Numerische Relativität',
    params: [
      { key: 'chirp', label: 'Chirp-Rate', min: 0.4, max: 1.8, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'massRatio', label: 'Massen q', min: 0.35, max: 1.0, step: 0.05, defaultValue: 0.85, decimals: 2 },
      { key: 'ringdown', label: 'Ringdown-Welle', min: 0.2, max: 1.4, step: 0.05, defaultValue: 0.8, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `f(t) ∝ (t_c − t)^(−3/8) · q = ${v.massRatio.toFixed(2)}`,
    cameraPosition: [6.0, 4.8, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'timedilation',
    shortLabel: 'Zeitdilatation',
    title: 'Gravitative Zeitdilatation & Rotverschiebung',
    subtitle: 'Verlangsamter Uhren-Takt und Spaghettifizierung im Schwerefeld',
    natureNote:
      'Je tiefer eine Uhr im Gravitationstrichter sitzt, desto langsamer vergeht ihre Eigenzeit dτ gegenüber fernen Beobachtern. Zugleich verschiebt sich ausgesandtes Licht ins Rote und Gezeiten strecken Objekte radial.',
    natureExamples: 'GPS-Satellitenkorrektur, Pound-Rebka-Experiment, Ereignishorizont',
    params: [
      { key: 'mass', label: 'Kompaktheit rₛ', min: 0.35, max: 1.35, step: 0.05, defaultValue: 0.85, decimals: 2 },
      { key: 'depth', label: 'Trichtertiefe', min: 0.5, max: 1.6, step: 0.05, defaultValue: 1.05, decimals: 2 },
      { key: 'speed', label: 'Uhren-Takt', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `dτ = dt·√(1 − rₛ/r) · rₛ = ${v.mass.toFixed(2)}`,
    cameraPosition: [6.0, 4.6, 6.8],
    cameraTarget: [0, -0.25, 0],
  },
  {
    id: 'galaxymerge',
    shortLabel: 'Galaxienkollision',
    title: 'Galaxienkollision & Gezeitenarme',
    subtitle: 'Gravitative Verschmelzung zweier Scheibengalaxien',
    natureNote:
      'Wenn zwei Galaxien kollidieren, stoßen einzelne Sterne fast nie zusammen – doch Gezeitenkräfte reißen gewaltige Sternströme und Antennenarme heraus, bevor die Kerne verschmelzen.',
    natureExamples: 'Antennen-Galaxien (NGC 4038/4039), Milchstraße–Andromeda (Milkomeda)',
    params: [
      { key: 'separation', label: 'Annäherung', min: 0, max: 1.0, step: 0.02, defaultValue: 0.52, decimals: 2 },
      { key: 'tidalTail', label: 'Gezeitenarme', min: 0.2, max: 1.5, step: 0.05, defaultValue: 0.9, decimals: 2 },
      { key: 'stars', label: 'Sternpartikel', min: 800, max: 2400, step: 100, defaultValue: 1600, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `${Math.round(v.stars)} Sterne · Phase ${Math.round(v.separation * 100)} % · Gezeit ${v.tidalTail.toFixed(2)}`,
    cameraPosition: [6.2, 4.6, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'darkmatter',
    shortLabel: 'Dunkle Materie (NFW)',
    title: 'Dunkle-Materie-Halo & Galaktische Rotationskurve',
    subtitle: 'NFW-Dichteprofil und flache Umlaufgeschwindigkeiten außen',
    natureNote:
      'Ohne dunkle Materie müsste die Bahngeschwindigkeit außen mit 1/√r abfallen. Ein ausgedehnter NFW-Halo hält die Rotationskurve auch weit außerhalb der sichtbaren Scheibe nahezu flach.',
    natureExamples: 'Vera-Rubin-Rotationskurven, NFW-Halos, Zwerggalaxien',
    params: [
      { key: 'haloMass', label: 'Halo-Anteil', min: 0.1, max: 1.8, step: 0.05, defaultValue: 1.1, decimals: 2 },
      { key: 'scaleR', label: 'Skalenradius rₛ', min: 0.5, max: 2.2, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ρ(r) = ρ₀ / ((r/rₛ)(1 + r/rₛ)²) · Halo ${v.haloMass.toFixed(2)}`,
    cameraPosition: [6.0, 4.2, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'plummer',
    shortLabel: 'Plummer-Sternhaufen',
    title: 'Plummer- & Sérsic-Dichteprofil · Kugelsternhaufen',
    subtitle: 'Selbstgravitierendes Sternsystem im Virialgleichgewicht',
    natureNote:
      'Kugelsternhaufen mit Hunderttausenden alten Sternen folgen dem weichen Plummer-Potential mit dichtem Kern und sanft abfallendem Halo.',
    natureExamples: 'Omega Centauri, Messier 13 (Herkuleshaufen), Kernbereiche elliptischer Galaxien',
    params: [
      { key: 'coreRadius', label: 'Kernradius a', min: 0.45, max: 1.65, step: 0.05, defaultValue: 0.9, decimals: 2 },
      { key: 'stars', label: 'Sterne', min: 500, max: 2200, step: 100, defaultValue: 1300, decimals: 0 },
      { key: 'sersic', label: 'Sérsic-Index n', min: 0.5, max: 4.0, step: 0.1, defaultValue: 1.8, decimals: 1 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.75, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ρ(r) ∝ (1 + r²/${v.coreRadius.toFixed(2)}²)^(−5/2) · ${Math.round(v.stars)} Sterne`,
    cameraPosition: [5.6, 3.8, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'friedmann',
    shortLabel: 'ΛCDM / Big Crunch / Rip',
    title: 'Friedmann-Gleichungen · ΛCDM, Big Crunch & Big Rip',
    subtitle: 'Drei kosmologische Schicksale im Vergleich der Skalenfaktoren',
    natureNote:
      'Materiedichte Ωₘ und dunkle Energie Ω_Λ bestimmen das Schicksal der Raumzeit: geschlossener Kollaps (Big Crunch), beschleunigtes ΛCDM-Universum oder extremes Zerreißen (Big Rip).',
    natureExamples: 'Planck-ΛCDM-Kosmologie, Dunkle Energie (w < −1), Kritische Dichte',
    params: [
      { key: 'omegaL', label: 'Dunkle Energie Ω_Λ', min: -0.4, max: 1.6, step: 0.05, defaultValue: 0.7, decimals: 2 },
      { key: 'omegaM', label: 'Materie Ωₘ', min: 0.1, max: 1.8, step: 0.05, defaultValue: 0.3, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.7, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `(ȧ/a)² = H₀²(Ωₘa⁻³ + Ω_Λ) · Ωₘ = ${v.omegaM.toFixed(2)} · Ω_Λ = ${v.omegaL.toFixed(2)}`,
    cameraPosition: [6.8, 4.2, 7.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'spacetime',
    shortLabel: 'Lichtkegel-Diagramm',
    title: 'Raumzeitdiagramm · Lichtkegel & Ereignishorizont',
    subtitle: 'Kausale Struktur aus Zukunfts- und Vergangenheits-Lichtkegel',
    natureNote:
      'Da nichts schneller als Licht c reist, liegen alle kausal erreichbaren Ereignisse im Inneren des Doppel-Lichtkegels; jenseits davon trennen kosmologische Horizonte Signale für immer.',
    natureExamples: 'Minkowski-Raumzeit, Teilchen- & Ereignishorizont, Penrose-Diagramme',
    params: [
      { key: 'tilt', label: 'Horizont-Neigung', min: 0.5, max: 1.5, step: 0.05, defaultValue: 1.0, decimals: 2 },
      { key: 'velocity', label: 'Weltlinie β = v/c', min: 0.0, max: 0.85, step: 0.02, defaultValue: 0.42, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.75, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ds² = c²dt² − dx² − dy²   β = v/c = ${v.velocity.toFixed(2)}`,
    cameraPosition: [5.8, 3.8, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'pulsar',
    shortLabel: 'Pulsar',
    title: 'Pulsarmodell · Rotierender Neutronenstern',
    subtitle: 'Geneigter magnetischer Dipol und periodische Strahlungskegel',
    natureNote:
      'Schnell rotierende Neutronensterne bündeln Synchrotronstrahlung entlang ihrer magnetischen Pole. Da Magnet- und Drehachse gegeneinander geneigt sind, überstreichen die Strahlen die Erde wie ein Leuchtturm.',
    natureExamples: 'Krabbennebel-Pulsar (PSR B0531+21), Millisekundenpulsare, Vela-Pulsar',
    params: [
      { key: 'tilt', label: 'Achsenneigung α', min: 5, max: 75, step: 1, defaultValue: 34, unit: '°', decimals: 0 },
      { key: 'beamWidth', label: 'Kegelöffnung', min: 0.18, max: 0.65, step: 0.02, defaultValue: 0.34, decimals: 2 },
      { key: 'spin', label: 'Drehzahl ω', min: 0.3, max: 3.0, step: 0.05, defaultValue: 1.35, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `α = ${Math.round(v.tilt)}° · ω = ${v.spin.toFixed(2)}× · B ≈ 10⁸ T`,
    cameraPosition: [5.8, 3.8, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'supernova',
    shortLabel: 'Supernova (Sedov)',
    title: 'Sedov-Taylor-Modell · Supernova-Stoßwelle',
    subtitle: 'Selbstähnliche Expansion der Explosionsfront R(t) ∝ t^(2/5)',
    natureNote:
      'Nach dem Kollaps eines massereichen Sterns treibt gewaltige Energie eine kugelförmige Stoßwelle ins interstellare Gas, deren Radius gemäß der Sedov-Taylor-Lösung mit t^(2/5) anwächst.',
    natureExamples: 'Cassiopeia A, Krebsnebel (M1), Tycho-Supernova (SN 1572)',
    params: [
      { key: 'energy', label: 'Energie E₀', min: 0.5, max: 2.0, step: 0.05, defaultValue: 1.15, decimals: 2 },
      { key: 'filaments', label: 'Ejekta-Filamente', min: 200, max: 1000, step: 50, defaultValue: 550, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `R(t) ∝ (E₀/ρ₀)^(1/5)·t^(2/5) · E₀ = ${v.energy.toFixed(2)}`,
    cameraPosition: [5.8, 4.0, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'planck',
    shortLabel: 'Planck-Strahlung',
    title: 'Plancksches Strahlungsgesetz & Wiensche Verschiebung',
    subtitle: 'Schwarzkörperspektren B(λ, T) und T⁴-Stefan-Boltzmann-Anstieg',
    natureNote:
      'Heißere Sterne strahlen nicht nur nach Stefan-Boltzmann mit T⁴ gewaltig mehr Energie ab, sondern verschieben ihr Helligkeitsmaximum nach Wien auch zu kürzeren blauen Wellenlängen.',
    natureExamples: 'Sternfarben (O- bis M-Sterne), 2,725-K-Hintergrundstrahlung',
    params: [
      { key: 'tempMax', label: 'Max. Temp. T', min: 3500, max: 12000, step: 250, defaultValue: 7500, unit: ' K', decimals: 0 },
      { key: 'contrast', label: 'Leuchtkraft-Skala', min: 0.4, max: 1.5, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.5, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `λ_max·T = 2898 µm·K · T_max = ${Math.round(v.tempMax)} K`,
    cameraPosition: [6.4, 4.5, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'hrd',
    shortLabel: 'HR-Diagramm (3D)',
    title: 'Hertzsprung-Russell-Diagramm & Entwicklungspfade',
    subtitle: 'Hauptreihe, Rote Riesen, Überriesen und Weiße Zwerge im 3D-Raum',
    natureNote:
      'Trägt man Oberflächentemperatur, Leuchtkraft und Sternradius gegeneinander auf, ordnen sich über 90 % aller Sterne entlang der schmalen Hauptreihe, während alternde Sterne zu Riesen und Weißen Zwergen abbiegen.',
    natureExamples: 'Gaia-DR3-Sternpopulation, Sonne (G2V), Betelgeuse, Sirius B',
    params: [
      { key: 'stars', label: 'Sterne', min: 400, max: 1800, step: 100, defaultValue: 1100, decimals: 0 },
      { key: 'ageSpread', label: 'Riesenast-Anteil', min: 0.1, max: 1.0, step: 0.05, defaultValue: 0.5, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.55, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `L = 4πR²σT⁴ · R ∝ √L/T² · ${Math.round(v.stars)} Sterne`,
    cameraPosition: [6.4, 4.2, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'saturnrings',
    shortLabel: 'Saturnringe & Lücken',
    title: 'Saturnring-Modell & Kirkwood-Resonanzlücken',
    subtitle: 'Tausende Ringpartikel mit gravitativen Resonanzlücken',
    natureNote:
      'Wo die Umlaufzeit von Ring- oder Asteroidenteilchen in exakter Resonanz zu einem Mond oder Jupiter steht, werden Partikel langfristig herausgestreut – es entstehen scharfe Teilungen wie die Cassini- und Kirkwood-Lücken.',
    natureExamples: 'Saturnringe & Cassini-Teilung, Schäfermonde, Hauptgürtel-Kirkwood-Lücken',
    params: [
      { key: 'particles', label: 'Ringpartikel', min: 600, max: 2400, step: 100, defaultValue: 1600, decimals: 0 },
      { key: 'gapWidth', label: 'Resonanzlücke', min: 0.08, max: 0.55, step: 0.02, defaultValue: 0.28, decimals: 2 },
      { key: 'tilt', label: 'Neigung', min: 5, max: 35, step: 1, defaultValue: 22, unit: '°', decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ω(r) = √(GM/r³) · Lückenbreite ${v.gapWidth.toFixed(2)}`,
    cameraPosition: [5.6, 4.4, 6.4],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'retrograde',
    shortLabel: 'Retrograde Schleife',
    title: 'Retrograde Planetenbewegung & Epizykel',
    subtitle: 'Scheinbare Rückwärts-Schleifenbahn durch Überholen auf Innenbahn',
    natureNote:
      'Wenn die schnellere Erde einen äußeren Planeten wie Mars überholt, wandert die Sichtlinie am fernen Sternhimmel kurzzeitig rückwärts und zeichnet eine charakteristische Schleife.',
    natureExamples: 'Mars-Oppositionsschleifen, Ptolemäisches Epizykelmodell, Kopernikanische Wende',
    params: [
      { key: 'outerR', label: 'Außenradius', min: 2.0, max: 3.4, step: 0.1, defaultValue: 2.6, decimals: 1 },
      { key: 'ratio', label: 'Umlaufverhältnis', min: 1.4, max: 3.2, step: 0.1, defaultValue: 1.9, decimals: 1 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `r_rel(t) = r₂(t) − r₁(t) · ω₁/ω₂ = ${v.ratio.toFixed(1)}`,
    cameraPosition: [6.0, 5.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'eclipse',
    shortLabel: 'Finsternis & Mondphasen',
    title: 'Sonnen- & Mondfinsternis · Kern- und Halbschatten',
    subtitle: 'Geometrie von Umbra, Penumbra und beleuchteten Mondphasen',
    natureNote:
      'Nur wenn der um ~5° geneigte Mondlauf genau bei Neu- oder Vollmond die Ekliptikebene kreuzt (Knotenlinie), trifft der schmale Kernschattenkegel (Umbra) die Erde oder den Mond.',
    natureExamples: 'Totale Sonnenfinsternis, Blutmond, Saroszyklus',
    params: [
      { key: 'tilt', label: 'Bahnneigung', min: 0, max: 18, step: 1, defaultValue: 5, unit: '°', decimals: 0 },
      { key: 'moonDist', label: 'Mondabstand', min: 1.2, max: 2.4, step: 0.05, defaultValue: 1.75, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Neigung ${Math.round(v.tilt)}° · d_Mond = ${v.moonDist.toFixed(2)} · Umbra + Penumbra`,
    cameraPosition: [5.8, 4.4, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'analemma',
    shortLabel: 'Analemma & Präzession',
    title: 'Analemma, Achsenpräzession & Milanković-Zyklen',
    subtitle: 'Achtförmige Sonnenbahn durch Achsneigung und Exzentrizität',
    natureNote:
      'Fotografiert man die Sonne ein Jahr lang immer zur selben Uhrzeit, beschreibt sie eine asymmetrische Acht: Die vertikale Ausdehnung stammt von der Achsneigung, die Breite von der Ellipsenbahn.',
    natureExamples: 'Solares Analemma, 25.800-Jahre-Präzession der Erdachse, Eiszeit-Zyklen',
    params: [
      { key: 'axialTilt', label: 'Achsneigung ε', min: 10, max: 40, step: 1, defaultValue: 23, unit: '°', decimals: 0 },
      { key: 'eccentricity', label: 'Exzentrizität e', min: 0.0, max: 0.45, step: 0.02, defaultValue: 0.16, decimals: 2 },
      { key: 'precess', label: 'Präzession', min: 0.0, max: 1.5, step: 0.05, defaultValue: 0.65, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.85, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `ε = ${Math.round(v.axialTilt)}° · e = ${v.eccentricity.toFixed(2)} · Zeitgleichung`,
    cameraPosition: [5.8, 4.0, 6.6],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'alfven',
    shortLabel: 'Alfvén-Wellen',
    title: 'Magnetohydrodynamik · Alfvén-Wellen & Magnetosphäre',
    subtitle: 'Transversale Plasmaschwingungen entlang gespannter Magnetfeldlinien',
    natureNote:
      'Magnetfeldlinien im Plasma verhalten sich wie gespannte Saiten: Störungen durch den Sonnenwind lassen transversale Alfvén-Wellen mit Geschwindigkeit v_A = B/√(μ₀ρ) an der Magnetosphäre entlanglaufen.',
    natureExamples: 'Sonnenkorona-Heizung, Erdmagnetosphäre, Polarlichter',
    params: [
      { key: 'amplitude', label: 'Wellenamplitude', min: 0.1, max: 0.75, step: 0.02, defaultValue: 0.38, decimals: 2 },
      { key: 'tension', label: 'Feldspannung B', min: 0.5, max: 2.5, step: 0.05, defaultValue: 1.3, decimals: 2 },
      { key: 'fluxTubes', label: 'Flussröhren', min: 4, max: 14, step: 2, defaultValue: 8, decimals: 0 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 1.0, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `v_A = B / √(μ₀ρ) · B = ${v.tension.toFixed(2)} · ${Math.round(v.fluxTubes)} Röhren`,
    cameraPosition: [6.2, 4.2, 7.0],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'kelvinhelmholtz',
    shortLabel: 'Kelvin-Helmholtz',
    title: 'Kelvin-Helmholtz- & Rayleigh-Taylor-Instabilität',
    subtitle: 'Wellenförmige Scherwirbel an kosmischen Plasmagrenzen',
    natureNote:
      'Strömen zwei kosmische Plasmaschichten mit unterschiedlicher Geschwindigkeit aneinander vorbei, rollt sich die Grenzfläche durch Scherspannung in charakteristische Kelvin-Helmholtz-Wirbelwellen auf.',
    natureExamples: 'Jupiters Wolkenbänder, Kometenschweife, Magnetopausen-Grenzschicht',
    params: [
      { key: 'shear', label: 'Scherung Δv', min: 0.4, max: 2.2, step: 0.05, defaultValue: 1.25, decimals: 2 },
      { key: 'waves', label: 'Wirbelzahl', min: 2, max: 6, step: 1, defaultValue: 4, decimals: 0 },
      { key: 'curl', label: 'Aufrollung', min: 0.15, max: 0.9, step: 0.05, defaultValue: 0.55, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.9, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `Δv = ${v.shear.toFixed(2)} · ${Math.round(v.waves)} Scherwirbel · MHD-Grenzschicht`,
    cameraPosition: [6.2, 4.2, 7.2],
    cameraTarget: [0, 0.0, 0],
  },
  {
    id: 'cme',
    shortLabel: 'Koronaler Auswurf',
    title: 'Koronaler Massenauswurf & Magnetische Rekonnexion',
    subtitle: 'Aufbrechen verdrillter Feldlinien und expandierende Plasmawolke',
    natureNote:
      'Verdrillte magnetische Flussseile in der Sonnenkorona schnellen durch magnetische Rekonnexion plötzlich auf, verändern ihre Topologie und schleudern Milliarden Tonnen Plasma ins All.',
    natureExamples: 'Sonnenstürme (CMEs), Solardynamo & Sonnenfleckenzyklus, Polarlichter',
    params: [
      { key: 'twist', label: 'Verdrillung', min: 0.4, max: 2.5, step: 0.05, defaultValue: 1.35, decimals: 2 },
      { key: 'eruption', label: 'Ausbruch', min: 0.2, max: 1.6, step: 0.05, defaultValue: 0.95, decimals: 2 },
      { key: 'speed', label: 'Tempo', min: 0, max: 2.5, step: 0.05, defaultValue: 0.95, unit: '×', decimals: 2 },
    ],
    formatFormula: (v) =>
      `∇×B = μ₀J · Drill ${v.twist.toFixed(2)} · Eruption ${Math.round(v.eruption * 100)} %`,
    cameraPosition: [6.0, 4.2, 6.8],
    cameraTarget: [0, 0.0, 0],
  },
];
