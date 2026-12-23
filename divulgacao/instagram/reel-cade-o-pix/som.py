# 4) vozes, sambinha, trombone e efeitos (gera som.wav)
import wave,subprocess,numpy as np
src=open('../reel-conversa/som.py').read()
exec(src[:src.index('# dia 1:')].replace('D=25;','D=22;'))
CL=[(1,1.2,6.75),(2,.4,4.2),(3,.58,1.76),(3,2.42,5.3),(2,4.66,6.45)]
E0=364/24;TOT=E0+142/24;V=np.zeros(N+sr*3);t=0;ini=[]
for c,a,b in CL:
    a=round(a*24)/24;b=round(b*24)/24;ini.append(t)
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'cenas/c{c}.mp4','-ac','1','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
    B_,A_=butter(2,90/(sr/2),'high');x=lfilter(B_,A_,x);fr=np.sqrt((x[:len(x)//2205*2205].reshape(-1,2205)**2).mean(1));voz=np.percentile(fr,92)
    s=x[int(a*sr):int(b*sr)].copy()*(.2/voz);f=int(.02*sr);s[:f]*=np.linspace(0,1,f);s[-f:]*=np.linspace(1,0,f);por(V,t,s);print(c,round(t,2),round(voz,4));t+=b-a
s4=ini[4]
# musica: baixinha no dialogo, para no "Amanha nada", volta alegre no app
groove(0,9,[Am,E7,Am,E7,Dm,E7,Am,E7]);acorde(M,ini[2],E7,.2,.4)
groove(ini[3]+.1,s4-.1,[Am,E7]);G1=M.copy();M[:]=0
X=[Cj,G7,Cj,Fj];alegre=[(0,84),(2,88),(3,86),(4,84),(6,83),(8,86),(10,83),(12,84),(14,88),(16,91),(18,89),(19,88),(20,86),(22,83),(24,84),(28,88)]
groove(E0,E0+4.5,X);melodia(E0,alegre,.38);melodia(E0+4,[(0,84),(2,86)],.38);acorde(M,E0+4.5,[60,67,72,76,84],.32,1.3);por(M,E0+4.5,surdo,1);G2=M.copy()
# trombone triste na cara do Dudu
def tromb(f0,f1,d):
    q=np.arange(int(d*sr))/sr;f=np.linspace(f0,f1,len(q))*(1+.012*np.sin(2*np.pi*5.5*q)*(d>.4));ph=2*np.pi*np.cumsum(f)/sr;y=sum(np.sin(k*ph)/k**1.15 for k in range(1,9));return y/np.abs(y).max()*np.minimum(1,q/.03)*np.minimum(1,(d-q)/.08)
for a,f0,f1,d in((.12,233,226,.26),(.44,220,213,.26),(.76,208,185,.8)):por(F,s4+a,tromb(f0,f1,d),.26)
q=np.arange(int(.3*sr))/sr;zz=np.sign(np.sin(2*np.pi*120*q))*np.exp(-9*q)*(np.sin(2*np.pi*23*q)>0);por(F,2.76-1.2,zz,.11);por(F,2.78-1.2,tom(1760,1760,.3,12),.1)
def sopro(d,lo,hi):
    n=int(d*sr);return ruido(d,0,lo,hi)*np.sin(np.pi*np.arange(n)/n)**2
por(F,E0-.2,sopro(.45,900,7000),.3)
tp=E0+(12.4-11.04);por(F,tp,tom(1100,700,.06,60),.45);por(F,tp+.05,tom(1320,1320,.3,12),.18);por(F,tp+.13,tom(1760,1760,.35,11),.18)
l0=E0+63/24;por(F,l0+.45,tom(120,42,.5,9),.9);por(F,l0+.45,ruido(.2,25,300,5000),.3)
p=np.percentile(np.abs(G2[G2!=0]),99);x=V+G1/p*.075+G2/p*.42+F*.75
n=int(TOT*sr);x=np.tanh(x[:n]*1.15);x[-int(.35*sr):]*=np.linspace(1,0,int(.35*sr));x*=.86/np.abs(x).max()
w=wave.open('som.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
