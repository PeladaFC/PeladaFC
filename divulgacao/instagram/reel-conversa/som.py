# sons feitos do zero (sem direitos de terceiros)
import numpy as np,wave
sr=44100;N=int(27.2*sr);x=np.zeros(N)
def por(t,y,v=1):
    i=int(t*sr);y=y[:N-i];x[i:i+len(y)]+=v*y
def tom(f0,f1,d,q=22):
    t=np.arange(int(d*sr))/sr;f=np.linspace(f0,f1,len(t));return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-q*t)*np.minimum(1,t/.004)
env=tom(520,900,.16);rec=np.concatenate([tom(880,880,.07,30),tom(1175,1175,.2,18)])
rng=np.random.default_rng(3)
def sopro(d):
    n=int(d*sr);return np.convolve(rng.normal(0,1,n),np.ones(24)/24,'same')*np.sin(np.pi*np.arange(n)/n)**2
bum=tom(120,42,.7,6)
# so mensagem enviada/recebida; SEM barulho de digitacao (pedido do dono)
for t in (.03,2.0,4.95,7.2,10.7,16.3):por(t,env,.42)
for t in (.95,3.7,5.9,9.2,12.2,15.0,23.1):por(t,rec,.3)
for t in (7.42,16.62):por(t,bum,.75)
por(13.15,sopro(.45),.5);por(13.4,bum,1.0)
por(17.6,sopro(.5),.35);por(19.1,np.concatenate([tom(392,370,.2,7),tom(330,180,.6,5)]),.45)
for k,f in enumerate((784,988,1319)):por(20.55+k*.11,tom(f,f,.5,8),.34)
por(24.45,sopro(.5),.5);por(24.75,bum,.6)
for f in (523,659,784):por(24.95,tom(f,f,1.6,2.6),.15)
x=np.tanh(x*1.1);x*=.8/np.abs(x).max()
w=wave.open('/tmp/reel/som.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
