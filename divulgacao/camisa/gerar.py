import re
# Camisa do Pelota FC para a apresentacao do app (v3: listras grossas em meia camisa). Refaz tudo: python3 tracar.py && python3 gerar.py
import os,re,sys,math,cv2,numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
D=os.path.dirname(os.path.abspath(__file__))
F=TTFont(D+'/saira-800.woff2'); GS=F.getGlyphSet(); CM=F.getBestCmap(); U=F['head'].unitsPerEm
V='#1B6A36'; VE='#0F4D27'; VX='#0A371B'; VC='#2E8B49'; AM='#F2C12E'; LA='#F0662A'; CR='#FBF6E9'
W,H=1000,1100; E=2
def txt(s,size,x,y,fill,skew=0,ls=0,extra=''):
    k=size/U; pos=0; out=[]
    for c in s:
        g=CM[ord(c)]; p=SVGPathPen(GS); GS[g].draw(p); out.append(f'<path transform="translate({pos:.0f} 0)" d="{p.getCommands()}"/>'); pos+=GS[g].width+ls/k
    w=pos*k-ls; x0=x-w/2-size*.35*math.tan(math.radians(skew))
    return f'<g fill="{fill}" {extra} transform="translate({x0:.2f} {y}) skewX({-skew}) scale({k:.5f} {-k:.5f})">{"".join(out)}</g>'
S=open(D+'/escudo.svg').read(); VB=[float(v) for v in re.search('viewBox="([^"]+)',S)[1].split()]; MIOLO=re.search(r'<svg[^>]*>(.*)</svg>',S,re.S)[1]
def escudo(cx,cy,l): k=l/VB[2]; return f'<g transform="translate({cx-l/2} {cy-VB[3]*k/2}) scale({k}) translate({-VB[0]} {-VB[1]})">{MIOLO}</g>'
MEIO='C340 118 270 138 215 162 C175 182 150 215 132 262 L48 452 C92 488 150 512 212 520 L246 392 C254 560 240 800 230 1030 C320 1058 420 1066 500 1066 C580 1066 680 1058 770 1030 C760 800 746 560 754 392 L788 520 C850 512 908 488 952 452 L868 262 C850 215 825 182 785 162 C730 138 660 118 602 86'
TOR='M398 60 L250 120 C226 222 232 312 246 392 C254 560 236 800 216 1100 L784 1100 C764 800 746 560 754 392 C768 312 774 222 750 120 L602 60 Z'
def espelho(s): return s+f'<g transform="translate(1000 0) scale(-1 1)">{s}</g>'
def hexes(op):
    r=27; o=''
    for j in range(-1,27):
        for i in range(-1,24):
            x=i*r*math.sqrt(3)+(j%2)*r*math.sqrt(3)/2; y=j*r*1.5; f=(i*7+j*13+i*j*3)%11
            if f in(1,6,3,8,9): o+='<polygon points="'+' '.join(f'{x+r*.93*math.sin(a):.1f},{y+r*.93*math.cos(a):.1f}' for a in [k*math.pi/3 for k in range(6)])+f'" fill="{VC if f in(1,6) else VX}" opacity="{op}"/>'
    return o
def naborda(s,P,tam,cor,ls,sobe,t0=.5):
    # texto acompanhando a curva da barra da manga
    P=np.array(P,float); t=np.linspace(0,1,400)[:,None]; c=(1-t)**3*P[0]+3*t*(1-t)**2*P[1]+3*t*t*(1-t)*P[2]+t**3*P[3]
    L=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]; k=tam/U; w=[GS[CM[ord(q)]].width*k+ls for q in s]; pos=L[-1]*t0-(sum(w)-ls)/2; o=''
    for q,l in zip(s,w):
        m=pos+(l-ls)/2; i=min(int(np.searchsorted(L,m)),398); d=c[i+1]-c[i]; g=math.degrees(math.atan2(d[1],d[0])); p=SVGPathPen(GS); GS[CM[ord(q)]].draw(p)
        o+=f'<path fill="{cor}" transform="translate({c[i][0]:.2f} {c[i][1]:.2f}) rotate({g:.2f}) translate({-(l-ls)/2:.2f} {-sobe}) scale({k:.5f} {-k:.5f})" d="{p.getCommands()}"/>'; pos+=l
    return o
def listra(x,w,topo=None):
    # listra grossa; com "topo", ela se desfaz em tracos subindo
    if topo is None: return f'<rect x="{x}" y="0" width="{w}" height="1100" fill="url(#am)"/><rect x="{x+w+7}" y="0" width="5" height="1100" fill="{LA}"/>'
    o=f'<polygon points="{x},{topo+w*.5} {x+w},{topo} {x+w},1100 {x},1100" fill="url(#am)"/>'; y=topo; e=13.
    while e>1.6:
        y-=e*.42+5.2; e*=.86; y-=e; o+=f'<polygon points="{x},{y+w*.5:.1f} {x+w},{y:.1f} {x+w},{y+e:.1f} {x},{y+w*.5+e:.1f}" fill="url(#am)"/>'
    return o+('' if x>600 else f'<rect x="{x+w+19}" y="{max(topo,680 if x<300 or x>500 else 730)}" width="6" height="500" fill="{LA}"/>')
OP='lado'
def antigo(s):  # cores um pouco mais fechadas, de camisa antiga
    for a,b in (('#1F7A3C','#1A6535'),(V,'#17592E'),('#14552B','#10451F'),('#FFD044','#F0BE3C'),('#F0B822','#E3AC2C'),(AM,'#EDBB38'),(LA,'#E8622A'),(CR,'#F6EDD6')): s=s.replace(a,b)
    return s
