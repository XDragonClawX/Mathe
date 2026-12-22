import { PatternDerivation } from './types';

export const EQUATIONS_2D_DERIVATIONS = {
  linear2d: {
    keyEquation: 'f(x) = m · x + b   ⇒   f′(x) = m = const.',
    principle: 'Konstante absolute Änderungsrate pro Einheitsschritt Δx',
    steps: [
      'Wächst die Eingangsgröße um ein festes Intervall Δx, ändert sich der Funktionswert stets um denselben Betrag Δy = m · Δx.',
      'Der Differenzenquotient (f(x + Δx) − f(x)) / Δx kürzt sich exakt zur konstanten Steigung m heraus.',
      'Der Achsenabschnitt b = f(0) bestimmt die vertikale Startlage auf der y-Achse.',
      'In der freien Formelzeile lassen sich neben m·x + b auch beliebige Ausdrücke wie 0,2·x^2 − 3 oder x + 2·sin(x) vergleichen.',
    ],
    symbols: [
      { sym: 'm', meaning: 'Konstante Steigung (Zuwachs pro x-Einheit)' },
      { sym: 'b', meaning: 'y-Achsenabschnitt bei x = 0' },
      { sym: 'Δy/Δx', meaning: 'Steigungsdreieck an der Wachstumsfront' },
    ],
  },
  exponential2d: {
    keyEquation: 'f′(x) = kf(x),   f(0) = a   ⇒   f(x) = a exp(kx)',
    principle: 'Selbstverstärkende Wachstumsrate proportional zum Bestand',
    steps: [
      'Die Änderungsrate ist proportional zum Bestand. Für positive Startwerte entscheidet das Vorzeichen von k über Wachstum oder Zerfall.',
      'Für a ≠ 0 liefert Trennung und Integration ln|f(x)/a| = kx. Da das Vorzeichen erhalten bleibt, ist f(x) = a exp(kx). Für a = 0 ist die Lösung konstant null.',
      'Bei k > 0 verdoppelt sich ein positiver Bestand nach ln(2)/k. Bei k < 0 halbiert er sich nach ln(2)/|k|. Bei k = 0 bleibt der Anfangswert erhalten.',
      'Damit der Graph beim Endloslauf im Blick bleibt, passt die Kamera Abstand und Raster-Zehnerpotenzen fortlaufend dynamisch an.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Startwert f(0) am Schnittpunkt mit der y-Achse' },
      { sym: 'k', meaning: 'Relative Wachstums- bzw. Zerfallskonstante' },
      { sym: 'e', meaning: 'Eulersche Zahl ≈ 2,7182818' },
    ],
  },
  parabola2d: {
    keyEquation: 'f(x) = a·(x − h)² + k   ⇒   f′(x) = 2a·(x − h)',
    principle: 'Scheitelpunktform trennt Verschiebung (h, k) und Öffnung a',
    steps: [
      'Ausgehend von der Normalparabel x² verschiebt (x − h)² den Graphen horizontal um h und + k vertikal um k.',
      'Der Faktor a staucht, streckt oder spiegelt die Parabel an der Waagerechten y = k.',
      'Für a ≠ 0 hat die Ableitung 2a(x − h) bei x = h ihre Nullstelle. Dort liegt auf der ursprünglichen Kurve der Scheitel (h,k).',
      'Bei a ≠ 0 gilt (x − h)² = −k/a. Ein positiver rechter Wert ergibt zwei reelle Lösungen h ± √(−k/a), null eine doppelte Lösung und ein negativer Wert keine reelle Lösung.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Öffnungsfaktor und Krümmungsrichtung' },
      { sym: 'h, k', meaning: 'Koordinaten des Scheitelpunkts S(h | k)' },
      { sym: 'x₁,₂', meaning: 'Reelle Schnittpunkte mit der x-Achse' },
    ],
  },
  plotter2d: {
    keyEquation: 'f′(x₀) = lim_{h→0} (f(x₀+h)−f(x₀))/h   ·   I = ∫ₐᵇ f(x) dx',
    principle: 'Numerische Differenzial- und Integralrechnung für beliebige Ausdrücke',
    steps: [
      'Für eine endliche Ableitung an einem inneren Punkt müssen die Differenzenquotienten von links und rechts gegen denselben endlichen Wert streben. Bei einer senkrechten Tangente gibt es keine endliche Steigung.',
      'Bei glatten Kurven nähert (f(x₀+h) − f(x₀−h))/(2h) die Steigung an. Vorsicht bei f(x) = |x| an der Stelle 0. Der symmetrische Quotient ist dort null, aber links ist die Steigung −1 und rechts +1. Es gibt keine eindeutige Tangente.',
      'Die Tangente t(x) = f(x₀) + f′(x₀)·(x − x₀) liefert die beste lineare Näherung rund um x₀.',
      'Eine Stammfunktion F mit F′ = f liefert für stetiges f das Integral F(b) − F(a). Die numerische Flächenbilanz bleibt eine Näherung. Bei Polstellen muss man die Teilintervalle getrennt prüfen.',
      'Flächen über der x-Achse zählen positiv, Flächen darunter negativ (orientierte Flächenbilanz).',
    ],
    symbols: [
      { sym: 'f′(x)', meaning: 'Ableitungsfunktion (lokale Steigung)' },
      { sym: 'x₀', meaning: 'Berührpunkt der ziehbaren Tangente' },
      { sym: 'a, b', meaning: 'Ziehbare Integrationsgrenzen auf der x-Achse' },
    ],
  },
  euler2d: {
    keyEquation: 'e^(iθ) = cos θ + i · sin θ   ⇒   e^(iπ) + 1 = 0',
    principle: 'Verbindung von Exponentialfunktion, Kreisrotation und Winkelfunktionen',
    steps: [
      'Einsetzen von z = iθ in die Taylor-Reihe e^z = Σ zⁿ/n! zerfällt wegen i² = −1 in gerade reelle und ungerade imaginäre Glieder.',
      'Die geraden Terme ergeben exakt cos θ = 1 − θ²/2! + θ⁴/4! − …, die ungeraden i · (θ − θ³/3! + …) = i · sin θ.',
      'Geometrisch hat z(θ) = e^(iθ) stets den Betrag |z| = √(cos²θ + sin²θ) = 1 und dreht mit konstanter Winkelgeschwindigkeit auf dem Einheitskreis.',
      'Bei θ = π erreicht der Zeiger −1 + 0i und liefert die berühmte Eulersche Identität e^(iπ) + 1 = 0.',
    ],
    symbols: [
      { sym: 'i', meaning: 'Imaginäre Einheit mit i² = −1' },
      { sym: 'θ', meaning: 'Phasenwinkel im Bogenmaß auf dem Einheitskreis' },
      { sym: 'Re / Im', meaning: 'Cosinus- und Sinusprojektion in der Gauß-Ebene' },
    ],
  },
} satisfies Record<'linear2d' | 'exponential2d' | 'parabola2d' | 'plotter2d' | 'euler2d', PatternDerivation>;
