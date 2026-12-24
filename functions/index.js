/* Pelota FC · servidor de notificações (Firebase Cloud Functions, 2ª geração)
   Usa o padrão aberto Web Push (VAPID). As chaves e as inscrições ficam no próprio Firestore,
   então dá para levar tudo para outro servidor (ex.: Cloudflare) sem ninguém precisar reativar nada.

   Onde fica cada coisa:
   - servidor/vapid               chaves VAPID (as regras bloqueiam qualquer acesso pelo app)
   - users/{uid}/push/{id}        inscrições de cada celular (cada pessoa só mexe nas suas)
   Proteções de custo: nenhuma função grava nos documentos que a disparam (sem laço infinito),
   no máximo 5 instâncias por função e leitura do banco só quando algo relevante mudou. */
'use strict';
const { setGlobalOptions } = require('firebase-functions/v2');
const { onDocumentCreated, onDocumentUpdated, onDocumentWritten } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest } = require('firebase-functions/v2/https');
const logger = require('firebase-functions/logger');
const admin = require('firebase-admin');
const webpush = require('web-push');
const R = require('./regras');

admin.initializeApp();
const db = admin.firestore();
setGlobalOptions({ region: 'southamerica-east1', maxInstances: 5, memory: '256MiB', timeoutSeconds: 60 });

const URL_APP = 'https://pelotafc.com.br/app/';
const ESTAT = require('./estat')(db);

/* Pix automático (Mercado Pago) */
const { interno: PAG, ...pagamentos } = require('./pagamentos')(db);
Object.assign(exports, pagamentos);
/* Notas fiscais da comissão: relatório, emissão automática no Emissor Nacional e PDF para o organizador */
const { interno: NFSE, ...notas } = require('./nfse')(db, PAG);
Object.assign(exports, notas);
/* Excluir a própria conta (pedido das lojas) */
Object.assign(exports, require('./conta')(db));
const { interno: ASSIN, ...assinaturas } = require('./assinatura')(db);
Object.assign(exports, assinaturas);
Object.assign(exports, require('./erros')(db));
/* E-mail de trocar a senha com a cara do app (Resend) */
Object.assign(exports, require('./emails')(db));
/* Carta da Resenha: brincadeira de divulgação do site, sem login (carta.js) */
Object.assign(exports, require('./carta')(db));
const MAX_DESTINOS = 300;

/* ---------- chaves VAPID ---------- */
let CHAVES = null;
async function chaves() {
  if (CHAVES) return CHAVES;
  const ref = db.doc('servidor/vapid');
  CHAVES = await db.runTransaction(async tx => {
    const s = await tx.get(ref);
    if (s.exists && s.data().publica) return s.data();
    const k = webpush.generateVAPIDKeys();
    const d = { publica: k.publicKey, privada: k.privateKey, criadoEm: Date.now() };
    tx.set(ref, d);
    return d;
  });
  webpush.setVapidDetails('mailto:contato@peladafc.app', CHAVES.publica, CHAVES.privada);
  return CHAVES;
}

// O app pede a chave pública para poder ativar as notificações
exports.chavePush = onRequest({ cors: true, maxInstances: 3 }, async (req, res) => {
  try { const k = await chaves(); res.set('Cache-Control', 'public, max-age=3600').json({ publica: k.publica }); }
  catch (e) { logger.error(e); res.status(500).json({ erro: 'indisponivel' }); }
});

