import type { PatternId } from './schema';

// Keep this catalog in the lazy learning views, outside the renderer.
export const learningGoals: Record<PatternId, { goal: string; prior: string; limit: string }> = {
  nautilus: {
    goal: 'Vergleiche, um welchen Faktor der Radius pro Windung wächst.',
    prior: 'Faktoren und Verhältnisse',
    limit: 'Eine echte Schale wächst nur näherungsweise wie diese Spirale.',
  },
  rose: {
    goal: 'Bestimme aus der Blattzahl den Winkel zwischen zwei Spitzen.',
    prior: 'Vollwinkel von 360°',
    limit: 'Alle Blätter sind idealisiert und gleichmäßig verteilt.',
  },
  lsystem: {
    goal: 'Erkläre, wie aus einer wiederholten Abzweigung eine Baumkrone entsteht.',
    prior: 'Winkel und Verkleinerung',
    limit: 'Die Regeln berücksichtigen weder Licht noch das Gewicht der Äste.',
  },
  barnsley: {
    goal: 'Unterscheide zufällige Einzelpunkte von der Form des ganzen Farns.',
    prior: 'Verkleinern und Verschieben',
    limit: 'Die Abbildungen erzeugen eine Punktwolke und simulieren kein Pflanzenwachstum.',
  },
  helix: {
    goal: 'Bestimme den Höhengewinn pro Windung bei fester Gesamthöhe.',
    prior: 'Höhe durch Rundenzahl teilen',
    limit: 'Die Schraubenlinie hat hier eine gleichmäßige Steigung.',
  },
  piRoll: {
    goal: 'Prüfe durch Abrollen, ob der Durchmesser das Verhältnis U/D verändert.',
    prior: 'Umfang und Durchmesser',
    limit: 'Der Weg entspricht nur beim Rollen ohne Rutschen dem Umfang.',
  },
  pi: {
    goal: 'Grenze π mit einem inneren und einem äußeren Vieleck ein.',
    prior: 'Kreisumfang und Brüche',
    limit: 'Endlich viele Seiten liefern Schranken. Dezimalwerte sind gerundet.',
  },
  piArea: {
    goal: 'Setze Kreissektoren zu einer Figur zusammen und begründe A = πr².',
    prior: 'Rechteckfläche und Kreisumfang',
    limit: 'Bei endlich vielen Sektoren bleiben die Ränder gebogen.',
  },
  ulam: {
    goal: 'Finde Primzahlmuster auf Diagonalen und prüfe sie in einem größeren Ausschnitt.',
    prior: 'Primzahlen und Quadratzahlen',
    limit: 'Ein endlicher Ausschnitt beweist keine Regel für die ganze Spirale.',
  },
  sieve: {
    goal: 'Begründe, welche Primteiler zum Sieben bis N ausreichen.',
    prior: 'Teiler und Quadratzahlen',
    limit: 'Die letzte nötige Siebstufe hängt von der gewählten Obergrenze ab.',
  },
  blockSeries: {
    goal: 'Unterscheide unendliche Summen mit fester Grenze von solchen, die ohne Ende wachsen.',
    prior: 'Brüche und Potenzen',
    limit: 'Gezeigt werden höchstens 2.000 Blöcke. Ob eine Grenze existiert, zeigt erst der Beweis.',
  },
  zeta: {
    goal: 'Beschreibe, was eine Nullstelle der Zeta-Funktion in diesem Bild bedeutet.',
    prior: 'Komplexe Zahlen als Punkte',
    limit: 'Das Modell zeigt nur t bis 60. Ein Bild kann die Riemannsche Vermutung nicht beweisen.',
  },
  conformal: {
    goal: 'Erkläre, was eine Abbildung der Ebene verändert und was sie erhält.',
    prior: 'Koordinaten und Winkel',
    limit: 'Gezeigt wird nur ein Fenster um den Nullpunkt. Was weiter außen landet, wird abgeschnitten.',
  },
  primeCount: {
    goal: 'Erkenne an den Teilern, wann die Primzahlzählung um eins steigt.',
    prior: 'Teiler positiver ganzer Zahlen',
    limit: 'Eine glatte Näherung kann die einzelnen Sprünge nicht vorhersagen.',
  },
  fibSphere: {
    goal: 'Vergleiche die Punktabstände am Äquator und in Polnähe.',
    prior: 'Kugel und Breitenkreise',
    limit: 'Die Fibonacci-Verteilung ist annähernd gleichmäßig. Die Abstände sind nicht alle exakt gleich.',
  },
  growth: {
    goal: 'Vergleiche festen Zuwachs, Wachstum um einen Faktor und Sättigung.',
    prior: 'Prozentrechnung',
    limit: 'Die Sättigungsgrenze ist im Modell vorgegeben und bleibt konstant.',
  },
  rossler: {
    goal: 'Erkläre, wann der Faktor x − c den Anstieg von z begünstigt.',
    prior: 'Vorzeichen und Änderungsraten',
    limit: 'Der Faktor ist nur ein Teil der Gleichung für z. Sein Vorzeichen allein bestimmt die Bewegung nicht.',
  },
  aizawa: {
    goal: 'Untersuche, wie der Abstand zur Drehachse die Höhenänderung beeinflusst.',
    prior: 'Pythagoras und Vorzeichen',
    limit: 'Auch wenn ein einzelner Term verschwindet, können die anderen Terme den Punkt bewegen.',
  },
  pendulum: {
    goal: 'Vergleiche die Dauer kleiner Schwingungen bei verschiedener Schwerkraft.',
    prior: 'Länge und Zeit',
    limit: 'Die einfache Pendelformel gilt nur näherungsweise für kleine Winkel eines Einzelpendels.',
  },
  mandelbrot: {
    goal: 'Prüfe, wie die Zahl der Rechenschritte die Einordnung von Randpunkten verändert.',
    prior: 'Wiederholtes Quadrieren',
    limit: 'Ein Punkt, der bis zur letzten Iteration nicht entkommt, kann später noch entkommen.',
  },
  cosmicfractal: {
    goal: 'Erkenne, wie aus Gruppen und Untergruppen eine räumliche Hierarchie entsteht.',
    prior: 'Potenzen und Maßstab',
    limit: 'Die endlich vielen Stufen bilden eine Beispielstruktur und keine Vermessung des Kosmos.',
  },
  wave: {
    goal: 'Unterscheide die Höhe einer Welle vom Abstand ihrer Berge.',
    prior: 'Strecken und Schwingungen',
    limit: 'Die gezeigte Höhe ist eine Auslenkung, keine Bahn eines mitreisenden Teilchens.',
  },
  chladni: {
    goal: 'Prüfe, ob stärkere Auslenkung bei gleicher Schwingungsform die Knoten verschiebt.',
    prior: 'Überlagerung von Wellen',
    limit: 'Das Muster hängt auch von Form, Befestigung und Schwingungsart der Platte ab.',
  },
  lissajous: {
    goal: 'Zähle, wie oft jede Koordinate während eines Umlaufs schwingt.',
    prior: 'Sinus und Perioden',
    limit: 'Ein Schnitt im Bild muss kein Treffpunkt im Raum sein.',
  },
  spirograph: {
    goal: 'Erkläre, wie der Abstand des Stifts zur Radmitte die Spur verändert.',
    prior: 'Kreise und Radien',
    limit: 'Das kleine Rad rollt idealisiert ohne Schlupf.',
  },
  torusknot: {
    goal: 'Unterscheide die Windungen der Mittellinie von der Dicke des Fadens.',
    prior: 'Umläufe und gemeinsame Teiler',
    limit: 'Bei großer Dicke kann sich die Hülle überschneiden, auch wenn die Mittellinie getrennt bleibt.',
  },
  mobius: {
    goal: 'Verfolge eine Kante und bestimme, wie viele Seiten das Band hat.',
    prior: 'Halbe und ganze Drehungen',
    limit: 'Das mathematische Band hat keine Materialdicke.',
  },
  klein: {
    goal: 'Unterscheide eine sichtbare Durchdringung von einer Verbindung auf der Fläche.',
    prior: 'Räumliche Vorstellung',
    limit: 'Die geschlossene Kleinsche Flasche lässt sich in drei Dimensionen nur mit Selbstschnitt zeigen.',
  },
  tesseract: {
    goal: 'Erkenne, welche sichtbaren Änderungen aus der Projektion einer Drehung stammen.',
    prior: 'Würfel und räumliche Projektion',
    limit: 'Projizierte Kantenlängen können sich ändern, obwohl die ursprünglichen Kanten gleich lang bleiben.',
  },
  hyperboloid: {
    goal: 'Erkläre, wie gerade Stäbe gemeinsam eine gekrümmte Fläche beschreiben.',
    prior: 'Geraden und Kreisradien',
    limit: 'Ein endlicher Satz von Stäben zeigt nur ausgewählte Linien der Fläche.',
  },
  superformula: {
    goal: 'Verbinde die Symmetrie eines Musters mit dem Winkel zwischen Wiederholungen.',
    prior: 'Kreiswinkel und Potenzen',
    limit: 'Die tatsächliche Kontur hängt auch von den Exponenten und Achsenfaktoren ab.',
  },
  platonic: {
    goal: 'Ordne Flächen, Ecken und Kanten der regelmäßigen Körper einander zu.',
    prior: 'Vielecke und Innenwinkel',
    limit: 'Die Zählregeln beziehen sich auf den geschlossenen Körper vor dem Auseinanderziehen.',
  },
  kepler: {
    goal: 'Verbinde die Form einer Umlaufbahn mit der wechselnden Geschwindigkeit.',
    prior: 'Kreis, Ellipse und Fläche',
    limit: 'Die Keplerbahn vernachlässigt Störungen durch weitere Körper.',
  },
  threebody: {
    goal: 'Untersuche, wie eine kleine Änderung am Start die drei Bahnen beeinflusst.',
    prior: 'Kräfte als Pfeile',
    limit: 'Die berechneten Bahnen sind zeitlich begrenzte numerische Näherungen.',
  },
  nbody: {
    goal: 'Zähle die paarweisen Anziehungen und erkläre, warum ihre Zahl so schnell wächst.',
    prior: 'Paare zählen',
    limit: 'Die Glättung verändert die Anziehung bei sehr kleinen Abständen.',
  },
  lagrange: {
    goal: 'Beurteile die Lage der Gleichgewichtspunkte im mitdrehenden Bezugssystem.',
    prior: 'Schwerpunkt und Kreisbewegung',
    limit: 'Der kleine Begleiter beeinflusst die beiden Hauptkörper in dieser Näherung nicht.',
  },
  precession: {
    goal: 'Miss, wie weit sich die Richtung des sonnennächsten Punkts pro Umlauf verschiebt.',
    prior: 'Winkel und volle Runden',
    limit: 'Der Drehfaktor stellt die Verschiebung vereinfacht dar. Er ist keine Messung einer realen Planetenbahn.',
  },
  hohmann: {
    goal: 'Bestimme die Größe der Transferellipse aus Start- und Zielradius.',
    prior: 'Kreis und Ellipse',
    limit: 'Der ideale Transfer verbindet Kreisbahnen in derselben Ebene durch zwei kurze Geschwindigkeitsänderungen.',
  },
  roche: {
    goal: 'Erkläre, warum die unterschiedliche Anziehung einen Mond auseinanderziehen kann.',
    prior: 'Abstand und Anziehung',
    limit: 'Die kritische Entfernung hängt auch von Materialfestigkeit und innerem Aufbau ab.',
  },
  geodesics: {
    goal: 'Vergleiche die Ablenkung von Licht bei gleicher Annäherung und unterschiedlicher Masse.',
    prior: 'Winkel und Verhältnisse',
    limit: 'Die einfache Formel für kleine Ablenkungen gilt nur im schwachen Gravitationsfeld.',
  },
  kerr: {
    goal: 'Unterscheide die Mitdrehung der Raumzeit von der Größe des Horizonts.',
    prior: 'Drehrichtung und Quadratwurzel',
    limit: 'Die gezeichneten Flächen sind Anschauungshilfen für ein idealisiertes rotierendes schwarzes Loch.',
  },
  accretion: {
    goal: 'Trenne die sichtbare Dicke der Scheibe von ihrem radialen Temperaturverlauf.',
    prior: 'Radius und Temperatur',
    limit: 'Die einfache Temperaturregel gilt für eine dünne Scheibe fern vom Innenrand.',
  },
  gravwaves: {
    goal: 'Beschreibe die gegensinnige Dehnung zweier senkrechter Durchmesser.',
    prior: 'Relative Längenänderung',
    limit: 'Die Verformung ist stark vergrößert. Die Plusrichtung hängt von der gewählten Orientierung ab.',
  },
  bhmerger: {
    goal: 'Verbinde die Annäherung der Körper mit kürzeren Abständen zwischen Wellenbergen.',
    prior: 'Periodendauer und Frequenz',
    limit: 'Das Potenzgesetz für die Frequenz gilt nur während der Annäherung, nicht während der gesamten Verschmelzung.',
  },
  timedilation: {
    goal: 'Vergleiche die verstrichene Zeit ruhender Uhren bei verschiedener Entfernung zur Masse.',
    prior: 'Zeitverhältnisse und Wurzeln',
    limit: 'Die Formel gilt für ruhende Uhren außerhalb des Horizonts einer kugelsymmetrischen, nicht rotierenden Masse.',
  },
  saturnrings: {
    goal: 'Unterscheide die Breite einer Ringlücke von der Umlaufbewegung einzelner Teilchen.',
    prior: 'Radien und Umlaufzeiten',
    limit: 'Die Lücke ist vorgegeben. Ihre Entstehung durch Monde wird hier nicht berechnet.',
  },
  retrograde: {
    goal: 'Erkläre eine scheinbare Rückwärtsbewegung durch den Wechsel der Blickrichtung.',
    prior: 'Relative Bewegung',
    limit: 'Der Planet selbst kehrt seine Umlaufrichtung bei der Schleife nicht um.',
  },
  eclipse: {
    goal: 'Prüfe, wie die Bahnneigung bestimmt, ob ein Schatten die Erde trifft.',
    prior: 'Sichtlinien und ähnliche Dreiecke',
    limit: 'Größen und Entfernungen dienen der Übersicht. Daraus lassen sich keine Finsternistermine ableiten.',
  },
  galaxy: {
    goal: 'Unterscheide den Winkel zwischen Spiralarmen von der Krümmung eines einzelnen Arms.',
    prior: 'Winkel und Wachstumsfaktoren',
    limit: 'Die Spirale beschreibt eine Form. Einzelne Sterne müssen ihr nicht als Bahn folgen.',
  },
  galaxyform: {
    goal: 'Erkläre, wie beim Zusammenziehen einer Wolke die mittlere Dichte wächst.',
    prior: 'Kugelvolumen und Dichte',
    limit: 'Die einfache Kollapszeit vernachlässigt unter anderem Druck und Rotation.',
  },
  galaxymerge: {
    goal: 'Untersuche, wie eine Begegnung Zentren und äußere Sterne unterschiedlich beeinflusst.',
    prior: 'Anziehung und Abstand',
    limit: 'Die Darstellung verfolgt ausgewählte Punkte und löst keine einzelnen Sternkollisionen auf.',
  },
  darkmatter: {
    goal: 'Prüfe, wie zusätzliche eingeschlossene Masse die Geschwindigkeit äußerer Sterne verändert.',
    prior: 'Kreisbewegung und Quadratwurzel',
    limit: 'Die Beziehung zwischen eingeschlossener Masse und Geschwindigkeit setzt hier Kugelsymmetrie voraus.',
  },
  plummer: {
    goal: 'Vergleiche die zentrale Konzentration gleich schwerer Sternhaufen.',
    prior: 'Masse, Radius und Dichte',
    limit: 'Das Plummer-Profil ist ein glattes kugelsymmetrisches Modell.',
  },
  voronoi: {
    goal: 'Bestimme, welches Zentrum einem Punkt am nächsten liegt und wo die Zellgrenzen verlaufen.',
    prior: 'Abstände vergleichen',
    limit: 'Die Zellen folgen der gewählten Abstandsregel und dem Rand des Ausschnitts.',
  },
  inflation: {
    goal: 'Rechne die Zahl der e-Faltungen in einen Wachstumsfaktor um.',
    prior: 'Exponentialfunktion',
    limit: 'Die exponentielle Näherung verwendet eine konstante Expansionsrate H.',
  },
  expansion: {
    goal: 'Verbinde das Wachstum von Abständen mit der Dehnung von Lichtwellen.',
    prior: 'Verhältnisse und Potenzen',
    limit: 'Die Skalierung betrifft mitbewegte Abstände. Gebundene Systeme wachsen nicht einfach mit.',
  },
  friedmann: {
    goal: 'Vergleiche den Verlauf des Skalenfaktors mit und ohne dunkle Energie.',
    prior: 'Steigung und Krümmung eines Graphen',
    limit: 'Das Beispiel mit a ∝ t^(2/3) setzt ein flaches, reines Materieuniversum voraus. ΩΛ = 0 allein genügt dafür nicht.',
  },
  spacetime: {
    goal: 'Ordne Ereignisse danach ein, ob ein Lichtsignal sie erreichen kann.',
    prior: 'Weg, Zeit und Geschwindigkeit',
    limit: 'Der Kegel zeigt zwei Raumrichtungen und eine Zeitachse. Das Rechenbeispiel nutzt eine einzelne Raumrichtung.',
  },
  cmb: {
    goal: 'Verbinde den Grad ℓ mit der Größe von Strukturen auf einer Himmelskarte.',
    prior: 'Winkel und Temperaturdifferenzen',
    limit: 'Die Farben verstärken geringe Temperaturunterschiede. Das Muster ist eine Modellkarte.',
  },
  pulsar: {
    goal: 'Verbinde die Richtung des Strahlenkegels mit dem beobachteten Puls.',
    prior: 'Drehachse und Umlaufzeit',
    limit: 'Ein Puls ist nur sichtbar, wenn der Strahl die Blickrichtung trifft.',
  },
  supernova: {
    goal: 'Vergleiche, wie die Energie die Ausbreitung der Stoßfront beeinflusst.',
    prior: 'Bewegungsenergie und Radius',
    limit: 'Freie Expansion und die spätere energieerhaltende Stoßwelle folgen unterschiedlichen Zeitgesetzen.',
  },
  pulsation: {
    goal: 'Bestimme aus aufeinanderfolgenden Maxima die Schwingungsdauer.',
    prior: 'Zeitintervalle zählen',
    limit: 'Reale Sterne können mehrere Schwingungen gleichzeitig zeigen.',
  },
  planck: {
    goal: 'Sage voraus, wohin das Strahlungsmaximum bei Erwärmung wandert.',
    prior: 'Wellenlänge und Kelvin',
    limit: 'Verglichen wird die Strahlung pro Wellenlängenintervall eines idealen schwarzen Körpers.',
  },
  hrd: {
    goal: 'Erkläre die Lage eines Sterns mit Temperatur, Größe und Leuchtkraft.',
    prior: 'Flächen und Potenzen',
    limit: 'Die Punktwolke zeigt eine Auswahl von Sternen und keine zeitliche Bahn eines einzelnen Sterns.',
  },
  gaussian: {
    goal: 'Unterscheide die Breite einer Spektrallinie von der Lage ihres Maximums.',
    prior: 'Abstand zur Linienmitte',
    limit: 'Die Einzelamplitude bleibt im Vergleich fest. Die Fläche unter der Linie ist daher nicht auf eins normiert.',
  },
  montecarlo: {
    goal: 'Vergleiche einzelne zufällige Lichtwege mit ihrer mittleren Länge.',
    prior: 'Mittelwert und Wahrscheinlichkeit',
    limit: 'Eine einzelne Flugstrecke muss dem Erwartungswert nicht nahekommen.',
  },
  analemma: {
    goal: 'Verbinde die Achsneigung der Erde mit der Ausdehnung der Sonnenschleife.',
    prior: 'Jahreslauf und Winkel',
    limit: 'Für den Vergleich bleiben Standort und mittlere Sonnenzeit fest.',
  },
  lightcurve: {
    goal: 'Unterscheide wiederkehrende Helligkeitseinbrüche von Messrauschen.',
    prior: 'Prozentwerte und Kreisflächen',
    limit: 'Die einfache Tiefenformel setzt eine gleichmäßig helle Sternscheibe und vollständigen Eintritt voraus.',
  },
  parker: {
    goal: 'Vergleiche die Windungen des Magnetfelds bei unterschiedlicher Sonnendrehung.',
    prior: 'Geschwindigkeit und Umlaufzeit',
    limit: 'Der Wind wird als radial und gleichmäßig angenommen.',
  },
  vectorfield: {
    goal: 'Erkenne die Richtung eines Dipols am Verlauf seiner Feldlinien.',
    prior: 'Pfeile und Raumrichtungen',
    limit: 'Feldlinien geben Richtungen an. Ihre gezeichnete Anzahl ist keine direkte Messung der Stärke.',
  },
  alfven: {
    goal: 'Erkläre, wie die magnetische Spannung die Ausbreitung einer Störung verändert.',
    prior: 'Geschwindigkeit und Dichte',
    limit: 'Die Wellengeschwindigkeit beschreibt die Ausbreitung einer Störung, nicht die Reise eines einzelnen Teilchens.',
  },
  kelvinhelmholtz: {
    goal: 'Verbinde die Anzahl der Wirbel mit ihrer Wellenlänge an einer Grenzfläche.',
    prior: 'Länge und Geschwindigkeitsdifferenz',
    limit: 'Die einfache Wachstumsrate vernachlässigt Reibung und Oberflächenspannung.',
  },
  cme: {
    goal: 'Unterscheide die Verdrillung des Felds von der Ausdehnung der Wolke.',
    prior: 'Windungen und Querschnitt',
    limit: 'Die Feldlinien zeigen eine vereinfachte Geometrie und keine Vorhersage eines Sonnensturms.',
  },
  orbitals: {
    goal: 'Ordne einer Hauptquantenzahl die möglichen Orbitalformen zu.',
    prior: 'Wahrscheinlichkeit und ganze Zahlen',
    limit: 'Die Wolke beschreibt die räumliche Verteilung eines Elektrons im Wasserstoffmodell, keine Umlaufbahn.',
  },
  orbital_s: {
    goal: 'Unterscheide kugelförmige Knoten von der äußeren Begrenzung der Darstellung.',
    prior: 'Radius und Wahrscheinlichkeitsdichte',
    limit: 'Eine gezeichnete Außenfläche ist keine feste Grenze für den Aufenthaltsort.',
  },
  orbital_p: {
    goal: 'Finde die Knotenebene zwischen den beiden Keulen eines p-Orbitals.',
    prior: 'Achsen und Ebenen',
    limit: 'Die Orientierung hängt von der gewählten p-Form ab. Die Keulen sind keine zwei Elektronen.',
  },
  orbital_d: {
    goal: 'Vergleiche die Form mit Ring mit einer vierlappigen d-Form.',
    prior: 'Winkel und Vorzeichen',
    limit: 'Die dargestellten reellen Formen hängen von der gewählten Kombination der Zustände ab.',
  },
  orbital_f: {
    goal: 'Unterscheide radiale Knoten von den richtungsabhängigen Knoten eines f-Orbitals.',
    prior: 'Kugelradien und Winkel',
    limit: 'Die Formel mit cos θ beschreibt nur die rotationssymmetrische f-Form.',
  },
  doubleslit: {
    goal: 'Erkläre die Abstände der hellen Streifen durch die Überlagerung zweier Wellen.',
    prior: 'Wellenberge und Wegunterschied',
    limit: 'Das einfache Streifenmodell setzt kohärente Beiträge voraus. Die Spaltbreite beeinflusst zusätzlich die Helligkeit.',
  },
  bloch: {
    goal: 'Prüfe, welche Drehung die Chance für eine Null bei einer Messung entlang z verändert.',
    prior: 'Winkel und Prozentwerte',
    limit: 'Die Kugeloberfläche beschreibt reine Zustände eines einzelnen Qubits. Ein einzelner Messausgang bleibt bei 50 % offen.',
  },
  tunneling: {
    goal: 'Vergleiche die Übertragung durch gleich hohe Barrieren verschiedener Breite.',
    prior: 'Exponentieller Abfall',
    limit: 'Der einfache Exponentialfaktor ist eine Näherung für dicke Barrieren bei Energie unterhalb der Barriere.',
  },
  protein: {
    goal: 'Unterscheide eine Helix von einem gefalteten Blatt am Verlauf der Kette.',
    prior: 'Schraubenlinien und Winkel',
    limit: 'Der Übergang veranschaulicht zwei Formen. Er berechnet keinen realen Faltungsweg.',
  },
  mitosis: {
    goal: 'Verfolge, wie sich die Schwesterchromatiden auf zwei Gruppen verteilen.',
    prior: 'Abstand und Bewegung',
    limit: 'Die Zeichnung vereinfacht Zellaufbau und Kräfte. Die Phasen sind schematisch angeordnet.',
  },
  axon: {
    goal: 'Unterscheide den Abstand der Schnürringe von der Geschwindigkeit eines Signals.',
    prior: 'Weg und Zeit',
    limit: 'Aus der gezeichneten Anzahl der Ringe allein lässt sich keine reale Leitungsgeschwindigkeit bestimmen.',
  },
  bravais: {
    goal: 'Finde die Gitterpunkte einer Elementarzelle und wiederhole die Zelle im Raum.',
    prior: 'Koordinaten und Verschiebungen',
    limit: 'Gitterpunkte beschreiben periodische Positionen. Sie können jeweils für eine ganze Atomgruppe stehen.',
  },
  buckyball: {
    goal: 'Vergleiche die Flächen eines geschlossenen Käfigs mit einer ebenen Schicht.',
    prior: 'Ecken, Kanten und Flächen',
    limit: 'Die Zählregel für den geschlossenen Käfig gilt nicht direkt für eine offene Schicht.',
  },
  quasicrystal: {
    goal: 'Unterscheide geordnete Richtungen von einer periodischen Wiederholung.',
    prior: 'Drehung und Verschiebung',
    limit: 'Ein kleiner Ausschnitt allein beweist keine Aperiodizität.',
  },
  linear2d: {
    goal: 'Lies die Steigung als Höhenänderung pro Schritt nach rechts ab.',
    prior: 'Koordinaten und Vorzeichen',
    limit: 'Die Steigung ist nur bei einer Geraden über den ganzen Bereich konstant.',
  },
  exponential2d: {
    goal: 'Erkläre, wie das Vorzeichen der Rate Wachstum oder Abnahme bestimmt.',
    prior: 'Potenzen und Faktoren',
    limit: 'Die Aussage über Wachstum und Abnahme setzt einen positiven Startwert und eine konstante Rate voraus.',
  },
  plotter2d: {
    goal: 'Erkläre, wie aus der Steigung einer Sekante die Tangentensteigung entsteht.',
    prior: 'Koordinaten und Steigungsdreieck',
    limit: 'Der Versuch verwendet sin(x) im Bogenmaß. Eine einseitige Annäherung allein beweist keine Differenzierbarkeit.',
  },
  euler2d: {
    goal: 'Ordne einer Drehung die Koordinaten auf dem Einheitskreis zu.',
    prior: 'Sinus, Kosinus und komplexe Zahlen',
    limit: 'Die Kreisbewegung mit Radius eins gilt für den Faktor exp(iθ) bei reellem θ.',
  },
  fibonacci: {
    goal: 'Erkläre anhand der Drehwinkel, wann die Kerne Speichen bilden.',
    prior: 'Winkel und ganze Umdrehungen',
    limit: '137,5° ist gerundet. Echte Pflanzen weichen vom idealen Goldenen Winkel ab.',
  },
  parabola2d: {
    goal: 'Bestimme am Vorzeichen des Vorfaktors, ob der Scheitel ein Hoch- oder Tiefpunkt ist.',
    prior: 'Quadrate und Vorzeichen',
    limit: 'Bei Vorfaktor null bleibt eine konstante Funktion ohne eindeutigen Scheitel.',
  },
  fourier: {
    goal: 'Unterscheide die Höhe einer Welle von der Form durch zusätzliche Teilschwingungen.',
    prior: 'Schwingungen und Addition',
    limit: 'Eine endliche Zahl von Teiltönen kann eine vorgegebene Kurve oft nur annähern.',
  },
  resonance: {
    goal: 'Finde den ersten gemeinsamen Rückkehrzeitpunkt zweier Umläufe.',
    prior: 'Vielfache und Zeitverhältnisse',
    limit: 'Ein gemeinsamer Startpunkt in der Animation allein beweist keine dynamisch stabile Resonanz.',
  },
  lorenz: {
    goal: 'Unterscheide die Wirkung eines geänderten Parameters von der eines geänderten Startpunkts.',
    prior: 'Koordinaten und Änderungsraten',
    limit: 'Die beiden äußeren Gleichgewichtspunkte existieren bei positiven σ und β erst für ρ > 1.',
  },
};
