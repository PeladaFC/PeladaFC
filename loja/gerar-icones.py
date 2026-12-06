# Pelota FC · faz os ícones do app Android a partir dos ícones do site (rodar só se o logo mudar: python3 loja/gerar-icones.py)
# Gera loja/res/ (copiado por cima do projeto Android na montagem) e loja/loja-google/icone-512.png (página da loja).
import os
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.dirname(AQUI)
MASK = Image.open(os.path.join(RAIZ, 'icon-512-maskable.png')).convert('RGBA')   # quadrado cheio (área segura no meio)
REDONDO = Image.open(os.path.join(RAIZ, 'icon-512.png')).convert('RGBA')         # cantos arredondados, fundo transparente
SS = 4

def salvar(im, *caminho):
    p = os.path.join(AQUI, *caminho); os.makedirs(os.path.dirname(p), exist_ok=True); im.save(p, optimize=True)

def recorte(lado, forma):
    m = Image.new('L', (lado * SS, lado * SS), 0); d = ImageDraw.Draw(m)
    if forma == 'redondo': d.ellipse([0, 0, lado * SS - 1, lado * SS - 1], fill=255)
    else: d.rounded_rectangle([0, 0, lado * SS - 1, lado * SS - 1], radius=lado * SS * 0.18, fill=255)
    im = MASK.resize(m.size, Image.LANCZOS); out = Image.new('RGBA', m.size, (0, 0, 0, 0)); out.paste(im, (0, 0), m)
    return out.resize((lado, lado), Image.LANCZOS)

def frente(lado):
    # ícone adaptável (Android 8+): o celular mostra só os 72 do meio de 108 e recorta em círculo ou "gota";
    # o desenho ocupa 74% para o PFC caber inteiro no círculo, e a borda do desenho fica fora da parte visível
    t = int(lado * 0.74); im = Image.new('RGBA', (lado, lado), (0, 0, 0, 0))
    im.paste(MASK.resize((t, t), Image.LANCZOS), ((lado - t) // 2, (lado - t) // 2)); return im

def bola_branca(lado):
    # ícone pequeno da barra de avisos: só branco, sem fundo (o Android pinta); bola com o gomo vazado
    L = lado * SS; im = Image.new('RGBA', (L, L), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = L * 0.46; c = L / 2; d.ellipse([c - r, c - r, c + r, c + r], fill=(255, 255, 255, 255))
    import math
    k = r * 0.42; pts = [(c + k * math.sin(math.radians(a)), c - k * math.cos(math.radians(a))) for a in range(0, 360, 72)]
    d.polygon(pts, fill=(0, 0, 0, 0))
    return im.resize((lado, lado), Image.LANCZOS)

DENS = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for n, f in DENS.items():
    q = int(48 * f)
    salvar(recorte(q, 'quadrado'), 'res', f'mipmap-{n}', 'ic_launcher.png')
    salvar(recorte(q, 'redondo'), 'res', f'mipmap-{n}', 'ic_launcher_round.png')
    salvar(frente(int(108 * f)), 'res', f'mipmap-{n}', 'ic_launcher_foreground.png')
    salvar(bola_branca(int(24 * f)), 'res', f'drawable-{n}', 'ic_stat_notify.png')
# abertura do app: o ícone arredondado no meio do fundo verde
salvar(REDONDO.resize((288, 288), Image.LANCZOS), 'res', 'drawable-xxhdpi', 'splash_icone.png')
# loja: ícone 512 (o Google pede PNG 512x512, sem transparência; ele mesmo arredonda os cantos)
salvar(MASK.convert('RGB'), 'loja-google', 'icone-512.png')
print('ok')
# iPhone (App Store): ícone 1024 quadrado e sem transparência (o iPhone arredonda os cantos) e abertura 2732 (verde com o ícone no meio)
salvar(MASK.resize((1024, 1024), Image.LANCZOS).convert('RGB'), 'res-ios', 'AppIcon-1024.png')
ab = Image.new('RGB', (2732, 2732), (0x1A, 0x69, 0x35)); ic = REDONDO.resize((560, 560), Image.LANCZOS)
ab.paste(ic, ((2732 - 560) // 2, (2732 - 560) // 2), ic); salvar(ab, 'res-ios', 'splash-2732.png')
print('ok: iPhone')
