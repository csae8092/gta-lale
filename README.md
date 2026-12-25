# Klein Lale

Eine kleine Spritztour durch Langenlebarn: ein Fahrspiel im Browser, in dem du Missionen erfüllst – Leute abholen und ans Ziel bringen. Nebenbei kannst du Hanna, Ronja und Anton einsammeln, die auf den Straßen des Ortes unterwegs sind.

**Online spielen:** <https://csae8092.github.io/gta-lale/>

## Spielidee

- Zu Beginn gibst du deinen Namen ein (er wird im Browser gespeichert). Die Missionen sprechen dich damit an, z. B. „Hey Hanna! …“.
- Danach fährst du frei herum. Nach 5 bis 20 Sekunden klingelt dein Handy: Es erscheint groß links unten und zeigt, wer anruft, ein Bild und worum es geht (eine zufällige Mission aus dem Ordner [missions/](missions/)). Große Bild-Knöpfe helfen Kindern, die noch nicht so gut lesen. Solange das Handy klingelt oder eine Nachricht zeigt, bremst das Auto und lässt sich nicht steuern – nicht telefonieren und fahren!
  - **Abheben** nimmt die Mission an.
  - **Ablehnen** legt auf; nach weiteren 5 bis 20 Sekunden ruft jemand anderes an.
  - **Andere Mission** zeigt sofort einen anderen Auftrag, das Handy klingelt weiter.
- Nach dem Abheben folgst du dem Pfeil zum Abholort (**ABHOLEN**), dann weiter zum **ZIEL**. Auf der Übersichtskarte zeigt ein Stern das aktuelle Ziel.
- Ist die Mission geschafft, bekommst du eine Nachricht mit deiner Zeit, und bald klingelt das Handy wieder.
- Bonus: Hanna, Ronja und Anton starten bei jedem Neuladen an zufälligen Punkten und radeln durch Langenlebarn. Fahr in ihre Nähe, um sie mitzunehmen.
- **Leichtes Fahren** (Schaltfläche „Leicht“ oben rechts): Das Auto fährt von selbst in der Straßenmitte und folgt Kurven. Drückst du kurz vor einer Kreuzung oder Abzweigung ← oder →, biegt es dort in die gewünschte Straße ein; der Blinker zeigt die gewählte Richtung. Ein Tastendruck gilt für genau eine Abzweigung – auch wenn du die Taste festhältst, fährt das Auto danach geradeaus weiter. Ohne Lenken fährt es geradeaus weiter, an einer T-Kreuzung wartet es, bis du lenkst. Mit ↓ (oder S) wendet das Auto sofort (U-Turn) statt rückwärtszufahren; auch Lenken im Stand dreht es um. Die Einstellung bleibt im Browser gespeichert.
- **Blaulicht** (Leertaste oder 🚨 oben rechts): Auf dem Autodach blinkt ein Blaulicht, das Martinshorn ertönt und das Auto darf bis zu 90 statt 55 km/h fahren. Schaltest du es aus, bremst das Auto sanft wieder auf 55 km/h ab.
- Das Auto bleibt auf den Straßen und wird beim Lenken sanft langsamer. Du kannst auch im Stand lenken oder rückwärtsfahren, um aus engen Stellen herauszukommen.

## Steuerung

| Aktion | Tastatur / Maus | Touch / Schaltfläche |
| --- | --- | --- |
| Gas geben / rückwärts (im Leicht-Modus: wenden) | ↑ / ↓ oder W / S | ↑ / ↓ |
| Lenken | ← / → oder A / D | ← / → |
| Hineinzoomen | 1 oder Mausrad | + |
| Herauszoomen | 2 oder Mausrad | − |
| Zurück zum Startpunkt | – | ↻ (Missionsfortschritt und abgeholte Kinder bleiben erhalten) |
| Blaulicht ein/aus (bis 90 km/h) | Leertaste | 🚨 |
| Leichtes Fahren ein/aus | – | Leicht |
| Lautstärke von Geräuschen und Musik | – | 🔊 |
| XY-Koordinaten kopieren | Rechtsklick auf die Karte | – |

Anleitung, Missionskarte und Übersichtskarte lassen sich mit × schließen und über ihre Schaltflächen wieder öffnen.