def faixa(P,a,b,cor):  # faixa certinha entre duas distancias da barra
    P=np.array(P,float); t=np.linspace(-.12,1.12,60)[:,None]; c=(1-t)**3*P[0]+3*t*(1-t)**2*P[1]+3*t*t*(1-t)*P[2]+t**3*P[3]
    d=np.gradient(c,axis=0); n=np.c_[d[:,1],-d[:,0]]/np.hypot(*d.T)[:,None]
    return f'<polygon fill="{cor}" points="'+' '.join(f'{x:.1f},{y:.1f}' for x,y in np.r_[c+n*a,(c+n*b)[::-1]])+'"/>'
def arte_retro(costas):
    s=f'''<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7A3C"/><stop offset="1" stop-color="#14552B"/></linearGradient><clipPath id="t"><path d="{TOR}"/></clipPath></defs><rect width="1000" height="1100" fill="url(#g)"/>'''
    b=''.join(f'<rect x="{x}" y="0" width="106" height="1100" fill="{LA}"/><rect x="{x+14}" y="0" width="78" height="1100" fill="{AM}"/>' for x in(394,248))+f'<rect x="190" y="0" width="74" height="1100" fill="{AM}"/>'
    if costas: b=f'<g transform="translate(1000 0) scale(-1 1)">{b}</g>'
    s+=f'<g clip-path="url(#t)">{b}</g>'
    B=[(48,452),(92,488),(150,512),(212,520)]; d='M48 452 C92 488 150 512 212 520'
    s+=espelho(faixa(B,-30,43,LA)+faixa(B,43,50,CR)+faixa(B,57,64,LA))
    s+=naborda('PELOTA FC',B,24,VX,2.6,13)+naborda('PELOTA FC',[(1000-x,y) for x,y in B[::-1]],24,VX,2.6,13)
    s+=espelho(f'<path d="M250 128 C226 222 232 312 246 392" fill="none" stroke="{LA}" stroke-width="7"/>')
    if costas:
        j='stroke-linejoin="round"'
        s+=txt('10',350,500,575,LA,0,extra=f'stroke="{LA}" stroke-width="72" {j}')+txt('10',350,500,575,VX,0,extra=f'stroke="{VX}" stroke-width="40" {j}')+txt('10',350,500,575,CR,0)
    else: s+=escudo(630,336,156)
    s+=f'<path d="M225 1010 C320 1040 420 1047 500 1047 C580 1047 680 1040 775 1010" fill="none" stroke="{VX}" stroke-width="2" stroke-dasharray="7 5" opacity=".5"/>'
    return antigo(s)
def gola_retro(costas):
    if costas: return antigo(f'<path d="M386 78 C430 112 570 112 614 78 L628 112 C580 172 420 172 372 112 Z" fill="{LA}"/><path d="M376 106 C424 163 576 163 624 106" fill="none" stroke="{CR}" stroke-width="6"/>')
    f=f'<path d="M396 78 C412 122 452 166 500 194 L448 262 C408 218 378 164 370 106 Z" fill="{LA}"/><path d="M377 108 C386 162 412 210 448 250 L490 196" fill="none" stroke="{CR}" stroke-width="6"/>'
    bt=''.join(f'<circle cx="500" cy="{y}" r="7.5" fill="{LA}"/><circle cx="497.500" cy="{y}" r="1.300" fill="{VX}"/><circle cx="502.500" cy="{y}" r="1.300" fill="{VX}"/>' for y in(236,284,332))
    return antigo(f'<path d="M479 184 H521 V362 H479 Z" fill="{VX}"/><path d="M479 200 V362 H521 V200" fill="none" stroke="{LA}" stroke-width="4"/>{bt}'+espelho(f))
# ---- modelos simetricos (21/12/2026, 23h15): os dois lados iguais, gola simples ----
SIM={ # punho, fio, friso, nome | gola, fio da gola, borda | redonda?
 'modelo1':(LA,CR,AM,VX, LA,CR,VX, 1), 'modelo2':(AM,VX,LA,VX, VX,AM,LA, 0),
 'modelo3':(VX,AM,LA,AM, AM,VX,LA, 1), 'modelo4':(LA,VX,AM,VX, VX,LA,AM, 0)}
