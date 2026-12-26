import base64,cv2
from playwright.sync_api import sync_playwright as P
f=cv2.imread('jf.png');ft=base64.b64encode(cv2.imencode('.jpg',f)[1]).decode()
C=dict(id='abcdefghijkl',nome='Juninho',pos='ATA',n=2,precisa=3,pronta=False,minha=False,votei=False,quemAvaliou=['A','B'],foto=ft)
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome');g=b.new_context(viewport=dict(width=402,height=700),device_scale_factor=2.2,has_touch=True).new_page()
    g.route('**fonts.googleapis.com/**',lambda r:r.fulfill(content_type='text/css',body=open('/home/claude/w/fonts/f.css').read()));g.route('**/api',lambda r:r.fulfill(json=C))
    g.goto('http://localhost:8911/carta/?c=abcdefghijkl');g.wait_for_timeout(2500);g.fill('#apelido','Beto')
    g.evaluate("document.activeElement.blur()")
    N=[5,4,5,6,3];g.screenshot(path='v0.png',full_page=True)
    for k,n in enumerate(N):
        g.locator('#crit .r').nth(k).locator('button').nth(n-1).click();g.wait_for_timeout(350);g.screenshot(path=f'v{k+1}.png',full_page=True)
    print([ (round(x['x']),round(x['y']),round(x['width']),round(x['height'])) for x in [g.locator('#crit .r').nth(k).bounding_box() for k in range(5)]],g.evaluate('scrollY'))
    print([[round(q) for q in g.evaluate("([k,n])=>{const r=document.querySelectorAll('#crit .r')[k].querySelectorAll('button')[n-1].getBoundingClientRect();return [r.x+r.width/2,r.y+scrollY+r.height/2]}",[k,n])] for k,n in enumerate(N)])
