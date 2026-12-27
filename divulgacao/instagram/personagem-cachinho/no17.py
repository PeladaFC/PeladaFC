import cv2,numpy as np
h=open('det.py').read().split("if __name__")[0]
a="br=cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((5,5),'u1'));";assert a in h
h=h.replace(a,a+"big0=br.copy();br=cv2.erode(br,np.ones((7,1),'u1'));").replace("big=cv2.dilate(br,","big=cv2.dilate(big0,")
exec(h)
s=open('ret3.py').read();s=s[s.index('def boca'):s.index('b=pele(')]
A=cv2.imread('c20.png');H,W=A.shape[:2];yy,xx=np.mgrid[0:H,0:W].astype('f4');exec(s)
B=boca(A,.15,1.6);R=cv2.imread('c17.png')
m=np.zeros((H,W),'u1');cv2.ellipse(m,(181,268),(46,24),0,0,360,255,-1);an=cv2.dilate(m,np.ones((9,9),'u1'))-m
la,lb=[cv2.cvtColor(i.astype('f4')/255,cv2.COLOR_BGR2LAB) for i in(R,B)]
# iguala a cor da pele em volta da boca, ponto a ponto
w=cv2.GaussianBlur((an>0).astype('f4'),(0,0),14)+1e-6
for c in range(3):lb[:,:,c]+=cv2.GaussianBlur((la[:,:,c]-lb[:,:,c])*(an>0),(0,0),14)/w
B=np.clip(cv2.cvtColor(lb,cv2.COLOR_LAB2BGR),0,1)*255
f0=cv2.GaussianBlur(m,(0,0),4)[:,:,None]/255.
cv2.imwrite('c20w.png',np.clip(R*(1-f0)+B*f0,0,255).astype('u1'))
f=run('c17.png',False);o=run('c20w.png');cv2.imwrite('c26.png',f);cv2.imwrite('c27.png',o)
S=np.full((1160,1925,3),(233,246,251),'u1')
for k,(t,i,q) in enumerate((('17',cv2.imread('c17.png'),1),('26',f,4),('27',o,4))):
    i=cv2.resize(i[40*q:396*q,80*q:280*q],(625,1112),interpolation=cv2.INTER_AREA if q>1 else cv2.INTER_CUBIC);x=12+k*638;S[24:1136,x:x+625]=i
    cv2.circle(S,(x+68,95),46,(46,193,242),-1,cv2.LINE_AA);w=cv2.getTextSize(t,2,1.5,5)[0][0];cv2.putText(S,t,(x+68-w//2,112),2,1.5,(32,62,15),5,cv2.LINE_AA)
cv2.imwrite('Cachinho - 17, 26 e 27.jpg',S,[1,94])