### Übersichtskarte

- **Roter Pfeil:** dein Auto
- **Stern:** Missionsziel (gelb: Abholort, grün: Ziel)
- **Farbige Punkte:** Kinder, die noch unterwegs sind
- **Grüner Rahmen:** aktueller Kartenausschnitt
- Norden ist oben.

### Ton

Der Motor wird aus einzelnen, leicht unregelmäßigen Zündstößen eines Vierzylinders erzeugt, die mit der Drehzahl schneller werden; beim Gasgeben kommt ein Ansauggeräusch dazu, und er schaltet hörbar durch die Gänge. Beim Abholen klingt ein kurzer Akkord, eine geschaffte Mission wird mit einer kleinen Fanfare gefeiert. Ein eingehender Anruf klingelt mit einem klassischen Handy-Trillern, das Blaulicht hat ein Martinshorn (Tatü-tata). Im Hintergrund läuft eine eigens komponierte, flotte Polka mit Umpa-Bass, Xylophon und Holzblock; jede zweite Runde übernimmt ein Kazoo die Melodie, dazwischen gibt es ein „Boing“ und eine Lotuspfeife. Ist die Karte winterlich (Missionsfeld `theme`), spielt stattdessen „O Tannenbaum“ als Walzer mit Glockenspiel, Flöte und Schlittenglöckchen. Über 🔊 öffnest du ein Menü, in dem du die Lautstärke von Geräuschen und Musik getrennt einstellst; die Einstellungen bleiben im Browser gespeichert. Alle Klänge werden mit der Web Audio API in [audio.js](audio.js) erzeugt; es werden keine Audiodateien geladen.

## Lokal starten

Das Spiel besteht nur aus statischen Dateien und braucht keinen Build-Schritt und keine Abhängigkeiten.

```bash
git clone https://github.com/csae8092/gta-lale.git
cd gta-lale
uv run python -m http.server
```

Danach <http://localhost:8000> im Browser öffnen. Das Spiel braucht einen Webserver, weil die Missionen per `fetch` aus [missions/](missions/) geladen werden; öffnest du `index.html` direkt als Datei, gibt es nur freie Fahrt ohne Missionen. Auch das Kopieren von Koordinaten per Rechtsklick funktioniert nur über `http://localhost` oder HTTPS.

## Missionen

Jede Mission ist eine JSON-Datei im Ordner [missions/](missions/). Damit das Spiel sie findet, muss der Dateiname in [missions/index.json](missions/index.json) eingetragen sein (statische Server wie GitHub Pages können keine Ordner auflisten).

```json
{
    "title": "Reinhard ist ins Wasser gefallen",
    "caller": "sebi",
    "person": "reinhard",
    "picture": "🎣 💦 🥶",
    "description": "Reinhard war beim Fischen an der Donaulände und ist ins Wasser geplumpst! …",
    "mission_location": "donaulaende",
    "mission_end": "reinhards_haus",
    "pickup_message": "Brrr! Reinhard tropft dir den ganzen Sitz voll. Ab nach Hause!",
    "success_message": "Super, {name}! Reinhard sitzt schon in der warmen Badewanne."
}
```

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `title` | ja | Überschrift der Mission |
| `caller` | nein | Wer anruft: eine Personen-ID (z. B. `"sebi"`, im Handy steht dann „Sebi“ mit ihrem Emoji) oder freier Text (z. B. `"Polizei"`). Standard: „Unbekannte Nummer“ |
| `person` | nein | Personen-ID der Person, die abgeholt wird |
| `picture` | nein | Ein paar Emojis als Bild zur Mission, z. B. `"🎣 💦 🥶"` |
| `description` | ja | Auftrag, steht im Handy nach der Begrüßung |
| `mission_location` | ja (außer mit `collect`) | Abholort: eine Orts-ID (z. B. `"bahnhof"`) oder ein Punkt `[X, Y]` |
| `collect` | nein | Statt eines Abholorts: 1 bis 5 Dinge, die wie die Kinder auf den Fahrrädern durch den Ort laufen und alle eingesammelt werden müssen, z. B. `[{"name": "Glitzerstern", "emoji": "🦄"}]`. Optional je Eintrag: `color` (Farbe von Name und Punkt auf der Übersichtskarte), `speed` (Standard 8) |
| `mission_end` | ja | Ziel: eine Orts-ID oder ein Punkt `[X, Y]` |
| `theme` | nein | `"winter"`: Solange die Mission läuft, ist die Karte verschneit, es schneit und die Musik spielt „O Tannenbaum“. Danach wird es wieder Sommer. |
| `greeting` | nein | Begrüßung, Standard: `Hey {name}!` |
| `pickup_message` | nein | Meldung beim Abholen |
| `success_message` | nein | Nachricht aufs Handy, wenn die Mission geschafft ist |

