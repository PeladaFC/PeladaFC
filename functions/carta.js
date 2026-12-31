/* Pelota FC · Carta da Resenha (brincadeira de divulgação, pedido do Felipe, 24/12/2026): https://pelotafc.com.br/carta/
   Sem login: a pessoa cria a carta, 3 amigos dão as notas pelo link e a carta abre. NÃO é a nota oficial do app.
   - Guarda em cartas/{id}: apelido, posição, as notas e a foto (pequena, só JPEG). Os amigos veem a foto (decisão dele, 24/12):
     quem cria e manda o link escolhe para quem mostrar. Só abre com o link; o dono pode apagar na hora (`apagar`).
   - O app e o site não leem o banco direto (as regras bloqueiam `cartas`); tudo passa por aqui.
   - Travas: 3 notas fecham a carta; 1 nota por celular; quem criou não vota; limite por conexão e por hora (na memória, o
     endereço da pessoa não é gravado); no máximo 2 instâncias. Só o dono vê a carta
     pronta e o apelido de quem avaliou (decisão dele, 24/12, 13h18). A carta vence em 30 dias e é apagada de verdade:
     na madrugada (notaGeralDiaria, em index.js) e também quando alguém cria ou tenta abrir uma vencida. */
'use strict';
const crypto = require('crypto');
const PRECISA = 3, DIAS = 30, HORA = 3600000;
const POSICOES = ['GOL', 'ZAG', 'LAT', 'VOL', 'MEI', 'ATA'];
const LIMITE = { criar: 40, votar: 200, ver: 1500, apagar: 60, foto: 60 };   // por conexão, por hora (várias pessoas da mesma operadora dividem o endereço)
const TETO = { criar: 600, votar: 2500, ver: 20000, apagar: 600, foto: 600 };  // da página inteira, por hora, em cada instância: segura o custo
const AB = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const novoId = () => Array.from(crypto.randomBytes(10), b => AB[b % AB.length]).join('');
const marca = (id, quem) => crypto.createHash('sha256').update(id + '|' + quem).digest('hex').slice(0, 20);
// apelido: letras, números, espaço e . - ' (sem link, sem arroba)
const limpo = n => String(n == null ? '' : n).normalize('NFC').replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\.(?=\S)/g, '. ').replace(/\s+/g, ' ').trim().slice(0, 14).trim();
const notasOk = v => Array.isArray(v) && v.length === 5 && v.every(x => Number.isInteger(x) && x >= 0 && x <= 10);
const quemOk = q => typeof q === 'string' && /^[\w-]{16,64}$/.test(q);
// foto: JPEG de verdade (começa com FF D8 FF), até ~110 KB; o celular já manda reduzida e sem os dados escondidos da câmera
const MAX_FOTO = 150000;
const fotoOk = f => typeof f === 'string' && f.length <= MAX_FOTO && f.length % 4 === 0 && f.startsWith('/9j/') && /^[A-Za-z0-9+/]+={0,2}$/.test(f);
const idOk = i => typeof i === 'string' && /^[A-Za-z0-9]{10}$/.test(i);
// nota fiel: cada estrela vale 10; 10 estrelas = 99
const medias = vs => [0, 1, 2, 3, 4].map(k => Math.min(99, Math.round(vs.reduce((t, v) => t + v.n[k], 0) / vs.length * 10)));

async function limparVencidas(db, agora = Date.now(), max = 5) {
  const q = await db.collection('cartas').where('venceEm', '<', agora).limit(max).get();
  await Promise.all(q.docs.map(x => x.ref.delete())); return q.docs.length;
}

