# Post 6 · "A nota dele: segundo ele mesmo x segundo a galera" (personagem Dudu, o mesmo do Reel). So cores do app.
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(D,'..','..')
def uri(i):
    b=io.BytesIO(); i.convert('RGB').save(b,'JPEG',quality=95); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
logo=uri(Image.open(R+'/loja/res-ios/AppIcon-1024.png').resize((300,300)))
casa=uri(Image.open(R+'/loja/loja-apple/telas/1_casa.png'))
cara=open(D+'/reel-conversa/dudu.svg').read()
i=cara.index('<path d="M42.5 62.5'); sem_graca=cara[:i]+'<path d="M44.5 65.6c2.800-3.200 8.200-3.200 11 0" stroke="#7B2D26" stroke-width="1.800" fill="none" stroke-linecap="round"/><path d="M69.500 33c2.200 3 3 4.300 3 5.600a3 3 0 0 1-6 0c0-1.300.8-2.600 3-5.600z" fill="#FBF6E9"/></svg>'
sem_graca=sem_graca.replace('M37.5 43.5q4.5-2.8 9 0M53.5 43.5q4.5-2.8 9 0','M37.5 44.800q4.5-3 8.500-3.600M54 41.200q4 .6 8.500 3.600')
su=lambda x:'data:image/svg+xml;base64,'+base64.b64encode(x.encode()).decode()
css='''*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Roboto;background:#FBF6E9;color:#0F4D27}
body.vd{background:linear-gradient(160deg,#1B6A36,#0F4D27 55%);color:#FBF6E9}
h1,.x{font-weight:900;font-style:italic;font-stretch:75%;line-height:.95;letter-spacing:-2px;text-transform:uppercase}
.p{position:absolute;left:84px;right:84px}.s{font-size:48px;line-height:1.3;font-weight:500}
.m{position:absolute;left:84px;bottom:66px;display:flex;align-items:center;gap:20px;font-size:38px;font-weight:900;font-style:italic;font-stretch:75%}.m img{width:74px;border-radius:17px}.vd .m img{box-shadow:0 0 0 3px #FBF6E955}
.esc{position:absolute;left:84px;width:450px;height:620px;background:#FBF6E9;clip-path:polygon(12% 0,88% 0,100% 8%,100% 80%,50% 100%,0 80%,0 8%)}
.esc div{position:absolute;inset:12px;background:#F7C948;clip-path:inherit;overflow:hidden}.esc img{position:absolute;width:560px;left:-67px;top:70px}
.nt{position:absolute;left:56px;width:190px;height:190px;border-radius:50%;background:#0F4D27;color:#F2C12E;border:8px solid #F2C12E;display:flex;align-items:center;justify-content:center;font-size:112px;font-weight:900;font-stretch:75%}
.l{position:absolute;left:600px;right:84px}.l div{display:flex;justify-content:space-between;align-items:center;height:124px;border-bottom:3px solid #8fb09a66;font-size:54px;font-weight:700}.l div:last-child{border:0}.l b{font-size:104px;font-weight:900;font-stretch:75%}'''
M=f'<div class=m><img src="{logo}">PELOTA FC</div>'
def carta(n,v,top,cor,borda='#FBF6E9',des='',rosto=cara):
    return f'<div class=esc style="top:{top}px;background:{borda}"><div><img src="{su(rosto)}"></div></div><div class=nt style="top:{top-34}px">{n}</div><div class=l style="top:{top}px">'+''.join(f'<div>{k}<b style="color:{"#F0662A" if k==des else cor}">{x}</b></div>' for k,x in v)+'</div>'
K=('TEC','FÍS','PAS','FIN','DEF')
S=[('vd',f'<h1 class=p style="top:96px;font-size:178px;white-space:nowrap">A nota dele</h1><h1 class=p style="top:278px;font-size:98px;color:#F2C12E;letter-spacing:-1px">segundo ele mesmo</h1>{carta(99,[(k,99) for k in K],485,"#F2C12E")}{M}'),
('',f'<h1 class=p style="top:96px;font-size:178px;white-space:nowrap">A nota dele</h1><h1 class=p style="top:278px;font-size:98px;color:#1B6A36;letter-spacing:-1px">segundo a galera</h1>{carta(51,list(zip(K,(63,47,58,74,12))),485,"#0F4D27","#0F4D27","DEF",sem_graca)}{M}'),
('vd',f'<h1 class=p style="top:112px;font-size:104px;white-space:nowrap">A galera dá a nota.<br><span style="color:#F2C12E">O app faz a conta.</span></h1><div class=p style="top:390px;height:670px;left:116px;right:116px;overflow:hidden;clip-path:polygon(0 0,91% 0,100% 12%,100% 100%,0 100%)"><img src="{casa}" style="position:absolute;CROP"></div><div class="p s" style="top:1112px;text-align:center;font-weight:700">Relaxa: só você vê a sua carta.</div>{M}'),
('',f'<h1 class=p style="top:170px;font-size:190px;line-height:.92">Marca<br>o <span style="color:#F0662A">99</span> do<br>seu grupo</h1><div style="position:absolute;left:84px;right:84px;top:780px;height:3px;background:#0F4D2733"></div><div class="p s" style="top:835px"><b>Pelota FC</b>: presença, times, notas e caixa da pelada.</div><div class=p style="top:1010px;font-size:48px;font-weight:800"><span style="background:#F2C12E;border-radius:20px;padding:14px 30px">Baixe grátis. Link na bio.</span></div>{M}')]
# recorte da carta do app (posicao medida na tela da loja)
S[2]=(S[2][0],S[2][1].replace('CROP','width:960px;left:-56px;top:-178px'))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1080,'height':1350})
    for i,(c,t) in enumerate(S,1):
        g.set_content(f'<style>{css}</style><body class="{c}">{t}'); g.wait_for_timeout(250); g.screenshot(path=f'{D}/post6-nota-{i}.jpg',type='jpeg',quality=94)
    b.close()
