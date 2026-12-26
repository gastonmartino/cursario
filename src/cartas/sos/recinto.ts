// El plano del recinto (Recinto.astro) y el índice de las tres pantallas:
//   - cada ofrenda que llega al alfolí suma uno a su contador;
//   - al pasar el puntero por una pantalla (en el plano o en el índice) se
//     destacan las dos;
//   - las animaciones del plano (SMIL) se pausan fuera de la pantalla y no
//     corren con "reducir movimiento".
export function iniciarRecinto() {
  const plano = document.querySelector<SVGSVGElement>('[data-sos-recinto]');
  if (!plano) return;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (quieto) plano.pauseAnimations();
  else {
    new IntersectionObserver((e) => {
      if (e.some((x) => x.isIntersecting)) plano.unpauseAnimations();
      else plano.pauseAnimations();
    }).observe(plano);
    const contador = plano.querySelector('[data-sos-contador]');
    let cuenta = Number(contador?.textContent) || 0;
    plano.querySelector('[data-sos-ofrenda]')?.addEventListener('repeatEvent', () => {
      cuenta += 1;
      if (contador) contador.textContent = String(cuenta).padStart(6, '0');
    });
  }

  // Plano e índice, unidos por data-pantalla.
  const todos = [...document.querySelectorAll<Element>('.sos-veneracion [data-pantalla]')];
  const marcar = (id: string | null) => {
    for (const el of todos) el.classList.toggle('sos-destacada', id !== null && el.getAttribute('data-pantalla') === id);
  };
  for (const el of todos) {
    el.addEventListener('pointerenter', () => marcar(el.getAttribute('data-pantalla')));
    el.addEventListener('pointerleave', () => marcar(null));
  }
}
