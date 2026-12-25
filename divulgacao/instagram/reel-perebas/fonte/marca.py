import cv2,numpy as np
P=[(236,60),(242,60),(242,60),(239,60),(237,63),(237,62),(236,62),(231,60),(225,60),(216,58),(202,56),(185,52),(173,50),(158,49),(145,49),(132,50),(123,53),(115,56),(102,58),(92,60),(83,61),(76,62),(71,63),(65,65),(60,67),(59,68),(56,69),(53,70),(49,71),(45,73),(40,76),(32,77),(24,78),(11,79)]
def limpa(im,i):
    if i<144 or i>=144+len(P):return im
    x,y=P[i-144];x=int(x/.85);y=int(770+y/.85)
    m=np.zeros(im.shape[:2],np.uint8);cv2.ellipse(m,(x,y),(21,12),-20,0,360,1,-1)
    b,g,r=[im[...,k].astype(int) for k in range(3)]
    pele=(r>g+30).astype(np.uint8);grama=((g>r+8)&(g>95)&(r>75)&(b<60)).astype(np.uint8)
    m&=1-cv2.dilate(pele,np.ones((3,3),np.uint8))
    y0,y1,x0,x1=y-40,y+40,max(0,x-50),x+50
    o=im.copy();o[y0:y1,x0:x1]=cv2.inpaint(im[y0:y1,x0:x1].copy(),m[y0:y1,x0:x1],4,cv2.INPAINT_TELEA);return o
if __name__=='__main__':
    c=cv2.VideoCapture('coit.mp4');L=[];i=0
    while 1:
        o,f=c.read()
        if not o:break
        if 144<=i<=178:L.append(np.vstack([cv2.resize(x[770:880,0:320],None,fx=.85,fy=.85) for x in(f,limpa(f,i))]))
        i+=1
    while len(L)%7:L.append(L[0]*0)
    cv2.imwrite('/tmp/mk.jpg',np.vstack([np.hstack(L[j:j+7]) for j in range(0,len(L),7)]))
