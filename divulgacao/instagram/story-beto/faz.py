from playwright.sync_api import sync_playwright as P
B='''<!doctype html><meta charset=utf-8><link rel=stylesheet href=/f.css><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1920px;overflow:hidden;position:relative;color:#fff;background:repeating-linear-gradient(135deg,#ffffff0b 0 16px,transparent 16px 62px),radial-gradient(circle at 85% 12%,#F2C12E55,transparent 45%),linear-gradient(160deg,#1B6A36,#0F4D27)}
.t{position:absolute;left:0;right:0;text-align:center;font:italic 900 106px/.98 'Roboto Condensed';text-transform:uppercase;letter-spacing:-1px;text-shadow:0 8px 24px #0006}.t b{color:#F2C12E;font-weight:900}
.p{position:absolute;left:0;right:0;text-align:center;font:600 46px/1.25 Figtree}
.e{position:absolute;left:275px;top:560px;width:530px;filter:drop-shadow(0 24px 40px #0009)}.f{aspect-ratio:150/218;padding:14px;clip-path:polygon(14% 0,86% 0,100% 8%,100% 78%,50% 100%,0 78%,0 8%);background:linear-gradient(150deg,#DDE8DF,#7F9A87 30%,#D3E2D7 52%,#6E8A77 75%,#C9D9CE)}
.f i{display:block;height:100%;clip-path:inherit;background:url(/b.jpg) center 25%/cover}.n{position:absolute;left:26px;top:26px;width:190px;height:190px;border-radius:50%;background:#08140de8;border:7px solid #F2C12E;color:#F2C12E;display:grid;place-items:center;font:800 150px/1 'Saira Condensed'}
.r{position:absolute;left:-22px;right:-22px;bottom:92px;transform:rotate(-8deg);background:#08140de8;text-align:center;font:800 66px/1.1 'Saira Condensed';text-transform:uppercase;padding:14px}</style>'''
A=B+'''<div class=t style="top:285px">E o Beto, é<br><b>craque ou carniça?</b></div><div class=e><div class=f><i></i></div><span class=n>?</span><span class=r>Beto</span></div>'''
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');css=open('/home/claude/w/fonts/f.css').read()
    q=b.new_page(viewport=dict(width=1080,height=1920));q.route('**/*',lambda r:r.fulfill(content_type='text/html',body=A) if r.request.url.endswith('/p') else r.fulfill(content_type='text/css',body=css) if 'f.css' in r.request.url else r.fulfill(path='beto.jpg'))
    q.goto('http://localhost:8911/p');q.wait_for_timeout(1200);q.screenshot(path='Story Beto - hoje.jpg',type='jpeg',quality=95)
