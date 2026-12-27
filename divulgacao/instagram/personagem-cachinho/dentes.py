import cv2,numpy as np,cairocffi as C
K=4;a=cv2.imread('c27.png');H,W=a.shape[:2]
X=np.linspace(147,215.5,140)
c=np.clip(1-((X-181)/33)**2,0,1);px=[146,150,165,182,200,213,216]
T=np.interp(X,px,[254,255.5,258.5,261.3,261.5,259.7,259])-1.6*c;B=np.interp(X,px,[254.6,257,264.5,269.3,267,260.5,259.6])+4.6*c
sm=lambda v:np.convolve(np.pad(v,10,mode='edge'),np.ones(21)/21,'valid')
T=sm(T);B=sm(B)
# contorno da boca aberta: curva lisa
pt=np.polyfit(X,T,4);pb=np.polyfit(X,B,4);T=np.polyval(pt,X)-.5;B=np.polyval(pb,X)+1.7*np.clip(1-((X-181)/34)**2,0,1)**.4;B=np.maximum(B,T+.05)
su=C.ImageSurface(C.FORMAT_ARGB32,W,H);z=C.Context(su);z.scale(K,K)
def boca():
    z.new_path();z.move_to(X[0],T[0]);[z.line_to(x,y) for x,y in zip(X,T)];[z.line_to(x,y) for x,y in zip(X[::-1],B[::-1])];z.close_path()
boca();z.clip_preserve();z.set_source_rgb(.20,.075,.07);z.fill()
top=lambda x:np.interp(x,X,T);bot=lambda x:np.interp(x,X,B)
# dentes de cima: centro em 182.5, do maior para o menor
cx=182.5;E=[(cx,9.2,.0),(cx+9.2,7.2,-.45),(cx+16.4,6.6,-.1),(cx+23.0,5.0,-.5),(cx+28,3.4,-.8)]
E+= [(cx-w-(x-cx),w,d) for x,w,d in E]
y0=lambda q:top(q)+(bot(q)-top(q))*.70
Q=X[(X>cx-30.5)&(X<cx+30.5)];z.new_path();z.move_to(Q[0],top(Q[0])-4);[z.line_to(q,y0(q)) for q in Q];z.line_to(Q[-1],top(Q[-1])-4);z.close_path()
g=C.LinearGradient(cx-31,0,cx+31,0)   # fundo claro: a separação vira uma linha suave, não um risco preto
for o,s in((0,.40),(.22,.72),(.4,.86),(.6,.86),(.78,.74),(1,.42)):g.add_color_stop_rgb(o,.90*s,.80*s,.70*s)
z.set_source(g);z.fill()
for x,w,d in E:
    m=x+w/2;k=abs(m-cx)/30
    alt=bot(m)-top(m);y=lambda q:top(q)+(bot(q)-top(q))*.84+d*min(1,alt/8)
    yl,yr,ym=y(x+.3),y(x+w-.3),y(m)+.25;r=min(w*.30,2.1)
    z.new_path();z.move_to(x+.06,top(x)-4);z.line_to(x+.06,yl-r);z.curve_to(x+.06,yl-.15,x+r*.6,yl+.1,x+r,(yl+ym)/2+.1);z.curve_to(m-w*.15,ym,m+w*.15,ym,x+w-r,(yr+ym)/2+.1);z.curve_to(x+w-r*.6,yr+.1,x+w-.06,yr-.15,x+w-.06,yr-r);z.line_to(x+w-.06,top(x+w)-4);z.close_path()
    s=1-.40*k**1.8;g=C.LinearGradient(x,0,x+w,0)
    for o,f in((0,.90),(.3,.985),(.55,1.),(.8,.97),(1,.89)):g.add_color_stop_rgb(o,.955*s*f,.905*s*f,.835*s*f)
    z.set_source(g);z.fill()
z.set_operator(C.OPERATOR_ATOP)
# sombra do lábio de cima sobre os dentes
for i in range(10):
    z.new_path();[z.line_to(x,y+.42*i) for x,y in zip(X,T)];z.set_line_width(1.1);z.set_source_rgba(.30,.12,.09,.40*(1-i/10)**1.3);z.stroke()
F=np.ndarray((H,su.get_stride()//4,4),'u1',buffer=su.get_data())[:,:W].astype('f4');F=cv2.GaussianBlur(F,(0,0),2.3)
o=np.clip(a*(1-F[:,:,3:]/255)+F[:,:,:3],0,255).astype('u1');cv2.imwrite('c28.png',o)
b=lambda i:i[225*K:300*K,125*K:235*K]
cv2.imwrite('/tmp/de.png',cv2.resize(cv2.vconcat([b(a),b(o)]),None,fx=2,fy=2,interpolation=cv2.INTER_CUBIC));cv2.imwrite('/tmp/ro.png',o[60*K:320*K,60*K:300*K])
