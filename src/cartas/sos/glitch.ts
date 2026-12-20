// El desarmado de la Deidad: una animación de glitch sobre el lado derecho de
// la figura (donde la imagen ya se pixela, se oscurece y se vuelve roja).
//
// No usa cuadros pre-renderizados: un <canvas> encima de esa franja de la
// lámina toma la misma imagen y, en ráfagas, la desarma en vivo. Corre franjas
// horizontales, pixela bloques, los tiñe de rojo, los oscurece y los
// desplaza. Entre ráfagas el canvas queda vacío y se ve la lámina tal cual.
// El efecto crece hacia la derecha (una rampa) y solo toca la figura: los
// bloques que caen sobre nube clara se saltean. Con el puntero sobre la franja,
// las ráfagas son más frecuentes.
//
// La franja, en píxeles de la lámina original (2598 × 1536).
const ANCHO_LAMINA = 2598;
const FRANJA = { x0: 1880, x1: 2598, y0: 90, y1: 1536 };
// La rampa: el glitch empieza en X_INICIO y llega a pleno en X_PLENO.
const X_INICIO = 1960;
const X_PLENO = 2150;
// Cada cuadro del glitch dura entre estos milisegundos (se ve a saltos, como
// una señal que se traba, no como una animación fluida).
const CUADRO_MIN = 55;
const CUADRO_MAX = 110;
const CELDA = 8; // la resolución de la máscara y del pixelado
// El borde derecho del efecto: hasta el ala de murciélago arriba y hasta el
// borde de la figura abajo (más allá está la nube blanca y la letanía).
const Y_QUIEBRE = 820;
const limiteDerecho = (y: number) => (y < Y_QUIEBRE ? 2585 : 2320);

export function iniciarGlitch(): void {
  const lamina = document.querySelector<HTMLImageElement>('.sos-lamina');
  const lienzo = document.querySelector<HTMLCanvasElement>('[data-sos-glitch]');
  if (!lamina || !lienzo) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (lamina.complete && lamina.naturalWidth) preparar(lamina, lienzo);
  else lamina.addEventListener('load', () => preparar(lamina, lienzo), { once: true });
}

