# Fachprüfung der 93 Modellherleitungen

Die Sichtung bezieht sich auf den lokalen Stand nach Phase 1 und die hier umgesetzte Phase 2. Alle 93 Einträge aus [dem Herleitungskatalog](../src/patterns/derivations.ts) wurden einzeln auf Gleichungen, Rechenschritte, Begriffe, Voraussetzungen und ihre Verbindung zur Visualisierung geprüft. Auch die ergänzenden Rechenbeispiele wurden einbezogen. Bei 74 Einträgen wurde mindestens eine Stelle überarbeitet. Bei 19 blieb die Kernherleitung erhalten. Änderungen an Hinweisen, Reglerformeln oder Aufgaben werden separat im Code geführt.

**Aussagekraft.** Dies ist eine fachliche Prüfung durch den KI-Assistenten. Sie umfasst keine unabhängige Begutachtung durch Fachwissenschaftler, keine vollständigen Beweise der vorausgesetzten Lehrsätze und keine numerische Validierung sämtlicher Simulationen. Bei anspruchsvollen Stellen sind ausgewählte Nachschlagequellen verlinkt. Manche Darstellungen sind geometrische Analogien oder verwenden bewusst vergrößerte Effekte. Eine korrekte Gleichung ist kein Beleg dafür, dass jeder Bildpunkt aus dieser Gleichung berechnet wird.

## Einzelergebnisse

