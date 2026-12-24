import type { PatternId } from './schema';

// Index within the model's own callouts. Keys name the parameter under discussion.
// The remaining models have dedicated geometry in lessonMarkers and formulaLinks.
export interface VisualLesson {
  symbols: readonly string[];
  steps: readonly { anchor: number; label: string; key: string }[];
}
export const visualLessons: Partial<Record<PatternId, VisualLesson>> = {
  nautilus: {
    symbols: ['b', 'N', 'h'],
    steps: [
      { anchor: 0, label: 'Radius', key: 'turns' },
      { anchor: 1, label: 'Kammerfolge', key: 'turns' },
      { anchor: 0, label: 'Wachstumsrate', key: 'growth' },
    ],
  },
  rose: {
    symbols: ['n', 'L', 's'],
    steps: [
      { anchor: 0, label: 'Blattspitzen', key: 'petals' },
      { anchor: 0, label: 'Winkelabstand', key: 'petals' },
      { anchor: 1, label: 'Versetzte Lagen', key: 'layers' },
    ],
  },
  barnsley: {
    symbols: ['N', 'Wölbung'],
    steps: [
      { anchor: 0, label: 'Einzelpunkte', key: 'density' },
      { anchor: 0, label: 'Teilblätter', key: 'density' },
      { anchor: 0, label: 'Punktdichte', key: 'density' },
    ],
  },
  helix: {
    symbols: ['h', 'N', 'δ'],
    steps: [
      { anchor: 2, label: 'Versetzte Stränge', key: 'rungs' },
      { anchor: 1, label: 'Sprossen', key: 'rungs' },
      { anchor: 0, label: 'Ganghöhe', key: 'turns' },
    ],
  },
  ulam: {
    symbols: ['N', 'P(k)'],
    steps: [
      { anchor: 0, label: 'Zahlenfeld', key: 'size' },
      { anchor: 1, label: 'Diagonale', key: 'size' },
      { anchor: 1, label: 'Muster prüfen', key: 'size' },
    ],
  },
  sieve: {
    symbols: ['√N', 'p'],
    steps: [
      { anchor: 1, label: 'Vielfache von 2', key: 'limit' },
      { anchor: 1, label: 'Ab 3²', key: 'primeStep' },
      { anchor: 0, label: 'Siebschranke', key: 'primeStep' },
      { anchor: 1, label: 'Spiralordnung', key: 'limit' },
    ],
  },
  blockSeries: {
    symbols: ['S', 's', 'ζ(s)'],
    steps: [
      { anchor: 1, label: 'Erster Block', key: 'terms' },
      { anchor: 0, label: 'Oberkante des Turms', key: 'terms' },
      { anchor: 2, label: 'Decke bei π²/6', key: 'terms' },
      { anchor: 0, label: 'Schon fast 6 hoch', key: 's' },
      { anchor: 0, label: 'Steigt immer weiter', key: 'spread' },
      { anchor: 0, label: 'Wird flach', key: 's' },
    ],
  },
  zeta: {
    symbols: ['ζ(s)', 'σ', 't'],
    steps: [
      { anchor: 2, label: 'Punkt zu diesem t', key: 'height' },
      { anchor: 1, label: 'Erste Nullstelle', key: 'probe' },
      { anchor: 1, label: 'Erster Treffer', key: 'height' },
      { anchor: 1, label: 'Gemeinsame Mitte', key: 'flat' },
      { anchor: 1, label: 'Lücke in der Mitte', key: 'sigma' },
      { anchor: 0, label: 'Wie geht es weiter?', key: 'height' },
    ],
  },
  conformal: {
    symbols: ['f(z)', '∠', '|f′|'],
    steps: [
      { anchor: 0, label: 'Kreuzung im Gitter', key: 'morph' },
      { anchor: 0, label: 'Dieselbe Kreuzung', key: 'morph' },
      { anchor: 1, label: 'Ecke bleibt 60°', key: 'morph' },
      { anchor: 2, label: 'Kreis nahe der Null', key: 'circX' },
      { anchor: 1, label: 'Ecke im Nullpunkt', key: 'func' },
      { anchor: 2, label: 'Kreis unter eᶻ', key: 'func' },
    ],
  },
  primeCount: {
    symbols: ['π(x)', 'd(n)'],
    steps: [
      { anchor: 1, label: 'Teiler zählen', key: 'probe' },
      { anchor: 1, label: 'Nur zwei Teiler', key: 'probe' },
      { anchor: 0, label: 'Zählsprünge', key: 'limit' },
      { anchor: 0, label: 'Feinere Stufen', key: 'far' },
      { anchor: 0, label: 'Glatte Linie', key: 'far' },
      { anchor: 0, label: 'Fehler', key: 'error' },
      { anchor: 0, label: 'Fehler und Grenze', key: 'error' },
    ],
  },
  fibSphere: {
    symbols: ['Δθ', 'yᵢ'],
    steps: [
      { anchor: 0, label: 'Drehschritt', key: 'angle' },
      { anchor: 1, label: 'Polnähe', key: 'morph' },
      { anchor: 0, label: 'Winkelvergleich', key: 'angle' },
    ],
  },
  growth: {
    symbols: ['k', 'L', 'a'],
    steps: [
      { anchor: 2, label: 'Startwert', key: 'rate' },
      { anchor: 0, label: 'Anstieg', key: 'rate' },
      { anchor: 1, label: 'Grenzwert', key: 'limit' },
    ],
  },
  rossler: {
    symbols: ['c', 'a, b'],
    steps: [
      { anchor: 1, label: 'Grundbewegung', key: 'c' },
      { anchor: 0, label: 'Rückfaltung', key: 'c' },
      { anchor: 0, label: 'Schwelle', key: 'c' },
    ],
  },
  aizawa: {
    symbols: ['a', 'b, e'],
    steps: [
      { anchor: 0, label: 'Wirbelachse', key: 'b' },
      { anchor: 1, label: 'Äußerer Bogen', key: 'b' },
      { anchor: 1, label: 'Radialer Wechsel', key: 'b' },
    ],
  },
  pendulum: {
    symbols: ['g', 'ℓ₂'],
    steps: [
      { anchor: 0, label: 'Aufhängung', key: 'length2' },
      { anchor: 1, label: 'Unterer Arm', key: 'length2' },
      { anchor: 1, label: 'Bewegungsspur', key: 'length2' },
    ],
  },
  mandelbrot: {
    symbols: ['n', 'c'],
    steps: [
      { anchor: 0, label: 'Iteration', key: 'iterations' },
      { anchor: 0, label: 'Fluchtzeit', key: 'iterations' },
      { anchor: 1, label: 'Julia-Vergleich', key: 'juliaMode' },
    ],
  },
  cosmicfractal: {
    symbols: ['D', 's'],
    steps: [
      { anchor: 1, label: 'Gruppe', key: 'depth' },
      { anchor: 1, label: 'Untergruppen', key: 'depth' },
      { anchor: 0, label: 'Maßstab', key: 'depth' },
    ],
  },
  wave: {
    symbols: ['A', 'm', 'α'],
    steps: [
      { anchor: 0, label: 'Wellenberg', key: 'amplitude' },
      { anchor: 0, label: 'Auslenkung', key: 'amplitude' },
      { anchor: 0, label: 'Bergabstand', key: 'frequency' },
    ],
  },
  chladni: {
    symbols: ['n, m', 'A'],
    steps: [
      { anchor: 1, label: 'Knotenbereich', key: 'modeN' },
      { anchor: 0, label: 'Schwingungsform', key: 'modeN' },
      { anchor: 0, label: 'Neue Modenzahl', key: 'modeM' },
    ],
  },
  lissajous: {
    symbols: ['a:b:c', 'δ', 'T'],
    steps: [
      { anchor: 1, label: 'Phasenlage', key: 'freqA' },
      { anchor: 0, label: 'Frequenzverhältnis', key: 'freqA' },
      { anchor: 2, label: 'Geschlossene Spur', key: 'freqB' },
    ],
  },
  spirograph: {
    symbols: ['R:r', 'd'],
    steps: [
      { anchor: 1, label: 'Zeichenstift', key: 'pen' },
      { anchor: 1, label: 'Spur am Rand', key: 'pen' },
      { anchor: 0, label: 'Radienverhältnis', key: 'outerR' },
    ],
  },
  torusknot: {
    symbols: ['p, q', 'R, r', 'ρ'],
    steps: [
      { anchor: 1, label: 'Trägertorus', key: 'p' },
      { anchor: 0, label: 'Windung', key: 'p' },
      { anchor: 1, label: 'Fadenverlauf', key: 'p' },
    ],
  },
  mobius: {
    symbols: ['k', 'Rand', 'δ'],
    steps: [
      { anchor: 0, label: 'Halbdrehung', key: 'twists' },
      { anchor: 1, label: 'Rand verfolgen', key: 'twists' },
      { anchor: 0, label: 'Ungerade Drehzahl', key: 'twists' },
    ],
  },
  klein: {
    symbols: ['χ', 'R'],
    steps: [
      { anchor: 1, label: 'Hals', key: 'radius' },
      { anchor: 1, label: 'Selbstschnitt', key: 'radius' },
      { anchor: 0, label: 'Randlose Fläche', key: 'ripple' },
    ],
  },
  tesseract: {
    symbols: ['E, K', 'd₄'],
    steps: [
      { anchor: 0, label: 'Ecken und Kanten', key: 'rotXW' },
      { anchor: 1, label: 'XW-Drehung', key: 'rotXW' },
      { anchor: 1, label: 'Projektionsabstand', key: 'distance' },
    ],
  },
  superformula: {
    symbols: ['m', 'n₁', 'Atmung'],
    steps: [
      { anchor: 0, label: 'Wiederholung', key: 'symmetry' },
      { anchor: 0, label: 'Teilung', key: 'symmetry' },
      { anchor: 1, label: 'Kontur', key: 'n1' },
    ],
  },
  platonic: {
    symbols: ['E−K+F', 'Dual', 'δ'],
    steps: [
      { anchor: 0, label: 'Tetraeder', key: 'order' },
      { anchor: 0, label: 'Oktaeder', key: 'order' },
      { anchor: 0, label: 'Ikosaeder', key: 'order' },
    ],
  },
  threebody: {
    symbols: ['m', 'G'],
    steps: [
      { anchor: 0, label: 'Achterbahn', key: 'perturb' },
      { anchor: 1, label: 'Startstörung', key: 'perturb' },
      { anchor: 1, label: 'Bahnvergleich', key: 'perturb' },
    ],
  },
  nbody: {
    symbols: ['N', 'Verlet'],
    steps: [
      { anchor: 0, label: 'Anziehung', key: 'bodies' },
      { anchor: 0, label: 'Körperzahl', key: 'bodies' },
      { anchor: 0, label: 'Körperpaare', key: 'bodies' },
    ],
  },
  lagrange: {
    symbols: ['μ', 'U'],
    steps: [
      { anchor: 1, label: 'Potentialmulden', key: 'mu' },
      { anchor: 1, label: 'Schwerpunkt', key: 'mu' },
      { anchor: 0, label: 'Dreieckspunkte', key: 'mu' },
    ],
  },
  precession: {
    symbols: ['s', 'Δφ'],
    steps: [
      { anchor: 0, label: 'Bahnspitze', key: 'orbits' },
      { anchor: 0, label: 'Drehung', key: 'shift' },
      { anchor: 0, label: 'Rosette', key: 'orbits' },
    ],
  },
  hohmann: {
    symbols: ['aₜ', 'Δv'],
    steps: [
      { anchor: 0, label: 'Transferbogen', key: 'rOuter' },
      { anchor: 0, label: 'Halbachse', key: 'rOuter' },
      { anchor: 1, label: 'Vorbeiflug', key: 'slingshot' },
    ],
  },
  roche: {
    symbols: ['d/dᵣ', 'Gezeiten'],
    steps: [
      { anchor: 0, label: 'Mondabstand', key: 'distance' },
      { anchor: 0, label: 'Grenzabstand', key: 'distance' },
      { anchor: 1, label: 'Dehnung', key: 'distance' },
    ],
  },
  geodesics: {
    symbols: ['rₛ', 'Δθ'],
    steps: [
      { anchor: 1, label: 'Lichtbahn', key: 'mass' },
      { anchor: 0, label: 'Masse', key: 'mass' },
      { anchor: 1, label: 'Strahlenbündel', key: 'rays' },
    ],
  },
  kerr: {
    symbols: ['a*', 'ω'],
    steps: [
      { anchor: 1, label: 'Drehung', key: 'spin' },
      { anchor: 1, label: 'Mitführung', key: 'spin' },
      { anchor: 0, label: 'Ergosphäre', key: 'spin' },
    ],
  },
  accretion: {
    symbols: ['ω', 'Jet'],
    steps: [
      { anchor: 0, label: 'Scheibenring', key: 'thickness' },
      { anchor: 0, label: 'Schichthöhe', key: 'thickness' },
      { anchor: 1, label: 'Jetachse', key: 'jet' },
    ],
  },
  bhmerger: {
    symbols: ['q', 'Ringdown'],
    steps: [
      { anchor: 0, label: 'Umlauf', key: 'chirp' },
      { anchor: 0, label: 'Annäherung', key: 'chirp' },
      { anchor: 1, label: 'Abklingen', key: 'ringdown' },
    ],
  },
  saturnrings: {
    symbols: ['Lücke', 'ω'],
    steps: [
      { anchor: 1, label: 'Teilchenbahn', key: 'particles' },
      { anchor: 1, label: 'Ring', key: 'particles' },
      { anchor: 0, label: 'Lücke', key: 'gapWidth' },
    ],
  },
  retrograde: {
    symbols: ['T₂/T₁', 'r_rel'],
    steps: [
      { anchor: 0, label: 'Umlauf', key: 'ratio' },
      { anchor: 1, label: 'Blickrichtung', key: 'ratio' },
      { anchor: 0, label: 'Rücklauf', key: 'ratio' },
    ],
  },
  eclipse: {
    symbols: ['Schatten', 'i'],
    steps: [
      { anchor: 0, label: 'Kernschatten', key: 'tilt' },
      { anchor: 1, label: 'Neigung', key: 'tilt' },
      { anchor: 1, label: 'Knotenlinie', key: 'tilt' },
    ],
  },
  galaxy: {
    symbols: ['m', 'r₀'],
    steps: [
      { anchor: 0, label: 'Spiralarm', key: 'arms' },
      { anchor: 0, label: 'Öffnung', key: 'pitch' },
      { anchor: 0, label: 'Armzahl', key: 'arms' },
    ],
  },
  galaxyform: {
    symbols: ['Kollaps', 'b'],
    steps: [
      { anchor: 0, label: 'Gaswolke', key: 'collapse' },
      { anchor: 0, label: 'Scheibe', key: 'collapse' },
      { anchor: 1, label: 'Balken', key: 'bar' },
    ],
  },
  galaxymerge: {
    symbols: ['Abstand', 'Gezeiten'],
    steps: [
      { anchor: 0, label: 'Galaxienkerne', key: 'separation' },
      { anchor: 1, label: 'Gezeitenschweif', key: 'tidalTail' },
      { anchor: 0, label: 'Überlagerung', key: 'separation' },
    ],
  },
  darkmatter: {
    symbols: ['v(r)', 'M(r)'],
    steps: [
      { anchor: 1, label: 'Sichtbare Masse', key: 'haloMass' },
      { anchor: 0, label: 'Halo', key: 'haloMass' },
      { anchor: 0, label: 'Rotation', key: 'haloMass' },
    ],
  },
  plummer: {
    symbols: ['a', 'n'],
    steps: [
      { anchor: 0, label: 'Kern', key: 'coreRadius' },
      { anchor: 0, label: 'Kernradius', key: 'coreRadius' },
      { anchor: 0, label: 'Dichteprofil', key: 'coreRadius' },
    ],
  },
  voronoi: {
    symbols: ['N', 'Wand'],
    steps: [
      { anchor: 0, label: 'Zellzentrum', key: 'cells' },
      { anchor: 1, label: 'Grenze', key: 'cells' },
      { anchor: 1, label: 'Zellnetz', key: 'cells' },
    ],
  },
  inflation: {
    symbols: ['a', 'H'],
    steps: [
      { anchor: 0, label: 'Skalenfaktor', key: 'efolds' },
      { anchor: 0, label: 'Multiplikation', key: 'efolds' },
      { anchor: 1, label: 'Expansion', key: 'efolds' },
    ],
  },
  expansion: {
    symbols: ['n', 'd'],
    steps: [
      { anchor: 1, label: 'Galaxienpaar', key: 'nodes' },
      { anchor: 0, label: 'Abstand', key: 'scale' },
      { anchor: 1, label: 'Standort', key: 'scale' },
    ],
  },
  friedmann: {
    symbols: ['ΩΛ', 'a(t)'],
    steps: [
      { anchor: 0, label: 'Materie', key: 'omegaM' },
      { anchor: 0, label: 'Krümmung', key: 'omegaL' },
      { anchor: 1, label: 'Umkehr', key: 'omegaL' },
    ],
  },
  spacetime: {
    symbols: ['c', 'β'],
    steps: [
      { anchor: 1, label: 'Ruhe', key: 'velocity' },
      { anchor: 1, label: 'Weltlinie', key: 'velocity' },
      { anchor: 0, label: 'Lichtkegel', key: 'velocity' },
    ],
  },
  cmb: {
    symbols: ['ℓ, m', 'ΔT'],
    steps: [
      { anchor: 1, label: 'Kontrast', key: 'degreeL' },
      { anchor: 0, label: 'Breitenbänder', key: 'degreeL' },
      { anchor: 0, label: 'Azimut', key: 'orderM' },
    ],
  },
  pulsar: {
    symbols: ['α', 'Ω'],
    steps: [
      { anchor: 0, label: 'Achsenneigung', key: 'tilt' },
      { anchor: 0, label: 'Strahlenkegel', key: 'tilt' },
      { anchor: 0, label: 'Öffnungswinkel', key: 'beamWidth' },
    ],
  },
  supernova: {
    symbols: ['E', 'N'],
    steps: [
      { anchor: 1, label: 'Filamente', key: 'filaments' },
      { anchor: 1, label: 'Hülle', key: 'filaments' },
      { anchor: 0, label: 'Stoßfront', key: 'energy' },
    ],
  },
  pulsation: {
    symbols: ['ΔR', 'K'],
    steps: [
      { anchor: 0, label: 'Sternrand', key: 'amplitude' },
      { anchor: 0, label: 'Hub', key: 'amplitude' },
      { anchor: 1, label: 'Takt', key: 'freq' },
    ],
  },
  planck: {
    symbols: ['λₘₐₓ', 'T⁴'],
    steps: [
      { anchor: 0, label: 'Maximum', key: 'tempMax' },
      { anchor: 0, label: 'Verschiebung', key: 'tempMax' },
      { anchor: 0, label: 'Gipfel', key: 'tempMax' },
    ],
  },
  hrd: {
    symbols: ['T', 'L'],
    steps: [
      { anchor: 0, label: 'Sternposition', key: 'stars' },
      { anchor: 0, label: 'Hauptreihe', key: 'stars' },
      { anchor: 1, label: 'Riesen und Zwerge', key: 'ageSpread' },
    ],
  },
  gaussian: {
    symbols: ['σ', 'μ'],
    steps: [
      { anchor: 0, label: 'Einzellinie', key: 'lines' },
      { anchor: 0, label: 'Flanken', key: 'sigma' },
      { anchor: 1, label: 'Linienmitte', key: 'shift' },
    ],
  },
  montecarlo: {
    symbols: ['τ', 'g'],
    steps: [
      { anchor: 1, label: 'Streurichtung', key: 'photons' },
      { anchor: 0, label: 'Weglänge', key: 'opacity' },
      { anchor: 0, label: 'Stichprobe', key: 'photons' },
    ],
  },
  analemma: {
    symbols: ['ε', 'Präzession'],
    steps: [
      { anchor: 0, label: 'Sonnenposition', key: 'axialTilt' },
      { anchor: 0, label: 'Jahresspanne', key: 'axialTilt' },
      { anchor: 0, label: 'Schleifen', key: 'eccentricity' },
    ],
  },
  lightcurve: {
    symbols: ['P', 'k'],
    steps: [
      { anchor: 0, label: 'Periode', key: 'harmonics' },
      { anchor: 1, label: 'Teilschwingungen', key: 'harmonics' },
      { anchor: 0, label: 'Messrauschen', key: 'noise' },
    ],
  },
  parker: {
    symbols: ['v/Ω', 'Neigung'],
    steps: [
      { anchor: 0, label: 'Wind', key: 'wind' },
      { anchor: 0, label: 'Drehung', key: 'rotation' },
      { anchor: 0, label: 'Spiralabstand', key: 'wind' },
    ],
  },
  vectorfield: {
    symbols: ['m', 'Neigung'],
    steps: [
      { anchor: 0, label: 'Feldrichtung', key: 'density' },
      { anchor: 0, label: 'Feldlinien', key: 'density' },
      { anchor: 1, label: 'Achse', key: 'tilt' },
    ],
  },
  alfven: {
    symbols: ['B₀', 'N'],
    steps: [
      { anchor: 1, label: 'Flussröhre', key: 'fluxTubes' },
      { anchor: 0, label: 'Auslenkung', key: 'amplitude' },
      { anchor: 1, label: 'Nachbarlinien', key: 'fluxTubes' },
    ],
  },
  kelvinhelmholtz: {
    symbols: ['Δv', 'λ'],
    steps: [
      { anchor: 1, label: 'Grenzfläche', key: 'waves' },
      { anchor: 0, label: 'Wellenabstand', key: 'waves' },
      { anchor: 0, label: 'Wirbel', key: 'curl' },
    ],
  },
  cme: {
    symbols: ['Drill', 'Ausbruch'],
    steps: [
      { anchor: 0, label: 'Feldbogen', key: 'twist' },
      { anchor: 0, label: 'Verdrillung', key: 'twist' },
      { anchor: 1, label: 'Auswurf', key: 'eruption' },
    ],
  },
  orbitals: {
    symbols: ['n ℓ m', '∣ψ∣²'],
    steps: [
      { anchor: 1, label: 'Kugel', key: 'n' },
      { anchor: 0, label: 'Keulen', key: 'n' },
      { anchor: 1, label: 'Knoten', key: 'n' },
    ],
  },
  orbital_s: {
    symbols: ['n', 'r²R²'],
    steps: [
      { anchor: 0, label: 'Kugelform', key: 'n' },
      { anchor: 1, label: 'Querschnitt', key: 'n' },
      { anchor: 1, label: 'Radiale Knoten', key: 'n' },
    ],
  },
  orbital_p: {
    symbols: ['n', 'Knoten'],
    steps: [
      { anchor: 1, label: 'Knotenebene', key: 'n' },
      { anchor: 0, label: 'Ausrichtung', key: 'm' },
      { anchor: 0, label: 'Radiale Schale', key: 'n' },
    ],
  },
  orbital_d: {
    symbols: ['m', 'Knoten'],
    steps: [
      { anchor: 0, label: 'Ring', key: 'n' },
      { anchor: 1, label: 'Vier Lappen', key: 'm' },
      { anchor: 0, label: 'Radialer Aufbau', key: 'n' },
    ],
  },
  orbital_f: {
    symbols: ['m', 'Knoten'],
    steps: [
      { anchor: 0, label: 'Symmetrieachse', key: 'n' },
      { anchor: 1, label: 'Winkelbereiche', key: 'm' },
      { anchor: 0, label: 'Schale', key: 'n' },
    ],
  },
  doubleslit: {
    symbols: ['d', 'λ'],
    steps: [
      { anchor: 0, label: 'Öffnungen', key: 'slitSep' },
      { anchor: 0, label: 'Spaltabstand', key: 'slitSep' },
      { anchor: 1, label: 'Interferenzstreifen', key: 'wavelength' },
    ],
  },
  bloch: {
    symbols: ['φ', 'θ'],
    steps: [
      { anchor: 1, label: 'Nordpol', key: 'theta' },
      { anchor: 0, label: 'Äquator', key: 'theta' },
      { anchor: 0, label: 'Phase', key: 'phi' },
      { anchor: 0, label: 'Südpol', key: 'theta' },
    ],
  },
  tunneling: {
    symbols: ['V₀', 'T'],
    steps: [
      { anchor: 1, label: 'Übertragung', key: 'energy' },
      { anchor: 0, label: 'Barriere', key: 'width' },
      { anchor: 1, label: 'Austrittswelle', key: 'energy' },
    ],
  },
  protein: {
    symbols: ['Faltung', 'H-Brücke'],
    steps: [
      { anchor: 0, label: 'Kette', key: 'residues' },
      { anchor: 0, label: 'Helix', key: 'residues' },
      { anchor: 1, label: 'Blattstruktur', key: 'foldMix' },
    ],
  },
  mitosis: {
    symbols: ['Spindel', 'Paare'],
    steps: [
      { anchor: 1, label: 'Äquatorebene', key: 'phase' },
      { anchor: 1, label: 'Trennung', key: 'phase' },
      { anchor: 0, label: 'Zellteilung', key: 'phase' },
      { anchor: 1, label: 'Tochtergruppen', key: 'phase' },
    ],
  },
  axon: {
    symbols: ['N', 'Myelin'],
    steps: [
      { anchor: 0, label: 'Schnürring', key: 'nodes' },
      { anchor: 0, label: 'Signalweg', key: 'nodes' },
      { anchor: 1, label: 'Isolierung', key: 'myelin' },
    ],
  },
  bravais: {
    symbols: ['Zelle', 'hkl'],
    steps: [
      { anchor: 0, label: 'Ecken', key: 'latticeType' },
      { anchor: 0, label: 'Raummitte', key: 'latticeType' },
      { anchor: 0, label: 'Flächenmitten', key: 'latticeType' },
      { anchor: 0, label: 'Elementarzelle', key: 'cells' },
    ],
  },
  buckyball: {
    symbols: ['C₆₀', 'Phonon'],
    steps: [
      { anchor: 0, label: 'Käfig', key: 'allotrope' },
      { anchor: 0, label: 'Schicht', key: 'allotrope' },
      { anchor: 1, label: 'Schwingung', key: 'ripple' },
    ],
  },
  quasicrystal: {
    symbols: ['φ', 'Schale'],
    steps: [
      { anchor: 0, label: 'Symmetrie', key: 'shells' },
      { anchor: 1, label: 'Neue Schale', key: 'shells' },
      { anchor: 0, label: 'Orientierung', key: 'shells' },
    ],
  },
  euler2d: {
    symbols: ['eⁱᶿ', 'cos θ', 'sin θ', 'π'],
    steps: [
      { anchor: 1, label: 'Realteil', key: 'phaseDeg' },
      { anchor: 2, label: 'Imaginärteil', key: 'phaseDeg' },
      { anchor: 0, label: 'Zeiger', key: 'freq' },
    ],
  },
  fourier: {
    symbols: ['k', 'A', 'Σ'],
    steps: [
      { anchor: 0, label: 'Grundton', key: 'h3' },
      { anchor: 0, label: 'Oberton', key: 'h3' },
      { anchor: 2, label: 'Summe', key: 'h5' },
      { anchor: 1, label: 'Überschwinger', key: 'terms' },
    ],
  },
  resonance: {
    symbols: ['p:q', 'T²'],
    steps: [
      { anchor: 0, label: 'Umlaufverhältnis', key: 'ratioA' },
      { anchor: 0, label: 'Neue Takte', key: 'ratioA' },
      { anchor: 0, label: 'Wiederkehr', key: 'ratioA' },
    ],
  },
  lorenz: {
    symbols: ['ρ', 'σ, β', 'Zentrum'],
    steps: [
      { anchor: 0, label: 'Konvektion', key: 'rho' },
      { anchor: 2, label: 'Flügelwechsel', key: 'rho' },
      { anchor: 0, label: 'Parameter ρ', key: 'rho' },
    ],
  },
};
