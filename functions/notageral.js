/* Pelota FC · nota geral do app (sem dependências, testável com node teste-nota.js)
   Cada grupo dá notas na sua própria régua: numa pelada fraca, o mesmo jogador tira nota maior que numa forte.
   Modelo: nota do jogador no grupo = nível do jogador + "generosidade" do grupo.
   Os jogadores que estão em mais de um grupo servem de ponte para descobrir a generosidade de cada grupo.
   Grupo sem ponte fica com generosidade 0 (nada a corrigir). */
'use strict';
const LAMBDA = 0.5;    // freio: puxa a generosidade para 0 quando há poucas pontes
// freio por grupo (Felipe, 20/12/2026): forte com 1 ponte, mais fraco com 2, quase solto com 3 ou mais
const freio = np => (np >= 3 ? 0.1 : np === 2 ? 0.3 : LAMBDA);
const ITER = 40;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

// obs: [{ u, g, kind, ovr (0-100), w, crit: {k: 1..5}, pos }]
function calibrar(obs) {
  const chave = o => o.u + '|' + o.kind;
  const nivel = {}, gen = {};
  for (const o of obs) gen[o.g] = 0;
  const porU = {}; for (const o of obs) (porU[chave(o)] = porU[chave(o)] || []).push(o);
  const porG = {}; for (const o of obs) (porG[o.g] = porG[o.g] || []).push(o);
  const media = (L, f) => { let t = 0, w = 0; for (const o of L) { t += f(o) * o.w; w += o.w; } return w ? t / w : 0; };
  for (const k in porU) nivel[k] = media(porU[k], o => o.ovr);
  const np = {}; for (const g in porG) np[g] = new Set(porG[g].filter(o => porU[chave(o)].length >= 2).map(chave)).size;
  for (let it = 0; it < ITER; it++) {
    // só quem joga em mais de um grupo informa a generosidade (quem está num grupo só não diz nada sobre a régua)
    for (const g in porG) { let t = 0, w = 0; for (const o of porG[g]) { if (porU[chave(o)].length < 2) continue; t += (o.ovr - nivel[chave(o)]) * o.w; w += o.w; } gen[g] = t / (w + freio(np[g])); }
    for (const k in porU) nivel[k] = media(porU[k], o => o.ovr - gen[o.g]);
  }
  return { nivel, gen, porU };
}

// pontes de cada grupo: jogadores dele que também têm nota (do mesmo tipo, linha ou goleiro) em outro grupo
function pontesPorGrupo(porU) { const out = {}; for (const L of Object.values(porU)) { if (L.length < 2) continue; for (const g of new Set(L.map(o => o.g))) out[g] = (out[g] || 0) + 1; } return out; }
// selo de fidelidade da nota: 0 = régua em formação (sem ponte), 1 = baixa (1 ponte), 2 = média (2 a 4), 3 = alta (5 ou mais)
const nivelFid = n => (n >= 5 ? 3 : n >= 2 ? 2 : n >= 1 ? 1 : 0);

// resultado por pessoa: nota geral e atributos já na régua do app
function notasGerais(obs) {
  const { nivel, gen, porU } = calibrar(obs), out = {}, pontes = pontesPorGrupo(porU);
  for (const k in porU) {
    const [u, kind] = k.split('|'), L = porU[k], W = L.reduce((t, o) => t + o.w, 0);
    const crit = {}; const ks = new Set(); L.forEach(o => Object.keys(o.crit || {}).forEach(c => ks.add(c)));
    for (const c of ks) { let t = 0, w = 0; for (const o of L) if (o.crit && o.crit[c] != null) { t += (o.crit[c] * 20 - gen[o.g]) * o.w; w += o.w; } crit[c] = Math.round(clamp(t / w, 20, 99)); }
    const pos = (() => { const c = {}; L.forEach(o => { c[o.pos] = (c[o.pos] || 0) + o.w; }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0]; })();
    // fidelidade: quantas pontes tem a pelada que mais pesa na nota da pessoa
    const princ = L.reduce((a, o) => (o.w > a.w ? o : a), L[0]).g, np = pontes[princ] || 0;
    const r = { ovr: Math.round(clamp(nivel[k], 0, 99)), kind, pos, crit, grupos: L.length, peso: W, pontes: np, fid: nivelFid(np) };
    // a pessoa pode ter nota de linha e de goleiro: fica a de quem joga mais
    if (!out[u] || out[u].peso < W) out[u] = r;
  }
  return { porPessoa: out, gen };
}

// nota sugerida para alguém que está entrando num grupo: nível dele + generosidade do grupo novo
function sugestao(pessoa, genGrupo) {
  if (!pessoa) return null;
  const g = Number(genGrupo) || 0;
  return { ovr: Math.round(clamp(pessoa.ovr + g, 0, 99) * 10) / 10, crit: Object.fromEntries(Object.entries(pessoa.crit || {}).map(([k, v]) => [k, Math.round(clamp((v + g) / 20, 1, 5) * 10) / 10])), n: pessoa.grupos };
}

// peso de cada grupo na nota geral: conta os jogos dos ÚLTIMOS 6 MESES (jd = datas que o app do administrador guarda).
// Sem jogos recentes o peso fica no mínimo (1), nunca zero: a nota não cai nem some, só deixa de pesar mais que as outras peladas.
const SEIS_MESES = 183 * 864e5;
const jogosRecentes = (x, agora) => Array.isArray(x.jd) ? x.jd.filter(d => Date.parse(d + 'T12:00:00-03:00') >= agora - SEIS_MESES).length : (Number(x.j) || 0);
const pesoObs = (x, agora = Date.now()) => (x.aval ? 1 : 0.3) * (1 + Math.min(jogosRecentes(x, agora), 20) / 5);
/* Memória da régua: as notas da galera que valeram num grupo continuam servindo de ponte depois que o grupo é apagado
   ou que a pessoa sai do elenco. Só entra quem tem conta e foi avaliado pela galera em pelada de verdade (não a nota de quem cadastrou).
   O peso segue a regra de sempre (jogos dos últimos 6 meses, mínimo 1), então a nota velha vai pesando menos.
   hoje/antes: { uid: {ovr, kind, pos, crit, jd} } → o que fica guardado; a nota de hoje sempre vence a guardada. */
const guardavel = x => !!(x && x.ovr != null && x.aval && Array.isArray(x.jd) && x.jd.length);
function guardar(hoje, antes) {
  const out = { ...(antes || {}) };
  for (const [u, x] of Object.entries(hoje || {})) if (guardavel(x)) out[u] = { ovr: Number(x.ovr) || 0, kind: x.kind === 'GOL' ? 'GOL' : 'linha', pos: x.pos || 'MEI', crit: x.crit || {}, jd: x.jd.slice().sort().slice(-40), aval: true };
  return out;
}
module.exports = { guardar, pontesPorGrupo, nivelFid, calibrar, notasGerais, sugestao, pesoObs, jogosRecentes };
