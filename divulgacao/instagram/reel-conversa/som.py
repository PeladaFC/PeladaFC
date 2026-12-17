# musica e sons feitos do zero (sem direitos de terceiros): sambinha de cavaquinho, 120 bpm, com paradinhas nas piadas
import numpy as np,wave
from scipy.signal import lfilter,butter
sr=44100;D=25;N=D*sr;rng=np.random.default_rng(3);M=np.zeros(N+sr*3);F=np.zeros(N+sr*3)
def por(b,t,y,v=1):
    i=int(round(t*sr));b[i:i+len(y)]+=v*y[:len(b)-i]
def tom(f0,f1,d,q=22):
    t=np.arange(int(d*sr))/sr;f=np.linspace(f0,f1,len(t));return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-q*t)*np.minimum(1,t/.004)
hz=lambda m:440*2**((m-69)/12)
C={}
def corda(m,d=.5,g=.994):   # corda dedilhada
    if (m,d) in C:return C[m,d]
    p=sr/hz(m);n=int(p-.5);fr=p-.5-n;n2=int(d*sr);e=np.zeros(n2);e[:n]=lfilter([.6,.4],1,rng.uniform(-1,1,n));e[:n]-=e[:n].mean()
    a=np.zeros(n+3);a[0]=1;h=np.convolve([.5,.5],[1-fr,fr])*g;a[n:n+3]-=h
    y=lfilter([1],a,e);y*=np.minimum(1,(n2-np.arange(n2))/(.04*sr));C[m,d]=y/np.abs(y).max();return C[m,d]
def acorde(b,t,ns,v,d=.3,baixo=True):
    for k,m in enumerate(ns if baixo else ns[::-1]):por(b,t+k*.009,corda(m,d),v)
def ruido(d,q,lo,hi):
    n=int(d*sr);B,A=butter(2,[lo/(sr/2),hi/(sr/2)],'band');y=lfilter(B,A,rng.normal(0,1,n))*np.exp(-q*np.arange(n)/sr);return y/np.abs(y).max()