/* ---------- envio ---------- */
// app das lojas (Android/iPhone): o aparelho guarda o código do Firebase Cloud Messaging (`fcm`) em users/{uid}/push.
// Tocar no aviso abre o mesmo endereço do site (o app da loja abre a pelada, a presença ou o pagamento).
async function enviarFcm(token, p) {
  try {
    await admin.messaging().send({ token,
      notification: { title: p.title, body: p.body },
      data: { url: String(p.url || URL_APP), titulo: String(p.title || ''), texto: String(p.body || '') },
      android: { priority: 'high', ttl: 86400000, notification: { channelId: 'avisos', tag: p.tag || undefined } },
      apns: { payload: { aps: { sound: 'default', 'thread-id': p.tag || undefined } } } });
    return 'ok';
  } catch (e) {
    const c = (e && (e.code || (e.errorInfo && e.errorInfo.code))) || '';
    if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(c)) return 'morto';
    logger.warn('falha ao enviar (app da loja)', c, e && e.message); return 'erro';
  }
}
async function enviarPara(uids, aviso) {
  await chaves();
  const lista = [...new Set(uids || [])].slice(0, MAX_DESTINOS);
  const base = { title: aviso.titulo, body: aviso.texto, tag: aviso.tag || undefined, url: aviso.url || URL_APP };
  // convocação: cada pessoa recebe os botões "Vou" e "Não vou" com uma chave só dela (vale só para essa pelada)
  const payloadDe = uid => {
    // cobrança: tocar abre direto o pagamento com Pix daquela pelada (no Android aparece também o botão "Pagar com Pix")
    if (aviso.pagar && !aviso.rsvp) return JSON.stringify({ ...base, url: `${URL_APP}?abrir=pagar&g=${encodeURIComponent(aviso.pagar)}`, pagar: true,
      actions: [{ action: 'pagar', title: '💰 Pagar com Pix' }] });
    if (!aviso.rsvp) return JSON.stringify(base);
    const { g, p } = aviso.rsvp;
    return JSON.stringify({ ...base, url: `${URL_APP}?g=${encodeURIComponent(g)}&p=${encodeURIComponent(p)}&r=ver`,
      actions: [{ action: 'sim', title: '✅ Vou' }, { action: 'nao', title: '❌ Não vou' }],
      rsvp: { g, p, u: uid, k: chaveResp(g, p, uid) } });
  };
  let ok = 0, mortos = 0;
  await Promise.all(lista.map(async uid => {
    const payload = payloadDe(uid);
    const subs = (await db.collection(`users/${uid}/push`).get()).docs.map(d => ({ ref: d.ref, ...d.data() })), entregues = [];
    // primeiro o app da loja; o site só recebe se for outro tipo de aparelho (senão o aviso chegava em dobro)
    await Promise.all(subs.filter(s => s.fcm).map(async s => {
      const r = await enviarFcm(s.fcm, JSON.parse(payload)); if (r === 'ok') { ok++; entregues.push(s.ua); } else if (r === 'morto') { mortos++; await s.ref.delete().catch(() => {}); }
    }));
    await Promise.all(R.semRepetir(subs.filter(s => !s.fcm && s.endpoint), entregues).map(async s => {
      try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, payload, { TTL: 86400, urgency: 'high' }); ok++; }
      catch (e) {
        if (e.statusCode === 404 || e.statusCode === 410) { mortos++; await s.ref.delete().catch(() => {}); }
        else logger.warn('falha ao enviar', uid, e.statusCode, e.body);
      }
    }));
  }));
  logger.info('aviso', aviso.tag, { destinos: lista.length, entregues: ok, removidos: mortos });
}
// Erros do app: uma vez por dia (na rotina das 10h), se apareceram erros novos, avisa no celular do dono do app
async function avisarErros() {
  const ref = db.doc('servidor/plataforma'), plat = (await ref.get()).data() || {}, agora = Date.now();
  const desde = Number(plat.errosVistoAte) || agora - 864e5;
  const q = await db.collection('erros').where('em', '>', desde).select('chave').get();
  await ref.set({ errosVistoAte: agora }, { merge: true });
  if (q.empty) return;
  const n = q.size, tipos = new Set(q.docs.map(d => d.get('chave'))).size, uids = [];
  for (const em of plat.emails || []) { try { uids.push((await admin.auth().getUserByEmail(em)).uid); } catch (e) { } }
  if (!uids.length) return;
  await enviarPara(uids, { titulo: 'Pelota FC · erros no app', texto: `${n} erro${n === 1 ? '' : 's'} novo${n === 1 ? '' : 's'} desde ontem (${tipos} tipo${tipos === 1 ? '' : 's'}). Abra o Painel do dono → Erros.`, tag: 'erros-app', url: URL_APP + '?abrir=erros' });
}
// Cada tipo de aviso automático pode ser desligado pelo administrador (config/geral.pushOff). O tipo sai do começo da tag.
const TIPO_TAG = [['pel-', 'pelada'], ['mens15-', 'prazo15'], ['conv-', 'convocado'], ['lib-', 'convocado'], ['exp-', 'prazopix'], ['pres-', 'presenca'],
  ['times-', 'times'], ['aval-', 'avaliar'], ['notas-', 'resultado'], ['lanc-', 'gols'], ['cob', 'cobranca'], ['x-', 'cobranca'], ['pag30-', 'cobranca'],
  ['membro-', 'entrar'], ['mural-', 'mural'], ['rodada', 'votacao'], ['niver-', 'aniversario'], ['enc-', 'encerrar'], ['acont-', 'encerrar']];
