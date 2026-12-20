# Genera el GIF de la tarjeta de SOS (medios/portada-sos.gif): un recorte de
# la Deidad con la luz roja del teléfono y el glitch del ala en loop, la misma
# lógica que luz.ts y glitch.ts pero en cuadros fijos. Escribe
# portada-sos-nueva.gif en el directorio actual. Uso: python3 recursos/sos/portada-gif.py
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
rng=np.random.default_rng(11)
import os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')+'/'
img=np.array(Image.open(R+'recursos/sos/originales/cielo-deidad.webp').convert('RGB')).astype(np.float32)
H,W,_=img.shape
CX0,CY0,CX1,CY1=1560,144,2407,1283
OUT=(450,605)
# ---- luz
mk=np.array(Image.open(R+'public/curso01/subcursos/curso001/medios/carta/luz-telefono.mascara.webp').convert('RGBA'))[...,3].astype(np.float32)/255
M=np.zeros((H,W),np.float32); M[250:840,1820:2140]=mk[:590,:320]
ROJO=np.array([214,40,40],np.float32)/255; BR=np.array([150,18,22],np.float32)/255
def luz(base,v):
    a=(M*v)[...,None]; b=base/255
    t=b*(1-a)+b*ROJO*a
    s=1-(1-t)*(1-BR); a2=a*0.45
    return (t*(1-a2)+s*a2)*255
