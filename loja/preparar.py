# Pelota FC · arruma o projeto Android criado pelo Capacitor (roda no GitHub, em .github/workflows/android.yml,
# logo depois de "npx cap add android"). Não precisa rodar à mão.
#   python3 preparar.py <versionCode> <versionName> [google-services.json]
import os, re, shutil, sys, glob

AQUI = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(AQUI, 'android', 'app')
RES = os.path.join(APP, 'src', 'main', 'res')
VERDE = '#1A6935'


def ler(p):
    with open(p, encoding='utf-8') as f: return f.read()


def gravar(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8') as f: f.write(s)


def trocar(p, padrao, novo, obrig=True):
    s = ler(p); s2, n = re.subn(padrao, novo, s, count=1, flags=re.S)
    if not n:
        if obrig: sys.exit(f'Não achei "{padrao}" em {p}')
        print(f'aviso: não achei "{padrao}" em {p}')
    gravar(p, s2)


codigo, nome = sys.argv[1], sys.argv[2]
gs = sys.argv[3] if len(sys.argv) > 3 else ''

# 1) ícones (loja/res, desenhados por loja/gerar-icones.py) por cima dos do Capacitor
for org in glob.glob(os.path.join(AQUI, 'res', '**', '*.png'), recursive=True):
    dest = os.path.join(RES, os.path.relpath(org, os.path.join(AQUI, 'res')))
    os.makedirs(os.path.dirname(dest), exist_ok=True); shutil.copyfile(org, dest)
for p in glob.glob(os.path.join(RES, 'mipmap-anydpi*', 'ic_launcher*.xml')):
    gravar(p, '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
              '    <background android:drawable="@color/ic_launcher_background"/>\n'
              '    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
gravar(os.path.join(RES, 'values', 'ic_launcher_background.xml'),
       f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{VERDE}</color>\n</resources>\n')
gravar(os.path.join(RES, 'values', 'cores_pelota.xml'),
       f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="splash_fundo">{VERDE}</color>\n    <color name="notif_cor">{VERDE}</color>\n</resources>\n')

# 2) abertura do app: fundo verde com o logo no meio (no lugar das imagens brancas do Capacitor)
for p in glob.glob(os.path.join(RES, 'drawable*', 'splash.png')): os.remove(p)
gravar(os.path.join(RES, 'drawable', 'splash.xml'),
       '<?xml version="1.0" encoding="utf-8"?>\n<layer-list xmlns:android="http://schemas.android.com/apk/res/android">\n'
       '    <item android:drawable="@color/splash_fundo"/>\n'
       '    <item><bitmap android:gravity="center" android:src="@drawable/splash_icone"/></item>\n</layer-list>\n')
estilos = os.path.join(RES, 'values', 'styles.xml')
trocar(estilos, r'(<style name="AppTheme\.NoActionBarLaunch"[^>]*>)',
       r'\1\n        <item name="windowSplashScreenBackground">@color/splash_fundo</item>', obrig=False)

# 3) avisos no celular: permissão do Android 13+, ícone branco da barra, cor e canal "avisos" (criado pelo app)
man = os.path.join(APP, 'src', 'main', 'AndroidManifest.xml')
s = ler(man)
if 'POST_NOTIFICATIONS' not in s:
    s = s.replace('<application', '<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />\n    <uses-permission android:name="com.android.vending.BILLING" />\n\n    <application', 1)
meta = ('\n        <meta-data android:name="com.google.firebase.messaging.default_notification_icon" android:resource="@drawable/ic_stat_notify" />'
        '\n        <meta-data android:name="com.google.firebase.messaging.default_notification_color" android:resource="@color/notif_cor" />'
        '\n        <meta-data android:name="com.google.firebase.messaging.default_notification_channel_id" android:value="avisos" />')
s, n = re.subn(r'(<application[^>]*>)', lambda m: m.group(1) + meta, s, count=1)
if not n: sys.exit('Não achei <application> no AndroidManifest.xml')
# teclado: a tela encolhe acima do teclado em vez de a página inteira subir (30/11, ele viu ao tocar no campo da nota)
if 'windowSoftInputMode' in s:
    s = re.sub(r'android:windowSoftInputMode="[^"]*"', 'android:windowSoftInputMode="adjustResize"', s)
else:
    s, n = re.subn(r'(<activity\b(?:(?!>).)*?android:name="\.?MainActivity")', r'\1\n            android:windowSoftInputMode="adjustResize"', s, count=1, flags=re.S)
    if not n: print('aviso: não achei a MainActivity no AndroidManifest.xml')
# links do site abrem o app (versão 1.1): App Links verificados pelo /.well-known/assetlinks.json do pelotafc.com.br
if 'android:host="pelotafc.com.br"' not in s:
    filtro = ('\n            <intent-filter android:autoVerify="true">'
              '\n                <action android:name="android.intent.action.VIEW" />'
              '\n                <category android:name="android.intent.category.DEFAULT" />'
              '\n                <category android:name="android.intent.category.BROWSABLE" />'
              '\n                <data android:scheme="https" />'
              '\n                <data android:host="pelotafc.com.br" />'
              '\n                <data android:path="/app" />'
              '\n                <data android:pathPrefix="/app/" />'
              '\n            </intent-filter>')
    s, n = re.subn(r'(<activity\b(?:(?!</activity>).)*?android:name="(?:[\w.]*\.)?MainActivity"(?:(?!</activity>).)*?)(\s*</activity>)', lambda m: m.group(1) + filtro + m.group(2), s, count=1, flags=re.S)
    if not n: sys.exit('Não achei a MainActivity para pôr os links do site')
gravar(man, s)

# 4) número da versão (o Google Play exige um número maior a cada envio)
bg = os.path.join(APP, 'build.gradle')
trocar(bg, r'versionCode\s*=?\s*\d+', f'versionCode {int(codigo)}')
trocar(bg, r'versionName\s*=?\s*"[^"]*"', f'versionName "{nome}"')

# 5) ligação com o Firebase (avisos no celular)
if gs and os.path.exists(gs) and os.path.getsize(gs) > 0:
    shutil.copyfile(gs, os.path.join(APP, 'google-services.json')); print('google-services.json: ok')
else:
    print('aviso: sem google-services.json (os avisos no celular não vão funcionar nesta montagem)')
print(f'Projeto Android pronto: versão {nome} ({codigo})')
