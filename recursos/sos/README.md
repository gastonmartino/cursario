# Recursos de la carta SOS

Material de trabajo de la carta de *Siervos del Obnubilante Scrolling*
(`src/cartas/sos/`). Esta carpeta no se publica: está fuera de `public/`.

- `originales/`: las imágenes tal como llegaron (grabados de la Nube, el
  Siervo, el Alfolí y las Escrituras) y el logo en vector (`logo-nube.svg`,
  un solo trazo, del archivo de Figma de la obra).
- `originales/cielo-deidad.webp`: la lámina de la cabecera (la Deidad en el
  cielo, armada en el archivo de Figma de la obra, frame IMAGEN_DEIDAD). La
  carta usa dos copias en `public/…/medios/carta/`: `cielo-deidad-2598.webp`
  y `cielo-deidad-1600.webp` (WebP, calidad 80).
- `tinta.py`: separa un grabado (tinta negra sobre fondo blanco) en dos capas
  con transparencia, que la carta pinta con el color que quiera:
  - `nombre.tinta.webp`: la tinta (más opaca cuanto más oscura);
  - `nombre.silueta.webp`: la forma de la figura (el papel debajo de la tinta).

  Uso (con Pillow y NumPy):

      python3 recursos/sos/tinta.py recursos/sos/originales/escrituras-libro.webp \
        public/curso01/subcursos/curso001/medios/carta/escrituras-libro 780,0,1536,1024

  El tercer argumento, opcional, recorta la imagen (x0,y0,x1,y1; "-" para no
  recortar); el cuarto, también opcional, la lleva a ese ancho.

- `originales/computadora-altar.webp`: la computadora-altar de la Escritura,
  tal como llegó. `originales/computadora-altar-sin-logo.webp` es la misma sin
  el logo de la Nube dentro del círculo rojo (borrado con inpainting). De esa
  salen `carta/computadora-altar-1230.webp` y `-820.webp`, a color: la carta
  la muestra con mix-blend-mode multiply, así el blanco toma el papel.

- `carta/computadora-altar-nubes.webp`: el círculo de nubes del glitch del
  altar (glitch-altar.ts). Es el cielo de `cielo-deidad.webp` (recorte
  560,40–1160,678) llevado a 508 × 540 px, con alfa: el círculo rojo de la
  imagen (centro 927,258; radio 254, en la de 1230 px, que abajo crece hasta
  284 para tapar el borde irregular del rojo) menos lo que tapa el monitor.

- `carta/computadora-altar-llama.webp` y `-llama-parche.webp`: la llama de la
  vela, separada para animarla (caja 88,630–184,766 de la imagen de 1230 px).
  La llama es la tinta de esa zona con alfa por oscuridad; el parche, la misma
  caja con la llama pintada de blanco (tapa la llama de la imagen).

- `originales/televisor.webp` y `originales/textura-oscura.webp`: el
  televisor de pantalla rota y la textura grunge de la sección "En el
  principio...". De la textura sale `carta/inicio-fondo.webp`. Del televisor:
  - `carta/televisor-marco.webp`: el marco, recortado (x 110–1560,
    y 100–845) y con la pantalla hueca (x 158–1514, y 146–774), con el led
    apagado (el rojo, oscurecido);
  - `carta/televisor-led.webp`: solo la luz del led (x 770–895, y 796–840),
    que la carta prende y apaga;
  - `carta/televisor-grietas.webp`: solo las grietas del vidrio de la pantalla
    (x 156–1516, y 144–776), sacadas de la imagen: las líneas oscuras (lo que
    queda bastante más oscuro que la mediana de su entorno, en trazos largos)
    en negro, y sus brillos en blanco, cada uno con su alfa. Debajo se ve "La
    Nube" en vivo (el shader de la Figura 3).
  - `originales/logo-nube.svg`: el logo de la nube; su trazo va en la carta,
    en la esquina de la pantalla, cromado como el de un videoclub y girando;
  - `carta/televisor-grafiti.webp`: "Seamos todos arrobados por la nube" en
    aerosol rojo, de `originales/grafiti-aerosol.webp` (sobre blanco): el
    blanco pasa a transparente (el alfa sale de cuánto le falta al verde y al
    azul para ser blanco, y el color se despeja de ese blanco), recortado y
    centrado en el tamaño de la pantalla (1360 × 632, con 3 % de margen). La
    carta lo pone debajo de las grietas, como algo que el televisor
    reproduce: entra y sale con un glitch, en un ciclo sin fin (ver
    src/cartas/sos/grafiti.ts).

- `carta/veneracion-nube.webp`: "La Nube" del plano del recinto (La
  Veneración de la Pantalla), recortada de `medios/sos-003.jpg` (x 170–845,
  y 85–430) y llevada en perspectiva a la pared izquierda del plano (el
  cuadrilátero 0,0 · 222,67 · 222,281 · 0,400, a 3×). La silueta del siervo
  del plano está calcada de `medios/sos-002.jpg` (el boceto de la Figura 1).

- `medios/miniatura.jpg` (600 × 600): la pantalla del televisor de "En el
  principio...", sin el marco y en cuadrado: las nubes del shader, el
  grafiti, las líneas del tubo, el polvo y las grietas (agrandadas, con el
  golpe arriba a la derecha). Se capturó de la página con Playwright,
  restilando la pantalla (sin el logo ni la cita) a 1200 px y achicándola.