In allen Texten wird `{name}` durch den Namen des Spielers ersetzt. Koordinaten bekommst du per Rechtsklick auf die Karte; das Spiel setzt die Punkte automatisch auf die nächstgelegene Straße. Ungültige Missionsdateien werden übersprungen und in der Browser-Konsole gemeldet.

## Personen und Orte

Personen und Orte stehen als eigene Objekte in [data/persons.json](data/persons.json) und [data/places.json](data/places.json); Missionen verweisen über ihre `id` darauf. Spiel und Editor lesen beide Dateien über [entities.js](entities.js).

```json
{ "id": "mama", "first_name": "Sabine", "last_name": "Huber", "nickname": "Mama", "age": 42, "emoji": "👩", "home": [982.3, 1062.6] }
```

| Feld (Person) | Bedeutung |
| --- | --- |
| `id` | Eindeutiger Schlüssel, z. B. `"mama"` |
| `first_name`, `last_name` | Vorname, Nachname |
| `nickname` | Optional: so heißt die Person im Spiel („Mama“, „Wirt Flo“); sonst wird der Vorname angezeigt |
| `age` | Alter |
| `emoji` | Bild der Person, z. B. im Handy als Anrufer |
| `home` | Wohnadresse als Punkt `[X, Y]`, oder `null` (wohnt nicht in Langenlebarn) |

```json
{ "id": "zuhause", "name": "Zuhause", "emoji": "🏠", "location": [982.3, 1062.6], "home_of": ["mama", "papa", "hanna"] }
```

| Feld (Ort) | Bedeutung |
| --- | --- |
| `id` | Eindeutiger Schlüssel, z. B. `"bahnhof"` |
| `name` | Name des Orts |
| `emoji` | Bild des Orts |
| `location` | Punkt `[X, Y]` auf der Karte |
| `home_of` | Liste der Personen-IDs, die hier wohnen (kann leer sein). Ihr `home` ist derselbe Punkt wie `location`. |

Für Dinge, die es nicht als Emoji gibt, liegen eigene Bilder in `img/`. Sie werden mit einem Kürzel eingetragen, z. B. `":trainer:"` für den Fußballtrainer, `":oma_dutt:"` oder `":bauernhof:"` – das geht bei `emoji` und im Missions-Feld `picture`. Im Editor sind sie unter **Gesichter** und **Gebäude** zum Antippen.

Die meisten Bilder (über 40 Gesichter, über 20 Gebäude) baut ein Skript, das auch die Liste `img/pictures.js` schreibt:

```bash
uv run scripts/build_pictures.py
```

Ein neues Gesicht oder Gebäude: in `scripts/build_pictures.py` bei `FACES` bzw. `BUILDINGS` eintragen und das Skript laufen lassen. Ein von Hand gezeichnetes SVG nach `img/` legen und bei `HANDMADE` eintragen.

Nachnamen, Alter und einige Wohnorte sind erfunden und dürfen gerne durch echte Angaben ersetzt werden – am einfachsten in der Missions-Werkstatt (siehe unten). Im Missions-Assistenten werden Personen und Orte aus diesen Listen angetippt; die Mission speichert dann ihre IDs. Wer einen anderen Namen schreibt oder einen Punkt auf der Karte verschiebt, bekommt stattdessen Text bzw. Koordinaten.

## Missions-Werkstatt (Editor)

Mit dem Editor können Kinder – gemeinsam mit einem Erwachsenen – eigene Missionen bauen. Er fragt Schritt für Schritt:

