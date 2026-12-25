s_=open('v5.py').read()
s_=s_.replace("(.5 if fala else .07)","(.5 if fala else .022)")          # barulho dos clipes quase mudo: ele trocava a cada corte
s_=s_.replace("def bate(t,v=1):P(F,t,tom(130,36,.5,8),1.2*v);P(F,t,ruido(.2,22,150,3000),.6*v)","def bate(t,v=1):P(F,t,tom(120,40,.35,12),.8*v)")
exec(s_[:s_.index("n=int(TOT*sr);v=A")])
from scipy.signal import butter,sosfilt,fftconvolve
Z=np.load('/home/claude/w/sf/s.npz');Z={k:Z[k].astype(float) for k in Z.files};rg=np.random.default_rng(11);NN=int((TOT+4)*sr)
def flt(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo/(sr/2),'high',output='sos'),x)
    if hi:x=sosfilt(butter(o,hi/(sr/2),output='sos'),x)
    return x
T={k:np.zeros(NN) for k in('gl','gr','bx','vl','vr','kk','cx','pl','pr','lead')}
def nota(tr,k,m,t,d,v=1,cent=0,solta=.05,att=0):
    x=Z[f'{k}_{m}'];r=2**(cent/1200)
    n=int(min(d+solta,len(x)/sr/r-.02)*sr);y=np.interp(np.arange(n)*r,np.arange(len(x)),x);f=max(8,int(solta*sr));f=min(f,n);y[-f:]*=np.linspace(1,0,f)**1.5
    if att:a=int(att*sr);y[:a]*=np.linspace(0,1,a)
    i=max(0,int(t*sr));T[tr][i:i+n]+=v*y
def pw(t,m,d,v=1,solta=.06):          # acorde de rock: duas guitarras, uma de cada lado
    for tr,c in(('gl',-5),('gr',6)):
        q=t+abs(rg.normal(0,.004))+(.007 if tr=='gr' else 0);vv=v*rg.uniform(.92,1.05)
        for j,w_ in((0,1),(7,.85),(12,.7)):nota(tr,'distortion_guitar',m+j,q,d,vv*w_,c,solta)
def ab(t,m,v=1):                       # palhetada abafada
    for tr,c in(('gl',-5),('gr',6)):
        q=t+abs(rg.normal(0,.003))+(.006 if tr=='gr' else 0)
        for j,w_ in((0,1),(7,.8)):nota(tr,'distortion_guitar',m+j,q,.055,v*w_*rg.uniform(.9,1.05),c,.05)
def dr(k,t,v=1):
    n,tr={'b':(36,'kk'),'c':(38,'cx'),'h':(42,'pl'),'o':(46,'pr'),'p':(49,'pl'),'q':(57,'pr'),'r':(51,'pr'),'t1':(48,'pl'),'t2':(45,'pr'),'t3':(41,'kk')}[k]
    x=Z[f'percussion_{n}'];g_={'b':2.6,'c':1.5,'h':3.4,'o':2.0,'p':1.7,'q':1.7,'r':1.4,'t1':1.4,'t2':1.4,'t3':1.6}[k];i=int((t+rg.normal(0,.0015))*sr);i=max(0,i);T[tr][i:i+len(x)]+=v*g_*rg.uniform(.92,1.06)*x
bs=lambda t,m,d,v=1:nota('bx','electric_bass_pick',m,t,d,v,0,.04)
be=.4;C=be*4                       # 150 por minuto, compasso de 1,6 s, SEMPRE na mesma batida
R1=[(0,0,1.5,0),(1.5,0,.5,1),(2,3,1,0),(3,0,.5,1),(3.5,5,1,0),(4.5,0,.5,1),(5,0,.5,1),(5.5,3,1,0),(6.5,0,.5,1),(7,-2,1,0)]
R2=[(0,0,1.5,0),(1.5,0,.5,1),(2,3,1,0),(3,0,.5,1),(3.5,7,1.5,0),(5,5,1,0),(6,3,1,0),(7,-2,1,0)]
def cheio(t,k=0,v=1,prat=False,meio=False):
    h=be/2;L_=4 if meio else 8
    for p_,n_,d_,m_ in(R1 if k%2==0 else R2):
        if p_>=L_:continue
        d_=min(d_,L_-p_)
        (ab(t+p_*h,40+n_,v) if m_ else pw(t+p_*h,40+n_,d_*h*.96,v))
        bs(t+p_*h,28+n_,d_*h*.95,v)
    for e in range(L_):dr('o' if e%2==0 else 'h',t+e*h,(.8 if e%2==0 else .5)*v)
    for e in(0,3,5)[:2 if meio else 3]:dr('b',t+e*h,v)
    for e in(2,6)[:1 if meio else 2]:dr('c',t+e*h,v)
    if prat:dr('p',t,1.0*v);dr('q',t,.8*v)
