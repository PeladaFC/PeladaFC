# Batida do Cachinho: composicao propria, tudo sintetizado aqui (sem amostra de ninguem). uso: python3 batida_do_cachinho.py saida.wav
import sys,wave,numpy as np
from scipy.signal import butter,sosfilt,fftconvolve
sr=44100;rg=np.random.default_rng(3);BPM=130;q=60/BPM/4;BAR=16*q;NB=8
N=int((NB*BAR+2.2)*sr);tr={k:np.zeros((2,N)) for k in('kick','bass','clap','hat','bell','pad','fx','perc')}
def flt(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo/(sr/2),'high',output='sos'),x,axis=-1)
    if hi:x=sosfilt(butter(o,hi/(sr/2),output='sos'),x,axis=-1)
    return x
def put(k,t,x,v=1,pan=0):
    i=int(t*sr)
    if i<0 or i>=N:return
    x=x[:N-i];tr[k][0,i:i+len(x)]+=v*np.sqrt((1-pan)/2)*1.41*x;tr[k][1,i:i+len(x)]+=v*np.sqrt((1+pan)/2)*1.41*x
tt=lambda d:np.arange(int(d*sr))/sr
hz=lambda m:440*2**((m-69)/12)
def fim(x,d=.006):n=int(d*sr);x=x.copy();x[-n:]*=np.linspace(1,0,n);return x
# --- timbres
t=tt(.34);KICK=fim(np.tanh(2.4*np.sin(2*np.pi*np.cumsum(48+190*np.exp(-t*38)+500*np.exp(-t*220))/sr)*np.exp(-t*9)))+0
KICK[:400]+=.35*rg.normal(0,1,400)*np.linspace(1,0,400)**2
def clap():
    t=tt(.24);n=flt(rg.normal(0,1,len(t)),900,7500);e=sum(np.where(t>=d,np.exp(-(t-d)*a),0) for d,a in((0,190),(.011,190),(.022,190),(.031,24)))
    s=np.sin(2*np.pi*np.cumsum(190+120*np.exp(-t*60))/sr)*np.exp(-t*30);return fim(np.tanh(1.3*n*e+.8*s))
def lata(f=1):                                                # estalo metalico de baile
    t=tt(.13);x=sum(np.sin(2*np.pi*f*h*t+p)*a for h,a,p in((820,1,0),(1310,.7,1),(2140,.55,2),(3370,.35,.5)));return fim(np.tanh(1.6*x*np.exp(-t*42)))
def hat(d):t=tt(d);return fim(flt(rg.normal(0,1,len(t)),7500)*np.exp(-t*(5/d)))
def bell(m,d):                                               # sino de cowbell, com um tico de distorcao
    t=tt(d+.12);f=hz(m);x=np.sign(np.sin(2*np.pi*f*t))*.55+np.sign(np.sin(2*np.pi*f*1.4826*t))*.28+np.sin(2*np.pi*f*2*t)*.3
    e=np.exp(-t*5.5)*.7+np.exp(-t*30)*.5;return fim(flt(np.tanh(1.5*x*e),260,6200),.03)
def bass(m,d,de=None):                                        # 808 com distorcao, para aparecer ate no celular
    t=tt(d);f=np.full(len(t),hz(m))
    if de is not None:f=hz(m)*2**((de-m)/12*np.exp(-t*24))
    x=np.sin(2*np.pi*np.cumsum(f)/sr);y=np.tanh(3.2*x)*.6+x*.5;y+=.22*np.tanh(6*np.sin(4*np.pi*np.cumsum(f)/sr))
    return fim(y*np.minimum(1,t/.004)*np.exp(-t*1.3),.02)
def pad(ms,d,cut):
    t=tt(d);x=np.zeros((2,len(t)))
    for m in ms:
        for l in(0,1):
            for c in(-.08,.05,.11):x[l]+=2*((hz(m+c*(1 if l else -1))*t+rg.random())%1)-1
    return flt(x,180,cut)/len(ms)/3
def sobe(d):
    t=tt(d);n=rg.normal(0,1,len(t));a=flt(n,500,1500);b=flt(n,3000,9000);k=t/d;return fim((a*(1-k)+b*k)*k**2.2)
def apito(d):
    t=tt(d);tri=1+.5*np.sign(np.sin(2*np.pi*33*t));return fim((np.sin(2*np.pi*2850*t)+.6*np.sin(2*np.pi*3080*t))*tri*np.minimum(1,t/.01)*.4,.03)
# --- partes. "tum tcha-tcha tum-tum tcha"
RIFF=[[(0,77,2),(3,77,2),(6,80,2),(8,79,1.5),(10,75,1.5),(12,77,2),(15,72,1)],
      [(0,77,2),(3,80,2),(6,84,2),(8,82,1.5),(10,80,1.5),(12,79,2),(14,75,2)]]
