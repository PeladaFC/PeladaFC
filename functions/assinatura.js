/* Pelota FC · assinatura do grupo (R$ 19,90 por mês, por grupo), cobrada pela loja (Google Play; depois App Store).
   Regras combinadas com o Felipe (02/12/2026):
   - Quem cobra é a loja: o app não vê cartão nem dado de pagamento. Os 30 dias grátis são uma oferta da loja
     ("só para cliente novo"): a loja não repete o grátis para a mesma conta Google/Apple.
   - Grupos formados ANTES de a cobrança ser ligada: 3 meses grátis contados do dia de ligar (mudado pelo Felipe em 06/12/2026;
     antes era grátis para sempre). O dono vê o aviso "Grátis até dd/mm" no último mês. Depois assina SEM os 30 dias grátis.
   - Os 30 dias grátis são do GRUPO, uma vez só: se o grupo passar para outro dono, o novo dono assina sem
     o grátis (grupos/{gid}.gratisUsado, gravado aqui quando entra uma assinatura no período grátis).
   - Sem pagar, o grupo fica em modo limitado: todos veem tudo, mas não dá para marcar pelada nem sortear.
   - Enquanto appConfig/cobranca.ligada for falso, nada disto vale (todo grupo é "livre").

   Onde fica cada coisa:
   - appConfig/cobranca              { ligada, inicio } (o dono do app liga no Painel do dono)
   - grupos/{gid}.plano              { loja, st, ate, teste, renova, por, em } (só o servidor escreve)
   - servidor/assinaturas/tokens/{h} { gid, uid, loja, produto } (cada compra vale para um grupo só)

   Google Play: produto "grupo_mensal", plano base "mensal", oferta "gratis-30" (30 dias, cliente novo).
   A conta de serviço padrão do Firebase precisa estar convidada no Play Console com "Ver informações
   financeiras" e "Gerenciar pedidos e assinaturas". */
'use strict';
const crypto = require('crypto');

const PACOTE = 'br.com.pelotafc.app';
const PRODUTO = 'grupo_mensal';
const DIA = 864e5;
const GRATIS_ANTIGO = 90 * DIA; // grupos formados antes de ligar a cobrança: 3 meses grátis contados do dia de ligar (decisão do Felipe, 06/12/2026)
const grupoAntigo = (g, c) => !g.criadoEm || !c.inicio || g.criadoEm < c.inicio;

// ---- regra pura (o app tem a mesma, em app/core.js: faseGrupo) ----
// livre = sem cobrança (desligada ou grupo antigo) · teste / ativo = assinatura em dia · limitado = sem assinatura
function faseGrupo(g, cob, agora) {
  agora = agora || Date.now(); g = g || {}; const c = cob || {};
  if (!c.ligada) return { fase: 'livre' };
  if (g.cortesia) return { fase: 'livre', cortesia: true }; // grátis para sempre (Painel do dono → Grupos; ex.: conta de revisão das lojas)
  const antigo = grupoAntigo(g, c), fimGratis = (c.inicio || 0) + GRATIS_ANTIGO;
  if (antigo && agora < fimGratis) return { fase: 'livre', antigo: true, ate: fimGratis };
  const p = g.plano || {};
  if ((p.ate || 0) > agora && p.st !== 'revogada') return { fase: p.teste ? 'teste' : 'ativo', ate: p.ate, renova: p.renova !== false, antigo };
  return { fase: 'limitado', ate: p.ate || null, st: p.st || null, antigo };
}