function tipoAviso(a) { if (a.tipo) return a.tipo; const t = String(a.tag || ''); const x = TIPO_TAG.find(([pre]) => t.startsWith(pre)); return x ? x[1] : ''; }
// textos próprios do grupo (Avisos → Automáticos → Editar) trocam o texto padrão; as [etiquetas] viram os dados na hora
const MODELOS = require('./modelos');
// Só quem ainda é membro do grupo recebe (22/12/2026): quem saiu do grupo continuava ligado a um nome do elenco
// (presencas/{uid}.jogador) e recebia cobranças e outros avisos daquele grupo.
async function membrosDe(ctx) {
  if (!ctx || !ctx.gid) return null;
  if (ctx.membros && Object.keys(ctx.membros).length) return new Set(Object.keys(ctx.membros));
  try { const m = await db.collection(`grupos/${ctx.gid}/membros`).get(); return new Set(m.docs.map(d => d.id)); } catch (e) { console.warn('membros', e); return null; }
}
async function enviarTodos(avisos, ctx) {
  const off = (ctx && ctx.cfg && ctx.cfg.pushOff) || {}, textos = (ctx && ctx.cfg && ctx.cfg.textos) || null;
  const lista = (avisos || []).filter(a => a && a.para && a.para.length && !off[tipoAviso(a)]); if (!lista.length) return;
  const M = await membrosDe(ctx);
  for (const a of lista) {
    const para = M ? R.soMembros(a.para, M) : a.para; if (!para.length) continue;
    const dest = !a.url && ctx && R.destinoAviso(a.tag, ctx.gid); // tocar no aviso abre direto o assunto, dentro do grupo
    await enviarPara(para, { ...MODELOS.aplicar(a, textos), ...(dest ? { url: URL_APP + dest } : {}) });
  }
}

/* ---------- "Vou" / "Não vou" direto da notificação (Android) ----------
   A chave vai só no aviso que chega no celular daquela pessoa e vale só para aquela pelada.
   Abrir um endereço não confirma nada: só o botão da notificação, que manda a chave. */
const crypto = require('crypto');
function chaveResp(g, p, u) { return crypto.createHmac('sha256', CHAVES.privada).update(`resp|${g}|${p}|${u}`).digest('base64url').slice(0, 32); }
const okId = x => typeof x === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(x);
exports.respostaPush = onRequest({ cors: true, maxInstances: 5 }, async (req, res) => {
  try {
    if (req.method !== 'POST') return res.status(405).json({ ok: false });
    const { g, p, u, k, r, a } = req.body || {};
    if (![g, p, u].every(okId) || typeof k !== 'string' || !['sim', 'nao', 'desfazer'].includes(r)) return res.status(400).json({ ok: false, titulo: 'Não deu certo', texto: 'Abra o app para responder.' });
    await chaves();
    const certa = Buffer.from(chaveResp(g, p, u)), veio = Buffer.from(k);
    if (certa.length !== veio.length || !crypto.timingSafeEqual(certa, veio)) return res.status(403).json({ ok: false, titulo: 'Não deu certo', texto: 'Abra o app para responder.' });
    const ctx = await contexto(g, { jog: true, pres: true });
    const ps = await db.doc(`grupos/${g}/peladas/${p}`).get();
    if (!ps.exists) return res.json({ ok: false, titulo: 'Pelada cancelada', texto: 'Essa pelada foi cancelada ou não existe mais.' });
    const P = ps.data(), quando = `${R.dShort(P.data)} às ${R.horaIni(P, ctx.cfg)}`;
    if (P.status === 'encerrada' || Date.now() >= R.inicioMs(P, ctx.cfg)) return res.json({ ok: false, titulo: 'Prazo encerrado', texto: `A confirmação da pelada de ${quando} já fechou.` });
    const doc = ctx.pres[u], jid = doc && doc.jogador;
    if (!jid || !ctx.jog[jid] || ctx.jog[jid].ativo === false) return res.json({ ok: false, titulo: 'Ainda não dá para responder', texto: 'Sua conta ainda não foi liberada pelo administrador desta pelada.' });
    const pel = { ...(doc.pel || {}) }, ant = pel[p] || null, ref = db.doc(`grupos/${g}/presencas/${u}`);
    if (r === 'desfazer') {
      const volta = a && typeof a === 'object' && ['sim', 'nao', null].includes(a.s ?? null) && Number.isFinite(Number(a.t)) ? { s: a.s ?? null, t: Number(a.t), a: a.a ?? null, esp: !!a.esp, ...(a.via ? { via: String(a.via).slice(0, 8) } : {}) } : null;
      if (volta) pel[p] = volta; else pel[p] = { s: null, t: Date.now(), a: ant ? ant.s : null, via: 'push' };
      await ref.update({ pel });
      return res.json({ ok: true, titulo: 'Resposta desfeita', texto: `Pelada de ${quando}. Responda de novo quando quiser.`, desfeito: true });
    }
    if (ant && ant.s === r) return res.json({ ok: true, titulo: r === 'sim' ? 'Você já tinha confirmado' : 'Você já tinha avisado que não vai', texto: `Pelada de ${quando}. Nada mudou.` });
    const cheia = r === 'sim' && R.listaCheiaPara(P, p, ctx, jid);
    pel[p] = { s: r, t: Date.now(), a: ant ? ant.s : null, esp: cheia, via: 'push' };
    const fica = Object.fromEntries(Object.entries(pel).sort((x, y) => (x[1].t || 0) - (y[1].t || 0)).slice(-10));
    await ref.update({ pel: fica });
    const titulo = r === 'nao' ? 'Ausência registrada' : (cheia || R.ehDiaristaSrv(ctx, jid)) ? 'Pedido enviado' : 'Presença confirmada ✅';
    const texto = r === 'nao' ? `Você avisou que não vai na pelada de ${quando}.` : cheia ? `A lista está cheia: você foi para a espera da pelada de ${quando}.` : R.ehDiaristaSrv(ctx, jid) ? `Pelada de ${quando}. Agora é aguardar a convocação dos diaristas.` : `Pelada de ${quando}. Bom jogo!`;
    return res.json({ ok: true, titulo, texto, ant });
  } catch (e) { logger.error(e); return res.status(500).json({ ok: false, titulo: 'Não deu certo', texto: 'Abra o app para responder.' }); }
});

