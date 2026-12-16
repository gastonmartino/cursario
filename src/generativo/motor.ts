/**
 * MOTOR GENERATIVO
 * Un tablero de variables por página: los generadores escriben en él, en cada
 * cuadro, y quien las necesite las lee por su nombre ("generador.variable").
 * Hoy las leen los shaders (como uniforms; ver src/components/Shaders.astro),
 * pero cualquier comportamiento de la página podría leerlas.
 *
 * Un generador es un módulo de src/generativo/generadores/: el nombre del
 * archivo es el del generador, y su export por defecto, una función que lo
 * crea (ver README.md de esta carpeta).
 */

// Una lista de elementos (cada uno, una tupla de números entre 0 y 1), por
// ejemplo, posiciones y tamaños. Un shader la recibe como textura de datos.
export interface Lista {
  tipo: 'lista';
  elementos: number[][];
}

// Un número, un vector (2 a 4 números, para vec2, vec3 o vec4) o una lista.
export type Valor = number | number[] | Lista;

export interface Generador {
  // Sus variables, por nombre (sin el del generador). Las actualiza en cada
  // llamada a actualizar.
  variables: Record<string, Valor>;
  // dt: segundos desde la llamada anterior; t: segundos desde que empezó.
  actualizar(dt: number, t: number): void;
}

// Crea un generador con sus parámetros: los números entre paréntesis en el
// encabezado del Markdown, como en ruido(0.4).
export type CrearGenerador = (parametros: number[]) => Generador;

interface Registrado {
  generador: Generador;
  ultimo: number | null; // momento de la última actualización (ms)
  inicio: number | null;
}

export class Tablero {
  private generadores = new Map<string, Registrado>();

  agregar(nombre: string, generador: Generador) {
    this.generadores.set(nombre, { generador, ultimo: null, inicio: null });
  }

  // El valor de "generador.variable" (undefined si no existe).
  valor(referencia: string): Valor | undefined {
    const punto = referencia.lastIndexOf('.');
    const registrado = this.generadores.get(referencia.slice(0, punto));
    return registrado?.generador.variables[referencia.slice(punto + 1)];
  }

  // Avanza los generadores nombrados hasta el momento "ahora" (ms, de
  // performance.now). Los que no se nombran quedan quietos: así se pausan
  // los que nadie está mirando. Cada generador avanza una sola vez por
  // momento, aunque lo pidan varios.
  actualizar(nombres: Iterable<string>, ahora: number) {
    for (const nombre of nombres) {
      const registrado = this.generadores.get(nombre);
      if (!registrado || registrado.ultimo === ahora) continue;
      // Tras una pausa, no salta: retoma con un paso corto.
      const dt = registrado.ultimo === null ? 0 : Math.min(0.1, (ahora - registrado.ultimo) / 1000);
      if (registrado.inicio === null) registrado.inicio = ahora;
      registrado.ultimo = ahora;
      registrado.generador.actualizar(dt, (ahora - registrado.inicio) / 1000);
    }
  }

  // Al pausar (por ejemplo, fuera de la pantalla), el próximo paso empieza de cero.
  pausar(nombre: string) {
    const registrado = this.generadores.get(nombre);
    if (registrado) registrado.ultimo = null;
  }
}

/* -------------------------------------------------------------
   Utilidades para escribir generadores
------------------------------------------------------------- */

// Ruido de Perlin en una dimensión: suave, entre -0.5 y 0.5 aproximadamente.
// Cada semilla da una curva distinta.
export function ruido1D(x: number, semilla = 0): number {
  const gradiente = (i: number) => {
    const s = Math.sin((i + semilla * 101.3) * 127.1) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (gradiente(i) * f) * (1 - u) + (gradiente(i + 1) * (f - 1)) * u;
}

export const limitar = (valor: number, minimo = 0, maximo = 1) => Math.min(maximo, Math.max(minimo, valor));
export const azar = (minimo: number, maximo: number) => minimo + Math.random() * (maximo - minimo);
