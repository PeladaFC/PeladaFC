# Post 5 · "3 desculpas de quem nao pagou a pelada". So cores do app: verde, creme, amarelo e laranja (1 destaque por peca).
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(D,'..','..')
def uri(i):
    b=io.BytesIO(); i.convert('RGB').save(b,'JPEG',quality=94); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
logo=uri(Image.open(R+'/loja/res-ios/AppIcon-1024.png').resize((300,300)))
caixa=uri(Image.open(R+'/loja/loja-apple/telas/7_caixa.png').crop((40,1742,1166,2396)))
css='''*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Roboto;--t:#0F4D27;--eu:#0F4D27;--eut:#FBF6E9;--s:#1B6A36;color:var(--t);background:#FBF6E9}
body.vd{--t:#FBF6E9;--eu:#1B6A36;--eut:#FBF6E9;--s:#D5EADB;background:#0F4D27}
h1{font-weight:900;font-style:italic;font-stretch:75%;line-height:.98;letter-spacing:-1px;text-transform:uppercase}
.p{position:absolute;left:92px;right:92px}.s{font-size:45px;line-height:1.32;font-weight:500}
.m{position:absolute;left:92px;bottom:74px;display:flex;align-items:center;gap:20px;font-size:38px;font-weight:900;font-style:italic;font-stretch:75%}.m img{width:74px;border-radius:17px}.vd .m img{box-shadow:0 0 0 3px #FBF6E955}
.b{position:absolute;background:#fff;color:#0F4D27;border-radius:42px 42px 42px 8px;padding:38px 48px;font-size:52px;font-weight:600;line-height:1.2;box-shadow:0 10px 30px #0f3d2022}
.eu{background:var(--eu);color:var(--eut);border-radius:42px 42px 8px 42px;right:92px}.g{font-size:66px;padding:50px 56px;left:92px;width:790px}
.n{display:inline-block;font-size:38px;font-weight:800;padding:14px 30px;border-radius:40px;background:#F2C12E;color:#2A2000}
.k{border-radius:30px;border:3px solid #0F4D27;overflow:hidden;background:#fff;box-shadow:0 18px 44px #0f3d2030}.k img{width:100%;display:block}
.c{position:absolute;left:92px;right:92px;background:#fff;color:#0F4D27;border-radius:36px;padding:34px 44px;font-size:52px;font-weight:600}.c small{display:block;font-size:34px;font-weight:700;color:#1B6A36;margin-bottom:8px}'''
M=f'<div class=m><img src="{logo}">PELOTA FC</div>'
def eu(t,top): return f'<div class="b eu" style="top:{top}px">{t}</div>'
def dots(top,cor='#1B6A36'):
    return f'<div class=b style="left:92px;top:{top}px;padding:44px 32px 38px 52px;line-height:0">'+''.join(f'<i style="display:inline-block;width:30px;height:30px;border-radius:50%;background:{cor};margin-right:20px;opacity:{o}"></i>' for o in (1,.65,.35))+'</div>'
def desc(cor,n,nome,fala,fim): return (cor,f'''<div class=p style="top:92px"><span class=n>Desculpa {n}</span></div><h1 class=p style="top:192px;font-size:146px;white-space:nowrap">{nome}</h1>
{eu('E o Pix da pelada?',385)}<div class="b g" style="top:545px">{fala}</div>{fim}{M}''')
meses=''.join(f'<div style="flex:1;text-align:center;border-radius:26px;padding:26px 0;font-size:50px;font-weight:800;{e}">{m}</div>' for m,e in (('OUT','background:#1B6A36'),('NOV','background:#1B6A36'),('DEZ','background:#F0662A;color:#fff')))
S=[('',f'''<div style="position:absolute;left:92px;top:118px;width:96px;height:12px;background:#F2C12E"></div><h1 class=p style="top:170px;font-size:168px;white-space:nowrap">3 desculpas</h1><h1 class=p style="top:345px;font-size:104px;font-weight:700;color:#1B6A36">de quem não<br>pagou a pelada</h1>
{eu('E o Pix da pelada?',690)}{dots(875,'#F0662A')}<div class=p style="top:1012px;font-size:38px;color:#5A6A5F">digitando…</div>{M}'''),
desc('vd',1,'O esquecido','Oxe, achei que<br>já tinha pago!',eu('Manda o comprovante',840)+dots(1010)),
desc('',2,'O eterno','Chegando em casa eu mando o Pix.','<div class=p style="top:842px;text-align:center;font-size:44px;font-weight:700;color:#F0662A">3 dias depois</div>'+eu('Já chegou em casa?',935)),
desc('vd',3,'O negociador','Junta com a da semana que vem.',f'<div class="p s" style="top:865px">Está juntando desde outubro:</div><div class=p style="top:955px;display:flex;gap:22px">{meses}</div>'),
('',f'''<h1 class=p style="top:104px;font-size:112px">Você vê na hora<br>quem falta pagar</h1><div class="p s" style="top:350px">Sem caderninho e sem procurar comprovante no grupo.</div><div class="p k" style="top:530px"><img src="{caixa}"></div>{M}'''),
('vd',f'''<h1 class=p style="top:104px;font-size:112px">E o app cobra<br><span style="color:#F2C12E">por você</span></h1><div class="p s" style="top:350px">Aviso no celular de quem tem o app:</div>
<div class=c style="top:495px"><small>No dia do vencimento</small>Primeiro aviso, às 10h</div><div class=c style="top:705px"><small>3 dias depois</small>Só se ainda não pagou</div><div class=c style="top:915px"><small>5 dias depois</small>O último lembrete</div>{M}'''),
('',f'''<img src="{logo}" style="position:absolute;left:430px;top:210px;width:220px;border-radius:50px"><h1 class=p style="top:500px;font-size:162px;white-space:nowrap;letter-spacing:-3px;text-align:center">Baixe grátis</h1><div class="p s" style="top:710px;text-align:center;font-weight:600">Google Play e App Store<br>Link na bio ou pelotafc.com.br/baixar</div><div class=p style="top:930px;text-align:center;background:#F0662A;color:#fff;border-radius:34px;padding:36px 30px;font-size:54px;font-weight:800">Marca o eterno do seu grupo</div>''')]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1080,'height':1350})
    for i,(c,h) in enumerate(S,1):
        g.set_content(f'<style>{css}</style><body class="{c}">{h}'); g.wait_for_timeout(250); g.screenshot(path=f'{D}/post5-pagou-{i}.jpg',type='jpeg',quality=94)
    b.close()