module.exports = db => {
  const { onRequest } = require('firebase-functions/v2/https');
  const logger = require('firebase-functions/logger');
  const admin = require('firebase-admin');
  const erro = (m, http) => Object.assign(new Error(m), { http: http || 400 });
  const hash = t => crypto.createHash('sha256').update(String(t)).digest('hex').slice(0, 40);

  // chave de acesso à API do Google Play com a conta de serviço do próprio servidor
  async function chaveGoogle() {
    const r = await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token?scopes=https://www.googleapis.com/auth/androidpublisher', { headers: { 'Metadata-Flavor': 'Google' } });
    if (!r.ok) throw erro('Servidor sem acesso ao Google Play.', 500);
    return (await r.json()).access_token;
  }
  async function play(caminho, metodo) {
    const t = await chaveGoogle();
    const r = await fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${PACOTE}/${caminho}`, { method: metodo || 'GET', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: metodo === 'POST' ? '{}' : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { logger.warn('google play', r.status, JSON.stringify(j).slice(0, 300)); throw erro(r.status === 404 || r.status === 410 ? 'Assinatura não encontrada na loja.' : 'A loja não respondeu agora. Tente de novo.', r.status === 404 || r.status === 410 ? 400 : 502); }
    return j;
  }
  // lê a assinatura na loja e traduz para o plano do grupo
  async function lerGoogle(token) {
    const s = await play('purchases/subscriptionsv2/tokens/' + encodeURIComponent(token));
    const li = (s.lineItems || []).find(l => l.productId === PRODUTO);
    if (!li) throw erro('Esta compra não é a assinatura do grupo.');
    const ate = Date.parse(li.expiryTime || '') || 0;
    const estado = String(s.subscriptionState || '').replace('SUBSCRIPTION_STATE_', '');
    const valendo = ['ACTIVE', 'IN_GRACE_PERIOD', 'CANCELED'].includes(estado) && ate > Date.now();
    const oferta = (li.offerDetails || {}).offerId || '';
    // "teste" só enquanto a fase grátis não terminou (a loja manda a oferta; no 1º mês pago ela continua no item)
    const teste = /gratis/i.test(oferta) && !!s.startTime && Date.now() < Date.parse(s.startTime) + 31 * DIA;
    if (s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
      try { await play(`purchases/subscriptions/${PRODUTO}/tokens/${encodeURIComponent(token)}:acknowledge`, 'POST'); } catch (e) { logger.warn('confirmar compra', e.message); }
    }
    return { loja: 'google', st: valendo ? (estado === 'CANCELED' ? 'cancelada' : estado === 'IN_GRACE_PERIOD' ? 'atraso' : 'ok') : (estado.toLowerCase() || 'vencida'), ate, teste, renova: estado === 'ACTIVE' || estado === 'IN_GRACE_PERIOD', em: Date.now() };
  }

  async function registrar(uid, gid, token) {
    if (!gid || !token) throw erro('Faltou o grupo ou a compra.');
    const gs = await db.doc('grupos/' + gid).get();
    if (!gs.exists) throw erro('Grupo não encontrado.', 404);
    const g = gs.data();
    if (g.dono !== uid) throw erro('Só o dono do grupo assina.', 403);
    const ref = db.doc('servidor/assinaturas/tokens/' + hash(token)), ja = await ref.get();
    if (ja.exists && ja.data().gid !== gid) throw erro('Esta assinatura já é de outro grupo.', 409);
    const plano = await lerGoogle(token);
    const h = hash(token);
    if (plano.teste && !g.gratisUsado && grupoAntigo(g, (await db.doc('appConfig/cobranca').get()).data() || {}))
      throw erro('Este grupo já teve os 3 meses grátis. Cancele esta assinatura na loja e assine de novo pelo app, sem o período grátis.', 409);
    if (plano.teste && g.gratisUsado && g.gratisUsado.h !== h)
      throw erro('Este grupo já usou os 30 dias grátis. Cancele esta assinatura na Google Play e assine de novo pelo app, sem o período grátis.', 409);
    await ref.set({ gid, uid, loja: 'google', produto: PRODUTO, token, em: Date.now() }, { merge: true });
    await db.doc('grupos/' + gid).update({ plano: { ...plano, por: uid }, ...(plano.teste && !g.gratisUsado ? { gratisUsado: { h, por: uid, em: Date.now() } } : {}) });
    return plano;
  }

  // confere de novo na loja as assinaturas que vencem logo (rotina diária e quando o app pede)
  async function atualizarGrupo(gid) {
    const q = await db.collection('servidor/assinaturas/tokens').where('gid', '==', gid).get();
    if (q.empty) return null;
    const d = q.docs.map(x => x.data()).sort((a, b) => (b.em || 0) - (a.em || 0))[0];
    const plano = await lerGoogle(d.token);
    await db.doc('grupos/' + gid).update({ plano: { ...plano, por: d.uid } });
    return plano;
  }
  async function tarefaDiaria() {
    const cob = (await db.doc('appConfig/cobranca').get()).data() || {};
    if (!cob.ligada) return;
    const q = await db.collection('grupos').where('plano.ate', '<', Date.now() + 2 * DIA).get();
    for (const g of q.docs) { try { await atualizarGrupo(g.id); } catch (e) { logger.warn('assinatura', g.id, e.message); } }
  }

  const assinatura = onRequest({ cors: true, maxInstances: 3 }, async (req, res) => {
    try {
      const t = String(req.get('Authorization') || '').replace(/^Bearer /, '');
      let u; try { u = await admin.auth().verifyIdToken(t); } catch (e) { throw erro('Entre na sua conta de novo.', 401); }
      const b = req.body || {};
      if (b.acao === 'registrar') return res.json({ ok: true, plano: await registrar(u.uid, b.gid, b.token) });
      if (b.acao === 'atualizar') {
        const g = (await db.doc('grupos/' + b.gid).get()).data();
        if (!g || !(g.admins || []).includes(u.uid)) throw erro('Só quem administra o grupo.', 403);
        return res.json({ ok: true, plano: await atualizarGrupo(b.gid) });
      }
      throw erro('Ação desconhecida.');
    } catch (e) { if (!e.http || e.http >= 500) logger.error('assinatura', e.message); res.status(e.http || 500).json({ erro: e.http ? e.message : 'Não deu certo agora. Tente de novo.' }); }
  });

  return { assinatura, interno: { tarefaDiaria } };
};
module.exports.faseGrupo = faseGrupo;
