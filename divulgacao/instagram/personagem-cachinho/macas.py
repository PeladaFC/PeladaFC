# fecha as macas do rosto; uso: python3 macas.py entrada saida forca(0.07) cx cy meia_largura
import sys, numpy as np, cv2
e,s,k,cx,cy,r=sys.argv[1],sys.argv[2],*map(float,sys.argv[3:7])
a=cv2.imread(e); h,w=a.shape[:2]
y,x=np.mgrid[0:h,0:w].astype('float32')
d=(x-cx)/r; v=(y-cy)/r
vert=np.exp(-(v/np.where(v<0,.38,.55))**2)      # so da altura dos olhos ao queixo
lat=np.where(abs(d)<1,np.sin(np.pi/2*abs(d))**2,np.exp(-((abs(d)-1)/.55)**2))
mx=x+(np.sign(d)*r*k*vert*lat).astype('float32')
b=cv2.remap(a,mx.astype('float32'),y,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite(s,b,[cv2.IMWRITE_JPEG_QUALITY,95])
