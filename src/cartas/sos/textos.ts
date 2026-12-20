// Textos decorativos de la carta SOS: inscripciones, rótulos y notas al
// margen que acompañan el contenido del Markdown. Solo los muestra esta carta
// (el cartulario, la versión de lectura, no los ve).

// Carpeta de las imágenes preparadas para la carta (máscaras de tinta y
// silueta: ver recursos/sos/README.md).
export const CARPETA_IMAGENES = '/curso01/subcursos/curso001/medios/carta/';

export const CABECERA = {
  // Las etiquetas en óvalo de la parte de arriba.
  ovalos: ['Tecnoliturgia Nº 1', 'Liber Nubis'],
  // El foliado vertical, sobre el borde derecho.
  foliado: 'Folio I · Del Cielo · Obnubilación perpetua',
  // El texto que rodea el sello de la Nube.
  sello: 'Seamos arrobados por la nube · Amén · ',
  // El rótulo sobre las palabras clave.
  letania: 'Letanía',
  // El rótulo sobre el prólogo.
  prologo: 'Prólogo',
  // El pie de la lámina del cielo, abajo a la derecha.
  lamina: 'Lám. I · La Deidad contempla su pantalla',
};

export const ESCRITURA = {
  // El nombre del libro, bajo el frontispicio.
  libro: 'Liber Nubis · Sagradas Escrituras del Culto',
  // El rótulo de cada capítulo (con su número romano).
  capitulo: 'Caput',
  // Notas al margen, una por capítulo.
  margen: [
    'Gén. Obn. I · De los Seguidores de la Orden del Silicio',
    'Gén. Obn. II · Del diezmo y la obnubilación',
  ],
  // Debajo de la doxología.
  amen: 'Amén · Amén · Amén',
};
