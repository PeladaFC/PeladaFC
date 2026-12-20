#!/usr/bin/env bash
# Pelota FC · grava as credenciais da aplicação do Mercado Pago da plataforma (para o split/comissão).
# Rodar no Cloud Shell, logado com a conta dona do projeto:
#   curl -sL https://raw.githubusercontent.com/PeladaFC/PeladaFC/previa-grupos/configurar-mp.sh | bash
# Os dados vão direto para o banco (servidor/mp), que o app não consegue ler.
set -euo pipefail
PROJ=pelada-fc-990d6
echo "==> Credenciais da aplicação do Mercado Pago (Suas integrações → Pelota FC → Credenciais de produção)"
read -r -p "Client ID (só números): " CID </dev/tty
read -r -s -p "Client Secret (não aparece enquanto digita/cola): " CSEC </dev/tty; echo
read -r -p "Comissão do app em % [1]: " COM </dev/tty; COM=${COM:-1}
CID=$(echo "$CID" | tr -d '[:space:]'); CSEC=$(echo "$CSEC" | tr -d '[:space:]')
[[ "$CID" =~ ^[0-9]+$ ]] || { echo "Client ID inválido (deve ter só números)."; exit 1; }
[ -n "$CSEC" ] || { echo "Client Secret vazio."; exit 1; }
echo "==> Conferindo com o Mercado Pago se os dois combinam…"
TESTE=$(CID="$CID" CSEC="$CSEC" python3 -c 'import json,os;print(json.dumps({"client_id":os.environ["CID"],"client_secret":os.environ["CSEC"],"grant_type":"client_credentials"}))')
# os dados vão pela entrada (não aparecem na lista de programas) e a resposta nunca é mostrada
RES=$(printf '%s' "$TESTE" | curl -s -m 30 -w '\n%{http_code}' -X POST https://api.mercadopago.com/oauth/token -H 'Content-Type: application/json' --data-binary @- || true)
TCOD=$(printf '%s' "$RES" | tail -n1)
if printf '%s' "$RES" | grep -q '"access_token"'; then echo "✅ O Mercado Pago aceitou a credencial."
elif [ "$TCOD" = "400" ] || [ "$TCOD" = "401" ] || [ "$TCOD" = "403" ]; then echo; echo "❌ O Mercado Pago NÃO aceitou (código $TCOD). Nada foi gravado."; echo "   Confira se o Client ID e o Client Secret são da MESMA aplicação (Pelota FC) e das credenciais de PRODUÇÃO, e rode de novo."; exit 1
else echo; echo "❌ Não consegui falar com o Mercado Pago (código $TCOD). Nada foi gravado. Espere um minuto e rode de novo."; exit 1; fi
unset RES TESTE
CORPO=$(CID="$CID" CSEC="$CSEC" COM="$COM" python3 -c 'import json,os;c=float(os.environ["COM"].replace(",","."))/100;assert 0<=c<=0.1,"comissão fora do limite";print(json.dumps({"fields":{"clientId":{"stringValue":os.environ["CID"]},"clientSecret":{"stringValue":os.environ["CSEC"]},"comissao":{"doubleValue":c}}}))')
URL="https://firestore.googleapis.com/v1/projects/$PROJ/databases/(default)/documents/servidor/mp?updateMask.fieldPaths=clientId&updateMask.fieldPaths=clientSecret&updateMask.fieldPaths=comissao"
COD=$(curl -s -o /tmp/mp_resp.json -w '%{http_code}' -X PATCH "$URL" -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $PROJ" -H 'Content-Type: application/json' -d "$CORPO")
rm -f /tmp/mp_resp.json
if [ "$COD" = "200" ]; then echo; echo "✅ Pronto! Mercado Pago da plataforma configurado (comissão de ${COM}%)."; else echo "Não deu certo (código $COD). Mande uma foto desta tela."; exit 1; fi
