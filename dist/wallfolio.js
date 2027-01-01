/**
 * Wallfolio - full screen pages for a Home Assistant wall tablet.
 *
 * Swiping is the browser's own scrolling (scroll-snap), so it stays smooth on slow devices.
 * A one second press on a card starts the rearrange mode. The dashboard itself is never
 * modified: the order, the sizes and the hidden cards are kept in the user data of the signed-in user.
 *
 * Plain JavaScript, no build step, no dependency, no network access of its own.
 */
const VERSION = '0.1.0'; // x-release-please-version
const TYPE = 'wallfolio-card';
const EDITOR = `${TYPE}-editor`;

const TEXTS = {
  en: {
    card: 'Card', page: 'Page {n}', done: 'Done', cancel: 'Cancel', original: 'Original layout',
    start: 'Let go, then drag the cards, also to an edge or a tab to change page. Tap a card to resize or hide it.',
    hide: 'Hide', show: 'Show', size: 'Original size',
    hidden: 'Hidden card. You can still see it here, to bring it back later.',
    add: 'Add', add_title: 'Add a card', remove: 'Remove', close: 'Close', search: 'Search', rooms: 'All rooms',
    more: '{n} more. Search or choose a room to see them.', nothing: 'Nothing found.',
    f_tile: 'Tile', f_graph: 'Graph', f_thermostat: 'Thermostat', f_humidifier: 'Humidifier', f_light: 'Dial', f_camera: 'Picture',
    f_media: 'Player', f_weather: 'Forecast', f_calendar: 'Calendar', f_todo: 'List', f_alarm: 'Keypad', f_clock: 'Clock', f_heading: 'Title: {n}',
    saved: 'Layout saved.', cancelled: 'Changes cancelled.',
    reset: 'Original layout restored. "Cancel" brings yours back.',
    failed: 'Could not save: this layout will be lost at the next reload.',
    overflow: 'This page is now taller than the screen: you will have to scroll to see all of it.',
    e_reset: 'Return to the first page after (seconds, 0 = never)', e_columns: 'Maximum number of columns',
    e_rearrange: 'Move, resize and hide the cards with a long press', e_key: 'Layout name',
    e_key_help: 'Screens using the same user and the same name share one layout.',
    e_timeout: 'Leave the rearrange mode after (seconds without touching)',
    code: 'Code to arrange the cards', wrong: 'Wrong code', wait: 'Too many tries. Wait {n} s.', erase: 'Erase',
    e_code_help: '4 to 8 digits. Avoids accidents, but is no protection: it can be read in the dashboard.', e_pin: 'Code asked before arranging',
    e_night: 'Night clock', e_night_on: 'Show a dim clock at night', e_from: 'From', e_to: 'To', e_after: 'After (seconds without touching)', e_night_entity: 'Or while this entity is on, instead of the hours',
    e_alerts: 'Page change on alert', e_add_alert: 'Add alert', e_entity: 'Entity', e_state: 'State that triggers it (empty: on)', e_page: 'Page to show',
    e_duration: 'Go back after (seconds, 0 = when it ends)',
    e_add: 'Also add cards from the screen', e_add_help: 'Anyone at the screen can then add, and use, any device this user can see. Leave it off if that includes a lock or an alarm.',
    e_page_columns: 'Maximum number of columns on this page (empty: as the card)',
    e_name: 'Page name', e_icon: 'Icon', e_span: 'Section width (columns)',
    e_section: 'Section {n}', e_add_page: 'Add page', e_add_section: 'Add section', e_add_card: 'Add card',
    e_before: 'Move before', e_next: 'Move after', e_delete: 'Delete', e_edit: 'Edit', e_close: 'Close',
    e_code: 'Code / visual editor',
    e_sure: 'Press again to delete',
    e_unavailable: 'The card editor could not be loaded. Use the code editor of this card instead.',
    s_home: 'Home', s_lights: 'Lights', s_second: 'Second page',
  },
  fr: {
    card: 'Carte', page: 'Page {n}', done: 'Terminé', cancel: 'Annuler', original: 'Disposition d’origine',
    start: 'Relâchez, puis faites glisser les cartes, aussi vers un bord ou un onglet pour changer de page. Touchez une carte pour la redimensionner ou la masquer.',
    hide: 'Masquer', show: 'Afficher', size: 'Taille d’origine',
    hidden: 'Carte masquée. Elle reste visible ici, pour pouvoir la remettre.',
    add: 'Ajouter', add_title: 'Ajouter une carte', remove: 'Retirer', close: 'Fermer', search: 'Rechercher', rooms: 'Toutes les pièces',
    more: '{n} de plus. Cherchez ou choisissez une pièce pour les voir.', nothing: 'Aucun résultat.',
    f_tile: 'Tuile', f_graph: 'Graphique', f_thermostat: 'Thermostat', f_humidifier: 'Humidificateur', f_light: 'Cadran', f_camera: 'Image',
    f_media: 'Lecteur', f_weather: 'Prévisions', f_calendar: 'Calendrier', f_todo: 'Liste', f_alarm: 'Clavier', f_clock: 'Horloge', f_heading: 'Titre : {n}',
    saved: 'Rangement enregistré.', cancelled: 'Rangement annulé.',
    reset: 'Disposition d’origine rétablie. « Annuler » pour revenir à la vôtre.',
    failed: 'Enregistrement impossible : le rangement sera perdu au prochain chargement.',
    overflow: 'Cette page dépasse maintenant de l’écran : il faudra défiler pour tout voir.',
    e_reset: 'Retour à la première page après (secondes, 0 = jamais)', e_columns: 'Nombre maximal de colonnes',
    e_rearrange: 'Déplacer, redimensionner et masquer les cartes par un appui long', e_key: 'Nom de la disposition',
    e_key_help: 'Les écrans qui ont le même utilisateur et le même nom partagent une disposition.',
    e_timeout: 'Quitter le mode rangement après (secondes sans toucher)',
    code: 'Code pour ranger les cartes', wrong: 'Code incorrect', wait: 'Trop d’essais. Attendez {n} s.', erase: 'Effacer',
    e_code_help: '4 à 8 chiffres. Évite les accidents, mais ne protège pas : il est lisible dans le tableau de bord.', e_pin: 'Code demandé avant de ranger',
    e_night: 'Horloge de nuit', e_night_on: 'Afficher une horloge sombre la nuit', e_from: 'De', e_to: 'À', e_after: 'Après (secondes sans toucher)', e_night_entity: 'Ou tant que cette entité est active, au lieu des heures',
    e_alerts: 'Changement de page sur alerte', e_add_alert: 'Ajouter une alerte', e_entity: 'Entité', e_state: 'État qui la déclenche (vide : on)', e_page: 'Page à afficher',
    e_duration: 'Revenir après (secondes, 0 = quand elle se termine)',
    e_add: 'Ajouter aussi des cartes depuis l’écran', e_add_help: 'Toute personne devant l’écran peut alors ajouter, et utiliser, tout appareil visible par cet utilisateur. À éviter s’il y a une serrure ou une alarme.',
    e_page_columns: 'Nombre maximal de colonnes sur cette page (vide : comme la carte)',
    e_name: 'Nom de la page', e_icon: 'Icône', e_span: 'Largeur de la section (colonnes)',
    e_section: 'Section {n}', e_add_page: 'Ajouter une page', e_add_section: 'Ajouter une section', e_add_card: 'Ajouter une carte',
    e_before: 'Déplacer avant', e_next: 'Déplacer après', e_delete: 'Supprimer', e_edit: 'Modifier', e_close: 'Fermer',
    e_code: 'Code / éditeur visuel',
    e_sure: 'Appuyez encore pour supprimer',
    e_unavailable: 'L’éditeur de cartes n’a pas pu être chargé. Utilisez l’éditeur de code de cette carte.',
    s_home: 'Accueil', s_lights: 'Lumières', s_second: 'Deuxième page',
  },
  de: {
    card: 'Karte', page: 'Seite {n}', done: 'Fertig', cancel: 'Abbrechen', original: 'Ursprungslayout',
    start: 'Loslassen, dann die Karten ziehen, auch an den Rand oder auf einen Tab, um die Seite zu wechseln. Karte antippen, um ihre Größe zu ändern oder sie auszublenden.',
    hide: 'Ausblenden', show: 'Einblenden', size: 'Ursprungsgröße',
    hidden: 'Karte ausgeblendet. Hier bleibt sie sichtbar, damit du sie wieder einblenden kannst.',
    add: 'Hinzufügen', add_title: 'Karte hinzufügen', remove: 'Entfernen', close: 'Schließen', search: 'Suchen', rooms: 'Alle Räume',
    more: '{n} weitere. Suche oder wähle einen Raum, um sie zu sehen.', nothing: 'Nichts gefunden.',
    f_tile: 'Kachel', f_graph: 'Diagramm', f_thermostat: 'Thermostat', f_humidifier: 'Luftbefeuchter', f_light: 'Regler', f_camera: 'Bild',
    f_media: 'Player', f_weather: 'Vorhersage', f_calendar: 'Kalender', f_todo: 'Liste', f_alarm: 'Tastenfeld', f_clock: 'Uhr', f_heading: 'Titel: {n}',
    saved: 'Layout gespeichert.', cancelled: 'Änderungen verworfen.',
    reset: 'Ursprungslayout wiederhergestellt. „Abbrechen“ holt deines zurück.',
    failed: 'Speichern nicht möglich: Dieses Layout geht beim nächsten Laden verloren.',
    overflow: 'Diese Seite ist jetzt höher als der Bildschirm: Du musst scrollen, um alles zu sehen.',
    e_reset: 'Zurück zur ersten Seite nach (Sekunden, 0 = nie)', e_columns: 'Maximale Spaltenzahl',
    e_rearrange: 'Karten durch langes Drücken verschieben, ausblenden und in der Größe ändern', e_key: 'Name des Layouts',
    e_key_help: 'Bildschirme mit demselben Benutzer und demselben Namen teilen sich ein Layout.',
    e_timeout: 'Anordnen beenden nach (Sekunden ohne Berührung)',
    code: 'Code zum Anordnen der Karten', wrong: 'Falscher Code', wait: 'Zu viele Versuche. Warte {n} s.', erase: 'Löschen',
    e_code_help: '4 bis 8 Ziffern. Verhindert Versehen, ist aber kein Schutz: Er steht lesbar im Dashboard.', e_pin: 'Code vor dem Anordnen',
    e_night: 'Nachtuhr', e_night_on: 'Nachts eine dunkle Uhr anzeigen', e_from: 'Von', e_to: 'Bis', e_after: 'Nach (Sekunden ohne Berührung)', e_night_entity: 'Oder solange diese Entität an ist, statt der Uhrzeiten',
    e_alerts: 'Seitenwechsel bei Meldung', e_add_alert: 'Meldung hinzufügen', e_entity: 'Entität', e_state: 'Auslösender Zustand (leer: on)', e_page: 'Anzuzeigende Seite',
    e_duration: 'Zurück nach (Sekunden, 0 = wenn sie endet)',
    e_add: 'Auch Karten am Bildschirm hinzufügen', e_add_help: 'Jeder am Bildschirm kann dann jedes Gerät hinzufügen und bedienen, das dieser Benutzer sieht. Lass es aus, wenn ein Schloss oder eine Alarmanlage dabei ist.',
    e_page_columns: 'Maximale Spaltenzahl auf dieser Seite (leer: wie die Karte)',
    e_name: 'Name der Seite', e_icon: 'Symbol', e_span: 'Breite des Abschnitts (Spalten)',
    e_section: 'Abschnitt {n}', e_add_page: 'Seite hinzufügen', e_add_section: 'Abschnitt hinzufügen', e_add_card: 'Karte hinzufügen',
    e_before: 'Nach vorne verschieben', e_next: 'Nach hinten verschieben', e_delete: 'Löschen', e_edit: 'Bearbeiten', e_close: 'Schließen',
    e_code: 'Code / visueller Editor',
    e_sure: 'Zum Löschen erneut drücken',
    e_unavailable: 'Der Karteneditor konnte nicht geladen werden. Verwende stattdessen den Code-Editor dieser Karte.',
    s_home: 'Start', s_lights: 'Lichter', s_second: 'Zweite Seite',
  },
  es: {
    card: 'Tarjeta', page: 'Página {n}', done: 'Listo', cancel: 'Cancelar', original: 'Diseño original',
    start: 'Suelta y arrastra las tarjetas, también hacia un borde o una pestaña para cambiar de página. Toca una tarjeta para cambiar su tamaño u ocultarla.',
    hide: 'Ocultar', show: 'Mostrar', size: 'Tamaño original',
    hidden: 'Tarjeta oculta. Aquí sigue visible, para poder recuperarla.',
    add: 'Añadir', add_title: 'Añadir una tarjeta', remove: 'Quitar', close: 'Cerrar', search: 'Buscar', rooms: 'Todas las habitaciones',
    more: '{n} más. Busca o elige una habitación para verlas.', nothing: 'Sin resultados.',
    f_tile: 'Mosaico', f_graph: 'Gráfico', f_thermostat: 'Termostato', f_humidifier: 'Humidificador', f_light: 'Dial', f_camera: 'Imagen',
    f_media: 'Reproductor', f_weather: 'Previsión', f_calendar: 'Calendario', f_todo: 'Lista', f_alarm: 'Teclado', f_clock: 'Reloj', f_heading: 'Título: {n}',
    saved: 'Diseño guardado.', cancelled: 'Cambios cancelados.',
    reset: 'Diseño original restablecido. «Cancelar» recupera el tuyo.',
    failed: 'No se pudo guardar: este diseño se perderá en la próxima recarga.',
    overflow: 'Esta página es ahora más alta que la pantalla: habrá que desplazarse para verla entera.',
    e_reset: 'Volver a la primera página después de (segundos, 0 = nunca)', e_columns: 'Número máximo de columnas',
    e_rearrange: 'Mover, cambiar de tamaño y ocultar las tarjetas con una pulsación larga', e_key: 'Nombre del diseño',
    e_key_help: 'Las pantallas con el mismo usuario y el mismo nombre comparten un diseño.',
    e_timeout: 'Salir del modo de organización después de (segundos sin tocar)',
    code: 'Código para organizar las tarjetas', wrong: 'Código incorrecto', wait: 'Demasiados intentos. Espera {n} s.', erase: 'Borrar',
    e_code_help: 'De 4 a 8 cifras. Evita accidentes, pero no protege: se puede leer en el panel de control.', e_pin: 'Código antes de organizar',
    e_night: 'Reloj nocturno', e_night_on: 'Mostrar un reloj oscuro por la noche', e_from: 'Desde', e_to: 'Hasta', e_after: 'Después de (segundos sin tocar)', e_night_entity: 'O mientras esta entidad esté activa, en lugar de las horas',
    e_alerts: 'Cambio de página por alerta', e_add_alert: 'Añadir alerta', e_entity: 'Entidad', e_state: 'Estado que la activa (vacío: on)', e_page: 'Página que se muestra',
    e_duration: 'Volver después de (segundos, 0 = cuando termine)',
    e_add: 'Añadir también tarjetas desde la pantalla', e_add_help: 'Cualquiera ante la pantalla podrá añadir, y usar, cualquier dispositivo visible para este usuario. No lo actives si hay una cerradura o una alarma.',
    e_page_columns: 'Número máximo de columnas en esta página (vacío: como la tarjeta)',
    e_name: 'Nombre de la página', e_icon: 'Icono', e_span: 'Ancho de la sección (columnas)',
    e_section: 'Sección {n}', e_add_page: 'Añadir página', e_add_section: 'Añadir sección', e_add_card: 'Añadir tarjeta',
    e_before: 'Mover antes', e_next: 'Mover después', e_delete: 'Eliminar', e_edit: 'Editar', e_close: 'Cerrar',
    e_code: 'Código / editor visual',
    e_sure: 'Pulsa otra vez para eliminar',
    e_unavailable: 'No se pudo cargar el editor de tarjetas. Usa el editor de código de esta tarjeta.',
    s_home: 'Inicio', s_lights: 'Luces', s_second: 'Segunda página',
  },
};