# ---- criacao livre (21/12/2026, 23h18) ----
SIM.update({'livre-campinho':(AM,VX,LA,VX, AM,VX,LA, 1),'livre-faixa':(LA,CR,AM,VX, VE,AM,LA, 1),'livre-gomos':(VX,LA,AM,AM, VX,AM,LA, 1)})
SIM.update({'livre-gomos-discreta':(VX,AM,VX,AM, VX,AM,VX, 1),'livre-gomos-fio':(VX,AM,LA,AM, VX,AM,LA, 1)})
SIM['livre-gomos-diagonal']=SIM['livre-gomos-fio']
def arte_livre(costas):
    B=[(48,452),(92,488),(150,512),(212,520)]; p,f1,f2,nm=SIM[OP][:4]
    G=lambda a,b:f'<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient>'
    cab=lambda a,b:f'<defs>{G(a,b)}<clipPath id="t"><path d="{TOR}"/></clipPath></defs><rect width="1000" height="1100" fill="url(#g)"/>'
    num=lambda n,y,c,b1,b2:txt('10',n,500,y,b2,0,extra=f'stroke="{b2}" stroke-width="76" stroke-linejoin="round"')+txt('10',n,500,y,b1,0,extra=f'stroke="{b1}" stroke-width="46" stroke-linejoin="round"')+txt('10',n,500,y,c,0)
    if OP=='livre-campinho':
        s=cab('#1F7A3C','#15582D')+''.join(f'<rect x="0" y="{y}" width="1000" height="72" fill="#2C8E4A" opacity=".5"/>' for y in range(26,1100,144))
        cy,ra=(425,158) if costas else (362,128)
        L=f'<path d="M282 0 V1004 H718 V0 M282 {cy} H{500-ra} M{500+ra} {cy} H718 M372 1004 V838 H628 V1004 M436 1004 V930 H564 V1004 M444 838 A66 66 0 0 1 556 838"/><circle cx="500" cy="{cy}" r="{ra}"/><path d="M282 978 A26 26 0 0 1 308 1004 M718 978 A26 26 0 0 0 692 1004"/>'
        s+=f'<g clip-path="url(#t)"><g fill="none" stroke="{CR}" stroke-width="5.500" opacity=".92">{L}</g><circle cx="500" cy="884" r="6" fill="{LA}"/></g>'
        s+=num(255,cy+88,CR,VX,LA) if costas else escudo(500,cy,186)
    elif OP=='livre-faixa':
        s=cab(VE,'#0B3A1D')+f'<g clip-path="url(#t)"><rect width="1000" height="1100" fill="#FCF7EA"/>'
        cy=470 if costas else 380; a=math.tan(math.radians(9.3)); f=lambda d0,d1,c:f'<polygon fill="{c}" points="150,{cy+350*a+d0:.1f} 850,{cy-350*a+d0:.1f} 850,{cy-350*a+d1:.1f} 150,{cy+350*a+d1:.1f}"/>'
        s+=(f(-128,-114,LA)+f(-106,82,VE)+f(-94,-86,AM)+f(62,70,AM)+f(90,104,LA) if costas else f(-66,-55,LA)+f(-47,49,VE)+f(-38,-32,AM)+f(34,40,AM)+f(57,68,LA))+'</g>'
        s+=f'<g transform="rotate(-9.3 500 {cy})">{num(172,cy+48,CR,VE,VE)}</g>' if costas else escudo(500,cy-2,226)
    elif OP=='livre-gomos-diagonal':
        s=cab('#10492A','#0A3219'); r0=33; dx=r0*math.sqrt(3); rng=np.random.default_rng(9); o=''; m=-1 if costas else 1
        hx=lambda x,y,k,extra:'<polygon points="'+' '.join(f'{x+r0*k*math.sin(a):.1f},{y+r0*k*math.cos(a):.1f}' for a in [z*math.pi/3 for z in range(6)])+f'" {extra}/>'
        fio={(12,-3):AM,(9,-3):LA,(7,-2):AM,(4,0):LA,(3,2):AM}
        for j in range(0,20):
            y=1085-j*r0*1.5
            for i in range(-6,7):
                d=(i+(j%2)*.5)*dx; u=min(1,max(0,(d+250)/500)); v=rng.random(); w=rng.random()
                q=1-j/(3.6+(1-u)**1.35*12.5)+(w-.5)*.16
                if q<=.03: continue
                k=.94*min(1,.22+q*1.7); c=('#155C31','#196638','#1E7240')[int(v*3)]
                o+=hx(500+m*d,y,k,f'fill="{c}" opacity="{min(1,.45+q*1.1):.2f}"')
                if (j,i) in fio and not (costas and j>10): o+=hx(500+m*d,y,.86,f'fill="none" stroke="{fio[(j,i)]}" stroke-width="4.500"')
        s+=f'<g clip-path="url(#t)">{o}</g>'+(num(330,515,CR,VX,LA) if costas else escudo(612,322,158))
    elif OP.startswith('livre-gomos-'):
        s=cab('#10492A','#0A3219'); r0=33; dx=r0*math.sqrt(3); rng=np.random.default_rng(5); o=''; hx=lambda x,y,k,extra:'<polygon points="'+' '.join(f'{x+r0*k*math.sin(a):.1f},{y+r0*k*math.cos(a):.1f}' for a in [z*math.pi/3 for z in range(6)])+f'" {extra}/>'
        fio={(4,2):AM,(7,3):LA} if OP.endswith('fio') else {}
        for j in range(0,20):
            y=1085-j*r0*1.5
            for i in range(0,7):
                x=(i+(j%2)*.5)*dx; q=1-j/(6.5+(x/250)**1.7*8.5); v=rng.random()
                if q<=.04: continue
                k=.94*min(1,.22+q*1.5); c=('#155C31','#196638','#1E7240')[int(v*3)]; op=min(1,.45+q*1.1)
                for sx in ((x,-x) if x>1 else (0,)):
                    o+=hx(500+sx,y,k,f'fill="{c}" opacity="{op:.2f}"')
                    if (j,i) in fio: o+=hx(500+sx,y,.86,f'fill="none" stroke="{fio[(j,i)]}" stroke-width="4.500"')
        s+=f'<g clip-path="url(#t)">{o}</g>'+(num(330,515,CR,VX,AM if OP.endswith('discreta') else LA) if costas else escudo(500,345,190))
    else:
        s=cab('#0F4726','#082B16'); r0=33; dx=r0*math.sqrt(3); rng=np.random.default_rng(12); o=''
        for j in range(0,26):
            y=1085-j*r0*1.5
            for i in range(0,7):
                x=(i+(j%2)*.5)*dx; q=max(0,1-j/ (9.5+ (x/62)**1.6*.9)); u=rng.random(); v=rng.random()
                if u>q**.62*1.05 or y<430: continue
                c=AM if v<.36 else LA if v<.50 else VC if v<.8 else V; k=.93*min(1,.45+q*.95)
                for sx in ((x,-x) if x>1 else (0,)): o+='<polygon points="'+' '.join(f'{500+sx+r0*k*math.sin(a):.1f},{y+r0*k*math.cos(a):.1f}' for a in [z*math.pi/3 for z in range(6)])+f'" fill="{c}"/>'
        s+=f'<g clip-path="url(#t)">{o}</g>'+(num(330,515,CR,VX,LA) if costas else escudo(500,345,190))
    s+=espelho(faixa(B,-30,43,p)+faixa(B,43,51,f1)+faixa(B,58,66,f2))+naborda('PELOTA FC',B,24,nm,2.6,13)+naborda('PELOTA FC',[(1000-x,y) for x,y in B[::-1]],24,nm,2.6,13)
    return s+espelho(f'<path d="M250 128 C226 222 232 312 246 392" fill="none" stroke="{VX}" stroke-width="3"/>')+f'<path d="M222 1022 C320 1050 420 1057 500 1057 C580 1057 680 1050 778 1022" fill="none" stroke="{VX}" stroke-width="2" stroke-dasharray="7 5" opacity=".4"/>'