# ---- glitch
ZONA=[(2060,300),(2110,225),(2200,185),(2290,165),(2350,155),(2440,140),(2570,70),(2545,170),(2515,320),(2470,430),(2420,480),(2330,515),(2310,560),(2300,700),(2275,800),(2252,860),(2250,1000),(2262,1150),(2262,1300),(2252,1440),(2232,1510),(2120,1510),(2095,1450),(2060,1390),(2030,1310),(2010,1210),(1990,1090),(1995,960),(2040,860),(2125,800)]
z=Image.new('L',(W,H),0); ImageDraw.Draw(z).polygon(ZONA,fill=255); Z=np.array(z)>0
L=img@np.array([.299,.587,.114],np.float32)
rojo=img[...,0]-(img[...,1]+img[...,2])/2; azul=img[...,2]-(img[...,0]+img[...,1])/2
fig=np.clip((160-L)/60,0,1); fig[rojo>50]=1
peso=np.where(azul>40,0,np.maximum(fig,0.2))*Z
ys,xs=np.nonzero(peso>0.15)
plum=img[190:500,1390:1580][:, ::-1].copy()  # plumas espejadas
ph,pw=plum.shape[:2]
C=8
chica=img.reshape(H//C*0+H//C, C, W//C, C,3) if False else None
def punto():
    for _ in range(12):
        k=rng.integers(len(ys)); y,x=ys[k],xs[k]
        if peso[y,x]>rng.random()*0.4+0.15: return x,y
    return None
def glitch(base,i):
    o=base.copy()
    u=1.62
    for _ in range(round(2+i*9)):
        p=punto()
        if not p: continue
        x,y=p; al=int(rng.uniform(3,26)*u); x0=int(max(1990,x-rng.uniform(20,160)*u)); x1=int(min(2570,x+rng.uniform(40,220)*u))
        dx=int(rng.uniform(-1,1)*rng.uniform(6,40)*u*(0.5+i)); y1=min(H,y+al)
        o[y:y1,x0:x1]=np.roll(base[y:y1,x0:x1],dx,axis=1)
    for _ in range(round(3+i*18)):
        p=punto()
        if not p: continue
        x,y=p; lado=int(rng.integers(2,8))*C; an=lado*int(rng.integers(1,5)); bx,by=x//C*C,y//C*C
        blk=base[by:by+lado,bx:bx+an]
        if blk.size==0: continue
        hh,ww=blk.shape[:2]; hc,wc=max(1,hh//C),max(1,ww//C)
        sm=np.array(Image.fromarray(blk.astype(np.uint8)).resize((wc,hc),Image.BOX).resize((ww,hh),Image.NEAREST)).astype(np.float32)
        o[by:by+hh,bx:bx+ww]=sm
    for _ in range(round(i*10)):
        p=punto()
        if not p: continue
        x,y=p; bw=int(rng.uniform(14,70)*u); bh=int(rng.uniform(6,30)*u); sy=int(np.clip(y+rng.uniform(-120,120)*u,0,H-bh))
        seg=base[sy:sy+bh,x:x+bw]; o[y:y+seg.shape[0],x:x+seg.shape[1]]=seg[:H-y,:W-x]
    for _ in range(round(4+i*18)):
        p=punto()
        if not p or p[1]>800: continue
        x,y=p; bw=min(pw,int(rng.uniform(24,96)*u)); bh=min(ph,int(rng.uniform(12,48)*u))
        tx=min(pw-bw,x%pw); ty=min(ph-bh,y%ph); bx,by=x//C*C,y//C*C
        seg=plum[ty:ty+bh,tx:tx+bw]; o[by:by+seg.shape[0],bx:bx+seg.shape[1]]=seg[:H-by,:W-bx]
    for _ in range(round(1+i*9)):
        p=punto()
        if not p: continue
        x,y=p; lado=int(rng.integers(1,4))*C
        if rng.random()<0.6:
            o[y//C*C:y//C*C+lado, x//C*C:x//C*C+lado]=o[y//C*C:y//C*C+lado, x//C*C:x//C*C+lado]*0.15+np.array([rng.uniform(200,235),rng.uniform(20,45),35])*0.85
        else:
            w_=int(lado*rng.uniform(2,6)); h_=int(lado*rng.uniform(1,3))
            o[y:y+h_,x:x+w_]*=np.array([235,40,45])/255*0.85+0.15
    for _ in range(round(i*7)):
        p=punto()
        if not p: continue
        x,y=p; w_=int(rng.uniform(10,60)*u); h_=int(rng.uniform(4,24)*u); a=rng.uniform(0.35,0.75)
        o[y:y+h_,x:x+w_]*=(1-a)+a*np.array([20,16,22])/255
    return np.where(Z[...,None],o,base)
# ---- guion del loop (10 cuadros/s)
N=44
def env_luz(f):
    # sube 0-10, meseta 10-22 con parpadeo, baja 22-34, apagada 34-43
    if f<10: v=(f/10)**2*(3-2*f/10) if False else (lambda t:t*t*(3-2*t))(f/10)
    elif f<22: v=1
    elif f<34: v=1-(lambda t:t*t*(3-2*t))((f-22)/12)
    else: v=0
    return v*0.8*(rng.uniform(0.82,1) if v>0 else 0)
rafagas=[(3,12,0.9),(17,21,0.45),(27,36,1.0)]
def env_glitch(f):
    for a,b,p in rafagas:
        if a<=f<b:
            t=(f-a)/(b-a); e=t/0.2 if t<0.2 else 1-(t-0.2)/0.8
            return 0 if rng.random()<0.12 else p*e*rng.uniform(0.6,1)
    return 0
cuadros=[]
for f in range(N):
    b=luz(img,env_luz(f))
    gi=env_glitch(f)
    if gi>0.01: b=glitch(b,gi)
    c=np.clip(b[CY0:CY1,CX0:CX1],0,255).astype(np.uint8)
    cuadros.append(Image.fromarray(c).resize(OUT,Image.LANCZOS))
# paleta común
muestra=Image.new('RGB',(OUT[0],OUT[1]*4))
for k,f in enumerate([0,8,15,30]): muestra.paste(cuadros[f],(0,OUT[1]*k))
pal=muestra.quantize(colors=255,method=Image.Quantize.MEDIANCUT)
q=[c.quantize(palette=pal,dither=Image.Dither.NONE) for c in cuadros]
q[0].save('portada-sos-nueva.gif',save_all=True,append_images=q[1:],duration=100,loop=0,optimize=True,disposal=1)
import os; print(os.path.getsize('portada-sos-nueva.gif')//1024,'KB')
fil=Image.new('RGB',(OUT[0]*4,OUT[1]))
for k,f in enumerate([0,8,15,30]): fil.paste(cuadros[f],(OUT[0]*k,0))
fil.resize((OUT[0]*2,OUT[1]//2)).save('gif-cuadros.png')
