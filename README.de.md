# Wallfolio

[English](README.md) · [Français](README.md#français) · **Deutsch** · [Español](README.es.md)

Eine Dashboard-Karte für Home Assistant auf Wandtablets: deine Karten auf bildschirmfüllenden Seiten zum Wischen, und
**jeder am Tablet kann die Karten durch langes Drücken verschieben, ausblenden und in der Größe ändern**. Ohne
Bearbeitungsmodus, ohne Administratorkonto. Die Oberfläche gibt es auf Deutsch, Englisch, Französisch und Spanisch.

*Diese Übersetzung wurde noch nicht von Muttersprachlern gelesen. Korrekturen sind willkommen.*

![Startseite eines Wandtablets, mit Tabs für die anderen Seiten](docs/pages.png)

- **Deine Karten, wie sie sind.** Jede Seite nimmt dieselben `sections` wie eine normale *Abschnitte*-Ansicht, mit
  eingebauten oder eigenen Karten.
- **Langes Drücken zum Anordnen.** Halte eine Karte eine Sekunde lang und ziehe sie dann, auch auf eine andere Seite.
  *Fertig*, *Abbrechen* und *Ursprungslayout* stehen auf dem Bildschirm. Jede abgelegte Karte wird sofort gespeichert.
- **Antippen, um die Größe zu ändern oder auszublenden.** Tippe im selben Modus eine Karte an und ziehe an ihrer Ecke,
  oder wähle *Ausblenden*. Ausgeblendete Karten bleiben dort blass sichtbar, damit du sie zurückholen kannst.
- **Karten am Bildschirm hinzufügen**, wenn du es erlaubst: Gerät suchen, Form wählen (Kachel, Diagramm, Thermostat...).
- **Ein Layout pro Benutzer.** Reihenfolge, Größen, ausgeblendete und hinzugefügte Karten liegen in Home Assistant, in den
  Daten des angemeldeten Benutzers. Ein Konto ohne Administratorrechte genügt, und das Layout übersteht ein neues Tablet
  oder einen geleerten Cache. Dein Dashboard wird nie verändert.
- **Außerdem:** Seitenwechsel bei einer Meldung (Türklingel), dunkle Uhr in der Nacht, optionaler Code vor dem Anordnen.
- **Mehrere Bildschirme bleiben gleich.** Alle mit demselben Benutzer zeigen dasselbe Layout, live.
- **Schwer kaputt zu machen.** Karten, die das gespeicherte Layout nicht kennt, erscheinen dort, wo das Dashboard sie
  hinstellt: Keine geht verloren. Ein vergessener Anordnungsmodus schließt sich nach zwei Minuten von selbst.
- **Leicht für alte Tablets.** Gewischt wird mit dem Scrollen des Browsers. Eine einzige Datei, keine Abhängigkeit, kein
  neues CSS nötig.

![Anordnungsmodus: eine gewählte Karte mit der Ecke zum Ändern der Größe und der Schaltfläche zum Ausblenden](docs/arrange.png)

## Ist es die richtige Karte für dich?

| Du möchtest | Sieh dir an |
|---|---|
| In einem normalen Dashboard zwischen einigen Karten wischen, mit Punkten, Effekten, automatischem Wechsel | [Simple Swipe Card](https://github.com/nutteloost/simple-swipe-card) |
| Seiten in einer Endlosschleife auf dem Handy | [Endless Pager Card](https://github.com/1404423/endless-pager-card) |
| Eine vollständige, gestaltete Oberfläche fürs Wandtablet, auch am Tablet bearbeitbar | [LuxFrame](https://github.com/wallacegsr/luxframe) |
| Karten frei platzieren und in der Größe ändern, auf den Pixel genau | [Drag & Drop Card](https://github.com/Prosono/Drag-And-Drop-Card) |
| Eigene Karten auf Seiten, die jeder Benutzer vor Ort anordnet, ohne Administratorrechte | diese Karte |

Der Seitenwechsel, der Code und die Nachtseite sind von LuxFrame inspiriert. Es wurde kein Code daraus übernommen.

## Installation

Benötigt Home Assistant 2024.11 oder neuer. Getestet mit 2024.11.3 und 2026.12.4, in einem aktuellen Chrome. Der Code
vermeidet, was Chrome 101 fehlt, wurde aber weder mit einem so alten Browser noch mit Safari oder Firefox ausprobiert:
Rückmeldungen sind willkommen.

Die Uhr unter den hinzufügbaren Karten braucht 2025.4. Die Live-Aktualisierung zwischen Bildschirmen braucht eine Version
mit dem Befehl `frontend/subscribe_user_data` (2025.6 hat ihn). Sonst liest ein Bildschirm das Layout neu, wenn er
wieder in den Vordergrund kommt.

[![Wallfolio in HACS öffnen](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=druelle-mobile&repository=wallfolio&category=plugin)

**HACS** (in neueren Versionen von Home Assistant *Marketplace* genannt): Nutze die Schaltfläche oben oder füge dieses
Repository als benutzerdefiniertes Repository vom Typ *Dashboard* hinzu. Lade *Wallfolio* herunter und lade den Browser
neu.

**Von Hand:** Kopiere `dist/wallfolio.js` nach `config/www/` und füge `/local/wallfolio.js` als *JavaScript-Modul* in den
Ressourcen der Dashboards hinzu.

## Verwendung

Erstelle eine Ansicht vom Typ **Panel (einzelne Karte)** und füge die Karte hinzu. Der visuelle Editor deckt alles ab:
Seiten, Abschnitte, Karten und Optionen. In YAML:

```yaml
type: custom:wallfolio-card
reset_after: 60
rearrange: true
layout_key: flur
pages:
  - name: Start
    icon: mdi:home
    sections:
      - cards:
          - type: heading
            heading: Lichter
          - type: tile
            entity: light.wohnzimmer
            grid_options:
              columns: 6
          - type: tile
            entity: light.kueche
            grid_options:
              columns: 6
  - name: Energie
    icon: mdi:flash
    sections:
      - column_span: 2
        cards:
          - type: history-graph
            entities:
              - sensor.leistung
```

| Option | Standard | |
|---|---|---|
| `pages` | erforderlich | Siehe unten |
| `reset_after` | `60` | Sekunden ohne Berührung bis zur Rückkehr auf die erste Seite. `0`: nie |
| `max_columns` | `3` | Höchstens so viele Spalten nebeneinander. Es werden weniger, wenn sie schmaler als 360 px wären |
| `rearrange` | `false` | Langes Drücken zum Verschieben, Ausblenden und Ändern der Größe. An bei Karten aus der Kartenauswahl |
| `add_cards` | `false` | Auch Karten am Bildschirm hinzufügen. `true` oder eine Liste von Domänen wie `[light, cover, sensor]` |
| `code` | keiner | 4 bis 8 Ziffern in Anführungszeichen, vor dem Anordnen abgefragt |
| `alerts` | keine | Seiten, die bei einem Ereignis erscheinen |
| `night` | keine | Dunkle Uhr in der Nacht |
| `layout_key` | `default` | Name des Layouts, für jeden Benutzer. Zwei Karten brauchen zwei Namen, sonst überschreiben sie sich |
| `rearrange_timeout` | `120` | Sekunden ohne Berührung, bis sich der Anordnungsmodus schließt und das Layout behält |

Jede Seite nimmt `name`, `icon`, `sections` und bei Bedarf `id` und `max_columns` (ihr eigener Höchstwert statt dem der
Karte). Jeder Abschnitt nimmt `cards`, `column_span` und bei Bedarf `id`. Karten behalten ihre üblichen `grid_options` und
`visibility`.

### Karten am Bildschirm hinzufügen

Mit `add_cards` bekommt der Anordnungsmodus die Schaltfläche *Hinzufügen*. Sie listet die Entitäten des angemeldeten
Benutzers nach Name oder Raum auf, ohne die versteckten und die zur Konfiguration oder Diagnose. Die neue Karte landet
neben der angetippten, sonst im leersten Abschnitt der Seite. Ein eingegebener Text lässt sich auch als Titel einfügen.
Eine hinzugefügte Karte hat *Entfernen* statt *Ausblenden*.

**Das ist absichtlich ausgeschaltet:** Jeder am Bildschirm kann dann jedes Gerät hinzufügen und bedienen, auf das dieser
Benutzer Zugriff hat, auch Schlösser und Alarmanlagen. Mit einer Liste von Domänen behältst du die Kontrolle. Es gibt nur
einige einfache Formen; andere Karten fügst du weiter im Dashboard hinzu. *Ursprungslayout* entfernt auch die
hinzugefügten Karten.

![Liste der Entitäten zum Hinzufügen](docs/add.png)

### Seitenwechsel bei einer Meldung

```yaml
alerts:
  - entity: binary_sensor.tuerklingel   # löst aus, wenn sie "on" wird
    page: Eingang                       # Name oder id der Seite
  - entity: alarm_control_panel.haus
    state: [pending, triggered]
    page: Sicherheit
    duration: 0
```

Die Karte wechselt zu dieser Seite, nennt den Grund und kehrt nach `duration` Sekunden zurück (Standard 30; `0`: wenn der
Zustand endet). Berührt inzwischen jemand den Bildschirm, bleibt die Seite. Wer gerade tippt oder anordnet, wird nicht
unterbrochen. Bei `event`- und `button`-Entitäten zählt jede Änderung. Das geht nur, solange diese Karte zu sehen ist.

### Nachtuhr

```yaml
night:
  from: "22:30"
  to: "07:00"
  after: 60          # Sekunden ohne Berührung
```

Eine dunkle Uhr auf Schwarz bedeckt den ganzen Bildschirm und wandert jede Minute ein wenig. Eine Berührung schließt sie
und löst sonst nichts aus; eine Meldung schließt sie ebenfalls. Statt Uhrzeiten zeigt `entity: input_boolean.nacht` sie,
solange diese Entität an ist. Die Helligkeit des Tablets ändert sie nicht.

![Nachtuhr](docs/night.png)

### Code vor dem Anordnen

`code: "1234"` fragt nach dem langen Drücken einen Code ab. Er verhindert Versehen: Er steht lesbar im Dashboard und
schützt die Geräte auf den Seiten nicht.

### Als Startseite eines Tablets

Gib dem Tablet einen eigenen Benutzer in Home Assistant, ohne Administratorrechte, und wähle das Dashboard mit dieser
Karte als dessen Standard-Dashboard. Um Kopfzeile und Seitenleiste auszublenden, siehe
[Kiosk Mode](https://github.com/NemesisRE/kiosk-mode).

## Gut zu wissen

- **Das Layout hat Vorrang vor dem Dashboard.** Hat ein Benutzer Karten verschoben, wirkt eine neue Reihenfolge im
  Dashboard für ihn erst wieder nach *Ursprungslayout*. Karten hinzufügen oder entfernen geht wie gewohnt.
- **Seiten in YAML verschieben.** Gespeicherte Layouts verweisen auf die Position von Seiten und Abschnitten. Gib ihnen
  vorher eine `id`. Der visuelle Editor macht das für dich.
- **Entität oder Titel einer Karte ändern** macht sie zu einer neuen Karte: Sie kehrt an ihren Platz und zu ihrer Größe im
  Dashboard zurück und erscheint wieder, falls sie ausgeblendet war.
- **Aktionen beim Halten** funktionieren weiter, wenn du vor einer Sekunde loslässt. Regler, Textfelder und Landkarten
  behalten das lange Drücken für sich: Halte eine andere Stelle der Karte.
- **Jeder, der den Bildschirm berührt, kann Karten verschieben.** Setze `rearrange: false` an öffentlichen Orten. Karten
  zu verschieben gibt auf nichts Zugriff: Das ist keine Sicherheitsfunktion, in keiner Richtung.
- `visibility`, `background` und `theme` eines *Abschnitts* werden nicht unterstützt. Nutze `visibility` der Karten.
- Alle Seiten werden auf einmal geladen. Vermeide auf einem schwachen Tablet viele Live-Kameras.
- Zum Anordnen braucht es Finger oder Maus; mit der Tastatur geht es noch nicht.
- **Größen** ändern sich in Vierteln eines Abschnitts und in ganzen Zeilen, in den Grenzen, die jede Karte angibt. Die
  meisten eingebauten Karten passen sich einer kleineren Höhe an (Diagramme, Thermostat, Medien). Kann eine Karte das
  nicht, wird sie abgeschnitten. Die Größen gelten für alle Bildschirme mit demselben Layout, auch für das Handy.
- **Ausblenden ist kein Sperren.** Eine ausgeblendete Karte wird weiter geladen, und jeder kann sie zurückholen.

Entwicklung und [Roadmap](ROADMAP.md) sind auf Englisch beschrieben. Lizenz: [MIT](LICENSE).
