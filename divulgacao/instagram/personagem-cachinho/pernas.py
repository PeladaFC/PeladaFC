# alonga so as pernas (da barra do short ao meiao); uso: python3 pernas.py entrada saida
import sys, numpy as np
from PIL import Image
a=np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(float); h=a.shape[0]
y0,y1,ex=860,1095,48                       # faixa esticada e quanto cresce (px)
t=np.arange(h+ex)
g=np.arange(h); peso=np.zeros(h); m=(g>=y0)&(g<y1); peso[m]=np.sin(np.pi*(g[m]-y0)/(y1-y0))**.5
dest=g+np.cumsum(peso)/peso.sum()*ex       # onde cada linha vai parar
src=np.interp(np.arange(h),dest,g)
i=np.floor(src).astype(int).clip(0,h-2); f=(src-i)[:,None,None]
Image.fromarray((a[i]*(1-f)+a[i+1]*f).round().astype('uint8')).save(sys.argv[2],quality=95)
