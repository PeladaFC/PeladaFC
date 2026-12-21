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
   financeiras" e "Gerenciar pedidos e assinaturas".

   Apple (versão 1.1, 21/12/2026): produto "grupo_mensal" (grupo "Assinatura do grupo", R$ 19,90, 1º mês grátis).
   Sem chave nova: o iPhone manda a compra assinada pela Apple (JWS do StoreKit 2) e o servidor confere a
   assinatura digital até o certificado raiz da Apple (Apple Root CA - G3). As renovações, cancelamentos e
   reembolsos chegam pelos "Avisos do servidor da App Store" (função appleAvisos; o endereço é posto na
   App Store Connect → app → Informações do app). O app do dono também reenvia a compra ao abrir (sincronizar).
   A Apple dá o 1º mês grátis sozinha a quem nunca assinou: grupo antigo que assina pelo iPhone ganha esse mês (decisão
   do Felipe, 21/12/2026: aceitar, sem produto extra).

   Dono com vários grupos (decisão do Felipe, 21/12/2026, caminho A): cada conta Google/Apple só tem UMA assinatura de
   cada produto ativa. Por isso há produtos iguais em série: grupo_mensal (1º grupo), grupo_mensal_2, grupo_mensal_3…
   No Google, cada um com o plano base "mensal" e a oferta "gratis-30"; na Apple, cada um no SEU grupo de assinaturas
   ("Assinatura do grupo", "Assinatura do grupo 2"…), senão a Apple trata como troca de plano. O app compra o 1º livre. */
'use strict';
const crypto = require('crypto');

const PACOTE = 'br.com.pelotafc.app';
const PRODUTO = 'grupo_mensal';
const ehProduto = id => /^grupo_mensal(_[2-9]|_1\d)?$/.test(String(id || '')); // grupo_mensal, grupo_mensal_2 … _19
const RAIZ_APPLE = '63:34:3A:BF:B8:9A:6A:03:EB:B5:7E:9B:3F:5F:A7:BE:7C:4F:5C:75:6F:30:17:B3:A8:C4:88:C3:65:3E:91:79'; // Apple Root CA - G3
const DIA = 864e5;
const GRATIS_ANTIGO = 90 * DIA; // grupos formados antes de ligar a cobrança: 3 meses grátis contados do dia de ligar (decisão do Felipe, 06/12/2026)
const grupoAntigo = (g, c) => !g.criadoEm || !c.inicio || g.criadoEm < c.inicio;
// Contas de teste (decisão do Felipe, 21/12/2026): com a cobrança desligada para todos, só as contas em
// appConfig/cobranca.testes { uid: desde } já veem a assinatura (dono do app e conta de revisão das lojas).
// Para elas vale como se a cobrança tivesse sido ligada no dia em que entraram na lista.
// App 1.1 das lojas (decisão do Felipe, 21/12/2026): quem usa o app 1.1 ou mais novo já vê a cobrança, como se ela tivesse
// sido ligada em 21/12/2026 (COB_V11). O app manda a versão (ver) em cada chamada. Mesma regra em app/app.js.
const COB_V11 = Date.UTC(2026, 11, 21, 21); // 21/12/2026, 18h (Recife)
const verMin = (v, m) => { const a = String(v || '').split('.').map(Number), b = String(m).split('.').map(Number); if (!String(v || '') || isNaN(a[0])) return false;
  for (let i = 0; i < b.length; i++) { const x = a[i] || 0; if (x !== b[i]) return x > b[i]; } return true; };
const cobDe = (c, uid, ver) => { c = c || {}; if (c.ligada) return c; const d = c.testes && uid && c.testes[uid]; if (d) return { ligada: true, inicio: Number(d) || Date.now(), teste: true };
  return verMin(ver, '1.1') ? { ligada: true, inicio: COB_V11, v11: true } : c; };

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