def virada(t,b_=2):                    # so bateria, dentro da batida
    s4=be/4;sq=['c','c','t1','t1','t2','t2','t3','t3'] if b_==2 else ['c','t1','t2','t3']
    for i,k in enumerate(sq):dr(k,t+i*s4,.7+.35*i/len(sq))
# ---------- uma musica so, sem parar, do comeco ate a caneta
cheio(0,0,1,True)
pw(C,40,C*.98,1,.35);bs(C,28,C*.95);dr('p',C,.9)
for e in range(8):dr('r',C+e*be/2,.7)
dr('b',C);dr('c',C+2*be,.7);dr('b',C+3*be,.7)
cor=[40,47,52,55,59,64,59,55]                                             # violao de aco: "cara calmo"
for e in range(8):
    for tr,c in(('vl',-3),('vr',4)):nota(tr,'acoustic_guitar_steel',cor[e],2*C+e*be/2+(.008 if tr=='vr' else 0),1.1,1.5 if e else 1.8,c,.4)
    dr('r',2*C+e*be/2,.35)
bs(2*C,28,C*.9,.7)
for e in range(8):                                                         # "so na resenha, viu?": o violao continua manso
    for tr,c in(('vl',-3),('vr',4)):nota(tr,'acoustic_guitar_steel',[43,50,55,59,62,59,55,50][e],3*C+e*be/2+(.008 if tr=='vr' else 0),1.1,1.35,c,.4)
    dr('r',3*C+e*be/2,.3)
bs(3*C,31,C*.8,.6)
for e in range(8):                                                         # "vixe... ele veio": so o baixo andando, medo
    bs(4*C+e*be/2,[28,28,29,28,28,28,31,29][e],be/2*.8,.85);dr('h',4*C+e*be/2,.35)
dr('b',4*C,.8);dr('b',4*C+2*be,.8)
for e in range(16):                                                       # a bola vai rolar: cresce
    t=5*C+e*be/4;ab(t,40,.45+.5*e/16)
    if e%2==0:bs(t,28,be/2*.9,.6+.3*e/16)
    if e<8:
        if e%4==0:dr('b',t,.8)
        dr('h',t,.5)
virada(5*C+2*be,2)
for k in range(4):cheio((6+k)*C,k,1,k in(0,2))
cheio(10*C,0,1,True,True)
QB=10*C+2*be
t=QB;pw(t,40,be*.9,1,.2);dr('p',t,.9)                                     # "foi na bola": baixo e bateria na manha
for i,(p_,n_) in enumerate(((0,0),(1.5,0),(2,3),(3,5),(3.5,3),(5,0),(6,-2),(7,-2))):bs(t+p_*be/2,28+n_,be/2*.9,1.05)
for e in range(8):dr('h',t+e*be/2,.7 if e%2==0 else .45)
for e in(0,3,5):dr('b',t+e*be/2)
for e in(2,6):dr('c',t+e*be/2,.8)
k=0;QM=QB+C                                                               # o menino: abafado, sem parar a batida
while QM+k*be/2<bl[13]-.12:
    t=QM+k*be/2;ab(t,40+(1 if k%8 in(6,7) else 0),.75);bs(t,28+(1 if k%8 in(6,7) else 0),be/2*.85,.8);dr('h',t,.5)
    if k%4==0:dr('b',t,.9)
    if k%8==4:dr('c',t,.55)
    k+=1
