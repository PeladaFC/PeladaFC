// Testes das regras de notificação: node teste.js
'use strict';
const R = require('./regras');
const assert = require('assert');
const ctx = {
  grupo: { nome: 'Pelada Teste', admins: ['uA'] }, cfg: { nome: 'Pelada Teste', hora: '18:00', horaFim: '19:00', janelaAval: 24 },
  membros: { uA: {}, uB: {}, uC: {} },
  jog: { jA: { nome: 'Admin Um', apelido: 'Adm' }, jB: { nome: 'João Silva', apelido: 'Joãozinho', tipo: 'mensalista' }, jC: { nome: 'Carlos Lima', tipo: 'diarista' } },
  pres: { uA: { jogador: 'jA' }, uB: { jogador: 'jB' }, uC: { jogador: 'jC' } },
  pel: { p1: { data: '2026-10-10' } }
};
let n = 0; const t = (nome, fn) => { fn(); n++; console.log('✓', nome); };

t('pelada marcada: mensalistas com prazo, diaristas pedem vaga', () => {
  const a = R.pelCriada({ data: '2026-10-10', hora: '18:00', horaFim: '19:00', local: 'Arena X', mensAte: Date.parse('2026-10-09T18:00:00-03:00') }, 'p1', ctx);
  assert.deepStrictEqual(a[0].para.sort(), ['uA', 'uB']); assert.match(a[0].texto, /sáb 10\/10 das 18:00 às 19:00 · Arena X\. Mensalista: confirme até sex 09\/10 às 18:00/);
  assert.deepStrictEqual(a[1].para, ['uC']); assert.match(a[1].texto, /Diarista: peça sua vaga pelo app\. A convocação dos diaristas sai depois de sex 09\/10 às 18:00/);
});
t('evento: nome, valor e aviso para todos', () => {
  const a = R.pelCriada({ data: '2026-10-10', hora: '16:00', local: 'Arena X', extra: true, nome: 'Churrasco', precoDiaria: 30 }, 'p2', ctx);
  assert.strictEqual(a.length, 1); assert.strictEqual(a[0].titulo, '🎉 Churrasco · Pelada Teste');
  assert.match(a[0].texto, /Valor: R\$ 30,00 por atleta \(mensalista também paga\)/);
});
t('convocação avisa só os diaristas convocados', () => {
  const av = R.pelAtualizada({ data: '2026-10-10', conv: {} }, { data: '2026-10-10', hora: '18:00', conv: { jC: 5 }, aprov: { jC: 5 } }, 'p1', ctx);
  assert.strictEqual(av.length, 1); assert.deepStrictEqual(av[0].para, ['uC']); assert.match(av[0].titulo, /Você foi convocado/); assert.match(av[0].texto, /Confirme sua presença/);
});
t('15 minutos antes: só mensalista sem resposta', () => {
  const p = { data: '2026-10-10', mensAte: 1000 * 60e3, resp: { jA: { s: 'sim' } } };
  assert.ok(R.prazoMensChegando(p, 990 * 60e3)); assert.ok(!R.prazoMensChegando(p, 900 * 60e3));
  const av = R.lembreteMens(p, 'p1', ctx); assert.deepStrictEqual(av[0].para, ['uB']);
});
t('cobranças: no vencimento da pelada, 3 e 5 dias de atraso e dono da conta (sem aviso no dia 1º)', () => {
  const c2 = { ...ctx, cfg: { ...ctx.cfg, mensal: 80, vencMens: 10, mpConectadoEm: 1, mpDonoJid: 'jB' }, caixa: { '2026-10': { extras: { x1: { nome: 'Camisa', v: 35, quem: ['jC'], venc: '2026-10-15', pag: {} } } } }, pel: {} };
  assert.strictEqual(R.avisosCobranca(c2, '2026-10-01').length, 0);
  assert.ok(R.avisosCobranca(c2, '2026-10-13').some(x => /venceu há 3 dias/.test(x.texto))); assert.ok(R.avisosCobranca(c2, '2026-10-15').some(x => /venceu há 5 dias/.test(x.texto))); assert.strictEqual(R.avisosCobranca(c2, '2026-10-14').filter(x => /^cob-m/.test(x.tag)).length, 0);
  const d10 = R.avisosCobranca(c2, '2026-10-10'); assert.ok(d10.some(x => x.para[0] === 'uB' && /Vence hoje/.test(x.titulo) && /Mensalidade de outubro/.test(x.texto) && /A conta que recebe é sua/.test(x.texto)));
  const d15 = R.avisosCobranca(c2, '2026-10-15'); assert.ok(d15.some(x => x.para[0] === 'uC' && /Camisa: R\$ 35,00 vence hoje/.test(x.texto)));
  const d20 = R.avisosCobranca(c2, '2026-10-20'); assert.ok(d20.some(x => /atrasado/.test(x.titulo) && /Camisa/.test(x.texto)));
  assert.ok(R.avisosCobranca(c2, '2026-10-12').length === 0);
});
t('convocado confirmou: cobrança de 30 min; não pagou: vaga vai para o próximo da fila', () => {
  const c4 = { ...ctx, cfg: { ...ctx.cfg, diaria: 20, mpConectadoEm: 1 }, jog: { ...ctx.jog, jD: { nome: 'Davi', tipo: 'diarista' } }, pres: { ...ctx.pres, uD: { jogador: 'jD', pel: { p1: { s: 'sim', t: 2000 } } } } };
  const p = { data: '2026-10-10', conv: { jC: 1000 }, resp: {} };
  c4.pel = { p1: p };
  const av = R.presAtualizada({ jogador: 'jC', pel: {} }, { jogador: 'jC', pel: { p1: { s: 'sim', t: 5000 } } }, 'uC', c4);
  assert.ok(av.some(x => x.para[0] === 'uC' && /Pague em até 30 minutos/.test(x.titulo) && /R\$ 20,00/.test(x.texto)));
  c4.pres.uC = { jogador: 'jC', pel: { p1: { s: 'sim', t: 5000 } } };
  assert.strictEqual(R.vencidosConv(p, 'p1', c4, 5000 + 29 * 60e3), null);
  const r0 = R.vencidosConv(p, 'p1', c4, 5000 + 31 * 60e3); assert.deepStrictEqual(r0, { venc: ['jC'], prox: [], fila: 1 });
  assert.ok(R.avisosVencidos(p, 'p1', c4, r0).some(x => x.para[0] === 'uA' && /escolha o próximo \(1 na fila/.test(x.texto)));
  c4.cfg.convAuto = true;
  const r = R.vencidosConv(p, 'p1', c4, 5000 + 31 * 60e3); assert.deepStrictEqual(r, { venc: ['jC'], prox: ['jD'], fila: 1 });
  const avs = R.avisosVencidos(p, 'p1', c4, r); assert.ok(avs.some(x => x.para[0] === 'uC' && /Vaga perdida/.test(x.titulo))); assert.ok(avs.some(x => x.para[0] === 'uA' && /Davi foi convocado automaticamente/.test(x.texto)));
  const pago = { ...p, diarias: { jC: { s: 'pago' } } }; assert.strictEqual(R.vencidosConv(pago, 'p1', c4, 9e9), null);
});
t('cobrança extra nova avisa a lista', () => {
  const av = R.extrasNovas({ extras: {} }, { extras: { x1: { nome: 'Camisa', v: 35, quem: ['jB', 'jC'], venc: '2026-10-15' } } }, ctx);
  assert.strictEqual(av.length, 2); assert.match(av[0].texto, /Camisa: R\$ 35,00, vence em 15\/10/);
});
t('confirmou em evento com valor: recebe a cobrança', () => {
  const c3 = { ...ctx, pel: { p2: { data: '2026-10-10', extra: true, nome: 'Churrasco', precoDiaria: 30, descontos: { jB: { pct: .5 } } } } };
  const av = R.presAtualizada({ jogador: 'jB', pel: {} }, { jogador: 'jB', pel: { p2: { s: 'sim', t: 1 } } }, 'uB', c3);
  assert.ok(av.some(x => x.para[0] === 'uB' && /R\$ 15,00/.test(x.texto)));
});
t('times sorteados: cada um recebe a cor do próprio time; goleiro extra recebe aviso próprio', () => {
  const b = { data: '2026-10-10', sorteadoEm: 5, times: [{ cor: 0, ids: ['jA'] }, { cor: 1, ids: ['jB'] }], goleiros: ['jC'] };
  const av = R.pelAtualizada({ data: '2026-10-10' }, b, 'p1', ctx);
  assert.strictEqual(av.length, 3);
  assert.deepStrictEqual(av[0].para, ['uA']); assert.match(av[0].texto, /Time 1/);
  assert.deepStrictEqual(av[1].para, ['uB']); assert.match(av[1].texto, /Time 2/);
  assert.deepStrictEqual(av[2].para, ['uC']); assert.match(av[2].texto, /gol/);
});
t('mudança sem importância não dispara nada nem lê o banco', () => {
  assert.strictEqual(R.pelMudouAlgo({ stats: {} }, { stats: { jA: { g: 1 } } }), false);
  assert.strictEqual(R.pelMudouAlgo({}, { avalEm: 1 }), true);
});
t('notas publicadas avisam quem jogou', () => {
  const av = R.pelAtualizada({ data: '2026-10-10', jogaram: ['jA', 'jB'] }, { data: '2026-10-10', jogaram: ['jA', 'jB'], avalEm: 9, aval: { jA: { m: 4, n: 2 } } }, 'p1', ctx);
  assert.deepStrictEqual(av[0].para.sort(), ['uA', 'uB']);
});
t('vaga liberada avisa só o jogador', () => {
  const av = R.pelAtualizada({ data: '2026-10-10', aprov: {} }, { data: '2026-10-10', aprov: { jC: 7 } }, 'p1', ctx);
  assert.deepStrictEqual(av.map(({ m, v, suf, ...r }) => r), [{ para: ['uC'], titulo: '✅ Vaga liberada', texto: 'O administrador liberou sua vaga na pelada de sáb 10/10.', tag: 'lib-p1' }]);
});
t('confirmação avisa os administradores, menos quem confirmou', () => {
  const av = R.presAtualizada({ jogador: 'jB', pel: {} }, { jogador: 'jB', pel: { p1: { s: 'sim', t: 1 } } }, 'uB', ctx);
  assert.deepStrictEqual(av[0].para, ['uA']); assert.match(av[0].texto, /Joãozinho confirmou presença · sáb 10\/10/);
  assert.strictEqual(R.presAtualizada({ jogador: 'jA', pel: {} }, { jogador: 'jA', pel: { p1: { s: 'sim', t: 1 } } }, 'uA', ctx).length, 0);
});
t('diarista confirmando vira pedido de vaga; desistência é avisada', () => {
  assert.match(R.presAtualizada({ jogador: 'jC' }, { jogador: 'jC', pel: { p1: { s: 'sim', t: 1 } } }, 'uC', ctx)[0].texto, /pediu vaga/);
  assert.match(R.presAtualizada({ jogador: 'jB', pel: { p1: { s: 'sim', t: 1 } } }, { jogador: 'jB', pel: { p1: { s: 'nao', t: 2 } } }, 'uB', ctx)[0].texto, /desistiu/);
});
t('gols lançados pedem aprovação aos administradores', () => {
  const av = R.presAtualizada({ jogador: 'jB' }, { jogador: 'jB', lanc: { p1: { g: 2, a: 1, t: 3 } } }, 'uB', ctx);
  assert.match(av[0].texto, /Joãozinho lançou 2 gol\(s\) e 1 assist/);
});
t('entrada pelo convite avisa os administradores', () => {
  assert.match(R.membroNovo({ apelido: 'Zé' }, 'uZ', ctx)[0].texto, /Zé entrou pelo convite/);
});
t('recado novo no mural vai para todos; recado antigo não repete', () => {
  const av = R.muralAtualizado({ items: [{ id: 'm1' }] }, { items: [{ id: 'm1' }, { id: 'm2', titulo: 'Atenção', txt: 'Mudou o horário' }] }, ctx);
  assert.strictEqual(av.length, 1); assert.strictEqual(av[0].titulo, '📣 Atenção');
});
t('aviso de avaliação: só depois do término, só uma vez, horário de Recife', () => {
  const p = { data: '2026-10-10', hora: '18:00', horaFim: '19:00', jogaram: ['jA', 'jB'] };
  const fim = Date.parse('2026-10-10T19:00:00-03:00');
  assert.strictEqual(R.avalAbriu(p, ctx.cfg, fim - 60000), false);
  assert.strictEqual(R.avalAbriu(p, ctx.cfg, fim + 60000), true);
  assert.strictEqual(R.avalAbriu({ ...p, pushAvalEm: 1 }, ctx.cfg, fim + 60000), false);
  assert.strictEqual(R.avalAbriu(p, ctx.cfg, fim + 7 * 36e5), false);
  const av = R.avisoAval(p, 'p1', ctx);
  assert.match(av[0].texto, /estrelas até dom 19:00/);
});
t('pelada que vira a meia-noite termina no dia seguinte', () => {
  assert.strictEqual(R.fimDe({ data: '2026-10-10', hora: '23:00', horaFim: '00:30' }, {}), Date.parse('2026-10-11T00:30:00-03:00'));
});
t('avaliação completa aberta avisa todo mundo com o prazo em horário de Recife', () => {
  const av = R.rodadaNova({ status: 'aberta', alvos: ['jA', 'jB'], fim: Date.parse('2026-10-11T15:00:00-03:00') }, ctx);
  assert.deepStrictEqual(av[0].para.sort(), ['uA', 'uB', 'uC']); assert.match(av[0].texto, /Avalie 2 jogadores da galera nos 5 critérios até dom 11\/10 15:00/);
});
t('nome do time personalizado aparece no aviso do sorteio', () => {
  const c2 = { ...ctx, cfg: { ...ctx.cfg, nomesTimes: ['Cobra', ''] } };
  const av = R.pelAtualizada({ data: '2026-10-10' }, { data: '2026-10-10', sorteadoEm: 5, times: [{ cor: 0, ids: ['jA'] }, { cor: 1, ids: ['jB'] }] }, 'p1', c2);
  assert.match(av[0].texto, /time Cobra/); assert.match(av[1].texto, /Time 2/);
});
t('movimento da lista: "não vai" vem desligado; detalhes desligados não mandam aviso ao administrador', () => {
  const base = { ...ctx, jog: { ...(ctx.jog || {}), jX: { nome: 'Zé', tipo: 'mensalista' } } };
  const a = { jogador: 'jX', pel: {} }, nao = { jogador: 'jX', pel: { p1: { s: 'nao', t: 2 } } }, sim = { jogador: 'jX', pel: { p1: { s: 'sim', t: 3 } } };
  const ad = x => x.filter(v => String(v.tag).startsWith('pres-'));
  assert.equal(ad(R.presAtualizada(a, nao, 'uZ', base)).length, 0);
  assert.equal(ad(R.presAtualizada(a, sim, 'uZ', base)).length, 1);
  const off = { ...base, cfg: { ...base.cfg, notif: { confirmou: false } } };
  assert.equal(ad(R.presAtualizada(a, sim, 'uZ', off)).length, 0);
});
t('times sem nome viram "Time 1, Time 2…"; nome personalizado continua vencendo', () => {
  const c2 = { ...ctx, cfg: { ...ctx.cfg, nomesTimes: ['Cobra', ''] } };
  const av = R.pelAtualizada({ data: '2026-10-10' }, { data: '2026-10-10', sorteadoEm: 5, times: [{ cor: 0, ids: ['jA'] }, { cor: 1, ids: ['jB'] }] }, 'p1', c2);
  assert.match(av[0].texto, /no time Cobra/); assert.match(av[1].texto, /Você está no Time 2 ⚽/);
});
t('textos editáveis: padrão igual ao de hoje, texto próprio troca as [etiquetas], app e servidor iguais', () => {
  const M = require('./modelos'), fs = require('fs'), path = require('path');
  assert.strictEqual(fs.readFileSync(path.join(__dirname, 'modelos.js'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'app', 'modelos.js'), 'utf8'), 'app/modelos.js precisa ser igual a functions/modelos.js');
  // o texto padrão do modelo, preenchido, dá exatamente o texto que o app manda hoje
  const c2 = { ...ctx, cfg: { ...ctx.cfg, mensal: 80, vencMens: 10, mpConectadoEm: 1, mpDonoJid: 'jB' }, caixa: {}, pel: {} };
  const amostras = [...R.avisosCobranca(c2, '2026-10-10'), ...R.avisosCobranca(c2, '2026-10-15'),
    ...R.pelAtualizada({ data: '2026-10-10' }, { data: '2026-10-10', sorteadoEm: 5, times: [{ cor: 0, ids: ['jA'] }], goleiros: ['jB'] }, 'p1', ctx)];
  assert.ok(amostras.length >= 3);
  for (const a of amostras) { assert.ok(M.MOD[a.m], 'sem modelo: ' + a.m); assert.strictEqual(M.preencher(M.MOD[a.m].t, a.v), a.titulo, a.m); assert.strictEqual(M.preencher(M.MOD[a.m].x, a.v) + (a.suf || ''), a.texto, a.m); }
  // texto próprio
  const a = amostras.find(x => x.m === 'cob-hoje' && x.para[0] === 'uB'), b = M.aplicar(a, { 'cob-hoje': { t: 'Ei, [grupo]', x: 'Paga a [cobranca] de [valor] hoje!' } });
  assert.strictEqual(b.titulo, 'Ei, ' + a.v.grupo); assert.ok(b.texto.startsWith('Paga a Mensalidade de outubro de R$ 80,00 hoje!')); assert.ok(/A conta que recebe é sua/.test(b.texto));
  assert.strictEqual(M.aplicar(a, { 'cob-hoje': { t: M.MOD['cob-hoje'].t, x: M.MOD['cob-hoje'].x } }), a);
  assert.strictEqual(M.aplicar(a, null), a);
});
t('encerrada sozinha sem sinal: não avisa resultado nem cobra; com sinal ou com o Sim do administrador, vale', () => {
  const p = { data: '2026-10-10', status: 'encerrada', encAuto: true, jogaram: ['jA', 'jB'] };
  assert.strictEqual(R.semSinal(p), true); assert.deepStrictEqual(R.participantes(p, 'p1', ctx), []);
  for (const x of [{ times: [{ ids: ['jA'] }] }, { stats: { jA: { g: 1 } } }, { aval: { jA: { m: 4, n: 2 } } }, { aconteceu: true }, { encAuto: false }]) assert.strictEqual(R.semSinal({ ...p, ...x }), false);
  assert.strictEqual(R.semSinal({ ...p, aval: {}, stats: { jA: { g: 0 } } }), true); assert.strictEqual(R.semSinal({ ...p, times: [{ ids: ['jA'] }], aconteceu: false }), true);
  const man = { data: '2026-10-10', jogaram: ['jA'] }; assert.strictEqual(R.pelAtualizada(man, { ...man, aval: {}, avalEm: 9 }, 'p1', ctx).length, 0); // votação sem nenhum voto
});
t('recado do app com pelada leva os botões Vou / Não vou', () => {
  const av = R.muralAtualizado({ items: [] }, { items: [{ id: 'm1', titulo: 'Convocação', txt: 'Bora!', p: 'p1' }, { id: 'm2', titulo: 'Oi', txt: 'Recado' }] }, ctx);
  assert.deepStrictEqual(av[0].rsvp, { g: ctx.gid, p: 'p1' }); assert.ok(!av[1].rsvp);
});
t('pelada aberta depois do fim: lembra 1 h, 12 h e 3 dias depois, nunca encerra sozinha, e a tela inicial só vê o que está marcado', () => {
  const p = { data: '2026-10-10', hora: '18:00', horaFim: '19:00', status: 'aberta' }, fim = Date.parse('2026-10-10T19:00:00-03:00');
  const H = 36e5, L = (x, h) => R.lembEncerrar({ ...p, ...x }, ctx.cfg, fim + h * H);
  assert.deepStrictEqual([L({}, .5), L({}, 1.1), L({ lembEnc: 1 }, 2), L({ lembEnc: 1 }, 12.1), L({ lembEnc: 1, lembEncN: 2 }, 20), L({ lembEnc: 1, lembEncN: 2 }, 73), L({ lembEnc: 1, lembEncN: 3 }, 999), L({ status: 'encerrada' }, 99)], [0, 1, 0, 2, 0, 3, 0, 0]);
  assert.ok(!R.encerrarJa); assert.ok(!/encAuto: true \}\)/.test(require('fs').readFileSync(__dirname + '/index.js', 'utf8').replace(/semSinal.*/g, '')));
  const av = R.avisoEncerrar(p, 'p1', ctx); assert.deepStrictEqual(av[0].para, ['uA']); assert.match(av[0].texto, /sáb 10\/10 já acabou/); assert.ok(!/sozinh/.test(av[0].texto));
  const r = R.abertasResumo({ b: { data: '2026-10-17', hora: '08:00', status: 'aberta' }, a: p, c: { data: '2026-10-01', status: 'encerrada' } }, ctx.cfg);
  assert.deepStrictEqual(r.map(x => x.p), ['a', 'b']); assert.strictEqual(r[0].f, fim);
});
t('aniversário: quem está em dois grupos com a pessoa recebe um aviso só', () => {
  const M = { niver: '12-18', apelido: 'Zeca' }, hoje = '2026-12-18';
  const lote = (gid, nome, membros, cfg = {}) => { const c = { cfg: { nome, ...cfg }, membros }; return { gid, cfg: c.cfg, avisos: R.aniversarios(c, hoje) }; };
  const A = lote('g1', 'Pelada A', { uZ: M, u1: {}, u2: {} }), B = lote('g2', 'Pelada B', { uZ: M, u1: {}, u3: {} });
  const r = R.juntarAniversarios([A, B]), de = u => r.filter(x => x.aviso.para.includes(u));
  for (const u of ['u1', 'u2', 'u3']) assert.strictEqual(de(u).length, 1, u);
  assert.strictEqual(de('u1')[0].aviso.texto, 'Pelada A e Pelada B: mande os parabéns para Zeca. 🎉');
  assert.strictEqual(de('u2')[0].aviso.texto, 'Pelada A: mande os parabéns para Zeca. 🎉');
  assert.strictEqual(de('u3')[0].aviso.texto, 'Pelada B: mande os parabéns para Zeca. 🎉');
  // dois aniversariantes no mesmo dia continuam sendo dois avisos
  assert.strictEqual(R.juntarAniversarios([lote('g1', 'Pelada A', { uZ: M, uY: { niver: '12-18', apelido: 'Beto' }, u1: {} })]).filter(x => x.aviso.para.includes('u1')).length, 2);
  // texto próprio de um dos grupos continua valendo, com os dois nomes
  const C = lote('g3', 'Pelada C', { uZ: M, u1: {} }, { textos: { niver: { t: 'Parabéns, [nome]!', x: 'Galera da [grupo]' } } });
  const q = R.juntarAniversarios([A, C]).find(x => x.aviso.para.includes('u1')), f = require('./modelos').aplicar(q.aviso, q.cfg.textos);
  assert.strictEqual(f.titulo, 'Parabéns, Zeca!'); assert.strictEqual(f.texto, 'Galera da Pelada A e Pelada C');
  // três grupos, ordem e nomes
  assert.match(R.juntarAniversarios([A, B, C]).find(x => x.aviso.para.includes('u1')).aviso.texto, /^Pelada A, Pelada B e Pelada C:/);
});
t('tocar no aviso abre o assunto certo', () => {
  assert.strictEqual(R.destinoAviso('mural-mabc', 'g1'), '?abrir=grupo&g=g1&v=recado&i=mabc');
  assert.strictEqual(R.destinoAviso('notas-p1', 'g1'), '?abrir=grupo&g=g1&v=notas&i=p1');
  assert.strictEqual(R.destinoAviso('times-p1', 'g1'), '?abrir=grupo&g=g1&v=times');
  assert.strictEqual(R.destinoAviso('niver-u-2026-12-18', 'g1'), ''); assert.strictEqual(R.destinoAviso('mural-m1', undefined), '');
  const m = R.muralAtualizado({ items: [] }, { items: [{ id: 'm9', titulo: 'Cobrança', txt: 'oi' }] }, { ...ctx, gid: 'g1' })[0];
  assert.match(R.destinoAviso(m.tag, 'g1'), /v=recado&i=m9$/);
});
t('app da loja e site no mesmo tipo de celular: um aviso só', () => {
  const web = [{ ua: 'Mozilla/5.0 (iPhone; CPU)' }, { ua: 'Mozilla/5.0 (Linux; Android 14)' }, { ua: 'Mozilla/5.0 (Windows NT 10.0)' }];
  assert.deepStrictEqual(R.semRepetir(web, ['Mozilla/5.0 (iPhone; X)']).length, 2);
  assert.deepStrictEqual(R.semRepetir(web, []).length, 3); assert.deepStrictEqual(R.semRepetir(web, [undefined]).length, 3);
});
t('cobrar no app: só quem deve recebe, e só a própria cobrança', () => {
  const C = { ...ctx, gid: 'g1', cfg: { ...ctx.cfg, usarCaixa: true, mensal: 80, vencMens: 10, mpConectadoEm: 1 }, pel: {},
    jog: { jA: { nome: 'Admin Um', apelido: 'Adm', tipo: 'mensalista' }, jB: { nome: 'João Silva', apelido: 'Joãozinho', tipo: 'mensalista' }, jC: { nome: 'Carlos Lima', tipo: 'diarista' }, jD: { nome: 'Sem Conta', tipo: 'mensalista' } },
    caixa: { '2026-12': { mens: { jA: { s: 'pago' } }, extras: { x1: { nome: 'Churrasco', v: 20, venc: '2026-12-26', quem: ['jB', 'jC'] } } } } };
  const r = R.cobrancaPedida(null, { id: 'c1', t: 1 }, C, '2026-12-20'), de = u => r.find(x => x.para[0] === u);
  assert.deepStrictEqual(r.map(x => x.para).sort(), [['uB'], ['uC']]); // quem pagou (uA) não recebe
  assert.match(de('uB').texto, /Total de R\$ 100,00[^]*Mensalidade de dezembro: R\$ 80,00\n[^]*Churrasco: R\$ 20,00, vence em 26\/12\nToque para pagar com Pix/);
  assert.strictEqual(de('uC').texto, 'Churrasco: R$ 20,00, vence em 26/12. Toque para pagar com Pix.'); assert.strictEqual(de('uC').pagar, 'g1');
  for (const x of r) assert.ok(!/Joãozinho|João|Carlos|Adm|Sem Conta/.test(x.titulo + x.texto), 'sem nome de ninguém');
  assert.strictEqual(R.cobrancaPedida({ id: 'c1' }, { id: 'c1' }, C, '2026-12-20').length, 0);
  assert.match(R.cobrancaPedida(null, { id: 'c2' }, { ...C, cfg: { ...C.cfg, mpConectadoEm: 0 } }, '2026-12-20')[0].texto, /Combine o pagamento/);
});
t('Painel: grupo de teste é reconhecido pelo nome, sem pegar grupo de verdade', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'nfse.js'), 'utf8');
  const ehTeste = eval(src.match(/const ehTeste = (nome => .*);/)[1]);
  ['Grupo Demonstração', 'Pelada Teste', 'TESTE', 'pelada de testes'].forEach(n => assert.ok(ehTeste(n), n));
  ['Pelada dos mestres', 'Amigos FC', 'Aniversário Kael', 'Os Testemunhas', 'Contestei FC', '', undefined].forEach(n => assert.ok(!ehTeste(n), String(n)));
});
t('o servidor só lê coleções do grupo que existem (com nome errado a lista vem vazia, sem erro)', () => {
  const fs = require('fs'), path = require('path');
  const certas = ['config', 'jogadores', 'peladas', 'presencas', 'locais', 'caixa', 'avisos', 'mural', 'avaliacoes', 'notificacoes', 'notas', 'respExtras', 'membros', 'suporteLog', 'votos', 'cobrancas', 'aceites', 'segredos'];
  const src = fs.readFileSync(path.join(__dirname, 'nfse.js'), 'utf8');
  const usadas = [...src.matchAll(/ref\.collection\('([^']+)'\)/g)].map(x => x[1]);
  assert.ok(usadas.length > 5); assert.deepStrictEqual(usadas.filter(c => !certas.includes(c)), []);
});
t('nenhuma função do app com nome repetido (a segunda apagava a primeira, sem erro)', () => {
  for (const f of ['core.js', 'app.js']) {
    const ns = [...require('fs').readFileSync(require('path').join(__dirname, '../app', f), 'utf8').matchAll(/^(?:async )?function ([\w$]+)/gm)].map(m => m[1]);
    assert.deepStrictEqual(ns.filter((x, i) => ns.indexOf(x) !== i), [], f);
  }
});
t('Mercado Pago: o motivo da recusa vira uma palavra', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'pagamentos.js'), 'utf8'), i = src.indexOf('function motivoOAuth'), m = new Function(src.slice(i, src.indexOf('\nmodule.exports = db')) + ';return motivoOAuth')();
  assert.strictEqual(m(400, { error: 'invalid_client', message: 'invalid client_id or client_secret' }), 'credencial');
  assert.strictEqual(m(400, { error: 'invalid_grant', message: 'code_verifier is required' }), 'pkce');
  assert.strictEqual(m(400, { error: 'invalid_grant' }), 'codigo'); assert.strictEqual(m(500, {}), 'outro500');
});
t('Quem saiu do grupo não recebe avisos dele', () => {
  const R2 = require('./regras.js'), M = new Set(['u1', 'u2']);
  assert.deepStrictEqual(R2.soMembros(['u1', 'u3', 'u2'], M), ['u1', 'u2']);
  assert.deepStrictEqual(R2.soMembros(['u3'], M), []);
  assert.ok(require('fs').readFileSync(require('path').join(__dirname, 'index.js'), 'utf8').includes('R.soMembros(a.para, M)'));
});
console.log(`\n${n} testes passaram.`);

