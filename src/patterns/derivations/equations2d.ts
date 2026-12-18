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
    keyEquation: 'f(x) = a · e^(k·x)   ⇔   f′(x) = k · f(x)',
    principle: 'Selbstverstärkende Wachstumsrate proportional zum Bestand',
    steps: [
      'Ausgangspunkt ist die Differentialgleichung f′(x) = k · f(x): Je größer der Bestand schon ist, desto schneller wächst er weiter.',
      'Trennung der Variablen df / f = k · dx und Integration liefern ln|f(x)/a| = k·x, also f(x) = a · e^(k·x).',
      'Nach jeweils konstanter Strecke T₂ = ln(2)/k verdoppelt sich der Wert — unabhängig vom Startniveau.',
      'Damit der Graph beim Endloslauf im Blick bleibt, passt die Kamera Abstand und Raster-Zehnerpotenzen fortlaufend dynamisch an.',
    ],
    symbols: [
      { sym: 'a', meaning: 'Startwert f(0) am Schnittpunkt mit der y-Achse' },
      { sym: 'k', meaning: 'Relative Wachstums- bzw. Zerfallskonstante' },
      { sym: 'e', meaning: 'Eulersche Zahl ≈ 2,7182818' },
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
} satisfies Record<'linear2d' | 'exponential2d' | 'euler2d', PatternDerivation>;
