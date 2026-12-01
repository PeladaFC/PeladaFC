#!/usr/bin/env bash
# Pelota FC · prepara o app Android (Google Play). Roda UMA VEZ no Cloud Shell, com a conta dona do projeto Firebase.
#   curl -sL https://raw.githubusercontent.com/PeladaFC/PeladaFC/previa-loja/configurar-android.sh | bash
# O que faz (sem custo: Secret Manager dentro da cota grátis, 6 segredos e 10 mil leituras por mês):
#   1) liga o GitHub ao Google sem senha guardada (só o repositório PeladaFC/PeladaFC pode usar) e cria a conta
#      "github-publicar", que só serve para montar o app e mandar para o Teste interno do Google Play;
#   2) cadastra o app Android (br.com.pelotafc.app) no Firebase, para os avisos no celular;
#   3) cria a chave que assina o app (a "chave de envio" do Google Play) e guarda no Secret Manager do Google;
#   4) deixa só a conta github-publicar ler esses segredos na hora de montar o app.
# Pode rodar de novo sem problema: o que já existe é mantido. A CHAVE NUNCA É TROCADA (se apagar, o Google Play
# precisa trocar a chave de envio pelo Play Console, o que leva uns dias).
# Nenhuma senha ou chave aparece na tela nem vai para o GitHub.
set -uo pipefail
PROJ="pelada-fc-990d6"
PACOTE="br.com.pelotafc.app"
REPO="PeladaFC/PeladaFC"
CONTA="github-publicar"
SA="$CONTA@$PROJ.iam.gserviceaccount.com"
FALHAS=""
ok() { echo "    ok"; }
falhou() { echo "    ⚠️  $1"; FALHAS="$FALHAS $2"; }

gcloud config set project "$PROJ" >/dev/null 2>&1
NUM=$(gcloud projects describe "$PROJ" --format='value(projectNumber)') || { echo "Não achei o projeto $PROJ. Confira se entrou com a conta dona do projeto."; exit 1; }
echo "Projeto: $PROJ ($NUM)"
[ "$NUM" = "249043067298" ] || echo "    ⚠️  número do projeto diferente do esperado (249043067298): mande uma foto desta tela."

echo "==> Ligando os serviços do Google (sem custo)"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com secretmanager.googleapis.com \
  firebase.googleapis.com androidpublisher.googleapis.com --project "$PROJ" >/dev/null 2>&1 && ok || falhou "não deu para ligar os serviços" servicos

echo "==> Conta que monta o app (só serve para isso)"
if gcloud iam service-accounts describe "$SA" --project "$PROJ" >/dev/null 2>&1; then echo "    já existe"
else gcloud iam service-accounts create "$CONTA" --display-name="GitHub monta o app Android do Pelota FC" --project "$PROJ" >/dev/null 2>&1 && ok || falhou "não deu para criar a conta" conta; fi

echo "==> Ligando o GitHub ao Google (só o repositório $REPO pode usar)"
if gcloud iam workload-identity-pools describe github --location=global --project "$PROJ" >/dev/null 2>&1; then echo "    grupo já existe"
else gcloud iam workload-identity-pools create github --location=global --display-name="GitHub" --project "$PROJ" >/dev/null 2>&1 && ok || falhou "não deu para criar o grupo" grupo; fi
if gcloud iam workload-identity-pools providers describe github --workload-identity-pool=github --location=global --project "$PROJ" >/dev/null 2>&1; then echo "    ligação já existe"
else gcloud iam workload-identity-pools providers create-oidc github --workload-identity-pool=github --location=global \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
  --attribute-condition="assertion.repository=='$REPO'" --project "$PROJ" >/dev/null 2>&1 && ok || falhou "não deu para criar a ligação" ligacao; fi
for T in 1 2 3 4; do
  if gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJ" --role=roles/iam.workloadIdentityUser \
    --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null 2>&1; then
    echo "    ligado à conta que monta o app"; break; fi
  if [ "$T" = 4 ]; then falhou "não deu para ligar à conta" vinculo; else sleep 15; fi
done