1. **Was ist passiert?** Ideen zum Antippen (ins Wasser gefallen, Regen, vergessen, Zug, Party, Tier weggelaufen, wehgetan, eingekauft oder eigene Idee)
2. **Wer braucht Hilfe?** Eine Person aus [data/persons.json](data/persons.json) antippen oder einen Namen schreiben
3. **Wo ist die Person?** und 4. **Wohin soll sie?** Einen bekannten Ort antippen (die Karte springt hin, der Text bekommt z. B. „am Bahnhof“) oder auf der Karte auf eine Straße tippen und den Ort selbst benennen („beim Badeteich“, „nach Hause“ …)
5. **Wer ruft dich an?** Eine Person antippen, „Polizei“, „Feuerwehr“ oder einen Namen schreiben
6. **Bilder aussuchen:** bis zu drei Emojis
7. **Fertig!** Vorschau im Handy-Look, Erwachsene können die Texte noch anpassen, dann speichern und mit 🎮 gleich im Spiel ausprobieren.

Auf der Startseite stehen alle Missionen; antippen bearbeitet, 🗑 löscht. Ein halb fertiger Entwurf bleibt im Browser erhalten.

Über die Reiter **🧑 Personen** und **📍 Orte** lassen sich Personen und Orte anlegen, ändern und löschen. Bei einer Person wählst du den Wohnort aus der Liste der Orte, bei einem Ort tippst du auf die Karte und wählst, wer dort wohnt. `home` und `home_of` bleiben dabei automatisch zusammenpassend. Personen und Orte, die eine Mission verwendet, lassen sich nicht löschen. Das Bearbeiten funktioniert nur mit dem lokalen Server (siehe unten), der in `data/persons.json` und `data/places.json` schreibt; ohne ihn sind die Listen nur zum Anschauen.

**Gesicht selber bauen:** Im Personen-Formular öffnet **🎨 Gesicht selber bauen** einen Baukasten mit großer Vorschau. Über Reiter wählst du Haut, Frisur (auch kurz, schulterlang, lang, sehr lang), Haarfarbe, Augenfarbe, Brille, Bart, Kleidung und Kleiderfarbe, etwas für den Kopf (z. B. Kappe, Krone, Zauberhut, Einhorn-Haarreif, Weihnachtsmütze), ein Spielzeug (z. B. Teddy, Ball, Luftballon, Zauberstab) und Extras wie Sommersprossen oder Wimpern. Jede Auswahl ist als kleines Bild zu sehen, so geht es auch ohne Lesen. 🎲 würfelt ein Gesicht aus. Gespeichert wird das Gesicht als Kürzel im Feld `emoji`, z. B. `":gesicht_080200c52a01:"`; es funktioniert damit überall, wo auch `":trainer:"` geht. Gezeichnet wird es von [faces.js](faces.js). Neue Teile dort immer nur **hinten** an die Listen anhängen, sonst ändern sich gespeicherte Gesichter.

**Lokal mit Speichern in den Ordner:**

```bash
uv run scripts/mission_editor.py
```

Das Skript (nur Python-Standardbibliothek) startet einen Server auf <http://localhost:8001/editor.html>, der nur auf dem eigenen Rechner erreichbar ist, und öffnet den Browser. Neue Missionen landen als `missions/m_NNN.json` und werden in `missions/index.json` eingetragen, Personen und Orte in `data/` – danach nur noch committen. Optionen: `--port 9000`, `--no-browser`.

**Ohne Skript, z. B. auf GitHub Pages:** `editor.html` funktioniert genauso, speichert aber im Local Storage des Browsers. Das Spiel lädt diese Missionen zusätzlich, sie sind also im selben Browser sofort spielbar, aber nicht für andere. Mit ⬇ lässt sich eine Mission als JSON-Datei herunterladen, um sie später in den Ordner zu übernehmen (Datei nach `missions/` kopieren und in `index.json` eintragen).

`index.html?mission=m_006.json` lässt das Handy nach etwa 3 Sekunden mit genau dieser Mission klingeln – so funktioniert der 🎮-Knopf.

