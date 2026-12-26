import cv2,numpy as np,subprocess
s=open('/home/claude/w/m/monta.py').read();exec(s[:s.index('def neon')]);i0=s.index('def cola');exec(s[i0:s.index('AM,BR=')])
AM,BR=(242,193,46,255),(255,255,255,255);M='/home/claude/w/m/'
def ler(p):
    c=cv2.VideoCapture(p);o=[]
    while 1:
        k,f=c.read()
        if not k:return o
        o.append(f)
V={'bi':ler('bi.mp4')[::1],'su':ler('su.mp4'),'c3':ler(M+'c3.mp4'),**{q:ler(f't_{q}.mp4') for q in'ABC'}}
# cena, inicio(s), quadros, zoom ini/fim, centro, [(texto,cor,y,entra quadro)]
C=[('bi',.55,50,1.02,1.16,(345,650),[('JUNINHO JURA',BR,1330,2),('QUE É CRAQUE',AM,1490,14)]),
('c3',4.55,34,1.02,1.12,(360,560),[('AÍ OS AMIGOS',BR,1330,1),('DERAM A NOTA',AM,1490,11)]),
('A',0,62,0,0,0,[]),('B',0,46,0,0,0,[]),
('su',.45,44,1.25,1.6,(355,600),[('DÁ PRO GASTO?!',AM,1430,5)]),('C',0,74,0,0,0,[])]
L={};p=subprocess.Popen('ffmpeg -v error -y -f rawvideo -pix_fmt bgr24 -s 1080x1920 -r 24 -i - -c:v libx264 -crf 17 -preset veryfast -pix_fmt yuv420p mudo.mp4'.split(),stdin=subprocess.PIPE);T=0;ini=[]
for c,a,n,z0,z1,ct,tx in C:
    ini.append(T/24);v=V[c];vel=1.3 if c=='bi' else 1
    for k in range(n):
        f=v[min(int(a*24+k*vel),len(v)-1)]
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
