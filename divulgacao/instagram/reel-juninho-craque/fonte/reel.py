import cv2,numpy as np,subprocess
s=open('/home/claude/w/m/monta.py').read();exec(s[:s.index('def neon')]);i0=s.index('def cola');exec(s[i0:s.index('AM,BR=')])
AM,BR=(242,193,46,255),(255,255,255,255);M='/home/claude/w/m/'
def ler(p):
    c=cv2.VideoCapture(p);o=[]
    while 1:
        k,f=c.read()
        if not k:return o
        o.append(f)
V={'bi':ler('bi.mp4')[::1],'su':ler('su.mp4'),'c3':ler(M+'c3.mp4'),**{q:ler(f't_{q}.mp4') for q in'VBC'}}
# cena, inicio(s), quadros, zoom ini/fim, centro, [(texto,cor,y,entra quadro)]
C=[('bi',.5,34,1.02,1.12,(345,650),[('SÓ NÃO VIROU',BR,1330,1),('PROFISSIONAL',AM,1490,10)]),
('bi',2.35,30,1.35,1.5,(400,520),[('POR CAUSA',BR,1330,1),('DO JOELHO',AM,1490,9)]),
('c3',4.6,28,1.15,1.4,(360,500),[('OS AMIGOS:',BR,1330,1),('“AHAM…”',AM,1500,11)]),
('V',0,132,0,0,0,[]),('B',0,33,0,0,0,[]),
('su',.5,12,1.2,1.25,(355,560),[]),('su',.95,13,1.95,2.15,(355,500),[('48?!',AM,1590,0)]),
('bi',3.9,45,1.1,1.45,(400,540),[('FOI O JOELHO!',AM,1420,4)]),('C',0,66,0,0,0,[])]
GA=(np.clip((np.arange(256)/255)**.78*1.06,0,1)*255).astype('u1');L={};p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 24 -i - -c:v libx264 -crf 17 -preset veryfast -pix_fmt yuv420p mudo.mp4'.split(),stdin=subprocess.PIPE);T=0;ini=[]
for c,a,n,z0,z1,ct,tx in C:
    ini.append(T/24);v=V[c];vel=1.3 if c=='bi' else 1
    for k in range(n):
        f=v[min(int(a*24+k*vel),len(v)-1)]
        if c in('bi','su'):f=cv2.LUT(f,GA)
        if z0:
            u=k/n;z=z0+(z1-z0)*(1-(1-u)**2);w,h=720/z,1280/z;x=min(max(ct[0]-w/2,0),720-w);y=min(max(ct[1]-h/2,0),1280-h);S=1080/w
            f=cv2.warpAffine(f,np.float32([[S,0,-x*S],[0,S,-y*S]]),(1080,1920),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE);f=cv2.addWeighted(f,1.35,cv2.GaussianBlur(f,(0,0),2.2),-.35,0)
            for t,cor,Y,e in tx:
                if k>=e:
                    if t not in L:L[t]=leg(t,cor)
                    cola(f,L[t],540,Y,[.8,1.12,1.04][k-e] if k-e<3 else 1)
        p.stdin.write(f.tobytes())
    T+=n
p.stdin.close();assert p.wait()==0;print([round(i,2) for i in ini],T/24)
