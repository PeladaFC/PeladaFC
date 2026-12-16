import sys,subprocess,os
from playwright.sync_api import sync_playwright
D=os.path.dirname(os.path.abspath(__file__))
def pag(pw):
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']);g=b.new_page(viewport={'width':1080,'height':1920});g.goto('file://'+D+'/cena.html');g.evaluate('document.fonts.ready');g.wait_for_timeout(300);return b,g
with sync_playwright() as pw:
    b,g=pag(pw)
    if sys.argv[1]=='fotos':
        for i,t in enumerate(map(float,sys.argv[2:])): g.evaluate(f'ir({t})'); g.screenshot(path=f'/tmp/reel/f{i:02d}.jpg',type='jpeg',quality=90)
    else:
        a,z,o=int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
        p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','30','-i','-','-c:v','libx264','-crf','18','-preset','veryfast','-pix_fmt','yuv420p','-r','30',o+'.tmp.mp4'],stdin=subprocess.PIPE)
        for n in range(a,z): g.evaluate(f'ir({n/30})'); p.stdin.write(g.screenshot(type='jpeg',quality=92))
        p.stdin.close(); assert p.wait()==0; os.rename(o+'.tmp.mp4',o)
    b.close()
