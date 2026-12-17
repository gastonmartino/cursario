# Separa un grabado recortado (tinta negra sobre papel crema, recortado sobre
# un fondo blanco neutro) en dos capas con transparencia:
#   tinta:   la tinta (alfa = oscuridad), para pintarla de cualquier color;
#   silueta: el recorte (la figura con su papel), para el papel bajo la tinta.
# El fondo es el blanco neutro (sin el tinte cálido del papel): el que toca el
# borde de la imagen y también los huecos grandes encerrados por la figura
# (entre las alas, por ejemplo). Los puntitos blancos sueltos dentro de la
# figura quedan como papel.
#
# uso: tinta.py origen salida-base [recorte x0,y0,x1,y1 | -] [ancho]
# Necesita Pillow, NumPy y SciPy.
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

origen, base = sys.argv[1], sys.argv[2]
im = Image.open(origen).convert('RGB')
if len(sys.argv) > 3 and sys.argv[3] != '-':
    im = im.crop(tuple(int(v) for v in sys.argv[3].split(',')))
ancho = int(sys.argv[4]) if len(sys.argv) > 4 else None
if ancho and ancho != im.width:
    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)

rgb = np.asarray(im).astype(np.int16)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
gris = np.asarray(im.convert('L')).astype(np.float32)

# Tinta: niveles (claro >= 225 transparente, oscuro <= 40 opaco).
tinta = np.clip((225 - gris) / (225 - 40), 0, 1)

# Fondo: blanco y neutro.
blanco = (r >= 243) & (g >= 243) & (b >= 243) & ((r - b) <= 5)
# (Fuera de la imagen también es fondo: sin eso, el borde quedaría como figura.)
blanco = ndimage.binary_opening(blanco, iterations=1, border_value=1)
etiquetas, cantidad = ndimage.label(blanco, structure=np.ones((3, 3)))
areas = ndimage.sum(blanco, etiquetas, range(1, cantidad + 1))
bordes = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))) - {0}
minimo = 0.003 * blanco.size  # un hueco encerrado cuenta como fondo desde este tamaño
es_fondo = np.zeros(cantidad + 1, bool)
for i, area in enumerate(areas, start=1):
    es_fondo[i] = i in bordes or area >= minimo
fondo = es_fondo[etiquetas]
# Lo que es fondo se cierra un poco (sin poros), y la figura no conserva islas
# diminutas sueltas.
figura = ~ndimage.binary_closing(fondo, iterations=1, border_value=1)
etiquetas_f, cantidad_f = ndimage.label(figura)
if cantidad_f:
    areas_f = ndimage.sum(figura, etiquetas_f, range(1, cantidad_f + 1))
    figura = np.isin(etiquetas_f, np.nonzero(areas_f >= 60)[0] + 1)
silueta = Image.fromarray((figura * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.7))
# La tinta no se sale del recorte.
tinta = tinta * (np.asarray(silueta).astype(np.float32) / 255)

negro = Image.new('L', im.size, 0)
Image.merge('LA', (negro, Image.fromarray((tinta * 255).astype(np.uint8)))).save(base + '.tinta.webp', quality=88, alpha_quality=55, method=6)
Image.merge('LA', (negro, silueta)).save(base + '.silueta.webp', quality=80, method=6)
print(base, im.size, f'fondo {fondo.mean():.0%}')
