import cv2,numpy as np,subprocess,wave
from scipy.signal import lfilter,butter,sosfilt,fftconvolve
from marca import limpa
src=open('/home/claude/w/m/monta.py').read();exec(src[:src.index('def neon')]);i0=src.index('def cola');exec(src[i0:src.index('AM,BR=')])
AM,BR=(242,193,46,255),(255,255,255,255);sr=44100
# (clipe, inicio, dur, z0, z1, centro)
C=[('coit',0,2.15,1.0,1.06,(330,560)),('per',.75,1.75,1.02,1.08,(365,690)),('per',3.85,1.6,1.02,1.08,(350,700)),('coit',2.3,2.25,1.3,1.45,(270,500)),
('per',6.45,.95,1.16,1.22,(310,610)),('coit',5.6,1.9,1.0,1.03,(330,640)),('@tela_s',0,3.75,1,1,0),('fel',0,3.45,1.06,1.16,(360,620)),('@/home/claude/w/ad/v/app',68/24,2.2,1,1,0)]
B=[0]
for c in C:B.append(B[-1]+c[2])
TOT=B[-1];print('dur',TOT,[round(b,2) for b in B])
CAP=[(0,B[5],[('QUANDO VOCÊ SE TOCA',BR,222,1230),('EM QUE TIME CAIU',AM,338,1330)]),(B[5]+.1,B[6],[('NUNCA MAIS',BR,215,820),('PAR OU ÍMPAR!',AM,338,1260)]),
(B[7]+.1,B[8],[('PEREBA TODO TIME TEM.',BR,240,1270),('O PELOTA DIVIDE.',AM,362,1330)])]
rg=np.random.default_rng(5);N=int((TOT+3)*sr);M=np.zeros(N);F=np.zeros(N);R=np.zeros(N)
def ad(b,t,y,v=1):
    i=int(t*sr);y=y[:max(0,N-i)];b[i:i+len(y)]+=v*y
def bp(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo/(sr/2),'high',output='sos'),x)
    if hi:x=sosfilt(butter(o,hi/(sr/2),output='sos'),x)
    return x
hz=lambda m:440*2**((m-69)/12)
def ks(m,d,dec=.996,br=5000):
    N_=sr/hz(m)-.5;Ni=int(N_);fr=N_-Ni;n=int(d*sr);x=np.zeros(n);e=bp(rg.uniform(-1,1,Ni),None,br,1);x[:Ni]=e-e.mean();a=np.zeros(Ni+3);a[0]=1;a[Ni]=-dec*.5*(1-fr);a[Ni+1]=-dec*.5;a[Ni+2]=-dec*.5*fr
    y=lfilter([1],a,x);y[-300:]*=np.linspace(1,0,300);return y/np.abs(y).max()
def sopro(m0,m1,d,vib=0,br=9,wah=0):      # tuba / trombone
    n=int(d*sr);q=np.arange(n)/sr;m=m0+(m1-m0)*(q/d)**2+vib*np.sin(2*np.pi*5.5*q)*np.minimum(1,q/.25);ph=2*np.pi*np.cumsum(hz(m))/sr
    ev=np.minimum(1,q/.03)*np.minimum(1,(d-q)/.05);y=sum(np.sin(k*ph)*np.exp(-(k-1)/(br*(.35+.65*ev)/2.2))/1.2 for k in range(1,14));
    if wah:y*=.65+.35*np.sin(2*np.pi*2.6*q)
    return y*ev*.4
def bumbo(t,v=1):q=np.arange(int(.26*sr))/sr;ad(M,t,np.sin(2*np.pi*(54*q+90*(1-np.exp(-q*34))/34))*np.exp(-q*13),.95*v)
def cx(t,v=1):q=np.arange(int(.2*sr))/sr;ad(M,t,(.5*np.sin(2*np.pi*190*q)*np.exp(-q*24)+bp(rg.uniform(-1,1,len(q)),1200,8000)*np.exp(-q*20)),.6*v)
def palma(t,v=1):
    for o in(0,.011,.022):q=np.arange(int(.12*sr))/sr;ad(M,t+o,bp(rg.uniform(-1,1,len(q)),900,3500)*np.exp(-q*38),.8*v)
def ch(t,v=1):q=np.arange(int(.05*sr))/sr;ad(M,t,bp(rg.uniform(-1,1,len(q)),7000)*np.exp(-q*75),.35*v)
def bloco(t,f,v=1):q=np.arange(int(.09*sr))/sr;ad(M,t,np.sin(2*np.pi*f*q)*np.exp(-q*45),.5*v)
# galope de circo proprio: bandinha + xilofone, para no tombo e na saida, volta em festa com o app
def xilo(t,m,v=1):
    n=int(.28*sr);q=np.arange(n)/sr;f=hz(m);ad(M,t,(np.sin(2*np.pi*f*q)*np.exp(-q*17)+.45*np.sin(2*np.pi*3*f*q)*np.exp(-q*42)+.2*np.sin(2*np.pi*6.2*f*q)*np.exp(-q*90)),.55*v)
