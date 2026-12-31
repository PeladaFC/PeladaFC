# alonga so as pernas (da barra do short ao meiao); uso: python3 pernas.py entrada saida [px]
import sys, numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); h=a.shape[0]
y0,y1=860,1095                              # faixa esticada
ex=int(sys.argv[3]) if len(sys.argv)>3 else 48  # quanto cresce (px): 48 = corpo-5, 24 = corpo-6
t=np.arange(h+ex)
g=np.arange(h); peso=np.zeros(h); m=(g>=y0)&(g<y1); peso[m]=np.sin(np.pi*(g[m]-y0)/(y1-y0))**.5
dest=g+np.cumsum(peso)/peso.sum()*ex       # onde cada linha vai parar
src=np.interp(np.arange(h),dest,g)
i=np.floor(src).astype(int).clip(0,h-2); f=(src-i)[:,None,None]
Image.fromarray((a[i]*(1-f)+a[i+1]*f).round().astype('uint8')).save(sys.argv[2],quality=95)
