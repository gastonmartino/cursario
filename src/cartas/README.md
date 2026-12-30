# Cartas

Las **cartas** son las plantillas con las que se arman las páginas de contenido
del Cursario: las de los subcursos, islotes e ínsulas que tienen
`pageMarkdownFile` y las páginas sueltas (como "Acerca de"). La página de una
ínsula se abre desde el Derrotero y el Aparejo (no desde su tarjeta en el
Mapa), en `/{pageUrl}/` o `/{curso}/`, y su VOLVER lleva al lienzo principal. Cada carta decide por completo cómo se
muestra el contenido de su archivo Markdown: su estructura, sus estilos, sus
tipografías y sus scripts. Varias páginas pueden compartir una misma carta.

## Cómo elige una página su carta

En el encabezado de datos del archivo Markdown, entre dos líneas `---` al
comienzo:

```markdown
---
carta: cartulario
---
# Título

Texto…
```

Sin encabezado, o sin el dato `carta`, se usa el **cartulario**, la carta
estándar. Si el nombre no corresponde a ninguna carta, el build falla con un
mensaje que lista las disponibles.

El encabezado puede tener otros datos (una línea `clave: valor` por dato), que
la carta recibe y puede usar como opciones propias: un color de fondo, una
cantidad de columnas, una variante…

### Una carta en proceso

Mientras una carta se está haciendo, se puede publicar el sitio sin ella:

```markdown
---
carta: sos
carta-en-proceso: si
---
```

La página se publica solo en su versión del cartulario (la del modo lectura),
sin el botón para cambiar de versión ni la ruta `{URL}cartulario/`. El resto
del encabezado queda tal cual. Para publicar la carta, se borra la línea
`carta-en-proceso`. Ver `versionPublicada` en `index.ts`.

## Estructura

```
src/cartas/
├── index.ts            ← registro de cartas y tipos (PropsCarta)
├── README.md
└── cartulario/         ← una carpeta por carta; su nombre es el de la carta
    ├── Carta.astro     ← componente principal (obligatorio)
    └── clases.ts       ← archivos propios de la carta (opcionales)
```

Para crear una carta nueva alcanza con crear su carpeta con un `Carta.astro`:
`src/cartas/index.ts` las encuentra solas. Dentro de la carpeta puede haber
todo lo que la carta necesite: subcomponentes, hojas de estilo, scripts,
datos.

## Qué recibe una carta (`PropsCarta`)

- **`pagina`**: `titulo`, `subtitulo`, `codigo`, `etiqueta` y `color`. En los
  subcursos e islotes salen de `src/data/islas.ts` o `islotes.ts`; en las
  páginas sueltas, del encabezado de datos.
- **`documento`**: el Markdown interpretado por MIMO (`src/utils/markdown.ts`):
  - `datos`: el encabezado de datos, incluidas las opciones de la carta.
  - `bloques`: la lista de bloques en orden (`titulo`, `parrafo`, `lista`,
    `cita`, `imagen`, `video`, `separador`).
  - `secciones`: los bloques agrupados en secciones, una por cada título `##`.
- **`volver`**: la ruta a la que lleva VOLVER.
- **`vistas`**: solo en las páginas con modo lectura (ver más abajo). La carta
  se lo pasa a `LayoutCarta` (`<LayoutCarta vistas={vistas} …>`).

Con los bloques y las secciones una carta puede recomponer el contenido: usar
la primera imagen como portada, reunir todas las imágenes en una galería,
mostrar cada sección como una columna o una lámina, sacar las citas al margen…
Para convertir bloques en HTML, MIMO ofrece:

- `renderizarBloques(bloques, clases?)` y `renderizarBloque(bloque, clases?)`.
- `renderizarEnLinea(texto, clases?)`, para el texto de un bloque (negritas,
  itálicas, enlaces, código).

El parámetro `clases` (`ClasesMimo`) indica la clase CSS de cada elemento. Sin
él, el HTML sale limpio, sin clases, para estilizarlo con el CSS de la carta.

## Lo común a todas las cartas

Toda carta usa `src/layouts/LayoutCarta.astro`, que aporta solo lo
indispensable y no impone fondo, tipografías ni colores:

- los metadatos de la página (`title`, `description`);
- la **transición** entre páginas;
- el **Aparejo**: un panel con atajos a otras páginas, que se abre desde el
  borde izquierdo de la pantalla (`src/components/Aparejo.astro`);
- el **Derrotero** (el panel "Gastón Martino // Currículum") y su manija, con
  el aspecto del sitio, fuera de la carta.

La carta ubica y estiliza los tres elementos de navegación obligatorios:

- `Volver` (`src/components/navegacion/Volver.astro`): el enlace para volver,
  arriba a la izquierda.
- `BotonAparejo` (`src/components/navegacion/BotonAparejo.astro`): el botón que
  abre el Aparejo, justo a la derecha de VOLVER (del mismo lado desde el que
  se abre el panel). Su ícono es un índice.
- `BotonMenuDerrotero` (`src/components/navegacion/BotonMenuDerrotero.astro`):
  el botón que abre el Derrotero, arriba a la derecha de la página (si es fijo
  en la ventana, corrido con `--derecha-pagina`). Con vista compartida solo se
  ve con el Derrotero cerrado. Sin vista compartida, abre el Derrotero a
  pantalla completa sobre la página; con vista compartida, a la mitad, como
  la manija. Si el menú del Derrotero no entra, lo abre como "Menú del
  Derrotero desplegado" (menos de 637 px y de 1024 a 1279 px); si entra, el
  Derrotero muestra una cruz, a la derecha del botón del Mapa (desde 1280 px,
  esa cruz está siempre en las páginas, también si el Derrotero se abrió con
  la manija). En todos los casos, la cruz vuelve a la página. La manija sigue
  igual. En el mismo lugar, de 1024 a 1279 px y con el Derrotero a la mitad,
  el componente muestra en su lugar un botón para maximizar la página, que
  cierra el Derrotero (con la misma `class`).

Los tres aceptan `class` (y `Volver`, también `style`), y su contenido se puede
reemplazar: otro texto para VOLVER, otros íconos para los botones.

### El lugar de la página

Con **vista compartida** (desde 1024 px de ancho), la página comparte la
pantalla con el Derrotero, separados por la costura: ocupa el lugar del Mapa,
a la izquierda, y la manija permite ensanchar o cerrar el Derrotero. Sin vista
compartida, la página ocupa toda la pantalla y no hay Derrotero ni manija.

`LayoutCarta` dibuja la carta dentro de `.vista-pagina`, cuyo ancho es el de
ese lugar. Por eso una carta:

- **no mide con la ventana**: en lugar de `vw` usa porcentajes del ancho de su
  contenedor, y en lugar de media queries por ancho de ventana elige su
  composición según el ancho de `.vista-pagina` (la carta "cursario" lo hace
  con un script en el `<head>`, que anota `data-composicion` en `<html>`). Para
  el corte de 768 px hay una variante de Tailwind, `pagina-ancha:`, que
  reemplaza a `md:` y mide el lugar de la página (ver `tailwind.config.mjs`);
- **corre lo que fija a la derecha de la ventana** con la variable
  `--derecha-pagina` (lo que le quita el Derrotero), por ejemplo
  `right: calc(var(--derecha-pagina, 0px) + 20px)`.

## Estilos de cada carta

Los estilos de una carta se escriben dentro de su carpeta. Como el registro
de cartas importa todas las cartas, **el CSS de todas llega a todas las páginas
de cartas**: lo que evita que una carta afecte a las demás es cómo se escriben
sus reglas.

- **Un `<style>` en `Carta.astro`** (o en sus subcomponentes): Astro lo limita
  automáticamente a ese componente, así que no afecta a otras cartas.
- **Estilos globales de la página** (el `body`, el HTML que genera MIMO, la
  barra de desplazamiento, `#page-transition`): un `<style is:global>` en
  `Carta.astro`, con **cada regla bajo una clase propia de la carta** en
  `<html>` o `<body>` (las que la carta pasa a `LayoutCarta` como `claseHtml` y
  `claseCuerpo`). Por ejemplo, `html.html-cursario ::selection { … }`, nunca
  `::selection { … }` solo. Lo mismo vale para una hoja de estilos propia
  importada desde `Carta.astro`.