// ---- assinatura do grupo: fase (livre / teste / ativo / limitado) ----
{
  const { faseGrupo } = require('./assinatura');
  const agora = Date.parse('2027-03-01T12:00:00Z'), ini = Date.parse('2027-01-01T00:00:00Z'), d = 864e5;
  const ok = (c, m) => { if (!c) { console.error('FALHOU (assinatura):', m); process.exitCode = 1; } };
  ok(faseGrupo({ criadoEm: agora }, { ligada: false }, agora).fase === 'livre', 'cobrança desligada = livre');
  ok(faseGrupo({ criadoEm: ini - d }, { ligada: true, inicio: ini }, ini + 89 * 864e5).fase === 'livre', 'grupo antigo = livre nos 3 meses');
  ok(faseGrupo({ criadoEm: ini - d }, { ligada: true, inicio: ini }, ini + 91 * 864e5).fase === 'limitado', 'grupo antigo sem assinatura depois dos 3 meses = limitado');
  ok(faseGrupo({ criadoEm: ini - d, plano: { ate: ini + 120 * 864e5 } }, { ligada: true, inicio: ini }, ini + 91 * 864e5).fase === 'ativo', 'grupo antigo assinado depois dos 3 meses = ativo');
  ok(faseGrupo({ criadoEm: ini - d, cortesia: true }, { ligada: true, inicio: ini }, ini + 400 * 864e5).fase === 'livre', 'grupo grátis para sempre continua livre');
  ok(faseGrupo({}, { ligada: true, inicio: ini }, ini + 864e5).fase === 'livre', 'grupo sem data = antigo');
  ok(faseGrupo({ criadoEm: ini + d }, { ligada: true, inicio: ini }, agora).fase === 'limitado', 'grupo novo sem assinatura = limitado');
  ok(faseGrupo({ criadoEm: ini + d, plano: { ate: agora + d, teste: true } }, { ligada: true, inicio: ini }, agora).fase === 'teste', 'no teste grátis');
  ok(faseGrupo({ criadoEm: ini + d, plano: { ate: agora + d } }, { ligada: true, inicio: ini }, agora).fase === 'ativo', 'assinatura em dia');
  ok(faseGrupo({ criadoEm: ini + d, plano: { ate: agora - 1 } }, { ligada: true, inicio: ini }, agora).fase === 'limitado', 'assinatura vencida');
  ok(faseGrupo({ criadoEm: ini + d, cortesia: true }, { ligada: true, inicio: ini }, agora).fase === 'livre', 'grupo grátis para sempre');
  console.log('assinatura: ok');
}
