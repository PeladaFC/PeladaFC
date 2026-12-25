import cv2,numpy as np,subprocess,json,wave,sys
from azul import limpa_azul
VOZ=sys.argv[1] if len(sys.argv)>1 else 'sadachbia'
src=open('/home/claude/w/m/monta.py').read();exec(src[:src.index('def neon')]);i0=src.index('def cola');exec(src[i0:src.index('AM,BR=')])
AM,BR,LJ=(242,193,46,255),(255,255,255,255),(255,140,60,255);sr=44100;VEL=1.2
def ff(a,af=None):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',a,*(['-af',af] if af else []),'-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
vz=ff(f'/home/claude/w/voz/n/{VOZ}.wav',f'atempo={VEL},highpass=60,equalizer=f=120:t=q:w=1:g=3,equalizer=f=3200:t=q:w=1:g=2,acompressor=threshold=0.12:ratio=3:attack=5:release=90:makeup=2');vz/=np.abs(vz).max()
def S(f,a,v=1,z0=1,z1=1.05,c=(360,640),hit=None):return dict(f=f,a=a,v=v,z0=z0,z1=z1,c=c,hit=hit)
# (pedacos da voz, minimo de duracao, [(seg ou None=resto, cena)], [(ini voz, texto, cor)])
B=[([(0,1.95)],0,[(None,S('carr',.35,1.1,1.16,1.25,(375,720),.42))],[(0,'TODO MUNDO TEM',BR),(.92,'UM AMIGO ASSIM...',BR)]),
([(2.2,3.8)],0,[(None,S('carr',6.7,1.05,1.35,1.5,(400,560)))],[(2.2,'ESSE É O ADEILDO',AM)]),
([(4.08,5.0),(5.1,5.98)],0,[(None,S('calmo',6.0,1.1,1.1,1.25,(330,600)))],[(4.08,'CARA CALMO...',BR),(5.1,'TRANQUILO...',BR)]),
([],3.2,[(1.29,S('chegada',0,1,1,1.06,(368,520))),(None,S('chegada',1.29,1,1.95,2.15,(235,650)))],[(0,'"HOJE É SÓ',AM),(.5,'NA RESENHA, VIU?"',AM),(1.33,'"VIXE...',LJ),(2.02,'ELE VEIO!"',LJ)]),
([(8.5,9.22),(9.44,10.74)],0,[(None,S('chegada',4.6,1.1,1.5,2.2,(368,330)))],[(8.5,'MAS AÍ...',BR),(9.44,'A BOLA ROLA!',AM)]),
([(10.8,12.1)],0,[(None,S('corrida',1.45,1.15,1.05,1.14,(400,600)))],[(10.8,'ELE NÃO MARCA',BR)]),
([(12.2,13.68)],0,[(.24,S('corrida',2.66,1,1.14,1.25,(420,580))),(None,S('tela',0,1,1.25,1.12,(350,620),.02))],[(12.2,'ELE ATROPELA!',AM)]),
([(13.84,15.06)],0,[(None,S('lat',.08,1.05,1.2,1.3,(430,690),.2))],[(13.84,'JÁ DERRUBOU LATERAL!',BR)]),
([(15.08,16.24)],1.25,[(None,dict(f='#',a=0,v=1,hit=.2,P=[('lat',1.15,1,8,(385,690),700,0,0,1080,956),('gol2',.3,1.12,8,(360,710),718,0,964,1080,956)],novo=1))],[(15.08,'JÁ DERRUBOU GOLEIRO!',BR)]),
([(16.3,17.72)],1.25,[(None,dict(f='#',a=0,v=1,hit=.45,P=[('lat',2.4,1,8,(385,700),640,0,0,536,956),('gol2',1.7,1,8,(375,700),690,544,0,536,956),('juiz',.78,.84,1.83,(350,712),712,0,964,1080,956)],novo=2))],[(16.3,'JÁ DERRUBOU',BR),(16.94,'ATÉ O JUIZ!',AM)]),
([(17.78,19.5)],2.05,[(None,dict(f='#',a=0,v=1,hit=.42,P=[('carr',.4,.6,1.6,(400,720),640,0,0,536,956),('lat',0,.8,8,(385,700),640,544,0,536,956),('gol2',.12,.9,8,(375,700),690,0,964,536,956),('juiz',.78,.62,1.83,(330,700),640,544,964,536,956)],novo=-1))],[(17.78,'E ELE SEMPRE JURA:',BR)]),
([],1.25,[(None,S('voo',4.4,1,1.12,1.2,(330,470)))],[(0,'"FOI NA BOLA!"',AM)]),
([(19.9,20.94),(21.04,23.24)],0,[(.8,S('can3',0,1.1,1,1.05)),(1.0,S('can1',0,1.1,1.7,1.85,(215,690))),(None,S('can3',0,1.1,1.9,2.05,(490,470)))],[(19.9,'ATÉ QUE UM DIA...',BR),(21.04,'APARECEU UM MENINO',BR),(22.24,'DE OITO ANOS',AM)]),
([],1.65,[(None,S('lenta',.05,1.22,1.2,1.42,(400,760)))],[(.65,'OLHA A CANETA!',AM)]),
([],.95,[(None,S('can2',0,1.2,1.02,1.08,(360,700)))],[]),
([(23.52,24.82)],1.2,[(None,S('can2',5.9,1,1.6,1.85,(290,740)))],[(23.52,'SILÊNCIO NA QUADRA...',BR)]),
([],.95,[(None,S('soco',.42,1.15,1.05,1.22,(400,640),.79))],[]),
([(25.1,27.78)],2.35,[(None,S('@tela_a',0,1.27))],[]),
([(28.06,28.62),(28.9,30.35)],1.85,[(None,S('@tela_b',0,1.2))],[]),
([],1.75,[(None,S('@app',68/24,1.2))],[])]
A=np.zeros(sr*50);R=np.zeros(sr*50);t=0;ini=[];caps=[];bl=[]
def por(b,tt,y,v=1):i=int(tt*sr);b[i:i+len(y)]+=v*y
for ps,mn,cs,cp in B:
    bl.append(t);u=t;mp=[]
    for a,b in ps:
        y=vz[int(a/VEL*sr):int(b/VEL*sr)].copy();f=int(.012*sr);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);por(A,u,y);mp.append((a,b,u));u+=(b-a)/VEL
    d=max(mn,u-t)
    cc=[]
    for a,x,c in cp:
        q=t+a
        for m in mp:
            if m[0]<=a<m[1]+.01:q=m[2]+(a-m[0])/VEL
        cc.append((q,x,c))
    for k,(q,x,c) in enumerate(cc):caps.append((q,cc[k+1][0] if k+1<len(cc) else t+d-.02,x,c))
    fx=sum(w for w,_ in cs if w);u=t
    for w,s in cs:w=w or d-fx;ini.append((u,w,s));u+=w
    t+=d
