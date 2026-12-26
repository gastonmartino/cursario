# Pinta un texto en aerosol (borde áspero, rocío, chorreados) para la pantalla
# del televisor de "En el inicio...". Uso:
#   python3 aerosol.py SedgwickAveDisplay-Regular.ttf televisor-grafiti.webp e8191a
# (la fuente, Sedgwick Ave Display, es OFL; los renglones van en el script).
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage
fuente, salida = sys.argv[1], sys.argv[2]
color = tuple(int(sys.argv[3][i:i+2],16) for i in (0,2,4)) if len(sys.argv)>3 else (214,28,26)
rng=np.random.default_rng(7)
W,H=2720,1264
renglones=[("Seamos todos",-3.5,0.86,0.05),("arrobados",2.0,0.97,0.0),("por la nube",-1.5,0.78,0.10)]
M=Image.new('L',(W,H),0)
alto_r=H/3.15
for i,(t,ang,ancho,dx) in enumerate(renglones):
    tam=400
    f=ImageFont.truetype(fuente,tam)
    bb=f.getbbox(t); w=bb[2]-bb[0]
    tam=int(tam*W*ancho/w); f=ImageFont.truetype(fuente,tam); bb=f.getbbox(t)
    hh=bb[3]-bb[1]
    if hh>alto_r*1.05: tam=int(tam*alto_r*1.05/hh); f=ImageFont.truetype(fuente,tam); bb=f.getbbox(t)
    capa=Image.new('L',(W,H),0); d=ImageDraw.Draw(capa)
    w=bb[2]-bb[0]; hh=bb[3]-bb[1]
    cx=W*(0.5+dx*(1 if i%2 else -1)); cy=H*(0.19+0.31*i)
    d.text((cx-w/2-bb[0],cy-hh/2-bb[1]),t,font=f,fill=255)
    capa=capa.rotate(ang,resample=Image.BICUBIC,center=(cx,cy))
    M=Image.fromarray(np.maximum(np.asarray(M),np.asarray(capa)))
m=np.asarray(M).astype(float)/255
# núcleo con borde áspero
ruido=ndimage.gaussian_filter(rng.normal(0,1,(H,W)),1.2)*0.55
nucleo=np.clip((ndimage.gaussian_filter(m,2.5)+ruido*0.25-0.45)*6,0,1)
# chorreados: desde el borde de abajo de las letras
borde=(m>0.5)&(np.roll(m,-3,axis=0)<0.5)
ys,xs=np.where(borde)
idx=rng.choice(len(ys),34,replace=False)
gotas=Image.new('L',(W,H),0); d=ImageDraw.Draw(gotas)
for k in idx:
    x,y=xs[k],ys[k]
    largo=rng.uniform(18,120)*(1 if rng.random()<0.75 else 2.2)
    ancho=rng.uniform(4,11)
    pasos=int(largo)
    for j in range(pasos):
        a=ancho*(1-0.35*j/pasos)
        xx=x+0.6*np.sin(j/23+k)
        d.ellipse([xx-a/2,y+j-a/2,xx+a/2,y+j+a/2],fill=255)
    b=ancho*rng.uniform(0.75,1.1)
    d.ellipse([x-b/2,y+largo-b/2,x+b/2,y+largo+b/2+2],fill=255)
g=ndimage.gaussian_filter(np.asarray(gotas).astype(float)/255,1)
# rocío: halo suave y moteado alrededor
halo=ndimage.gaussian_filter(m,16)
moteado=(rng.random((H,W))<halo*0.09).astype(float)
motas=ndimage.gaussian_filter(moteado,0.8)*2.2
rocio=np.clip(halo*0.22*(0.6+0.8*rng.random((H,W)))+motas,0,1)
# carga desigual de pintura
carga=np.clip(0.93+0.07*ndimage.gaussian_filter(rng.normal(0,1,(H,W)),40)*14,0.8,1)
a=np.clip(np.maximum(np.maximum(nucleo*carga,g*0.95),rocio*(1-nucleo)),0,1)
# más oscuro donde se acumula (chorreados y centro de los trazos)
osc=np.clip(g*0.35+ndimage.gaussian_filter(m,6)*0.12,0,0.45)
rgb=np.dstack([np.full((H,W),c)*(1-osc) for c in color])
img=Image.fromarray(np.dstack([rgb,a*255]).astype('uint8'),'RGBA').resize((1360,632),Image.LANCZOS)
img.save(salida,quality=92)
