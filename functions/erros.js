/* Pelota FC · entrega dos erros do app para o "corretor de erros" (pedido do Felipe, 02/12/2026).
   Um repositório PRIVADO do GitHub (PeladaFC/pelota-erros) busca, uma vez por dia, os erros novos aqui; depois
   uma tarefa programada do Claude lê esses erros, corrige na versão de teste e manda um resumo para o Felipe aprovar.
   Quem pode chamar: só a conta "github-erros" do Google, entrando pelo GitHub daquele repositório
   (configurar-erros.sh). Essa conta não tem acesso nenhum ao banco: só a esta função, que entrega
   os erros SEM quem foi (sem uid, nome, e-mail ou telefone). */
'use strict';

const CONTA = 'github-erros@pelada-fc-990d6.iam.gserviceaccount.com';
const CAMPOS = ['msg', 'stack', 'chave', 'cod', 'tela', 'acao', 'origem', 'versao', 'aparelho', 'telaPx', 'pwa', 'em'];

// tira do texto qualquer coisa com cara de e-mail ou telefone, por garantia
const limpar = v => typeof v === 'string' ? v.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[e-mail]').replace(/\+?\d[\d ()-]{9,}\d/g, '[número]') : v;

function resumir(docs) {
  const G = {};
  for (const d of docs) {
    const k = d.chave || d.msg || '?';
    const g = G[k] = G[k] || { chave: k, vezes: 0, pessoas: new Set(), primeiro: d.em, ultimo: d.em, exemplo: null, telas: {}, acoes: {}, versoes: {} };
    g.vezes++; if (d.uid) g.pessoas.add(d.uid);
    if (d.em < g.primeiro) g.primeiro = d.em;
    if (!g.exemplo || d.em >= g.ultimo) { g.ultimo = d.em; const ex = {}; CAMPOS.forEach(c => { if (d[c] != null) ex[c] = limpar(d[c]); }); g.exemplo = ex; }
    if (d.tela) g.telas[d.tela] = (g.telas[d.tela] || 0) + 1;
    if (d.acao) g.acoes[d.acao] = (g.acoes[d.acao] || 0) + 1;
    if (d.versao) g.versoes[d.versao] = (g.versoes[d.versao] || 0) + 1;
  }
  return Object.values(G).map(g => ({ ...g, pessoas: g.pessoas.size })).sort((a, b) => b.vezes - a.vezes);
}

module.exports = db => {
  const { onRequest } = require('firebase-functions/v2/https');
  const logger = require('firebase-functions/logger');
  const errosExport = onRequest({ maxInstances: 1 }, async (req, res) => {
    try {
      const t = String(req.get('Authorization') || '').replace(/^Bearer /, '');
      const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(t));
      const info = await r.json().catch(() => ({}));
      if (!r.ok || info.email !== CONTA || String(info.email_verified) !== 'true' || !String(info.aud || '').includes('errosExport')) { res.status(403).json({ erro: 'sem acesso' }); return; }
      const desde = Math.max(Number(req.query.desde || (req.body || {}).desde) || 0, Date.now() - 90 * 864e5);
      const q = await db.collection('erros').where('em', '>', desde).orderBy('em', 'desc').limit(1000).get();
      res.json({ ok: true, ate: Date.now(), desde, total: q.size, tipos: resumir(q.docs.map(x => x.data())) });
    } catch (e) { logger.error('errosExport', e.message); res.status(500).json({ erro: 'falhou' }); }
  });
  return { errosExport };
};
module.exports.resumir = resumir;