/* ---------- contexto do grupo (lido só quando precisa) ---------- */
async function contexto(gid, { jog = false, pres = false, membros = false, pel = false, caixa = false } = {}) {
  const base = db.doc(`grupos/${gid}`);
  const [g, c, j, p, m, pl] = await Promise.all([
    base.get(), base.collection('config').doc('geral').get(),
    jog ? base.collection('jogadores').get() : null,
    pres ? base.collection('presencas').get() : null,
    membros ? base.collection('membros').get() : null,
    pel ? base.collection('peladas').orderBy('data', 'desc').limit(10).get() : null
  ]);
  const cx = caixa ? await base.collection('caixa').orderBy(admin.firestore.FieldPath.documentId(), 'desc').limit(3).get() : null;
  const map = q => q ? Object.fromEntries(q.docs.map(d => [d.id, d.data()])) : {};
  return { gid, grupo: g.exists ? g.data() : {}, cfg: c.exists ? c.data() : {}, jog: map(j), pres: map(p), membros: map(m), pel: map(pl), caixa: map(cx) };
}

/* ---------- gatilhos ---------- */
exports.pushPeladaCriada = onDocumentCreated('grupos/{gid}/peladas/{pid}', async ev => {
  const p = ev.data && ev.data.data(); if (!p) return;
  const ctx = await contexto(ev.params.gid, { membros: true, jog: true, pres: true });
  await enviarTodos(R.pelCriada(p, ev.params.pid, ctx), ctx);
});

exports.pushPeladaAtualizada = onDocumentUpdated('grupos/{gid}/peladas/{pid}', async ev => {
  const a = ev.data.before.data() || {}, b = ev.data.after.data() || {};
  // números da carta de cada jogador: o servidor atualiza sozinho, sem ninguém precisar abrir o grupo
  if (ESTAT.mudou(a, b)) try { await ESTAT.atualizar(ev.params.gid); } catch (e) { logger.warn('carta', ev.params.gid, e.message); }
  if (!R.pelMudouAlgo(a, b)) return;
  const ctx = await contexto(ev.params.gid, { pres: true });
  await enviarTodos(R.pelAtualizada(a, b, ev.params.pid, ctx), ctx);
});

exports.pushPresenca = onDocumentWritten('grupos/{gid}/presencas/{uid}', async ev => {
  const a = ev.data.before.exists ? ev.data.before.data() : null, b = ev.data.after.exists ? ev.data.after.data() : null;
  if (!b) return;
  if (b.jogador && b.jogador !== (a || {}).jogador) try { await ESTAT.atualizar(ev.params.gid, ev.params.uid); } catch (e) { logger.warn('carta', ev.params.gid, e.message); }
  const ctx = await contexto(ev.params.gid, { jog: true, pel: true });
  await enviarTodos(R.presAtualizada(a, b, ev.params.uid, ctx), ctx);
});

// Dúvidas de suporte: avisa o dono do app quando chega dúvida (ou mensagem nova do grupo) e avisa o administrador quando o dono responde
async function uidsDonos() { const plat = (await db.doc('servidor/plataforma').get()).data() || {}, uids = [];
  for (const em of plat.emails || []) { try { uids.push((await admin.auth().getUserByEmail(em)).uid); } catch (e) { } } return uids; }
