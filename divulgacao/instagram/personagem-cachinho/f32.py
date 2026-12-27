# 32 = 30 + pescoco um pouco mais forte (abre pescoco e gola para os lados; rosto nao mexe)
import cv2,numpy as np
o=cv2.imread('c30.png');H,W=o.shape[:2];X,Y=np.meshgrid(np.arange(W,dtype='f4')/4,np.arange(H,dtype='f4')/4)
st=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def lado(cx,sx,y0,y1,d):  # empurra em volta da borda do pescoco
    return d*np.exp(-((X-cx)/sx)**2)*st(Y,y0,y1)*(1-st(Y,325,375))
dx=lado(136,17,279,296,-3.6)+lado(205,17,296,309,3.6)
r=cv2.remap(o,np.float32((X-dx)*4),np.float32(Y*4),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
cv2.imwrite('c32.png',r);cv2.imwrite('/tmp/s32.png',cv2.hconcat([i[900:1480,320:1080] for i in(o,r)]))
