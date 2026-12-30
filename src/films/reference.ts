// Reale Sekunden im Player, normierte 30 Sekunden je parametrischer Szene.
type Lesson = [
  seconds: number,
  pause: number,
  simple: string,
  deep: string,
  hint: string,
  third?: string,
  thirdHint?: string,
];
export const lessons: Record<string, Lesson[]> = {
  bewegung: [
    [
      20,
      10,
      'Bleibt der Punkt stehen, läuft die Zeit trotzdem weiter.',
      'Die waagerechte Achse misst t in Sekunden, die senkrechte s in Metern. Bei konstantem s ist Δs/Δt = 0.',
      'Eine senkrechte Strecke würde mehrere Orte zur selben Zeit zeigen.',
      'Schräg nach oben',
      'Dann nähme der Ort weiter zu.',
    ],
    [
      24,
      13,
      'In jeder Sekunde kommt dieselbe Strecke hinzu.',
      'Bei s(t) = s₀ + vt ist Δs/Δt unabhängig vom Startort s₀ und von der Länge des Intervalls.',
      'Eine wachsende Geschwindigkeit würde die Gerade krümmen.',
      'Stillstand bei jeder Steigung',
      'Nur die Steigung null bedeutet Stillstand.',
    ],
    [
      28,
      16,
      'Vergleiche den Ort nach einer und nach zwei Sekunden.',
      'Für s(t) = k t² mit k = 1 m/s² gilt Δs = k(4 − 1) s². Die Beschleunigung ist 2k.',
      'Lies die beiden Höhen ab und bilde die Differenz.',
      'Vier Einheiten',
      'Vier ist der Endort. Wo hat das Intervall begonnen?',
    ],
    [
      24,
      14,
      'Nach jedem Schritt ist der neue Wert doppelt so groß.',
      'Mit Zeit in Sekunden lautet das Modell s(t) = 1 m · 2^(t/1 s). Die Differenzen wachsen ebenfalls exponentiell.',
      'Vergleiche die Zuwächse von 1 auf 2 und von 2 auf 4.',
      'Die Steigung',
      'Die Kurve wird mit wachsender Zeit steiler.',
    ],
    [
      34,
      19,
      'Die beiden Punkte begrenzen eine Fahrt. Wie schnell war sie im Mittel?',
      'Die Sekantensteigung ist der Differenzenquotient (s(t+h) − s(t))/h für h ≠ 0.',
      'Die Strecke ist nur die Höhe des Dreiecks. Teile durch seine Breite.',
      'Die Beschleunigung',
      'Dazu müsstest du zuerst die Änderung der Geschwindigkeit kennen.',
    ],
    [
      36,
      21,
      'Die zweite Markierung rückt näher. Was bleibt von der Steigung?',
      'Bei t = 1 gilt für die Zahlenwerte (2h + h²)/h = 2 + h. Erst nach dem Kürzen betrachten wir h → 0.',
      'Die Höhe bei t = 1 ist eins. Gesucht ist die Steigung.',
      '0',
      'Zähler und Nenner schrumpfen gemeinsam. Ihr Verhältnis muss nicht verschwinden.',
    ],
    [
      36,
      20,
      'Lies die drei Reihen an derselben Zeitmarke ab.',
      'Für s(t) = k t² folgen v(t) = 2kt und a(t) = 2k. Die Einheiten wechseln von m über m/s zu m/s².',
      'Die Ableitung einer Geraden beschreibt ihre konstante Steigung.',
      'Die Konstante 0',
      'Die Geschwindigkeit steigt. Nur eine waagerechte Gerade hätte Steigung null.',
    ],
    [
      38,
      23,
      'Die Fläche zeigt den zurückgelegten Weg. Wo begann die Fahrt?',
      'Bei v = 2t beträgt die linke Summe auf [0,1] für n Streifen 1 − 1/n. Das Integral ergibt die Ortsänderung, auch bei negativem v.',
      'Bei gleicher Geschwindigkeit können zwei Fahrten an verschiedenen Orten starten.',
      'Die Beschleunigung',
      'Auch aus der Beschleunigung allein folgt kein fester Ort.',
    ],
  ],
  quanten: [
    [
      21,
      12,
      'Der helle Punkt schwingt. Der Wellenberg zieht vorbei.',
      'Im Modell y = A sin(kx − ωt) läuft die Phase mit ω/k. Der markierte Punkt hat ein festes x.',
      'Beobachte nur den markierten Punkt und seine waagerechte Lage.',
    ],
    [
      25,
      14,
      'Viele Schwingungen treffen in der Mitte zusammen.',
      'Bei gleichem Abstand der Wellenzahlen vergrößern zusätzliche Paare die Bandbreite Δk. Das Hauptmaximum wird enger.',
      'Vergleiche die ersten Nullstellen links und rechts der Mitte.',
      'Gleiche Breite',
      'Die Schrittweite bleibt gleich, aber der gesamte Bereich wächst.',
    ],
    [
      38,
      21,
      'Zwei Wege treffen sich. Berg auf Tal kann die Welle auslöschen.',
      'Für gleiche Amplituden gilt I/Iₘₐₓ = cos²(π Δr/λ). Im Modell ist λ = 0,15 und die Entfernung zum Schirm 1,5.',
      'Bei einem halben Umlauf zeigt der zweite Zeiger in die Gegenrichtung.',
      'Halbe Intensität',
      'Ein halber Wellenzug ist eine Phasendifferenz von π, keine Halbierung der Intensität.',
    ],
    [
      34,
      20,
      'Ein Treffer ist ungewiss. Viele Treffer zeigen ein Muster.',
      'Wir ziehen die Treffer aus der normierten Intensität des vorigen Schirms. Die Häufigkeiten schwanken bei endlicher Stichprobe.',
      'Ein Muster vieler Ereignisse legt den nächsten Messort nicht fest.',
      'Eine feste Flugbahn',
      'Eine Messung auf dem Schirm zeichnet keine Bahn auf.',
    ],
    [
      26,
      15,
      'Auf dem Kugelnetz ist die Dichte überall gleich.',
      'Für das Wasserstoffatom im 1s-Zustand gilt ρ(r)/ρ(0) = exp(−2r/a₀). Der Schwellenwert bestimmt den Radius.',
      'Eine Bahn müsste die Abfolge der Orte in der Zeit festlegen.',
    ],
    [
      44,
      24,
      'Zwei Vorzeichen, zwei gleich große Beträge. Vergleiche +2 und −2.',
      'Für reelles ψ gilt |ψ|² = ψ². Der quadrierte Winkelanteil ist keine räumliche Isofläche. Diese verbindet Punkte gleicher voller Dichte.',
      'Rechne (−2) · (−2) und vergleiche mit 2 · 2.',
      'Es entsteht negative Dichte',
      'Eine Wahrscheinlichkeit kann nicht negativ werden.',
    ],
    [
      24,
      13,
      'Wo ein Faktor null ist, verschwindet das ganze Produkt.',
      'Der Winkelanteil des reellen dₓᵧ-Orbitals ist proportional zu xy/r². Seine Knotenebenen schneiden sich auf der z-Achse.',
      'Auch ein einziger Nullfaktor reicht aus.',
      'Bei x = y',
      'Für x = y = 1 bleibt das Produkt eins.',
    ],
    [
      22,
      12,
      'Jede Koordinatenebene trennt zwei Vorzeichen.',
      'Die Form xyz/r³ ist ein reeller Winkelanteil mit ℓ = 3. Für Wasserstoff muss n größer als ℓ sein.',
      'Acht bezeichnet die Raumteile. Zähle die trennenden Ebenen.',
      'Vier',
      'Nur x, y und z können als Faktoren verschwinden.',
    ],
    [
      34,
      20,
      'Ein Teil der Welle ist auch hinter der Barriere sichtbar.',
      'Für eine dicke Rechteckbarriere und E < V₀ fällt die Transmission näherungsweise wie exp(−2κL). Die Animation illustriert den Effekt.',
      'Die Amplitude sinkt beim Durchqueren der Barriere.',
      'Unveränderte Transmission',
      'Vergleiche zwei Breiten bei gleicher Höhe.',
    ],
    [
      32,
      18,
      'Am Äquator sind beide Messergebnisse gleich wahrscheinlich.',
      'P(0) = (1 + cos θ)/2. Der Azimut ändert die relative Phase, aber nicht die Messwahrscheinlichkeit in dieser Basis.',
      '100 Prozent gehören zum Nordpol.',
      '0 Prozent',
      'Null erhältst du am Südpol.',
    ],
  ],
  planeten: [
    [
      26,
      14,
      'Der innere Planet überholt seinen Nachbarn.',
      'Für eine gemeinsame Zentralmasse gilt T₂/T₁ = (a₂/a₁)^(3/2). Die Planetengewichte sind hier vernachlässigbar.',
      'Der größere Radius verlängert die Umlaufzeit.',
      'Beide gleich',
      'Das träfe bei gleichem Bahnradius zu.',
    ],
    [
      26,
      14,
      'Zähle zwei äußere Runden zu je drei inneren.',
      'Mit nᵢ/nₐ = 3/2 sind die Winkel nach drei inneren Perioden wieder gleich ihren Startwerten.',
      'Die sechs inneren Runden entsprechen zwei vollständigen 3:2-Zyklen.',
      'Sechsmal',
      'Das wäre ein Verhältnis von 1:1.',
    ],
    [
      35,
      21,
      'Beide Punkte kehren gleichzeitig an den Start zurück.',
      'Bei p und q Umläufen wiederholt sich die Lage schon nach dem Anteil 1/ggT(p,q) der dargestellten Zeit.',
      'Die Radien sind verschieden. Die Verbindung ist eine Zeichenhilfe.',
      'Die Sonne hält an',
      'Entscheidend ist die Wiederholung der beiden Winkel.',
    ],
    [
      30,
      17,
      'Die Blickrichtung kann sich rückwärts drehen, obwohl beide weiterfahren.',
      'Die Richtung ergibt sich aus der Differenz beider Ortsvektoren. Ihr Winkel kann ein lokales Extremum durchlaufen.',
      'Verfolge den äußeren Körper relativ zur Sonne statt zur bewegten Beobachtungslinie.',
    ],
    [
      22,
      12,
      'Die innere Markierung eilt der äußeren voraus.',
      'Bei Keplerrotation gilt Ω ∝ r^(−3/2). Die radiale Linie verformt sich durch differentielle Rotation.',
      'Bei einer festen Scheibe blieben die Marker auf einer Geraden.',
    ],
    [
      42,
      24,
      'Schiebe den Mond auf die Linie zwischen Sonne und Planet.',
      'Der Achsabstand am Planeten wächst mit dem Verhältnis der Entfernungen. Ein Kontakt hängt auch vom Radius des Planeten und der Breite des Schattenkegels ab.',
      'Eine Finsternis hängt von der räumlichen Ausrichtung der drei Körper ab.',
      'Der Mond ist zu langsam',
      'Die Geschwindigkeit bestimmt die Dauer, nicht die Ausrichtung beim Durchgang.',
    ],
    [
      26,
      16,
      'Drehe die Kamera mit dem Dreieck. Was bleibt stehen?',
      'Im kreisförmigen eingeschränkten Dreikörpermodell liegen L₄ und L₅ jeweils 60° vor und hinter dem zweiten Körper.',
      'Im ruhenden Bezugssystem ändern die drei Ecken weiterhin ihre Koordinaten.',
    ],
    [
      33,
      19,
      'Das Ziel bewegt sich während der Reise weiter.',
      'Die Flugzeit ist eine halbe Umlaufzeit der Transferellipse mit a = (r₁+r₂)/2. Der Startwinkel berücksichtigt die Bewegung des Ziels.',
      'Wenn der Planet schon am Ziel wäre, hätte er es bei Ankunft längst verlassen.',
    ],
  ],
};
export const orbitalViews = ['Schnitt', 'Vorzeichen', 'Dichte', 'Isofläche', 'Knotenebene'];
export const goals: Record<string, string> = {
  bewegung: 'Wie wird aus einer Ortskurve eine Geschwindigkeit und wieder ein Ort?',
  quanten: 'Wie entsteht aus einer Welle eine Verteilung von Treffern?',
  planeten: 'Wann kehren zwei Planeten in dieselbe Stellung zurück?',
};
// Die Kapitel der weiteren Filme sind nach Beobachtungszeit gruppiert.
// Die Gesamtdauer bleibt für vorhandene Freigabelinks konstant.
const cuts: Record<string, number[]> = {
  'kreis-zur-welle': [25, 28, 30, 27, 30, 40, 30],
  'vierte-dimension': [30, 26, 34, 32, 28, 30, 25, 35],
  'ordnung-zu-chaos': [20, 40, 32, 25, 23, 32, 27, 41],
  unendlichkeit: [23, 29, 25, 39, 39, 25, 30],
  gravitation: [22, 30, 25, 38, 33, 32, 31, 26, 39, 24],
  'schwarzes-loch': [23, 28, 33, 35, 31, 28, 32, 35, 25],
  leben: [22, 35, 32, 28, 30, 39, 27, 27],
  universum: [22, 28, 40, 30, 28, 27, 30, 34, 31, 30],
  primzahlen: [34, 28, 28, 28, 27, 26, 39],
  zufall: [20, 35, 27, 33, 29, 26, 40],
  materie: [25, 28, 34, 39, 26, 25, 28, 35],
  sonne: [25, 31, 28, 28, 35, 30, 27, 39, 27],
  kraefte: [24, 29, 32, 27, 38, 31, 33, 26],
  alles: [24, 32, 34, 32, 25, 32, 29, 32, 30, 30, 30, 30],
};
export const lengths = (id: string) => lessons[id]?.map((row) => row[0]) ?? cuts[id];
export const paths: Record<string, string[]> = {
  'Geometrie und Quanten': ['kreis-zur-welle', 'quanten', 'materie', 'vierte-dimension'],
  'Bewegung und Gravitation': ['bewegung', 'gravitation', 'planeten', 'schwarzes-loch'],
  'Vom Zufall zum Chaos': ['zufall', 'primzahlen', 'ordnung-zu-chaos', 'unendlichkeit'],
  'Von der Zelle zum Universum': ['leben', 'punkt-zur-galaxie', 'sonne', 'kraefte', 'universum', 'alles'],
};
export function sceneTime(id: string, time: number) {
  const rows = lengths(id);
  if (!rows) return time;
  let start = 0;
  for (const [i, len] of rows.entries()) {
    if (time < start + len || i === rows.length - 1)
      return i * 30 + Math.min(29.99999, (30 * (time - start)) / len);
    start += len;
  }
  return time;
}
export function density(y: number, width: number) {
  const difference = Math.hypot(1.5, y - width / 2) - Math.hypot(1.5, y + width / 2);
  return Math.cos((Math.PI * difference) / 0.15) ** 2;
}
export function shadow(offset: number) {
  const axis = (offset * 2.06) / 1.31;
  const radius = 0.1 - ((0.22 - 0.1) * 0.75) / 1.31;
  return { axis, radius, hit: Math.abs(axis) <= 0.175 + Math.abs(radius) };
}
