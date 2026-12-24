import { countError, errorMode, farZoom, formatInt, primePi, viewLimit } from '../primeCounting';
import type { CalloutSpec } from './types';
import { fmt } from './types';

export const NATURE_MATH_CALLOUTS = {
  fibonacci: [
    {
      id: 'fib-angle',
      anchor: (v) => [3.4, Math.max(-0.6, v.dome * 0.15), 1.4],
      side: 'right',
      slotY: 28,
      label: 'Goldener Winkel',
      value: (v) => `${fmt(v.angle, 2)}°`,
      detail: (v) => {
        const diff = Math.abs(v.angle - 137.508);
        return diff < 0.08
          ? 'Optimum · φ ≈ 1,618'
          : `Δ ${fmt(diff, 2)}° zum Optimum`;
      },
      subFormula: 'α = 360° · (1 − 1/φ) ≈ 137,508°',
      note: 'Dieser irrationale Drehwinkel verhindert radiale Speichen und nutzt Licht sowie Platz zwischen benachbarten Samen maximal aus.',
    },
    {
      id: 'fib-core',
      anchor: (v) => [-0.4, Math.max(-0.2, v.dome * 1.15), 0.2],
      side: 'left',
      slotY: 32,
      label: 'Spiral-Kern',
      value: (v) => `${Math.round(v.count)} Elemente`,
      detail: (v) => {
        const bp = v._bloom ?? 1;
        const pct = Math.round(bp * 100);
        if (bp < 0.25) return `Knospe · Wachstum ${pct} %`;
        if (bp < 0.96) return `Aufblühen · Wachstum ${pct} %`;
        return 'Volle Blüte · rₙ = c · √n';
      },
      subFormula: 'rₙ = c · √n · A_Zelle ≈ konst.',
      note: 'Weil der Radius mit √n wächst, beansprucht jeder neue Keimling im Zentrum bis zum Rand dieselbe Fläche – es entstehen Fibonacci-Parastichen.',
    },
    {
      id: 'fib-dome',
      anchor: (v) => [2.2, Math.max(-1.6, v.dome * -0.55), -2.4],
      side: 'right',
      slotY: 56,
      label: 'Raumkrümmung',
      value: (v) => `k = ${fmt(v.dome, 2)}`,
      detail: (v) =>
        v.dome > 0.2
          ? 'Konvexe Kuppel'
          : v.dome < -0.2
          ? 'Konkaver Kelch'
          : 'Ebene Scheibe',
      subFormula: (v) => `y(r) = ${fmt(v.dome, 2)} · (1 − r²/R²)`,
      note: 'Die Wölbung überträgt die planare Vogel-Phyllotaxis in den dreidimensionalen Raum – von flachen Blütenböden bis zu kegelförmigen Kiefernzapfen.',
    },
  ],
  nautilus: [
    {
      id: 'naut-growth',
      anchor: () => [3.4, 0.7, 0.8],
      side: 'right',
      slotY: 29,
      label: 'Wachstumsfaktor',
      value: (v) => `b = ${fmt(v.growth, 3)}`,
      detail: () => 'r(θ) = r₀ · e^(b·θ)',
      subFormula: (v) => `r(θ+2π)/r(θ) = e^(2π·${fmt(v.growth, 3)})`,
      note: 'Pro voller Umdrehung vergrößert sich der Windungsabstand um einen festen Faktor – die Schale vergrößert sich, ohne ihre Form je zu ändern.',
    },
    {
      id: 'naut-chambers',
      anchor: () => [-2.2, 0.2, 1.4],
      side: 'left',
      slotY: 34,
      label: 'Kammer-Septen',
      value: (v) => `${Math.round(v.chambers)} Segmente`,
      detail: (v) => `${fmt(v.turns, 1)} Windungen`,
      subFormula: 'V_k / V_(k−1) = konst. (Gnomon)',
      note: 'Gewölbte Trennwände teilen das Gehäuse in gasgefüllte Auftriebskammern, während der Sipho-Kanal durch alle Septen hindurch den Druck ausgleicht.',
    },
    {
      id: 'naut-pitch',
      anchor: (v) => [1.4, Math.min(1.6, v.pitch * 0.9), -1.8],
      side: 'right',
      slotY: 56,
      label: 'Raumhöhe',
      value: (v) => `h = ${fmt(v.pitch, 2)}`,
      detail: () => 'Selbstähnliche Helix',
      subFormula: 'dr / dθ = b · r',
      note: 'Mit steigender Ganghöhe hebt sich die Spira aus der Ebene in eine konische Schneckenschale, deren Tangentenwinkel stets konstant bleibt.',
    },
  ],
  rose: [
    {
      id: 'rose-petals',
      anchor: (v) => [2.4 * v.openness, 0.25, 1.3],
      side: 'right',
      slotY: 28,
      label: 'Blatt-Symmetrie',
      value: (v) => `n = ${Math.round(v.petals)}`,
      detail: () => 'r(θ) = |cos(nθ / 2)|',
      subFormula: (v) => `k = ${Math.round(v.petals)}/2 · Symmetrieachsen`,
      note: 'Gerade und ungerade Frequenzen erzeugen gezackte oder überlappende Blütenblätter mit organischen Adern entlang der Krümmungslinien.',
    },
    {
      id: 'rose-layers',
      anchor: () => [-1.9, 0.6, 0.8],
      side: 'left',
      slotY: 33,
      label: 'Schicht-Staffelung',
      value: (v) => `${Math.round(v.layers)} Ebenen`,
      detail: (v) => `Δφ = ${fmt(v.twist, 2)} rad`,
      subFormula: (v) => `φ_L = L · ${fmt(v.twist, 2)} rad`,
      note: 'Jede innere Blütenschicht dreht sich um einen festen Versatz gegen die äußere, sodass ein dichter, dreidimensionaler Kelch entsteht.',
    },
    {
      id: 'rose-open',
      anchor: (v) => [2.1, -0.85, -1.8 * Math.min(1.3, v.openness)],
      side: 'right',
      slotY: 56,
      label: 'Kelch-Öffnung',
      value: (v) => `s = ${fmt(v.openness, 2)}`,
      detail: () => 'Organische Krümmung',
      subFormula: 'z(r) ∝ r² · (1 − s/2) + Pollenzentrum',
      note: 'Steuert, wie weit sich die äußeren Blütenblätter vom zentralen Staubfaden-Bett nach außen biegen und in den Raum entfalten.',
    },
  ],
  lsystem: [
    {
      id: 'ls-gen',
      anchor: () => [0, 1.9, 0.4],
      side: 'right',
      slotY: 27,
      label: 'Verzweigung',
      value: (v) => `${Math.round(v.generations)} Generationen`,
      detail: (v) => `Astwinkel ${Math.round(v.angle)}°`,
      subFormula: 'F → F[+F][−F] (Axiom → Krone)',
      note: 'Mit jeder Rekursionsstufe ersetzt dieselbe Schreibregel jeden Zweig durch zwei neue Triebe und verdoppelt so die feine Kronenstruktur.',
    },
    {
      id: 'ls-ratio',
      anchor: () => [-1.6, 0.4, 0.6],
      side: 'left',
      slotY: 34,
      label: 'Skalierung',
      value: (v) => `r = ${fmt(v.ratio, 2)}`,
      detail: () => 'Selbstähnliche Krone',
      subFormula: (v) => `Lₙ = L₀ · ${fmt(v.ratio, 2)}ⁿ · D_M ≈ r³`,
      note: 'Das Längenverhältnis zwischen Mutterstamm und Tochterast folgt Da Vincis Querschnittsregel und hält die Saftleitfläche konstant.',
    },
    {
      id: 'ls-growth',
      anchor: () => [1.3, -1.6, 0.4],
      side: 'right',
      slotY: 56,
      label: 'Wachstumsphase',
      value: (v) => `${Math.round((v.growth ?? 1) * 100)} %`,
      detail: () => 'Rekursive L-System-Regel',
      subFormula: 't_Wuchs ∈ [0, 1] → Knospen & Blattspitzen',
      note: 'Zeitliches Entfalten von den ersten Hauptästen bis zu den zarten Triebspitzen und Blättern an den Enden des Fraktalbaums.',
    },
  ],
  barnsley: [
    {
      id: 'ba-ifs',
      anchor: () => [1.3, 2.1, 0.2],
      side: 'right',
      slotY: 28,
      label: 'IFS-Punkte',
      value: (v) => `${Math.round(v.density)} Punkte`,
      detail: () => '4 affine Wahrscheinlichkeitsregeln',
      subFormula: 'xₙ₊₁ = Aᵢxₙ + bᵢ (p = 1 %, 85 %, 7 %, 7 %)',
      note: 'Das Chaos-Spiel springt per Zufall zwischen Stiel- und Fiederabbildungen – über tausende Punkte konvergiert der Attraktor zum perfekten Farnblatt.',
    },
    {
      id: 'ba-curl',
      anchor: () => [-1.2, 0.4, 0.4],
      side: 'left',
      slotY: 44,
      label: 'Wölbung',
      value: (v) => `${fmt(v.curl, 2)}`,
      detail: () => 'Selbstähnliche Fiederstruktur',
      subFormula: 'z(y) = κ · y² + Wind-Biegung',
      note: 'Jedes kleine Teilblättchen wiederholt exakt die Krümmung des ganzen Farnwedels in verkleinertem Maßstab.',
    },
  ],
  helix: [
    {
      id: 'hx-turns',
      anchor: () => [1.55, 1.6, 0.5],
      side: 'right',
      slotY: 28,
      label: 'Ganghöhe',
      value: (v) => `${fmt(v.turns, 1)} Windungen`,
      detail: () => 'Rechtsgängige Doppelhelix',
      subFormula: 'P ≈ 3,4 nm / 10,5 Basenpaare',
      note: 'Das Zucker-Phosphat-Rückgrat windet sich als B-DNA rechtsgängig entlang der Achse und schützt die innen liegenden Basen chemisch.',
    },
    {
      id: 'hx-rungs',
      anchor: () => [-1.4, 0.1, 0.8],
      side: 'left',
      slotY: 34,
      label: 'Basenpaare',
      value: (v) => `${Math.round(v.rungs)} Sprossen`,
      detail: (v) => `Radius R = ${fmt(v.radius, 2)}`,
      subFormula: 'A=T (2 H-Brücken) · G≡C (3 H-Brücken)',
      note: 'Komplementäre Purin- und Pyrimidin-Ringe verbinden beide Stränge über spezifische Wasserstoffbrücken auf exakt konstantem Strangabstand.',
    },
    {
      id: 'hx-anti',
      anchor: () => [1.2, -1.6, -0.7],
      side: 'right',
      slotY: 56,
      label: 'Furchen & Polarität',
      value: () => '138° · 5′↔3′',
      detail: () => 'Große & kleine Furche · A=T / G≡C',
      subFormula: 'Δθ = 138° ≠ 180° → asymmetrische Furchen',
      note: 'Weil beide Stränge nicht genau gegenüberliegen, entstehen eine breite große und eine schmale kleine Furche für das Ablesen durch Enzyme.',
    },
  ],
  piRoll: [
    {
      id: 'pir-ratio',
      anchor: () => [0, 1.0, 0.05],
      side: 'right',
      slotY: 30,
      label: 'Umfang / Durchmesser',
      value: () => 'π ≈ 3,1416',
      detail: (v) => `U = ${fmt(Math.PI * (v.diameter ?? 1), 3)} · D = ${fmt(v.diameter ?? 1, 2)}`,
      subFormula: 'U = π · D   (unabhängig von D)',
      note: 'Vergrößert man den Durchmesser, wächst der abgerollte Rand im exakt selben Maß mit – das Verhältnis bleibt immer gleich.',
    },
    {
      id: 'pir-rest',
      anchor: () => [0.35, -0.68, 0.05],
      side: 'left',
      slotY: 56,
      label: 'Drei Durchmesser + Rest',
      value: () => '3 D + 0,1416 D',
      detail: () => 'Goldenes Reststück nach 3 · D',
      subFormula: 'π = 3 + 0,14159265…',
      note: 'Erst drei volle Durchmesser, dann noch etwas mehr als ein Siebtel davon – genau dieses Reststück macht π irrational.',
    },
  ],
  pi: [
    {
      id: 'pi-inner',
      anchor: () => [-1.5, 1.6, 0.05],
      side: 'left',
      slotY: 30,
      label: 'Untergrenze (innen)',
      value: (v) => {
        const n = Math.max(3, Math.round(v.polygon ?? 6));
        return fmt(n * Math.sin(Math.PI / n), 4);
      },
      detail: (v) => `Einbeschriebenes ${Math.round(v.polygon ?? 6)}-Eck`,
      subFormula: 'U_innen / D = n · sin(π/n) < π',
      note: 'Jede Sehne kürzt den gekrümmten Kreisbogen ab. Daher liegt der innere Umfang garantiert unter π.',
    },
    {
      id: 'pi-outer',
      anchor: () => [1.7, 1.6, 0.05],
      side: 'right',
      slotY: 30,
      label: 'Obergrenze (außen)',
      value: (v) => {
        const n = Math.max(3, Math.round(v.polygon ?? 6));
        return fmt(n * Math.tan(Math.PI / n), 4);
      },
      detail: (v) => `Umbeschriebenes ${Math.round(v.polygon ?? 6)}-Eck`,
      subFormula: 'U_außen / D = n · tan(π/n) > π',
      note: 'Jede Tangente ragt außen über den Kreisbogen hinaus. Daher liegt der äußere Umfang garantiert über π.',
    },
    {
      id: 'pi-width',
      anchor: () => [0, -2.28, 0.05],
      side: 'right',
      slotY: 60,
      label: 'Zangen-Breite',
      value: (v) => {
        const n = Math.max(3, Math.round(v.polygon ?? 6));
        const w = n * (Math.tan(Math.PI / n) - Math.sin(Math.PI / n));
        return `Δ = ${fmt(w, 5)}`;
      },
      detail: () => 'Fehler schrumpft ≈ 1 / n²',
      subFormula: 'n·sin(π/n) < π < n·tan(π/n)',
      note: 'Doppelt so viele Ecken vierteln den Abstand zwischen Unter- und Obergrenze – ein lückenloser Beweis ohne Zufall.',
    },
  ],
  piArea: [
    {
      id: 'pia-main',
      anchor: () => [0, -1.5, 0.05],
      side: 'left',
      slotY: 34,
      label: 'Breite / Anteil',
      value: (v) =>
        (v.mode ?? 0) >= 0.5
          ? (v._piTotal ?? 0) > 0
            ? `π ≈ ${(v._piEst ?? Math.PI).toFixed(4).replace('.', ',')}`
            : 'Starte …'
          : 'Breite ≈ π · r',
      detail: (v) =>
        (v.mode ?? 0) >= 0.5
          ? `Treffer: ${Math.round(v._piInside ?? 0)} / ${Math.round(v._piTotal ?? 0)}`
          : `${Math.round(v.slices ?? 16)} verzahnte Sektoren`,
      subFormula: (v) =>
        (v.mode ?? 0) >= 0.5
          ? 'π ≈ 4 · T / N (Fehler ∝ 1/√N)'
          : 'A ≈ (π · r) · r = π · r²',
      note: 'Immer feinere Sektoren nähern sich einem Rechteck mit Breite π·r und Höhe r. Im Zufallsversuch schätzt du π über den Anteil der Treffer.',
    },
    {
      id: 'pia-height',
      anchor: () => [3.5, 0, 0.05],
      side: 'right',
      slotY: 54,
      label: 'Höhe / Zielquote',
      value: (v) => ((v.mode ?? 0) >= 0.5 ? 'π / 4 ≈ 78,5 %' : 'Höhe ≈ r'),
      detail: (v) =>
        (v.mode ?? 0) >= 0.5
          ? 'Viertelkreis im r × r-Quadrat'
          : 'Alle Spitzen zeigen zum Rand',
      subFormula: (v) =>
        (v.mode ?? 0) >= 0.5
          ? 'A_Viertel / A_Quadrat = π / 4'
          : 'Halber Umfang × Radius = π·r²',
      note: 'Je feiner die Zerlegung (oder je größer die Stichprobe), desto schärfer erscheint die Konstante π.',
    },
  ],
  ulam: [
    {
      id: 'ul-n',
      anchor: () => [2.2, 1.1, 0.9],
      side: 'right',
      slotY: 30,
      label: 'Gitterumfang',
      value: (v) => {
        const s = Math.round(v.size);
        return `${s * s} Zahlen`;
      },
      detail: (v) => `${Math.round(v.size)} × ${Math.round(v.size)} Spirale`,
      subFormula: 'ℕ auf ℤ² in Quadratspirale um 1',
      note: 'Die natürlichen Zahlen wickeln sich gegen den Uhrzeigersinn um den Ursprung; nur Primzahlen werden räumlich nach oben herausgehoben.',
    },
    {
      id: 'ul-diag',
      anchor: () => [-2.0, 0.6, -1.2],
      side: 'left',
      slotY: 36,
      label: 'Primzahl-Diagonalen',
      value: () => '4k² + 2k + 1',
      detail: () => 'Eckwerte eines Diagonalstrahls',
      subFormula: 'f(n) = 4n² + b·n + c entlang der 45°-Achsen',
      note: 'Die Eckwerte dieser Richtung beginnen mit 7, 21 und 43. Auch auf auffälligen Diagonalen kommen zusammengesetzte Zahlen vor.',
    },
  ],
  sieve: [
    {
      id: 'sv-root',
      anchor: () => [2.2, 0.85, -1.6],
      side: 'right',
      slotY: 30,
      label: 'Wurzelgrenze √N',
      value: (v) => `bis p = ${Math.floor(Math.sqrt(Math.max(36, Math.round(v.limit ?? 100))))}`,
      detail: (v) => `Obergrenze N = ${Math.round(v.limit ?? 100)}`,
      subFormula: 'Jede zusammengesetzte Zahl hat einen Teiler ≤ √N',
      note: 'Nach dem Aussieben aller Primzahlen bis √N kann keine übrig gebliebene Zahl mehr einen echten Teiler besitzen.',
    },
    {
      id: 'sv-wave',
      anchor: () => [-2.2, 0.7, 1.4],
      side: 'left',
      slotY: 40,
      label: 'Vielfachen-Welle',
      value: (v) => {
        const step = Math.round(v.primeStep ?? 0);
        return step === 0 ? 'Auto-Sieb' : `p ≤ ${step}`;
      },
      detail: () => 'Start bei p²',
      subFormula: 'm = p², p² + p, p² + 2p, …',
      note: 'Kleinere Vielfache wie 2p oder 3p wurden schon von kleineren Primfaktoren gestrichen; die neue Welle senkt nur noch bisher offene Zahlen ab.',
    },
  ],
  primeCount: [
    {
      id: 'pc-stair',
      anchor: () => [2.1, 2.5, -1.2],
      side: 'right',
      slotY: 28,
      label: 'Primzahl-Treppe π(x)',
      value: (v) => {
        if (errorMode(v) > 0) return `Fehler ≈ ${countError(viewLimit(v)).toFixed(1).replace('.', ',')}`;
        if (farZoom(v) > 0) return `π(${formatInt(viewLimit(v))}) = ${formatInt(primePi(viewLimit(v)))}`;
        const n = Math.max(40, Math.min(180, Math.round(v.limit ?? 100)));
        const comp = new Uint8Array(n + 1);
        let pi = 0;
        for (let i = 2; i <= n; i++) {
          if (!comp[i]) {
            pi++;
            for (let m = i * i; m <= n; m += i) comp[m] = 1;
          }
        }
        return `π(${n}) = ${pi}`;
      },
      detail: (v) => farZoom(v) > 0 ? `N/ln(N) ≈ ${formatInt(viewLimit(v) / Math.log(viewLimit(v)))}` : `N/ln(N) ≈ ${(Math.max(40, Math.round(v.limit ?? 100)) / Math.log(Math.max(40, Math.round(v.limit ?? 100)))).toFixed(1)}`,
      subFormula: 'π(x) ~ x / ln(x) ~ Li(x)',
      note: 'Jede Primzahl hebt die hintere Leuchttreppe um +1 an. Im Großen folgt die gezackte Kurve überraschend eng den glatten Näherungskurven.',
    },
    {
      id: 'pc-div',
      anchor: () => [-1.8, 0.9, 1.3],
      side: 'left',
      slotY: 42,
      label: 'Teiler-Säulen d(n)',
      value: (v) => farZoom(v) > 0.4 ? 'Nur im Nahbereich' : 'Prim ⇔ d(n) = 2',
      detail: () => 'Farben nach kleinstem Primfaktor',
      subFormula: 'Teiler-Bögen zeigen alle echten Teiler von n',
      note: 'Im Vordergrund steht jede Zahl als Säule ihrer Teileranzahl d(n). Stark zusammengesetzte Zahlen wie 60 oder 120 ragen hoch heraus; Primzahlen leuchten klar als Kristallspitzen.',
    },
  ],
  fibSphere: [
    {
      id: 'fs-angle',
      anchor: () => [2.4, 1.3, 1.4],
      side: 'right',
      slotY: 28,
      label: 'Goldener Winkel',
      value: (v) => `${(v.angle ?? 137.5).toFixed(2).replace('.', ',')}°`,
      detail: () => 'Optimal bei 137,51°',
      subFormula: 'Δθ = 360° · (1 − 1/φ) ≈ 137,508°',
      note: 'Schon wenige Grad Abweichung erzeugen sofort markante Spiralarme oder freie Lücken auf der Kugel.',
    },
    {
      id: 'fs-pole',
      anchor: () => [0, 3.05, 0],
      side: 'left',
      slotY: 38,
      label: 'Pol-Vergleich',
      value: (v) => {
        const m = Math.round((v.morph ?? 0) * 100);
        return m === 0 ? 'Gleichmäßig' : `${m}% Polargitter`;
      },
      detail: (v) => `${Math.round(v.count ?? 240)} Punkte auf der Sphäre`,
      subFormula: 'yᵢ linear ⇒ gleiche Ringfläche pro Schritt',
      note: 'Schiebe den Regler auf Polargitter: Sofort färben sich die gedrängten Kanten an Nord- und Südpol warnend rot.',
    },
  ],
  growth: [
    {
      id: 'gr-exp',
      anchor: () => [2.4, 2.2, -1.2],
      side: 'right',
      slotY: 26,
      label: 'Exponentiell',
      value: (v) => `k = ${fmt(v.rate, 2)}`,
      detail: () => 'f(t) = a · e^(k·t)',
      subFormula: 'df/dt = k · f(t) (unbegrenzte Zinseszins-Steigung)',
      note: 'Die rote Außenbahn verdoppelt ihren Wert in festen Zeitabständen und übersteigt bei ungebremstem Wachstum rasch alle Ressourcen.',
    },
    {
      id: 'gr-logi',
      anchor: () => [1.8, 0.9, 0.0],
      side: 'right',
      slotY: 52,
      label: 'Logistische Grenze',
      value: (v) => `L = ${fmt(v.limit, 1)}`,
      detail: () => 'Asymptotische Sättigung',
      subFormula: 'df/dt = k · f · (1 − f / L)',
      note: 'Die S-Kurve bremst sich ab dem Wendepunkt bei L/2 selbst ab und schmiegt sich stabil an die ökologische Kapazitätsgrenze an.',
    },
    {
      id: 'gr-lin',
      anchor: () => [-2.2, -0.4, 1.3],
      side: 'left',
      slotY: 42,
      label: 'Startwert',
      value: (v) => `a = ${fmt(v.start, 1)}`,
      detail: () => 'Linear · Log · Gompertz',
      subFormula: 'f(0) = a · Vergleich von 4 Wachstumsklassen',
      note: 'Am gemeinsamen Ursprung starten alle Kurven identisch, bevor sich lineares, logarithmisches und Gompertz-Wachstum charakteristisch auffächern.',
    },
  ],
} satisfies Record<string, CalloutSpec[]>;
