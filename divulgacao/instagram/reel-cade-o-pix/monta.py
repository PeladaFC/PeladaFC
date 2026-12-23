# 2) cortes, zoom, "DEVE R$ 60" e legendas (lista C = cena, inicio, fim, zoom, centro, falas). Sem argumento gera dialogo.mp4; com numeros de quadro gera fotos de teste
import cv2,numpy as np,subprocess,sys,os
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H,FPS=1080,1920,24
def fonte(s,it=True):
    f=ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/roboto/Roboto%s[wdth,wght].ttf'%('-Italic' if it else ''),s)
    ax=f.get_variation_axes();f.set_variation_by_axes([900 if (a.get('name') or b'') in(b'Weight','Weight') or a['maximum']>=900 else 75 for a in ax]);return f
def leg(t,cor):
    f=fonte(150);im=Image.new('RGBA',(1400,300));d=ImageDraw.Draw(im);b=d.textbbox((700,150),t,font=f,anchor='mm',stroke_width=16)
    if b[2]-b[0]>940:
        f=fonte(int(150*940/(b[2]-b[0])))
    s=Image.new('RGBA',im.size);ImageDraw.Draw(s).text((700,160),t,font=f,anchor='mm',fill=(0,0,0,170),stroke_width=16,stroke_fill=(0,0,0,170));im.alpha_composite(s.filter(ImageFilter.GaussianBlur(9)))
    ImageDraw.Draw(im).text((700,150),t,font=f,anchor='mm',fill=cor,stroke_width=13,stroke_fill=(11,42,22,255));return np.array(im)
def neon():
    f=fonte(150,False);im=Image.new('RGBA',(1100,330))
    for r,a in((34,150),(14,200),(5,230)):
        g=Image.new('RGBA',im.size,(255,150,10,0));ImageDraw.Draw(g).text((550,165),'DEVE R$ 60',font=f,anchor='mm',fill=(255,165,20,a),stroke_width=7,stroke_fill=(255,150,10,a));im.alpha_composite(g.filter(ImageFilter.GaussianBlur(r)))
    d=ImageDraw.Draw(im);d.text((550,165),'DEVE R$ 60',font=f,anchor='mm',fill=(255,240,170,255),stroke_width=5,stroke_fill=(242,170,20,255))
    b=d.textbbox((550,165),'DEVE R$ 60',font=f,anchor='mm');return np.array(im),b[2]-b[0]
NE,NW=neon()
def cola(fr,im,cx,cy,s,ang=0,al=1):
    h,w=im.shape[:2];M=cv2.getRotationMatrix2D((w/2,h/2),-ang,s);M[0,2]+=cx-w/2;M[1,2]+=cy-h/2
    pm=im.astype(np.float32);pm[...,:3]*=pm[...,3:]/255
    r=int(np.hypot(w,h)*s/2)+4;x0,x1=max(0,int(cx-r)),min(W,int(cx+r));y0,y1=max(0,int(cy-r)),min(H,int(cy+r));M[0,2]-=x0;M[1,2]-=y0
    o=cv2.warpAffine(pm,M,(x1-x0,y1-y0),flags=cv2.INTER_AREA if s<.6 else cv2.INTER_LINEAR)*al
    reg=fr[y0:y1,x0:x1].astype(np.float32);fr[y0:y1,x0:x1]=np.clip(reg*(1-o[...,3:]/255)+o[...,2::-1],0,255).astype(np.uint8)
AM,BR=(242,193,46,255),(255,255,255,255)
# cena: clipe, inicio, fim, zoom ini/fim, centro (x,y em 720x1280), legendas
C=[(1,1.2,6.75,1,1,(360,640),[('DUDU,',1.36,2.3,BR),('CADÊ',2.38,2.74,BR),('O PIX',2.74,2.92,AM),('DA PELADA?',2.92,4.1,BR),('OXE,',4.34,5.1,BR),('NÃO CAIU',5.16,5.55,BR),('NÃO?',5.55,6.3,AM)]),
(2,.4,4.2,1.02,1.14,(345,520),[('CONFIA,',.52,1.45,BR),('AMANHÃ',1.54,2.06,BR),('EU PAGO',2.06,2.38,BR),('TUDINHO!',2.38,3.7,AM)]),
(3,.58,1.76,1.5,1.58,(372,500),[('AMANHÃ',.64,1.1,BR),('NADA!',1.1,1.76,AM)]),
(3,2.42,5.3,1,1.06,(340,560),[('O APP',2.46,2.84,AM),('JÁ MOSTROU',2.84,3.28,BR),('TEU NOME',3.28,3.98,BR),('AQUI, Ó!',3.98,4.9,AM)]),
(2,4.66,6.45,1.25,1.5,(350,520),[])]
def main(so=None):
    V={}
    for c in(1,2,3):
        v=cv2.VideoCapture(f'cenas/c{c}.mp4');V[c]=[]
        while 1:
            r,f=v.read()
            if not r:break
            V[c].append(f)
    T={c:{int(l[0]):l[1:] for l in np.load(f't{c}.npy')} for c in(1,2)}
    L={};n=0;p=None
    if so is None:p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-c:v','libx264','-crf','17','-preset','medium','-pix_fmt','yuv420p','-video_track_timescale','12288','dialogo.mp4'],stdin=subprocess.PIPE)
    for k,(c,a,b,z0,z1,(cx,cy),lg) in enumerate(C):
        ia,ib=round(a*24),round(b*24)
        for i in range(ia,ib):
            if so is not None and n not in so:n+=1;continue
            t=i/24;u=(i-ia)/(ib-ia);z=z0+(z1-z0)*(1-(1-u)**2);w,h=720/z,1280/z;x=min(max(cx-w/2,0),720-w);y=min(max(cy-h/2,0),1280-h);s=W/w
            M=np.float32([[s,0,-x*s],[0,s,-y*s]]);f=cv2.warpAffine(V[c][min(i,191)],M,(W,H),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
            f=cv2.addWeighted(f,1.35,cv2.GaussianBlur(f,(0,0),2.2),-.35,0)
            if (k==0 and t>=2.76) or k in(1,4):
                px,py,fw,g=T[c].get(i) if i in T[c] else T[c][min(T[c],key=lambda q:abs(q-i))]
                al=1
                if k==0:d=i-round(2.76*24);al=[1,.2,.9,.1,1,.5][d] if d<6 else 1
                if k==4:al=1 if (i-ia)%10<6 else .25
                sc=fw*s*1.12/NW*(1+.02*np.sin(t*9));hw=NW*sc/2+18;X=min(max((px-x)*s,hw),W-hw);cola(f,NE,X,(py-y)*s,sc,g,al)
            for tx,t0,t1,cor in lg:
                if t0<=t<t1:
                    if tx not in L:L[tx]=leg(tx,cor)
                    d=(t-t0)*24;cola(f,L[tx],540,1500 if k==2 else 1330,[.8,1.12,1.04][int(d)] if d<3 else 1)
            if so is None:p.stdin.write(f.tobytes())
            else:cv2.imwrite(f'q_{n:04d}.jpg',cv2.resize(f,(360,640)))
            n+=1
    if p:p.stdin.close();assert p.wait()==0
    print('quadros',n,n/24)
main([int(a) for a in sys.argv[1:]] or None)
