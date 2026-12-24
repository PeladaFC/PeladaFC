// Teste da Carta da Resenha: node functions/teste-carta.js (banco de mentira, não toca no servidor)
const assert = require('assert'), { criarServico, limpo, medias, limparVencidas } = require('./carta');
function bancoFalso() {
  const M = new Map(), c = x => structuredClone(x);
  const ref = p => ({ p, get: async () => ({ exists: M.has(p), data: () => c(M.get(p)) }), create: async d => { if (M.has(p)) throw Error('já existe'); M.set(p, c(d)); }, delete: async () => M.delete(p), update: async d => { if (!M.has(p)) throw Error('não existe'); M.set(p, { ...M.get(p), ...c(d) }); } });
  let fila = Promise.resolve();
  return { M, doc: ref,
    collection: col => ({ where: (k, _, v) => ({ limit: n => ({ get: async () => ({ docs: [...M].filter(([p, d]) => p.startsWith(col + '/') && d[k] < v).slice(0, n).map(([p]) => ({ ref: ref(p) })) }) }) }) }),
    runTransaction: f => (fila = fila.catch(() => {}).then(() => f({ get: r => r.get(), update: (r, d) => M.set(r.p, { ...M.get(r.p), ...c(d) }) }))) };
}
module.exports = { bancoFalso };
if (require.main === module) (async () => {
  const FOTO = '/9j/4AAQSkZJRgAB', q = n => 'celular-de-teste-' + n; let t = 1e12; const db = bancoFalso(), s = criarServico(db, () => t), f = (b, ip = '1') => s.atender(b, ip);
  let r = await f({ acao: 'criar', foto: FOTO, quem: q(0), nome: '  Zé <b>Gol</b> @x  ', pos: 'GOL' }); const id = r.corpo.id;
  assert.equal(r.http, 200); assert.equal(r.corpo.nome, 'Zé bGolb x'); assert(r.corpo.minha && !r.corpo.pronta);
  assert(!JSON.stringify([...db.M]).includes(q(0)), 'o código do celular não pode ir para o banco');
  assert.equal((await f({ acao: 'votar', apelido: 'Léo', quem: q(0), id, notas: [1, 1, 1, 1, 1] })).http, 403);
  for (const n of [[1, 2, 3, 4], [1, 2, 3, 4, 11], [1, 2, 3, 4, '5'], [1, 2, 3, 4, 1.5], null]) assert.equal((await f({ acao: 'votar', apelido: 'Léo', quem: q(1), id, notas: n })).http, 400);
  r = await f({ acao: 'votar', apelido: 'Léo', quem: q(1), id, notas: [5, 0, 10, 4, 7] }); assert.equal(r.corpo.n, 1); assert(!('notas' in r.corpo));
  r = await f({ acao: 'votar', apelido: 'Léo', quem: q(1), id, notas: [9, 9, 9, 9, 9] }); assert.equal(r.corpo.n, 1, 'mesmo celular não vota duas vezes');
  // três chegando juntos: só dois entram e só um "fechou"
  const v = await Promise.all([2, 3, 4].map(i => f({ acao: 'votar', apelido: 'Léo', quem: q(i), id, notas: [5, 0, 10, 4, 7] })));
  assert.equal(v.filter(x => x.corpo.fechei).length, 1); assert.equal(db.M.get('cartas/' + id).votos.length, 3);
  r = await f({ acao: 'ver', quem: q(9), id, comFoto: true }); assert(r.corpo.pronta && !('notas' in r.corpo) && !('quemAvaliou' in r.corpo) && !('foto' in r.corpo), 'só o dono vê a carta pronta');
  assert(!('notas' in (await f({ acao: 'ver', quem: q(1), id })).corpo), 'quem votou também não vê');
  r = await f({ acao: 'ver', quem: q(0), id }); assert.deepEqual(r.corpo.notas, [50, 0, 99, 40, 70]); assert.deepEqual(r.corpo.quemAvaliou, ['Léo', 'Léo', 'Léo']); assert(!('votos' in r.corpo) && !('dono' in r.corpo));
  for (const b of [null, {}, { acao: 'constructor', quem: q(1) }, { acao: 'ver', id }, { acao: 'criar', quem: q(1), nome: '', pos: 'GOL' }, { acao: 'criar', quem: q(1), nome: 'a', pos: 'X' }]) assert.equal((await f(b)).http, 400);
  assert.equal((await f({ acao: 'ver', quem: q(1), id: '../users/x' })).http, 404);
  t += 31 * 864e5; assert.equal((await f({ acao: 'ver', quem: q(1), id })).http, 404);
  await f({ acao: 'criar', foto: FOTO, quem: q(1), nome: 'Novo', pos: 'ATA' }); assert(!db.M.has('cartas/' + id), 'a vencida é apagada');
  let u; for (let i = 0; i < 45; i++) u = await f({ acao: 'criar', foto: FOTO, quem: q(1), nome: 'A', pos: 'ATA' }, '7'); assert.equal(u.http, 429);
  assert.equal((await f({ acao: 'criar', foto: FOTO, quem: q(1), nome: 'A', pos: 'ATA' }, '8')).http, 200);
  assert.equal(limpo('site.com.br/xyz'), 'site. com. brx'); assert.deepEqual(medias([{ n: [4, 5, 10, 0, 1] }]), [40, 50, 99, 0, 10]);
  // link secreto: abre em outro celular como dono; chave errada não; sem apelido não vota
  { const chave = 'chave-secreta-de-teste', k = (await f({ acao: 'criar', foto: FOTO, quem: q(5), chave, nome: 'Zé', pos: 'ATA' }, '6')).corpo.id;
    assert(!JSON.stringify([...db.M]).includes(chave)); assert((await f({ acao: 'ver', quem: q(8), chave, id: k }, '6')).corpo.minha); assert(!(await f({ acao: 'ver', quem: q(8), chave: chave + 'x', id: k }, '6')).corpo.minha);
    assert.equal((await f({ acao: 'votar', quem: q(8), chave, apelido: 'Eu', id: k, notas: [9, 9, 9, 9, 9] }, '6')).http, 403);
    assert.equal((await f({ acao: 'votar', quem: q(8), apelido: ' <> ', id: k, notas: [9, 9, 9, 9, 9] }, '6')).corpo.erro, 'apelido');
    await f({ acao: 'votar', quem: q(8), apelido: 'Bruno', id: k, notas: [9, 9, 9, 9, 9] }, '6'); r = await f({ acao: 'ver', quem: q(5), id: k }, '6'); assert.deepEqual([r.corpo.n, r.corpo.quemAvaliou, r.corpo.notas], [1, ['Bruno'], null]); }
  // foto: obrigatória, só JPEG pequeno; só vai para a tela quando ela pede; o dono apaga, os outros não
  for (const foto of [undefined, '', 'iVBORw0KGgoA', '/9j/<svg>AAA', 'data:image/jpeg;base64,/9j/', '/9j/' + 'A'.repeat(150000)]) assert.equal((await f({ acao: 'criar', foto, quem: q(1), nome: 'A', pos: 'ATA' }, '9')).corpo.erro, 'foto');
  r = await f({ acao: 'criar', foto: FOTO, quem: q(5), nome: 'Zé', pos: 'ATA' }, '9'); const z = r.corpo.id; assert(!('foto' in r.corpo));
  assert(!('foto' in (await f({ acao: 'ver', quem: q(6), id: z }, '9')).corpo)); assert.equal((await f({ acao: 'ver', quem: q(6), id: z, comFoto: true }, '9')).corpo.foto, FOTO);
  const F2 = '/9j/4AAQSkZJRgAC';
  assert.equal((await f({ acao: 'foto', quem: q(6), id: z, foto: F2 }, '9')).http, 403); assert.equal((await f({ acao: 'foto', quem: q(5), id: z, foto: 'x' }, '9')).http, 400);
  assert.equal((await f({ acao: 'foto', quem: q(5), id: z, foto: F2 }, '9')).http, 200); assert.equal((await f({ acao: 'ver', quem: q(6), id: z, comFoto: true }, '9')).corpo.foto, F2);
  assert.equal((await f({ acao: 'apagar', quem: q(6), id: z }, '9')).http, 403); assert(db.M.has('cartas/' + z));
  assert.equal((await f({ acao: 'apagar', quem: q(5), id: z }, '9')).http, 200); assert(!db.M.has('cartas/' + z));
  t += 31 * 864e5; await limparVencidas(db, t, 500); assert.equal([...db.M.keys()].length, 0, 'a limpeza da madrugada apaga todas as vencidas');
  console.log('Carta da Resenha: tudo certo');
})().catch(e => { console.error(e); process.exit(1); });
