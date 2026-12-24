import type { PatternId } from './schema';

// Das erste Feld beantwortet die Leitfrage. Das zweite lenkt den Blick auf eine
// Beobachtung am Modell, ohne die Antwort des Experiments vorwegzunehmen.
export const LESSONS = {
  fibonacci: [
    'Stell dir vor, du legst einen Kern nach dem anderen aus. Für jeden neuen Kern drehst du dich ein Stück und gehst etwas weiter nach außen. Bei ungefähr 137,5° landen die Kerne oft in den Lücken. Unser Auge verbindet nahe Kerne zu Spiralen, die sich in beide Richtungen winden.',
    'Schau von oben auf die Blüte. Folge einer Reihe nach außen und wechsle dann die Richtung. Wie verändert sich das Muster bei einem kleinen Dreh am Winkelregler?',
  ],
  fibSphere: [
    'Die Fibonacci-Kugel überträgt den Goldenen Winkel von der flachen Sonnenblume in den dreidimensionalen Raum. Jede Höhenstufe yᵢ teilt die Kugeloberfläche in flächengleiche Streifen; der Goldene Winkel verhindert dabei Speichen und Pol-Ballungen.',
    'Vergleiche die Gleichmäßigkeit in der Mitte der Kugel mit den Polen, während du den Regler langsam von Fibonacci auf Polargitter schiebst.',
  ],
  nautilus: [
    'Die Schale wächst an ihrer Öffnung. In der Modellspirale nimmt der Abstand zur Mitte nach jeder Runde um denselben Anteil zu. Deshalb sieht eine vergrößerte innere Windung aus wie die nächste äußere.',
    'Vergleiche den Abstand zweier Windungen innen und außen. Der Wachstumsfaktor bestimmt, wie weit sich die Spirale pro Runde öffnet. Echte Schalen weichen davon ab.',
  ],
  rose: [
    'Ein Blatt füllt einen Teil des Kreises. Wiederholt sich seine Form nach 60°, passen sechs Blätter in eine Runde. Kleinere Winkel lassen Platz für mehr Blätter.',
    'Betrachte nur die Spitzen der äußersten Schicht. Mit der Verdrehung kannst du die nächste Schicht gegen sie versetzen.',
  ],
  lsystem: [
    'An einer Astspitze entstehen kürzere Zweige. Jeder neue Zweig folgt wieder derselben Bauanleitung. Nach wenigen Wiederholungen hat der Baum viele Spitzen, die selbst wie kleine Bäume aussehen.',
    'Stelle zuerst nur zwei Generationen ein. Erhöhe die Zahl schrittweise und suche an einem kleinen Zweig den Aufbau des ganzen Baums.',
  ],
  barnsley: [
    'Ein Würfel entscheidet bei jedem Punkt, welche Rechenregel als Nächstes gilt. Die Regeln verkleinern, drehen und verschieben den bisherigen Punkt. Sie lenken die vielen Zufallsschritte immer wieder in dieselben Blattbereiche.',
    'Suche die kleinen Kopien des Farns entlang der Mittelachse. Vergleiche die großen Umrisse und die feinsten Spitzen bei verschiedener Punktzahl.',
  ],
  helix: [
    'Stell dir eine Leiter vor, deren Enden du gegeneinander verdrehst. Die beiden Holme winden sich um eine gemeinsame Achse. Bei der DNA verbinden Basenpaare die Stränge wie Sprossen.',
    'Folge einem Strang eine Runde lang und achte darauf, wie weit er dabei steigt. Der Abstand der beiden Stränge ist entlang des Umfangs ungleich.',
  ],
  piRoll: [
    'Zeichne auf einem Fahrradreifen unten einen Punkt an und rolle den Reifen genau eine Runde weit. Auf der Straße entsteht eine gerade Strecke: Sie ist exakt so lang wie der Kreisumfang. Legst du den Durchmesser daneben, passt er dreimal hinein – und es bleibt ein kleines goldenes Stück von rund 0,1416 Durchmessern übrig.',
    'Verändere den Durchmesser D. Was ändert sich an der abgerollten Strecke U, und was bleibt beim Verhältnis U geteilt durch D gleich?',
  ],
  pi: [
    'Zieh ein regelmäßiges Vieleck in den Kreis hinein und ein zweites außen herum. Der wahre Kreis liegt immer sicher dazwischen: sein Umfang ist größer als der des inneren Vielecks und kleiner als der des äußeren. Verdoppelst du die Eckenzahl, rücken beide Grenzen wie eine Zange dichter an π heran.',
    'Schalte das Einzelsegment ein und erhöhe die Eckenzahl von 6 auf 24 und 96. Achte auf der Zahlengerade darunter, wie schnell sich das eingeschlossene Band schließt.',
  ],
  piArea: [
    'Zerschneide den Kreis in abwechselnd gefärbte Kuchenstücke und lege sie verzahnt nebeneinander. Je feiner die Schnitte werden, desto mehr ähnelt die Figur einem Rechteck. Im Grenzfall ist es einen Radius hoch und einen halben Umfang (π·r) breit. Daraus folgt die Fläche A = π·r². Im zweiten Modus schätzen Zufallspunkte im Viertelquadrat den Flächenanteil π/4.',
    'Vergleiche im Kuchenstücke-Modus 8 Stücke mit 48 Stücken. Wechsle dann in den Modus 1 (Viertelquadrat) und beobachte, wie sich 4 · Treffer / Gesamt langsam bei π einpendelt.',
  ],
  ulam: [
    'Schreibe die Zahlen in einer eckigen Spirale auf und markiere jede Primzahl. Auf einer Diagonalen wachsen die Zahlen nach einer festen Regel. Manche dieser Folgen haben selten kleine Teiler. Dort häufen sich die Markierungen.',
    'Verfolge eine helle Diagonale über mehrere Runden. Suche auch die Lücken. Selbst eine auffällige Reihe kann zusammengesetzte Zahlen enthalten.',
  ],
  sieve: [
    'Starte mit allen Zahlen von 2 bis N. Die erste ungestrichene Zahl ist prim – streiche danach alle ihre Vielfachen weg und wiederhole das bis zur Wurzel √N. Alle Zahlen, die am Ende noch oben stehen, haben keinen echten Teiler und sind garantiert prim.',
    'Achte beim Schritt zu p = 3, 5 und 7 darauf, dass die farbige Welle erst bei p² neue Zahlen erwischt: Kleinere Vielfache wurden schon vorher ausgesiebt.',
  ],
  blockSeries: [
    'Du stapelst Blöcke. Der erste ist 1 hoch, der zweite nur noch ein Viertel, der dritte ein Neuntel. Obwohl du nie aufhörst, wird der Turm nie höher als etwa 1,64.',
    'Beobachte den Spalt zwischen dem Turm und der türkisfarbenen Decke. Er wird mit jedem Block kleiner. Stelle danach s auf 1 und erhöhe die Zahl der Blöcke. Jetzt gibt es keine Decke mehr.',
  ],
  zeta: [
    'Stell dir einen Zeiger vor, der sich dreht und dabei länger und kürzer wird. Während t wächst, wandert er nach vorn und seine Spitze zeichnet eine Bahn. Manchmal schrumpft er genau auf null.',
    'Schau entlang der Achse, dann siehst du die Schleifen übereinander. Fast alle laufen durch denselben Punkt in der Mitte. Verschiebe danach σ ein wenig und beobachte, wie sich dort eine Lücke öffnet.',
  ],
  conformal: [
    'Stell dir ein Gitter auf einem Gummituch vor. Die Abbildung schickt jeden Punkt an einen neuen Platz. Große Formen verbiegen sich dabei, sehr kleine Stücke werden nur gedreht und vergrößert.',
    'Folge einer orangefarbenen Dreiecksseite bis zur Ecke. Die Seiten werden krumm, der Winkel an der Ecke bleibt 60°. Suche danach zwei Gitterlinien, die sich im Bild kreuzen.',
  ],
  primeCount: [
    'Im Vordergrund zeigt jede Säule die Teileranzahl d(n) der jeweiligen Zahl – gefärbt nach ihrem kleinsten Primfaktor. Primzahlen sind leicht zu erkennen: Sie haben genau zwei Teiler und leuchten als schlanke Spitzen. Dahinter wächst die Primzahl-Treppe π(x) und folgt dem Primzahlsatz x / ln(x) sowie Li(x).',
    'Setze den Messpunkt n zum Beispiel auf 60 oder 120 und vergleiche die vielen Teiler-Bögen direkt mit einer benachbarten Primzahl wie 59 oder 113.',
  ],
  growth: [
    'Eine Gerade legt pro Zeitschritt denselben Betrag zu. Bei exponentiellem Wachstum kommt immer derselbe Anteil des aktuellen Werts dazu. So kann selbst ein kleiner Anfangswert jede ansteigende Gerade überholen. Wann das passiert, hängt von den Startwerten und den Raten ab.',
    'Vergleiche die Kurven kurz nach dem Start. Welche flachen später ab? Nur ein Teil der Kurven hat eine natürliche Obergrenze. Die Szene begrenzt zusätzlich die Zeichenhöhe.',
  ],
  linear2d: [
    'Die Steigung sagt dir, wie weit die Gerade nach oben oder unten führt, wenn du einen Schritt nach rechts gehst. Sie bleibt überall gleich. Der zweite Wert bestimmt, wo die Gerade die senkrechte Achse trifft.',
    'Ziehe einmal am Schnittpunkt mit der y-Achse und einmal am anderen Griff. Vergleiche Verschieben und Kippen. Die Herleitung bezieht sich auf die lineare Grundform.',
  ],
  exponential2d: [
    'Bei jedem Schritt nach rechts wird der Wert mit derselben Zahl multipliziert. Ein Faktor über eins lässt ihn wachsen. Zwischen null und eins schrumpft er. Bei eins bleibt er gleich.',
    'Teste eine positive Rate, null und eine negative Rate. Achte auf den Wert bei x = 0. Für die Herleitung gilt die exponentielle Grundform.',
  ],
  parabola2d: [
    'Eine Parabel ist vollständig durch ihren Scheitelpunkt und ihre Öffnung beschrieben. Verschiebst du den Scheitelpunkt, wandern Symmetrieachse und Extrempunkt exakt mit.',
    'Ziehe den Scheitelpunkt über die x-Achse und beobachte, wann aus zwei Nullstellen eine doppelte Berührung oder gar keine reelle Nullstelle wird.',
  ],
  plotter2d: [
    'Eine Sekante verbindet zwei Kurvenpunkte. Rückt der zweite zum ersten, nähert sich die Gerade bei einer glatten Kurve der Tangente. Deren Steigung ist die Ableitung an dieser Stelle.',
    'Vergleiche bei sin(x) die Sekanten ab dem Ursprung für h = 2 und h = 0,25. Achte auf die Steigung m. Mit h = 0 blendest du die Sekante aus.',
  ],
  euler2d: [
    'Ein Zeiger dreht sich gleichmäßig im Kreis. Seine Spitze steigt, wird in der Höhe immer langsamer und sinkt wieder. Zeichnest du die Höhe über der Zeit auf, bekommst du eine Sinuswelle.',
    'Halte die Bewegung an und ziehe die Spitze auf dem Kreis. Suche die beiden Stellen, an denen ihre Höhe null ist.',
  ],
  lorenz: [
    'Zwei fast gleiche Startpunkte können lange dicht beieinander bleiben und dann auf verschiedene Schleifen geraten. Dieselbe Regel lenkt beide Bahnen. Winzige Unterschiede werden dabei so stark vergrößert, dass eine lange Vorhersage schwierig wird.',
    'Verfolge die Bahn dort, wo sie zwischen den beiden Flügeln wechselt. Der Regler ρ verändert die Regel selbst. Das ist ein anderer Versuch als der Vergleich zweier Startpunkte.',
  ],
  rossler: [
    'Die Bahn dreht viele Runden und steigt an einer Stelle steil an. Beim Zurückfallen landet sie etwas weiter innen oder außen. Dieser Unterschied kann sich von Runde zu Runde vergrößern.',
    'Drehe die Ansicht zur Seite. Wo verlässt die Bahn den flachen Teil der Spirale und wo kehrt sie zurück?',
  ],
  aizawa: [
    'Eine Bahn kann schwer vorhersehbar sein und trotzdem Grenzen haben. Im gezeigten Bereich lenken die Regeln die Bahn immer wieder zurück, während benachbarte Wege auseinanderlaufen können.',
    'Suche den Unterschied zwischen der schmalen Mitte und den weit ausschwingenden äußeren Schleifen. Wie reagieren sie auf denselben Regler?',
  ],
  pendulum: [
    'Jedes der beiden Pendel bewegt den Aufhängepunkt oder die Belastung des anderen. So tauschen sie Energie aus. Bei großen Ausschlägen kann eine kleine Änderung am Start schon bald zu ganz anderen Überschlägen führen.',
    'Ziehe das untere Gewicht erst wenig und dann weit zur Seite. Beobachte, wie der obere Arm darauf reagiert.',
  ],
  mandelbrot: [
    'Jeder Punkt steht für eine Zahl, mit der dieselbe Rechnung immer wieder ausgeführt wird. Bei manchen Punkten bleiben die Ergebnisse begrenzt, bei anderen wachsen sie davon. Am Rand liegen beide Fälle sehr dicht beisammen.',
    'Stelle den Julia-Anteil auf null. Beobachte die feinen Buchten, während du mehr Rechenschritte zulässt. Ein endlicher Test kann eine späte Flucht übersehen.',
  ],
  cosmicfractal: [
    'Eine Gruppe aus Punkten wird aus kleineren Gruppen aufgebaut. Jede sieht der großen ähnlich. Wiederholst du die Anordnung, taucht dieselbe Form auf mehreren Größenstufen auf.',
    'Suche in einer äußeren Gruppe die Anordnung der ganzen Figur. Das Modell wiederholt eine Regel exakt. Im Weltall reicht diese Ähnlichkeit nur über bestimmte Skalen.',
  ],
  wave: [
    'Treffen zwei Wellenberge zusammen, addieren sich ihre Höhen. Trifft ein Berg auf ein gleich tiefes Tal, heben sie sich an dieser Stelle auf. So entstehen abwechselnd bewegte und ruhige Bereiche.',
    'Folge einem Wellenberg vom Zentrum nach außen. Achte auf die Richtungen, in denen die Fläche fast ruhig bleibt.',
  ],
  fourier: [
    'Ein Sinus hat runde Spitzen. Addierst du schnellere Schwingungen in passenden Stärken, werden die Spitzen flacher und die Übergänge steiler. Für ein ideales Rechteck brauchst du unendlich viele solcher Wellen.',
    'Vergleiche die Vorgaben Sinus und Rechteck. Achte besonders auf die kleinen Überschwinger neben den steilen Kanten.',
  ],
  chladni: [
    'Wo die Platte kräftig schwingt, werden Sandkörner weggeschleudert. An fast ruhigen Stellen bleiben sie liegen. Diese Stellen bilden Linien, die man Knotenlinien nennt.',
    'Verändere die beiden Schwingungszahlen einzeln und verfolge eine Kreuzung der Linien. Vergleiche das danach mit einer Änderung der Stärke.',
  ],
  lissajous: [
    'Stell dir zwei Schaukeln vor. Wenn die eine genau drei Runden macht, während die andere vier schafft, starten sie danach gemeinsam von vorn. Ihre überlagerte Spur schließt sich. In der räumlichen Ansicht muss auch die dritte Schwingung dazu passen.',
    'Stelle kleine ganze Frequenzen ein. Schau entlang einer Achse und drehe die Figur dann zur Seite, um die dritte Schwingung zu sehen.',
  ],
  spirograph: [
    'Ein kleines Rad rollt in einem großen Kreis. Der Stift dreht sich dabei um die Mitte des kleinen Rads, während diese selbst im Kreis läuft. Beide Bewegungen zusammen zeichnen die Blütenform.',
    'Beobachte die Bahn der Radmitte und die des Stifts getrennt. Wann landet der Stift wieder genau am Anfang?',
  ],
  torusknot: [
    'Der Faden läuft um einen Ring und zugleich um dessen Schlauch. Haben die beiden Windungszahlen keinen gemeinsamen Teiler außer eins, durchläuft er das ganze Muster in einem Zug.',
    'Probiere 2 und 3, dann 4 und 6. Im zweiten Fall fährt die einzelne Modellkurve ihren Weg mehrfach ab. Für ein vollständiges mehrteiliges Muster bräuchte man weitere Stränge.',
  ],
  mobius: [
    'Verdrehe einen Papierstreifen um eine halbe Runde und klebe die Enden zusammen. Ein Stift kann nun von der vermeintlichen Vorderseite auf die Rückseite gelangen, ohne den Rand zu überqueren.',
    'Folge einer Kante einmal um das Band. Prüfe bei verschiedenen Drehzahlen, ob du danach wieder an derselben Stelle der Kante bist.',
  ],
  klein: [
    'Stell dir vor, du führst den Hals einer Flasche durch ihre Wand und verbindest ihn mit dem Boden. Folgst du der Fläche, kommst du von innen nach außen, ohne über einen Rand zu gehen.',
    'Suche die Stelle, an der der Hals durch die Wand geht. Die Kreuzung entsteht bei der Darstellung in drei Dimensionen. Auf der mathematischen Fläche gibt es dort keine Abzweigung.',
  ],
  tesseract: [
    'Ein Würfel wirft einen flachen Schatten. Ebenso lässt sich ein vierdimensionaler Würfel auf unseren Raum abbilden. Dabei wirken zwei seiner Würfel wie ineinander geschachtelt. Ihre Ecken sind miteinander verbunden.',
    'Verfolge eine Verbindungskante beim Drehen. Ihre sichtbare Länge ändert sich durch die Projektion, obwohl alle Kanten im Original gleich lang sind.',
  ],
  hyperboloid: [
    'Verbinde zwei gleich große Ringe mit geraden Stäben und verdrehe die Ringe gegeneinander. Die Stäbe verlaufen schräg und kommen sich in der Mitte näher. Zusammen zeichnen sie eine gekrümmte Taille.',
    'Schau zuerst genau entlang eines Stabs. Wechsle dann zur Seitenansicht und vergleiche die Silhouette mit dem geraden Stab.',
  ],
  superformula: [
    'Ein Kreis hat in jeder Richtung denselben Radius. Wenn der Radius beim Drehen regelmäßig wächst und schrumpft, entstehen Spitzen und Täler. Wie oft sich das wiederholt, bestimmt die Symmetrie.',
    'Verändere zuerst nur die Symmetrie und anschließend einen Exponenten. Unterscheide die Zahl der Spitzen von ihrer Schärfe.',
  ],
  platonic: [
    'Wenn alle Flächen gleiche regelmäßige Vielecke sind und an jeder Ecke dieselbe Zahl davon zusammentrifft, gibt es genau fünf konvexe Körper. Würfel und Tetraeder sind zwei davon.',
    'Wähle die einfachste Unterteilung. Zähle an einer Ecke die Flächen und überlege, ob noch eine weitere Fläche Platz hätte.',
  ],
  kepler: [
    'Denke dir eine Linie vom Stern zum Planeten. In gleichen Zeiten überstreicht sie gleich große Flächen. In Sternnähe ist die Linie kürzer. Der Planet muss dort in derselben Zeit einen längeren Weg zurücklegen.',
    'Verfolge die farbige Fläche beim Umlauf. Wo ist der Bogen am längsten? Vergleiche die Bewegung danach mit einer Kreisbahn.',
  ],
  threebody: [
    'Ein dritter Körper zieht an beiden anderen und wird selbst von ihnen abgelenkt. Jede neue Position ändert die Kräfte für alle drei. Manche Bahnen wiederholen sich, andere reagieren äußerst empfindlich auf kleine Störungen.',
    'Beobachte einen nahen Vorbeiflug. Wie verändern sich die Richtungen der beiden beteiligten Körper? Teste eine kleine Störung beim Start.',
  ],
  nbody: [
    'Jeder Körper zieht jeden anderen an. Für einen einzelnen Körper ergeben all diese Zugkräfte zusammen die Richtung, in die er beschleunigt. So können sich Gruppen bilden und einzelne Körper aus der Gruppe entkommen.',
    'Beginne mit drei Körpern. Füge weitere hinzu und überlege, wie viele neue gegenseitige Anziehungen mit jedem Körper dazukommen.',
  ],
  lagrange: [
    'Drehst du dich mit zwei umkreisenden Himmelskörpern mit, gibt es fünf besondere Orte. Dort passen die Anziehungskräfte genau zur gemeinsamen Drehung. Ein kleiner Satellit mit der richtigen Anfangsgeschwindigkeit kann seine relative Position halten.',
    'Suche die drei Punkte auf der Verbindungslinie und die beiden abseits davon. Ein Gleichgewicht kann schon durch eine kleine Störung verloren gehen.',
  ],
  resonance: [
    'Wenn ein Planet zweimal umläuft, während ein anderer dreimal umläuft, treffen sie sich regelmäßig in ähnlichen Stellungen. Ihre gegenseitigen Anziehungen können sich dann über viele Runden bemerkbar machen.',
    'Verfolge die Verbindung zwischen den Planeten. Suche den Moment, in dem sie wieder dieselbe Richtung und Länge hat.',
  ],
  precession: [
    'Eine ideale Ellipse um einen einzelnen Punkt bleibt gleich ausgerichtet. Zusätzliche Einflüsse wie andere Planeten oder die Krümmung der Raumzeit können die Bahn ein wenig weiterdrehen. So wandert der sonnennächste Punkt.',
    'Suche bei zwei aufeinanderfolgenden Runden die engste Annäherung. Der Regler verstärkt den Effekt und ist im Modell ein dimensionsloser Faktor.',
  ],
  hohmann: [
    'Ein erster Schub bringt die Sonde auf eine Ellipse, deren fernstes Ende die höhere Bahn berührt. Dort gibt ein zweiter Schub der Sonde die passende Geschwindigkeit für die neue Kreisbahn.',
    'Verfolge die halbe Ellipse und suche die beiden Berührpunkte. Die einfache Rechnung gilt für zwei Kreisbahnen in derselben Ebene.',
  ],
  roche: [
    'Der Planet zieht die nahe Seite eines Mondes stärker an als die ferne. Wird dieser Unterschied zu groß, kann er den Mond auseinanderziehen. Wo das geschieht, hängt unter anderem von Dichte und Festigkeit ab.',
    'Achte auf die lange Achse des Mondes beim Annähern. Die gezeigte Grenze ist ein Richtwert für einen idealisierten Körper.',
  ],
  geodesics: [
    'Masse verändert die Geometrie von Raum und Zeit. Licht folgt darin dem örtlich geradesten möglichen Weg. Aus der Ferne sehen wir deshalb, wie ein Lichtstrahl an einer Masse abbiegt.',
    'Vergleiche zwei Lichtwege mit unterschiedlichem Abstand zur Mitte. Die gekrümmte Fläche ist eine Zeichenhilfe für die Ablenkung.',
  ],
  kerr: [
    'Ein rotierendes Schwarzes Loch beeinflusst die Bewegungsrichtung naher Körper. In einer besonderen Zone außerhalb des Horizonts ist der Effekt so stark, dass dort nichts gegenüber fernen Sternen stillstehen kann.',
    'Vergleiche die Bahnen nahe der Mitte und weiter außen. Die Linien veranschaulichen das Mitdrehen der Raumzeit.',
  ],
  accretion: [
    'Im kreisenden Gas bewegen sich benachbarte Schichten verschieden schnell. Sie tauschen Drehimpuls aus. Gas kann nach innen wandern, dabei heiß werden und Licht aussenden. Das Licht erreicht uns von außerhalb des Horizonts.',
    'Drehe die Scheibe fast auf die Kante. Unterscheide die flache Gasscheibe von den schmalen Strahlen entlang der Drehachse.',
  ],
  gravwaves: [
    'Wenn zwei große Massen einander umkreisen, können Wellen durch die Raumzeit laufen. Beim Durchgang einer Welle ändern sich die Abstände zwischen frei schwebenden Körpern in zwei Richtungen gegensinnig.',
    'Vergleiche die Breite und Höhe des Punktrings nach einer halben Schwingung. Die winzigen echten Abstandsänderungen sind hier stark vergrößert.',
  ],
  bhmerger: [
    'Zwei Schwarze Löcher geben mit Gravitationswellen Energie ab. Ihre Bahn wird enger und ihre Umläufe werden schneller. Nach der Verschmelzung klingt die Schwingung des neuen Schwarzen Lochs ab.',
    'Folge dem Abstand der beiden Zentren und dem Abstand der Wellenberge. Der Zeitablauf ist zur Anschauung verkürzt.',
  ],
  timedilation: [
    'Zwei gleiche Uhren können unterschiedlich viel Zeit zählen. Vergleicht man eine ruhende Uhr nahe an einer Masse mit einer weit entfernten, vergehen nahe der Masse weniger Takte. Für jemanden direkt neben der Uhr tickt sie ganz normal.',
    'Vergleiche für dieselben 10 Sekunden in der Ferne die Zeit der innersten Uhr A bei Start und Ziel. Ihre Position bleibt gleich.',
  ],
  galaxy: [
    'Spiralarme können Bereiche sein, in denen sich Gas und Sterne vorübergehend häufen. Wie in einem Verkehrsstau wechseln die Beteiligten, während das Muster sichtbar bleibt. Junge helle Sterne machen viele Arme besonders auffällig.',
    'Folge einem Arm von innen nach außen. Im Modell ist seine geometrische Form vorgegeben. Die Sternentstehung wird dabei nicht berechnet.',
  ],
  galaxyform: [
    'Schwerkraft zieht eine Wolke aus Materie zusammen. Wenn sich das Gas anfangs schon etwas dreht und beim Abkühlen Energie verliert, kann daraus eine rotierende Scheibe entstehen.',
    'Vergleiche die Wolke von oben und von der Seite. Das Modell zeigt einen möglichen Übergang zur Scheibe in stark verkürzter Form.',
  ],
  galaxymerge: [
    'Die Schwerkraft jeder Galaxie zieht an der anderen. Dabei können lange Sternenschweife entstehen. Die Abstände zwischen einzelnen Sternen sind so groß, dass direkte Zusammenstöße selten sind.',
    'Behalte die beiden Zentren im Auge. Vergleiche ihre Bewegung mit der Form der äußeren Sternenschweife.',
  ],
  darkmatter: [
    'Viele Sterne weit außen kreisen schneller, als es die sichtbare Materie allein erwarten lässt. Zusätzliche unsichtbare Masse um die Galaxie kann die dafür nötige Anziehung erklären.',
    'Betrachte den äußeren Teil der Geschwindigkeitskurve. Vergleiche eine schwache und eine starke zusätzliche Massenhülle, den sogenannten Halo.',
  ],
  plummer: [
    'Schwerkraft hält den Sternhaufen zusammen. Viele seiner Sterne bewegen sich auf Bahnen im inneren Bereich. Im Plummer-Modell nimmt die Zahl der Sterne pro Raumvolumen nach außen immer weiter ab.',
    'Vergleiche gleich große Ausschnitte am Rand und in der Mitte. Durch die Projektion siehst du auch Sterne hintereinander.',
  ],
  voronoi: [
    'Stell dir mehrere Schulen auf einer Karte vor. Jeder Ort gehört zur nächstgelegenen Schule. Wo zwei Schulen gleich weit entfernt sind, verläuft eine Grenze. Im Raum entstehen auf dieselbe Weise Zellen.',
    'Suche eine gemeinsame Grenzfläche zweier Zellen. Überlege, wo die Grenze liegen müsste, wenn es nur diese zwei Zentren gäbe.',
  ],
  inflation: [
    'In einer frühen Phase könnte sich der Raum in winzigen, gleich langen Zeitabschnitten immer wieder um denselben Faktor ausgedehnt haben. Viele solcher Schritte vergrößern auch einen sehr kleinen Abstand gewaltig.',
    'Achte auf den Abstand zweier Punkte. Die Szene stellt Faktoren und Zeiten verkleinert dar. Sie ist eine Illustration eines möglichen frühen Universums.',
  ],
  expansion: [
    'Zeichne Punkte auf ein Gummiband und dehne es gleichmäßig. Zwischen weit entfernten Punkten liegen mehr mitwachsende Abschnitte. Daher nimmt ihr Abstand in derselben Zeit stärker zu.',
    'Wähle gedanklich irgendeinen Punkt als Ausgangsort. Vergleiche einen nahen und einen fernen Nachbarn. Dafür brauchst du keinen besonderen Mittelpunkt.',
  ],
  friedmann: [
    'Wie sich das Universum weiter ausdehnt, hängt davon ab, was es enthält. Materie bremst die Ausdehnung. Eine positive kosmologische Konstante kann sie auf lange Sicht beschleunigen.',
    'Vergleiche die Steigungen der Kurven spät im Verlauf. Ändere jeweils nur einen Anteil und achte darauf, ob der Anstieg steiler oder flacher wird.',
  ],
  spacetime: [
    'Licht legt in einer bestimmten Zeit nur eine bestimmte Strecke zurück. Alle Orte, die ein Lichtblitz jeweils erreicht, bilden zusammen den Rand des Lichtkegels. Langsamere Signale bleiben in seinem Inneren.',
    'Wähle einen Zeitpunkt oberhalb des Ursprungs. Vergleiche die Position des Beobachters mit dem Rand des Kegels zu genau dieser Zeit.',
  ],
  cmb: [
    'Sehr altes Licht erreicht uns heute aus allen Richtungen. Winzige Temperaturunterschiede darin enthalten Hinweise auf frühe Dichteschwankungen. Aus dichteren Regionen konnten später Galaxien wachsen.',
    'Vergleiche grobe und feine Flecken. Du siehst hier einen einzelnen mathematischen Musterbaustein mit verstärkten Farben. Eine gemessene Himmelskarte enthält viele davon.',
  ],
  pulsar: [
    'Ein rotierender Neutronenstern sendet Strahlung in schmalen Bündeln aus. Streicht ein Bündel bei jeder Umdrehung über die Erde, messen wir regelmäßige Pulse. Der Stern kann dabei durchgehend strahlen.',
    'Denke dir einen festen Beobachtungspunkt am Rand. Bei welchen Neigungen trifft ihn das Lichtbündel überhaupt?',
  ],
  supernova: [
    'Nach einer Sternexplosion rast Materie nach außen. Die Stoßwelle drückt Gas aus der Umgebung zusammen. Je mehr Gas sie mitnimmt, desto langsamer kann sie bei gleicher Gesamtenergie vorankommen.',
    'Verfolge die äußere Front und die feineren Fäden dahinter. Die Rechnung beschreibt eine Phase, in der die Welle kaum Energie durch Strahlung verliert.',
  ],
  pulsation: [
    'Ein pulsierender Stern dehnt sich aus und zieht sich wieder zusammen. Dabei ändern sich seine Temperatur und die Größe seiner leuchtenden Oberfläche. Beides beeinflusst die Helligkeit.',
    'Vergleiche aufeinanderfolgende größte Ausdehnungen. Achte beim Wechsel von Ausdehnung zu Zusammenziehen auf die Bewegungsrichtung der Oberfläche.',
  ],
  planck: [
    'Ein heißer Körper sendet viele Wellenlängen zugleich aus. Wird er heißer, wandert das Maximum der Strahlung pro Wellenlänge zu kürzeren Wellen. Aus rotem Glühen kann so weißes Licht werden.',
    'Suche den höchsten Punkt einer Kurve und lies seine Lage auf der Wellenlängenachse ab. Der Gipfel kann auch außerhalb des sichtbaren Lichts liegen.',
  ],
  hrd: [
    'Die Farbe eines Sterns verrät etwas über seine Oberflächentemperatur. Seine Leuchtkraft hängt auch von seiner Größe ab. Deshalb kann ein großer kühler Stern mehr Licht aussenden als ein kleiner heißer.',
    'Suche zwei Sterne ähnlicher Farbe mit unterschiedlicher Leuchtkraft. Vergleiche ihre Lage mit dem breiten Band der Hauptreihe.',
  ],
  gaussian: [
    'Atome im Gas bewegen sich unterschiedlich schnell auf uns zu oder von uns weg. Dadurch kommt ihr Licht bei leicht verschiedenen Wellenlängen an. Viele kleine Verschiebungen ergeben eine breite Linie.',
    'Verändere erst die Breite und dann die Verschiebung. Beobachte einmal den Abstand der Flanken und einmal die Lage des höchsten Punkts.',
  ],
  montecarlo: [
    'Ein Lichtteilchen kann in dichter Materie immer wieder gestreut werden. Jeder Schritt kann eine neue Richtung haben. Einzelne Wege sind zufällig, viele zusammen zeigen typische Strecken und Richtungen.',
    'Vergleiche die geraden Abschnitte zwischen zwei Richtungswechseln. Nutze mehrere Wege für den Vergleich, weil ein einzelner Weg täuschen kann.',
  ],
  saturnrings: [
    'Monde können Ringteilchen beim Umlaufen immer wieder an ähnlichen Stellen anziehen. Diese wiederholten kleinen Stöße verändern manche Bahnen. Dadurch können teilchenarme Bereiche entstehen.',
    'Schau entlang der Ringachse auf die dunkle Lücke. Ihre Breite wird hier vorgegeben. Die lange Entstehung durch viele Umläufe ist nicht simuliert.',
  ],
  retrograde: [
    'Beim Überholen scheint ein langsameres Auto neben dir nach hinten zu fahren. Ähnlich kann ein äußerer Planet vor dem Sternenhintergrund kurz rückwärts wandern, obwohl er seine Umlaufrichtung beibehält.',
    'Beobachte die Sichtlinie vom inneren zum äußeren Planeten. Wo wechselt ihre scheinbare Bewegung die Richtung?',
  ],
  eclipse: [
    'Die Mondbahn ist gegenüber der Erdbahn geneigt. Deshalb zieht der Mond bei Neumond meist etwas über oder unter der Sonne vorbei. Für eine Finsternis müssen die drei Körper genau genug auf einer Linie liegen.',
    'Drehe die Szene zur Seite. Wo kreuzt die Mondbahn die Ebene der Erdbahn? Beobachte die Lage des Schattens bei kleinerer Neigung.',
  ],
  analemma: [
    'Fotografierst du die Sonne ein Jahr lang täglich zur gleichen Uhrzeit, ändert sich ihre Höhe mit den Jahreszeiten. Erdachsenneigung und wechselndes Bahntempo verschieben sie auch seitlich. Zusammen zeichnen die beiden Bewegungen eine Acht.',
    'Vergleiche die obere und die untere Schleife. Verändere erst die Achsneigung und dann die Abweichung der Bahn von einem Kreis.',
  ],
  lightcurve: [
    'Eine Lichtkurve zeigt, wie hell der Stern zu verschiedenen Zeiten erscheint. Regelmäßig wiederkehrende Spitzen verraten die Grundperiode. Schnellere Schwingungen können die Form jeder Spitze verändern.',
    'Suche zwei passende Spitzen und vergleiche ihren Abstand mit dem Abstand der nächsten beiden. Senke das Rauschen, wenn die kleinen Zacken stören.',
  ],
  parker: [
    'Die Sonne dreht sich und bläst geladene Teilchen nach außen. Das mitgeführte Magnetfeld ist weiter draußen mit einer früheren Stellung der Sonne verbunden. So erhält die Feldlinie ihre Spiralform.',
    'Folge einer einzelnen Linie nach außen. Vergleiche die Wirkung einer schnelleren Rotation mit der eines schnelleren Sonnenwinds.',
  ],
  vectorfield: [
    'Ein Pfeil gibt an, in welche Richtung ein Feld an diesem Ort zeigt. Viele Pfeile zusammen machen ein räumliches Muster sichtbar. Hier gehören sie zu einem Feld mit zwei Polen.',
    'Folge den Pfeilen von einem Pol zum anderen. Eine Feldlinie fasst die lokalen Richtungen zusammen. Sie ist keine vorgezeichnete Bahn eines Teilchens.',
  ],
  alfven: [
    'In einem elektrisch leitenden Gas können sich Magnetfeld und Materie zusammen bewegen. Eine seitliche Störung wandert entlang des Felds, ähnlich einer Welle auf einer gespannten Saite.',
    'Verfolge einen Wellenberg entlang einer Feldlinie. Unterscheide die seitliche Auslenkung von der Richtung, in der sich die Welle ausbreitet.',
  ],
  kelvinhelmholtz: [
    'Zwei Schichten strömen verschieden schnell aneinander vorbei. Kleine Wellen an ihrer Grenze können wachsen, sich überschlagen und zu Wirbeln aufrollen. Solche Formen sieht man manchmal in Wolken.',
    'Suche die Übergänge zwischen benachbarten Wirbeln. Vergleiche die Anzahl der Wellen mit der Stärke ihrer Einrollung.',
  ],
  cme: [
    'In verdrehten Magnetfeldern der Sonne kann sich Energie sammeln. Wenn sich die Felder neu ordnen, kann diese Energie heißes, elektrisch geladenes Gas ins All schleudern.',
    'Folge dem aufsteigenden Bogen vom einen Ende zum anderen. Die Linien zeigen die Form des Magnetfelds in einer vereinfachten Momentaufnahme.',
  ],
  orbitals: [
    'Bei einer Ortsmessung findest du ein Elektron an einem einzelnen Ort. Wiederholst du die Messung an vielen gleich vorbereiteten Atomen, entsteht ein Muster. Dichtere Bereiche der Wolke stehen für eine größere Chance, das Elektron dort zu finden.',
    'Ändere die Hauptquantenzahl und dann die Form. Die Punkte stehen für mögliche Messergebnisse. Eine einzelne Punktfolge ist keine Flugbahn.',
  ],
  orbital_s: [
    'In einem s-Orbital zählt nur der Abstand zum Kern. In jeder Richtung ist die Wahrscheinlichkeit bei gleichem Abstand gleich groß. So entsteht eine kugelsymmetrische Wolke.',
    'Nutze den Ausschnitt, um ins Innere der Wolke zu schauen. Suche bei höheren Hauptquantenzahlen dünne kugelförmige Lücken.',
  ],
  orbital_p: [
    'Die beiden Lappen eines reellen p-Orbitals liegen auf verschiedenen Seiten einer Ebene durch den Kern. Auf dieser Ebene ist die Wellenfunktion null. Dort verschwindet auch die Wahrscheinlichkeitsdichte.',
    'Drehe die Wolke, bis du die Trennung von der Seite siehst. Achte beim Wechsel der Ausrichtung darauf, wie sich die Ebene mitdreht.',
  ],
  orbital_d: [
    'Die Wahrscheinlichkeit hängt hier stark von der Richtung ab. Flächen mit verschwindender Wahrscheinlichkeit teilen die Wolke. Je nach gewählter Form entstehen etwa vier Lappen oder zwei Lappen mit einem Ring.',
    'Vergleiche die Ansicht entlang der Hochachse mit der Seitenansicht. Die Farben unterscheiden die Vorzeichen der dargestellten reellen Wellenfunktion.',
  ],
  orbital_f: [
    'In einem f-Orbital gibt es drei Winkelknoten. Das sind Flächen durch den Kern, auf denen die Wellenfunktion verschwindet. Zwischen ihnen liegen die unterschiedlichen Bereiche der Wolke.',
    'Drehe die Form und suche Ebenen oder Kegelflächen zwischen den Lappen. Vergleiche sie mit den kugelförmigen Lücken bei einer höheren Hauptquantenzahl.',
  ],
  doubleslit: [
    'Beide Spalte lassen Wellen hindurch. Wo zwei Berge zusammen ankommen, verstärken sie sich. Wo Berg und Tal zusammentreffen, schwächen sie sich ab. Auf dem Schirm wechseln sich deshalb helle und dunkle Streifen ab.',
    'Behalte die Mitte des Schirms im Blick. Verändere den Abstand der Spalte und danach die Wellenlänge. Was bewegt die Streifen in entgegengesetzte Richtungen?',
  ],
  bloch: [
    'Ein Punkt auf der Kugel beschreibt den Zustand eines einzelnen idealen Qubits. Am Nordpol ergibt die Messung in der üblichen Basis sicher null, am Südpol sicher eins. Dazwischen sind beide Ergebnisse möglich.',
    'Beobachte den Zeiger bei verschiedenen Startwinkeln. Der Winkel vom Nordpol bestimmt die Wahrscheinlichkeit. Die Drehung um die Hochachse beschreibt eine relative Phase.',
  ],
  tunneling: [
    'In der Quantenphysik beschreibt eine Welle den Zustand des Teilchens. In einer zu hohen Barriere klingt diese Welle ab. Ist die Barriere dünn genug, bleibt dahinter noch eine Chance, das Teilchen zu finden.',
    'Lass die Energie unter der Höhe der Barriere. Vergleiche die Ausschläge vor und hinter der Wand bei zwei Breiten.',
  ],
  protein: [
    'Ein Protein besteht aus einer Kette von Bausteinen. Wechselwirkungen zwischen ihnen und mit der Umgebung begünstigen bestimmte Faltungen. Manche Abschnitte bilden Schrauben, andere legen sich wie ein Faltblatt nebeneinander.',
    'Verfolge die Kette vom Anfang bis zum Ende. Die Animation verbindet zwei typische Formen. Sie zeigt keinen berechneten zeitlichen Faltungsweg.',
  ],
  mitosis: [
    'Vor der Teilung wurde das Erbgut kopiert. In der Zelle richten sich die verdoppelten Chromosomen aus. Fasern bewegen die beiden Kopien zu entgegengesetzten Polen. So erhält jede Tochterzelle einen vollständigen Satz.',
    'Verfolge ein zusammengehöriges Paar von der Zellmitte bis zur Trennung. Achte auf die Richtung der Spindelfasern.',
  ],
  axon: [
    'Ein kurzer Spannungswechsel löst im nächsten Abschnitt der Nervenfaser einen neuen Spannungswechsel aus. Unter der isolierenden Hülle breitet sich das Signal bis zur nächsten Lücke aus. Dort wird der Impuls erneuert.',
    'Suche die Lücken zwischen den isolierten Bereichen. Beobachte, wo der nächste Abschnitt aufleuchtet, wenn der Impuls vorbeikommt.',
  ],
  bravais: [
    'Ein kleines räumliches Muster lässt sich entlang dreier Richtungen immer wieder verschieben. Passen die Kopien lückenlos aneinander, entsteht ein regelmäßiges Kristallgitter.',
    'Suche die kleinste wiederkehrende Anordnung. Achte beim Wechsel des Gittertyps auf die Ecken, die Flächenmitten und das Zentrum des Würfels.',
  ],
  buckyball: [
    'Sechsecke können eine flache Wabe bilden. Fügst du an passenden Stellen Fünfecke ein, krümmt sich das Netz. Beim kugelförmigen C₆₀-Käfig schließen sich zwölf Fünfecke und zwanzig Sechsecke wie bei einem klassischen Fußball.',
    'Suche an einem Eckpunkt die drei angrenzenden Kanten. Die Animation vergleicht zwei Kohlenstoffstrukturen. Sie stellt keine chemische Umwandlung dar.',
  ],
  quasicrystal: [
    'Ein Quasikristall kann klare Vorzugsrichtungen und regelmäßig geformte Teile haben. Trotzdem gibt es keine Verschiebung, die das ganze Muster in allen Einzelheiten wiederholt.',
    'Suche wiederkehrende Richtungen in verschiedenen Schalen. Unterscheide eine Drehung um die Mitte von einer Verschiebung des gesamten Musters.',
  ],
} satisfies Record<PatternId, [string, string]>;

