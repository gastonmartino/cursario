/**
 * SCROLL
 * Un siervo que hace scroll, a tirones, buscando su recompensa. Cada tirón
 * acerca la promesa: la imagen se despixela… pero, a la vez, se desenfoca, así
 * que nunca llega a verse. Cuando parece que está por verse, llega otra y todo
 * vuelve a empezar (el doom scrolling).
 * Pensado para el incentivo de Siervos del Obnubilante Scrolling.
 *
 * Variables:
 *   pixel       el tamaño del píxel, como vec2 [ancho, alto] (en píxeles del lienzo);
 *   desenfoque  la intensidad del desenfoque;
 *   avance      entre 0 y 1: cuánto se acercó a la promesa.
 */
import { azar, limitar, type CrearGenerador } from '../motor';

const PIXEL = [64, 7];             // tamaño del píxel: al empezar y al final
const DESENFOQUE = [0.5, 14];      // desenfoque: al empezar y al final
const TIRON_CADA = [0.6, 2.4];     // segundos entre tirones de scroll
const TIRON_FUERZA = [0.025, 0.07]; // cuánto avanza cada tirón (velocidad inicial)
const ROCE = 1.8;                  // cuánto frena el scroll (por segundo)
const ESPERA_FINAL = 1.6;          // segundos en el "casi" antes de que llegue otra
const VUELTA = 0.9;                // segundos que tarda en volver a pixelarse

const scroll: CrearGenerador = () => {
  let avance = 0;
  let velocidad = 0;
  let proximoTiron = azar(0.3, 1);
  let enElCasi = 0;   // segundos que lleva en el final
  let volviendo = 0;  // segundos que le quedan de vuelta
  const variables = { pixel: [PIXEL[0], PIXEL[0]], desenfoque: DESENFOQUE[0], avance: 0 };

  return {
    variables,
    actualizar(dt) {
      if (volviendo > 0) {
        volviendo -= dt;
        avance = limitar(avance - dt / VUELTA * 1.05);
        if (volviendo <= 0) { avance = 0; velocidad = 0; }
      } else if (avance >= 1) {
        enElCasi += dt;
        if (enElCasi >= ESPERA_FINAL) { enElCasi = 0; volviendo = VUELTA; }
      } else {
        proximoTiron -= dt;
        if (proximoTiron <= 0) {
          velocidad += azar(TIRON_FUERZA[0], TIRON_FUERZA[1]);
          proximoTiron = azar(TIRON_CADA[0], TIRON_CADA[1]);
        }
        velocidad *= Math.exp(-ROCE * dt);
        avance = limitar(avance + velocidad * dt * 6);
      }

      // Despixelar es cada vez más lento; desenfocar, cada vez más rápido.
      const suave = 1 - (1 - avance) ** 2;
      const pixel = PIXEL[0] + (PIXEL[1] - PIXEL[0]) * suave;
      variables.pixel = [pixel, pixel];
      variables.desenfoque = DESENFOQUE[0] + (DESENFOQUE[1] - DESENFOQUE[0]) * avance ** 1.6;
      variables.avance = avance;
    },
  };
};

export default scroll;
