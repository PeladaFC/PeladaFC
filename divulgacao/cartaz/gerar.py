# Pelota FC · cartaz A4 para quadras (cores e economico). Uso: python3 gerar.py
import cv2, base64, io, os
from PIL import Image
from playwright.sync_api import sync_playwright
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')
p=cv2.QRCodeEncoder_Params(); p.correction_level=cv2.QRCODE_ENCODER_CORRECT_LEVEL_Q
m=cv2.QRCodeEncoder_create(p).encode('https://pelotafc.com.br/baixar')
ys,xs=(m<128).nonzero(); m=m[ys.min():ys.max()+1,xs.min():xs.max()+1]; n=m.shape[0]
qr=f'<svg viewBox="0 0 {n} {n}" shape-rendering="crispEdges"><path fill="#000" d="'+''.join(f'M{x} {y}h1v1h-1z' for y in range(n) for x in range(n) if m[y,x]<128)+'"/></svg>'
def img(f,w):
    i=Image.open(os.path.join(R,f)).convert('RGB'); i.thumbnail((w,w*3)); b=io.BytesIO(); i.save(b,'JPEG',quality=92)
    return 'data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()
logo=img('loja/res-ios/AppIcon-1024.png',500); tela=img('loja/loja-apple/telas/3_presenca.png',900)
def html(eco):
    v='--bg:#fff;--t:#0F4D27;--s:#26332b;--a:#0F4D27;--ln:#0F4D27' if eco else '--bg:#14572d;--t:#fff;--s:#e9f3ec;--a:#FBBA1C;--ln:transparent'
    fundo='#fff' if eco else 'repeating-linear-gradient(45deg,#14572d 0 7mm,#185f33 7mm 14mm)'
    return f'''<meta charset=utf-8><style>@page{{size:210mm 297mm;margin:0}}:root{{{v}}}*{{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact}}
body{{width:210mm;height:297mm;background:{fundo};font-family:Montserrat;color:var(--t);position:relative;overflow:hidden}}
h1,h2,.nm,.b{{font-style:italic;font-weight:900}}
.top{{position:absolute;left:15mm;top:14mm;display:flex;align-items:center;gap:5mm}}.top img{{width:19mm;border-radius:4.2mm}}.nm{{font-size:25pt}}.nm i{{color:var(--a)}}
h1{{position:absolute;left:15mm;top:43mm;font-size:59pt;line-height:1.02;letter-spacing:-.5pt}}h1 span{{color:var(--a)}}
.sub{{position:absolute;left:15mm;top:91mm;width:180mm;font-size:17pt;line-height:1.35;font-weight:600;color:var(--s)}}
.cel{{position:absolute;left:15mm;top:116mm;width:71mm;height:148mm;border:2.6mm solid #111;border-radius:10mm;overflow:hidden;background:#fff}}.cel img{{width:100%;display:block}}
.q{{position:absolute;left:97mm;top:116mm;width:98mm;background:#fff;border-radius:7mm;border:.8mm solid var(--ln);padding:7mm 12mm 5mm;text-align:center;color:#0F4D27}}
.q svg{{width:72.4mm;height:72.4mm;display:block}}.q .b{{font-size:20pt;margin-top:4.5mm}}.q p{{font-size:11.5pt;font-weight:600;color:#26332b;margin-top:1.5mm}}
ul{{position:absolute;left:97mm;top:225mm;width:98mm;list-style:none;padding:0;font-size:15pt;font-weight:700}}li{{display:flex;align-items:center;gap:3.5mm;height:9.8mm}}li:before{{content:"";width:3.4mm;height:3.4mm;background:var(--a);transform:skewX(-14deg)}}
.f{{position:absolute;left:15mm;right:15mm;bottom:11mm;text-align:center;font-size:15pt;font-weight:800}}</style>
<div class=top><img src="{logo}"><div class=nm>PELOTA <i>FC</i></div></div>
<h1>QUEM VAI?<br><span>QUEM PAGOU?</span></h1>
<div class=sub>O aplicativo para quem organiza a pelada.<br>Aponte a câmera do celular e baixe.</div>
<div class=cel><img src="{tela}"></div>
<div class=q>{qr}<div class=b>BAIXE GRÁTIS</div><p>Google Play e App Store</p></div>
<ul><li>Lista de presença<li>Sorteio dos times<li>Controle de quem pagou<li>Notas e craque da pelada</ul>
<div class=f>pelotafc.com.br/baixar</div>'''
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); g=b.new_page()
    for e,nome in((0,'Cartaz Pelota FC - colorido.pdf'),(1,'Cartaz Pelota FC - economiza tinta.pdf')):
        g.set_content(html(e)); g.wait_for_timeout(500); g.pdf(path=nome,width='210mm',height='297mm',print_background=True)
    b.close()