- **Tipografías**: la carta las carga en el `<head>` con
  `<Fragment slot="head">…</Fragment>` dentro de `LayoutCarta`.
- **Scripts**: un `<script>` en la carta se incluye solo en sus páginas.
- **Transición**: para cambiar su aspecto, la carta redefine `#page-transition`
  en sus estilos globales, bajo su clase (`html.html-cursario #page-transition`).

**Tamaños de letra**: los textos de lectura (párrafos, descripciones) van en
cuerpos de más de 12 px, también en escritorio, y nunca por debajo de 12 px en
el celular. Los rótulos breves en mayúsculas y en una tipografía condensada
(pies, filas de un cartucho) pueden ir más chicos.

Del sitio, a toda página llegan dos cosas, que la carta puede usar o pisar:

- **Tailwind**: sus clases solo se aplican donde se usan, y su restablecimiento
  de estilos base (márgenes en cero, títulos sin tamaño propio, listas sin
  viñetas…) se aplica a todas las páginas. Una carta que quiera otros estilos
  base los declara en su CSS.
- **El Aparejo y el Derrotero**, que conservan el aspecto del sitio.

## Modo lectura

Toda página que usa una carta distinta del cartulario tiene una segunda
versión, armada con el cartulario, en `{URL de la página}cartulario/` (por
ejemplo `/acerca-de-cursario/cartulario/`). Las genera
`src/cartas/rutas.ts`.

- `LayoutCarta` agrega en las dos versiones un control flotante, abajo a la
  derecha, para pasar de una a otra (`src/components/navegacion/CambioVista.astro`).
  Su aspecto es siempre el del sitio, sea cual sea la carta.
- La elección se recuerda por página en el navegador: quien eligió el modo
  lectura en una página entra directamente a esa versión la próxima vez, hasta
  que elija "Ver la carta original".

En el Markdown se indica qué imágenes aparecen en modo lectura (la carta
original las usa siempre todas):

- Sin marcas, se muestran todas.
- Si alguna imagen tiene la marca `{lectura}` al final de su línea, se
  muestran solo las marcadas:

  ```markdown
  ![Velero](/paginas/acerca-de-cursario/medios/barco-grabado.png) *LÁMINA I* {lectura}
  ```

- Con `lectura-imagenes: ninguna` en el encabezado de datos, no se muestra
  ninguna.

## Páginas sueltas

Cada archivo `.md` de `public/paginas/` se publica en `/{nombre-del-archivo}/`
(lo hace `src/pages/[pagina].astro`). Sus datos van en el encabezado:

```markdown
---
carta: cursario
titulo: Cursario
codigo: ACERCA DE
etiqueta: MANIFIESTO V1.0
color: #0038A8
descripcion: Acerca del proyecto CURSARIO.
---
```

VOLVER lleva a la portada.

Un archivo con `publicar: no` en el encabezado no se publica como página. Así
están `bio.md` y `contacto.md`, que usa el Derrotero para sus secciones Bio
(el texto, y el retrato en `retrato:`) y Contacto (un dato por título `##`,
con su valor debajo; un separador `---` pasa a la columna siguiente).

## El cartulario

La carta estándar: el aspecto del Cursario (papel, paleta, Geist), una barra
superior con VOLVER y el botón del Aparejo a la izquierda, la etiqueta del
curso al centro y el botón de menú del Derrotero a la derecha, y el
contenido en una hoja blanca centrada. Si el lugar de la página mide menos de
768 px (la ventana o, con vista compartida, lo que deja el Derrotero), el
contenido va directo sobre un fondo blanco, sin el marco de la hoja, y la barra
no muestra la etiqueta del curso, para quedar en una sola fila. Las clases con que muestra cada elemento
del Markdown están en `cartulario/clases.ts`.

## Cursario

Una carta experimental con forma de carta náutica. La gráfica vectorial
(marco graduado, sondeos, curvas de profundidad, rosas de los vientos,
recuadros negros) se genera en cada build (`cursario/grafica.ts`).

