/* Pelota FC · Carta da Resenha (brincadeira de divulgação, pedido do Felipe, 24/12/2026): https://pelotafc.com.br/carta/
   Sem login: a pessoa cria a carta, 3 amigos dão as notas pelo link e a carta abre. NÃO é a nota oficial do app.
   - Guarda em cartas/{id}: apelido, posição e as notas. A foto NUNCA vem para cá (fica no celular de quem escolheu).
   - O app e o site não leem o banco direto (as regras bloqueiam `cartas`); tudo passa por aqui.
   - Travas: 3 notas fecham a carta; 1 nota por celular; quem criou não vota; limite por conexão e por hora (na memória, o
     endereço da pessoa não é gravado); no máximo 2 instâncias. A carta vence em 30 dias e é apagada sozinha. */
'use strict';
const crypto = require('crypto');
const PRECISA = 3, DIAS = 30, HORA = 3600000;
const POSICOES = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'];
const LIMITE = { criar: 40, votar: 200, ver: 1500 };   // por conexão, por hora (várias pessoas da mesma operadora dividem o endereço)
const TETO = { criar: 600, votar: 2500, ver: 20000 };  // da página inteira, por hora, em cada instância: segura o custo
const AB = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const novoId = () => Array.from(crypto.randomBytes(10), b => AB[b % AB.length]).join('');
const marca = (id, quem) => crypto.createHash('sha256').update(id + '|' + quem).digest('hex').slice(0, 20);
// apelido: letras, números, espaço e . - ' (sem link, sem arroba)
const limpo = n => String(n == null ? '' : n).normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\.(?=\S)/g, '. ').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const notasOk = v => Array.isArray(v) && v.length === 5 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 10);
const quemOk = q => typeof q === 'string' && /^[\w-]{16,64}$/.test(q);
const idOk = i => typeof i === 'string' && /^[A-Za-z0-9]{10}$/.test(i);
// nota fiel: cada estrela vale 10; 10 estrelas = 99
const medias = vs => [0, 1, 2, 3, 4].map(k => Math.min(99, Math.round(vs.reduce((t, v) => t + v.n[k], 0) / vs.length * 10)));

function criarServico(db, agora = Date.now) {
  let janela = 0, conta = new Map(), geral = {};
  function passou(acao, ip) {
    const h = Math.floor(agora() / HORA); if (h !== janela) { janela = h; conta = new Map(); geral = {}; }
    const k = acao + '|' + ip, n = (conta.get(k) || 0) + 1, g = (geral[acao] || 0) + 1;
    if (n > LIMITE[acao] || g > TETO[acao]) return true;
    conta.set(k, n); geral[acao] = g; return false;
  }
  const mostra = (id, d, quem) => {
    const n = d.votos.length, pronta = n >= PRECISA, eu = quemOk(quem) ? marca(id, quem) : '';
    return { id, nome: d.nome, pos: d.pos, n, precisa: PRECISA, pronta, minha: !!eu && d.dono === eu, votei: !!eu && d.votos.some(v => v.q === eu), notas: pronta ? medias(d.votos) : null };
  };
  const ok = corpo => ({ http: 200, corpo }), erro = (http, e) => ({ http, corpo: { erro: e } });
  async function limpar() {
    const q = await db.collection('cartas').where('venceEm', '<', agora()).limit(5).get();
    await Promise.all(q.docs.map(x => x.ref.delete()));
  }
  async function atender(b, ip) {
    b = b && typeof b === 'object' ? b : {};
    if (!Object.hasOwn(LIMITE, b.acao)) return erro(400, 'pedido');
    if (!quemOk(b.quem)) return erro(400, 'pedido');
    if (passou(b.acao, String(ip || ''))) return erro(429, 'muitas');
    if (b.acao === 'criar') {
      const nome = limpo(b.nome); if (!nome || !POSICOES.includes(b.pos)) return erro(400, 'dados');
      const id = novoId(), d = { nome, pos: b.pos, dono: marca(id, b.quem), votos: [], em: agora(), venceEm: agora() + DIAS * 24 * HORA };
      await db.doc('cartas/' + id).create(d);
      await limpar().catch(() => {});
      return ok(mostra(id, d, b.quem));
    }
    if (!idOk(b.id)) return erro(404, 'sumiu');
    const ref = db.doc('cartas/' + b.id);
    if (b.acao === 'ver') {
      const s = await ref.get(); if (!s.exists || s.data().venceEm < agora()) return erro(404, 'sumiu');
      return ok(mostra(b.id, s.data(), b.quem));
    }
    if (!notasOk(b.notas)) return erro(400, 'dados');
    return db.runTransaction(async tx => {
      const s = await tx.get(ref); if (!s.exists || s.data().venceEm < agora()) return erro(404, 'sumiu');
      const d = s.data(), q = marca(b.id, b.quem);
      if (d.dono === q) return erro(403, 'dono');
      if (d.votos.some(v => v.q === q) || d.votos.length >= PRECISA) return ok(mostra(b.id, d, b.quem));   // já votou ou já fechou: só mostra
      const votos = [...d.votos, { q, n: b.notas }]; tx.update(ref, { votos });
      return ok({ ...mostra(b.id, { ...d, votos }, b.quem), fechei: votos.length === PRECISA });
    });
  }
  return { atender };
}

module.exports = db => {
  const { onRequest } = require('firebase-functions/v2/https');
  const logger = require('firebase-functions/logger');
  const sv = criarServico(db);
  const cartaResenha = onRequest({ cors: ['https://pelotafc.com.br', 'https://www.pelotafc.com.br', /^https:\/\/pelada-fc-990d6(--[\w-]+)?\.web\.app$/], maxInstances: 2 }, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }
    try { const r = await sv.atender(req.body, req.ip); res.status(r.http).json(r.corpo); }
    catch (e) { logger.error('cartaResenha', e.message); res.status(500).json({ erro: 'servidor' }); }
  });
  return { cartaResenha };
};
module.exports.criarServico = criarServico;
module.exports.limpo = limpo;
module.exports.medias = medias;
