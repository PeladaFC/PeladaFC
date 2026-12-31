# Cena: corrida.mp4 aos 2,8 s (ffmpeg -ss 2.8 -i corrida.mp4 -frames:v 1 k_2.8.png). Letra: @fontsource/roboto-condensed 800 italico.
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageChops
from fontTools.ttLib import TTFont
f=TTFont('npm/package/files/roboto-condensed-latin-800-italic.woff2');f.flavor=None;f.save('rc.ttf')
S=1.65;im=Image.open('k_2.8.png').convert('RGB')
im=im.resize((round(720*S),round(1280*S)),Image.LANCZOS);x=im.width-1080
im=im.crop((x,0,x+1080,1920)).filter(ImageFilter.UnsharpMask(3,45,2))
m=Image.new('L',(1,1920));m.putdata([int(255*.5*min(max((y-1050)/420,0),1)) for y in range(1920)])
im.paste((11,42,22),(0,0),m.resize((1080,1920)))
for t,c,cy,w in(('LÁ VEM O',(255,255,255),1235,690),('ADEILDO!',(242,193,46),1425,900)):
    F=ImageFont.truetype('rc.ttf',300);b=F.getbbox(t);F=ImageFont.truetype('rc.ttf',round(300*w/(b[2]-b[0])))
    sh=Image.new('L',im.size);ImageDraw.Draw(sh).text((540,cy+10),t,font=F,fill=200,anchor='mm',stroke_width=22);im.paste((0,0,0),(0,0),sh.filter(ImageFilter.GaussianBlur(14)))
    ImageDraw.Draw(im).text((540,cy),t,font=F,fill=c,anchor='mm',stroke_width=15,stroke_fill=(11,42,22))
im.save('Capa Reel Adeildo.jpg',quality=94)
p=Image.new('RGB',(1120,960),'white');p.paste(im.resize((540,960)),(0,0));p.paste(im.crop((0,240,1080,1680)).resize((540,720)),(570,120));p.save('prev.jpg')
