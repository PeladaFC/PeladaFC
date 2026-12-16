# Post 5 · "3 desculpas de quem nao pagou a pelada" (fundo claro, verde da marca e so um toque de amarelo)
import base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(D,'..','..')
def uri(i):
    b=io.BytesIO(); i.convert('RGB').save(b,'JPEG',quality=94); return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
logo=uri(Image.open(R+'/loja/res-ios/AppIcon-1024.png').resize((300,300)))
cx=Image.open(R+'/loja/loja-apple/telas/7_caixa.png')
caixa=uri(cx.crop((40,1742,1166,2396)))
css='''*{box-sizing:border-box;margin:0}body{width:1080px;height:1350px;position:relative;overflow:hidden;font-family:Roboto;color:#0F3D20}
h1{font-weight:900;font-style:italic;font-stretch:75%;line-height:.98;letter-spacing:-1px;text-transform:uppercase}
.am{background:repeating-linear-gradient(135deg,#FBBA1C 0 46px,#FFC43A 46px 92px)}.cl{background:#FBF6E9}
.p{position:absolute;left:92px;right:92px}.s{font-size:45px;line-height:1.32;font-weight:500}
.m{position:absolute;left:92px;bottom:74px;display:flex;align-items:center;gap:20px;font-size:38px;font-weight:900;font-style:italic;font-stretch:75%}.m img{width:74px;border-radius:17px}
.b{position:absolute;background:#fff;border-radius:38px;padding:36px 44px;font-size:52px;font-weight:600;line-height:1.2;box-shadow:0 10px 30px #5a44101f}.b small{display:block;font-size:31px;font-weight:700;color:#B4411D;margin-bottom:10px}
.v{border-radius:38px 38px 38px 8px}.k{border-radius:30px;border:3px solid #0F4D27;overflow:hidden;background:#fff;box-shadow:0 18px 44px #0f3d2030}.k img{width:100%;display:block}'''
M=f'<div class=m><img src="{logo}">PELOTA FC</div>'
S=[('cl',f'''<div style="position:absolute;left:92px;top:118px;width:96px;height:12px;background:#FBBA1C"></div><h1 class=p style="top:170px;font-size:168px;white-space:nowrap">3 desculpas</h1><h1 class=p style="top:345px;font-size:104px;font-weight:700;color:#2f6b45">de quem não<br>pagou a pelada</h1>
<div class=b style="left:92px;right:150px;top:690px;background:#0F4D27;color:#fff;border-radius:46px 46px 46px 10px;font-size:66px;padding:52px 58px">Chegando em casa<br>eu mando o Pix.</div><div class="p s" style="top:985px;text-align:right;right:150px;font-size:36px;color:#8a8672">visto às 22:47</div>{M}'''),
('cl',f'''<h1 class=p style="top:104px;font-size:104px">Você já ouviu<br>alguma dessas?</h1>
<div class="b v" style="left:92px;top:365px;width:740px"><small>1. O esquecido</small>Oxe, achei que já tinha pago!</div>
<div class="b v" style="left:248px;top:640px;width:740px"><small>2. O eterno</small>Chegando em casa eu mando o Pix.</div>
<div class="b v" style="left:92px;top:915px;width:740px"><small>3. O negociador</small>Junta com a da semana que vem.</div>{M}'''),
('cl',f'''<h1 class=p style="top:104px;font-size:112px">Você vê na hora<br>quem falta pagar</h1><div class="p s" style="top:350px">Sem caderninho e sem procurar comprovante no grupo.</div><div class="p k" style="top:530px"><img src="{caixa}"></div>{M}'''),
('cl',f'''<h1 class=p style="top:104px;font-size:112px">E o app cobra<br>por você</h1><div class="p s" style="top:350px">Aviso no celular de quem tem o app:</div>
<div class="b" style="left:92px;right:92px;top:505px"><small>No dia do vencimento</small>Primeiro aviso, às 10h</div><div class="b" style="left:92px;right:92px;top:715px"><small>3 dias depois</small>Só se ainda não pagou</div><div class="b" style="left:92px;right:92px;top:925px"><small>5 dias depois</small>O último lembrete</div>{M}'''),
('cl',f'''<img src="{logo}" style="position:absolute;left:430px;top:210px;width:220px;border-radius:50px"><h1 class=p style="top:500px;font-size:162px;white-space:nowrap;letter-spacing:-3px;text-align:center">Baixe grátis</h1><div class="p s" style="top:710px;text-align:center;font-weight:600">Google Play e App Store<br>Link na bio ou pelotafc.com.br/baixar</div><div class=p style="top:930px;text-align:center;background:#0F4D27;color:#fff;border-radius:34px;padding:38px 30px;font-size:48px;font-weight:700">Marca aquele amigo da número 2</div>''')]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page(viewport={'width':1080,'height':1350})
    for i,(c,h) in enumerate(S,1):
        g.set_content(f'<style>{css}</style><body class={c}>{h}'); g.wait_for_timeout(250); g.screenshot(path=f'{D}/post5-pagou-{i}.jpg',type='jpeg',quality=94)
    b.close()
