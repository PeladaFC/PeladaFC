# desenha a arte plana (cor) e o relevo do tecido (altura) de cada camisa
import sys,os,numpy as np,cv2
R='/home/claude/peladafc/divulgacao/camisa'; sys.path.insert(0,R)
import gerar as g
from playwright.sync_api import sync_playwright
K=4
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    def foto(s,n):
        pg=b.new_page(viewport={'width':1000,'height':1100},device_scale_factor=K); pg.set_content('<body style="margin:0;background:#000">'+g.svg(s)); pg.screenshot(path=n); pg.close(); return cv2.imread(n)
    esc=foto('<rect width="1000" height="1100" fill="#000"/>'+g.escudo(616,330,158).replace('<g transform','<g style="filter:brightness(0) invert(1)" transform',1),'/tmp/e.png')[...,0].astype('float32')/255
    for op in sys.argv[1:]:
        g.OP=op
        for c in(0,1):
            s=g.arte(c)+g.gola_sim(c)
            im=foto(s,f'{op}-{c}.png')
            y,x=np.mgrid[0:1100*K,0:1000*K].astype('float32')
            # malha: colunas de ponto + furinhos
            px=x/K; py=y/K
            h=.5+.10*np.cos(2*np.pi*px/1.6)*np.cos(2*np.pi*(py/1.6+.25*np.sign(np.cos(np.pi*px/1.6))))
            hx=np.cos(2*np.pi*px/4.4)*np.cos(2*np.pi*py/7.6)+np.cos(2*np.pi*(px+2.2)/4.4)*np.cos(2*np.pi*(py+3.8)/7.6); h-=.16*np.clip(hx-1.1,0,1)
            # gola canelada
            gol=foto('<rect width="1000" height="1100" fill="#000"/>'+f'<g style="filter:brightness(0) invert(1)">{g.gola_sim(c)}</g>','/tmp/g.png')[...,0].astype('float32')/255
            gol=(gol>.3).astype('float32'); d=cv2.GaussianBlur(gol,(0,0),4)
            ang=np.arctan2(py-40,px-500); rib=.5+.28*np.cos(ang*330)+.35
            h=h*(1-d)+rib*d
            if not c:  # escudo bordado: alto relevo com linhas de ponto cheio
                gray=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY).astype('float32'); ed=np.clip(cv2.GaussianBlur(np.abs(cv2.Laplacian(cv2.GaussianBlur(gray,(0,0),3),cv2.CV_32F)),(0,0),2)/9,0,1)
                lum=gray>120; linha=np.where(lum,np.cos(2*np.pi*(px*.95+py*.3)/1.05),np.cos(2*np.pi*(px*.35-py*.95)/1.05))
                e=cv2.GaussianBlur(esc,(0,0),3); h=h*(1-e)+(1.75+.20*linha-.55*ed)*e
            cv2.imwrite(f'{op}-{c}-h.png',np.clip(h/2.2*65535,0,65535).astype('uint16'))
    b.close()