exports.pushSuporte = onDocumentWritten('suporte/{id}', async ev => {
  const a = ev.data.before.exists ? ev.data.before.data() : null, b = ev.data.after.exists ? ev.data.after.data() : null;
  if (!b || b.status !== 'aberto') return;
  const ra = (a && a.respostas) || [], rb = b.respostas || [], nova = rb.length > ra.length ? rb[rb.length - 1] : null;
  if (!a || (nova && nova.de === 'grupo')) {
    const uids = await uidsDonos(); if (!uids.length) return;
    await enviarPara(uids, { titulo: `🛟 ${a ? 'Nova mensagem' : 'Nova dúvida'} · ${b.grupo || 'Pelada'}`, texto: String((nova && nova.texto) || b.texto || '').slice(0, 140), tag: 'suporte-' + ev.params.id, url: URL_APP + '?abrir=suporte' });
  } else if (nova && nova.de === 'dono' && b.uid) {
    await enviarPara([b.uid], { titulo: '🛟 O Pelota FC respondeu sua dúvida', texto: String(nova.texto || '').slice(0, 140), tag: 'suporte-' + ev.params.id, url: URL_APP + '?abrir=duvida&g=' + encodeURIComponent(b.gid) });
  }
});

exports.pushMembroNovo = onDocumentCreated('grupos/{gid}/membros/{uid}', async ev => {
  const m = ev.data && ev.data.data(); if (!m) return;
  const ctx = await contexto(ev.params.gid);
  await enviarTodos(R.membroNovo(m, ev.params.uid, ctx), ctx);
});

exports.pushMural = onDocumentWritten('grupos/{gid}/mural/{doc}', async ev => {
  const a = ev.data.before.exists ? ev.data.before.data() : null, b = ev.data.after.exists ? ev.data.after.data() : null;
  if (!b) return;
  if (ev.params.doc === 'cobranca') { // "Cobrar no app": cada devedor recebe só a própria cobrança
    if (a && a.id === b.id) return;
    const cx = await contexto(ev.params.gid, { pres: true, jog: true, pel: true, caixa: true, membros: true });
    return enviarTodos(R.cobrancaPedida(a, b, cx, new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10)), cx);
  }
  const ctx = await contexto(ev.params.gid, { membros: true });
  await enviarTodos(R.muralAtualizado(a, b, ctx), ctx);
});

exports.pushAvaliacaoCompleta = onDocumentCreated('grupos/{gid}/avaliacoes/{rid}', async ev => {
  const r = ev.data && ev.data.data(); if (!r) return;
  const ctx = await contexto(ev.params.gid, { membros: true });
  await enviarTodos(R.rodadaNova(r, ctx), ctx);
});

// Boas-vindas: confirma na hora que a notificação chegou no celular
exports.pushAtivado = onDocumentCreated('users/{uid}/push/{id}', async ev => {
  const s = ev.data && ev.data.data(); if (!s) return;
  if (s.fcm) { if (await enviarFcm(s.fcm, { title: '🔔 Notificações ativadas', body: 'Pronto! É assim que os avisos da pelada vão chegar no seu celular.', tag: 'boas-vindas', url: URL_APP }) === 'morto') await ev.data.ref.delete().catch(() => {}); return; }
  if (!s.endpoint) return;
  await chaves();
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys },
      JSON.stringify({ title: '🔔 Notificações ativadas', body: 'Pronto! É assim que os avisos da pelada vão chegar no seu celular.', tag: 'boas-vindas', url: URL_APP }), { TTL: 3600 });
  } catch (e) { if (e.statusCode === 404 || e.statusCode === 410) await ev.data.ref.delete().catch(() => {}); else logger.warn(e.statusCode, e.body); }
});

// A cada 15 minutos: avisa quem jogou que a avaliação abriu (no término da pelada)
exports.pushAvaliacao = onSchedule({ schedule: 'every 15 minutes', timeZone: 'America/Recife', maxInstances: 1 }, async () => {
  const agora = Date.now(), ontem = new Date(agora - 2 * 864e5).toISOString().slice(0, 10);
  const grupos = await db.collection('grupos').select().get();
  for (const g of grupos.docs) {
    const ps = await g.ref.collection('peladas').where('data', '>=', ontem).get();
    if (ps.empty) continue;
    const cfgS = await g.ref.collection('config').doc('geral').get(), cfg = cfgS.exists ? cfgS.data() : {};
    const abrir = ps.docs.filter(d => R.avalAbriu(d.data(), cfg, agora));
    if (!abrir.length) continue;
    const ctx = await contexto(g.id, { pres: true });
    for (const d of abrir) {
      await d.ref.update({ pushAvalEm: agora }); // marca antes de enviar: nunca avisa duas vezes
      await enviarTodos(R.avisoAval(d.data(), d.id, ctx), ctx);
    }
  }
});

