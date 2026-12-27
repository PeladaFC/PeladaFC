import cv2,numpy as np
a=cv2.imread('c20.png')
H,W=a.shape[:2]
# 1) afina a metade de baixo do rosto, sem mexer na altura
yy,xx=np.mgrid[0:H,0:W].astype('f4');cx=182.
g=lambda y,c,s0,s1:np.where(y<c,np.exp(-((y-c)/s0)**2),np.exp(-((y-c)/s1)**2))
def warp(k):
    d=xx-cx;v=g(yy,268,34,24);r=np.abs(d)
    f=k*v*np.exp(-np.maximum(r-62,0)**2/(2*13**2))   # some fora do rosto
    return cv2.remap(a,(cx+d*(1+f)).astype('f4'),yy,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
def pele(i,dL,da,db):
    m=np.zeros((H,W),'u1');cv2.ellipse(m,(182,222),(84,92),0,0,360,255,-1);cv2.rectangle(m,(130,280),(232,345),255,-1)
    cv2.rectangle(m,(56,392),(178,512),255,-1);cv2.rectangle(m,(284,548),(355,618),255,-1)
    hsv=cv2.cvtColor(i,cv2.COLOR_BGR2HSV);h,s,v=cv2.split(hsv)
    sk=((h<=17)|(h>=174))&(s>70)&(s<215)&(v>88);sk=(sk&(m>0)).astype('u1')*255
    sk=cv2.morphologyEx(sk,cv2.MORPH_OPEN,np.ones((3,3),'u1'))
    n,l,st,_=cv2.connectedComponentsWithStats(sk);sk=np.isin(l,[j for j in range(1,n) if st[j,4]>250]).astype('u1')*255
    sk=cv2.morphologyEx(sk,cv2.MORPH_CLOSE,np.ones((3,3),'u1'));cv2.imwrite('/tmp/sk.png',sk)
    al=cv2.GaussianBlur(sk,(0,0),1.3).astype('f4')/255
    L=cv2.cvtColor(i.astype('f4')/255,cv2.COLOR_BGR2LAB)
    L[:,:,0]+=al*dL*np.clip((L[:,:,0]-15)/35,0,1)*np.clip((97-L[:,:,0])/25,0,1);L[:,:,1]+=al*da;L[:,:,2]+=al*db
    return (np.clip(cv2.cvtColor(L,cv2.COLOR_LAB2BGR),0,1)*255).astype('u1')
def boca(i,k,s):
    # alarga o sorriso e levanta os cantos, só na boca
    mx,my=181.,265.;d=xx-mx;e=yy-my;w=np.exp(-(np.maximum(np.abs(d)-26,0)/9)**2)*np.exp(-(np.maximum(np.abs(e)-9,0)/8)**2)
    sx=(mx+d*(1-k*w)).astype('f4');sy=(yy+s*w*np.clip(np.abs(d)/27,0,1)**2).astype('f4')
    return cv2.remap(i,sx,sy,cv2.INTER_CUBIC)
b=pele(warp(.04),3.2,-2.5,-2.5);c=boca(b,.15,1.6);cv2.imwrite('c22.png',b);cv2.imwrite('c23.png',c)
S=np.full((1160,1925,3),(233,246,251),'u1')
for k,(t,i) in enumerate((('21',cv2.imread('c21b.png')),('22',b),('23',c))):
    i=cv2.resize(i[18:480,45:305],(625,1111),interpolation=cv2.INTER_LANCZOS4);x=12+k*638;S[25:1136,x:x+625]=i
    cv2.circle(S,(x+68,95),46,(46,193,242),-1,cv2.LINE_AA);w=cv2.getTextSize(t,2,1.5,5)[0][0];cv2.putText(S,t,(x+68-w//2,112),2,1.5,(32,62,15),5,cv2.LINE_AA)
cv2.imwrite('Cachinho - 21, 22 e 23.jpg',S,[1,93])
