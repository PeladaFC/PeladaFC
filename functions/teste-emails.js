// node teste-emails.js : e-mail de trocar a senha (sem internet, sem enviar nada)
const assert = require('assert');
const S = new Map(), snap = p => ({ exists: S.has(p), data: () => S.get(p) }), doc = p => ({ p, get: async () => snap(p) });
const db = { doc, runTransaction: f => f({ get: async r => snap(r.p), set: (r, d) => S.set(r.p, d) }) };
const ENV = []; let falha = false;
const auth = { getUserByEmail: async e => { if (e !== 'ana@x.com') throw Object.assign(new Error('x'), { code: 'auth/user-not-found' }); return { displayName: 'Ana <b>' }; },
  generatePasswordResetLink: async () => 'https://pelada-fc-990d6.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=abc&lang=pt' };
const EM = require('./emails'), { pedirSenha } = EM(db, { auth, enviar: async (c, m) => { if (falha) throw new Error('fora'); ENV.push(m); } }).interno;
(async () => {
  const t0 = Date.parse('2026-12-18T12:00:00Z');
  assert.strictEqual((await pedirSenha('nada', t0)).http, 400);
  assert.deepStrictEqual((await pedirSenha('ana@x.com', t0)).corpo, { semEnvio: true });         // sem a chave: Firebase
  S.set('servidor/email', { chave: 're_x' });
  assert.deepStrictEqual((await pedirSenha(' ANA@x.com ', t0)).corpo, { ok: true }); assert.strictEqual(ENV.length, 1);
  assert.match(ENV[0].html, /https:\/\/pelotafc\.com\.br\/__\/auth\/action\?mode=resetPassword&amp;oobCode=abc/); assert.ok(!/firebaseapp|<b>/.test(ENV[0].html)); assert.match(ENV[0].txt, /Olá, Ana!/);
  assert.strictEqual((await pedirSenha('ana@x.com', t0 + 5e3)).http, 429);
  assert.deepStrictEqual((await pedirSenha('naotem@x.com', t0)).corpo, { ok: true }); assert.strictEqual(ENV.length, 1);   // não conta que não existe
  falha = true; await assert.rejects(pedirSenha('ana@x.com', t0 + 70e3)); falha = false;
  S.set('servidor/limites/senhaDia/2026-12-18', { n: 60 });
  assert.deepStrictEqual((await pedirSenha('ana@x.com', t0 + 200e3)).corpo, { semEnvio: true });
  assert.strictEqual(EM.remetente('Pelota FC <nao-responda@pelotafc.com.br>'), 'Pelota FC <ajuda@pelotafc.com.br>'); assert.strictEqual(EM.remetente(), 'Pelota FC <ajuda@pelotafc.com.br>');
  console.log('e-mail de senha: ok');
})().catch(e => { console.error(e); process.exit(1); });
