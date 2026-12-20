// La luz roja del teléfono: la mitad de la cara, el pelo, el hombro y el brazo
// que sostiene el teléfono se tiñen de rojo, como si la pantalla los
// iluminara, y después vuelven a la normalidad.
//
// Son dos capas sobre la lámina, recortadas por la misma máscara
// (luz-telefono.mascara.webp, que ya trae la caída de la luz desde el
// teléfono): un rojo en multiply (tiñe los claros y deja los negros) y un rojo
// oscuro en screen (levanta apenas las sombras, como una luz). Este script solo
// mueve su opacidad: pulsos con subida, meseta y bajada de duración distinta
// cada vez, un parpadeo leve mientras dura (lo que cambia en la pantalla) y,
// a veces, un destello doble.
const BRILLO = 0.45; // la capa en screen, relativa al tinte

export function iniciarLuz(): void {
  const tinte = document.querySelector<HTMLElement>('.sos-luz-tinte');
  const brillo = document.querySelector<HTMLElement>('.sos-luz-brillo');
  if (!tinte || !brillo) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const azar = (a: number, b: number) => a + Math.random() * (b - a);
  const suave = (t: number) => t * t * (3 - 2 * t);

  interface Pulso { inicio: number; sube: number; meseta: number; baja: number; pico: number; doble: boolean }
  let pulso: Pulso | null = null;
  let proximo = performance.now() + azar(800, 2500);
  let visible = true;
  let parpadeo = 1;
  let proximoParpadeo = 0;

  new IntersectionObserver(([entrada]) => { visible = entrada.isIntersecting; }).observe(tinte);

  const aplicar = (v: number) => {
    tinte.style.opacity = v.toFixed(3);
    brillo.style.opacity = (v * BRILLO).toFixed(3);
  };

  const nuevoPulso = (ahora: number): Pulso => {
    const largo = Math.random() < 0.35;
    return {
      inicio: ahora,
      sube: azar(250, largo ? 1800 : 900),
      meseta: largo ? azar(1500, 4000) : azar(150, 1200),
      baja: azar(700, largo ? 3000 : 1600),
      pico: azar(0.35, 0.65),
      doble: Math.random() < 0.25,
    };
  };

  const paso = (ahora: number) => {
    requestAnimationFrame(paso);
    if (!visible || document.hidden) return;
    if (!pulso && ahora >= proximo) pulso = nuevoPulso(ahora);
    if (!pulso) return;

    const t = ahora - pulso.inicio;
    const { sube, meseta, baja, pico } = pulso;
    let v: number;
    if (t < sube) v = suave(t / sube);
    else if (t < sube + meseta) v = 1;
    else if (t < sube + meseta + baja) v = 1 - suave((t - sube - meseta) / baja);
    else {
      pulso = null;
      aplicar(0);
      proximo = ahora + azar(1200, 5500);
      return;
    }
    // El destello doble: un apagón corto en medio de la subida.
    if (pulso.doble && t > sube * 0.45 && t < sube * 0.45 + 120) v *= 0.25;
    // Un parpadeo leve, a saltos, mientras la pantalla está encendida.
    if (ahora >= proximoParpadeo) {
      parpadeo = azar(0.82, 1);
      proximoParpadeo = ahora + azar(60, 240);
    }
    aplicar(v * pico * parpadeo);
  };
  requestAnimationFrame(paso);
}
