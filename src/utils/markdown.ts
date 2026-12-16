import fs from 'node:fs';
import path from 'node:path';
import { withBase } from './paths';

/**
 *
 * MIMO - Markdown In. Markup Out
 * Intérprete simplificado de código markdown para generar el código markup del sitio.
 * Como todo "mimo" imita y reproduce el lenguaje altamente simplificado del markdown
 * (creado en 2004 por John Gruber and Aaron Swartz) con su absurda simetría.
 *
 * Trabaja en tres pasos, para que quien lo usa decida cómo se ve el resultado:
 *   1. leerDocumento: separa el encabezado de datos (entre líneas "---" al
 *      comienzo del archivo) del cuerpo.
 *   2. interpretarBloques / agruparSecciones: convierte el cuerpo en bloques
 *      (títulos, párrafos, listas, citas, imágenes, shaders, videos, separadores) y los
 *      agrupa en secciones, una por cada título "##".
 *   3. renderizarBloques: arma el HTML de los bloques con las clases que se le
 *      indiquen. Sin clases, el HTML sale limpio, para estilizarlo con CSS.
 *
 */

export type MarcaSeparador = '---' | '___' | '***' | '===' | '+++';

export type BloqueMimo =
  | { tipo: 'titulo'; nivel: 1 | 2 | 3; texto: string }
  | { tipo: 'parrafo'; texto: string }
  | { tipo: 'lista'; items: string[] }
  | { tipo: 'cita'; partes: Array<{ tipo: 'texto'; texto: string } | { tipo: 'separador'; marca: MarcaSeparador }> }
  | { tipo: 'imagen'; src: string; alt: string; pie?: string; lectura?: boolean }
  // Un fragment shader: la sintaxis de una imagen con un archivo .frag. Entre
  // comillas, separados por espacios: la proporción del lienzo ("1:1"; sin
  // ella, 16:9) y el nombre de la instancia, cuyas conexiones van en el
  // encabezado ("shader-nombre: …"; ver src/generativo/configuracion.ts).
  | { tipo: 'shader'; src: string; alt: string; pie?: string; proporcion?: string; instancia?: string; lectura?: boolean }
  | { tipo: 'video'; youtube: string; vertical?: boolean; pie?: string }
  | { tipo: 'separador'; marca: MarcaSeparador };

// Los textos de los bloques conservan su Markdown en línea (negritas,
// itálicas, enlaces, código); renderizarEnLinea los convierte en HTML.
// Una imagen con la marca {lectura} al final de su línea es una de las que se
// muestran en el modo lectura (ver src/cartas/index.ts).

export interface SeccionMimo {
  // El título "##" que abre la sección (la primera sección puede no tenerlo).
  titulo: Extract<BloqueMimo, { tipo: 'titulo' }> | null;
  bloques: BloqueMimo[];
}

export interface DocumentoMimo {
  datos: Record<string, string>;
  bloques: BloqueMimo[];
  secciones: SeccionMimo[];
}

// Clases CSS para cada elemento del HTML. Un elemento sin clase se genera sin
// el atributo class.
export interface ClasesMimo {
  h1?: string;
  h2?: string;
  h3?: string;
  parrafo?: string;
  lista?: string;
  cita?: string;
  negrita?: string;
  italica?: string;
  enlace?: string;
  codigo?: string;
  figura?: string;
  imagen?: string;
  pie?: string;
  // El marco del lienzo de un shader (dentro de la figura).
  shader?: string;
  video?: string;
  // El contenedor de un video vertical, como un Short ([youtube:ID vertical]);
  // sin definir, se usa el de video.
  videoVertical?: string;
  marcoVideo?: string;
  separadores?: Partial<Record<MarcaSeparador, string>>;
  separadoresEnCita?: Partial<Record<MarcaSeparador, string>>;
}

const MARCAS: MarcaSeparador[] = ['---', '___', '***', '===', '+++'];
const esMarca = (linea: string): linea is MarcaSeparador => (MARCAS as string[]).includes(linea);
const atributoClase = (clase?: string) => (clase ? ` class="${clase}"` : '');