function preparar(lamina: HTMLImageElement, lienzo: HTMLCanvasElement): void {
  const escala = lamina.naturalWidth / ANCHO_LAMINA;
  const sx = Math.round(FRANJA.x0 * escala);
  const sy = Math.round(FRANJA.y0 * escala);
  const w = Math.round((FRANJA.x1 - FRANJA.x0) * escala);
  const h = Math.round((FRANJA.y1 - FRANJA.y0) * escala);
  lienzo.width = w;
  lienzo.height = h;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;

  // La franja original, y una copia reducida para pixelar.
  const fuente = document.createElement('canvas');
  fuente.width = w;
  fuente.height = h;
  const cf = fuente.getContext('2d', { willReadFrequently: true })!;
  cf.drawImage(lamina, sx, sy, w, h, 0, 0, w, h);
  const chica = document.createElement('canvas');
  const cw = Math.ceil(w / CELDA);
  const ch = Math.ceil(h / CELDA);
  chica.width = cw;
  chica.height = ch;
  const cc = chica.getContext('2d', { willReadFrequently: true })!;
  cc.drawImage(fuente, 0, 0, cw, ch);

  // La máscara por celda: cuánto glitch admite (0 en la nube clara, 1 en la
  // figura oscura o roja), multiplicada por la rampa hacia la derecha.
  const datos = cc.getImageData(0, 0, cw, ch).data;
  const mascara = new Float32Array(cw * ch);
  const xInicio = (X_INICIO - FRANJA.x0) * escala;
  const xPleno = (X_PLENO - FRANJA.x0) * escala;
  for (let j = 0; j < ch; j++) {
    for (let i = 0; i < cw; i++) {
      const k = (j * cw + i) * 4;
      const r = datos[k], g = datos[k + 1], b = datos[k + 2];
      const luz = 0.299 * r + 0.587 * g + 0.114 * b;
      const rojo = r - (g + b) / 2;
      const azul = b - (r + g) / 2;
      // La nube sombreada es gris medio; la figura, bastante más oscura.
      let figura = Math.min(1, Math.max(0, (160 - luz) / 60));
      if (rojo > 50) figura = 1;
      if (azul > 40) figura *= 0.15; // el cielo azul casi no se toca
      const x = i * CELDA;
      const rampa = Math.min(1, Math.max(0, (x - xInicio) / (xPleno - xInicio)));
      const yLamina = FRANJA.y0 + (j * CELDA) / escala;
      const xLamina = FRANJA.x0 + x / escala;
      const dentro = xLamina < limiteDerecho(yLamina) ? 1 : 0;
      mascara[j * cw + i] = figura * rampa * dentro;
    }
  }
  const admite = (x: number, y: number) => {
    const i = Math.min(cw - 1, Math.max(0, Math.floor(x / CELDA)));
    const j = Math.min(ch - 1, Math.max(0, Math.floor(y / CELDA)));
    return mascara[j * cw + i];
  };
  // Un punto al azar donde el glitch tiene sentido (por rechazo).
  const puntoEnFigura = (umbral: number): [number, number] | null => {
    for (let n = 0; n < 12; n++) {
      const x = xInicio + Math.random() * (w - xInicio);
      const y = Math.random() * h;
      if (admite(x, y) > umbral * Math.random() + 0.15) return [x, y];
    }
    return null;
  };
  const azar = (a: number, b: number) => a + Math.random() * (b - a);
  const u = escala * 2598 / 1600; // las medidas de abajo están pensadas para la lámina de 1600 px

  // Un cuadro del glitch con intensidad i (0–1).
  const dibujar = (i: number) => {
    ctx.clearRect(0, 0, w, h);
    if (i <= 0.01) return;
    ctx.save();
    // Nada se dibuja más allá del borde derecho del efecto.
    const quiebre = (Y_QUIEBRE - FRANJA.y0) * escala;
    ctx.beginPath();
    ctx.rect(0, 0, (limiteDerecho(0) - FRANJA.x0) * escala, quiebre);
    ctx.rect(0, quiebre, (limiteDerecho(Y_QUIEBRE) - FRANJA.x0) * escala, h - quiebre);
    ctx.clip();

    // 1. Franjas horizontales corridas: la imagen se "resbala".
    const franjas = Math.round(2 + i * 9);
    for (let n = 0; n < franjas; n++) {
      const p = puntoEnFigura(0.4);
      if (!p) continue;
      const alto = Math.round(azar(3, 26) * u);
      const x = Math.max(xInicio, p[0] - azar(20, 160) * u);
      const fin = Math.min(w, (limiteDerecho(FRANJA.y0 + p[1] / escala) - FRANJA.x0) * escala, p[0] + azar(40, 220) * u);
      if (fin - x < 4) continue;
      const corre = Math.round(azar(-1, 1) * azar(6, 40) * u * (0.5 + i));
      ctx.drawImage(fuente, x, p[1], fin - x, alto, x + corre, p[1], fin - x, alto);
    }

    // 2. Bloques pixelados (de la copia reducida, sin suavizar).
    ctx.imageSmoothingEnabled = false;
    const bloques = Math.round(3 + i * 18);
    for (let n = 0; n < bloques; n++) {
      const p = puntoEnFigura(0.3);
      if (!p) continue;
      const lado = Math.round(azar(2, 7)) * CELDA;
      const ancho = lado * Math.round(azar(1, 4));
      const bx = Math.floor(p[0] / CELDA) * CELDA;
      const by = Math.floor(p[1] / CELDA) * CELDA;
      ctx.drawImage(chica, bx / CELDA, by / CELDA, ancho / CELDA, lado / CELDA, bx, by, ancho, lado);
    }

    // 3. Bloques desplazados: un pedazo de otra altura pegado acá.
    const recortes = Math.round(i * 10);
    for (let n = 0; n < recortes; n++) {
      const p = puntoEnFigura(0.5);
      if (!p) continue;
      const bw = azar(14, 70) * u;
      const bh = azar(6, 30) * u;
      const dy = azar(-120, 120) * u;
      ctx.drawImage(fuente, p[0], Math.min(h - bh, Math.max(0, p[1] + dy)), bw, bh, p[0] + azar(-10, 10) * u, p[1], bw, bh);
    }

    // 4. Rojo: cuadrados plenos chicos y velos rojos más grandes.
    const rojos = Math.round(1 + i * 9);
    for (let n = 0; n < rojos; n++) {
      const p = puntoEnFigura(0.6);
      if (!p) continue;
      const lado = Math.round(azar(1, 3)) * CELDA;
      if (Math.random() < 0.6) {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = `rgb(${Math.round(azar(200, 235))} ${Math.round(azar(20, 45))} 35 / ${azar(0.75, 0.95).toFixed(2)})`;
        ctx.fillRect(Math.floor(p[0] / CELDA) * CELDA, Math.floor(p[1] / CELDA) * CELDA, lado, lado);
      } else {
        ctx.globalCompositeOperation = 'multiply';
        ctx.fillStyle = 'rgb(235 40 45 / 0.85)';
        ctx.fillRect(p[0], p[1], lado * azar(2, 6), lado * azar(1, 3));
      }
    }

    // 5. Oscurecer: la figura se apaga por pedazos.
    ctx.globalCompositeOperation = 'multiply';
    const sombras = Math.round(i * 7);
    for (let n = 0; n < sombras; n++) {
      const p = puntoEnFigura(0.5);
      if (!p) continue;
      ctx.fillStyle = `rgb(20 16 22 / ${azar(0.35, 0.75).toFixed(2)})`;
      ctx.fillRect(p[0], p[1], azar(10, 60) * u, azar(4, 24) * u);
    }
    ctx.restore();
  };

  // --- El ritmo: ráfagas cada tanto, y algún parpadeo suelto ---
  let visible = true;
  let cerca = false;
  let rafaga: { inicio: number; dura: number; pico: number } | null = null;
  let proxima = performance.now() + azar(1200, 2600);
  let proximoCuadro = 0;
  let vacio = true;

  const zona = lienzo.closest('.sos-cabecera');
  zona?.addEventListener('pointermove', (e) => {
    const r = lienzo.getBoundingClientRect();
    const ev = e as PointerEvent;
    cerca = ev.clientX > r.left - r.width * 0.1 && ev.clientY > r.top && ev.clientY < r.bottom;
  });
  zona?.addEventListener('pointerleave', () => { cerca = false; });
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(lienzo);

  const paso = (ahora: number) => {
    requestAnimationFrame(paso);
    if (!visible || document.hidden) return;
    if (!rafaga && ahora >= proxima) {
      const fuerte = Math.random() < (cerca ? 0.6 : 0.3);
      rafaga = { inicio: ahora, dura: fuerte ? azar(500, 1100) : azar(120, 380), pico: fuerte ? azar(0.7, 1) : azar(0.25, 0.55) };
    }
    if (ahora < proximoCuadro) return;
    proximoCuadro = ahora + azar(CUADRO_MIN, CUADRO_MAX);
    if (rafaga) {
      const t = (ahora - rafaga.inicio) / rafaga.dura;
      if (t >= 1) {
        rafaga = null;
        proxima = ahora + (cerca ? azar(350, 1200) : azar(1800, 4800));
        dibujar(0);
        vacio = true;
        return;
      }
      // Sube rápido y se apaga a tirones (a veces un cuadro limpio en el medio).
      const envolvente = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      const i = Math.random() < 0.15 ? 0 : rafaga.pico * envolvente * azar(0.6, 1);
      dibujar(i);
      vacio = i <= 0.01;
    } else if (!vacio) {
      dibujar(0);
      vacio = true;
    }
  };
  requestAnimationFrame(paso);
}