const translate = (hass, key, n) => {
  const language = String(hass?.locale?.language || hass?.language || 'en').slice(0, 2).toLowerCase();
  return (TEXTS[language] || TEXTS.en)[key].replace('{n}', () => n);
};

const fire = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

const COLUMN_WIDTH = 360; // narrowest column, in px
const HOLD = 1000; // press that starts the rearrange mode, in ms
const MOVE = 12; // below this many px a press is still a press
const ROW = 64; // one row of a section and its gap, in px
const STEP = 3; // a card is resized by quarters of a section (12 columns)
const EDGE = 36; // width of the edges that change page while dragging, in px
// These need the long press for themselves.
const KEEPS_PRESS = /^(input|textarea|select|ha-slider|ha-control-slider|ha-control-circular-slider|ha-map)$/;

/* ---- Cards added from the screen: only these, built here from an entity ---- */

const FORMS = {
  tile: (entity) => ({ type: 'tile', entity }),
  graph: (entity) => ({ type: 'sensor', entity, graph: 'line' }),
  thermostat: (entity) => ({ type: 'thermostat', entity }),
  humidifier: (entity) => ({ type: 'humidifier', entity }),
  light: (entity) => ({ type: 'light', entity }),
  camera: (entity) => ({ type: 'picture-entity', entity, camera_view: 'auto', show_state: false }),
  media: (entity) => ({ type: 'media-control', entity }),
  weather: (entity, state) => {
    const can = Number(state?.attributes?.supported_features ?? 1);
    const forecast = can & 1 ? 'daily' : can & 2 ? 'hourly' : can & 4 ? 'twice_daily' : null;
    return { type: 'weather-forecast', entity, ...(forecast ? { forecast_type: forecast } : { show_forecast: false }) };
  },
  calendar: (entity) => ({ type: 'calendar', entities: [entity], initial_view: 'listWeek' }),
  todo: (entity) => ({ type: 'todo-list', entity }),
  alarm: (entity) => ({ type: 'alarm-panel', entity }),
};
const TILE = ['tile'];
/** What can be added, and the forms offered, the usual one first. */
const DOMAINS = {
  __proto__: null, // so that "constructor" and the like are not taken for domains
  light: ['tile', 'light'], switch: TILE, cover: TILE, fan: TILE, lock: TILE, valve: TILE, vacuum: TILE, lawn_mower: TILE, siren: TILE,
  climate: ['tile', 'thermostat'], water_heater: TILE, humidifier: ['tile', 'humidifier'],
  sensor: ['tile', 'graph'], binary_sensor: TILE, person: TILE, timer: TILE, counter: TILE,
  scene: TILE, script: TILE, button: TILE, input_button: TILE, input_boolean: TILE, input_number: TILE, input_select: TILE, number: TILE, select: TILE,
  media_player: ['tile', 'media'], camera: ['camera'], weather: ['weather', 'tile'], calendar: ['calendar'], todo: ['todo'],
  alarm_control_panel: ['alarm', 'tile'],
};
const MOST_ROWS = 60; // more would slow an old tablet down
const plain = (text) => String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** A saved added card, or null: what is read back is never trusted to be a card config. */
const cleanAdded = (a) => {
  if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !a.id.startsWith('added-')) return null;
  const { id, form } = a;
  const section = typeof a.section === 'string' ? a.section : '';
  if (form === 'clock') return { id, form, section };
  if (form === 'heading') return typeof a.text === 'string' ? { id, form, text: a.text.slice(0, 80), section } : null;
  const known = typeof a.entity === 'string' && /^[a-z0-9_]+\.[a-z0-9_]+$/.test(a.entity) && DOMAINS[a.entity.split('.')[0]];
  return known && known.includes(form) ? { id, form, entity: a.entity, section } : null;
};

const STYLE = `
  :host { display: block; }
  .frame { position: relative; display: flex; flex-direction: column;
    height: calc(100vh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
    height: calc(100dvh - var(--header-height, 56px) - var(--safe-area-inset-top, 0px) - var(--safe-area-inset-bottom, 0px));
  }
  /* The panel view removes the outline of the cards: put it back. */
  .frame.panel { --ha-card-border-radius: var(--restore-card-border-radius, 12px);
    --ha-card-border-width: var(--restore-card-border-width, 1px);
    --ha-card-box-shadow: var(--restore-card-box-shadow, none); }
  .frame.preview { max-height: 600px; }
  .track { flex: 1; min-height: 0; display: flex; direction: ltr; overflow-x: auto; overflow-y: hidden;
    scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
  .track::-webkit-scrollbar { display: none; }
  .page { flex: 0 0 100%; width: 100%; box-sizing: border-box; overflow-x: hidden; overflow-y: auto;
    scroll-snap-align: start; scroll-snap-stop: always; padding: 16px 32px 8px; }
  .grid { display: grid; gap: 16px 32px; align-items: start; max-width: 1700px; margin: 0 auto; }
  .section { display: grid; gap: 8px; min-width: 0; }
  .section.empty { display: none; }
  hui-card { display: block; min-width: 0; position: relative; }
  hui-card.rows > * { display: block; height: 100%; }
  hui-card.sized { overflow: hidden; border-radius: var(--ha-card-border-radius, 12px); }
  hui-card.off { display: none !important; }
  nav { flex: none; display: flex; direction: ltr; gap: 8px; padding: 4px 8px 6px; overflow-x: auto; scrollbar-width: none; }
  nav::-webkit-scrollbar { display: none; }
  nav button:first-child { margin-left: auto; }
  nav button:last-child { margin-right: auto; }
  button { display: flex; flex: none; align-items: center; justify-content: center; gap: 8px; min-width: 120px; height: 46px;
    padding: 0 16px; border: 0; border-radius: 23px; background: none; cursor: pointer; white-space: nowrap;
    font: 500 15px/1 var(--ha-font-family-body, Roboto, sans-serif); color: var(--secondary-text-color); }
  button[aria-current="page"] { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -2px; }
  .frame.touch .track { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }

  .veil, .tools, .bubble { display: none; }
  .arranging .veil { display: block; position: absolute; top: 0; right: 0; bottom: 56px; left: 0; z-index: 5;
    touch-action: none; cursor: grab; overflow: hidden; }
  .arranging hui-card { outline: 2px dashed var(--primary-color); outline-offset: 1px; border-radius: 12px; }
  .arranging hui-card.off:not([hidden]) { display: block !important; opacity: .35; outline-color: var(--secondary-text-color); }
  .arranging hui-card.held { opacity: .3; }
  .arranging .section.empty { display: grid; min-height: 80px; border: 2px dashed var(--secondary-text-color); border-radius: 12px; }
  .mark { position: absolute; background: var(--primary-color); border-radius: 3px; display: none; }
  .ghost { position: absolute; display: none; align-items: center; justify-content: center; box-sizing: border-box;
    padding: 0 12px; border-radius: 12px; background: var(--primary-color); color: var(--text-primary-color, #fff);
    opacity: .85; font: 500 15px/1.2 var(--ha-font-family-body, Roboto, sans-serif); text-align: center; }
  .pick, .bar { position: absolute; display: none; }
  .pick { box-sizing: border-box; border: 3px solid var(--primary-color); border-radius: 12px; pointer-events: none; }
  .handle { position: absolute; right: -12px; bottom: -12px; width: 48px; height: 48px; pointer-events: auto; touch-action: none; cursor: nwse-resize; }
  .handle::after { content: ''; position: absolute; right: 2px; bottom: 2px; width: 22px; height: 22px; border-radius: 50%;
    border: 3px solid #fff; background: var(--primary-color); box-shadow: 0 1px 4px rgba(0,0,0,.5); }
  .pick.rtl .handle { right: auto; left: -12px; cursor: nesw-resize; }
  .pick.rtl .handle::after { right: auto; left: 2px; }
  .bar { gap: 6px; padding: 4px; border-radius: 27px; background: var(--card-background-color, #fff); box-shadow: 0 2px 8px rgba(0,0,0,.4); cursor: default; }
  .bar button { min-width: 0; color: var(--primary-color); }
  .bar button[hidden] { display: none; }
  .arranging .tools { display: flex; gap: 6px; position: absolute; bottom: 6px; z-index: 6; }
  .tools.left { left: 12px; } .tools.right { right: 12px; }
  .tools button { min-width: 0; padding: 0 14px; border: 1px solid var(--primary-color); color: var(--primary-color); }
  .tools button.ok { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  .bubble.shown { display: block; position: absolute; bottom: 62px; left: 50%; transform: translateX(-50%); z-index: 7; pointer-events: none;
    width: max-content; max-width: 90%; box-sizing: border-box; padding: 10px 18px; border-radius: 20px; background: rgba(0,0,0,.85); color: #fff;
    font: 500 14px/1.3 var(--ha-font-family-body, Roboto, sans-serif); text-align: center; }
  .sheet { display: none; position: absolute; top: 0; right: 0; bottom: 0; left: 0; z-index: 8; flex-direction: column; box-sizing: border-box;
    padding: 12px 16px 0; background: var(--primary-background-color, #fafafa); color: var(--primary-text-color); }
  .sheet.open { display: flex; outline: none; }
  .sheet > * { width: 100%; max-width: 760px; margin: 0 auto; box-sizing: border-box; }
  .sheet .head { flex: none; display: flex; align-items: center; font: 500 20px/1.2 var(--ha-font-family-body, Roboto, sans-serif); }
  .sheet .head span { flex: 1; }
  .sheet .head button { min-width: 0; color: var(--primary-color); }
  .sheet .filters { flex: none; display: flex; gap: 8px; padding: 8px 0; }
  .sheet input, .sheet select { flex: 1 1 0; min-width: 0; height: 46px; box-sizing: border-box; padding: 0 14px; border-radius: 12px;
    border: 1px solid var(--divider-color, #ccc); background: var(--card-background-color, #fff); color: inherit; font: 16px var(--ha-font-family-body, Roboto, sans-serif); }
  .sheet .list { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 10px 16px 0; }
  .sheet .item { display: flex; align-items: center; flex-wrap: wrap; gap: 4px 12px; padding: 5px 0; border-bottom: 1px solid var(--divider-color, #ccc); }
  .sheet .item > div { flex: 1 1 150px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font: 15px/1.35 var(--ha-font-family-body, Roboto, sans-serif); }
  .sheet .item small { display: block; overflow: hidden; text-overflow: ellipsis; color: var(--secondary-text-color); font-size: 13px; }
  .sheet .item > div + button { margin-left: auto; }
  .sheet .item button { min-width: 0; padding: 0 14px; border: 1px solid var(--primary-color); color: var(--primary-color); }
  .sheet .note { padding: 16px 0; color: var(--secondary-text-color); font: 14px var(--ha-font-family-body, Roboto, sans-serif); }
  .sheet .pad { flex: 1; display: grid; grid-template-columns: repeat(3, minmax(0, 88px)); grid-auto-rows: min(64px, 11vh); gap: 12px; justify-content: center; align-content: center; }
  .sheet .pad .shown { grid-column: 1 / -1; align-self: center; text-align: center; font: 500 28px/1 var(--ha-font-family-body, Roboto, sans-serif); letter-spacing: 8px; }
  .sheet .pad .shown.words { font-size: 16px; letter-spacing: 0; color: var(--error-color, #db4437); }
  .sheet .pad button { min-width: 0; height: 100%; padding: 0; border-radius: 32px; font-size: 24px; color: inherit; background: var(--card-background-color, #fff); border: 1px solid var(--divider-color, #ccc); }
  .sheet .pad button.small { font-size: 14px; }
  .compact.arranging .tools { bottom: 60px; }
  .compact.arranging .veil { bottom: 112px; }
  .compact.arranging .track { margin-bottom: 56px; }
  .compact.arranging .bubble.shown { bottom: 116px; }
  .narrow .page { padding: 8px 8px 4px; }
  .narrow nav button { min-width: 48px; flex: 1 0 auto; padding: 0 4px; margin: 0; }
  .narrow nav button.icon span { display: none; }
  .narrow .tools button { padding: 0 10px; font-size: 14px; }
  .narrow .tools.left { left: 6px; } .narrow .tools.right { right: 6px; }
  .narrow .tools button.plus { width: 46px; padding: 0; font-size: 22px; }
  .narrow .tools button.plus span { display: none; }
`;