function criarServico(db, agora = Date.now) {
  let janela = 0, conta = new Map(), geral = {};
  function passou(acao, ip) {
    const h = Math.floor(agora() / HORA); if (h !== janela) { janela = h; conta = new Map(); geral = {}; }
    const k = acao + '|' + ip, n = (conta.get(k) || 0) + 1, g = (geral[acao] || 0) + 1;
    if (n > LIMITE[acao] || g > TETO[acao]) return true;
    conta.set(k, n); geral[acao] = g; return false;
  }
  // dono: o celular que criou, ou quem tem a chave do link secreto (para abrir em outro navegador)
  const ehDono = (id, d, b) => d.dono === marca(id, b.quem) || (!!d.chave && quemOk(b.chave) && d.chave === marca(id, 'chave|' + b.chave));
  // só o dono recebe as notas e o apelido de quem avaliou (nunca quem deu qual nota); os outros só sabem se já fechou
  const mostra = (id, d, b) => {
    const n = d.votos.length, pronta = n >= PRECISA, minha = ehDono(id, d, b), eu = marca(id, b.quem);
    return { id, nome: d.nome, pos: d.pos, n, precisa: PRECISA, pronta, minha, votei: d.votos.some(v => v.q === eu),
      ...(minha ? { notas: pronta ? medias(d.votos) : null, quemAvaliou: d.votos.map(v => v.a || '') } : {}) };
  };
  const ok = corpo => ({ http: 200, corpo }), erro = (http, e) => ({ http, corpo: { erro: e } });
  async function atender(b, ip) {
    b = b && typeof b === 'object' ? b : {};
    if (!Object.hasOwn(LIMITE, b.acao)) return erro(400, 'pedido');
    if (!quemOk(b.quem)) return erro(400, 'pedido');
    if (passou(b.acao, String(ip || ''))) return erro(429, 'muitas');
    if (b.acao === 'criar') {
      const nome = limpo(b.nome); if (!nome || !POSICOES.includes(b.pos)) return erro(400, 'dados'); if (!fotoOk(b.foto)) return erro(400, 'foto');
      const id = novoId(), d = { nome, pos: b.pos, foto: b.foto, dono: marca(id, b.quem), ...(quemOk(b.chave) ? { chave: marca(id, 'chave|' + b.chave) } : {}), votos: [], em: agora(), venceEm: agora() + DIAS * 24 * HORA };
      await db.doc('cartas/' + id).create(d);
      await limparVencidas(db, agora()).catch(() => {});
      return ok(mostra(id, d, b));
    }
    if (!idOk(b.id)) return erro(404, 'sumiu');
    const ref = db.doc('cartas/' + b.id);
    if (b.acao === 'ver') {
      const s = await ref.get(), d = s.exists && s.data(); if (!d) return erro(404, 'sumiu');
      if (d.venceEm < agora()) { await ref.delete().catch(() => {}); return erro(404, 'sumiu'); }
      const v = mostra(b.id, d, b);
      return ok({ ...v, ...(b.comFoto === true && (v.minha || !v.pronta) ? { foto: d.foto || '' } : {}) });   // a tela que fica olhando não pede a foto de novo
    }
    if (b.acao === 'foto') {   // o dono ajustou ou trocou a foto depois de criar
      if (!fotoOk(b.foto)) return erro(400, 'foto');
      const s = await ref.get(); if (!s.exists || s.data().venceEm < agora()) return erro(404, 'sumiu');
      if (!ehDono(b.id, s.data(), b)) return erro(403, 'outro');
      await ref.update({ foto: b.foto }); return ok({ trocada: true });
    }
    if (b.acao === 'apagar') {
      const s = await ref.get(); if (!s.exists) return ok({ apagada: true });
      if (!ehDono(b.id, s.data(), b)) return erro(403, 'outro');
      await ref.delete(); return ok({ apagada: true });
    }
    if (!notasOk(b.notas)) return erro(400, 'dados');
    const apelido = limpo(b.apelido); if (!apelido) return erro(400, 'apelido');
    return db.runTransaction(async tx => {
      const s = await tx.get(ref); if (!s.exists || s.data().venceEm < agora()) return erro(404, 'sumiu');
      const d = s.data(), q = marca(b.id, b.quem);
      if (ehDono(b.id, d, b)) return erro(403, 'dono');
      if (d.votos.some(v => v.q === q) || d.votos.length >= PRECISA) return ok(mostra(b.id, d, b));   // já votou ou já fechou: só mostra
      const votos = [...d.votos, { q, a: apelido, n: b.notas }]; tx.update(ref, { votos });
      return ok({ ...mostra(b.id, { ...d, votos }, b), fechei: votos.length === PRECISA });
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
module.exports.limparVencidas = limparVencidas;
module.exports.limpo = limpo;
module.exports.medias = medias;
