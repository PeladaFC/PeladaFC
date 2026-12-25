import cv2,numpy as np
s=open('/home/claude/w/m/monta.py').read();exec(s[:s.index('def neon')]);i0=s.index('def cola');exec(s[i0:s.index('AM,BR=')])
c=cv2.VideoCapture('coit.mp4');o,im=c.read();f=cv2.resize(im,(1080,1920),interpolation=cv2.INTER_LANCZOS4)
D=190;g=cv2.copyMakeBorder(f,D,0,0,0,cv2.BORDER_REFLECT_101)[:1920].copy()
for t,col,y,w in(('EM QUE TIME',(255,255,255,255),345,1010),('VOCÊ CAIU?',(242,193,46,255),495,1180)):
    L=leg(t,col);iw=(L[0] if isinstance(L,tuple) else L).shape[1];cola(g,L,540,y,w/iw)
cv2.imwrite('../Capa Reel Perebas.jpg',g,[1,94]);cv2.imwrite('/tmp/cp.jpg',np.hstack([cv2.resize(g,(540,960)),np.pad(cv2.resize(g[240:1680],(540,720)),((120,120),(20,0),(0,0)))]))
