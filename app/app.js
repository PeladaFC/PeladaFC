/* Pelota FC · casca do app: login, Minhas peladas, criar e entrar por convite.
   Liga o núcleo (core.js) ao Firebase. Com ?mock=1 usa um banco de teste na memória. */

const firebaseConfig = {
  apiKey: "AIzaSyAdKtmbVmdYgqoUJt9-v-sXv5eybznMg2M",
  authDomain: "pelada-fc-990d6.firebaseapp.com",
  projectId: "pelada-fc-990d6",
  storageBucket: "pelada-fc-990d6.firebasestorage.app",
  messagingSenderId: "249043067298",
  appId: "1:249043067298:web:4105a403e6a12440a212fb"
};
const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
const MOCK = new URLSearchParams(location.search).has('mock');
const BUSCA_INICIAL = location.search; // o endereço como chegou (o app limpa ?c=, ?mp=… logo depois); usado na tela "Baixe o app"

/* ================= Backend ================= */
let B;
async function backendReal() {
  const [{ initializeApp }, A, F] = await Promise.all([
    import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-firestore.js')
  ]);
  const app = initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  auth.languageCode = 'pt';
  const fs = F.initializeFirestore(app, { ignoreUndefinedProperties: true });
  const ref = p => F.doc(fs, p);
  const erro = e => { const err = new Error(e.message); err.code = (e.code || '').replace(/^(auth|firestore)\//, ''); throw err; };
  return {
    onAuth: cb => A.onAuthStateChanged(auth, u => cb(u ? { uid: u.uid, nome: u.displayName || '', email: u.email || '' } : null)),
    login: (e, s) => A.signInWithEmailAndPassword(auth, e, s).catch(erro),
    cadastrar: async (nome, e, s) => { const c = await A.createUserWithEmailAndPassword(auth, e, s).catch(erro); await A.updateProfile(c.user, { displayName: nome }); return c; },
    google: async () => {
      const prov = new A.GoogleAuthProvider();
      try { return await A.signInWithPopup(auth, prov); }
      catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return A.signInWithRedirect(auth, prov); erro(e); }
    },
    // e-mail com a cara do app (servidor, Resend); se o servidor não puder mandar, vai o padrão do Firebase
    reset: async e => {
      let r = null, j = {};
      try { r = await fetch('https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/mandarSenha', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: e }) }); j = await r.json(); } catch (x) { r = null; }
      if (r && r.ok && j.ok) return;
      if (r && (r.status === 429 || r.status === 400) && j.erro) { const x = new Error(j.erro); x.code = 'senha-aviso'; throw x; }
      return A.sendPasswordResetEmail(auth, e).catch(erro);
    },
    sair: () => A.signOut(auth),
    token: async () => auth.currentUser ? auth.currentUser.getIdToken() : null,
    get: async p => { const s = await F.getDoc(ref(p)).catch(erro); return s.exists() ? s.data() : null; },
    set: (p, d, o) => F.setDoc(ref(p), d, o && o.merge ? { merge: true } : {}).catch(erro),
    upd: (p, d) => F.updateDoc(ref(p), d).catch(erro),
    del: p => F.deleteDoc(ref(p)).catch(erro),
    listenDoc: (p, cb, err) => F.onSnapshot(ref(p), s => cb({ exists: s.exists(), data: s.exists() ? s.data() : null }), e => err && err(e)),
    listenCol: (p, cb, err) => F.onSnapshot(F.collection(fs, p), s => cb(s.docs.map(d => ({ id: d.id, data: d.data() }))), e => err && err(e)),
    listenOnde: (p, campo, valor, cb, err) => F.onSnapshot(F.query(F.collection(fs, p), F.where(campo, '==', valor)), s => cb(s.docs.map(d => ({ id: d.id, data: d.data() }))), e => err && err(e)),
    listar: async p => (await F.getDocs(F.collection(fs, p)).catch(erro)).docs.map(d => d.id),
    onde: async (p, campo, valor) => (await F.getDocs(F.query(F.collection(fs, p), F.where(campo, '==', valor))).catch(erro)).docs.map(d => ({ id: d.id, data: d.data() })),
    ultimos: async (p, campo, n) => (await F.getDocs(F.query(F.collection(fs, p), F.orderBy(campo, 'desc'), F.limit(n))).catch(erro)).docs.map(d => ({ id: d.id, data: d.data() })),
    tirarGrupo: (uid, gid) => F.updateDoc(ref('users/' + uid), { ['grupos.' + gid]: F.deleteField() }).catch(erro),
    batch: async ops => { const b = F.writeBatch(fs); for (const o of ops) { if (o.op === 'del') b.delete(ref(o.path)); else b.set(ref(o.path), o.data, o.op === 'merge' ? { merge: true } : {}); } await b.commit().catch(erro); }
  };
}
function backendMock() {
  const store = new Map(), docL = new Map(), colL = new Map(), users = new Map();
  let authCb = null, cur = null;
  const clone = x => x == null ? x : JSON.parse(JSON.stringify(x));
  const merge = (a, b) => { const o = (a && typeof a === 'object' && !Array.isArray(a)) ? { ...a } : {}; for (const k in b) { const v = b[k]; o[k] = (v && typeof v === 'object' && !Array.isArray(v) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? merge(o[k], v) : v; } return o; };
  const parent = p => p.split('/').slice(0, -1).join('/');
  const fire = p => { setTimeout(() => {
    (docL.get(p) || []).forEach(cb => cb({ exists: store.has(p), data: clone(store.get(p)) ?? null }));
    const c = parent(p); (colL.get(c) || []).forEach(cb => cb(colDocs(c)));
  }, 0); };
  const colDocs = c => [...store.keys()].filter(k => parent(k) === c).map(k => ({ id: k.split('/').pop(), data: clone(store.get(k)) }));
  const add = (m, k, cb) => { if (!m.has(k)) m.set(k, []); m.get(k).push(cb); return () => m.set(k, m.get(k).filter(x => x !== cb)); };
  const setA = u => { cur = u; setTimeout(() => authCb && authCb(u), 0); };
  const api = {
    onAuth: cb => { authCb = cb; setTimeout(() => cb(cur), 0); return () => { }; },
    login: async (e, s) => { const u = users.get(e); if (!u || u.s !== s) { const x = new Error('x'); x.code = 'invalid-credential'; throw x; } setA(u.user); },
    cadastrar: async (nome, e, s) => { if (users.has(e)) { const x = new Error('x'); x.code = 'email-already-in-use'; throw x; } const user = { uid: 'u' + (users.size + 1), nome, email: e }; users.set(e, { s, user }); setA(user); },
    google: async () => api.cadastrar('Teste Google', 'g' + Date.now() + '@gmail.com', 'x'),
    reset: async () => { },
    sair: async () => setA(null),
    token: async () => cur ? 'mock' : null,
    get: async p => clone(store.get(p)) ?? null,
    set: async (p, d, o) => { store.set(p, o && o.merge ? merge(store.get(p), clone(d)) : clone(d)); fire(p); },
    upd: async (p, d) => { store.set(p, { ...(store.get(p) || {}), ...clone(d) }); fire(p); },
    del: async p => { store.delete(p); fire(p); },
    listenDoc: (p, cb) => { setTimeout(() => cb({ exists: store.has(p), data: clone(store.get(p)) ?? null }), 0); return add(docL, p, cb); },
    listenCol: (p, cb) => { setTimeout(() => cb(colDocs(p)), 0); return add(colL, p, cb); },
    listenOnde: (p, campo, valor, cb) => { const f = ds => ds.filter(x => x.data[campo] === valor); setTimeout(() => cb(f(colDocs(p))), 0); return add(colL, p, ds => cb(f(ds))); },
    listar: async p => colDocs(p).map(d => d.id),
    onde: async (p, campo, valor) => colDocs(p).filter(x => x.data[campo] === valor),
    ultimos: async (p, campo, n) => colDocs(p).sort((a, b) => (b.data[campo] || 0) - (a.data[campo] || 0)).slice(0, n),
    tirarGrupo: async (uid, gid) => { const p = 'users/' + uid, u = clone(store.get(p)) || {}; if (u.grupos) delete u.grupos[gid]; store.set(p, u); fire(p); },
    batch: async ops => { for (const o of ops) { if (o.op === 'del') await api.del(o.path); else await api.set(o.path, o.data, { merge: o.op === 'merge' }); } }
  };
  window.__mock = { store, users, trocar: async (e, s) => { await api.sair(); await api.login(e, s); } };
  return api;
}

/* ================= Utilidades ================= */
const $ = id => document.getElementById(id);
const escH = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* ================= registro técnico de erros (sem nome, e-mail, CPF ou telefone) ================= */
const VERSAO_APP = (((document.querySelector('script[src*="app.js"]') || {}).src || '').split('v=')[1] || 'dev').slice(0, 20);
const ERR_IGNORA = /ResizeObserver loop|^Script error\.?$|Load failed|Failed to fetch|NetworkError|AbortError|operation was aborted|Sem conexão com o servidor|No APNS token|Indexed Database server lost/i;
const ERR_ESPERADOS = new Set(['invalid-credential', 'wrong-password', 'user-not-found', 'email-already-in-use', 'weak-password', 'invalid-email', 'missing-password', 'too-many-requests', 'popup-closed-by-user', 'cancelled-popup-request', 'popup-blocked', 'network-request-failed', 'unavailable']);
let ULTIMA_ACAO = '', ERR_FILA = [], ERR_N = 0, ERR_ENVIANDO = false; const ERR_MEM = {};
const semPessoal = t => String(t || '').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[e-mail]').replace(/\d[\d.\-/ ()]{7,}\d/g, '[número]');
const hashErro = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
function telaErro() { let t = '?'; try { t = TELA; } catch (e) { } try { if (document.getElementById('shell') && document.getElementById('shell').hidden && typeof UI !== 'undefined') t = 'pelada/' + UI.tab + (UI.sub ? '/' + UI.sub : ''); } catch (e) { } return String(t).slice(0, 80); }
function registrarErro(e, origem) { try {
    if (!e || ERR_ENVIANDO) return; if (typeof e === 'string') e = { message: e };
    const cod = String(e.code || '').replace(/^(auth|firestore)\//, ''), msg = semPessoal(e.message || e.reason || String(e)).slice(0, 500);
    if (!msg || ERR_IGNORA.test(msg) || ERR_ESPERADOS.has(cod) || [400, 401, 403, 404, 409].includes(e.status) || ERR_N >= 30) return;
    const stack = semPessoal(e.stack || '').slice(0, 2000), chave = hashErro(msg + '|' + (stack.split('\n').find(l => /:\d+:\d+/.test(l)) || ''));
    let uid = ''; try { uid = (EU && EU.uid) || ''; } catch (x) { }
    const k = chave + '.' + uid, agora = Date.now(); let mapa = {}; try { mapa = JSON.parse(ls.get('pelota.erros') || '{}'); } catch (x) { }
    if (agora - Math.max(ERR_MEM[k] || 0, mapa[k] || 0) < 10 * 60e3) return; // o mesmo erro, da mesma pessoa, só uma vez a cada 10 minutos
    ERR_MEM[k] = agora; mapa[k] = agora; for (const x in mapa) if (agora - mapa[x] > 10 * 60e3) delete mapa[x]; ls.set('pelota.erros', JSON.stringify(mapa));
    ERR_N++;
    const reg = { msg, stack, chave, cod: cod.slice(0, 60), tela: telaErro(), acao: semPessoal(ULTIMA_ACAO).slice(0, 120), origem: String(origem || '').slice(0, 20), uid, versao: VERSAO_APP,
      aparelho: String(navigator.userAgent || '').slice(0, 250), telaPx: `${innerWidth}x${innerHeight}`, pwa: !!(window.matchMedia && matchMedia('(display-mode: standalone)').matches), em: agora, expiraEm: new Date(agora + 90 * 864e5) };
    if (!uid || !B) { ERR_FILA.push(reg); ERR_FILA = ERR_FILA.slice(-5); return; }
    enviarErro(reg);
  } catch (x) { } }
function enviarErro(reg) { ERR_ENVIANDO = true; const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  Promise.resolve().then(() => B.set('erros/' + id, reg)).catch(() => { }).finally(() => { ERR_ENVIANDO = false; }); }
function enviarFilaErros() { try { if (!EU || !B) return; ERR_FILA.splice(0).forEach(r => { r.uid = EU.uid; enviarErro(r); }); } catch (e) { } }
window.registrarErro = registrarErro;
// abriu o app: zera o número no ícone
function zerarContador() { try { if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => { }); if (window.caches) caches.open('pelota-contador').then(c => c.put('/__pelota_contador', new Response('0'))).catch(() => { }); } catch (e) { } }
zerarContador(); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') zerarContador(); });
window.addEventListener('error', ev => registrarErro(ev.error || { message: ev.message, stack: `${ev.filename || ''}:${ev.lineno || 0}:${ev.colno || 0}` }, 'janela'));
/* iPhone: depois de um tempo em segundo plano, o Safari às vezes derruba a memória interna do navegador (onde fica o login).
   Quase sempre volta sozinha. O app confere em 3 s; se não voltou, recarrega uma vez, só com a pessoa parada e nada a gravar.
   Vira erro no Painel só se continuar fora do ar depois de recarregar. */
const IDB_CAIU = /Connection to Indexed Database server lost/i; let IDB_T = null;
function testarMemoria() { return new Promise(ok => { let r; const t = setTimeout(() => ok(false), 4000), fim = v => { clearTimeout(t); ok(v); };
  try { r = indexedDB.open('pelota-teste'); r.onsuccess = () => { try { r.result.close(); } catch (e) { } fim(true); }; r.onerror = r.onblocked = () => fim(false); } catch (e) { fim(false); } }); }
function memoriaCaiu() { if (IDB_T) return; IDB_T = setTimeout(async () => { IDB_T = null;
  if (document.hidden) { document.addEventListener('visibilitychange', memoriaCaiu, { once: true }); return; }
  if (await testarMemoria()) return;
  if (Date.now() - Number(ls.get('pelota.memoria') || 0) < 10 * 60e3) { registrarErro({ message: 'A memória do navegador não voltou nem depois de recarregar' }, 'memoria'); return; }
  const foco = document.activeElement, ocupado = (foco && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName)) || document.querySelector('#sheet .sheet') || (window.temGravacao && window.temGravacao());
  if (ocupado) { memoriaCaiu(); return; }
  ls.set('pelota.memoria', String(Date.now())); location.reload();
}, 3000); }
window.addEventListener('unhandledrejection', ev => { if (IDB_CAIU.test(String((ev.reason && ev.reason.message) || ev.reason))) memoriaCaiu(); });
window.addEventListener('unhandledrejection', ev => registrarErro(ev.reason instanceof Error ? ev.reason : { message: 'Promessa rejeitada: ' + (ev.reason && (ev.reason.message || ev.reason)) , stack: (ev.reason && ev.reason.stack) || '', code: ev.reason && ev.reason.code, status: ev.reason && ev.reason.status }, 'promessa'));
['warn', 'error'].forEach(n => { const orig = console[n].bind(console); console[n] = (...a) => { orig(...a); const e = a.find(x => x instanceof Error || (x && typeof x === 'object' && x.message && (x.stack || x.code))); if (e) registrarErro(e, 'console'); }; });
document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-sh],[data-act]'); if (el) ULTIMA_ACAO = (el.dataset.sh || el.dataset.act) + (el.dataset.v ? ':' + String(el.dataset.v).slice(0, 30) : ''); }, true);
document.addEventListener('submit', e => { ULTIMA_ACAO = 'form:' + (e.target.id || '?'); }, true);
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } } };
let ABRIR = new URLSearchParams(location.search).get('abrir'); // notificação de erros do app abre direto a aba Erros
const MP_VOLTA = new URLSearchParams(location.search).get('mp'); // volta do Mercado Pago (?mp=ok|erro)
const MP_MOTIVO = String(new URLSearchParams(location.search).get('mpe') || '').replace(/[^a-z0-9]/g, '').slice(0, 20); // por que não conectou
function mpErroTxt(m) {
  if (m === 'negou') return 'O Mercado Pago voltou sem a permissão. Tente de novo e toque em Permitir na página dele.';
  if (m === 'demorou' || m === 'estado') return 'O pedido de conexão venceu. Volte aos Ajustes e toque em Conectar Mercado Pago de novo.';
  return 'Não foi culpa sua: a ligação do Pelota com o Mercado Pago está com problema. Já avisamos o suporte do app.'; }
const novoId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const POSN = { GOL: 'Goleiro', ZAG: 'Zagueiro', LAT: 'Lateral', VOL: 'Volante', MEI: 'Meio-campo', ATA: 'Atacante' };
const DIASN = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
// texto de quando é a pelada: fixa (toda semana) ou evento livre (datas a definir)
function dataBR(iso) { const [y, m, d] = String(iso).split('-').map(Number); const dt = new Date(y, m - 1, d); return `${DIASN[dt.getDay()].toLowerCase()}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`; }
function quandoG(G, curto) { if (G.evento && !G.data) return 'Datas livres';
  if (G.evento && G.data) return (curto ? '' : '⏰ ') + dataBR(G.data) + (G.hora ? (curto ? ' ' : ' às ') + G.hora : '');
  if (G.dia == null) return G.hora || ''; return curto ? DIASN[G.dia] + ' ' + (G.hora || '') : `⏰ ${[0, 6].includes(Number(G.dia)) ? 'Todo' : 'Toda'} ${DIASN[G.dia].toLowerCase()}${G.hora ? ' às ' + G.hora : ''}`; }
// próximo jogo de um grupo (pelo dia fixo ou pela data do evento)
// só o que o administrador marcou (grupos/{id}.marcadas, mantido pelo app do administrador e pelo servidor); sem pelada marcada, sem 📅
function proxJogo(G) { if (!G) return null; const agora = Date.now();
  const m = (G.marcadas || []).find(x => x && x.d && Number(x.f) > agora); if (!m) return null;
  const [hh, mm] = String(m.h || '08:00').split(':').map(Number), d = new Date(m.d + 'T00:00'); d.setHours(hh || 0, mm || 0, 0, 0); return d; }
// calendarinho próprio com o mês e o dia da pelada (o emoji 📅 do iPhone mostra sempre 17 de julho)
const MES3 = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
function calIc(d) { return `<span class="pl-cal" aria-hidden="true"><i>${MES3[d.getMonth()]}</i><b>${d.getDate()}</b></span>`; }
function falta(d, longo) { const h0 = new Date(); h0.setHours(0, 0, 0, 0); const dd = new Date(d); dd.setHours(0, 0, 0, 0); const n = Math.round((dd - h0) / 864e5), hora = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  if (n <= 0) return longo ? (d.getTime() < Date.now() ? 'Rolando agora' : `Hoje, ${hora}`) : 'hoje';
  if (n === 1) return longo ? `Amanhã, ${hora}` : 'amanhã';
  return longo ? `${DIASN[d.getDay()]}, ${hora}` : `em ${n} dias`; }
function proxSabado() { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d.toISOString().slice(0, 10); }
const ERROS = {
  'invalid-credential': 'E-mail ou senha incorretos. Se você entrava com o Google, toque em "Esqueci minha senha" para criar uma senha.', 'wrong-password': 'E-mail ou senha incorretos.', 'user-not-found': 'Não existe conta com esse e-mail.',
  'email-already-in-use': 'Já existe uma conta com esse e-mail. Toque em "Já tenho conta".', 'invalid-email': 'Esse e-mail não parece válido.',
  'weak-password': 'A senha precisa ter pelo menos 6 caracteres.', 'too-many-requests': 'Muitas tentativas. Espere um pouco e tente de novo.',
  'network-request-failed': 'Sem internet. Verifique a conexão.', 'popup-closed-by-user': 'O login com Google foi fechado antes de terminar.',
  'permission-denied': 'Sem permissão para isso.', 'unavailable': 'Sem conexão com o servidor. Tente de novo.'
};
const msgErro = e => { if (!ERROS[e && e.code]) registrarErro(e, 'tratado'); return ERROS[e && e.code] || 'Algo deu errado. Tente de novo.'; };
function aviso(m) { const t = $('toast'); t.textContent = m; t.hidden = true; void t.offsetWidth; t.hidden = false; t.onclick = () => { t.hidden = true; }; clearTimeout(aviso.t); aviso.t = setTimeout(() => t.hidden = true, Math.min(9000, Math.max(4000, String(m).length * 70))); } // fica mais tempo quando o texto é longo

/* ================= Link do app e QR Code ================= */
const LINK_APP = location.origin + location.pathname;
window.linkApp = LINK_APP;
const LINK_BAIXAR = 'https://pelotafc.com.br/baixar'; // link único: iPhone → App Store, Android → Google Play, computador → os dois botões
window.qrSVG = texto => {
  if (!window.qrcode) return '';
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  const n = q.getModuleCount(), m = 2, t = n + m * 2; let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  return `<svg viewBox="0 0 ${t} ${t}" width="100%" role="img" aria-label="QR Code" shape-rendering="crispEdges" style="display:block"><rect width="${t}" height="${t}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
};
const MSG_APP = `⚽ *Pelota FC*\nOrganize sua pelada: lista de presença, sorteio de times equilibrados, notas, artilharia e ranking.\n\n📲 Baixe grátis no iPhone ou no Android:\n${LINK_BAIXAR}`;

/* ================= Leitor de QR Code ================= */
let LEITOR = null;
function carregarJsQR() { if (window.jsQR) return Promise.resolve(); return new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'jsqr.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); }
function extrairCodigo(txt) { const t = String(txt || '').trim(); const m = t.match(/[?&]c=([A-Za-z0-9]{6})(?![A-Za-z0-9])/); if (m) return m[1].toUpperCase(); if (/^[A-Za-z0-9]{6}$/.test(t)) return t.toUpperCase(); return null; }
window.extrairCodigo = extrairCodigo;
async function abrirLeitor() {
  const ov = $('leitor'); ov.hidden = false;
  ov.innerHTML = `<div class="leitor-in"><div class="leitor-top"><b>Aponte para o QR Code do convite</b><button class="btn sm" data-sh="fechar-leitor">Fechar</button></div>
    <div class="leitor-vid"><video id="lv" playsinline muted autoplay></video><div class="leitor-mira"></div></div>
    <p class="leitor-msg" id="leitor-msg">Abrindo a câmera…</p></div>`;
  try {
    await carregarJsQR();
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (ov.hidden) { st.getTracks().forEach(t => t.stop()); return; }
    const v = $('lv'); v.srcObject = st; await v.play();
    LEITOR = { st, v, c: document.createElement('canvas'), on: true };
    $('leitor-msg').textContent = 'Procurando o código…';
    loopLeitor();
  } catch (e) {
    console.warn(e);
    const m = $('leitor-msg'); if (m) m.innerHTML = 'Não consegui abrir a câmera. Permita o acesso à câmera quando o celular perguntar e tente de novo.<br><br>Outro jeito: abra a <b>Câmera</b> do celular, aponte para o QR Code e toque no link que aparecer.';
  }
}
function fecharLeitor() { window.__leitorDono = null; if (LEITOR) { LEITOR.on = false; LEITOR.st.getTracks().forEach(t => t.stop()); LEITOR = null; } const ov = $('leitor'); ov.hidden = true; ov.innerHTML = ''; }
function loopLeitor() {
  if (!LEITOR || !LEITOR.on) return;
  const { v, c } = LEITOR;
  if (v.readyState >= 2 && v.videoWidth) {
    const w = Math.min(640, v.videoWidth), h = Math.round(v.videoHeight * w / v.videoWidth);
    c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, w, h);
    const r = window.jsQR(x.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
    if (r && r.data) {
      const cod = extrairCodigo(r.data);
      if (cod) { const dono = window.__leitorDono; window.__leitorDono = null; fecharLeitor(); if (navigator.vibrate) navigator.vibrate(80); if (dono) dono(cod); else codigoLido(cod); return; }
      const m = $('leitor-msg'); if (m) m.textContent = r.data.includes(location.host) ? 'Esse é o QR Code do app, não de uma pelada. Peça o QR Code da pelada.' : 'Esse QR Code não é de uma pelada do app.';
    }
  }
  setTimeout(() => requestAnimationFrame(loopLeitor), 120);
}
function codigoLido(cod) {
  if (EU) { buscarCodigo(cod); return; }
  ls.set('pelada.convite', cod); aviso('Convite lido! Crie sua conta ou entre para participar.'); ir('criar');
}

/* ================= Estado da casca ================= */
let EU = null, PERFIL = null, TELA = 'carregando', GRUPOS = {}, ABERTO = null, unsubGrupo = null, unsubPerfil = null, CONVITE = null, OCUPADO = false;
const pend = new URLSearchParams(location.search).get('c');
const repUrl = (new URLSearchParams(location.search).get('rep') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16);
if (repUrl.length >= 4) { ls.set('pelota.rep', JSON.stringify({ c: repUrl, t: Date.now() })); if (!pend) history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); }
function repGuardado() { try { const r = JSON.parse(ls.get('pelota.rep') || 'null'); return r && r.c && Date.now() - r.t < 90 * 864e5 ? r.c : ''; } catch (e) { return ''; } }
// Link de presença do WhatsApp (?c=CÓDIGO&p=PELADA&r=sim|nao) ou da notificação (?g=GRUPO&p=PELADA&r=ver).
// Abrir o endereço não registra nada: a resposta só é gravada pelo app, com a pessoa logada.
const respUrl = (() => { const q = new URLSearchParams(location.search), p = q.get('p'), r = q.get('r');
  if (!p || !/^[A-Za-z0-9_-]{1,64}$/.test(p) || !['sim', 'nao', 'ver'].includes(r)) return null;
  const c = (q.get('c') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6), g = (q.get('g') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  return { p, r, c: c || null, g: g || null, t: Date.now() }; })();
if (respUrl) { ls.set('pelota.resp', JSON.stringify(respUrl)); history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); }
function respGuardada() { try { const r = JSON.parse(ls.get('pelota.resp') || 'null'); return r && r.p && Date.now() - r.t < 30 * 60e3 ? r : null; } catch (e) { return null; } }
if (pend && !respUrl) { ls.set('pelada.convite', pend.toUpperCase()); history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); }

// Link recebido (convite ou Vou/Não vou) e ainda sem entrar na conta.
const linkRecebido = () => !!(respGuardada() || ls.get('pelada.convite'));
// Botão único "copiar o código e abrir o app", só no navegador do celular. O app 1.0 ainda não abre por link (só na 1.1):
// o caminho possível é a página do Pelota na loja, que para quem já tem o app mostra "Abrir".
const CEL_IOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const CEL_AND = () => /Android/i.test(navigator.userAgent);
function urlLojaCel() { const L = window.LOJA_CFG || {}; return CEL_IOS() ? (L.apple || APPLE_URL) : CEL_AND() ? (L.play || PLAY_URL) : ''; }
function abrirAppHTML() {
  if (NATIVO() || !urlLojaCel()) return '';
  const rv = respGuardada(), cod = rv ? '' : escH(String(ls.get('pelada.convite') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 6).toUpperCase());
  return abrirAppBotao(cod, !!rv);
}
function abrirAppBotao(cod, resp) {
  const obter = CEL_IOS() ? 'Obter' : 'Instalar';
  if (resp) return '<button type="button" class="ob-link" data-sh="abrir-app" data-v="">Prefiro responder pelo app</button>';
  return `<div class="cod-conv"><span>Código do convite</span><b>${cod}</b></div>
    <button type="button" class="btn primary block" data-sh="abrir-app" data-v="${cod}" style="padding-block:16px;font-size:17px">Copiar código e abrir o app</button>
    <ol class="passos-app"><li>O código é copiado e a loja abre. Lá, toque em <b>Abrir</b> (ou <b>${obter}</b>, se ainda não tem o app).</li><li>No app, toque em <b>Entrar com código</b>.</li><li>${CEL_IOS() ? 'Toque em <b>Colar o código copiado</b>' : 'Cole o código no campo'}. Pronto, a pelada aparece.</li></ol>`;
}
const heroLink = t => `<div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div><p>${t}</p></div>`;
// quem chegou pelo Vou/Não vou vê a resposta escolhida e já o formulário de entrar
function respBanner() { const rv = respGuardada(); if (!rv) return '';
  return `<div class="banner due" style="margin:0 0 4px"><span><b>${rv.r === 'sim' ? 'Você escolheu: ✓ Vou' : rv.r === 'nao' ? 'Você escolheu: ✕ Não vou' : 'Responda à pelada'}</b><br>${rv.r === 'ver' ? 'Entre na sua conta para responder.' : 'Entre na sua conta e a resposta é registrada na hora.'}</span></div>`; }

function mostrarCasca(on) {
  if (on && $('shell').hidden) $('shell').dataset.tela = ''; // voltou de dentro de uma pelada: a carta não anima
  $('shell').hidden = !on; $('app').hidden = on; $('nav').hidden = on;
  if (on) { $('push').hidden = true; document.title = 'Pelota FC'; }
}
// conta criada mas perfil ainda não preenchido: não passa da tela do perfil (antes dava para escapar pelo voltar do Android ou pelas dicas)
const semPerfil = () => !!EU && (!PERFIL || (!PERFIL.apelido && !PERFIL.pos));
function ir(t) { if (semPerfil() && ['minhas', 'codigo', 'convite', 'formar'].includes(t)) t = 'perfil'; TELA = t; mostrarCasca(true); render(); }

/* ================= Telas ================= */
const HERO_BOAS = '<div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div><p>Organize a pelada, sorteie times equilibrados e acompanhe quem é o craque da galera.</p></div>';
function topo(voltar, dir) {
  return `<div class="ob-top">${voltar ? `<button class="btn sm" data-sh="ir" data-v="${voltar}">‹ Voltar</button>` : '<span></span>'}${dir || '<span></span>'}</div>`;
}
function render() {
  if (window.SO_LOJA) return; // app só pelas lojas: a tela "Baixe o app" não é trocada
  const el = $('shell'); let h = '';
  if (TELA === 'boas' && !INTRO_VISTA && !linkRecebido()) TELA = 'intro'; // quem chegou por um link de convite ou de presença vai direto ao ponto
  const t = TELA;
  if (t === 'intro') { el.innerHTML = telaIntro(); el.dataset.tela = t; try { localStorage.setItem('pf_logado', '0'); } catch (e) {} iniciarIntro(); return; }
  if (t === 'carregando') { // o mesmo cartão da tela inicial: nada pisca ao abrir
    // quem já entrou antes vê o cartão na mesma altura da carta de Minhas peladas (a borda de cima não se mexe)
    let logado = false; try { logado = localStorage.getItem('pf_logado') === '1'; } catch (e) {}
    h = (logado ? '<div class="ob-top"><span class="ob-sim" style="background:var(--pitch);color:var(--pitch-ink)">PELOTA FC</span><span class="eu-av" style="visibility:hidden"></span></div>' : '') + HERO_BOAS;
  }
  const abrirApp = t === 'boas' && !respGuardada() && ls.get('pelada.convite') ? abrirAppHTML() : '';
  if (t === 'boas' && abrirApp) h = `${heroLink('Você recebeu um convite para uma pelada!')}${abrirApp}
    <button class="btn block" data-sh="ir" data-v="login">Continuar pelo navegador</button>`;
  else if (t === 'boas') h = `${HERO_BOAS}
    ${respGuardada() ? respBanner() : ls.get('pelada.convite') ? `<div class="banner due"><span><b>Você recebeu um convite!</b><br>Crie sua conta ou entre para participar.</span></div>` : ''}
    <button class="btn primary block" data-sh="ir" data-v="criar">Criar conta</button>
    <button class="btn block" data-sh="ir" data-v="login">Já tenho conta</button>
    ${linkRecebido() ? '' : '<button class="btn block" data-sh="ler-qr">📷 Recebi um QR Code de convite</button>'}`;
  if (t === 'login') h = HERO_BOAS + `<div class="ob-troca">${respGuardada() ? respBanner() : ''}<h2>Entrar</h2><p class="lead">${respGuardada() && !NATIVO() ? 'Use o mesmo e-mail e senha do app.' : 'Bem-vindo de volta.'}</p>
    <form id="f-login" class="stack" novalidate>
      <label class="field"><span>E-mail</span><input type="email" id="l-email" autocomplete="email" inputmode="email" placeholder="seu@email.com" required></label>
      <label class="field"><span>Senha</span><input type="password" id="l-senha" autocomplete="current-password" placeholder="Sua senha" required></label>
      <button class="btn primary block" type="submit">Entrar</button></form>
    <button class="ob-link" data-sh="reset">Esqueci minha senha</button>
    ${respGuardada() ? abrirAppHTML() : ''}
    <p class="sub" style="text-align:center">Não tem conta? <button class="ob-link" data-sh="ir" data-v="criar">Criar conta</button></p>
    <button class="ob-link ob-voltar" data-sh="ir" data-v="boas">‹ Voltar</button></div>`;
  if (t === 'criar') h = HERO_BOAS + `<div class="ob-troca"><h2>Criar conta</h2><p class="lead">Leva menos de um minuto.</p>
    <form id="f-criar" class="stack" novalidate>
      <label class="field"><span>Nome</span><input type="text" id="c-nome2" autocomplete="name" placeholder="Seu nome completo" required></label>
      <label class="field"><span>E-mail</span><input type="email" id="c-email" autocomplete="email" inputmode="email" placeholder="seu@email.com" required></label>
      <label class="field"><span>Senha</span><input type="password" id="c-senha" autocomplete="new-password" placeholder="Mínimo de 6 caracteres" required></label>
      <button class="btn primary block" type="submit">Criar conta</button></form>
    <p class="sub" style="text-align:center;margin:0">Ao criar a conta, você aceita os <a href="/termos.html" target="_blank" rel="noopener">Termos de uso</a> e a <a href="/privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>.</p>
    <button class="ob-link ob-voltar" data-sh="ir" data-v="boas">‹ Voltar</button></div>`;
  if (t === 'perfil' && EU && UIp.parcOk === undefined) { UIp.parcOk = ls.get('pelota.parc.' + EU.uid) === '1' ? true : null; carregarParceiro(true); }
  if (t === 'perfil' && EU && UIp.notasOk === undefined) { const ck = 'pelota.dono.' + EU.uid, tinha = ls.get(ck) === '1'; UIp.notasOk = tinha ? true : null; UIp.notasErro = null; notasServidor('acesso').then(() => { ls.set(ck, '1'); UIp.notasOk = true; if (TELA === 'perfil' && !tinha) render(); }, e => { if (e && e.status === 403) { ls.set(ck, null); UIp.notasOk = false; if (TELA === 'perfil' && tinha) render(); } else if (!tinha) { UIp.notasOk = null; UIp.notasErro = (e && e.message) || 'erro'; if (TELA === 'perfil') render(); } }); }
  if (t === 'perfil') { const p = PERFIL || {}; const pos = UIp.pos || p.pos || 'MEI'; const pronto = !!(p.apelido || p.pos);
    // Painel do dono: botãozinho discreto no canto de cima, só para o dono do app
    const dono = EU && UIp.notasOk ? `<button class="dono-mini" data-sh="dono" aria-label="Painel do dono">${ICO_COROA}<span>Painel do dono</span></button>` : '';
    h = (pronto ? topo('minhas', dono) : (dono ? `<div class="ob-top"><span></span>${dono}</div>` : '')) + `<h2>${pronto ? 'Meu perfil' : 'Seu perfil de jogador'}</h2><p class="lead">É assim que a galera vai te ver.</p>
    ${EU && UIp.parcOk ? `<button class="btn block" data-sh="parceiro" style="margin-bottom:6px">🤝 Área do parceiro${UIp.parc && UIp.parc.rep && !UIp.parc.rep.aceiteOk ? ' · termo para aceitar' : ''}</button>` : ''}
    ${EU && UIp.notasErro && !UIp.notasOk ? `<button class="btn sm" data-sh="dono-verificar" style="align-self:flex-start;margin-bottom:6px">Não consegui verificar o acesso ao painel. Tocar para tentar de novo</button>` : ''}
    <form id="f-perfil" class="stack" novalidate>
      <div class="row" style="gap:14px;flex-wrap:nowrap"><div class="av bg-${pos}" style="width:84px;height:84px;font-size:30px;${(UIp.foto ?? p.foto) ? `background-image:url('${UIp.foto ?? p.foto}');background-size:cover;background-position:center` : ''}">${(UIp.foto ?? p.foto) ? '' : escH(((p.apelido || p.nome || EU.nome || '?').trim()[0] || '?').toUpperCase())}</div>
        <div class="stack" style="gap:6px"><label class="btn sm">${(UIp.foto ?? p.foto) ? 'Trocar foto' : 'Adicionar foto'}<input type="file" accept="image/*" id="p-foto" class="vh"></label>
        <span class="sub">Ela aparece na carta de jogador e nas artes dos prêmios.</span></div></div>
      <div class="dica-foto"><b>📸 Para a foto ficar boa</b><ul><li>De rosto, olhando para a câmera</li><li>Rosto no centro, do peito para cima</li><li>Lugar claro, sem luz atrás de você</li><li>Sem boné ou óculos escuros cobrindo o rosto</li></ul></div>
      <label class="field"><span>Nome</span><input type="text" id="p-nome" value="${escH(p.nome || EU.nome || '')}" required></label>
      <label class="field"><span>Apelido</span><input type="text" id="p-ap" value="${escH(p.apelido || '')}" placeholder="Como te chamam no campo"></label>
      ${campoUFCidade('p', UIp.pcid ?? p.cidade ?? '', UIp.puf ?? p.uf ?? '')}
      <label class="field"><span>WhatsApp</span><input type="tel" id="p-tel" value="${escH(p.tel || '')}" placeholder="(81) 99999-9999"></label>
      <label class="field"><span>Data de nascimento</span><input type="date" id="p-nasc" value="${escH(p.nasc || '')}" min="1930-01-01" max="${new Date().toISOString().slice(0, 10)}" required><span class="sub" style="text-transform:none;letter-spacing:0;font-weight:400">No dia do seu aniversário, a galera das suas peladas recebe um aviso para te dar os parabéns. Para o grupo aparece só o dia e o mês.</span></label>
      <div class="field"><span>Posição principal</span><div class="pick">${Object.entries(POSN).map(([k, n]) => `<button type="button" data-sh="pos" data-v="${k}" aria-pressed="${pos === k}">${n}</button>`).join('')}</div></div>
      <label class="row" style="gap:8px;align-items:flex-start;flex-wrap:nowrap;font-size:14px"><input type="checkbox" id="p-compnota" ${p.compartilharNota !== false ? 'checked' : ''} style="margin-top:3px"><span>Usar minha nota das outras peladas quando eu entrar numa pelada nova <span class="sub" style="display:block">O administrador vê só uma nota sugerida, já ajustada ao nível da pelada.</span></span></label>
      <button class="btn primary block" type="submit">Salvar</button></form>
    ${EU ? `<button class="btn block" data-sh="sair">Sair da conta</button>${EU.email ? `<p class="sub" style="text-align:center">Você entrou como: <b>${escH(EU.email)}</b></p>` : ''}
      <p class="sub" style="text-align:center;margin:0"><a href="/termos.html" target="_blank" rel="noopener">Termos de uso</a> · <a href="/privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></p>
      <button class="btn sm" style="align-self:center;margin-top:8px" data-sh="excluir-ver">Excluir minha conta</button>` : ''}
    ${EU && pronto ? '<button class="ob-link" style="align-self:center;font-size:13px" data-sh="guias-reset">Ver as dicas do app de novo</button>' : ''}`; }
  if (t === 'dono') h = topo('perfil', '<button class="ob-link" style="font-size:13px;padding:4px 0" data-sh="demo">Ver demonstração do app</button>') + abasDono('dono') + telaDono();
  if (t === 'donolista') h = topo('dono') + telaListaDono();
  if (t === 'donogrupos') h = topo('perfil') + abasDono('grupos') + (UIp.supInfo ? `<div class="sup-info"><span>🛟 <b>${UIp.supInfo.novo ? 'Pedido enviado' : 'Pedido já enviado'}</b> · ${escH(UIp.supInfo.nome)} · vale até ${(d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'))(new Date(UIp.supInfo.em + PEDIDO_VALE))}</span><button class="btn sm" data-sh="sup-cancelar" data-v="${escH(UIp.supInfo.gid)}">Retirar</button><button class="btn sm" data-sh="sup-info-ok" aria-label="Fechar">✕</button></div>` : '') + telaGruposDono();
  if (t === 'donoreps') h = topo('perfil') + abasDono('reps') + telaRepsDono();
  if (t === 'donoerros') h = topo('perfil') + abasDono('erros') + telaErrosDono();
  if (t === 'donovitrine') h = topo('perfil') + abasDono('vitrine') + telaVitrine();
  if (t === 'donovitform') h = topo('donovitrine') + telaVitForm();
  if (t === 'donovitviu') h = topo('donovitrine') + telaVitViu();
  if (t === 'donosuporte') h = topo('perfil') + abasDono('suporte') + telaDuvidasDono();
  if (t === 'parceiro') h = topo('perfil') + telaParceiro();
  if (t === 'donorepqr') { const x = repDoQr(), A3 = UIp.repFmt === 'a3', A4 = UIp.repFmt === 'a4' || A3;
    h = topo(UIp.repqr === '_meu' ? 'parceiro' : 'donoreps') + (x ? `<h2>${x.codigo ? 'QR Code de ' + escH(x.nome) : 'Pôster do Pelota FC'}</h2><p class="lead">${x.codigo ? `Quem ler este código abre o Pelota FC. As peladas que essa pessoa criar ficam marcadas como trazidas por <b>${escH(x.codigo)}</b>.` : 'Pôster sem representante: o QR Code abre o Pelota FC.'}</p>
    <div class="pick">${x.codigo ? `<button type="button" data-sh="rep-fmt" data-v="a6" aria-pressed="${!A4}">Cartão pequeno</button>` : ''}<button type="button" data-sh="rep-fmt" data-v="a4" aria-pressed="${UIp.repFmt === 'a4'}">Pôster A4</button><button type="button" data-sh="rep-fmt" data-v="a3" aria-pressed="${UIp.repFmt === 'a3'}">Pôster grande (A3)</button></div>
    <p id="rep-gerando" class="sub" style="text-align:center;margin:0">Montando a arte…</p><img id="rep-cartao" alt="${A3 ? 'Pôster A3' : A4 ? 'Pôster A4' : 'Cartão'} com QR Code${x.codigo ? ' do representante ' + escH(x.nome) : ''}" style="width:min(100%,${A4 ? 420 : 360}px);margin:0 auto;display:block;border-radius:${A4 ? 4 : 10}px;border:1px solid var(--line);box-shadow:0 6px 18px rgba(0,0,0,.08)">
    <div class="num" style="font-weight:700;text-align:center;word-break:break-all">${escH(linkRep(x.codigo))}</div>
    ${A4 ? `<label class="field" style="margin:0"><span>Tamanho do PDF</span><select id="rep-tam" style="width:100%">${Object.entries(PAPEL).map(([k, v]) => `<option value="${k}" ${k === (A3 ? 'A3' : 'A4') ? 'selected' : ''}>${k} · ${v[2]}</option>`).join('')}</select></label><button class="btn primary block" data-sh="rep-pdf">Baixar PDF para imprimir</button><button class="btn block" data-sh="rep-baixar">Baixar imagem (PNG)</button>` : '<button class="btn primary block" data-sh="rep-baixar">Baixar para imprimir (PNG)</button>'}
    ${navigator.share ? '<button class="btn block" data-sh="rep-compartilhar">Compartilhar…</button>' : ''}
    <button class="btn block" data-sh="rep-copiar">Copiar link</button>
    <p class="sub" style="margin:0">${A4 ? 'Escolha o tamanho e baixe o PDF. A4 e A3 saem com ótima qualidade; A2 e A1 também ficam bons para ver de longe, como em muro ou banner. Leve o PDF para qualquer gráfica ou imprima em casa.' : 'Tamanho A6 (10,5 × 14,8 cm) em alta resolução. Imprime bem também como adesivo.'}</p>` : '<p class="lead">Representante não encontrado.</p>'); }
  if (t === 'notas') { const N = UIp.nf || {}, [ano, mm] = (N.mes || '2026-01').split('-'), D = N.dados, L = (D && D.linhas) || [];
    const rs = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fdoc = d => d && d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d && d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : '';
    const situacao = l => { const n = l.nota; if (!n) return '<div class="sub">Nota ainda não emitida.</div>';
      if (n.status === 'ok') return `<div class="small" style="color:var(--pitch)"><b>✓ Nota emitida</b>${n.ambiente !== 'producao' ? ' (teste, sem valor fiscal)' : ''}</div>`;
      if (n.status === 'pendente' || n.status === 'emitindo') return '<div class="sub">Enviando ao Emissor Nacional… o app tenta de novo sozinho.</div>';
      if (n.status === 'erro') return `<div class="banner" style="margin:0"><b>A nota foi recusada.</b> ${escH(n.motivo || '')}</div>`;
      return ''; };
    const F = (D && D.nfse) || null;
    const auto = !F ? '' : F.falta && F.falta.length ? `<div class="banner" style="margin:0"><b>Emissão automática ainda não ligada.</b> Falta: ${escH(F.falta.join(', '))}. Enquanto isso, dá para emitir à mão (no fim da tela).</div>`
      : L.length && L.some(l => l.doc && (!l.nota || l.nota.status === 'erro')) ? '<button class="btn primary block" data-sh="nf-emitir">Emitir as notas deste mês agora</button>' : '';
    const C = UIp.nfc || {}, r = C.r || {}, cert = C.cert || {};
    const sw = (id, on) => `<label class="sw" style="flex:none"><input type="checkbox" id="${id}" data-sh="nfc-toggle" ${on ? 'checked' : ''}><span></span></label>`;
    const cfgNf = C.carregando ? '<div class="panel"><p class="sub" style="margin:0">Carregando a configuração…</p></div>' : C.erro ? `<div class="banner">${escH(C.erro)}</div>` : !C.cfg ? '' : `
    <details class="panel nfc" ${C.aberto ? 'open' : ''} data-nfc><summary><div class="panel-h" style="margin:0"><h3>⚙️ Configuração</h3><span class="sub">${r.ligado ? 'emissão ligada' : 'emissão desligada'} · ${r.ambiente === 'producao' ? 'valendo' : 'teste'}</span></div></summary>
      <div class="stack" style="margin-top:10px">
      <div><div class="nfc-t">Quando emitir</div><div class="seg"><button type="button" aria-pressed="true">Uma por mês</button></div>
        <p class="sub" style="margin:6px 0 0">No dia 1º, sai uma nota para cada organizador com a comissão do mês anterior. Combine com a contadora.</p></div>
      <div><div class="nfc-t">Ambiente</div><div class="seg"><button type="button" data-sh="nfc-amb" data-v="restrita" aria-pressed="${r.ambiente !== 'producao'}">Teste</button><button type="button" data-sh="nfc-amb" data-v="producao" aria-pressed="${r.ambiente === 'producao'}">Valendo</button></div>
        <p class="sub" id="nfc-amb-txt" style="margin:6px 0 0">${r.ambiente === 'producao' ? 'As notas saem de verdade, com valor fiscal.' : 'As notas saem sem valor fiscal, só para conferir. Comece por aqui.'}</p></div>
      <div class="panel nfc-auto"><div class="grow"><b>Emitir notas automaticamente</b>
        <div class="small" style="margin-top:4px"><b>Ligado:</b> o app emite as notas sozinho, sem ninguém entrar no site do governo. Vale para a comissão dos Pix pagos pelo app, numa nota por organizador no dia 1º.<br><b>Desligado:</b> o app não emite nada; as notas ficam por sua conta no site <a href="https://www.nfse.gov.br/EmissorNacional/" target="_blank" rel="noopener">nfse.gov.br</a>.</div></div>${sw('nfc-ligado', r.ligado)}</div>
      <details class="nfc-sub" data-nfcs="emp" ${(C.abre || {}).emp ?? (C.falta && C.falta.some(x => !/certificado/.test(x))) ? 'open' : ''}><summary><b>Dados da empresa</b> <span class="sub">(a contadora informa)</span></summary><div class="stack" style="margin-top:8px">
        <label class="field"><span>CNPJ da empresa</span><input type="text" id="nfc-cnpj" inputmode="numeric" value="${escH(r.cnpj || '')}" placeholder="Só números"></label>
        <label class="field"><span>Inscrição municipal (Recife)</span><input type="text" id="nfc-im" value="${escH(r.im || '')}" placeholder="Se tiver"></label>
        <label class="field"><span>Código do serviço (6 números)</span><input type="text" id="nfc-ctrib" inputmode="numeric" maxlength="6" value="${escH(r.cTribNac || '')}"></label>
        <label class="field"><span>Código NBS</span><input type="text" id="nfc-nbs" inputmode="numeric" value="${escH(r.cNBS || '')}" placeholder="Se a contadora informou"></label>
        <div class="cx-precos"><label class="field"><span>% de tributos do Simples</span><input type="text" id="nfc-ptrib" inputmode="decimal" value="${escH(r.pTotTribSN == null ? '' : String(r.pTotTribSN).replace('.', ','))}" placeholder="Ex.: 6"></label>
        <label class="field"><span>Série das notas</span><input type="text" id="nfc-serie" inputmode="numeric" value="${escH(r.serie || '900')}"></label></div></div></details>
      <details class="nfc-sub" data-nfcs="cert" ${(C.abre || {}).cert ?? !cert.tem ? 'open' : ''}><summary><b>Certificado digital A1</b> <span class="sub">${cert.tem ? (cert.validade ? 'vale até ' + new Date(cert.validade).toLocaleDateString('pt-BR') + (cert.validade - Date.now() < 30 * 864e5 ? ' · renove logo!' : '') : 'instalado') : 'não instalado'}</span></summary><div class="stack" style="margin-top:8px">
        ${cert.titular ? `<div class="small">Titular: <b>${escH(cert.titular)}</b></div>` : ''}
        <div class="field"><span>${cert.tem ? 'Trocar o certificado (.pfx ou .p12)' : 'Arquivo do certificado (.pfx ou .p12)'}</span><label class="btn block nfc-arq">📎 <span id="nfc-arq-nome">Escolher o arquivo</span><input type="file" id="nfc-arq" accept=".pfx,.p12,application/x-pkcs12" hidden></label></div>
        <label class="field"><span>Senha do certificado</span><input type="password" id="nfc-senha" autocomplete="off" placeholder="Só se for enviar um certificado"></label>
        <p class="sub" style="margin:0">O certificado vai direto para o servidor, num lugar que o app não consegue ler de volta.</p></div></details>
      <div class="dq-acoes"><button class="btn" data-sh="nfc-cancelar">Cancelar</button><button class="btn primary" data-sh="nfc-salvar">Salvar</button></div></div></details>`;
    const card = (l, i) => N.editar === l.gid ? `<form id="f-tomador" class="panel stack" style="padding:12px 14px" data-gid="${escH(l.gid)}">
        <b>${escH(l.grupo)}</b><span class="sub">Dados de quem recebe os Pix desta pelada (o organizador).</span>
        <label class="field"><span>Nome completo</span><input id="t-nome" value="${escH(l.nome)}" required></label>
        <label class="field"><span>CPF ou CNPJ</span><input id="t-doc" inputmode="numeric" value="${escH(fdoc(l.doc))}" required></label>
        <label class="field"><span>E-mail (para mandar a nota)</span><input id="t-email" type="email" value="${escH(l.email)}"></label>
        <div class="row" style="gap:8px"><button class="btn primary" type="submit">Salvar</button><button class="btn" type="button" data-sh="nf-editar" data-v="">Cancelar</button></div></form>`
      : `<div class="panel" style="padding:12px 14px;display:grid;gap:6px">
        <div class="row" style="justify-content:space-between;gap:10px;flex-wrap:nowrap"><b>${escH(l.grupo)}</b><b class="num">${rs(l.total)}</b></div>
        <div class="sub">${l.qtd} ${l.qtd === 1 ? 'Pix aprovado' : 'Pix aprovados'} no mês</div>
        <div class="small">Tomador: <b>${escH(l.nome || '—')}</b>${l.doc ? ` · <span style="white-space:nowrap">${l.tipoDoc || 'CPF'} <span class="num">${fdoc(l.doc)}</span></span>` : ''}${l.email ? `<br>${escH(l.email)}` : ''}</div>
        ${l.doc ? '' : '<div class="banner" style="margin:0">O Mercado Pago não informou o CPF deste organizador. Peça a ele e preencha para emitir a nota.</div>'}
        ${situacao(l)}
        <div class="row" style="gap:8px;flex-wrap:wrap">${l.nota && l.nota.status === 'ok' ? `<button class="btn sm primary" data-sh="nf-pdf" data-v="${escH(l.gid)}">Baixar PDF</button>` : l.doc ? `<button class="btn sm" data-sh="nf-copiar" data-v="${i}">Copiar dados da nota</button>` : ''}<button class="btn sm" data-sh="nf-editar" data-v="${escH(l.gid)}">${l.doc ? 'Corrigir dados' : 'Preencher dados'}</button></div></div>`;
    h = topo('perfil') + abasDono('notas') + `<h2>Notas fiscais</h2><p class="lead">Comissão de 1% dos Pix, separada por organizador. Uma nota para cada um, uma vez por mês.</p>
    ${cfgNf}
    <div class="row" style="justify-content:space-between;align-items:center;flex-wrap:nowrap"><button class="btn sm" data-sh="nf-mes" data-v="-1" aria-label="Mês anterior">‹</button><b style="font-size:18px">${MESES[Number(mm) - 1]} de ${ano}</b><button class="btn sm" data-sh="nf-mes" data-v="1" aria-label="Próximo mês">›</button></div>
    ${N.carregando ? '<p class="lead">Somando as comissões…</p>' : N.erro ? `<div class="banner">${escH(N.erro)}</div>` : !L.length ? '<p class="sub">Nenhuma comissão neste mês. Não precisa emitir nota.</p>' : `
    ${auto}
    <div class="panel" style="padding:12px 14px;display:flex;justify-content:space-between;align-items:center"><span>Total do mês · ${L.length} ${L.length === 1 ? 'nota' : 'notas'}</span><b class="num" style="font-size:20px">${rs(D.total)}</b></div>
    <div class="stack" style="gap:10px">${L.map(card).join('')}</div>
    <button class="btn block" data-sh="nf-planilha">Baixar planilha do mês</button>`}
    <details class="panel" style="padding:12px 14px"><summary><b>Emitir à mão (se precisar)</b></summary>
      <a class="btn block" style="margin-top:10px" href="https://www.nfse.gov.br/EmissorNacional/" target="_blank" rel="noopener">Abrir o Emissor Nacional (gratuito)</a><ol class="small" style="padding-left:20px;line-height:1.6;margin:8px 0 0">
      <li>Entre no Emissor Nacional com o gov.br da Kathy ou com o certificado da empresa.</li>
      <li>Toque em <b>Emitir NFS-e</b> e informe o CPF ou CNPJ e o nome do tomador (o organizador).</li>
      <li>Serviço: use o código de <b>agenciamento e intermediação</b> que a contadora indicar.</li>
      <li>Valor e descrição: toque em <b>Copiar dados da nota</b> aqui e cole.</li>
      <li>Emita e mande a nota para o e-mail do organizador.</li></ol>
      <p class="sub" style="margin:8px 0 0">Conta como comissão o Pix aprovado dentro do mês, pelo horário do Recife.</p></details>`; }
  if (t === 'excluir') { const X = UIp.exc || {}, lista = (n, L) => L && L.length ? `<li><b>${n}:</b> ${L.map(escH).join(', ')}</li>` : '';
    h = topo('perfil') + `<h2>Excluir minha conta</h2>
    ${X.carregando ? '<p class="lead">Verificando seus grupos…</p>' : X.bloqueia && X.bloqueia.length ? `<div class="banner" style="border-color:var(--red)"><b>Ainda não dá para excluir.</b> Você é o único administrador de: <b>${X.bloqueia.map(escH).join(', ')}</b>. Abra o grupo, vá em Ajustes e coloque outra pessoa como administradora (ou apague o grupo). Depois volte aqui.</div>` : `
    <p class="lead">Isto apaga sua conta de vez. Não dá para desfazer.</p>
    <ul class="sub" style="line-height:1.6">
      <li>Seu login, seu perfil, sua foto e as notificações deste e de outros celulares são apagados.</li>
      ${lista('Você sai dos grupos', X.sai)}${lista('A administração passa para os outros administradores', X.passa)}${lista('Grupos só seus, que serão apagados', X.apaga)}
      <li>O que o grupo registrou (nome no elenco, gols, notas e pagamentos) continua com o grupo, sem ligação com a sua conta.</li></ul>
    <label class="field"><span>Para confirmar, escreva EXCLUIR</span><input type="text" id="x-conf" autocomplete="off" autocapitalize="characters"></label>
    <button class="btn danger block" data-sh="excluir-ok">Excluir minha conta</button>`}
    <button class="btn block" data-sh="ir" data-v="perfil">Voltar</button>`; }
  const avOk = rid => { try { return !!localStorage.getItem('pelada.avok.' + rid); } catch (e) { return false; } };
  const avAb = g => { const a = GRUPOS[g] && GRUPOS[g].avAberta; return a && a.v === 2 && a.fim > Date.now() && !avOk(a.rid) ? a : null; };
  if (t === 'demohome') h = telaDemoHome();
  if (t === 'minhas') { const ids = Object.keys(GRUPOS); const adm = ids.filter(g => (GRUPOS[g].admins || []).includes(EU.uid)), jog = ids.filter(g => !adm.includes(g));
    const ini = n => { const ws = (n || '?').split(/\s+/).filter(Boolean), g = ws.filter(w => w.length > 2); return escH(((g.length ? g : ws).slice(0, 2).map(w => w[0]).join('')).toUpperCase()); };
    const CRESTS = ['#1B6A36', '#C0392B', '#2F6FD0', '#7E57C2', '#E8742A', '#0E7C7B', '#9A6B00'];
    const cor = g => { let x = 0; for (const ch of g) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return CRESTS[x % CRESTS.length]; };
    const prox = ids.map(g => ({ g, d: proxJogo(GRUPOS[g]) })).filter(x => x.d).sort((a, b) => a.d - b.d)[0];
    const card = (g, adm) => { const G = GRUPOS[g], d = proxJogo(G);
      return `<button class="clube" data-sh="abrir" data-v="${g}" style="--cor:${cor(g)}">${G.escudo ? `<span class="escudo img"><img src="${G.escudo}" alt=""></span>` : `<span class="escudo"><span>${ini(G.nome)}</span></span>`}<span class="grow"><b>${escH(G.nome || 'Pelada')}</b><span class="sub">${G.evento ? '<i class="tag-ev">Evento livre</i>' : ''}${escH(quandoG(G, true))}${d ? ` · <em>${escH(falta(d))}</em>` : ''}</span></span>${adm ? '<span class="papel">Admin</span>' : ''}<span class="seta" aria-hidden="true">›</span></button>`; };
    const nomeEu = (PERFIL?.apelido || PERFIL?.nome || '').split(/\s+/)[0];
    const hr = new Date().getHours(), ola = hr < 5 ? 'Boa noite' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite';
    const eu = PERFIL || {};
    verificarDonoInicio();
    h = `<div class="ob-top"><span class="ob-sim" style="background:var(--pitch);color:var(--pitch-ink)">PELOTA FC</span><span class="ob-dir">${souDono() ? `<button class="dono-bt" data-sh="dono" aria-label="Painel do dono${pendDono() ? ` (${pendDono()} para ver)` : ''}">${ICO_COROA}<span>Painel</span>${pendDono() ? `<span class="dono-n">${pendDono()}</span>` : ''}</button>` : ''}<button class="eu-av" data-sh="ir" data-v="perfil" aria-label="Meu perfil">${ini(eu.apelido || eu.nome)}${fotoImg(fotosEu(eu), 'eu-av-img')}</button></span></div>
    ${cartaAtleta(ola, eu)}
    ${prox ? `<button class="prox-linha" data-sh="abrir" data-v="${prox.g}">${calIc(prox.d)}<span class="grow"><b>${escH(falta(prox.d, true))}</b> · ${escH(GRUPOS[prox.g].nome || 'Pelada')}</span><span class="seta" aria-hidden="true">›</span></button>`
      : ids.length ? '' : `<div class="prox-linha vazio"><span class="pl-ic">⚽</span><span class="grow">Forme seu grupo ou entre com o código de um convite.</span></div>`}
    ${adm.filter(g => window.pedidoSuporte(GRUPOS[g])).map(g => `<div class="alerta-sup"><span class="ic">🛟</span><div class="grow"><b>O suporte do Pelota FC pediu acesso</b><span>${escH(GRUPOS[g].nome || 'Pelada')} · acesso por 24 horas</span>
      <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm sup-sim" data-sh="sup-aceitar" data-v="${g}">Liberar por 24 horas</button><button class="btn sm sup-nao" data-sh="sup-recusar" data-v="${g}">Agora não</button></div></div></div>`).join('')}
    ${ids.filter(avAb).map(g => `<button class="alerta-av" data-sh="avaliar" data-v="${g}"><span class="ic">⭐</span><span><b>Avaliação geral do elenco aberta!</b>${escH(GRUPOS[g].nome || 'Pelada')} · dê sua nota para o elenco</span><span class="ir">Avaliar</span></button>`).join('')}
    ${ids.length ? '' : `<button class="ob-opt conheca" data-sh="demo"><span class="ic" style="background:var(--pitch-soft)">⚽</span><span class="grow"><b>Veja como o app funciona</b><span class="sub">Uma pelada de exemplo, com passo a passo. Leva 1 minuto.</span></span><span class="seta" aria-hidden="true">›</span></button>`}
    ${cartaoCidade()}${cartaoPush()}
    <div class="home-acoes"><button class="btn primary fg-bt" data-sh="formar">+ Formar grupo</button><button class="btn" data-sh="ir" data-v="codigo">📷 Entrar com código</button></div>
    ${adm.length ? `<h3 class="home-sec">Você administra</h3>${adm.map(g => card(g, true)).join('')}` : ''}
    ${jog.length ? `<h3 class="home-sec">Você joga</h3>${jog.map(g => card(g, false)).join('')}` : ''}
    <h3 class="home-sec">Chame a galera</h3>
    <div class="home-conv"><button class="tile" data-sh="ir" data-v="compartilhar"><span class="ic">📲</span><b>Convidar para o app</b><span class="sub">QR Code ou link</span></button>${ids.length ? `<button class="tile" data-sh="ir" data-v="convidar-pelada"><span class="ic">⚽</span><b>Convidar para a pelada</b><span class="sub">Já entra no grupo</span></button>` : ''}</div>`; }
  if (t === 'nova' || t === 'formar') h = telaFormar();
  if (t === 'codigo') h = topo('minhas') + `<h2>Entrar numa pelada</h2><p class="lead">Leia o QR Code de quem já está na pelada, ou digite o código de 6 letras.</p>
    <button class="btn primary block" data-sh="ler-qr" style="padding-block:16px;font-size:16px">📷 Ler QR Code do convite</button>
    <div class="ob-div">ou use o código</div>
    ${CEL_IOS() && navigator.clipboard && navigator.clipboard.readText ? '<button class="btn block" type="button" data-sh="colar-codigo">Colar o código copiado</button>' : ''}
    <form id="f-codigo" class="stack" novalidate><label class="field"><span>Código</span><input type="text" id="cod" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Ex.: SAB8H2" style="text-transform:uppercase;font-size:22px;letter-spacing:.15em;text-align:center" value="${escH(ls.get('pelada.convite') || '')}"></label>
    <button class="btn block" type="submit">Buscar pelada</button></form>`;
  if (t === 'convite' && CONVITE) { const G = CONVITE.grupo; const pre = UIp.prefere || 'mensalista';
    h = topo('minhas') + `${UIp.convResp ? '<div class="banner due" style="margin-bottom:10px"><span><b>Você ainda não faz parte desta pelada.</b><br>Peça para entrar: quando o administrador autorizar, você confirma presença por aqui.</span></div>' : ''}<h2>Você foi convidado!</h2>
    <div class="ob-inv"><div class="h"><span class="sub" style="color:inherit;opacity:.85">Convite para</span><b>${escH(G.nome || 'Pelada')}</b></div>
    <div class="b">${(G.dia != null || G.data || G.evento) ? `<div>${escH(quandoG(G))}${G.evento ? ' · <b>evento livre</b>' : ''}</div>` : ''}<div class="sub">Código ${escH(CONVITE.codigo)}</div></div></div>
    ${G.evento ? '<p class="sub" style="margin:0">É um evento livre, sem cobrança: o administrador marca as datas e você só confirma presença. Quem confirma primeiro garante a vaga.</p>' : `<div class="field"><span>Quero entrar como</span><div class="pick"><button data-sh="pref" data-v="mensalista" aria-pressed="${pre === 'mensalista'}">Mensalista</button><button data-sh="pref" data-v="diarista" aria-pressed="${pre === 'diarista'}">Diarista</button></div>
    <p class="sub" style="margin:4px 0 0">${pre === 'mensalista' ? 'Mensalista entra direto na lista quando tem vaga. O administrador confirma.' : 'Diarista pede vaga a cada pelada e o administrador libera.'}</p></div>`}
    <button class="btn primary block" data-sh="aceitar">Entrar na pelada</button>
    <div class="banner due"><span><b>⏳ Sua entrada vai esperar a autorização do administrador.</b><br>Até ele autorizar, seu nome aparece como pendente no Elenco.</span></div>`; }
  if (t === 'convidar-pelada') { const ids = Object.keys(GRUPOS).sort((a, b) => (GRUPOS[a].nome || '').localeCompare(GRUPOS[b].nome || ''));
    h = topo('minhas') + `<h2>Convidar para minha pelada</h2><p class="lead">Escolha a pelada. A pessoa instala o app e já entra nela.</p>
    ${ids.map(g => { const G = GRUPOS[g]; return `<button class="ob-pel" data-sh="qr-grupo" data-v="${g}"><div class="av bg-MEI">${escH((G.nome || '?').split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase())}</div><span class="grow"><b>${escH(G.nome || 'Pelada')}</b><span class="sub">${escH(quandoG(G, true))} · código ${escH(G.codigo || '')}</span></span><span class="badge2">QR CODE</span></button>`; }).join('')}`; }
  if (t === 'qr-grupo' && UIp.qrg && GRUPOS[UIp.qrg]) { const G = GRUPOS[UIp.qrg], link = LINK_APP + '?c=' + G.codigo;
    const quando = (G.dia != null || G.data || G.evento) ? quandoG(G) + '\n' : '';
    const txt = `⚽ Você está convidado pra *${G.nome || 'pelada'}*!\n${quando}\nEntre na pelada pelo app: ${link}\n${window.comoInstalar(G.codigo)}`;
    UIp.qrLink = link; UIp.qrTxt = txt;
    h = topo('convidar-pelada') + `<h2>${escH(G.nome || 'Pelada')}</h2><p class="lead">Com este QR Code, a pessoa instala o app e <b>já entra nesta pelada</b>.</p>
    <div style="background:#fff;padding:16px;border-radius:14px;border:1px solid var(--line);width:min(100%,320px);margin:0 auto">${window.qrSVG(link)}</div>
    <p class="sub" style="text-align:center;margin:0">Aponte a câmera do celular para o código.</p>
    <div class="num" style="font-weight:700;text-align:center;word-break:break-all">${escH(link)}</div>
    <div class="sub" style="text-align:center">Código da pelada: <b>${escH(G.codigo || '')}</b></div>
    <a class="btn primary block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Enviar convite no WhatsApp</a>
    <button class="btn block" data-sh="copiar-qrg">Copiar link</button>
    ${navigator.share ? '<button class="btn block" data-sh="share-qrg">Compartilhar…</button>' : ''}`; }
  if (t === 'compartilhar') h = topo('minhas') + `<h2>Convidar para o app</h2>
    <p class="lead">Este é o link para baixar o app: no iPhone abre a App Store e no Android a Google Play. Depois a pessoa cria a conta e forma a pelada dela ou entra com um código.</p>
    <div style="background:#fff;padding:16px;border-radius:14px;border:1px solid var(--line);width:min(100%,320px);margin:0 auto">${window.qrSVG(LINK_BAIXAR)}</div>
    <p class="sub" style="text-align:center;margin:0">Peça para a pessoa apontar a câmera do celular para o código.</p>
    <div class="num" style="font-weight:700;text-align:center;word-break:break-all">${escH(LINK_BAIXAR)}</div>
    <a class="btn primary block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(MSG_APP)}">Enviar no WhatsApp</a>
    <button class="btn block" data-sh="copiar-app">Copiar link</button>
    ${navigator.share ? '<button class="btn block" data-sh="share-app">Compartilhar…</button>' : ''}
    <p class="sub" style="margin:0">Para convidar alguém direto para a sua pelada, use o link ou o QR Code que ficam na ⚙️ engrenagem, dentro da pelada.</p>`;
  // antes de trocar a tela: onde estava o cartão verde (carregando) ou a carta (re-desenho de Minhas peladas)
  const velho = el.hidden || !['carregando', 'login', 'criar', 'minhas'].includes(el.dataset.tela) ? null : el.querySelector('.atl-carta') || el.querySelector('.ob-hero');
  const de = velho ? { r: velho.getBoundingClientRect(), hero: velho.classList.contains('ob-hero'), html: velho.innerHTML } : null;
  if (t === 'formar' && FG && el.dataset.tela === 'formar' && FG.rp === FG.p) { const y = window.scrollY; fgLer(); h = telaFormar(); requestAnimationFrame(() => window.scrollTo(0, y)); } // redesenho no meio do preenchimento: não perde o que já foi digitado
  el.innerHTML = `<div class="ob-in${['boas', 'login', 'criar'].includes(t) ? ' ob-centro-baixo' : ''}">${h}</div>`;
  if (t === 'formar' && FG) { FG.rp = FG.p; FG.dir = 0; }
  if (el.dataset.tela !== t) el.scrollTop = 0; // tela nova começa do topo (a rolagem da tela anterior ficava e o ‹ Voltar ia para baixo da hora)
  el.dataset.tela = t;
  if (['minhas', 'boas', 'login', 'criar'].includes(t)) try { localStorage.setItem('pf_logado', t === 'minhas' ? '1' : '0'); } catch (e) {}
  if (t === 'minhas' && de && de.r.height) animarCarta(el, de);
  if (t === 'minhas') { vtExemplosMock(); vtAgendar(); guiaCasa(); contarErros(); }
  if (t === 'donovitform') vtUrlPrev().then(vtPrev);
}
// A carta nasce do cartão verde: mesma posição e altura, e vai crescendo até caber as valências e os números.
function animarCarta(el, de) {
  const c = el.querySelector('.atl-carta');
  if (!c || !c.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = c.getBoundingClientRect(), dy = de.r.top - r.top, dh = Math.abs(de.r.height - r.height);
  if (!de.hero && dh < 2 && Math.abs(dy) < 2) return; // nada mudou de tamanho: não anima
  const ease = 'cubic-bezier(.22,.8,.24,1)', dur = de.hero ? 700 : 380;
  c.animate([{ height: de.r.height + 'px', transform: `translateY(${dy}px)` }, { height: r.height + 'px', transform: 'none' }], { duration: dur, easing: ease });
  if (!de.hero) return;
  // o logo do cartão verde se desfaz devagar, sem sumir de uma vez
  const lg = document.createElement('div'); lg.className = 'ob-hero atl-sai'; lg.innerHTML = de.html; c.appendChild(lg);
  lg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease-out', fill: 'forwards' }).onfinish = () => lg.remove();
  // o conteúdo da carta aparece enquanto ela cresce; o resto da tela chega logo depois
  [...c.children].filter(x => x !== lg).forEach((x, i) => x.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160 + i * 90, easing: ease, fill: 'backwards' }));
  [...c.parentElement.children].filter(x => x !== c).forEach(x => x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 380, delay: x.compareDocumentPosition(c) & 2 ? 380 : 120, easing: 'ease-out', fill: 'backwards' }));
}
const UIp = {};

/* ================= Apresentação (antes do login) =================
   Quem ainda não entrou (ou acabou de sair) vê, uma vez por abertura, o que o app faz. */
let INTRO_VISTA = false, INTRO_T = null;
const IC_INTRO = {
  lista: '<svg viewBox="0 0 24 24"><path d="M9 6h11M9 12h11M9 18h11"/><path d="m3.5 6 1.2 1.2L7 5M3.5 12l1.2 1.2L7 11M3.5 18l1.2 1.2L7 17"/></svg>',
  times: '<svg viewBox="0 0 24 24"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
  caixa: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2"/><path d="M2.5 10h19M6.5 15h4"/></svg>',
  trofeu: '<svg viewBox="0 0 24 24"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>'
};
function telaIntro() {
  const itens = [['lista', 'Presença com um toque', 'Pelo app, pelo WhatsApp ou pela notificação.'],
    ['times', 'Times equilibrados', 'Sorteio pela nota e pela posição de cada um.'],
    ['caixa', 'Caixa em dia', 'Mensalidade e diária no Pix, com baixa sozinha.'],
    ['trofeu', 'Craque da galera', 'Notas, ranking e a arte do craque para postar.']];
  return `<div class="intro">${HERO_BOAS}
    <ul class="intro-lista">${itens.map(([ic, t, d], i) => `<li class="sobe" style="--d:${400 + i * 900}ms"><span class="intro-ic">${IC_INTRO[ic]}</span><span><b>${escH(t)}</b><span class="s">${escH(d)}</span></span></li>`).join('')}</ul>
    <div class="intro-fim sobe" style="--d:${400 + itens.length * 900}ms"><div class="intro-barra"><i></i></div>
      <button class="btn primary block" data-sh="intro-seguir">Continuar</button></div></div>`;
}
// Sem conta: toda vez que o app volta a ser aberto (ficou mais de 1 minuto em segundo plano), começa de novo pela apresentação.
// Menos de 1 minuto não reinicia, para não apagar o que a pessoa digitava (ex.: foi copiar a senha em outro app).
let SAIU_EM = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { SAIU_EM = Date.now(); return; }
  const longe = SAIU_EM && Date.now() - SAIU_EM > 60e3; SAIU_EM = 0;
  if (longe && !EU && ['boas', 'login', 'criar', 'intro'].includes(TELA)) { INTRO_VISTA = false; ir('boas'); }
});
function iniciarIntro() { clearTimeout(INTRO_T); INTRO_T = setTimeout(seguirIntro, matchMedia('(prefers-reduced-motion: reduce)').matches ? 6000 : 9000); }
function seguirIntro() { clearTimeout(INTRO_T); if (TELA !== 'intro') return; INTRO_VISTA = true; const r = $('shell').firstElementChild;
  const vai = () => { if (TELA === 'intro') ir('boas'); };
  if (r && !matchMedia('(prefers-reduced-motion: reduce)').matches) { r.classList.add('saindo'); setTimeout(vai, 280); } else vai(); }

/* ================= Fluxos ================= */
async function carregarPerfil() {
  carregarCobranca().then(() => { if (TELA === 'formar' || TELA === 'dono') render(); }); assinPendente();
  if (unsubPerfil) unsubPerfil();
  return new Promise(res => {
    let first = true;
    unsubPerfil = B.listenDoc('users/' + EU.uid, async s => {
      PERFIL = s.data || null;
      const ids = Object.keys((PERFIL && PERFIL.grupos) || {});
      const gs = {}; await Promise.all(ids.map(async g => { const G = await B.get('grupos/' + g).catch(() => null); if (G) gs[g] = G; }));
      GRUPOS = gs;
      if (first) { first = false; res(); } else if (TELA === 'minhas') render();
    }, e => { console.warn(e); if (first) { first = false; res(); } });
  });
}
// Histórico pessoal de locais (vale para todas as peladas da pessoa)
window.meusLocais = () => (PERFIL && PERFIL.locais) || {};
window.esconderMeuLocal = id => { if (!EU) return; PERFIL = PERFIL || {}; const L = { ...((PERFIL.locais || {})[id] || {}), oculto: true }; PERFIL.locais = { ...(PERFIL.locais || {}), [id]: L }; B.set('users/' + EU.uid, { locais: { [id]: { oculto: true } } }, { merge: true }).catch(e => console.warn(e)); };
window.salvarMeuLocal = (id, L) => { if (!EU) return; PERFIL = PERFIL || {}; PERFIL.locais = { ...(PERFIL.locais || {}), [id]: L }; B.set('users/' + EU.uid, { locais: { [id]: L } }, { merge: true }).catch(e => console.warn(e)); };
async function depoisDoLogin() {
  await carregarPerfil();
  if (semPerfil()) { ir('perfil'); return; }
  ouvirMinhasDuvidas(); ouvirAtleta();
  for (const g of Object.keys(GRUPOS)) conferirMembro(g);
  const rv = respGuardada();
  if (rv) { ls.set('pelota.resp', null); await abrirResposta(rv); return; }
  UIp.convResp = false;
  const conv = ls.get('pelada.convite');
  if (conv) { ls.set('pelada.convite', null); await buscarCodigo(conv); return; }
  // Voltando do Mercado Pago: reabre a pelada direto nos Ajustes.
  const mv = ls.get('pelada.mpVolta');
  if (MP_VOLTA && mv && GRUPOS[mv]) { ls.set('pelada.mpVolta', null); window.__abrirCfgPix = true; abrirGrupo(mv); renovarPush(); return; }
  // Ao abrir o app (ícone ou site), sempre começa em "Minhas peladas".
  ir('minhas');
  renovarPush();
}
// Link de presença: abre a pelada e o app registra a resposta (ou mostra as opções, vindo da notificação)
async function abrirResposta(rv) {
  let gid = rv.g;
  if (!gid && rv.c) { try { const c = await B.get('codigos/' + rv.c); gid = c && c.gid; } catch (e) { console.warn(e); } }
  if (gid && GRUPOS[gid]) { abrirGrupo(gid, { p: rv.p, r: rv.r }); renovarPush(); return; }
  if (rv.c) { UIp.convResp = true; await buscarCodigo(rv.c); return; }
  aviso('Você não faz parte desta pelada.'); ir('minhas');
}
if (MOCK) { window.__resp = abrirResposta; window.__sup = g => suporteDono(g); window.__gid = () => ABERTO; window.__mockGet = p => B.get(p); window.__mockSet = (p, d) => B.set(p, d); window.__uid = () => EU && EU.uid; window.__ir = ir; } // só no modo de teste
async function buscarCodigo(cod) {
  cod = String(cod || '').trim().toUpperCase();
  if (cod.length !== 6) { aviso('O código tem 6 letras.'); ir('codigo'); return; }
  try {
    const c = await B.get('codigos/' + cod);
    if (!c) { aviso('Não achei nenhuma pelada com esse código.'); ls.set('pelada.convite', cod); ir('codigo'); ls.set('pelada.convite', null); return; }
    if (GRUPOS[c.gid]) { aviso('Você já está nessa pelada.'); abrirGrupo(c.gid); return; }
    const G = await B.get('grupos/' + c.gid);
    if (!G) { aviso('Essa pelada não existe mais.'); ir('minhas'); return; }
    CONVITE = { codigo: cod, gid: c.gid, grupo: G }; UIp.prefere = 'mensalista'; ir('convite');
  } catch (e) { aviso(msgErro(e)); ir('minhas'); }
}
async function aceitarConvite() {
  if (OCUPADO || !CONVITE) return; OCUPADO = true;
  const { gid, codigo, grupo } = CONVITE, p = PERFIL || {};
  // sem nome o administrador não sabe quem é ("Sem nome"); cidade é obrigatória para todos: completa o perfil e o convite continua sozinho depois
  const temNome = !!String(p.nome || EU.nome || '').trim();
  if (!temNome || !p.uf || !p.cidade) { OCUPADO = false; ls.set('pelada.convite', codigo); CONVITE = null; ir('perfil'); aviso(temNome ? 'Falta só a sua cidade. Preencha, toque em Salvar e o convite continua.' : 'Coloque seu nome para o administrador saber quem é você.'); return; }
  try {
    await B.batch([
      { op: 'set', path: `grupos/${gid}/membros/${EU.uid}`, data: { niver: p.niver || null, nome: p.nome || EU.nome || '', apelido: p.apelido || '', tel: p.tel || '', pos: p.pos || 'MEI', foto: p.foto || null, prefere: grupo.evento ? null : (UIp.prefere || 'mensalista'), codigo, t: Date.now() } },
      { op: 'merge', path: 'users/' + EU.uid, data: { grupos: { [gid]: { t: Date.now() } } } }
    ]);
    GRUPOS[gid] = grupo; CONVITE = null; aviso('Pronto! Agora é só esperar o administrador autorizar sua entrada.');
    abrirGrupo(gid);
  } catch (e) { aviso(msgErro(e)); }
  OCUPADO = false;
}
/* ================= Formar grupo (passo a passo, como o "Criar escola" do Turma em Dia) =================
   1 nome e cidade · 2 quando joga · 3 times e valores · 4 escudo ("Fazer depois") · 5 conferir + 30 dias grátis → "Formar grupo" (só aqui o grupo
   é criado) · depois: "Grupo formado!" com o convite (QR Code, link, WhatsApp) e "Entrar na minha pelada" (sem Voltar: o grupo já existe)
   Cada "Próximo" guarda o que foi preenchido e a página seguinte entra da direita para a esquerda (Voltar: da esquerda). */
let FG = null;
const FG_TOT = 5;
function fgNovo() { const p = PERFIL || {}; return { p: 1, dir: 1, nome: '', uf: p.uf || '', cidade: p.cidade || '', tipo: 'fixa', dia: 6, hora: '08:00', fim: '09:00', times: 2, por: 5, mens: 80, diaria: 20, gid: null, escudo: null }; }
function fgIr(n) { if (!FG) return; FG.dir = n >= FG.p ? 1 : -1; FG.p = n; TELA = 'formar'; mostrarCasca(true); render(); window.scrollTo(0, 0);
  // página 5 com cobrança: confere se a pessoa já usou os 30 dias grátis (só o 1º grupo tem) e redesenha se mudar
  if (n === 5 && (window.COBRANCA || {}).ligada && FG.semGratis == null) gratisJaUsado().then(v => { FG.semGratis = v; if (FG.p === 5 && TELA === 'formar') render(); }); }
function fgEscudoHTML(g) { const nome = (FG && FG.nome) || 'Pelada', ws = nome.split(/\s+/).filter(Boolean), gg = ws.filter(w => w.length > 2);
  const ini = escH(((gg.length ? gg : ws).slice(0, 2).map(w => w[0]).join('')).toUpperCase() || '?');
  return FG && FG.escudo ? `<span class="fg-esc img"><img src="${FG.escudo}" alt="Escudo"></span>` : `<span class="fg-esc"><span>${ini}</span></span>`; }
function fgLink() { const G = FG && FG.gid && GRUPOS[FG.gid]; return G ? LINK_APP + '?c=' + G.codigo : ''; }
function fgConviteTxt() { const G = GRUPOS[FG.gid] || {}, quando = (G.dia != null || G.evento) ? quandoG(G) + '\n' : '';
  return `⚽ Você está convidado pra *${G.nome || 'pelada'}*!\n${quando}\nEntre no grupo pelo app: ${fgLink()}\n${window.comoInstalar(G.codigo)}`; }
/* Dicas da primeira vez na tela inicial (mesmo jeito das de dentro da pelada, em core.js: guiaGrupo) */
let GUIA_CASA_T = 0;
function guiaCasa() { clearTimeout(GUIA_CASA_T); GUIA_CASA_T = setTimeout(() => {
  if (TELA !== 'minhas' || !EU || !window.tourGuia || document.querySelector('.tour,.vt-bg,.fg-bg')) return;
  const ck = 'pelota.guia.v1.' + EU.uid + '.casa'; if (ls.get(ck)) return;
  const tem = !!document.querySelector('#shell .clube');
  const P = [
    { el: '#shell .atl-carta', t: 'Sua carta de atleta', x: 'A sua nota geral, de 0 a 99, sai das notas que a galera te dá em todas as suas peladas. Só você vê.' },
    { el: '[data-sh=formar]', t: 'Formar grupo', x: 'Crie a sua pelada em 5 passos e chame a galera com um link.' },
    { el: '#shell [data-sh=ir][data-v=codigo]', t: 'Entrar com código', x: 'Recebeu um convite? Leia o QR Code ou digite o código.' },
    ...(tem ? [{ el: '#shell .clube', t: 'Suas peladas', x: 'Toque numa pelada para ver presença, times, notas e o caixa.' }] : []),
    { el: '#shell [data-sh=ir][data-v=perfil]', t: 'Seu perfil', x: 'Foto, posição e seus dados. Lá também dá para ver estas dicas de novo.' }].filter(p => document.querySelector(p.el));
  if (!P.length) return; window.quandoParada(() => { if (TELA !== 'minhas' || window.TOUR_ATIVO && window.TOUR_ATIVO() || document.querySelector('.tour,.vt-bg')) return; ls.set(ck, '1'); window.scrollTo(0, 0); window.tourGuia(P, { fimTxt: 'Entendi', aoCancelar: () => ls.set(ck, null) }); }); }, 1200); }
function telaFormar() {
  if (!FG) FG = fgNovo();
  const n = FG.p, ev = FG.tipo === 'evento';
  const pontos = `<div class="fg-pp" aria-label="${n > FG_TOT ? 'Pronto' : `Passo ${n} de ${FG_TOT}`}">${Array.from({ length: FG_TOT }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div>`;
  // cartão no meio da tela, sempre da mesma altura; só o miolo desliza de uma página para outra
  const pag = (tit, corpo, pe) => `<div class="fg-bg"><div class="fg-card" role="dialog" aria-modal="true" aria-label="Formar grupo">${pontos}
    <div class="fg-in${FG.dir > 0 ? ' fg-vai' : FG.dir < 0 ? ' fg-volta' : ''}"><div class="fg-tit"><span class="fg-rot">${n > FG_TOT ? 'Tudo pronto' : `Passo ${n} de ${FG_TOT}`}</span><h2>${tit}</h2></div><div class="fg-corpo">${corpo}</div></div>
    <div class="fg-pe">${pe}</div></div></div>`;
  const dois = (a, b) => `<div class="fg-dois">${a}${b}</div>`;
  const voltar = `<button class="btn" data-sh="fg-voltar">Voltar</button>`, prox = t => `<button class="btn primary" data-sh="fg-ok">${t || 'Próximo'}</button>`;
  if (n === 1) return pag('Nome do grupo',
    `<label class="field"><span>Nome</span><input type="text" id="n-nome" maxlength="40" placeholder="Ex.: Pelada do Sábado" value="${escH(FG.nome)}" enterkeyhint="next"></label>
    ${campoUFCidade('n', FG.cidade, FG.uf)}`, dois(voltar, prox()));
  if (n === 2) return pag('Quando vocês jogam?',
    `<div class="pick fg-tipo"><button type="button" data-sh="fg-tipo" data-v="fixa" aria-pressed="${!ev}">Toda semana</button><button type="button" data-sh="fg-tipo" data-v="evento" aria-pressed="${ev}">Datas livres</button></div>
    <p class="sub fg-nota">${ev ? 'Sem cobrança. Você marca cada pelada quando quiser.' : 'Com mensalistas e diaristas.'}</p>
    ${ev ? '' : `<label class="field"><span>Dia</span><select id="n-dia">${DIASN.map((d, i) => `<option value="${i}" ${i === FG.dia ? 'selected' : ''}>${d}</option>`).join('')}</select></label>`}
    <div class="fg-2col"><label class="field"><span>Começa</span><input type="time" id="n-hora" value="${escH(FG.hora)}"></label><label class="field"><span>Termina</span><input type="time" id="n-fim" value="${escH(FG.fim)}"></label></div>`,
    dois(voltar, prox()));
  if (n === 3) return pag(ev ? 'Times' : 'Times e valores',
    `<div class="fg-2col"><label class="field"><span>Times</span><select id="n-times">${[2, 3, 4].map(x => `<option ${x === FG.times ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>Na linha, por time</span><input type="number" id="n-por" value="${FG.por}" min="3" max="11" inputmode="numeric"></label></div>
    ${ev ? '' : `<div class="fg-2col"><label class="field"><span>Mensalidade (R$)</span><input type="number" id="n-mens" value="${FG.mens}" min="0" inputmode="numeric"></label><label class="field"><span>Diária (R$)</span><input type="number" id="n-dia2" value="${FG.diaria}" min="0" inputmode="numeric"></label></div>`}`,
    dois(voltar, prox()));
  if (n === 4) { const E = FG.escCmp;
    return pag('Escudo',
    E ? `<div class="esc-cmp">${[[E.sem, 'Sem fundo', 'fg-esc-sem', 1], [E.orig, 'Original', 'fg-esc-orig', 0]].map(([src, lbl, act, pri]) => `<button class="esc-op" data-sh="${act}"><span class="esc-bx xad"><img src="${src}" alt=""></span><span class="esc-bx verde"><img src="${src}" alt=""></span><b>${lbl}</b><span class="btn ${pri ? 'primary' : ''} block">${pri ? 'Usar este' : 'Manter'}</span></button>`).join('')}</div>`
    : `<div class="fg-esc-box">${fgEscudoHTML()}</div>
      <label class="btn block">${FG.escudo ? 'Trocar escudo' : 'Escolher imagem'}<input type="file" accept="image/png,image/webp,image/*" id="fg-escudo" class="vh"></label>
      <p class="sub fg-nota" style="text-align:center">De preferência PNG sem fundo.</p>`,
    dois(voltar, E ? '<span></span>' : prox(FG.escudo ? 'Próximo' : 'Fazer depois'))); }
  if (n === 5) { const COB = !!(window.COBRANCA || {}).ligada, G = { dia: ev ? null : FG.dia, hora: FG.hora, fim: FG.fim, evento: ev };
    return pag('Tudo certo?',
    `<div class="fg-res"><div class="fg-res-h">${fgEscudoHTML()}<span class="grow"><b>${escH(FG.nome)}</b><span class="sub">${escH(FG.cidade)}${FG.uf ? ' · ' + escH(FG.uf) : ''}</span></span></div>
      <div class="fg-res-l"><span>Quando</span><b>${ev ? 'Datas livres' : escH(quandoG(G))}</b></div>
      <div class="fg-res-l"><span>Times</span><b>${FG.times} times de ${FG.por} na linha</b></div>
      ${ev ? '' : `<div class="fg-res-l"><span>Valores</span><b>Mensal R$ ${FG.mens} · Diária R$ ${FG.diaria}</b></div>`}</div>
    ${COB && FG.semGratis === true ? `<div class="fg-gratis"><b>R$ ${PRECO_LOJA()} por mês</b><span>O período grátis vale só no seu primeiro grupo. Cobrados pela ${NOME_LOJA()} e renovados sozinhos todo mês. Cancele quando quiser, nos ajustes da loja. <a href="/termos.html" target="_blank" rel="noopener">Termos</a> · <a href="/privacidade.html" target="_blank" rel="noopener">Privacidade</a></span></div>` : ''}
    ${COB && FG.semGratis !== true ? `<div class="fg-gratis"><b>🎁 ${window.naApple() ? '1º mês grátis' : '30 dias grátis'}</b><span>Só no seu primeiro grupo. Depois, R$ ${PRECO_LOJA()} por mês, cobrados pela ${NOME_LOJA()} e renovados sozinhos todo mês. Cancele quando quiser, nos ajustes da loja. <a href="/termos.html" target="_blank" rel="noopener">Termos</a> · <a href="/privacidade.html" target="_blank" rel="noopener">Privacidade</a></span></div>` : ''}
    ${COB && !podeAssinar() ? `<p class="sub fg-nota" style="text-align:center">Para formar um grupo, baixe o app Pelota FC na Google Play ou na App Store.</p>` : ''}`,
    dois(voltar, COB && !podeAssinar() ? `<a class="btn primary" target="_blank" rel="noopener" href="${LINK_BAIXAR}">Baixar o app</a>` : `<button class="btn primary" data-sh="fg-ok">${COB ? 'Assinar e formar' : 'Formar grupo'}</button>`)); }
  const link = fgLink(), txt = fgConviteTxt();
  UIp.qrLink = link; UIp.qrTxt = txt;
  return pag('Grupo formado! 🎉',
    `<p class="sub fg-nota" style="text-align:center">Quem entrar pelo link ou pelo QR Code já cai no grupo.</p>
    <div class="fg-qr">${window.qrSVG(link)}</div>
    <div class="fg-dois"><a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">WhatsApp</a><button class="btn" data-sh="${navigator.share ? 'share-qrg' : 'copiar-qrg'}">${navigator.share ? 'Compartilhar' : 'Copiar link'}</button></div>
    <p class="sub fg-nota" style="text-align:center">Pix, local e avisos: na ⚙️ dentro do grupo.</p>`,
    `<button class="btn primary block" data-sh="fg-entrar">Entrar na minha pelada</button>`);
}
// lê os campos da página aberta; devolve o texto do erro (ou '')
function fgLer() { const n = FG.p, v = id => ($(id) || {}).value;
  if (n === 1) { FG.nome = (v('n-nome') || '').trim(); FG.uf = v('n-uf') || ''; FG.cidade = v('n-cidade') || '';
    if (!FG.nome) return 'Dê um nome para o grupo.'; if (!FG.uf) return 'Escolha o estado.'; if (!FG.cidade) return 'Escolha a cidade.'; }
  if (n === 2) { if ($('n-dia')) FG.dia = Number(v('n-dia')); FG.hora = v('n-hora') || '08:00'; FG.fim = v('n-fim') || ''; if (!FG.hora) return 'Diga a hora que começa.'; }
  if (n === 3) { FG.times = Number(v('n-times')) || 2; FG.por = Math.max(3, Math.min(11, Number(v('n-por')) || 5)); if ($('n-mens')) { FG.mens = Math.max(0, Number(v('n-mens')) || 0); FG.diaria = Math.max(0, Number(v('n-dia2')) || 0); } }
  return ''; }
async function fgOk(bt) {
  const erro = fgLer(); if (erro) { aviso(erro); return; }
  if (FG.p < 5) return fgIr(FG.p + 1);
  if (FG.p === 5) { const ev = FG.tipo === 'evento', f = { evento: ev, data: null, nome: FG.nome, cidade: FG.cidade, uf: FG.uf, dia: ev ? null : FG.dia, hora: FG.hora, fim: FG.fim, times: FG.times, por: FG.por, mens: FG.mens, diaria: FG.diaria };
    if (bt) bt.disabled = true;
    let token = null;
    if ((window.COBRANCA || {}).ligada && !FG.gid) { try { if (FG.semGratis == null) FG.semGratis = await gratisJaUsado(); token = await comprarAssinatura(FG.semGratis); } catch (e) { if (bt) bt.disabled = false; if (!/cancel/i.test(String(e && e.message))) aviso(e.message || 'A assinatura não foi concluída.'); return; } }
    const ok = FG.gid ? await fgAtualizar(f) : !!(FG.gid = await criarGrupo(f, { abrir: false }));
    if (ok && token) { try { await registrarAssinatura(FG.gid, token); } catch (e) { aviso('O grupo foi formado e a assinatura foi feita. Falta só ligar as duas: o app tenta de novo sozinho.'); } }
    if (ok && FG.escudo) { try { await B.batch([{ op: 'merge', path: `grupos/${FG.gid}/config/geral`, data: { escudo: FG.escudo } }, { op: 'merge', path: 'grupos/' + FG.gid, data: { escudo: FG.escudo } }]); if (GRUPOS[FG.gid]) GRUPOS[FG.gid].escudo = FG.escudo; } catch (e) { aviso('O grupo foi formado, mas o escudo não salvou. Envie de novo nos Ajustes.'); } }
    if (bt) bt.disabled = false;
    if (ok) fgIr(6); return; }
}
// voltou e mudou algo depois de o grupo já existir: só atualiza (não cria outro)
async function fgAtualizar(f) {
  const gid = FG.gid, G = GRUPOS[gid] || {};
  try { await B.batch([{ op: 'merge', path: 'grupos/' + gid, data: { nome: f.nome, dia: f.dia, hora: f.hora, evento: !!f.evento } },
      { op: 'merge', path: `grupos/${gid}/config/geral`, data: { nome: f.nome, cidade: f.cidade, uf: f.uf, dia: f.dia, hora: f.hora, horaFim: f.fim, times: f.times, porTime: f.por, mensal: f.evento ? 0 : f.mens, diaria: f.evento ? 0 : f.diaria, evento: !!f.evento } }]);
    GRUPOS[gid] = { ...G, nome: f.nome, dia: f.dia, hora: f.hora, evento: !!f.evento }; return true; }
  catch (e) { aviso(msgErro(e)); return false; }
}
function fgSalvarEscudo(d) { FG.escudo = d; FG.escCmp = null; fgIr(4); } // vai para o grupo quando ele for formado (passo 5)
document.addEventListener('change', async e => {
  const t = e.target; if (t.id !== 'fg-escudo' || !t.files || !t.files[0] || !FG) return;
  const file = t.files[0]; t.value = '';
  let d; try { d = await window.redimEscudo(file, 520); } catch (err) { aviso('Não consegui abrir essa imagem. Tente outra (PNG ou JPG).'); return; }
  const r = window.semFundo ? await window.semFundo(d) : { ja: true };
  if (r.ja || r.erro || !r.url || r.parte < .03) return fgSalvarEscudo(d);
  FG.escCmp = { orig: d, sem: r.url }; fgIr(4);
});
async function criarGrupo(f, op = {}) {
  if (OCUPADO) return; OCUPADO = true;
  const gid = novoId(), codigo = novoCodigo(), p = PERFIL || {}, now = Date.now();
  const cfg = { nome: f.nome, cidade: f.cidade || '', uf: f.uf || '', dia: f.dia, hora: f.hora, horaFim: f.fim, golSorteio: false, local: '', times: f.times, porTime: f.por, mensal: f.evento ? 0 : f.mens, diaria: f.evento ? 0 : f.diaria, pix: '', restr: [], nivelPublico: false, evento: !!f.evento, dataEvento: f.data || null };
  try {
    await B.batch([
      { op: 'set', path: 'grupos/' + gid, data: { nome: f.nome, dia: f.dia, hora: f.hora, evento: !!f.evento, data: f.data || null, dono: EU.uid, admins: [EU.uid], codigo, criadoEm: now, ...(repGuardado() ? { rep: repGuardado() } : {}) } },
      { op: 'set', path: 'codigos/' + codigo, data: { gid } },
      { op: 'set', path: `grupos/${gid}/config/geral`, data: cfg },
      { op: 'set', path: `grupos/${gid}/membros/${EU.uid}`, data: { niver: p.niver || null, nome: p.nome || EU.nome || '', apelido: p.apelido || '', tel: p.tel || '', pos: p.pos || 'MEI', foto: p.foto || null, prefere: f.evento ? null : 'mensalista', codigo, t: now } },
      { op: 'merge', path: 'users/' + EU.uid, data: { grupos: { [gid]: { t: now } } } }
    ]);
    GRUPOS[gid] = { nome: f.nome, dia: f.dia, hora: f.hora, evento: !!f.evento, data: f.data || null, dono: EU.uid, admins: [EU.uid], codigo };
    OCUPADO = false;
    if (op.abrir === false) return gid;
    aviso('Pelada criada! Agora cadastre o elenco e convide a galera.');
    abrirGrupo(gid); return gid;
  } catch (e) { aviso(msgErro(e)); }
  OCUPADO = false; return null;
}
const NEGADOS = {};
function makeDb(gid) {
  const base = 'grupos/' + gid + '/', unsubs = [];
  // leitura negada: se a pessoa saiu ou foi tirada do grupo, fecha o grupo com o aviso e não vira erro; senão, segue como erro
  const negado = e => async x => {
    if (x && x.code && /permission-denied$/.test(x.code)) { await (NEGADOS[gid] = NEGADOS[gid] || conferirMembro(gid).finally(() => { delete NEGADOS[gid]; })); if (ABERTO !== gid) return; }
    if (e) e(x);
  };
  return {
    unsubs,
    doc(p) {
      const full = base + p, id = p.split('/').pop();
      return {
        set: d => B.set(full, d), update: d => B.set(full, d, { merge: true }), replace: d => B.upd(full, d), delete: () => B.del(full),
        get: async () => { const d = await B.get(full); return { exists: !!d, data: () => d, id }; },
        onSnapshot: (n, e) => { const u = B.listenDoc(full, s => n({ exists: s.exists, data: () => s.data, id }), negado(e)); unsubs.push(u); return u; }
      };
    },
    collection(p) {
      const full = base + p;
      return { onSnapshot: (n, e) => { const u = B.listenCol(full, docs => n({ docs: docs.map(x => ({ id: x.id, data: () => x.data })) }), negado(e)); unsubs.push(u); return u; } };
    }
  };
}
// Ações importantes pedem um segundo toque (nada acontece sem querer): devolve true só no segundo toque
function doisToques(b, texto) {
  if (b.dataset.certeza) { delete b.dataset.certeza; clearTimeout(b._t2); return true; }
  b.dataset.certeza = '1'; b.dataset.orig = b.innerHTML; b.textContent = texto || 'Toque de novo para confirmar'; b.classList.add('confirmar');
  clearTimeout(b._t2); b._t2 = setTimeout(() => { if (b.isConnected && b.dataset.certeza) { delete b.dataset.certeza; b.innerHTML = b.dataset.orig; b.classList.remove('confirmar'); } }, 4000);
  return false;
}
/* ================= Suporte do Pelota FC =================
   O dono do app pede o acesso pelo Painel do dono → Grupos → "Suporte". O administrador da pelada vê um aviso laranja
   na tela inicial (e dentro da pelada) e libera por 24 horas. O dono entra como administrador, sem virar membro.
   Registro curto (acessou, encerrou visita e peladas marcadas pelo suporte), apagado sozinho depois de 7 dias. */
let SUPORTE = null, SUP_T = null;
const PEDIDO_VALE = 2 * 3600e3; // o pedido de suporte vale 2 horas
function logSuporte(gid, acao, texto) {
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  return B.set(`grupos/${gid}/suporteLog/${id}`, { uid: EU.uid, email: EU.email || '', acao, texto: texto || '', em: Date.now(), expiraEm: new Date(Date.now() + 7 * 864e5) }).catch(e => console.warn(e));
}
window.suporteRegistro = (acao, texto) => { if (SUPORTE && ABERTO === SUPORTE.gid) logSuporte(SUPORTE.gid, acao, texto); };
// pedido de suporte esperando o administrador (vale 2 horas)
window.pedidoSuporte = G => { const pd = G && G.suportePedido, su = (G && G.suporte) || {};
  return !!(pd && pd.em && Date.now() - pd.em < PEDIDO_VALE && !(su.ate > Date.now()) && pd.em > (su.em || 0)); };
function mostrarFaixaSuporte() {
  let f = $('sup-faixa');
  if (!SUPORTE) { if (f) f.remove(); document.body.classList.remove('em-suporte'); clearInterval(SUP_T); return; }
  if (!f) { f = document.createElement('div'); f.id = 'sup-faixa'; f.className = 'sup-faixa'; document.body.appendChild(f);
    f.addEventListener('click', e => { const bt = e.target.closest('[data-sup-sair]'); if (bt && doisToques(bt, 'Toque de novo para sair')) sairSuporte(); }); }
  document.body.classList.add('em-suporte');
  const hh = new Date(SUPORTE.ate), hr = String(hh.getHours()).padStart(2, '0') + ':' + String(hh.getMinutes()).padStart(2, '0');
  f.innerHTML = `<span>🛟 <b>Modo suporte</b> · ${escH(SUPORTE.nome || 'Pelada')} · até ${hr}</span><button type="button" data-sup-sair>Sair do suporte</button>`;
  clearInterval(SUP_T); SUP_T = setInterval(() => { if (SUPORTE && Date.now() > SUPORTE.ate) { aviso('O prazo do suporte acabou.'); sairSuporte(); } }, 30e3);
}
// botão "Suporte" no Painel do dono: entra se já está liberado; senão, manda o pedido para o administrador
async function suporteDono(gid) {
  if (OCUPADO) return; OCUPADO = true;
  try {
    const G = await B.get('grupos/' + gid);
    if (!G) { aviso('Esse grupo não existe mais.'); return; }
    const ate = (G.suporte || {}).ate || 0;
    if (ate > Date.now()) {
      if (GRUPOS[gid]) { aviso('Você já faz parte desta pelada: abra pelas suas peladas.'); return; }
      SUPORTE = { gid, ate, nome: G.nome || 'Pelada' }; GRUPOS[gid] = { ...G, _suporte: true };
      await logSuporte(gid, 'entrou'); B.set('grupos/' + gid, { suporteNaPelada: Date.now() }, { merge: true }).catch(e => console.warn(e)); abrirGrupo(gid); return;
    }
    if (window.pedidoSuporte(G)) { UIp.supInfo = { nome: G.nome || 'Pelada', em: G.suportePedido.em, gid }; render(); return; }
    const suportePedido = { em: Date.now(), por: EU.uid };
    await B.set('grupos/' + gid, { suportePedido }, { merge: true });
    UIp.supInfo = { nome: G.nome || 'Pelada', em: suportePedido.em, gid, novo: true }; render();
  } catch (e) { aviso(msgErro(e)); } finally { OCUPADO = false; }
}
function sairSuporte() {
  const s = SUPORTE; if (!s) return;
  logSuporte(s.gid, 'saiu'); if (Date.now() < s.ate) B.set('grupos/' + s.gid, { suporteNaPelada: null }, { merge: true }).catch(e => console.warn(e)); SUPORTE = null; mostrarFaixaSuporte();
  window.pararPelada(); if (unsubGrupo) { unsubGrupo(); unsubGrupo = null; }
  delete GRUPOS[s.gid]; ABERTO = null; ls.set('pelada.ultimo', null);
  ir('donogrupos');
}
// administrador: aceitar ou recusar o pedido, encerrar o suporte e ver o registro
window.suporteAdmin = async (op, gid) => {
  gid = gid || ABERTO; if (!gid || !GRUPOS[gid] || SUPORTE) throw new Error('Abra a sua pelada para isso.');
  if (op === 'log') return (await B.ultimos(`grupos/${gid}/suporteLog`, 'em', 100)).map(x => x.data).filter(x => !x.expiraEm || new Date(x.expiraEm.toDate ? x.expiraEm.toDate() : x.expiraEm) > new Date());
  const agora = Date.now(), d = op === 'liberar' ? { suporte: { ate: agora + 24 * 3600e3, por: EU.uid, em: agora }, suportePedido: null }
    : op === 'recusar' ? { suportePedido: null } : { suporte: { ate: 0, por: EU.uid, em: agora } };
  await B.set('grupos/' + gid, d, { merge: true });
  GRUPOS[gid] = { ...GRUPOS[gid], ...d }; if (ABERTO === gid) window.atualizarGrupo({ ...GRUPOS[gid] }); else if (TELA === 'minhas') render();
};

/* ================= Dúvidas de suporte =================
   O administrador escreve a dúvida em Ajustes → Suporte do Pelota FC. Ela chega no Painel do dono → Suporte técnico
   (com número de pendentes). O dono responde pelo app ou pelo WhatsApp e marca "Dúvida resolvida", que tira do painel. */
/* ================= Carta do atleta (tela inicial) ================= */
let ATLETA = null, UNSUB_ATL = null, NGERAL = null, UNSUB_NG = null;
const NGERAL_get = () => NGERAL;
function ouvirAtleta() {
  if (UNSUB_ATL) { UNSUB_ATL(); UNSUB_ATL = null; } ATLETA = null; if (!EU) return;
  if (UNSUB_NG) { UNSUB_NG(); UNSUB_NG = null; } NGERAL = null;
  UNSUB_NG = B.listenDoc('notaGeral/' + EU.uid, s => { NGERAL = s.exists ? s.data : null; if (TELA === 'minhas') render(); }, e => console.warn(e));
  UNSUB_ATL = B.listenCol('users/' + EU.uid + '/atleta', ds => { ATLETA = ds.map(x => ({ ...x.data, _gid: x.id })); if (TELA === 'minhas') render(); }, e => { console.warn(e); ATLETA = []; });
}
window.salvarAtleta = (gid, r) => { if (!EU || SUPORTE) return; B.set(`users/${EU.uid}/atleta/${gid}`, { ...r, em: Date.now() }).catch(e => console.warn(e)); };
const ATR = { linha: [['tec', 'TEC'], ['fis', 'FÍS'], ['pas', 'PAS'], ['fin', 'FIN'], ['mar', 'DEF']], GOL: [['ref', 'REF'], ['posi', 'POS'], ['sai', 'SAÍ'], ['rep', 'REP'], ['com', 'COM']] };
// Foto do usuário na tela inicial: tenta, em ordem, a foto do perfil e a foto que o administrador colocou no jogador em algum grupo.
// Se uma não abrir (formato ruim, link quebrado), passa para a próxima; se nenhuma abrir, fica a inicial do nome.
function fotosEu(eu) {
  const ok = f => typeof f === 'string' && (/^data:image\//.test(f) || /^https:\/\//.test(f));
  return [...new Set([eu && eu.foto, ...(ATLETA || []).filter(x => GRUPOS[x._gid]).map(x => x.fotoGrupo)].filter(ok))];
}
function fotoImg(L, cls) { return L.length ? `<img class="${cls}" src="${escH(L[0])}" alt="" data-alt="${escH(L.slice(1).join('\n'))}" onerror="fotoFalhou(this)">` : ''; }
window.fotoFalhou = img => { const r = (img.dataset.alt || '').split('\n').filter(Boolean); if (r.length) { img.dataset.alt = r.slice(1).join('\n'); img.src = r[0]; } else img.remove(); };
// Botão "👑 Painel" na tela inicial: só para o dono do app. O servidor confirma uma vez e o aparelho guarda;
// para quem não é dono, a conferência se repete no máximo uma vez por semana.
const ICO_COROA = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M3 7l4.5 4L12 5l4.5 6L21 7l-2 11H5z"/></svg>';
function souDono() { return !!(EU && (UIp.notasOk || ls.get('pelota.dono.' + EU.uid) === '1')); }
let DONO_CK = false;
function verificarDonoInicio() {
  if (!EU || DONO_CK || souDono()) return; const k = 'pelota.donock.' + EU.uid, t = Number(ls.get(k)) || 0;
  if (Date.now() - t < 7 * 864e5) return; DONO_CK = true;
  notasServidor('acesso').then(() => { ls.set('pelota.dono.' + EU.uid, '1'); UIp.notasOk = true; if (TELA === 'minhas') render(); },
    e => { if (e && e.status === 403) ls.set(k, String(Date.now())); });
}
function cartaAtleta(ola, eu, F) { // F: dados de exemplo (demonstração)
  const NGERAL = F ? F.NG : NGERAL_get(); const T0 = F ? F.L : (ATLETA || []), vivos = F ? T0 : T0.filter(x => GRUPOS[x._gid]);
  // jogos, gols, assistências e craque valem para sempre, mesmo de grupo apagado ou de onde a pessoa saiu (T0).
  // nota e posição saem dos grupos de hoje; sem nenhum com nota, ficam as dos grupos antigos.
  const L = vivos.some(x => x.ovr != null) ? vivos : vivos.concat(T0.filter(x => !vivos.includes(x))), vis = L.filter(x => x.ovr != null), w = x => 1 + (x.j || 0), soma = f => L.reduce((t, x) => t + (Number(x[f]) || 0), 0);
  const peso = k => vis.filter(x => x.kind === k).reduce((t, x) => t + w(x), 0), kind = peso('GOL') > peso('linha') ? 'GOL' : 'linha', vk = vis.filter(x => x.kind === kind);
  let ovrG = vis.length ? Math.round(vis.reduce((t, x) => t + x.ovr * w(x), 0) / vis.reduce((t, x) => t + w(x), 0)) : null;
  const pos = (() => { const c = {}; L.forEach(x => { c[x.pos] = (c[x.pos] || 0) + w(x); }); return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; })();
  let atr = vk.length ? ATR[kind].map(([k, n]) => { const W = vk.reduce((t, x) => t + w(x), 0), v = vk.reduce((t, x) => t + (Number((x.crit || {})[k]) || 3) * w(x), 0) / W; return [n, Math.round(v * 20)]; }) : null;
  // nota geral do app (mesma régua para todo mundo), quando o servidor já calculou e a pessoa tem avaliação visível
  if (NGERAL && NGERAL.ovr != null && vis.length) { ovrG = NGERAL.ovr; const kg = NGERAL.kind === 'GOL' ? 'GOL' : 'linha'; atr = ATR[kg].map(([k, n]) => [n, Math.round(Number((NGERAL.crit || {})[k]) || 60)]); }
  const posG = NGERAL && NGERAL.pos && vis.length ? NGERAL.pos : null;
  const nome = (eu.apelido || eu.nome || 'Atleta').split(/\s+/)[0];
  const fotos = F ? [F.foto] : fotosEu(eu);
  const tier = ovrG == null ? 'neutro' : ovrG >= 80 ? 'ouro' : ovrG >= 60 ? 'prata' : 'bronze';
  const POSN = { GOL: 'Goleiro', ZAG: 'Zagueiro', LAT: 'Lateral', VOL: 'Volante', MEI: 'Meio-campo', ATA: 'Atacante' };
  // temporadas: soma dos números de cada ano em todas as peladas, inclusive as de grupos que não existem mais
  const anos = {}; T0.forEach(x => Object.entries(x.anos || {}).forEach(([y, v]) => { const a = anos[y] = anos[y] || { j: 0, g: 0, a: 0, mvp: 0 }; for (const k in a) a[k] += Number(v[k]) || 0; }));
  const anoAtual = String(new Date().getFullYear()), lista = [...new Set([anoAtual, ...Object.keys(anos)])].sort().reverse(), ano = UIp.temporada && (lista.includes(UIp.temporada) || UIp.temporada === 'todas') ? UIp.temporada : anoAtual;
  const tudo = { j: 0, g: 0, a: 0, mvp: 0 }; Object.values(anos).forEach(v => { for (const k in tudo) tudo[k] += v[k]; });
  const T = ano === 'todas' ? tudo : anos[ano] || { j: 0, g: 0, a: 0, mvp: 0 };
  return `<div class="atl-carta"><span class="hh-ola">${ola}${nome ? ', ' + escH(nome) : ''}.</span>
    <div class="atl-corpo"><div class="atl-esc-wrap"><div class="atl-escudo ${tier}"><span class="atl-foto">${escH((nome[0] || '?').toUpperCase())}${fotoImg(fotos, 'atl-foto-img')}</span>${ovrG != null ? `<span class="atl-nivel">${ovrG}</span>` : ''}</div>${(posG || pos) ? `<span class="atl-pos">${escH(POSN[posG || pos] || posG || pos)}</span>` : ''}</div>
      <div class="atl-dir">${atr ? atr.map(([n, v]) => `<div class="atl-at"><span>${n}</span><b>${Math.max(0, Math.min(99, v))}</b></div>`).join('')
        : `<p class="atl-vazio">${L.length ? 'Seus números aparecem depois da primeira avaliação da galera.' : (Object.keys(GRUPOS).length ? 'Abra suas peladas para montar sua carta.' : 'Sua carta de atleta aparece aqui depois que você entrar no elenco de uma pelada.')}</p>`}</div></div>
    <div class="atl-meus"><div class="atl-meus-top"><span class="atl-tit">Meus números</span><label class="atl-temp"><span>${ano === 'todas' ? 'Todas as temporadas' : 'Temporada ' + ano.slice(2)}</span><i aria-hidden="true">▾</i><select data-temporada aria-label="Escolher temporada">${lista.map(y => `<option value="${y}" ${y === ano ? 'selected' : ''}>Temporada ${y.slice(2)}</option>`).join('')}<option value="todas" ${ano === 'todas' ? 'selected' : ''}>Todas as temporadas</option></select></label></div>
      <div class="atl-stats"><div><b>${T.j}</b><span>jogos</span></div><div><b>${T.g}</b><span>gols</span></div><div><b>${T.a}</b><span>assist.</span></div><div><b>${T.mvp}</b><span>craque</span></div></div>${F || !T0.length ? '' : '<button type="button" class="atl-como atl-grupos" data-sh="num-grupos">Ver por grupo</button>'}
</div><p class="atl-priv">Só você vê sua carta. A nota é calculada com o cruzamento das avaliações de todos os jogadores do Pelota FC. <button type="button" class="atl-como" data-sh="nota-como">Como é calculada?</button></p></div>`;
}
// de onde vem cada jogo: os números da temporada escolhida, grupo por grupo (inclusive os que acabaram ou de onde a pessoa saiu)
function sheetNumGrupos() {
  const ano = UIp.temporada || String(new Date().getFullYear()), Z = { j: 0, g: 0, a: 0, mvp: 0 }, s = (n, um, v) => `<b>${n}</b> ${n === 1 ? um : v}`;
  const num = x => { const r = { ...Z }; for (const [y, v] of Object.entries(x.anos || {})) if (ano === 'todas' || y === ano) for (const k in r) r[k] += Number(v[k]) || 0; return r; };
  const txt = r => [s(r.j, 'jogo', 'jogos'), s(r.g, 'gol', 'gols'), s(r.a, 'assist.', 'assist.'), s(r.mvp, 'craque', 'craque')].join(' · ');
  const L = (ATLETA || []).map(x => ({ n: x.grupo || 'Pelada', eu: !!GRUPOS[x._gid], r: num(x) })).filter(x => x.eu || x.r.j || x.r.g || x.r.a || x.r.mvp).sort((a, b) => b.eu - a.eu || b.r.j - a.r.j || a.n.localeCompare(b.n));
  const tot = { ...Z }; L.forEach(x => { for (const k in tot) tot[k] += x.r[k]; });
  window.openSheet('Meus números por grupo', `<div class="stack"><p class="sub" style="margin:0">${ano === 'todas' ? 'Todas as temporadas' : 'Temporada ' + escH(ano.slice(2))}. Jogos e gols ficam na sua carta para sempre.</p>
    <div class="list">${L.map(x => `<div class="item"><div class="grow"><div class="name">${escH(x.n)}</div>${x.eu ? '' : '<div class="sub">Você não está mais neste grupo</div>'}<div class="sub num">${txt(x.r)}</div></div></div>`).join('') || '<div class="sub">Nenhum jogo nesta temporada.</div>'}</div>
    ${L.length > 1 ? `<div class="sub num" style="border-top:2px solid var(--line);padding-top:10px"><b>Total</b>: ${txt(tot)}</div>` : ''}</div>`);
}
let MINHAS_DUV = [], UNSUB_DUV = null, DUV_DONO = null, UNSUB_DUV_DONO = null;
function ouvirMinhasDuvidas() {
  if (UNSUB_DUV) { UNSUB_DUV(); UNSUB_DUV = null; } MINHAS_DUV = [];
  if (!EU) return;
  UNSUB_DUV = B.listenOnde('suporte', 'uid', EU.uid, ds => { MINHAS_DUV = ds.map(x => ({ id: x.id, ...x.data })).sort((a, b) => b.em - a.em); if (window.atualizarDuvidas) window.atualizarDuvidas(); }, e => console.warn(e));
}
// dono: começa a ouvir as dúvidas abertas na primeira vez que abre o painel; devolve quantas estão pendentes
// Contadores do Painel do dono: tipos de erro que ainda estão na lista (some quando você toca em "Apagar")
// e pedidos de suporte abertos. Aparecem na aba Erros e no botão 👑 Painel da tela inicial.
let DONO_ERR_N = 0, ERRS_EM = 0;
function errosN() { return (UIp.erros || {}).lista ? gruposErros().length : DONO_ERR_N; }
function contarErros() {
  if (!souDono() || Date.now() - ERRS_EM < 10 * 6e4) return; ERRS_EM = Date.now();
  B.ultimos('erros', 'em', 500).then(l => { const n = new Set((l || []).map(x => x.data.chave || x.data.msg)).size; if (n !== DONO_ERR_N) { DONO_ERR_N = n; if (TELA === 'minhas' || /^dono/.test(TELA)) render(); } }).catch(e => console.warn(e));
}
function pendDono() { return errosN() + (UIp.notasOk ? ouvirDuvidasDono() : 0); }
function ouvirDuvidasDono() {
  if (!UNSUB_DUV_DONO && EU && UIp.notasOk) UNSUB_DUV_DONO = B.listenOnde('suporte', 'status', 'aberto', ds => {
    DUV_DONO = ds.map(x => ({ id: x.id, ...x.data })).sort((a, b) => a.em - b.em); if (/^dono/.test(TELA)) render(); }, e => console.warn(e));
  return DUV_DONO ? DUV_DONO.length : 0;
}
const ultimaResp = d => (d.respostas || []).slice(-1)[0] || null;
window.minhasDuvidas = gid => MINHAS_DUV.filter(d => d.gid === gid);
window.duvidaNaoLida = gid => MINHAS_DUV.some(d => d.gid === gid && (d.respostas || []).some(r => r.de === 'dono' && r.em > (d.lidoGrupo || 0)));
window.meuWhats = () => (PERFIL && PERFIL.tel) || '';
window.suporteDuvida = async (op, a) => {
  if (op === 'enviar') {
    const gid = ABERTO, G = GRUPOS[gid]; if (!gid || !G || SUPORTE) throw new Error('Abra a sua pelada para isso.');
    const texto = String(a.texto || '').trim().slice(0, 1000); if (texto.length < 5) throw new Error('Escreva a sua dúvida.');
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await B.set('suporte/' + id, { gid, grupo: G.nome || 'Pelada', uid: EU.uid, nome: (PERFIL && (PERFIL.apelido || PERFIL.nome)) || EU.nome || '', tel: String(a.tel || '').replace(/\D/g, '').slice(0, 13), email: EU.email || '', texto, em: Date.now(), status: 'aberto', respostas: [], lidoGrupo: Date.now() });
    return;
  }
  const d = MINHAS_DUV.find(x => x.id === a.id); if (!d) return;
  if (op === 'responder') { const texto = String(a.texto || '').trim().slice(0, 1000); if (!texto) throw new Error('Escreva a mensagem.');
    await B.set('suporte/' + d.id, { respostas: [...(d.respostas || []), { de: 'grupo', texto, em: Date.now() }], status: 'aberto', lidoGrupo: Date.now() }, { merge: true }); }
  if (op === 'lido') await B.set('suporte/' + d.id, { lidoGrupo: Date.now() }, { merge: true });
};
window.recalcNotaGeral = async () => { const t = await B.token(); const r = await fetch('https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/notaGeralAgora', { method: 'POST', headers: { Authorization: 'Bearer ' + t } }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.erro || 'Não deu certo.'); return j; };
function telaDuvidasDono() {
  const L = DUV_DONO; if (!L) return '<h2>Suporte técnico</h2><p class="lead">Carregando as dúvidas…</p>';
  const hora = ms => { const d = new Date(ms); return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  return `<h2>Suporte técnico</h2><p class="lead">${L.length ? `${L.length} dúvida${L.length === 1 ? '' : 's'} esperando. Responda pelo app ou pelo WhatsApp e marque como resolvida.` : 'Nenhuma dúvida esperando. 🙌'}</p>
  ${L.map(d => { const fone = d.tel ? (d.tel.length <= 11 ? '55' + d.tel : d.tel) : '', ult = ultimaResp(d), novaDoGrupo = ult && ult.de === 'grupo';
    const wa = `https://wa.me/${fone}?text=${encodeURIComponent(`Olá, ${d.nome || ''}! Aqui é do suporte do Pelota FC, sobre a sua dúvida na pelada ${d.grupo}: "${d.texto.slice(0, 200)}"`)}`;
    return `<div class="panel duv-card"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:nowrap"><b>${escH(d.grupo)}</b><span class="small">${hora(d.em)}</span></div>
    <div class="sub">${escH(d.nome || 'Administrador')}${d.tel ? ' · ' + escH(d.tel) : ''}${d.email ? ' · ' + escH(d.email) : ''}${novaDoGrupo ? ' · <b style="color:#B8450F">nova mensagem</b>' : ''}</div>
    <div class="duv-msg duv-grupo">${escH(d.texto)}</div>
    ${(d.respostas || []).map(r => `<div class="duv-msg ${r.de === 'dono' ? 'duv-dono' : 'duv-grupo'}">${escH(r.texto)}<span>${r.de === 'dono' ? 'Você' : escH(d.nome || 'Grupo')} · ${hora(r.em)}</span></div>`).join('')}
    <textarea id="duv-r-${d.id}" rows="2" placeholder="Responder pelo app…"></textarea>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm primary" data-sh="duv-responder" data-v="${d.id}">Responder no app</button>${fone ? `<a class="btn sm" target="_blank" rel="noopener" href="${wa}">WhatsApp</a>` : ''}<button class="btn sm" data-sh="suporte-dono" data-v="${escH(d.gid)}">🛟 Acessar a pelada</button><button class="btn sm duv-ok" data-sh="duv-resolver" data-v="${d.id}">✅ Dúvida resolvida</button></div></div>`; }).join('')}`;
}

const compartilhar = {
  save: async ({ filename, data, type }) => {
    const file = new File([data], filename, { type: type || 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file] }); return { status: 'saved' }; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(data); a.download = filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000); return { status: 'saved' };
  }
};
function abrirGrupo(gid, resp) {
  const G = GRUPOS[gid]; if (!G) { ir('minhas'); return; }
  ABERTO = gid; ls.set('pelada.ultimo', gid); mostrarCasca(false);
  carregarCobranca().then(() => { if (ABERTO === gid && GRUPOS[gid] && window.atualizarGrupo) window.atualizarGrupo({ ...GRUPOS[gid] }); });
  const sup = !!(SUPORTE && SUPORTE.gid === gid); mostrarFaixaSuporte();
  window.iniciarPelada({ eu: { nome: (PERFIL && PERFIL.nome) || EU.nome || '', apelido: (PERFIL && PERFIL.apelido) || '', pos: (PERFIL && PERFIL.pos) || '', foto: (PERFIL && PERFIL.foto) || null, tel: (PERFIL && PERFIL.tel) || '' }, db: makeDb(gid), uid: EU.uid, isAdmin: sup || (G.admins || []).includes(EU.uid), grupo: { ...G }, gid, dl: compartilhar, resp: resp || null, suporte: sup });
  if (unsubGrupo) unsubGrupo();
  unsubGrupo = B.listenDoc('grupos/' + gid, s => { if (sup && s.exists && !((s.data.suporte || {}).ate > Date.now())) { aviso('O administrador encerrou o suporte desta pelada.'); sairSuporte(); return; } if (!s.exists) { if (ABERTO === gid) { delete GRUPOS[gid]; aviso('Este grupo foi apagado.'); window.voltarGrupos(); } return; } GRUPOS[gid] = s.data; window.atualizarGrupo({ ...s.data }); }, e => console.warn(e));
}
window.voltarGrupos = () => {
  if (DEMO) { window.pararPelada(); ir('demohome'); window.scrollTo(0, 0); return; } // na demonstração, "‹" volta para a tela inicial de exemplo
  if (SUPORTE) { sairSuporte(); return; }
  window.pararPelada(); if (unsubGrupo) { unsubGrupo(); unsubGrupo = null; }
  ABERTO = null; ls.set('pelada.ultimo', null);
  if (!EU) { ir('boas'); return; }
  ir('minhas'); carregarPerfil().then(() => TELA === 'minhas' && render());
};
window.mudarAdmins = async admins => {
  if (!ABERTO) return;
  admins = [...new Set(admins)];
  if (!admins.length) { aviso('A pelada precisa de pelo menos um administrador.'); return; }
  try { await B.set('grupos/' + ABERTO, { admins }, { merge: true }); aviso('Administradores atualizados.'); } catch (e) { aviso(msgErro(e)); }
};
// Passar o grupo para outro administrador (só o dono). A cobrança da assinatura (fase 2) passa a ir para o novo dono, sem novo período grátis.
window.passarDono = async uid => {
  const G = GRUPOS[ABERTO]; if (!ABERTO || !G || G.dono !== EU.uid) throw new Error('Só o dono pode passar o grupo.');
  if (!(G.admins || []).includes(uid)) throw new Error('A pessoa precisa ser administradora.');
  const donoDesde = Date.now();
  await B.set('grupos/' + ABERTO, { dono: uid, donoDesde, donoAnterior: EU.uid }, { merge: true });
  GRUPOS[ABERTO] = { ...G, dono: uid, donoDesde, donoAnterior: EU.uid }; window.atualizarGrupo({ ...GRUPOS[ABERTO] });
};
// Apagar o grupo (só quem criou): limpa as coleções, o código do convite e o grupo.
const COLS_GRUPO = ['config', 'jogadores', 'peladas', 'presencas', 'locais', 'caixa', 'avisos', 'mural', 'avaliacoes', 'notificacoes', 'notas', 'respExtras', 'membros', 'suporteLog'];
window.apagarGrupo = async () => {
  const gid = ABERTO, G = GRUPOS[gid]; if (!gid || !G || G.dono !== EU.uid) { aviso('Só quem criou o grupo pode apagá-lo.'); return; }
  window.soltarPelada();
  try {
    for (const c of COLS_GRUPO) {
      const ids = await B.listar(`grupos/${gid}/${c}`).catch(() => []);
      const alvo = c === 'membros' ? ids.filter(u => u !== EU.uid) : ids;
      for (let i = 0; i < alvo.length; i += 400) await B.batch(alvo.slice(i, i + 400).map(id => ({ op: 'del', path: `grupos/${gid}/${c}/${id}` }))).catch(e => console.warn(e));
    }
    await B.del(`grupos/${gid}/votos/${EU.uid}`).catch(() => { });
    if (G.codigo) await B.del('codigos/' + G.codigo).catch(e => console.warn(e));
    await B.del(`grupos/${gid}/membros/${EU.uid}`).catch(() => { });
    await B.del('grupos/' + gid);
    await B.tirarGrupo(EU.uid, gid).catch(e => console.warn(e));
    delete GRUPOS[gid]; aviso('Grupo apagado.'); window.voltarGrupos();
  } catch (e) { aviso(msgErro(e)); if (ABERTO === gid) abrirGrupo(gid); }
};
// Sair do grupo (quem não criou): deixa de ser membro e de ser administrador.
// O administrador recusou ou tirou a pessoa: o grupo sai da lista dela. Só conclui se o banco responde normal para o grupo
// antes e depois e nega só a ficha de membro (assim uma falha passageira de login não tira ninguém).
async function conferirMembro(gid) {
  if (!EU || DEMO || SUPORTE) return; const uid = EU.uid, G = GRUPOS[gid]; if (!G || (G.admins || []).includes(uid)) return;
  const grupoOk = async () => { try { const g = await B.get('grupos/' + gid); return !!g && !(g.admins || []).includes(uid); } catch (e) { return false; } };
  try { if (!(await grupoOk())) return;
    try { if (await B.get(`grupos/${gid}/membros/${uid}`)) return; } catch (e) { if (e.code !== 'permission-denied') return; }
    if (!(await grupoOk()) || !EU || EU.uid !== uid) return;
    await B.tirarGrupo(uid, gid); delete GRUPOS[gid]; aviso(`Você não faz mais parte de ${G.nome || 'um grupo'}.`);
    if (ABERTO === gid) window.voltarGrupos(); else if (TELA === 'minhas') render();
  } catch (e) { console.warn(e); }
}
window.sairGrupo = async () => {
  const gid = ABERTO, G = GRUPOS[gid]; if (!gid || !G) return;
  window.soltarPelada();
  try {
    if ((G.admins || []).includes(EU.uid)) await B.set('grupos/' + gid, { admins: G.admins.filter(u => u !== EU.uid) }, { merge: true });
    await B.del(`grupos/${gid}/membros/${EU.uid}`).catch(e => console.warn(e));
    await B.tirarGrupo(EU.uid, gid);
    delete GRUPOS[gid]; aviso('Você saiu do grupo.'); window.voltarGrupos();
  } catch (e) { aviso(msgErro(e)); if (ABERTO === gid) abrirGrupo(gid); }
};
window.sincronizarGrupo = async d => { if (ABERTO) try { GRUPOS[ABERTO] = { ...(GRUPOS[ABERTO] || {}), ...d }; await B.set('grupos/' + ABERTO, d, { merge: true }); } catch (e) { console.warn(e); } };

/* ================= Notificações no celular (Web Push) ================= */
const URL_CHAVE = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/chavePush';
/* ---------- Pix automático (Mercado Pago) ---------- */
const URL_PIX = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/criarPix';
const URL_MPCONTA = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/mpConectar';
const URL_CONTA = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/excluirConta';
// excluir a própria conta: 'verificar' (o que vai acontecer) ou 'excluir'
async function contaServidor(acao) {
  if (MOCK) { if (acao === 'verificar') return { sai: Object.keys(GRUPOS).filter(g => !(GRUPOS[g].admins || []).includes(EU.uid)).map(g => GRUPOS[g].nome), passa: [], apaga: Object.keys(GRUPOS).filter(g => (GRUPOS[g].admins || []).includes(EU.uid)).map(g => GRUPOS[g].nome), bloqueia: [] }; return { ok: true }; }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  let r; try { r = await fetch(URL_CONTA, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ acao }) }); }
  catch (e) { throw new Error('Sem conexão com o servidor. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Não deu certo agora. Tente de novo.'), { bloqueia: j.bloqueia, status: r.status });
  return j;
}
const URL_NOTAS = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/notasPlataforma';
// notas fiscais da comissão (só a empresa): 'acesso', 'relatorio' {mes} ou 'tomador' {gid, nome, doc, email}
async function notasServidor(acao, extra) {
  if (MOCK) {
    if (acao === 'acesso' || acao === 'grupo-teste') return { ok: true };
    if (acao === 'cob-testes' || acao === 'cob-teste') { UIp.cobMock = UIp.cobMock || [{ uid: 'u-rev', email: 'revisao@exemplo.com', desde: Date.now() }];
      if (acao === 'cob-teste') { if (extra.tirar) UIp.cobMock = UIp.cobMock.filter(t => t.uid !== extra.uid); else UIp.cobMock.push({ uid: 'u' + Date.now(), email: extra.email.toLowerCase(), desde: Date.now() }); }
      return { testes: UIp.cobMock.slice() }; }
    if (acao === 'emitir') { (UIp.nfMock || []).forEach(l => { if (l.doc) l.nota = { status: 'ok', chave: '26116062211222333000181000000000000126091234567890', ambiente: 'restrita' }; }); return { ok: 1 }; }
    if (acao === 'pdf') throw new Error('Na demonstração não há PDF.');
    if (acao === 'nf-config') { UIp.nfcMock = UIp.nfcMock || { cfg: { ligado: false, ambiente: 'restrita', cnpj: '', cTribNac: '', serie: '900' }, cert: { tem: false }, falta: ['CNPJ da empresa', 'código do serviço (cTribNac)', 'percentual de tributos do Simples', 'certificado digital A1'] }; return JSON.parse(JSON.stringify(UIp.nfcMock)); }
    if (acao === 'nf-salvar') { const M = UIp.nfcMock; M.cfg = { ...M.cfg, ...extra.cfg }; if (extra.cert) M.cert = { tem: true, titular: 'EMPRESA TESTE LTDA', validade: Date.now() + 300 * 864e5 }; M.falta = []; return JSON.parse(JSON.stringify(M)); }
    if (acao === 'tomador') { const l = (UIp.nfMock || []).find(x => x.gid === extra.gid); if (l) Object.assign(l, { nome: extra.nome, doc: extra.doc.replace(/\D/g, ''), email: extra.email, tipoDoc: extra.doc.replace(/\D/g, '').length === 14 ? 'CNPJ' : 'CPF' }); return { ok: true }; }
    UIp.nfMock = UIp.nfMock || [{ gid: 'g1', grupo: 'Pelada de Quinta', qtd: 46, total: 37.62, nome: 'Maria Teste da Silva', doc: '12345678909', tipoDoc: 'CPF', email: 'maria@exemplo.com' }, { gid: 'g2', grupo: 'Fut do Pina', qtd: 18, total: 12.4, nome: 'João Exemplo', doc: '', tipoDoc: '', email: '' }];
    return { mes: extra.mes, linhas: UIp.nfMock, total: UIp.nfMock.reduce((s, l) => s + l.total, 0), nfse: { ligado: true, ambiente: 'restrita', falta: [], validade: Date.now() + 300 * 864e5 } };
  }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  const ac = acao === 'acesso' && window.AbortController ? new AbortController() : null, tm = ac && setTimeout(() => ac.abort(), 15000);
  let r; try { r = await fetch(URL_NOTAS, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ acao, ...(extra || {}) }), signal: ac ? ac.signal : undefined }); }
  catch (e) { throw new Error(ac && ac.signal.aborted ? 'O servidor demorou para responder. Tente de novo.' : 'Sem conexão com o servidor. Tente de novo.'); }
  finally { if (tm) clearTimeout(tm); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Não deu certo agora. Tente de novo.'), { status: r.status });
  return j;
}
function abasDono(at) { return `<div class="pick abas-dono" style="margin:6px 0 4px"><button type="button" data-sh="dono" aria-pressed="${at === 'dono'}">Visão geral</button><button type="button" data-sh="dono-grupos" aria-pressed="${at === 'grupos'}">Grupos</button><button type="button" data-sh="dono-reps" aria-pressed="${at === 'reps'}">Represen&shy;tantes</button><button type="button" data-sh="notas" aria-pressed="${at === 'notas'}">Notas fiscais</button><button type="button" data-sh="dono-vitrine" aria-pressed="${at === 'vitrine'}">Vitrine</button><button type="button" data-sh="dono-erros" aria-pressed="${at === 'erros'}">Erros${errosN() ? `<span class="badge-n">${errosN()}</span>` : ''}</button><button type="button" class="aba-sup" data-sh="dono-suporte" aria-pressed="${at === 'suporte'}">🛟 Suporte técnico${ouvirDuvidasDono() ? `<span class="badge-n">${ouvirDuvidasDono()}</span>` : ''}</button></div>`; }
/* ================= Vitrine (Painel do dono → Vitrine): avisos e divulgação do app inteiro =================
   Não confundir com a aba Avisos de cada pelada: a Vitrine é só do dono do app e vale para todo mundo.
   O dono escreve (texto, imagem ou vídeo curto, botão com link), escolhe quem recebe (Organizadores, Jogadores,
   Contas sem pelada, Representantes), quem precisa confirmar e para quais grupos. Ao abrir o app, aparece por cima de tudo.
   Banco: avisosApp/{id}; avisosApp/{id}/partes/{n} (mídia em pedaços, sem Storage); avisosApp/{id}/cientes/{uid} (quem viu);
   users/{uid}.avisosLidos (para não mostrar de novo). */
const VT_PARTE = 700000, VT_VIDEO_MAX = 6 * 1048576;
const VT_PARA = [['org', 'Organizadores', 'administram pelo menos uma pelada'], ['jog', 'Jogadores', 'estão em pelo menos uma pelada com conta'], ['semgrupo', 'Contas sem pelada', 'criaram conta, mas não estão em nenhuma pelada'], ['rep', 'Representantes', 'parceiros com código ou QR Code de indicação']];
const VT_NOME = { org: 'Organizadores', jog: 'Jogadores', semgrupo: 'Contas sem pelada', rep: 'Representantes' };
const VT_PAPEL = { org: 'Organizador', jog: 'Jogador', semgrupo: 'Conta sem pelada', rep: 'Representante' };
const VT_ADIADOS = new Set(); let VT_FILA = [], VT_ABERTO = false, VT_VEZ = 0, VT_CHECOU = 0;
const vtHoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const vtDataBR = d => d ? d.split('-').reverse().join('/') : '';
const vtKb = n => n >= 1048576 ? (n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const vtNoAr = a => a && a.ativo !== false && (!a.fim || a.fim >= vtHoje()) && (!a.inicio || a.inicio <= vtHoje());
const vtObrig = (a, p) => !!(a.obrig && a.obrig[p]);
const vtAlvoOk = (a, gid) => !a.alvo || a.alvo.todas || (a.alvo.grupos || []).includes(gid);
// representante: o servidor diz (pelo e-mail); o aparelho guarda o "sim" e, para quem não é, confere de novo no máximo 1 vez por semana
function vtSouRep() { return !!(EU && (UIp.parcOk || ls.get('pelota.parc.' + EU.uid) === '1')); }
async function vtConferirRep() { if (!EU || vtSouRep()) return; const k = 'pelota.parcck.' + EU.uid; if (Date.now() - (Number(ls.get(k)) || 0) < 7 * 864e5) return;
  try { await parceiroServidor('meu'); UIp.parcOk = true; ls.set('pelota.parc.' + EU.uid, '1'); } catch (e) { if (e && e.status === 404) ls.set(k, String(Date.now())); } }
// os papéis desta pessoa que o aviso alcança: [papel, gid, nome do grupo]
function vtMeus(a) {
  const P = a.para || [], out = [], ids = Object.keys(GRUPOS || {});
  for (const gid of ids) { const g = GRUPOS[gid] || {}, p = (g.admins || []).includes(EU.uid) ? 'org' : 'jog'; if (P.includes(p) && vtAlvoOk(a, gid)) out.push([p, gid, g.nome || '']); }
  if (!ids.length && P.includes('semgrupo')) out.push(['semgrupo', null, '']);
  if (P.includes('rep') && vtSouRep()) out.push(['rep', null, '']);
  return out;
}
async function vtMidia(id, a) {
  if (!a.midia || !a.midia.partes) return null;
  const ps = await Promise.all(Array.from({ length: a.midia.partes }, (_, i) => B.get(`avisosApp/${id}/partes/${i}`)));
  const bin = atob(ps.map(p => (p && p.d) || '').join('')), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([u8], { type: a.midia.mime || (a.midia.tipo === 'video' ? 'video/mp4' : 'image/jpeg') }));
}
// ao entrar no app: espera a carta nascer (uns 4 s) e mostra um aviso por vez, os de confirmar primeiro
function vtAgendar() { if (!EU || Date.now() - VT_CHECOU < 60 * 60 * 1000) return; VT_CHECOU = Date.now(); setTimeout(vtChecar, 4000); }
async function vtChecar() {
  const vez = ++VT_VEZ; if (!EU) return;
  let lista; try { lista = await B.onde('avisosApp', 'ativo', true); } catch (e) { return; }
  if (vez !== VT_VEZ || !EU) return;
  if (lista.some(x => vtNoAr(x.data) && (x.data.para || []).includes('rep'))) await vtConferirRep();
  const lidos = (PERFIL && PERFIL.avisosLidos) || {};
  VT_FILA = lista.filter(({ id, data: a }) => vtNoAr(a) && !lidos[id] && !VT_ADIADOS.has(id) && vtMeus(a).length)
    .map(x => ({ ...x, imp: vtMeus(x.data).some(([p]) => vtObrig(x.data, p)) }))
    .sort((x, y) => (x.imp ? 0 : 1) - (y.imp ? 0 : 1) || (x.data.criadoEm || 0) - (y.data.criadoEm || 0));
  vtProximo();
}
async function vtProximo() {
  // pula o que já foi visto ou adiado enquanto esperava (a fila pode ter sido montada de novo)
  while (VT_FILA.length && (((PERFIL && PERFIL.avisosLidos) || {})[VT_FILA[0].id] || VT_ADIADOS.has(VT_FILA[0].id))) VT_FILA.shift();
  if ((TELA === 'formar' || document.querySelector('.tour') || document.querySelector('#sheet .sheet')) && VT_FILA.length) { setTimeout(vtProximo, 3000); return; } // não abre por cima do "Formar grupo" nem de uma janela aberta (ex.: recado aberto pelo aviso do celular)
  if (VT_ABERTO || !VT_FILA.length) return;
  const { id, data: a, imp } = VT_FILA.shift(); VT_ABERTO = true;
  const url = await vtMidia(id, a).catch(() => null);
  vtAbrir(a, url, imp, acao => {
    if (acao === 'depois') VT_ADIADOS.add(id);
    else {
      const em = Date.now(); if (PERFIL) PERFIL.avisosLidos = { ...(PERFIL.avisosLidos || {}), [id]: em };
      B.set('users/' + EU.uid, { avisosLidos: { [id]: em } }, { merge: true }).catch(() => { });
      const ms = vtMeus(a), nome = String((PERFIL && (PERFIL.apelido || PERFIL.nome)) || EU.nome || '').slice(0, 80);
      B.set(`avisosApp/${id}/cientes/${EU.uid}`, { em, confirmou: !!imp, nome, email: String(EU.email || '').slice(0, 120), papeis: [...new Set(ms.map(m => m[0]))].slice(0, 4), grupos: [...new Set(ms.map(m => m[2]).filter(Boolean))].map(n => n.slice(0, 80)).slice(0, 10) }).catch(() => { });
    }
    if (url) URL.revokeObjectURL(url);
    VT_ABERTO = false; setTimeout(vtProximo, 300);
  });
}
// o desenho do aviso (o mesmo no app e na prévia do celular). Sem botão forte: a pessoa marca a caixinha de propósito.
function vtHTML(a, url, imp) {
  const cheia = a.formato === 'cheia' && url, midia = !url ? '' : a.midia && a.midia.tipo === 'video'
    ? `<video class="vt-midia" src="${url}" autoplay muted loop playsinline ${cheia ? '' : 'controls'}></video>` : `<img class="vt-midia" src="${url}" alt="">`;
  const fim = `${a.botao && a.botao.link ? `<button type="button" class="btn block vt-link">${escH(a.botao.texto || 'Saiba mais')}</button>` : ''}
    <label class="vt-ciente"><input type="checkbox" class="vt-ck"><span>${imp ? 'Li e estou ciente' : 'Entendi'}</span></label>
    <button type="button" class="vt-dep">${imp ? 'Ver mais tarde' : 'Ver depois'}</button>`;
  if (cheia) return `<div class="vt-cheia">${midia}<div class="vt-rodape">${fim}</div></div>`;
  return `<div class="vt-caixa"><span class="vt-tag${imp ? ' imp' : ''}">${imp ? 'Aviso importante' : 'Novidade'}</span>
    ${a.titulo ? `<h3>${escH(a.titulo)}</h3>` : ''}${midia}${a.texto ? `<div class="vt-texto">${escH(a.texto).replace(/\n/g, '<br>')}</div>` : ''}${fim}</div>`;
}
function vtLigar(el, a, fim) {
  const ck = el.querySelector('.vt-ck'); let foi = false;
  ck.onchange = () => { if (!ck.checked || foi) return; foi = true; ck.closest('.vt-ciente').classList.add('ok'); setTimeout(() => fim('ok'), 450); };
  el.querySelector('.vt-dep').onclick = () => { if (!foi) { foi = true; fim('depois'); } };
  const l = el.querySelector('.vt-link'); if (l) l.onclick = () => window.open(vtLinkOk(a.botao.link), '_blank', 'noopener');
}
// a janela de verdade: por cima de tudo, só fecha pelos controles dela (tocar fora não fecha)
function vtAbrir(a, url, imp, fim) {
  const el = document.createElement('div');
  el.className = 'vt-bg' + (a.formato === 'cheia' && url ? ' cheia' : ''); el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = vtHTML(a, url, imp);
  document.body.appendChild(el); const ov = document.body.style.overflow; document.body.style.overflow = 'hidden';
  vtLigar(el, a, acao => { el.remove(); document.body.style.overflow = ov; fim(acao); });
}
// imagem: até 1600 px, JPEG com fundo branco (PNG transparente); se o celular não abrir do jeito normal (ex.: HEIF de Samsung), tenta de outro jeito
function vtAbrirImg(f) { return new Promise((res, rej) => { const u = URL.createObjectURL(f), im = new Image();
  im.onload = () => { URL.revokeObjectURL(u); res(im); };
  im.onerror = () => { URL.revokeObjectURL(u); if (window.createImageBitmap) createImageBitmap(f).then(res, () => rej(new Error('Não consegui abrir essa imagem neste celular. Tente outra (de preferência um print ou JPEG).'))); else rej(new Error('Não consegui abrir essa imagem neste celular. Tente outra.')); };
  im.src = u; }); }
async function vtLerMidia(f) {
  if (/^image\//.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif)$/i.test(f.name || '')) {
    const im = await vtAbrirImg(f), W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = Math.min(1, 1600 / Math.max(W, H));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W * k)); c.height = Math.max(1, Math.round(H * k));
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    let url = ''; for (const q of [0.85, 0.75, 0.65, 0.55]) { url = c.toDataURL('image/jpeg', q); if (url.length * 0.75 <= 600000) break; }
    return { tipo: 'img', mime: 'image/jpeg', dados: url.split(',')[1], w: c.width, h: c.height, nome: f.name || 'imagem.jpg' };
  }
  if (/^video\//.test(f.type) || /\.(mp4|mov|m4v|webm)$/i.test(f.name || '')) {
    if (f.size > VT_VIDEO_MAX) throw new Error(`Esse vídeo tem ${vtKb(f.size)}. O limite é 6 MB: use um vídeo mais curto (até uns 15 segundos).`);
    const u = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(f); });
    return { tipo: 'video', mime: f.type || 'video/mp4', dados: String(u).split(',')[1], nome: f.name || 'video.mp4' };
  }
  throw new Error('Escolha uma imagem ou um vídeo.');
}
const vtParaTxt = a => (a.para || []).map(p => VT_NOME[p] + (vtObrig(a, p) ? ' (confirma)' : '')).join(', ');
const vtEstado = a => a.ativo === false ? ['Pausado', 'off'] : a.fim && a.fim < vtHoje() ? ['Encerrado', 'off'] : a.inicio && a.inicio > vtHoje() ? ['Começa ' + vtDataBR(a.inicio).slice(0, 5), 'esp'] : ['No ar', 'on'];
// ---------- lista (Painel do dono → Vitrine) ----------
async function vtCarregar() { const V = UIp.vit = UIp.vit || {}; V.carregando = true; V.erro = null; if (TELA === 'donovitrine') render();
  try { V.lista = await B.ultimos('avisosApp', 'criadoEm', 100); } catch (e) { V.erro = e && e.code === 'permission-denied' ? 'Sem permissão. As regras novas do banco entram no ar depois do Cloud Shell.' : 'Não consegui carregar. Tente de novo.'; }
  V.carregando = false; if (TELA === 'donovitrine') render(); }
function telaVitrine() { const V = UIp.vit || {}, L = V.lista;
  let h = `<h2>Vitrine</h2><p class="lead">Avisos e divulgação do app inteiro (novidades, mudança de regra, campeonato, propaganda). Aparecem por cima de tudo quando a pessoa abre o app. Não é a aba Avisos das peladas.</p>
    <button class="btn block primary" data-sh="vt-novo">+ Novo na vitrine</button>`;
  if (V.erro) return h + `<div class="banner">${escH(V.erro)}</div><button class="btn" data-sh="vt-recarregar">Tentar de novo</button>`;
  if (!L) return h + '<p class="sub">Carregando…</p>';
  if (!L.length) return h + '<p class="sub">A vitrine está vazia. Toque em "+ Novo na vitrine".</p>';
  return h + `<div class="stack" style="gap:10px">${L.map(({ id, data: a }) => { const [st, c] = vtEstado(a), ng = (a.alvo && a.alvo.grupos || []).length;
    return `<div class="panel vt-item"><div class="row" style="justify-content:space-between;gap:10px;flex-wrap:nowrap;align-items:flex-start"><b style="font-size:16px">${escH(a.titulo || '(sem título)')}</b><span class="vt-st ${c}">${st}</span></div>
      <div class="sub">Para ${escH(vtParaTxt(a) || '—')} · ${!a.alvo || a.alvo.todas ? 'todos os grupos' : `${ng} grupo${ng === 1 ? '' : 's'}`}${a.midia ? ` · com ${a.midia.tipo === 'video' ? 'vídeo' : 'imagem'}${a.formato === 'cheia' ? ' em tela cheia' : ''}` : ''} · ${a.fim ? 'no ar até ' + vtDataBR(a.fim) : 'sem data para sair'}</div>
      <div class="vt-acoes"><button class="btn sm" data-sh="vt-viu" data-v="${escH(id)}">Quem viu</button><button class="btn sm" data-sh="vt-editar" data-v="${escH(id)}">Editar</button><button class="btn sm" data-sh="vt-pausa" data-v="${escH(id)}">${a.ativo === false ? 'Pôr no ar' : 'Pausar'}</button><button class="btn sm vt-apagar" data-sh="vt-apagar" data-v="${escH(id)}">Apagar</button></div></div>`; }).join('')}</div>`; }
// ---------- quem viu ----------
async function vtCarregarViu(id) { const V = UIp.vit; V.viu = { id, lista: null };
  try { V.viu.lista = await B.ultimos(`avisosApp/${id}/cientes`, 'em', 5000); } catch (e) { V.viu.erro = 'Não consegui carregar. Tente de novo.'; }
  if (TELA === 'donovitviu') render(); }
function telaVitViu() { const V = UIp.vit || {}, W = V.viu || {}, a = ((V.lista || []).find(x => x.id === W.id) || {}).data || {}, L = W.lista;
  let h = `<h2>Quem viu</h2><p class="lead">${escH(a.titulo || '')}</p>`;
  if (W.erro) return h + `<div class="banner">${escH(W.erro)}</div>`;
  if (!L) return h + '<p class="sub">Carregando…</p>';
  const conf = L.filter(c => c.data.confirmou).length;
  return h + `<p class="sub" style="margin:0"><b>${L.length}</b> pessoa${L.length === 1 ? '' : 's'} ${L.length === 1 ? 'viu' : 'viram'}; <b>${conf}</b> confirm${conf === 1 ? 'ou' : 'aram'}.</p>
    ${L.length ? `<div class="list">${L.map(({ data: c }) => `<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">${escH(c.nome || c.email || 'Sem nome')}</div>
      <div class="sub">${escH((c.papeis || []).map(p => VT_PAPEL[p] || p).join(', '))}${(c.grupos || []).length ? ' · ' + escH(c.grupos.join(', ')) : ''}</div>
      <div class="sub">${new Date(c.em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}${c.email && c.nome ? ' · ' + escH(c.email) : ''}</div></div>
      <span class="vt-st ${c.confirmou ? 'on' : 'off'}">${c.confirmou ? 'Confirmou' : 'Viu'}</span></div>`).join('')}</div>` : ''}`; }
// ---------- criar / editar ----------
function vtNovoForm(id) { const a = id ? (((UIp.vit || {}).lista || []).find(x => x.id === id) || {}).data || {} : {};
  UIp.vf = gfNovo();
  UIp.vform = { id: id || null, a0: id ? a : null, titulo: a.titulo || '', texto: a.texto || '', formato: a.formato === 'cheia' ? 'cheia' : 'janela',
    midia: a.midia ? { ...a.midia, antiga: true } : null, tirou: false, url: null,
    btx: (a.botao || {}).texto || '', blk: vtSemProto((a.botao || {}).link || ''),
    para: new Set(id ? a.para || [] : ['org', 'jog']), obrig: Object.fromEntries(VT_PARA.map(([k]) => [k, vtObrig(a, k)])),
    todos: !a.alvo || !!a.alvo.todas, sel: new Set((a.alvo && a.alvo.grupos) || []),
    ini: a.inicio || vtHoje(), fim: a.fim || '', como: null, erro: '' };
  ir('donovitform'); if (!UIp.painel || !UIp.painel.dados) carregarPainel(); vtUrlPrev().then(() => vtPrev()); }
async function vtUrlPrev() { const X = UIp.vform; if (!X || X.url !== null) return X && X.url; if (!X.midia) return X.url = '';
  if (X.midia.dados) { const bin = atob(X.midia.dados), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); X.url = URL.createObjectURL(new Blob([u8], { type: X.midia.mime })); }
  else X.url = (await vtMidia(X.id, X.a0).catch(() => '')) || '';
  return X.url; }
// link do botão: o "https://" já fica escrito fixo no campo; a pessoa digita só o resto (ex.: turmaemdia.com.br). Se colar com https:// ou http://, o app tira e põe certo.
const vtSemProto = s => String(s || '').trim().replace(/^https?:\/\//i, '');
const vtLinkOk = s => { const r = vtSemProto(s); return r ? 'https://' + r : ''; };
const vtDados = X => ({ titulo: X.titulo.trim(), texto: X.texto.trim(), formato: X.formato, midia: X.midia, botao: X.blk.trim() ? { texto: X.btx.trim() || 'Saiba mais', link: vtLinkOk(X.blk) } : null });
// a prévia no celular desenhado muda enquanto o dono preenche
function vtPrev() { const X = UIp.vform, p = $('vt-prev'); if (!X || !p) return;
  const s = [...X.para]; if (!s.includes(X.como)) X.como = s[0] || null;
  const como = $('vt-como'); if (como) como.innerHTML = VT_PARA.map(([k]) => `<button type="button" data-sh="vt-como" data-v="${k}" aria-pressed="${k === X.como}" ${s.includes(k) ? '' : 'disabled'}>${VT_NOME[k]}</button>`).join('');
  const d = vtDados(X), url = X.url || '', imp = !!(X.como && X.obrig[X.como] && X.para.has(X.como));
  p.className = 'vt-bg vt-dentro' + (d.formato === 'cheia' && url ? ' cheia' : '');
  p.innerHTML = vtHTML(d, url, imp); p.querySelectorAll('button,input,a').forEach(x => { x.tabIndex = -1; });
  const v = p.querySelector('video'); if (v) v.muted = true; }
function vtListaGrupos() { const X = UIp.vform, P = UIp.painel || {}, D = P.dados;
  if (!D) return P.erro ? `<div class="banner">${escH(P.erro)}</div>` : '<p class="sub">Carregando os grupos…</p>';
  const L = gruposFiltrados(UIp.vf), n = L.filter(g => X.sel.has(g.gid)).length;
  return `<div class="vt-gtopo"><span class="sub" style="margin:0"><b>${L.length}</b> no filtro · <b>${X.sel.size}</b> escolhido${X.sel.size === 1 ? '' : 's'}</span><button type="button" class="btn sm" data-sh="vt-marcar">${L.length && n === L.length ? 'Desmarcar os do filtro' : 'Marcar todos do filtro'}</button></div>
    <div class="vt-glista">${L.length ? L.map(g => `<label class="vt-g"><input type="checkbox" data-vtg="${escH(g.gid)}" ${X.sel.has(g.gid) ? 'checked' : ''}><span class="grow"><b>${escH(g.nome)}</b><span class="sub">${escH([g.cidade, g.uf].filter(Boolean).join(' · ') || 'Sem cidade')}${g.evento ? ' · evento' : g.dia != null ? ' · ' + DIAS_CURTO[g.dia] : ''} · ${g.ativo ? 'ativo' : 'parado'}</span></span></label>`).join('') : '<p class="sub">Nenhum grupo com esses filtros.</p>'}</div>`; }
function telaVitForm() { const X = UIp.vform; if (!X) return '<h2>Vitrine</h2>';
  const D = (UIp.painel || {}).dados, chave = (attr, k, on, dis) => `<label class="sw"><input type="checkbox" ${attr}="${k}" ${on ? 'checked' : ''} ${dis ? 'disabled' : ''}><span></span></label>`;
  const temGrupoTipo = X.para.has('org') || X.para.has('jog'), mid = X.midia;
  return `<h2>${X.id ? 'Editar na vitrine' : 'Novo na vitrine'}</h2>
  <label class="field"><span>Título</span><input type="text" data-vt="titulo" maxlength="80" value="${escH(X.titulo)}" placeholder="Ex.: Copa Pelota FC 2027"><i class="sub">Aparece na lista do Painel. ${X.formato === 'cheia' && mid ? 'Em tela cheia o título não aparece no celular.' : ''}</i></label>
  <label class="field"><span>Texto</span><textarea data-vt="texto" rows="4" maxlength="1500" placeholder="Explique em poucas linhas.">${escH(X.texto)}</textarea></label>
  <div class="field"><span>Imagem ou vídeo <i class="opc">opcional</i></span>
    ${mid ? `<div class="vt-midbox"><span class="grow"><b>${mid.tipo === 'video' ? '🎬 Vídeo' : '🖼️ Imagem'}</b><span class="sub">${escH(mid.nome || (mid.antiga ? 'já salvo' : ''))} · ${vtKb(mid.tam || Math.round((mid.dados || '').length * 0.75))}${mid.w ? ` · ${mid.w} × ${mid.h}` : ''}</span></span><label class="btn sm">Trocar<input type="file" hidden data-vtarq accept="image/*,video/mp4,video/quicktime,video/webm"></label><button type="button" class="btn sm" data-sh="vt-tirar">Tirar</button></div>`
    : `<label class="btn block">+ Imagem ou vídeo<input type="file" hidden data-vtarq accept="image/*,video/mp4,video/quicktime,video/webm"></label><i class="sub">Vídeo: até 6 MB (uns 15 segundos). Prefira MP4, que abre em iPhone e Android.</i>`}
    ${X.merr ? `<span class="vt-err">${escH(X.merr)}</span>` : ''}</div>
  ${mid ? `<div class="field"><span>Como a imagem aparece</span><div class="seg" role="group"><button type="button" data-sh="vt-fmt" data-v="janela" aria-pressed="${X.formato === 'janela'}">Janela com texto</button><button type="button" data-sh="vt-fmt" data-v="cheia" aria-pressed="${X.formato === 'cheia'}">Tela cheia</button></div>
    <i class="sub">${X.formato === 'cheia' ? 'A imagem ocupa a tela toda, inteira, sem cortar (título e texto não aparecem, só os controles embaixo). Tamanho ideal: em pé, 1080 × 1920.' : 'A imagem aparece inteira, com o título e o texto. Tamanho ideal: quadrada, 1080 × 1080.'}</i></div>` : ''}
  <label class="field"><span>Botão <i class="opc">opcional</i></span><input type="text" data-vt="btx" maxlength="30" value="${escH(X.btx)}" placeholder="Ex.: Inscreva-se"></label><label class="field"><span>Link do botão</span><div class="vt-url"><b>https://</b><input type="url" data-vt="blk" inputmode="url" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="300" value="${escH(vtSemProto(X.blk))}" placeholder="turmaemdia.com.br"></div></label>
  <div class="field"><span>Quem recebe?</span><div class="vt-chaves">${VT_PARA.map(([k, n, s]) => `<div class="vt-ch"><div class="grow"><b>${n}</b><div class="sub">${s}</div></div>${chave('data-vtp', k, X.para.has(k))}</div>`).join('')}</div></div>
  <div class="field"><span>Precisa confirmar que viu?</span><i class="sub">Ligado: a caixinha diz "Li e estou ciente". Desligado: diz "Entendi". Nos dois, "Ver depois" faz voltar na próxima vez que abrir o app.</i>
    <div class="vt-chaves">${VT_PARA.map(([k, n]) => { const on = X.para.has(k); return `<div class="vt-ch${on ? '' : ' vt-off'}"><div class="grow"><b>${n}</b>${on ? '' : '<div class="sub">não recebe este aviso</div>'}</div>${chave('data-vto', k, on && X.obrig[k], !on)}</div>`; }).join('')}</div></div>
  <div class="field"><span>Para quais grupos?</span><div class="seg" role="group"><button type="button" data-sh="vt-alvo" data-v="todos" aria-pressed="${X.todos}">Todos</button><button type="button" data-sh="vt-alvo" data-v="escolher" aria-pressed="${!X.todos}">Escolher</button></div>
    <i class="sub vt-cinza">Vale para Organizadores e Jogadores. Contas sem pelada não têm grupo, e Representantes recebem pela própria chave: para esses dois, a escolha de grupos não muda nada.</i>
    ${X.todos ? `<i class="sub">Vai para todos os grupos${D ? ` (hoje são ${(D.grupos || []).length})` : ''}, inclusive os criados enquanto estiver no ar.</i>`
    : `${D ? filtrosGruposHTML(UIp.vf, D.grupos || [], 'vf', 'vf') : ''}<div id="vt-grupos">${vtListaGrupos()}</div>`}${!temGrupoTipo && !X.todos ? '<i class="sub vt-cinza">Organizadores e Jogadores estão desligados: os grupos escolhidos não vão mudar nada agora.</i>' : ''}</div>
  <div class="par"><label class="field"><span>Começa em</span><input type="date" data-vt="ini" value="${escH(X.ini)}"></label><label class="field"><span>Sai do ar em <i class="opc">opcional</i></span><input type="date" data-vt="fim" value="${escH(X.fim)}"></label></div>
  <div class="field"><span>Como vai aparecer no celular</span><div class="seg vt-como" id="vt-como" role="group"></div>
    <div class="vt-fone"><div class="vt-tela"><div class="vt-app"></div><div class="vt-bg vt-dentro" id="vt-prev"></div></div></div>
    <button type="button" class="btn sm" style="align-self:center" data-sh="vt-real">Ver em tamanho real</button></div>
  ${X.erro ? `<div class="banner">${escH(X.erro)}</div>` : ''}
  <div class="vt-fim"><button type="button" class="btn" data-sh="vt-cancelar">Cancelar</button><button type="button" class="btn primary" data-sh="vt-salvar">${X.id ? 'Salvar' : 'Pôr no ar'}</button></div>`; }
function vtValidar() { const X = UIp.vform, d = vtDados(X), para = VT_PARA.map(([k]) => k).filter(k => X.para.has(k));
  if (!d.titulo) throw new Error('Escreva o título.');
  if (!d.texto && !X.midia) throw new Error('Escreva o texto ou ponha uma imagem ou vídeo.');
  if (!para.length) throw new Error('Ligue pelo menos um tipo em "Quem recebe?".');
  if (!X.todos && !X.sel.size && (X.para.has('org') || X.para.has('jog'))) throw new Error('Escolha pelo menos um grupo (ou "Todos").');
  if (d.botao && !/^https:\/\/[^\s]+\.[^\s]+/i.test(d.botao.link)) throw new Error('Confira o link do botão (ex.: turmaemdia.com.br).');
  const ini = X.ini || vtHoje(), fim = X.fim || null;
  if (fim && fim < ini) throw new Error('A data de sair do ar é antes da data de começo.');
  return { titulo: d.titulo, texto: d.texto, formato: X.midia ? X.formato : 'janela', para, obrig: Object.fromEntries(VT_PARA.map(([k]) => [k, X.para.has(k) && !!X.obrig[k]])),
    alvo: X.todos ? { todas: true } : { grupos: [...X.sel] }, inicio: ini, fim, botao: d.botao }; }
async function vtSalvar(b) { const X = UIp.vform; X.erro = ''; let d; try { d = vtValidar(); } catch (e) { X.erro = e.message; render(); vtPrev(); return; }
  b.disabled = true; b.textContent = 'Salvando…';
  try { const id = X.id || ('av' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)), a0 = X.a0 || {}, ops = [];
    let md = X.midia && X.midia.antiga ? a0.midia : null;
    if (X.tirou && a0.midia && a0.midia.partes) for (let i = 0; i < a0.midia.partes; i++) ops.push({ op: 'del', path: `avisosApp/${id}/partes/${i}` });
    if (ops.length) await B.batch(ops);
    if (X.midia && X.midia.dados) { const n = Math.ceil(X.midia.dados.length / VT_PARTE);
      for (let i = 0; i < n; i++) await B.set(`avisosApp/${id}/partes/${i}`, { d: X.midia.dados.slice(i * VT_PARTE, (i + 1) * VT_PARTE) });
      md = { tipo: X.midia.tipo, mime: X.midia.mime, partes: n, tam: Math.round(X.midia.dados.length * 0.75), ...(X.midia.w ? { w: X.midia.w, h: X.midia.h } : {}) }; }
    await B.set('avisosApp/' + id, { ...d, midia: md, ativo: X.id ? a0.ativo !== false : true, criadoEm: a0.criadoEm || Date.now(), editadoEm: Date.now() });
    if (X.url) URL.revokeObjectURL(X.url);
    UIp.vform = null; aviso(X.id ? 'Salvo' : 'No ar na vitrine'); ir('donovitrine'); vtCarregar(); }
  catch (e) { X.erro = msgErro(e); b.disabled = false; render(); vtPrev(); } }
async function vtApagar(id) { const a = (((UIp.vit || {}).lista || []).find(x => x.id === id) || {}).data || {};
  const cs = await B.ultimos(`avisosApp/${id}/cientes`, 'em', 5000).catch(() => []);
  const ops = [...cs.map(c => ({ op: 'del', path: `avisosApp/${id}/cientes/${c.id}` })), ...Array.from({ length: (a.midia && a.midia.partes) || 0 }, (_, i) => ({ op: 'del', path: `avisosApp/${id}/partes/${i}` })), { op: 'del', path: 'avisosApp/' + id }];
  for (let i = 0; i < ops.length; i += 400) await B.batch(ops.slice(i, i + 400)); }
// modo de teste: 2 exemplos na vitrine (um "Aviso importante" e uma "Novidade" com imagem)
function vtExemplosMock() {
  if (!MOCK || window.__vtEx) return; window.__vtEx = true;
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1080; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 1080, 1080); gr.addColorStop(0, '#1B6B3A'); gr.addColorStop(1, '#0F3D22'); g.fillStyle = gr; g.fillRect(0, 0, 1080, 1080);
  g.fillStyle = '#F2C12E'; g.beginPath(); g.arc(540, 430, 210, 0, 7); g.fill(); g.fillStyle = '#0F3D22'; g.font = 'bold 150px sans-serif'; g.textAlign = 'center'; g.fillText('⚽', 540, 485);
  g.fillStyle = '#fff'; g.font = 'bold 92px sans-serif'; g.fillText('COPA PELOTA FC', 540, 800); g.font = '54px sans-serif'; g.fillText('Inscrições abertas', 540, 890);
  const d = c.toDataURL('image/jpeg', .8).split(',')[1], agora = Date.now();
  B.set('avisosApp/exImp', { titulo: 'Nova regra de cobrança', texto: 'A partir de dezembro, a diária dos diaristas passa a ser paga só pelo Pix do app. Confira os valores na aba Caixa da sua pelada.', formato: 'janela', para: ['org', 'jog'], obrig: { org: true, jog: false, semgrupo: false, rep: false }, alvo: { todas: true }, inicio: vtHoje(), fim: null, botao: null, midia: null, ativo: true, criadoEm: agora - 2000 });
  B.set('avisosApp/exNov/partes/0', { d });
  B.set('avisosApp/exNov', { titulo: 'Copa Pelota FC', texto: 'Monte seu time e participe da primeira Copa Pelota FC. Vagas limitadas!', formato: 'janela', para: ['org', 'jog', 'semgrupo'], obrig: { org: false, jog: false, semgrupo: false, rep: false }, alvo: { todas: true }, inicio: vtHoje(), fim: null, botao: { texto: 'Inscreva-se', link: 'https://pelotafc.com.br' }, midia: { tipo: 'img', mime: 'image/jpeg', partes: 1, tam: Math.round(d.length * .75), w: 1080, h: 1080 }, ativo: true, criadoEm: agora - 1000 });
  B.set('avisosApp/exImp/cientes/uX', { em: agora - 36e5, confirmou: true, nome: 'Carlos Souza', email: 'carlos@exemplo.com', papeis: ['org'], grupos: ['Pelada do Sábado'] });
  B.set('avisosApp/exImp/cientes/uY', { em: agora - 18e5, confirmou: false, nome: 'Marcos Lima', email: 'marcos@exemplo.com', papeis: ['jog'], grupos: ['Pelada do Sábado'] });
}

/* lista de grupos do painel, com várias formas de procurar (a mesma peça serve para a Vitrine → Escolher grupos) */
// filtros (o dono tirou Pix, Dia da pelada e Tipo): "Todos/Todas" = sem filtro
const GF0 = { q: '', sit: 'todos', reg: '', uf: '', cidade: '', pag: '', ord: 'recente' };
const gfNovo = () => ({ ...GF0 });
const REGIOES_UF = { Norte: ['AC', 'AP', 'AM', 'PA', 'RO', 'RR', 'TO'], Nordeste: ['AL', 'BA', 'CE', 'MA', 'PB', 'PE', 'PI', 'RN', 'SE'], 'Centro-Oeste': ['DF', 'GO', 'MT', 'MS'], Sudeste: ['ES', 'MG', 'RJ', 'SP'], Sul: ['PR', 'RS', 'SC'] };
const regiaoDe = uf => Object.keys(REGIOES_UF).find(r => REGIOES_UF[r].includes(uf)) || '';
const DIAS_CURTO = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
const semAcento = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function gruposFiltrados(F0) { const G = ((UIp.painel || {}).dados || {}).grupos || [], F = F0 || UIp.gf || GF0, q = semAcento(F.q).trim();
  let L = G.filter(g => (!q || semAcento([g.nome, g.cidade, g.uf, g.codigo].join(' ')).includes(q))
    && (F.sit === 'todos' || (F.sit === 'ativos' ? g.ativo : !g.ativo)) && (!F.reg || regiaoDe(g.uf) === F.reg) && (!F.uf || g.uf === F.uf)
    && (!F.cidade || (g.cidade + ' · ' + g.uf) === F.cidade) && (!F.pag || (F.pag === 'sim') === (g.comissaoMes > 0)) && (!F.pix || g.pix));
  const ord = { recente: (a, b) => (b.criadoEm || 0) - (a.criadoEm || 0), antigo: (a, b) => (a.criadoEm || 0) - (b.criadoEm || 0), jogadores: (a, b) => b.jogadores - a.jogadores,
    comissao: (a, b) => b.comissaoMes - a.comissaoMes, ultima: (a, b) => String(b.ultima || '').localeCompare(String(a.ultima || '')), nome: (a, b) => a.nome.localeCompare(b.nome) }[F.ord] || (() => 0);
  return L.sort(ord); }
function listaGruposHTML() { const tudo = gruposFiltrados(), busca = !!((UIp.gf || GF0).q || '').trim(), nT = tudo.filter(g => g.teste).length, L = tudo.filter(g => !g.teste || busca || UIp.verTeste), n = v => Number(v || 0).toLocaleString('pt-BR'), rs = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dt = d => d ? d.split('-').reverse().join('/') : '—', dc = ms => ms && ms > 1e11 ? new Date(ms).toLocaleDateString('pt-BR') : '—';
  return `<p class="sub" style="margin:0">${L.length} ${L.length === 1 ? 'grupo encontrado' : 'grupos encontrados'}${nT && !busca ? ` · <button type="button" data-sh="dono-teste" style="background:none;border:0;padding:6px 0;font:inherit;color:var(--pitch);text-decoration:underline">${UIp.verTeste ? 'esconder os de teste' : nT === 1 ? 'ver 1 de teste' : `ver ${nT} de teste`}</button>` : ''}</p>` + (L.length ? L.map(g => `<div class="panel" style="padding:12px 14px;display:grid;gap:6px">
    <div class="row" style="justify-content:space-between;gap:10px;flex-wrap:nowrap;align-items:flex-start"><div><b style="font-size:17px">${escH(g.nome)}</b><div class="sub">${escH([g.cidade, g.uf].filter(Boolean).join(' · ') || 'Sem cidade')}${g.evento ? ' · evento' : g.dia != null ? ' · ' + DIAS_CURTO[g.dia] : ''}</div></div>
      <span class="small" style="flex:none;padding:3px 10px;border-radius:999px;font-weight:700;background:${g.ativo ? '#d8eedd' : '#e6e8e4'};color:${g.ativo ? '#0F4D27' : '#56665B'}">${g.teste ? 'Teste' : g.ativo ? 'Ativo' : 'Parado'}</span></div>
    <div class="small" style="display:flex;flex-wrap:wrap;gap:4px 14px"><span>👥 ${n(g.jogadores)} no elenco · ${n(g.contas)} com conta</span><span>📅 Última pelada: ${dt(g.ultima)}</span>
      <span>${g.pix ? '💳 Pix conectado' : '💳 Sem Pix'}${g.comissaoMes > 0 ? ' · ' + rs(g.comissaoMes) + ' de comissão no mês' : ''}</span><span>🔑 Código ${escH(g.codigo || '—')}</span>${g.rep ? `<span>🤝 Representante ${escH(g.rep)}</span>` : ''}<span>🗓️ Criado em ${dc(g.criadoEm)}</span></div>
    ${g.cortesia ? '<span class="small" style="font-weight:700;color:var(--pitch)">🎁 Grátis para sempre: nunca é cobrado</span>' : ''}
    <div class="row" style="gap:8px"><button class="btn sm" data-sh="suporte-dono" data-v="${escH(g.gid)}">🛟 Suporte</button><button class="btn sm" data-sh="dono-cortesia" data-v="${escH(g.gid)}">${g.cortesia ? 'Voltar a cobrar normalmente' : '🎁 Deixar grátis para sempre'}</button><button class="btn sm" data-sh="dono-marcateste" data-v="${escH(g.gid)}">${g.teste ? 'Não é de teste' : 'Marcar como teste'}</button></div></div>`).join('')
    : '<p class="sub">Nenhum grupo com esses filtros.</p>'); }
// os filtros da aba Grupos (iguais na Vitrine → Escolher grupos): caixinhas em grade, só com opções que existem
function filtrosGruposHTML(F, G, attr, pref, qr) {
  const ufsTodas = [...new Set(G.map(g => g.uf).filter(Boolean))].sort(), regs = Object.keys(REGIOES_UF).filter(r => ufsTodas.some(u => REGIOES_UF[r].includes(u)));
  const ufs = ufsTodas.filter(u => !F.reg || REGIOES_UF[F.reg].includes(u)), cids = [...new Set(G.filter(g => g.uf && ufs.includes(g.uf) && (!F.uf || g.uf === F.uf)).map(g => g.cidade + ' · ' + g.uf))].sort();
  const sel = (k, rot, ops) => `<label class="field" style="margin:0"><span>${rot}</span><select data-${attr}="${k}">${ops.map(([v, t]) => `<option value="${escH(v)}" ${String(F[k]) === String(v) ? 'selected' : ''}>${escH(t)}</option>`).join('')}</select></label>`;
  return `<div class="row" style="gap:8px;flex-wrap:nowrap"><label class="field" style="flex:1;min-width:0;margin:0"><input type="search" data-${attr}="q" value="${escH(F.q)}" placeholder="Nome, cidade ou código" aria-label="Procurar grupo"></label>${qr ? '<button class="btn sm" data-sh="dono-qr" aria-label="Ler QR Code do grupo">📷 QR</button>' : ''}</div>
  <div class="pick">${[['todos', 'Todos'], ['ativos', 'Ativos'], ['parados', 'Parados']].map(([v, t]) => `<button type="button" data-sh="${pref}-sit" data-v="${v}" aria-pressed="${F.sit === v}">${t}</button>`).join('')}</div>
  <details class="panel" style="padding:10px 14px" ${UIp[pref + 'Aberto'] ? 'open' : ''}><summary data-sh="${pref}-abrir"><b>Mais filtros</b></summary>
    <div class="par" style="margin-top:10px">
    ${sel('reg', 'Região', [['', 'Todas'], ...regs.map(r => [r, r])])}
    ${sel('uf', 'Estado', [['', 'Todos'], ...ufs.map(u => [u, u])])}
    ${sel('cidade', 'Cidade', [['', 'Todas'], ...cids.map(c => [c, c])])}
    ${sel('pag', 'Comissão no mês', [['', 'Todos'], ['sim', 'Gerou comissão'], ['nao', 'Sem comissão']])}
    </div></details>
  <div class="row" style="gap:8px;flex-wrap:nowrap;align-items:flex-end">${attr === 'gf' ? sel('ord', 'Ordenar por', [['recente', 'Mais novos'], ['antigo', 'Mais antigos'], ['ultima', 'Pelada mais recente'], ['jogadores', 'Mais jogadores'], ['comissao', 'Mais comissão'], ['nome', 'Nome (A–Z)']]) : '<span style="flex:1"></span>'}
    <button class="btn" data-sh="${pref}-limpar" style="flex:none;min-height:42px">Limpar filtros</button></div>`;
}
/* Painel do dono → tocar em Contas criadas, Contas ativas ou Jogadores no elenco abre a lista de nomes (só o dono vê) */
const DL_TIT = { contas: 'Contas criadas', ativas: 'Contas ativas', elenco: 'Jogadores' };
function listaDonoHTML() { const D = (UIp.painel || {}).dados || {}, k = UIp.dl, q = semAcento(UIp.dlq || '').trim(), d30 = Date.now() - 30 * 864e5;
  const dt = ms => ms ? new Date(ms).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '—';
  const pill = (sim, a, b) => `<span class="small" style="flex:none;padding:3px 10px;border-radius:999px;font-weight:700;background:${sim ? '#d8eedd' : '#e6e8e4'};color:${sim ? '#0F4D27' : '#56665B'}">${sim ? a : b}</span>`;
  const linha = (nome, sub, dir) => `<div class="dl-item"><div class="grow"><b>${escH(nome)}</b><div class="sub">${sub}</div></div>${dir}</div>`;
  if (k === 'elenco') { const L = (D.elenco || []).filter(j => !q || semAcento(j.nome + ' ' + j.grupo).includes(q)), cc = L.filter(j => j.conta).length;
    return `<p class="sub" style="margin:0">${L.length} ${L.length === 1 ? 'jogador' : 'jogadores'} · ${cc} com conta no app</p>` + (L.length ? `<div class="panel" style="padding:0 14px">${L.map(j => linha(j.nome, escH(j.grupo) + (j.ativo ? '' : ' · inativo'), pill(j.conta, 'Com conta', 'Sem conta'))).join('')}</div>` : '<p class="sub">Ninguém encontrado.</p>'); }
  const L = (D.pessoas || []).filter(x => (k !== 'ativas' || x.uso > d30) && (!q || semAcento([x.nome, x.email, x.cidade, x.uf].concat(x.grupos).join(' ')).includes(q)));
  if (k === 'ativas') L.sort((a, b) => b.uso - a.uso);
  const meio = L.filter(x => x.incompleto).length, semCid = L.filter(x => !x.uf && !x.incompleto).length;
  return `<p class="sub" style="margin:0">${L.length} ${L.length === 1 ? 'conta' : 'contas'}${meio ? ` · ${meio} não ${meio === 1 ? 'terminou' : 'terminaram'} o cadastro` : ''}${semCid ? ` · ${semCid} sem cidade` : ''}</p>` + (L.length ? `<div class="panel" style="padding:0 14px">${L.map(x => linha(x.nome || x.email || 'Sem nome',
    [x.uf ? escH(x.cidade + ' · ' + x.uf) : x.incompleto ? 'não terminou o cadastro' : 'sem cidade', x.grupos.length ? escH(x.grupos.join(', ')) : 'sem pelada', k === 'ativas' ? 'usou em ' + dt(x.uso) : 'entrou em ' + dt(x.criado)].join(' · '),
    k === 'ativas' ? '' : pill(x.uso > d30, 'Ativa', 'Parada'))).join('')}</div>` : '<p class="sub">Ninguém encontrado.</p>'); }
function telaListaDono() { const P = UIp.painel || {}, D = P.dados;
  if (!D) return `<h2>${DL_TIT[UIp.dl] || 'Lista'}</h2><p class="lead">Carregando…</p>`;
  return `<h2>${DL_TIT[UIp.dl]}</h2>
  <label class="field" style="margin:0"><input type="search" data-dlq value="${escH(UIp.dlq || '')}" placeholder="${UIp.dl === 'elenco' ? 'Nome ou grupo' : 'Nome, cidade ou grupo'}" aria-label="Procurar"></label>
  <div id="dl-lista" class="stack" style="gap:8px">${listaDonoHTML()}</div>`; }
function telaGruposDono() { const P = UIp.painel || {}, D = P.dados;
  if (!D) return '<h2>Grupos</h2>' + (P.erro ? `<div class="banner">${escH(P.erro)}</div>` : '<p class="lead">Carregando os grupos…</p>');
  const F = UIp.gf = UIp.gf && !Array.isArray(UIp.gf.reg) ? UIp.gf : gfNovo(), G = D.grupos || [];
  return `<h2>Grupos</h2><p class="lead">Todos os grupos do app. Procure pelo nome, cidade, código de convite ou QR Code.</p>
  ${filtrosGruposHTML(F, G, 'gf', 'gf', true)}
  ${F.pix ? '<p class="small" style="margin:0">💳 Mostrando só os grupos com Pix conectado · <button class="ob-link" style="font-size:13px" data-sh="gf-limpar">ver todos</button></p>' : ''}
  <div id="gf-lista" class="stack" style="gap:10px">${listaGruposHTML()}</div>`; }
/* representantes + simulador do líquido (fase 1: só cadastro; os grupos ligam na fase 2 pelo código da loja) */
const SIM0 = { preco: '19,90', loja: '15', imp: '6', com: '10', regime: 'simples' };
const REGIMES = [['simples', 'Simples Nacional'], ['presumido', 'Lucro Presumido'], ['real', 'Lucro Real'], ['outro', 'Outro']];
const numBR = v => { const x = Number(String(v ?? '').replace(/\./g, '').replace(',', '.')); return isFinite(x) ? x : 0; };
const rsBR = v => 'R$ ' + (Math.abs(Number(v || 0)) < .005 ? 0 : Number(v || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctBR = v => (Math.abs(Number(v || 0)) < .05 ? 0 : Number(v || 0)).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
function contaSim(S, com) { const P = numBR(S.preco), loja = P * numBR(S.loja) / 100, rep = P - loja, imp = rep * numBR(S.imp) / 100, c = rep * (com ?? numBR(S.com)) / 100, liq = rep - imp - c;
  return { P, loja, rep, imp, c, liq, pct: P ? liq / P * 100 : 0 }; }
function simResultadoHTML() { const S = UIp.sim, r = contaSim(S), lin = (t, v, forte) => `<div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px;${forte ? 'border-top:1px solid var(--line);padding-top:8px' : ''}"><span class="small">${forte ? `<b>${t}</b>` : t}</span>${forte ? `<b class="num">${v}</b>` : `<span class="num">${v}</span>`}</div>`;
  return `${lin('Assinante paga', rsBR(r.P))}${lin(`Loja fica com ${pctBR(numBR(S.loja))}`, '− ' + rsBR(r.loja))}${lin('Chega na conta da empresa', rsBR(r.rep))}${lin(`Imposto ${pctBR(numBR(S.imp))}`, '− ' + rsBR(r.imp))}${lin(`Representante ${pctBR(numBR(S.com))}`, '− ' + rsBR(r.c))}
  ${lin('Sobra líquido', `${rsBR(r.liq)} · ${pctBR(r.pct)}`, true)}
  <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:4px"><thead><tr style="text-align:left"><th style="padding:6px 4px">Comissão</th><th style="padding:6px 4px;text-align:right;white-space:nowrap">Representante</th><th style="padding:6px 4px;text-align:right;white-space:nowrap">Líquido</th><th style="padding:6px 4px;text-align:right;white-space:nowrap">% do bruto</th></tr></thead>
  <tbody>${[0, 10, 20, 30].map(c => { const x = contaSim(S, c); return `<tr style="border-top:1px solid var(--line)"><td style="padding:6px 4px">${c ? c + '%' : 'Sem representante'}</td><td class="num" style="padding:6px 4px;text-align:right;white-space:nowrap">${rsBR(x.c)}</td><td class="num" style="padding:6px 4px;text-align:right;white-space:nowrap">${rsBR(x.liq)}</td><td class="num" style="padding:6px 4px;text-align:right;white-space:nowrap">${pctBR(x.pct)}</td></tr>`; }).join('')}</tbody></table></div>`; }
function telaRepsDono() { const R = UIp.reps || {}, S = UIp.sim = UIp.sim || { ...SIM0 }, L = R.lista || [];
  const campo = (k, rot) => `<label class="field" style="margin:0;min-width:0"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${rot}</span><input type="text" inputmode="decimal" data-sim="${k}" value="${escH(S[k])}" style="width:100%;min-width:0"></label>`;
  const ed = R.editar, e = ed === 'novo' ? { ativo: true, pct: 10, meses: 3 } : L.find(x => x.id === ed);
  const form = e ? `<form id="f-rep" class="panel stack" style="padding:14px" data-id="${escH(e.id || '')}"><b style="font-size:18px">${e.id ? 'Editar representante' : 'Novo representante'}</b>
    <label class="field" style="margin:0"><span>Nome</span><input type="text" id="r-nome" value="${escH(e.nome || '')}" placeholder="Nome do representante" required></label>
    <label class="field" style="margin:0"><span>Código do representante</span><input type="text" id="r-codigo" value="${escH(e.codigo || '')}" placeholder="Ex.: JOAO10" autocapitalize="characters" maxlength="16" ${e.id ? 'readonly style="opacity:.7"' : ''}></label>${e.id ? '<p class="sub" style="margin:-4px 0 0">O código não muda depois de criado, para os QR Codes já impressos continuarem valendo.</p>' : ''}
    <p class="sub" style="margin:-4px 0 0">Só letras e números. Na fase 2 vira o código de oferta na Apple e no Google, e é por ele que o app sabe quais grupos esse representante trouxe.</p>
    <div class="par">
      <label class="field" style="margin:0"><span>Comissão (%)</span><input type="text" inputmode="decimal" id="r-pct" value="${escH(String(e.pct ?? '').replace('.', ','))}"></label>
      <label class="field" style="margin:0"><span>Por quantos meses</span><input type="number" inputmode="numeric" min="0" max="120" id="r-meses" value="${escH(String(e.meses ?? 0))}"></label></div>
    <p class="sub" style="margin:-4px 0 0">A % só você vê: no termo e na área do parceiro aparece só o valor em reais por grupo. Mudou a % ou o prazo? Só vale para os grupos que pagarem a primeira vez depois da mudança. Prazo contado a partir da 1ª mensalidade de cada grupo. Coloque 0 para pagar enquanto o grupo for assinante.</p>
    <label class="field" style="margin:0"><span>E-mail da conta dele no app <i class="opc">opcional</i></span><input type="email" id="r-email" inputmode="email" autocomplete="off" value="${escH(e.email || '')}" placeholder="O mesmo e-mail que ele usa para entrar no Pelota FC"></label>
    <p class="sub" style="margin:-4px 0 0">Com o e-mail, ele ganha a Área do parceiro no perfil dele: vê os grupos, baixa o QR Code e aceita o termo dentro do app.</p>
    <label class="field" style="margin:0"><span>Chave Pix <i class="opc">opcional</i></span><input type="text" id="r-pix" value="${escH(e.pix || e.contato || '')}" placeholder="CPF, e-mail, telefone ou chave aleatória" autocomplete="off"></label>
    <label class="field" style="margin:0"><span>WhatsApp com DDD <i class="opc">opcional</i></span><input type="tel" id="r-whats" inputmode="tel" value="${escH(foneBR(e.whats || ''))}" placeholder="(81) 9 9999-9999"></label>
    <p class="sub" style="margin:-4px 0 0">Com o WhatsApp, você manda o relatório do mês para o parceiro com um toque.</p>
    <div class="par">
      <label class="field" style="margin:0;min-width:0"><span>CPF ou CNPJ</span><input type="text" inputmode="numeric" id="r-doc" value="${escH(docBR(e.doc || ''))}" placeholder="Opcional"></label>
      <label class="field" style="margin:0;min-width:0"><span>Dia do pagamento</span><select id="r-dia" style="width:100%">${[5, 10, 15, 20, 25].map(d => `<option value="${d}" ${Number(e.dia || 10) === d ? 'selected' : ''}>Todo dia ${d}</option>`).join('')}</select></label></div>
    <label class="field" style="margin:0"><span>Anotação <i class="opc">opcional</i></span><input type="text" id="r-obs" value="${escH(e.obs || '')}" placeholder="Ex.: cuida da Zona Norte do Recife"></label>
    <label class="row" style="gap:8px;align-items:center"><input type="checkbox" id="r-ativo" ${e.ativo !== false ? 'checked' : ''}> <span>Ativo</span></label>
    <div class="row" style="gap:8px"><button class="btn primary" type="submit" style="flex:1">Salvar</button><button class="btn" type="button" data-sh="rep-editar" data-v="">Cancelar</button></div></form>` : '';
  const prazo = x => Number(x.meses) ? `por ${x.meses} ${Number(x.meses) === 1 ? 'mês' : 'meses'}` : 'enquanto o grupo pagar';
  const card = x => `<div class="panel" style="padding:12px 14px;display:grid;gap:4px;${x.ativo === false ? 'opacity:.6' : ''}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><b>${escH(x.nome)}</b><span class="num" style="flex:none;font-size:12px;font-weight:700;letter-spacing:.06em;padding:3px 8px;border-radius:6px;background:var(--surface2,#e3e9df)">${escH(x.codigo)}</span></div>
    <span class="small">${pctBR(x.pct)} da assinatura → <b>${rsBR(valorDe(x))} por grupo/mês</b>, ${prazo(x)}${x.ativo === false ? ' · <b>inativo</b>' : ''}</span>
    <span class="sub">O parceiro só vê o valor em reais, nunca a %.</span>
    <span class="sub">Grupos trazidos: ${x.grupos || 0}</span>
    <span class="sub">Regra: a comissão vale enquanto o grupo mantém a assinatura Pro paga, sem interromper. Se o grupo cancelar ou deixar de pagar, a comissão daquele grupo se encerra.</span>
    ${x.pix || x.contato ? `<div class="row" style="gap:8px;flex-wrap:nowrap;align-items:center"><span class="sub" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">Pix: <b>${escH(x.pix || x.contato)}</b></span><button class="btn sm" style="flex:none" data-sh="rep-copiar-pix" data-v="${escH(x.id)}">Copiar Pix</button></div>` : ''}
    ${x.whats ? `<span class="sub">WhatsApp: ${escH(foneBR(x.whats))}</span>` : ''}${x.obs ? `<span class="sub">${escH(x.obs)}</span>` : ''}
    <div class="row" style="gap:8px;margin-top:4px"><button class="btn sm" data-sh="rep-editar" data-v="${escH(x.id)}">Editar</button><button class="btn sm" data-sh="rep-qr" data-v="${escH(x.id)}">QR Code e pôster</button></div>
    <div class="row" style="gap:8px"><button class="btn sm" data-sh="rep-termo" data-v="${escH(x.id)}">📄 Termo de parceria</button><button class="btn sm" data-sh="rep-relpdf" data-v="${escH(x.id)}">📄 Relatório do mês</button></div>
    <span class="small">${!x.email ? '📝 Termo: sem conta ligada. Coloque o e-mail dele para aceitar pelo app, ou mande o PDF.' : x.aceiteOk ? `✅ Termo aceito no app em ${dataHora(x.aceite.em)}` : x.aceite ? '⚠️ As condições mudaram depois do aceite. Ele precisa aceitar de novo no app.' : x.uid ? '⏳ Termo aguardando o aceite dele no app' : `⏳ Esperando ${escH(x.email)} entrar no app`}</span>
    <span class="sub">Pagamento todo dia ${x.dia || 10}. Os PDFs abrem o compartilhar do celular: escolha o WhatsApp e o contato.</span></div>`;
  return `<h2>Representantes</h2><p class="lead">Quem traz grupos para o app. Você decide quanto cada um ganha e por quanto tempo.</p>
  <div class="panel" style="padding:14px;display:grid;gap:12px"><b style="font-size:18px">Quanto chega líquido</b>
    <div class="par">${campo('preco', 'Preço (R$/mês)')}${campo('loja', 'Taxa da loja (%)')}${campo('imp', 'Imposto (%)')}${campo('com', 'Comissão (%)')}</div>
    <button class="btn block" type="button" data-sh="sim-salvar">Salvar valores</button>
    <p class="sub" style="margin:0">${R.simSalvo ? `Salvo em ${new Date(R.simSalvo.em).toLocaleDateString('pt-BR')}: preço ${rsBR(R.simSalvo.preco)}, loja ${pctBR(R.simSalvo.loja)}, imposto ${pctBR(R.simSalvo.imp)}.` : 'Ainda não salvo: o imposto de 6% é só um exemplo.'} O imposto quem passa é a contadora; quando mudar, troque aqui e toque em Salvar valores.</p>
    <div id="sim-res" style="display:grid;gap:6px">${simResultadoHTML()}</div>
    <p class="sub" style="margin:0">Conta feita sobre o que a loja repassa. Apple e Google ficam com 15% no plano de pequena empresa. No Simples Nacional a alíquota sobe conforme o faturamento dos últimos 12 meses, então peça o número atualizado à contadora de tempos em tempos.</p></div>
  <details class="panel" style="padding:10px 14px" ${R.empresa ? '' : 'open'}><summary><b>Dados da empresa nos documentos</b>${R.empresa ? ` <span class="sub">· ${escH(R.empresa.nome)}</span>` : ''}</summary>
    <div class="stack" style="gap:10px;margin-top:10px">
    <label class="field" style="margin:0"><span>Razão social</span><input type="text" id="e-nome" value="${escH((R.empresa || {}).nome || '')}" placeholder="Nome da empresa que opera o Pelota FC"></label>
    <div class="par"><label class="field" style="margin:0;min-width:0"><span>CNPJ</span><input type="text" inputmode="numeric" id="e-cnpj" value="${escH(docBR((R.empresa || {}).cnpj || ''))}"></label>
    <label class="field" style="margin:0;min-width:0"><span>Cidade</span><input type="text" id="e-cidade" value="${escH((R.empresa || {}).cidade || '')}" placeholder="Recife"></label></div>
    <button class="btn" type="button" data-sh="empresa-salvar">Salvar dados da empresa</button>
    <p class="sub" style="margin:0">Vão no termo de parceria e no relatório em PDF.</p></div></details>
  ${form || `<button class="btn primary block" data-sh="rep-editar" data-v="novo">+ Novo representante</button><button class="btn block" data-sh="rep-qr" data-v="_geral">Pôster A4 sem representante</button>`}
  ${R.erro ? `<div class="banner">${escH(R.erro)}</div>` : ''}
  <div class="stack" style="gap:10px">${R.carregando && !R.lista ? '<p class="lead">Carregando…</p>' : L.length ? L.map(card).join('') : '<p class="sub">Nenhum representante ainda.</p>'}</div>
  <p class="sub" style="margin:0">Quem lê o QR Code do representante e cria uma pelada já fica ligado a ele (vale por 90 dias depois da leitura). O cálculo automático do que pagar chega na fase 2, junto com a assinatura nas lojas.</p>`; }
const foneBR = d => { d = String(d || '').replace(/\D/g, ''); if (d.length > 11 && d.startsWith('55')) d = d.slice(2); return d.length === 11 ? `(${d.slice(0, 2)}) ${d[2]} ${d.slice(3, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d; };
const condTxt = (c, x) => { const fixo = !!(c && c.valor != null); c = fixo ? c : { valor: valorDe(x), meses: x.meses }; const M = Number(c.meses) || 0; return `${rsBR(c.valor)}/mês · ${M ? `até ${M} ${M === 1 ? 'mês' : 'meses'}` : 'sem prazo'}${fixo ? '' : ' (a fechar)'}`; };
function situacaoGrupoRep(g) {
  if (g.repEncerradoEm) return { conta: false, txt: `❌ cancelou a assinatura em ${new Date(g.repEncerradoEm).toLocaleDateString('pt-BR')} · comissão encerrada` };
  if (g.assina) return { conta: true, txt: `✅ assinatura em dia · ${rsBR(g.valorMes || 0)}` };
  return { conta: false, txt: 'ainda não assina o Pro' }; }
function relatorioRep(x) { const hoje = new Date(Date.now() - 3 * 36e5), mes = MESES[hoje.getUTCMonth()].toLowerCase() + ' de ' + hoje.getUTCFullYear();
  const L = x.gruposLista || [], S = L.map(situacaoGrupoRep), contam = S.filter(s => s.conta).length, valor = L.reduce((t, g, i) => t + (S[i].conta ? Number(g.valorMes || 0) : 0), 0);
  const prazo = Number(x.meses) ? `por até ${x.meses} ${Number(x.meses) === 1 ? 'mês' : 'meses'} de cada grupo` : 'enquanto o grupo for assinante';
  return [`*Pelota FC · Relatório do parceiro*`, `Olá, ${String(x.nome).split(' ')[0]}!`, '', `Mês: ${mes}`, `Seu código: ${x.codigo}`, `Você recebe: ${rsBR(valorDe(x))} por grupo assinante, ${prazo}`, '',
    `*Grupos que você trouxe: ${L.length || x.grupos || 0}*`, ...L.slice(0, 30).map((g, i) => `• ${g.nome}${g.cidade ? ` (${g.cidade}${g.uf ? '/' + g.uf : ''})` : ''}\n   ${S[i].txt}`), ...(L.length > 30 ? [`• e mais ${L.length - 30}`] : []), '',
    `Grupos que contam neste mês: ${contam}`, `*Valor a receber: ${rsBR(valor)}*`, '',
    '_Regra: a comissão vale enquanto o grupo mantém a assinatura Pro paga, sem interromper. Se o grupo cancelar ou deixar de pagar, a comissão daquele grupo se encerra._',
    '', L.some(g => g.assina != null) ? 'O pagamento é feito por Pix na chave cadastrada.' : 'A assinatura Pro começa quando o app chegar às lojas. A partir daí, este relatório mostra o valor de cada mês.'].join('\n'); }
const linkRep = c => c ? LINK_APP + '?rep=' + encodeURIComponent(c) : LINK_APP;
const INSTA = '@pelotafc.app';
// desenha linhas [{t, font, cor, adv}] centralizadas na altura cy (adv = distância da linha anterior até a base desta)
function blocoCentro(g, itens, x, cy) { const tot = itens.reduce((a, i) => a + i.adv, 0); let y = cy - tot / 2; g.textAlign = 'left';
  for (const i of itens) { y += i.adv; g.font = i.font; if (i.partes) { let xx = x; for (const [t, f, c] of i.partes) { g.font = f; g.fillStyle = c; g.fillText(t, xx, y); xx += g.measureText(t).width; } } else { g.fillStyle = i.cor; g.fillText(i.t, x, y); } } }
function iconeInsta(g, x, y, t, cor) { g.save(); g.strokeStyle = cor; g.fillStyle = cor; g.lineWidth = t * .1; g.beginPath(); g.roundRect(x + t * .05, y + t * .05, t * .9, t * .9, t * .26); g.stroke();
  g.beginPath(); g.arc(x + t / 2, y + t / 2, t * .21, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(x + t * .75, y + t * .25, t * .06, 0, Math.PI * 2); g.fill(); g.restore(); }
// "texto · [ícone] @pelotafc.app" centralizado em cx; y é a linha de base do texto
function linhaInsta(g, txt, cx, y, font, cor, corInsta) { g.save(); g.font = font; const px = parseFloat(font.split(' ')[1]) || 40, sep = txt ? '   ·   ' : '', t = px * 1.05;
  const w1 = g.measureText(txt + sep).width, w2 = g.measureText(INSTA).width, gap = px * .3, tot = w1 + t + gap + w2; let x = cx - tot / 2; g.textAlign = 'left';
  if (txt) { g.fillStyle = cor; g.fillText(txt + sep, x, y); x += w1; } iconeInsta(g, x, y - t * .82, t, corInsta); x += t + gap; g.fillStyle = corInsta; g.fillText(INSTA, x, y); g.restore(); }
const repDoQr = () => UIp.repqr === '_geral' ? { id: '_geral', nome: '', codigo: '' } : UIp.repqr === '_meu' ? ((UIp.parc || {}).rep || null) : ((UIp.reps || {}).lista || []).find(r => r.id === UIp.repqr);
function desenhaQR(g, texto, x, y, lado) { const q = window.qrcode(0, 'M'); q.addData(texto); q.make(); const n = q.getModuleCount(), cel = Math.floor(lado / (n + 4)), tam = cel * (n + 4), ox = x + (lado - tam) / 2, oy = y + (lado - tam) / 2;
  g.fillStyle = '#fff'; g.fillRect(ox, oy, tam, tam); g.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(ox + (c + 2) * cel, oy + (r + 2) * cel, cel, cel); }
function quebra(g, txt, larg) { const L = []; let l = ''; for (const w of String(txt).split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > larg && l) { L.push(l); l = w; } else l = t; } if (l) L.push(l); return L; }
const POSTER_ITENS = [['Lista de presença', 'Cada um confirma pelo app. Mensalistas, diaristas e fila de espera, sem lista no grupo.'],
  ['Times equilibrados', 'Sorteio pela posição e pela nota de cada jogador. Chega de time do dono.'],
  ['Pix automático', 'Mensalidade e diária pelo app, direto na conta do organizador. Marca pago sozinho.'],
  ['Caixa em dia', 'Entradas e saídas anotadas, com prestação de contas pronta para a galera.'],
  ['Notas e ranking', 'A galera dá as notas depois do jogo. No fim do mês sai o craque.'],
  ['Avisos no celular', 'Aviso quando a lista abre, antes do prazo e na hora de pagar. Ninguém precisa cobrar.']];
function posterRep(x) { // A4 em 300 dpi: 2480 x 3508
  const W = 2480, H = 3508, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const fd = "'Saira Condensed','Arial Narrow',Impact,sans-serif", ft = "Figtree,Arial,sans-serif", M = 170;
  g.fillStyle = '#EEF2EB'; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, 900); gr.addColorStop(0, '#1B6A36'); gr.addColorStop(1, '#0F4D27'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 760); g.lineTo(0, 900); g.closePath(); g.fill();
  g.save(); g.globalAlpha = .07; g.fillStyle = '#fff'; for (let i = -900; i < W + 900; i += 70) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 10, 0); g.lineTo(i + 10 - 640, 900); g.lineTo(i - 640, 900); g.closePath(); g.fill(); } g.restore();
  g.textBaseline = 'alphabetic'; g.font = `italic 800 360px ${fd}`; const w1 = g.measureText('PELOTA ').width, w2 = g.measureText('FC').width, x0 = (W - w1 - w2) / 2;
  g.textAlign = 'left'; g.fillStyle = 'rgba(0,0,0,.22)'; g.fillText('PELOTA ', x0 + 10, 470); g.fillText('FC', x0 + w1 + 10, 470);
  g.fillStyle = '#fff'; g.fillText('PELOTA ', x0, 460); g.fillStyle = '#F2C12E'; g.fillText('FC', x0 + w1, 460);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `600 96px ${ft}`; g.fillText('ORGANIZE SUA PELADA', W / 2, 620); linhaInsta(g, '', W / 2, 740, `800 76px ${ft}`, '#fff', '#F2C12E');
  g.fillStyle = '#0F4D27'; g.font = `italic 800 170px ${fd}`; g.fillText('A PELADA INTEIRA NO CELULAR', W / 2, 1060);
  g.fillStyle = '#3F5245'; g.font = `500 64px ${ft}`; g.fillText('Menos trabalho para quem organiza. Mais jogo para todo mundo.', W / 2, 1175);
  const colW = (W - 2 * M - 80) / 2, rowH = 440, y0 = 1290;
  POSTER_ITENS.forEach(([tit, txt], i) => { const cx = M + (i % 2) * (colW + 80), cy = y0 + Math.floor(i / 2) * rowH;
    g.fillStyle = '#fff'; g.beginPath(); g.roundRect(cx, cy, colW, rowH - 50, 28); g.fill(); g.strokeStyle = '#D2DBCE'; g.lineWidth = 3; g.stroke();
    g.fillStyle = i % 2 ? '#F0662A' : '#F2C12E'; g.beginPath(); g.arc(cx + 110, cy + 110, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = i % 2 ? '#fff' : '#0F4D27'; g.textAlign = 'center'; g.font = `italic 800 96px ${fd}`; g.fillText(String(i + 1), cx + 106, cy + 142);
    g.textAlign = 'left'; g.fillStyle = '#132018'; g.font = `700 64px ${ft}`; let tl = tit; while (g.measureText(tl).width > colW - 240 && tl.length > 4) tl = tl.slice(0, -2) + '…'; g.fillText(tl, cx + 200, cy + 132);
    g.fillStyle = '#3F5245'; g.font = `500 50px ${ft}`; quebra(g, txt, colW - 90).slice(0, 3).forEach((l, k) => g.fillText(l, cx + 50, cy + 230 + k * 62)); });
  const by = y0 + 3 * rowH + 20, bh = H - by - 190;
  const gb = g.createLinearGradient(0, by, W, by + bh); gb.addColorStop(0, '#1B6A36'); gb.addColorStop(1, '#0F4D27'); g.fillStyle = gb; g.beginPath(); g.roundRect(M, by, W - 2 * M, bh, 36); g.fill();
  const lado = bh - 120; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(M + 60, by + 60, lado, lado, 20); g.fill(); desenhaQR(g, linkRep(x.codigo), M + 60, by + 60, lado);
  const tx = M + 60 + lado + 80, tw = W - M - 60 - tx, IT = [{ t: 'APONTE A CÂMERA DO CELULAR', font: `700 58px ${ft}`, cor: '#F2C12E', adv: 44 }];
  g.font = `italic 800 150px ${fd}`; quebra(g, 'CRIE SUA PELADA AGORA', tw).forEach(l => IT.push({ t: l, font: `italic 800 150px ${fd}`, cor: '#fff', adv: 150 }));
  if (x.codigo) { g.font = `700 76px ${ft}`; let nm = x.nome; while (g.measureText(nm).width > tw && nm.length > 3) nm = nm.slice(0, -2) + '…';
    IT.push({ t: 'SEU REPRESENTANTE', font: `600 50px ${ft}`, cor: 'rgba(255,255,255,.75)', adv: 120 }, { t: nm, font: `700 76px ${ft}`, cor: '#fff', adv: 90 }, { t: 'Código ' + x.codigo, font: `700 62px ${ft}`, cor: '#F2C12E', adv: 86 }); }
  blocoCentro(g, IT, tx, by + 60 + lado / 2);
  g.textAlign = 'center'; g.fillStyle = '#3F5245'; g.font = `600 52px ${ft}`; g.fillText('Funciona no celular, iPhone ou Android', W / 2, H - 100);
  g.fillStyle = '#F2C12E'; g.fillRect(0, H - 40, W * .64, 40); g.fillStyle = '#F0662A'; g.fillRect(W * .64, H - 40, W * .36, 40);
  return cv; }
const PAPEL = { A4: [595.28, 841.89, '21 × 29,7 cm'], A3: [841.89, 1190.55, '29,7 × 42 cm'], A2: [1190.55, 1683.78, '42 × 59,4 cm'], A1: [1683.78, 2383.94, '59,4 × 84,1 cm'] };
const TELAS_POSTER = ['poster/tela-lista.jpg', 'poster/tela-jogo.jpg', 'poster/tela-craque.jpg'];
function carregaTelas() { return UIp.telasPoster = UIp.telasPoster || Promise.all(TELAS_POSTER.map(src => new Promise((ok, erro) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { UIp.telasPoster = null; erro(new Error('tela')); }; im.src = src + '?v=2'; }))); }
function celular(g, img, cx, cy, w, ang) { const i = w * .035, sw = w - 2 * i, sh = sw * img.height / img.width, h = sh + 2 * i;
  g.save(); g.translate(cx, cy); g.rotate(ang * Math.PI / 180);
  g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 80; g.shadowOffsetY = 40; g.fillStyle = '#0d0f0e'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .14); g.fill();
  g.shadowColor = 'transparent'; g.strokeStyle = '#3a3f3c'; g.lineWidth = w * .008; g.stroke();
  g.beginPath(); g.roundRect(-sw / 2, -sh / 2, sw, sh, w * .11); g.save(); g.clip(); g.drawImage(img, -sw / 2, -sh / 2, sw, sh); g.restore();
  g.restore(); return h; }
async function posterGrande(x) { // A3 em ~250 dpi; desenho em unidades de 2480 x 3508
  const tel = await carregaTelas(), k = 2894 / 2480, W = 2480, H = 3508, cv = document.createElement('canvas'); cv.width = 2894; cv.height = Math.round(H * k);
  const g = cv.getContext('2d'); g.scale(k, k); const fd = "'Saira Condensed','Arial Narrow',Impact,sans-serif", ft = "Figtree,Arial,sans-serif", M = 170;
  const bg = g.createLinearGradient(0, 0, W * .4, H); bg.addColorStop(0, '#1F7A3F'); bg.addColorStop(.55, '#135A2D'); bg.addColorStop(1, '#0B3A1E'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = .05; g.fillStyle = '#fff'; for (let i = -H; i < W + H; i += 90) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 14, 0); g.lineTo(i + 14 - H * .6, H); g.lineTo(i - H * .6, H); g.closePath(); g.fill(); } g.restore();
  g.save(); g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 14; g.beginPath(); g.arc(W / 2, 1830, 820, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(0, 1830); g.lineTo(W, 1830); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.arc(W / 2, 1830, 30, 0, Math.PI * 2); g.fill(); g.restore();
  const glow = g.createRadialGradient(W / 2, 1800, 50, W / 2, 1800, 1100); glow.addColorStop(0, 'rgba(242,193,46,.22)'); glow.addColorStop(1, 'rgba(242,193,46,0)'); g.fillStyle = glow; g.fillRect(0, 700, W, 2300);
  g.textBaseline = 'alphabetic'; g.font = `italic 800 210px ${fd}`; const w1 = g.measureText('PELOTA ').width, w2 = g.measureText('FC').width, x0 = (W - w1 - w2) / 2;
  g.textAlign = 'left'; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillText('PELOTA ', x0 + 8, 318); g.fillText('FC', x0 + w1 + 8, 318);
  g.fillStyle = '#fff'; g.fillText('PELOTA ', x0, 310); g.fillStyle = '#F2C12E'; g.fillText('FC', x0 + w1, 310);
  g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `600 64px ${ft}`; g.fillText('ORGANIZE SUA PELADA', W / 2, 410); linhaInsta(g, '', W / 2, 520, `800 72px ${ft}`, '#fff', '#F2C12E'); g.textAlign = 'center';
  g.font = `italic 800 270px ${fd}`; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillText('CHEGA DE LISTA', W / 2 + 10, 790); g.fillText('NO GRUPO!', W / 2 + 10, 1040);
  g.fillStyle = '#fff'; g.fillText('CHEGA DE LISTA', W / 2, 780); g.fillStyle = '#F2C12E'; g.fillText('NO GRUPO!', W / 2, 1035);
  celular(g, tel[0], 600, 1880, 560, -9); celular(g, tel[2], W - 600, 1880, 560, 9);
  const hc = celular(g, tel[1], W / 2, 1840, 700, 0);
  const etiqueta = (txt, cx, cy, cor, ang) => { g.save(); g.translate(cx, cy); g.rotate(ang * Math.PI / 180); g.font = `italic 800 74px ${fd}`; const tw = g.measureText(txt).width + 80;
    g.fillStyle = cor; g.beginPath(); g.roundRect(-tw / 2, -62, tw, 112, 16); g.fill(); g.fillStyle = cor === '#F2C12E' ? '#0F4D27' : '#fff'; g.textAlign = 'center'; g.fillText(txt, 0, 22); g.restore(); };
  etiqueta('QUEM VAI?', 470, 1220, '#F2C12E', -9); etiqueta('O CRAQUE', W - 470, 1220, '#F0662A', 9);
  const itens = ['Lista de presença', 'Times equilibrados', 'Pix automático', 'Caixa em dia', 'Notas e ranking', 'Avisos no celular'], pw = (W - 2 * M - 60) / 3;
  itens.forEach((t, i) => { const px = M + (i % 3) * (pw + 30), py = 2700 + Math.floor(i / 3) * 140;
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(px, py, pw, 110, 55); g.fill();
    g.fillStyle = '#F2C12E'; g.beginPath(); g.arc(px + 58, py + 55, 34, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#0F4D27'; g.lineWidth = 9; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(px + 42, py + 56); g.lineTo(px + 54, py + 68); g.lineTo(px + 75, py + 43); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.font = `700 52px ${ft}`; g.fillText(t, px + 112, py + 73); });
  const by = 2990, bh = 400; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(M, by, W - 2 * M, bh, 36); g.fill();
  g.fillStyle = '#F2C12E'; g.beginPath(); g.roundRect(M, by + bh - 18, W - 2 * M, 18, [0, 0, 36, 36]); g.fill();
  desenhaQR(g, linkRep(x.codigo), M + 25, by + 25, bh - 60);
  const tx = M + bh + 30, IT = [{ t: 'APONTE A CÂMERA DO CELULAR', font: `700 52px ${ft}`, cor: '#F0662A', adv: 40 }, { t: 'CRIE SUA PELADA AGORA', font: `italic 800 150px ${fd}`, cor: '#0F4D27', adv: 140 }];
  if (x.codigo) { g.font = `600 50px ${ft}`; let lin = 'Representante: ' + x.nome; while (g.measureText(lin + ' · código ' + x.codigo).width > W - M - 40 - tx && lin.length > 20) lin = lin.slice(0, -2) + '…';
    IT.push({ adv: 92, partes: [[lin + ' · código ', `600 50px ${ft}`, '#3F5245'], [x.codigo, `800 50px ${ft}`, '#F0662A']] }); }
  blocoCentro(g, IT, tx, by + 25 + (bh - 60) / 2);
  g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `600 48px ${ft}`; g.fillText('Funciona no celular, iPhone ou Android', W / 2, 3470);
  return cv; }
function pdfPagina(cv, PW, PH) { return pdfPaginas([cv], PW, PH); }
function pdfPaginas(cvs, PW, PH) { // PDF com uma imagem JPEG por página
  const enc = new TextEncoder(), partes = [], offs = []; let tam = 0; const add = p => { const u = typeof p === 'string' ? enc.encode(p) : p; partes.push(u); tam += u.length; };
  const n = cvs.length, cont = `q ${PW} 0 0 ${PH} 0 0 cm /Im0 Do Q`, pg = i => 3 + i * 3; add('%PDF-1.4\n');
  offs[1] = tam; add('1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n');
  offs[2] = tam; add(`2 0 obj<</Type/Pages/Kids[${cvs.map((_, i) => pg(i) + ' 0 R').join(' ')}]/Count ${n}>>endobj\n`);
  cvs.forEach((cv, i) => { const b64 = cv.toDataURL('image/jpeg', .9).split(',')[1], bin = atob(b64), img = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) img[k] = bin.charCodeAt(k);
    const p = pg(i); offs[p] = tam; add(`${p} 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${PW} ${PH}]/Resources<</XObject<</Im0 ${p + 1} 0 R>>>>/Contents ${p + 2} 0 R>>endobj\n`);
    offs[p + 1] = tam; add(`${p + 1} 0 obj<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${img.length}>>stream\n`); add(img); add('\nendstream endobj\n');
    offs[p + 2] = tam; add(`${p + 2} 0 obj<</Length ${cont.length}>>stream\n${cont}\nendstream endobj\n`); });
  const tot = 3 + n * 3, xref = tam; add(`xref\n0 ${tot}\n0000000000 65535 f \n` + offs.slice(1, tot).map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + `trailer<</Size ${tot}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(partes, { type: 'application/pdf' }); }
async function enviarPDF(blob, nome, titulo) { const f = new File([blob], nome, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: titulo }); return; } catch (err) { if (err && err.name === 'AbortError') return; } }
  const u = URL.createObjectURL(blob), el = document.createElement('a'); el.href = u; el.download = nome; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000);
  aviso('PDF baixado: ' + nome + '. Mande pelo WhatsApp como documento.'); }
const docBR = d => { d = String(d || '').replace(/\D/g, ''); return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d.length === 14 ? d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, '$1.$2.$3/$4-$5') : d; };
const MESES_MIN = () => MESES.map(m => m.toLowerCase());
function mesRef() { const h = new Date(Date.now() - 3 * 36e5), y = h.getUTCFullYear(), m = h.getUTCMonth(), n = new Date(Date.UTC(y, m + 1, 1));
  return { id: `${y}-${String(m + 1).padStart(2, '0')}`, nome: `${MESES_MIN()[m]} de ${y}`, prox: `${MESES_MIN()[n.getUTCMonth()]} de ${n.getUTCFullYear()}` }; }
function dataExtenso() { const h = new Date(Date.now() - 3 * 36e5); return `${h.getUTCDate()} de ${MESES_MIN()[h.getUTCMonth()]} de ${h.getUTCFullYear()}`; }
// documento A4 (200 dpi) com cabeçalho da marca; quebra de página automática
function docPDF(titulo, sub, blocos) { const W = 1654, H = 2339, M = 150, LW = W - 2 * M, pags = [], ft = "Figtree,Arial,sans-serif", fd = "'Saira Condensed','Arial Narrow',Impact,sans-serif"; let g, y;
  const nova = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; g = cv.getContext('2d'); pags.push(cv);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); const gr = g.createLinearGradient(0, 0, W, 200); gr.addColorStop(0, '#1B6A36'); gr.addColorStop(1, '#0F4D27'); g.fillStyle = gr; g.fillRect(0, 0, W, 190);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `italic 800 96px ${fd}`; const w1 = g.measureText('PELOTA ').width; g.fillStyle = '#fff'; g.fillText('PELOTA ', M, 128); g.fillStyle = '#F2C12E'; g.fillText('FC', M + w1, 128);
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `600 30px ${ft}`; g.fillText('ORGANIZE SUA PELADA', W - M, 120);
    g.fillStyle = '#F2C12E'; g.fillRect(0, H - 22, W * .64, 22); g.fillStyle = '#F0662A'; g.fillRect(W * .64, H - 22, W * .36, 22); y = 300; g.textAlign = 'left'; };
  const cabe = h => { if (y + h > H - 170) nova(); };
  const linhas = (txt, font, larg) => { g.font = font; return String(txt).split('\n').flatMap(p => quebra(g, p, larg)); };
  nova(); g.textAlign = 'left'; g.fillStyle = '#0F4D27'; g.font = `800 62px ${ft}`; g.fillText(titulo, M, y); y += 56;
  if (sub) { g.fillStyle = '#56665B'; g.font = `500 32px ${ft}`; g.fillText(sub, M, y); y += 30; } y += 30; g.fillStyle = '#F2C12E'; g.fillRect(M, y, 160, 8); y += 70;
  for (const b of blocos) { g.textAlign = 'left';
    if (b.h) { cabe(120); y += 14; g.fillStyle = '#0F4D27'; g.font = `800 40px ${ft}`; g.fillText(b.h, M, y); y += 58; }
    if (b.p || b.nota) { const f = b.nota ? `500 28px ${ft}` : `500 34px ${ft}`, L = linhas(b.p || b.nota, f, LW), lh = b.nota ? 42 : 50; if (L.length <= 6) cabe(lh * L.length); for (const l of L) { cabe(lh); g.font = f; g.fillStyle = b.nota ? '#56665B' : '#132018'; g.fillText(l, M, y); y += lh; } y += 22; }
    if (b.li) for (const it of b.li) { const L = linhas(it, `500 34px ${ft}`, LW - 50); cabe(50 * L.length); g.fillStyle = '#1B6A36'; g.beginPath(); g.arc(M + 12, y - 11, 8, 0, Math.PI * 2); g.fill();
      L.forEach(l => { g.font = `500 34px ${ft}`; g.fillStyle = '#132018'; g.fillText(l, M + 46, y); y += 50; }); y += 10; }
    if (b.kv) { for (const [k, v, forte] of b.kv) { const L = linhas(v, `${forte ? 800 : 600} 34px ${ft}`, LW * .58); const h = Math.max(1, L.length) * 46 + 30; cabe(h);
        g.fillStyle = forte ? '#EEF6EF' : '#F6F8F4'; g.fillRect(M, y - 44, LW, h); g.fillStyle = '#3F5245'; g.font = `600 30px ${ft}`; g.fillText(k, M + 24, y);
        L.forEach((l, i) => { g.font = `${forte ? 800 : 600} 34px ${ft}`; g.fillStyle = forte ? '#0F4D27' : '#132018'; g.textAlign = 'right'; g.fillText(l, M + LW - 24, y + i * 46); g.textAlign = 'left'; }); y += h + 8; } y += 24; }
    if (b.tab) { const [cab, ...rows] = b.tab, cw = b.cw, X = cw.reduce((a, w, i) => (a.push(i ? a[i - 1] + cw[i - 1] * LW : M), a), []);
      const linha = (r, head) => { const Ls = r.map((c, i) => linhas(c, `${head ? 700 : 500} 28px ${ft}`, cw[i] * LW - 24)), h = Math.max(...Ls.map(l => l.length)) * 40 + 24; cabe(h);
        if (head) { g.fillStyle = '#0F4D27'; g.fillRect(M, y - 36, LW, h); } else { g.strokeStyle = '#D2DBCE'; g.lineWidth = 2; g.beginPath(); g.moveTo(M, y - 36 + h); g.lineTo(M + LW, y - 36 + h); g.stroke(); }
        Ls.forEach((L, i) => L.forEach((l, k) => { g.font = `${head ? 700 : 500} 28px ${ft}`; g.fillStyle = head ? '#fff' : '#132018'; g.fillText(l, X[i] + 12, y + k * 40); })); y += h; };
      linha(cab, true); rows.forEach(r => linha(r)); y += 40; }
    if (b.assin) { cabe(300); y += 150; const cw = (LW - 120) / 2; b.assin.forEach(([nome, papel], i) => { const x0 = M + i * (cw + 120); g.strokeStyle = '#132018'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 + cw, y); g.stroke();
        g.fillStyle = '#132018'; g.font = `700 30px ${ft}`; linhas(nome, `700 30px ${ft}`, cw).slice(0, 2).forEach((l, k) => g.fillText(l, x0, y + 46 + k * 40)); g.fillStyle = '#56665B'; g.font = `500 26px ${ft}`; g.fillText(papel, x0, y + 46 + Math.min(2, linhas(nome, `700 30px ${ft}`, cw).length) * 40); }); y += 200; } }
  pags.forEach((cv, i) => { const c = cv.getContext('2d'); c.textAlign = 'right'; c.fillStyle = '#8A9A8E'; c.font = `500 24px ${ft}`; c.fillText(`Página ${i + 1} de ${pags.length}`, W - M, H - 60); c.textAlign = 'left'; c.fillText(titulo, M, H - 60); });
  return pags; }
const simDe = sv => sv ? { ...SIM0, preco: String(sv.preco).replace('.', ','), loja: String(sv.loja).replace('.', ','), imp: String(sv.imp).replace('.', ',') } : { ...SIM0 };
const valorDe = (x, S) => x.valor != null ? Number(x.valor) : Math.round(contaSim(S || UIp.sim || SIM0, Number(x.pct)).c * 100) / 100;
const condRep = x => ({ codigo: x.codigo, valor: Number(valorDe(x)) || 0, meses: Number(x.meses) || 0, dia: Number(x.dia) || 10 });
const dataHora = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function termoBlocos(x, E, S) { E = E || {}; const r = contaSim(S || SIM0, Number(x.pct)), M = Number(x.meses) || 0, dia = x.dia || 10;
  const parte = `${E.nome || 'a empresa responsável pelo Pelota FC'}${E.cnpj ? ', CNPJ ' + docBR(E.cnpj) : ''}`, parc = `${x.nome}${x.doc ? (String(x.doc).length === 14 ? ', CNPJ ' : ', CPF ') + docBR(x.doc) : ''}`;
  return [
    { p: `De um lado, ${parte}, responsável pelo aplicativo Pelota FC (EMPRESA). De outro, ${parc} (PARCEIRO). As partes registram aqui as condições da parceria de indicação de grupos.` },
    { h: '1. O que o parceiro faz' }, { p: `O PARCEIRO divulga o Pelota FC e indica grupos de pelada usando o seu código ${x.codigo} e o seu QR Code. Os grupos criados a partir desse QR Code ficam ligados ao PARCEIRO. O grupo conta como fechado no primeiro pagamento da assinatura Pro, depois do período grátis, e é a partir daí que a comissão começa.` },
    { h: '2. Comissão' }, { kv: [['Valor por grupo assinante', `${rsBR(valorDe(x, S))} por mês`, true], ['Começa', 'No primeiro pagamento da assinatura de cada grupo'], ['Duração', M ? `Até ${M} ${M === 1 ? 'mês' : 'meses'} de cada grupo` : 'Enquanto o grupo for assinante']] },
    { h: '3. Regra' }, { p: 'A comissão vale enquanto o grupo mantém a assinatura Pro paga, sem interromper. Se o grupo cancelar ou deixar de pagar, a comissão daquele grupo se encerra.' },
    { h: '4. Pagamento' }, { kv: [['Quando', `Todo dia ${dia} do mês seguinte`], ['Como', 'Pix'], ['Chave Pix do parceiro', x.pix || x.contato || 'a informar']] },
    { p: `Antes de cada pagamento, a EMPRESA envia ao PARCEIRO o relatório do mês, com os grupos que contaram e o valor a receber.` },
    { h: '5. Condições gerais' }, { li: ['Esta parceria não cria vínculo de emprego nem sociedade entre as partes.', 'Qualquer uma das partes pode encerrar a parceria quando quiser, avisando a outra. As comissões já apuradas até o encerramento são pagas normalmente.', 'O PARCEIRO não pode prometer condições ou descontos em nome do Pelota FC que não estejam combinados por escrito.'] },
    { h: '6. Mudança de condições' }, { p: 'Se o valor ou o prazo mudarem, cada grupo continua com a condição que valia no dia do primeiro pagamento da assinatura dele. As novas condições valem só para os grupos que pagarem a primeira vez depois da mudança. O dia do pagamento, se mudar, vale para todos os pagamentos seguintes. Toda mudança precisa de um novo aceite deste termo.' }]; }
function termoRep(x, E, S) { E = E || {}; const A = x.aceiteOk && x.aceite;
  return docPDF('Termo de parceria', `Código do parceiro: ${x.codigo}`, [...termoBlocos(x, E, S),
    ...(A ? [{ h: 'Aceite eletrônico' }, { kv: [['Aceito por', `${A.nome || x.nome}${A.email ? ' · ' + A.email : ''}`], ['Data e hora', dataHora(A.em)], ['Registro', A.id || '—']] },
      { nota: `O PARCEIRO leu e aceitou este termo dentro do app Pelota FC, entrando na própria conta. A EMPRESA registrou o aceite com data, hora e aparelho. ${E.cidade || 'Recife'}, ${dataExtenso()}.` }]
      : [{ p: `${E.cidade || 'Recife'}, ${dataExtenso()}.` }, { assin: [[E.nome || 'EMPRESA', 'EMPRESA'], [x.nome, 'PARCEIRO']] }])]); }
function blocosHTML(B) { return B.map(b => b.h ? `<b style="font-size:17px;margin-top:6px">${escH(b.h)}</b>` : b.p ? `<p style="margin:0">${escH(b.p)}</p>` : b.nota ? `<p class="sub" style="margin:0">${escH(b.nota)}</p>`
  : b.li ? `<ul style="margin:0;padding-left:20px;display:grid;gap:4px">${b.li.map(i => `<li>${escH(i)}</li>`).join('')}</ul>`
  : b.kv ? `<div style="display:grid;gap:4px">${b.kv.map(([k, v, f]) => `<div class="row" style="justify-content:space-between;gap:10px;flex-wrap:nowrap;padding:6px 10px;border-radius:8px;background:${f ? '#e5f4e4' : 'var(--surface2,#eef2eb)'}"><span class="sub" style="flex:none">${escH(k)}</span><span style="text-align:right;${f ? 'font-weight:800;color:#0F4D27' : 'font-weight:600'}">${escH(v)}</span></div>`).join('')}</div>` : '').join(''); }
function relatorioRepPDF(x, E) { E = E || {}; const L = x.gruposLista || [], St = L.map(situacaoGrupoRep), contam = St.filter(s => s.conta).length, R0 = mesRef();
  const valor = L.reduce((t, g, i) => t + (St[i].conta ? Number(g.valorMes || 0) : 0), 0), M = Number(x.meses) || 0, semAss = !L.some(g => g.assina != null);
  const sit = g => g.repEncerradoEm ? `Cancelou em ${new Date(g.repEncerradoEm).toLocaleDateString('pt-BR')} · encerrada` : g.assina ? 'Assinatura em dia' : 'Ainda não assina';
  return docPDF('Relatório do parceiro', `${R0.nome[0].toUpperCase() + R0.nome.slice(1)} · ${x.nome} · código ${x.codigo}`, [
    { kv: [['Valor por grupo assinante', `${rsBR(valorDe(x))} por mês${M ? `, até ${M} ${M === 1 ? 'mês' : 'meses'}` : ''}`], ['Grupos trazidos', String(L.length || x.grupos || 0)], ['Grupos que contam neste mês', String(contam)], ['Valor a receber', rsBR(valor), true], ['Pagamento', `Dia ${x.dia || 10} de ${R0.prox}, por Pix`], ['Chave Pix', x.pix || x.contato || 'a informar']] },
    { h: 'Grupos' }, L.length ? { tab: [['Grupo', 'Cidade', 'Condição', 'Situação', 'Valor'], ...L.map((g, i) => [g.nome, [g.cidade, g.uf].filter(Boolean).join('/') || '—', condTxt(g.cond, x), sit(g), St[i].conta ? rsBR(g.valorMes || 0) : '—'])], cw: [.25, .17, .2, .25, .13] } : { p: 'Nenhum grupo ligado a este código ainda.' },
    { h: 'Regra' }, { p: 'A comissão vale enquanto o grupo mantém a assinatura Pro paga, sem interromper. Se o grupo cancelar ou deixar de pagar, a comissão daquele grupo se encerra.' },
    { nota: 'Cada grupo segue a condição (valor e prazo) que valia no dia do primeiro pagamento da assinatura dele.' },
    ...(semAss ? [{ nota: 'A assinatura Pro começa quando o app chegar às lojas. A partir daí, este relatório mostra o valor de cada mês.' }] : []),
    { nota: `Emitido por ${E.nome || 'Pelota FC'} em ${new Date().toLocaleDateString('pt-BR')}.` }]); }
function cartaoRep(x) { // cartão para imprimir: 1240 x 1748 px (A6 em 300 dpi)
  const W = 1240, H = 1748, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
  const fd = "'Saira Condensed','Arial Narrow',Impact,sans-serif", ft = "Figtree,Arial,sans-serif";
  g.fillStyle = '#EEF2EB'; g.fillRect(0, 0, W, H);
  const gr = g.createLinearGradient(0, 0, W, 520); gr.addColorStop(0, '#1B6A36'); gr.addColorStop(1, '#0F4D27'); g.fillStyle = gr;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); g.lineTo(W, 440); g.lineTo(0, 520); g.closePath(); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `italic 800 190px ${fd}`; const w1 = g.measureText('PELOTA ').width, w2 = g.measureText('FC').width, x0 = (W - w1 - w2) / 2;
  g.textAlign = 'left'; g.fillStyle = 'rgba(0,0,0,.2)'; g.fillText('PELOTA ', x0 + 6, 266); g.fillText('FC', x0 + w1 + 6, 266);
  g.fillStyle = '#fff'; g.fillText('PELOTA ', x0, 260); g.fillStyle = '#F2C12E'; g.fillText('FC', x0 + w1, 260);
  g.textAlign = 'center'; g.fillStyle = '#fff'; g.font = `600 52px ${ft}`; g.fillText('ORGANIZE SUA PELADA', W / 2, 350); linhaInsta(g, '', W / 2, 425, `700 40px ${ft}`, '#fff', '#F2C12E');
  const q = window.qrcode(0, 'M'); q.addData(linkRep(x.codigo)); q.make(); const n = q.getModuleCount(), lado = 700, cel = Math.floor(lado / (n + 4)), tam = cel * (n + 4), qx = (W - tam) / 2, qy = 540;
  g.fillStyle = '#fff'; g.fillRect(qx - 20, qy - 20, tam + 40, tam + 40); g.strokeStyle = '#D2DBCE'; g.lineWidth = 4; g.strokeRect(qx - 20, qy - 20, tam + 40, tam + 40);
  g.fillStyle = '#000'; for (let y = 0; y < n; y++) for (let z = 0; z < n; z++) if (q.isDark(y, z)) g.fillRect(qx + (z + 2) * cel, qy + (y + 2) * cel, cel, cel);
  let y = qy + tam + 100; g.fillStyle = '#132018'; g.font = `700 54px ${ft}`; g.fillText('Aponte a câmera do celular', W / 2, y);
  y += 100; g.fillStyle = '#3F5245'; g.font = `600 40px ${ft}`; g.fillText('REPRESENTANTE', W / 2, y);
  y += 88; g.fillStyle = '#0F4D27'; g.font = `italic 800 96px ${fd}`; let nome = String(x.nome || '').toUpperCase(); while (g.measureText(nome).width > W - 160 && nome.length > 3) nome = nome.slice(0, -2) + '…'; g.fillText(nome, W / 2, y);
  y += 86; g.fillStyle = '#F0662A'; g.font = `700 54px ${ft}`; g.fillText('Código ' + x.codigo, W / 2, y);
  g.fillStyle = '#F2C12E'; g.fillRect(0, H - 40, W * .64, 40); g.fillStyle = '#F0662A'; g.fillRect(W * .64, H - 40, W * .36, 40);
  return cv; }
const URL_PARC = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/parceiro';
async function parceiroServidor(acao, extra) {
  if (MOCK) { const M = UIp.repsMock || [], em = String((EU && EU.email) || '').toLowerCase(), x = M.find(r => r.email && r.email === em);
    if (!x) throw Object.assign(new Error('Esta conta não é de um parceiro.'), { status: 404 });
    if (acao === 'dados') { x.pix = extra.pix; x.whats = extra.whats; return { ok: true }; }
    if (acao === 'aceitar') { x.aceite = { em: Date.now(), email: em, nome: x.nome, cond: condRep(x), id: 'AC' + Date.now().toString(36).toUpperCase() }; x.aceiteOk = true; return { ok: true }; }
    x.aceiteOk = !!(x.aceite && JSON.stringify(x.aceite.cond) === JSON.stringify(condRep(x)));
    return { rep: { ...x }, empresa: UIp.empMock || null, simulador: UIp.simMock || null }; }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  let r; try { r = await fetch(URL_PARC, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ acao, ...(extra || {}) }) }); }
  catch (e) { throw new Error('Sem conexão com o servidor. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.erro || 'Não deu certo agora. Tente de novo.'), { status: r.status });
  return j; }
async function carregarParceiro(silencioso) { const ck = 'pelota.parc.' + ((EU && EU.uid) || ''); try { UIp.parc = await parceiroServidor('meu'); UIp.parcOk = true; ls.set(ck, '1'); } catch (e) { if (e.status === 404) { UIp.parcOk = false; UIp.parc = null; ls.set(ck, null); } else { UIp.parcOk = UIp.parcOk || null; if (!silencioso) aviso(e.message); } }
  if (TELA === 'perfil' || TELA === 'parceiro') render(); }
function telaParceiro() { const P = UIp.parc; if (!P || !P.rep) return '<h2>Área do parceiro</h2><p class="lead">Carregando…</p>';
  const x = P.rep, S = simDe(P.simulador), L = x.gruposLista || [], St = L.map(situacaoGrupoRep), M = Number(x.meses) || 0, R0 = mesRef();
  const valor = L.reduce((t, g, i) => t + (St[i].conta ? Number(g.valorMes || 0) : 0), 0);
  const termo = x.aceiteOk ? `<div class="panel" style="padding:14px;display:grid;gap:8px;border-color:#9fd3a8"><b style="font-size:18px">✅ Termo de parceria aceito</b><span class="sub">Você aceitou em ${dataHora(x.aceite.em)}. Registro ${escH(x.aceite.id || '')}.</span>
      <div class="row" style="gap:8px"><button class="btn sm" data-sh="parc-ler">${UIp.parcLer ? 'Fechar termo' : 'Ler o termo'}</button><button class="btn sm" data-sh="parc-termo-pdf">📄 Baixar PDF</button></div>${UIp.parcLer ? `<div style="display:grid;gap:10px;margin-top:6px">${blocosHTML(termoBlocos(x, P.empresa, S))}</div>` : ''}</div>`
    : `<div class="panel" style="padding:14px;display:grid;gap:10px;border-color:#F2C12E"><b style="font-size:18px">📝 Termo de parceria${x.aceite ? ' (atualizado)' : ''}</b>
      <p class="sub" style="margin:0">${x.aceite ? 'As condições mudaram. Leia a versão nova e aceite de novo.' : 'Leia com calma. Ao aceitar aqui, vale como sua assinatura: o app registra a sua conta, a data e a hora.'}</p>
      <div style="display:grid;gap:10px">${blocosHTML(termoBlocos(x, P.empresa, S))}</div>
      <label class="row" style="gap:10px;align-items:flex-start"><input type="checkbox" id="parc-li" style="margin-top:4px"> <span>Li e aceito o termo de parceria do Pelota FC, código <b>${escH(x.codigo)}</b>.</span></label>
      <button class="btn primary block" data-sh="parc-aceitar">Aceitar termo</button></div>`;
  return `<h2>Área do parceiro</h2><p class="lead">Olá, ${escH(String(x.nome).split(' ')[0])}! Aqui ficam o seu código, os grupos que você trouxe e o seu termo.</p>
  <div class="panel" style="padding:14px;display:grid;gap:6px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><b style="font-size:18px">Seu código</b><span class="num" style="font-size:16px;font-weight:800;letter-spacing:.06em;padding:4px 10px;border-radius:6px;background:var(--surface2,#e3e9df)">${escH(x.codigo)}</span></div>
    <span class="small"><b>${rsBR(valorDe(x, S))} por grupo assinante, por mês</b>, ${M ? `por até ${M} ${M === 1 ? 'mês' : 'meses'} de cada grupo` : 'enquanto o grupo for assinante'}</span>
    <span class="sub">Conta a partir do primeiro pagamento da assinatura do grupo, depois do período grátis.</span>
    <span class="sub">Pagamento todo dia ${x.dia || 10}, por Pix.</span>
    <button class="btn primary" style="margin-top:6px" data-sh="parc-qr">QR Code e pôster para divulgar</button></div>
  ${termo}
  <div class="panel" style="padding:14px;display:grid;gap:8px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><b style="font-size:18px">Seus grupos</b><span class="sub">${R0.nome}</span></div>
    ${L.length ? L.map((g, i) => `<div style="display:grid;gap:2px;padding:8px 0;border-top:1px solid var(--line)"><b>${escH(g.nome)}</b><span class="sub">${escH([g.cidade, g.uf].filter(Boolean).join('/') || 'Sem cidade')}</span><span class="small">${escH(St[i].txt)}</span><span class="sub">Condição deste grupo: ${escH(condTxt(g.cond, x))}</span></div>`).join('') : '<p class="sub" style="margin:0">Nenhum grupo ainda. Quem ler o seu QR Code e criar uma pelada aparece aqui.</p>'}
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px;border-top:1px solid var(--line);padding-top:8px"><b>Valor do mês</b><b class="num">${rsBR(valor)}</b></div>
    <span class="sub">Regra: a comissão vale enquanto o grupo mantém a assinatura Pro paga, sem interromper. Se o grupo cancelar ou deixar de pagar, a comissão daquele grupo se encerra.</span>
    <button class="btn sm" style="justify-self:start" data-sh="parc-rel-pdf">📄 Relatório do mês (PDF)</button></div>
  <form id="f-parc" class="panel stack" style="padding:14px"><b style="font-size:18px">Onde você recebe</b>
    <label class="field" style="margin:0"><span>Chave Pix</span><input type="text" id="pc-pix" value="${escH(x.pix || '')}" autocomplete="off" placeholder="CPF, e-mail, telefone ou chave aleatória"></label>
    <label class="field" style="margin:0"><span>WhatsApp com DDD</span><input type="tel" id="pc-whats" inputmode="tel" value="${escH(foneBR(x.whats || ''))}" placeholder="(81) 9 9999-9999"></label>
    <button class="btn" type="submit">Salvar</button></form>`; }
async function carregarErros() { const E = UIp.erros = UIp.erros || {}; E.carregando = true; E.erro = null; if (TELA === 'donoerros') render();
  try { E.lista = await B.ultimos('erros', 'em', 500); } catch (e) { E.erro = e.code === 'permission-denied' ? 'Sem permissão para ler os erros. Rode o Cloud Shell para atualizar as regras.' : 'Não consegui carregar os erros. Tente de novo.'; }
  E.carregando = false; if (TELA === 'donoerros') render(); }
function gruposErros() { const G = {}; for (const { id, data: d } of (UIp.erros || {}).lista || []) { const k = d.chave || d.msg; const g = G[k] = G[k] || { chave: k, msg: d.msg, ids: [], uids: new Set(), versoes: new Set(), telas: {}, acoes: {}, primeiro: d.em, ultimo: d.em, ult: d };
    g.ids.push(id); if (d.uid) g.uids.add(d.uid); if (d.versao) g.versoes.add(d.versao); if (d.tela) g.telas[d.tela] = (g.telas[d.tela] || 0) + 1; if (d.acao) g.acoes[d.acao] = (g.acoes[d.acao] || 0) + 1;
    if (d.em < g.primeiro) g.primeiro = d.em; if (d.em > g.ultimo) { g.ultimo = d.em; g.ult = d; } }
  return Object.values(G).sort((a, b) => b.ids.length - a.ids.length || b.ultimo - a.ultimo); }
const topN = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} (${v})`).join(', ') || '—';
function textoErro(g) { const d = g.ult; return ['Pelota FC · erro registrado', `Mensagem: ${g.msg}`, d.cod ? `Código: ${d.cod}` : '', `Vezes: ${g.ids.length} · pessoas: ${g.uids.size}`, `Primeira: ${dataHora(g.primeiro)} · última: ${dataHora(g.ultimo)}`,
  `Versões: ${[...g.versoes].join(', ') || '—'}`, `Telas: ${topN(g.telas, 5)}`, `Ações: ${topN(g.acoes, 5)}`, `Origem: ${d.origem || '—'}`, `Aparelho (último): ${d.aparelho || '—'} · ${d.telaPx || ''}${d.pwa ? ' · app instalado' : ''}`, '', 'Stack (último):', d.stack || '—'].filter(x => x !== '').join('\n'); }
function telaErrosDono() { const E = UIp.erros || {}, G = gruposErros(), total = (E.lista || []).length;
  return `<h2>Erros do app</h2><p class="lead">Registro automático dos erros que acontecem no celular das pessoas. Só você vê esta tela. Não guarda nome, e-mail, CPF nem telefone.</p>
  <div class="row" style="gap:8px"><button class="btn sm" data-sh="erros-atualizar">Atualizar</button><button class="btn sm" data-sh="erros-teste">Gerar erro de teste</button></div>
  ${E.erro ? `<div class="banner">${escH(E.erro)}</div>` : ''}
  ${E.carregando && !E.lista ? '<p class="lead">Carregando…</p>' : `<p class="sub" style="margin:0">${total} registro${total === 1 ? '' : 's'} (os 500 mais recentes) em ${G.length} tipo${G.length === 1 ? '' : 's'} de erro. Cada registro some sozinho depois de 90 dias.</p>`}
  <div class="stack" style="gap:10px">${G.length ? G.map((g, i) => `<div class="panel" style="padding:12px 14px;display:grid;gap:6px">
    <div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:10px;align-items:flex-start"><b style="min-width:0;word-break:break-word">${escH(g.msg)}</b><span class="num" style="flex:none;font-weight:800;padding:2px 10px;border-radius:999px;background:#fbebeb;color:#9b1c1c">${g.ids.length}×</span></div>
    <span class="sub">${g.uids.size} pessoa${g.uids.size === 1 ? '' : 's'} · última vez ${dataHora(g.ultimo)} · versão ${escH([...g.versoes].slice(0, 3).join(', ') || '—')}</span>
    <span class="sub">Tela: ${escH(topN(g.telas, 2))} · Ação: ${escH(topN(g.acoes, 2))}</span>
    ${UIp.errAberto === i ? `<pre style="margin:0;white-space:pre-wrap;word-break:break-word;font-size:12px;background:var(--surface2,#eef2eb);padding:10px;border-radius:8px;max-height:260px;overflow:auto">${escH(textoErro(g))}</pre>` : ''}
    <div class="row" style="gap:8px"><button class="btn sm" data-sh="erros-ver" data-v="${i}">${UIp.errAberto === i ? 'Fechar' : 'Ver detalhe'}</button><button class="btn sm" data-sh="erros-copiar" data-v="${i}">Copiar detalhe</button><button class="btn sm" data-sh="erros-apagar" data-v="${i}">Apagar</button></div></div>`).join('') : (E.lista ? '<p class="sub">Nenhum erro registrado. 🎉</p>' : '')}</div>`; }
async function carregarReps() { const R = UIp.reps = UIp.reps || {}; R.carregando = true; R.erro = null; if (TELA === 'donoreps') render();
  try { const j = MOCK ? { reps: (UIp.repsMock = UIp.repsMock || [{ id: 'r1', nome: 'João Representante', codigo: 'JOAO10', pct: 10, valor: 1.69, meses: 12, pix: 'joao@exemplo.com', whats: '81999990000', obs: 'Zona Norte do Recife', ativo: true, grupos: 2, gruposLista: [{ nome: 'Pelada do Sábado', cidade: 'Recife', uf: 'PE', criadoEm: Date.now() - 80 * 864e5, assina: true, valorMes: 1.69, cond: { valor: 1.69, meses: 3 } }, { nome: 'Racha da Quinta', cidade: 'Olinda', uf: 'PE', criadoEm: Date.now() - 70 * 864e5, assina: true, repEncerradoEm: Date.now() - 12 * 864e5 }, { nome: 'Fut da Firma', cidade: 'Recife', uf: 'PE', criadoEm: Date.now() - 5 * 864e5, assina: null }] }]).slice(), simulador: UIp.simMock || null, empresa: UIp.empMock || null } : await notasServidor('reps');
    if (MOCK) j.reps.forEach(r => { r.aceiteOk = !!(r.aceite && JSON.stringify(r.aceite.cond) === JSON.stringify(condRep(r))); });
    R.lista = j.reps; R.simSalvo = j.simulador || null; R.empresa = j.empresa || null;
    if (R.simSalvo && !UIp.simMexido) { const f = v => String(v).replace('.', ','); UIp.sim = { ...(UIp.sim || SIM0), preco: f(R.simSalvo.preco.toFixed(2)), loja: f(R.simSalvo.loja), imp: f(R.simSalvo.imp), regime: R.simSalvo.regime }; } } catch (e) { R.erro = e.message; }
  R.carregando = false; if (TELA === 'donoreps') render(); }
const REG_ORDEM = ['Nordeste', 'Sudeste', 'Sul', 'Centro-Oeste', 'Norte', 'Sem cidade informada'];
/* ================= Assinatura do grupo (R$ 19,90/mês por grupo, cobrada pela loja) =================
   Regra e textos combinados com o dono em 02/12/2026; o servidor está em functions/assinatura.js.
   - appConfig/cobranca { ligada, inicio }: só o dono do app liga (Painel do dono). Desligada = tudo grátis.
   - Grupos formados antes de ligar: 3 meses grátis contados do dia de ligar (decisão de 06/12/2026), depois assinam sem os 30 dias grátis. Grupos novos: assinatura com 30 dias grátis da loja
     (a loja não repete o grátis para a mesma conta Google/Apple). Sem assinatura: modo limitado (core.js: tarjaPlano).
   - Pela loja: produto "grupo_mensal", plano base "mensal", oferta "gratis-30". No site não há compra. */
const URL_ASSIN = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/assinatura';
window.COBRANCA = { ligada: false };
let COB_EM = 0, COB_RAW = { ligada: false };
// Contas de teste (21/12/2026): com a cobrança desligada para todos, só as contas em appConfig/cobranca.testes { uid: desde }
// (o dono do app e a conta de revisão das lojas) já veem a assinatura, como se ela tivesse sido ligada naquele dia.
// Mesma regra no servidor (functions/assinatura.js: cobDe).
// App 1.1 das lojas (decisão do Felipe, 21/12/2026): quem usa o app 1.1 ou mais novo já vê a cobrança, como se ela
// tivesse sido ligada em 21/12/2026 (COB_V11); quem usa o 1.0 ou o site continua grátis até ligar para todos.
// Assim os avaliadores das lojas veem a tela de assinar com qualquer conta. Mesma regra no servidor (cobDe).
const COB_V11 = Date.UTC(2026, 11, 21, 21); // 21/12/2026, 18h (Recife)
const verMin = (v, m) => { const a = String(v || '').split('.').map(Number), b = String(m).split('.').map(Number); if (!a[0] && a[0] !== 0 || isNaN(a[0])) return false;
  for (let i = 0; i < b.length; i++) { const x = a[i] || 0; if (x !== b[i]) return x > b[i]; } return true; };
const cobDe = (c, uid, ver) => { c = c || {}; if (c.ligada) return c; const d = c.testes && uid && c.testes[uid]; if (d) return { ligada: true, inicio: Number(d) || Date.now(), teste: true };
  return verMin(ver, '1.1') ? { ligada: true, inicio: COB_V11, v11: true } : c; };
let APP_VER = ''; // versão do app da loja (Capacitor App.getInfo); vazio no site
async function carregarCobranca(forcar) {
  if (MOCK) { const q = new URLSearchParams(location.search);
    if (q.get('cobteste') && !(COB_RAW.testes && EU && COB_RAW.testes[EU.uid])) COB_RAW = { ligada: false, testes: EU ? { [EU.uid]: Date.now() - 6e4 } : {} };
    window.COBRANCA = q.get('cobranca') ? { ligada: true, inicio: Date.now() - 6e4 } : cobDe(COB_RAW, EU && EU.uid, APP_VER); return window.COBRANCA; }
  if (!forcar && Date.now() - COB_EM < 10 * 6e4) return (window.COBRANCA = cobDe(COB_RAW, EU && EU.uid, APP_VER));
  try { COB_RAW = (await B.get('appConfig/cobranca')) || { ligada: false }; window.COBRANCA = cobDe(COB_RAW, EU && EU.uid, APP_VER); COB_EM = Date.now(); } catch (e) { console.warn(e); }
  return window.COBRANCA;
}
const lojaCompra = () => NATIVO() && window.Capacitor.Plugins && window.Capacitor.Plugins.NativePurchases;
const naApple = () => NATIVO() && window.Capacitor.getPlatform && window.Capacitor.getPlatform() === 'ios';
const NOME_LOJA = () => (naApple() || (!NATIVO() && ehIOS)) ? 'App Store' : 'Google Play';
const podeAssinar = () => MOCK || !!lojaCompra();
// preço em cada loja (21/12/2026): a Google não aceitou 19,90 e ficou 19,99; a Apple ficou 19,90
const PRECO_LOJA = () => NOME_LOJA() === 'App Store' ? '19,90' : '19,99';
// Dono com vários grupos (decisão do Felipe, 21/12/2026): a mesma conta da loja só tem UMA assinatura de cada produto,
// então há produtos iguais em série (grupo_mensal, grupo_mensal_2, …). O app compra o 1º que esta conta ainda não tem ativo.
const PRODUTOS_GRUPO = ['grupo_mensal', 'grupo_mensal_2', 'grupo_mensal_3', 'grupo_mensal_4', 'grupo_mensal_5'];
async function produtoLivre(P) {
  const ocup = new Set();
  try { const { purchases } = await P.getPurchases({ productType: 'subs' });
    (purchases || []).forEach(x => { const vencida = (x.expirationDate && Date.parse(x.expirationDate) < Date.now()) || ['expired', 'revoked'].includes(x.subscriptionState) || x.isActive === false;
      if (!vencida) ocup.add(x.productIdentifier); }); } catch (e) { console.warn(e); }
  const id = PRODUTOS_GRUPO.find(x => !ocup.has(x));
  if (!id) throw new Error('Esta conta da loja já assina ' + PRODUTOS_GRUPO.length + ' grupos, o máximo por conta. Fale com o suporte do Pelota FC.');
  return id;
}
// abre a assinatura da loja; devolve a compra: { loja: 'google', token } ou { loja: 'apple', jws }
async function comprarAssinatura(semGratis) {
  if (MOCK) return { loja: 'google', token: 'mock-' + Date.now() };
  const P = lojaCompra(); if (!P) throw new Error('A assinatura é feita no app Pelota FC, baixado na Google Play ou na App Store.');
  const id = await produtoLivre(P);
  const naoTem = () => new Error('A loja ainda não liberou a assinatura para mais um grupo nesta conta. Fale com o suporte do Pelota FC.');
  if (naApple()) { // iPhone (StoreKit 2): a Apple decide sozinha se a pessoa tem o 1º mês grátis (aceito pelo Felipe, 21/12/2026)
    let t;
    try { t = await P.purchaseProduct({ productIdentifier: id, productType: 'subs', quantity: 1 }); }
    catch (e) { if (id !== 'grupo_mensal' && /not found|invalid|unavailable|n[ãa]o encontrad/i.test(String(e && e.message))) throw naoTem(); throw e; }
    if (!t || !t.jwsRepresentation) throw new Error('A assinatura não foi concluída.');
    return { loja: 'apple', jws: t.jwsRepresentation };
  }
  let oferta = null, l = [];
  try { const { products } = await P.getProducts({ productIdentifiers: [id], productType: 'subs' });
    l = (products || []).filter(x => x.offerToken);
    // a oferta grátis só aparece para quem ainda não usou (a loja decide)
    const gratis = x => /gratis/i.test(String(x.offerId || '')) || Number(x.price) === 0;
    // grupo que já usou os 30 dias (ex.: passou para outro dono) ou grupo antigo: só o plano pago, nunca a oferta grátis
    oferta = semGratis ? (l.find(x => !gratis(x)) || null) : (l.find(gratis) || l.find(x => !gratis(x)) || null);
    if (semGratis && !oferta) throw new Error('A loja não mostrou o plano sem período grátis. Tente de novo mais tarde.'); } catch (e) { if (semGratis) throw e; console.warn(e); }
  if (!l.length && id !== 'grupo_mensal') throw naoTem();
  const t = await P.purchaseProduct({ productIdentifier: id, planIdentifier: (oferta && oferta.identifier) || 'mensal', ...(oferta ? { offerToken: oferta.offerToken } : {}), productType: 'subs' });
  if (!t || !t.purchaseToken) throw new Error('A assinatura não foi concluída.');
  return { loja: 'google', token: t.purchaseToken };
}
// 30 dias grátis só no 1º grupo de cada pessoa (decisão do Felipe, 21/12/2026); o servidor guarda quem já usou
async function gratisJaUsado() {
  if (MOCK) return new URLSearchParams(location.search).has('gratisusado') || Object.values(GRUPOS || {}).some(g => g && g.gratisUsado && g.gratisUsado.por === (EU || {}).uid);
  try { return !!(await chamarAssin({ acao: 'situacao' })).gratisUsado; } catch (e) { console.warn(e); return false; }
}
async function chamarAssin(corpo) {
  const t = await B.token();
  const r = await fetch(URL_ASSIN, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ ...corpo, ver: APP_VER || undefined }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.');
  return j;
}
// liga a compra ao grupo no servidor; se falhar, guarda no celular e tenta de novo depois
async function registrarAssinatura(gid, compra) {
  if (typeof compra === 'string') compra = { loja: 'google', token: compra }; // guardado por versão antiga
  if (MOCK) { const G0 = GRUPOS[gid] || {}, teste = !G0.gratisUsado, plano = { loja: compra.loja, st: 'ok', ate: Date.now() + 30 * 864e5, teste, renova: true, por: EU.uid };
    const extra = teste ? { gratisUsado: { h: 'mock', por: EU.uid, em: Date.now() } } : {};
    await B.batch([{ op: 'merge', path: 'grupos/' + gid, data: { plano, ...extra } }]); if (GRUPOS[gid]) Object.assign(GRUPOS[gid], { plano }, extra); return plano; }
  ls.set('pelota.assinPend', JSON.stringify({ gid, compra }));
  const j = await chamarAssin({ acao: 'registrar', gid, loja: compra.loja, token: compra.token, jws: compra.jws });
  ls.set('pelota.assinPend', null);
  if (GRUPOS[gid]) GRUPOS[gid].plano = j.plano;
  return j.plano;
}
// iPhone: manda ao servidor as compras da Conta Apple (renovação que o aviso da Apple ainda não trouxe, ou "Restaurar")
async function sincApple(gid) {
  const P = lojaCompra(); if (!P || !naApple()) return null;
  const { purchases } = await P.getPurchases({ productType: 'subs' });
  const lista = (purchases || []).filter(x => /^grupo_mensal/.test(x.productIdentifier || '') && x.jwsRepresentation).map(x => x.jwsRepresentation);
  if (!lista.length) return null;
  const j = await chamarAssin({ acao: 'sincronizar', gid, lista });
  if (j.plano && GRUPOS[gid]) GRUPOS[gid].plano = j.plano;
  return j.plano;
}
async function assinPendente() { let p = null; try { p = JSON.parse(ls.get('pelota.assinPend') || 'null'); } catch (e) { }
  if (p && p.gid && (p.compra || p.token) && EU) try { await registrarAssinatura(p.gid, p.compra || p.token); } catch (e) { console.warn(e); }
  // iPhone: grupos meus com a assinatura da Apple vencendo em até 2 dias → confere de novo (no máximo 1 vez a cada 6 h)
  if (!naApple() || !EU || Date.now() - (Number(ls.get('pelota.sincApple')) || 0) < 6 * 36e5) return;
  ls.set('pelota.sincApple', String(Date.now()));
  for (const [gid, g] of Object.entries(GRUPOS || {})) { const pl = (g || {}).plano || {};
    if (g.dono === EU.uid && pl.loja === 'apple' && (pl.ate || 0) < Date.now() + 2 * 864e5) try { await sincApple(gid); } catch (e) { console.warn(e); } }
}
window.assinarGrupo = async (gid, bt) => {
  if (!podeAssinar()) { aviso('A assinatura do grupo é feita no app Pelota FC, baixado na Google Play ou na App Store: ' + LINK_BAIXAR); return; }
  if (bt) bt.disabled = true;
  try { const semG = !!(GRUPOS[gid] || {}).gratisUsado || grupoAntigo(GRUPOS[gid], window.COBRANCA) || await gratisJaUsado();
    const plano = await registrarAssinatura(gid, await comprarAssinatura(semG));
    if (ABERTO === gid && GRUPOS[gid]) window.atualizarGrupo({ ...GRUPOS[gid], plano }); aviso('Assinatura feita. Bom jogo!'); }
  catch (e) { if (!/cancel/i.test(String(e && e.message))) aviso(e.message || 'A assinatura não foi concluída.'); }
  if (bt) bt.disabled = false;
};
// "Restaurar assinatura" (a Apple exige): traz de volta a assinatura já paga nesta Conta Apple
window.restaurarAssinatura = async (gid, bt) => {
  if (MOCK) { aviso('Nenhuma assinatura encontrada nesta Conta Apple.'); return; }
  if (bt) bt.disabled = true;
  try { const plano = await sincApple(gid);
    if (plano && (plano.ate || 0) > Date.now()) { if (ABERTO === gid && GRUPOS[gid]) window.atualizarGrupo({ ...GRUPOS[gid], plano }); aviso('Assinatura restaurada.'); }
    else aviso('Nenhuma assinatura do grupo em dia nesta Conta Apple.'); }
  catch (e) { aviso(e.message || 'Não deu certo agora. Tente de novo.'); }
  if (bt) bt.disabled = false;
};
window.lojaDaAssinatura = NOME_LOJA;
window.PRECO_LOJA = PRECO_LOJA;
window.naApple = () => naApple() || (MOCK && /iPhone|iPad/.test(navigator.userAgent));

function cobrancaDonoHTML() { const c = COB_RAW || {}, T = UIp.cobTestes;
  if (!c.ligada && !T && !UIp.cobTestesPedido) { UIp.cobTestesPedido = 1; setTimeout(() => carregarCobTestes(), 0); }
  return `<div class="panel" style="padding:14px;display:grid;gap:8px"><div class="row between"><b style="font-size:18px">Cobrança dos grupos</b><b class="${c.ligada ? '' : 'sub'}">${c.ligada ? 'Ligada' : 'Desligada'}</b></div>
    <span class="sub">${c.ligada ? `Ligada em ${new Date(c.inicio).toLocaleDateString('pt-BR')}. Grupos formados antes disso têm 3 meses grátis (até ${new Date(c.inicio + 90 * 864e5).toLocaleDateString('pt-BR')}) e depois assinam sem os 30 dias grátis; os novos assinam por R$ 19,90/mês, com 30 dias grátis da loja.` : 'Hoje tudo é grátis. Ao ligar, os grupos que já existem ganham 3 meses grátis contados desse dia (o dono vê o aviso no último mês) e os novos passam a assinar por R$ 19,90/mês, com 30 dias grátis da loja. Ligue só depois de criar a assinatura no Play Console e de o app do iPhone estar na loja.'}</span>
    <button class="btn${c.ligada ? '' : ' primary'}" data-sh="dono-cobranca">${c.ligada ? 'Desligar a cobrança' : 'Ligar a cobrança'}</button>
    ${c.ligada ? '' : `<div style="border-top:1px solid var(--line);padding-top:10px;display:grid;gap:8px"><b>Contas de teste</b>
      <span class="sub">Só estas contas já veem a assinatura (para testar a compra). Quem usa o app 1.1 também já vê, com qualquer conta (inclusive os avaliadores das lojas). No app 1.0 e no site, continua tudo grátis.</span>
      ${!T ? '<span class="sub">Carregando…</span>' : T.length ? T.map(t => `<div class="row between" style="gap:8px"><span style="overflow-wrap:anywhere">${escH(t.email)}</span><button class="btn sm" data-sh="dono-cobteste-tirar" data-uid="${escH(t.uid)}">Tirar</button></div>`).join('') : '<span class="sub">Nenhuma conta de teste.</span>'}
      <div class="row" style="gap:8px"><input id="cobteste-email" type="email" inputmode="email" autocomplete="off" placeholder="E-mail da conta no Pelota" style="flex:1;min-width:0"><button class="btn" data-sh="dono-cobteste-por">Adicionar</button></div></div>`}</div>`; }
async function carregarCobTestes(r) { try { UIp.cobTestes = (r || await notasServidor('cob-testes')).testes || []; } catch (e) { UIp.cobTestes = []; aviso(e.message || 'Não deu para ver as contas de teste.'); } if (TELA === 'dono') render(); }

function lojaDonoHTML() { const L = window.LOJA_CFG || {};
  return `<div class="panel" style="padding:14px;display:grid;gap:8px"><div class="row between"><b style="font-size:18px">App só pelas lojas</b><b class="${L.soApp ? '' : 'sub'}">${L.soApp ? 'Ligado' : 'Desligado'}</b></div>
    <span class="sub">${L.soApp ? 'O app não abre no navegador (celular ou computador): aparece só o botão para abrir ou baixar na loja. O app das lojas funciona normal.' : 'Hoje o app também abre pelo navegador. Ao ligar, quem abrir pelo navegador (celular ou computador) vê só o botão para abrir ou baixar o app na loja. Ligue quando o Pelota estiver na Google Play e na App Store.'}</span>
    <label class="field" style="margin:0"><span>Link do Pelota FC na App Store</span><input id="loja-apple" type="url" inputmode="url" placeholder="https://apps.apple.com/br/app/..." value="${escH(L.apple || '')}"></label>
    ${L.apple ? '' : '<span class="sub">Vazio = usa o link oficial do Pelota FC na App Store.</span>'}
    <div class="row" style="gap:8px;flex-wrap:nowrap"><button class="btn" style="flex:1" data-sh="dono-loja-link">Salvar o link</button>
    <button class="btn${L.soApp ? '' : ' primary'}" style="flex:1" data-sh="dono-loja">${L.soApp ? 'Desligar' : 'Ligar'}</button></div></div>
  <div class="panel" style="padding:14px;display:grid;gap:8px"><div class="row between"><b style="font-size:18px">Obrigar a atualizar</b><b class="${L.minVer ? '' : 'sub'}">${L.minVer ? 'Ligado' : 'Desligado'}</b></div>
    <span class="sub">${L.minVer ? `Quem está no app mais velho que a versão ${escH(L.minVer)} vê só a tela "Atualize o Pelota FC", com o botão da loja.` : 'Ao ligar, quem estiver no app 1.0 vê só a tela "Atualize o Pelota FC", com o botão da loja. Ligue só depois de a versão 1.1 estar no ar na Google Play e na App Store.'}</span>
    <button class="btn${L.minVer ? '' : ' primary'}" data-sh="dono-minver">${L.minVer ? 'Desligar' : 'Ligar'}</button></div>`; }

function telaDono() { const P = UIp.painel || {}, D = P.dados;
  if (P.carregando && !D) return '<h2>Painel do dono</h2><p class="lead">Contando usuários, grupos e jogadores…</p>';
  if (P.erro && !D) return `<h2>Painel do dono</h2><div class="banner">${escH(P.erro)}</div><button class="btn block" data-sh="dono-atualizar">Tentar de novo</button>`;
  if (!D) return '<h2>Painel do dono</h2>';
  const n = v => Number(v || 0).toLocaleString('pt-BR'), pl = (v, um, varios) => n(v) + ' ' + (Number(v) === 1 ? um : (varios || um + 's')), rs = v => 'R$ ' + Number(v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const T = D.totais, C = D.contas, [a, m] = D.mes.split('-');
  const tile = (rot, val, sub, ver) => `<${ver ? `button type="button" data-sh="dono-ver" data-v="${ver}"` : 'div'} class="panel${ver ? ' dono-tile' : ''}" style="padding:12px ${ver ? 26 : 14}px 12px 14px;display:grid;gap:2px;text-align:left;width:100%;font:inherit;color:inherit"><span class="sub">${rot}</span><b class="num" style="font-size:26px;line-height:1.1">${val}</b>${sub ? `<span class="sub">${sub}</span>` : ''}${ver ? '<i class="dono-seta">›</i>' : ''}</${ver ? 'button' : 'div'}>`;
  const MET = { grupos: 'Grupos', jogadores: 'Jogadores', contas: 'Contas', pagantes: 'Pagantes' }, met = P.met || 'grupos';
  const barras = (lista, ord) => { const L = ord ? lista.slice().sort((x, y) => ord.indexOf(x.nome) - ord.indexOf(y.nome)) : lista; const max = Math.max(1, ...L.map(r => r[met] || 0));
    return L.length ? `<div style="display:grid;gap:10px">${L.map(r => `<div><div class="row" style="justify-content:space-between;flex-wrap:nowrap;gap:8px"><span class="small"><b>${escH(r.nome)}</b></span><b class="num">${n(r[met])}</b></div>
      <div style="height:12px;border-radius:6px;background:var(--surface2,#e3e9df);overflow:hidden;margin-top:4px"><div style="height:100%;width:${Math.round((r[met] || 0) / max * 100)}%;background:${r.nome === 'Sem cidade informada' ? '#9AA79E' : 'var(--pitch,#1B6A36)'};border-radius:6px"></div></div>
      <div class="sub" style="margin-top:3px">${pl(r.grupos, 'grupo')} · ${pl(r.ativos, 'ativo')} · ${pl(r.jogadores, 'jogador', 'jogadores')} · ${pl(r.contas, 'conta')} · ${pl(r.pagantes, 'pagante')}</div></div>`).join('')}</div>` : '<p class="sub" style="margin:0">Nada ainda.</p>'; };
  return `<h2>Painel do dono</h2><p class="lead">Como o app está sendo usado. Só você e a empresa veem esta tela.</p>
  <div class="panel" style="padding:10px 12px;margin-bottom:10px"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:nowrap"><span class="small">🌐 <b>Nota geral do app</b>: recalculada todo dia às 4h30, cruzando os grupos.</span><button class="btn sm" data-sh="nota-geral-agora">Recalcular agora</button></div></div>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
    ${tile('Contas criadas', n(C.total), `+${n(C.novas30)} nos últimos 30 dias`, 'contas')}
    ${tile('Contas ativas', n(C.ativas30), 'usaram nos últimos 30 dias', 'ativas')}
    ${tile('Grupos', n(T.grupos), `${n(T.ativos)} com pelada nos últimos 30 dias`, 'grupos')}
    ${tile('Jogadores no elenco', n(T.jogadores), `${n(T.membros)} entraram com conta`, 'elenco')}
    ${tile('Grupos com Pix', n(T.comPix), 'Mercado Pago conectado', 'pix')}
    ${tile('Grupos pagantes', n(T.pagantes), `geraram comissão em ${MESES[Number(m) - 1].toLowerCase()}`, 'pag')}
    ${tile('Pix no mês', n(T.pixMes), rs(T.volumeMes) + ' movimentados', 'pag')}
    ${tile('Comissão no mês', rs(T.comissaoMes), '1% dos Pix aprovados', 'pag')}
  </div>
  <p class="sub" style="margin:2px 0 0">${n(C.comCidade)} de ${n(C.total)} contas já têm cidade no cadastro. As outras entram pela cidade da pelada.</p>
  <p class="sub" style="margin:2px 0 0">"Pagantes" conta quem gerou comissão no Pix. Quando a assinatura Pro existir, ela entra aqui também.</p>
  ${T.teste ? `<p class="sub" style="margin:2px 0 0">${T.teste === 1 ? '1 grupo de teste não entra' : n(T.teste) + ' grupos de teste não entram'} nestas contas de grupos e jogadores.</p>` : ''}
  ${cobrancaDonoHTML()}
  ${lojaDonoHTML()}
  <div class="panel" style="padding:14px;display:grid;gap:12px"><b style="font-size:18px">Uso por região</b>
    <div class="pick">${Object.entries(MET).map(([k, v]) => `<button type="button" data-sh="dono-met" data-v="${k}" aria-pressed="${met === k}">${v}</button>`).join('')}</div>
    ${barras(D.regioes, REG_ORDEM)}
    ${T.semCidade ? `<p class="sub" style="margin:0">${n(T.semCidade)} grupo${T.semCidade === 1 ? '' : 's'} sem cidade. O organizador preenche em Ajustes → Cidade e Estado.</p>` : ''}</div>
  <div class="panel" style="padding:14px;display:grid;gap:12px"><b style="font-size:18px">Por estado</b>${barras(D.estados)}</div>
  <div class="panel" style="padding:14px;display:grid;gap:8px"><b style="font-size:18px">Cidades</b>
    <div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:13px"><thead><tr style="text-align:left"><th style="padding:6px 4px">Cidade</th><th style="padding:6px 4px;text-align:right">Grupos</th><th style="padding:6px 4px;text-align:right">Jog.</th><th style="padding:6px 4px;text-align:right">Contas</th><th style="padding:6px 4px;text-align:right">Pag.</th></tr></thead>
    <tbody>${D.cidades.length ? D.cidades.map(c => `<tr style="border-top:1px solid var(--line,#d2dbce)"><td style="padding:6px 4px">${escH(c.nome)}</td><td class="num" style="padding:6px 4px;text-align:right">${n(c.grupos)}</td><td class="num" style="padding:6px 4px;text-align:right">${n(c.jogadores)}</td><td class="num" style="padding:6px 4px;text-align:right">${n(c.contas)}</td><td class="num" style="padding:6px 4px;text-align:right">${n(c.pagantes)}</td></tr>`).join('') : '<tr><td colspan="5" class="sub" style="padding:6px 4px">Nenhuma cidade informada ainda.</td></tr>'}</tbody></table></div></div>
  <p class="sub" style="text-align:center;margin:0">Atualizado às ${new Date(D.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}${P.carregando ? ' · atualizando…' : ''}</p>
  <button class="btn block" data-sh="dono-atualizar">Atualizar números</button>`; }
async function carregarPainel() { const P = UIp.painel = UIp.painel || {}; P.carregando = true; P.erro = null; if (TELA === 'dono' || TELA === 'donogrupos' || TELA === 'donolista') render(); if (TELA === 'donovitform') vtRedesenha();
  try { P.dados = MOCK ? painelMock() : await notasServidor('painel'); } catch (e) { P.erro = e.message; }
  P.carregando = false; if (TELA === 'dono' || TELA === 'donogrupos' || TELA === 'donolista') render(); if (TELA === 'donovitform') vtRedesenha(); }
function painelMock() { const r = (nome, grupos, ativos, jogadores, contas, pagantes) => ({ nome, grupos, ativos, jogadores, contas, pagantes, comissaoMes: pagantes * 9.4 });
  return { em: Date.now(), mes: new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 7), contas: { total: 412, novas30: 58, ativas30: 296, comCidade: 187 },
    totais: { grupos: 23, ativos: 19, jogadores: 486, membros: 351, comPix: 9, pagantes: 7, pixMes: 214, volumeMes: 5180.5, comissaoMes: 51.81, semCidade: 2, teste: 1 },
    regioes: [r('Nordeste', 17, 15, 372, 268, 6), r('Sudeste', 3, 2, 61, 44, 1), r('Sul', 1, 1, 18, 12, 0), r('Sem cidade informada', 2, 1, 35, 27, 0)],
    estados: [r('PE', 14, 12, 310, 221, 5), r('PB', 2, 2, 41, 30, 1), r('SP', 2, 1, 40, 29, 1), r('RN', 1, 1, 21, 17, 0), r('RJ', 1, 1, 21, 15, 0), r('RS', 1, 1, 18, 12, 0)],
    grupos: [['Pelada do Sábado', 'Recife', 'PE', 'SAB8H2', 6, 1, 22, 18, 1, 37.62], ['Fut do Pina', 'Recife', 'PE', 'PINA42', 3, 1, 16, 9, 1, 12.4], ['Racha da Quinta', 'Olinda', 'PE', 'QNT77A', 4, 1, 14, 11, 0, 0],
      ['Society dos Amigos', 'João Pessoa', 'PB', 'SOC9KP', 2, 1, 20, 15, 1, 8.1], ['Pelada da Firma', 'São Paulo', 'SP', 'FIRM3X', 5, 0, 12, 4, 0, 0], ['Baba de Domingo', 'Natal', 'RN', 'BABA21', 0, 1, 21, 17, 0, 0],
      ['Torneio de Natal', 'Recife', 'PE', 'NATAL1', null, 0, 30, 12, 1, 0], ['Pelada Teste', 'Recife', 'PE', 'TESTE1', 3, 1, 9, 2, 0, 0]].map(([nome, cidade, uf, codigo, dia, ativo, jogadores, contas, pix, comissaoMes], i) => ({ gid: 'g' + i, nome, cidade, uf, codigo, dia: dia == null ? null : dia, evento: dia == null,
      ativo: !!ativo, jogadores, contas, pix: !!pix, pixMes: comissaoMes ? Math.round(comissaoMes / .2) : 0, comissaoMes, ultima: ativo ? '2026-10-2' + (i % 7) : '2026-08-1' + i, teste: nome === 'Pelada Teste', criadoEm: Date.now() - i * 9 * 864e5, regiao: '' })),
    pessoas: [['Jânio Santos', 'Recife', 'PE', 2, 1, ['Pelada do Sábado']], ['Rafael Costa', 'Recife', 'PE', 40, 0, ['Pelada do Sábado', 'Torneio de Natal']], ['Marcos Lima', '', '', 12, 3, ['Fut do Pina']], ['', '', '', 5, 20, []], ['Ana Paula', 'Olinda', 'PE', 60, 45, ['Racha da Quinta']]]
      .map(([nome, cidade, uf, dc, du, grupos]) => ({ nome, email: nome ? '' : 'conta.sem.nome@exemplo.com', cidade, uf, incompleto: !nome, criado: Date.now() - dc * 864e5, uso: Date.now() - du * 864e5, grupos })),
    elenco: [['Bruno', 'Pelada do Sábado', 1, 1], ['Carlão', 'Pelada do Sábado', 0, 1], ['Jânio', 'Pelada do Sábado', 1, 1], ['Léo', 'Fut do Pina', 0, 0], ['Zé Galinha', 'Racha da Quinta', 1, 1]].map(([nome, grupo, conta, ativo]) => ({ nome, grupo, conta: !!conta, ativo: !!ativo })),
    cidades: [r('Recife · PE', 9, 8, 203, 146, 4), r('Olinda · PE', 3, 2, 62, 41, 1), r('Jaboatão dos Guararapes · PE', 2, 2, 45, 34, 0), r('João Pessoa · PB', 2, 2, 41, 30, 1), r('São Paulo · SP', 2, 1, 40, 29, 1), r('Natal · RN', 1, 1, 21, 17, 0), r('Rio de Janeiro · RJ', 1, 1, 21, 15, 0), r('Porto Alegre · RS', 1, 1, 18, 12, 0)] }; }
function baixarPdf(r) { const b = atob(r.pdf), u8 = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u8[i] = b.charCodeAt(i);
  const u = URL.createObjectURL(new Blob([u8], { type: 'application/pdf' })), el = document.createElement('a'); el.href = u; el.download = r.nome || 'nota.pdf'; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
// notas da comissão do organizador (administrador do grupo aberto): 'listar' ou 'pdf' {mes}
const URL_NOTA_ORG = 'https://southamerica-east1-pelada-fc-990d6.cloudfunctions.net/notaComissao';
window.notasComissao = async (acao, mes) => {
  if (MOCK) { if (acao === 'pdf') throw new Error('Na demonstração não há PDF.'); return { notas: [{ mes: '2026-09', valor: 37.62, chave: '26116062211222333000181000000000000126091234567890', teste: true }] }; }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  let r; try { r = await fetch(URL_NOTA_ORG, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ gid: ABERTO, acao, mes }) }); }
  catch (e) { throw new Error('Sem conexão com o servidor. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.');
  if (acao === 'pdf') baixarPdf(j);
  return j;
};
async function carregarConfigNf(forcar) { const C = UIp.nfc = UIp.nfc || {}; if (C.cfg && !forcar) return; C.carregando = true; C.erro = null; render();
  try { const d = await notasServidor('nf-config'); Object.assign(C, d, { r: { ...d.cfg }, aberto: C.aberto ?? !!(d.falta && d.falta.length) }); } catch (e) { C.erro = e.message; }
  C.carregando = false; if (TELA === 'notas') render(); }
function rascNf() { const C = UIp.nfc, r = C.r, v = id => ($(id) || {}).value; if (!$('nfc-cnpj')) return r;
  Object.assign(r, { cnpj: v('nfc-cnpj'), im: v('nfc-im'), cTribNac: v('nfc-ctrib'), cNBS: v('nfc-nbs'), pTotTribSN: v('nfc-ptrib'), serie: v('nfc-serie'), ligado: !!($('nfc-ligado') || {}).checked }); return r; }
async function carregarNotas() { const N = UIp.nf; N.carregando = true; N.erro = null; N.editar = null; carregarConfigNf(); render();
  try { N.dados = await notasServidor('relatorio', { mes: N.mes }); } catch (e) { N.erro = e.message; N.dados = null; }
  N.carregando = false; if (TELA === 'notas') render(); }
function textoNota(l, mes) { const [a, m] = mes.split('-');
  return `Tomador: ${l.nome}\n${l.tipoDoc || 'CPF'}: ${l.doc}\n${l.email ? 'E-mail: ' + l.email + '\n' : ''}Valor: ${Number(l.total).toFixed(2).replace('.', ',')}\nDescrição: Comissão de intermediação de pagamentos via aplicativo Pelota FC (grupo ${l.grupo}), competência ${m}/${a}. ${l.qtd} pagamentos por Pix.`; }
// conectar (vai para o Mercado Pago autorizar) ou desconectar a conta do grupo
window.mpConta = async acao => {
  if (!ABERTO) throw new Error('Abra a pelada de novo.');
  if (MOCK) {
    if (acao === 'desconectar') { await B.set(`grupos/${ABERTO}/config/geral`, { mpConectadoEm: null, pixAuto: false, mpDono: null, mpDonoJid: null, mpConta: null }, { merge: true }); return {}; }
    if (acao === 'info') { await B.set(`grupos/${ABERTO}/config/geral`, { mpConta: { nome: 'Maria Teste da Silva', doc: '***.456.789-**', tipoDoc: 'CPF' } }, { merge: true }); return {}; }
    await B.set(`grupos/${ABERTO}/config/geral`, { mpConectadoEm: Date.now(), mpTaxaApp: 0.01, mpTeste: false, mpDono: null, mpDonoJid: null, mpConta: { nome: 'Maria Teste da Silva', doc: '***.456.789-**', tipoDoc: 'CPF' } }, { merge: true }); aviso('Mercado Pago conectado!'); return {};
  }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  let r; try { r = await fetch(URL_MPCONTA, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ gid: ABERTO, acao }) }); }
  catch (e) { throw new Error('Sem conexão com o servidor. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não deu certo agora. Tente de novo.');
  if (j.url) { ls.set('pelada.mpVolta', ABERTO); location.assign(j.url); }
  return j;
};
{ const mpVolta = MP_VOLTA;
  if (mpVolta) { history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : ''));
    if (mpVolta === 'ok') window.__mpConfirmar = true;
    setTimeout(() => { aviso(mpVolta === 'ok' ? '✅ Mercado Pago conectado! Confira se é a conta certa.' : mpErroTxt(MP_MOTIVO));
      if (mpVolta !== 'ok' && !['negou', 'demorou', 'estado'].includes(MP_MOTIVO)) registrarErro({ message: 'Mercado Pago não conectou: ' + (MP_MOTIVO || 'sem motivo'), code: 'mp-' + (MP_MOTIVO || 'x') }, 'mercadopago'); }, 1800); } }
window.pixCriar = async ({ tipo, ref, jid }) => {
  if (!ABERTO) throw new Error('Abra a pelada de novo.');
  if (MOCK) {
    const d = { mpId: 'mock' + Date.now(), valor: 80, base: 80, status: 'pending', qr: '00020126580014br.gov.bcb.pix0136teste-mock5204000053039865802BR5925PELOTA FC TESTE6009RECIFE62070503***6304ABCD', qr64: '', link: '', criadoEm: Date.now(), tipo, ref, jid };
    await B.set(`grupos/${ABERTO}/cobrancas/${tipo}_${ref}_${jid}`, d); window.__ultimaCobranca = { gid: ABERTO, tipo, ref, jid }; return d;
  }
  let t = null; try { t = await B.token(); } catch (e) { }
  if (!t) throw new Error('Entre na sua conta de novo.');
  let r; try { r = await fetch(URL_PIX, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t }, body: JSON.stringify({ gid: ABERTO, tipo, ref, jid }) }); }
  catch (e) { throw new Error('Sem conexão com o servidor. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.erro || 'Não deu para gerar o Pix agora.');
  return j;
};
if (MOCK) window.__pixAprovar = async () => { const c = window.__ultimaCobranca; if (!c) return; const val = { s: 'pago', d: new Date().toISOString().slice(0, 10), v: 80, obs: 'Pix automático', via: 'pix', mp: 'mock' };
  if (c.tipo === 'x') { const [m, xid] = c.ref.split('~'); await B.set(`grupos/${c.gid}/caixa/${m}`, { extras: { [xid]: { pag: { [c.jid]: val } } } }, { merge: true }); return; }
  if (c.tipo === 'm') await B.set(`grupos/${c.gid}/caixa/${c.ref}`, { mens: { [c.jid]: val } }, { merge: true }); else await B.set(`grupos/${c.gid}/peladas/${c.ref}`, { diarias: { [c.jid]: val } }, { merge: true }); };
const PUSH = { pub: null, estado: 'carregando' }; if (MOCK) window.__PUSH = PUSH;
const ehIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const noIcone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const temPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
/* ---------- app das lojas (Google Play / App Store, montado com o Capacitor em loja/) ----------
   O app da loja abre este mesmo site. Lá dentro: avisos pelo próprio celular (Firebase Cloud Messaging, o aparelho fica em
   users/{uid}/push/{id} com o campo `fcm`) e arquivos (artes, PDFs, planilhas) gravados no celular e enviados pelo
   compartilhar do Android, porque o app não baixa arquivo nem tem o compartilhar do navegador. No site nada muda. */
const NATIVO = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const FMN = () => NATIVO() && window.Capacitor.Plugins && window.Capacitor.Plugins.FirebaseMessaging;
(function compartilharNoApp() {
  const P = NATIVO() && window.Capacitor.Plugins; if (!P || !P.Filesystem || !P.Share) return;
  const b64 = blob => new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => falha(r.error); r.readAsDataURL(blob); });
  const nomeOk = n => String(n || 'arquivo').replace(/[\\/:*?"<>|]+/g, '-');
  async function enviar(files, title, text, url) {
    const uris = [];
    for (const f of files || []) uris.push((await P.Filesystem.writeFile({ path: nomeOk(f.name), data: await b64(f), directory: 'CACHE' })).uri);
    try { await P.Share.share({ files: uris.length ? uris : undefined, title: title || undefined, text: text || undefined, url: url || undefined, dialogTitle: 'Enviar ou salvar' }); }
    catch (e) { if (/cancel/i.test(String((e && e.message) || e))) throw new DOMException('cancelado', 'AbortError'); throw e; }
  }
  try {
    Object.defineProperty(navigator, 'share', { configurable: true, value: d => enviar((d && d.files) || [], d && d.title, d && d.text, d && d.url) });
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
  } catch (e) { console.warn(e); }
  // "baixar" (link com download para um blob): vira gravar no celular + compartilhar
  const clicar = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && /^blob:/.test(this.href)) {
      const nome = this.download;
      fetch(this.href).then(r => r.blob()).then(b => enviar([new File([b], nome, { type: b.type })], nome))
        .catch(e => { if (!e || e.name !== 'AbortError') { console.warn(e); aviso('Não deu para salvar o arquivo.'); } });
      return;
    }
    return clicar.call(this);
  };
})();
// botão voltar do Android (app da loja): fecha a dica ou a janela; na pelada volta para a aba Jogo e depois para Minhas peladas;
// no passo a passo do "Formar grupo" volta um passo; nas outras telas volta para Minhas peladas; lá, manda o app para o segundo plano
(function voltarAndroid() {
  const A = NATIVO() && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (!A || !/android/i.test(navigator.userAgent)) return;
  A.addListener('backButton', () => {
    if (document.querySelector('.vt-bg')) return; // aviso da Vitrine: só fecha pelos botões dele
    if (window.__tourCancela) { window.__tourCancela(); return; }
    const app = $('app');
    if (app && !app.hidden && ABERTO) { if (window.voltarGrupo && window.voltarGrupo()) return; if (window.voltarGrupos) { window.voltarGrupos(); return; } }
    if (document.querySelector('#sheet .sheet')) { history.back(); return; }
    if (TELA === 'formar' && FG) { const b = document.querySelector('[data-sh="fg-voltar"]'); if (b) { b.click(); return; } }
    if (EU && TELA !== 'minhas' && TELA !== 'carregando' && !(TELA === 'perfil' && semPerfil())) { ir('minhas'); return; }
    A.minimizeApp();
  });
})();
// Versão 1.1: links do site abrem o app instalado (convite ?c=, Vou/Não vou ?p=, volta do Mercado Pago…).
// O celular entrega o link ao app (Android: App Links; iPhone: Universal Links) e o app abre o mesmo endereço dentro dele.
(function linksDoSite() {
  const A = NATIVO() && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (!A) return;
  const destino = url => { try { const u = new URL(url);
    if (u.hostname.replace(/^www\./, '') !== 'pelotafc.com.br' || !/^\/app(\/|$)/.test(u.pathname)) return null;
    return location.origin + '/app/' + u.search + u.hash; } catch (e) { return null; } };
  const abrir = d => { if (!d || d === location.href) return; location.replace(d); };
  A.addListener('appUrlOpen', e => abrir(destino(e && e.url)));
  // app fechado: o link chega como "link de abertura"; só usa uma vez (senão recarregaria em volta)
  if (A.getLaunchUrl) A.getLaunchUrl().then(r => { const d = destino(r && r.url); if (!d) return;
    let ja = ''; try { ja = sessionStorage.getItem('pelota.linkAbertura') || ''; } catch (e) { }
    if (ja === r.url) return; try { sessionStorage.setItem('pelota.linkAbertura', r.url); } catch (e) { }
    abrir(d); }).catch(() => { });
})();
let FMN_LIGADO = false;
function ligarAvisosNativos() {
  if (FMN_LIGADO || !FMN()) return; FMN_LIGADO = true;
  // tocar no aviso: abre o endereço que veio nele (pelada, presença, pagamento, dúvida…), como no site
  FMN().addListener('notificationActionPerformed', e => { const u = ((e.notification || {}).data || {}).url; if (u && u.startsWith(location.origin)) location.href = u; });
  if (/android/i.test(navigator.userAgent)) {
    // com o app aberto o Android não mostra o aviso na barra: aparece um aviso pequeno no próprio app
    FMN().addListener('notificationReceived', e => { const n = e.notification || {}, d = n.data || {}, t = n.title || d.titulo, c = n.body || d.texto; if (t || c) aviso([t, c].filter(Boolean).join(': ')); });
    // canal dos avisos (o servidor manda no canal "avisos"; loja/preparar.py diz que é o padrão)
    if (FMN().createChannel) FMN().createChannel({ id: 'avisos', name: 'Avisos da pelada', description: 'Presença, times, notas, cobranças e recados', importance: 4, visibility: 1, vibration: true }).catch(() => {});
  }
}
async function estadoNativo() {
  const p = await FMN().checkPermissions();
  if (p.receive === 'granted') return ls.get('pelota.fcm') ? 'ativo' : 'desligado';
  return p.receive === 'denied' ? 'bloqueado' : 'desligado';
}
/* iPhone: logo ao abrir, a Apple às vezes ainda não entregou o código do aparelho ("No APNS token specified…"). É só esperar e pedir de novo.
   ERR_IGNORA não registra essa tentativa; se depois de todas continuar sem código (e com internet), aí sim vira erro no Painel. */
const SEM_APNS = /No APNS token/i;
async function codigoFcm(esperas = [1000, 2000, 4000, 8000]) {
  for (let i = 0; ; i++) {
    try { return await FMN().getToken(); }
    catch (e) {
      if (!SEM_APNS.test(String((e && e.message) || e))) throw e;
      if (i >= esperas.length) throw new Error('Aviso do iPhone: a Apple não entregou o código do aparelho');
      await new Promise(ok => setTimeout(ok, esperas[i]));
    }
  }
}
async function salvarFcm() {
  const { token } = await codigoFcm(); if (!token || !EU) return;
  const antigo = ls.get('pelota.fcm');
  if (antigo === token + '|' + EU.uid) return;
  await B.set(`users/${EU.uid}/push/${'n' + idSub(token).slice(1)}`, { fcm: token, ua: navigator.userAgent.slice(0, 140), t: Date.now() }, { merge: true });
  ls.set('pelota.fcm', token + '|' + EU.uid);
}
function b64u(s) { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); }
function idSub(endpoint) { let h = 5381; for (let i = 0; i < endpoint.length; i++) h = ((h << 5) + h + endpoint.charCodeAt(i)) >>> 0; return 'd' + h.toString(36) + endpoint.length.toString(36); }
async function chavePublica() {
  if (PUSH.pub) return PUSH.pub;
  if (MOCK) return (PUSH.pub = 'mock');
  const r = await fetch(URL_CHAVE, { cache: 'no-store' }); if (!r.ok) throw new Error('sem servidor');
  return (PUSH.pub = (await r.json()).publica);
}
async function regSW() { if (!('serviceWorker' in navigator)) return null; try { return await navigator.serviceWorker.register('/sw.js', { scope: '/' }); } catch (e) { console.warn(e); return null; } }
async function avaliarPush() {
  if (FMN()) { try { PUSH.pub = PUSH.pub || 'nativo'; PUSH.estado = await estadoNativo(); } catch (e) { PUSH.estado = 'indisponivel'; } return PUSH.estado; }
  let est;
  if (ehIOS && !noIcone()) est = 'abrir-icone';
  else if (!temPush()) est = 'sem-suporte';
  else {
    try { await chavePublica(); } catch (e) { PUSH.estado = 'indisponivel'; return PUSH.estado; }
    if (Notification.permission === 'denied') est = 'bloqueado';
    else if (Notification.permission === 'granted') { const reg = await navigator.serviceWorker.ready; est = (await reg.pushManager.getSubscription()) ? 'ativo' : 'desligado'; }
    else est = 'desligado';
  }
  PUSH.estado = est; return est;
}
async function salvarSub(sub) {
  const j = sub.toJSON();
  await B.set(`users/${EU.uid}/push/${idSub(j.endpoint)}`, { endpoint: j.endpoint, keys: j.keys, ua: navigator.userAgent.slice(0, 140), t: Date.now() }, { merge: true });
  ls.set('pelada.pushKey', PUSH.pub);
}
async function inscrever() {
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && ls.get('pelada.pushKey') && ls.get('pelada.pushKey') !== PUSH.pub) { await sub.unsubscribe().catch(() => {}); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(PUSH.pub) });
  await salvarSub(sub);
}
function ativarPush() {
  if (FMN()) { // app da loja: permissão e código do aparelho pelo próprio celular
    FMN().requestPermissions().then(async p => {
      if (p.receive !== 'granted') { PUSH.estado = 'bloqueado'; aviso('Sem permissão, as notificações não chegam.'); render(); return; }
      try { ls.set('pelota.fcm', null); const dem = setTimeout(() => aviso('Ligando as notificações…'), 1200); try { await salvarFcm(); } finally { clearTimeout(dem); } PUSH.estado = 'ativo'; aviso('Notificações ativadas! Já já chega um aviso de teste.'); }
      catch (e) { console.warn(e); aviso('Não deu para ativar agora. Tente de novo.'); }
      render();
    }).catch(e => { console.warn(e); aviso('Não deu para ativar agora. Tente de novo.'); });
    return;
  }
  if (!temPush() || !PUSH.pub) { aviso('As notificações ainda não estão disponíveis.'); return; }
  // o pedido de permissão precisa sair direto do toque (exigência do iPhone)
  Notification.requestPermission().then(async perm => {
    if (perm !== 'granted') { PUSH.estado = perm === 'denied' ? 'bloqueado' : 'desligado'; aviso('Sem permissão, as notificações não chegam.'); render(); return; }
    try { await inscrever(); PUSH.estado = 'ativo'; aviso('Notificações ativadas! Já já chega um aviso de teste.'); }
    catch (e) { console.warn(e); aviso('Não deu para ativar agora. Tente de novo.'); }
    render();
  });
}
// toda vez que o app abre: renova a inscrição (o iPhone às vezes "esquece")
async function renovarPush() {
  PUSH.iniciado = true;
  if (FMN()) { // app da loja
    try { ligarAvisosNativos(); if (!EU) return; if ((await FMN().checkPermissions()).receive === 'granted') await salvarFcm().catch(e => { if (navigator.onLine !== false) console.warn(e); });
      await avaliarPush(); if (TELA === 'minhas') render(); } catch (e) { console.warn(e); }
    return;
  }
  try { await regSW(); if (!EU) return; const est = await avaliarPush();
    if (!MOCK && temPush() && Notification.permission === 'granted' && PUSH.pub) await inscrever();
    if (TELA === 'minhas' && est !== 'carregando') render();
  } catch (e) { console.warn(e); }
}
// contas antigas sem cidade: pede na tela inicial até a pessoa salvar
/* ---------- demonstração: tela inicial de exemplo + passeio guiado ---------- */
let DEMO = null; // { de: 'dono' | 'minhas', casa, grupo } enquanto a demonstração está aberta
function entrarDemo(de) { DEMO = { de }; ir('demohome'); window.scrollTo(0, 0); setTimeout(tourCasa, 600); }
function tourCasa() { if (!window.tourGuia || TELA !== 'demohome') return;
  window.tourGuia([
    { el: '.atl-escudo', t: 'Sua carta de atleta', x: 'O <b>74</b> é a sua nota geral, de 0 a 99. Ela junta as notas que a galera te dá em todas as suas peladas e corrige a régua de cada grupo. Toque em <b>Como é calculada?</b> na carta para ver os detalhes.' },
    { el: '.atl-dir', t: 'Valências', x: 'Técnica, físico, passe, finalização e defesa. Vêm das notas de 1 a 5 que a galera dá depois de cada pelada.' },
    { el: '.atl-meus', t: 'Meus números', x: 'Jogos, gols, assistências e quantas vezes você foi o craque, separados por temporada.' },
    { el: '.demo-clube', t: 'Suas peladas', x: 'Aqui ficam as peladas que você joga ou administra. Toque para ver uma por dentro.' }
  ], { fimTxt: 'Abrir a pelada', aoFim: () => { const b = document.querySelector('.demo-clube'); if (b) b.click(); } }); }
function sairDemo() { const de = DEMO && DEMO.de; DEMO = null; window.pararPelada(); if (de === 'dono') { ir('dono'); if (!UIp.painel || !UIp.painel.dados) carregarPainel(); } else ir('minhas'); window.scrollTo(0, 0); }
function demoCarta() { const ano = String(new Date().getFullYear()), crit = { tec: 78, fis: 71, pas: 80, fin: 68, mar: 62 };
  return { foto: window.avatarDesenho ? window.avatarDesenho(7) : '', NG: { ovr: 74, kind: 'linha', pos: 'MEI', crit, fid: 2, pontes: 3 },
    L: [{ _gid: 'demo', ovr: 74, kind: 'linha', pos: 'MEI', j: 12, crit: { tec: 4, fis: 3.5, pas: 4, fin: 3.4, mar: 3.1 }, anos: { [ano]: { j: 12, g: 5, a: 7, mvp: 2 } } }] }; }
function telaDemoHome() {
  const hr = new Date().getHours(), ola = hr < 5 ? 'Boa noite' : hr < 12 ? 'Bom dia' : hr < 18 ? 'Boa tarde' : 'Boa noite', F = demoCarta();
  return `<div class="banner demo-casa"><span><b>Demonstração.</b> Tela inicial de exemplo. Nada aqui é salvo.</span><button class="btn sm" data-sh="demo-sair">Sair</button></div>
    <div class="ob-top"><span class="ob-sim" style="background:var(--pitch);color:var(--pitch-ink)">PELOTA FC</span><span class="ob-dir"><span class="eu-av">L<img class="eu-av-img" src="${escH(F.foto)}" alt=""></span></span></div>
    ${cartaAtleta(ola, { apelido: 'Lipe' }, F)}
    <button class="prox-linha" data-sh="demo-abrir">${calIc((() => { const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); return d; })())}<span class="grow"><b>Sábado, 08:00</b> · Pelada do Sábado</span><span class="seta" aria-hidden="true">›</span></button>
    <div class="home-acoes"><button class="btn primary fg-bt" data-sh="demo-so">+ Formar grupo</button><button class="btn" data-sh="demo-so">📷 Entrar com código</button></div>
    <h3 class="home-sec">Você administra</h3>
    <button class="clube demo-clube" data-sh="demo-abrir" style="--cor:#1B6A36"><span class="escudo"><span>PS</span></span><span class="grow"><b>Pelada do Sábado</b><span class="sub">Sábado 08:00 · <em>esta semana</em></span></span><span class="papel">Admin</span><span class="seta" aria-hidden="true">›</span></button>
    <button class="ob-link" style="align-self:center;margin-top:6px;font-size:13px" data-sh="demo-tour-casa">Ver o passeio de novo</button>`;
}
// explicação da nota geral (a mesma na carta de verdade e na demonstração)
const NOTA_COMO = `<div class="stack nota-como" style="gap:10px">
  <p>O número grande da carta é a sua <b>nota geral</b>, de 0 a 99. Ela vale igual em qualquer pelada do app.</p>
  <ol>
    <li><b>Em cada pelada</b>, a galera te dá notas de 1 a 5 em cada valência (técnica, físico, passe, finalização e defesa; goleiro tem as dele). Isso vira a sua nota naquele grupo.</li>
    <li><b>Cada grupo tem a sua régua:</b> tem pelada que dá nota alta para todo mundo e tem pelada mais exigente.</li>
    <li><b>O app descobre a régua de cada grupo</b> comparando os jogadores que jogam em mais de uma pelada, e corrige: quem é avaliado numa pelada "generosa" não fica com nota inflada, e quem joga numa pelada exigente não sai prejudicado.</li>
    <li><b>Quem joga mais pesa mais:</b> a pelada em que você jogou mais nos últimos 6 meses conta mais na sua nota. Se ficar um tempo sem jogar, sua nota não cai nem some: fica guardada.</li>
    <li><b>Nada se perde:</b> se um grupo acabar ou alguém sair, as notas que a galera deu lá continuam ajudando a comparar as peladas. Com o tempo, pesam menos que as novas.</li>
  </ol>
  <p><b>Cores da carta:</b> bronze até 59 · prata de 60 a 79 · ouro de 80 para cima.</p>
  <p class="sub">A nota é recalculada todo dia de madrugada. Só você vê a sua carta; os outros jogadores não veem a sua nota geral.</p></div>`;
function cartaoCidade() {
  if (!EU || !PERFIL || (PERFIL.uf && PERFIL.cidade)) return '';
  return `<div class="ob-opt cid-card" style="padding:12px 14px;cursor:default;align-items:flex-start"><span class="ic" style="background:var(--pitch-soft)">📍</span><span class="grow" style="display:grid;gap:8px"><span><b>Complete seu cadastro</b><span class="sub">De qual cidade você é?</span></span>
    ${campoUFCidade('k', '', '')}
    <span class="row" style="gap:8px;flex-wrap:nowrap"><button class="btn primary sm" data-sh="cid-salvar" style="flex:1">Salvar</button></span></span></div>`;
}
function cartaoPush() {
  const e = PUSH.estado;
  if (e === 'carregando' && !PUSH.iniciado) setTimeout(renovarPush, 0);
  if (e === 'carregando' || e === 'indisponivel') return '';
  if (e === 'ativo') return `<div class="sub" style="text-align:center">🔔 Notificações ativadas neste celular</div>`;
  const box = (ic, tit, txt, btn) => `<div class="ob-opt" style="padding:12px 14px;cursor:default"><span class="ic" style="background:var(--pitch-soft)">${ic}</span><span class="grow"><b>${tit}</b><span class="sub">${txt}</span>${btn || ''}</span></div>`;
  if (e === 'abrir-icone') return box('📲', 'Receba os avisos da pelada', 'Para ativar as notificações, abra o Pelota FC pelo ícone na tela de início do iPhone.');
  if (e === 'sem-suporte') return box('📵', 'Notificações indisponíveis', 'Este celular não aceita notificações de app da web. No iPhone, precisa do iOS 16.4 ou mais novo.');
  if (e === 'bloqueado') return box('🔕', 'Notificações bloqueadas', 'Para liberar: Ajustes do celular → Notificações → Pelota FC → Permitir.');
  return box('🔔', 'Receba os avisos da pelada', 'Pelada marcada, times, vaga liberada e notas chegam no celular, mesmo com o app fechado.', '<button class="btn primary sm" data-sh="push-ativar" style="margin-top:8px">Ativar notificações</button>');
}

/* ================= Eventos ================= */
document.addEventListener('change', e => { if (e.target && e.target.matches && e.target.matches('[data-temporada]')) { UIp.temporada = e.target.value; render(); } });
document.addEventListener('change', e => { if (e.target && e.target.id === 'nfc-arq') { const f = e.target.files && e.target.files[0], n = $('nfc-arq-nome'); if (n) n.textContent = f ? '✓ ' + f.name : 'Escolher o arquivo'; } });
// lembra o que ficou aberto na configuração das notas, para não fechar ao mudar uma opção
document.addEventListener('toggle', e => { const d = e.target, C = UIp.nfc; if (!C || !d || !d.matches) return;
  if (d.matches('[data-nfc]')) C.aberto = d.open; else if (d.matches('[data-nfcs]')) (C.abre = C.abre || {})[d.dataset.nfcs] = d.open; }, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-sh]'); if (!b || !($('shell').contains(b) || $('leitor').contains(b))) return;
  const a = b.dataset.sh, v = b.dataset.v;
  if (a === 'ir') { if (v === 'perfil') { UIp.pos = null; UIp.foto = undefined; } ir(v); }
  if (a === 'pos') { UIp.pos = v; const keep = { nome: $('p-nome').value, ap: $('p-ap').value, tel: $('p-tel').value }; UIp.pcid = $('p-cidade').value; UIp.puf = $('p-uf').value; render(); $('p-nome').value = keep.nome; $('p-ap').value = keep.ap; $('p-tel').value = keep.tel; }
  if (a === 'pref') { UIp.prefere = v; render(); }
  if (a === 'google') { try { await B.google(); } catch (err) { aviso(msgErro(err) + ' Se não abrir, use e-mail e senha.'); } }
  if (a === 'reset') { const em = ($('l-email') || {}).value || ''; if (!em) { aviso('Digite seu e-mail acima e toque de novo em "Esqueci minha senha".'); return; } try { await B.reset(em.trim());
      // o servidor não diz se a conta existe (proteção do Firebase): a mensagem fica na tela e conta o que conferir
      const av = document.createElement('div'); av.className = 'banner'; av.id = 'reset-msg'; av.style.cssText = 'display:block;font-size:14px;line-height:1.45;margin:0';
      av.innerHTML = `<b>Pedido feito para ${escH(em.trim())}</b><br>Se existe conta com esse e-mail, o link chega em alguns minutos. Olhe também no <b>spam</b> ou <b>lixo eletrônico</b>.<br>Não chegou? Confira se o e-mail está escrito certo e se é o mesmo do cadastro.`;
      if ($('reset-msg')) $('reset-msg').remove(); b.after(av); av.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (err) { aviso(err.code === 'senha-aviso' ? err.message : msgErro(err)); } }
  // sair pede um segundo toque (evita sair sem querer e cair na tela inicial)
  if (a === 'intro-seguir') { seguirIntro(); return; }
  if (a === 'suporte-dono') { if (!doisToques(b, 'Toque de novo para confirmar')) return; await suporteDono(v); return; }
  if (a === 'nota-geral-agora') { if (!doisToques(b, 'Toque de novo para recalcular')) return; aviso('Recalculando a nota geral…'); try { const r = await window.recalcNotaGeral(); aviso(`Nota geral atualizada: ${r.pessoas} pessoas em ${r.grupos} grupos.`); } catch (e) { aviso(msgErro(e)); } return; }
  if (a === 'dono-suporte') { ouvirDuvidasDono(); ir('donosuporte'); return; }
  if (a === 'duv-responder') { const t = ($('duv-r-' + v) || {}).value || '', d = (DUV_DONO || []).find(x => x.id === v); if (!d) return; if (!t.trim()) { aviso('Escreva a resposta.'); return; } if (!doisToques(b, 'Toque de novo para enviar')) return;
    try { await B.set('suporte/' + v, { respostas: [...(d.respostas || []), { de: 'dono', texto: t.trim().slice(0, 1000), em: Date.now() }] }, { merge: true }); aviso('Resposta enviada. O administrador recebe um aviso no celular.'); } catch (e) { aviso(msgErro(e)); } return; }
  if (a === 'duv-resolver') { if (!doisToques(b, 'Toque de novo para confirmar')) return;
    try { await B.set('suporte/' + v, { status: 'resolvido', resolvidoEm: Date.now() }, { merge: true }); aviso('Dúvida resolvida.'); } catch (e) { aviso(msgErro(e)); } return; }
  if (a === 'sup-info-ok') { UIp.supInfo = null; render(); return; }
  if (a === 'sup-cancelar') { if (!doisToques(b, 'Confirmar')) return; try { await B.set('grupos/' + v, { suportePedido: null }, { merge: true }); UIp.supInfo = null; aviso('Pedido de suporte retirado.'); render(); } catch (e) { aviso(msgErro(e)); } return; }
  if (a === 'sup-aceitar' || a === 'sup-recusar') { if (!doisToques(b, a === 'sup-aceitar' ? 'Toque de novo para liberar' : 'Toque de novo')) return; try { await window.suporteAdmin(a === 'sup-aceitar' ? 'liberar' : 'recusar', v); aviso(a === 'sup-aceitar' ? 'Suporte liberado por 24 horas. Pode avisar o Pelota FC.' : 'Pedido recusado.'); } catch (e) { aviso(msgErro(e)); } return; }
  if (a === 'sair') {
    if (!b.dataset.certeza) { b.dataset.certeza = '1'; b.textContent = 'Toque de novo para sair da conta'; b.classList.add('danger');
      clearTimeout(b._t); b._t = setTimeout(() => { if (b.isConnected) { delete b.dataset.certeza; b.textContent = 'Sair da conta'; b.classList.remove('danger'); } }, 4000); return; }
    ls.set('pelada.ultimo', null); await B.sair(); }
  if (a === 'excluir-ver') { UIp.exc = { carregando: true }; ir('excluir'); try { UIp.exc = await contaServidor('verificar'); } catch (e) { UIp.exc = {}; aviso(e.message); } if (TELA === 'excluir') render(); }
  if (a === 'excluir-ok') { if ((($('x-conf') || {}).value || '').trim().toUpperCase() !== 'EXCLUIR') { aviso('Escreva EXCLUIR para confirmar.'); return; }
    b.disabled = true; b.textContent = 'Excluindo…';
    try { await contaServidor('excluir'); ls.set('pelada.ultimo', null); UIp.exc = null; try { await B.sair(); } catch (e) { } aviso('Sua conta foi excluída.'); ir('boas'); }
    catch (e) { b.disabled = false; b.textContent = 'Excluir minha conta'; aviso(e.message); if (e.bloqueia) { UIp.exc = { bloqueia: e.bloqueia }; render(); } } }
  if (a === 'abrir') abrirGrupo(v);
  if (a === 'avaliar') { window.__abrirAval = true; abrirGrupo(v); }
  if (a === 'tipo-pel') { const ev = v === 'evento'; UIp.tipoPel = v;
    document.querySelectorAll('#n-tipo button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v)));
    $('n-dia-box').hidden = ev; $('n-fixa-box').hidden = ev;
    $('n-tipo-txt').textContent = ev ? 'Sem cobrança e sem dia fixo: o administrador marca cada pelada na data que quiser, e o grupo continua para os próximos eventos. Ninguém entra como mensalista nem diarista: quem confirma primeiro garante a vaga.' : 'Tem mensalistas e diaristas, e acontece toda semana no mesmo dia.'; }
  if (a === 'push-ativar') ativarPush();
  if (a === 'cid-salvar') { const uf = $('k-uf').value, cidade = ($('k-cidade') || {}).value || ''; if (!uf || !cidade) { aviso('Escolha o estado e a cidade.'); return; }
    B.set('users/' + EU.uid, { uf, cidade }, { merge: true }).then(() => { PERFIL = { ...(PERFIL || {}), uf, cidade }; aviso('Cidade salva. Valeu!'); render(); }).catch(e => aviso(e.message || 'Não deu certo. Tente de novo.')); return; }
  if (a === 'dono-marcateste') { const D = (UIp.painel || {}).dados || { grupos: [] }, g = D.grupos.find(x => x.gid === v); if (!g || !doisToques(b, 'Confirmar?')) return;
    b.disabled = true; try { await notasServidor('grupo-teste', { gid: v, teste: !g.teste }); g.teste = !g.teste; aviso(g.teste ? `${g.nome} saiu das contas do Painel.` : `${g.nome} voltou para as contas do Painel.`); render(); if (!MOCK) carregarPainel(); } catch (err) { aviso(err.message); b.disabled = false; } return; }
  if (a === 'dono-teste') { UIp.verTeste = !UIp.verTeste; const box = $('gf-lista'); if (box) box.innerHTML = listaGruposHTML(); }
  if (a === 'dono-ver') { if (v === 'grupos' || v === 'pix' || v === 'pag') { UIp.gf = { ...gfNovo(), pix: v === 'pix' ? 'sim' : '', pag: v === 'pag' ? 'sim' : '' }; ir('donogrupos'); }
    else { UIp.dl = v; UIp.dlq = ''; ir('donolista'); } return; }
  if (a === 'dono') { ir('dono'); if (!UIp.painel || !UIp.painel.dados) carregarPainel(); }
  if (a === 'dono-atualizar') carregarPainel();
  if (a === 'dono-grupos') { ir('donogrupos'); if (!UIp.painel || !UIp.painel.dados) carregarPainel(); }
  if (a === 'dono-erros') { ir('donoerros'); carregarErros(); }
  if (a === 'erros-atualizar') carregarErros();
  if (a === 'erros-ver') { UIp.errAberto = UIp.errAberto === Number(v) ? null : Number(v); render(); }
  if (a === 'erros-copiar') { const g = gruposErros()[Number(v)]; if (g) { const t = textoErro(g); try { await navigator.clipboard.writeText(t); aviso('Detalhe copiado. É só colar na conversa.'); } catch (err) { UIp.errAberto = Number(v); render(); aviso('Não deu para copiar: abri o detalhe para você selecionar.'); } } }
  if (a === 'erros-apagar') { const g = gruposErros()[Number(v)]; if (!g) return; if (b.dataset.ok !== '1') { b.dataset.ok = '1'; b.textContent = `Toque de novo para apagar ${g.ids.length}`; setTimeout(() => { if (b.isConnected) { b.dataset.ok = ''; b.textContent = 'Apagar'; } }, 4000); return; }
    b.disabled = true; try { for (let i = 0; i < g.ids.length; i += 400) await B.batch(g.ids.slice(i, i + 400).map(id => ({ op: 'del', path: 'erros/' + id }))); UIp.errAberto = null; aviso('Erros apagados.'); await carregarErros(); } catch (err) { aviso('Não consegui apagar. Tente de novo.'); b.disabled = false; } }
  if (a === 'erros-teste') { ls.set('pelota.erros', null); ERR_N = 0;
    Object.keys(ERR_MEM).forEach(x => delete ERR_MEM[x]); registrarErro(new Error('Teste do registro de erros (pode apagar)'), 'teste'); aviso('Erro de teste registrado.'); setTimeout(carregarErros, 1200); }
  if (a === 'dono-reps') { ir('donoreps'); carregarReps(); }
  if (a === 'rep-qr' || a === 'rep-fmt') { if (a === 'rep-qr') { UIp.repqr = v; UIp.repFmt = v === '_geral' ? (UIp.repFmt === 'a6' || !UIp.repFmt ? 'a3' : UIp.repFmt) : (UIp.repFmt || 'a6'); ir('donorepqr'); } else { UIp.repFmt = v; render(); }
    await (document.fonts ? document.fonts.ready : null); const x = repDoQr(), im = $('rep-cartao'); if (x && im) { try { UIp.repCv = UIp.repFmt === 'a3' ? await posterGrande(x) : UIp.repFmt === 'a4' ? posterRep(x) : cartaoRep(x); im.src = UIp.repCv.toDataURL('image/jpeg', .85); } catch (err) { registrarErro(err, 'acao'); aviso('Não consegui montar a arte. Tente de novo.'); } const gm = $('rep-gerando'); if (gm) gm.remove(); } }
  if (a === 'rep-baixar' || a === 'rep-compartilhar' || a === 'rep-pdf') { const x = repDoQr(), cv = UIp.repCv; if (!x || !cv) return;
    const pdf = a === 'rep-pdf', tam = pdf ? (($('rep-tam') || {}).value || 'A4') : '', nomeArq = `PelotaFC_${UIp.repFmt === 'a3' ? 'poster_grande' : UIp.repFmt === 'a4' ? 'poster' : 'QR'}${pdf ? '_' + tam : ''}${x.codigo ? '_' + x.codigo : ''}.${pdf ? 'pdf' : 'png'}`;
    const blob = pdf ? pdfPagina(cv, PAPEL[tam][0], PAPEL[tam][1]) : await new Promise(r => cv.toBlob(r, 'image/png'));
    if (a === 'rep-compartilhar') { try { await navigator.share({ files: [new File([blob], nomeArq, { type: 'image/png' })], title: 'Pelota FC' }); return; } catch (err) { if (err && err.name === 'AbortError') return; } }
    const u = URL.createObjectURL(blob), el = document.createElement('a'); el.href = u; el.download = nomeArq; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 3000); aviso('Arquivo baixado: ' + nomeArq); }
  if (a === 'rep-copiar') { const x = repDoQr(); if (x) { try { await navigator.clipboard.writeText(linkRep(x.codigo)); aviso('Link copiado.'); } catch (err) { aviso(linkRep(x.codigo)); } } }
  if (a === 'sim-salvar') { const S = UIp.sim, d = { preco: numBR(S.preco), loja: numBR(S.loja), imp: numBR(S.imp), regime: S.regime || 'simples' };
    if (!(d.preco > 0) || !(d.loja >= 0 && d.loja <= 100) || !(d.imp >= 0 && d.imp <= 100)) { aviso('Confira os números.'); return; }
    b.disabled = true; try { if (MOCK) UIp.simMock = { ...d, em: Date.now() }; else await notasServidor('sim-salvar', d); UIp.simMexido = false; aviso('Valores salvos.'); await carregarReps(); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); b.disabled = false; } }
  if (a === 'parceiro') { ir('parceiro'); carregarParceiro(); }
  if (a === 'parc-ler') { UIp.parcLer = !UIp.parcLer; render(); }
  if (a === 'parc-qr') { UIp.repqr = '_meu'; UIp.repFmt = UIp.repFmt || 'a6'; ir('donorepqr'); await (document.fonts ? document.fonts.ready : null); const x = repDoQr(), im = $('rep-cartao'); if (x && im) { try { UIp.repCv = UIp.repFmt === 'a3' ? await posterGrande(x) : UIp.repFmt === 'a4' ? posterRep(x) : cartaoRep(x); im.src = UIp.repCv.toDataURL('image/jpeg', .85); } catch (err) { registrarErro(err, 'acao'); aviso('Não consegui montar a arte. Tente de novo.'); } const gm = $('rep-gerando'); if (gm) gm.remove(); } }
  if (a === 'parc-aceitar') { if (!$('parc-li') || !$('parc-li').checked) { aviso('Marque "Li e aceito" para continuar.'); return; }
    b.disabled = true; try { await parceiroServidor('aceitar', { cond: condRep(UIp.parc.rep) }); aviso('Termo aceito. Obrigado!'); await carregarParceiro(); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); b.disabled = false; } }
  if (a === 'parc-termo-pdf' || a === 'parc-rel-pdf') { const P = UIp.parc; if (!P || !P.rep) return; b.disabled = true;
    try { await (document.fonts ? document.fonts.ready : null); const termo = a === 'parc-termo-pdf', x = P.rep;
      const pags = termo ? termoRep(x, P.empresa, simDe(P.simulador)) : relatorioRepPDF(x, P.empresa);
      await enviarPDF(pdfPaginas(pags, 595.28, 841.89), `PelotaFC_${termo ? 'termo_parceria' : 'relatorio_' + mesRef().id}_${x.codigo}.pdf`, termo ? 'Termo de parceria Pelota FC' : 'Relatório Pelota FC'); } catch (err) { registrarErro(err, 'acao'); aviso('Não consegui gerar o PDF. Tente de novo.'); }
    b.disabled = false; }
  if (a === 'empresa-salvar') { const d = { nome: ($('e-nome').value || '').trim(), cnpj: ($('e-cnpj').value || '').replace(/\D/g, ''), cidade: ($('e-cidade').value || '').trim() };
    if (!d.nome) { aviso('Coloque a razão social.'); return; } if (d.cnpj && d.cnpj.length !== 14) { aviso('CNPJ incompleto.'); return; }
    b.disabled = true; try { if (MOCK) UIp.empMock = { ...d, em: Date.now() }; else await notasServidor('empresa-salvar', d); aviso('Dados da empresa salvos.'); await carregarReps(); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); b.disabled = false; } }
  if (a === 'rep-termo' || a === 'rep-relpdf') { const x = ((UIp.reps || {}).lista || []).find(r => r.id === v); if (!x) return;
    if (!(UIp.reps || {}).empresa) { aviso('Antes, preencha os dados da empresa (logo acima).'); return; }
    b.disabled = true; try { await (document.fonts ? document.fonts.ready : null); const termo = a === 'rep-termo', pags = termo ? termoRep(x, UIp.reps.empresa, UIp.sim || SIM0) : relatorioRepPDF(x, UIp.reps.empresa);
      const nome = `PelotaFC_${termo ? 'termo_parceria' : 'relatorio_' + mesRef().id}_${x.codigo}.pdf`;
      await enviarPDF(pdfPaginas(pags, 595.28, 841.89), nome, termo ? `Termo de parceria Pelota FC · ${x.nome}` : `Relatório Pelota FC · ${x.nome}`); } catch (err) { registrarErro(err, 'acao'); aviso('Não consegui gerar o PDF. Tente de novo.'); }
    b.disabled = false; }
  if (a === 'rep-copiar-pix') { const x = ((UIp.reps || {}).lista || []).find(r => r.id === v); if (x) { const k = x.pix || x.contato; try { await navigator.clipboard.writeText(k); aviso('Chave Pix copiada.'); } catch (err) { aviso(k); } } }
  if (a === 'rep-relatorio') { const x = ((UIp.reps || {}).lista || []).find(r => r.id === v); if (!x || !x.whats) return; let n = x.whats.replace(/\D/g, ''); if (n.length <= 11) n = '55' + n;
    window.open('https://wa.me/' + n + '?text=' + encodeURIComponent(relatorioRep(x)), '_blank', 'noopener'); }
  if (a === 'rep-editar') { UIp.reps = UIp.reps || {}; UIp.reps.editar = v || null; render(); }
  if (a === 'gf-sit') { UIp.gf.sit = v; render(); }
  if (a === 'gf-limpar') { UIp.gf = gfNovo(); render(); }
  if (a === 'gf-abrir') { UIp.gfAberto = !UIp.gfAberto; }
  if (a === 'vf-sit') { UIp.vf.sit = v; vtRedesenha(); }
  if (a === 'vf-limpar') { UIp.vf = gfNovo(); vtRedesenha(); }
  if (a === 'vf-abrir') { UIp.vfAberto = !UIp.vfAberto; }
  if (a === 'dono-vitrine') { ir('donovitrine'); vtCarregar(); }
  if (a === 'vt-recarregar') vtCarregar();
  if (a === 'vt-novo') vtNovoForm(null);
  if (a === 'vt-editar') vtNovoForm(v);
  if (a === 'vt-viu') { ir('donovitviu'); vtCarregarViu(v); }
  if (a === 'vt-pausa') { const x = ((UIp.vit || {}).lista || []).find(y => y.id === v); if (!x) return; b.disabled = true; try { await B.set('avisosApp/' + v, { ativo: x.data.ativo === false }, { merge: true }); aviso(x.data.ativo === false ? 'No ar de novo' : 'Pausado'); } catch (err) { aviso(msgErro(err)); } vtCarregar(); }
  if (a === 'vt-apagar') { if (!doisToques(b, 'Toque de novo para apagar')) return; b.disabled = true; try { await vtApagar(v); aviso('Apagado da vitrine'); } catch (err) { aviso(msgErro(err)); } vtCarregar(); }
  if (a === 'vt-cancelar') { const X = UIp.vform; if (X && X.url) URL.revokeObjectURL(X.url); UIp.vform = null; ir('donovitrine'); }
  if (a === 'vt-salvar') vtSalvar(b);
  if (a === 'vt-fmt') { UIp.vform.formato = v; vtRedesenha(); }
  if (a === 'vt-tirar') { const X = UIp.vform; X.midia = null; X.tirou = true; if (X.url) URL.revokeObjectURL(X.url); X.url = null; X.formato = 'janela'; vtRedesenha(); }
  if (a === 'vt-alvo') { UIp.vform.todos = v === 'todos'; vtRedesenha(); }
  if (a === 'vt-como') { UIp.vform.como = v; vtPrev(); }
  if (a === 'vt-marcar') { const X = UIp.vform, L = gruposFiltrados(UIp.vf), todos = L.length && L.every(g => X.sel.has(g.gid)); L.forEach(g => todos ? X.sel.delete(g.gid) : X.sel.add(g.gid)); const box = $('vt-grupos'); if (box) box.innerHTML = vtListaGrupos(); }
  if (a === 'vt-real') { const X = UIp.vform, url = await vtUrlPrev(); vtAbrir(vtDados(X), url || null, !!(X.como && X.obrig[X.como] && X.para.has(X.como)), () => { }); }
  if (a === 'dono-qr') { window.__leitorDono = cod => { UIp.gf = { ...gfNovo(), q: cod }; ir('donogrupos'); }; abrirLeitor(); }
  if (a === 'dono-verificar') { UIp.notasOk = undefined; UIp.notasErro = null; render(); }
  if (a === 'dono-met') { UIp.painel.met = v; render(); }
  if (a === 'notas') { const d = new Date(Date.now() - 3 * 36e5); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 1); UIp.nf = { mes: d.toISOString().slice(0, 7) }; ir('notas'); carregarNotas(); }
  // sem redesenhar a tela (não perde o arquivo do certificado nem a senha já digitados)
  if (a === 'nfc-amb') { rascNf().ambiente = v; document.querySelectorAll('[data-sh=nfc-amb]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.v === v)));
    const t = $('nfc-amb-txt'); if (t) t.textContent = v === 'producao' ? 'As notas saem de verdade, com valor fiscal.' : 'As notas saem sem valor fiscal, só para conferir. Comece por aqui.'; }
  if (a === 'nfc-toggle') rascNf();
  if (a === 'nfc-cancelar') { const C = UIp.nfc; C.r = { ...C.cfg }; render(); aviso('Alterações descartadas.'); }
  if (a === 'nfc-salvar') { const C = UIp.nfc, r = rascNf(), arq = ($('nfc-arq') || {}).files && $('nfc-arq').files[0], senha = ($('nfc-senha') || {}).value || '';
    if (!doisToques(b, r.ambiente === 'producao' && C.cfg.ambiente !== 'producao' ? 'Notas de verdade: toque de novo' : 'Toque de novo para salvar')) return;
    if (arq && !senha) { aviso('Digite a senha do certificado.'); return; }
    let cert = null; if (arq) { if (arq.size > 150000) { aviso('Esse arquivo é grande demais para um certificado A1.'); return; }
      const buf = new Uint8Array(await arq.arrayBuffer()); let bin = ''; for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]); cert = { pfx: btoa(bin), senha }; }
    b.disabled = true; b.textContent = 'Salvando…';
    try { const d = await notasServidor('nf-salvar', { cfg: r, cert }); Object.assign(C, d, { r: { ...d.cfg } }); aviso('Configuração salva.' + (d.cfg.ligado ? ' O app vai emitir as notas sozinho no dia 1º.' : '')); carregarNotas(); }
    catch (e) { aviso(e.message); b.disabled = false; b.textContent = 'Salvar'; } }
  if (a === 'nf-mes') { const [y, m] = UIp.nf.mes.split('-').map(Number), d = new Date(Date.UTC(y, m - 1 + Number(v), 1)); UIp.nf.mes = d.toISOString().slice(0, 7); carregarNotas(); }
  if (a === 'nf-emitir') { b.disabled = true; b.textContent = 'Emitindo… (pode levar um minuto)'; try { const r = await notasServidor('emitir', { mes: UIp.nf.mes }); aviso(r.ok ? `${r.ok} nota${r.ok === 1 ? '' : 's'} emitida${r.ok === 1 ? '' : 's'}.` : 'Nenhuma nota nova emitida. Veja a situação de cada uma.'); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); } carregarNotas(); }
  if (a === 'nf-pdf') { b.disabled = true; try { baixarPdf(await notasServidor('pdf', { mes: UIp.nf.mes, gid: v })); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); } b.disabled = false; }
  if (a === 'nf-editar') { UIp.nf.editar = v || null; render(); }
  if (a === 'nf-copiar') { const l = UIp.nf.dados.linhas[Number(v)], txt = textoNota(l, UIp.nf.mes); try { await navigator.clipboard.writeText(txt); aviso('Dados da nota copiados.'); } catch (err) { aviso(txt); } }
  if (a === 'nf-planilha') { const D = UIp.nf.dados, q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"';
    const linhas = [['Grupo', 'Tomador', 'Tipo', 'CPF/CNPJ', 'E-mail', 'Pix aprovados', 'Comissão (R$)', 'Descrição'].map(q).join(';')]
      .concat(D.linhas.map(l => [l.grupo, l.nome, l.tipoDoc, l.doc, l.email, l.qtd, Number(l.total).toFixed(2).replace('.', ','), textoNota(l, D.mes).split('Descrição: ')[1]].map(q).join(';')));
    const blob = new Blob(['\ufeff' + linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(blob), el = document.createElement('a');
    el.href = u; el.download = `PelotaFC_notas_${D.mes}.csv`; document.body.appendChild(el); el.click(); el.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
  if (a === 'ler-qr') abrirLeitor();
  if (a === 'fechar-leitor') fecharLeitor();
  if (a === 'guias-reset') { try { Object.keys(localStorage).filter(k => k.startsWith('pelota.guia.v1.' + EU.uid + '.')).forEach(k => localStorage.removeItem(k)); } catch (err) { } aviso('Pronto! As dicas aparecem de novo em cada tela.'); ir('minhas'); }
  if (a === 'formar') { FG = fgNovo(); FG.dir = 1; ir('formar'); }
  if (a === 'fg-ok') { fgOk(b); }
  if (a === 'dono-cortesia') { const g = ((UIp.painel || {}).dados || { grupos: [] }).grupos.find(x => x.gid === b.dataset.v); if (!g) return;
    if (!doisToques(b, 'Toque de novo para confirmar')) return;
    try { await B.batch([{ op: 'merge', path: 'grupos/' + g.gid, data: { cortesia: !g.cortesia } }]); g.cortesia = !g.cortesia; if (GRUPOS[g.gid]) GRUPOS[g.gid].cortesia = g.cortesia; render(); aviso(g.cortesia ? `${g.nome}: grátis para sempre.` : `${g.nome}: volta a seguir a cobrança normal.`); } catch (e) { aviso(msgErro(e)); }
    return; }
  if (a === 'dono-loja' || a === 'dono-loja-link') { const L = window.LOJA_CFG || {};
    let novo;
    if (a === 'dono-loja-link') { const v = ($('loja-apple') || {}).value || '', u = v.trim();
      if (u && !/^https:\/\/apps\.apple\.com\//.test(u)) { aviso('O link precisa começar com https://apps.apple.com/'); return; }
      novo = { ...L, apple: u }; }
    else { if (!doisToques(b, L.soApp ? 'Toque de novo para desligar' : 'Toque de novo para ligar')) return;
      novo = { ...L, soApp: !L.soApp, mudouEm: Date.now() }; }
    try { if (!MOCK) await B.set('appConfig/loja', novo); window.LOJA_CFG = novo; render();
      aviso(a === 'dono-loja-link' ? 'Link salvo.' : novo.soApp ? 'Ligado: o app só abre pelas lojas.' : 'Desligado: o app volta a abrir pelo navegador.'); } catch (e) { aviso(msgErro(e)); }
    return; }
  if (a === 'dono-cobteste-por' || a === 'dono-cobteste-tirar') { const tirar = a === 'dono-cobteste-tirar';
    if (tirar && !doisToques(b, 'Toque de novo para tirar')) return;
    const email = tirar ? '' : String(($('cobteste-email') || {}).value || '').trim();
    if (!tirar && !email) { aviso('Escreva o e-mail da conta.'); return; }
    b.disabled = true;
    try { await carregarCobTestes(await notasServidor('cob-teste', tirar ? { tirar: true, uid: b.dataset.uid } : { email }));
      await carregarCobranca(true); aviso(tirar ? 'Conta tirada dos testes.' : 'Conta de teste adicionada.'); } catch (e) { aviso(e.message || 'Não deu certo agora.'); }
    b.disabled = false; return; }
  if (a === 'dono-minver') { const L = window.LOJA_CFG || {};
    if (!doisToques(b, L.minVer ? 'Toque de novo para desligar' : 'Toque de novo para ligar')) return;
    const novo = { ...L, minVer: L.minVer ? '' : '1.1', minVerEm: Date.now() };
    try { if (!MOCK) await B.set('appConfig/loja', novo); window.LOJA_CFG = novo; render(); aviso(novo.minVer ? 'Ligado: quem está no app 1.0 precisa atualizar.' : 'Desligado: ninguém é obrigado a atualizar.'); } catch (e) { aviso(msgErro(e)); }
    return; }
  if (a === 'dono-cobranca') { const c = COB_RAW || {};
    if (!doisToques(b, c.ligada ? 'Toque de novo para desligar' : 'Toque de novo para ligar')) return;
    const novo = c.ligada ? { ...c, ligada: false, inicio: c.inicio || null, desligadaEm: Date.now() } : { ...c, ligada: true, inicio: Date.now() };
    try { if (MOCK) { COB_RAW = novo; window.COBRANCA = cobDe(novo, EU && EU.uid, APP_VER); } else { await B.set('appConfig/cobranca', novo); await carregarCobranca(true); } render(); aviso(novo.ligada ? 'Cobrança ligada.' : 'Cobrança desligada.'); } catch (e) { aviso(msgErro(e)); }
    return; }
  if (a === 'fg-voltar' && FG && FG.p > 5) { const g = FG.gid; FG = null; if (g) abrirGrupo(g); else ir('minhas'); return; } // grupo já formado: voltar = entrar nele
  if (a === 'fg-voltar') { if (FG && FG.p === 4 && FG.escCmp) { FG.escCmp = null; fgIr(4); } else if (!FG || FG.p === 1) { FG = null; ir('minhas'); } else { if (FG.p <= 3) fgLer(); fgIr(FG.p - 1); } }
  if (a === 'fg-tipo') { fgLer(); FG.tipo = v === 'evento' ? 'evento' : 'fixa'; const y = window.scrollY; render(); window.scrollTo(0, y); }
  if (a === 'fg-esc-sem' && FG && FG.escCmp) fgSalvarEscudo(FG.escCmp.sem);
  if (a === 'fg-esc-orig' && FG && FG.escCmp) fgSalvarEscudo(FG.escCmp.orig);
  if (a === 'fg-entrar') { const g = FG && FG.gid; FG = null; if (g) abrirGrupo(g); else ir('minhas'); }
  if (a === 'qr-grupo') { UIp.qrg = v; ir('qr-grupo'); }
  if (a === 'colar-codigo') { let x = ''; try { x = extrairCodigo(await navigator.clipboard.readText()) || ''; } catch (err) { }
    if (x) { if ($('cod')) $('cod').value = x; buscarCodigo(x); } else { if ($('cod')) $('cod').focus(); aviso('Não achei um código copiado. Digite as 6 letras.'); } }
  if (a === 'abrir-app') { if (v) { try { await navigator.clipboard.writeText(v); b.textContent = '✓ Código copiado. Abrindo a loja…'; setTimeout(() => { if (b.isConnected) b.textContent = 'Copiar código e abrir o app'; }, 6000); } catch (err) { aviso('O código é ' + v); } } const u = urlLojaCel(); if (u) location.href = u; }
  if (a === 'copiar-qrg') { try { await navigator.clipboard.writeText(UIp.qrLink); aviso('Link da pelada copiado.'); } catch (err) { aviso(UIp.qrLink); } }
  if (a === 'share-qrg') { try { await navigator.share({ title: 'Pelota FC', text: UIp.qrTxt }); } catch (err) { } }
  if (a === 'copiar-app') { try { await navigator.clipboard.writeText(LINK_BAIXAR); aviso('Link do app copiado.'); } catch (err) { aviso(LINK_BAIXAR); } }
  if (a === 'share-app') { try { await navigator.share({ title: 'Pelota FC', text: MSG_APP }); } catch (err) { } }
  if (a === 'aceitar') aceitarConvite();
  if (a === 'demo') entrarDemo(TELA === 'dono' ? 'dono' : 'minhas');
  if (a === 'demo-sair') sairDemo();
  if (a === 'demo-so') aviso('Na demonstração não dá. Saia da demonstração para criar a sua pelada.');
  if (a === 'demo-abrir') { mostrarCasca(false); window.abrirDemo(); if (!DEMO.grupo) { DEMO.grupo = true; setTimeout(() => window.tourDemoGrupo && window.tourDemoGrupo(), 500); } }
  if (a === 'demo-tour-casa') tourCasa();
  if (a === 'num-grupos') sheetNumGrupos();
  if (a === 'nota-como') window.openSheet && window.openSheet('Como a nota é calculada', NOTA_COMO);
});
document.addEventListener('change', e => {
  const t = e.target; if (t.id !== 'p-foto' || !t.files || !t.files[0]) return;
  const keep = { nome: $('p-nome').value, ap: $('p-ap').value, tel: $('p-tel').value };
  window.redimFoto(t.files[0]).then(d => { UIp.foto = d; render(); $('p-nome').value = keep.nome; $('p-ap').value = keep.ap; $('p-tel').value = keep.tel; }, e => { if (!e || e.code !== 'cancelado') aviso('Não consegui abrir essa foto neste celular. Tire uma foto na hora pela câmera ou escolha outra da galeria (de preferência um print ou uma foto do WhatsApp).'); }); t.value = '';
});
// Vitrine: redesenha o formulário sem perder o ponto da tela
function vtRedesenha() { const y = window.scrollY; render(); window.scrollTo(0, y); }
['input', 'change'].forEach(tipo => document.addEventListener(tipo, e => {
  if (TELA !== 'donovitform' || !UIp.vform) return; const X = UIp.vform, t = e.target;
  if (t.dataset.vt) { X[t.dataset.vt] = t.value; vtPrev(); return; }
  if (tipo !== 'change') { if (t.dataset.vf === 'q') { UIp.vf.q = t.value; const box = $('vt-grupos'); if (box) box.innerHTML = vtListaGrupos(); } return; }
  if (t.dataset.vf) { UIp.vf[t.dataset.vf] = t.value; if (t.dataset.vf === 'reg') { UIp.vf.uf = ''; UIp.vf.cidade = ''; } if (t.dataset.vf === 'uf') UIp.vf.cidade = ''; if (t.dataset.vf !== 'q') vtRedesenha(); return; }
  if (t.dataset.vtp) { t.checked ? X.para.add(t.dataset.vtp) : X.para.delete(t.dataset.vtp); if (!t.checked) X.obrig[t.dataset.vtp] = false; vtRedesenha(); return; }
  if (t.dataset.vto) { X.obrig[t.dataset.vto] = t.checked; vtPrev(); return; }
  if (t.dataset.vtg) { t.checked ? X.sel.add(t.dataset.vtg) : X.sel.delete(t.dataset.vtg); const box = $('vt-grupos'); if (box) box.innerHTML = vtListaGrupos(); return; }
  if (t.hasAttribute('data-vtarq')) { const f = t.files && t.files[0]; t.value = ''; if (!f) return; X.merr = 'Preparando…'; vtRedesenha();
    vtLerMidia(f).then(m => { X.midia = m; X.tirou = true; X.merr = ''; if (X.url) URL.revokeObjectURL(X.url); X.url = null; if (m.w && m.h > m.w * 1.3) X.formato = 'cheia'; vtRedesenha(); },
      err => { X.merr = err.message; vtRedesenha(); }); }
}));
['input', 'change'].forEach(tipo => document.addEventListener(tipo, e => {
  const el = e.target.closest && e.target.closest('[data-gf]'); if (!el || TELA !== 'donogrupos') return;
  UIp.gf = UIp.gf && !Array.isArray(UIp.gf.reg) ? UIp.gf : gfNovo(); UIp.gf[el.dataset.gf] = el.value; if (el.dataset.gf === 'reg') { UIp.gf.uf = ''; UIp.gf.cidade = ''; } if (el.dataset.gf === 'uf') UIp.gf.cidade = '';
  if (el.dataset.gf === 'q') { const box = $('gf-lista'); if (box) box.innerHTML = listaGruposHTML(); } else if (tipo === 'change') render();
}));
// colou o código do convite: busca a pelada na hora, sem precisar tocar em "Buscar pelada" (aceita também o link inteiro do convite)
document.addEventListener('paste', e => { if (!e.target || e.target.id !== 'cod') return;
  const x = extrairCodigo((e.clipboardData && e.clipboardData.getData('text')) || ''); if (!x) return;
  e.preventDefault(); e.target.value = x; buscarCodigo(x); });
document.addEventListener('input', e => {
  if (TELA !== 'donolista' || !e.target.hasAttribute || !e.target.hasAttribute('data-dlq')) return; UIp.dlq = e.target.value; const box = $('dl-lista'); if (box) box.innerHTML = listaDonoHTML(); });
document.addEventListener('input', e => {
  const el = e.target.closest && e.target.closest('[data-sim]'); if (!el || TELA !== 'donoreps') return;
  UIp.sim = UIp.sim || { ...SIM0 }; UIp.sim[el.dataset.sim] = el.value; UIp.simMexido = true; const box = $('sim-res'); if (box) box.innerHTML = simResultadoHTML();
});
document.addEventListener('submit', async e => {
  const f = e.target; if (!$('shell').contains(f)) return; e.preventDefault();
  if (OCUPADO) return;
  const val = id => ($(id).value || '').trim();
  if (f.id === 'f-login') { if (!val('l-email') || !val('l-senha')) { aviso('Preencha e-mail e senha.'); return; } OCUPADO = true; try { await B.login(val('l-email'), $('l-senha').value); } catch (err) { aviso(msgErro(err)); } OCUPADO = false; }
  if (f.id === 'f-criar') { if (!val('c-nome2') || !val('c-email') || !$('c-senha').value) { aviso('Preencha nome, e-mail e senha.'); return; } OCUPADO = true; try { await B.cadastrar(val('c-nome2'), val('c-email'), $('c-senha').value); } catch (err) { aviso(msgErro(err)); } OCUPADO = false; }
  if (f.id === 'f-rep') { const nome = val('r-nome'), codigo = (val('r-codigo') || nome.split(' ')[0] + numBR(val('r-pct'))).toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '');
    const dados = { id: f.dataset.id || '', nome, codigo, pct: numBR(val('r-pct')), meses: Number(val('r-meses') || 0), pix: val('r-pix'), email: val('r-email').toLowerCase(), doc: val('r-doc').replace(/\D/g, ''), dia: Number(($('r-dia') || {}).value || 10), whats: val('r-whats').replace(/\D/g, ''), contato: '', obs: val('r-obs'), ativo: $('r-ativo').checked };
    if (!nome) { aviso('Coloque o nome.'); return; } if (codigo.length < 4) { aviso('O código precisa de pelo menos 4 letras ou números.'); return; }
    if (dados.doc && dados.doc.length !== 11 && dados.doc.length !== 14) { aviso('CPF ou CNPJ incompleto.'); return; }
    if (dados.whats && (dados.whats.length < 10 || dados.whats.length > 13)) { aviso('Confira o WhatsApp: DDD e número.'); return; }
    if (!(dados.pct >= 0 && dados.pct <= 100)) { aviso('A comissão vai de 0 a 100%.'); return; } if (!(dados.meses >= 0 && dados.meses <= 120)) { aviso('O prazo vai de 0 a 120 meses.'); return; }
    OCUPADO = true;
    if (MOCK) dados.valor = Math.round(contaSim(simDe(UIp.simMock), dados.pct).c * 100) / 100;
    try { if (MOCK) { const M = UIp.repsMock; if (M.some(x => x.codigo === codigo && x.id !== dados.id)) throw new Error('Esse código já é de outro representante.');
        const i = M.findIndex(x => x.id === dados.id); if (i >= 0) M[i] = { ...M[i], ...dados }; else M.push({ ...dados, id: 'r' + Date.now(), grupos: 0 }); }
      else await notasServidor('rep-salvar', dados);
      UIp.reps.editar = null; UIp.parcOk = undefined; aviso('Representante salvo.'); await carregarReps(); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); }
    OCUPADO = false; return; }
  if (f.id === 'f-parc') { const whats = val('pc-whats').replace(/\D/g, ''); if (whats && (whats.length < 10 || whats.length > 13)) { aviso('Confira o WhatsApp: DDD e número.'); return; }
    OCUPADO = true; try { await parceiroServidor('dados', { pix: val('pc-pix'), whats }); aviso('Dados salvos.'); await carregarParceiro(); } catch (err) { registrarErro(err, 'acao'); aviso(err.message); } OCUPADO = false; return; }
  if (f.id === 'f-tomador') { const doc = val('t-doc').replace(/\D/g, '');
    if (!val('t-nome')) { aviso('Coloque o nome completo.'); return; } if (doc.length !== 11 && doc.length !== 14) { aviso('CPF ou CNPJ incompleto.'); return; }
    OCUPADO = true; try { await notasServidor('tomador', { gid: f.dataset.gid, nome: val('t-nome'), doc, email: val('t-email') }); aviso('Dados salvos.'); OCUPADO = false; carregarNotas(); } catch (err) { OCUPADO = false; aviso(err.message); } return; }
  if (f.id === 'f-perfil') {
    if (!val('p-nome')) { aviso('Coloque seu nome.'); return; }
    if (!val('p-cidade') || !$('p-uf').value) { aviso('Diga sua cidade e seu estado.'); return; }
    const pos = UIp.pos || (PERFIL && PERFIL.pos) || 'MEI';
    const nasc = ($('p-nasc') || {}).value || '', niver = nasc ? nasc.slice(5, 10) : null;
    if (!nasc) { aviso('Coloque sua data de nascimento.'); const c = $('p-nasc'); if (c) { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); c.focus(); } return; }
    OCUPADO = true;
    const foto = UIp.foto !== undefined ? UIp.foto : ((PERFIL && PERFIL.foto) || null);
    // lê tudo ANTES de salvar: ao salvar, a tela pode ser redesenhada e os campos somem (erro "$(id).value" de null)
    const nome = val('p-nome'), apelido = val('p-ap'), tel = val('p-tel'), cidade = val('p-cidade'), uf = $('p-uf').value, compartilharNota = !!($('p-compnota') || { checked: true }).checked;
    try { await B.set('users/' + EU.uid, { nasc, niver, nome, apelido, tel, pos, foto, cidade, uf, email: EU.email || '', compartilharNota }, { merge: true }); PERFIL = { ...(PERFIL || {}), nasc, niver, nome, apelido, tel, pos, foto, cidade, uf }; UIp.pcid = UIp.puf = undefined;
      await Promise.all(Object.keys(GRUPOS).map(g => B.set(`grupos/${g}/membros/${EU.uid}`, { nome, apelido, tel, pos, foto, niver }, { merge: true }).catch(e => console.warn(e))));
      UIp.foto = undefined; OCUPADO = false; await depoisDoLogin(); }
    catch (err) { aviso(msgErro(err)); OCUPADO = false; }
    return;
  }
  if (f.id === 'f-codigo') buscarCodigo(val('cod'));
});

/* ================= Só pelo app das lojas =================
   appConfig/loja { soApp, apple, play }: com soApp ligado (Painel do dono, 2 toques), o app NÃO abre no navegador
   (celular ou computador): aparece só "Baixe o Pelota FC" com o botão da loja. O app das lojas (NATIVO) abre normal.
   Todos leem este documento, mesmo sem login (firestore.rules). Prévia: ?mock=1&soapp=1 */
const PLAY_URL = 'https://play.google.com/store/apps/details?id=br.com.pelotafc.app';
const APPLE_URL = 'https://apps.apple.com/br/app/pelota-fc/id6843783345';
window.LOJA_CFG = {};
function telaSoLoja(L) {
  const q = new URLSearchParams(BUSCA_INICIAL), ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
  const play = L.play || PLAY_URL, apple = L.apple || APPLE_URL;
  const bt = (url, txt, cls) => url ? `<a class="btn block${cls ? ' ' + cls : ''}" href="${escH(url)}" rel="noopener">${txt}</a>` : `<span class="btn block" aria-disabled="true" style="opacity:.6">${txt.replace(/^(Abrir ou baixar|Baixar)/, 'Em breve')}</span>`;
  const cod = (q.get('c') || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
  const extra = q.get('mp') === 'ok' ? '<div class="banner"><span>✅ Mercado Pago conectado. Volte para o app Pelota FC no celular para conferir.</span></div>'
    : '';
  // Convite (?c=) ou resposta de presença (?c=&p=&r=): o navegador ainda não consegue abrir o app já instalado
  // (só com os links do site na versão 1.1). Por isso a página separa quem já tem o app de quem ainda não tem.
  const COD = escH(cod.toUpperCase()), resp = !!q.get('p');
  const cx = h => `<div class="banner" style="display:grid;gap:10px;margin:0;padding:14px;font-size:15px;line-height:1.45;justify-content:stretch">${h}</div>`;
  const passos = android || ios ? '' : resp ? '<span>Abra o <b>Pelota FC</b> no seu celular, entre na sua pelada e toque em <b>Vou</b> ou <b>Não vou</b>.</span>'
    : `<span>Abra o <b>Pelota FC</b> no seu celular, toque em <b>Entrar com código</b> e use <b style="letter-spacing:.06em">${COD}</b>.</span>`;
  const convite = cod && q.get('mp') !== 'ok';
  const jaTem = convite ? cx(`<b style="font-size:17px">Já tem o app?</b>${passos}${android || ios ? abrirAppBotao(COD, resp) : ''}`) : '';
  const botoes = android ? bt(play, convite ? 'Baixar na Google Play' : 'Abrir ou baixar na Google Play', convite ? '' : 'primary')
    : ios ? bt(apple, convite ? 'Baixar na App Store' : 'Abrir ou baixar na App Store', convite ? '' : 'primary')
    : bt(play, 'Baixar na Google Play (Android)', 'primary') + bt(apple, 'Baixar na App Store (iPhone)');
  window.SO_LOJA = true; mostrarCasca(true); $('shell').dataset.tela = 'soloja';
  $('shell').innerHTML = `<div class="ob-in" style="display:grid;gap:14px;align-content:start;min-height:0;height:auto"><div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div>
    <p>${convite ? (resp ? 'Sua pelada está esperando a sua resposta no app.' : 'Você recebeu um convite para uma pelada!') : android || ios ? 'O Pelota FC agora é um app de celular. Toque no botão para abrir o app ou baixar na loja. É grátis.' : 'O Pelota FC é um app de celular e não abre pelo computador. Baixe no seu celular: é grátis.'}</p></div>
    ${extra}${convite && (android || ios) ? cx(abrirAppBotao(COD, false)) : convite ? jaTem + cx(`<b style="font-size:17px">Ainda não tem?</b><span>Baixe grátis, crie sua conta e use o código <b style="letter-spacing:.06em">${COD}</b> em <b>Entrar com código</b>.</span>${botoes}`) : `<div style="display:grid;gap:10px;align-content:start">${botoes}</div>`}
    <p class="sub" style="text-align:center;margin:0"><a style="color:inherit" href="/">Conhecer o Pelota FC</a> · <a style="color:inherit" href="/privacidade.html">Privacidade</a> · <a style="color:inherit" href="/termos.html">Termos</a></p></div>`;
}

/* Obrigar a atualizar (decisão do Felipe, 21/12/2026): com appConfig/loja.minVer (ex.: "1.1"), o app da loja mais velho
   que isso mostra só esta tela, com o botão da loja. Liga/desliga: Painel do dono → Visão geral → "Obrigar a atualizar".
   Prévia: ?mock=1&atualize=1 */
function telaAtualize(L) {
  const ua = navigator.userAgent || '', ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  const url = ios ? (L.apple || APPLE_URL) : (L.play || PLAY_URL);
  window.SO_LOJA = true; mostrarCasca(true); $('shell').dataset.tela = 'atualize';
  $('shell').innerHTML = `<div class="ob-in" style="display:grid;gap:14px;align-content:start;min-height:0;height:auto"><div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div>
    <p>Saiu uma versão nova do Pelota FC. Atualize o app na loja para continuar usando. Seus grupos e seus dados continuam iguais.</p></div>
    <a class="btn block primary" href="${escH(url)}" rel="noopener">${ios ? 'Atualizar na App Store' : 'Atualizar na Google Play'}</a>
    <p class="sub" style="text-align:center;margin:0">Depois de atualizar, abra o Pelota FC de novo.</p></div>`;
}

/* ================= Início ================= */
(async () => {
  mostrarCasca(true); render();
  try { B = MOCK ? backendMock() : await backendReal(); }
  catch (e) { console.error(e); $('shell').innerHTML = `<div class="ob-in"><div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div><p>Não foi possível conectar. Verifique a internet e abra o app de novo.</p></div></div>`; return; }
  try { const A = NATIVO() && window.Capacitor.Plugins && window.Capacitor.Plugins.App; if (A) APP_VER = String((await A.getInfo()).version || ''); } catch (e) { console.warn(e); }
  if (MOCK) { const q0 = new URLSearchParams(BUSCA_INICIAL); APP_VER = q0.get('appver') || '';
    if (q0.has('atualize')) { telaAtualize({}); return; }
    if (q0.has('soapp')) { window.LOJA_CFG = { soApp: true }; telaSoLoja(window.LOJA_CFG); return; } }
  else { try { window.LOJA_CFG = (await B.get('appConfig/loja')) || {}; } catch (e) { window.LOJA_CFG = {}; }
    if (window.LOJA_CFG.minVer && NATIVO() && APP_VER && !verMin(APP_VER, window.LOJA_CFG.minVer)) { telaAtualize(window.LOJA_CFG); return; }
    if (window.LOJA_CFG.soApp && !NATIVO()) { telaSoLoja(window.LOJA_CFG); return; } }
  B.onAuth(async u => {
    const antes = EU && EU.uid;
    EU = u;
    if (!u) { if (ABERTO || antes) { window.pararPelada(); if (unsubGrupo) unsubGrupo(); if (unsubPerfil) unsubPerfil(); ABERTO = null; PERFIL = null; GRUPOS = {}; } if (UNSUB_ATL) { UNSUB_ATL(); UNSUB_ATL = null; ATLETA = null; } if (UNSUB_NG) { UNSUB_NG(); UNSUB_NG = null; NGERAL = null; } if (UNSUB_DUV) { UNSUB_DUV(); UNSUB_DUV = null; } if (UNSUB_DUV_DONO) { UNSUB_DUV_DONO(); UNSUB_DUV_DONO = null; DUV_DONO = null; } INTRO_VISTA = false; ir(respGuardada() ? 'login' : 'boas'); return; }
    if (antes === u.uid) return;
    enviarFilaErros();
    ir('carregando'); await depoisDoLogin();
    if (ABRIR === 'dono') { ABRIR = null; history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); aviso('Verificando o acesso ao painel…'); notasServidor('acesso').then(() => { ls.set('pelota.dono.' + EU.uid, '1'); UIp.notasOk = true; ir('dono'); carregarPainel(); }, e => alert(e && e.status === 403 ? 'A conta ' + (EU.email || '(sem e-mail)') + ' não está cadastrada como dona do app. Entre com o e-mail cadastrado ou cadastre este e-mail.' : 'Não consegui verificar: ' + ((e && e.message) || 'erro'))); }
    if (ABRIR === 'suporte') { ABRIR = null; history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); notasServidor('acesso').then(() => { UIp.notasOk = true; ouvirDuvidasDono(); ir('donosuporte'); }, () => { }); }
    if (ABRIR === 'duvida') { ABRIR = null; const g = new URLSearchParams(location.search).get('g'); history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); if (g && GRUPOS[g]) abrirGrupo(g, { sup: true }); }
    if (ABRIR === 'pagar') { ABRIR = null; const g = new URLSearchParams(location.search).get('g'); history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); if (g && GRUPOS[g]) abrirGrupo(g, { pagar: true }); }
    if (ABRIR === 'grupo') { ABRIR = null; const q = new URLSearchParams(location.search), g = q.get('g'); history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); // tocou num aviso: abre o assunto dele
      if (g && GRUPOS[g]) abrirGrupo(g, { ver: q.get('v') || 'jogo', i: q.get('i') || '' }); else aviso('Você não está mais neste grupo.'); }
    if (ABRIR === 'erros') { ABRIR = null; history.replaceState(null, '', location.pathname + (MOCK ? '?mock=1' : '')); notasServidor('acesso').then(() => { ir('donoerros'); carregarErros(); }, () => { }); }
  });
})();

// Se o navegador devolver a página da memória (voltar/reabrir), recarrega para começar do início.
window.addEventListener('pageshow', e => { if (e.persisted) location.reload(); });

// Voltou ao app depois de muito tempo parado (ou o celular "acordou" o app guardado na memória):
// recomeça em "Minhas peladas", como se tivesse aberto agora.
(() => {
  const PARADO_MS = 30 * 60 * 1000;
  let saiuEm = null;
  const voltarAoInicio = () => {
    if (!EU || saiuEm == null || Date.now() - saiuEm < PARADO_MS) return;
    saiuEm = null;
    const sh = document.getElementById('sheet'); if (sh) sh.innerHTML = '';
    DEMO = null; if (ABERTO) window.voltarGrupos(); else if (TELA !== 'minhas' && TELA !== 'perfil') ir('minhas');
    window.scrollTo(0, 0);
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) saiuEm = Date.now(); else voltarAoInicio(); });
  window.addEventListener('pagehide', () => { saiuEm = Date.now(); });
  window.addEventListener('pageshow', e => { if (e.persisted) voltarAoInicio(); });
})();
