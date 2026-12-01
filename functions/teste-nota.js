// node teste-nota.js
const N = require('./notageral'), assert = require('assert');
const o = (u, g, ovr, w = 1) => ({ u, g, kind: 'linha', pos: 'MEI', ovr, w, crit: { tec: ovr / 20 } });
// grupo A é fraco (todo mundo tira nota alta), B é forte. Felipe joga nos dois: 80 em A, 70 em B.
const obs = [o('felipe', 'A', 80), o('felipe', 'B', 70), o('ana', 'A', 85), o('bia', 'B', 75), o('caio', 'A', 60), o('davi', 'B', 50)];
const r = N.notasGerais(obs);
assert(r.gen.A > r.gen.B, 'A deve ser mais generoso que B');
const f = r.porPessoa.felipe.ovr; assert(f > 70 && f < 80, 'Felipe fica entre 70 e 80: ' + f);
// Ana só joga em A (generoso): a nota geral dela cai em relação aos 85
assert(r.porPessoa.ana.ovr < 85, 'Ana cai: ' + r.porPessoa.ana.ovr);
// Bia só joga em B (exigente): sobe em relação aos 75
assert(r.porPessoa.bia.ovr > 75, 'Bia sobe: ' + r.porPessoa.bia.ovr);
// Ana entrando em B: entra mais baixa que os 85 de A
const sg = N.sugestao(r.porPessoa.ana, r.gen.B); assert(sg.ovr < 85, 'sugestão em B: ' + sg.ovr);
// grupo sem ponte: generosidade 0
const r2 = N.notasGerais([o('x', 'C', 70), o('y', 'C', 90)]); assert(Math.abs(r2.gen.C) < 1e-9);
// peso: só os jogos dos últimos 6 meses; sem jogo recente o peso fica no mínimo (1), nunca zero
{ const ag = Date.parse('2026-11-30T12:00:00-03:00');
  assert(N.jogosRecentes({ jd: ['2026-11-28', '2026-07-01', '2026-05-01', '2025-12-01'] }, ag) === 2, 'conta só 6 meses');
  assert(N.pesoObs({ aval: true, jd: ['2025-01-01', '2025-02-01'] }, ag) === 1, 'parado há mais de 6 meses: peso 1, não zero');
  assert(N.pesoObs({ aval: true, jd: Array(25).fill('2026-11-01') }, ag) === 5, 'máximo 5');
  assert(N.pesoObs({ aval: true, j: 5 }, ag) === 2, 'dado antigo sem datas: usa o total');
  // parado em A há 1 ano e jogando em B: a nota continua existindo e B pesa mais
  const q = N.notasGerais([{ u: 'z', g: 'A', kind: 'linha', pos: 'MEI', ovr: 90, w: N.pesoObs({ aval: true, jd: ['2025-10-01'] }, ag), crit: {} }, { u: 'z', g: 'B', kind: 'linha', pos: 'MEI', ovr: 70, w: N.pesoObs({ aval: true, jd: Array(10).fill('2026-11-01') }, ag), crit: {} }]);
  assert(q.porPessoa.z.ovr > 0 && q.porPessoa.z.ovr < 80, 'z: ' + q.porPessoa.z.ovr); }
console.log('ok', { gen: r.gen, felipe: f, ana: r.porPessoa.ana.ovr, bia: r.porPessoa.bia.ovr, anaEmB: sg.ovr });
