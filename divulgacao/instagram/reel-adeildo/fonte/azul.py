import cv2,numpy as np
def base_azul(im):
    X0,X1,Y0,Y1=175,290,568,640;a=im[Y0:Y1,X0:X1];b,g,r=[a[...,k].astype(int) for k in range(3)]
    azul=((b>r+55)&(b>g+25)).astype(np.uint8)
    med=cv2.medianBlur(a,19).astype(int);cl=(((r-med[...,2])>9)|((g-med[...,1])>17)).astype(np.uint8)&((med[...,0]>med[...,2]+50).astype(np.uint8))
    q,lb,st,ce=cv2.connectedComponentsWithStats(cl);m=np.zeros_like(cl)
    for j in range(1,q):
        x,y,w,h,ar=st[j]
        if ar<3 or ar>150 or w>26 or h>18:continue
        k=(slice(max(0,y-3),y+h+3),slice(max(0,x-3),x+w+3));an=azul[k];bo=np.concatenate([an[0],an[-1],an[:,0],an[:,-1]])
        if bo.mean()>.8:m[lb==j]=1
    if not m.any():return im,0
    o=im.copy();o[Y0:Y1,X0:X1]=cv2.inpaint(a.copy(),cv2.dilate(m,np.ones((5,5),np.uint8)),4,cv2.INPAINT_TELEA);return o,int(m.sum())
G1=[(24,236,598),(32,223.5,598),(40,203,610),(48,196.5,610),(56,212,605),(64,211,610.6),(72,217,606)]
G2=[(12,258,649),(16,258,646),(24,255,633),(32,250,642),(40,225,655),(48,214.7,653),(56,230,639),(64,239,647),(72,243,636),(80,243,634),(112,245,625),(116,244,626)]
def limpa_azul(im,i=None):
    im,n=base_azul(im)
    if i is None:return im,n
    o=im
    for G,(rx,ry) in((G1,(15,11)),(G2,(18,6))):
        if not G[0][0]-3<=i<=G[-1][0]+3:continue
        x=np.interp(i,[g[0] for g in G],[g[1] for g in G]);y=np.interp(i,[g[0] for g in G],[g[2] for g in G])
        x0,x1,y0,y1=int(x-34),int(x+34),int(y-26),int(y+26);a=o[y0:y1,x0:x1];b,g,r=[a[...,k].astype(int) for k in range(3)]
        el=np.zeros(a.shape[:2],np.uint8);cv2.ellipse(el,(34,26),(rx,ry),0,0,360,1,-1)
        pele=cv2.dilate((r>b-30).astype(np.uint8)&(r>95).astype(np.uint8)&(r>g+18).astype(np.uint8),np.ones((3,3) if ry==11 else (11,11),np.uint8))
        rm=np.median(r[(el>0)&(b>r+40)]) if ((el>0)&(b>r+40)).any() else 60
        m=((r>rm+8)&(el>0)&(pele==0)).astype(np.uint8)
        if m.any():o=o.copy();o[y0:y1,x0:x1]=cv2.inpaint(a.copy(),cv2.dilate(m,np.ones((5,5),np.uint8))&(1-pele),4,cv2.INPAINT_TELEA)
    return o,n
if __name__=='__main__':
    c=cv2.VideoCapture('chegada.mp4');L=[];i=0;N=[]
    while 1:
        o,f=c.read()
        if not o or i>150:break
        z,n=limpa_azul(f,i);N.append(n)
        if i%5==1 and 10<i<92:L.append(np.vstack([cv2.resize(x[570:665,170:290],None,fx=1.7,fy=1.7,interpolation=cv2.INTER_CUBIC) for x in(f,z)]))
        i+=1
    print(N);L=L[:16]
    while len(L)%8:L.append(L[0]*0)
    cv2.imwrite('/tmp/az.jpg',np.vstack([np.hstack(L[j:j+8]) for j in range(0,len(L),8)]))
