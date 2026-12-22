import sys,math,numpy as np,time,ctypes
from scipy.spatial import Delaunay
from shapely.geometry import Polygon,Point
import shapely
tipo=sys.argv[1]; H=float(sys.argv[2]); NF=int(sys.argv[3]); S=.001
def bz(P,n=60):
    P=np.array(P,float); t=np.linspace(0,1,n)[:,None]; return (1-t)**3*P[0]+3*t*(1-t)**2*P[1]+3*t*t*(1-t)*P[2]+t**3*P[3]
def rs(C,h):
    d=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))]; n=max(2,int(round(d[-1]/h))); u=np.linspace(0,d[-1],n+1); return np.c_[np.interp(u,d,C[:,0]),np.interp(u,d,C[:,1])]
j=lambda *a:np.vstack([a[0]]+[x[1:] for x in a[1:]])
N=(411,78)
topo=rs(j(np.array([N,(398,86)],float),bz([(398,86),(340,118),(270,138),(215,162)]),bz([(215,162),(175,182),(150,215),(132,262)]),np.array([(132,262),(48,452)],float)),H)
punho=rs(bz([(48,452),(92,488),(150,512),(212,520)]),H)
lado=bz([(246,392),(254,560),(240,800),(230,1030)],200); lado=lado[lado[:,1]<=872]
baixo=rs(np.array([(212,520),(246,392)],float),H); lat=rs(lado,H)
hx,hy=lat[-1]; barra=rs(bz([(hx,hy),(hx+90,hy+22),(420,hy+28),(500,hy+28)]),H)
gola={'v':bz([(411,78),(428,134),(466,176),(500,211)]),'padre':bz([(411,78),(424,124),(450,152),(500,158)]),'costas':bz([(411,78),(440,99),(470,99),(500,99)])}
def painel(gk):
    g=rs(gola[gk],H)
    meia=[('T',topo),('P',punho),('B',baixo),('L',lat),('H',barra)]
    E=j(*[m[1] for m in meia])            # gola->...->barra centro
    D=E[::-1].copy(); D[:,0]=1000-D[:,0]
    G=j(np.c_[1000-g[:,0],g[:,1]],g[::-1])
    borda=np.vstack([E,D[1:],G[1:-1]]); nb=len(borda)
    pol=Polygon(borda).buffer(0)
    a=H; ys=np.arange(60,930,a*.866); pts=[]
    for k,y in enumerate(ys): pts+= [(x+(k%2)*a/2+a*.25,y) for x in np.arange(500-a*60*1.5,500+a*90,a)]
    pts=np.array(pts); ins=shapely.contains_xy(pol.buffer(-.55*H),pts[:,0],pts[:,1]); P=np.vstack([borda,pts[ins]])
    T=Delaunay(P).simplices; c=P[T].mean(1); T=T[shapely.contains_xy(pol,c[:,0],c[:,1])]
    u1=P[T[:,1]]-P[T[:,0]]; u2=P[T[:,2]]-P[T[:,0]]; ar=u1[:,0]*u2[:,1]-u1[:,1]*u2[:,0]; T=T[abs(ar)>1e-3*H*H]; ar=ar[abs(ar)>1e-3*H*H]; T[ar<0]=T[ar<0][:,::-1]
    nE=len(E); a=len(topo)-1; b=a+len(punho)-1; c2=b+len(baixo)-1+len(lat)-1
    seam=list(range(0,a+1))+list(range(b,c2+1)); esp=[ (2*(nE-1)-i) for i in seam]
    return P,T,seam+esp,nb
PF,TF,sF,_=painel('v' if tipo=='v' else 'padre'); PB,TB,sB,_=painel('costas')
assert len(sF)==len(sB) and np.allclose(PF[sF],PB[sB],atol=1e-6),'costura'
w3=lambda P,y:np.c_[(P[:,0]-500)*S,np.full(len(P),y),-P[:,1]*S]
V=np.vstack([w3(PF,-.165),w3(PB,.165)]); nF=len(PF)
F=[tuple(t[::-1]) for t in TF]+[tuple(t+nF) for t in TB]   # normais para fora
E=[(a,b+nF) for a,b in zip(sF,sB)]

