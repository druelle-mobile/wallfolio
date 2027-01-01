# Wallfolio

[English](README.md) · [Français](README.md#français) · [Deutsch](README.de.md) · **Español**

Una tarjeta de panel de control de Home Assistant para tabletas de pared: tus tarjetas en páginas a pantalla completa que
se deslizan, y **cualquiera ante la tableta puede mover, cambiar de tamaño y ocultar las tarjetas con una pulsación
larga**. Sin modo de edición ni cuenta de administrador. La interfaz está en español, inglés, francés y alemán.

*Ningún hablante nativo ha revisado todavía esta traducción. Las correcciones son bienvenidas.*

![Página de inicio de una tableta de pared, con pestañas para las demás páginas](docs/pages.png)

- **Tus tarjetas tal como son.** Cada página acepta las mismas `sections` que una vista de *Secciones* normal, con
  tarjetas integradas o personalizadas.
- **Pulsación larga para organizar.** Mantén pulsada una tarjeta un segundo y arrástrala, también a otra página. *Listo*,
  *Cancelar* y *Diseño original* están en la pantalla. Cada tarjeta que sueltas se guarda al momento.
- **Toca para cambiar el tamaño u ocultar.** En ese mismo modo, toca una tarjeta y tira de su esquina, o elige *Ocultar*.
  Las tarjetas ocultas siguen allí, atenuadas, para poder recuperarlas.
- **Añadir tarjetas desde la pantalla**, si lo permites: busca un dispositivo y elige su forma (mosaico, gráfico,
  termostato...).
- **Un diseño por usuario.** El orden, los tamaños y las tarjetas ocultas y añadidas se guardan en Home Assistant, en los
  datos del usuario conectado. Basta una cuenta sin permisos de administrador, y el diseño sobrevive a una tableta nueva o
  a una caché vaciada. Tu panel de control nunca se modifica.
- **Además:** cambio de página por alerta (un timbre), reloj oscuro por la noche, código opcional antes de organizar.
- **Las pantallas van a la par.** Las que usan el mismo usuario muestran el mismo diseño, en directo.
- **Difícil de romper.** Una tarjeta que el diseño guardado no conoce aparece donde la pone el panel de control: ninguna
  se pierde. Un modo de organización olvidado se cierra solo a los dos minutos.
- **Ligera para tabletas antiguas.** El deslizamiento es el del propio navegador. Un solo archivo, sin dependencias y sin
  CSS reciente.

![Modo de organización: una tarjeta elegida, con la esquina para cambiar su tamaño y el botón para ocultarla](docs/arrange.png)

## ¿Es la tarjeta adecuada para ti?

| Quieres | Mira |
|---|---|
| Deslizar entre unas pocas tarjetas en un panel normal, con puntos, efectos, avance automático | [Simple Swipe Card](https://github.com/nutteloost/simple-swipe-card) |
| Páginas en bucle sin fin en un teléfono | [Endless Pager Card](https://github.com/1404423/endless-pager-card) |
| Una interfaz de pared completa y diseñada, que también se edita en la tableta | [LuxFrame](https://github.com/wallacegsr/luxframe) |
| Colocar y cambiar de tamaño las tarjetas con libertad, al píxel | [Drag & Drop Card](https://github.com/Prosono/Drag-And-Drop-Card) |
| Tus propias tarjetas en páginas que cada usuario organiza en el momento, sin permisos de administrador | esta tarjeta |

El cambio de página por alerta, el código y la página nocturna se inspiran en LuxFrame. No se ha copiado código suyo.

## Instalación

Necesita Home Assistant 2024.11 o posterior. Probada con 2024.11.3 y 2026.12.4, en un Chrome reciente. El código evita lo
que le falta a Chrome 101, pero no se ha probado en un navegador tan antiguo, ni en Safari o Firefox: los comentarios son
bienvenidos.

El reloj entre las tarjetas que se pueden añadir necesita 2025.4. La actualización en directo entre pantallas necesita una
versión con el comando `frontend/subscribe_user_data` (2025.6 lo tiene). Si no, una pantalla vuelve a leer el diseño cuando
regresa al primer plano.

[![Abrir Wallfolio en HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=druelle-mobile&repository=wallfolio&category=plugin)

**HACS** (llamado *Marketplace* en versiones recientes de Home Assistant): usa el botón de arriba o añade este repositorio
como repositorio personalizado de tipo *Dashboard*. Descarga *Wallfolio* y recarga el navegador.

**A mano:** copia `dist/wallfolio.js` en `config/www/` y añade `/local/wallfolio.js` como *Módulo JavaScript* en los
recursos de los paneles de control.

## Uso

Crea una vista de tipo **Panel (tarjeta única)** y añade la tarjeta. El editor visual lo cubre todo: páginas, secciones,
tarjetas y opciones. En YAML:

```yaml
type: custom:wallfolio-card
reset_after: 60
rearrange: true
layout_key: entrada
pages:
  - name: Inicio
    icon: mdi:home
    sections:
      - cards:
          - type: heading
            heading: Luces
          - type: tile
            entity: light.salon
            grid_options:
              columns: 6
          - type: tile
            entity: light.cocina
            grid_options:
              columns: 6
  - name: Energía
    icon: mdi:flash
    sections:
      - column_span: 2
        cards:
          - type: history-graph
            entities:
              - sensor.potencia
```

| Opción | Por defecto | |
|---|---|---|
| `pages` | obligatorio | Ver más abajo |
| `reset_after` | `60` | Segundos sin tocar antes de volver a la primera página. `0`: nunca |
| `max_columns` | `3` | Máximo de columnas de secciones una junto a otra. Hay menos si fueran a medir menos de 360 px |
| `rearrange` | `false` | Pulsación larga para mover, cambiar de tamaño y ocultar. Activada en las tarjetas creadas desde el selector |
| `add_cards` | `false` | Añadir también tarjetas desde la pantalla. `true`, o una lista de dominios como `[light, cover, sensor]` |
| `code` | ninguno | De 4 a 8 cifras, entre comillas, que se piden antes de organizar |
| `alerts` | ninguna | Páginas que se muestran cuando ocurre algo |
| `night` | ninguno | Reloj oscuro por la noche |
| `layout_key` | `default` | Nombre del diseño, para cada usuario. Dos tarjetas necesitan dos nombres, o se sobrescriben |
| `rearrange_timeout` | `120` | Segundos sin tocar antes de que se cierre el modo de organización, conservando el diseño |

Cada página acepta `name`, `icon`, `sections` y, si hace falta, `id` y `max_columns` (su propio máximo, en lugar del de la
tarjeta). Cada sección acepta `cards`, `column_span` y, si hace falta, `id`. Las tarjetas conservan sus `grid_options` y
`visibility` habituales.

### Añadir tarjetas desde la pantalla

Con `add_cards`, el modo de organización tiene un botón *Añadir*. Muestra las entidades del usuario conectado, por nombre o
por habitación, sin las ocultas ni las de configuración o diagnóstico. La tarjeta nueva se coloca junto a la que has
tocado, o en la sección más vacía de la página. Un texto escrito también se puede añadir como título. Una tarjeta añadida
tiene *Quitar* en lugar de *Ocultar*.

**Está desactivado a propósito:** cualquiera ante la pantalla podrá añadir, y usar, cualquier dispositivo al que tenga
acceso este usuario, incluidas cerraduras y alarmas. Da una lista de dominios para mantener el control. Solo hay unas
pocas formas sencillas; las demás tarjetas se añaden en el panel de control. *Diseño original* también quita las tarjetas
añadidas.

![Lista de entidades que se pueden añadir](docs/add.png)

### Cambio de página por alerta

```yaml
alerts:
  - entity: binary_sensor.timbre   # se activa cuando pasa a "on"
    page: Entrada                  # nombre o id de la página
  - entity: alarm_control_panel.casa
    state: [pending, triggered]
    page: Seguridad
    duration: 0
```

La tarjeta pasa a esa página, dice por qué y vuelve después de `duration` segundos (30 por defecto; `0`: cuando termina el
estado). Si alguien toca la pantalla mientras tanto, la página se queda. No se interrumpe a quien está escribiendo u
organizando. Con las entidades `event` y `button` cuenta cada cambio. Solo funciona mientras esta tarjeta está en pantalla.

### Reloj nocturno

```yaml
night:
  from: "22:30"
  to: "07:00"
  after: 60          # segundos sin tocar
```

Un reloj oscuro sobre fondo negro cubre toda la pantalla y se mueve un poco cada minuto. Un toque lo cierra y no hace nada
más; una alerta también lo cierra. En lugar de las horas, `entity: input_boolean.noche` lo muestra mientras esa entidad está
activa. No cambia el brillo de la tableta.

![Reloj nocturno](docs/night.png)

### Código antes de organizar

`code: "1234"` pide un código tras la pulsación larga. Sirve para evitar accidentes: se puede leer en el panel de control y
no protege los dispositivos de las páginas.

### Como página de inicio de una tableta

Dale a la tableta su propio usuario de Home Assistant, sin permisos de administrador, y elige el panel con esta tarjeta como
panel predeterminado de ese usuario. Para ocultar la cabecera y la barra lateral, mira
[Kiosk Mode](https://github.com/NemesisRE/kiosk-mode).

## Conviene saber

- **El diseño manda sobre el panel de control.** Cuando un usuario ha movido tarjetas, cambiar su orden en el panel no tiene
  efecto para él hasta *Diseño original*. Añadir o quitar tarjetas funciona como siempre.
- **Mover páginas en YAML.** Los diseños guardados se refieren a la posición de páginas y secciones. Dales un `id` antes de
  reordenarlas. El editor visual lo hace por ti.
- **Cambiar la entidad o el título de una tarjeta** la convierte en una nueva: vuelve a su lugar y tamaño del panel, y
  reaparece si estaba oculta.
- **Las acciones al mantener pulsado** siguen funcionando si sueltas antes de un segundo. Los deslizadores, los campos de
  texto y los mapas se quedan con la pulsación larga: pulsa en otra parte de la tarjeta.
- **Cualquiera que toque la pantalla puede mover las tarjetas.** Pon `rearrange: false` en un lugar público. Mover tarjetas
  no da acceso a nada: no es una función de seguridad, en ningún sentido.
- `visibility`, `background` y `theme` de una *sección* no están disponibles. Usa `visibility` en las tarjetas.
- Todas las páginas se cargan a la vez. En una tableta poco potente, evita muchas cámaras en directo.
- Para organizar hace falta un dedo o un ratón; todavía no se puede con el teclado.
- **Los tamaños** van por cuartos de sección y por filas enteras, dentro de los límites que indica cada tarjeta. La mayoría
  de las tarjetas integradas se adaptan a menos altura (gráficos, termostato, multimedia). Si una no puede, se recorta. Los
  tamaños son comunes a todas las pantallas con el mismo diseño, también el teléfono.
- **Ocultar no es bloquear.** Una tarjeta oculta se sigue cargando, y cualquiera puede recuperarla.

El desarrollo y la [hoja de ruta](ROADMAP.md) se describen en inglés. Licencia: [MIT](LICENSE).