t=bl[13]-.02;nota('gl','distortion_guitar',52,t-.0,1.5,.35,0,1.2);nota('gr','distortion_guitar',59,t,1.5,.3,0,1.2)   # nota que vai morrendo sozinha
t=bl[14]+.12;pw(t,40,1.5,1.05,1.0);bs(t,28,1.5,1,);dr('p',t,1.1);dr('q',t,1);dr('b',t);dr('c',t,.9)                    # tombo: guitarrada que some no silencio
g0=bl[17];                                                                # volta na batida com o soco
for i in range(4):ab(g0-2*be+i*be/4,40,.8);bs(g0-2*be+i*be/4,28,be/4*.9,.8)
virada(g0-be,1)
j=0
while g0+(j+1)*C<TOT-.9:cheio(g0+j*C,j,1,j%2==0);j+=1
t=g0+j*C;print('final em',round(t,2),'de',round(TOT,2));pw(t,40,1.2,1.05,.8);bs(t,28,1.2);dr('p',t,1.1);dr('q',t,1);dr('b',t);dr('c',t)
# ---------- mesa de som
def rms(x):q=x[np.abs(x)>1e-4];return np.sqrt((q**2).mean())
def comp(x,al=.5):                     # compressao suave so para juntar os instrumentos
    e=np.sqrt(np.maximum(1e-9,np.convolve(x**2,np.ones(2205)/2205,'same')));return x*(np.maximum(e,.02)/.1)**(-al*.45)
gui=[flt(T[k],95,6500) for k in('gl','gr')];ref=rms(gui[0]);gui=[g/ref*.105 for g in gui]
gui=[g-.45*flt(g,1800,3600,1) for g in gui]                                 # abre espaco para a voz
bx=flt(T['bx'],40,2500);bx=np.tanh(bx/rms(bx)*.095*2)/2;ks=lambda x,v:x*v
bat=flt(T['kk'],35,None)*1.15+T['cx']*1.35;vio=[T['vl']*.75,T['vr']*.75]
ir=[rg.normal(0,1,int(.45*sr))*np.exp(-np.arange(int(.45*sr))/sr*11) for _ in range(2)];ir=[flt(i,250,6000)/np.sqrt((i**2).sum()) for i in ir]
out=[]
for lado in(0,1):
    o_=1-lado;m=gui[lado]*1.0+gui[o_]*.22+bx+bat+(T['pl'] if lado==0 else T['pr'])*.95+(T['pr'] if lado==0 else T['pl'])*.6+vio[lado]+vio[o_]*.3
    sala=fftconvolve(T['cx']*.5+T['kk']*.12+gui[lado]*.35+vio[lado]*.4,ir[lado])[:NN];out.append(np.tanh(comp(m+.16*sala)*1.25))
n=int(TOT*sr);esc=np.percentile(np.abs(out[0]),99.5)
v=A[:n]*.92+R[:n]*.9+F[:n]*.26
# voz por cima com um abaixar LENTO e pequeno (3 dB), sem sobe-e-desce por palavra
fala=(np.convolve(np.abs(A[:n]+R[:n]*(R[:n]**2>.0025)),np.ones(int(.05*sr))/(.05*sr),'same')>.012).astype(float)
jan=int(.9*sr);cs=np.cumsum(np.concatenate([[0],np.pad(fala,(jan//2,jan-jan//2))]));f1=np.clip((cs[jan:]-cs[:-jan])[:n]/jan*2,0,1);gan=.33*(1-.3*f1)
x=np.stack([v+o[:n]/esc*gan for o in out],1);x=np.tanh(x*1.02);f=int(.35*sr);x[-f:]*=np.linspace(1,0,f)[:,None];x*=.88/np.abs(x).max()
def grava(nm,x):
    w=wave.open(nm,'w');w.setnchannels(2);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
grava('rock5.wav',x);grava('so5.wav',np.stack([np.clip(o[:n]/esc*.6,-1,1) for o in out],1))
m=np.mean(out,0)[:n]/esc
print('so musica dB/0,5s',[int(20*np.log10(np.sqrt((m[i*sr//2:(i+1)*sr//2]**2).mean())+1e-6)) for i in range(int(TOT*2))])

q0,q1=int(6.4*sr),int(12.8*sr)
for nm,y in(('guit',gui[0]),('baixo',bx),('bumbo',flt(T['kk'],35)*1.15),('caixa',T['cx']*1.35),('pratos',T['pl']*.95),('voz',A*.92*esc/.3)):print(nm,'rms',round(float(np.sqrt((y[q0:q1]**2).mean())),3),'pico',round(float(np.percentile(np.abs(y[q0:q1]),99.8)),2))
print('maior salto',np.abs(np.diff(m)).max().round(2))