// ---- Apple: confere a assinatura digital da Apple (JWS com a corrente de certificados x5c) ----
function lerJWS(jws, agora, raiz) {
  const partes = String(jws || '').split('.');
  if (partes.length !== 3) throw Object.assign(new Error('Compra da Apple inválida.'), { http: 400 });
  const b64 = x => Buffer.from(x.replace(/-/g, '+').replace(/_/g, '/'), 'base64');
  const cab = JSON.parse(b64(partes[0]).toString('utf8'));
  if (cab.alg !== 'ES256' || !Array.isArray(cab.x5c) || cab.x5c.length < 2) throw Object.assign(new Error('Compra da Apple inválida.'), { http: 400 });
  const certs = cab.x5c.map(c => new crypto.X509Certificate(Buffer.from(c, 'base64')));
  const hoje = agora || new Date();
  for (let i = 0; i < certs.length; i++) {
    const c = certs[i];
    if (!(new Date(c.validFrom) <= hoje && hoje <= new Date(c.validTo))) throw Object.assign(new Error('Certificado da Apple vencido.'), { http: 400 });
    if (i < certs.length - 1 && !(c.checkIssued(certs[i + 1]) && c.verify(certs[i + 1].publicKey))) throw Object.assign(new Error('Compra não assinada pela Apple.'), { http: 400 });
  }
  if (certs[certs.length - 1].fingerprint256 !== (raiz || RAIZ_APPLE)) throw Object.assign(new Error('Compra não assinada pela Apple.'), { http: 400 });
  const ok = crypto.verify('sha256', Buffer.from(partes[0] + '.' + partes[1]), { key: certs[0].publicKey, dsaEncoding: 'ieee-p1363' }, b64(partes[2]));
  if (!ok) throw Object.assign(new Error('Compra não assinada pela Apple.'), { http: 400 });
  return JSON.parse(b64(partes[1]).toString('utf8'));
}
// transação (e, se vier, renovação e status do aviso) → plano do grupo
function planoApple(tx, ren, status, agora) {
  agora = agora || Date.now(); ren = ren || {};
  let ate = Number(tx.expiresDate) || 0;
  if (status === 4 && ren.gracePeriodExpiresDate) ate = Math.max(ate, Number(ren.gracePeriodExpiresDate));
  const revogada = !!tx.revocationDate || status === 5;
  const renova = ren.autoRenewStatus === undefined ? true : ren.autoRenewStatus === 1;
  const valendo = !revogada && ate > agora;
  const teste = tx.offerType === 1 && (tx.offerDiscountType === 'FREE_TRIAL' || Number(tx.price) === 0);
  const st = revogada ? 'revogada' : !valendo ? 'vencida' : status === 4 ? 'atraso' : renova ? 'ok' : 'cancelada';
  return { loja: 'apple', produto: tx.productId, st, ate, teste: valendo && teste, renova: valendo && renova, em: agora, ...(tx.environment === 'Sandbox' ? { sandbox: true } : {}) };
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
    const li = (s.lineItems || []).find(l => ehProduto(l.productId));
    if (!li) throw erro('Esta compra não é a assinatura do grupo.');
    const ate = Date.parse(li.expiryTime || '') || 0;
    const estado = String(s.subscriptionState || '').replace('SUBSCRIPTION_STATE_', '');
    const valendo = ['ACTIVE', 'IN_GRACE_PERIOD', 'CANCELED'].includes(estado) && ate > Date.now();
    const oferta = (li.offerDetails || {}).offerId || '';
    // "teste" só enquanto a fase grátis não terminou (a loja manda a oferta; no 1º mês pago ela continua no item)
    const teste = /gratis/i.test(oferta) && !!s.startTime && Date.now() < Date.parse(s.startTime) + 31 * DIA;
    if (s.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING') {
      try { await play(`purchases/subscriptions/${li.productId}/tokens/${encodeURIComponent(token)}:acknowledge`, 'POST'); } catch (e) { logger.warn('confirmar compra', e.message); }
    }
    return { loja: 'google', produto: li.productId, st: valendo ? (estado === 'CANCELED' ? 'cancelada' : estado === 'IN_GRACE_PERIOD' ? 'atraso' : 'ok') : (estado.toLowerCase() || 'vencida'), ate, teste, renova: estado === 'ACTIVE' || estado === 'IN_GRACE_PERIOD', em: Date.now() };
  }

  // lê a compra da Apple enviada pelo iPhone
  function lerApple(jws) {
    const tx = lerJWS(jws);
    if (tx.bundleId !== PACOTE || !ehProduto(tx.productId)) throw erro('Esta compra não é a assinatura do grupo.');
    if (!tx.originalTransactionId) throw erro('Compra da Apple inválida.');
    return tx;
  }

  async function registrar(uid, gid, compra, ver) {
    const c = typeof compra === 'string' ? { loja: 'google', token: compra } : (compra || {});
    const apple = c.loja === 'apple';
    if (!gid || !(apple ? c.jws : c.token)) throw erro('Faltou o grupo ou a compra.');
    const gs = await db.doc('grupos/' + gid).get();
    if (!gs.exists) throw erro('Grupo não encontrado.', 404);
    const g = gs.data();
    if (g.dono !== uid) throw erro('Só o dono do grupo assina.', 403);
    const tx = apple ? lerApple(c.jws) : null;
    const chave = apple ? 'apple:' + tx.originalTransactionId : c.token;
    const h = hash(chave);
    const ref = db.doc('servidor/assinaturas/tokens/' + h), ja = await ref.get();
    if (ja.exists && ja.data().gid !== gid) throw erro(apple ? 'Esta assinatura da sua Conta Apple já está ligada a outro grupo. A Apple permite só uma assinatura do grupo por Conta Apple.' : 'Esta assinatura já é de outro grupo.', 409);
    const plano = apple ? planoApple(tx) : await lerGoogle(c.token);
    const antigo = grupoAntigo(g, cobDe((await db.doc('appConfig/cobranca').get()).data() || {}, uid, ver));
    // Google: dá para comprar sem o grátis, então recusa o grátis indevido. Apple: a loja aplica o 1º mês grátis sozinha
    // a quem nunca assinou; recusar deixaria o dono sem saída. Aceita e anota (decisão do Felipe, 21/12/2026).
    if (!apple && plano.teste && !g.gratisUsado && antigo)
      throw erro('Este grupo já teve os 3 meses grátis. Cancele esta assinatura na loja e assine de novo pelo app, sem o período grátis.', 409);
    if (!apple && plano.teste && g.gratisUsado && g.gratisUsado.h !== h)
      throw erro('Este grupo já usou os 30 dias grátis. Cancele esta assinatura na Google Play e assine de novo pelo app, sem o período grátis.', 409);
    // 30 dias grátis só no 1º grupo de cada pessoa (decisão do Felipe, 21/12/2026): marca em servidor/assinaturas/pessoas/{uid}
    const pRef = db.doc('servidor/assinaturas/pessoas/' + uid), pes = (await pRef.get()).data() || {};
    if (!apple && plano.teste && pes.gratis && pes.gratis !== h)
      throw erro('Você já usou os 30 dias grátis no seu primeiro grupo. Cancele esta assinatura na Google Play e assine de novo pelo app, sem o período grátis.', 409);
    if (apple && plano.teste && (antigo || (g.gratisUsado && g.gratisUsado.h !== h) || (pes.gratis && pes.gratis !== h))) logger.warn('apple: grátis da loja sem direito', gid);
    if (plano.teste && !pes.gratis) await pRef.set({ gratis: h, gid, em: Date.now() }, { merge: true });
    await ref.set(apple ? { gid, uid, loja: 'apple', produto: tx.productId, orig: tx.originalTransactionId, em: Date.now() } : { gid, uid, loja: 'google', produto: plano.produto || PRODUTO, token: c.token, em: Date.now() }, { merge: true });
    await db.doc('grupos/' + gid).update({ plano: { ...plano, por: uid }, ...(plano.teste && !g.gratisUsado ? { gratisUsado: { h, por: uid, em: Date.now() } } : {}) });
    return plano;
  }

  // iPhone: o app manda as compras da Conta Apple; atualiza as que já são deste grupo (ou liga a 1ª, se o grupo não tem)
  async function sincronizarApple(uid, gid, lista) {
    const g = (await db.doc('grupos/' + gid).get()).data();
    if (!g || g.dono !== uid) throw erro('Só o dono do grupo.', 403);
    let melhor = null;
    for (const jws of (lista || []).slice(0, 20)) {
      let tx; try { tx = lerApple(jws); } catch (e) { continue; }
      const d = (await db.doc('servidor/assinaturas/tokens/' + hash('apple:' + tx.originalTransactionId)).get()).data();
      if (d && d.gid !== gid) continue;
      if (!melhor || Number(tx.expiresDate) > Number(melhor.tx.expiresDate)) melhor = { tx, jws };
    }
    if (!melhor) return null;
    return registrar(uid, gid, { loja: 'apple', jws: melhor.jws });
  }

  // avisos da Apple (renovou, cancelou, venceu, reembolsou…): só atualiza o grupo que já tem essa compra
  async function avisoApple(signedPayload) {
    const n = lerJWS(signedPayload), d = n.data || {};
    if (n.notificationType === 'TEST') return 'teste';
    if (d.bundleId && d.bundleId !== PACOTE) return 'outro app';
    if (!d.signedTransactionInfo) return 'sem transação';
    const tx = lerJWS(d.signedTransactionInfo);
    if (!ehProduto(tx.productId)) return 'outro produto';
    const ren = d.signedRenewalInfo ? lerJWS(d.signedRenewalInfo) : null;
    const ref = db.doc('servidor/assinaturas/tokens/' + hash('apple:' + tx.originalTransactionId)), t = (await ref.get()).data();
    if (!t) { logger.warn('apple: aviso de compra ainda não ligada a grupo', n.notificationType); return 'sem grupo'; }
    const plano = planoApple(tx, ren, d.status);
    await db.doc('grupos/' + t.gid).update({ plano: { ...plano, por: t.uid } });
    return n.notificationType + (n.subtype ? '/' + n.subtype : '');
  }

  // confere de novo na loja as assinaturas que vencem logo (rotina diária e quando o app pede)
  async function atualizarGrupo(gid) {
    const q = await db.collection('servidor/assinaturas/tokens').where('gid', '==', gid).get();
    if (q.empty) return null;
    const d = q.docs.map(x => x.data()).sort((a, b) => (b.em || 0) - (a.em || 0))[0];
    if (d.loja === 'apple') return null; // Apple: atualiza pelos avisos do servidor da App Store e quando o app do dono abre
    const plano = await lerGoogle(d.token);
    await db.doc('grupos/' + gid).update({ plano: { ...plano, por: d.uid } });
    return plano;
  }
  async function tarefaDiaria() {
    // Confere todo grupo com assinatura perto de vencer (contas de teste e quem já assinou pelo app 1.1, mesmo com a cobrança desligada para todos).
    const q = await db.collection('grupos').where('plano.ate', '<', Date.now() + 2 * DIA).get();
    for (const g of q.docs) { try { await atualizarGrupo(g.id); } catch (e) { logger.warn('assinatura', g.id, e.message); } }
  }

  const assinatura = onRequest({ cors: true, maxInstances: 3 }, async (req, res) => {
    try {
      const t = String(req.get('Authorization') || '').replace(/^Bearer /, '');
      let u; try { u = await admin.auth().verifyIdToken(t); } catch (e) { throw erro('Entre na sua conta de novo.', 401); }
      const b = req.body || {};
      if (b.acao === 'registrar') return res.json({ ok: true, plano: await registrar(u.uid, b.gid, b.loja === 'apple' ? { loja: 'apple', jws: b.jws } : b.token, b.ver) });
      if (b.acao === 'situacao') return res.json({ ok: true, gratisUsado: !!((await db.doc('servidor/assinaturas/pessoas/' + u.uid).get()).data() || {}).gratis });
      if (b.acao === 'sincronizar') return res.json({ ok: true, plano: await sincronizarApple(u.uid, b.gid, b.lista) });
      if (b.acao === 'atualizar') {
        const g = (await db.doc('grupos/' + b.gid).get()).data();
        if (!g || !(g.admins || []).includes(u.uid)) throw erro('Só quem administra o grupo.', 403);
        return res.json({ ok: true, plano: await atualizarGrupo(b.gid) });
      }
      throw erro('Ação desconhecida.');
    } catch (e) { if (!e.http || e.http >= 500) logger.error('assinatura', e.message); res.status(e.http || 500).json({ erro: e.http ? e.message : 'Não deu certo agora. Tente de novo.' }); }
  });

  // endereço dos "Avisos do servidor da App Store" (versão 2), posto na App Store Connect
  const appleAvisos = onRequest({ maxInstances: 2 }, async (req, res) => {
    if (req.method !== 'POST') return res.status(405).send('');
    try { const r = await avisoApple((req.body || {}).signedPayload); logger.info('apple aviso', r); res.status(200).send('ok'); }
    catch (e) { logger.error('apple aviso', e.message); res.status(e.http && e.http < 500 ? 200 : 500).send(''); } // aviso inválido: 200 para a Apple não insistir
  });

  return { assinatura, appleAvisos, interno: { tarefaDiaria } };
};
module.exports.faseGrupo = faseGrupo;
module.exports.cobDe = cobDe;
module.exports.verMin = verMin;
module.exports.planoApple = planoApple;
module.exports.lerJWS = lerJWS;
