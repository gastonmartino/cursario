// El glitch del círculo rojo de la computadora-altar (la Escritura): como el de
// la Deidad (glitch.ts), pero solo dentro del círculo, sin plumas, y alternando
// entre dos círculos: el rojo de la imagen y uno de nubes, hecho con el cielo
// de la portada (computadora-altar-nubes.webp, recortado donde lo tapa el
// monitor; su alfa es la zona del glitch).
//
// En cada ráfaga, el círculo que está a la vista se desarma (franjas corridas,
// bloques pixelados, recortes, sombras) y deja ver pedazos del otro. Al
// terminar, a veces el otro queda en su lugar hasta la ráfaga siguiente. Con
// el puntero sobre la imagen, las ráfagas son más frecuentes. Fuera de la
// vista se detiene; con prefers-reduced-motion no se anima.
//
// El círculo, en píxeles de la imagen de 1230 × 1278 (la caja del canvas).
const ANCHO_IMAGEN = 1230;
const CAJA = { x0: 673, y0: 4, x1: 1181, y1: 544 };
const CUADRO_MIN = 55;
const CUADRO_MAX = 110;
const CELDA = 6; // la resolución de la máscara y del pixelado

type Fuente = { lienzo: HTMLCanvasElement; chica: HTMLCanvasElement };

export function iniciarGlitchAltar(): void {
  const imagen = document.querySelector<HTMLImageElement>('.sos-altar-imagen');
  const lienzo = document.querySelector<HTMLCanvasElement>('[data-sos-glitch-altar]');
  if (!imagen || !lienzo) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cargar = () => {
    // Copias sin srcset (ver glitch.ts): drawImage lee los píxeles reales.
    const copia = new Image();
    copia.src = imagen.currentSrc || imagen.src;
    const nubes = new Image();
    nubes.src = lienzo.dataset.nubes ?? '';
    Promise.all([copia.decode(), nubes.decode()]).then(() => preparar(copia, nubes, lienzo), () => {});
  };
  // La imagen es diferida: se prepara cuando llega.
  if (imagen.complete && imagen.naturalWidth) cargar();
  else imagen.addEventListener('load', cargar, { once: true });
}