TOKEN=$(gcloud auth print-access-token)
API="https://firebase.googleapis.com/v1beta1"
chama() { curl -s "$@" -H "Authorization: Bearer $TOKEN" -H "x-goog-user-project: $PROJ" -H 'Content-Type: application/json'; }
js() { python3 -c "import json,sys
try: d=json.load(sys.stdin)
except Exception: d={}
$1"; }

echo "==> App Android no Firebase ($PACOTE)"
APPID=$(chama "$API/projects/$PROJ/androidApps?pageSize=100" | js "print(next((a['appId'] for a in d.get('apps',[]) if a.get('packageName')=='$PACOTE'),''))")
if [ -n "$APPID" ]; then echo "    já existe"
else
  OP=$(chama -X POST "$API/projects/$PROJ/androidApps" -d "{\"packageName\":\"$PACOTE\",\"displayName\":\"Pelota FC (Android)\"}" | js "print(d.get('name',''))")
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

# guarda um segredo; se já existe com o mesmo conteúdo, não cria outra versão (cada versão conta na cota grátis)
guardar() { # nome arquivo
  if ! gcloud secrets describe "$1" --project "$PROJ" >/dev/null 2>&1; then
    gcloud secrets create "$1" --replication-policy=automatic --project "$PROJ" >/dev/null 2>&1 || return 1
  fi
  if gcloud secrets versions access latest --secret="$1" --project "$PROJ" > /tmp/atual.$$ 2>/dev/null && cmp -s /tmp/atual.$$ "$2"; then rm -f /tmp/atual.$$; return 0; fi
  rm -f /tmp/atual.$$
  gcloud secrets versions add "$1" --data-file="$2" --project "$PROJ" >/dev/null 2>&1
}

if [ -n "$APPID" ]; then
  echo "==> Guardando a ligação do app com o Firebase (google-services.json)"
  chama "$API/projects/$PROJ/androidApps/$APPID/config" | js "import base64;sys.stdout.write(base64.b64decode(d.get('configFileContents','')).decode())" > /tmp/gs.json
  if [ -s /tmp/gs.json ] && grep -q "$PACOTE" /tmp/gs.json && guardar android-google-services /tmp/gs.json; then echo "    ok"; else falhou "não deu para guardar o google-services.json" googleservices; fi
  rm -f /tmp/gs.json
fi

echo "==> Chave que assina o app"
if gcloud secrets versions access latest --secret=android-chave --project "$PROJ" >/dev/null 2>&1; then
  echo "    já existe (mantida)"
else
  command -v keytool >/dev/null || { falhou "o Cloud Shell não tem o keytool (Java)" keytool; }
  if command -v keytool >/dev/null; then
    SENHA=$(openssl rand -base64 48 | tr -dc 'A-Za-z0-9' | head -c 32)
    rm -f /tmp/pelotafc.jks
    if keytool -genkeypair -keystore /tmp/pelotafc.jks -storetype PKCS12 -alias pelotafc -keyalg RSA -keysize 4096 -validity 10000 \
         -storepass "$SENHA" -keypass "$SENHA" -dname "CN=Pelota FC, O=KS SOLUCOES LTDA, L=Recife, ST=PE, C=BR" >/dev/null 2>&1; then
      base64 -w0 /tmp/pelotafc.jks > /tmp/chave.b64; printf '%s' "$SENHA" > /tmp/senha.txt
      if guardar android-chave /tmp/chave.b64 && guardar android-chave-senha /tmp/senha.txt; then
        echo "    criada e guardada"
        echo "    impressão digital (SHA-256), só para conferência:"
        keytool -list -keystore /tmp/pelotafc.jks -storepass "$SENHA" -alias pelotafc 2>/dev/null | grep -i 'SHA-256\|SHA256' | sed 's/^/      /'
      else falhou "não deu para guardar a chave" chave; fi
    else falhou "não deu para criar a chave" chave; fi
    rm -f /tmp/pelotafc.jks /tmp/chave.b64 /tmp/senha.txt; unset SENHA
  fi
fi

echo "==> Deixando só a montagem do GitHub ler os segredos"
for N in android-google-services android-chave android-chave-senha; do
  gcloud secrets describe "$N" --project "$PROJ" >/dev/null 2>&1 || continue
  gcloud secrets add-iam-policy-binding "$N" --project "$PROJ" --member="serviceAccount:$SA" --role=roles/secretmanager.secretAccessor >/dev/null 2>&1 \
    && echo "    $N: ok" || falhou "permissão em $N" "perm-$N"
done

echo
echo "E-mail da conta que manda o app para o Teste interno (para convidar no Play Console):"
echo "    $SA"
echo
if [ -z "$FALHAS" ]; then
  echo "✅ Pronto! O GitHub já pode montar o app Android assinado e com os avisos no celular."
else
  echo "⚠️  Quase pronto. Faltou:$FALHAS. Mande uma foto desta tela."
fi
