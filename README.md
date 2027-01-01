# Wallfolio

[![CI](https://github.com/druelle-mobile/wallfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/druelle-mobile/wallfolio/actions/workflows/ci.yml)

**English** · [Français](#français) · [Deutsch](README.de.md) · [Español](README.es.md)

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

The interface is in English, French, German and Spanish. German and Spanish have not been read by a native speaker yet:
corrections are welcome.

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

[![Open Wallfolio in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=druelle-mobile&repository=wallfolio&category=plugin)

**HACS** (called *Marketplace* in recent Home Assistant versions): use the button above, or add this repository as a
custom repository of type *Dashboard*. Download *Wallfolio*, then reload the browser.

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

Each page takes `name`, `icon`, `sections`, and optionally `id` and `max_columns` (its own maximum, instead of the one of
the card). Each section takes `cards`, `column_span` and an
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

## Français

[English](#wallfolio) · **Français** · [Deutsch](README.de.md) · [Español](README.es.md)

Une carte de tableau de bord Home Assistant pour tablettes murales : vos cartes sur des pages plein écran à faire
glisser, et **n'importe qui devant la tablette peut déplacer, redimensionner et masquer les cartes par un appui long**.
Ni mode édition, ni compte administrateur. L'interface est en français, anglais,
allemand et espagnol.

- **Vos cartes telles quelles.** Chaque page accepte les mêmes `sections` qu'une vue *Sections* normale, avec les cartes
  de Home Assistant ou les vôtres.
- **Appui long pour ranger.** Appuyez une seconde sur une carte, puis faites-la glisser, même vers une autre page.
  *Terminé*, *Annuler* et *Disposition d'origine* sont à l'écran. Chaque carte posée est enregistrée aussitôt.
- **Toucher pour redimensionner ou masquer.** Dans ce même mode, touchez une carte, puis tirez son coin ou choisissez
  *Masquer*. Les cartes masquées y restent visibles, en transparence, pour pouvoir les remettre.
- **Ajouter des cartes depuis l'écran**, si vous l'autorisez : cherchez un appareil et choisissez sa forme (tuile,
  graphique, thermostat...).
- **Une disposition par utilisateur.** L'ordre, les tailles, les cartes masquées et ajoutées sont gardés dans Home
  Assistant, dans les données de l'utilisateur connecté. Un compte non administrateur suffit, et la disposition survit à
  un changement de tablette ou à un cache vidé. Votre tableau de bord n'est jamais modifié.
- **Et aussi :** changement de page sur alerte (une sonnette), horloge sombre la nuit, code facultatif avant de ranger.
- **Les écrans restent d'accord.** Ceux du même utilisateur montrent la même disposition, en direct.
- **Difficile à casser.** Une carte que la disposition enregistrée ne connaît pas apparaît là où le tableau de bord la
  place : aucune ne se perd. Un mode rangement oublié se ferme seul au bout de deux minutes.
- **Légère pour les vieilles tablettes.** Le balayage est le défilement du navigateur. Un seul fichier, aucune
  dépendance, aucun style récent exigé.

### Est-ce la bonne carte pour vous ?

| Vous voulez | Regardez |
|---|---|
| Faire glisser quelques cartes dans un tableau de bord normal, avec points, effets, défilement automatique | [Simple Swipe Card](https://github.com/nutteloost/simple-swipe-card) |
| Des pages qui tournent en boucle sur un téléphone | [Endless Pager Card](https://github.com/1404423/endless-pager-card) |
| Une interface murale complète et dessinée, modifiable aussi sur la tablette | [LuxFrame](https://github.com/wallacegsr/luxframe) |
| Placer et redimensionner les cartes librement, au pixel près | [Drag & Drop Card](https://github.com/Prosono/Drag-And-Drop-Card) |
| Vos propres cartes sur des pages, que chaque utilisateur range sur place, sans droits d'administrateur | cette carte |

Le changement de page sur alerte, le code et la page de nuit sont inspirés de LuxFrame. Aucun code n'en a été repris.

### Installation

Il faut Home Assistant 2024.11 ou plus récent. Testée avec 2024.11.3 et 2026.12.4, dans un Chrome récent. Le code évite ce
qui manque à Chrome 101, mais il n'a pas été essayé sur un navigateur aussi ancien, ni sur Safari ou Firefox : les
retours sont bienvenus.

L'horloge proposée dans l'ajout de cartes demande la version 2025.4. La mise à jour en direct entre écrans demande une
version qui connaît la commande `frontend/subscribe_user_data` (2025.6 l'a). Sinon, un écran relit la disposition quand
il revient au premier plan.

[![Ouvrir Wallfolio dans HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=druelle-mobile&repository=wallfolio&category=plugin)

**HACS** (appelé *Marketplace* dans les versions récentes de Home Assistant) : utilisez le bouton ci-dessus, ou ajoutez ce
dépôt comme dépôt personnalisé de type *Tableau de bord*. Téléchargez *Wallfolio*, puis rechargez le navigateur.

**À la main :** copiez `dist/wallfolio.js` dans `config/www/`, puis ajoutez `/local/wallfolio.js` comme *Module
JavaScript* dans les ressources des tableaux de bord.

### Utilisation

Créez une vue de type **Panneau (carte unique)** et ajoutez-y la carte. L'éditeur visuel couvre tout : pages,
sections, cartes et options. En YAML :

```yaml
type: custom:wallfolio-card
reset_after: 60
rearrange: true
layout_key: entree
pages:
  - name: Accueil
    icon: mdi:home
    sections:
      - cards:
          - type: heading
            heading: Lumières
          - type: tile
            entity: light.salon
            grid_options:
              columns: 6
          - type: tile
            entity: light.cuisine
            grid_options:
              columns: 6
  - name: Énergie
    icon: mdi:flash
    sections:
      - column_span: 2
        cards:
          - type: history-graph
            entities:
              - sensor.puissance
```

| Option | Par défaut | |
|---|---|---|
| `pages` | obligatoire | Voir plus bas |
| `reset_after` | `60` | Secondes sans toucher avant de revenir à la première page. `0` : jamais |
| `max_columns` | `3` | Nombre maximal de colonnes de sections côte à côte. Il y en a moins si elles faisaient moins de 360 px |
| `rearrange` | `false` | Appui long pour déplacer, redimensionner et masquer. Activé pour les cartes créées depuis le sélecteur |
| `add_cards` | `false` | Ajouter aussi des cartes depuis l'écran. `true`, ou une liste de domaines comme `[light, cover, sensor]` |
| `code` | aucun | 4 à 8 chiffres, entre guillemets, demandés avant de ranger |
| `alerts` | aucune | Pages à montrer quand quelque chose arrive |
| `night` | aucune | Horloge sombre la nuit |
| `layout_key` | `default` | Nom de la disposition, pour chaque utilisateur. Deux cartes doivent avoir deux noms, sinon elles s'écrasent |
| `rearrange_timeout` | `120` | Secondes sans toucher avant que le mode rangement se ferme, en gardant la disposition |

Chaque page accepte `name`, `icon`, `sections`, et si besoin `id` et `max_columns` (son propre maximum, au lieu de celui
de la carte). Chaque section accepte `cards`, `column_span` et un
`id` facultatif. Les cartes gardent leurs `grid_options` et `visibility` habituels.

#### Ajouter des cartes depuis l'écran

Avec `add_cards`, le mode rangement reçoit un bouton *Ajouter*. Il liste les entités de l'utilisateur connecté, par nom ou
par pièce, sans celles qui sont masquées, de configuration ou de diagnostic. La nouvelle carte se place à côté de celle
que vous avez touchée, ou dans la section la moins remplie de la page. Un texte tapé peut aussi devenir un titre. Une
carte ajoutée a *Retirer* au lieu de *Masquer*.

**Ce n'est pas activé par défaut, et c'est voulu :** toute personne devant l'écran peut alors ajouter, et utiliser, tout
appareil accessible à cet utilisateur, serrures et alarmes comprises. Donnez une liste de domaines pour garder la main.
Seules quelques formes simples sont proposées ; les autres cartes s'ajoutent dans le tableau de bord. *Disposition
d'origine* retire aussi les cartes ajoutées.

#### Changement de page sur alerte

```yaml
alerts:
  - entity: binary_sensor.sonnette   # se déclenche en passant à "on"
    page: Entrée                     # nom ou id de la page
  - entity: alarm_control_panel.maison
    state: [pending, triggered]
    page: Sécurité
    duration: 0
```

La carte passe à cette page, dit pourquoi, et revient après `duration` secondes (30 par défaut ; `0` : quand l'état se
termine). Si quelqu'un touche l'écran entre-temps, la page reste. Personne n'est interrompu en train d'écrire ou de
ranger. Pour les entités `event` et `button`, chaque changement compte. Cela ne marche que si cette carte est à l'écran.

#### Horloge de nuit

```yaml
night:
  from: "22:30"
  to: "07:00"
  after: 60          # secondes sans toucher
```

Une horloge sombre sur fond noir couvre tout l'écran, et bouge un peu chaque minute. Un toucher la ferme et ne fait rien
d'autre ; une alerte la ferme aussi. Au lieu des heures, `entity: input_boolean.nuit` l'affiche tant que cette entité est
active. La luminosité de la tablette ne change pas.

#### Code avant de ranger

`code: "1234"` demande un code après l'appui long. Il évite les accidents : il est lisible dans le tableau de bord, et il
ne protège pas les appareils présents sur les pages.

#### En faire l'accueil d'une tablette

Donnez à la tablette son propre utilisateur Home Assistant, sans droits d'administrateur, et choisissez le tableau de
bord de cette carte comme tableau par défaut de cet utilisateur. Pour masquer l'en-tête et la barre latérale, voyez
[Kiosk Mode](https://github.com/NemesisRE/kiosk-mode).

### Bon à savoir

- **La disposition l'emporte sur le tableau de bord.** Une fois que quelqu'un a déplacé des cartes, changer leur ordre
  dans le tableau de bord n'a plus d'effet pour lui jusqu'à *Disposition d'origine*. Ajouter ou retirer des cartes marche
  comme d'habitude.
- **Déplacer des pages en YAML.** Les dispositions enregistrées désignent les pages et sections par leur position.
  Donnez-leur un `id` avant de les réordonner. L'éditeur visuel le fait pour vous.
- **Changer l'entité ou le titre d'une carte** en fait une nouvelle carte : elle reprend sa place et sa taille du tableau
  de bord, et réapparaît si elle était masquée.
- **Les actions d'appui maintenu** marchent encore si vous relâchez avant une seconde. Curseurs, champs de texte et cartes
  géographiques gardent l'appui long pour eux : appuyez ailleurs sur la carte.
- **Toute personne qui touche l'écran peut déplacer les cartes.** Mettez `rearrange: false` pour un écran dans un lieu
  public. Déplacer des cartes ne donne accès à rien : ce n'est une sécurité ni dans un sens, ni dans l'autre.
- `visibility`, `background` et `theme` d'une *section* ne sont pas pris en charge. Utilisez `visibility` sur les cartes.
- Toutes les pages sont chargées en même temps. Sur une tablette faible, évitez beaucoup de caméras en direct.
- Ranger demande un doigt ou une souris ; il n'y a pas encore d'équivalent au clavier.
- **Les tailles** vont par quarts de section et par lignes entières, dans les limites que chaque carte annonce. La plupart
  des cartes de Home Assistant s'adaptent à une hauteur réduite (graphiques, thermostat, média). Une carte qui ne sait pas
  le faire est coupée. Les tailles sont communes à tous les écrans de la même disposition, téléphone compris.
- **Masquer n'est pas bloquer.** Une carte masquée reste chargée, et n'importe qui peut la remettre.

Le développement et la [feuille de route](ROADMAP.md) sont décrits en anglais. Les signalements de bug en français sont
bienvenus.