// Cobrança extra nova (caixa/{mês}.extras): avisa quem está na lista
exports.pushCobrancaExtra = onDocumentWritten('grupos/{gid}/caixa/{mes}', async ev => {
  const a = ev.data.before.exists ? ev.data.before.data() : null, b = ev.data.after.exists ? ev.data.after.data() : null;
  if (!b || !b.extras) return;
  const novas = Object.keys(b.extras).filter(k => !((a && a.extras) || {})[k]); if (!novas.length) return;
  const ctx = await contexto(ev.params.gid, { pres: true });
  await enviarTodos(R.extrasNovas(a, b, ctx), ctx);
});

async function cuidarAbertas(g, agora) {
  const ps = await g.ref.collection('peladas').where('status', '==', 'aberta').get();
  const temLista = g.get('marcadas') !== undefined;
  if (ps.empty && temLista && !(g.get('marcadas') || []).length) return; // nada aberto e o grupo já sabe: zero gravação
  const cfgS = await g.ref.collection('config').doc('geral').get(), cfg = cfgS.exists ? cfgS.data() : {};
  const pel = {}; let ctx = null;
  for (const d of ps.docs) {
    const p = d.data();
    pel[d.id] = p;
    const nl = R.lembEncerrar(p, cfg, agora);
    if (nl) {
      await d.ref.update({ lembEnc: agora, lembEncN: nl }); // marca antes de enviar: nunca avisa duas vezes
      if (!ctx) ctx = await contexto(g.id);
      await enviarTodos(R.avisoEncerrar(p, d.id, ctx), ctx);
    }
  }
  const quer = R.abertasResumo(pel, cfg);
  if (!temLista || JSON.stringify(quer) !== JSON.stringify(g.get('marcadas') || [])) await g.ref.update({ marcadas: quer });
}

// A cada 15 minutos: 15 min antes do prazo dos mensalistas, lembra quem ainda não respondeu
exports.pushPrazoMensalistas = onSchedule({ schedule: 'every 15 minutes', timeZone: 'America/Recife', maxInstances: 1 }, async () => {
  const agora = Date.now(), hoje = new Date(agora - 3 * 36e5).toISOString().slice(0, 10);
  const grupos = await db.collection('grupos').select('marcadas').get();
  // pelada esquecida aberta: só lembra os administradores (1 h, 12 h e 3 dias depois do fim); quem encerra é sempre uma pessoa;
  // e mantém no grupo a lista das peladas marcadas (a tela inicial só mostra o 📅 quando o administrador marcou)
  for (const g of grupos.docs) {
    try { await cuidarAbertas(g, agora); } catch (e) { logger.warn('peladas abertas', g.id, e.message); }
  }
  for (const g of grupos.docs) {
    const ps = await g.ref.collection('peladas').where('data', '>=', hoje).get();
    const alvo = ps.docs.filter(d => R.prazoMensChegando(d.data(), agora + 5 * 60e3)); // agenda de 15 em 15: pega a janela
    if (!alvo.length) continue;
    const ctx = await contexto(g.id, { pres: true, jog: true, membros: true });
    for (const d of alvo) { await d.ref.update({ pushMens15: agora }); await enviarTodos(R.lembreteMens(d.data(), d.id, ctx), ctx); }
  }  // aniversários: às 8h (Recife), uma vez por dia, aproveitando esta rotina de 15 em 15 minutos (sem agendamento novo, sem custo)
  const local = new Date(agora - 3 * 36e5);
  if (local.getUTCHours() >= 8) {
    const ref = db.collection('sistema').doc('rotinas');
    const vez = await db.runTransaction(async tx => { const s = await tx.get(ref); if (s.exists && s.data().niver === hoje) return false; tx.set(ref, { niver: hoje }, { merge: true }); return true; });
    if (vez) {
      const lotes = [];
      for (const g of grupos.docs) {
        try { const ctx = await contexto(g.id, { membros: true }), avisos = R.aniversarios(ctx, hoje); if (avisos.length && !(ctx.cfg.pushOff || {}).aniversario) lotes.push({ gid: g.id, avisos, cfg: ctx.cfg }); }
        catch (e) { logger.warn('aniversarios', g.id, e.message); }
      }
      // quem está em dois grupos com o aniversariante recebe um aviso só
      for (const { aviso, cfg } of R.juntarAniversarios(lotes)) {
        try { await enviarTodos([aviso], { cfg }); } catch (e) { logger.warn('aniversarios', e.message); }
      }
    }
  }
});

