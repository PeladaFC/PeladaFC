import numpy as np,wave
from scipy.signal import butter,sosfilt,fftconvolve
sr=44100;D=16.375;N=int(D*sr);Z=np.load('/home/claude/w/sf/s.npz');rg=np.random.default_rng(5)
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
I=[0.0, 1.42, 2.67, 3.83, 9.33, 10.71, 11.21, 11.75, 13.62]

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
E0=I[8]
groove(0,E0);groove(E0,D-.42)
frase(0,[(0,(69,73,76),2.2,.2),(3,(69,73,76),1.2,.17),(5,(71,74,78),1.2,.17),(6,(73,76,79),3.5,.2)])
for t in (I[0]+.05,I[0]+.42,I[1]+.05,I[1]+.38):baque(t,.35)
cuica([(I[1]+.62,420,640,.14),(I[1]+.80,420,700,.26)],.26)          # joelho: "uh-ah"
cuica([(I[2]+.5,520,380,.2),(I[2]+.78,480,300,.3)],.28)              # aham...
SL=1.05
for k in range(5):
    t=I[3]+.25+k*SL
    for h in range(5):plin(t+.14+h*.022,(1300+h*140,),.045,30)
    baque(t+.36,.7);ad(F,t+.36,PC[39],.2)
j=[I[3]+.25+k*SL+.5 for k in range(5)]
for h in range(2):ad(F,j[0]+h*.13,PC[37],.5)                         # canela: toc toc
q=np.arange(int(.5*sr))/sr;ad(F,j[1],bp(rg.normal(0,1,len(q)),500,2600)*(np.sin(2*np.pi*4*q)**2)*np.exp(-q*1.5),.3)   # ofegante
plin(j[2],(1568,2093),.2,7,.09);ad(F,j[2]+.02,PC[46],.18)            # caixa registradora
q=np.arange(int(.38*sr))/sr;ad(F,j[3],np.sin(2*np.pi*(2350*q+3*np.sin(2*np.pi*28*q)))*np.minimum(1,q/.02)*np.minimum(1,(.38-q)/.05),.16)   # apito
for h in range(3):
    q=np.arange(int(.09*sr))/sr;ad(F,j[4]+h*.13,np.sin(2*np.pi*(260*q+(1700+h*250)*q*q))*np.sin(np.pi*q/.09),.35)     # gole d'agua
B0=I[4]+.2;baque(B0,1);ad(F,B0,PC[49],.35);ad(F,B0,PC[38],.4);mola(I[4]+.66,150,.26)
q=np.arange(int(.42*sr))/sr;ad(F,I[5]+.06,np.sin(2*np.pi*np.cumsum(np.geomspace(420,1500,len(q)))/sr)*np.sin(np.pi*q/.42)**.6,.17);mola(I[6],240,.36,.55)
plin(I[7]+.02,(1047,1319,1568,2093),.17,7,.055)                       # sorriso: plim
cuica([(I[7]+.45,430,620,.13),(I[7]+.62,430,620,.13),(I[7]+.80,430,780,.32),(I[7]+1.25,600,360,.36)],.3)   # cuica rindo
frase(E0,[(0,(69,73,76),1.4,.22),(2,(73,76,81),3.2,.23),(8,(69,73,76),1.4,.17),(10,(71,74,78),1.4,.17),(12,(73,76,79),3,.2)]);plin(E0+1,(1319,1760),.14)
T=D-.42;ad(M,T,metal((69,73,76,81),.3,.26));ad(M,T,PC[36],.6);ad(M,T,PC[49],.3);ad(M,T,norm(nt('electric_bass_pick',33,.35)),.45)
g=np.ones(len(M));g[int(I[3]*sr):int(I[4]*sr)]=.72                    # musica um pouco abaixo nas piadas
a0,a1=int((I[5])*sr),int((I[7])*sr);g[a0:a1]=.0;g=fftconvolve(g,np.ones(900)/900,'same');M*=g   # so um respiro no "48?!"
ir=rg.normal(0,1,int(.4*sr))*np.exp(-np.arange(int(.4*sr))/sr*11);ir/=np.sqrt((ir**2).sum())
x=M+F;x=x+.12*fftconvolve(x,ir)[:len(x)];x=np.tanh(x[:N]*1.1);x[-1500:]*=np.linspace(1,0,1500);x*=.86/np.abs(x).max()
w=wave.open('s.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
