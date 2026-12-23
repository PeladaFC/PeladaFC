# 1) acha a testa do Dudu em cada quadro (rodar dentro desta pasta)
import cv2,numpy as np
def tr(c,t0,t1,cen,ax,an,fw):
    v=cv2.VideoCapture(f'cenas/c{c}.mp4');F=[]
    while 1:
        r,f=v.read()
        if not r:break
        F.append(cv2.cvtColor(f,cv2.COLOR_BGR2GRAY))
    a=int(round(t0*24));b=min(len(F)-1,int(round(t1*24)))
    M=np.eye(3);out={a:M.copy()}
    for n in range(a,b):
        mk=np.zeros(F[0].shape,'uint8');p=(M@np.array([*cen,1]))[:2];s=np.hypot(M[0,0],M[1,0]);ang=np.degrees(np.arctan2(M[1,0],M[0,0]))
        cv2.ellipse(mk,(int(p[0]),int(p[1])),(int(ax[0]*s),int(ax[1]*s)),ang,0,360,255,-1)
        q=cv2.goodFeaturesToTrack(F[n],250,.005,5,mask=mk)
        z,st,_=cv2.calcOpticalFlowPyrLK(F[n],F[n+1],q,None,winSize=(31,31),maxLevel=4)
        g=st.ravel()==1;A,_=cv2.estimateAffinePartial2D(q[g],z[g],method=cv2.RANSAC,ransacReprojThreshold=2.5)
        M=np.vstack([A,[0,0,1]])@M;out[n+1]=M.copy()
    R=[]
    for n in range(a,b+1):
        m=out[n];p=m@np.array([*an,1]);R.append([p[0],p[1],fw*np.hypot(m[0,0],m[1,0]),np.degrees(np.arctan2(m[1,0],m[0,0]))])
    R=np.array(R);k=np.array([1,2,3,2,1])/9;P=np.pad(R,((2,2),(0,0)),'edge');R=np.stack([np.convolve(P[:,i],k,'valid') for i in range(4)],1)
    np.save(f't{c}.npy',np.hstack([np.arange(a,b+1)[:,None],R]));return a,R
S=[]
for c,args in((1,(2.75,6.9,(570,545),(100,130),(548,478),215)),(2,(.375,6.6,(352,520),(130,170),(342,440),320))):
    a,R=tr(c,*args);v=cv2.VideoCapture(f'cenas/c{c}.mp4');fr=[]
    while 1:
        r,f=v.read()
        if not r:break
        fr.append(f)
    for j in np.linspace(0,len(R)-1,8).astype(int):
        f=fr[a+j].copy();x,y,w,g=R[j];d=np.array([np.cos(np.radians(g)),np.sin(np.radians(g))])*w/2
        cv2.line(f,(int(x-d[0]),int(y-d[1])),(int(x+d[0]),int(y+d[1])),(0,0,255),12);S.append(cv2.resize(f,(300,533)))
cv2.imwrite('tr.jpg',np.vstack([np.hstack(S[:8]),np.hstack(S[8:])]))