// Todo dia às 10h: cobrança no dia do vencimento e, se atrasado, no 3º e 5º dia,
// e, na mesma rotina (sem custo de agendamento extra), a nota fiscal da comissão: dia 1º emite o mês anterior
exports.pushCobrancas = onSchedule({ schedule: '0 10 * * *', timeZone: 'America/Recife', maxInstances: 1, memory: '512MiB', timeoutSeconds: 540 }, async () => {
  const hoje = new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
  try { await NFSE.tarefaDiaria(hoje); } catch (e) { logger.error('nota fiscal', e.message); }
  try { await avisarErros(); } catch (e) { logger.error('aviso de erros', e.message); }
  try { await ASSIN.tarefaDiaria(); } catch (e) { logger.error('assinaturas', e.message); }
  const grupos = await db.collection('grupos').select().get();
  for (const g of grupos.docs) {
    try { const ctx = await contexto(g.id, { pres: true, jog: true, pel: true, caixa: true, membros: true }); await enviarTodos(R.avisosCobranca(ctx, hoje), ctx); }
    catch (e) { logger.warn('cobrancas', g.id, e.message); }
  }
});

// A cada 5 minutos: diarista convocado que confirmou e não pagou em 30 minutos perde a vaga para o próximo da fila
exports.pushPrazoPagamento = onSchedule({ schedule: 'every 5 minutes', timeZone: 'America/Recife', maxInstances: 1 }, async () => {
  const agora = Date.now(), hoje = new Date(agora - 3 * 36e5).toISOString().slice(0, 10);
  const grupos = await db.collection('grupos').select().get();
  for (const g of grupos.docs) {
    const ps = await g.ref.collection('peladas').where('data', '>=', hoje).get();
    const comConv = ps.docs.filter(d => { const p = d.data(); return p.conv && Object.keys(p.conv).length && p.status !== 'encerrada'; });
    if (!comConv.length) continue;
    const ctx = await contexto(g.id, { pres: true, jog: true });
    if (!ctx.cfg.mpConectadoEm) continue;
    for (const d of comConv) {
      const p = d.data(), r = R.vencidosConv(p, d.id, ctx, agora); if (!r) continue;
      const up = {}; for (const j of r.venc) { up['expirou.' + j] = agora; up['conv.' + j] = admin.firestore.FieldValue.delete(); up['aprov.' + j] = admin.firestore.FieldValue.delete(); }
      for (const j of r.prox) { up['conv.' + j] = agora; up['aprov.' + j] = agora; }
      await d.ref.update(up); // a convocação do próximo dispara o aviso dele (pushPeladaAtualizada)
      await enviarTodos(R.avisosVencidos(p, d.id, ctx, r), ctx);
    }
  }
});

/* ---------- Nota geral do app e nota sugerida para quem entra num grupo ----------
   Uma vez por dia: junta as notas que cada grupo guarda (grupos/{gid}/notas/atual), descobre a régua de cada grupo
   pelos jogadores que jogam em mais de um, grava a nota geral de cada pessoa (notaGeral/{uid}) e a nota sugerida
   para quem ainda está esperando entrar no elenco (grupos/{gid}/notas/sugestoes). */
