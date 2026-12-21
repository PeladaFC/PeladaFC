# Post 7 · "Uma pelada inteira no celular: do Vou ao craque" (telas da demonstracao do ?mock=1, desenhos, nada real). So cores do app.
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(D,'..','..'); T=D+'/post7-telas/'
def uri(i,q=93):
    b=io.BytesIO(); i.convert('RGB').save(b,'JPEG',quality=q); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
logo=uri(Image.open(R+'/loja/res-ios/AppIcon-1024.png').resize((300,300)))
vou,times,craque=(uri(Image.open(T+n+'.png')) for n in ('vou','times','craque'))
css='''*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Roboto;background:#FBF6E9;color:#0F4D27}
body.vd{background:linear-gradient(160deg,#1B6A36,#0F4D27 55%);color:#FBF6E9}
h1{font-weight:900;font-style:italic;font-stretch:75%;line-height:.93;letter-spacing:-2px;text-transform:uppercase}
.p{position:absolute;left:84px;right:84px}.s{font-size:44px;line-height:1.3;font-weight:500}
.tag{position:absolute;left:84px;top:84px;font-size:34px;font-weight:900;font-style:italic;font-stretch:75%;letter-spacing:3px;background:#F2C12E;color:#0F4D27;border-radius:14px;padding:10px 24px}
.tela{position:absolute;left:120px;right:120px;border-radius:44px;overflow:hidden;box-shadow:0 24px 60px #0f3d2033;border:6px solid #fff}
.vd .tela{border-color:#FBF6E922;box-shadow:0 24px 60px #00000055}
.tela img{display:block;width:100%}
.m{position:absolute;left:84px;bottom:62px;display:flex;align-items:center;gap:20px;font-size:38px;font-weight:900;font-style:italic;font-stretch:75%}.m img{width:74px;border-radius:17px}.vd .m img{box-shadow:0 0 0 3px #FBF6E955}
.n{position:absolute;right:84px;bottom:76px;font-size:32px;font-weight:700;opacity:.55}'''
M=f'<div class=m><img src="{logo}">PELOTA FC</div>'
N=lambda i:f'<div class=n>{i}/5</div>'
S=[
# 1 capa: as telas mandam (lugar da "foto" no rodizio)
('',f'''<h1 class=p style="top:80px;font-size:128px">Uma pelada<br>inteira no<br><span style="color:#1B6A36">celular</span></h1>
<div class=p style="top:478px;font-size:42px;font-weight:800"><span style="background:#F2C12E;border-radius:18px;padding:10px 26px">Do “vou” ao craque</span></div>
<div class=tela style="top:620px;left:70px;right:auto;width:560px;height:520px;transform:rotate(-5deg)"><img src="{vou}"></div>
<div class=tela style="top:650px;left:auto;right:60px;width:520px;height:560px;transform:rotate(4deg)"><img src="{times}"></div>
<div class=tela style="top:950px;left:190px;right:auto;width:700px;transform:rotate(-1.5deg);border-radius:36px"><img src="{craque}"></div>{N(1)}'''),
# 2 claro: presenca
('',f'''<div class=tag>ANTES DA PELADA</div><h1 class=p style="top:176px;font-size:118px">Vai ou não vai?<br><span style="color:#1B6A36">Um toque.</span></h1>
<div class=tela style="top:440px;height:650px"><img src="{vou}"></div>
<div class="p s" style="top:1120px;font-size:40px">A lista se monta sozinha. Encheu? Vai pra espera.</div>{M}{N(2)}'''),
# 3 verde: times
('vd',f'''<div class=tag>NA HORA DO SORTEIO</div><h1 class=p style="top:176px;font-size:100px">Times parelhos<br><span style="color:#F2C12E">pela nota da galera</span></h1>
<div class=tela style="top:430px;height:720px"><img src="{times}" style="margin-top:-6px"></div>{M}{N(3)}'''),
# 4 claro: craque
('',f'''<div class=tag>DEPOIS DO JOGO</div><h1 class=p style="top:176px;font-size:124px">A galera vota.<br>Sai o <span style="color:#F0662A">craque</span>.</h1>
<div class=tela style="top:520px;left:84px;right:84px;border-radius:40px"><img src="{craque}"></div>
<div class="p s" style="top:1000px;font-size:40px">Artilheiro, garçom e o craque da rodada, com arte pronta pra postar.</div>{M}{N(4)}'''),
# 5 verde: chamada
('vd',f'''<h1 class=p style="top:200px;font-size:150px">Manda pro<br>organizador<br><span style="color:#F2C12E">da sua pelada</span></h1>
<div style="position:absolute;left:84px;right:84px;top:760px;height:3px;background:#FBF6E933"></div>
<div class="p s" style="top:812px">Presença, times, notas e caixa no Pix. Tudo num app só.</div>
<div class=p style="top:1010px;font-size:46px;font-weight:800"><span style="background:#F2C12E;color:#0F4D27;border-radius:20px;padding:14px 30px">Grátis. Link na bio.</span></div>{M}{N(5)}'''),
]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1080,'height':1350})
    for i,(c,t) in enumerate(S,1):
        g.set_content(f'<style>{css}</style><body class="{c}">{t}'); g.wait_for_timeout(300); g.screenshot(path=f'{D}/post7-pelada-{i}.jpg',type='jpeg',quality=94)
    b.close()
