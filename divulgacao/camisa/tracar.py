# Copia o escudo original (imagem) para desenho vetorial: escudo.svg
import cv2,numpy as np,potrace,os
D=os.path.dirname(os.path.abspath(__file__)); K=5
im=cv2.imread(D+'/escudo-original.jpg'); print(im.shape)
im=cv2.bilateralFilter(im,5,28,2)
b=cv2.resize(im,None,fx=K,fy=K,interpolation=cv2.INTER_CUBIC); b=cv2.GaussianBlur(b,(0,0),K*.5).astype(int)
B,G,R=b[...,0],b[...,1],b[...,2]
def ab(m,r): k=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,)*2); return cv2.morphologyEx(m.astype('uint8'),cv2.MORPH_OPEN,k)
def rec(m,r,v):  # tira o halo fino sem arredondar os cantos
    o=ab(m,int(r)); return (cv2.dilate(o,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*int(v)+1,)*2))>0)&m
def maior(m):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype('uint8')); return l==1+np.argmax(s[1:,2]*s[1:,3])
def limpa(m,a):
    n,l,s,_=cv2.connectedComponentsWithStats(m.astype('uint8'),connectivity=4); ok=np.r_[False,s[1:,4]>a*K*K]; return ok[l]
esc=(R+G+B)<3*150
quente=(R-B>70)&(R>120)
# silhueta: fundo branco ligado a borda
nb=(~((np.minimum(np.minimum(R,G),B)>140))).astype('uint8'); sil=maior(nb)
cont,_=cv2.findContours(sil.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE); S=np.zeros(sil.shape,'uint8'); cv2.drawContours(S,[max(cont,key=cv2.contourArea)],-1,1,-1); S=S>0
br=(np.minimum(np.minimum(R,G),B)>140)&S
lar=quente&(G<150)&S; am=quente&(G>=150)&S
lar=limpa(rec(lar,2.2*K,3.2*K),40); am=limpa(rec(am|(quente&S&~cv2.dilate(lar.astype('uint8'),np.ones((9*K,9*K))).astype(bool)),K,2*K),40)
ve=(G>78)&(G-R>22)&S&~br&~quente; ve=limpa(cv2.morphologyEx(rec(ve,2.4*K,3.4*K).astype('uint8'),cv2.MORPH_CLOSE,np.ones((6*K,6*K)))>0,30)&S&~br&~quente
br=limpa(br&~cv2.dilate((lar|am).astype('uint8'),np.ones((3,3))).astype(bool),12)
# o verde entra um pouco por baixo do branco vizinho (sem emenda)
ve2=(cv2.dilate(ve.astype('uint8'),np.ones((5*K,5*K)))>0)&cv2.dilate(br.astype('uint8'),np.ones((3*K,3*K))).astype(bool)|ve
cor=lambda m:'#%02X%02X%02X'%tuple(int(np.median(b[cv2.erode(m.astype('uint8'),np.ones((2*K,2*K)))>0][:,i])) for i in(2,1,0))
print({n:cor(m) for n,m in dict(verde=ve,am=am,lar=lar,br=br,esc=S&~br&~ve&~quente).items()})
def path(m):
    pl=potrace.Bitmap(~np.pad(m,1).astype(bool)).trace(turdsize=60,alphamax=.72,opttolerance=1.6); d=''; f=lambda p:f'{p.x/K:.2f} {p.y/K:.2f}'
    for c in pl:
        d+='M'+f(c.start_point)
        for s in c.segments: d+=('L'+f(s.c)+'L' if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' ')+f(s.end_point)
        d+='Z'
    return d
ys,xs=np.where(S); x0,x1,y0,y1=[v/K for v in(xs.min(),xs.max(),ys.min(),ys.max())]
g=''.join(f'<path fill="{c}" fill-rule="evenodd" d="{path(m)}"/>' for c,m in(('#123A20',S),('#2E7038',ve2),('#F26A2A',lar),('#F0C24A',am),('#FFFFFF',br)))
open(D+'/escudo.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0-2:.1f} {y0-2:.1f} {x1-x0+4:.1f} {y1-y0+4:.1f}">{g}</svg>'); print(x0,y0,x1,y1,len(g))
