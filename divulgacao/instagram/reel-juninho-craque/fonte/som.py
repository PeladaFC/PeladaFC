import numpy as np,wave
from scipy.signal import butter,sosfilt,fftconvolve
sr=44100;D=12.917;N=int(D*sr);Z=np.load('/home/claude/w/sf/s.npz');rg=np.random.default_rng(5)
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
S=60/104/4                                            # semicolcheia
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
            if c==q:ad(M,t,norm(nt('electric_bass_pick',max(24,r-12+m) if r-12+m<48 else r,.22)),.40*bx)
        if c in(2,3,6,10,11,14) and cheio:
            for j,m in enumerate(ch):ad(M,t+j*.004,norm(nt('acoustic_guitar_steel',m,.10 if c in(3,11) else .16)),.085)
        k+=1
def frase(t0,l):
    for p,ms,d,v in l:ad(M,t0+p*S,metal(ms,d*S,v))
frase(0,[(0,(69,73,76),2.4,.24),(3,(69,73,76),1.3,.2),(5,(71,74,78),1.3,.2),(6,(73,76,79),4.5,.25),(12,(76,),1.4,.18),(14,(78,),1.4,.18)])
groove(0,3.5);frase(16*S,[(0,(69,74,78),3,.22),(5,(66,69,74),1.4,.17)])
V0=3.5;groove(V0,5.9,cheio=False,bx=.8)                # votacao
for k in range(5):
    t=V0+.45+k*.3;q=np.arange(int(.16*sr))/sr
    for h,f in enumerate((880,1320)):ad(F,t+h*.03,np.sin(2*np.pi*f*2**(k/12)*q)*np.exp(-q*26),.17)
n=int(.75*sr);q=np.arange(n)/sr;ad(F,5.5,bp(rg.normal(0,1,n),700,6500)*(q/.75)**2.2,.16)
B0=6.083+.2;q=np.arange(int(.7*sr))/sr               # a carta cai
ad(F,B0,np.sin(2*np.pi*(44*q+95*(1-np.exp(-q*26))/26))*np.exp(-q*6),.95);ad(F,B0,PC[49],.4);ad(F,B0,PC[38],.45);ad(F,B0,bp(rg.normal(0,1,int(.2*sr)),300,5000)*np.exp(-np.arange(int(.2*sr))/sr*24),.3)
for i in range(3):ad(F,B0+.75+i*.28,PC[37],.16)       # suspense
def tromb(m0,m1,d):
    q=np.arange(int(d*sr))/sr;f=440*2**((np.linspace(m0,m1,len(q))-69)/12)*(1+.014*np.sin(2*np.pi*5.4*q)*(q>.25));ph=2*np.pi*np.cumsum(f)/sr
    return norm(sum(np.sin(k*ph)/k**1.1 for k in range(1,10))*np.minimum(1,q/.03)*np.minimum(1,(d-q)/.08))
for t,a,b,d in((8.12,58,57.8,.3),(8.46,57,56.8,.3),(8.80,56,55.8,.3),(9.14,55,53,.62)):ad(F,t,tromb(a,b,d),.3)
E0=9.833;groove(E0,E0+16*S*1.0);groove(E0+16*S,D-.42)
frase(E0,[(0,(69,73,76),1.4,.25),(2,(73,76,81),3.4,.26),(8,(69,73,76),1.4,.2),(10,(71,74,78),1.4,.2),(12,(73,76,79),3,.23)])
ad(F,E0+.95,np.sin(2*np.pi*np.cumsum(np.linspace(500,1300,int(.09*sr)))/sr)*np.linspace(1,0,int(.09*sr)),.2)
T=D-.42;ad(M,T,metal((69,73,76,81),.3,.3));ad(M,T,PC[36],.6);ad(M,T,PC[49],.3);ad(M,T,norm(nt('electric_bass_pick',33,.35)),.45)
M[int(B0*sr):int(E0*sr)]*=0
i=int((B0-.02)*sr);M[i-300:i]*=np.linspace(1,0,300)
ir=rg.normal(0,1,int(.4*sr))*np.exp(-np.arange(int(.4*sr))/sr*11);ir/=np.sqrt((ir**2).sum())
x=M+F;x=x+.12*fftconvolve(x,ir)[:len(x)];x=np.tanh(x[:N]*1.1);x[-1500:]*=np.linspace(1,0,1500);x*=.86/np.abs(x).max()
w=wave.open('s.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
for a,b in((0,2),(2,3.5),(3.5,6),(6.1,8),(8,9.8),(9.9,12.9)):print(a,b,round(20*np.log10(np.sqrt((x[int(a*sr):int(b*sr)]**2).mean())),1))