# ---- manto: escura, riscas finas, cor so na gola, ombro e manga (referencia dele, 21/12/2026, 23h26) ----
SIM.update({'manto-risca':(VX,AM,LA,AM, '#0B3A1E',AM,VX, 2),'manto-ombro':(VX,AM,LA,AM, VX,AM,LA, 0),'manto-gomos':(VX,AM,LA,AM, VX,AM,LA, 1),'manto-clara':(VE,AM,LA,CR, VE,AM,VX, 2)})
SIM['manto-mista']=(VX,AM,LA,AM, '#0B3A1E',AM,LA, 2)  # mistura da risca com a ombro (pedido dele, 23h35)
SIM['manto-creme']=(VE,AM,LA,CR, VE,AM,'none', 2)  # a clara no creme da marca, #FBF6E9 (pedido dele, 23h37)
CREME={'manto-creme':CR,'manto-creme-retro':'#F3E3BD','manto-creme-antigo':'#EBD3A0'}  # tons mais fortes, retro (pedido dele, 23h39)
for _k,_c in CREME.items(): SIM[_k]=(VE,AM,LA,_c, VE,AM,'none', 2)
CREME['manto-creme-v']='#F3E3BD'; SIM['manto-creme-v']=(VE,AM,LA,'#F3E3BD', VE,AM,LA, 0)  # creme retro com gola V (pedido dele, 23h41)
def logo_app(op,x,y):  # logo original do app no peito (pedido dele, 24/12/2026)
    import logo_app as L
    if 'creme' in op: k=138/512; return f'<g transform="translate({x-69} {y-69}) scale({k})"><rect x="-13" y="-13" width="538" height="538" rx="125" fill="{AM}"/>{L.QUAD}{L.MARCA}</g>'
    k=.40; halo=re.sub('fill="#[0-9A-Fa-f]+"','fill="#0E4025"',L.MARCA)
    return f'<g transform="translate({x-256*k} {y-262*k}) scale({k})"><g stroke="#0E4025" stroke-width="34" stroke-linejoin="round">{halo}</g>{L.MARCA}</g>'
CREME['manto-creme-v-pfc']='#F3E3BD'; SIM['manto-creme-v-pfc']=SIM['manto-creme-v']; SIM['manto-ombro-pfc']=SIM['manto-ombro']
# costas com escudo na nuca e nome/funcao (24/12/2026): (em cima do numero, embaixo do numero)
NOMES={'manto-ombro-pfc-nome':('FELIPE',''),'manto-ombro-pfc-funcao':('FUNDADOR',''),'manto-ombro-pfc-completa':('FELIPE','FUNDADOR')}
for _k in NOMES: SIM[_k]=SIM['manto-ombro']
def costas_nome(op,c,o):
    n,f=NOMES[op]; h=lambda t,z,y,cor,ls,b:txt(t,z,500,y,o,0,ls,extra=f'stroke="{o}" stroke-width="{b}" stroke-linejoin="round"')+txt(t,z,500,y,cor,0,ls)
    return escudo(500,188,66)+h(n,*((62,296,AM,3) if len(n)<7 else (70,300,AM,5)),200)+h('10',300,580,c,0,58)+(h(f,34,642,AM,3.6,300) if f else '')
# FINAL (24/12/2026, 02h43): escudo no peito, logo do app na nuca, numero maior, frase discreta na barra
FRASE='TUDO POSSO NAQUELE QUE ME FORTALECE'
SIM['manto-ombro-final']=SIM['manto-ombro']
BARRA=[(222,1022),(360,1068.7),(640,1068.7),(778,1022)]
def frase_barra(costas):  # barra lisa da cor dos punhos; a frase so na frente
    return f'<path d="M190 976 C360 1032.7 640 1032.7 810 976 L830 1100 H170 Z" fill="{VX}"/>'+('' if costas else naborda(FRASE,BARRA,13.5,'#A9B26A',2.2,10,.5))
def nuca_app(x,y,k):
    import logo_app as L
    halo=re.sub('fill="#[0-9A-Fa-f]+"','fill="#0E4025"',L.MARCA)
    return f'<g transform="translate({x-256*k} {y-262*k}) scale({k})"><g stroke="#0E4025" stroke-width="72" stroke-linejoin="round">{halo}</g>{L.MARCA}</g>'
