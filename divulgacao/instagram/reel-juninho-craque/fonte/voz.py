# corta as falas, acelera e monta a linha do tempo; tudo o mais (telas, cenas, som) le tempos.json
import subprocess,numpy as np,json,wave
sr=44100;V=1.3
x=np.frombuffer(subprocess.run(f'ffmpeg -v error -i nar.wav -ac 1 -ar {sr} -af highpass=f=80 -f f32le -'.split(),capture_output=True).stdout,'<f4').astype(float)
def p(a,b,v=V):
    y=x[int(a*sr):int(b*sr)].copy();f=int(.012*sr);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f)
    r=subprocess.run(f'ffmpeg -v error -f f32le -ar {sr} -ac 1 -i - -af atempo={v} -f f32le -'.split(),input=y.astype('<f4').tobytes(),capture_output=True).stdout
    return np.frombuffer(r,'<f4').astype(float)
q24=lambda t:round(t*24)/24
O=[];T={}
def poe(t,y):O.append((t,y));return t+len(y)/sr
e=poe(.06,p(0,2.5));T['joelho']=q24(e+.0);e=poe(T['joelho']+.04,p(3.66,5.0));T['beto']=q24(e+.02);e=poe(T['beto']+.1,p(5.0,5.72,1.1));T['V']=q24(e+.12)
IT=[((8.32,8.84),(8.96,10.2)),((10.6,11.1),(11.4,12.58)),((13.0,13.38),(13.58,14.66)),((15.04,15.82),(16.08,16.62)),((17.56,18.42),(18.62,19.98))]
t=T['V']+.27;st=[];jo=[];fj=[]
for k,(a,b) in enumerate(IT):
    st.append(t-T['V']);e=poe(t,p(*a));e+=.05;jo.append(e-T['V']);e=poe(e,p(*b))
    if k==3:contra=e+.22;T['contra']=contra-T['V'];e=poe(contra,p(17.08,17.5,1.05))
    fj.append(e-T['V']);t=e+.13
T['st'],T['jo'],T['fj']=st,jo,fj
T['B']=q24(t+.02);e=poe(T['B']+.22,p(20.34,21.5));e=poe(e+.06,p(21.86,22.6,1.1));T['su']=q24(e+.05);e=poe(T['su']+.46,p(23.0,23.36,1.0));T['sorri']=q24(e+.12);e=poe(T['sorri']+.1,p(23.58,24.32,1.0))
T['C']=q24(e+.5);e=poe(T['C']+.12,p(24.56,26.5));e=poe(e+.12,p(26.82,27.64));T['fim']=20.041666666666668   # sem 'link na bio' (26/12)
n=np.zeros(int((T['fim']+1)*sr))
for t,y in O:i=int(t*sr);n[i:i+len(y)]+=y
np.save('voz.npy',n);json.dump(T,open('tempos.json','w'));print({k:(round(v,2) if not isinstance(v,list) else [round(a,2) for a in v]) for k,v in T.items()})