const NG = require('./notageral');
async function calcularNotaGeral() {
  const [notas, pres, mem] = await Promise.all([db.collectionGroup('notas').get(), db.collectionGroup('presencas').get(), db.collection('servidor/regua/grupos').get()]);
  const uidDe = {}; // gid → jid → uid
  for (const d of pres.docs) { const gid = d.ref.parent.parent && d.ref.parent.parent.id, jid = d.get('jogador'); if (gid && jid) (uidDe[gid] = uidDe[gid] || {})[jid] = d.id; }
  const obs = [], hoje = {}, guardado = Object.fromEntries(mem.docs.map(d => [d.id, d.get('obs') || '{}']));
  for (const d of notas.docs) {
    if (d.id !== 'atual') continue; const gid = d.ref.parent.parent.id, jog = d.get('jog') || {};
    for (const [jid, x] of Object.entries(jog)) { const u = (uidDe[gid] || {})[jid]; if (!u || x == null || x.ovr == null) continue;
      (hoje[gid] = hoje[gid] || {})[u] = x;
      obs.push({ u, g: gid, kind: x.kind === 'GOL' ? 'GOL' : 'linha', pos: x.pos || 'MEI', ovr: Number(x.ovr) || 0, w: NG.pesoObs(x), crit: x.crit || {} }); }
  }
  const agora = Date.now();
  let bt = db.batch(), n = 0; const flush = async () => { if (n) { await bt.commit(); bt = db.batch(); n = 0; } };
  // pontes que não se perdem: junta as notas guardadas de grupos apagados e de quem saiu do elenco, e guarda as de hoje
  for (const gid of new Set([...Object.keys(hoje), ...Object.keys(guardado)])) {
    const antes = JSON.parse(guardado[gid] || '{}'), fica = NG.guardar(hoje[gid], antes);
    for (const [u, x] of Object.entries(fica)) if (!(hoje[gid] || {})[u]) obs.push({ u, g: gid, kind: x.kind, pos: x.pos, ovr: x.ovr, w: NG.pesoObs(x), crit: x.crit });
    const txt = JSON.stringify(fica); if (Object.keys(fica).length && txt !== guardado[gid]) { bt.set(db.doc('servidor/regua/grupos/' + gid), { obs: txt, uids: Object.keys(fica), em: agora }); if (++n >= 400) await flush(); }
  }
  const { porPessoa, gen } = NG.notasGerais(obs);
  for (const [u, r] of Object.entries(porPessoa)) { bt.set(db.doc('notaGeral/' + u), { ovr: r.ovr, kind: r.kind, pos: r.pos, crit: r.crit, grupos: r.grupos, pontes: r.pontes, fid: r.fid, em: agora }); if (++n >= 400) await flush(); }
  await flush();
  await db.doc('servidor/notaGeral').set({ gen, em: agora, pessoas: Object.keys(porPessoa).length, grupos: Object.keys(gen).length });
  // sugestões para quem está pendente (entrou no grupo e ainda não está no elenco)
  const membros = await db.collectionGroup('membros').get(), porGrupo = {};
  for (const d of membros.docs) { const gid = d.ref.parent.parent.id, u = d.id; if ((uidDe[gid] || {}) && Object.values(uidDe[gid] || {}).includes(u)) continue;
    const p = porPessoa[u]; if (!p) continue; (porGrupo[gid] = porGrupo[gid] || []).push(u); }
  for (const [gid, us] of Object.entries(porGrupo)) {
    const users = await Promise.all(us.map(u => db.doc('users/' + u).get())); const sg = {};
    us.forEach((u, i) => { if (users[i].exists && users[i].get('compartilharNota') === false) return; sg[u] = NG.sugestao(porPessoa[u], gen[gid]); });
    await db.doc(`grupos/${gid}/notas/sugestoes`).set(sg);
  }
  logger.info('nota geral', { pessoas: Object.keys(porPessoa).length, grupos: Object.keys(gen).length });
}
exports.notaGeralDiaria = onSchedule({ schedule: '30 4 * * *', timeZone: 'America/Recife', maxInstances: 1, memory: '512MiB', timeoutSeconds: 540 }, async () => {
  await require('./carta').limparVencidas(db, Date.now(), 500).catch(e => logger.warn('cartas da resenha vencidas', e.message));   // apelido e foto somem em 30 dias
  await calcularNotaGeral();
  // uma vez só: acerta a carta de todo mundo com as peladas antigas (depois, cada pelada atualiza sozinha)
  const ref = db.doc('servidor/cartas'); if (((await ref.get()).data() || {}).v === 2) return;
  for (const g of (await db.collection('grupos').select().get()).docs) try { await ESTAT.atualizar(g.id); } catch (e) { logger.warn('carta', g.id, e.message); }
  await ref.set({ v: 2, em: Date.now() });
});
// alguém entrou num grupo: já deixa a nota sugerida pronta para o administrador
exports.sugestaoMembro = onDocumentCreated('grupos/{gid}/membros/{uid}', async ev => {
  const { gid, uid } = ev.params;
  const [ng, user, cal] = await Promise.all([db.doc('notaGeral/' + uid).get(), db.doc('users/' + uid).get(), db.doc('servidor/notaGeral').get()]);
  if (!ng.exists || (user.exists && user.get('compartilharNota') === false)) return;
  const gen = ((cal.exists && cal.get('gen')) || {})[gid] || 0, p = ng.data();
  await db.doc(`grupos/${gid}/notas/sugestoes`).set({ [uid]: NG.sugestao({ ovr: p.ovr, crit: p.crit, grupos: p.grupos }, gen) }, { merge: true });
});
exports.notaGeralAgora = onRequest({ cors: true, maxInstances: 1, memory: '512MiB', timeoutSeconds: 300 }, async (req, res) => {
  // só o dono do app: recalcula na hora (botão no Painel do dono)
  try { const t = String(req.get('Authorization') || '').replace(/^Bearer /, ''); const u = await admin.auth().verifyIdToken(t);
    const plat = (await db.doc('servidor/plataforma').get()).data() || {}; if (!(plat.emails || []).map(x => String(x).toLowerCase()).includes(String(u.email || '').toLowerCase())) return res.status(403).json({ erro: 'Só o dono do app.' });
    await calcularNotaGeral(); const r = (await db.doc('servidor/notaGeral').get()).data() || {}; res.json({ ok: true, pessoas: r.pessoas || 0, grupos: r.grupos || 0 });
  } catch (e) { logger.error(e); res.status(500).json({ erro: 'Não deu certo.' }); }
});
