# 3) final com a tela do app e o logo (gera app.mp4)
import subprocess,os
from playwright.sync_api import sync_playwright
ts=[11.04+i/24 for i in range(63)]+[17.5+i/24 for i in range(79)]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']);g=b.new_page(viewport={'width':1080,'height':1920});g.goto('file://'+os.path.abspath('final-app.html'));g.wait_for_timeout(500)
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate','24','-i','-','-vf','scale=out_range=tv,format=yuv420p','-c:v','libx264','-crf','17','-preset','medium','-r','24','-video_track_timescale','12288','app.mp4'],stdin=subprocess.PIPE)
    for t in ts:g.evaluate(f'ir({t})');p.stdin.write(g.screenshot(type='jpeg',quality=93))
    p.stdin.close();assert p.wait()==0;b.close()
