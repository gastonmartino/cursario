// La llama de la vela de la computadora-altar. Se dibuja en un <canvas> fila
// por fila: cada fila horizontal de la llama se corre según una curva que
// cambia con el tiempo, así la llama no solo se inclina sino que se tuerce (a
// ratos en una S, a ratos en arco) y vuelve a quedar recta. Además, la brisa
// la inclina, sube y baja a tramos irregulares (a veces se achica y tarda en
// volver) y titila apenas.
//
// La llama (computadora-altar-llama.webp) mide 96 × 136 px; la mecha, donde la
// llama nace y nada se mueve, está en (45, 125).
const ANCHO = 96;
const ALTO = 136;
const BASE_X = 45;
const BASE_Y = 125;
const RESOLUCION = 3; // el canvas dibuja a 3× para que las curvas no se vean escalonadas
// Margen a cada lado del canvas, para que la llama curvada no se corte.
const MARGEN = 16;

export function iniciarLlama(): void {
  const lienzo = document.querySelector<HTMLCanvasElement>('[data-sos-llama]');
  if (!lienzo) return;
  const llama = new Image();
  llama.src = lienzo.dataset.llama ?? '';
  llama.decode().then(() => animar(lienzo, llama), () => {});
}

function animar(lienzo: HTMLCanvasElement, llama: HTMLImageElement): void {
  const K = RESOLUCION;
  lienzo.width = (ANCHO + 2 * MARGEN) * K;
  lienzo.height = ALTO * K;
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;

  // Una forma: corrimiento horizontal de cada fila (en px de la llama), la
  // altura relativa (achique) y la opacidad.
  const dibujar = (corrimiento: (u: number) => number, alto: number, ancho: number, opacidad: number) => {
    ctx.clearRect(0, 0, lienzo.width, lienzo.height);
    ctx.globalAlpha = opacidad;
    for (let y = 0; y < ALTO; y++) {
      // u: 0 en la mecha, 1 en la punta (abajo de la mecha, quieto).
      const u = Math.max(0, (BASE_Y - y) / BASE_Y);
      const dx = corrimiento(u);
      const yDestino = BASE_Y - (BASE_Y - y) * alto;
      const xDestino = MARGEN + BASE_X - BASE_X * ancho + dx;
      ctx.drawImage(llama, 0, y, ANCHO, 1, xDestino * K, yDestino * K, ANCHO * ancho * K, Math.max(1, alto) * K + 0.6);
    }
    ctx.globalAlpha = 1;
  };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    dibujar(() => 0, 1, 1, 1);
    return;
  }

  // Ondas suaves con frecuencias que no coinciden: el movimiento no se repite.
  const onda = (t: number, f: number, fase: number) => Math.sin(t * f + fase);
  const fases = Array.from({ length: 8 }, () => Math.random() * Math.PI * 2);
  const campana = (x: number, n: number) => Math.pow(Math.max(0, x), n);

  // El estiramiento vertical (la llama que sube y baja): no es una onda sino
  // una sucesión de tramos al azar, cada uno con su duración y su destino.
  // Casi siempre son temblores chicos; a veces la llama se queda quieta un
  // rato, a veces se estira de golpe y a veces se achica y tarda en volver.
  const azar = (a: number, b: number) => a + Math.random() * (b - a);
  const tramo = (): { dura: number; destino: number } => {
    const r = Math.random();
    if (r < 0.22) return { dura: azar(900, 2600), destino: azar(-0.01, 0.01) }; // calma
    if (r < 0.34) return { dura: azar(260, 700), destino: -azar(0.12, 0.28) }; // se achica
    if (r < 0.44) return { dura: azar(140, 380), destino: azar(0.05, 0.1) }; // se estira
    return { dura: azar(90, 520), destino: azar(-0.05, 0.04) }; // tiembla
  };
  let estiraDesde = 0;
  let estira = { inicio: 0, ...tramo() };
  const estiramiento = (ahora: number) => {
    let t = (ahora - estira.inicio) / estira.dura;
    if (t >= 1) {
      estiraDesde = estira.destino;
      // Después de achicarse, vuelve despacio.
      const siguiente = tramo();
      if (estiraDesde < -0.1 && siguiente.destino > estiraDesde) siguiente.dura += azar(300, 700);
      estira = { inicio: ahora, ...siguiente };
      t = 0;
    }
    const s = t * t * (3 - 2 * t);
    return estiraDesde + (estira.destino - estiraDesde) * s;
  };

  let visible = false;
  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(lienzo);
  let ultimo = 0;

  const paso = (ahora: number) => {
    requestAnimationFrame(paso);
    if (!visible || document.hidden || ahora - ultimo < 33) return;
    ultimo = ahora;
    const t = ahora / 1000;
    // La brisa: inclinación (px en la punta).
    const inclina = 5.5 * onda(t, 0.9, fases[0]) + 1.8 * onda(t, 2.3, fases[1]);
    // El arco (una sola curva) y la S (dos curvas opuestas). La S aparece en
    // tramos: crece, ondula un rato y se va, y la llama vuelve a quedar recta.
    const arco = 5.5 * onda(t, 1.7, fases[2]);
    const tramoS = campana(onda(t, 0.5, fases[3]), 1.5);
    const ese = 9 * tramoS * onda(t, 2.6, fases[4]);
    // Sube y baja a tramos irregulares; al achicarse, también se angosta un poco.
    const e = estiramiento(ahora);
    const alto = 1 + e;
    const ancho = 1 + Math.min(0, e) * 0.3 + 0.012 * onda(t, 6.1, fases[7]);
    const opacidad = 0.93 + 0.07 * onda(t, 9.7, fases[0]);
    dibujar(
      (u) => inclina * u * u + arco * Math.sin(Math.PI * u) * u + ese * Math.sin(2 * Math.PI * u) * Math.pow(u, 0.6),
      alto,
      ancho,
      opacidad,
    );
  };
  requestAnimationFrame(paso);
}
