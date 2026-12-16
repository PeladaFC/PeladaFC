# sons feitos do zero (sem direitos de terceiros)
import numpy as np,wave
sr=44100;N=33*sr;x=np.zeros(N)
def por(t,y,v=1):
    i=int(t*sr);y=y[:N-i];x[i:i+len(y)]+=v*y
def tom(f0,f1,d,q=22):
    t=np.arange(int(d*sr))/sr;f=np.linspace(f0,f1,len(t));return np.sin(2*np.pi*np.cumsum(f)/sr)*np.exp(-q*t)*np.minimum(1,t/.004)
env=tom(520,900,.16);rec=np.concatenate([tom(880,880,.07,30),tom(1175,1175,.2,18)])
rng=np.random.default_rng(3)
def tecla():
    n=int(.03*sr);return rng.normal(0,1,n)*np.exp(-np.arange(n)/sr*220)
for t in (.02,3.9,8.2,12.2,20.5):por(t,env,.5)
for t in (2.3,6.5,10.3,15.2,18.4):por(t,rec,.36)
for a,b in ((1.4,2.2),(5.4,6.4),(9.2,10.2),(13.2,15.1),(21.5,23.1)):
    t=a+.05
    while t<b:por(t,tecla(),.09);t+=rng.uniform(.09,.17)
for t in (17.2,):por(t,tom(330,330,.5,9)+tom(415,415,.5,9),.22)
por(23.7,np.concatenate([tom(392,370,.22,7),tom(330,200,.6,5)]),.4)
n=int(.5*sr);r=np.convolve(rng.normal(0,1,n),np.ones(24)/24,'same')*np.sin(np.pi*np.arange(n)/n)**2;por(25.8,r,.6)
for k,f in enumerate((784,988,1319)):por(27.25+k*.11,tom(f,f,.5,8),.34)
por(29.5,env,.5)
for f in (523,659,784):por(30.5,tom(f,f,1.6,2.6),.17)
x=np.tanh(x*1.1);x*=.8/np.abs(x).max()
w=wave.open('/tmp/reel/som.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes())