print('vertices',len(V),flush=True); F=np.array(F); E=np.array(E)
# ---- manequim como campo de distancia
gh=.006; o=np.array([-.62,-.26,-1.0]); n=np.array([int(1.24/gh),int(.52/gh),int(1.1/gh)])
g3=[o[k]+gh*np.arange(n[k]) for k in range(3)]; x,y,z=np.meshgrid(*g3,indexing='ij')
pr=np.array([(-120,.052,.056,.016),(40,.054,.058,.014),(85,.062,.064,.012),(108,.090,.068,.012),(130,.140,.076,.012),(155,.180,.081,.012),(200,.197,.086,.011),(270,.196,.101,.005),(340,.190,.114,-.006),(430,.177,.105,-.003),(540,.158,.092,.0),(640,.154,.091,.0),(760,.165,.100,.002),(860,.174,.106,.004),(1100,.178,.108,.004)])
pp=-z*1000; k=np.hanning(31);k/=k.sum(); py=np.linspace(-120,1100,1221)
A,Bb,C=[np.interp(pp,py,np.convolve(np.pad(np.interp(py,pr[:,0],pr[:,q]),15,'edge'),k,'valid')) for q in(1,2,3)]
e=2.35; X0=np.abs(x)/A; Y0=np.abs(y-C)/Bb; k0=(X0**e+Y0**e)**(1/e)+1e-6; tor=(k0-1)*np.minimum(A,Bb)*(.6+.4*np.minimum(1,k0))
def braco(sg,gr):
    a0=np.array([sg*.182,.004,-.192]); an=math.radians(gr+sg*1.2); d=np.array([sg*math.sin(an),-.03,-math.cos(an)]); d/=np.linalg.norm(d)
    q=[x-a0[0],y-a0[1],z-a0[2]]; l=np.clip(sum(q[i]*d[i] for i in range(3)),0,.7); r=np.interp(l,[0,.05,.12,.25,.40,.7],[.064,.068,.065,.056,.048,.036]); return np.sqrt(sum((q[i]-d[i]*l)**2 for i in range(3)))-r
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
campo=lambda gr:su(su(tor,braco(1,gr),.03),braco(-1,gr),.03).astype('float32')
G=campo(37)
# ---- molas
ed=np.sort(np.vstack([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1); ed=np.unique(ed,axis=0)
op={}
for t in F:
    for a,b,c in((t[0],t[1],t[2]),(t[1],t[2],t[0]),(t[2],t[0],t[1])): op.setdefault((min(a,b),max(a,b)),[]).append(c)
bd=np.array([v for v in op.values() if len(v)==2]); P2=np.vstack([PF,PB])*S
from shapely import LineString,points,distance
gola_=np.zeros(len(V))
for (P,gk,of) in ((PF,'v' if tipo=='v' else 'padre',0),(PB,'costas',nF)):
    g=gola[gk]; ln=LineString(np.vstack([g,np.c_[1000-g[::-1,0],g[::-1,1]]])); gola_[of:of+len(P)]=np.clip((29-distance(ln,points(P)))/3,0,1)
punh=np.zeros(len(V)); ln=[LineString(punho),LineString(np.c_[1000-punho[:,0],punho[:,1]])]
for l in ln: punh=np.maximum(punh,np.clip((22-distance(l,points(P2*1000)))/3,0,1))
bar=np.clip((18-distance(LineString(np.vstack([barra,np.c_[1000-barra[::-1,0],barra[::-1,1]]])),points(P2*1000)))/3,0,1)
firme=np.maximum(np.maximum(gola_,punh*.6),bar*.5)
dist=lambda e:np.linalg.norm(P2[e[:,0]]-P2[e[:,1]],axis=1)
rng=np.random.default_rng(5); Le=dist(ed)*(1-.045*(gola_[ed].min(1))); Lb=dist(bd)*(1-.045*gola_[bd].min(1))
esc=H/6; We=np.full(len(ed),2e-7*1); Wb=(FLEX:=float(sys.argv[4]) if len(sys.argv)>4 else 3e-4)/(1+25*firme[bd].min(1))
C_=np.vstack([ed,bd]); L_=np.r_[Le,Lb]; W_=np.r_[We,Wb]; pm=rng.permutation(len(C_)); C_,L_,W_=C_[pm],L_[pm],W_[pm]
pin=np.zeros(len(V),'float32'); sh=np.r_[np.arange(nF),np.arange(len(PB))+nF]; PP=np.vstack([PF,PB]); com=np.zeros(len(V),bool); com[np.r_[sF,np.array(sB)+nF]]=True; pin[com&(PP[:,1]<175)&(np.abs(PP[:,0]-500)<300)]=.05
X=V.astype('float32').copy(); X[:,1]+=rng.normal(0,.0006,len(X)); X=np.ascontiguousarray(X,'float32'); Vel=np.zeros_like(X)
lib=ctypes.CDLL('./pano.so'); fp=lambda a:np.ascontiguousarray(a,'float32').ctypes.data_as(ctypes.c_void_p); ip=lambda a:np.ascontiguousarray(a,'int32').ctypes.data_as(ctypes.c_void_p)
keep=[np.ascontiguousarray(a,'int32') for a in(C_,E,n)]+[np.ascontiguousarray(a,'float32') for a in(L_,W_,G,o)]
pt=lambda a:a.ctypes.data_as(ctypes.c_void_p); fl=ctypes.c_float; t=time.time()
for q in range(0,NF,5):
    if 120<=q<=240: G=campo(37-11*(q-120)/120); keep[5]=np.ascontiguousarray(G)
    lib.roda(len(X),pt(X),pt(Vel),len(C_),pt(keep[0]),pt(keep[3]),pt(keep[4]),len(E),pt(keep[1]),pt(keep[5]),pt(keep[2]),pt(keep[6]),fl(gh),5,24,q,90,fl(.004),fl(.02 if q<250 else .15),fl(.997 if q<NF-80 else .97),fl(9.81),pt(pin),fl(-.004))
    s=np.linalg.norm(X[E[:,0]]-X[E[:,1]],axis=1)*1000; q%60==55 and print(q+5,round(time.time()-t),'s costura',s.max().round(1),'vel',np.abs(Vel).mean().round(4),'z',X[:,2].min().round(3),flush=True)
X[E[:,0]]=X[E[:,1]]=(X[E[:,0]]+X[E[:,1]])/2
np.savez(f'sim-{tipo}.npz',X=X,F=F,UV=np.vstack([PF,PB])/[1000,1100],mi=np.r_[np.zeros(len(TF),int),np.ones(len(TB),int)],E=E,gola=gola_,punho=punh,barra=bar)
