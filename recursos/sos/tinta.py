# Separa un grabado (tinta negra sobre fondo blanco) en dos capas con alfa:
#   tinta:   la tinta (alfa = oscuridad), para pintarla de cualquier color;
#   silueta: la forma de la figura (todo lo que no es el fondo blanco que
#            toca el borde), para el papel debajo de la tinta.
# uso: tinta.py origen salida-base [recorte x0,y0,x1,y1] [ancho]
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageOps
import numpy as np
origen, base = sys.argv[1], sys.argv[2]
im = Image.open(origen).convert('L')
if len(sys.argv) > 3 and sys.argv[3] != '-':
    im = im.crop(tuple(int(v) for v in sys.argv[3].split(',')))
ancho = int(sys.argv[4]) if len(sys.argv) > 4 else None
if ancho and ancho != im.width:
    im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
a = np.asarray(im).astype(np.float32)
# Tinta: niveles (blanco >= 225 transparente, negro <= 40 opaco).
tinta = np.clip((225 - a) / (225 - 40), 0, 1)
# Silueta: relleno desde el borde sobre el fondo casi blanco.
fondo = Image.fromarray(((a > 232) * 255).astype(np.uint8))
fondo = fondo.filter(ImageFilter.MinFilter(3))  # cierra poros finos del grabado
w, h = fondo.size
for x in range(0, w, 7):
    for y in (0, h - 1):
        if fondo.getpixel((x, y)) == 255: ImageDraw.floodfill(fondo, (x, y), 128)
for y in range(0, h, 7):
    for x in (0, w - 1):
        if fondo.getpixel((x, y)) == 255: ImageDraw.floodfill(fondo, (x, y), 128)
f = np.asarray(fondo)
silueta = Image.fromarray(((f != 128) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
negro = Image.new('L', im.size, 0)
Image.merge('LA', (negro, Image.fromarray((tinta * 255).astype(np.uint8)))).save(base + '.tinta.webp', quality=88, alpha_quality=55, method=6)
Image.merge('LA', (negro, silueta)).save(base + '.silueta.webp', quality=80, method=6)
print(base, im.size)
