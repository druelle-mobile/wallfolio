# Wallfolio

[![CI](https://github.com/druelle-mobile/wallfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/druelle-mobile/wallfolio/actions/workflows/ci.yml)

A Home Assistant dashboard card for wall tablets: your cards on full screen pages you swipe, and **anyone at the
tablet can move, resize and hide the cards with a long press**. No edit mode, no administrator account.

![Home page of a wall tablet, with tabs for the other pages](docs/pages.png)

- **Uses your cards as they are.** Each page takes the same `sections` as a normal *Sections* view, with built-in or
  custom cards.
- **Long press to rearrange.** Hold a card for one second, then drag it, also to another page. *Done*, *Cancel* and
  *Original layout* are on screen. Each dropped card is saved at once.
- **Tap to resize or hide.** In that same mode, tap a card, then pull its corner or choose *Hide*. Hidden cards stay
  visible in the mode, faded, so they are easy to bring back.
- **Add cards from the screen**, if you allow it: search a device, choose its form (tile, graph, thermostat...), done.
- **One layout per user.** Order, sizes, hidden and added cards are kept in Home Assistant, in the data of the signed-in
  user, so a non-admin account can do it, and it survives a new tablet or an emptied cache. Your dashboard is never
  modified.
- **Also:** page change on alert (a doorbell), dim clock at night, optional code before arranging.
- **Several screens stay in step.** Screens signed in as the same user show the same layout, live.
- **Hard to break.** Cards the saved layout does not know appear where the dashboard puts them, so none can get lost. A
  rearrange mode left on closes itself after two minutes.
- **Light on old tablets.** Swiping is the browser's own scrolling. One file, no dependency, no recent CSS required.

The interface is in English and French.

![Arranging mode: a card picked, with its corner to resize it and a Hide button](docs/arrange.png)

## Is it the right card for you?

| You want | Look at |
|---|---|
| Swipe between a few cards inside a normal dashboard, with dots, effects, autoplay | [Simple Swipe Card](https://github.com/nutteloost/simple-swipe-card) |
| Pages that loop endlessly on a phone | [Endless Pager Card](https://github.com/1404423/endless-pager-card) |
| A complete, designed wall tablet interface, also editable on the tablet | [LuxFrame](https://github.com/wallacegsr/luxframe) |
| Place and resize cards freely, to the pixel | [Drag & Drop Card](https://github.com/Prosono/Drag-And-Drop-Card) |
| Your own cards on pages, that each user can arrange on the spot, without admin rights | this card |

The page change on alert, the code and the night page were inspired by LuxFrame. No code was taken from it.

## Installation

Needs Home Assistant 2024.11 or later. Tested with 2024.11.3 and 2026.12.4, in a recent Chrome. The code avoids what
Chrome 101 lacks, but it has not been tried on such an old browser, nor on Safari or Firefox: reports are welcome.

The clock among the cards to add needs 2025.4. Live updates between screens need a version that has the
`frontend/subscribe_user_data` command (2025.6 has it); without it, a screen reads the layout again when it comes back to
the foreground.

**HACS** (called *Marketplace* in recent Home Assistant versions): add this repository as a custom repository of type
*Dashboard*, download *Wallfolio*, then reload the browser.

**By hand:** copy `dist/wallfolio.js` to `config/www/`, then add `/local/wallfolio.js` as a *JavaScript
module* in *Settings > Dashboards > Resources*.

## Use

Create a view of type **Panel (single card)** and add the card to it. The visual editor covers everything: pages,
sections, cards and options. In YAML:

```yaml
type: custom:wallfolio-card
reset_after: 60
rearrange: true
layout_key: hallway
pages:
  - name: Home
    icon: mdi:home
    sections:
      - cards:
          - type: heading
            heading: Lights
          - type: tile
            entity: light.living_room
            grid_options:
              columns: 6
          - type: tile
            entity: light.kitchen
            grid_options:
              columns: 6
      - cards:
          - type: weather-forecast
            entity: weather.home
            forecast_type: daily
  - name: Energy
    icon: mdi:flash
    sections:
      - column_span: 2
        cards:
          - type: history-graph
            entities:
              - sensor.power
```

| Option | Default | |
|---|---|---|
| `pages` | required | See below |
| `reset_after` | `60` | Seconds without touching before going back to the first page. `0`: never |
| `max_columns` | `3` | Most columns of sections side by side. Fewer are used when they would be under 360 px wide |
| `rearrange` | `false` | Long press to move, resize and hide cards. On for cards created from the card picker |
| `add_cards` | `false` | Also add cards from the screen. `true`, or a list of domains such as `[light, cover, sensor]`. See below |
| `code` | none | 4 to 8 digits, in quotes, asked before arranging |
| `alerts` | none | Pages to show when something happens. See below |
| `night` | none | Dim clock at night. See below |
| `layout_key` | `default` | Name under which the layout is kept, for each user. Give two cards two names, or they overwrite each other |
| `rearrange_timeout` | `120` | Seconds without touching before the rearrange mode closes, keeping the layout |

Each page takes `name`, `icon`, `sections` and an optional `id`. Each section takes `cards`, `column_span` and an
optional `id`. Cards take their usual `grid_options` and `visibility`.

### Adding cards from the screen

With `add_cards`, the arranging mode gets an *Add* button. It lists the entities of the signed-in user, by name or by
room, without the hidden, configuration and diagnostic ones. The new card lands next to the card you picked, or in the
emptiest section of the page. Typing a text also offers it as a title. An added card has *Remove* instead of *Hide*.

**It is off by default for a reason:** anyone at the screen can then add, and use, any device this user has access to,
locks and alarms included. Give a list of domains to stay in control. Only a few simple forms are available, and other
cards are still added in the dashboard. *Original layout* also removes the added cards.

![List of the entities to add](docs/add.png)

### Page change on alert

```yaml
alerts:
  - entity: binary_sensor.doorbell   # triggers when it turns "on"
    page: Entrance                   # name or id of the page
  - entity: alarm_control_panel.home
    state: [pending, triggered]
    page: Security
    duration: 0
```

The card turns to that page, says why, and goes back after `duration` seconds (30 by default; `0`: when the state ends).
If someone touches the screen meanwhile, the page stays. Nobody is interrupted while typing or arranging. For `event` and
`button` entities, each change counts. It only works while this card is on screen.

### Night clock

```yaml
night:
  from: "22:30"
  to: "07:00"
  after: 60          # seconds without touching
```

A dim clock on black covers the whole screen, and moves a little every minute. A touch closes it and does nothing else;
an alert closes it too. Instead of hours, `entity: input_boolean.night` shows it while that entity is on. It does not
change the brightness of the tablet itself.

![Night clock](docs/night.png)

### Code before arranging

`code: "1234"` asks for a code after the long press. It is there to avoid accidents: it can be read in the dashboard, and
it does not protect the devices on the pages.

### Make it the home page of a tablet

Give the tablet its own Home Assistant user, without administrator rights, and choose the dashboard holding this card as
that user's default dashboard. To hide the header and the sidebar, see
[Kiosk Mode](https://github.com/NemesisRE/kiosk-mode).

## Good to know

- **A layout wins over the dashboard.** Once a user has moved cards, changing their order in the dashboard has no
  effect for that user until *Original layout*. Adding or removing cards works as usual.
- **Moving pages in YAML.** Saved layouts refer to pages and sections by position. Give them an `id` before you reorder
  them. The visual editor does it for you.
- **Changing the entity or the title of a card** makes it a new card: it goes back to its place and size in
  the dashboard, and shows up again if it was hidden.
- **Hold actions** still work when you let go before one second. Sliders, text fields and maps keep the long press for
  themselves; hold another part of the card.
- **Anyone who can touch the screen can move the cards.** Set `rearrange: false` for a screen in a public place. Moving
  cards gives access to nothing: this is no security feature, in either direction.
- `visibility`, `background` and `theme` of a *section* are not supported. Use the `visibility` of the cards.
- All pages are loaded at once. On a weak tablet, avoid many live cameras.
- Rearranging needs a finger or a mouse; there is no keyboard equivalent yet.
- **Sizes** go by quarters of a section and by whole rows, within the limits each card declares. Most built-in
  cards adapt to a smaller height (graphs, thermostat, media). A card that cannot is cut. Sizes are shared by all
  screens using the same layout, phone included.
- **Hiding is not blocking.** A hidden card is still loaded, and anyone can bring it back.

See [ROADMAP.md](ROADMAP.md) for ideas, and for what this card will not do.

## Development

No build step: edit `dist/wallfolio.js`. `python -m http.server` in this folder, then `/tests/`, shows the card with
stand-in cards, without Home Assistant (`?lang=fr`, `?editor`).

- `python tests/run.py` tests it in Chrome with real touch input. It only needs Python and Chrome.
- `tests/home_assistant.sh 2026.12.4` tests it in a real Home Assistant, started in Docker then removed (Linux).

The CI runs both, with the oldest Home Assistant supported and the current one. Pull request titles start with `feat:`,
`fix:`, `docs:`, `ci:`, `test:`, `refactor:` or `chore:`: the next version and its changelog come from them.

## License

[MIT](LICENSE)
