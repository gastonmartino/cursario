/**
 * RUIDO (predefinido)
 * Un número entre 0 y 1 que varía suave y continuamente (ruido de Perlin),
 * alrededor de 0.5. Su único parámetro es la intensidad, entre 0 y 1: con 0
 * queda fijo en 0.5; con 1 recorre todo el rango.
 *
 *   u_intensidadFondo = ruido(0.4)
 *
 * Variable: valor.
 */
import { limitar, ruido1D, type CrearGenerador } from '../motor';

const VELOCIDAD = 0.25; // ondulaciones por segundo, aproximadamente

const ruido: CrearGenerador = ([intensidad = 0.5]) => {
  const semilla = Math.random() * 1000;
  const variables = { valor: 0.5 };
  return {
    variables,
    actualizar(_dt, t) {
      // ruido1D va de -0.5 a 0.5: con intensidad 1, el valor va de 0 a 1.
      variables.valor = limitar(0.5 + ruido1D(t * VELOCIDAD, semilla) * 2 * limitar(intensidad));
    },
  };
};

export default ruido;
