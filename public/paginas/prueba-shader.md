---
titulo: Prueba de shaders
subtitulo: Página de prueba (no enlazada)
codigo: PRUEBA
etiqueta: SHADERS
color: #0038A8
descripcion: Página de prueba del soporte de fragment shaders en las páginas editoriales.
indexar: no
generadores: seguidores, scroll
shader-nubes: u_seguidores = 0
shader-agitadas: u_seguidores = seguidores.cantidad; u_imagenSeguidores = seguidores.lista; u_intensidadFondo = seguidores.actividad
shader-incentivo: u_pixelSize = scroll.pixel; u_blurAmount = scroll.desenfoque
---
# Prueba de shaders

Página de prueba, sin enlaces desde el sitio. El primer shader usa una textura y el puntero: moverlo sobre la imagen genera ondas.

![Ondas sobre el plano del Arroyo del Rey](/paginas/prueba-shader/ondas.frag) *Ondas: textura y puntero.*

El segundo es un degradé animado, en formato cuadrado.

![Degradé animado](/paginas/prueba-shader/degrade.frag "1:1") *Degradé: solo u_time y u_resolution.*

Los dos últimos son la pantalla-nube de *Siervos del Obnubilante Scrolling*, el mismo shader en dos instancias. En la primera no hay seguidores: solo el cielo y las nubes. El puntero corre las nubes.

![Pantalla-nube sin seguidores](/paginas/prueba-shader/pantalla-nube.frag "nubes") *Pantalla-nube: el cielo, sin seguidores.*

En la segunda, el generador *seguidores* hace aparecer hasta cuatro seguidores, que recorren el cielo rebotando en los bordes y a veces se enloquecen. Cuanto más se mueven, más se enciende el cielo.

![Pantalla-nube con seguidores](/paginas/prueba-shader/pantalla-nube.frag "agitadas") *Pantalla-nube: los seguidores y su actividad.*

El último es la pantalla-alfolí, también de *Siervos del Obnubilante Scrolling*: el alfolí, dibujado con *ray marching*. Sin el puntero, la cámara lo rodea de un lado a otro; con el puntero, a lo ancho se gira a su alrededor y a lo alto se lo mira desde más arriba o más abajo. Al sacar el puntero, el vaivén se retoma desde donde quedó la cámara.

![Pantalla-alfolí de Siervos del Obnubilante Scrolling](/paginas/prueba-shader/pantalla-alfoli.frag) *Pantalla-alfolí.*

El incentivo, también de *Siervos del Obnubilante Scrolling*, es lo que ve el siervo en la pantalla de su celular. El generador *scroll* simula su scroll, a tirones: cada tirón despixela la imagen, pero también la desenfoca, así que nunca llega a verse; cuando está por verse, todo vuelve a empezar.

![Incentivo de Siervos del Obnubilante Scrolling](/paginas/prueba-shader/incentivo.frag "9:16 incentivo") *Incentivo.*