surdo=tom(92,58,.45,7);surdo2=tom(120,78,.3,11);tamb=ruido(.07,70,1500,4500)+.6*tom(900,820,.07,60);chk=ruido(.05,70,6000,14000)
caixa=ruido(.14,28,900,7000)
Am,E7,Dm,Cj,G7,Fj=[69,72,76,81],[68,71,74,80],[69,74,77,81],[67,72,76,79],[67,71,74,79],[69,72,77,81]
bx={id(Am):(45,40),id(E7):(40,47),id(Dm):(38,45),id(Cj):(48,43),id(G7):(43,50),id(Fj):(41,48)}
tele=[1,0,1,0,1,1,0,1,0,1,0,1,0,1,1,0]          # teleco-teco
cav=[1,0,0,1,0,0,1,0,0,1,0,1,0,0,1,0]
S=.125
def groove(a,z,ac,nivel=1,mel=None):
    k=0
    while a+k*S<z-1e-6:
        t=a+k*S;b=k%16;A=ac[(k//8)%len(ac)]
        por(M,t,chk,(.16 if b%4==2 else .09)*nivel)
        if tele[b]:por(M,t,tamb,.17*nivel)
        if cav[b]:acorde(M,t,A,.15*nivel,.22,b%4!=3)
        if b%8==0:por(M,t,surdo2,.38*nivel);por(M,t,corda(bx[id(A)][0],.4),.5)
        if b%8==4:por(M,t,surdo,.75*nivel);por(M,t,corda(bx[id(A)][1],.4),.42)
        if b%8==7:por(M,t,surdo2,.2*nivel)
        k+=1
def melodia(t,ns,v=.34):
    for dt,m in ns:
        if m:por(M,t+dt*S,corda(m,.45),v)
riff=[(0,88),(1,87),(2,88),(4,84),(6,81),(8,83),(9,82),(10,83),(12,80),(14,76)]
riff2=[(0,81),(2,84),(3,83),(4,81),(6,77),(8,76),(10,80),(11,83),(12,88)]
# dia 1: sambinha maroto; para no "COMO?" e no "4 minutos de audio nao"
groove(0,6.5,[Am,E7,Am,E7,Dm,E7,Am]);melodia(0,riff);melodia(2,riff);melodia(4,riff2)
acorde(M,6.5,E7,.3,.5);por(M,6.5,surdo,.9)
groove(7.5,9,[Dm,E7]);acorde(M,9,E7,.3,.5);por(M,9,surdo,.9)
groove(9.5,11,[Am,E7]);melodia(9.5,[(0,81),(1,83),(2,84),(4,86),(6,87),(8,88),(10,88),(11,88)])
# dias 2 e 3: sobe
for a,A in((11,Am),(12.25,Dm)):
    acorde(M,a,A,.28,.6);por(M,a,surdo,1)
    for k in range(2,10):por(M,a+k*S,caixa,.08+.025*k);por(M,a+k*S,tamb,.14)
    acorde(M,a+.5,A,.2,.2);acorde(M,a+.875,A,.2,.2)
groove(13.5,15,[Am,E7,Am]);melodia(13.5,riff[:8]);acorde(M,15,E7,.3,.8);por(M,15,surdo,.9)
# suspense (trêmulo) e fuga em disparada
for k in range(8):por(M,16+k*S,corda(76 if k%2 else 75,.2),.12+.025*k)
groove(17,18.5,[Am,E7,Am])
for k in range(12):por(M,17+k*S,corda([81,84,88,84,80,83,88,83,81,84,88,93][k],.25),.4);por(M,17+k*S,caixa,.16)
groove(19.5,21,[Dm,E7,E7],.7);melodia(19.5,[(0,77),(2,81),(4,80),(6,83),(8,86),(10,88)],.3)
# pagou: vira alegre
groove(21,24,[Cj,G7,Cj,Fj,G7,G7]);melodia(21,[(0,84),(2,88),(3,86),(4,84),(6,83),(8,86),(10,83),(12,84),(14,88),(16,91),(18,89),(19,88),(20,86),(22,83)],.38)
for t in(24,):acorde(M,t,[60,67,72,76,84],.3,.95);por(M,t,surdo,1);por(M,t,caixa,.3)
# efeitos
env=tom(520,900,.14);rec=np.concatenate([tom(880,880,.07,30),tom(1175,1175,.18,18)]);bum=tom(120,42,.7,6)
def sopro(d):
    n=int(d*sr);return np.convolve(rng.normal(0,1,n),np.ones(24)/24,'same')*np.sin(np.pi*np.arange(n)/n)**2
for t in(.03,2,4.5,6.5,9,15):por(F,t,env,.3)
for t in(1,3.5,5.5,7.5,10,14,21):por(F,t,rec,.2)
for t in(6.7,15.2):por(F,t,bum,.6)
por(F,10.75,sopro(.4),.45);por(F,16.1,sopro(.4),.3);por(F,17,sopro(.8),.5);por(F,22.3,sopro(.4),.4);por(F,22.5,bum,.45)
for k,f in enumerate((784,988,1319)):por(F,18.55+k*.11,tom(f,f,.5,8),.36)
# sala leve + mistura
W=M.copy()
for d,g in((.031,.16),(.047,.12),(.083,.07)):W[int(d*sr):]+=g*M[:-int(d*sr)]
x=(W*.85+F)[:N];x=np.tanh(x/np.percentile(np.abs(x),99)*1.15);x[-int(.25*sr):]*=np.linspace(1,0,int(.25*sr));x*=.92/np.abs(x).max()
w=wave.open('/tmp/reel/som.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
for a in np.arange(0,25,.5):print(a,round(20*np.log10(np.sqrt(np.mean(x[int(a*sr):int((a+.5)*sr)]**2))+1e-9),1),end=' | ')
