// El grafiti de la pantalla del televisor ("Seamos todos arrobados por la
// nube") es una señal que entra y sale: después del encendido la pantalla
// muestra solo las nubes; al rato el grafiti aparece con un glitch, se queda
// un tiempo y se va con otro glitch. El ciclo se repite sin fin y se pausa
// fuera de la pantalla. Con "reducir movimiento" (o sin JavaScript) el
// grafiti queda fijo, visible.
//
// El glitch (en un canvas, con la imagen del grafiti): el texto se parte en
// renglones finos, cada uno corrido de costado; algunos renglones se
// arrastran (una columna de píxeles estirada en una raya horizontal) y las
// letras pierden pedazos (cortes horizontales). Solo sobre el texto: el
// fondo queda limpio. La intensidad baja al entrar y sube al salir.
const azar = (a: number, b: number) => a + Math.random() * (b - a);
const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

export function iniciarGrafiti() {
  const tele = document.querySelector<HTMLElement>('[data-sos-tele]');
  const grafiti = tele?.querySelector<HTMLElement>('[data-sos-grafiti]');
  if (!tele || !grafiti || !grafiti.dataset.imagen || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const lienzo = document.createElement('canvas');
  lienzo.className = 'sos-tele-grafiti-lienzo';
  grafiti.append(lienzo);
  const ctx = lienzo.getContext('2d');
  if (!ctx) return;
  const imagen = new Image();
  imagen.src = grafiti.dataset.imagen;
  const pantalla = tele.querySelector<HTMLElement>('.sos-tele-imagen');
  grafiti.dataset.oculto = '';

  let visible = true;
  new IntersectionObserver((e) => { visible = e.some((x) => x.isIntersecting); }).observe(tele);
  const enPantalla = async () => { while (!visible) await esperar(300); };

  // Un cuadro: "fuerza" de 0 (el texto entero) a 1 (casi deshecho).
  function cuadro(fuerza: number) {
    const W = lienzo.width, H = lienzo.height;
    ctx!.clearRect(0, 0, W, H);
    // Renglones corridos; de vez en cuando, uno grande.
    let y = 0;
    while (y < H) {
      const alto = Math.round(azar(2, 6 + 22 * (1 - fuerza)) * (Math.random() < 0.15 ? 3 : 1));
      const quieto = Math.random() > 0.45 + fuerza * 0.55;
      const dx = quieto ? 0 : azar(-1, 1) * (Math.random() < 0.18 ? 220 : 45) * (0.3 + fuerza);
      if (Math.random() > fuerza * 0.6) ctx!.drawImage(imagen, 0, y, W, alto, dx, y, W, alto);
      y += alto;
    }
    // Arrastres: una columna de un renglón, estirada en una raya.
    const rayas = Math.round(25 + 110 * fuerza);
    for (let i = 0; i < rayas; i++) {
      const ry = Math.round(azar(0, H)), ra = Math.round(azar(1, 7));
      const rx = Math.round(azar(0, W - 4)), largo = azar(40, 480) * (0.5 + fuerza);
      ctx!.drawImage(imagen, rx, ry, 2, ra, rx + (Math.random() < 0.5 ? -largo : 0), ry, largo, ra);
    }
    // Pedazos que faltan: cortes horizontales, solo sobre lo pintado.
    ctx!.globalCompositeOperation = 'destination-out';
    const cortes = Math.round(120 + 760 * fuerza);
    for (let i = 0; i < cortes; i++) {
      ctx!.fillRect(azar(0, W), azar(0, H), azar(8, 110), azar(1, 5 + 9 * fuerza));
    }
    ctx!.globalCompositeOperation = 'source-over';
    if (pantalla) pantalla.style.transform = Math.random() < 0.35 * fuerza ? `translateX(${azar(-0.4, 0.4).toFixed(2)}cqw)` : '';
  }

  // Entrar (la fuerza baja de 1 a 0) o salir (sube), en menos de 1 s, con
  // cuadros de 55 a 100 ms; la fuerza tiembla un poco de cuadro a cuadro.
  async function glitch(entra: boolean) {
    if (!imagen.complete) await imagen.decode().catch(() => {});
    lienzo.width = imagen.naturalWidth || 1360;
    lienzo.height = imagen.naturalHeight || 632;
    grafiti.dataset.glitch = '';
    delete grafiti.dataset.oculto;
    const cuadros = Math.round(azar(8, 12));
    for (let i = 0; i <= cuadros; i++) {
      const avance = i / cuadros;
      const base = entra ? 1 - avance : avance;
      cuadro(Math.min(1, Math.max(0.12, base + azar(-0.1, 0.2))));
      await esperar(azar(55, 100));
    }
    delete grafiti.dataset.glitch;
    if (pantalla) pantalla.style.transform = '';
    if (!entra) grafiti.dataset.oculto = '';
  }

  const ciclo = async () => {
    await esperar(azar(1500, 2800));
    for (;;) {
      await enPantalla();
      await glitch(true);
      await esperar(azar(3500, 5500));
      await enPantalla();
      await glitch(false);
      await esperar(azar(2500, 5000));
    }
  };
  // Arranca después del encendido; si ya pasó (o no hubo), enseguida.
  if (tele.dataset.apagado !== undefined || tele.classList.contains('sos-tele-encendiendo')) {
    tele.addEventListener('sos-tele-encendida', () => ciclo(), { once: true });
  } else ciclo();
}