/** "22:30", "22:30:00", or the number of minutes some YAML readers make of 22:30. */
const minutes = (value, normal) => {
  if (typeof value === 'number') return value;
  const m = /^(\d{1,2}):(\d{2})/.exec(value || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : normal;
};
// They have no lasting state: each change is an alert.
const MOMENTARY = /^(event|button|input_button)\./;
const alertStates = (alert) => [].concat(alert.state ?? 'on').map((v) => (v === true ? 'on' : v === false ? 'off' : String(v)));

/**
 * Stable names for a list of pages or sections: their "id", else their position.
 * The saved layout refers to these names.
 */
const names = (list) => {
  const used = new Set();
  return list.map((item, i) => {
    let name = String(item?.id ?? i);
    while (used.has(name)) name += '_';
    used.add(name);
    return name;
  });
};

class WallfolioCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._cards = [];
    this._sections = [];
    this._tabs = [];
    this._index = 0;
    this._scrolled = 0;
    this._writes = 0;
    this._active = Date.now();
    this._onActivity = (e) => {
      this._active = Date.now();
      this._wake(e);
      // Someone is there: the page of an alert is theirs, no going back under their finger.
      this._endAlert(false);
      this._restartReset();
    };
    // A page left open in the background reads the layout again before being used.
    this._onVisible = () => { if (!document.hidden) this._read(); };
  }

  static getConfigElement() { return document.createElement(EDITOR); }

  static getStubConfig(hass) {
    const t = (key) => translate(hass, key);
    const lights = Object.keys(hass?.states || {}).filter((id) => id.startsWith('light.')).slice(0, 4);
    return {
      reset_after: 60,
      max_columns: 3,
      rearrange: true,
      // Its own name, so that two cards never overwrite each other's layout.
      layout_key: `wall-${Math.random().toString(36).slice(2, 8)}`,
      pages: [
        { id: '0', name: t('s_home'), icon: 'mdi:home',
          sections: [{ cards: [{ type: 'heading', heading: t('s_lights') },
            ...lights.map((entity) => ({ type: 'tile', entity, grid_options: { columns: 6 } }))] }] },
        { id: '1', name: 'Notes', icon: 'mdi:note-text',
          sections: [{ cards: [{ type: 'markdown', content: t('s_second') }] }] },
      ],
    };
  }

  setConfig(config) {
    if (!Array.isArray(config?.pages) || !config.pages.length) throw new Error('pages: at least one page is required');
    config.pages.forEach((page, i) => {
      if (!page || typeof page !== 'object') throw new Error(`pages[${i}]: a page must be an object`);
      if (page.sections && !Array.isArray(page.sections)) throw new Error(`pages[${i}].sections: must be a list`);
    });
    if (config.code !== undefined && !/^\d{4,8}$/.test(String(config.code))) throw new Error('code: 4 to 8 digits, in quotes');
    if (config.alerts && !Array.isArray(config.alerts)) throw new Error('alerts: must be a list');
    if (this._arranging) this._finish(true);
    const key = this._config && this._key();
    this._config = config;
    this._endAlert(false);
    if (key !== this._key()) { this._unsubscribe(); this._kept = null; }
    this._build();
    if (this.isConnected) this._follow();
  }

  set hass(hass) {
    const before = this._hass;
    const first = !before;
    this._hass = hass;
    for (const c of this._cards) c.el.hass = hass;
    if (before && this._config?.alerts) this._checkAlerts(before.states, hass.states);
    if (first && this.isConnected) this._follow();
  }

  get hass() { return this._hass; }

  /** Set by Home Assistant while the card is shown in an editor. */
  set preview(value) {
    this._preview = value;
    this._frame?.classList.toggle('preview', !!value);
  }

  get preview() { return this._preview; }

  /** Set by Home Assistant: 'panel' when the card fills a panel view. */
  set layout(value) {
    this._panel = value === 'panel';
    this._frame?.classList.toggle('panel', this._panel);
  }

  get layout() { return this._panel ? 'panel' : undefined; }

  getCardSize() { return 12; }

  getGridOptions() { return { columns: 'full' }; }

  connectedCallback() {
    document.addEventListener('visibilitychange', this._onVisible);
    window.addEventListener('pointerdown', this._onActivity, true);
    window.addEventListener('keydown', this._onActivity, true);
    // Also catches what a window resize misses, such as the sidebar opening.
    this._observer = new ResizeObserver(() => {
      if (this.clientWidth !== this._width) this._layout(true);
      else this._showPick();
    });
    this._observer.observe(this);
    this._active = Date.now();
    this._clock = setInterval(() => this._night(), 2000);
    // The browser forgets the scroll position of an element that was detached.
    this._layout(true);
    this._restartReset();
    this._follow();
  }

  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this._onVisible);
    window.removeEventListener('pointerdown', this._onActivity, true);
    window.removeEventListener('keydown', this._onActivity, true);
    this._observer?.disconnect();
    clearTimeout(this._resetTimer);
    clearTimeout(this._checkTimer);
    clearTimeout(this._holdTimer);
    clearInterval(this._clock);
    this._wake();
    this._endAlert(false);
    this._closeSheet();
    if (this._arranging) this._finish(true);
    this._unsubscribe();
  }

  _t(key, n) { return translate(this._hass, key, n); }

  _build() {
    const root = this.shadowRoot;
    root.innerHTML = `<style>${STYLE}</style><div class="frame"><div class="track"></div><nav></nav>
      <div class="veil"><div class="mark"></div><div class="ghost"></div>
        <div class="pick"><div class="handle"></div></div>
        <div class="bar"><button type="button" data-a="size"></button><button type="button" data-a="hide"></button></div></div>
      <div class="tools left"><button type="button" data-a="original"></button></div>
      <div class="tools right"><button type="button" data-a="cancel"></button><button type="button" class="ok" data-a="done"></button></div>
      <div class="sheet" role="dialog"></div>
      <div class="bubble" role="status"></div></div>`;
    if (this._config.add_cards) {
      const plus = document.createElement('button');
      plus.type = 'button';
      plus.className = 'plus';
      plus.dataset.a = 'add';
      root.querySelector('.tools.left').append(plus);
    }
    this._frame = root.querySelector('.frame');
    this._frame.classList.toggle('preview', !!this._preview);
    this._frame.classList.toggle('panel', !!this._panel);
    this._track = root.querySelector('.track');
    this._nav = root.querySelector('nav');
    this._cards = [];
    this._sections = [];
    this._tabs = [];
    this._added = [];
    const pageNames = names(this._config.pages);
    this._config.pages.forEach((page, i) => {
      const p = document.createElement('div');
      p.className = 'page';
      const grid = document.createElement('div');
      grid.className = 'grid';
      p.append(grid);
      const sections = page.sections || [];
      const sectionNames = names(sections);
      sections.forEach((section, j) => {
        const s = document.createElement('div');
        s.className = 'section';
        grid.append(s);
        const entry = { el: s, grid, page: i, key: `${pageNames[i]}.${sectionNames[j]}`, span: Number(section?.column_span) || 1 };
        this._sections.push(entry);
        for (const config of section?.cards || []) this._addCard(entry, config);
      });
      this._track.append(p);

      const b = document.createElement('button');
      b.type = 'button';
      const label = page.name || this._t('page', i + 1);
      b.setAttribute('aria-label', label);
      if (page.icon) {
        const icon = document.createElement('ha-icon');
        icon.setAttribute('icon', page.icon);
        icon.icon = page.icon;
        b.append(icon);
        b.classList.add('icon');
      }
      const text = document.createElement('span');
      text.textContent = page.name || String(i + 1);
      b.append(text);
      b.addEventListener('click', () => this._go(i));
      this._nav.append(b);
      this._tabs.push(b);
    });

    this._listenSwipe();
    this._original = this._current();
    this._written = undefined;
    if (this._config.rearrange) this._listenArrange();
    if (this._kept) this._apply(this._kept);
    this._hideEmpty();
    this._mark(Math.min(this._index, this._tabs.length - 1));
    this._layout(true);
  }

  _listenSwipe() {
    const t = this._track;
    t.addEventListener('scroll', () => {
      this._scrolled = Date.now();
      const i = Math.round(t.scrollLeft / (t.clientWidth || 1));
      if (i !== this._index && this._tabs[i]) this._mark(i);
    }, { passive: true });
    // A short gesture is enough: if the page followed the finger, it turns, even before the middle.
    // A slider inside a card keeps its gesture: the page has not moved then.
    t.addEventListener('touchstart', (e) => {
      clearTimeout(this._checkTimer);
      this._gesture = e.touches.length === 1
        ? { x: e.touches[0].clientX, page: this._index, left: t.scrollLeft } : null;
    }, { passive: true });
    t.addEventListener('touchend', (e) => {
      const g = this._gesture;
      this._gesture = null;
      if (!g || this._arranging) return;
      const dx = g.x - e.changedTouches[0].clientX;
      const followed = t.scrollLeft - g.left;
      if (Math.abs(dx) < 60 || Math.abs(followed) < 15 || Math.sign(dx) !== Math.sign(followed)) return;
      const target = Math.max(0, Math.min(this._tabs.length - 1, g.page + Math.sign(dx)));
      this._go(target);
      this._checkTimer = setTimeout(() => { if (this._index !== target) this._go(target); }, 500);
    }, { passive: true });
    // A tap while the page is still gliding stops it, without triggering the card.
    t.addEventListener('click', (e) => {
      if (Date.now() - this._scrolled < 150) { e.stopPropagation(); e.preventDefault(); }
    }, true);
  }

  _addCard(section, config, added) {
    const el = document.createElement('hui-card');
    el.layout = 'grid';
    el.config = config;
    if (this._hass) el.hass = this._hass;
    section.el.append(el);
    const what = config?.entity || config?.heading || config?.title || config?.primary || '';
    const base = [config?.type, what].join('|').slice(0, 120);
    const rank = this._cards.filter((c) => c.base === base).length;
    const card = { el, config: config || {}, base: added ? null : base, id: added || `${base}#${rank}`, section, added: !!added };
    this._cards.push(card);
    el.addEventListener('card-updated', () => {
      this._place(card);
      // A card loaded on demand says so just before it knows its config, thus its size.
      setTimeout(() => this._place(card), 50);
    });
    el.addEventListener('card-visibility-changed', () => this._hideEmpty());
    customElements.whenDefined('hui-card').then(() => { el.load?.(); this._place(card); });
    return card;
  }

  _layout(keepPage) {
    if (!this._track) return;
    const width = this.clientWidth || window.innerWidth;
    this._width = this.clientWidth;
    // A page may have its own maximum.
    const columns = this._config.pages.map((page) => Math.max(1, Math.min(Number(page.max_columns) || Number(this._config.max_columns) || 3, Math.floor(width / COLUMN_WIDTH))));
    this._frame.classList.toggle('narrow', width <= 700);
    for (const p of this._track.children) p.dir = getComputedStyle(this).direction;
    for (const s of this._sections) {
      const n = columns[s.page];
      s.n = Math.max(1, Math.min(s.span, n));
      s.grid.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
      s.el.style.gridColumn = `span ${s.n}`;
      s.el.style.gridTemplateColumns = `repeat(${s.n * 12}, minmax(0, 1fr))`;
    }
    for (const c of this._cards) this._place(c);
    this._fitTools();
    if (keepPage) this._track.scrollLeft = this._index * this._track.clientWidth;
  }

  /** The buttons of the rearrange mode get their own line when the tabs leave them no room. */
  _fitTools() {
    if (!this._arranging) return;
    const width = this.clientWidth;
    const tabs = this._tabs.reduce((sum, b) => sum + b.offsetWidth + 8, 0);
    const tools = Math.max(...[...this._frame.querySelectorAll('.tools')].map((t) => t.offsetWidth));
    this._frame.classList.toggle('compact', width <= 700 || (width - tabs) / 2 < tools + 24);
  }

  /** Same rules as a "sections" view: 12 columns per section, rows of 56 px with a gap of 8 px. */
  _options({ el, config, section, size }, original) {
    const max = (section.n || 1) * 12;
    // Without the config, as the config may already hold the size chosen by hand.
    const own = el.getElementGridOptions ? el.getElementGridOptions() : el.getGridOptions?.();
    const o = { ...own, ...(config.grid_options || {}), ...(original ? null : size) };
    const wanted = o.columns === 'full' ? max : Math.max(Number(o.columns) || 12, Number(o.min_columns) || 1);
    return { ...o, max, columns: Math.min(wanted, max), rows: typeof o.rows === 'number' ? o.rows : 0 };
  }

  _place(card) {
    const { el } = card;
    const { columns, rows } = this._options(card);
    el.style.gridColumn = `span ${columns}`;
    el.classList.toggle('rows', rows > 0);
    // A height chosen by hand may be too small for the card: it must not cover the next one.
    el.classList.toggle('sized', !!card.size?.rows);
    el.style.gridRow = rows ? `span ${rows}` : '';
    el.style.height = rows ? `${rows * ROW - 8}px` : '';
    this._tell(card);
  }

  /** Some cards, graphs above all, only fit a height they find in their own config. */
  _tell(card) {
    const { el, config, size } = card;
    const text = size ? JSON.stringify(size) : '';
    if ((card.told || '') === text || this._held?.resize || !el.getElementGridOptions) return;
    card.told = text;
    // They also decide only once, when created, whether their height is free or fixed.
    const fixed = !!size?.rows && typeof config.grid_options?.rows !== 'number';
    const again = fixed !== !!card.fixed;
    card.fixed = fixed;
    el.config = size ? { ...config, grid_options: { ...config.grid_options, ...size } } : config;
    if (again) el.load?.();
  }

  _go(i) {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this._track.scrollTo({ left: i * this._track.clientWidth, behavior: still ? 'auto' : 'smooth' });
  }

  _mark(i) {
    this._index = i;
    if (this._picked && this._picked.section.page !== i) this._pick(null);
    this._tabs.forEach((b, k) => {
      if (k === i) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    const b = this._tabs[i];
    if (this._nav.scrollWidth > this._nav.clientWidth) {
      this._nav.scrollLeft = b.offsetLeft - (this._nav.clientWidth - b.offsetWidth) / 2;
    }
  }

  _typing() {
    let a = document.activeElement;
    while (a?.shadowRoot?.activeElement) a = a.shadowRoot.activeElement;
    return !!a && /^(input|textarea|select)$/i.test(a.tagName) && !/^(checkbox|radio|button)$/i.test(a.type || '');
  }

  _restartReset() {
    clearTimeout(this._resetTimer);
    const s = Number(this._config?.reset_after ?? 60);
    if (!s || !this.isConnected || this._arranging || this._preview || this._back !== undefined) return;
    this._resetTimer = setTimeout(() => {
      if (!this._index) return;
      if (this._typing()) this._restartReset();
      else this._go(0);
    }, s * 1000);
  }

  /* ---- Page change on alert ---- */

  _checkAlerts(before = {}, now = {}) {
    for (const alert of this._config.alerts) {
      const id = alert?.entity;
      const old = before[id]?.state;
      const state = now[id]?.state;
      if (old === state) continue;
      const wanted = alertStates(alert);
      const free = MOMENTARY.test(id) && alert.state === undefined;
      if (this._live === alert && !wanted.includes(state)) this._endAlert(true);
      // Coming back from "unavailable" is a restart, not something that happens.
      if (old === undefined || old === 'unavailable' || state === undefined || state === 'unavailable' || state === 'unknown') continue;
      if (!free && (old === 'unknown' || wanted.includes(old) || !wanted.includes(state))) continue;
      this._alert(alert, now[id], free);
    }
  }

  _alert(alert, state, momentary) {
    const wanted = String(alert.page ?? '');
    const pages = this._config.pages;
    let page = pages.findIndex((p) => p.id !== undefined && String(p.id) === wanted);
    if (page < 0) page = pages.findIndex((p) => p.name && p.name === wanted);
    if (page < 0 || this._preview || !this.isConnected) return;
    this._wake();
    this._active = Date.now();
    this._say(state.attributes?.friendly_name || alert.entity, 6000);
    // Never take the screen away from someone who is typing or arranging.
    if (this._arranging || this._typing()) return;
    this._closeSheet();
    clearTimeout(this._resetTimer);
    clearTimeout(this._alertTimer);
    if (this._back === undefined) this._back = this._index;
    this._go(page);
    let duration = Number(alert.duration ?? 30);
    if (!(duration > 0) && momentary) duration = 30;
    this._live = duration > 0 ? null : alert;
    if (duration > 0) this._alertTimer = setTimeout(() => this._endAlert(true), duration * 1000);
  }

  _endAlert(goBack) {
    if (this._back === undefined) return;
    const back = this._back;
    this._back = undefined;
    this._live = null;
    clearTimeout(this._alertTimer);
    if (!goBack || this._arranging || this._typing()) return;
    this._go(Math.min(back, this._tabs.length - 1));
    this._restartReset();
  }

  /* ---- Night clock ---- */

  _nightNow() {
    const { from, to, entity } = this._config.night;
    if (entity) return this._hass?.states?.[entity]?.state === 'on';
    const start = minutes(from, 22 * 60);
    const end = minutes(to, 7 * 60);
    const now = minutes(this._time({ hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, 'en-GB'), 0);
    return start === end || (start < end ? now >= start && now < end : now >= start || now < end);
  }

  /** In the time zone and the format this user chose in Home Assistant. */
  _time(options, language) {
    const locale = this._hass?.locale || {};
    const timeZone = locale.time_zone === 'server' ? this._hass.config?.time_zone : undefined;
    return new Intl.DateTimeFormat(language || locale.language || this._hass?.language || undefined, { ...options, timeZone }).format(new Date());
  }

  _night() {
    const night = this._config?.night;
    const wanted = night && this._hass && !this._preview && !document.hidden && !this._arranging && this._back === undefined
      && Date.now() - this._active >= (Number(night.after ?? 60)) * 1000 && !this._typing() && this._nightNow();
    if (!wanted) { this._wake(); return; }
    if (!this._dark) {
      this._closeSheet();
      const dark = document.createElement('dialog');
      // Directly in the page, to cover the header and the sidebar too.
      dark.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;outline:0;box-sizing:border-box;'
        + 'z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#000;color:#6b6b6b;cursor:none;'
        + 'font-family:var(--ha-font-family-body,Roboto,sans-serif);text-align:center;touch-action:none;';
      dark.append(document.createElement('div'), document.createElement('div'));
      dark.firstChild.style.cssText = 'font-size:min(26vw,40vh);line-height:1;font-weight:300;white-space:nowrap;';
      dark.lastChild.style.cssText = 'font-size:min(5vw,5vh);line-height:1.4;margin-top:2vh;';
      document.body.append(dark);
      // Modal: above a dialog left open as well, and that dialog gets none of the touches.
      dark.addEventListener('cancel', (e) => e.preventDefault());
      dark.showModal();
      this._dark = dark;
    }
    const format = this._hass.locale?.time_format;
    const time = this._time({ hour: '2-digit', minute: '2-digit', ...(format === '24' ? { hourCycle: 'h23' } : format === '12' ? { hour12: true } : {}) });
    if (this._dark.firstChild.textContent === time) return;
    this._dark.firstChild.textContent = time;
    this._dark.firstChild.style.fontSize = `min(${time.length > 5 ? 17 : 26}vw,40vh)`;
    this._dark.lastChild.textContent = this._time({ weekday: 'long', day: 'numeric', month: 'long' });
    // A little elsewhere every minute, to spare the screen.
    const n = Math.floor(Date.now() / 60000);
    this._dark.style.paddingTop = `${(n % 5) * 2}vh`;
    this._dark.style.paddingLeft = `${(n % 7) * 1.5}vw`;
  }

  /** The touch that wakes the screen stops here: it must not press a card in the dark. */
  _wake(e) {
    const dark = this._dark;
    if (!dark) return;
    this._dark = null;
    if (e?.type !== 'pointerdown') { dark.remove(); return; }
    dark.style.opacity = '0';
    const gone = () => setTimeout(() => dark.remove(), 350);
    for (const type of ['pointerup', 'pointercancel']) window.addEventListener(type, gone, { once: true });
  }

  /* ---- Code asked before arranging ---- */

  _askCode() {
    const code = String(this._config.code);
    const sheet = this._frame.querySelector('.sheet');
    this._asking = true;
    let typed = '';
    const button = (text, action, className) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      if (className) b.className = className;
      b.addEventListener('click', action);
      return b;
    };
    const pad = document.createElement('div');
    pad.className = 'pad';
    const shown = document.createElement('div');
    shown.className = 'shown';
    shown.setAttribute('role', 'status');
    const show = (message) => {
      shown.classList.toggle('words', !!message);
      shown.textContent = message || '•'.repeat(typed.length) || '–';
    };
    const later = () => {
      clearTimeout(this._askTimer);
      this._askTimer = setTimeout(() => this._closeSheet(), 20000);
    };
    const press = (digit) => {
      later();
      const left = Math.ceil(((this._codeWait || 0) - Date.now()) / 1000);
      if (left > 0) { show(this._t('wait', left)); return; }
      typed += digit;
      show();
      if (typed.length < code.length) return;
      if (typed === code) {
        this._wrong = 0;
        this._closeSheet();
        this._start();
        return;
      }
      typed = '';
      this._wrong = (this._wrong || 0) + 1;
      if (this._wrong % 5 === 0) this._codeWait = Date.now() + 30000;
      show(this._t('wrong'));
    };
    const erase = () => { typed = typed.slice(0, -1); show(); later(); };
    pad.append(shown, ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => button(n, () => press(String(n)))),
      button(this._t('erase'), erase, 'small'), button(0, () => press('0')), button(this._t('close'), () => this._closeSheet(), 'small'));
    const head = document.createElement('div');
    head.className = 'head';
    head.append(document.createElement('span'));
    head.firstChild.textContent = this._t('code');
    sheet.replaceChildren(head, pad);
    sheet.setAttribute('aria-label', this._t('code'));
    sheet.tabIndex = -1;
    sheet.onkeydown = (e) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') erase();
    };
    this._sheetOpened = Date.now();
    sheet.classList.add('open');
    sheet.focus({ preventScroll: true });
    navigator.vibrate?.(40);
    show();
    later();
  }

  /* ---- Saved layout ---- */

  _key() { return `wallfolio:${this._config.layout_key || 'default'}`; }

  /** Follow the saved layout, so every open screen of this user shows the same one. */
  _follow() {
    if (this._unsub || !this._config?.rearrange || !this._hass?.connection?.subscribeMessage) {
      if (!this._unsub) this._read();
      return;
    }
    const sub = this._hass.connection.subscribeMessage(
      (r) => { if (this._unsub === sub) this._receive(r?.value); },
      { type: 'frontend/subscribe_user_data', key: this._key() },
    );
    this._unsub = sub;
    // Older Home Assistant: no subscription, read once (and again at each return to the screen).
    sub.catch(() => { if (this._unsub === sub) this._read(); });
  }

  _unsubscribe() {
    const sub = this._unsub;
    this._unsub = undefined;
    sub?.then((stop) => stop()).catch(() => {});
  }

  async _read() {
    if (!this._config?.rearrange || !this._hass?.callWS) return;
    const writes = this._writes;
    const key = this._key();
    try {
      const r = await this._hass.callWS({ type: 'frontend/get_user_data', key });
      // A card dropped in the meantime is more recent than this answer.
      if (writes === this._writes && key === this._key()) this._receive(r?.value);
    } catch (e) { /* offline: keep what is on screen, the next return to the screen reads again */ }
  }

  _receive(value) {
    if (this._arranging || this._saving) { this._missed = true; return; }
    const object = (v) => (v && typeof v === 'object' && Object.keys(v).length ? v : null);
    const sections = object(value?.sections);
    const sizes = object(value?.sizes);
    const hidden = Array.isArray(value?.hidden) && value.hidden.length ? value.hidden : null;
    const added = Array.isArray(value?.added) && value.added.length ? value.added : null;
    const wanted = sections || sizes || hidden || added ? { sections, sizes, hidden, added } : null;
    if (!wanted && !this._kept) return;
    this._kept = wanted;
    this._apply(wanted);
  }

  /** The order on screen: { 'page.section': [card ids] } */
  _current() {
    const d = {};
    for (const s of this._sections) {
      d[s.key] = [...s.el.children].map((el) => this._cards.find((c) => c.el === el)?.id).filter(Boolean);
    }
    return d;
  }

  /** What gets saved. The dashboard's own order is "null", so its later changes show up. */
  _state() {
    const d = this._current();
    const state = { sections: JSON.stringify(d) === JSON.stringify(this._original) ? null : d };
    const sized = this._cards.filter((c) => c.size);
    if (sized.length) state.sizes = Object.fromEntries(sized.map((c) => [c.id, c.size]));
    const hidden = this._cards.filter((c) => c.off).map((c) => c.id);
    if (hidden.length) state.hidden = hidden;
    if (this._added.length) state.added = this._added;
    return state;
  }

  /**
   * Shows a saved state, or the dashboard's own layout without one. No card can get lost: those
   * the state does not know keep the place the dashboard gives them.
   */
  _apply(state) {
    const layout = state?.sections || this._original;
    const hidden = new Set(state?.hidden || []);
    this._applyAdded(state?.added || []);
    for (const c of this._cards) {
      const size = {};
      for (const k of ['columns', 'rows']) {
        const v = state?.sizes?.[c.id]?.[k];
        if (Number.isInteger(v) && v > 0) size[k] = v;
      }
      c.size = Object.keys(size).length ? size : null;
      c.off = hidden.has(c.id);
      c.el.classList.toggle('off', c.off);
    }
    const byId = new Map(this._cards.map((c) => [c.id, c]));
    const wanted = new Map();
    const placed = new Set();
    for (const s of this._sections) {
      const ids = Array.isArray(layout[s.key]) ? layout[s.key] : [];
      wanted.set(s, ids.filter((id) => byId.has(id) && !placed.has(id) && placed.add(id)));
    }
    for (const s of this._sections) {
      this._original[s.key].forEach((id, k) => { if (!placed.has(id)) wanted.get(s).splice(k, 0, id); });
    }
    // An added card whose section left the dashboard goes to where it now is.
    for (const c of this._cards) if (c.added && !placed.has(c.id)) wanted.get(c.section).push(c.id);
    for (const s of this._sections) {
      wanted.get(s).forEach((id, k) => {
        const c = byId.get(id);
        if (s.el.children[k] !== c.el) s.el.insertBefore(c.el, s.el.children[k] || null);
        c.section = s;
      });
    }
    this._hideEmpty();
    this._layout(true);
  }

  /** Creates and removes the added cards. Those not allowed (any more) are kept in the saved layout, but not shown. */
  _applyAdded(list) {
    const seen = new Set();
    this._added = list.map(cleanAdded).filter((a) => a && !seen.has(a.id) && seen.add(a.id));
    const shown = this._sections.length ? this._added.filter((a) => this._mayAdd(a.entity)) : [];
    for (const c of this._cards.filter((k) => k.added && !shown.some((a) => a.id === k.id))) this._removeCard(c);
    for (const a of shown) {
      if (this._cards.some((c) => c.id === a.id)) continue;
      const section = this._sections.find((s) => s.key === a.section) || this._sections[0];
      this._addCard(section, this._addedConfig(a), a.id);
    }
  }

  _addedConfig({ form, entity, text }) {
    if (form === 'clock') return { type: 'clock' };
    if (form === 'heading') return { type: 'heading', heading: text };
    return FORMS[form](entity, this._hass?.states?.[entity]);
  }

  /** add_cards: true for everything, or a list of domains. */
  _mayAdd(entity) {
    const allowed = this._config.add_cards;
    return Array.isArray(allowed) ? !entity || allowed.includes(entity.split('.')[0]) : !!allowed;
  }

  _removeCard(card) {
    if (this._picked === card) this._pick(null);
    card.el.remove();
    this._cards = this._cards.filter((c) => c !== card);
  }

  _hideEmpty() {
    for (const s of this._sections) s.el.classList.toggle('empty', ![...s.el.children].some((el) => !el.hidden && !el.classList.contains('off')));
  }

  /** Called for each dropped card: a reload or a closed screen loses nothing. */
  async _save() {
    const state = this._state();
    const text = JSON.stringify(state);
    this._kept = state.sections || state.sizes || state.hidden || state.added ? state : null;
    if (text === this._written) return true;
    const before = this._written;
    this._written = text;
    this._writes += 1;
    this._saving = (this._saving || 0) + 1;
    try {
      await this._hass.callWS({ type: 'frontend/set_user_data', key: this._key(), value: { version: 1, ...state } });
      return true;
    } catch (e) {
      if (this._written === text) this._written = before;
      this._say(this._t('failed'), 8000);
      return false;
    } finally {
      this._saving -= 1;
    }
  }

  /* ---- Rearranging ---- */

  _listenArrange() {
    this._frame.classList.add('touch');
    const t = this._track;
    const stop = () => { clearTimeout(this._holdTimer); this._holdTimer = 0; };
    t.addEventListener('pointerdown', (e) => {
      stop();
      if (this._arranging || this._asking || this._preview || !e.isPrimary || e.button) return;
      const path = e.composedPath();
      // On a card, or anywhere on a page whose cards are all hidden: there must be a way back.
      const none = this._sections.every((k) => k.page !== this._index || k.el.classList.contains('empty'));
      if (!none && !path.some((n) => n.localName === 'hui-card')) return;
      if (path.some((n) => KEEPS_PRESS.test(n.localName || ''))) return;
      this._pressed = { x: e.clientX, y: e.clientY };
      this._holdTimer = setTimeout(() => {
        this._holdTimer = 0;
        // The card must forget this press, or it would open its details when the finger leaves.
        // The page first: before 2025, a card only ignores this event if the page got it already.
        document.dispatchEvent(new Event('touchcancel'));
        path[0].dispatchEvent(new Event('touchcancel', { bubbles: true, composed: true }));
        if (this._config.code) this._askCode();
        else this._start();
      }, HOLD);
    }, true);
    t.addEventListener('pointermove', (e) => {
      if (this._holdTimer && Math.hypot(e.clientX - this._pressed.x, e.clientY - this._pressed.y) > MOVE) stop();
    }, { capture: true, passive: true });
    for (const type of ['pointerup', 'pointercancel', 'scroll']) t.addEventListener(type, stop, { capture: true, passive: true });
    t.addEventListener('contextmenu', (e) => { if (this._holdTimer || this._arranging) e.preventDefault(); }, true);
    // The end of the first press triggers nothing.
    for (const type of ['touchend', 'mouseup', 'click']) {
      t.addEventListener(type, (e) => {
        if (!this._arranging && !this._asking && !(Date.now() - this._finished < 400)) return;
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }, true);
    }

    const sheet = this._frame.querySelector('.sheet');
    sheet.addEventListener('click', (e) => { if (Date.now() - this._sheetOpened < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
    sheet.addEventListener('keydown', (e) => { if (e.key === 'Escape') this._closeSheet(); e.stopPropagation(); });

    const veil = this._frame.querySelector('.veil');
    veil.addEventListener('pointerdown', (e) => this._grab(e));
    veil.addEventListener('pointermove', (e) => this._drag(e));
    veil.addEventListener('pointerup', (e) => this._release(e, true));
    veil.addEventListener('pointercancel', (e) => this._release(e, false));
    veil.addEventListener('contextmenu', (e) => e.preventDefault());
    // Right after a drag, Chrome drops the "click" of a quick tap: listen to the finger itself too.
    let handled = 0;
    const act = (e) => {
      if (!this._arranging || (e.type === 'click' && Date.now() - handled < 500)) return;
      if (e.type === 'pointerup') handled = Date.now();
      const action = e.currentTarget.dataset.a;
      if (action === 'done') this._finish(true);
      else if (action === 'cancel') this._finish(false);
      else if (action === 'hide' || action === 'size') this._change(action);
      else if (action === 'add') this._openSheet();
      else {
        this._pick(null);
        this._apply(null);
        this._watch();
        this._save().then((ok) => ok && this._say(this._t('reset')));
      }
    };
    this._frame.querySelectorAll('.tools button, .bar button').forEach((b) => {
      b.addEventListener('pointerup', (e) => { if (e.isPrimary && !e.button && !this._held) act(e); });
      b.addEventListener('click', act);
    });
  }

  _start() {
    this._endAlert(false);
    this._arranging = true;
    this._missed = false;
    this._before = this._state();
    this._written = JSON.stringify(this._before);
    clearTimeout(this._resetTimer);
    this._frame.querySelectorAll('.tools button').forEach((b) => {
      b.textContent = this._t(b.dataset.a);
      if (b.dataset.a !== 'add') return;
      b.innerHTML = '+ <span></span>';
      b.lastChild.textContent = this._t('add');
      b.setAttribute('aria-label', this._t('add_title'));
    });
    this._frame.classList.add('arranging');
    this._fitTools();
    navigator.vibrate?.(40);
    this._say(this._t('start'), 7000);
    this._watch();
  }

  /** Mode left on by mistake: keep the layout and give the screen back. */
  _watch() {
    clearTimeout(this._watchTimer);
    const s = Number(this._config.rearrange_timeout) || 120;
    this._watchTimer = setTimeout(() => this._arranging && this._finish(true), s * 1000);
  }

  async _finish(keep) {
    clearTimeout(this._watchTimer);
    this._release(null, false);
    this._pick(null);
    this._closeSheet();
    this._arranging = false;
    this._finished = Date.now();
    this._frame.classList.remove('arranging', 'compact');
    this._restartReset();
    if (!keep) this._apply(this._before);
    const saved = await this._save();
    if (saved) this._say(this._t(keep ? 'saved' : 'cancelled'));
    // Another screen may have written while this one was not listening.
    if (saved && this._missed) this._read();
  }

  _say(text, duration = 4000) {
    const b = this._frame.querySelector('.bubble');
    b.textContent = text;
    b.classList.add('shown');
    clearTimeout(this._bubbleTimer);
    this._bubbleTimer = setTimeout(() => b.classList.remove('shown'), duration);
  }

  _label({ config }) {
    const readable = (t) => typeof t === 'string' && t && !/[{][{%]/.test(t);
    return [config.heading, config.name, config.title, config.primary,
      this._hass?.states?.[config.entity]?.attributes?.friendly_name].find(readable) || this._t('card');
  }

  _grab(e) {
    if (!this._arranging || this._held || !e.isPrimary || e.button) return;
    this._watch();
    const path = e.composedPath();
    const on = (name) => path.some((n) => n.classList?.contains(name));
    if (on('bar')) return;
    if (on('handle') && this._picked) { this._grabHandle(e); return; }
    const inside = (r) => e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    const card = this._cards.find((c) => c.section.page === this._index && inside(c.el.getBoundingClientRect()));
    const veil = e.currentTarget;
    veil.setPointerCapture(e.pointerId);
    if (!card) {
      // Next to the cards: the finger scrolls a page taller than the screen.
      this._held = { pan: true, id: e.pointerId, x0: e.clientX, y0: e.clientY, top: this._track.children[this._index].scrollTop };
      return;
    }
    const r = card.el.getBoundingClientRect();
    const ghost = veil.querySelector('.ghost');
    const w = Math.min(r.width, 300);
    const h = Math.min(r.height, 110);
    ghost.textContent = this._label(card);
    Object.assign(ghost.style, { display: 'flex', width: `${w}px`, height: `${h}px` });
    card.el.classList.add('held');
    this._held = { card, veil, ghost, w, h, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId };
    this._held.clock = setInterval(() => this._edges(), 100);
    this._trackGhost();
  }

  _drag(e) {
    const p = this._held;
    if (!p || e.pointerId !== p.id) return;
    p.x = e.clientX; p.y = e.clientY;
    if (!p.moved && Math.hypot(p.x - p.x0, p.y - p.y0) > MOVE) {
      p.moved = true;
      if (!p.pan && !p.resize) this._hidePick();
    }
    if (!p.frame) p.frame = requestAnimationFrame(() => { p.frame = 0; if (this._held === p) this._follows(p); });
  }

  _follows(p) {
    if (p.resize) this._resize(p);
    else if (!p.pan) this._trackGhost();
    else if (p.moved) { this._track.children[this._index].scrollTop = p.top + p.y0 - p.y; this._showPick(); }
  }

  /* ---- Size and visibility of the card that was tapped ---- */

  _pick(card) {
    if (this._picked) this._observer?.unobserve(this._picked.el);
    this._picked = card;
    if (card) this._observer?.observe(card.el);
    this._showPick();
  }

  _hidePick() {
    for (const name of ['.pick', '.bar']) this._frame.querySelector(name).style.display = 'none';
  }

  _showPick() {
    const card = this._picked;
    if (!this._frame) return;
    if (!card || !card.el.offsetHeight || (this._held?.moved && !this._held.resize && !this._held.pan)) { this._hidePick(); return; }
    const veil = this._frame.querySelector('.veil');
    const v = veil.getBoundingClientRect();
    const r = card.el.getBoundingClientRect();
    const pick = veil.querySelector('.pick');
    pick.classList.toggle('rtl', getComputedStyle(card.section.el).direction === 'rtl');
    Object.assign(pick.style, { display: 'block', left: `${r.left - v.left - 3}px`, top: `${r.top - v.top - 3}px`, width: `${r.width + 6}px`, height: `${r.height + 6}px` });
    const bar = veil.querySelector('.bar');
    const [size, hide] = bar.children;
    size.textContent = this._t('size');
    size.hidden = !card.size;
    hide.textContent = this._t(card.added ? 'remove' : card.off ? 'show' : 'hide');
    // Below the card, else above it, else over its lower part.
    bar.style.display = this._held?.resize ? 'none' : 'flex';
    const room = v.height - bar.offsetHeight - 4;
    const below = r.bottom - v.top + 16;
    const above = r.top - v.top - bar.offsetHeight - 10;
    const left = r.left - v.left + (r.width - bar.offsetWidth) / 2;
    Object.assign(bar.style, {
      top: `${below <= room ? below : above >= 0 ? above : room - 12}px`,
      left: `${Math.max(4, Math.min(left, v.width - bar.offsetWidth - 4))}px`,
    });
  }

  _change(action) {
    const card = this._picked;
    if (!card) return;
    this._watch();
    if (action === 'size') {
      card.size = null;
      this._place(card);
    } else if (card.added) {
      this._added = this._added.filter((a) => a.id !== card.id);
      this._removeCard(card);
      this._hideEmpty();
    } else {
      card.off = !card.off;
      card.el.classList.toggle('off', card.off);
      this._hideEmpty();
    }
    this._showPick();
    this._save().then((ok) => {
      if (ok && action === 'hide' && card.off) this._say(this._t('hidden'), 5000);
      else if (ok) this._warnOverflow(card.section.page);
    });
  }

  _grabHandle(e) {
    const veil = e.currentTarget;
    veil.setPointerCapture(e.pointerId);
    const card = this._picked;
    const r = card.el.getBoundingClientRect();
    const page = this._track.children[this._index];
    this._held = {
      card, page, veil, resize: true, id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, w: r.width, h: r.height,
      top: page.scrollTop, before: card.size, now: this._options(card), original: this._options(card, true),
      rtl: getComputedStyle(card.section.el).direction === 'rtl',
    };
    this._held.clock = setInterval(() => this._edges(), 100);
    this._showPick();
  }

  /** The card takes its new size under the finger, step by step, within the limits it declares. */
  _resize(p) {
    const { card, now, original } = p;
    const clamp = (v, min, max) => Math.max(Math.min(min, max), Math.min(v, max));
    const dx = (p.x - p.x0) * (p.rtl ? -1 : 1);
    const dy = p.y - p.y0 + p.page.scrollTop - p.top;
    let { columns, rows } = now;
    if (Math.abs(dx) > MOVE) {
      const unit = (card.section.el.clientWidth + 8) / now.max;
      columns = clamp(Math.round((p.w + dx + 8) / unit / STEP) * STEP, Number(original.min_columns) || 6, Math.min(Number(original.max_columns) || now.max, now.max));
    }
    // A card without a fixed height keeps following its content until the finger clearly goes up or down.
    if (Math.abs(dy) > 24) rows = clamp(Math.round((p.h + dy + 8) / ROW), Number(original.min_rows) || (card.config.type === 'heading' ? 1 : 2), Number(original.max_rows) || 24);
    const size = {};
    if (columns !== original.columns) size.columns = columns;
    if (rows !== original.rows) size.rows = rows;
    card.size = Object.keys(size).length ? size : null;
    this._place(card);
    this._showPick();
  }

  /* ---- Adding a card ---- */

  _openSheet() {
    const sheet = this._frame.querySelector('.sheet');
    const make = (tag, className, text) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    };
    const head = make('div', 'head');
    const close = make('button', '', this._t('close'));
    close.type = 'button';
    close.addEventListener('click', () => this._closeSheet());
    head.append(make('span', '', this._t('add_title')), close);
    const filters = make('div', 'filters');
    const search = make('input');
    search.type = 'text';
    search.enterKeyHint = 'search';
    search.autocomplete = 'off';
    search.placeholder = this._t('search');
    search.setAttribute('aria-label', this._t('search'));
    const rooms = make('select');
    rooms.setAttribute('aria-label', this._t('rooms'));
    rooms.append(new Option(this._t('rooms'), ''));
    const all = this._candidates();
    [...new Set(all.map((c) => c.room).filter(Boolean))].sort((a, b) => a.localeCompare(b)).forEach((room) => rooms.append(new Option(room, room)));
    filters.append(search, ...(rooms.length > 1 ? [rooms] : []));
    const list = make('div', 'list');

    const row = (name, detail, icon, forms, add) => {
      const item = make('div', 'item');
      const text = make('div', '', name);
      if (detail) text.append(make('small', '', detail));
      item.append(icon, text);
      for (const [form, label] of forms) {
        const b = make('button', '', label);
        b.type = 'button';
        b.addEventListener('click', () => add(form));
        item.append(b);
      }
      list.append(item);
    };
    const simple = (name) => { const i = make('ha-icon'); i.icon = name; i.setAttribute('icon', name); return i; };
    const draw = () => {
      list.replaceChildren();
      list.scrollTop = 0;
      const typed = search.value.trim();
      const words = plain(typed).split(/\s+/).filter(Boolean);
      const found = all.filter((c) => (!rooms.value || c.room === rooms.value) && words.every((w) => c.words.includes(w)));
      for (const c of found.slice(0, MOST_ROWS)) {
        let icon = simple('mdi:shape');
        if (customElements.get('ha-state-icon')) {
          icon = make('ha-state-icon');
          icon.hass = this._hass;
          icon.stateObj = c.state;
        }
        row(c.name, [c.room, c.value].filter(Boolean).join(' · '), icon, c.forms.map((f) => [f, this._t(`f_${f}`)]), (form) => this._add({ form, entity: c.id }));
      }
      if (found.length > MOST_ROWS) list.append(make('div', 'note', this._t('more', found.length - MOST_ROWS)));
      if (!found.length) list.append(make('div', 'note', this._t('nothing')));
      if (typed) row(this._t('f_heading', typed), '', simple('mdi:format-title'), [['heading', this._t('add')]], () => this._add({ form: 'heading', text: typed.slice(0, 80) }));
      else if (!rooms.value && this._hasClock()) row(this._t('f_clock'), '', simple('mdi:clock-outline'), [['clock', this._t('add')]], () => this._add({ form: 'clock' }));
    };
    search.addEventListener('input', () => { clearTimeout(this._searchTimer); this._searchTimer = setTimeout(draw, 150); });
    rooms.addEventListener('change', draw);
    draw();
    sheet.onkeydown = null;
    sheet.replaceChildren(head, filters, list);
    sheet.setAttribute('aria-label', this._t('add_title'));
    // Any use of the list counts as activity. The tap that opened it must not also press what is now under the finger.
    this._sheetOpened = Date.now();
    for (const type of ['pointerdown', 'input', 'scroll']) list.addEventListener(type, () => this._watch(), { passive: true });
    for (const type of ['input', 'pointerdown']) filters.addEventListener(type, () => this._watch());
    sheet.classList.add('open');
    this._hidePick();
    this._watch();
  }

  _closeSheet() {
    clearTimeout(this._searchTimer);
    clearTimeout(this._askTimer);
    this._asking = false;
    const sheet = this._frame?.querySelector('.sheet');
    if (!sheet?.classList.contains('open')) return;
    sheet.classList.remove('open');
    sheet.replaceChildren();
    if (this._arranging) { this._watch(); this._showPick(); }
  }

  /** Home Assistant has a clock card since 2025.4. */
  _hasClock() {
    const [year, month] = String(this._hass?.config?.version || '').split('.').map(Number);
    return !(year < 2025 || (year === 2025 && month < 4));
  }

  /** Entities that make sense on a wall: not the hidden, configuration and diagnostic ones. */
  _candidates() {
    const { states = {}, entities, devices, areas } = this._hass || {};
    return Object.values(states).map((state) => {
      const id = state.entity_id;
      const domain = String(id).split('.')[0];
      const entry = entities?.[id];
      if (!DOMAINS[domain] || !this._mayAdd(id) || entry?.hidden || entry?.entity_category) return null;
      const numeric = !!state.attributes?.unit_of_measurement;
      const forms = DOMAINS[domain].filter((f) => f !== 'graph' || numeric);
      const name = state.attributes?.friendly_name || id;
      const room = areas?.[entry?.area_id || devices?.[entry?.device_id]?.area_id]?.name || '';
      return { id, state, name, room, forms, value: this._hass.formatEntityState?.(state) ?? state.state, words: plain(`${name} ${room} ${id}`) };
    }).filter(Boolean).sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Next to the card that was picked, else in the emptiest section of this page. */
  _add(what) {
    if (!this._arranging) return;
    const next = this._picked?.section.page === this._index ? this._picked : null;
    const height = (s) => (s.el.classList.contains('empty') ? 0 : s.el.offsetHeight);
    const section = next?.section || this._sections.filter((s) => s.page === this._index).sort((a, b) => height(a) - height(b))[0] || this._sections[0];
    if (!section) return;
    const entry = cleanAdded({ id: `added-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ...what, section: section.key });
    this._closeSheet();
    this._added = [...this._added, entry];
    const card = this._addCard(section, this._addedConfig(entry), entry.id);
    if (next) next.el.after(card.el);
    this._hideEmpty();
    this._layout(true);
    if (section.page !== this._index) this._go(section.page);
    this._pick(card);
    this._save();
    // Its height is only known once loaded.
    setTimeout(() => {
      if (!this._arranging || this._held || !this._cards.includes(card)) return;
      const page = this._track.children[section.page];
      const p = page.getBoundingClientRect();
      const c = card.el.getBoundingClientRect();
      if (c.bottom > p.bottom) page.scrollTop += Math.min(c.bottom - p.bottom + 70, c.top - p.top);
      this._showPick();
      this._warnOverflow(section.page);
    }, 600);
  }

  /** Measured as it will be once the mode is left: without the hidden cards. */
  _warnOverflow(index) {
    const page = this._track.children[index];
    if (!this._arranging || !page) return;
    const top = page.scrollTop;
    const compact = this._frame.classList.contains('compact');
    this._frame.classList.remove('arranging', 'compact');
    const over = page.scrollHeight > page.clientHeight + 2;
    this._frame.classList.add('arranging');
    this._frame.classList.toggle('compact', compact);
    page.scrollTop = top;
    if (over) this._say(this._t('overflow'), 6000);
  }

  _trackGhost() {
    const p = this._held;
    const v = p.veil.getBoundingClientRect();
    p.ghost.style.transform = `translate(${p.x - v.left - p.w / 2}px, ${p.y - v.top - p.h / 2}px)`;
    const target = p.moved && this._arrived(p) ? this._find(p) : null;
    const mark = p.veil.querySelector('.mark');
    if (!target) { mark.style.display = 'none'; return; }
    const m = target.mark;
    Object.assign(mark.style, { display: 'block', left: `${m.x - v.left}px`, top: `${m.y - v.top}px`, width: `${m.w}px`, height: `${m.h}px` });
  }

  /** False until the page asked for during the drag is in place. */
  _arrived(p) {
    if (!p.arrival) return true;
    const there = Math.abs(this._track.scrollLeft - p.arrival.page * this._track.clientWidth) < 3;
    if (!there && Date.now() < p.arrival.end) return false;
    p.arrival = null;
    return true;
  }

  /** The section, then the card, closest to the finger: insert before or after it. */
  _find({ card, x, y }) {
    const distance = (r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    const closest = (list) => list.map((o) => ({ o, r: o.el.getBoundingClientRect() }))
      .sort((a, b) => distance(a.r) - distance(b.r))[0];
    const s = closest(this._sections.filter((k) => k.page === this._index));
    if (!s) return null;
    const c = closest(this._cards.filter((k) => k.section === s.o && k !== card && k.el.offsetHeight));
    if (!c) return { section: s.o, before: null, mark: { x: s.r.left, y: s.r.top, w: s.r.width, h: 5 } };
    const wide = c.r.width > s.r.width * 0.8;
    const rtl = getComputedStyle(s.o.el).direction === 'rtl';
    const after = wide ? y > c.r.top + c.r.height / 2 : (x > c.r.left + c.r.width / 2) !== rtl;
    let before = after ? c.o.el.nextElementSibling : c.o.el;
    if (before === card.el) before = before.nextElementSibling;
    const mark = wide
      ? { x: c.r.left, y: after ? c.r.bottom + 2 : c.r.top - 7, w: c.r.width, h: 5 }
      : { x: after !== rtl ? c.r.right + 2 : c.r.left - 7, y: c.r.top, w: 5, h: c.r.height };
    return { section: s.o, before, mark };
  }

  _tabAt(x, y) {
    return this._tabs.findIndex((b) => {
      const r = b.getBoundingClientRect();
      return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    });
  }

  /** Finger held at an edge or on a tab: change page. At the top or bottom: scroll the page. */
  _edges() {
    const p = this._held;
    if (!p?.moved) return;
    this._watch();
    const v = this._track.getBoundingClientRect();
    if (p.resize) {
      const bottom = p.veil.getBoundingClientRect().bottom;
      if (p.y > bottom - 24) p.page.scrollTop += 24;
      else if (p.y < v.top + 30) p.page.scrollTop -= 24;
      this._resize(p);
      return;
    }
    let to = p.x < v.left + EDGE ? this._index - 1 : p.x > v.right - EDGE ? this._index + 1 : -1;
    const tab = this._tabAt(p.x, p.y);
    if (tab >= 0) to = tab;
    if (to < 0 || to >= this._tabs.length || to === this._index) p.since = 0;
    else if (!p.since || p.to !== to) { p.since = Date.now(); p.to = to; }
    else if (Date.now() - p.since > 600) {
      p.since = Date.now() + 700;
      p.arrival = { page: to, end: Date.now() + 2000 };
      this._go(to);
    }
    const page = this._track.children[this._index];
    if (tab < 0 && p.y > v.bottom - 30) page.scrollTop += 24;
    else if (p.y < v.top + 30) page.scrollTop -= 24;
    this._trackGhost();
  }

  _release(e, drop) {
    const p = this._held;
    if (!p || (e && e.pointerId !== p.id)) return;
    this._held = null;
    clearInterval(p.clock);
    cancelAnimationFrame(p.frame);
    if (p.pan) { if (drop && !p.moved) this._pick(null); return; }
    if (p.resize) {
      if (drop && p.moved) { this._resize(p); this._save(); this._warnOverflow(p.card.section.page); }
      else { p.card.size = p.before; this._place(p.card); }
      this._showPick();
      return;
    }
    p.card.el.classList.remove('held');
    p.ghost.style.display = 'none';
    p.veil.querySelector('.mark').style.display = 'none';
    if (drop && !p.moved) this._pick(this._picked === p.card ? null : p.card);
    if (!drop || !p.moved) { this._showPick(); return; }
    const tab = this._tabAt(e.clientX, e.clientY);
    if (tab >= 0 && tab !== (p.arrival?.page ?? this._index)) {
      p.arrival = { page: tab, end: Date.now() + 2000 };
      this._go(tab);
    }
    this._drop(p, e.clientX, e.clientY);
  }

  /** A card dropped while the page is still gliding waits for the page to stop. */
  _drop(p, x, y) {
    if (!this._arranging || this._held) return;
    if (!this._arrived(p)) { setTimeout(() => this._drop(p, x, y), 60); return; }
    const target = this._find({ card: p.card, x, y });
    if (!target) return;
    target.section.el.insertBefore(p.card.el, target.before);
    p.card.section = target.section;
    this._hideEmpty();
    this._layout();
    this._save();
    this._showPick();
    setTimeout(() => { if (!this._held) this._warnOverflow(target.section.page); }, 400);
  }
}

/* ---- Visual editor ---- */

const EDITOR_STYLE = `
  :host { display: block; }
  .row { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; }
  .tabs { margin: 16px 0 8px; }
  .box { border: 1px solid var(--divider-color, #ccc); border-radius: 12px; padding: 12px; margin-bottom: 12px; }
  .grow { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .title { font-weight: 500; }
  .card { padding: 2px 0 2px 8px; border-top: 1px solid var(--divider-color, #ccc); }
  .inner { padding: 12px 0; }
  ha-form { display: block; margin: 8px 0; }
  button { display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-width: 40px; height: 40px; padding: 0 10px;
    border: 0; border-radius: 20px; background: none; color: var(--primary-text-color); font: inherit; cursor: pointer; }
  button:hover { background: var(--secondary-background-color, #eee); }
  button:focus-visible { outline: 2px solid var(--primary-color); }
  button[disabled] { opacity: .3; cursor: default; }
  button.on { background: var(--primary-color); color: var(--text-primary-color, #fff); }
  button.add { color: var(--primary-color); }
  button.sure { background: var(--error-color, #db4437); color: #fff; }
`;

/** Home Assistant loads its card picker and card editor on demand: ask for them. */
let loading;
const loadEditors = () => {
  loading = loading || (async () => {
    if (customElements.get('hui-card-picker') && customElements.get('hui-card-element-editor')) return;
    const helpers = await window.loadCardHelpers?.();
    const stack = await helpers?.createCardElement({ type: 'vertical-stack', cards: [] });
    if (stack) await customElements.whenDefined('hui-vertical-stack-card');
    await customElements.get('hui-vertical-stack-card')?.getConfigElement?.();
  })().catch(() => { loading = undefined; });
  return loading;
};

class WallfolioCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._page = 0;
    this._open = null; // { section, card } ; card === cards.length while adding one
  }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    this.shadowRoot.querySelectorAll('ha-form, hui-card-picker, hui-card-element-editor').forEach((el) => { el.hass = hass; });
    if (first) this._render();
  }

  set lovelace(lovelace) {
    this._lovelace = lovelace;
    this.shadowRoot.querySelectorAll('hui-card-picker, hui-card-element-editor').forEach((el) => { el.lovelace = lovelace; });
  }

  setConfig(config) {
    // Home Assistant gives back the config this editor has just sent: nothing to redraw.
    if (this._config && JSON.stringify(config) === JSON.stringify(this._config)) return;
    this._config = config;
    this._page = Math.min(this._page, Math.max(0, (config.pages || []).length - 1));
    this._open = null;
    this._render();
  }

  connectedCallback() { loadEditors().then(() => this._render()); }

  _t(key, n) { return translate(this._hass, key, n); }

  _pages() { return this._config.pages || []; }

  _change(config) {
    this._config = config;
    fire(this, 'config-changed', { config });
  }

  /** Replaces the page on screen, without changing the config object Home Assistant gave. */
  _changePage(page) {
    this._change({ ...this._config, pages: this._pages().map((p, i) => (i === this._page ? page : p)) });
  }

  _changeSection(j, section) {
    const page = this._pages()[this._page];
    this._changePage({ ...page, sections: page.sections.map((s, k) => (k === j ? section : s)) });
  }

  /**
   * Saved layouts refer to pages and sections by id, or by position without one. Before anything
   * moves, each one gets the name it had, so the layouts of the users survive.
   */
  _withIds(list) {
    const ids = names(list);
    return list.map((item, i) => ({ ...item, id: ids[i] }));
  }

  _freeId(list) {
    let n = list.length;
    while (list.some((item) => String(item.id) === String(n))) n += 1;
    return String(n);
  }

  _swap(list, a, b) {
    const copy = [...list];
    [copy[a], copy[b]] = [copy[b], copy[a]];
    return copy;
  }

  _button(icon, label, action, options = {}) {
    const b = document.createElement('button');
    b.type = 'button';
    b.title = label;
    b.setAttribute('aria-label', label);
    if (icon) {
      const i = document.createElement('ha-icon');
      i.icon = icon;
      i.setAttribute('icon', icon);
      b.append(i);
    }
    if (options.text) b.append(options.text);
    if (options.class) b.className = options.class;
    b.disabled = !!options.disabled;
    b.addEventListener('click', action);
    return b;
  }

  /** Deleting asks for a second press. */
  _deleteButton(action, disabled) {
    const b = this._button('mdi:delete', this._t('e_delete'), () => {
      if (b.classList.contains('sure')) { action(); return; }
      b.classList.add('sure');
      b.title = this._t('e_sure');
      b.setAttribute('aria-label', b.title);
      setTimeout(() => {
        b.classList.remove('sure');
        b.title = this._t('e_delete');
        b.setAttribute('aria-label', b.title);
      }, 3000);
    }, { disabled });
    return b;
  }

  _form(schema, data, labels, changed) {
    const form = document.createElement('ha-form');
    form.hass = this._hass;
    form.schema = schema;
    form.data = data;
    form.computeLabel = (s) => this._t(labels[s.name]);
    form.computeHelper = (s) => {
      const help = { layout_key: 'e_key_help', add_cards: 'e_add_help', code: 'e_code_help' }[s.name];
      return help && this._t(help);
    };
    form.addEventListener('value-changed', (e) => {
      e.stopPropagation();
      form.data = { ...form.data, ...e.detail.value };
      changed(e.detail.value);
    });
    return form;
  }

  _div(className, ...children) {
    const d = document.createElement('div');
    d.className = className;
    d.append(...children);
    return d;
  }

  _render() {
    if (!this._config || !this._hass) return;
    const root = this.shadowRoot;
    root.innerHTML = `<style>${EDITOR_STYLE}</style>`;
    root.append(this._form([
      { name: 'reset_after', selector: { number: { min: 0, max: 3600, mode: 'box' } } },
      { name: 'max_columns', selector: { number: { min: 1, max: 6, mode: 'box' } } },
      { name: 'rearrange', selector: { boolean: {} } },
      ...(this._config.rearrange ? [
        { name: 'add_cards', selector: { boolean: {} } },
        { name: 'code', selector: { text: {} } },
        { name: 'layout_key', selector: { text: {} } },
        { name: 'rearrange_timeout', selector: { number: { min: 10, max: 3600, mode: 'box' } } },
      ] : []),
    ], {
      reset_after: this._config.reset_after ?? 60,
      max_columns: this._config.max_columns ?? 3,
      rearrange: !!this._config.rearrange,
      add_cards: !!this._config.add_cards,
      code: String(this._config.code ?? ''),
      layout_key: this._config.layout_key || '',
      rearrange_timeout: this._config.rearrange_timeout ?? 120,
    }, { reset_after: 'e_reset', max_columns: 'e_columns', rearrange: 'e_rearrange', add_cards: 'e_add', code: 'e_pin', layout_key: 'e_key', rearrange_timeout: 'e_timeout' },
    (value) => {
      const config = { ...this._config };
      const defaults = { reset_after: 60, max_columns: 3, rearrange: false, add_cards: false, code: '', layout_key: '', rearrange_timeout: 120 };
      for (const [name, normal] of Object.entries(defaults)) {
        const v = value[name];
        // A list of domains, only possible in YAML, survives the switch being drawn as on.
        if (name === 'add_cards' && v === true && Array.isArray(config.add_cards)) continue;
        // Not until it is complete: the card refuses a code that is too short.
        if (name === 'code' && v && !/^\d{4,8}$/.test(v)) continue;
        // Defaults are only written if they were already in the config.
        if (v === undefined || v === null || v === '') delete config[name];
        else if (v !== normal || name in config) config[name] = v;
      }
      const redraw = !!config.rearrange !== !!this._config.rearrange;
      this._change(config);
      if (redraw) this._render();
    }));

    const pages = this._pages();
    const tabs = this._div('row tabs');
    pages.forEach((page, i) => {
      const label = page.name || this._t('page', i + 1);
      tabs.append(this._button(page.icon, label, () => { this._page = i; this._open = null; this._render(); },
        { text: label, class: i === this._page ? 'on' : '' }));
    });
    tabs.append(this._button('mdi:plus', this._t('e_add_page'), () => {
      const list = this._withIds(pages);
      list.push({ id: this._freeId(list), name: this._t('page', list.length + 1), sections: [{ cards: [] }] });
      this._page = list.length - 1;
      this._open = null;
      this._change({ ...this._config, pages: list });
      this._render();
    }, { class: 'add', text: this._t('e_add_page') }));
    root.append(tabs);
    if (pages[this._page]) root.append(this._renderPage(pages[this._page], pages));
    root.append(this._renderAlerts(), this._renderNight());
  }

  _renderNight() {
    const box = this._div('box', this._div('row', this._div('grow title', this._t('e_night'))));
    const night = this._config.night;
    box.append(this._form([
      { name: 'on', selector: { boolean: {} } },
      ...(night ? [
        { name: 'from', selector: { time: { no_second: true } } },
        { name: 'to', selector: { time: { no_second: true } } },
        { name: 'after', selector: { number: { min: 5, max: 3600, mode: 'box' } } },
        { name: 'entity', selector: { entity: { domain: ['input_boolean', 'binary_sensor', 'schedule', 'switch'] } } },
      ] : []),
    ], { on: !!night, from: '22:00', to: '07:00', after: 60, ...night }, { on: 'e_night_on', from: 'e_from', to: 'e_to', after: 'e_after', entity: 'e_night_entity' }, (value) => {
      const { night: old, ...config } = this._config;
      if (value.on) {
        const { on, ...rest } = value;
        config.night = old ? { ...old, ...rest } : { from: '22:00', to: '07:00' };
        if (!config.night.entity) delete config.night.entity;
      }
      this._change(config);
      if (!!value.on !== !!old) this._render();
    }));
    return box;
  }

  _renderAlerts() {
    const box = this._div('box', this._div('row', this._div('grow title', this._t('e_alerts'))));
    const alerts = () => this._config.alerts || [];
    // Alerts refer to pages by id, so that renaming or moving a page breaks nothing.
    const change = (list, redraw) => {
      const { alerts: old, ...config } = this._config;
      config.pages = this._withIds(this._pages());
      if (list.length) config.alerts = list;
      this._change(config);
      if (redraw) this._render();
    };
    const pages = this._withIds(this._pages());
    alerts().forEach((alert, i) => {
      const page = pages.find((p) => String(p.id) === String(alert.page)) || pages.find((p) => p.name && p.name === alert.page);
      box.append(this._div('box', this._div('row', this._div('grow', this._hass.states?.[alert.entity]?.attributes?.friendly_name || alert.entity || ''),
        this._deleteButton(() => change(alerts().filter((a, k) => k !== i), true))),
      this._form([
        { name: 'entity', selector: { entity: {} } },
        { name: 'state', selector: { text: {} } },
        { name: 'page', selector: { select: { mode: 'dropdown', options: pages.map((p, k) => ({ value: String(p.id), label: p.name || this._t('page', k + 1) })) } } },
        { name: 'duration', selector: { number: { min: 0, max: 3600, mode: 'box' } } },
      ], { entity: alert.entity || '', state: [].concat(alert.state ?? '').join(', '), page: page ? String(page.id) : '', duration: alert.duration ?? 30 },
      { entity: 'e_entity', state: 'e_state', page: 'e_page', duration: 'e_duration' }, (value) => {
        const next = { ...alerts()[i], ...value };
        const states = String(value.state ?? '').split(',').map((v) => v.trim()).filter(Boolean);
        if (states.length) next.state = states.length > 1 ? states : states[0];
        else delete next.state;
        for (const k of ['entity', 'page']) if (!next[k]) delete next[k];
        if (next.duration === undefined || next.duration === null || next.duration === 30) delete next.duration;
        change(alerts().map((a, k) => (k === i ? next : a)));
      })));
    });
    box.append(this._button('mdi:plus', this._t('e_add_alert'), () => change([...alerts(), { page: String(pages[0].id) }], true), { class: 'add', text: this._t('e_add_alert') }));
    return box;
  }

  _renderPage(page, pages) {
    const i = this._page;
    const move = (step) => () => {
      this._page = i + step;
      this._open = null;
      this._change({ ...this._config, pages: this._swap(this._withIds(pages), i, i + step) });
      this._render();
    };
    const box = this._div('box', this._div('row',
      this._div('grow title', page.name || this._t('page', i + 1)),
      this._button('mdi:arrow-left', this._t('e_before'), move(-1), { disabled: i === 0 }),
      this._button('mdi:arrow-right', this._t('e_next'), move(1), { disabled: i === pages.length - 1 }),
      this._deleteButton(() => {
        this._page = Math.max(0, i - 1);
        this._open = null;
        this._change({ ...this._config, pages: this._withIds(pages).filter((p, k) => k !== i) });
        this._render();
      }, pages.length < 2)));
    box.append(this._form([
      { name: 'name', selector: { text: {} } },
      { name: 'icon', selector: { icon: {} } },
      { name: 'max_columns', selector: { number: { min: 1, max: 6, mode: 'box' } } },
    ], { name: page.name || '', icon: page.icon || '', max_columns: page.max_columns }, { name: 'e_name', icon: 'e_icon', max_columns: 'e_page_columns' }, (value) => {
      const next = { ...this._pages()[i], ...value };
      for (const k of ['name', 'icon', 'max_columns']) if (!next[k]) delete next[k];
      this._changePage(next);
      this.shadowRoot.querySelectorAll('.tabs button')[i].lastChild.textContent = next.name || this._t('page', i + 1);
    }));
    const sections = page.sections || [];
    sections.forEach((section, j) => box.append(this._renderSection(section || {}, j, sections)));
    box.append(this._button('mdi:plus', this._t('e_add_section'), () => {
      const list = this._withIds(this._pages()[i].sections || []);
      list.push({ id: this._freeId(list), cards: [] });
      this._open = null;
      this._changePage({ ...this._pages()[i], sections: list });
      this._render();
    }, { class: 'add', text: this._t('e_add_section') }));
    return box;
  }

  _renderSection(section, j, sections) {
    const changeList = (list) => {
      this._open = null;
      this._changePage({ ...this._pages()[this._page], sections: list });
      this._render();
    };
    // Always read the list again: the name of the page may have changed since the last drawing.
    const now = () => this._withIds(this._pages()[this._page].sections);
    const box = this._div('box', this._div('row',
      this._div('grow title', this._t('e_section', j + 1)),
      this._button('mdi:arrow-up', this._t('e_before'), () => changeList(this._swap(now(), j, j - 1)), { disabled: j === 0 }),
      this._button('mdi:arrow-down', this._t('e_next'), () => changeList(this._swap(now(), j, j + 1)), { disabled: j === sections.length - 1 }),
      this._deleteButton(() => changeList(now().filter((s, k) => k !== j)))));
    box.append(this._form([{ name: 'column_span', selector: { number: { min: 1, max: 6, mode: 'box' } } }],
      { column_span: section.column_span || 1 }, { column_span: 'e_span' }, (value) => {
        const next = { ...this._pages()[this._page].sections[j], column_span: value.column_span };
        if (!next.column_span || next.column_span === 1) delete next.column_span;
        this._changeSection(j, next);
      }));

    const cards = () => this._pages()[this._page].sections[j].cards || [];
    const changeCards = (list, open) => {
      this._changeSection(j, { ...this._pages()[this._page].sections[j], cards: list });
      this._open = open === undefined ? null : { section: j, card: open };
      this._render();
    };
    const open = this._open?.section === j ? this._open.card : -1;
    const toggle = (k) => () => { this._open = open === k ? null : { section: j, card: k }; this._render(); };
    cards().forEach((card, k) => {
      const what = card.heading || card.name || card.title
        || this._hass.states?.[card.entity]?.attributes?.friendly_name || card.entity;
      box.append(this._div('row card',
        this._div('grow', `${String(card.type || '?').replace(/^custom:/, '')}${what ? ` · ${what}` : ''}`),
        this._button('mdi:arrow-up', this._t('e_before'), () => changeCards(this._swap(cards(), k, k - 1)), { disabled: k === 0 }),
        this._button('mdi:arrow-down', this._t('e_next'), () => changeCards(this._swap(cards(), k, k + 1)), { disabled: k === cards().length - 1 }),
        this._button(open === k ? 'mdi:close' : 'mdi:pencil', this._t(open === k ? 'e_close' : 'e_edit'), toggle(k)),
        this._deleteButton(() => changeCards(cards().filter((c, n) => n !== k)))));
      if (open === k) box.append(this._renderCardEditor(card, j, k));
    });
    if (open === cards().length) {
      box.append(this._renderPicker((config) => changeCards([...cards(), config], cards().length)));
    }
    box.append(this._button(open === cards().length ? 'mdi:close' : 'mdi:plus', this._t('e_add_card'), toggle(cards().length),
      { class: 'add', text: this._t(open === cards().length ? 'e_close' : 'e_add_card') }));
    return box;
  }

  _renderPicker(picked) {
    if (!customElements.get('hui-card-picker')) return this._div('inner', this._t('e_unavailable'));
    const picker = document.createElement('hui-card-picker');
    picker.hass = this._hass;
    picker.lovelace = this._lovelace;
    picker.addEventListener('config-changed', (e) => { e.stopPropagation(); picked(e.detail.config); });
    return this._div('inner', picker);
  }

  _renderCardEditor(card, j, k) {
    if (!customElements.get('hui-card-element-editor')) return this._div('inner', this._t('e_unavailable'));
    const editor = document.createElement('hui-card-element-editor');
    editor.hass = this._hass;
    editor.lovelace = this._lovelace;
    editor.showVisibilityTab = true;
    editor.sectionConfig = { type: 'grid', column_span: this._pages()[this._page].sections[j].column_span || 1 };
    editor.value = card;
    editor.addEventListener('config-changed', (e) => {
      e.stopPropagation();
      if (e.detail.error || !e.detail.config) return;
      const section = this._pages()[this._page].sections[j];
      if (JSON.stringify(e.detail.config) === JSON.stringify(section.cards[k])) return;
      this._changeSection(j, { ...section, cards: section.cards.map((c, n) => (n === k ? e.detail.config : c)) });
    });
    editor.addEventListener('GUImode-changed', (e) => e.stopPropagation());
    return this._div('inner', this._button('mdi:code-braces', this._t('e_code'), () => editor.toggleMode?.(),
      { class: 'add', text: this._t('e_code') }), editor);
  }
}

if (!customElements.get(TYPE)) {
  customElements.define(TYPE, WallfolioCard);
  customElements.define(EDITOR, WallfolioCardEditor);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: TYPE,
    name: 'Wallfolio',
    description: 'Full screen pages to swipe, with cards you can arrange by a long press.',
    preview: false,
  });
  console.info(`%c ${TYPE} %c ${VERSION} `, 'background:#03a9f4;color:#fff', 'background:#444;color:#fff');
}