def clar(t,m,d,v=1):
    n=int(d*sr);q=np.arange(n)/sr;ph=2*np.pi*hz(m)*q+.05*np.sin(2*np.pi*6*q);ev=np.minimum(1,q/.012)*np.minimum(1,(d-q)/.03);ad(M,t,sum(np.sin(k*ph)/k**1.25 for k in(1,3,5,7,9))*ev,.26*v)
def metal(t,ms,d,v=1):
    for j,m in enumerate(ms):ad(M,t+j*.003,sopro(m,m,d,br=15),v/len(ms)**.5)
def prato(t,v=1,d=1.1):
    n=int(d*sr);q=np.arange(n)/sr;ad(M,t,bp(rg.uniform(-1,1,n),3800,14000)*np.exp(-q*4.2/d),.5*v)
def caixinha(t,v=1):
    q=np.arange(int(.09*sr))/sr;ad(M,t,(.4*np.sin(2*np.pi*230*q)*np.exp(-q*45)+bp(rg.uniform(-1,1,len(q)),1800,9500)*np.exp(-q*42)),.55*v)
def rufo(t0,t1,v=1):
    t=t0
    while t<t1:u=(t-t0)/(t1-t0);caixinha(t,v*(.25+.75*u));t+=.042
CH={'C':(36,43,(60,64,67)),'F':(41,36,(60,65,69)),'G':(43,38,(59,62,65)),'A':(45,40,(61,64,67)),'D':(38,45,(60,62,66))}
MEL=[('C',[76,75,76,79]),('C',[84,0,79,0]),('F',[81,80,81,84]),('C',[79,0,76,0]),('G',[74,73,74,77]),('G',[83,0,81,79]),('C',[76,78,79,81]),('C',[84,79,76,72]),
('A',[73,76,79,81]),('D',[78,81,84,81]),('G',[83,81,79,77]),('C',[84,0,72,0])]
def galope(t0,t1,nb,cheio=0,ini=0,corta=()):
    be=(t1-t0)/(nb*4)
    for b_ in range(nb):
        ac,ml=MEL[(b_+ini)%12];r,q5,tr=CH[ac]
        for e in range(4):
            t=t0+(b_*4+e)*be
            if any(x<=t<y for x,y in corta):continue
            if e%2==0:ad(M,t,sopro((r if e==0 else q5)+(0 if r>38 else 12),(r if e==0 else q5)+(0 if r>38 else 12),be*.8,br=6),1.0);bumbo(t,.55)
            else:
                caixinha(t,.75)
                for j,m in enumerate(tr):ad(M,t+j*.003,ks(m,.13,.985,6000),.3)
            if e==3 and b_%2:caixinha(t+be/2,.45)
            if ml[e]:
                xilo(t,ml[e]+12 if ml[e]<80 else ml[e],.8);clar(t,ml[e],be*(1.7 if e<3 and not ml[e+1] else .85),.95)
                if cheio:metal(t,(ml[e]-12,),be*.8,.42)
        if cheio and b_%2==0:prato(t0+b_*4*be,.4,.6);palma(t0+(b_*4+1)*be,.5);palma(t0+(b_*4+3)*be,.5)
    return be
tomb=B[2]+.88
prato(0,.7);galope(0,B[5],11,0,0,[(tomb-.08,tomb+.6),(B[5]-.22,99)])
metal(tomb+.02,(55,58,61),.4,.8);prato(tomb,1.0)
# cada um dos perebas ganha um xilofone descendo na hora do olhar
for j,m in enumerate((79,78,77,76)):xilo(B[4]+.42+j*.1,m,.7)
q=B[5]+.12
for m0,m1,d,o in((58,57.8,.34,0),(57,56.8,.34,.36),(56,55.8,.34,.72),(55,53.4,.85,1.08)):ad(M,q+o,sopro(m0,m1,d,vib=.35 if d>.5 else 0,br=11,wah=d>.5),1.0);ad(M,q+o,sopro(m0-12,m1-12,d,br=5),.6)
q0=B[6]+1.05;rufo(B[6]+.12,q0-.06,.8);prato(q0,1.1)
fim_=TOT-.95;galope(q0,fim_,9,1,3)
for o,ms in((0,(60,64,67,72)),(.2,(59,62,67,74)),(.4,(60,64,67,76))):
    metal(fim_+o,ms,.16 if o<.4 else .5,1.0);bumbo(fim_+o);caixinha(fim_+o,.9);xilo(fim_+o,ms[-1]+12);ad(M,fim_+o,sopro(48 if o!=.2 else 43,48 if o!=.2 else 43,.2 if o<.4 else .5,br=6),.8)