GR=[[(0,29,2.6,41),(3,29,2.4,None),(8,29,1.8,None),(10,32,2,None),(14,27,1.8,None)],[(0,25,2.6,37),(3,25,2.4,None),(8,27,1.8,None),(10,27,2,None),(14,28,1.8,None)]]
def bat(c,v=1,cheio=True,ate=16):
    T=c*BAR
    for e in(0,8,10)+((15,) if c%2 else ()):
        if e<ate:put('kick',T+e*q,KICK,(1 if e!=15 else .6)*v)
    for e in(3,6,12):
        if e<ate:put('clap',T+e*q,clap(),(.8 if e!=12 else 1)*v,rg.uniform(-.1,.1))
    if cheio:
        for e in(3,6,11,14):
            if e<ate:put('perc',T+e*q,lata(1 if e in(3,11) else 1.19),.5*v,.35 if e%2 else -.35)
    for e in range(0,min(16,ate)):
        if e%2==0 or cheio:put('hat',T+e*q,hat(.045 if e%4!=2 else .12),(.5 if e%4==2 else .26)*v,.2)
    if c%4==3 and ate==16:
        for j in range(6):put('hat',T+(14+j/3)*q,hat(.03),.22+.05*j,-.2)
def linha(c,v=1,ate=16):
    for e,m,d,de in GR[c%2]:
        if e<ate:put('bass',c*BAR+e*q,bass(m,min(d,ate-e)*q,de),v)
def riff(c,v=1,oit=0,ate=16):
    for e,m,d in RIFF[c%2]:
        if e<ate:put('bell',c*BAR+e*q,bell(m+oit,d*q),v,-.12);put('bell',c*BAR+(e+3)*q,bell(m+oit,d*q),.2*v,.6)
def teto(c,n,v,cut):x=pad([53,60,65,68] if c%2==0 else [49,56,61,65],n*q,cut);i=int(c*BAR*sr);x=x[:,:N-i];tr['pad'][:,i:i+x.shape[1]]+=v*x
# 0: abre a pelada (riff abafado e subida) | 1 a 4: ele joga todo dia | 5: o celular toca, some tudo | 6 e 7: DEU CERTO
riff(0,.75);teto(0,16,.8,900);put('fx',0,apito(.12),.5);put('fx',.17,apito(.32),.5);put('fx',BAR/2,sobe(BAR/2),.55)
for j in range(8):put('clap',BAR/2+j*2*q*(1 if j<4 else 0)+(0 if j<4 else (8+(j-4))*q) if j<4 else BAR*.75+(j-4)*q,clap(),.3+.07*j)
for c in(1,2,3,4):bat(c,1,c>1);linha(c);riff(c,1);teto(c,16,.35,1400)
riff(5,.55,0,8);teto(5,16,.7,800);put('fx',5*BAR+q*8,sobe(q*6),.6)
for e in(0,8):put('kick',5*BAR+e*q,KICK,.7)
for c in(6,7):bat(c,1.05);linha(c,1.05);riff(c,.95);riff(c,.45,12);teto(c,16,.45,2600)
put('fx',6*BAR,fim(flt(rg.normal(0,1,int(1.6*sr)),2500)*np.exp(-tt(1.6)*3)),.45);put('fx',1*BAR,fim(flt(rg.normal(0,1,int(1.4*sr)),2500)*np.exp(-tt(1.4)*3)),.4)
F=NB*BAR;put('kick',F,KICK,1.1);put('clap',F,clap(),1);put('bass',F,bass(29,1.3,41),1.05);put('bell',F,bell(77,.7),1);put('bell',F,bell(89,.7),.5)
# --- mesa: o grave abaixa quando o bumbo bate
duck=np.ones(N)
k=np.abs(tr['kick'][0]);pos=np.flatnonzero((k[1:]>.25)&(k[:-1]<=.25));ult=-sr
for i in pos:
    if i-ult>.09*sr:n=min(int(.16*sr),N-i);duck[i:i+n]=np.minimum(duck[i:i+n],.35+.65*np.linspace(0,1,n)**.8);ult=i
V=dict(kick=.80,bass=.44,clap=.64,hat=.30,bell=.25,pad=.30,fx=.30,perc=.20)
ir=[flt(rg.normal(0,1,int(.5*sr))*np.exp(-np.arange(int(.5*sr))/sr*11),400,7000) for _ in(0,1)];ir=[i/np.sqrt((i**2).sum()) for i in ir]
mix=np.zeros((2,N));send=np.zeros((2,N))
for n_,x in tr.items():
    y=x*V[n_]*(duck if n_ in('bass','pad') else 1);mix+=y
    send+=y*{'clap':.22,'bell':.25,'fx':.3,'perc':.2}.get(n_,0)
mix+=np.stack([fftconvolve(send[l],ir[l])[:N] for l in(0,1)])
mix=flt(mix,28);mix=np.tanh(mix*1.25)
L=int((F+1.5)*sr);x=mix[:,:L].T;f=int(.3*sr);x[-f:]*=np.linspace(1,0,f)[:,None];x*=.89/np.abs(x).max()
w=wave.open(sys.argv[1],'w');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
print('duracao',round(L/sr,2),'compasso',round(BAR,3))
m=x.mean(1);print('dB por meio compasso',[int(20*np.log10(np.sqrt((m[int(i*BAR/2*sr):int((i+1)*BAR/2*sr)]**2).mean())+1e-6)) for i in range(NB*2)])
for n_,y in tr.items():print(n_,round(float(np.sqrt((y[:,int(BAR*2*sr):int(BAR*4*sr)]**2).mean()))*V[n_],3))
