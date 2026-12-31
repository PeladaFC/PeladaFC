# deixa a bochecha mais reta, da orelha ao queixo, sem mexer em boca, macas nem queixo
# uso: python3 bochechas.py corpo-6.jpg saida px   (medidas valem para a corpo-6)
import sys, numpy as np, cv2
a=cv2.imread(sys.argv[1]); A=float(sys.argv[3]); h,w=a.shape[:2]; cx=389
y,x=np.mgrid[0:h,0:w].astype('float32')
R=np.interp(y,[340,350,360,370,380,390,398],[47,45,42,37.5,31,22,10])
q=np.abs(x-cx)-R
lat=np.exp(-(q/np.where(q<0,13,9))**2)
vert=np.exp(-((y-366)/np.where(y<366,13,11))**2)*np.clip((388-y)/8,0,1)
# acompanha a linha do pescoco para nao criar quina embaixo da orelha
nq=np.abs(x-cx)-38
pesc=np.exp(-(nq/np.where(nq<0,6,9))**2)*np.where(y>366,np.exp(-((y-366)/24)**2),0)
f=np.maximum(vert*lat,pesc)
mx=(x+np.sign(x-cx)*A*f).astype('float32')
cv2.imwrite(sys.argv[2],cv2.remap(a,mx,y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),[cv2.IMWRITE_JPEG_QUALITY,95])
