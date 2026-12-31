# tira a sombra de barba e afina o queixo de leve
# uso: python3 queixo.py entrada saida retrato|corpo
import sys, numpy as np, cv2
a=cv2.imread(sys.argv[1]); h,w=a.shape[:2]
s,ox,oy=(1,0,0) if sys.argv[3]=='retrato' else (.334,389-379*.334,346.5-625*.334)
def pol(p):                                   # medidas tiradas da ampliacao 4x do rosto-9
    q=np.array(p,float)/4+[210,520]; return (q*s+[ox,oy])
def masc(p,b):
    m=np.zeros((h*4,w*4),np.uint8); cv2.fillPoly(m,[np.round(pol(p)*4).astype(int)],255)
    return cv2.GaussianBlur(cv2.resize(m,(w,h),interpolation=cv2.INTER_AREA).astype('float32')/255,(0,0),b*s)
buco=masc([(300,455),(480,405),(560,415),(660,435),(770,415),(860,400),(1040,460),(1045,505),(985,505),(780,482),(560,482),(350,505),(295,500)],5)
queixo=masc([(330,680),(430,740),(660,785),(900,740),(1010,660),(1130,720),(930,925),(830,1000),(680,1022),(530,995),(420,910),(260,770)],8)
L=cv2.cvtColor(a.astype('float32')/255,cv2.COLOR_BGR2Lab)
boch=masc([(150,250),(330,250),(330,350),(170,370)],2)>.6
ref=L[boch].mean(0)
baixa=masc([(190,540),(260,540),(330,660),(260,680)],2)+masc([(1090,540),(1170,540),(1110,680),(1030,660)],2)
ref2=L[baixa>.6].mean(0)
def tom(m,r,gl,gab,liso):
    global L
    lb=cv2.GaussianBlur(L,(0,0),7*s); det=L-lb       # det = textura da pele, preservada
    t=lb.copy()
    t[...,0]+=gl*np.clip(r[0]-lb[...,0],0,30)
    t[...,1:]+=gab*(r[1:]-lb[...,1:])
    det[...,0]=np.where(det[...,0]<0,det[...,0]*(1-liso),det[...,0])
    L=L*(1-m[...,None])+(t+det)*m[...,None]
tom(buco,ref,.6,.75,.3)
tom(queixo,ref2,.4,.7,.35)
px,py=(np.array([969,809])/4+[210,520])*s+[ox,oy]                 # tira a pintinha
if s==1:
    m=np.zeros((h,w),np.uint8); cv2.circle(m,(int(px),int(py)),4,255,-1)
b=np.clip(cv2.cvtColor(L.astype('float32'),cv2.COLOR_Lab2BGR)*255,0,255).astype('uint8')
if s==1: b=cv2.inpaint(b,m,3,cv2.INPAINT_TELEA)
y,x=np.mgrid[0:h,0:w].astype('float32')
X=(x-ox)/s-379; Y=(y-oy)/s
v=np.where(Y<752,np.exp(-((Y-752)/26)**2),np.exp(-((Y-752)/26)**2))
R=np.interp(Y,[700,745,765,779],[100,66,42,12])
lat=np.exp(-((np.abs(X)-R)/30)**2)
mx=(x+np.sign(X)*3.2*s*v*lat).astype('float32')
cv2.imwrite(sys.argv[2],cv2.remap(b,mx,y,cv2.INTER_CUBIC),[cv2.IMWRITE_JPEG_QUALITY,95])
