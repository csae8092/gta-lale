# Klein Lale

Eine kleine Spritztour durch Langenlebarn: ein Fahrspiel im Browser, in dem du Hanna, Ronja und Anton einsammelst, die auf den Straßen des Ortes unterwegs sind.

**Online spielen:** <https://csae8092.github.io/gta-lale/>

## Spielidee

- Hanna, Ronja und Anton starten bei jedem Neuladen an zufälligen Punkten, weit vom Auto und voneinander entfernt, und fahren auf verbundenen Straßen durch Langenlebarn.
- Folge dem Pfeil und fahre in ihre Nähe, um sie abzuholen.
- Das Auto bleibt auf den Straßen und wird beim Lenken sanft langsamer. Du kannst auch im Stand lenken oder rückwärtsfahren, um aus engen Stellen herauszukommen.

## Steuerung

| Aktion | Tastatur / Maus | Touch / Schaltfläche |
| --- | --- | --- |
| Gas geben / rückwärts | ↑ / ↓ oder W / S | ↑ / ↓ |
| Lenken | ← / → oder A / D | ← / → |
| Hineinzoomen | 1 oder Mausrad | + |
| Herauszoomen | 2 oder Mausrad | − |
| Zurück zum Startpunkt | – | ↻ (abgeholte Kinder bleiben erhalten) |
| Ton ein/aus | – | 🔊 |
| XY-Koordinaten kopieren | Rechtsklick auf die Karte | – |

Anleitung, Kinderübersicht und Übersichtskarte lassen sich mit × schließen und über ihre Schaltflächen wieder öffnen.

### Übersichtskarte

- **Roter Pfeil:** dein Auto
- **Farbige Punkte:** Kinder, die noch unterwegs sind
- **Grüner Rahmen:** aktueller Kartenausschnitt
- Norden ist oben.

### Ton

Beim Fahren hörst du den Motor, beim Abholen eines Kindes einen kurzen Klang. Die Klänge werden mit der Web Audio API erzeugt; es werden keine Audiodateien geladen.

## Lokal starten

Das Spiel besteht nur aus statischen Dateien und braucht keinen Build-Schritt und keine Abhängigkeiten.

```bash
git clone https://github.com/csae8092/gta-lale.git
cd gta-lale
python3 -m http.server
```

Danach <http://localhost:8000> im Browser öffnen. Alternativ kannst du `index.html` direkt öffnen; das Kopieren von Koordinaten per Rechtsklick funktioniert aber nur über `http://localhost` oder HTTPS, weil die Zwischenablage-API einen sicheren Kontext verlangt.

## Projektstruktur

| Datei | Inhalt |
| --- | --- |
| [index.html](index.html) | Seitenaufbau, Menüs, Schaltflächen und Touch-Steuerung |
| [game.js](game.js) | Spiellogik: Straßengraph, Fahrphysik, Kinder, Zeichnen, Übersichtskarte, Ton, Eingaben |
| [map-data.js](map-data.js) | Vorbereitete Karten­daten (Straßen und Gebäude) als `MAP_DATA` |
| [style.css](style.css) | Gestaltung |
| `.nojekyll` | Sorgt dafür, dass GitHub Pages die Dateien unverändert ausliefert |

## Veröffentlichung

Die Seite wird über GitHub Pages direkt aus dem Branch `main` ausgeliefert. Ein Push auf `main` reicht, um die Online-Version zu aktualisieren.

## Kartendaten und Lizenz

Die Straßen und Gebäude basieren auf Daten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Die Kartendaten liegen lokal in [map-data.js](map-data.js); das Spiel benötigt keinen Kartendienst.
