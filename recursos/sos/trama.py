# Trama de semitono (puntos a 45°) y grano sobre una foto en grises, como la
# figura de la portada. Sólo en los medios tonos: blancos y negros quedan.
# uso: trama.py origen salida mezcla(0-1) [paso en px]
import sys, numpy as np
from PIL import Image
from scipy import ndimage
im=Image.open(sys.argv[1]).convert('L'); g=np.asarray(im).astype(np.float32)/255
h,w=g.shape; y,x=np.mgrid[0:h,0:w].astype(np.float32)
P=float(sys.argv[4]) if len(sys.argv)>4 else 5.0; a=np.deg2rad(45)
u=(x*np.cos(a)+y*np.sin(a))/P; v=(-x*np.sin(a)+y*np.cos(a))/P
# punto: distancia al centro de celda; umbral según oscuridad
d=np.sqrt((u-np.round(u))**2+(v-np.round(v))**2)/0.7071
gs=ndimage.gaussian_filter(g,1.2)
tr=(d>np.sqrt(np.clip(1-gs,0,1))).astype(np.float32)  # 1 papel, 0 tinta
mezcla=float(sys.argv[3])
# trama sólo en medios tonos: no tocar blancos puros ni negros
peso=mezcla*np.clip((gs-0.12)/0.2,0,1)*np.clip((0.93-gs)/0.15,0,1)
out=g*(1-peso)+tr*peso
rng=np.random.default_rng(3); out=np.clip(out+rng.normal(0,0.03,out.shape)*(out<0.9),0,1)
Image.fromarray((out*255).astype(np.uint8)).save(sys.argv[2])