/* -------------------------------------------------------------
   1. ENCABEZADO DE DATOS
------------------------------------------------------------- */
export function leerDocumento(markdown: string): DocumentoMimo {
  const texto = markdown ?? '';
  const datos: Record<string, string> = {};
  let cuerpo = texto;

  // El encabezado va al comienzo del archivo, entre dos líneas "---", con una
  // línea "clave: valor" por dato.
  const encabezado = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (encabezado) {
    const lineas = encabezado[1].split(/\r?\n/).filter((linea) => linea.trim());
    const pares = lineas.map((linea) => linea.match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/));
    if (pares.every(Boolean)) {
      for (const par of pares) {
        const [, clave, valor] = par!;
        datos[clave] = valor.replace(/^(['"])(.*)\1$/, '$2');
      }
      cuerpo = texto.slice(encabezado[0].length);
    }
  }

  const bloques = interpretarBloques(cuerpo);
  return { datos, bloques, secciones: agruparSecciones(bloques) };
}

/* -------------------------------------------------------------
   2. BLOQUES Y SECCIONES
------------------------------------------------------------- */
export function interpretarBloques(markdown: string): BloqueMimo[] {
  if (!markdown) return [];

  const bloques: BloqueMimo[] = [];
  let cita: Extract<BloqueMimo, { tipo: 'cita' }> | null = null;
  let lista: string[] = [];

  const cerrarLista = () => {
    if (lista.length > 0) {
      bloques.push({ tipo: 'lista', items: lista });
      lista = [];
    }
  };

  const cerrarCita = () => {
    if (cita) {
      bloques.push(cita);
      cita = null;
    }
  };

  for (const lineaOriginal of markdown.split(/\r?\n/)) {
    const linea = lineaOriginal.trim();

    if (linea.startsWith('>')) {
      cerrarLista();
      cita ??= { tipo: 'cita', partes: [] };
      const citada = linea.replace(/^>\s*/, '').trim();
      cita.partes.push(esMarca(citada) ? { tipo: 'separador', marca: citada } : { tipo: 'texto', texto: citada });
      continue;
    }
    cerrarCita();

    if (!linea) continue;

    // Una línea que empieza con "- " o "* " es un ítem de lista sin orden.
    // Las líneas en blanco no cortan la lista; cualquier otro bloque sí.
    const item = linea.match(/^[-*]\s+(.+)$/);
    if (item && !esMarca(linea)) {
      lista.push(item[1]);
      continue;
    }
    cerrarLista();

    const youtube = linea.match(/^\[youtube:([A-Za-z0-9_-]{11})(\s+vertical)?\](?:\s+\*([^*]+)\*)?$/i);
    const imagen = linea.match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)(?:\s+\*([^*]+)\*)?(\s+\{lectura\})?$/);

    if (esMarca(linea)) {
      bloques.push({ tipo: 'separador', marca: linea });
    } else if (youtube) {
      bloques.push({ tipo: 'video', youtube: youtube[1], ...(youtube[2] && { vertical: true }), ...(youtube[3] && { pie: youtube[3].trim() }) });
    } else if (imagen && /\.frag$/i.test(imagen[2])) {
      const opciones = (imagen[3] ?? '').split(/\s+/).filter(Boolean);
      const proporcion = opciones.find((opcion) => /^\d/.test(opcion));
      const instancia = opciones.find((opcion) => !/^\d/.test(opcion));
      bloques.push({ tipo: 'shader', alt: imagen[1], src: imagen[2], pie: imagen[4]?.trim(), ...(proporcion && { proporcion }), ...(instancia && { instancia }), ...(imagen[5] && { lectura: true }) });
    } else if (imagen) {
      bloques.push({ tipo: 'imagen', alt: imagen[1], src: imagen[2], pie: imagen[4]?.trim(), ...(imagen[5] && { lectura: true }) });
    } else if (linea.startsWith('# ')) {
      bloques.push({ tipo: 'titulo', nivel: 1, texto: linea.slice(2) });
    } else if (linea.startsWith('## ')) {
      bloques.push({ tipo: 'titulo', nivel: 2, texto: linea.slice(3) });
    } else if (linea.startsWith('### ')) {
      bloques.push({ tipo: 'titulo', nivel: 3, texto: linea.slice(4) });
    } else {
      bloques.push({ tipo: 'parrafo', texto: linea });
    }
  }

  cerrarCita();
  cerrarLista();
  return bloques;
}

