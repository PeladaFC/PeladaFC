# logo original do app (PFC) copiada do icone para vetor: logo-app.svg (com o quadrado) e so as marcas
import cv2,numpy as np,potrace,os
A=os.path.dirname(os.path.abspath(__file__)); im=cv2.resize(cv2.imread(A+'/../../icon-512-maskable.png')[...,:3],(4096,4096),interpolation=cv2.INTER_CUBIC).astype(int)
b,g,r=im[...,0],im[...,1],im[...,2]; K=8
def tra(m,cor):
    m=cv2.morphologyEx(cv2.GaussianBlur(m.astype('uint8')*255,(0,0),5),cv2.MORPH_OPEN,np.ones((21,21)))>127; d=''
    f=lambda p:f'{p.x/K:.2f} {p.y/K:.2f}'
    for c in potrace.Bitmap(~m).trace(turdsize=800,alphamax=1.0,opttolerance=.6):
        d+='M'+f(c.start_point)+''.join(('L'+f(s.c)+'L'+f(s.end_point)) if s.is_corner else 'C'+f(s.c1)+' '+f(s.c2)+' '+f(s.end_point) for s in c.segments)+'Z'
    return f'<path d="{d}" fill="{cor}" fill-rule="evenodd"/>'
ys,xs=np.where((b>185)&(g>200)&(r>200)); cx,cy=(xs.min()+xs.max())/2/K,(ys.min()+ys.max())/2/K; ra=(xs.max()-xs.min()+1)/2/K
yy,xx=np.mgrid[:4096,:4096]; dentro=(xx/K-cx)**2+(yy/K-cy)**2<(ra*.8)**2
MARCA=f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{ra:.2f}" fill="#fff"/>'+tra(dentro&(g<120),'#0F1F17')+tra((r>170)&(g>140)&(b<120),'#F2C12E')+tra((r>170)&(g<=140)&(b<110),'#F0662A')
t=lambda y:'#%02X%02X%02X'%tuple(np.median(im[y-20:y+20].reshape(-1,3),0).astype(int)[::-1])
QUAD=f'<defs><linearGradient id="lq" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{t(60)}"/><stop offset="1" stop-color="{t(4030)}"/></linearGradient><clipPath id="lc"><rect width="512" height="512" rx="112"/></clipPath></defs><rect width="512" height="512" rx="112" fill="url(#lq)"/><g clip-path="url(#lc)" stroke="#fff" stroke-opacity=".09" stroke-width="16">'+''.join(f'<path d="M{x} 512L{x+512} 0"/>' for x in range(-512,560,64))+'</g>'
if __name__=='__main__': open(A+'/logo-app.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{QUAD}{MARCA}</svg>'); print(len(MARCA),cx,cy,ra)
