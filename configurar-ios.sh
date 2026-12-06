#!/usr/bin/env bash
# Pelota FC · prepara o app do iPhone (App Store). Roda no Cloud Shell, com a conta dona do projeto Firebase.
#   Antes: enviar o arquivo AuthKey_XLJ6R8V7LG.p8 para o Cloud Shell (menu ⋮ → Fazer upload). Ele fica na pasta inicial (~).
#   curl -sL https://raw.githubusercontent.com/PeladaFC/PeladaFC/previa-grupos/configurar-ios.sh | bash
# O que faz (sem custo: cota grátis do Secret Manager):
#   1) cadastra o app iPhone (br.com.pelotafc.app) no Firebase, para os avisos no celular;
#   2) guarda no Secret Manager a chave da API da App Store Connect (o .p8) e a ligação com o Firebase (GoogleService-Info.plist);
#   3) deixa só a conta que publica (github-publicar) ler esses segredos;
#   4) apaga o .p8 do Cloud Shell (fica só no cofre).
# Pode rodar de novo sem problema.
set -uo pipefail
PROJ="pelada-fc-990d6"
PACOTE="br.com.pelotafc.app"
EQUIPE="B3Y5PUTGW8"
APPSTORE_ID="6843783345"
CHAVE_ID="XLJ6R8V7LG"
SA="github-publicar@$PROJ.iam.gserviceaccount.com"
FALHAS=""
falhou() { echo "    ⚠️  $1"; FALHAS="$FALHAS $2"; }

gcloud config set project "$PROJ" >/dev/null 2>&1
echo "Projeto: $PROJ"

echo "==> Ligando os serviços do Google (sem custo)"
gcloud services enable secretmanager.googleapis.com firebase.googleapis.com --project "$PROJ" >/dev/null 2>&1 && echo "    ok" || falhou "não deu para ligar os serviços" servicos

TOKEN=$(gcloud auth print-access-token)
API="https://firebase.googleapis.com/v1beta1"
chama() { curl -s "$@" -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJ" -H 'Content-Type: application/json'; }
js() { python3 -c "import json,sys
try: d=json.load(sys.stdin)
except Exception: d={}
$1"; }

guardar() { # nome arquivo
  if ! gcloud secrets describe "$1" --project "$PROJ" >/dev/null 2>&1; then
    gcloud secrets create "$1" --replication-policy=automatic --project "$PROJ" >/dev/null 2>&1 || return 1
  fi
  if gcloud secrets versions access latest --secret="$1" --project "$PROJ" > /tmp/atual.$$ 2>/dev/null && cmp -s /tmp/atual.$$ "$2"; then rm -f /tmp/atual.$$; return 0; fi
  rm -f /tmp/atual.$$
  gcloud secrets versions add "$1" --data-file="$2" --project "$PROJ" >/dev/null 2>&1
}

echo "==> Chave da API da App Store Connect ($CHAVE_ID)"
P8=$(ls ~/AuthKey_${CHAVE_ID}*.p8 ~/Downloads/AuthKey_${CHAVE_ID}*.p8 2>/dev/null | head -1)
if [ -n "$P8" ] && grep -q "BEGIN PRIVATE KEY" "$P8"; then
  if guardar apple-api-chave "$P8"; then echo "    guardada"; rm -f "$P8"; echo "    arquivo apagado do Cloud Shell"
  else falhou "não deu para guardar a chave" chave; fi
elif gcloud secrets versions access latest --secret=apple-api-chave --project "$PROJ" >/dev/null 2>&1; then
  echo "    já estava guardada"
else
  falhou "não achei o arquivo AuthKey_${CHAVE_ID}.p8 no Cloud Shell (faça o upload pelo menu ⋮ e rode de novo)" arquivo
fi

echo "==> App iPhone no Firebase ($PACOTE)"
APPID=$(chama "$API/projects/$PROJ/iosApps?pageSize=100" | js "print(next((a['appId'] for a in d.get('apps',[]) if a.get('bundleId')=='$PACOTE'),''))")
if [ -n "$APPID" ]; then echo "    já existe"
else
  OP=$(chama -X POST "$API/projects/$PROJ/iosApps" -d "{\"bundleId\":\"$PACOTE\",\"displayName\":\"Pelota FC (iPhone)\",\"appStoreId\":\"$APPSTORE_ID\",\"teamId\":\"$EQUIPE\"}" | js "print(d.get('name',''))")
  if [ -z "$OP" ]; then falhou "não deu para cadastrar o app no Firebase" firebase
  else
    for T in $(seq 1 30); do
      sleep 3
      APPID=$(chama "$API/$OP" | js "print((d.get('response') or {}).get('appId','') if d.get('done') else '')")
      [ -n "$APPID" ] && break
    done
    [ -n "$APPID" ] && echo "    cadastrado" || falhou "o Firebase não terminou de cadastrar o app (rode de novo daqui a 1 minuto)" firebase
  fi
fi

if [ -n "$APPID" ]; then
  echo "==> Guardando a ligação do app com o Firebase (GoogleService-Info.plist)"
  chama "$API/projects/$PROJ/iosApps/$APPID/config" | js "import base64;sys.stdout.write(base64.b64decode(d.get('configFileContents','')).decode())" > /tmp/gs.plist
  if [ -s /tmp/gs.plist ] && grep -q "$PACOTE" /tmp/gs.plist && guardar ios-google-services /tmp/gs.plist; then echo "    ok"; else falhou "não deu para guardar o GoogleService-Info.plist" googleservices; fi
  rm -f /tmp/gs.plist
fi

echo "==> Deixando só a montagem do GitHub ler os segredos"
for N in apple-api-chave ios-google-services; do
  gcloud secrets describe "$N" --project "$PROJ" >/dev/null 2>&1 || continue
  gcloud secrets add-iam-policy-binding "$N" --project "$PROJ" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor >/dev/null 2>&1 \
    && echo "    $N: ok" || falhou "permissão em $N" "perm-$N"
done

echo
if [ -z "$FALHAS" ]; then
  echo "✅ Pronto! A chave da Apple está guardada e o app iPhone está ligado ao Firebase."
else
  echo "⚠️  Quase pronto. Faltou:$FALHAS. Mande uma foto desta tela."
fi