export function agruparSecciones(bloques: BloqueMimo[]): SeccionMimo[] {
  const secciones: SeccionMimo[] = [];
  let actual: SeccionMimo = { titulo: null, bloques: [] };

  for (const bloque of bloques) {
    if (bloque.tipo === 'titulo' && bloque.nivel === 2) {
      if (actual.titulo || actual.bloques.length > 0) secciones.push(actual);
      actual = { titulo: bloque, bloques: [] };
    } else {
      actual.bloques.push(bloque);
    }
  }
  if (actual.titulo || actual.bloques.length > 0) secciones.push(actual);

  return secciones;
}

/* -------------------------------------------------------------
   3. HTML
------------------------------------------------------------- */
export function renderizarEnLinea(texto: string, clases: ClasesMimo = {}): string {
  const enlaces: string[] = [];
  const marcarEnlace = (etiqueta: string, href: string) => {
    const marca = `__CURSARIO_LINK_${enlaces.length}__`;
    // Un correo (mailto:) o una página del sitio (/ruta/) no se abren en otra
    // pestaña; los otros sitios y los archivos (como un PDF), sí.
    const mismaPestana = href.startsWith('mailto:') || (href.startsWith('/') && href.endsWith('/'));
    const destino = mismaPestana ? '' : ' target="_blank" rel="noopener noreferrer"';
    enlaces.push(`<a href="${withBase(href)}"${atributoClase(clases.enlace)}${destino}>${etiqueta}</a>`);
    return marca;
  };

  const conEnlaces = texto.replace(
    /\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+|\/[^)\s]+)\)/g,
    (_coincidencia, etiqueta: string, href: string) => marcarEnlace(etiqueta, href)
  );
  const conEnlacesSueltos = conEnlaces.replace(
    /(^|\s)(https?:\/\/[^\s<]+)/g,
    (_coincidencia, prefijo: string, direccion: string) => {
      const puntuacion = direccion.match(/[.,;:!?]+$/)?.[0] ?? '';
      const href = puntuacion ? direccion.slice(0, -puntuacion.length) : direccion;
      return `${prefijo}${marcarEnlace(href, href)}${puntuacion}`;
    }
  );

  const negrita = atributoClase(clases.negrita);
  const italica = atributoClase(clases.italica);
  return conEnlacesSueltos
    .replace(/\*\*\*(.+?)\*\*\*/g, `<strong${negrita}><em${italica}>$1</em></strong>`)
    .replace(/\*\*(.*?)\*\*/g, `<strong${negrita}>$1</strong>`)
    .replace(/\*(.*?)\*/g, `<em${italica}>$1</em>`)
    .replace(/`([^`]+)`/g, `<code${atributoClase(clases.codigo)}>$1</code>`)
    .replace(/__CURSARIO_LINK_(\d+)__/g, (_coincidencia, indice: string) => enlaces[Number(indice)]);
}

const renderizarSeparador = (marca: MarcaSeparador, clase?: string) =>
  marca === '+++'
    ? `<div${atributoClase(clase)} aria-hidden="true"></div>`
    : `<div${atributoClase(clase)} role="separator" aria-hidden="true"></div>`;

export function renderizarBloque(bloque: BloqueMimo, clases: ClasesMimo = {}): string {
  const enLinea = (texto: string) => renderizarEnLinea(texto, clases);

  switch (bloque.tipo) {
    case 'titulo': {
      const etiqueta = `h${bloque.nivel}` as const;
      return `<${etiqueta}${atributoClase(clases[etiqueta])}>${enLinea(bloque.texto)}</${etiqueta}>`;
    }
    case 'parrafo':
      return `<p${atributoClase(clases.parrafo)}>${enLinea(bloque.texto)}</p>`;
    case 'lista':
      return `<ul${atributoClase(clases.lista)}>${bloque.items.map((item) => `<li>${enLinea(item)}</li>`).join('')}</ul>`;
    case 'cita': {
      const contenido = bloque.partes
        .map((parte) => parte.tipo === 'separador'
          ? renderizarSeparador(parte.marca, clases.separadoresEnCita?.[parte.marca])
          : enLinea(parte.texto))
        .join(' ');
      return `<blockquote${atributoClase(clases.cita)}>${contenido}</blockquote>`;
    }
    case 'separador':
      return renderizarSeparador(bloque.marca, clases.separadores?.[bloque.marca]);
    case 'video':
      return `
        <div${atributoClase(bloque.vertical ? clases.videoVertical ?? clases.video : clases.video)}>
          <iframe
           ${atributoClase(clases.marcoVideo)}
            src="https://www.youtube-nocookie.com/embed/${bloque.youtube}"
            title="Video embebido de YouTube"
            loading="lazy"
            referrerpolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowfullscreen>
          </iframe>
        </div>
        ${bloque.pie ? `<p${atributoClase(clases.pie)}>${bloque.pie}</p>` : ''}
      `;
    case 'shader':
      return renderizarShader(bloque, clases);
    case 'imagen':
      return `
        <figure${atributoClase(clases.figura)}>
          <img
            src="${withBase(bloque.src)}"
            alt="${bloque.alt}"
            loading="lazy"
            decoding="async"
           ${atributoClase(clases.imagen)}>
          ${bloque.pie ? `<figcaption${atributoClase(clases.pie)}>${bloque.pie}</figcaption>` : ''}
        </figure>
      `;
  }
}

/* -------------------------------------------------------------
   SHADERS
   El código del .frag se lee al generar el sitio y va dentro de la página;
   lo dibuja src/components/Shaders.astro (con Three.js). Al lado del .frag,
   con el mismo nombre, va su portada (.webp): se ve mientras carga, sin WebGL
   o si el shader no compila. En el propio .frag, con comentarios de una
   línea, se declaran:
     // @textura u_textura0 arroyo.jpg        una textura (la ruta, relativa
                                              al .frag, o desde la raíz con "/");
     // @textura u_datos seguidores.png datos  una textura de datos: se lee
                                              píxel a píxel, sin suavizar y
                                              repetida fuera de sus bordes;
     // @uniform u_intensidad 0.35            el valor fijo de un uniform float,
     // @uniform u_tamano 12 12               int, vec2, vec3 o vec4 declarado
                                              en el código (un número por
                                              componente);
     // @mouse normalizado                    u_mouse entre 0 y 1 (en lugar de
                                              en píxeles);
     // @lista u_datos aspecto                cómo lee el shader una lista que
                                              recibe como textura de datos (ver
                                              Shaders.astro): "lineal", el
                                              elemento i en x = i / n; "aspecto",
                                              en x = i / n * ancho / alto.
------------------------------------------------------------- */

const CARPETA_PUBLICA = path.join(process.cwd(), 'public');
const archivoPublico = (ruta: string) => path.join(CARPETA_PUBLICA, decodeURI(ruta));
const escaparAtributo = (texto: string) => texto.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

function renderizarShader(bloque: Extract<BloqueMimo, { tipo: 'shader' }>, clases: ClasesMimo) {
  if (!bloque.src.startsWith('/')) {
    throw new Error(`El shader "${bloque.src}" tiene que escribirse con su ruta desde la raíz del sitio (/carpeta/archivo.frag)`);
  }
  const archivo = archivoPublico(bloque.src);
  if (!fs.existsSync(archivo)) throw new Error(`No se encontró el shader ${bloque.src} (en public${bloque.src})`);
  const codigo = fs.readFileSync(archivo, 'utf-8');

  const carpeta = path.posix.dirname(bloque.src);
  const texturas = [...codigo.matchAll(/^\s*\/\/\s*@textura\s+([A-Za-z_]\w*)\s+(\S+)(\s+datos)?\s*$/gm)].map(([, uniform, ruta, datos]) => {
    const url = ruta.startsWith('/') ? ruta : path.posix.join(carpeta, ruta);
    if (!fs.existsSync(archivoPublico(url))) throw new Error(`No se encontró la textura ${url} del shader ${bloque.src}`);
    return { uniform, url: withBase(url), ...(datos && { datos: true }) };
  });
  const COMPONENTES: Record<string, number> = { float: 1, int: 1, vec2: 2, vec3: 3, vec4: 4 };
  const uniformes = [...codigo.matchAll(/^\s*\/\/\s*@uniform\s+([A-Za-z_]\w*)((?:\s+-?\d+(?:\.\d+)?)+)\s*$/gm)].map(([, uniform, texto]) => {
    const valores = texto.trim().split(/\s+/).map(Number);
    const tipo = codigo.match(new RegExp(`uniform\\s+(float|int|vec2|vec3|vec4)\\s+${uniform}\\b`))?.[1];
    if (!tipo) {
      throw new Error(`El shader ${bloque.src} fija @uniform ${uniform}, pero no lo declara como uniform float, int, vec2, vec3 o vec4`);
    }
    if (valores.length !== COMPONENTES[tipo]) {
      throw new Error(`El shader ${bloque.src} declara ${uniform} como ${tipo} (${COMPONENTES[tipo]} número(s)), pero @uniform le da ${valores.length}`);
    }
    return { uniform, valor: valores.length === 1 ? valores[0] : valores };
  });
  const mouseNormalizado = /^\s*\/\/\s*@mouse\s+normalizado\s*$/m.test(codigo);
  const listas = Object.fromEntries([...codigo.matchAll(/^\s*\/\/\s*@lista\s+([A-Za-z_]\w*)\s+(lineal|aspecto)\s*$/gm)].map(([, uniform, lectura]) => [uniform, lectura]));

  // La portada de una instancia (archivo.instancia.webp), si tiene; si no, la
  // del shader (archivo.webp).
  const portadaInstancia = bloque.instancia ? bloque.src.replace(/\.frag$/i, `.${bloque.instancia}.webp`) : null;
  const portada = portadaInstancia && fs.existsSync(archivoPublico(portadaInstancia))
    ? portadaInstancia
    : bloque.src.replace(/\.frag$/i, '.webp');
  const conPortada = fs.existsSync(archivoPublico(portada));
  if (!conPortada) console.warn(`[MIMO] El shader ${bloque.src} no tiene portada (${portada})`);

  const proporcion = bloque.proporcion?.match(/^(\d+(?:\.\d+)?)\s*[:/]\s*(\d+(?:\.\d+)?)$/);
  if (bloque.proporcion && !proporcion) {
    throw new Error(`La proporción "${bloque.proporcion}" del shader ${bloque.src} tiene que escribirse como "ancho:alto" (por ejemplo, "1:1")`);
  }
  const aspecto = proporcion ? `${proporcion[1]} / ${proporcion[2]}` : '16 / 9';
  // Un lienzo vertical (más alto que ancho), del ancho de un celular y
  // centrado, como los videos verticales: a todo el ancho no entraría en la pantalla.
  const vertical = proporcion ? Number(proporcion[2]) > Number(proporcion[1]) : false;
  const anchoVertical = vertical ? ' max-width: 360px; margin-left: auto; margin-right: auto;' : '';
  const capa = 'position: absolute; inset: 0; display: block; width: 100%; height: 100%;';

  return `
        <figure${atributoClase(clases.figura)} data-mimo-shader data-texturas="${escaparAtributo(JSON.stringify(texturas))}" data-uniformes="${escaparAtributo(JSON.stringify(uniformes))}" data-listas="${escaparAtributo(JSON.stringify(listas))}"${mouseNormalizado ? ' data-mouse="normalizado"' : ''}${bloque.instancia ? ` data-instancia="${bloque.instancia}"` : ''}>
          <div${atributoClase(clases.shader)} data-shader-marco style="position: relative; aspect-ratio: ${aspecto};${anchoVertical}">
            ${conPortada ? `<img src="${withBase(portada)}" alt="${escaparAtributo(bloque.alt)}" loading="lazy" decoding="async" data-shader-portada style="${capa} object-fit: cover; transition: opacity 300ms ease;">` : ''}
            <canvas role="img" aria-label="${escaparAtributo(bloque.alt)}" style="${capa} opacity: 0; transition: opacity 300ms ease;"></canvas>
          </div>
          <script type="x-shader/x-fragment">${codigo.replace(/<\/script/gi, '<\\/script')}</script>
          ${bloque.pie ? `<figcaption${atributoClase(clases.pie)}${vertical ? ' style="text-align: center;"' : ''}>${bloque.pie}</figcaption>` : ''}
        </figure>
      `;
}

export function renderizarBloques(bloques: BloqueMimo[], clases: ClasesMimo = {}): string {
  return bloques.map((bloque) => renderizarBloque(bloque, clases)).join('\n');
}

/* -------------------------------------------------------------
   TARJETAS
   El Markdown dentro de las ínsulas, islas e islotes del lienzo.
------------------------------------------------------------- */
const CLASES_SEPARADORES: ClasesMimo['separadores'] = {
  '---': 'my-6 h-px w-full bg-ink-border/80',
  '___': 'my-3 h-px w-full bg-ink-border/55',
  '***': 'my-8 h-0.5 w-full bg-ink-primary',
  '===': 'my-0 h-2 w-full border-y border-ink-border/80',
  '+++': 'my-2 h-4 w-full',
};

// Texto de las tarjetas del Mapa: el de lectura en 17 px, para que sus
// columnas ronden las 10 palabras por línea.
export const CLASES_TARJETA: ClasesMimo = {
  cita: 'border-l-2 border-cobalt pl-3 py-1 my-2 italic text-ink-muted bg-river-mist/30 text-[15px] font-sans',
  negrita: 'font-bold text-ink-primary',
  italica: 'italic',
  enlace: 'font-semibold text-cobalt underline decoration-cobalt/40 underline-offset-2 hover:text-cobalt-dark',
  codigo: 'font-mono text-[14px] bg-paper-sheet px-1 py-0.5 rounded text-cobalt',
  h1: 'font-sans font-bold text-[19px] leading-snug text-ink-primary mt-2 mb-1',
  h2: 'font-sans font-bold text-[17px] leading-snug text-ink-primary mt-2 mb-1',
  h3: 'font-sans font-semibold text-[17px] leading-snug text-ink-primary mt-1 mb-1',
  parrafo: 'text-[17px] text-ink-muted leading-relaxed my-1 font-sans',
  lista: 'list-disc pl-4 my-1 space-y-0.5 text-[17px] text-ink-muted leading-relaxed font-sans marker:text-ink-faint',
  figura: 'my-8 w-full',
  imagen: 'h-auto w-full object-contain',
  pie: 'mt-1 text-[13px] text-ink-faint italic leading-relaxed font-sans',
  video: 'my-8 aspect-video w-full overflow-hidden rounded-sm border border-ink-border/60 bg-black',
  videoVertical: 'my-8 mx-auto aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-sm border border-ink-border/60 bg-black',
  marcoVideo: 'h-full w-full',
  separadores: CLASES_SEPARADORES,
  separadoresEnCita: { ...CLASES_SEPARADORES, '+++': 'my-1 h-2 w-full' },
};

export function renderMarkdownToHtml(markdown: string): string {
  return renderizarBloques(interpretarBloques(markdown), CLASES_TARJETA);
}