function preparar(imagen: HTMLImageElement, nubes: HTMLImageElement, lienzo: HTMLCanvasElement): void {
  const w = CAJA.x1 - CAJA.x0;
  const h = CAJA.y1 - CAJA.y0;
  lienzo.width = w;
  lienzo.height = h;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;
  const escala = imagen.naturalWidth / ANCHO_IMAGEN;

  const cw = Math.ceil(w / CELDA);
  const ch = Math.ceil(h / CELDA);
  const fuente = (dibujar: (c: CanvasRenderingContext2D) => void): Fuente => {
    const grande = document.createElement('canvas');
    grande.width = w;
    grande.height = h;
    const cg = grande.getContext('2d')!;
    dibujar(cg);
    // Solo lo de adentro del círculo (el alfa de las nubes es la zona).
    cg.globalCompositeOperation = 'destination-in';
    cg.drawImage(nubes, 0, 0, w, h);
    const chica = document.createElement('canvas');
    chica.width = cw;
    chica.height = ch;
    chica.getContext('2d')!.drawImage(grande, 0, 0, cw, ch);
    return { lienzo: grande, chica };
  };
  const rojo = fuente((c) => c.drawImage(imagen, CAJA.x0 * escala, CAJA.y0 * escala, w * escala, h * escala, 0, 0, w, h));
  const cielo = fuente((c) => c.drawImage(nubes, 0, 0, w, h));

  // La zona por celda, para elegir dónde golpea el glitch.
  const datos = cielo.chica.getContext('2d', { willReadFrequently: true })!.getImageData(0, 0, cw, ch).data;
  const adentro: [number, number][] = [];
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      if (datos[(j * cw + i) * 4 + 3] > 200) adentro.push([i * CELDA, j * CELDA]);
    }
  }
  if (!adentro.length) return;
  const azar = (a: number, b: number) => a + Math.random() * (b - a);
  const punto = () => adentro[Math.floor(Math.random() * adentro.length)];

  // El círculo a la vista (el otro asoma en las ráfagas).
  let actual: Fuente = rojo;
  const otro = () => (actual === rojo ? cielo : rojo);

  const dibujar = (i: number) => {
    ctx.clearRect(0, 0, w, h);
    // En reposo con el rojo, el canvas queda vacío: se ve la imagen tal cual.
    if (i <= 0.01) {
      if (actual === cielo) ctx.drawImage(cielo.lienzo, 0, 0);
      return;
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = false;
    // De fondo, el círculo a la vista; en los picos, a veces el otro entero
    // (un cuadro "cambiado").
    const fondo = Math.random() < i * 0.22 ? otro() : actual;
    const encima = fondo === rojo ? cielo : rojo;
    ctx.drawImage(fondo.lienzo, 0, 0);

    // 1. Franjas horizontales corridas, del fondo y a veces del otro.
    const franjas = Math.round(2 + i * 10);
    for (let n = 0; n < franjas; n++) {
      const [x, y] = punto();
      const alto = Math.round(azar(3, 22));
      const desde = Math.max(0, x - azar(20, 140));
      const ancho = Math.min(w - desde, azar(60, 260));
      const corre = Math.round(azar(-1, 1) * azar(6, 36) * (0.5 + i));
      const de = Math.random() < 0.45 ? encima : fondo;
      ctx.drawImage(de.lienzo, desde, y, ancho, alto, desde + corre, y, ancho, alto);
    }

    // 2. Bloques del otro círculo: la otra imagen asoma por pedazos.
    const ventanas = Math.round(3 + i * 20);
    for (let n = 0; n < ventanas; n++) {
      const [x, y] = punto();
      const bw = Math.round(azar(2, 12)) * CELDA;
      const bh = Math.round(azar(1, 6)) * CELDA;
      ctx.drawImage(encima.lienzo, x, y, bw, bh, x, y, bw, bh);
    }

    // 3. Bloques pixelados (de la copia reducida, sin suavizar).
    const bloques = Math.round(3 + i * 16);
    for (let n = 0; n < bloques; n++) {
      const [x, y] = punto();
      const lado = Math.round(azar(2, 6)) * CELDA;
      const ancho = lado * Math.round(azar(1, 4));
      const de = Math.random() < 0.5 ? encima : fondo;
      ctx.drawImage(de.chica, x / CELDA, y / CELDA, ancho / CELDA, lado / CELDA, x, y, ancho, lado);
    }

    // 4. Recortes: un pedazo de otra altura pegado acá.
    const recortes = Math.round(i * 9);
    for (let n = 0; n < recortes; n++) {
      const [x, y] = punto();
      const bw = azar(14, 70);
      const bh = azar(6, 28);
      const dy = azar(-110, 110);
      ctx.drawImage(fondo.lienzo, x, Math.min(h - bh, Math.max(0, y + dy)), bw, bh, x + azar(-8, 8), y, bw, bh);
    }

    // 5. Cuadraditos rojos plenos y sombras.
    const rojos = Math.round(1 + i * 7);
    for (let n = 0; n < rojos; n++) {
      const [x, y] = punto();
      const lado = Math.round(azar(1, 3)) * CELDA;
      ctx.fillStyle = `rgb(${Math.round(azar(200, 235))} ${Math.round(azar(20, 45))} 35 / ${azar(0.75, 0.95).toFixed(2)})`;
      ctx.fillRect(x, y, lado, lado);
    }
    ctx.globalCompositeOperation = 'multiply';
    const sombras = Math.round(i * 6);
    for (let n = 0; n < sombras; n++) {
      const [x, y] = punto();
      ctx.fillStyle = `rgb(20 16 22 / ${azar(0.35, 0.75).toFixed(2)})`;
      ctx.fillRect(x, y, azar(10, 60), azar(4, 22));
    }

    // Nada fuera del círculo.
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(cielo.lienzo, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  };

  // --- El ritmo: ráfagas cada tanto ---
  let visible = false;
  let cerca = false;
  let rafaga: { inicio: number; dura: number; pico: number } | null = null;
  let proxima = performance.now() + azar(1200, 2600);
  let proximoCuadro = 0;
  let quieto = false;

  const altar = lienzo.closest('.sos-altar');
  altar?.addEventListener('pointerenter', () => { cerca = true; });
  altar?.addEventListener('pointerleave', () => { cerca = false; });
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(lienzo);

  const paso = (ahora: number) => {
    requestAnimationFrame(paso);
    if (!visible || document.hidden) return;
    if (!rafaga && ahora >= proxima) {
      const fuerte = Math.random() < (cerca ? 0.6 : 0.35);
      rafaga = { inicio: ahora, dura: fuerte ? azar(1100, 2200) : azar(400, 900), pico: fuerte ? azar(0.7, 1) : azar(0.3, 0.55) };
    }
    if (ahora < proximoCuadro) return;
    proximoCuadro = ahora + azar(CUADRO_MIN, CUADRO_MAX);
    if (rafaga) {
      const t = (ahora - rafaga.inicio) / rafaga.dura;
      if (t >= 1) {
        // Al terminar, a veces el otro círculo se queda (más en las fuertes).
        if (Math.random() < (rafaga.pico > 0.6 ? 0.65 : 0.3)) actual = otro();
        rafaga = null;
        proxima = ahora + (cerca ? azar(300, 900) : azar(1200, 3200));
        dibujar(0);
        quieto = true;
        return;
      }
      const envolvente = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const i = Math.random() < 0.15 ? 0 : rafaga.pico * envolvente * azar(0.6, 1);
      dibujar(i);
      quieto = i <= 0.01;
    } else if (!quieto) {
      dibujar(0);
      quieto = true;
    }
  };
  requestAnimationFrame(paso);
}
