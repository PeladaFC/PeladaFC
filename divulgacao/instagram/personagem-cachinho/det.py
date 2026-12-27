import cv2,numpy as np,cairocffi as C,random,sys
K=4;random.seed(5);np.random.seed(5)
def run(src,dentes=True):
    a=cv2.imread(src);H,W=a.shape[:2];a=cv2.resize(a,(W*K,H*K),interpolation=cv2.INTER_LANCZOS4)
    yy,xx=np.mgrid[0:H*K,0:W*K].astype('f4');X=xx/K;Y=yy/K
    # orelhas: ponta puxada para cima e um pouco para fora
    sx,sy=X.copy(),Y.copy()
    for ox,oy,dx,dy,wx in((98,198,-1.5,-3.8,8.5),(251,211,1.4,-3.6,7.0)):
        w=np.exp(-((X-(ox+dx))/wx)**2)*np.exp(-((Y-(oy+dy))/np.where(Y<oy+dy,7,15))**2);sx-=dx*w;sy-=dy*w
    if dentes:
        c=np.clip(1-((np.arange(W*K)/K-181)/33)**2,0,1);px=[146,150,165,182,200,213,216]
        T=np.interp(np.arange(W*K)/K,px,[254,255.5,258.5,261.3,261.5,259.7,259]);B=np.interp(np.arange(W*K)/K,px,[254.6,257,264.5,269.3,267,260.5,259.6])
        for x in range(146*K,216*K):
            u,s=1.6*c[x],4.6*c[x]
            sy[:,x]=np.interp(Y[:,x],[0,247,T[x]-u,B[x]+s,279+s*.75,304,H],[0,247,T[x],B[x],279,304,H])+ (sy[:,x]-Y[:,x])
    o=cv2.remap(a,sx*K+.0,sy*K+.0,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
    # sobrancelha: apaga a chapada e desenha fio a fio
    L=cv2.cvtColor(o,cv2.COLOR_BGR2GRAY)
    box=np.zeros(L.shape,'u1')
    cv2.fillPoly(box,[np.int32(np.array(p)*K) for p in([[122,195],[124,182],[138,169],[180,170],[181,188],[150,187]],[[198,192],[197,176],[215,174],[233,178],[245,198],[243,203],[232,196]])],255)
    br=((L<105)&(box>0)).astype('u1')*255;br=cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((5,5),'u1'));big=cv2.dilate(br,np.ones((17,17),'u1'))
    # pele por baixo: interpola a pele vizinha
    small=cv2.resize(o,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA);ms=(cv2.resize(big,(small.shape[1],small.shape[0]))>0).astype('u1')*255
    fill=cv2.GaussianBlur(cv2.resize(cv2.inpaint(small,ms,5,cv2.INPAINT_TELEA),(o.shape[1],o.shape[0]),interpolation=cv2.INTER_CUBIC),(0,0),5)
    al=cv2.GaussianBlur(big,(0,0),4)[:,:,None].astype('f4')/255;base=o*(1-al)+fill*al
    soft=cv2.GaussianBlur(br,(0,0),7)[:,:,None].astype('f4')/255;base=base*(1-.50*soft)+np.float32([36,50,80])*.50*soft   # sombra dos pelos
    su=C.ImageSurface(C.FORMAT_ARGB32,W*K,H*K);z=C.Context(su);z.set_line_cap(1)
    n,lab,st,ce=cv2.connectedComponentsWithStats(br)
    for j in range(1,n):
        if st[j,4]<1500:continue
        x0,y0,w,h=st[j,:4];esq=ce[j][0]/K<190;ys,xs=np.where(lab==j)
        for _ in range(int(st[j,4]/13)):
            k=random.randrange(len(xs));x,y=xs[k],ys[k];t=(x-x0)/w;t=1-t if esq else t      # t: 0 perto do nariz, 1 na ponta
            col=ys[xs==x];v=(y-col.min())/max(1,np.ptp(col))
            falha=.0
            for f,l,p in((.03,.05,.75),(.40,.035,.55),(.70,.04,.75)):falha=max(falha,p*np.exp(-((t-f)/l)**2))
            if random.random()<falha or (v<.12 or v>.9) and random.random()<.55:continue
            ang=np.interp(t,[0,.2,.6,1],[58,30,8,-24])+(-16 if v<.35 else 14 if v>.65 else 0)+random.gauss(0,7)
            r=random.uniform(15,30)*np.interp(t,[0,.3,1],[.8,1,.75]);d=-1 if esq else 1;q=np.radians(ang);ex,ey=x+d*np.cos(q)*r,y-np.sin(q)*r
            g=random.uniform(.8,1.35);z.set_source_rgba(.235*g,.150*g,.105*g,random.uniform(.28,.6));z.set_line_width(random.uniform(1.6,3.2))
            z.move_to(x,y);z.curve_to(x+(ex-x)*.4,y+(ey-y)*.6,x+(ex-x)*.7,y+(ey-y)*.95,ex,ey);z.stroke()
    F=np.ndarray((H*K,su.get_stride()//4,4),'u1',buffer=su.get_data())[:,:W*K].astype('f4');F=cv2.GaussianBlur(F,(0,0),1.5)*cv2.GaussianBlur(cv2.dilate(br,np.ones((7,7),'u1')),(0,0),3)[:,:,None].astype('f4')/255
    o=np.clip(base*(1-F[:,:,3:]/255)+F[:,:,:3],0,255).astype('u1')
    return o
if __name__=='__main__':
    o=run('c23.png');cv2.imwrite('c24.png',o);f=run('c21b.png',False);cv2.imwrite('c25.png',f)
    cv2.imwrite('/tmp/d.png',cv2.hconcat([i[160*K:310*K,80*K:270*K] for i in(o,f)]))
