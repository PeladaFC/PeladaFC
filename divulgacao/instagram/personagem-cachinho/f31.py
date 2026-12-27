import cv2,numpy as np
h=open('det.py').read().split("if __name__")[0]
def t(a,b):
    global h
    assert h.count(a)==1,a;h=h.replace(a,b)
# afina por coluna, na proporção: a ponta não some
t("br=cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((5,5),'u1'));","""br=cv2.morphologyEx(br,cv2.MORPH_OPEN,np.ones((5,5),'u1'));big0=br.copy();nb=np.zeros_like(br)
    n_,l_,s_,_=cv2.connectedComponentsWithStats(br)
    for q in range(1,n_):
        if s_[q,4]<1500:continue
        xs_=np.arange(s_[q,0]+2,s_[q,0]+s_[q,2]-2);lo=[];hi=[]
        for c_ in xs_:
            r_=np.where(l_[:,c_]==q)[0];lo.append(r_.min());hi.append(r_.max())
        k_=np.ones(25)/25;f_=lambda v:np.convolve(np.pad(np.float32(v),12,mode='edge'),k_,'valid');lo,hi=f_(lo),f_(hi)
        for c_,a_,b_ in zip(xs_,lo,hi):nb[int(a_+(b_-a_)*.20):int(b_-(b_-a_)*.20)+1,c_]=255
    br=nb;""")
t("big=cv2.dilate(br,","big=cv2.dilate(big0,")
t("((.03,.05,.75),(.40,.035,.55),(.70,.04,.75))","((.02,.04,.6),(.38,.03,.35),(.66,.025,.30))")
t("(v<.12 or v>.9) and random.random()<.55","(v<.10 or v>.92) and random.random()<.35")
t(".50*soft)+",".48*soft)+");t(".50*soft ",".48*soft ")
t("st[j,4]/13","st[j,4]/10");t("[.8,1,.75]","[.8,1,.8]")
# lateral do rosto mais reta: enche o canto do maxilar dos dois lados
t("    if dentes:","""    for ox,oy,dx in((120,254,2.7),):
        w=np.exp(-((X-ox)/11)**2)*np.exp(-((Y-oy)/np.where(Y<oy,17,13))**2);sx-=dx*w
    yy=np.arange(0,640,.25);Kq=np.exp(-(np.arange(-12,12.1,.25)/3.0)**2);Kq/=Kq.sum()
    dt=np.convolve(np.interp(yy,[234,243,250,257,264,270,275,280,286],[0,1.4,2.8,3.7,3.9,4.0,3.0,1.0,0]),Kq,"same")
    ct=np.interp(yy,[230,250,257,260,270,275,280,290],[243,238,235.6,234,230,226,220.6,210])
    sx+=np.float32(np.interp(Y,yy,dt)*np.exp(-((X-np.interp(Y,yy,ct))/12)**2))
    if dentes:""")
exec(h)
o=run('c17.png',False);cv2.imwrite('c31.png',o)
a=cv2.imread('c29.png');cv2.imwrite('/tmp/s31.png',cv2.hconcat([i[640:1260,320:1080] for i in(a,o)]))
