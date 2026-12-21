// El prompt de DOS en la pantalla de la computadora-altar: tipea SOS (tras un >), lo
// deja un momento, lo borra y vuelve a empezar. Cada tecla tiene su propio
// tiempo, como alguien que tipea. Fuera de la vista se detiene; con
// prefers-reduced-motion, SOS queda escrito y quieto.

const TEXTO = 'SOS';
const azar = (min: number, max: number) => min + Math.random() * (max - min);

export function iniciarPrompt() {
  const prompt = document.querySelector<HTMLElement>('[data-sos-prompt]');
  const salida = prompt?.querySelector<HTMLElement>('[data-sos-prompt-texto]');
  if (!prompt || !salida) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    salida.textContent = TEXTO;
    return;
  }

  // Los pasos del ciclo: cuánto esperar y qué mostrar después.
  const pasos = (): Array<[number, string]> => [
    [azar(900, 1600), 'S'],
    [azar(140, 320), 'SO'],
    [azar(140, 320), 'SOS'],
    [azar(1600, 2400), 'SO'],
    [azar(70, 120), 'S'],
    [azar(70, 120), ''],
  ];
  let cola = pasos();
  let reloj = 0;
  let visible = false;

  const avanzar = () => {
    if (!visible) return;
    if (!cola.length) cola = pasos();
    const [espera, texto] = cola.shift()!;
    reloj = window.setTimeout(() => {
      salida.textContent = texto;
      avanzar();
    }, espera);
  };

  new IntersectionObserver(([entrada]) => {
    visible = entrada.isIntersecting;
    window.clearTimeout(reloj);
    if (visible) avanzar();
  }).observe(prompt);
}
