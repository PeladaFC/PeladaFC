# society de costas: tira a bola do alto e poe saindo do pe, na linha do gol. uso: python3 bola.py entrada saida
import sys,numpy as np,cv2
a=cv2.imread(sys.argv[1]).astype('float32');h,w=a.shape[:2];lim=a.copy()
yy,xx=np.mgrid[0:h,0:w].astype('float32')
def fe(m,b):return cv2.GaussianBlur(m.astype('float32'),(0,0),b)[...,None]
def copia(m,dx,dy,b=3):                       # cobre m com um pedaco vizinho
    global lim
    M=np.float32([[1,0,-dx],[0,1,-dy]]);s=cv2.warpAffine(lim,M,(w,h));k=fe(cv2.dilate(m.astype('uint8'),np.ones((5,5))),b);lim=lim*(1-k)+s*k
cx,cy,r=625,414,45
disco=((xx-cx)**2+(yy-cy)**2)<(r+5)**2
jato=np.zeros((h,w),'uint8');cv2.fillPoly(jato,[np.array([[592,372],[566,398],[522,442],[470,500],[425,600],[436,618],[500,560],[560,505],[640,470],[640,440]])],1)
copia(jato.astype(bool)&(yy>=431)&(xx>527)&~disco,72,52)
copia(disco|(jato.astype(bool)&(yy<431)&(xx>552)),-150,13)
g=lim.mean(2);base=cv2.medianBlur(g.astype('uint8'),21).astype('float32')
zona=np.zeros((h,w),'uint8');cv2.fillPoly(zona,[np.array([[600,390],[540,395],[470,470],[400,610],[385,735],[412,735],[425,655],[440,625],[500,575],[650,520],[650,455]])],1)
poste=(abs(xx-520)<6)&(yy>425)|(abs(yy-(431-.088*(xx-470)))<6)|(abs(yy-583)<5)
br=(zona>0)&(g-base>9)&~poste&~((yy>595)&(yy<655)&(xx>356)&(yy>600+(xx-370)*.42))
lim=cv2.inpaint(lim.clip(0,255).astype('uint8'),cv2.dilate(br.astype('uint8'),np.ones((3,3))),5,cv2.INPAINT_TELEA).astype('float32')
m=np.zeros((h,w),'uint8');cv2.ellipse(m,(674,692),(6,6),0,0,360,1,-1)          # marca no calcao do goleiro
cv2.ellipse(m,(559,915),(5,11),25,0,360,1,-1)                                     # risco escuro na chuteira
lim=cv2.inpaint(lim.clip(0,255).astype('uint8'),m,4,cv2.INPAINT_TELEA).astype('float32')
copia((abs(xx-670)<9)&(yy>414)&(yy<452),-34,3,2)                                   # toco de poste que sobrou
copia((xx>494)&(xx<536)&(yy>458)&(yy<516),0,60,3)                                   # resto de agua no poste
copia((xx>462)&(xx<495)&(yy>480)&(yy<530),-36,-2,4)
# agua e bola no lugar novo
nx,ny,e=640,820,.96
M=np.float32([[e,0,nx-e*cx],[0,e,ny-e*cy]])
agua=np.clip(a-cv2.GaussianBlur(lim,(0,0),2),0,255);agua=agua.mean(2,keepdims=True)*(jato[...,None]&~disco[...,None])
agua=cv2.warpAffine(agua,M,(w,h))[...,None];d=np.hypot(xx-nx,yy-ny)[...,None];agua*=np.clip((125-d)/50,0,1)
sapato=fe((xx<580)&(yy>868)&(yy>868+np.maximum(0,(560-xx))*.55),2);agua*=(1-.85*sapato)
out=np.clip(lim+agua*.95,0,255)
al=fe(((xx-cx)**2+(yy-cy)**2)<(r-.5)**2,.8);B=cv2.warpAffine(a,M,(w,h),flags=cv2.INTER_CUBIC);A=cv2.warpAffine(al,M,(w,h))[...,None]
v=np.array([.72,-.69]);acB=np.zeros_like(a);acA=np.zeros((h,w,1),'float32');n=14          # rastro curto atras da bola
for k in range(n):
    t=-26*k/n;T=np.float32([[1,0,v[0]*t],[0,1,v[1]*t]]);acB+=cv2.warpAffine(B*A,T,(w,h))/n;acA+=cv2.warpAffine(A,T,(w,h))[...,None]/n
out=out*(1-acA*.6)+acB*.6
out=out*(1-A)+B*A*.97
cv2.imwrite(sys.argv[2],out.clip(0,255).astype('uint8'),[cv2.IMWRITE_JPEG_QUALITY,96])
