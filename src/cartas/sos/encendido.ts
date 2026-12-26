// El encendido del televisor de "En el inicio...": cuando la sección entra
// en la pantalla, el tubo se prende como un televisor viejo (un punto de luz
// que se estira en una línea y se abre hasta llenar la pantalla, con un
// destello). Una sola vez por visita. Sin JavaScript, o con "reducir
// movimiento", la pantalla ya está encendida: el estado apagado lo pone este
// script (data-apagado) y los estilos lo animan solo sin "reducir movimiento".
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
    }, 450);
  }, { threshold: 0.55 });
  observador.observe(tele);
}
