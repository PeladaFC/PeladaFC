import numpy as np,wave
from scipy.signal import butter,sosfilt,fftconvolve
sr=44100;D=float(open('ini.txt').read().split()[-1]);N=int(D*sr);Z=np.load('/home/claude/w/sf/s.npz');rg=np.random.default_rng(5)
M=np.zeros(N+4*sr);F=M.copy()
def ad(B,t,y,v=1):
    i=int(t*sr);y=np.asarray(y,float)[:len(B)-i];B[i:i+len(y)]+=v*y
def bp(y,l,h):return sosfilt(butter(2,[l/(sr/2),h/(sr/2)],'band',output='sos'),y)
def nt(i,m,d,rel=.03):
    y=Z[f'{i}_{m}'][:int(d*sr)].astype(float).copy();r=min(int(rel*sr),len(y));y[-r:]*=np.linspace(1,0,r);return y
def norm(y):return y/np.abs(y).max()
PC={n:Z[f'percussion_{n}'].astype(float)/np.abs(Z[f'percussion_{n}']).max() for n in range(35,60)}
def metal(ms,d,v):   # naipe de metais simples
    q=np.arange(int(d*sr))/sr;y=0
    for m in ms:
        for dt in(-.06,.05):
            f=440*2**((m-69+dt)/12)*(1-.02*np.exp(-q*40))
            ph=2*np.pi*np.cumsum(f)/sr;y=y+sum(np.sin(k*ph)*np.exp(-k*.22)/k**.6 for k in range(1,10))
    e=np.minimum(1,q/.018)*np.minimum(1,(d-q)/.04)*(.75+.25*np.exp(-q*9));return norm(y*e)*v
