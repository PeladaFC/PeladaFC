import cv2,numpy as np
a=cv2.imread('/tmp/claude-tool-results/9d3a4518-78d9-53af-9658-f9dafc760e65/mcp-claude-in-chrome-blob-1798334013848-rvphse-5ebe8b22.png')
cv2.imwrite('c20.png',a);H,W=a.shape[:2]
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
o=pele(warp(.10),3.5,-2.5,-3.5);cv2.imwrite('c21.png',o)
b=cv2.imread('c17.png')
cv2.imwrite('/tmp/cmp.png',cv2.resize(cv2.hconcat([i[40:345,55:305] for i in(b,a,o)]),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC))
cv2.imwrite('/tmp/cmp2.png',cv2.hconcat([o,cv2.cvtColor(cv2.imread('/tmp/sk.png',0),cv2.COLOR_GRAY2BGR)]))
