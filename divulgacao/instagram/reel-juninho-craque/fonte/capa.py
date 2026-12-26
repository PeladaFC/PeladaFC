import cv2,numpy as np
s=open('/home/claude/w/m/monta.py').read();exec(s[:s.index('def neon')]);i0=s.index('def cola');exec(s[i0:s.index('AM,BR=')])
c=cv2.VideoCapture('bi.mp4');f=c.read()[1];S=1.75
f=cv2.warpAffine(f,np.float32([[S,0,540-335*S],[0,S,800-560*S]]),(1080,1920),flags=cv2.INTER_LANCZOS4,borderMode=cv2.BORDER_REPLICATE)
f=cv2.addWeighted(f,1.35,cv2.GaussianBlur(f,(0,0),2),-.35,0);y=np.clip((np.arange(1920)-1050)/420,0,1)[:,None,None]*.55;f=(f*(1-y)+np.array([22,42,11])*y).astype('u1')
for t,col,cy,w in(('CRAQUE',(255,255,255,255),1235,760),('OU CARNIÇA?',(242,193,46,255),1420,960)):
    L=leg(t,col);a=np.where(L[...,3].max(0)>20)[0];cola(f,L,540,cy,w/(a[-1]-a[0]))
cv2.imwrite('Capa Juninho craque.jpg',f,[1,94]);g=cv2.resize(f[240:1680],(388,517));cv2.rectangle(g,(316,24),(366,72),(255,255,255),-1);cv2.putText(g,'(o) 1.216',(22,490),0,1,(255,255,255),3)
cv2.imwrite('/tmp/cj.jpg',np.hstack([cv2.resize(f,(540,960)),np.pad(g,((221,222),(10,10),(0,0)))]))