S=60/116/4                                            # semicolcheia
AC=[(45,(57,61,64,67)),(50,(57,60,66,69)),(45,(57,61,64,67)),(40,(56,59,62,68))]   # A7 D7 A7 E7
def groove(t0,t1,cheio=True,bx=1):
    k=0
    while t0+k*S<t1-.02:
        t=t0+k*S;c=k%16;r,ch=AC[(k//16)%4]
        ad(M,t,PC[42],(.20 if c%4==0 else .10 if c%2==0 else .06))
        if c in(0,7,8,10):ad(M,t,PC[36],.55)
        if c in(4,12):ad(M,t,PC[38],.34);ad(M,t,PC[39],.12)
        if c in(2,5,9,14):ad(M,t,PC[56] if c==14 else PC[37],.10)
        for q,m in((0,0),(3,0),(6,7),(8,0),(11,10),(14,12)):
            if c==q:ad(M,t,norm(nt('electric_bass_pick',min(47,max(24,r-12+m)),.22)),.40*bx)
        if c in(2,3,6,10,11,14) and cheio:
            for j,m in enumerate(ch):ad(M,t+j*.004,norm(nt('acoustic_guitar_steel',m,.10 if c in(3,11) else .16)),.085)
        k+=1
def frase(t0,l):
    for p,ms,d,v in l:ad(M,t0+p*S,metal(ms,d*S,v))
import json;TT=json.load(open('tempos.json'));I0=[0.0, 1.42, 2.67, 3.83, 9.33, 10.71, 11.21, 11.75, 13.62]

def cuica(notas,v=.3):            # cuica: "uh-uh-ah", cada nota (inicio, de, ate, duracao)
    for t,a,b,d in notas:
        q=np.arange(int(d*sr))/sr;f=np.geomspace(a,b,len(q))*(1+.02*np.sin(2*np.pi*22*q));ph=2*np.pi*np.cumsum(f)/sr
        y=np.sin(ph)+.45*np.sin(2*ph)+.2*np.sin(3*ph);y=y*(1+.35*np.sign(np.sin(2*np.pi*48*q)))*np.sin(np.pi*np.linspace(0,1,len(q)))**.5
        ad(F,t,norm(y),v)
def mola(t,f0=170,v=.3,d=.5):
    q=np.arange(int(d*sr))/sr;f=f0*(1+.55*np.sin(2*np.pi*13*q)*np.exp(-q*5)+q*1.2);ad(F,t,norm(np.sin(2*np.pi*np.cumsum(f)/sr)+.4*np.sin(4*np.pi*np.cumsum(f)/sr))*np.exp(-q*6),v)
def plin(t,fs,v=.2,dec=9,g=.06):
    for j,f in enumerate(fs):q=np.arange(int(.5*sr))/sr;ad(F,t+j*g,(np.sin(2*np.pi*f*q)+.3*np.sin(2*np.pi*f*2.76*q))*np.exp(-q*dec),v)
def baque(t,v=.6):q=np.arange(int(.25*sr))/sr;ad(F,t,np.sin(2*np.pi*(70*q+80*(1-np.exp(-q*40))/40))*np.exp(-q*15),v)

J,B_,V0,BB,SU,SO,CC=[TT[k] for k in('joelho','beto','V','B','su','sorri','C')];ST=[V0+t for t in TT['st']];JO=[V0+t for t in TT['jo']];FJ=[V0+t for t in TT['fj']];CO=V0+TT['contra']
groove(0,CC);groove(CC,D-.42)
frase(0,[(0,(69,73,76),2.2,.14),(3,(69,73,76),1.2,.12),(5,(71,74,78),1.2,.12),(6,(73,76,79),3.5,.13)])
cuica([(V0-.02,520,360,.22)],.16)
for t in ST:
    for h in range(5):plin(t+.08+h*.022,(1300+h*140,),.035,30)
for t in JO:baque(t,.55)
baque(CO,.6)
for h in range(2):ad(F,FJ[0]-.08+h*.1,PC[37],.45)                     # canela: toc toc
q=np.arange(int(.3*sr))/sr;ad(F,FJ[1]-.1,bp(rg.normal(0,1,len(q)),500,2600)*(np.sin(2*np.pi*5*q)**2),.22)
plin(FJ[2]-.1,(1568,2093),.17,8,.08)
q=np.arange(int(.2*sr))/sr;ad(F,CO-.2,np.sin(2*np.pi*(2350*q+3*np.sin(2*np.pi*28*q)))*np.minimum(1,q/.02)*np.minimum(1,(.2-q)/.05),.11)
for h in range(3):
    q=np.arange(int(.08*sr))/sr;ad(F,FJ[4]-.05+h*.11,np.sin(2*np.pi*(260*q+(1700+h*250)*q*q))*np.sin(np.pi*q/.08),.28)
B0=BB+.2;baque(B0,1);ad(F,B0,PC[49],.28);ad(F,B0,PC[38],.35)
q=np.arange(int(.36*sr))/sr;ad(F,SU+.03,np.sin(2*np.pi*np.cumsum(np.geomspace(420,1500,len(q)))/sr)*np.sin(np.pi*q/.36)**.6,.14)
plin(SO+.0,(1047,1319,1568,2093),.10,8,.05)
cuica([(CC-.52,430,620,.11),(CC-.38,430,620,.11),(CC-.24,430,780,.24)],.24)
frase(CC,[(0,(69,73,76),1.4,.12),(2,(73,76,81),3.2,.12)]);plin(CC+.8,(1319,1760),.12)
baque(CC+2.49,1);ad(F,CC+2.49,PC[49],.28);ad(F,CC+2.49,PC[38],.35);plin(V0+3.35,(1047,1568),.12)
T=D-.42;ad(M,T,metal((69,73,76,81),.3,.22));ad(M,T,PC[36],.6);ad(M,T,PC[49],.25);ad(M,T,norm(nt('electric_bass_pick',33,.35)),.45)
g=np.ones(len(M));g[int(SU*sr):int(SO*sr)]=0;g=fftconvolve(g,np.ones(900)/900,'same');M*=g*.54;F*=.82   # nivel unico: a musica nao sobe e desce com a voz
VZ=np.load('voz.npy');k=np.sqrt((VZ[np.abs(VZ)>.02]**2).mean())
ir=rg.normal(0,1,int(.4*sr))*np.exp(-np.arange(int(.4*sr))/sr*11);ir/=np.sqrt((ir**2).sum())
x=M+F;x=x+.12*fftconvolve(x,ir)[:len(x)];VZ=np.pad(VZ,(0,max(0,len(x)-len(VZ))))[:len(x)]*(.30/k);VZ=np.tanh(VZ*1.2);np.save('fundo.npy',x[:N]);np.save('vz.npy',VZ[:N]);x=x+VZ;x=np.tanh(x[:N]*.95);x[-1500:]*=np.linspace(1,0,1500);x*=.86/np.abs(x).max()
w=wave.open('s.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
