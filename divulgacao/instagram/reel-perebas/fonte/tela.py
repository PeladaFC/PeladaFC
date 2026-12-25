import subprocess,sys,re
from playwright.sync_api import sync_playwright
s=open('/home/claude/w/v/fim.html').read();mao=re.search(r"const mao=.*",s)[0]
E=872/402;N1=[float(x) for x in sys.argv[1].split(',')];N2=[float(x) for x in sys.argv[2].split(',')];BY=float(sys.argv[3]);T0,T1=870,1352
h='''<!doctype html><meta charset=utf-8><style>*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;font-family:Roboto;background:linear-gradient(160deg,#1B6A36,#0F4D27 60%);color:#FBF6E9}
h1{position:absolute;left:0;right:0;top:235px;text-align:center;font-weight:900;font-style:italic;font-stretch:75%;line-height:.98;letter-spacing:-2px;text-transform:uppercase;font-size:96px}h1 span{display:block;white-space:nowrap}.am{color:#F2C12E;font-size:158px}
.fone{position:absolute;left:80px;top:560px;width:920px;height:1500px;border-radius:92px;background:#0b2a16;padding:24px;box-shadow:0 40px 90px #0007}.tl{position:relative;width:872px;height:1460px;border-radius:70px;overflow:hidden;background:#EDF1EA}#r{position:absolute;left:0;top:0;width:872px}#r img{position:absolute;left:0;top:0;width:872px}
.mk{position:absolute;border:9px solid #F0662A;border-radius:28px}svg{position:absolute;left:0;top:0;overflow:visible}</style>
<h1 id=h><span>No Pelota, o sorteio</span><span class=am>equilibra</span></h1><div class=fone id=f><div class=tl><div id=r><img id=a src=s0.png><img id=b src=s1.png>'''+''.join(f'<div class=mk style="left:{(x-14)*E}px;top:{(y-7)*E}px;width:{(w+24)*E}px;height:{(z+14)*E}px"></div>' for x,y,w,z in(N1,N2))+'''</div></div></div><svg id=m width=1080 height=1920></svg>
<script>const $=i=>document.getElementById(i),P=(t,a,b)=>Math.max(0,Math.min(1,(t-a)/(b-a))),eo=x=>1-(1-x)**3,io=x=>x<.5?4*x**3:1-(2-2*x)**3/2,bk=x=>x<=0?0:x>=1?1:1+2.7*(x-1)**3+1.7*(x-1)**2,L=(a,b,x)=>a+(b-a)*x;
'''+mao+f'''
const E={E},T0={T0},T1={T1},BX=254.5*E+104,BY={BY}*E-T0*E+584;
function ir(t){{const p=eo(P(t,0,.32));$('f').style.transform=`translateY(${{L(1300,0,p)}}px)`;$('h').style.transform=`scale(${{bk(P(t,.08,.36))}})`;
const dep=t>=1.05;$('b').style.visibility=dep?'visible':'hidden';$('a').style.visibility=dep?'hidden':'visible';$('r').style.top=-L(T0,T1,io(P(t,1.15,1.85)))*E+'px';
document.querySelectorAll('.mk').forEach((e,i)=>e.style.transform=`scale(${{bk(P(t,2.0+i*.18,2.25+i*.18))*(1+.04*Math.sin(t*9))}})`);
const a=eo(P(t,.4,.8)),o=eo(P(t,1.15,1.5)),ap=1-.07*(P(t,.88,.96)-P(t,.98,1.08));$('m').innerHTML=mao(L(900,BX,a)+o*200,L(2300,BY+10,a)+o*1300,ap)}}</script>'''
open('tela.html','w').write(h)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--allow-file-access-from-files']);g=b.new_page(viewport={'width':1080,'height':1920});g.goto('file:///home/claude/w/perebas/v/tela.html');g.wait_for_timeout(1500)
    if len(sys.argv)>4:
        for i,t in enumerate((.95,1.4,2.8)):g.evaluate(f"ir({t})");g.screenshot(path=f'/tmp/q{i}.jpg',type='jpeg',quality=85)
    else:
        p=subprocess.Popen('ffmpeg -v error -y -f image2pipe -c:v mjpeg -framerate 24 -i - -vf scale=out_range=tv,format=yuv420p -c:v libx264 -crf 17 -preset veryfast -r 24 tela_s.mp4'.split(),stdin=subprocess.PIPE)
        for i in range(90):g.evaluate(f"ir({i/24})");p.stdin.write(g.screenshot(type='jpeg',quality=93))
        p.stdin.close();assert p.wait()==0
    b.close()
