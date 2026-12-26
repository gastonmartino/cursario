// El grafiti de la pantalla del televisor ("Seamos todos arrobados por la
// nube") es una señal que entra y sale: después del encendido la pantalla
// muestra solo las nubes; al rato el grafiti aparece con un glitch (franjas
// corridas, color separado, cortes), se queda un tiempo y se va con otro
// glitch. El ciclo se repite sin fin y se pausa fuera de la pantalla. Con
// "reducir movimiento" (o sin JavaScript) el grafiti queda fijo, visible.
const FRANJAS = 7;
const azar = (a: number, b: number) => a + Math.random() * (b - a);
const esperar = (ms: number) => new Promise<void>((listo) => setTimeout(listo, ms));

export function iniciarGrafiti() {
  const tele = document.querySelector<HTMLElement>('[data-sos-tele]');
  const grafiti = tele?.querySelector<HTMLElement>('[data-sos-grafiti]');
  if (!tele || !grafiti || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Copias del grafiti, cada una para una franja del glitch.
  const franjas = Array.from({ length: FRANJAS }, () => {
    const franja = document.createElement('span');
    franja.className = 'sos-tele-grafiti-franja';
    grafiti.append(franja);
    return franja;
  });
  const imagen = tele.querySelector<HTMLElement>('.sos-tele-imagen');
  grafiti.dataset.oculto = '';

  let visible = true;
  new IntersectionObserver((e) => { visible = e.some((x) => x.isIntersecting); }).observe(tele);
  const enPantalla = async () => { while (!visible) await esperar(300); };

  // Un cuadro del glitch: el alto, en franjas al azar; cada una corrida, a
  // veces con el color separado, y visible con la probabilidad "presencia".
  function cuadro(presencia: number, fuerza: number) {
    const cortes = [0, ...Array.from({ length: FRANJAS - 1 }, () => Math.random() * 100).sort((a, b) => a - b), 100];
    franjas.forEach((franja, i) => {
      const se = Math.random() < presencia;
      franja.style.clipPath = `inset(${cortes[i].toFixed(1)}% 0 ${(100 - cortes[i + 1]).toFixed(1)}% 0)`;
      franja.style.transform = `translateX(${(azar(-1, 1) * fuerza * 4).toFixed(2)}cqw)`;
      franja.style.opacity = se ? String(azar(0.6, 1)) : '0';
      const color = Math.random();
      franja.style.filter = color < 0.2 ? 'hue-rotate(170deg) saturate(1.6)' : color < 0.35 ? 'grayscale(1) brightness(2.2)' : '';
    });
    if (imagen) {
      imagen.style.transform = Math.random() < 0.5 ? `translateX(${(azar(-1, 1) * fuerza * 0.6).toFixed(2)}cqw)` : '';
      imagen.style.filter = Math.random() < 0.4 ? `brightness(${azar(1.1, 1.6).toFixed(2)}) contrast(1.2)` : '';
    }
  }
  function quieto(mostrar: boolean) {
    franjas.forEach((franja) => {
      franja.style.clipPath = franja.style.transform = franja.style.filter = '';
      franja.style.opacity = '';
    });
    if (imagen) imagen.style.transform = imagen.style.filter = '';
    if (mostrar) delete grafiti.dataset.oculto;
    else grafiti.dataset.oculto = '';
  }
  // Entrar (de 0 a 1) o salir (de 1 a 0), en cuadros de 50 a 110 ms.
  async function glitch(entra: boolean) {
    delete grafiti.dataset.oculto;
    grafiti.dataset.glitch = '';
    const cuadros = Math.round(azar(6, 11));
    for (let i = 0; i < cuadros; i++) {
      const avance = (i + 1) / cuadros;
      cuadro(entra ? avance * 0.9 : 1 - avance * 0.9, 0.4 + Math.random() * (1 - Math.abs(avance - 0.5)));
      await esperar(azar(50, 110));
    }
    delete grafiti.dataset.glitch;
    quieto(entra);
  }

  const ciclo = async () => {
    await esperar(azar(1500, 2800));
    for (;;) {
      await enPantalla();
      await glitch(true);
      await esperar(azar(3000, 5000));
      await enPantalla();
      await glitch(false);
      await esperar(azar(2500, 5500));
    }
  };
  // Arranca después del encendido; si ya pasó (o no hubo), enseguida.
  if (tele.dataset.apagado !== undefined || tele.classList.contains('sos-tele-encendiendo')) {
    tele.addEventListener('sos-tele-encendida', () => ciclo(), { once: true });
  } else ciclo();
}
