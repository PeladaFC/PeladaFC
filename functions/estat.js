/* Pelota FC · números de cada jogador (jogos, gols, assistências, craque), iguais aos de app/core.js (estatPeriodo/premiosDe).
   O servidor grava o resumo na carta de cada um quando a pelada fecha ou é corrigida: ninguém precisa abrir o grupo.
   Sem dependências de banco na conta: testável com node teste-estat.js (conferido também contra o app). */
'use strict';
const R = require('./regras');
const MIN_VOTOS = 2, XERIFE = ['ZAG', 'VOL'], PREM = ['mvp', 'art', 'gar', 'def', 'gol', 'per'];
const conta = p => !!(p && p.data && (p.status === 'encerrada' || p.aval) && !R.semSinal(p));
// quem jogou: a lista que o app do administrador fechou ou, se não houver, os times sorteados (nunca só os "Vou": teria gente da espera)
function jogou(p, jog) {
  if (p.jogaram) return p.jogaram;
  return (p.times || []).flatMap(t => (t.gk ? [t.gk] : []).concat(t.ids || [])).concat((p.goleiros || []).filter(id => jog[id]));
}
function nota(p, j) { const a = p.aval && p.aval[j]; if (a && a.n >= MIN_VOTOS) return a.m * 2; const n = ((p.stats || {})[j] || {}).n; return typeof n === 'number' ? n : null; }
// antes de a votação fechar não sai prêmio nenhum (quando ela fecha, a carta é refeita); sem apuração, vale depois de 3 dias
const saiu = p => !!p.aval || Date.now() - Date.parse(p.data + 'T12:00:00-03:00') > 3 * 864e5;
function premios(p, jog) {
  if (!saiu(p)) return Object.fromEntries(PREM.map(k => [k, []]));
  const nm = id => String((jog[id] || {}).apelido || (jog[id] || {}).nome || ''), pr = { ...(p.premios || {}) }, st = p.stats || {}, ids = jogou(p, jog).filter(id => jog[id]);
  const rk = ids.map(id => ({ id, n: nota(p, id), v: ((p.aval || {})[id] || {}).n || 0 })).sort((x, y) => (y.n ?? -1) - (x.n ?? -1) || y.v - x.v || nm(x.id).localeCompare(nm(y.id))).filter(x => x.n != null);
  if (p.aval && rk.length >= 2) { if (!pr.mvp) pr.mvp = rk[0].id; if (!pr.per) pr.per = rk[rk.length - 1].id; }
  const top = f => ids.filter(id => ((st[id] || {})[f] || 0) > 0).sort((a, b) => (st[b][f] - st[a][f]) || (nota(p, b) ?? 0) - (nota(p, a) ?? 0))[0] || null;
  if (!pr.art) pr.art = top('g'); if (!pr.gar) pr.gar = top('a');
  if (!pr.def && p.aval) { const d = rk.find(x => XERIFE.includes((jog[x.id] || {}).pos)); if (d) pr.def = d.id; }
  if (!pr.gol && p.aval) { const d = rk.find(x => (jog[x.id] || {}).pos === 'GOL'); if (d) pr.gol = d.id; }
  // artilheiro e garçom divididos entre os empatados, até 3 (igual a ganhadores() no app)
  const varios = {}; for (const k of PREM) varios[k] = pr[k] ? [pr[k]] : [];
  for (const [k, f] of [['art', 'g'], ['gar', 'a']]) { if ((p.premios || {})[k] || !pr[k]) continue; const mx = (st[pr[k]] || {})[f] || 0;
    varios[k] = ids.filter(id => ((st[id] || {})[f] || 0) === mx && mx > 0).sort((a, b) => (nota(p, b) ?? 0) - (nota(p, a) ?? 0) || nm(a).localeCompare(nm(b))).slice(0, 3); }
  return varios;
}
function somar(pel, jog, jid, ano) {
  const s = { j: 0, g: 0, a: 0, mvp: 0, premios: 0 };
  for (const x of pel) { if (ano && !x.p.data.startsWith(ano)) continue;
    if (x.ids.includes(jid)) s.j++;
    const t = (x.p.stats || {})[jid] || {}; s.g += t.g || 0; s.a += t.a || 0;
    for (const k of PREM) if (x.pr[k].includes(jid)) { if (k === 'mvp') s.mvp++; else if (k !== 'per') s.premios++; } }
  // gols de fora das peladas só somam (desconto antigo não tira o que foi lançado numa pelada)
  let g = 0, a = 0; for (const [m, aj] of Object.entries((jog[jid] || {}).ajustes || {})) if (!ano || m.startsWith(ano)) { g += aj.g || 0; a += aj.a || 0; }
  s.g += Math.max(0, g); s.a += Math.max(0, a);
  s.g = Math.max(0, s.g); s.a = Math.max(0, s.a); return s;
}
function resumos(peladas, jog, jids) {
  const todas = Object.values(peladas).filter(p => p && p.data), pel = todas.filter(conta).map(p => ({ p, ids: jogou(p, jog), pr: premios(p, jog) }));
  const anos = [...new Set(todas.map(p => String(p.data).slice(0, 4)))], out = {};
  for (const jid of jids) { if (!jog[jid]) continue; const t = somar(pel, jog, jid), an = {};
    for (const y of anos) { const s = somar(pel, jog, jid, y); if (s.j || s.g || s.a || s.mvp) an[y] = { j: s.j, g: s.g, a: s.a, mvp: s.mvp }; }
    out[jid] = { ...t, anos: an }; }
  return out;
}
// a mudança nesta pelada mexe nos números de alguém?
const CAMPOS = ['status', 'aval', 'aconteceu', 'jogaram', 'stats', 'premios'];
function mudou(a, b) { return (conta(a) || conta(b)) && CAMPOS.some(k => JSON.stringify((a || {})[k] ?? null) !== JSON.stringify((b || {})[k] ?? null)); }

module.exports = db => {
  // só: { uid } grava a carta de uma pessoa; sem isso, a de todo mundo do grupo que tem conta
  async function atualizar(gid, so) {
    const base = db.doc('grupos/' + gid);
    const [g, ps, js, pr] = await Promise.all([base.get(), base.collection('peladas').get(), base.collection('jogadores').get(), base.collection('presencas').get()]);
    if (!g.exists || ps.empty || js.empty) return 0; // grupo sendo apagado: os números que já estão na carta ficam como estão
    const mapa = q => Object.fromEntries(q.docs.map(d => [d.id, d.data()])), jog = mapa(js);
    const quem = pr.docs.filter(d => (!so || d.id === so) && jog[d.get('jogador')]).map(d => [d.id, d.get('jogador')]);
    const r = resumos(mapa(ps), jog, quem.map(x => x[1])), em = Date.now(), nome = g.get('nome') || 'Pelada';
    for (let i = 0; i < quem.length; i += 400) { const bt = db.batch();
      for (const [u, jid] of quem.slice(i, i + 400)) { const j = jog[jid], d = { ...r[jid], grupo: nome, pos: j.pos || 'MEI', kind: j.pos === 'GOL' ? 'GOL' : 'linha', em };
        bt.set(db.doc(`users/${u}/atleta/${gid}`), d, { mergeFields: Object.keys(d) }); } // nota e foto são do app: não mexe
      await bt.commit(); }
    return quem.length;
  }
  return { atualizar, mudou };
};
Object.assign(module.exports, { resumos, mudou, conta });
