import cv2,base64
from playwright.sync_api import sync_playwright as P
def fr(v,t):c=cv2.VideoCapture(v);c.set(0,t*1000);return c.read()[1]
def crop(i,cx,y,w):h=int(w*218/150);x=max(0,int(cx-w/2));return cv2.resize(i[y:y+h,x:x+w],(600,872),interpolation=cv2.INTER_CUBIC)
f=crop(fr('/home/claude/w/perebas/v/per.mp4',276),365,240,240) if False else None
src=open('/home/claude/w/carta/quatro.py').read();ns={'cv2':cv2}
f=crop(fr('/home/claude/w/perebas/v/per.mp4',0),276,365,240)
ft=base64.b64encode(cv2.imencode('.jpg',f,[1,95])[1]).decode()
C=dict(id='abcdefghijkl',nome='Magrela',pos='LAT',n=3,precisa=3,pronta=True,minha=True,votei=False,notas=[22,18,30,12,28],quemAvaliou=['A','B','C'],foto=ft)
H='''<!doctype html><meta charset=utf-8><link rel=stylesheet href=/f.css><style>*{margin:0;box-sizing:border-box}body{width:1080px;height:1440px;overflow:hidden;position:relative;background:repeating-linear-gradient(135deg,#0F4D2709 0 16px,transparent 16px 62px),#FBF6E9}
.h{position:absolute;left:0;right:0;top:64px;text-align:center;font:italic 900 116px/.98 'Roboto Condensed';text-transform:uppercase;color:#0F4D27;letter-spacing:-1px}
.k{position:absolute;left:240px;top:222px;width:600px;height:986px;border-radius:40px;overflow:hidden;transform:rotate(-3deg);box-shadow:0 34px 70px #0f4d2766;border:8px solid #fff}.k img{position:absolute;width:600px;left:-8px;top:-62px}
.b{position:absolute;left:150px;width:780px;top:1268px;height:112px;border-radius:56px;background:#F2C12E;color:#0F3E20;font:italic 900 56px/108px 'Roboto Condensed';text-transform:uppercase;text-align:center;box-shadow:0 12px 30px #0003}</style>
<div class=h>Ele achou injusto</div><div class=k><img src=/c.jpg></div><div class=b>Comenta CARTA e faz a tua</div>'''
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');css=open('/home/claude/w/fonts/f.css').read()
    g=b.new_context(viewport=dict(width=390,height=844),accept_downloads=True).new_page();g.route('**fonts.googleapis.com/**',lambda r:r.fulfill(content_type='text/css',body=css));g.route('**/api',lambda r:r.fulfill(json=C))
    g.goto('http://localhost:8911/carta/?c=abcdefghijkl');g.wait_for_timeout(2000);g.click('#abrir');g.wait_for_timeout(1500)
    with g.expect_download() as d:g.click('#story')
    d.value.save_as('carta.jpg')
    q=b.new_page(viewport=dict(width=1080,height=1440));q.route('**/*',lambda r:r.fulfill(content_type='text/html',body=H) if r.request.url.endswith('/p') else r.fulfill(content_type='text/css',body=css) if 'f.css' in r.request.url else r.fulfill(path='carta.jpg') if 'c.jpg' in r.request.url else r.fallback())
    q.goto('http://localhost:8911/p');q.wait_for_timeout(1500);q.screenshot(path='Post carta do Magrela.jpg',type='jpeg',quality=95)
