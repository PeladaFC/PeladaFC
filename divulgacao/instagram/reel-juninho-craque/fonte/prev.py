
from playwright.sync_api import sync_playwright as P
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files']);g=b.new_page(viewport=dict(width=1080,height=1920));g.goto('file:///home/claude/w/lanc/t.html');g.wait_for_timeout(1500)
    for i,(q,t) in enumerate((('V',4.0),('V',7.6),('C',1.6),('C',3.2))):g.evaluate(f"ir('{q}',{t})");g.screenshot(path=f'/tmp/pv{i}.png')
    g.add_style_tag(content='body{background:transparent!important}');
    for i,t in((0,.0),(1,.3)):g.evaluate(f"ir('F',{t})");g.screenshot(path=f'fx{i}.png',omit_background=True)
    for i in(0,1):g.evaluate(f"ir('K',{i})");g.screenshot(path=f'ca{i}.png',omit_background=True)
