// El encendido del televisor de "En el principio...": cuando la sección entra
// en la pantalla, el tubo se prende como un televisor viejo (un punto de luz
// que se estira en una línea y se abre hasta llenar la pantalla, con un
// destello). Una sola vez por visita. Sin JavaScript, o con "reducir
// movimiento", la pantalla ya está encendida: el estado apagado lo pone este
// script (data-apagado) y los estilos lo animan solo sin "reducir movimiento".
// Al terminar avisa con el evento "sos-tele-encendida" (lo espera grafiti.ts).
export const DURACION_ENCENDIDO = 2300; // ms, como la animación de sos.css
export function iniciarEncendido() {
  const tele = document.querySelector<HTMLElement>('[data-sos-tele]');
  if (!tele || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  tele.dataset.apagado = '';
  const observador = new IntersectionObserver((entradas) => {
    if (!entradas.some((e) => e.isIntersecting)) return;
    observador.disconnect();
    // Un instante a oscuras antes de prenderse.
    setTimeout(() => {
      delete tele.dataset.apagado;
      tele.classList.add('sos-tele-encendiendo');
      setTimeout(() => {
        // Sin la animación ya terminada (su último cuadro taparía los
        // filtros del glitch del grafiti).
        tele.classList.remove('sos-tele-encendiendo');
        tele.dispatchEvent(new CustomEvent('sos-tele-encendida'));
      }, DURACION_ENCENDIDO);
    }, 600);
  }, { threshold: 0.55 });
  observador.observe(tele);
}