| Nr. | Modell | Kernherleitung | Prüfpunkt und Ergebnis |
|---:|---|---|---|
| 1 | Nautilus (`nautilus`) | Beibehalten | Wachstum pro Radiant integriert. Eine Runde vervielfacht den Radius mit exp(2πb). |
| 2 | Blüte (`rose`) | Beibehalten | Die Betragsfunktion hat n Maxima pro Runde für positives ganzzahliges n. |
| 3 | Fraktalbaum (`lsystem`) | Überarbeitet | Die frühere Beispielgrammatik bestimmte die sichtbare Astlänge nicht. Jetzt wird die Rekursion mit q begründet. |
| 4 | Barnsley-Farn (`barnsley`) | Überarbeitet | Einzelne Eigenwerte begründen keine gemeinsame Kontraktion. Gewichte und Flächenmaß getrennt. [IFS](https://rendiconti.dmi.units.it/volumi/26s/02.pdf#page=2) |
| 5 | DNA-Helix (`helix`) | Beibehalten | Die Ganghöhe ist 2πh, der Versatz verschiebt den zweiten Strang nur im Winkel. |
| 6 | Pi: Abroll-Kreis (`piRoll`) | Beibehalten | Ähnlichkeit hält U/D konstant. Die Weginterpretation setzt schlupffreies Rollen voraus. |
| 7 | Pi: Archimedes-Zange (`pi`) | Beibehalten | Innen- und Außenumfang für D = 1 geprüft. Bei sechs Seiten ergeben sich 3 und 2√3. |
| 8 | Pi: Fläche & Zufall (`piArea`) | Beibehalten | Rechteckgrenzwert und Trefferquote sind zwei getrennte Wege. Für die Schätzung braucht man gleichverteilte Punkte. |
| 9 | Ulam-Spirale (`ulam`) | Überarbeitet | Die vier Ecken des Rings unterscheiden sich um 2k. Die Beispielreihe 7, 21, 43 widerlegt eine Primzahlgarantie. |
| 10 | Primzahl-Sieb (`sieve`) | Überarbeitet | Die 1 ausgeschlossen. Das Streichen beginnt beim Quadrat der noch ungestrichenen Primzahl. |
| 11 | Primzahl-Treppe (`primeCount`) | Beibehalten | Asymptotisches Verhältnis und exakte Zählfunktion getrennt. 100/ln 100 ergibt etwa 21,71 gegenüber 25. |
| 12 | Fibonacci-Kugel (`fibSphere`) | Beibehalten | Kreisradius und Flächengleichheit gleich hoher Streifen geprüft. Der Goldene Winkel ist im Regler gerundet. |
| 13 | Wachstumskurven (`growth`) | Überarbeitet | Die Zeit bis zur halben Sättigung setzt positive Rate und Anfangsbestand unter L voraus. |
| 14 | Rössler (`rossler`) | Überarbeitet | Auswärtsspirale anhand des linearen Teils eingegrenzt. Positive z-Rückkopplung erfordert passende Vorzeichen. |
| 15 | Aizawa (`aizawa`) | Überarbeitet | Radialgleichung durch Ausmultiplizieren kontrolliert. Die Drehterme heben sich auf. |
| 16 | Doppelpendel (`pendulum`) | Überarbeitet | Der Mischterm folgt aus dem Skalarprodukt. Hohe Energie allein garantiert kein Chaos. |
| 17 | Mandelbrot (`mandelbrot`) | Überarbeitet | Fluchtradius 2 für z₀ = 0 bestätigt. Endliche Iteration ist kein Beweis der Zugehörigkeit. |
| 18 | Hierarch. Fraktal (`cosmicfractal`) | Überarbeitet | Selbstähnlichkeitsdimension und gemessene Skalierung getrennt. Überlappung kann das Ergebnis ändern. |
| 19 | Wellenfeld (`wave`) | Überarbeitet | Radialer Sinus und exponentielle Dämpfung sind Modellansätze. [Radiale Eigenmoden](https://archive.math.arizona.edu/glickenstein/math322s08/M322/PDE/PDE_Handout.pdf#page=14) |
| 20 | Chladni (`chladni`) | Überarbeitet | Die Kosinusprodukte sind eine idealisierte Basis. Eine reale freie Platte erfordert passende Randbedingungen. |
| 21 | Lissajous (`lissajous`) | Überarbeitet | Gemeinsame Periode aus rationalen Frequenzverhältnissen. Die Phase kann die Gestalt ändern. |
| 22 | Spirograph (`spirograph`) | Überarbeitet | Vorzeichen der inneren Rollbewegung aus der Kontaktgeschwindigkeit hergeleitet. Sonderfall d = 0 berücksichtigt. |
| 23 | Torusknoten (`torusknot`) | Überarbeitet | Teilerfremdheit, nichttrivialer Knoten und wiederholter Durchlauf unterschieden. [Torusknoten](https://mathworld.wolfram.com/TorusKnot.html) |
| 24 | Möbius (`mobius`) | Überarbeitet | Die dreidimensionale Parametrisierung präzisiert. Gerade und ungerade Halbdrehungszahlen liefern unterschiedliche Ränder. |
| 25 | Kleinsche Flasche (`klein`) | Überarbeitet | Die Gleichung ist eine Koordinate einer Immersion. Selbstschnitt im Bild von einem Rand unterschieden. |
| 26 | Tesserakt (4D) (`tesseract`) | Überarbeitet | Die 16 Ecken, 32 Kanten und 24 Quadratflächen kombinatorisch geprüft. Der Projektionsfaktor setzt d₄ ≠ w voraus. |
| 27 | Hyperboloid (`hyperboloid`) | Überarbeitet | Taillenradius und vertikale Skala aus dem Stab abgeleitet. Bei null Verdrehung liegt ein Zylinder vor. |
| 28 | Superformel (`superformula`) | Überarbeitet | Die Symmetrie hängt auch von Achsenfaktoren und inneren Exponenten ab. Kreisprobe mit Exponenten 2. |
| 29 | Polyeder (`platonic`) | Beibehalten | Mit pF = qE = 2K ergibt der Eulersatz genau die fünf zulässigen ganzzahligen Paare für konvexe regelmäßige Körper. |
| 30 | Kepler-Bahn (`kepler`) | Beibehalten | Flächenrate h/2 mit dem spezifischen Drehimpuls abgeglichen. Die Apsidenradien sind a(1 ± e). |
| 31 | Dreikörperproblem (`threebody`) | Überarbeitet | Die dritte Potenz im Nenner entsteht aus inverser Quadratanziehung und normiertem Richtungsvektor. |
| 32 | N-Körper-System (`nbody`) | Überarbeitet | Glättungsradius und Schrittweite getrennt. Symplektische Integration garantiert keine exakte Energieerhaltung. |
| 33 | Lagrange-Punkte (`lagrange`) | Überarbeitet | Gradient und Potentialwert unterschieden. Lineare Stabilität setzt 27μ(1 − μ) < 1 voraus. [Sicardy](https://lesia.obspm.fr/perso/bruno-sicardy/biblio/biblio/Sicardy_Gascheau_CelMec10.pdf) |
| 34 | Periheldrehung (`precession`) | Beibehalten | Das dimensionslose s ergibt einen Zusatzwinkel von 2πs/(1 − s). Der Regler ist selbst kein Winkel. |
| 35 | Hohmann & Swing-by (`hohmann`) | Überarbeitet | Beide Geschwindigkeitsänderungen mit der Vis-Viva-Gleichung für die höhere Zielbahn geprüft. |
| 36 | Roche-Grenze (`roche`) | Überarbeitet | Die einfache Abschätzung ergibt die Kubikwurzel aus 2 als Vorfaktor. Die Flüssigkeitsgrenze braucht ein eigenes Modell. [Gezeiten](https://cosmos.phy.tufts.edu/cosmicfrontier/endnotes.html) |
| 37 | Raumzeit-Geodäten (`geodesics`) | Überarbeitet | Photonensphäre als Potentialmaximum abgeleitet. Der Ablenkwinkel sinkt im schwachen Feld bei größerem b. |
| 38 | Kerr & Frame-Dragging (`kerr`) | Überarbeitet | Dimensionslosen Spin und Kerr-Längenparameter getrennt. [Kerr-Geometrie](https://www.astro.sunysb.edu/lattimer/AST390/gr_kerr.pdf#page=29) |
| 39 | Akkretionsscheibe (`accretion`) | Überarbeitet | Temperaturgesetz auf den dünnen, stationären Außenbereich eingeschränkt. Spektralindex beim Dopplerfaktor definiert. |
| 40 | Gravitationswellen (`gravwaves`) | Überarbeitet | Laufzeit, TT-Projektion und relative Dehnung der beiden Messachsen ergänzt. [Quadrupolformel](https://arxiv.org/pdf/1610.08803#page=14) |
| 41 | SL-Verschmelzung (`bhmerger`) | Überarbeitet | Potenz −3/8 aus Energieverlust und Kepler-Gesetz geprüft. Kein Fortsetzen durch die Verschmelzung. |
| 42 | Zeitdilatation (`timedilation`) | Beibehalten | Für r = 1,5 und rₛ = 1,3 ergeben 10 Zeiteinheiten etwa 3,65 Eigenzeiteinheiten. Nur für ruhende Uhren außerhalb des Horizonts. |
| 43 | Saturnringe & Lücken (`saturnrings`) | Überarbeitet | Mimas beeinflusst den äußeren B-Ring. Die gesamte Teilung ist kein leergeräumtes Band. [NASA](https://science.nasa.gov/resource/musical-rings-2/) |
| 44 | Retrograde Schleife (`retrograde`) | Überarbeitet | Ein Vorzeichenwechsel der scheinbaren Winkelbewegung ergibt in strenger Ebenengeometrie noch keine Schleife. |
| 45 | Finsternis & Mondphasen (`eclipse`) | Überarbeitet | Die Strahlensatzlänge gilt ab Mondmitte. Totale und ringförmige Bedeckung nach Beobachterlage getrennt. |
| 46 | Spiralgalaxie (`galaxy`) | Überarbeitet | Logarithmische Form und mögliche Dichtewellenerklärung getrennt. Die Form allein legt die Dynamik nicht fest. |
| 47 | Galaxienbildung (`galaxyform`) | Überarbeitet | Spezifischer und gesamter Drehimpuls getrennt. Die Kollapszeit hat die Dimension einer Zeit. |
| 48 | Galaxienkollision (`galaxymerge`) | Überarbeitet | Die Reibungsformel setzt eine Hintergrundverteilung voraus. Die vereinfachte Skalierung hält deren Faktor fest. [Chandrasekhar](https://articles.adsabs.harvard.edu/pdf/1943ApJ....97..255C) |
| 49 | Dunkle Materie (NFW) (`darkmatter`) | Beibehalten | Für konstantes v ergibt sich M(r) ∝ r unter Kugelsymmetrie. Das gilt im untersuchten Radienbereich. |
| 50 | Plummer-Sternhaufen (`plummer`) | Überarbeitet | Potential als Ansatz gekennzeichnet und Dichte durch den radialen Laplace-Operator überprüft. |
| 51 | Voronoi-Netz (`voronoi`) | Überarbeitet | Die Abstandsdifferenz liefert eine Ebene. Kosmische Filamente sind eine Anwendung der Analogie. |
| 52 | Kosm. Inflation (`inflation`) | Überarbeitet | Die Zahl der e-Faltungen ist HΔt bei konstantem H. Keine feste Dauer ohne Modellparameter. |
| 53 | Kosm. Expansion (`expansion`) | Überarbeitet | Hubble-Gesetz für mitbewegte Orte abgeleitet. Die Rotverschiebung bezieht sich auf die ausgesandte Wellenlänge. |
| 54 | ΛCDM / Big Crunch / Rip (`friedmann`) | Überarbeitet | Der Skalenfaktor multipliziert räumliche Abstände. Gleichheit zweier Beiträge zu H² und Beschleunigungswechsel sind verschieden. |
| 55 | Lichtkegel-Diagramm (`spacetime`) | Beibehalten | Vorzeichenkonvention und zeitliche Orientierung geprüft. Lichtkegel im Bild mit zwei Raumachsen. |
| 56 | Hintergrundstrahlung (`cmb`) | Überarbeitet | Die Winkelskala 180°/ℓ ist eine Näherung für ℓ > 0. Das Temperaturmuster ist eine Modellkarte. |
| 57 | Pulsar (`pulsar`) | Überarbeitet | Dipolleistung aus der zweiten Zeitableitung des Moments. Sichtbarkeit braucht zusätzlich einen Schnitt mit der Blickrichtung. [Dipolstrahlung](https://www.physics.smu.edu/cooley/phy3368/lectures/150401_lecture.pdf#page=13) |
| 58 | Supernova (Sedov) (`supernova`) | Überarbeitet | Dimension der fünften Wurzel geprüft. Der numerische Vorfaktor ist aus Einheiten allein nicht bestimmbar. |
| 59 | Pulsation & RV (`pulsation`) | Überarbeitet | Radiale Grundschwingung und zeitliche Ableitung konsistent formuliert. Die Schwingungsursache wird nicht simuliert. |
| 60 | Planck-Strahlung (`planck`) | Überarbeitet | Strahldichte und Ausstrahlung unterscheiden sich um den Winkelfaktor π. [Schwarzkörperstrahlung](https://openstax.org/books/university-physics-volume-3/pages/6-1-blackbody-radiation) |
| 61 | HR-Diagramm (3D) (`hrd`) | Überarbeitet | Radius aus L und effektiver Temperatur abgeleitet. Kein allgemeingültiger Exponent der Masse-Leuchtkraft-Beziehung. |
| 62 | Spektrallinien (`gaussian`) | Beibehalten | Gaußprofil mit fester Einzelamplitude geprüft. Im Abstand σ fällt der Wert auf etwa 60,65 %. |
| 63 | Strahlungstransport (`montecarlo`) | Überarbeitet | Ideale Exponentialverteilung von der begrenzten Zufallsstrecke der Szene getrennt. Schrittzahl und Zeit haben verschiedene Einheiten. |
| 64 | Analemma & Präzession (`analemma`) | Überarbeitet | Deklination und lokale Sonnenhöhe getrennt. Form der Schleife hängt von Neigung und Exzentrizität ab. |
| 65 | Lichtkurven-FFT (`lightcurve`) | Überarbeitet | Die Szene summiert Harmonische mit simuliertem Rauschen. Transittiefe ist eine gesonderte geometrische Anwendung. |
| 66 | Parker-Spirale (`parker`) | Überarbeitet | Winkelversatz vom momentanen Fußpunkt mit Vorzeichen und Startwert r₀ angegeben. |
| 67 | Vektorfelder (`vectorfield`) | Überarbeitet | Dipolfeld über das Verhältnis der Komponenten integriert. Der Längenparameter bezeichnet den Äquatorabstand. |
| 68 | Alfvén-Wellen (`alfven`) | Überarbeitet | Wellengeschwindigkeit aus der linearen Querbewegung im homogenen Magnetfeld gewonnen. |
| 69 | Kelvin-Helmholtz (`kelvinhelmholtz`) | Überarbeitet | Dichtegewichtete Advektion und lineares Wachstum getrennt. [MIT zu Grenzflächen](https://ocw.mit.edu/courses/18-357-interfacial-phenomena-fall-2010/04759cfc15c79928ca9f72a18b3864dd_MIT18_357F10_lec_all.pdf#page=59) |
| 70 | Koronaler Auswurf (`cme`) | Überarbeitet | Ideale Flusserhaltung gilt nicht im Rekonnexionsgebiet. Magnetosonische Schwelle für eine schnelle Stoßwelle präzisiert. |
| 71 | Wasserstoff-Orbitale (`orbitals`) | Überarbeitet | Radiale Knoten und reelle Winkelknoten getrennt. Komplexe Phasenfaktoren erzeugen keine azimutalen Nullstellen. |
| 72 | s-Orbital (l = 0) (`orbital_s`) | Überarbeitet | Punktdichte und radiale Wahrscheinlichkeitsdichte r²∣R∣² getrennt. [Wasserstoff](https://www1.udel.edu/pchem/C444/spLectures/04222008a.pdf#page=1) |
| 73 | p-Orbital (l = 1) (`orbital_p`) | Überarbeitet | Reelle Keulen als Linearkombinationen der komplexen Basisfunktionen ausgewiesen. |
| 74 | d-Orbital (l = 2) (`orbital_d`) | Überarbeitet | Beide Kegelwinkel und ein Beispiel mit zwei Knotenebenen geprüft. |
| 75 | f-Orbital (l = 3) (`orbital_f`) | Überarbeitet | Die drei Winkelknoten der reellen Basis von zusätzlichen radialen Knoten getrennt. |
| 76 | Doppelspalt (`doubleslit`) | Überarbeitet | Fernfeld, kohärente Beleuchtung und Grenzwert der sinc-Funktion benannt. [OpenStax](https://openstax.org/books/university-physics-volume-3/pages/3-1-youngs-double-slit-interference) |
| 77 | Bloch-Kugel (`bloch`) | Überarbeitet | Polarwinkel bestimmt die z-Wahrscheinlichkeit. An den Polen ist die Phase ohne Einfluss auf den Zustand. |
| 78 | Quanten-Tunneln (`tunneling`) | Überarbeitet | Beide Exponentialterme in der Barriere beibehalten. Die dicke Barriere liefert eine asymptotische Skalierung. [MIT](https://www.ocw.mit.edu/courses/8-06-quantum-physics-iii-spring-2018/bf207c35150e1f5d93ef05d4664f406d_MIT8_06S18ch3.pdf#page=19) |
| 79 | Protein-Faltung (`protein`) | Überarbeitet | Aus 3,6 Schritten je Runde folgen 100° pro Schritt. Den Drehwinkel von den Rückgratwinkeln getrennt. |
| 80 | Zellteilung (`mitosis`) | Überarbeitet | Abstand und Mittelpunkt als kinematische Größen hergeleitet. Keine Garantie einer fehlerfreien Zellteilung. |
| 81 | Aktionspotenzial (`axon`) | Überarbeitet | Kapazitive Strombilanz und räumliche Ausbreitung getrennt. Schwellenwerte sind nicht universell. |
| 82 | Bravais-Gitter (`bravais`) | Überarbeitet | Geteilte Zellpositionen ergeben 1, 2 und 4 Gitterpunkte. Abstandsformel auf kubische Geometrie eingeschränkt. |
| 83 | Buckyball & Graphen (`buckyball`) | Beibehalten | Eulerbilanz und Doppelzählung ergeben 12 Fünfecke, bei 60 Ecken außerdem 90 Kanten und 20 Sechsecke. |
| 84 | 3D-Quasikristall (`quasicrystal`) | Überarbeitet | Das Auswahlfenster wirkt auf den inneren Projektionsvektor. Die Punktmenge allein definiert noch keine Kachelung. |
| 85 | Linear 2D (`linear2d`) | Beibehalten | Konstante Steigung durch Kürzen bei Δx ≠ 0 geprüft. Die freie Funktion kann von der Grundform abweichen. |
| 86 | Exponentiell 2D (`exponential2d`) | Überarbeitet | Anfangswert ergänzt, Nulllösung und Halbwertszeit bei negativer Rate berücksichtigt. |
| 87 | Funktionsplotter (`plotter2d`) | Überarbeitet | Differenzenquotient und bestimmtes Integral auf ihre Voraussetzungen geprüft. Bei einem Knick kann der zentrale Quotient täuschen. |
| 88 | Eulersche Formel (`euler2d`) | Beibehalten | Gerade und ungerade Taylor-Terme ergeben Real- und Imaginärteil. Für π ergibt sich −1. |
| 89 | Fibonacci (`fibonacci`) | Beibehalten | Flächenskalierung und goldenen Drehwinkel geprüft. Gerundete 137,5° entsprechen 55/144 einer Runde. |
| 90 | Parabel 2D (`parabola2d`) | Überarbeitet | Nullstelle der Ableitung vom Scheitel der Ausgangsfunktion getrennt. Sonderfall a = 0 und Vorzeichen der Diskriminante geprüft. |
| 91 | Fourier (`fourier`) | Überarbeitet | Phasen und Mittelwert unterschieden. Die endliche Summe approximiert allgemeinere periodische Kurven. |
| 92 | Bahnresonanzen (`resonance`) | Überarbeitet | Umlaufverhältnis und dynamische Resonanz getrennt. 3:2 Umläufe entsprechen 2:3 Perioden. |
| 93 | Lorenz (`lorenz`) | Überarbeitet | Negative Divergenz und Chaos sind verschieden. Die lineare Instabilitätsschwelle hängt von σ und β ab. [Lorenz-System](https://www.math.toronto.edu/kzhang/teaching/courses/mat332-2022/_8-lorenz-system/) |

## Visuelle Zuordnung und Reproduzierbarkeit

Die [Schrittmarkierungen](../src/patterns/lessonMarkers.ts) verwenden modellbezogene Punkte oder die [Zuordnungstabelle](../src/patterns/visualLessons.ts). Manche Markierungen folgen einem Objekt oder einem ausgewählten Teilchen. Andere bezeichnen eine Region, etwa ein Feld, eine Wolke oder eine Symmetrie. Eine Regionsmarkierung ist kein Messpunkt. Die [Formelverknüpfungen](../src/patterns/formulaLinks.ts) zeigen je nach Größe auch Strecken und Flächen. In der Kurvendiskussion hängen die verfügbaren Zeichen von den eingeschalteten Analysewerkzeugen ab. Fibonacci hat eine eigene Samenfolge.

Mit `npm run check` im Projektordner werden unter anderem die [Inhaltsprüfungen](../tests/foundation.mjs) und die [Geometrietests](../tests/wireframe.mjs) ausgeführt. Diese prüfen Daten, Beispielwerte, Zuordnungen und endliche Koordinaten. Sie ersetzen weder eine Sichtprüfung in beliebigen Kamerastellungen noch eine Prüfung durch Lernende.
