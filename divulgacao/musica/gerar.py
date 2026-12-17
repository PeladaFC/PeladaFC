# Sambinha do Dudu: musica propria do Pelota FC, sem direitos de terceiros. Versao limpa (sem sons de mensagem), continua, 48 s.
# Os instrumentos vem de ../instagram/reel-conversa/som.py
import os,wave,subprocess
PASTA=os.path.dirname(os.path.abspath(__file__))
src=open(PASTA+'/../instagram/reel-conversa/som.py').read()
exec(src[:src.index('# dia 1:')].replace('D=25;','D=48;'))
alegre=[(0,84),(2,88),(3,86),(4,84),(6,83),(8,86),(10,83),(12,84),(14,88),(16,91),(18,89),(19,88),(20,86),(22,83),(24,84),(28,88)]
A=[Am,E7,Am,E7,Dm,E7,Am,E7];B=[Cj,G7,Cj,Fj,G7,G7,Cj,G7]
def parteA(t):groove(t,t+8,A);melodia(t,riff);melodia(t+2,riff);melodia(t+4,riff2);melodia(t+6,riff[:8])
def parteB(t):groove(t,t+8,B);melodia(t,alegre,.38);melodia(t+4,alegre[:12],.38)
for t in(0,8,24,32):parteA(t)
parteB(16);groove(40,46,[Cj,G7,Cj,Fj,G7,G7]);melodia(40,alegre,.38);melodia(44,alegre[4:12],.38)
acorde(M,46,[60,67,72,76,84],.3,.95);por(M,46,surdo,1);por(M,46,caixa,.3)
W=M.copy()
for d,g in((.031,.16),(.047,.12),(.083,.07)):W[int(d*sr):]+=g*M[:-int(d*sr)]
x=W[:N];x=np.tanh(x/np.percentile(np.abs(x),99)*1.15);x*=.8/np.abs(x).max()
w=wave.open('/tmp/sambinha.wav','w');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((x*32767).astype('<i2').tobytes());w.close()
subprocess.run(['ffmpeg','-v','error','-y','-i','/tmp/sambinha.wav','-b:a','192k',PASTA+'/Sambinha do Dudu.mp3'],check=True)