**Geheime Missionen:** Eine Missionsdatei, die *nicht* in `missions/index.json` steht, ruft nie zufällig an. Sie kommt nur über ihren Dateinamen ohne `.json`: `index.html?mission=2412` lädt [missions/2412.json](missions/2412.json) – die Weihnachtsmission, in der das Christkind Hilfe beim Einsammeln von drei Prinzessinnen-Einhörnern braucht.

## Projektstruktur

| Datei | Inhalt |
| --- | --- |
| [index.html](index.html) | Seitenaufbau, Menüs, Schaltflächen und Touch-Steuerung |
| [game.js](game.js) | Spiellogik: Straßengraph, Fahrphysik, Missionen, Kinder, Zeichnen, Übersichtskarte, Lautstärke-Menü, Eingaben |
| [audio.js](audio.js) | Motor, Klangeffekte und Hintergrundmusik (Web Audio API) |
| [missions/](missions/) | Missionen als JSON, aufgelistet in `missions/index.json` |
| [data/](data/) | Personen (`persons.json`) und Orte (`places.json`) |
| [entities.js](entities.js) | Lädt Personen und Orte und löst die Verweise in den Missionen auf (Spiel und Editor) |
| [faces.js](faces.js) | Zeichnet selbst gebaute Gesichter (`:gesicht_…:`) aus Haaren, Augen, Kleidung, Hut, Spielzeug … |
| [map-data.js](map-data.js) | Vorbereitete Karten­daten (Straßen, Gebäude, Flächen, Bahn, Gewässer) als `MAP_DATA` – wird erzeugt, nicht von Hand bearbeiten |
| [scripts/build_map_data.py](scripts/build_map_data.py) | Erzeugt `map-data.js` aus OpenStreetMap |
| [editor.html](editor.html), [editor.js](editor.js), [editor.css](editor.css) | Missions-Werkstatt (Editor für Kinder) |
| [scripts/mission_editor.py](scripts/mission_editor.py) | Lokaler Server für den Editor, schreibt in `missions/` |
| [style.css](style.css) | Gestaltung |
| `.nojekyll` | Sorgt dafür, dass GitHub Pages die Dateien unverändert ausliefert |

## Kartendaten neu erzeugen

`map-data.js` wird mit [scripts/build_map_data.py](scripts/build_map_data.py) aus aktuellen OpenStreetMap-Daten gebaut. Das Projekt verwendet [uv](https://docs.astral.sh/uv/); das Skript selbst braucht nur die Python-Standardbibliothek:

```bash
uv run scripts/build_map_data.py                  # Download über die Overpass API
uv run scripts/build_map_data.py --source osmapi  # Alternative, falls Overpass überlastet ist
uv run scripts/build_map_data.py --save osm.json  # Rohdaten zusätzlich speichern
uv run scripts/build_map_data.py --input osm.json # gespeicherte Rohdaten erneut verwenden
```

Das Skript übernimmt alle Wege, die mindestens einen Punkt im Spielbereich (16,105–16,140° O, 48,322–48,338° N) haben, und rechnet sie in Spielkoordinaten um (etwa 1 Einheit pro Meter, Ursprung in der Nordwestecke). Welche Straßen-, Flächen- und Gewässertypen übernommen werden, steht oben im Skript.

Der Startpunkt (`start`, `cyclistNetworkStart`) und die Weltgröße (`world`) sind in [game.js](game.js) fest in diesen Koordinaten eingetragen. Wenn du den Kartenausschnitt oder die Projektion änderst, musst du sie dort anpassen. Nach einer Aktualisierung kurz prüfen, ob der Startpunkt noch an einer Straße liegt; sonst meldet das Spiel „Startpunkt ist nicht mit dem Straßennetz verbunden“.

## Veröffentlichung

Die Seite wird über GitHub Pages direkt aus dem Branch `main` ausgeliefert. Ein Push auf `main` reicht, um die Online-Version zu aktualisieren.

## Kartendaten und Lizenz

Die Straßen und Gebäude basieren auf Daten © [OpenStreetMap-Mitwirkende](https://www.openstreetmap.org/copyright), verfügbar unter der [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/). Die Kartendaten liegen lokal in [map-data.js](map-data.js); das Spiel benötigt keinen Kartendienst.
