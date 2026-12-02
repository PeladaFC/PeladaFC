#!/usr/bin/env bash
# Pelota FC · liga o "corretor de erros" (pedido do Felipe, 02/12/2026). Roda UMA VEZ no Cloud Shell, com a conta dona do projeto.
#   curl -sL https://raw.githubusercontent.com/PeladaFC/PeladaFC/main/configurar-erros.sh | bash
# O que faz (sem custo):
#   1) cria a conta "github-erros", que NÃO tem acesso ao banco: só pode chamar a função errosExport,
#      que entrega os erros do app sem nome, e-mail ou telefone de ninguém;
#   2) deixa o repositório PRIVADO PeladaFC/pelota-erros entrar com essa conta pelo GitHub, sem senha guardada.
# Pode rodar de novo sem problema.
set -uo pipefail
PROJ="pelada-fc-990d6"
REPO="PeladaFC/pelota-erros"
CONTA="github-erros"
SA="$CONTA@$PROJ.iam.gserviceaccount.com"
FALHAS=""
ok() { echo "    ok"; }
falhou() { echo "    ⚠️  $1"; FALHAS="$FALHAS $2"; }

gcloud config set project "$PROJ" >/dev/null 2>&1
NUM=$(gcloud projects describe "$PROJ" --format='value(projectNumber)') || { echo "Não achei o projeto $PROJ. Confira se entrou com a conta dona do projeto."; exit 1; }
echo "Projeto: $PROJ ($NUM)"

echo "==> Conta que busca os erros (sem acesso ao banco)"
if gcloud iam service-accounts describe "$SA" --project "$PROJ" >/dev/null 2>&1; then echo "    já existe"
else gcloud iam service-accounts create "$CONTA" --display-name="GitHub busca os erros do Pelota FC" --project "$PROJ" >/dev/null 2>&1 && ok || falhou "não deu para criar a conta" conta; fi

echo "==> Deixando o repositório dos erros usar a ligação com o GitHub"
COND=$(gcloud iam workload-identity-pools providers describe github --workload-identity-pool=github --location=global --project "$PROJ" --format='value(attributeCondition)' 2>/dev/null)
if [ -z "$COND" ]; then falhou "não achei a ligação com o GitHub (rode antes o configurar-android.sh)" ligacao
elif echo "$COND" | grep -q "$REPO"; then echo "    já estava"
else gcloud iam workload-identity-pools providers update-oidc github --workload-identity-pool=github --location=global --project "$PROJ" \
  --attribute-condition="assertion.repository in ['PeladaFC/PeladaFC', '$REPO']" >/dev/null 2>&1 && ok || falhou "não deu para mudar a ligação" ligacao; fi

echo "==> Só o repositório dos erros pode usar a conta"
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJ" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null 2>&1 && ok || falhou "não deu para liberar o repositório" repo
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJ" --role=roles/iam.serviceAccountOpenIdTokenCreator \
  --member="principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null 2>&1 && ok || falhou "não deu para liberar a identificação" token

echo
if [ -z "$FALHAS" ]; then echo "✅ Pronto! O corretor de erros pode buscar os erros."
else echo "⚠️  Terminou com problemas:$FALHAS. Mande uma foto desta tela."; fi
