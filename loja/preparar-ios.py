# Pelota FC · arruma o projeto iPhone gerado pelo Capacitor (roda na montagem, em .github/workflows/ios.yml,
# depois do "npx cap add ios"). Igual ao do Turma em Dia, sem a extensão dos avisos de comunicação (fica para depois).
# Uso: python3 preparar-ios.py <GoogleService-Info.plist ou vazio>
# Ícone e abertura, textos das permissões (em português), avisos no celular (entitlements + AppDelegate), só iPhone.
import os, sys, shutil, plistlib, glob, json

AQUI = os.path.dirname(os.path.abspath(__file__))
APP = os.path.join(AQUI, 'ios', 'App', 'App')
gs = sys.argv[1] if len(sys.argv) > 1 else ''

# 1) ícone 1024 (único tamanho que o Xcode precisa hoje) e imagem de abertura (loja/res-ios, feitos por gerar-icones.py)
ic = os.path.join(APP, 'Assets.xcassets', 'AppIcon.appiconset')
for f in glob.glob(os.path.join(ic, '*.png')):
    os.remove(f)
shutil.copy(os.path.join(AQUI, 'res-ios', 'AppIcon-1024.png'), os.path.join(ic, 'AppIcon-1024.png'))
json.dump({"images": [{"filename": "AppIcon-1024.png", "idiom": "universal", "platform": "ios", "size": "1024x1024"}],
           "info": {"author": "xcode", "version": 1}}, open(os.path.join(ic, 'Contents.json'), 'w'), indent=2)
sp = os.path.join(APP, 'Assets.xcassets', 'Splash.imageset')
for f in glob.glob(os.path.join(sp, '*.png')):
    shutil.copy(os.path.join(AQUI, 'res-ios', 'splash-2732.png'), f)

# 2) Info.plist: nome, idioma, permissões com o motivo (a Apple recusa sem eles), avisos em segundo plano
ip = os.path.join(APP, 'Info.plist')
d = plistlib.load(open(ip, 'rb'))
d.update({
    'CFBundleDisplayName': 'Pelota FC',
    'CFBundleDevelopmentRegion': 'pt-BR',
    'ITSAppUsesNonExemptEncryption': False,
    'NSCameraUsageDescription': 'Para ler o QR Code do convite da pelada e tirar a sua foto ou a do escudo do grupo.',
    'NSPhotoLibraryUsageDescription': 'Para escolher a sua foto, a dos jogadores e o escudo do grupo.',
    'NSPhotoLibraryAddUsageDescription': 'Para salvar as artes da pelada e os arquivos que você baixar.',
    'UIBackgroundModes': sorted(set(d.get('UIBackgroundModes', []) + ['remote-notification'])),
})
plistlib.dump(d, open(ip, 'wb'))

# 3) avisos no celular: permissão de push (produção) e ligação com o Firebase
# links do site abrem o app (versão 1.1): Universal Links, conferidos pelo /.well-known/apple-app-site-association
plistlib.dump({'aps-environment': 'production', 'com.apple.developer.associated-domains': ['applinks:pelotafc.com.br']},
              open(os.path.join(APP, 'App.entitlements'), 'wb'))
if gs and os.path.getsize(gs) > 0:
    shutil.copy(gs, os.path.join(APP, 'GoogleService-Info.plist'))

# 4) AppDelegate: entrega o código do celular (APNs) ao plugin de avisos
ad = os.path.join(APP, 'AppDelegate.swift')
s = open(ad).read()
if 'didRegisterForRemoteNotificationsWithDeviceToken' not in s:
    extra = '''
    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
        NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
    }

    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
    }
'''
    i = s.rstrip().rfind('}')
    s = s[:i] + extra + s[i:]
    open(ad, 'w').write(s)

print('ok: projeto iPhone arrumado' + (' (com Firebase)' if gs else ' (SEM Firebase: avisos não vão funcionar)'))
