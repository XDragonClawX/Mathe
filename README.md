# PhiRaum

## Lernstudio

Die Startseite zeigt den Torusknoten als 3D-Drahtgitter. Über „Modelle“ wechselst du das Modell. Mit W schaltest du das Drahtgitter bei 3D-Modellen um. Das Lernstudio erreichst du am Desktop über „Lernstudio“, mobil über „Lernen“ oder über das PhiRaum-Logo. Modell- und Filmlinks öffnen direkt ihr Ziel.

Das Lernstudio begleitet alle 96 Modelle in 17 Kategorien. Die 3D-Ansicht bleibt aktiv. Auf dem Smartphone liegt der Lernbereich unter der Grafik.

1. Wähle ein Modell im Lernstudio und lies Lernziel und Vorwissen.
2. Gib eine Vermutung ab. Beim Start stellt der Versuch die vorgesehenen Ausgangswerte ein.
3. Verändere den Regler oder gib eine Zahl ein. Mit „Start“ und „Ziel“ kannst du die beiden Zustände direkt vergleichen.
4. Prüfe deine Vermutung. Öffne die mathematische Begründung, die Rechenaufgabe mit Lösung oder die Grenzen des Modells.
5. Löse die Transferfrage und wähle anschließend ein verwandtes Modell. Der Zähler erfasst die gelösten Transferfragen dieser Sitzung. Ein Neuladen löscht den Fortschritt.

„Freie Ansicht“ schließt das Lernstudio und behält die aktuellen Werte. „Forschen“ öffnet das Forschungslabor. „Ursprüngliche Werte wiederherstellen“ bringt die Einstellungen vom Beginn der Lektion zurück. Die fünf kompakten Beispiele bleiben als eigene Einführung mit vereinfachten SVG-Grafiken verfügbar.

## Entwicklung

Getestet mit Node.js 22.16 und npm. Im Projektordner ausführen.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Die lokale Entwicklung läuft standardmäßig unter http://127.0.0.1:3000/.

- `npm run check` prüft Typen, Aufgaben, Modellparameter, Build und Größenbudget.
- `npm run build` erzeugt die Anwendung für die Domainwurzel.
- `npm run preview -- --host 127.0.0.1` startet die lokale Vorschau nach dem Build.
- `npm run build:web` verwendet den bestehenden Pfad in vite.config.ts. Vor einer Veröffentlichung die Zieladresse prüfen.

## Inhalte und Tests

- `src/components/ModelLesson.tsx` verbindet die Lernschritte mit der laufenden Szene. `ExperimentPanel.tsx` stellt Regler und Ausgangswerte bereit.
- Die Kataloge in `src/patterns` enthalten Lernziele, Versuche, Beispiele und Transferfragen. Zu jeder falschen Antwort gehört ein eigener Hinweis in `transferQuestions.ts`.
- Die fünf kompakten Beispiele nutzen zusätzlich `studio.ts`, `Studio.tsx` und `StudioGraph.tsx`.
- `tests/studio.mjs` prüft die Unterrichtsdaten und ist in die reguläre Testsuite eingebunden.

## Film · Vom Punkt zur Galaxie

Der Film startet über „Film“, auf dem Smartphone über „Lernen“. Die Grafik wird direkt in der WebGL-Szene berechnet. Der Film enthält keine Tonspur.

- Im Kino dauert der Film 2 Minuten und 30 Sekunden. Im Lernmodus ist das Grundtempo 0,6×. Dazu kommen neun Denkpausen mit direkter Rückmeldung.
- Die Kapitelübersicht enthält zehn Szenen und fünf Experimente. Die türkisfarbenen Abschnitte unter der Zeitleiste markieren die Experimente.
- Einstellungen bieten Tempo, Untertitel, Transkript, reduzierte Bewegung und einen Link zur aktuellen Stelle. Ein Klick im Transkript springt zur Szene.
- Mit der Leertaste startest oder pausierst du die Wiedergabe. Die Pfeiltasten wechseln das Kapitel, sofern der Fokus außerhalb eines Reglers liegt. Ziehen im Bild pausiert und dreht die 3D-Ansicht.
- In einer Szene kannst du das zugehörige Modell oder sein Lernstudio öffnen. „Zurück zum Film“ führt zur gespeicherten Sekunde zurück. Die Kugelverteilung und das Vektorfeld sind weiterführende Modelle zur Erde und zum Sturm.
- Ein Link mit `#/film/punkt-zur-galaxie?t=71&lernen=1` öffnet die Schale bei 1:11 im Lernmodus. Ohne Zeitangabe startet der Film automatisch, sofern die Bewegungseinstellung des Geräts dies zulässt.

Die Radiusfaktoren zeigen das Verhältnis zweier Radien entlang einer Modellkurve im Winkelabstand 2π. Das Modell beschreibt keine zeitliche Wachstumsrate. Für jedes Objekt gelten eigene Annahmen und Maßstäbe.
