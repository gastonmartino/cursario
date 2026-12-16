/**
 * SEGUIDORES
 * Hasta cuatro seguidores que aparecen y desaparecen de a poco, recorren el
 * lienzo rebotando en sus bordes, a velocidades al azar, y a veces se
 * enloquecen: aceleran de golpe y cambian de rumbo sin parar. Su tamaño
 * también varía. Cuanto más se mueven, más sube su actividad.
 * Pensado para la pantalla-nube de Siervos del Obnubilante Scrolling.
 *
 * Variables:
 *   cantidad   los seguidores en el lienzo (0 a 4);
 *   lista      cada seguidor como [x, y, radio]: x e y entre 0 y 1 (y = 0
 *              arriba), el radio en altos del lienzo;
 *   actividad  entre 0 y 1: cuánto se mueven, suavizado.
 *
 * Parámetros (opcionales): seguidores(máximo), por defecto 4.
 */
import { azar, limitar, ruido1D, type CrearGenerador } from '../motor';

const ESPERA_ENTRE_APARICIONES = [2, 7];   // segundos
const VIDA = [14, 32];                      // segundos, sin contar aparecer y desaparecer
const APARECER = 2.5;                       // segundos que tarda en crecer
const DESAPARECER = 3;                      // segundos que tarda en encogerse
const RADIO = [0.08, 0.17];                 // en altos del lienzo
const VELOCIDAD = [0.025, 0.09];            // lienzos por segundo
const ARREBATO_CADA = 9;                    // segundos, en promedio, entre arrebatos
const ARREBATO_DURA = [1.5, 4];             // segundos
const ARREBATO_VELOCIDAD = [4, 7];          // veces la velocidad normal
const ACTIVIDAD_MAXIMA = 0.45;              // suma de velocidades que es actividad 1
const SUAVIZADO = 1.2;                      // segundos para que la actividad acompañe

interface Seguidor {
  x: number;
  y: number;
  angulo: number;
  velocidad: number;
  radioBase: number;
  semilla: number;
  edad: number;
  vida: number;
  arrebato: number; // segundos que le quedan de arrebato (0, tranquilo)
  multiplicador: number;
  radio: number;
}

const seguidores: CrearGenerador = ([maximo = 4]) => {
  const activos: Seguidor[] = [];
  let proximaAparicion = azar(0.5, 2);
  const variables = { cantidad: 0, lista: { tipo: 'lista' as const, elementos: [] as number[][] }, actividad: 0 };

  const nacer = (): Seguidor => {
    const radioBase = azar(RADIO[0], RADIO[1]);
    return {
      x: azar(0.2, 0.8), y: azar(0.2, 0.8), angulo: azar(0, Math.PI * 2),
      velocidad: azar(VELOCIDAD[0], VELOCIDAD[1]), radioBase, semilla: Math.random() * 1000,
      edad: 0, vida: azar(VIDA[0], VIDA[1]), arrebato: 0, multiplicador: 1, radio: 0.001,
    };
  };

  // Cuánto se ve, entre 0 y 1: crece al aparecer y se encoge al desaparecer.
  const presencia = (s: Seguidor) => {
    if (s.edad < APARECER) return s.edad / APARECER;
    const resto = APARECER + s.vida + DESAPARECER - s.edad;
    return limitar(resto < DESAPARECER ? resto / DESAPARECER : 1);
  };

  return {
    variables,
    actualizar(dt, t) {
      proximaAparicion -= dt;
      if (proximaAparicion <= 0 && activos.length < maximo) {
        activos.push(nacer());
        proximaAparicion = azar(ESPERA_ENTRE_APARICIONES[0], ESPERA_ENTRE_APARICIONES[1]);
      }

      let movimiento = 0;
      for (const s of activos) {
        s.edad += dt;

        // Arrebatos: de golpe, mucho más rápido y con el rumbo desbocado.
        if (s.arrebato > 0) {
          s.arrebato -= dt;
          s.angulo += azar(-1, 1) * 9 * dt;
          if (s.arrebato <= 0) s.multiplicador = 1;
        } else if (Math.random() < dt / ARREBATO_CADA) {
          s.arrebato = azar(ARREBATO_DURA[0], ARREBATO_DURA[1]);
          s.multiplicador = azar(ARREBATO_VELOCIDAD[0], ARREBATO_VELOCIDAD[1]);
        } else {
          s.angulo += ruido1D(t * 0.3, s.semilla) * 0.8 * dt; // curvas suaves
        }

        const vida = presencia(s);
        const radio = s.radioBase * (0.85 + 0.6 * (ruido1D(t * 0.4, s.semilla + 7) + 0.5) * 0.5) * vida;
        const paso = s.velocidad * s.multiplicador * dt;
        s.x += Math.cos(s.angulo) * paso;
        s.y += Math.sin(s.angulo) * paso;

        // Rebota en los bordes, sin que el nubarrón se salga del lienzo.
        const margen = Math.max(0.02, s.radioBase * 1.3);
        if (s.x < margen || s.x > 1 - margen) { s.angulo = Math.PI - s.angulo; s.x = limitar(s.x, margen, 1 - margen); }
        if (s.y < margen || s.y > 1 - margen) { s.angulo = -s.angulo; s.y = limitar(s.y, margen, 1 - margen); }

        movimiento += s.velocidad * s.multiplicador * vida;
        s.radio = Math.max(0.001, radio);
      }

      // Los que terminaron de desaparecer se van.
      for (let i = activos.length - 1; i >= 0; i -= 1) {
        if (activos[i].edad > APARECER + activos[i].vida + DESAPARECER) activos.splice(i, 1);
      }

      variables.cantidad = activos.length;
      variables.lista.elementos = activos.map((s) => [s.x, s.y, s.radio]);
      const objetivo = limitar(movimiento / ACTIVIDAD_MAXIMA);
      variables.actividad += (objetivo - variables.actividad) * limitar(dt / SUAVIZADO);
    },
  };
};

export default seguidores;
