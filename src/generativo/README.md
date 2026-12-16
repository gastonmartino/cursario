# Motor generativo

Un **tablero de variables** por página, que llenan los **generadores** y leen
los shaders (y, en el futuro, cualquier comportamiento de la página).

- `motor.ts`: el tablero (`Tablero`), los tipos (`Generador`, `Valor`, `Lista`)
  y utilidades para escribir generadores (`ruido1D`, `azar`, `limitar`).
- `registro.ts`: carga un generador por su nombre (solo en las páginas que lo usan).
- `configuracion.ts`: lee y valida, al generar el sitio, lo que pide el
  encabezado del Markdown.
- `generadores/`: un archivo por generador; su nombre es el del generador.

## Usarlo en una página

En el encabezado del Markdown (carta estándar):

```markdown
---
generadores: seguidores
shader-nubes: u_seguidores = 0
shader-agitadas: u_seguidores = seguidores.cantidad; u_imagenSeguidores = seguidores.lista; u_intensidadFondo = seguidores.actividad
---
```

Y en el cuerpo, la instancia entre comillas (con la proporción, si hace falta):

```markdown
![Pantalla-nube](/paginas/prueba-shader/pantalla-nube.frag "agitadas")
![Pantalla-nube](/paginas/prueba-shader/pantalla-nube.frag "1:1 nubes")
```

Cada conexión (`u_nombre = …`, separadas por `;`) le da a un uniform:

- un **número fijo**: `u_seguidores = 0`;
- una **variable de un generador** de la página: `seguidores.actividad` (el
  generador tiene que estar en `generadores:`);
- un **generador predefinido** con sus parámetros, propio de esa conexión:
  `ruido(0.4)` (toma su variable `valor`).

Un número llega al shader como uniform `float` o `int`. Una **lista** llega
como textura de datos de 64×1 px: cada elemento, en el píxel que el shader lee
para él, con sus valores (entre 0 y 1) en r, g, b y a. Cómo lee el shader se
declara en el `.frag`: `// @lista u_datos lineal` (el elemento i en
x = i / n) o `aspecto` (en x = i / n × ancho / alto).

Los generadores avanzan solo mientras algún shader que los usa está a la vista,
y no con "reducir movimiento".

## Escribir un generador

Un archivo en `generadores/` (por ejemplo, `latido.ts`), cuyo export por
defecto crea el generador a partir de sus parámetros (los números entre
paréntesis, si se lo usa como `latido(2)`):

```ts
import { limitar, type CrearGenerador } from '../motor';

const latido: CrearGenerador = ([frecuencia = 1]) => {
  const variables = { valor: 0 };
  return {
    variables,
    // dt: segundos desde el paso anterior; t: segundos desde que empezó.
    actualizar(dt, t) {
      variables.valor = limitar(0.5 + 0.5 * Math.sin(t * frecuencia * Math.PI * 2));
    },
  };
};

export default latido;
```

- `variables`: lo que publica, por nombre. Cada una, un número, un vector
  (`[a, b]` a `[a, b, c, d]`, para `vec2` a `vec4`) o una lista
  (`{ tipo: 'lista', elementos: [[x, y, r], …] }`). Un generador predefinido
  (para usar como `nombre(parámetros)`) publica su resultado en `valor`.
- `actualizar`: se llama en cada cuadro; ahí se recalculan las variables.

Disponibles:

- **ruido** (predefinido): `ruido(intensidad)`, un número entre 0 y 1 que varía
  suave alrededor de 0.5 (ruido de Perlin); con intensidad 1 recorre todo el rango.
- **scroll**: el scroll del siervo para el incentivo de S.O.S. (`pixel` como vec2,
  `desenfoque` y `avance`): a tirones, despixela y desenfoca a la vez, y vuelve a empezar.
- **seguidores**: hasta cuatro seguidores para la pantalla-nube de S.O.S.
  (`cantidad`, `lista` con `[x, y, radio]` y `actividad`). Sus comportamientos
  (tiempos, velocidades, arrebatos) son constantes al principio del archivo.