prato(fim_+.4,1.0,.6)
# efeitos
def baque(t,v=1):q=np.arange(int(.4*sr))/sr;ad(F,t,np.sin(2*np.pi*(48*q+80*(1-np.exp(-q*30))/30))*np.exp(-q*9)+.4*bp(rg.uniform(-1,1,len(q)),150,1800)*np.exp(-q*22),v)
def vupt(t,d=.28,v=1):n=int(d*sr);ad(F,t,bp(rg.uniform(-1,1,n),700,4500)*np.sin(np.pi*np.arange(n)/n)**2,v)
ad(F,B[2]+.35,np.sin(2*np.pi*np.cumsum(np.linspace(900,260,int(.4*sr)))/sr)*np.sin(np.pi*np.linspace(0,1,int(.4*sr)))**.5,.28);baque(B[2]+.88,1.1)

def buzina(t,v=1):
    for o,d in((0,.11),(.15,.2)):
        n=int(d*sr);q=np.arange(n)/sr;y=np.tanh(3*(np.sin(2*np.pi*311*q)+.8*np.sin(2*np.pi*370*q)))*np.minimum(1,q/.01)*np.minimum(1,(d-q)/.03);ad(F,t+o,bp(y,300,2600),.3*v)
def boing(t,v=1):
    n=int(.6*sr);q=np.arange(n)/sr;f=170+90*np.sin(2*np.pi*(9*q+3*q*q))*np.exp(-q*4)+120*q;ad(F,t,np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-q*5),.55*v)
buzina(B[1]+.62);boing(tomb+.12);boing(B[7]+.95,.35)
vupt(B[5]+.2);baque(B[5]+.58,.35)
q=np.arange(int(.05*sr))/sr;ad(F,B[6]+.95,np.sin(2*np.pi*1500*q)*np.exp(-q*90),.7)
for o,m in((2.02,84),(2.2,88)):q=np.arange(int(.6*sr))/sr;ad(F,B[6]+o,(np.sin(2*np.pi*hz(m)*q)+.3*np.sin(2*np.pi*hz(m)*2.76*q)*np.exp(-q*9))*np.exp(-q*6),.4)
vupt(B[6],.3,.6);vupt(B[8],.25,.4)
for (n,a,d,*_),t in zip(C,B):
    if n[0]=='@':continue
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-ss',str(a),'-t',str(d),'-i',n+'.mp4','-af','highpass=120','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
    fz=int(.04*sr);x[:fz]*=np.linspace(0,1,fz);x[-fz:]*=np.linspace(1,0,fz);ad(R,t,x*min(.045/max(1e-3,np.percentile(np.abs(x),95)),6))
n=int(TOT*sr);sala=rg.normal(0,1,int(.3*sr))*np.exp(-np.arange(int(.3*sr))/sr*15);M=M+.02*fftconvolve(M,sala)[:N]
x=M[:n]/np.percentile(np.abs(M[:n]),99.3)*.5+F[:n]*.55+R[:n];x=np.tanh(x*1.1);x[-int(.2*sr):]*=np.linspace(1,0,int(.2*sr));x*=.88/np.abs(x).max()
w=wave.open('som.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
L={}
def lg(t,c):
    if (t,c) not in L:
        o=leg(t,c);L[t,c]=o
    return L[t,c]
S='../Reel Perebas.mp4'
p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s','1080x1920','-r','24','-i','-','-i','som.wav','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-af','loudnorm=I=-14:TP=-1.5','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart','-shortest',S],stdin=subprocess.PIPE)
nf=0
for (n,a,d,z0,z1,ce),t0 in zip(C,B):
    fim=round((t0+d)*24);K=fim-nf;cap=cv2.VideoCapture(n.strip('@')+'.mp4');cur=-1;im=None
    for k in range(K):
        i=round(a*24)+k
        while cur<i:
            r,z_=cap.read()
            if not r:break
            im=z_;cur+=1
        T=(nf+k)/24;u=k/max(1,K-1)
        if n[0]!='@':
            g=limpa(im,cur) if n=='coit' else im;z=z0+(z1-z0)*u;w_,h_=720/z,1280/z;x0=min(max(ce[0]-w_/2,0),720-w_);y0=min(max(ce[1]-h_/2,0),1280-h_);e=W/w_
            f=cv2.warpAffine(g,np.float32([[e,0,-x0*e],[0,e,-y0*e]]),(W,H),flags=cv2.INTER_CUBIC)
        else:f=im.copy()
        for ta,tb,ls in CAP:
            if ta<=T<tb:
                for li,(tx,c,y,lw) in enumerate(ls):
                    j=int((T-ta)*24)-li*3
                    if ta==0:j=9
                    if j<0:continue
                    o=lg(tx,c);iw=(o[0] if isinstance(o,tuple) else o).shape[1];cola(f,o,540,y,lw/iw*([.8,1.08,1.03][j] if j<3 else 1))
        p.stdin.write(f.tobytes())
    nf=fim
p.stdin.close();assert p.wait()==0