def arte_manto(costas):
    B=[(48,452),(92,488),(150,512),(212,520)]; p,f1,f2,nm=SIM[OP][:4]; clara=OP=='manto-clara' or OP in CREME
    a,b=(CREME[OP],)*2 if OP in CREME else ('#FCF7EA','#F6EFDC') if clara else ('#10472A','#0A2F18')
    s=f'<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></linearGradient><clipPath id="t"><path d="{TOR}"/></clipPath></defs><rect width="1000" height="1100" fill="url(#g)"/>'
    t=''; X=[500+z*(33+66*k) for k in range(5) for z in (1,-1)]
    if (OP=='manto-mista' or OP.startswith('manto-ombro')): t+=''.join(f'<rect x="{500+132*k-33}" y="0" width="66" height="1100" fill="#17603A" opacity="{.38 if OP=='manto-mista' else .55}"/>' for k in range(-2,3))
    if OP=='manto-gomos':
        r0=33; dx=r0*math.sqrt(3); rng=np.random.default_rng(9); m=-1 if costas else 1
        for j in range(20):
            for i in range(-6,7):
                d=(i+(j%2)*.5)*dx; u=min(1,max(0,(d+250)/500)); y=1085-j*49.5; v=rng.random(); q=1-j/(3.6+(1-u)**1.35*12.5)+(rng.random()-.5)*.16
                if q<=.03: continue
                k=.94*min(1,.22+q*1.7); t+='<polygon points="'+' '.join(f'{500+m*d+r0*k*math.sin(z*math.pi/3):.1f},{y+r0*k*math.cos(z*math.pi/3):.1f}' for z in range(6))+f'" fill="{("#14552F","#185F36","#1B693C")[int(v*3)]}" opacity="{min(1,.4+q):.2f}"/>'
    for n,x in enumerate(sorted(X)):
        c=VE if clara else (LA if (OP.startswith('manto-ombro') and n%2) or (OP=='manto-mista' and abs(abs(x-500)-99)<1) else AM)
        t+=f'<rect x="{x-1.5}" y="0" width="{3.4 if clara else 3}" height="1100" fill="{c}" opacity="{.9 if clara else .85}"/>'
    s+=f'<g clip-path="url(#t)">{t}</g>'
    if OP=='manto-mista': s+='<g clip-path="url(#t)">'+espelho(f'<path d="M420 40 L400 135 C340 165 278 185 196 217 L180 60 Z" fill="#0B3A1E"/>')+'</g>'
    if OP in ('manto-ombro','manto-ombro-pfc',*NOMES,'manto-ombro-final','manto-clara','manto-mista',*CREME):
        c1,c2=(VE,LA) if clara else (AM,LA)
        s+='<g clip-path="url(#t)">'+espelho(f'<path d="M400 116 C340 146 278 166 206 194" fill="none" stroke="{c1}" stroke-width="11"/><path d="M400 135 C340 165 278 185 196 217" fill="none" stroke="{c2}" stroke-width="5"/>')+'</g>'
    s+=espelho(faixa(B,-30,40,p)+faixa(B,40,56,f1)+faixa(B,63,68,f2))+naborda('PELOTA FC',B,22,nm,2.6,12)+naborda('PELOTA FC',[(1000-x,y) for x,y in B[::-1]],22,nm,2.6,12)
    s+=espelho(f'<path d="M250 128 C226 222 232 312 246 392" fill="none" stroke="{VX}" stroke-width="{2 if clara else 3}" opacity="{.45 if clara else 1}"/>')
    if OP=='manto-ombro-final': s+=frase_barra(costas)
    if costas:
        c,o=(VE,a) if clara else (CR,'#0E4025')
        if OP in NOMES: s+=costas_nome(OP,c,o)
        elif OP=='manto-ombro-final': s+=nuca_app(500,200,.25)+txt('10',385,500,570,o,0,extra=f'stroke="{o}" stroke-width="54" stroke-linejoin="round"')+txt('10',385,500,570,c,0)
        else: s+=txt('10',310,500,510,o,0,extra=f'stroke="{o}" stroke-width="58" stroke-linejoin="round"')+txt('10',310,500,510,c,0)
    elif OP.endswith('-pfc') or OP in NOMES: s+=logo_app(OP,616,326)
    else: s+=escudo(616,330,158)
    return s+f'<path d="M222 1022 C320 1050 420 1057 500 1057 C580 1057 680 1050 778 1022" fill="none" stroke="{VX}" stroke-width="2" stroke-dasharray="7 5" opacity=".4"/>'
