import type { PatternId } from './schema';
import { PATTERNS } from './types';

export function nextDiscovery(id: PatternId, seen: ReadonlySet<PatternId>) {
  const related = RELATED_PATTERNS[id].find(item => !seen.has(item.id));
  return related?.id ?? PATTERNS.find(p => p.id !== id && !seen.has(p.id))?.id;
}

export interface RelatedPattern {
  id: PatternId;
  /** Gemeinsame Mathematik, max. 60 Zeichen */
  reason: string;
}

export const RELATED_PATTERNS: Record<PatternId, RelatedPattern[]> = {
  fibonacci: [
    { id: 'fibSphere', reason: 'Derselbe Goldene Winkel auf einer 3D-Kugel' },
    { id: 'nautilus', reason: 'Spiralen beim Wachstum von Pflanzen und Schalen' },
    { id: 'quasicrystal', reason: 'Goldener Schnitt in fünfzähliger Symmetrie' },
    { id: 'galaxy', reason: 'Spiralmuster in Kernreihen und Galaxienarmen' },
  ],
  fibSphere: [
    { id: 'fibonacci', reason: 'Phyllotaxis in der flachen Ebene' },
    { id: 'buckyball', reason: 'Fünf- und sechseckige Kugelnetze' },
    { id: 'voronoi', reason: 'Gleichmäßige Zellen und Nachbarschaften' },
  ],
  nautilus: [
    { id: 'fibonacci', reason: 'Spiralen beim Wachstum von Pflanzen und Schalen' },
    { id: 'galaxy', reason: 'Logarithmische Spiralen bei Schalen und Galaxien' },
    { id: 'growth', reason: 'Exponentielles Wachstum mit festem Faktor' },
  ],
  wave: [
    { id: 'doubleslit', reason: 'Überlagerung kreisförmiger Wellen' },
    { id: 'chladni', reason: 'Stehende Wellen, Superposition' },
    { id: 'fourier', reason: 'Summe von Sinuswellen' },
  ],
  lissajous: [
    { id: 'fourier', reason: 'Überlagerte harmonische Schwingungen' },
    { id: 'spirograph', reason: 'Frequenzverhältnisse erzeugen geschlossene Kurven' },
    { id: 'resonance', reason: 'Ganzzahlige Frequenzverhältnisse' },
  ],
  lorenz: [
    { id: 'rossler', reason: 'Seltsamer Attraktor, empfindliche Abhängigkeit' },
    { id: 'aizawa', reason: 'Seltsamer Attraktor im 3D-Phasenraum' },
    { id: 'pendulum', reason: 'Deterministisches Chaos' },
  ],
  rose: [
    { id: 'superformula', reason: 'Polarkurven r(φ) mit Symmetriezahl' },
    { id: 'spirograph', reason: 'Rosetten als Rollkurven-Verwandte' },
  ],
  fourier: [
    { id: 'lightcurve', reason: 'Zerlegung periodischer Signale im Spektrum' },
    { id: 'euler2d', reason: 'Sinus als Projektion des Eulerzeigers' },
    { id: 'wave', reason: 'Summe von Sinuswellen' },
  ],
  torusknot: [
    { id: 'lissajous', reason: 'Zwei Frequenzen, ganzzahliges Verhältnis' },
    { id: 'spirograph', reason: 'Geschlossene Kurve aus zwei Umläufen' },
    { id: 'mobius', reason: 'Topologie geschlossener Flächen und Bahnen' },
  ],
  mobius: [
    { id: 'klein', reason: 'Nicht-orientierbare Fläche' },
    { id: 'torusknot', reason: 'Topologie geschlossener Bahnen' },
  ],
  superformula: [
    { id: 'rose', reason: 'Polarkurven r(φ) mit Symmetriezahl' },
    { id: 'platonic', reason: 'Symmetriekörper und Kristallformen' },
    { id: 'bravais', reason: 'Kristallsymmetrien' },
  ],
  lsystem: [
    { id: 'barnsley', reason: 'Selbstähnlichkeit durch Regelwiederholung' },
    { id: 'cosmicfractal', reason: 'Hierarchische Selbstähnlichkeit' },
    { id: 'mandelbrot', reason: 'Fraktale aus Iteration' },
  ],
  helix: [
    { id: 'protein', reason: 'Helixstruktur biologischer Moleküle' },
    { id: 'torusknot', reason: 'Parametrische Raumkurve' },
  ],
  hyperboloid: [
    { id: 'geodesics', reason: 'Gekrümmte Flächen negativer Krümmung' },
    { id: 'klein', reason: 'Parametrische Fläche im Raum' },
  ],
  platonic: [
    { id: 'buckyball', reason: 'Ikosaedrische Symmetrie' },
    { id: 'bravais', reason: 'Kristallsymmetrie und Gitter' },
    { id: 'tesseract', reason: 'Regelmäßige Polytope in höheren Dimensionen' },
  ],
  piRoll: [
    { id: 'pi', reason: 'Wie man π ohne Abrollen exakt einschließt' },
    { id: 'piArea', reason: 'Vom abgerollten Umfang zur Kreisfläche π·r²' },
    { id: 'euler2d', reason: 'Kreisumfang und Bogenmaß am Einheitskreis' },
  ],
  pi: [
    { id: 'piRoll', reason: 'Anschaulicher Einstieg durch Abrollen des Kreises' },
    { id: 'piArea', reason: 'Kreisfläche π·r² und Monte-Carlo-Schätzung' },
    { id: 'euler2d', reason: 'Kreiszahl im Einheitskreis' },
  ],
  piArea: [
    { id: 'pi', reason: 'Exakte Eingrenzung durch Vielecke (Archimedes)' },
    { id: 'piRoll', reason: 'Woher der Faktor π in der Rechteckbreite stammt' },
    { id: 'montecarlo', reason: 'Monte-Carlo-Zufallsstichproben' },
  ],
  growth: [
    { id: 'exponential2d', reason: 'Exponentielles Wachstum' },
    { id: 'expansion', reason: 'Skalenfaktor wächst nach Potenz- oder Exponentialgesetz' },
    { id: 'nautilus', reason: 'Wachstum mit konstantem Faktor' },
  ],
  ulam: [
    { id: 'sieve', reason: 'Wie man dieselben Primzahlen systematisch findet' },
    { id: 'fibonacci', reason: 'Zahlenfolgen auf Spiralen' },
    { id: 'quasicrystal', reason: 'Diskrete Ordnung ohne einfache Periodizität' },
  ],
  sieve: [
    { id: 'primeCount', reason: 'Wie viele Primzahlen bleiben langfristig übrig?' },
    { id: 'ulam', reason: 'Räumliche Diagonalmuster der Primzahlen' },
    { id: 'growth', reason: 'Wie schnell die Dichte abnimmt' },
  ],
  blockSeries: [
    { id: 'zeta', reason: 'Die Höhe des unendlichen Turms ist die Zeta-Funktion' },
    { id: 'primeCount', reason: 'Dieselbe Summe lässt sich aus Primzahlen aufbauen' },
    { id: 'pi', reason: 'Für s = 2 ergibt die Grenze π²/6' },
    { id: 'growth', reason: 'Wachstum mit und ohne Grenze' },
  ],
  zeta: [
    { id: 'primeCount', reason: 'Die Nullstellen steuern den Fehler beim Zählen der Primzahlen' },
    { id: 'euler2d', reason: 'Jeder Summand ist ein drehender Zeiger' },
    { id: 'fourier', reason: 'Viele Schwingungen ergeben zusammen eine Form' },
    { id: 'conformal', reason: 'Komplexe Funktionen bilden Punkte auf Punkte ab' },
  ],
  conformal: [
    { id: 'euler2d', reason: 'Komplexe Zahlen als Punkte und Zeiger' },
    { id: 'mandelbrot', reason: 'Auch hier wird z quadriert' },
    { id: 'vectorfield', reason: 'Eine Regel für jeden Punkt der Ebene' },
  ],
  primeCount: [
    { id: 'sieve', reason: 'Wie zusammengesetzte Zahlen ausgesiebt werden' },
    { id: 'ulam', reason: 'Primzahlen auf einer Quadratspirale' },
    { id: 'growth', reason: 'Logarithmisches Wachstum und Näherung' },
  ],
  rossler: [
    { id: 'lorenz', reason: 'Seltsamer Attraktor, empfindliche Abhängigkeit' },
    { id: 'aizawa', reason: 'Seltsamer Attraktor im 3D-Phasenraum' },
  ],
  aizawa: [
    { id: 'lorenz', reason: 'Seltsamer Attraktor im 3D-Phasenraum' },
    { id: 'rossler', reason: 'Seltsamer Attraktor, gefaltete Trajektorie' },
  ],
  pendulum: [
    { id: 'lorenz', reason: 'Deterministisches Chaos' },
    { id: 'threebody', reason: 'Chaotische Dynamik aus Newtonscher Mechanik' },
    { id: 'lissajous', reason: 'Gekoppelte Schwingungen' },
  ],
  barnsley: [
    { id: 'lsystem', reason: 'Selbstähnlichkeit durch Regelwiederholung' },
    { id: 'mandelbrot', reason: 'Fraktal aus iterierter Abbildung' },
  ],
  mandelbrot: [
    { id: 'barnsley', reason: 'Fraktal aus iterierter Abbildung' },
    { id: 'euler2d', reason: 'Rechnen in der komplexen Ebene' },
    { id: 'lorenz', reason: 'Iteration und Chaos' },
  ],
  spirograph: [
    { id: 'lissajous', reason: 'Frequenzverhältnisse erzeugen geschlossene Kurven' },
    { id: 'rose', reason: 'Rosetten als Rollkurven-Verwandte' },
    { id: 'resonance', reason: 'Ganzzahlige Umlaufverhältnisse' },
  ],
  chladni: [
    { id: 'wave', reason: 'Stehende Wellen, Superposition' },
    { id: 'orbitals', reason: 'Stehende Wellen mit Knotenlinien und -flächen' },
  ],
  klein: [
    { id: 'mobius', reason: 'Nicht-orientierbare Fläche' },
    { id: 'tesseract', reason: 'Einbettung in höhere Dimensionen' },
  ],
  tesseract: [
    { id: 'platonic', reason: 'Regelmäßige Polytope' },
    { id: 'klein', reason: 'Einbettung in höhere Dimensionen' },
    { id: 'spacetime', reason: 'Vierdimensionale Raumzeit-Geometrie' },
  ],
  galaxy: [
    { id: 'nautilus', reason: 'Logarithmische Spiralen bei Schalen und Galaxien' },
    { id: 'galaxyform', reason: 'Spiralarme aus Scheibendynamik' },
    { id: 'parker', reason: 'Spiralmuster durch Rotation' },
  ],
  parker: [
    { id: 'galaxy', reason: 'Spiralmuster durch Rotation' },
    { id: 'alfven', reason: 'Magnetfeldlinien im Plasma' },
    { id: 'cme', reason: 'Magnetisierter Sonnenwind' },
  ],
  inflation: [
    { id: 'expansion', reason: 'Skalenfaktor a(t), Friedmann-Dynamik' },
    { id: 'friedmann', reason: 'Skalenfaktor a(t), Friedmann-Dynamik' },
    { id: 'cmb', reason: 'Inflation prägt die Anisotropien' },
  ],
  expansion: [
    { id: 'friedmann', reason: 'Skalenfaktor a(t), Friedmann-Dynamik' },
    { id: 'inflation', reason: 'Skalenfaktor a(t) im frühen Universum' },
    { id: 'growth', reason: 'Potenz- und Exponentialwachstum' },
  ],
  kepler: [
    { id: 'hohmann', reason: 'Kepler-Ellipsen als Übergangsbahn' },
    { id: 'precession', reason: 'Kepler-Ellipse mit drehender Apsidenlinie' },
    { id: 'nbody', reason: 'Gravitative Bahnen aus Newtons Gesetz' },
  ],
  pulsation: [
    { id: 'lightcurve', reason: 'Periodisches Signal und Frequenzanalyse' },
    { id: 'gaussian', reason: 'Doppler-Effekt in Spektrallinien' },
    { id: 'kepler', reason: 'Radialgeschwindigkeit aus Umlaufbewegung' },
  ],
  lightcurve: [
    { id: 'fourier', reason: 'Zerlegung periodischer Signale im Spektrum' },
    { id: 'pulsation', reason: 'Periodisches Signal und Frequenzanalyse' },
    { id: 'pulsar', reason: 'Periodische Strahlung, Zeitreihe' },
  ],
  cosmicfractal: [
    { id: 'lsystem', reason: 'Hierarchische Selbstähnlichkeit' },
    { id: 'voronoi', reason: 'Großräumige Struktur des Universums' },
  ],
  montecarlo: [
    { id: 'piArea', reason: 'Monte-Carlo-Zufallsstichproben' },
    { id: 'gaussian', reason: 'Statistische Verteilungen von Teilchen und Photonen' },
  ],
  gaussian: [
    { id: 'planck', reason: 'Thermische Verteilung der Strahlung' },
    { id: 'montecarlo', reason: 'Statistische Verteilungen von Teilchen und Photonen' },
    { id: 'pulsation', reason: 'Doppler-Effekt in Spektrallinien' },
  ],
  voronoi: [
    { id: 'cosmicfractal', reason: 'Großräumige Struktur des Universums' },
    { id: 'darkmatter', reason: 'Kosmisches Netz aus Filamenten und Halos' },
    { id: 'bravais', reason: 'Wigner-Seitz-Zelle als Voronoi-Zelle' },
  ],
  accretion: [
    { id: 'saturnrings', reason: 'Differentiell rotierende Keplerscheibe' },
    { id: 'galaxyform', reason: 'Kollaps zu rotierender Scheibe' },
    { id: 'kerr', reason: 'Rotierendes Schwarzes Loch mit Scheibe' },
  ],
  galaxyform: [
    { id: 'galaxy', reason: 'Spiralarme aus Scheibendynamik' },
    { id: 'nbody', reason: 'Gravitationskollaps vieler Massen' },
    { id: 'accretion', reason: 'Kollaps zu rotierender Scheibe' },
  ],
  nbody: [
    { id: 'threebody', reason: 'Wechselseitige Gravitation, chaotische Bahnen' },
    { id: 'plummer', reason: 'Selbstgravitierendes Mehrteilchensystem' },
    { id: 'galaxymerge', reason: 'N-Körper-Integration von Galaxien' },
  ],
  vectorfield: [
    { id: 'parker', reason: 'Magnetfeldlinien als Vektorfeld' },
    { id: 'pulsar', reason: 'Magnetischer Dipol' },
  ],
  geodesics: [
    { id: 'kerr', reason: 'Gekrümmte Raumzeit um Massen' },
    { id: 'timedilation', reason: 'Schwarzschild-Metrik' },
    { id: 'precession', reason: 'Bahnen in gekrümmter Raumzeit' },
  ],
  cmb: [
    { id: 'orbital_f', reason: 'Kugelflächenfunktionen Yₗᵐ' },
    { id: 'inflation', reason: 'Inflation prägt die Anisotropien' },
    { id: 'planck', reason: 'Schwarzkörperspektrum von 2,7 K' },
  ],
  threebody: [
    { id: 'nbody', reason: 'Wechselseitige Gravitation, chaotische Bahnen' },
    { id: 'lagrange', reason: 'Spezielle Lösungen des Dreikörperproblems' },
    { id: 'pendulum', reason: 'Chaotische Dynamik aus Newtonscher Mechanik' },
  ],
  lagrange: [
    { id: 'threebody', reason: 'Spezielle Lösungen des Dreikörperproblems' },
    { id: 'roche', reason: 'Roche-Potenzial im rotierenden System' },
    { id: 'resonance', reason: 'Gleichgewichte durch Bahnrhythmen' },
  ],
  resonance: [
    { id: 'saturnrings', reason: 'Resonanzlücken bei ganzzahligen Verhältnissen' },
    { id: 'lissajous', reason: 'Ganzzahlige Frequenzverhältnisse' },
    { id: 'kepler', reason: 'Umlaufzeiten nach dem dritten Keplergesetz' },
  ],
  precession: [
    { id: 'kepler', reason: 'Kepler-Ellipse mit drehender Apsidenlinie' },
    { id: 'geodesics', reason: 'Bahnen in gekrümmter Raumzeit' },
    { id: 'analemma', reason: 'Präzession von Achse oder Bahn' },
  ],
  hohmann: [
    { id: 'kepler', reason: 'Kepler-Ellipsen als Übergangsbahn' },
    { id: 'lagrange', reason: 'Bahnmechanik der Raumfahrt' },
  ],
  roche: [
    { id: 'saturnrings', reason: 'Gezeitenzerfall innerhalb der Roche-Grenze' },
    { id: 'lagrange', reason: 'Roche-Potenzial im rotierenden System' },
    { id: 'accretion', reason: 'Gezeitenkräfte und Scheibenbildung' },
  ],
  kerr: [
    { id: 'bhmerger', reason: 'Schwarze Löcher in Allgemeiner Relativität' },
    { id: 'accretion', reason: 'Rotierendes Schwarzes Loch mit Scheibe' },
    { id: 'geodesics', reason: 'Gekrümmte Raumzeit um Massen' },
  ],
  gravwaves: [
    { id: 'bhmerger', reason: 'Inspiral zweier kompakter Objekte' },
    { id: 'kerr', reason: 'Dynamische Raumzeit der Allgemeinen Relativität' },
    { id: 'wave', reason: 'Wellenausbreitung, Superposition' },
  ],
  bhmerger: [
    { id: 'gravwaves', reason: 'Inspiral zweier kompakter Objekte' },
    { id: 'kerr', reason: 'Schwarze Löcher in Allgemeiner Relativität' },
    { id: 'galaxymerge', reason: 'Verschmelzung zweier Massen durch Gravitation' },
  ],
  timedilation: [
    { id: 'geodesics', reason: 'Schwarzschild-Metrik' },
    { id: 'spacetime', reason: 'Relativistische Zeit und Kausalität' },
    { id: 'kerr', reason: 'Zeitdilatation nahe Schwarzer Löcher' },
  ],
  galaxymerge: [
    { id: 'nbody', reason: 'N-Körper-Integration von Galaxien' },
    { id: 'bhmerger', reason: 'Verschmelzung zweier Massen durch Gravitation' },
    { id: 'galaxyform', reason: 'Gravitative Strukturbildung von Scheiben' },
  ],
  darkmatter: [
    { id: 'plummer', reason: 'Wie sich Masse um ein Zentrum verteilt' },
    { id: 'voronoi', reason: 'Kosmisches Netz aus Filamenten und Halos' },
    { id: 'galaxy', reason: 'Rotationskurve von Spiralgalaxien' },
  ],
  plummer: [
    { id: 'darkmatter', reason: 'Dichteprofil selbstgravitierender Systeme' },
    { id: 'nbody', reason: 'Selbstgravitierendes Mehrteilchensystem' },
    { id: 'gaussian', reason: 'Virialgleichgewicht, thermische Geschwindigkeiten' },
  ],
  friedmann: [
    { id: 'expansion', reason: 'Skalenfaktor a(t), Friedmann-Dynamik' },
    { id: 'inflation', reason: 'Skalenfaktor a(t) im frühen Universum' },
    { id: 'spacetime', reason: 'Raumzeit-Geometrie des Kosmos' },
  ],
  spacetime: [
    { id: 'timedilation', reason: 'Relativistische Zeit und Kausalität' },
    { id: 'tesseract', reason: 'Vierdimensionale Raumzeit-Geometrie' },
    { id: 'friedmann', reason: 'Raumzeit-Geometrie des Kosmos' },
  ],
  pulsar: [
    { id: 'lightcurve', reason: 'Periodische Strahlung, Zeitreihe' },
    { id: 'vectorfield', reason: 'Magnetischer Dipol' },
    { id: 'supernova', reason: 'Neutronenstern als Supernova-Überrest' },
  ],
  supernova: [
    { id: 'pulsar', reason: 'Neutronenstern als Supernova-Überrest' },
    { id: 'cme', reason: 'Expandierende Plasmawolke' },
    { id: 'hrd', reason: 'Entwicklungsendpunkt massereicher Sterne' },
  ],
  planck: [
    { id: 'hrd', reason: 'Schwarzkörper: Temperatur, Leuchtkraft, Farbe' },
    { id: 'cmb', reason: 'Schwarzkörperspektrum von 2,7 K' },
    { id: 'gaussian', reason: 'Thermische Verteilung der Strahlung' },
  ],
  hrd: [
    { id: 'planck', reason: 'Schwarzkörper: Temperatur, Leuchtkraft, Farbe' },
    { id: 'supernova', reason: 'Entwicklungsendpunkt massereicher Sterne' },
    { id: 'pulsation', reason: 'Veränderliche Sterne im Instabilitätsstreifen' },
  ],
  saturnrings: [
    { id: 'resonance', reason: 'Resonanzlücken bei ganzzahligen Verhältnissen' },
    { id: 'roche', reason: 'Gezeitenzerfall innerhalb der Roche-Grenze' },
    { id: 'accretion', reason: 'Differentiell rotierende Keplerscheibe' },
  ],
  retrograde: [
    { id: 'kepler', reason: 'Planetenbahnen nach Kepler' },
    { id: 'analemma', reason: 'Scheinbare Bewegung am Himmel' },
    { id: 'spirograph', reason: 'Schleifen aus überlagerten Kreisbewegungen' },
  ],
  eclipse: [
    { id: 'analemma', reason: 'Himmelsmechanik von Erde, Sonne, Mond' },
    { id: 'retrograde', reason: 'Scheinbare Bewegung am Himmel' },
  ],
  analemma: [
    { id: 'eclipse', reason: 'Himmelsmechanik von Erde, Sonne, Mond' },
    { id: 'precession', reason: 'Präzession von Achse oder Bahn' },
    { id: 'lissajous', reason: 'Achtfigur aus zwei Schwingungen' },
  ],
  alfven: [
    { id: 'kelvinhelmholtz', reason: 'Magnetohydrodynamik von Plasmen' },
    { id: 'parker', reason: 'Magnetfeldlinien im Plasma' },
    { id: 'wave', reason: 'Transversale Wellenausbreitung' },
  ],
  kelvinhelmholtz: [
    { id: 'alfven', reason: 'Magnetohydrodynamik von Plasmen' },
    { id: 'cme', reason: 'Scherströmungen in Sonnenplasma' },
    { id: 'accretion', reason: 'Scherung und Turbulenz in Scheiben' },
  ],
  cme: [
    { id: 'parker', reason: 'Magnetisierter Sonnenwind' },
    { id: 'alfven', reason: 'Magnetfeldlinien im Plasma' },
    { id: 'supernova', reason: 'Expandierende Plasmawolke' },
  ],
  orbitals: [
    { id: 'orbital_s', reason: 'Wasserstoff-Wellenfunktionen ψₙₗₘ' },
    { id: 'orbital_p', reason: 'Wasserstoff-Wellenfunktionen ψₙₗₘ' },
    { id: 'chladni', reason: 'Stehende Wellen mit Knotenlinien und -flächen' },
  ],
  orbital_s: [
    { id: 'orbital_p', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
    { id: 'orbitals', reason: 'Wasserstoff-Wellenfunktionen ψₙₗₘ' },
    { id: 'plummer', reason: 'Die Dichte hängt nur vom Abstand zur Mitte ab' },
  ],
  orbital_p: [
    { id: 'orbital_s', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
    { id: 'orbital_d', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
  ],
  orbital_d: [
    { id: 'orbital_p', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
    { id: 'orbital_f', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
    { id: 'orbitals', reason: 'Wasserstoff-Wellenfunktionen ψₙₗₘ' },
  ],
  orbital_f: [
    { id: 'orbital_d', reason: 'Wie die Quantenzahl l die Knotenflächen bestimmt' },
    { id: 'orbitals', reason: 'Wasserstoff-Wellenfunktionen ψₙₗₘ' },
    { id: 'cmb', reason: 'Kugelflächenfunktionen Yₗᵐ' },
  ],
  doubleslit: [
    { id: 'wave', reason: 'Überlagerung kreisförmiger Wellen' },
    { id: 'tunneling', reason: 'Wellenfunktion und Wellenverhalten von Teilchen' },
    { id: 'chladni', reason: 'Interferenz, Knoten und Bäuche' },
  ],
  bloch: [
    { id: 'orbitals', reason: 'Quantenzustände, Superposition' },
    { id: 'euler2d', reason: 'Komplexe Phase e^(iφ) als Winkel' },
    { id: 'tunneling', reason: 'Quantenzustände, Superposition' },
  ],
  tunneling: [
    { id: 'doubleslit', reason: 'Wellenfunktion und Wellenverhalten von Teilchen' },
    { id: 'bloch', reason: 'Quantenzustände, Superposition' },
    { id: 'exponential2d', reason: 'Exponentiell abklingende Amplitude' },
  ],
  protein: [
    { id: 'helix', reason: 'Helixstruktur biologischer Moleküle' },
    { id: 'buckyball', reason: 'Molekulare Geometrie durch Bindungswinkel' },
  ],
  mitosis: [
    { id: 'axon', reason: 'Zellmembran und Zellform in der Biologie' },
    { id: 'helix', reason: 'Chromosomen aus DNA-Helices' },
  ],
  axon: [
    { id: 'mitosis', reason: 'Zellmembran und Zellform in der Biologie' },
    { id: 'wave', reason: 'Ausbreitende Erregungswelle' },
  ],
  bravais: [
    { id: 'quasicrystal', reason: 'Gitterordnung und Kristallsymmetrie' },
    { id: 'platonic', reason: 'Kristallsymmetrie und Gitter' },
    { id: 'voronoi', reason: 'Wigner-Seitz-Zelle als Voronoi-Zelle' },
  ],
  buckyball: [
    { id: 'platonic', reason: 'Ikosaedrische Symmetrie' },
    { id: 'bravais', reason: 'Periodisches Gitter aus Atomen' },
    { id: 'quasicrystal', reason: 'Fünfzählige Symmetrie' },
  ],
  quasicrystal: [
    { id: 'fibonacci', reason: 'Goldener Schnitt in fünfzähliger Symmetrie' },
    { id: 'bravais', reason: 'Gitterordnung und Kristallsymmetrie' },
    { id: 'buckyball', reason: 'Fünfzählige Symmetrie' },
  ],
  linear2d: [
    { id: 'parabola2d', reason: 'Vom linearen zum quadratischen Term' },
    { id: 'exponential2d', reason: 'Funktionsgraphen in der Ebene' },
    { id: 'plotter2d', reason: 'Eigene Formeln mit Tangente & Integral' },
  ],
  exponential2d: [
    { id: 'growth', reason: 'Exponentielles Wachstum' },
    { id: 'euler2d', reason: 'Exponentialfunktion e^x, e^(iφ)' },
    { id: 'plotter2d', reason: 'Freier Plotter mit Ableitung & Fläche' },
  ],
  parabola2d: [
    { id: 'linear2d', reason: 'Die Ableitung einer Parabel ist eine Gerade' },
    { id: 'plotter2d', reason: 'Tangente und Integral auf beliebigen Kurven' },
    { id: 'kepler', reason: 'Kegelschnitte und Bahnen im Raum' },
  ],
  plotter2d: [
    { id: 'parabola2d', reason: 'Scheitelpunktform direkt ziehen' },
    { id: 'linear2d', reason: 'Tangente als lokale lineare Näherung' },
    { id: 'fourier', reason: 'Überlagerung von Sinuswellen' },
  ],
  euler2d: [
    { id: 'exponential2d', reason: 'Exponentialfunktion e^x, e^(iφ)' },
    { id: 'fourier', reason: 'Sinus als Projektion des Eulerzeigers' },
    { id: 'bloch', reason: 'Komplexe Phase e^(iφ) als Winkel' },
  ],
};