Tiene una composición por rango de ancho de ventana, en
`cursario/composicion.ts`:

- **xl** (desde 1280 px): la hoja con marco sobre un fondo más oscuro;
- **lg** (de 930 a 1279 px): el papel como fondo, sin marco, con textos y
  láminas en una columna central de 920 px y VOLVER y el Aparejo fijos en la
  ventana. Muestra solo algunas láminas (las que tienen lugar).
- **md** (de 620 a 929 px): como lg, con una columna de
  600 px y el texto siempre de un solo lado en cada franja (del otro lado,
  gráficos).
- **sm** (de 420 a 619 px): una sola columna de 400 px,
  quebrada por las láminas y los recuadros, con los textos alternando entre
  izquierda y derecha; la navegación en las esquinas de la ventana.
- **xs** (hasta 419 px): una columna de 300 px que entra completa desde los
  320 px, con varias láminas y recuadros al corte a un lado o al otro.

Las láminas al corte pueden quedar recortadas por la ventana, pero los textos
no: si una va al corte por la izquierda, `sangriaPie` corre su pie hacia
adentro.

Los nombres siguen la escala de Bootstrap y Tailwind (xl, lg, md, sm, xs),
pero los cortes son los de la carta.

El contenido se escribe una sola vez en el HTML, con su lugar en cada
composición, y el CSS de `Carta.astro` elige cuál usar; la gráfica sí se
genera una vez por composición. El contenido del Markdown se reparte así:

- el título `#`, en la cabecera;
- las imágenes, en los lugares de `imagenes` de cada composición, en orden (el texto en
  itálica que sigue a cada una es su pie);
- los párrafos anteriores al primer `##`, como notas en los recuadros;
- cada `##`, escrito en curva alrededor de una rosa, o como título recto en
  bermellón en las composiciones que le dan lugar (`encabezados`);
- los ítems de las listas, como topónimos (la parte en negrita es el nombre);
- los párrafos después de un `---`, en el cartucho.

## Generativa

La carta de la página de la DERIVA:02 (`/grafica-generativa/`), con la forma
del sitio anterior de la sección (vTR1n): tipografía Atkinson Hyperlegible y
sus cuerpos de letra, sobre 16 px (título 19,2 px; partes 16 px; capítulos
15 px; texto 14 px; obras, pies y enlaces 13 px). Sus estilos están en
`generativa/generativa.css`, todos bajo `html.html-generativa`.

No tiene opciones: el contenido sale de la estructura del Markdown. Cada
capítulo (`###`) es una fila de tres columnas:

- **resumen**: el título (`#` o `##`) y los párrafos de la parte, solo en su
  primer capítulo (un párrafo todo en cursiva es la línea técnica);
- **capítulo**: su título y sus párrafos; un párrafo que es solo un enlace
  ("View work") va al pie;
- **galería**: sus imágenes (con su pie) y sus videos de YouTube
  (`[youtube:ID]`, o `[youtube:ID vertical]` para un Short, angosto y
  centrado; con `*pie*` después, un epígrafe, como en las imágenes), en el orden del Markdown, y su lista de obras
  (`- **Nombre** — texto`). Un video vertical y las imágenes que lo siguen
  (hasta tres; las demás van debajo) forman un par, como las obras de dos
  paneles (capítulos 14 y 16): el video a la izquierda, con el alto de las imágenes, y ellas apiladas a la derecha; si la
  galería mide menos de 480 px, el video va arriba, con el ancho de las
  imágenes, y ellas debajo. El reproductor queda siempre en 9:16, sin franjas
  negras: si su lugar tiene otra proporción, se recorta apenas lo que sobra.

Las columnas dependen del ancho del lugar de la página (una *container query*
sobre `.gen-pagina`), no del de la ventana: desde 1150 px, las tres; desde
700 px, dos (el resumen arriba, y capítulo y galería lado a lado); por debajo,
una.

## Hamatus