def arte_sim(costas):
    if OP.startswith('manto'): return arte_manto(costas)
    if OP.startswith('livre'): return arte_livre(costas)
    p,f1,f2,nm=SIM[OP][:4]; R=lambda x,w,c,y=0,o=1:f'<rect x="{x}" y="{y}" width="{w}" height="{1100-y}" fill="{c}" opacity="{o}"/>'
    c1,c2=('#176034','#0E4423') if OP=='modelo4' else ('#1F7A3C','#14552B')
    s=f'''<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{c1}"/><stop offset="1" stop-color="{c2}"/></linearGradient>
<linearGradient id="am" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="1080"><stop offset="0" stop-color="#FFD044"/><stop offset="1" stop-color="#F0B822"/></linearGradient><clipPath id="t"><path d="{TOR}"/></clipPath></defs><rect width="1000" height="1100" fill="url(#g)"/>'''
    A='url(#am)'
    if OP=='modelo1':   # listrada inteira
        b=R(452,96,LA)+R(461,78,A)+espelho(R(296,96,LA)+R(305,78,A))
    elif OP=='modelo2': # faixa central larga
        b=R(404,192,LA)+R(415,170,A)+R(415,14,VX)+R(571,14,VX)+espelho(R(346,30,A)+R(326,8,LA)+R(272,30,A,0,.0))
    elif OP=='modelo3': # listras da barra ate o meio, com ponta
        def pt(cx,w,y):
            q=lambda w,y,c:f'<polygon points="{cx-w/2},{y+w*.55} {cx},{y} {cx+w/2},{y+w*.55} {cx+w/2},1100 {cx-w/2},1100" fill="{c}"/>'
            return f'<polygon points="{cx-w/2},{y+w*.55-34} {cx},{y-34} {cx+w/2},{y+w*.55-34} {cx+w/2},{y+w*.55-16} {cx},{y-16} {cx-w/2},{y+w*.55-16}" fill="{LA}"/>'+q(w,y,A)
        b=pt(500,74,700)+espelho(pt(388,74,630)+pt(276,74,560))
    else:               # tom sobre tom com fios
        b=''.join(R(500+k*132-36,72,'#2A8A48',0,.8) for k in range(-2,3))+''.join(R(500+k*132+66-9,18,A)+R(500+k*132+66-3,6,LA) for k in range(-2,2))
    s+=f'<g clip-path="url(#t)">{b}</g>'
    B=[(48,452),(92,488),(150,512),(212,520)]
    s+=espelho(faixa(B,-30,43,p)+faixa(B,43,51,f1)+faixa(B,58,66,f2))+naborda('PELOTA FC',B,24,nm,2.6,13)+naborda('PELOTA FC',[(1000-x,y) for x,y in B[::-1]],24,nm,2.6,13)
    s+=espelho(f'<path d="M250 128 C226 222 232 312 246 392" fill="none" stroke="{VX}" stroke-width="3"/>')
    if costas:
        j='stroke-linejoin="round"'; n,y=(320,500) if OP=='modelo3' else (350,570)
        s+=txt('10',n,500,y,LA,0,extra=f'stroke="{LA}" stroke-width="76" {j}')+txt('10',n,500,y,VX,0,extra=f'stroke="{VX}" stroke-width="48" {j}')+txt('10',n,500,y,CR,0)
    else: s+=escudo(500,352,168) if OP=='modelo2' else escudo(622,322,156)
    return s+f'<path d="M225 1012 C320 1042 420 1049 500 1049 C580 1049 680 1042 775 1012" fill="none" stroke="{VX}" stroke-width="2" stroke-dasharray="7 5" opacity=".5"/>'
def gola_sim(costas):
    a,b,c,red=SIM[OP][4:]
    if costas: L=[('M396 82 C430 122 570 122 604 82',28,a),('M398 80 C432 117 568 117 602 80',6,b),('M385 97 C426 143 574 143 615 97',5,c)]
    elif red==2:  # gola de padre com vista em ponta de gomo e botao de gomo
        lado=f'<clipPath id="gp"><path d="M412 60 L398 80 L352 108 V320 H500 V60 Z"/></clipPath><g clip-path="url(#gp)"><path d="M399 76 C414 134 444 164 500 179" fill="none" stroke="{a}" stroke-width="40"/><path d="M417 76 C430 122 452 146 491 159" fill="none" stroke="{b}" stroke-width="4.500"/></g>'
        if c==LA: lado+=f'<path d="M382 97 C398 149 435 183 479 196" fill="none" stroke="{c}" stroke-width="5"/>'
        hx=lambda x,y,q:' '.join(f'{x+q*math.sin(z*math.pi/3):.1f},{y+q*math.cos(z*math.pi/3):.1f}' for z in range(6))
        return espelho(lado)+f'<polygon points="478,158 522,158 522,262 500,277 478,262" fill="{b}"/><path d="M491 156 L496 216 H504 L509 156 Z" fill="#06210F"/><polygon points="{hx(500,238,11)}" fill="{a}"/><polygon points="{hx(500,238,5)}" fill="{b}"/>'
    elif red: L=[('M398 82 C424 186 576 186 602 82',30,a),('M399 82 C426 183 574 183 601 82',6,b),('M381 92 C412 210 588 210 619 92',5,c)]
    else: L=[('M399 82 C415 142 455 189 500 230 C545 189 585 142 601 82',28,a),('M405 80 C421 138 458 181 500 219 C542 181 579 138 595 80',6,b),('M384 90 C402 155 445 207 500 253 C555 207 598 155 616 90',5,c)]
    return ''.join(f'<path d="{d}" fill="none" stroke="{k}" stroke-width="{w}"/>' for d,w,k in L)
def decote(c):
    if not c and OP in SIM and SIM[OP][7]==2: return 'C586 134 556 160 508 172 L505 215 L495 215 L492 172 C444 160 414 134 398 86 Z'
    return 'C576 164 424 164 398 86 Z' if not c and OP in SIM and SIM[OP][7] else GOLA[c]
def arte(costas):
    if OP=='retro': return arte_retro(costas)
    if OP in SIM: return arte_sim(costas)
    s=f'''<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F7A3C"/><stop offset=".6" stop-color="{V}"/><stop offset="1" stop-color="#14552B"/></linearGradient>
<linearGradient id="am" gradientUnits="userSpaceOnUse" x1="0" y1="80" x2="0" y2="1080"><stop offset="0" stop-color="#FFD044"/><stop offset="1" stop-color="#F0B822"/></linearGradient>
<clipPath id="t"><path d="{TOR}"/></clipPath></defs><rect width="1000" height="1100" fill="url(#g)"/>{hexes(.17)}'''
    if OP=='lado':
        b=''.join(listra(x,56) for x in(236,340,444)); b=f'<g transform="translate(1000 0) scale(-1 1)">{b}</g>' if costas else b
    else: b=''.join(listra(x,60,t) for x,t in((262,610),(366,680),(470,730),(574,680),(678,610)))
    s+=f'<g clip-path="url(#t)">{b}</g>'
    # barra das mangas: faixa escura com o nome, fio amarelo e fio laranja
    B=[(48,452),(92,488),(150,512),(212,520)]; pt=lambda P:'M'+f'{P[0][0]} {P[0][1]} C'+' '.join(f'{x} {y}' for x,y in P[1:])
    s+=espelho(f'<path d="{pt(B)}" fill="none" stroke="{VX}" stroke-width="92"/><path d="M30 408 C86 446 156 470 228 476" fill="none" stroke="{AM}" stroke-width="8"/><path d="M34 396 C90 434 158 457 230 463" fill="none" stroke="{LA}" stroke-width="4"/>')
    s+=naborda('PELOTA FC',B,23,AM,2.6,13)+naborda('PELOTA FC',[(1000-x,y) for x,y in B[::-1]],23,AM,2.6,13)
    s+=espelho(f'<path d="M250 128 C226 222 232 312 246 392" fill="none" stroke="{VX}" stroke-width="3"/>')
    if costas:
        y=560 if OP=='lado' else 500; n=360 if OP=='lado' else 320
        s+=txt('10',n,500,y,VX,0,extra=f'stroke="{VX}" stroke-width="46" stroke-linejoin="round"')+txt('10',n,500,y,CR,0)
    else: s+=escudo(618,318,158)
    s+=f'<path d="M225 1016 C320 1046 420 1053 500 1053 C580 1053 680 1046 775 1016" fill="none" stroke="{VX}" stroke-width="2" stroke-dasharray="7 5" opacity=".5"/>'
    return s
