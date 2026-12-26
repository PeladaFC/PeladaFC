import subprocess,sys
from playwright.sync_api import sync_playwright as P
S=dict(A=62,B=48,C=74)
with P() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--allow-file-access-from-files']);g=b.new_page(viewport=dict(width=1080,height=1920));g.on('pageerror',lambda e:print('ERRO',e));g.goto('file:///home/claude/w/lanc/t.html');g.wait_for_timeout(2000)
    if len(sys.argv)>1:
        for q,t in(('A',.6),('A',2.3),('B',1.2),('C',.7),('C',2.4)):g.evaluate(f"ir('{q}',{t})");g.screenshot(path=f'/tmp/t_{q}{t}.png')
    else:
        for q,n in S.items():
            f=subprocess.Popen(f'ffmpeg -v error -y -f image2pipe -c:v mjpeg -framerate 24 -i - -c:v libx264 -crf 14 -preset veryfast -pix_fmt yuv420p t_{q}.mp4'.split(),stdin=subprocess.PIPE)
            for i in range(n):g.evaluate(f"ir('{q}',{i/24})");f.stdin.write(g.screenshot(type='jpeg',quality=93))
            f.stdin.close();f.wait()
    b.close()