TOT=t;print('duracao',round(TOT,2),[round(x,1) for x in bl])
CL={}
for tt,d,s in ini:
    n=s['f']
    if n[0] in '@#' or n=='lenta':continue
    if n not in CL:CL[n]=ff(n+'.mp4','highpass=90')
    x=CL[n][int(s['a']*sr):int((s['a']+d*s['v'])*sr)]
    if s['v']!=1:x=np.interp(np.arange(0,len(x)-1,s['v']),np.arange(len(x)),x)
    fala=(n=='voo' and s['a']>4) or (n=='chegada' and s['a']<3);x=x[:int(d*sr)].copy();f=int(.015*sr);x[:f]*=np.linspace(0,1,f);x[-f:]*=np.linspace(1,0,f)
    por(R,tt,x*min((.5 if fala else .07)/max(1e-3,np.percentile(np.abs(x),96)),8))
src2=open('/home/claude/pelota/divulgacao/instagram/reel-conversa/som.py').read();g={};exec(src2[:src2.index('# dia 1:')].replace('D=25;','D=50;'),g);M,F=g['M'],g['F']
P=g['por'];tom,ruido=g['tom'],g['ruido']
def bate(t,v=1):P(F,t,tom(130,36,.5,8),1.2*v);P(F,t,ruido(.2,22,150,3000),.6*v)
hits=[tt+s['hit'] for tt,d,s in ini if s['hit'] is not None]
for h in hits:bate(h)
def G(a,b,ac,v):g['groove'](a,b,ac,v)
P(F,bl[4]+.1,tom(98,92,1.6,1.2),.35)
k0=bl[13]+.2;P(F,k0,tom(300,120,.12,30),.9)
q=np.arange(int(.9*sr))/sr;P(F,k0+.1,np.sin(2*np.pi*np.cumsum(np.linspace(500,1500,len(q)))/sr)*np.sin(np.pi*q/.9)**.6,.13)
for q_ in(.35,.58,.95,1.18):P(F,k0+q_,tom(75,48,.3,11),.9)
bate(bl[14]+.35,.8);oh=ruido(1.4,.9,350,1500)*np.minimum(1,np.arange(int(1.4*sr))/(.2*sr));P(F,bl[14],oh[:int(.95*sr)]*np.minimum(1,np.linspace(8,0,int(.95*sr))),.3)
b=bl[17];bate(b+1.4,.35);bate(bl[19]+.33,.5)
n=int(TOT*sr);v=A[:n]*.8+R[:n]*.9
from scipy.signal import lfilter
env=lfilter([.0005],[1,-.9995],np.abs(A[:n]));duck=1-.6*np.clip(env/.04,0,1)
x=v+(M[:n]/1)*duck+F[:n]*.4;x=np.tanh(x*1.05);x[-int(.25*sr):]*=np.linspace(1,0,int(.25*sr));x*=.88/np.abs(x).max()
w=wave.open('final2.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
L={}
def lg(t,c):
    if (t,c) not in L:L[t,c]=leg(t,c)
    return L[t,c]
p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 24 -i - -i final2.wav -c:v libx264 -crf 19 -preset fast -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -b:a 192k -movflags +faststart -shortest'.split()+['/tmp/base5.mp4'],stdin=subprocess.PIPE)
def tira(im):   # luzinha do fundo colada no queixo
    a=im[480:760,300:560];g=a.min(2);m=((g>150)).astype(np.uint8);q,lb,st,ce=cv2.connectedComponentsWithStats(m);out=im
    k=np.zeros_like(m)
    for j in range(1,q):
        x,y,w,h,ar=st[j]
        if ar<160 and w<16 and h<16:
            an=a[max(0,y-9):y+h+9,max(0,x-9):x+w+9];borda=np.concatenate([an[0],an[-1],an[:,0],an[:,-1]])
            if np.median(borda.max(1))<95:k[lb==j]=1
    if k.any():
        out=im.copy();out[480:760,300:560]=cv2.inpaint(a.copy(),cv2.dilate(k,np.ones((7,7),np.uint8)),4,cv2.INPAINT_TELEA)
    return out
nf=0;rng=np.random.default_rng(3)
for tt,d,s in ini:
    fim=round((tt+d)*24);N=fim-nf;f0=s['f']
    if f0=='#':
        SRC=[]
        for (c_,a_,v_,mx,*_) in s['P']:
            cp_=cv2.VideoCapture(c_+'.mp4');q_=[]
            for i_ in range(round(min(mx,a_+N/24*v_)*24)+1):
                o_,z_=cp_.read()
                if not o_:break
                q_.append(z_ if i_>=int(a_*24)-1 else None)
            SRC.append(q_)
        for k in range(N):
            T=nf/24+k/24;f=np.full((H,W,3),(46,193,242),np.uint8);en=1-(1-min(1,(k+1)/4))**3;sx=0
            if 0<=k/24-s['hit']<.3:sx=int(rng.uniform(-14,14)*(1-(k/24-s['hit'])/.3))
            for ip,(c_,a_,v_,mx,ce,lw_,px,py,pw_,ph_) in enumerate(s['P']):
                i_=min(round(min(mx,a_+k/24*v_)*24),len(SRC[ip])-1);im=SRC[ip][i_];zz=1+.05*k/N;w_=lw_/zz;h_=w_*ph_/pw_
                x0=min(max(ce[0]-w_/2,0),720-w_);y0=min(max(ce[1]-h_/2,0),1280-h_);e=pw_/w_
                g_=cv2.warpAffine(im,np.float32([[e,0,-x0*e+sx],[0,e,-y0*e]]),(pw_,ph_),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
                ox=0
                if s['novo']==ip:oy=int((1-en)*ph_)
                else:oy=0
                if oy<ph_:f[py+oy:py+ph_,px:px+pw_]=g_[:ph_-oy]
            for a,b_,x_,c in caps:
                if a<=T<b_:
                    im2=lg(x_,c);iw=(im2[0] if isinstance(im2,tuple) else im2).shape[1];e=min(1.05,960/iw);j=int((T-a)*24);cola(f,im2,540,960,e*([.8,1.08,1.03][j] if j<3 else 1))
            p.stdin.write(f.tobytes())
        nf=fim;continue
    cap=cv2.VideoCapture(f0.strip('@')+'.mp4');cur=-1;im=None
    for k in range(N):
        u=k/max(1,N-1);i=round((s['a']+k*s['v']/24)*24)
        while cur<i:
            r,z_=cap.read()
            if not r:break
            im=z_;cur+=1
        T=nf/24+k/24
        if f0=='chegada' and s['a']<3 and im is not None:
            if cur==0 or 'c0' not in globals():c0=cv2.VideoCapture('chegada.mp4').read()[1]
            im=im.copy();im[40:215,50:290]=c0[40:215,50:290]
        if f0=='chegada' and im is not None:im=limpa_azul(im,cur)[0]
        if f0=='carr' and s['a']>6 and im is not None:im=tira(im)
        if f0[0]!='@':
            z=s['z0']+(s['z1']-s['z0'])*u;w_,h_=720/z,1280/z;sx=sy=0
            if s['hit'] is not None and 0<=T-tt-s['hit']<.3:m=16*(1-(T-tt-s['hit'])/.3);sx,sy=rng.uniform(-m,m,2)
            x0=min(max(s['c'][0]-w_/2+sx,0),720-w_);y0=min(max(s['c'][1]-h_/2+sy,0),1280-h_);e=W/w_
            f=cv2.warpAffine(im,np.float32([[e,0,-x0*e],[0,e,-y0*e]]),(W,H),flags=cv2.INTER_CUBIC)
        else:f=im.copy()
        for a,b_,x_,c in caps:
            if a<=T<b_:
                im2=lg(x_,c);iw=(im2[0] if isinstance(im2,tuple) else im2).shape[1];e=min(1,960/iw);j=int((T-a)*24);cola(f,im2,540,1390,e*([.8,1.08,1.03][j] if j<3 else 1))
        p.stdin.write(f.tobytes())
    nf=fim
p.stdin.close();assert p.wait()==0
json.dump([(tt,d,s['f']) for tt,d,s in ini],open('final.json','w'))
