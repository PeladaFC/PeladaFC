'use strict';
const assert = require('assert'), E = require('./estat');
const jog = { a: { nome: 'A', pos: 'MEI', ajustes: { '2026-12': { g: 1 } } }, b: { nome: 'B', pos: 'ZAG' }, c: { nome: 'C', pos: 'GOL' } };
const base = { data: '2026-12-05', status: 'encerrada', jogaram: ['a', 'b', 'c'], stats: { a: { g: 2, a: 1 } }, aval: { a: { m: 4, n: 2 }, b: { m: 3, n: 2 }, c: { m: 2, n: 2 } } };
const pel = { p1: base, p2: { data: '2025-11-01', status: 'encerrada', jogaram: ['a'] }, p3: { data: '2026-12-12', status: 'encerrada', encAuto: true, jogaram: ['a', 'b'] }, p4: { data: '2026-12-20', status: 'aberta', stats: { a: { g: 9 } } } };
const r = E.resumos(pel, jog, ['a', 'b', 'zz']);
assert.deepStrictEqual(r.a, { j: 2, g: 3, a: 1, mvp: 1, premios: 2, anos: { 2025: { j: 1, g: 0, a: 0, mvp: 0 }, 2026: { j: 1, g: 3, a: 1, mvp: 1 } } });
assert.strictEqual(r.b.j, 1); assert.strictEqual(r.zz, undefined);
assert.strictEqual(E.resumos({ ...pel, p3: { ...pel.p3, aconteceu: true } }, jog, ['a']).a.j, 3);
assert.strictEqual(E.mudou(pel.p4, { ...pel.p4, stats: {} }), false); // pelada ainda aberta: não gasta leitura
assert.strictEqual(E.mudou(pel.p4, { ...pel.p4, status: 'encerrada' }), true); assert.strictEqual(E.mudou(base, { ...base, rep: { x: 1 } }), false);

// o caso do Octavio: 4 assistências na pelada e um desconto antigo de 2 → valem as 4
assert.strictEqual(E.resumos({ p: { data: '2026-10-09', status: 'encerrada', jogaram: ['o'], stats: { o: { g: 1, a: 4 } } } }, { o: { nome: 'O', ajustes: { '2026-10': { g: 0, a: -2 } } } }, ['o']).o.a, 4);
// banco de mentira: grava só os números (nota e foto ficam); grupo sendo apagado não mexe em nada
(async () => {
  const faz = P => { const W = {}, col = o => ({ get: async () => ({ empty: !Object.keys(o).length, docs: Object.entries(o).map(([id, d]) => ({ id, data: () => d, get: k => d[k] })) }) });
    return { W, doc: p => p.startsWith('grupos/') ? { get: async () => ({ exists: P.g, get: () => 'G' }), collection: c => col(P[c]) } : { p }, batch: () => ({ set: (x, d, o) => { W[x.p] = [d, o]; }, commit: async () => {} }) }; };
  const cheio = { g: true, peladas: pel, jogadores: jog, presencas: { u1: { jogador: 'a' }, u2: { jogador: 'b' }, u3: {} } };
  let db = faz(cheio); assert.strictEqual(await E(db).atualizar('g1'), 2); assert.strictEqual(db.W['users/u1/atleta/g1'][0].j, 2); assert.ok(!db.W['users/u1/atleta/g1'][1].mergeFields.includes('ovr'));
  db = faz(cheio); assert.strictEqual(await E(db).atualizar('g1', 'u2'), 1);
  for (const x of [{ g: false }, { peladas: {} }, { jogadores: {} }]) { db = faz({ ...cheio, ...x }); await E(db).atualizar('g1'); assert.deepStrictEqual(db.W, {}); }
  console.log('✓ números da carta no servidor');
})();