Una carta experimental para la página de Homo Hamatus (`/homo-hamatus/`), solo
para escritorio por ahora: un expediente de excavación abierto en el escritorio
de un sistema operativo de fines de los noventa, con mapas de Latinoamérica
como sitios de hallazgo. Sus estilos están en `hamatus/hamatus.css`, todos bajo
`html.html-hamatus`.

Tiene dos composiciones, según el ancho del lugar de la página (no el de la
ventana: con el Derrotero abierto, la página es más angosta):

- **ancha** (desde 1360 px): sobre una lámina de 1280 px, con el texto de cada
  capítulo a dos columnas y sus ventanas al costado;
- **media** (de 960 a 1359 px, como una tableta): sobre una lámina de 880 px,
  con el texto en una sola columna y las ventanas flotando a un lado,
  intercaladas entre los párrafos (y el video a todo el ancho);
- **angosta** (por debajo de 960 px, del celular a una tableta vertical
  chica): fluida, sin escalar, hasta 720 px de ancho. Todo en una sola columna
  y en el orden de lectura: las ventanas van entre los párrafos, a todo el
  ancho; las barras del sistema muestran solo lo esencial (la barra de tareas,
  solo los números de los capítulos).

En la ancha y la media, la lámina se escala (`zoom`) al lugar de la página. Un script en línea elige
la composición antes de dibujar (`data-hm-composicion` en `<html>`), y la
cambia si cambia el ancho. Arriba, una barra de menú con la navegación
(VOLVER, el Aparejo, VER EL MAPA y el Derrotero); abajo, una barra de tareas
con un botón por capítulo y un reloj; a la izquierda, una regla
estratigráfica que marca la profundidad al bajar. Las ventanas se arrastran
por su barra de título. Los mapas del fondo sangran por el borde de la
pantalla y se desvanecen hacia adentro (con máscaras de degradé).

No tiene opciones: el contenido sale de la estructura del Markdown.

- `#` es el título de la portada, y un `##` inmediatamente después, su bajada.
- Hasta el siguiente `##`, el prólogo: la primera imagen va en la ventana de la
  portada; una cita que es solo un enlace, como un ícono del escritorio; un
  `###` con sus párrafos, como una ficha de propiedades; una cita
  `**Rótulo**: a, b, c`, como una lista de casillas.
- Cada `##` es un capítulo (un estrato): título enorme, texto a dos columnas y,
  al costado, sus imágenes y su video en ventanas. Los capítulos alternan de
  lado.
- Una **foto** es una imagen `.webp` con una versión tramada al lado, con el
  mismo nombre y `-trama.png`: se muestra la trama y, al pasar el cursor, el
  color. Las fotos seguidas van juntas en una carpeta; una foto sola o una
  lámina (cualquier otra imagen), en su propia ventana; una lámina vertical,
  en una ventana alta y angosta.
- Al hacer clic en una foto se abre el **visor**: la foto original, sin
  intervenir (`-original.webp` al lado, si existe), ajustada a la ventana o a
  tamaño real, con anterior y siguiente (también con las flechas), una tira de
  miniaturas de todas las fotos de la página y Escape para cerrar.
- Las láminas que contienen ventanas (la 005) no van en otra ventana: se
  integran al fondo de su capítulo, con fusión y los bordes desvanecidos
  (`LAMINAS_DE_FONDO` en `Carta.astro`, con sus recortes en
  `hamatus/fondos/`). En el modo lectura se ven como siempre.
- Las frases cortas entre comillas (“…”) de cada capítulo flotan entre sus
  ventanas, en minúsculas.
- Un capítulo cuyos párrafos son todos `**Autor** (año). Título…` se muestra
  como una carpeta en vista de detalles.

Los recursos se preparan con los scripts de `hamatus/herramientas/`:
`fotos.py` (recorte, versión color y versión tramada de las fotos de
`media/homo-hamatus/`) y `mapas.mjs` (los mapas de `hamatus/mapas/`, que la
carta importa). En los mapas, cada sitio de hallazgo es una cuadrícula de
excavación con uno de los ganchos del Homo hamatus: broche de ropa, alfiler de
gancho, gancho de percha, anzuelo, gancho de carpeta y aguja de crochet,
dibujados como grabados en `iconos.mjs`.
