/* Pelota FC · e-mail de trocar a senha com a cara do app (pedido do Felipe, 17/12/2026; igual ao Turma em Dia).
   - O link é gerado pelo Firebase; o e-mail é montado aqui e sai pelo Resend (resend.com), como Pelota FC.
   - A chave fica em servidor/email { chave, de } (configurar-email.sh), que o app não consegue ler.
   - Sem a chave, com o Resend fora do ar ou acima do limite do dia, responde { semEnvio: true } e o app usa o
     e-mail padrão do Firebase: a pessoa nunca fica sem o link.
   - Não conta se o e-mail tem conta ou não (a resposta é a mesma). */
'use strict';
const SITE = 'https://pelotafc.com.br';
const DE = 'Pelota FC <ajuda@pelotafc.com.br>';                 // nada de "nao-responda": os filtros confiam menos
const RESPOSTA = 'contato@grupokssolucoes.com.br';               // quem responder o e-mail cai aqui
const remetente = de => de && !/nao-responda@/i.test(de) ? de : DE;   // a configuração antiga guardava o nao-responda
const MAX_DIA = 60;   // a conta do Resend é dividida com o Turma em Dia (100 por dia no plano grátis)
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const primeiro = n => String(n || '').trim().split(/\s+/)[0] || '';
const emailOk = e => /^[^\s@\/]+@[^\s@\/]+\.[^\s@\/]+$/.test(e) && e.length <= 120;
const idDe = e => require('crypto').createHash('sha256').update(e).digest('hex').slice(0, 40);
// o mesmo link, no endereço do Pelota (o Firebase Hosting abre /__/auth/ no domínio próprio)
const noNossoSite = l => String(l).replace(/^https:\/\/[^/]+\/__\/auth\//, SITE + '/__/auth/');

function montarSenha({ nome, link }) {
  const ola = `Olá${primeiro(nome) ? ', ' + primeiro(nome) : ''}!`, L = esc(link), F = 'Arial,Helvetica,sans-serif';
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Crie uma senha nova</title></head>
<body style="margin:0;padding:0;background:#FBF6E9">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#FBF6E9"><tr><td align="center" style="padding:24px 12px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;overflow:hidden">
      <tr><td style="background:#0F4D27;border-bottom:4px solid #F2C12E;padding:18px 28px">
        <table role="presentation" cellpadding="0" cellspacing="0"><tr>
          <td><img src="${SITE}/icon-192.png" width="40" height="40" alt="" style="display:block;border-radius:9px"></td>
          <td style="padding-left:12px;font:italic 800 21px/1 ${F};color:#ffffff">PELOTA FC</td>
        </tr></table>
      </td></tr>
      <tr><td style="padding:28px 28px 6px;font:400 16px/1.55 ${F};color:#1D2A20">
        <p style="margin:0 0 6px;color:#5C675E">${esc(ola)}</p>
        <h1 style="margin:0 0 14px;font:800 25px/1.2 ${F};color:#0F4D27">Crie uma senha nova</h1>
        <p style="margin:0 0 12px">Recebemos um pedido para trocar a senha da sua conta no Pelota FC.</p>
        <p style="margin:0">Toque no botão, escolha a senha nova e depois entre no app com ela.</p>
      </td></tr>
      <tr><td align="center" style="padding:20px 28px 10px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#0F4D27" style="border-radius:12px">
          <a href="${L}" target="_blank" style="display:block;padding:17px 20px;font:800 17px/1.2 ${F};color:#ffffff;text-decoration:none;border-radius:12px">Escolher senha nova</a>
        </td></tr></table>
      </td></tr>
      <tr><td style="padding:12px 28px 26px;font:400 13px/1.55 ${F};color:#5C675E">
        <p style="margin:0 0 10px">O link vale por 1 hora e só funciona uma vez.</p>
        <p style="margin:0 0 10px">Se não foi você que pediu, ignore este e-mail. A sua senha atual continua valendo.</p>
        <p style="margin:0">O botão não abriu? <a href="${L}" style="color:#0F4D27">Toque aqui</a>.</p>
      </td></tr>
      <tr><td style="background:#F3ECD8;padding:16px 28px;font:400 12px/1.5 ${F};color:#5C675E">
        Pelota FC · presença, times e caixa da sua pelada<br><a href="${SITE}" style="color:#5C675E">pelotafc.com.br</a>
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;
  const txt = [ola, '', 'Recebemos um pedido para trocar a senha da sua conta no Pelota FC.', 'Abra o link, escolha a senha nova e depois entre no app com ela:', '', link, '', 'O link vale por 1 hora e só funciona uma vez.', 'Se não foi você que pediu, ignore este e-mail. A sua senha atual continua valendo.', '', 'Pelota FC · pelotafc.com.br'].join('\n');
  return { assunto: 'Crie uma senha nova para o Pelota FC', html, txt };
}

module.exports = (db, op = {}) => {
  const { onRequest } = require('firebase-functions/v2/https');
  const logger = require('firebase-functions/logger');
  const auth = () => op.auth || require('firebase-admin').auth();
  const enviar = op.enviar || (async (cfg, m) => {
    const r = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { Authorization: 'Bearer ' + cfg.chave, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: remetente(cfg.de), reply_to: cfg.responder || RESPOSTA, to: [m.para], subject: m.assunto, html: m.html, text: m.txt }) });
    if (!r.ok) throw new Error('Resend ' + r.status);
  });
  // devolve { http, corpo }
  async function pedirSenha(entrada, agora = Date.now()) {
    const email = String(entrada || '').trim().toLowerCase();
    if (!emailOk(email)) return { http: 400, corpo: { erro: 'Digite um e-mail válido.' } };
    const c = await db.doc('servidor/email').get(), cfg = c.exists ? c.data() : null;
    if (!cfg || !cfg.chave) return { http: 200, corpo: { semEnvio: true } };
    // um pedido por minuto para cada e-mail e no máximo MAX_DIA por dia no app inteiro
    const dia = new Date(agora - 3 * 36e5).toISOString().slice(0, 10);
    const rP = db.doc('servidor/limites/senha/' + idDe(email)), rD = db.doc('servidor/limites/senhaDia/' + dia);
    const lim = await db.runTransaction(async tx => {
      const p = await tx.get(rP), d = await tx.get(rD), n = (d.exists && d.data().n) || 0;
      if (p.exists && agora - (p.data().em || 0) < 60e3) return 'espera';
      if (n >= MAX_DIA) return 'cheio';
      tx.set(rP, { em: agora }); tx.set(rD, { n: n + 1 }); return 'ok';
    });
    if (lim === 'espera') return { http: 429, corpo: { erro: 'Já mandamos agora há pouco. Espere um minuto e tente de novo.' } };
    if (lim === 'cheio') return { http: 200, corpo: { semEnvio: true } };
    let pessoa; try { pessoa = await auth().getUserByEmail(email); } catch (e) { if (e.code === 'auth/user-not-found') return { http: 200, corpo: { ok: true } }; throw e; }
    const m = montarSenha({ nome: pessoa.displayName, link: noNossoSite(await auth().generatePasswordResetLink(email)) });
    await enviar(cfg, { para: email, ...m });
    return { http: 200, corpo: { ok: true } };
  }
  const mandarSenha = onRequest({ cors: true, maxInstances: 3 }, async (req, res) => {
    if (req.method !== 'POST') { res.status(405).json({ erro: 'Use POST.' }); return; }
    try { const r = await pedirSenha((req.body || {}).email); res.status(r.http).json(r.corpo); }
    catch (e) { logger.error('mandarSenha', e.message); res.json({ semEnvio: true }); }   // o app manda pelo Firebase
  });
  const partes = { mandarSenha };
  Object.defineProperty(partes, 'interno', { value: { pedirSenha }, enumerable: false });
  return partes;
};
module.exports.montarSenha = montarSenha;
module.exports.noNossoSite = noNossoSite;
module.exports.remetente = remetente;
