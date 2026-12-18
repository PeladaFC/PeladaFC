#!/usr/bin/env bash
# Pelota FC · liga o e-mail de trocar a senha com a cara do app, enviado pelo Resend (resend.com).
# Rodar no Cloud Shell, logado com a conta dona do projeto Firebase. A chave vai direto para o banco
# (servidor/email), que o app não consegue ler. Pode repetir: a chave nova substitui a antiga.
set -euo pipefail
PROJ=pelada-fc-990d6
echo "==> Chave do Resend para o Pelota (começa com re_)"
read -r -s -p "Chave (não aparece enquanto cola): " CH </dev/tty; echo
CH=$(printf '%s' "$CH" | tr -d '[:space:]')
[[ "$CH" =~ ^re_[A-Za-z0-9_]+$ ]] || { echo "Essa chave não parece do Resend (deve começar com re_). Rode de novo."; exit 1; }
DE="Pelota FC <nao-responda@pelotafc.com.br>"
URL="https://firestore.googleapis.com/v1/projects/$PROJ/databases/(default)/documents/servidor/email?updateMask.fieldPaths=chave&updateMask.fieldPaths=de"
COD=$(CH="$CH" DE="$DE" python3 -c 'import json,os;print(json.dumps({"fields":{"chave":{"stringValue":os.environ["CH"]},"de":{"stringValue":os.environ["DE"]}}}))' \
  | curl -s -o /dev/null -w '%{http_code}' -X PATCH "$URL" -H "Authorization: Bearer $(gcloud auth print-access-token)" -H "x-goog-user-project: $PROJ" -H 'Content-Type: application/json' --data-binary @-)
if [ "$COD" = "200" ]; then echo; echo "✅ Pronto! O e-mail de senha do Pelota vai sair por $DE."; else echo "Não deu certo (código $COD). Mande uma foto desta tela."; exit 1; fi
