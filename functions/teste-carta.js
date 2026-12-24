// Teste da Carta da Resenha: node functions/teste-carta.js (banco de mentira, não toca no servidor)
const assert = require('assert'), { criarServico, limpo, medias } = require('./carta');
function bancoFalso() {
  const M = new Map(), c = x => structuredClone(x);
  const ref = p => ({ p, get: async () => ({ exists: M.has(p), data: () => c(M.get(p)) }), create: async d => { if (M.has(p)) throw Error('já existe'); M.set(p, c(d)); }, delete: async () => M.delete(p) });
  let fila = Promise.resolve();
  return { M, doc: ref,
    collection: col => ({ where: (k, _, v) => ({ limit: n => ({ get: async () => ({ docs: [...M].filter(([p, d]) => p.startsWith(col + '/') && d[k] < v).slice(0, n).map(([p]) => ({ ref: ref(p) })) }) }) }) }),
    runTransaction: f => (fila = fila.catch(() => {}).then(() => f({ get: r => r.get(), update: (r, d) => M.set(r.p, { ...M.get(r.p), ...c(d) }) }))) };
}
module.exports = { bancoFalso };
if (require.main === module) (async () => {
  const q = n => 'celular-de-teste-' + n; let t = 1e12; const db = bancoFalso(), s = criarServico(db, () => t), f = (b, ip = '1') => s.atender(b, ip);
  let r = await f({ acao: 'criar', quem: q(0), nome: '  Zé <b>Gol</b> @x  ', pos: 'GOL' }); const id = r.corpo.id;
  assert.equal(r.http, 200); assert.equal(r.corpo.nome, 'Zé bGolb x'); assert(r.corpo.minha && !r.corpo.pronta);
  assert(!JSON.stringify([...db.M]).includes(q(0)), 'o código do celular não pode ir para o banco');
  assert.equal((await f({ acao: 'votar', quem: q(0), id, notas: [1, 1, 1, 1, 1] })).http, 403);
  for (const n of [[1, 2, 3, 4], [1, 2, 3, 4, 11], [1, 2, 3, 4, '5'], [1, 2, 3, 4, 1.5], null]) assert.equal((await f({ acao: 'votar', quem: q(1), id, notas: n })).http, 400);
  r = await f({ acao: 'votar', quem: q(1), id, notas: [5, 0, 10, 4, 7] }); assert.equal(r.corpo.n, 1); assert.equal(r.corpo.notas, null);
  r = await f({ acao: 'votar', quem: q(1), id, notas: [9, 9, 9, 9, 9] }); assert.equal(r.corpo.n, 1, 'mesmo celular não vota duas vezes');
  // três chegando juntos: só dois entram e só um "fechou"
  const v = await Promise.all([2, 3, 4].map(i => f({ acao: 'votar', quem: q(i), id, notas: [5, 0, 10, 4, 7] })));
  assert.equal(v.filter(x => x.corpo.fechei).length, 1); assert.equal(db.M.get('cartas/' + id).votos.length, 3);
  r = await f({ acao: 'ver', quem: q(9), id }); assert.deepEqual(r.corpo.notas, [50, 0, 99, 40, 70]); assert(!('votos' in r.corpo) && !('dono' in r.corpo));
  for (const b of [null, {}, { acao: 'constructor', quem: q(1) }, { acao: 'ver', id }, { acao: 'criar', quem: q(1), nome: '', pos: 'GOL' }, { acao: 'criar', quem: q(1), nome: 'a', pos: 'X' }]) assert.equal((await f(b)).http, 400);
  assert.equal((await f({ acao: 'ver', quem: q(1), id: '../users/x' })).http, 404);
  t += 31 * 864e5; assert.equal((await f({ acao: 'ver', quem: q(1), id })).http, 404);
  await f({ acao: 'criar', quem: q(1), nome: 'Novo', pos: 'ATA' }); assert(!db.M.has('cartas/' + id), 'a vencida é apagada');
  let u; for (let i = 0; i < 45; i++) u = await f({ acao: 'criar', quem: q(1), nome: 'A', pos: 'ATA' }, '7'); assert.equal(u.http, 429);
  assert.equal((await f({ acao: 'criar', quem: q(1), nome: 'A', pos: 'ATA' }, '8')).http, 200);
  assert.equal(limpo('site.com.br/xyz'), 'site. com. brx'); assert.deepEqual(medias([{ n: [4, 5, 10, 0, 1] }]), [40, 50, 99, 0, 10]);
  console.log('Carta da Resenha: tudo certo');
})().catch(e => { console.error(e); process.exit(1); });
