/**
 * CARTAS
 * Las cartas son las plantillas con las que se arman las páginas de contenido
 * (las de los subcursos e islotes que tienen pageMarkdownFile, y las páginas
 * sueltas como "Acerca de"). Cada una decide por completo cómo se muestra el
 * contenido de su archivo Markdown.
 *
 * Cada carta es una carpeta dentro de src/cartas/ con su componente principal
 * en Carta.astro; el nombre de la carpeta es el nombre de la carta. Un archivo
 * Markdown elige su carta en el encabezado de datos:
 *
 *   ---
 *   carta: cartulario
 *   ---
 *
 * Sin encabezado (o sin el dato "carta"), se usa la carta CARTA_PREDETERMINADA.
 */
import fs from 'node:fs';
import path from 'node:path';
import { agruparSecciones, leerDocumento, type DocumentoMimo } from '../utils/markdown';

export const CARTA_PREDETERMINADA = 'cartulario';

// Lo que recibe toda carta.
export interface PropsCarta {
  // Datos de la página: los de la isla o islote, o los del encabezado de
  // datos en las páginas sueltas.
  pagina: {
    titulo: string;
    subtitulo: string;
    codigo: string;
    etiqueta: string;
    color: string;
  };
  // El Markdown interpretado: el encabezado de datos (incluidas las opciones
  // propias de la carta), los bloques y las secciones.
  documento: DocumentoMimo;
  // Ruta a la que lleva VOLVER (sin el prefijo del sitio; ver Volver.astro).
  volver: string;
  // VER EL MAPA, junto al código de la página: la ruta al Mapa y si el botón
  // va destacado (relleno con el color de la página: en las ínsulas, que no
  // tienen otro acceso a su lienzo) o simple (con contorno: en las islas e
  // islotes, cuya tarjeta enfoca).
  mapa?: { url: string; destacado: boolean };
  // Las dos versiones de la página, si tiene modo lectura. La carta se las
  // pasa a LayoutCarta, que muestra el control para cambiar de versión.
  vistas?: VistasPagina;
}

// Una página con una carta distinta del cartulario tiene dos versiones: la
// original, en su URL, y la de modo lectura, armada con el cartulario en
// {URL}cartulario/. Las rutas van sin el prefijo del sitio.
export interface VistasPagina {
  original: string;
  lectura: string;
  actual: 'original' | 'lectura';
}

type ComponenteCarta = (props: PropsCarta) => unknown;

const componentes = import.meta.glob<{ default: ComponenteCarta }>('./*/Carta.astro', { eager: true });

export const CARTAS: Record<string, ComponenteCarta> = Object.fromEntries(
  Object.entries(componentes).map(([ruta, modulo]) => [ruta.split('/')[1], modulo.default])
);

export function obtenerCarta(nombre: string = CARTA_PREDETERMINADA): ComponenteCarta {
  const carta = CARTAS[nombre];
  if (!carta) {
    throw new Error(`No existe la carta "${nombre}". Cartas disponibles: ${Object.keys(CARTAS).join(', ')}`);
  }
  return carta;
}

// Lee e interpreta un archivo Markdown de public/ (ruta desde la raíz del sitio).
export function cargarDocumento(rutaPublica: string): DocumentoMimo {
  const ruta = path.join(process.cwd(), 'public', rutaPublica.replace(/^\/+/, ''));
  return leerDocumento(fs.readFileSync(ruta, 'utf-8'));
}

// --- Modo lectura ---

// Una carta en proceso ("carta-en-proceso: si" en el encabezado de datos,
// junto a su "carta:") no se publica todavía: la página se publica solo en su
// versión del cartulario (la del modo lectura), sin elegir entre las dos. El
// resto de los datos de la carta queda tal cual, para cuando se publique.
export const versionPublicada = (documento: DocumentoMimo): DocumentoMimo =>
  documento.datos['carta-en-proceso'] === 'si' ? documentoDeLectura(documento) : documento;

export const tieneModoLectura = (documento: DocumentoMimo) =>
  (documento.datos.carta ?? CARTA_PREDETERMINADA) !== CARTA_PREDETERMINADA;

// El documento que se muestra en modo lectura. De sus imágenes quedan:
//  - ninguna, si el encabezado de datos dice "lectura-imagenes: ninguna";
//  - solo las marcadas con {lectura}, si hay alguna marcada;
//  - todas, si no hay ninguna marcada.
export function documentoDeLectura(documento: DocumentoMimo): DocumentoMimo {
  const imagenes = documento.bloques.filter((bloque) => bloque.tipo === 'imagen');
  const ninguna = documento.datos['lectura-imagenes'] === 'ninguna';
  const marcadas = imagenes.some((imagen) => imagen.lectura);
  const bloques = documento.bloques.filter((bloque) =>
    bloque.tipo !== 'imagen' || (!ninguna && (!marcadas || bloque.lectura))
  );
  return { datos: { ...documento.datos, carta: CARTA_PREDETERMINADA }, bloques, secciones: agruparSecciones(bloques) };
}
