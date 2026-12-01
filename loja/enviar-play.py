# Pelota FC · manda o .aab montado para o Teste interno do Google Play (roda no GitHub, em .github/workflows/android.yml).
#   python3 enviar-play.py <arquivo.aab> "<notas da versão>"   (com TOKEN_PLAY = chave de acesso de curta duração)
# Precisa (uma vez só): a "Google Play Android Developer API" ligada no projeto pelada-fc-990d6 e a conta
# github-publicar@pelada-fc-990d6.iam.gserviceaccount.com convidada no Play Console com permissão de lançar em teste.
import json, os, sys, urllib.request, urllib.error

PACOTE = 'br.com.pelotafc.app'
FAIXA = os.environ.get('FAIXA_PLAY', 'internal')
API = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PACOTE}/edits'
UP = f'https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/{PACOTE}/edits'
TOKEN = os.environ['TOKEN_PLAY']


def chamar(metodo, url, corpo=None, tipo='application/json'):
    dados = corpo if isinstance(corpo, (bytes, type(None))) else json.dumps(corpo).encode()
    req = urllib.request.Request(url, data=dados, method=metodo, headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': tipo})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            t = r.read().decode() or '{}'
            return json.loads(t)
    except urllib.error.HTTPError as e:
        msg = e.read().decode()[:1500]
        dica = ''
        if e.code in (401, 403):
            dica = ('\nDica: falta ligar a "Google Play Android Developer API" no projeto pelada-fc-990d6 '
                    'ou convidar github-publicar@pelada-fc-990d6.iam.gserviceaccount.com no Play Console (Usuários e permissões).')
        sys.exit(f'Google Play recusou ({e.code}) em {metodo} {url.split(PACOTE)[-1]}:\n{msg}{dica}')


aab, notas = sys.argv[1], sys.argv[2]
ed = chamar('POST', API, {})['id']
print('edição aberta')
with open(aab, 'rb') as f:
    vc = chamar('POST', f'{UP}/{ed}/bundles?uploadType=media', f.read(), 'application/octet-stream')['versionCode']
print('arquivo enviado: versão', vc)
chamar('PUT', f'{API}/{ed}/tracks/{FAIXA}', {'track': FAIXA, 'releases': [{
    'versionCodes': [str(vc)], 'status': 'completed', 'releaseNotes': [{'language': 'pt-BR', 'text': notas[:500]}]}]})
chamar('POST', f'{API}/{ed}:commit')
print(f'publicado no teste ({FAIXA}): versão {vc}')