GOLA={0:'C585 140 545 185 500 226 C455 185 415 140 398 86 Z',1:'C570 118 430 118 398 86 Z'}
def svg(c): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{c}</svg>'
def ruido(rng,ang,sx,sy):
    n=rng.standard_normal((H*2,W*2)).astype('float32'); n=cv2.GaussianBlur(n,(0,0),sigmaX=sx,sigmaY=sy)
    M=cv2.getRotationMatrix2D((W,H),ang,1); n=cv2.warpAffine(n,M,(W*2,H*2),borderMode=cv2.BORDER_REFLECT)[H//2:H//2+H,W//2:W//2+W]; return n/n.std()
def dobra(p,l,a):
    m=np.zeros((H,W),'float32'); P=np.array(p,float); t=np.linspace(0,1,80)[:,None]; c=(1-t)**2*P[0]+2*t*(1-t)*P[1]+t*t*P[2]
    for i in range(79):
        z=math.sin(math.pi*(i+1)/80)**.8; cv2.line(m,tuple(int(v) for v in c[i]),tuple(int(v) for v in c[i+1]),float(z),max(1,int(l*.9)))
    return cv2.GaussianBlur(m,(0,0),l*.55)*a
def relevo(costas):
    rng=np.random.default_rng(11 if costas else 4); y,x=np.mgrid[0:H,0:W].astype('float32'); u=(x-500)/262
    baixo=np.clip((y-560)/480,0,1)
    h=ruido(rng,0,20,170)*(1.6+4.2*baixo)+ruido(rng,16,15,90)*1.6+ruido(rng,-18,15,95)*1.6+ruido(rng,0,34,50)*1.4
    for sg in(1,-1):
        f=lambda *p:[(500+sg*(a-500),b) for a,b in p]
        h+=dobra(f((262,392),(330,450),(420,560)),17,-9)+dobra(f((258,420),(310,520),(352,690)),18,-10)+dobra(f((254,470),(282,620),(300,820)),17,-8)
        h+=dobra(f((292,300),(262,350),(150,430)),15,-8)+dobra(f((236,300),(190,360),(168,500)),13,-7)+dobra(f((215,230),(150,300),(105,430)),17,6)
        h+=dobra(f((250,150),(262,230),(300,360)),15,-6)+dobra(f((330,1066),(350,960),(330,860)),17,8)
    h=h*np.clip(1.15-.35*np.exp(-((x-500)/170)**2-((y-520)/140)**2)*2,.45,1.2)
    vol=np.where((abs(u)<1.02),np.sqrt(np.clip(1-(u*.93)**2,0,1)),0)*62
    tor=(abs(x-500)<262)&(y>150)
    # volume das mangas (cilindro inclinado)
    for sg in(1,-1):
        xs=500+sg*(x-500); px=(xs-205)*math.cos(math.radians(22.5))+(y-300)*math.sin(math.radians(22.5)); r=np.clip(px/104,-1,1); m=np.where(xs<248,np.sqrt(np.clip(1-(r*.92)**2,0,1))*46,0); vol=np.where((xs<248)&(~tor|(xs<248)),m,vol)
    return h.astype('float32'),cv2.GaussianBlur(vol.astype('float32'),(0,0),7)
def monta(flat,mask,costas):
    h,vol=relevo(costas); w2,h2=W*E,H*E
    gx=cv2.Sobel(h,cv2.CV_32F,1,0,scale=.125); gy=cv2.Sobel(h,cv2.CV_32F,0,1,scale=.125)
    up=lambda a:cv2.resize(a,(w2,h2),interpolation=cv2.INTER_CUBIC)
    yy,xx=np.mgrid[0:h2,0:w2].astype('float32')
    ux,uy=up(gx),up(gy)
    art=cv2.remap(flat,xx-ux*3.6*E,yy-uy*3.6*E,cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE).astype('float32')/255
    vx=cv2.Sobel(vol,cv2.CV_32F,1,0,scale=.125); vy=cv2.Sobel(vol,cv2.CV_32F,0,1,scale=.125)
    nx,ny=-(gx*1.0+vx*.55),-(gy*1.0+vy*.55); n=np.sqrt(nx*nx+ny*ny+1); L=np.array([-.38,-.52,.77]); L/=np.linalg.norm(L)
    dif=np.clip((nx*L[0]+ny*L[1]+L[2])/n,0,1); hv=np.array([L[0],L[1],L[2]+1]); hv/=np.linalg.norm(hv); esp=np.clip((nx*hv[0]+ny*hv[1]+hv[2])/n,0,1)**26
    sh=up((.30+.98*dif)); sp=up(esp.astype('float32'))
    mk=mask.astype('float32')/255; d=cv2.distanceTransform((mk>.5).astype('uint8'),cv2.DIST_L2,5); borda=1-.38*np.exp(-d/(15*E))
    malha=1+.045*np.where(((xx//2+(yy//4)%2*2)%4<2)&(yy%4<2),-1,.35)
    out=art*(sh*borda*malha)[...,None]+((.022 if OP=='retro' else .105)*sp)[...,None]
    if OP.startswith('manto-creme'):  # luz controlada: no tecido liso sai exatamente a cor do desenho; sombra quente
        k=np.minimum(sh/np.median(sh[mk>.5]),1)**.7*(1-.55*(1-borda)); out=art*np.stack([k**1.3,k**1.08,k**.95],-1)*(1+(malha-1)*.35)[...,None]
    return np.clip(out,0,1),mk
if __name__=='__main__':
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        def foto(html,w,h,arq,k,**o):
            pg=b.new_page(viewport={'width':w,'height':h},device_scale_factor=k); pg.set_content(f'<body style="margin:0">{html}'); pg.screenshot(path=arq,**o); pg.close(); return cv2.imread(arq,-1)
        for OP in(sys.argv[1:] or ['lado','baixo','retro',*SIM]):
            l=[]
            for c in(0,1):
                flat=foto(svg(arte(c)),W,H,'/tmp/a.png',E)[...,:3]; m=foto(svg(f'<path d="M398 86 {MEIO} {decote(c)}"/>').replace('<svg','<svg style="background:#fff"'),W,H,'/tmp/m.png',E)[...,0]
                cor,mk=monta(flat,255-m,c)
                if c: g=f'<path d="M397 84 C430 122 570 122 603 84" fill="none" stroke="{VX}" stroke-width="25"/><path d="M399 80 C432 115 568 115 601 80" fill="none" stroke="{AM}" stroke-width="7"/><path d="M388 97 C428 141 572 141 612 97" fill="none" stroke="{LA}" stroke-width="5"/>'; at=''
                else:
                    at=f'<defs><linearGradient id="i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1A5A30"/><stop offset="1" stop-color="#06210F"/></linearGradient></defs><path d="M398 84 C430 64 570 64 602 84 C590 150 540 200 500 236 C460 200 410 150 398 84 Z" fill="url(#i)"/><path d="M405 88 C446 106 554 106 595 88" fill="none" stroke="#0C3D1E" stroke-width="20"/><path d="M470 112 h60 v30 h-60 z" fill="{CR}"/>'+txt('PELOTA FC',11,500,131,VE,0,.5)
                    g=f'<path d="M399 82 C415 142 455 189 500 230 C545 189 585 142 601 82" fill="none" stroke="{VX}" stroke-width="27"/><path d="M405 80 C421 138 458 181 500 219 C542 181 579 138 595 80" fill="none" stroke="{AM}" stroke-width="7"/><path d="M384 90 C402 155 445 207 500 253 C555 207 598 155 616 90" fill="none" stroke="{LA}" stroke-width="5.500"/><path d="M500 218 V250" stroke="{VX}" stroke-width="2" opacity=".6"/>'
                if OP in SIM: g=gola_sim(c)
                if OP=='retro':
                    g=gola_retro(c); at=at.replace('stroke="#0C3D1E"','stroke="#B94A1D"').replace('stroke-width="20"','stroke-width="30"')
                def ov(s,n):
                    pg=b.new_page(viewport={'width':W,'height':H},device_scale_factor=E); pg.set_content('<body style="margin:0">'+svg(s)); pg.screenshot(path=n,omit_background=True); pg.close(); return cv2.imread(n,-1).astype('float32')/255
                yy,xx=np.mgrid[0:H*E,0:W*E].astype('float32')
                fundo=np.array([0xC4,0xD8,0xC9] if OP.startswith('manto-creme') else [0xE9,0xF6,0xFB],'float32')/255; bg=np.ones((H*E,W*E,3),'float32')*fundo
                som=np.zeros((H*E,W*E),'float32'); som[14*E:]=mk[:-14*E]; som=cv2.GaussianBlur(som,(0,0),17*E/2); bg*=(1-.33*som)[...,None]
                if at: o=ov(at,'/tmp/o1.png'); bg=bg*(1-o[...,3:])+o[...,:3]*o[...,3:]
                x=bg*(1-mk[...,None])+cor*mk[...,None]
                o=ov(g,'/tmp/o2.png'); a=o[...,3]; sg=cv2.GaussianBlur(np.roll(a,8,0),(0,0),7)*mk*(1-a); x*=(1-.35*sg)[...,None]
                r=1-.22*np.exp(-cv2.distanceTransform((a>.5).astype('uint8'),cv2.DIST_L2,5)/5); rib=1+.05*np.sin(xx*1.1); x=x*(1-a[...,None])+np.clip(o[...,:3]*(r*rib)[...,None],0,1)*a[...,None]
                l.append((x*255).astype('uint8')); cv2.imwrite(D+f'/camisa-{OP}-{"costas" if c else "frente"}.jpg',l[-1],[1,93])
            cv2.imwrite(D+f'/camisa-{OP}.jpg',cv2.resize(cv2.hconcat(l),(2400,1320),interpolation=cv2.INTER_AREA),[1,92])
        pg=b.new_page(viewport={'width':900,'height':int(900*VB[3]/VB[2])},device_scale_factor=3); pg.set_content('<body style="margin:0">'+S.replace('<svg','<svg width="900"')); pg.screenshot(path=D+'/escudo-transparente.png',omit_background=True); b.close()
