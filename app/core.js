/* Android/Chrome antigos (ex.: Chrome 90 no app da loja) não têm roundRect no canvas: desenha o retângulo arredondado à mão (usado nas artes). */
if(typeof CanvasRenderingContext2D!=='undefined'&&!CanvasRenderingContext2D.prototype.roundRect){CanvasRenderingContext2D.prototype.roundRect=function(x,y,w,h,r){
  let a=Array.isArray(r)?r:[r==null?0:r];a=a.map(v=>typeof v==='number'?v:((v&&v.x)||0));
  const [tl,tr,br,bl]=a.length===1?[a[0],a[0],a[0],a[0]]:a.length===2?[a[0],a[1],a[0],a[1]]:a.length===3?[a[0],a[1],a[2],a[1]]:a;
  const m=Math.min(Math.abs(w),Math.abs(h))/2,c=v=>Math.max(0,Math.min(v,m));const q=[c(tl),c(tr),c(br),c(bl)];
  if(w<0){x+=w;w=-w}if(h<0){y+=h;h=-h}
  this.moveTo(x+q[0],y);this.lineTo(x+w-q[1],y);this.arcTo(x+w,y,x+w,y+q[1],q[1]);this.lineTo(x+w,y+h-q[2]);this.arcTo(x+w,y+h,x+w-q[2],y+h,q[2]);
  this.lineTo(x+q[3],y+h);this.arcTo(x,y+h,x,y+h-q[3],q[3]);this.lineTo(x,y+q[0]);this.arcTo(x,y,x+q[0],y,q[0]);this.closePath();return this}}
/* ---------- constantes ---------- */
const POS={GOL:'Goleiro',ZAG:'Zagueiro',LAT:'Lateral',VOL:'Volante',MEI:'Meio-campo',ATA:'Atacante'};
const LINHA=['ZAG','LAT','VOL','MEI','ATA'],SETOR={ZAG:'def',LAT:'def',VOL:'meio',MEI:'meio',ATA:'atq'};
const CRIT={
  linha:[['tec','Técnica','Domínio e drible'],['fis','Físico','Velocidade e fôlego'],['pas','Passe','Certeiro e criativo'],['fin','Finalização','Chuta bem e faz gol'],['mar','Defesa','Marca, desarma e volta']],
  GOL:[['ref','Reflexo','Defesas difíceis'],['posi','Posicionamento','Sabe onde ficar'],['sai','Saída do gol','Cruzamentos e 1 contra 1'],['rep','Reposição','Põe a bola em jogo bem'],['com','Comunicação','Orienta a defesa']]
};
const DIAS=['Domingo','Segunda','Terça','Quarta','Quinta','Sexta','Sábado'];
const DIAS3=['DOM','SEG','TER','QUA','QUI','SEX','SÁB'];
const UFS=['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const CORES=[{n:'Laranja',c:'#E8742A',e:'🟠'},{n:'Azul',c:'#2F6FD0',e:'🔵'},{n:'Branco',c:'#F4F4F0',e:'⚪'},{n:'Preto',c:'#22262A',e:'⚫'},{n:'Verde',c:'#2E9E4F',e:'🟢'},{n:'Vermelho',c:'#D23B32',e:'🔴'},{n:'Amarelo',c:'#F2C12E',e:'🟡'},{n:'Roxo',c:'#7E57C2',e:'🟣'},{n:'Marrom',c:'#8B5A2B',e:'🟤'},{n:'Cinza',c:'#8A8F98',e:'🔘'},{n:'Rosa',c:'#E85D9B',e:'🩷'},{n:'Celeste',c:'#5BB8E8',e:'🩵'},{n:'Vinho',c:'#7B1E3A',e:'🍷'},{n:'Turquesa',c:'#16A6A0',e:'🌊'},{n:'Dourado',c:'#C9A227',e:'⭐'},{n:'Limão',c:'#A8C43A',e:'🍋'}];
// os times se chamam Time 1, Time 2…; a cor é só para diferenciar na tela, então as mensagens usam ⚽ e não a bolinha da cor
CORES.forEach(c=>{c.e='⚽'});
const MAX_TIMES=CORES.length;
const AVISOS={
  convocacao:{n:'Convocação',d:'Chama a galera para confirmar presença na pelada'},
  cobrar:{n:'Cobrar respostas',d:'Cobra quem ainda não disse se vai ou não'},
  lista:{n:'Lista de presença',d:'Mostra quem vai, quem está na espera e quem falta'},
  times:{n:'Times sorteados',d:'Escalação de cada time'},
  resultado:{n:'Resultado e prêmios',d:'Craque, artilheiro, garçom e goleiro'},
  pagamento:{n:'Cobrança',d:'Cobra quem está devendo mensalidade ou diária'},
  outro:{n:'Outra mensagem',d:'Título e texto do seu jeito'}
};
// a Agenda guarda só o que depende de dia e hora; times e resultado viram alerta "Repassar no WhatsApp" quando acontecem
const AGENDA_OK=['convocacao','cobrar','lista','pagamento','outro'];
const avN=a=>a.tipo==='outro'?(a.titulo||'Outra mensagem'):(AVISOS[a.tipo]?.n||a.tipo);
const avD=a=>a.tipo==='outro'?String(a.texto||'').replace(/\s+/g,' ').slice(0,60):(AVISOS[a.tipo]?.d||'');
const NOTIF={
  confirmou:{n:'Alguém confirmou',d:'"Fulano confirmou presença"',def:true},
  desistiu:{n:'Alguém desistiu',d:'Estava confirmado e saiu da lista',def:true},
  naoVai:{n:'Alguém recusou',d:'Respondeu que não vai',def:false},
  pedido:{n:'Pedido de vaga',d:'Diarista ou alguém da espera pedindo para jogar',def:true},
  espera:{n:'Foi para a espera',d:'Confirmou com a lista já cheia',def:true},
  subiu:{n:'Abriu vaga',d:'Alguém saiu da espera e entrou na lista',def:true},
  cheia:{n:'Lista completa',d:'Todas as vagas da linha preenchidas',def:true},
  posicao:{n:'Troca de posição',d:'Jogador mudou a própria posição no grupo',def:true},
  aviso:{n:'Hora de mandar mensagem',d:'Os avisos programados na aba Avisos',def:true}
};
const DEF_CFG={nivelPublico:false,nome:'Pelada de Sábado',dia:6,hora:'08:00',local:'',times:3,porTime:5,mensal:80,diaria:20,pix:'',link:'',restr:[]};
const ICON={
  jogo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 4.5h-5L8 10z"/><path d="M12 3v4M21 10l-5 0M3 10h5M7 20l2.5-5.5M17 20l-2.5-5.5"/></svg>',
  elenco:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M8 3l-5 3 2 4 2-1v12h10V9l2 1 2-4-5-3c0 2-2 3-4 3S8 5 8 3z"/></svg>',
  avisos:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M12 13v3l2 1"/></svg>',
  convidar:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/><path d="M19 8v6M16 11h6"/></svg>',
  bell:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6 16V11a6 6 0 1 1 12 0v5l2 2H4z"/><path d="M10 21h4"/></svg>',
  ranking:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8"/></svg>',
  caixa:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M16 15h2"/></svg>',
  cfg:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
};

/* ---------- estado ---------- */
let S={config:null,jog:{},pel:{},caixa:{},avisos:{},feed:null,pres:{},locais:{},mural:null,membros:{},votos:{},avals:{}};
let REAL=null;               // estado real guardado enquanto a demonstração está aberta
let dl=null, ARTS=[], REAL_ID=null, MSG_ORIG='';
let db=null, isAdmin=false, demo=false, ready=false, loaded=0;
let UI={tab:'jogo',sub:'presenca',filtro:'todos',busca:'',rk:'nota',ano:new Date().getFullYear(),mes:null,sel:null,confirmEnd:false,showHist:false};
try{const t=localStorage.getItem('pelada.tab');if(t)UI.tab=t}catch(e){}
const pending={}, timers={}, queues={};
const COL={jogadores:'jog',peladas:'pel',caixa:'caixa',avisos:'avisos',presencas:'pres',locais:'locais',membros:'membros',votos:'votos',avaliacoes:'avals',respExtras:'resp'};
let myId=null;
const ADM=()=>demo?!UI.comoJogador:isAdmin;

/* ---------- utilidades ---------- */
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN=n=>n==null||isNaN(n)?'–':(Math.round(n*10)/10).toFixed(1).replace('.',',');
const BRL=v=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(v||0);
const uid=p=>p+'_'+Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-3);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parseD=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const dLong=s=>{const d=parseD(s);return DIAS[d.getDay()]+', '+pad(d.getDate())+'/'+pad(d.getMonth()+1)};
const dShort=s=>{const d=parseD(s);return DIAS3[d.getDay()]+' '+pad(d.getDate())+'/'+pad(d.getMonth()+1)};
const cfg=()=>Object.assign({},DEF_CFG,{nome:(GRUPO&&GRUPO.nome)||DEF_CFG.nome},S.config||{}); // enquanto carrega, usa o nome do grupo aberto (nunca o padrão)
let POS_IDX=null;
function posIdx(){if(!POS_IDX){POS_IDX={};for(const d of Object.values(S.pres||{}))if(d&&d.jogador&&d.pos)POS_IDX[d.jogador]=d.pos}return POS_IDX}
const J=id=>{const j=S.jog[id];if(!j)return{nome:'(removido)',pos:'MEI'};const o=posIdx()[id];return o&&o!==j.pos?{...j,pos:o,pos2:j.pos2===o?'':j.pos2}:j};
const nm=id=>{const j=J(id);return j.apelido||j.nome};
const initials=s=>String(s||'?').trim().split(/\s+/).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const sum=a=>a.reduce((x,y)=>x+y,0);
const isPlain=o=>o&&typeof o==='object'&&!Array.isArray(o);
function merge(a,b){const o=isPlain(a)?{...a}:{};for(const k in b){o[k]=isPlain(b[k])&&isPlain(o[k])?merge(o[k],b[k]):b[k]}return o}
function toast(m){const t=document.getElementById('toast');t.textContent=m;t.hidden=true;void t.offsetWidth;t.hidden=false;t.onclick=()=>{t.hidden=true};clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,Math.min(9000,Math.max(3500,String(m).length*70)))}

/* ---------- gravação ---------- */
function slotGet(path){const[c,id]=path.split('/');return c==='config'?S.config:c==='eventos'?S.feed:(S[COL[c]]||{})[id]}
function slotSet(path,v){const[c,id]=path.split('/');if(c==='config')S.config=v;else if(c==='eventos')S.feed=v;else{const k=COL[c];S[k]=S[k]||{};if(v==null)delete S[k][id];else S[k][id]=v}}
let GRAVANDO=0; // gravações a caminho do banco: com alguma pendente o app não recarrega sozinho
function chain(path,fn){GRAVANDO++;queues[path]=(queues[path]||Promise.resolve()).then(fn).catch(e=>writeErr(e,path)).finally(()=>{GRAVANDO--});return queues[path]}
window.temGravacao=()=>GRAVANDO>0||Object.keys(pending).length>0;
function writeErr(e,path){console.warn(e);if(e&&e.code==='permission-denied'&&String(path||'').startsWith('votos/')){toast(ADM()?'Seu voto não foi salvo: as regras do Firebase precisam ser atualizadas.':'Seu voto não foi salvo. Avise o administrador para liberar a votação no app.');return}toast(e&&(e.code==='invalid_argument'||e.code==='permission-denied')?(ADM()?'Não foi possível salvar. Verifique a conexão.':'Só o administrador pode alterar isso.'):e&&e.code==='quota_exceeded'?'O banco da pelada encheu. Apague registros antigos.':'Não foi possível salvar. Tente de novo.')}
function put(path,data){slotSet(path,data);render();if(demo||!db)return;delete pending[path];const d0=db;return chain(path,()=>d0.doc(path).set(data))}
function del(path){slotSet(path,null);render();if(demo||!db)return;const d0=db;return chain(path,()=>d0.doc(path).delete())}
function patch(path,part){
  slotSet(path,merge(slotGet(path),part));render();
  if(demo||!db)return;
  pending[path]=merge(pending[path],part);
  clearTimeout(timers[path]);
  const d0=db;timers[path]=setTimeout(()=>{const p=pending[path];delete pending[path];if(p)chain(path,()=>d0.doc(path).update(p))},450);
}
/* troca campos inteiros (sem mesclar mapas): para tirar alguém de um mapa, como descontos */
function troca(path,part){slotSet(path,{...(slotGet(path)||{}),...part});render();if(demo||!db)return;if(pending[path])for(const k in part)delete pending[path][k];const d0=db;return chain(path,()=>{const r=d0.doc(path);return r.replace?r.replace(part):r.update(part)})}
function withPending(colName,map){for(const p in pending){const[c,id]=p.split('/');if(c===colName&&map[id])map[id]=merge(map[id],pending[p])}return map}

/* ---------- regras do jogo ---------- */
function critKey(pos){return pos==='GOL'?CRIT.GOL:CRIT.linha}
/* avaliação do jogador na escala de 0 a 100 (como no FIFA); a nota do jogo continua de 0 a 10 */
const ovr=n=>Math.round((Number(n)||0)*10);
/* quem pode ver a avaliação de um jogador: administradores sempre; os jogadores só depois que ele passou
   por uma avaliação completa da galera (e se a opção "Mostrar avaliações" estiver ligada nos Ajustes) */
function podeVerAval(id){if(ADM())return true;if(cfg().mostrarAval===false)return false;return!!(J(id)||{}).critGalera}
function ovrTxt(id){return podeVerAval(id)?String(ovr(notaAtual(id))):'—'}
const semAvaliacao=id=>{const j=J(id)||{};return!!j.semNota&&!j.critGalera};
// nome padrão do time: Time 1, Time 2, Time 3… (as cores servem só para diferenciar na tela); o nome personalizado do grupo vence
function nomePadrao(cor){return'Time '+(Number(cor)+1)}
function nomeTime(cor){const v=((cfg().nomesTimes||[])[cor]||'').trim();return v||nomePadrao(cor)}
/* evento livre: sem cobrança e sem dia fixo; o administrador marca cada pelada na data que quiser.
   Sem mensalista nem diarista: todo mundo confirma direto e quem passa das vagas vai para a espera.
   O grupo nunca é apagado: ao encerrar uma pelada ela vai para o histórico e o grupo segue para os próximos eventos. */
const EV=()=>!!cfg().evento;
/* caixa ligado/desligado é separado do tipo de pelada (padrão: fixa usa, evento livre não) */
const CX=()=>{const c=cfg();return c.usarCaixa!=null?!!c.usarCaixa:!c.evento};
const ehDiarista=id=>!EV()&&J(id).tipo==='diarista';
const pagaPorJogo=id=>!EV()&&J(id).tipo==='diarista';
/* quem paga numa pelada: na fixa, só diarista; no evento livre, todo mundo que joga, se a pelada tiver valor */
/* "por atleta": evento livre ou evento extra numa pelada fixa (aí mensalista também paga) */
function PA(p){return EV()||!!(p&&p.extra)}
function pagaBase(p,id){return PA(p)?true:pagaPorJogo(id)}
function pagaEm(p,id){return pagaBase(p,id)&&precoDP(p)>0}
/* descontos por atleta: {pct:.25|.5} desconto, {v:10} valor combinado, {isento:true} */
function descDe(p,id){return((p&&p.descontos)||{})[id]||null}
function aberto(p){return!!(p&&p.dividir&&p.precoDiaria==null)}
function baseDivisao(p){let tot=Number(p.dividir)||0,w=0;for(const id of jogaramV(p).filter(id=>pagaBase(p,id))){const d=descDe(p,id);if(d&&d.isento)continue;if(d&&Number(d.v)>0){tot-=Number(d.v);continue}w+=1-(Number(d&&d.pct)||0)}return w>0?Math.max(0,Math.ceil(tot/w*100)/100):0}
function valorDe(p,id){const d=descDe(p,id);if(d&&d.isento)return 0;if(d&&Number(d.v)>0)return Number(d.v);return Math.round(precoDP(p)*(1-(Number(d&&d.pct)||0))*100)/100}
function descTxt(d){return!d?'':d.isento?'Isento':Number(d.v)>0?'Valor combinado '+BRL(d.v):d.pct?Math.round(d.pct*100)+'% de desconto':''}
function valorTxt(p){const v=precoDP(p);if(aberto(p))return BRL(p.dividir)+' dividido'+(v>0?' · hoje dá ~'+BRL(v)+' por atleta':'');return v>0?(PA(p)?BRL(v)+' por atleta':'Diária '+BRL(v)+' para diaristas'):''}
const tipoTxt=id=>EV()?'Participante':J(id).tipo==='diarista'?'Diarista':'Mensalista';
// peso de cada critério na nota, conforme a posição (como no FIFA)
const PESOS={ZAG:{tec:.15,fis:.20,pas:.15,fin:.10,mar:.40},LAT:{tec:.20,fis:.20,pas:.20,fin:.10,mar:.30},VOL:{tec:.10,fis:.20,pas:.30,fin:.10,mar:.30},MEI:{tec:.25,fis:.20,pas:.30,fin:.15,mar:.10},ATA:{tec:.25,fis:.20,pas:.10,fin:.35,mar:.10}};
const pesoDe=(pos,c,n)=>(PESOS[pos]||{})[c]??1/n;
function notaInicial(j){const g=j.critGalera||{},cr=critKey(j.pos);return sum(cr.map(([c])=>Number(g[c]??j.crit?.[c]??3)*pesoDe(j.pos,c,cr.length)))*2}
function encerradas(){return Object.entries(S.pel).filter(([,p])=>p.status==='encerrada').sort((a,b)=>b[1].data.localeCompare(a[1].data))}
let NOTA_CACHE=null;
/* Nota do jogador (0 a 10)
   - Nota do jogo: média das estrelas recebidas × 2 (precisa de pelo menos 2 votos).
   - Usa as últimas 10 peladas com nota, a mais recente pesa 1,0 e cada anterior pesa 10% menos (0,9; 0,81…).
   - Nota inicial do cadastro (sem avaliação geral): começa valendo como 3 peladas e perde meio ponto de peso
     a cada pelada avaliada; depois de 6 ela não conta mais.
   - Avaliação geral do elenco (decisão do Felipe, 20/12/2026): no dia em que sai vale METADE da nota com 6 votos
     ou mais; com menos votos vale menos, na proporção (2 votos ≈ 17%, 4 ≈ 33%). Perde 1/6 desse peso a cada
     pelada DEPOIS dela; depois de 6 ela não conta mais. Uma avaliação nova volta a valer. */
const ULTIMAS=10,DECAI=.9;
function historicoNotas(jid){const out=[];
  for(const[pid,p] of Object.entries(S.pel).sort((a,b)=>b[1].data.localeCompare(a[1].data))){if(!p.aval&&p.status!=='encerrada')continue;
    const n=notaJogo(p,pid,jid);if(n!=null)out.push({pid,data:p.data,n});if(out.length>=ULTIMAS)break}
  return out}
/* datas das peladas em que o jogador recebeu nota (último ano): o servidor conta só as dos últimos 6 meses para o peso do grupo na nota geral */
function datasComNota(jid){const lim=new Date(Date.now()-366*864e5).toISOString().slice(0,10),out=[];
  for(const[pid,p] of Object.entries(S.pel)){if(!p.data||p.data<lim||(!p.aval&&p.status!=='encerrada'))continue;if(notaJogo(p,pid,jid)!=null)out.push(p.data)}
  return out.sort().reverse().slice(0,60)}
function pesoInicial(qtd){return Math.max(0,3-.5*qtd)}
/* parte da nota que a avaliação geral vale no dia: 50% com 6 votos ou mais, proporcional abaixo disso (sem o número, 50%) */
function fatorVotos(n){const s=.5*Math.min(1,(n==null?6:Number(n)||0)/6);return s/(1-s)}
function diaDe(t){try{const d=new Date(t);return isNaN(d)?'':d.toISOString().slice(0,10)}catch(e){return ''}}
function notaAtual(id){
  if(!NOTA_CACHE){NOTA_CACHE={};
    for(const jid in S.jog){
      const ini=notaInicial(S.jog[jid]),hs=historicoNotas(jid);const ce=S.jog[jid].critGalera&&S.jog[jid].critEm?diaDe(S.jog[jid].critEm):'',
        antes=ce?hs.filter(x=>(x.data||'')<=ce):[],dep=hs.length-antes.length,
        S0=antes.reduce((a,x,k)=>a+Math.pow(DECAI,k),0)||3,fat=fatorVotos(S.jog[jid].critN);
      let W=ce?S0*fat*Math.max(0,1-dep/6):pesoInicial(hs.length),T=ini*W;
      hs.forEach((x,k)=>{const w=Math.pow(DECAI,k);W+=w;T+=x.n*w});
      NOTA_CACHE[jid]=W?T/W:ini;
    }}
  return NOTA_CACHE[id]??5;
}
function abertas(){return Object.entries(S.pel).filter(([,p])=>p.status!=='encerrada').sort((a,b)=>a[1].data.localeCompare(b[1].data))}
function atual(){const a=abertas();return a.length?a[0]:null}
function ativos(){return Object.entries(S.jog).filter(([,j])=>j.ativo!==false).map(([id])=>id)}
function pidOf(p){return Object.keys(S.pel).find(k=>S.pel[k]===p)}
function respDe(p,pid){
  const resp={...(p.resp||{})};pid=pid||pidOf(p);if(!pid)return resp;
  for(const[u,doc] of Object.entries(S.pres||{})){const j=doc.jogador,r=doc.pel&&doc.pel[pid];if(!j||!r)continue;
    if(!resp[j]||(resp[j].t||0)<(r.t||0))resp[j]={s:r.s,t:r.t,app:true,esp:!!r.esp,via:r.via||null}}
  return resp;
}
function vinculo(jid){return Object.entries(S.pres||{}).find(([,d])=>d.jogador===jid)?.[0]||null}
const vagasCfg=()=>{const c=cfg();return Math.max(2,Number(c.vagas)||(Number(c.times)||2)*(Number(c.porTime)||5))};
function lista(p,pid){
  const c=cfg(),vagas=vagasCfg(),resp=respDe(p,pid);
  const aprov=p.aprov||{},sim=ativos().filter(id=>resp[id]?.s==='sim');
  // liberado: o administrador autorizou depois do pedido
  const lib=id=>(aprov[id]&&aprov[id]>=(resp[id].t||0)-1000)||!!(p.conv||{})[id];
  // precisa de liberação: diarista que confirmou pelo app, ou quem confirmou com a lista cheia
  const precisa=id=>resp[id].esp||(ehDiarista(id)&&resp[id].app);
  const conv=p.conv||{},ok=id=>!precisa(id)||lib(id)||!!conv[id];
  // goleiro no sorteio: só entram tantos goleiros quanto times; o excedente vai para a espera (por ordem de confirmação)
  const golMax=c.golSorteio?Math.max(1,Number(p.nTimes)||Number(c.times)||2):Infinity;
  const gksOk=sim.filter(id=>J(id).pos==='GOL'&&ok(id)).sort((a,b)=>(resp[a].t||0)-(resp[b].t||0)),gks=gksOk.slice(0,golMax),gkExc=gksOk.slice(gks.length);
  const gkAguard=sim.filter(id=>J(id).pos==='GOL'&&!ok(id));
  const line=sim.filter(id=>J(id).pos!=='GOL');
  const key=id=>lib(id)?Math.max(aprov[id],resp[id].t||0):(resp[id].t||0);
  const elig=line.filter(ok).sort((a,b)=>{const ma=lib(a)?1:0,mb=lib(b)?1:0;return ma-mb||key(a)-key(b)});
  const aguard=line.filter(id=>!ok(id)).sort((a,b)=>(resp[a].t||0)-(resp[b].t||0));
  // na espera, mensalista sempre vem antes de diarista (mantendo a ordem de chegada dentro de cada grupo)
  const esp=elig.slice(vagas).concat(gkExc,aguard),ehD=id=>ehDiarista(id)?1:0;
  const espera=esp.map((id,i)=>[id,i]).sort((a,b)=>ehD(a[0])-ehD(b[0])||a[1]-b[1]).map(x=>x[0]);
  return{vagas,gks,escalados:elig.slice(0,vagas),espera,aguardando:aguard.concat(gkAguard),
    nao:ativos().filter(id=>resp[id]?.s==='nao'),
    pend:ativos().filter(id=>!resp[id]||!resp[id].s)};
}
const idsRegra=r=>(r.ids||[r.a,r.b]).filter(Boolean);
const nomesLista=ids=>{const n=ids.map(x=>esc(nm(x)));return n.length>1?n.slice(0,-1).join(', ')+' e '+n[n.length-1]:n.join('')};
function textoRegra(r){const ids=idsRegra(r);return r.tipo==='separar'?(ids.length>2?`<b>${nomesLista(ids)}</b> em times diferentes`:`<b>${esc(nm(ids[0]))}</b> não joga com <b>${esc(nm(ids[1]))}</b>`):(ids.length>2?`<b>${nomesLista(ids)}</b> sempre juntos`:`<b>${esc(nm(ids[0]))}</b> sempre com <b>${esc(nm(ids[1]))}</b>`)}
function posLinha(id){const j=J(id);if(j.pos!=='GOL')return j.pos;return j.pos2&&j.pos2!=='GOL'?j.pos2:'MEI'}
const FOLGA_SORTEIO=4,FOLGA_DESIG=6; // pontos de diferença de força que o sorteio aceita (times iguais / com um time maior)
function sortear(p,T){
  const{escalados,gks}=lista(p),N=notaAtual,noSorteio=!!cfg().golSorteio;
  // padrão: goleiro é extra e não entra no sorteio; o time é formado só pelos jogadores de linha
  // goleiro no sorteio: o time é sorteado só com a linha; depois o melhor goleiro vai para o time mais fraco e o pior para o mais forte
  const gk=noSorteio?gks.slice(0,T).sort((a,b)=>N(b)-N(a)):[];
  /* Sorteio do jeito do dono (20/12/2026): 3/4 de cada time saem no sorteio puro, sem olhar nota (podem cair 2 craques juntos);
     só o último 1/4 é completado pela nota. Com um time maior, o jogador a mais dele também entra pela nota.
     Se nem completando a conta fecha (folga de força), o app joga fora e sorteia tudo de novo. Não olha peladas antigas. */
  const mistura=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a};
  const n=escalados.length,menor=Math.floor(n/T),pelaNota=Math.max(1,Math.round(menor/4));
  const restr=cfg().restr||[],folga=(n%T?FOLGA_DESIG:FOLGA_SORTEIO)/10;
  // quem joga sempre junto entra como um bloco só
  const blocos=[];for(const r of restr){if(r.tipo!=='juntar')continue;let g=new Set(idsRegra(r).filter(id=>escalados.includes(id)));if(g.size<2)continue;
    for(let k=blocos.length-1;k>=0;k--)if([...blocos[k]].some(id=>g.has(id))){g=new Set([...g,...blocos[k]]);blocos.splice(k,1)}blocos.push(g)}
  const preso=new Set(blocos.flatMap(g=>[...g]));
  const custo=L=>{let c=0;const f=forcas(L);c+=Math.max(0,Math.max(...f)-Math.min(...f)-folga);
    for(const se of['def','meio','atq']){const q=L.map(a=>a.filter(id=>SETOR[posLinha(id)]===se).length);c+=Math.max(0,Math.max(...q)-Math.min(...q)-1)*.3}
    for(const r of restr){const ts=idsRegra(r).map(id=>L.findIndex(a=>a.includes(id))).filter(t=>t>=0);if(ts.length<2)continue;
      const cnt=Array(T).fill(0);ts.forEach(t=>cnt[t]++);
      if(r.tipo==='juntar')c+=(ts.length-Math.max(...cnt))*20;
      else{const lim=Math.ceil(ts.length/T);c+=sum(cnt.map(x=>Math.max(0,x-lim)))*20}}
    return c};
  const umSorteio=()=>{const L=Array.from({length:T},()=>[]),tam=Array(T).fill(menor),livre=[];
    mistura([...tam.keys()]).slice(0,n%T).forEach(t=>tam[t]++);
    for(const g of mistura(blocos)){const ids=mistura([...g]),t=mistura([...tam.keys()]).sort((a,b)=>(tam[b]-L[b].length>=ids.length)-(tam[a]-L[a].length>=ids.length))[0];
      for(const id of ids){const alvo=L[t].length<tam[t]?t:L.findIndex((a,k)=>a.length<tam[k]);L[alvo].push(id)}}
    const fila=mistura(escalados.filter(id=>!preso.has(id)));
    for(let t=0;t<T;t++)while(L[t].length<menor-pelaNota)L[t].push(fila.pop());          // 3/4: sorteio puro
    for(let t=0;t<T;t++)while(L[t].length<tam[t]){L[t].push(fila.pop());livre.push([t,L[t].length-1])} // vagas completadas pela nota
    let c=custo(L);for(let mudou=true;mudou&&c>0;){mudou=false;
      for(let x=0;x<livre.length;x++)for(let y=x+1;y<livre.length;y++){const[A,a]=livre[x],[B,b]=livre[y];if(A===B)continue;
        [L[A][a],L[B][b]]=[L[B][b],L[A][a]];const d=custo(L);if(d<c-1e-9){c=d;mudou=true}else[L[A][a],L[B][b]]=[L[B][b],L[A][a]]}}
    return{L,c}};
  // aceita o primeiro que fechar a conta; se está difícil (notas muito parecidas, muitas regras), vai ficando menos exigente
  let melhor=null;for(let q=0;q<1200;q++){const r=umSorteio();if(!melhor||r.c<melhor.c)melhor=r;if(melhor.c<=Math.max(0,q-250)*.003)break}
  const L=melhor.L;
  const teamsGk=Array(T).fill(null);
  forcas(L).map((f,i)=>[i,f]).sort((a,b)=>a[1]-b[1]).forEach(([i],k)=>{teamsGk[i]=gk[k]||null});
  const ord={ZAG:0,LAT:1,VOL:2,MEI:3,ATA:4};
  return L.map((arr,i)=>({cor:i,gk:teamsGk[i],ids:arr.sort((a,b)=>ord[posLinha(a)]-ord[posLinha(b)])}));
}
/* Força de cada time: a SOMA das notas, dividida pelo tamanho médio dos times (pedido do dono, 20/12/2026).
   Todos do mesmo tamanho: é a média de sempre. Um time com mais gente: 5 de 80 valem mais que 4 de 80, então o sorteio põe
   notas menores no time de 5 (ou maiores no de 4) até a soma ficar parecida. */
function forcas(listas){const tam=sum(listas.map(a=>a.length))/(listas.length||1);return listas.map(a=>a.length?sum(a.map(notaAtual))/tam:0)}
const doTimeIds=t=>(t.gk?[t.gk]:[]).concat(t.ids||[]);
const forcasTimes=times=>forcas(times.map(doTimeIds));
const timesDesiguais=times=>new Set(times.map(t=>doTimeIds(t).length)).size>1;
const timesPub=p=>!!(p&&p.times)&&p.publicado!==false;
/* Encerrada sozinha e sem sinal de que aconteceu (times, gol/assistência ou voto): não conta jogo, resultado nem diária até o
   administrador responder "Essa pelada aconteceu?" (p.aconteceu). Igual a semSinal em functions/regras.js.
   jogaram = o que vale · jogaramV = também enquanto falta a resposta (votação) · jogaramCru = a lista como foi (dinheiro já pago) */
function semSinal(p){if(!p||!p.encAuto||p.aconteceu===true)return false;if(p.aconteceu===false)return true;
  return!((p.times||[]).length||Object.values(p.stats||{}).some(x=>x&&(x.g>0||x.a>0))||Object.keys(p.aval||{}).length)}
function jogaram(p){return semSinal(p)?[]:jogaramCru(p)}
function jogaramV(p){return p.aconteceu===false?[]:jogaramCru(p)}
const temVotos=pid=>Object.values(votosDe(pid)).some(v=>Object.keys(v||{}).length);
function duvidas(){return encerradas().filter(([pid,p])=>semSinal(p)&&p.aconteceu!==false&&!temVotos(pid))}
function jogaramCru(p){if(p.jogaram)return p.jogaram;if(p.times)return p.times.flatMap(t=>(t.gk?[t.gk]:[]).concat(t.ids)).concat((p.goleiros||[]).filter(id=>S.jog[id]));return p.resp||1?lista(p).escalados.concat(lista(p).gks):[]}
/* horário de início e término */
function maisHora(h,min){const[a,b]=String(h||'08:00').split(':').map(Number);const t=((a*60+b+min)%1440+1440)%1440;return pad(Math.floor(t/60))+':'+pad(t%60)}
function horaIniDe(p){return(p&&p.hora)||cfg().hora}
function horaFimDe(p){return(p&&p.horaFim)||cfg().horaFim||maisHora(horaIniDe(p),60)}
function horarioTxt(p){return horaIniDe(p)+' às '+horaFimDe(p)}
function fimDe(p){const d=parseD(p.data),i=horaIniDe(p),f=horaFimDe(p),[h,m]=f.split(':').map(Number);d.setHours(h,m,0,0);if(f<=i)d.setDate(d.getDate()+1);return d}
function janelaH(){const h=Number(cfg().janelaAval);return h>0?h:12}
function lerJanela(){const h=Math.max(0,Math.min(168,Math.floor(Number(document.getElementById('c-jan-h').value)||0))),m=Math.max(0,Math.min(59,Math.floor(Number(document.getElementById('c-jan-m').value)||0)));const t=h+m/60;return t>=0.25?Math.min(168,t):12}
function janelaTxt(h=janelaH()){const H=Math.floor(h),M=Math.round((h-H)*60);return M?`${H}h${String(M).padStart(2,'0')}`:`${H}h`}
function fimAval(p){const t=fimDe(p).getTime()+janelaH()*36e5;return p&&p.avalAte?Math.min(t,p.avalAte):t}
/* quem já votou no pós-jogo (só o admin vê; nunca mostra em quem votou nem as notas) */
function votantesPos(pid,p){const ids=jogaramV(p).filter(id=>S.jog[id]),out=[],comApp=new Set();
  for(const[u,pr] of Object.entries(S.pres||{})){const jog=pr&&pr.jogador;if(!jog||!ids.includes(jog))continue;comApp.add(jog);
    const alvo=ids.filter(x=>x!==jog),v=((((S.votos||{})[u]||{}).v)||{})[pid]||{},feitos=alvo.filter(x=>Number(v[x])>0).length;
    out.push({jog,feitos,total:alvo.length,st:feitos>=alvo.length?2:feitos?1:0})}
  return{lista:out.sort((a,b)=>b.st-a.st||nm(a.jog).localeCompare(nm(b.jog))),semApp:ids.filter(x=>!comApp.has(x)).sort((a,b)=>nm(a).localeCompare(nm(b)))}}
function painelVotacaoPos(pid,p){const n=Date.now(),f=fimDe(p).getTime(),fa=fimAval(p);if(p.aval||n<f)return'';
  const{lista,semApp}=votantesPos(pid,p),ok=lista.filter(x=>x.st===2).length,falta=lista.length-ok;
  const tag=v=>v.st===2?'<span class="vt ok">✓ Votou</span>':v.st===1?`<span class="vt meio">${v.feitos} de ${v.total}</span>`:'<span class="vt nao">Não votou</span>';
  return`<div class="panel stack" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Votação do pós-jogo</h3><span class="pill-on">${n<fa?'ABERTA':'FECHANDO'}</span></div>
    <div class="sub" style="margin-top:-4px">${n<fa?`Até <b>${quandoCurto(fa)}</b> · `:''}<b>${ok} de ${lista.length}</b> já votaram em todos. Só os admins veem esta lista, e os votos continuam secretos.</div>
    <div class="votantes" style="padding:6px 10px"><div class="vt-lista" style="margin-top:0">${lista.map(v=>`<div class="vt-l"><span>${esc(nm(v.jog))}</span>${tag(v)}</div>`).join('')||'<div class="sub">Ninguém com o app jogou nesta pelada.</div>'}</div>
      ${semApp.length?`<div class="sub vt-nota">Sem o app (não votam): ${semApp.map(x=>esc(nm(x))).join(', ')}</div>`:''}</div>
    <div class="lado">${falta?`<button class="btn sm warn" data-act="msg" data-v="cobrarvoto" data-p="${pid}">Cobrar quem falta (${falta})</button>`:''}<button class="btn sm" data-act="msg" data-v="javotaram" data-p="${pid}">Avisar quem já votou</button></div>
    ${n<fa?`<button class="btn block" data-act="fechar-votos" data-p="${pid}">Encerrar a votação agora</button>`:''}</div>`}
function posAberto(p){const f=fimDe(p).getTime(),n=Date.now();return n>=f&&n<fimAval(p)}
/* avaliação secreta em estrelas.
   Cada voto fica em votos/{uid} (só a própria pessoa e os administradores conseguem ler).
   Enquanto a avaliação está aberta ninguém vê médias. Quando fecha, o app de um administrador
   consolida as médias na pelada (p.aval) e só então elas aparecem e entram na nota. */
const MIN_VOTOS=2;
function meusVotos(pid){const d=(S.votos||{})[myId];return(d&&d.v&&d.v[pid])||{}}
function votosDe(pid){const out={};for(const[u,d] of Object.entries(S.votos||{})){const v=d&&d.v&&d.v[pid];const jog=(d&&d.jogador)||(S.pres[u]||{}).jogador;if(v&&jog)out[jog]=v}return out}
/* Detecção de votos fora da curva ("avacalhação").
   Para cada eleitor, compara cada voto dele com a média que os OUTROS deram para o mesmo jogador.
   - desvio médio até 1 estrela: voto normal, peso 100%
   - de 1 a 2,5 estrelas: o peso cai aos poucos até 15%
   - acima de 2,5 estrelas: peso 15%
   - mesma nota para todo mundo (4 ou mais votos): peso no máximo 50%
   - se já foi fora da curva em 2 das últimas 5 peladas: peso cai pela metade
   Tudo automático e silencioso: ninguém é avisado e os votos continuam secretos. */
function pesoBase(dev,chapado){let w=dev<=1?1:dev>=2.5?.15:1-(dev-1)/1.5*.85;if(chapado)w=Math.min(w,.5);return w}
/* Régua de cada avaliador: quem é mais exigente (dá 1-2) e quem é mais bonzinho (dá 4-5) passam para a mesma régua
   antes de qualquer conta. O app tira a diferença entre a média de cada um e a média geral da galera;
   assim conta QUEM você acha melhor ou pior, não o tamanho do número. */
function ajustarRegua(vs){ // vs: {avaliador:{alvo:valor}} → mesma forma, com os valores ajustados
  const todos=[];for(const[V,m] of Object.entries(vs))for(const[t,v] of Object.entries(m||{}))if(t!==V&&Number(v))todos.push(Number(v));
  if(!todos.length)return{};const G=sum(todos)/todos.length,out={};
  for(const[V,m] of Object.entries(vs)){const its=Object.entries(m||{}).filter(([t,v])=>t!==V&&Number(v));if(!its.length)continue;
    const mv=sum(its.map(([,v])=>Number(v)))/its.length,off=its.length>=2?mv-G:0;
    out[V]={};for(const[t,v] of its)out[V][t]=Number(v)-off}
  return out}
function analiseBase(pid){const bruto=votosDe(pid),vs=ajustarRegua(bruto),out={};
  for(const[V,m] of Object.entries(vs)){const its=Object.entries(m);if(!its.length)continue;
    const difs=[];for(const[t,v] of its){const os=Object.entries(vs).filter(([o])=>o!==V&&o!==t).map(([,mm])=>mm[t]).filter(x=>x!=null);
      if(os.length>=2)difs.push(v-sum(os)/os.length)}
    const vals=Object.entries(bruto[V]||{}).filter(([t,v])=>t!==V&&Number(v)).map(([,v])=>Number(v)),chapado=vals.length>=4&&vals.every(x=>x===vals[0]);
    const dev=difs.length>=2?sum(difs.map(Math.abs))/difs.length:0,lado=difs.length?sum(difs)/difs.length:0;
    out[V]={dev,lado,chapado,qtd:vals.length,media:vals.length?sum(vals)/vals.length:0,wb:pesoBase(dev,chapado)}}
  return out}
function analisarVotos(pid){const p=S.pel[pid]||{},base=analiseBase(pid);
  const ant=Object.entries(S.pel).filter(([k,q])=>k!==pid&&q.data<p.data).sort((a,b)=>b[1].data.localeCompare(a[1].data)).slice(0,5).map(([k])=>[k,analiseBase(k)]);
  for(const[V,x] of Object.entries(base)){x.hist=ant.filter(([,b])=>b[V]&&b[V].wb<.6).map(([k])=>k);
    x.w=x.wb*(x.hist.length>=2?.5:1)}
  const r={},vs=ajustarRegua(votosDe(pid));
  for(const[V,m] of Object.entries(vs)){const w=base[V]?base[V].w:1;for(const[t,v] of Object.entries(m)){(r[t]=r[t]||{s:0,w:0,n:0});r[t].s+=v*w;r[t].w+=w;if(w>0)r[t].n++}}
  const aval={};for(const t in r)if(r[t].w>0)aval[t]={m:Math.round(Math.max(1,Math.min(5,r[t].s/r[t].w))*100)/100,n:r[t].n};
  return{aval,eleitores:base}}
function apurar(pid){return analisarVotos(pid).aval}
const FECHANDO=new Set();
function consolidarAvaliacoes(){if(demo||!ADM()||!S.votosOk)return;const now=Date.now();
  for(const[pid,p] of Object.entries(S.pel)){if(p.aval||FECHANDO.has(pid)||!jogaramV(p).length||(semSinal(p)&&!temVotos(pid))||(!p.times&&p.status!=='encerrada'))continue;
    if(now<fimAval(p))continue;FECHANDO.add(pid);patch('peladas/'+pid,{aval:apurar(pid),avalEm:now})}}
function avalPublicada(p){return!!p.aval}
// nota do jogo (0 a 10): média das estrelas recebidas × 2, com pelo menos 2 votos
function notaJogo(p,pid,jid){const a=p.aval&&p.aval[jid];if(a&&a.n>=MIN_VOTOS)return a.m*2;const n=p.stats?.[jid]?.n;return typeof n==='number'?n:null}
function rankingNotas(p,pid){return jogaram(p).filter(id=>S.jog[id]).map(id=>({id,n:notaJogo(p,pid,id),a:(p.aval||{})[id]}))
  .sort((x,y)=>(y.n??-1)-(x.n??-1)||((y.a||{}).n||0)-((x.a||{}).n||0)||nm(x.id).localeCompare(nm(y.id)))}
function craquePereba(p,pid){if(!p.aval)return{};const r=rankingNotas(p,pid).filter(x=>x.n!=null);if(r.length<2)return{};return{mvp:r[0].id,per:r[r.length-1].id}}
/* Nenhum prêmio aparece antes de a votação fechar, para ninguém (pedido do dono, 20/12/2026): nem artilheiro nem garçom.
   Se ninguém abrir o app para apurar, um dia depois do prazo saem os que dependem só dos gols. Parecido em functions/estat.js */
const premiosSairam=p=>!!p.aval||Date.now()>=fimAval(p)+864e5;
function esperaPremios(p){return Date.now()<fimAval(p)?{t:'A votação ainda está aberta',x:`Quando ela terminar (${quandoCurto(fimAval(p))}), o craque, o artilheiro, o garçom e os outros prêmios aparecem aqui.`}
  :{t:'A votação terminou',x:'Os prêmios aparecem aqui assim que um administrador abrir o app.'}}
function premiosDe(p,pid){if(!premiosSairam(p))return{};pid=pid||pidOf(p);const pr={...(p.premios||{})},cp=craquePereba(p,pid);
  if(!pr.mvp&&cp.mvp)pr.mvp=cp.mvp;if(!pr.per&&cp.per)pr.per=cp.per;
  const st=p.stats||{},ids=jogaram(p).filter(id=>S.jog[id]),top=f=>{const r=ids.filter(id=>(st[id]?.[f]||0)>0).sort((a,b)=>(st[b][f]-st[a][f])||(notaJogo(p,pid,b)??0)-(notaJogo(p,pid,a)??0));return r[0]||null};
  if(!pr.art)pr.art=top('g');if(!pr.gar)pr.gar=top('a');
  if(!pr.def&&p.aval){const d=rankingNotas(p,pid).filter(x=>x.n!=null&&POS_XERIFE.includes(J(x.id).pos));if(d.length)pr.def=d[0].id}
  if(!pr.gol&&p.aval){const d=rankingNotas(p,pid).filter(x=>x.n!=null&&J(x.id).pos==='GOL');if(d.length)pr.gol=d[0].id}
  return pr}
/* quem ganhou cada prêmio: artilheiro e garçom são divididos entre os empatados (pedido do dono, 20/12/2026), até 3; se empatarem mais,
   entram os 3 de maior nota na pelada. Os outros prêmios saem da nota e têm um só. Igual em functions/estat.js */
const MAX_DIVIDE=3;
function ganhadores(p,pid,k){pid=pid||pidOf(p);const um=premiosDe(p,pid)[k];if(!um)return[];const f=k==='art'?'g':k==='gar'?'a':null;if(!f||(p.premios||{})[k])return[um];
  const st=p.stats||{},mx=st[um]?.[f]||0;return jogaram(p).filter(id=>S.jog[id]&&(st[id]?.[f]||0)===mx&&mx>0).sort((a,b)=>(notaJogo(p,pid,b)??0)-(notaJogo(p,pid,a)??0)||nm(a).localeCompare(nm(b))).slice(0,MAX_DIVIDE)}
const ganhadoresVis=(p,pid,k)=>(p.ocultos||{})[k]?[]:ganhadores(p,pid,k);
const listaE=a=>a.length>1?a.slice(0,-1).join(', ')+' e '+a[a.length-1]:a[0]||'';
const plPremio=(k,n)=>n>1?({art:'Artilheiros',gar:'Garçons'}[k]):({art:'Artilheiro',gar:'Garçom'}[k]);
// destaques que aparecem (o administrador pode esconder um prêmio, mas não trocar quem ganhou)
function premiosVis(p,pid){const pr=premiosDe(p,pid),oc=p.ocultos||{};for(const k in oc)if(oc[k])delete pr[k];return pr}
/* gols e assistências lançados pelo próprio jogador: ficam pendentes até um administrador aprovar */
function lancStatus(p,u,L){if(!L)return null;if((p.lancOk||{})[u]>=L.t)return'ok';if((p.lancRec||{})[u]>=L.t)return'rec';return'pend'}
function lancPendentes(){const out=[];for(const[u,d] of Object.entries(S.pres||{})){if(!d||!d.jogador||!S.jog[d.jogador])continue;
  for(const[pid,L] of Object.entries(d.lanc||{})){const p=S.pel[pid];if(p&&lancStatus(p,u,L)==='pend')out.push({u,pid,p,L,j:d.jogador})}}
  return out.sort((a,b)=>a.L.t-b.L.t)}
function trim10(o){return Object.fromEntries(Object.entries(o||{}).sort((x,y)=>String(x[0]).localeCompare(String(y[0]))).slice(-10))}
/* estatísticas por período (datas 'AAAA-MM-DD', fim exclusivo). Ajustes do administrador entram pelo mês. */
function estatPeriodo(ini,fim){
  const dentro=d=>(!ini||d>=ini)&&(!fim||d<fim);
  // conta a pelada encerrada ou com a avaliação já fechada
  const enc=Object.entries(S.pel).filter(([,p])=>(p.status==='encerrada'||p.aval)&&!semSinal(p)&&dentro(p.data));
  const st={};for(const id in S.jog)st[id]={j:0,g:0,a:0,mvp:0,art:0,gar:0,def:0,gol:0,per:0,notas:[],ajG:0,ajA:0};
  for(const[pid,p] of enc){
    for(const id of jogaram(p)){if(!st[id])continue;st[id].j++;const n=notaJogo(p,pid,id);if(n!=null)st[id].notas.push(n)}
    for(const id in p.stats||{}){if(!st[id])continue;st[id].g+=p.stats[id].g||0;st[id].a+=p.stats[id].a||0}
    for(const k of['mvp','art','gar','def','gol','per'])for(const id of ganhadores(p,pid,k))if(st[id])st[id][k]++;
  }
  for(const[id,j] of Object.entries(S.jog))for(const[mes,aj] of Object.entries(j.ajustes||{})){if(!st[id]||!dentro(mes+'-15'))continue;
    st[id].ajG+=aj.g||0;st[id].ajA+=aj.a||0}
  // gols de fora das peladas só somam: desconto antigo (negativo) não tira gol nem assistência lançados numa pelada (igual em functions/estat.js)
  for(const id in st){const s=st[id];s.ajG=Math.max(0,s.ajG);s.ajA=Math.max(0,s.ajA);s.g+=s.ajG;s.a+=s.ajA}
  for(const id in st){const s=st[id];s.g=Math.max(0,s.g);s.a=Math.max(0,s.a);s.media=s.notas.length?sum(s.notas)/s.notas.length:null}
  return{st,total:enc.length};
}
function temporada(ano){return estatPeriodo(ano?ano+'-01-01':null,ano?(Number(ano)+1)+'-01-01':null)}
function proximaData(){const c=cfg(),d=new Date();d.setHours(0,0,0,0);const dia=c.dia==null?6:Number(c.dia);while(d.getDay()!==dia)d.setDate(d.getDate()+1);return iso(d)}

/* ---------- avisos programados ---------- */
function ocorrencias(a,now=new Date()){
  const[h,m]=(a.hora||'09:00').split(':').map(Number);
  const last=new Date(now);last.setHours(h,m,0,0);
  while(last.getDay()!==Number(a.dia)||last>now)last.setDate(last.getDate()-1),last.setHours(h,m,0,0);
  const next=new Date(last);next.setDate(next.getDate()+7);
  return{last,next};
}
// cartões de alerta (Hora de mandar / Repassar no WhatsApp): texto curto à esquerda, botão à direita; arrastar para o lado tira o alerta (com Desfazer)
function cartaoTexto(nome,rotulo,quando){return`<b>${nome}</b><br><span class="sw-sub">${rotulo}${quando?' · '+quando:''}</span>`}
function cartaoSw(cls,attrs,texto,botao){return`<div class="sw-wrap"><div class="sw-fundo" aria-hidden="true"><span>Excluir</span><span>Excluir</span></div><div class="banner due swc${cls}" ${attrs}><span>${texto}</span>${botao}</div></div>`}
// dica de arrastar: nas 5 primeiras vezes em que o cartão REALMENTE aparece na tela (uma por abertura do app), ele se mexe sozinho e aparece a linha escrita; depois para
let SW_DICA_N=0;try{SW_DICA_N=Number(localStorage.getItem('pelota.swDica5')||0)}catch(e){}
let SW_DICA_ON=SW_DICA_N<5;
function swDicaTexto(){return SW_DICA_ON&&document.querySelector?'<p class="sw-dica-txt">← Arraste o cartão para o lado para excluir →</p>':''}
// pedido para entrar no grupo: depois de arrastar, no mesmo lugar fica "Pedido excluído · Desfazer" por alguns segundos; só então apaga de verdade
const RECUSA={},RECUSA_MS=5000;
function recusarPedido(u,alt){if(!(S.membros||{})[u]||RECUSA[u])return;RECUSA[u]={alt,em:Date.now(),t:setTimeout(()=>recusaFim(u),RECUSA_MS)};render()}
function recusaFim(u){const x=RECUSA[u];if(!x)return;clearTimeout(x.t);delete RECUSA[u];if(!(S.membros||{})[u])return;if(S.pres[u])del('presencas/'+u);del('membros/'+u)}
function recusaTodas(){Object.keys(RECUSA).forEach(recusaFim)} // saiu da pelada ou do app antes dos segundos: conclui na hora
document.addEventListener('visibilitychange',()=>{if(document.hidden)recusaTodas()});
function swTirar(el){const d=el.dataset;
  if(d.sw==='aviso'){const a=S.avisos[d.a];if(!a)return;const feitos=Object.fromEntries(Object.entries({...(a.feitos||{}),[d.key]:true}).sort().slice(-12));put('avisos/'+d.a,{...a,feitos})}
  else if(d.sw==='rep'){const p=S.pel[d.p];if(!p)return;patch('peladas/'+d.p,{rep:{...(p.rep||{}),[d.k]:true}})}}
// depois de arrastar até o fim: a linha se fecha e o alerta é excluído na hora (sem Desfazer, a pedido do dono)
function swSaiu(c){const wr=c.closest('.sw-wrap');if(!wr){swTirar(c);return}
  wr.removeAttribute('data-lado');wr.style.transition='height .2s ease,margin .2s ease';wr.style.height=wr.offsetHeight+'px';void wr.offsetHeight;wr.style.height='0';wr.style.marginBottom='0';setTimeout(()=>swTirar(c),200)}
(function(){let el=null,x0=0,y0=0,dx=0,modo=0;
  const fim=()=>{if(!el)return;const c=el,w=c.offsetWidth;el=null;c.style.transition='transform .2s ease';
    // pedido para entrar no grupo: passou do ponto, o cartão sai e no lugar dele fica o Desfazer
    if(modo===1&&c.dataset.sw==='membro'){const foi=dx<-w*.35,u=c.dataset.u,wr=c.closest('.sw-wrap');c.style.transform=foi?`translateX(${-w-40}px)`:'';c.dataset.arrastou='1';setTimeout(()=>{delete c.dataset.arrastou;if(wr)wr.removeAttribute('data-lado');if(foi)recusarPedido(u,wr?wr.offsetHeight:0)},200);modo=0;dx=0;return}
    if(modo===1&&Math.abs(dx)>w*.35){c.style.transform=`translateX(${dx>0?w+40:-w-40}px)`;c.dataset.arrastou='1';setTimeout(()=>swSaiu(c),200)}
    else{c.style.transform='';if(modo===1){c.dataset.arrastou='1';setTimeout(()=>{delete c.dataset.arrastou},50)}}
    const wr=c.closest('.sw-wrap');if(wr&&Math.abs(dx)<=w*.35)wr.removeAttribute('data-lado');modo=0;dx=0};
  document.addEventListener('pointerdown',e=>{const c=e.target.closest&&e.target.closest('.swc');if(!c||e.button>0)return;el=c;x0=e.clientX;y0=e.clientY;dx=0;modo=0;c.style.transition='none'},{passive:true});
  document.addEventListener('pointermove',e=>{if(!el)return;const mx=e.clientX-x0,my=e.clientY-y0;
    if(!modo){if(Math.abs(my)>10&&Math.abs(my)>Math.abs(mx)){el.style.transition='';el=null;return}if(Math.abs(mx)>10)modo=1}
    if(modo===1){dx=el.dataset.sw==='membro'?Math.min(0,mx):mx;el.style.transform=`translateX(${dx}px)`;const wr=el.closest('.sw-wrap');if(wr)wr.dataset.lado=dx>0?'d':'e'}},{passive:true});
  document.addEventListener('pointerup',fim);document.addEventListener('pointercancel',fim);
  document.addEventListener('click',e=>{const c=e.target.closest&&e.target.closest('.swc[data-arrastou]');if(c){e.preventDefault();e.stopPropagation()}},true);
})();
function swDica(){if(swDica.feita||!SW_DICA_ON)return;const c=document.querySelector('.banner.swc');if(!c)return;
  if(swDica.obs)swDica.obs.disconnect();if(!window.IntersectionObserver)return;
  // só mexe quando o cartão está inteiro na tela e o app está aberto na frente; se sair da tela antes, espera aparecer de novo
  let t=null;const obs=new IntersectionObserver(es=>{const e=es[0];clearTimeout(t);if(!e||e.intersectionRatio<.95||document.hidden)return;
    t=setTimeout(()=>{const k=e.target;if(!k.isConnected||swDica.feita||document.hidden)return;const r=k.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)return;
      swDica.feita=true;obs.disconnect();try{localStorage.setItem('pelota.swDica5',String(SW_DICA_N+1))}catch(e){}
      const wr=k.closest('.sw-wrap');if(wr)wr.dataset.lado='e';k.classList.add('sw-dica');setTimeout(()=>{k.classList.remove('sw-dica');if(wr)wr.removeAttribute('data-lado')},1400)},700)},{threshold:[0,.95,1]});
  obs.observe(c);swDica.obs=obs}
// O app já avisou a galera sobre este aviso da Agenda? (confere de verdade antes de pintar o cartão de verde)
// - Convocação: tem pelada marcada desde antes do horário → todos já receberam "Pelada marcada" no app (e o lembrete de confirmar).
// - Cobrar respostas e Lista: pelada marcada desde antes do horário E alguém ainda sem resposta naquela hora → o app mandou o lembrete para quem faltava.
// - Cobrança: o servidor manda às 10h no dia do vencimento (o que a pelada escolheu) e 3 e 5 dias depois, para quem ainda deve; só vale se esse aviso estiver ligado.
// - Outra mensagem: o app não manda sozinho → continua amarelo.
// jogadores ligados a uma conta do app (são os que recebem os avisos do app)
function comContaSet(){return new Set(Object.values(S.pres||{}).map(d=>d&&d.jogador).filter(Boolean))}
function semAppN(){const c=comContaSet();return ativos().filter(j=>!c.has(j)).length}
function subVerde(){const n=semAppN();return '✓ Já foi pelo app · '+(n?n+' sem o app':'todos têm')}
function jaNoApp(v){const a=v.a,t=v.when.getTime();if(v.key&&(a.app||{})[v.key])return true;
  // só conta quem tem conta no app (é quem recebe)
  const comConta=comContaSet(),gente=ativos().filter(j=>comConta.has(j));if(!gente.length)return false;
  if(['convocacao','cobrar','lista'].includes(a.tipo)){
    const ps=abertas().filter(([,p])=>(p.criadoEm||0)&&p.criadoEm<=t);if(!ps.length)return false;
    if(a.tipo==='convocacao')return true;
    return ps.some(([pid,p])=>{const R=respDe(p,pid);return gente.some(j=>{const r=R[j];return!r||!r.s||r.t>t})})}
  if(a.tipo==='pagamento'){if(!CX()||(cfg().pushOff||{}).cobranca)return false;
    const dia=iso(v.when).slice(0,10),dez=new Date(dia+'T10:00:00');if(Date.now()<dez.getTime())return false;
    const ant=iso(new Date(dez.getTime()-5*864e5)).slice(0,10),ant3=iso(new Date(dez.getTime()-3*864e5)).slice(0,10);
    return gente.some(j=>pendenciasDe(j).some(c=>c.venc===dia||c.venc===ant3||c.venc===ant))}
  return false}
function avisosVencidos(){
  const now=new Date(),out=[];
  for(const[id,a] of Object.entries(S.avisos)){if(a.ativo===false||!AGENDA_OK.includes(a.tipo))continue;
    const{last}=ocorrencias(a,now);const key=iso(last);
    if(now-last<36*3600e3&&!(a.feitos||{})[key])out.push({id,a,key,when:last})}
  return out.sort((x,y)=>x.when-y.when);
}
function proximosAvisos(todos){
  const now=new Date();
  return Object.entries(S.avisos).filter(([,a])=>(todos||a.ativo!==false)&&AGENDA_OK.includes(a.tipo)).map(([id,a])=>{
    const{last,next}=ocorrencias(a,now);const feito=(a.feitos||{})[iso(last)];
    return{id,a,when:(!feito&&now-last<36*3600e3)?last:next}}).sort((x,y)=>x.when-y.when);
}
// depois de publicar os times e de fechar a votação, o administrador recebe um alerta com a mensagem pronta para o WhatsApp
function repasses(){const out=[],cur=atual();
  if(cur&&timesPub(cur[1])&&!(cur[1].rep||{}).times)out.push({k:'times',n:'Times sorteados',pid:cur[0]});
  const rec=Object.entries(S.pel).filter(([,p])=>p&&p.aval&&Object.keys(p.aval).length&&!semSinal(p)&&!(p.rep||{}).resultado&&Date.now()-new Date(String(p.data).slice(0,10)+'T12:00')<4*864e5).sort((a,b)=>String(b[1].data).localeCompare(String(a[1].data)))[0];
  if(rec)out.push({k:'resultado',n:'Resultado e prêmios',pid:rec[0]});
  return out}
// em que fase a pelada está: antes do sorteio é Presença; com times é Times; a partir de 1 h antes do início é Jogo e pós-jogo
function faseDe(p){const ini=new Date(String(p.data).slice(0,10)+'T'+(horaIniDe(p)||'00:00'));
  if(!isNaN(ini)&&Date.now()>=ini-36e5)return'pos';return p.times?'times':'presenca'}
function relTempo(d){const ms=d-new Date(),h=Math.round(Math.abs(ms)/36e5);
  if(ms<0)return h<1?'agora':'há '+h+'h';if(h<1)return'em menos de 1h';if(h<36)return'em '+h+'h';return'em '+Math.round(h/24)+' dias'}

/* ---------- locais ---------- */
// Cadastro manual. Cada local fica salvo na pelada e também no histórico da pessoa (users/{uid}.locais).
function selLocais(id,sel,vazio){const ls=Object.entries(S.locais).filter(([k,L])=>!L.oculto||k===sel).sort((a,b)=>a[1].nome.localeCompare(b[1].nome));
  return`<select id="${id}"><option value="">${ls.length?vazio:'Nenhum local salvo'}</option>${ls.map(([k,L])=>`<option value="${k}" ${sel===k?'selected':''}>${esc(L.nome)}</option>`).join('')}</select>`}
function mapaURL(nome,end){const q=[nome,end].filter(Boolean).join(', ');return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):''}
function localDe(p){const lid=(p&&p.localId)||(!p||!p.local?cfg().localId:null),L=lid&&S.locais[lid];
  if(L)return{id:lid,nome:L.nome,end:L.end||'',tel:L.tel||'',url:L.end?mapaURL(L.nome,L.end):''};
  const nome=(p&&p.local)||cfg().local;return nome?{nome,end:'',tel:'',url:''}:null}
// mapa e botões de navegação a partir do endereço
const navQ=(nome,end)=>[nome,end].filter(Boolean).join(', ');
function mapaEmbed(nome,end){return`<iframe class="mapa" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Mapa do local" src="https://maps.google.com/maps?q=${encodeURIComponent(navQ(nome,end))}&z=16&output=embed"></iframe>`}
function navBotoes(nome,end){const q=encodeURIComponent(navQ(nome,end)),qe=encodeURIComponent(end);
  return`<div class="navs"><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${q}">Google Maps</a><a class="btn sm" target="_blank" rel="noopener" href="https://waze.com/ul?q=${qe}&navigate=yes">Waze</a><a class="btn sm" target="_blank" rel="noopener" href="https://maps.apple.com/?daddr=${q}">Mapas (iPhone)</a></div>`}
function blocoMapa(nome,end){return end?mapaEmbed(nome,end)+navBotoes(nome,end):''}
function telLink(tel){const t=String(tel||'').replace(/\D/g,'');return t?`<a class="btn sm" href="tel:${t}">Ligar</a>${waLink(tel,'Olá! Gostaria de saber sobre horário para uma pelada.')?`<a class="btn sm" target="_blank" rel="noopener" href="${waLink(tel,'Olá! Gostaria de saber sobre horário para uma pelada.')}">WhatsApp</a>`:''}`:''}
function formLocal(L,pre){L=L||{};
  return`<label class="field"><span>Nome do local</span><input type="text" id="l-nome" value="${esc(L.nome||pre||'')}" placeholder="Ex.: Arena Boa Viagem"></label>
    <label class="field"><span>Endereço <i class="opc">opcional</i></span><input type="text" id="l-end" value="${esc(L.end||'')}" placeholder="Rua, número, bairro, cidade" data-mapa="l-mapa-prev" autocomplete="street-address"></label>
    <div id="l-mapa-prev">${blocoMapa(L.nome,L.end)}</div>
    <label class="field"><span>Telefone <i class="opc">opcional</i></span><input type="tel" id="l-tel" value="${esc(L.tel||'')}" placeholder="(81) 99999-9999"></label>`}
function lerFormLocal(){const g=x=>(document.getElementById(x)||{value:''}).value.trim();return{nome:g('l-nome'),end:g('l-end'),tel:g('l-tel')}}
let mapaT=null;
function atualizarPrevia(inp){clearTimeout(mapaT);mapaT=setTimeout(()=>{const box=document.getElementById(inp.dataset.mapa);if(!box)return;
  const nome=(document.getElementById('l-nome')||{}).value||'',end=inp.value.trim();box.innerHTML=end.length>=6?blocoMapa(nome.trim(),end):''},800)}
// histórico pessoal (fica no perfil da pessoa, vale para todas as peladas dela)
function historicoLocais(){return demo?{}:((window.meusLocais&&window.meusLocais())||{})}
function guardarNoHistorico(id,L){if(demo||!window.salvarMeuLocal)return;window.salvarMeuLocal(id,{nome:L.nome||'',end:L.end||'',tel:L.tel||'',t:Date.now(),oculto:false})}
function sheetLocal(id,pre){
  const L=id?S.locais[id]:null;
  openSheet(id?'Editar local':'Novo local',`<div class="stack">${formLocal(L,pre)}
    <button class="btn primary block" data-act="save-local" data-l="${id||''}">Salvar local</button>
    ${id?`<button class="btn danger block" data-act="del-local" data-l="${id}">Apagar local</button>`:''}</div>`);
}
function sheetLocais(){
  const ls=Object.entries(S.locais).filter(([,L])=>!L.oculto).sort((a,b)=>a[1].nome.localeCompare(b[1].nome));
  openSheet('Locais',`<div class="stack"><div class="panel"><div class="list">
    ${ls.length?ls.map(([id,L])=>`<div class="item"><div class="grow"><div class="name">${esc(L.nome)}</div><div class="sub">${esc([L.end,L.tel].filter(Boolean).join(' · ')||'Sem endereço')}</div>${notaCampoHTML(id)}</div>
      <button class="btn sm" data-act="edit-local" data-l="${id}" aria-label="Editar">✎</button></div>`).join(''):'<div class="empty">Nenhum local salvo ainda.</div>'}
    </div></div>
    <button class="btn block" data-act="add-local">+ Cadastrar local</button></div>`);
}

/* ---------- escolher o local da pelada ---------- */
let LP=null;
function abrirSeletor(alvo){LP={alvo,step:'lista'};openSheet('Onde vai ser a pelada?','<div id="lp"></div>');renderSeletor()}
function locaisDisponiveis(){
  const out={},hist=historicoLocais();
  for(const[id,L] of Object.entries(S.locais))if(!L.oculto&&!(hist[id]||{}).oculto)out[id]={...L,t:Math.max(L.usadoEm||0,(hist[id]||{}).t||0),daPelada:true};
  for(const[id,L] of Object.entries(hist))if(!out[id]&&L&&L.nome&&!L.oculto&&!(S.locais[id]||{}).oculto)out[id]={...L,daPelada:false};
  return Object.entries(out).sort((a,b)=>(b[1].t||0)-(a[1].t||0)||a[1].nome.localeCompare(b[1].nome));
}
function renderSeletor(){
  const el=document.getElementById('lp');if(!el||!LP)return;let h='';
  if(LP.step==='lista'){
    const ls=locaisDisponiveis();
    h+=`<button class="btn primary block" data-act="lp-novo" style="margin-bottom:12px">+ Cadastrar novo local</button>`;
    h+=ls.length?`<div class="sub" style="margin-bottom:6px;font-weight:700">LOCAIS QUE VOCÊ JÁ USOU</div><div class="panel"><div class="list">`+
      ls.map(([id,L])=>`<div class="row" style="flex-wrap:nowrap;gap:6px;align-items:center"><button class="pickrow grow" data-act="lp-sel" data-v="${id}"><span class="grow"><b>${esc(L.nome)}</b><span class="sub">${esc([L.end,L.tel].filter(Boolean).join(' · ')||'Sem endereço')}</span>${L.daPelada&&notaCampoHTML(id)?`<span class="livre">${notaCampoHTML(id)}</span>`:''}${!L.daPelada?'<span class="sub">De outra pelada sua</span>':''}</span><span class="go">›</span></button><button class="btn sm" data-act="lp-excluir" data-v="${id}" aria-label="Excluir ${esc(L.nome)} da lista" title="Excluir da lista">✕</button></div>`).join('')+'</div></div>'
      :`<div class="empty">Você ainda não cadastrou nenhum local. Os locais que você usar ficam guardados aqui para as próximas vezes.</div>`;
  }else{
    h+=`<div class="crumbs"><button data-act="lp-voltar">‹ Locais que você já usou</button></div><div class="stack">${formLocal(null,'')}
      <button class="btn primary block" data-act="lp-salvar">Salvar e usar este local</button>
      <p class="sub" style="margin:0">Fica salvo só na sua pelada e no seu histórico de locais.</p></div>`;
  }
  el.innerHTML=h;
}
function usarLocal(id){
  const alvo=LP&&LP.alvo;LP=null;
  if(!S.locais[id]){const H=historicoLocais()[id];if(H)put('locais/'+id,{nome:H.nome,end:H.end||'',tel:H.tel||'',usadoEm:Date.now()})}
  const L=S.locais[id]||historicoLocais()[id]||{};guardarNoHistorico(id,L);
  closeSheet();
  if(alvo==='np'){UI.npLoc=id;render()}
  else if(alvo&&S.pel[alvo]){patch('peladas/'+alvo,{localId:id,local:L.nome||''});toast('Local atualizado.')}
}
function sheetComoChegar(pid){const LL=localDe(S.pel[pid]);if(!LL)return;
  openSheet(LL.nome,`<div class="stack">${LL.end?`<div class="sub">📍 ${esc(LL.end)}</div>${blocoMapa(LL.nome,LL.end)}`:'<div class="sub">Este local ainda não tem endereço.</div>'}
    ${LL.tel?`<div class="row" style="gap:6px"><span class="sub num">📞 ${esc(LL.tel)}</span>${telLink(LL.tel)}</div>`:''}</div>`)}
/* avaliação dos campos */
const CRIT_CAMPO=[['gram','Gramado'],['atend','Atendimento'],['amb','Ambiente'],['banh','Banheiros'],['tam','Tamanho do campo']];
function avalLocal(lid){
  const rs=[];
  for(const[pid,p] of Object.entries(S.pel))if(p.localId===lid&&p.avalCampo&&Object.keys(p.avalCampo).length)rs.push(p.avalCampo);
  for(const d of Object.values(S.pres||{}))for(const[pid,a] of Object.entries(d.avalCampo||{}))if(S.pel[pid]&&S.pel[pid].localId===lid&&a&&Object.keys(a).length)rs.push(a);
  if(!rs.length)return null;
  const crit={};for(const[k] of CRIT_CAMPO){const v=rs.map(r=>Number(r[k])).filter(Boolean);crit[k]=v.length?sum(v)/v.length:null}
  const vals=Object.values(crit).filter(x=>x!=null);
  return{n:rs.length,media:vals.length?sum(vals)/vals.length:null,crit};
}
function notaCampoHTML(lid){const a=avalLocal(lid);return a&&a.media?`<span class="rnota">★ ${fmtN(a.media)} <span class="sub">(${a.n})</span></span>`:''}
function estrelasInput(val,attrs){return`<div class="st">${[1,2,3,4,5].map(v=>`<button class="${(val||0)>=v?'on':''}" ${attrs} data-v="${v}" aria-label="${v} estrela${v>1?'s':''}">★</button>`).join('')}</div>`}
function formAvalCampo(pid,atual,quem){
  return CRIT_CAMPO.map(([k,n])=>`<div class="rate"><span>${n}</span>${estrelasInput(atual&&atual[k],`data-act="aval-campo" data-p="${pid}" data-c="${k}" data-q="${quem}"`)}</div>`).join('')}
function avalPendenteJogador(){
  const j=meuJogador();if(!j)return null;const d=S.pres[myId]||{};
  const enc=encerradas().filter(([pid,p])=>p.localId&&S.locais[p.localId]&&jogaram(p).includes(j)&&(Date.now()-parseD(p.data))<15*864e5);
  const alvo=enc.find(([pid])=>!(d.avalCampo||{})[pid]||Object.keys(d.avalCampo[pid]).length<CRIT_CAMPO.length);
  return alvo||null;
}

/* agenda do campo */
function proxDias(n=7){const out=[],d=new Date();d.setHours(0,0,0,0);for(let i=0;i<n;i++){out.push(new Date(d));d.setDate(d.getDate()+1)}return out}
function slotsLivres(L,n=7){const now=new Date(),out=[];
  for(const dia of proxDias(n)){const ds=iso(dia);
    for(const h of (L.horarios||[]).filter(h=>Number(h.d)===dia.getDay()).sort((a,b)=>a.i.localeCompare(b.i))){
      const[hh,mm]=h.i.split(':').map(Number),ini=new Date(dia);ini.setHours(hh,mm,0,0);if(ini<now)continue;
      const res=(L.reservas||{})[ds+'_'+h.i];out.push({data:ds,i:h.i,f:h.f,livre:!res||res.s==='recusada'})}}
  return out}
function waLink(tel,txt){const t=String(tel||'').replace(/\D/g,'');if(!t)return'';return'https://wa.me/'+(t.length<=11?'55'+t:t)+'?text='+encodeURIComponent(txt)}
function detalheLocal(id){const L=S.locais[id],sl=slotsLivres(L),c=cfg();
  const porDia={};sl.forEach(x=>(porDia[x.data]=porDia[x.data]||[]).push(x));
  const wa=waLink(L.tel,`Olá! Vi o ${L.nome} no app da ${c.nome}. Vocês têm horário disponível para uma pelada?`);
  return`<div class="stack"><div class="loccard"><div class="pin">📍</div><div class="grow"><div class="name">${esc(L.nome)}</div><div class="sub">${esc([L.tipo,L.valor?BRL(L.valor)+'/h':'',L.end,L.cidade].filter(Boolean).join(' · '))}</div></div></div>
    <div class="row">${(L.mapa||L.end||L.nome)?`<a class="btn sm" target="_blank" rel="noopener" href="${esc(L.mapa||mapaURL(L.nome,[L.end,L.cidade,L.uf].filter(Boolean).join(', ')))}">Ver no mapa</a>`:''}
      ${wa?`<a class="btn sm" target="_blank" rel="noopener" href="${wa}">Chamar no WhatsApp</a><span class="sub num">${esc(L.tel)}</span>`:'<span class="sub">Sem contato cadastrado</span>'}</div>
    ${(()=>{const a=avalLocal(id);return a?`<div class="panel"><h3>Avaliação dos jogadores</h3><div style="margin:8px 0 10px"><span class="rnota" style="font-size:20px">${starsHTML(Math.round(a.media*2)/2)} ${fmtN(a.media)}</span> <span class="sub">· ${a.n} avaliaç${a.n>1?'ões':'ão'}</span></div>
      ${CRIT_CAMPO.map(([k,n])=>a.crit[k]==null?'':`<div class="rbar"><span>${n}</span><div class="meter"><i style="width:${a.crit[k]/5*100}%"></i></div><b class="num">${fmtN(a.crit[k])}</b></div>`).join('')}</div>`
      :'<div class="sub">Este campo ainda não tem avaliações. Depois da pelada, os jogadores podem avaliar.</div>'})()}
    <button class="btn primary block" data-act="lp-sel" data-v="${id}">Usar este local</button></div>`}
function sheetAgenda(id){const L=S.locais[id];
  const hs=(L.horarios||[]).map((h,i)=>({...h,k:i})).sort((a,b)=>a.d-b.d||a.i.localeCompare(b.i));
  const res=Object.entries(L.reservas||{}).filter(([k])=>k.slice(0,10)>=iso(new Date())).sort();
  openSheet('Agenda · '+L.nome,`<div class="stack">
    <div class="banner"><span>Esta é a área do <b>dono do campo</b>. No protótipo, você simula o dono. Na versão final, ele terá login próprio.</span></div>
    <div class="panel"><div class="panel-h"><h3>Pedidos de reserva</h3></div><div class="list">
      ${res.length?res.map(([k,v])=>`<div class="item"><div class="grow"><div class="name">${dShort(k.slice(0,10))} · ${k.slice(11)}</div><div class="sub">${esc(v.quem||'')} · ${v.s==='pedido'?'aguardando':v.s==='confirmada'?'confirmada':'recusada'}</div></div>
        ${v.s==='pedido'?`<button class="btn sm primary" data-act="res" data-l="${id}" data-k="${k}" data-v="confirmada">Confirmar</button><button class="btn sm" data-act="res" data-l="${id}" data-k="${k}" data-v="recusada">Recusar</button>`:`<button class="btn sm" data-act="res" data-l="${id}" data-k="${k}" data-v="del">Liberar</button>`}</div>`).join(''):'<div class="empty">Nenhum pedido.</div>'}</div></div>
    <div class="panel"><div class="panel-h"><h3>Horários para aluguel</h3><span class="sub">toda semana</span></div><div class="list">
      ${hs.length?hs.map(h=>`<div class="item"><div class="grow"><b>${DIAS[h.d]}</b> <span class="num">${h.i}–${h.f}</span></div><button class="btn sm" data-act="del-hor" data-l="${id}" data-i="${h.k}" aria-label="Apagar horário">✕</button></div>`).join(''):'<div class="empty">Nenhum horário cadastrado.</div>'}</div>
      <div class="grid2" style="margin-top:10px"><label class="field"><span>Dia</span><select id="h-dia">${DIAS.map((d,i)=>`<option value="${i}">${d}</option>`).join('')}</select></label>
      <div class="grid2"><label class="field"><span>Início</span><input type="time" id="h-ini" value="19:00"></label><label class="field"><span>Fim</span><input type="time" id="h-fim" value="20:00"></label></div></div>
      <button class="btn primary block" style="margin-top:8px" data-act="add-hor" data-l="${id}">+ Adicionar horário</button></div></div>`)}
function sheetDono(){const ls=Object.entries(S.locais).sort((a,b)=>a[1].nome.localeCompare(b[1].nome));
  openSheet('Área do dono do campo',`<div class="stack"><p class="sub" style="margin:0">Aqui o dono publica os horários livres e responde aos pedidos de reserva. No protótipo, você testa como se fosse o dono.</p>
    <div class="panel"><div class="list">${ls.length?ls.map(([id,L])=>{const pend=Object.values(L.reservas||{}).filter(v=>v.s==='pedido').length;
      return`<button class="pickrow" data-act="agenda" data-l="${id}"><span class="grow"><b>${esc(L.nome)}</b><span class="sub">${(L.horarios||[]).length} horários por semana${L.cidade?' · '+esc(L.cidade):''}</span></span>${pend?`<span class="cnt">${pend} pedido${pend>1?'s':''}</span>`:''}<span class="go">›</span></button>`}).join(''):'<div class="empty">Cadastre um local primeiro.</div>'}</div></div></div>`)}


/* ---------- mensagens para o WhatsApp ---------- */
// mensagens que podem ir para o Instagram saem sem * (negrito do WhatsApp)
const MSG_INSTA=new Set(['convocacao','lista','times','resultado','cobrarvoto','javotaram']);
function msg(tipo,ctx={}){const t=msg0(tipo,ctx);return MSG_INSTA.has(tipo)?t.replace(/\*/g,''):t}
function msg0(tipo,ctx={}){
  if(tipo==='outro')return ctx.texto||'';
  const c=cfg(),pe=atual(),p=ctx.pel||(pe&&pe[1]);
  const quando=p?`📅 *${dLong(p.data)}* das *${horaIniDe(p)}* às *${horaFimDe(p)}*`:EV()?'📅 Data a definir':`📅 *${DIAS[c.dia]}* das *${c.hora}* às *${horaFimDe(null)}*`;
  const LL=localDe(p),onde=LL?LL.nome+(LL.end?' · '+LL.end:'')+(LL.url?'\n🗺️ '+LL.url:''):'';
  const head=`⚽ *${c.nome.toUpperCase()}*`;
  if(tipo==='convocacao')return[head,quando,onde?'📍 '+onde:'','',`São ${vagasCfg()} vagas na linha + goleiros.${EV()?' Quem confirmar primeiro garante a vaga.':' Mensalista tem prioridade.'}`,...(p&&CX()&&valorTxt(p)?['💰 '+valorTxt(p)+(p.extra?' · evento extra, mensalista também paga':PA(p)?'':' · mensalista já paga na mensalidade')]:[]),...(p&&pidOf(p)&&GRUPO&&GRUPO.codigo&&!demo?['\u0001','Responda com um toque (entre no app com a sua conta):','✅ VOU: '+linkResp(pidOf(p),'sim'),'❌ NÃO VOU: '+linkResp(pidOf(p),'nao')]:[])].filter((x,i)=>x!==''||i===3).map(x=>x==='\u0001'?'':x).join('\n');
  if(!p&&tipo!=='pagamento'&&tipo!=='convite'&&tipo!=='prestacao')return head+'\n\nAinda não tem pelada marcada. Marque a próxima no app.';
  if(tipo==='cobrar'){const l=lista(p);if(!l.pend.length)return head+'\n'+quando+'\n\nTodo mundo já respondeu. Valeu! 🙌';
    return[head,quando,'',`⏰ Ainda faltam ${l.pend.length} responder:`,...l.pend.map(id=>'• '+nm(id)),'','Confirma aí pra gente fechar a lista! ✅ ou ❌'].join('\n')}
  if(tipo==='lista'){const l=lista(p),out=[head,quando,onde?'📍 '+onde:'',''];
    out.push(`✅ CONFIRMADOS (${l.escalados.length}/${l.vagas})`);l.escalados.forEach((id,i)=>out.push(`${i+1}. ${nm(id)}${ehDiarista(id)?' (D)':''}`));
    if(l.gks.length){out.push('','🧤 GOLEIROS');l.gks.forEach(id=>out.push('• '+nm(id)))}
    if(l.espera.length){out.push('','⏳ LISTA DE ESPERA');l.espera.forEach((id,i)=>out.push(`${i+1}. ${nm(id)}${l.aguardando.includes(id)?' (aguardando liberação)':''}`))}
    if(l.nao.length)out.push('','❌ Não vão: '+l.nao.map(nm).join(', '));
    if(l.pend.length)out.push('','❓ Sem resposta: '+l.pend.map(nm).join(', '));
    if(l.vagas>l.escalados.length)out.push('',`Ainda tem ${l.vagas-l.escalados.length} vaga(s)!`);
    return out.filter((x,i,a)=>!(x===''&&a[i-1]==='')).join('\n')}
  if(tipo==='times'){if(!p.times)return head+'\n'+quando+'\n\nOs times ainda não foram sorteados.';
    const out=[head,quando,'','*TIMES SORTEADOS*'];
    const fz=forcasTimes(p.times),dz=timesDesiguais(p.times);
    p.times.forEach((t,ti)=>{const co=CORES[t.cor];const pub=cfg().mostrarAval!==false&&[t.gk,...t.ids].filter(Boolean).every(id=>(J(id)||{}).critGalera);out.push('',`${co.e} *${nomeTime(t.cor).toUpperCase()}*${pub?` · ${dz?'força':'média'} ${ovr(fz[ti])}`:''}`);
      if(t.gk)out.push('🧤 '+nm(t.gk));t.ids.forEach(id=>out.push(`${posLinha(id)} ${nm(id)}`))});
    {const gx=(p.goleiros||[]).filter(id=>S.jog[id]);if(gx.length)out.push('','🧤 *GOLEIROS*',...gx.map(id=>nm(id)))}
    out.push('','Bom jogo! ⚽');return out.join('\n')}
  if(tipo==='cobrarvoto'||tipo==='javotaram'){const pid0=pidOf(p),{lista}=votantesPos(pid0,p),fa=fimAval(p);
    const ja=lista.filter(x=>x.st===2).map(x=>nm(x.jog)),nao=lista.filter(x=>x.st<2).map(x=>nm(x.jog));
    if(tipo==='cobrarvoto')return[`⭐ VOTAÇÃO DA PELADA · ${dShort(p.data)}`,'',`Ainda falta votar (${nao.length}):`,...nao.map(x=>'• '+x),'',`Entra no app e dá suas estrelas pra galera${Date.now()<fa?' até '+quandoCurto(fa):''}. É rapidinho e o voto é secreto! 🔒`].join('\n');
    return[`⭐ VOTAÇÃO DA PELADA · ${dShort(p.data)}`,'',...(ja.length?[`Já votaram (${ja.length} de ${lista.length}):`,...ja.map(x=>'✅ '+x)]:['Ninguém votou ainda.']),'',nao.length?`Falta${nao.length>1?'m':''} ${nao.length}. Bora completar${Date.now()<fa?' até '+quandoCurto(fa):''}! 💪`:'Todo mundo votou. Valeu, galera! 🙌'].join('\n')}
  if(tipo==='campeonato'){const T=p.times||[],f=formatoDe(p),J=p.jogos||[],st=p.stats||{},pr=premiosDe(p),tn=i=>T[i]?`${(CORES[T[i].cor]||{}).e||''} ${nomeTime(T[i].cor)}`:'—';
    const out=[`📋 *RELATÓRIO DO CAMPEONATO*`,`${c.nome} · ${dLong(p.data)} · ${FORMATOS[f]}${f!=='mm'&&f!=='conv'&&idaVoltaDe(p)?' (ida e volta)':''}`];
    const cp=T.length?campeaoDe(p):null;
    if(cp!=null){out.push('',`🏆 *CAMPEÃO: ${tn(cp).trim().toUpperCase()}*`);const fin=J.find(g=>g.fase==='fin'&&!g.bye);if(fin&&vencedor(fin)!=null){const vi=vencedor(fin)===fin.a?fin.b:fin.a;out.push(`🥈 Vice: ${tn(vi)}`)}}
    else out.push('','⏳ Campeonato em andamento');
    // times
    if(T.length){out.push('','👕 *TIMES*');T.forEach((t,i)=>out.push(`${tn(i)}: ${[t.gk,...t.ids].filter(id=>id&&S.jog[id]).map(nm).join(', ')}`))}
    // classificação
    if(J.some(g=>g.fase==='liga')){out.push('','📊 *CLASSIFICAÇÃO*');classificacao(p).forEach((x,k)=>out.push(`${k+1}º ${tn(x.t)}: ${x.pts} pts · ${x.j}J ${x.v}V ${x.e}E ${x.d}D · SG ${x.gp-x.gc>0?'+':''}${x.gp-x.gc}`))}
    else if(f==='conv'){const vv=vitDe(p);if(vv.some(v=>v>0)){out.push('','📊 *VITÓRIAS*');T.map((t,i)=>[i,vv[i]||0]).sort((a,b)=>b[1]-a[1]).forEach(([i,v])=>out.push(`${tn(i)}: ${v} vitória${v===1?'':'s'}`))}}
    // jogos por fase
    if(J.length){out.push('','⚽ *JOGOS*');let fa=null;for(const g of J){const cab=g.fase==='liga'&&g.rd?g.rd+'ª rodada':(FASE_N[g.fase]||g.fase);if(cab!==fa){fa=cab;out.push('',`*${cab}*`)}
      if(g.bye){out.push(`${tn(g.a)} passa direto`);continue}
      if(!feito(g)){out.push(`${tn(g.a)} × ${tn(g.b)} · a jogar`);continue}
      out.push(`${tn(g.a)} ${g.ga||0} × ${g.gb||0} ${tn(g.b)}${g.pa!=null&&(g.ga||0)===(g.gb||0)?` (pênaltis ${g.pa}×${g.pb})`:''}`);
      if((g.gols||[]).length)out.push('   ⚽ '+g.gols.map(e=>nm(e.j)+(e.as?' ('+nm(e.as)+')':'')).join(', '))}}
    // artilharia e assistências
    const ids=Object.keys(st).filter(id=>S.jog[id]),art=ids.filter(id=>(st[id].g||0)>0).sort((a,b)=>st[b].g-st[a].g||nm(a).localeCompare(nm(b))),gar=ids.filter(id=>(st[id].a||0)>0).sort((a,b)=>st[b].a-st[a].a||nm(a).localeCompare(nm(b)));
    if(art.length){out.push('','🥅 *ARTILHARIA*');art.forEach(id=>out.push(`${nm(id)}: ${st[id].g} gol${st[id].g===1?'':'s'}`))}
    if(gar.length){out.push('','🅰️ *ASSISTÊNCIAS*');gar.forEach(id=>out.push(`${nm(id)}: ${st[id].a} assist.`))}
    // destaques
    const dq=[['mvp','🏆 Craque'],['art','⚽ Artilheiro'],['gar','🅰️ Garçom'],['def','🛡️ Xerife'],['gol','🧤 Melhor goleiro']].filter(([k])=>pr[k]);
    if(dq.length){out.push('','⭐ *DESTAQUES*');dq.forEach(([k,n])=>{const g=ganhadores(p,null,k);out.push(`${g.length>1?n.replace(/Artilheiro|Garçom/,plPremio(k,2)):n}: ${listaE(g.map(nm))}`)})}
    // resumo
    const fe=J.filter(g=>!g.bye&&feito(g)),gols=sum(fe.map(g=>(g.ga||0)+(g.gb||0)));
    if(J.length){out.push('','📌 *RESUMO*',`Jogos disputados: ${fe.length} de ${J.filter(g=>!g.bye).length}`,`Gols: ${gols}${fe.length?` · média de ${(gols/fe.length).toFixed(1).replace('.',',')} por jogo`:''}`)}
    return out.join('\n')}
  if(tipo==='resultado'){const pr=premiosVis(p),st=p.stats||{},out=[`🏁 *RESULTADO · ${dShort(p.data)}*`,''];
    {const cp=p.times?campeaoDe(p):null,vv=p.times?vitDe(p):[];if(cp!=null)out.push(`🏆 Campeão: ${CORES[p.times[cp].cor].e} ${nomeTime(p.times[cp].cor)}`);
      if(formatoDe(p)!=='conv'&&(p.jogos||[]).length){if(cp!=null)out.push('');out.push('⚽ JOGOS');let fa=null;for(const g of p.jogos){if(g.bye||!feito(g))continue;{const cab=g.fase==='liga'&&g.rd?g.rd+'ª rodada':(FASE_N[g.fase]||g.fase);if(cab!==fa){fa=cab;out.push(cab)}}const tn=i=>CORES[p.times[i].cor].e+' '+nomeTime(p.times[i].cor);out.push(`${tn(g.a)} ${g.ga} × ${g.gb} ${tn(g.b)}${g.pa!=null&&g.ga===g.gb?` (pên. ${g.pa}×${g.pb})`:''}`);if((g.gols||[]).length)out.push('   ⚽ '+g.gols.map(e=>nm(e.j)+(e.as?' ('+nm(e.as)+')':'')).join(', '))}out.push('')}
      else if(vv.some(v=>v>0)){p.times.forEach((t,i)=>out.push(`${CORES[t.cor].e} ${nomeTime(t.cor)}: ${vv[i]||0} vitória(s)`));out.push('')}else if(cp!=null)out.push('')}
    if(!premiosSairam(p))out.push(Date.now()<fimAval(p)?`⏳ Os prêmios saem quando a votação fechar (${quandoCurto(fimAval(p))}).`:'⏳ Os prêmios saem em instantes.');
    if(pr.mvp)out.push('🏆 Craque da pelada: *'+nm(pr.mvp)+'*');
    for(const[k,e,f] of[['art','⚽','g'],['gar','🅰️','a']]){const g=ganhadoresVis(p,null,k);if(!g.length)continue;const v=st[g[0]]?.[f]||0;
      out.push(`${e} ${plPremio(k,g.length)}: ${listaE(g.map(id=>'*'+nm(id)+'*'))} (${v} ${f==='g'?(v===1?'gol':'gols'):'assist.'}${g.length>1?' cada':''})`)}
    if(pr.def)out.push('🛡️ Xerife: *'+nm(pr.def)+'*');
    if(pr.gol)out.push('🧤 Melhor goleiro: *'+nm(pr.gol)+'*');
    if(pr.per)out.push('🐢 Pereba da pelada: *'+nm(pr.per)+'*');
    {const pid0=pidOf(p),rn=rankingNotas(p,pid0).filter(x=>x.n!=null).sort((a,b)=>(b.n-a.n)||((b.id===pr.mvp)-(a.id===pr.mvp)));
      if(rn.length){const md=['🥇','🥈','🥉'];out.push('',`⭐ TOP ${Math.min(10,rn.length)} DA PELADA (nota da galera)`);rn.slice(0,10).forEach((x,i)=>out.push(`${md[i]||(i+1)+'º'} ${nm(x.id)} · *${fmtN(x.n)}*`))}
      else if(Date.now()<fimAval(p))out.push('',`⭐ As notas da galera saem quando a avaliação fechar (${quandoCurto(fimAval(p))}).`)}
    const gols=Object.entries(st).filter(([,s])=>s.g>0).sort((a,b)=>b[1].g-a[1].g);
    if(gols.length){out.push('','⚽ GOLS');gols.forEach(([id,s])=>out.push(`• ${nm(id)} ${s.g}`))}
    out.push('','Valeu, rapaziada! Até a próxima 💪');return out.join('\n').replace(/\*/g,'')}
  if(tipo==='prestacao'){const m=ctx.mes||mesAtual(),[y,mm]=m.split('-').map(Number),{mov,ent,sai,aj,saldo}=caixaMes(m),ant=saldoAnterior(m),fim=Math.round((ant+saldo)*100)/100;
    const EVs=eventosMes(m),nomeEv=Object.fromEntries(EVs),ehEv=x=>!!(x.grupo&&nomeEv[x.grupo]),tot=a=>sum(a.map(x=>x.v)),nomes=a=>a.map(x=>nm(x.quem)).join(', ');
    const out=[`📊 *PRESTAÇÃO DE CONTAS*`,`${c.nome} · ${MESES[mm-1]}/${y}`,'',`🏦 Saldo anterior (${nomeMes(mesAnt(m))}): ${BRL(ant)}`];
    const E=mov.filter(x=>x.tipo==='ent'),Sx=mov.filter(x=>x.tipo==='sai');
    // ENTRADAS gerais
    out.push('',`💰 *ENTRADAS: ${BRL(ent)}*`);
    const M=E.filter(x=>x.grupo==='mens');if(M.length)out.push(`• Mensalidades (${M.length}): ${BRL(tot(M))}`,`   ${nomes(M)}`);
    {const fM=EV()||!(precoM(m)>0)?[]:ativos().filter(id=>J(id).tipo==='mensalista'&&!stPag(((S.caixa[m]||{}).mens||{})[id])).map(id=>({quem:id}));if(fM.length)out.push(`   Falta pagar a mensalidade: ${nomes(fM)}`)}
    const D=E.filter(x=>x.grupo==='dia');if(D.length){out.push(`• Diárias (${D.length}): ${BRL(tot(D))}`);const pd=[...new Set(D.map(x=>x.pd))].sort();pd.forEach(dd=>{const a=D.filter(x=>x.pd===dd);out.push(`   ${dBR(dd)}: ${nomes(a)} · ${BRL(tot(a))}`)})}
    E.filter(x=>x.av&&!ehEv(x)).forEach(x=>out.push(`• ${x.cat}${x.d?' ('+dBR(x.d)+')':''}: ${BRL(x.v)}`));
    const Eev=E.filter(ehEv);if(Eev.length)out.push(`• Eventos e cobranças extras: ${BRL(tot(Eev))} (detalhes abaixo)`);
    if(!E.length)out.push('Nenhuma entrada no mês.');
    // SAÍDAS gerais
    out.push('',`💸 *SAÍDAS: ${BRL(sai)}*`);
    Sx.filter(x=>!ehEv(x)).forEach(x=>out.push(`• ${x.cat}${x.d?' ('+dBR(x.d)+')':''}: ${BRL(x.v)}`));
    const Sev=Sx.filter(ehEv);if(Sev.length)out.push(`• Gastos de eventos: ${BRL(tot(Sev))} (detalhes abaixo)`);
    if(!Sx.length)out.push('Nenhuma saída no mês.');
    // um bloco por evento / cobrança extra
    for(const[k,n] of EVs){const en=E.filter(x=>x.grupo===k),ga=Sx.filter(x=>x.grupo===k),pp=k[0]==='p'?S.pel[k.slice(2)]:null,xx=k[0]==='x'?(extrasDe(m).find(([i])=>'x:'+i===k)||[])[1]:null,
        quem=pp?jogaram(pp).filter(id=>pagaEm(pp,id)):xx?(xx.quem||[]).filter(id=>S.jog[id]):[],stDe=id=>stPag(pp?(pp.diarias||{})[id]:((xx&&xx.pag)||{})[id]),
        is=quem.filter(id=>{const st=stDe(id);return st?st.s==='isento':pp&&!(valorDe(pp,id)>0)}).map(id=>({quem:id})),deve=pp&&aberto(pp)?[]:quem.filter(id=>!stDe(id)&&(pp?valorDe(pp,id)>0:true)).map(id=>({quem:id}));if(!en.length&&!ga.length)continue;
      const pagos=en.filter(x=>x.quem),outras=en.filter(x=>!x.quem);
      out.push('',`${k[0]==='p'?'🎉':'🧾'} *${n.toUpperCase()}*`);
      if(pagos.length)out.push(`Entrada: ${BRL(tot(pagos))} (${pagos.length} pagaram)`,`   ${nomes(pagos)}`);
      outras.forEach(x=>out.push(`Entrada · ${x.cat}: ${BRL(x.v)}`));
      if(deve.length)out.push(`Falta pagar: ${nomes(deve)}`);
      if(is.length)out.push(`Isentos: ${nomes(is)}`);
      if(ga.length){out.push('Gastos do evento:');ga.forEach(x=>out.push(`• ${x.cat}: ${BRL(x.v)}`))}
      const r=tot(en)-tot(ga);out.push(`Resultado do evento: ${sinal(Math.round(r*100)/100)}`)}
    const AJ=mov.filter(x=>x.tipo==='aj');if(AJ.length){out.push('',`⚖️ *AJUSTES: ${sinal(aj)}*`);AJ.forEach(x=>out.push(`• ${dBR(x.d)||'--/--'} · ${x.obs}: ${sinal(x.v)}${x.por?' (por '+nm(x.por)+')':''}`))}
    out.push('','*RESUMO*',`🏦 Saldo anterior: ${BRL(ant)}`,`💰 Entradas: + ${BRL(ent)}`,`💸 Saídas: − ${BRL(sai)}`,...(aj?[`⚖️ Ajustes: ${sinal(aj)}`]:[]),`🟰 Resultado do mês: ${sinal(saldo)}`,`🏦 *Saldo em conta (vai para ${nomeMes(mesProx(m))}): ${BRL(fim)}*`);
    const I=mov.filter(x=>x.tipo==='isento'&&!(x.grupo&&nomeEv[x.grupo]));if(I.length){out.push('','🙌 Isentos no mês');I.forEach(x=>out.push(`• ${nm(x.quem)} · ${x.cat}${x.obs?' ('+x.obs+')':''}`))}
    return out.join('\n')}
  if(tipo==='pagamento'){const m=ctx.mes||mesAtual(),d=devedores(m),[y,mm]=m.split('-').map(Number);
    const out=[`💰 *PENDÊNCIAS · ${MESES[mm-1].toUpperCase()}/${y}*`,''];
    if(!d.mens.length&&!d.dia.length&&!d.ext.length)return out.concat(['Tudo pago! Obrigado, galera 🙌']).join('\n');
    if(d.mens.length){out.push(`*Mensalidade* (${BRL(precoM(m))})`);d.mens.forEach(id=>out.push('• '+nm(id)))}
    if(d.dia.length){out.push('',EV()?'*Eventos*':`*Diárias*`);d.dia.forEach(x=>out.push(`• ${nm(x.id)} · ${dShort(x.data)} · ${BRL(x.pid&&S.pel[x.pid]?valorDe(S.pel[x.pid],x.id):precoD(m))}`))}
    d.ext.forEach(x=>{out.push('',`*${x.nome}* (${BRL(x.v)})`);x.ids.forEach(id=>out.push('• '+nm(id)))});
    if(mpOn())out.push('','Pague pelo app Pelota FC: o Pix é confirmado na hora. 📲');return out.join('\n')}
  if(tipo==='convite'){const j=ctx.jid?J(ctx.jid):null;
    return[`Fala${j?', '+(j.apelido||j.nome.split(' ')[0]):''}! 👋`,`Você está convidado pra *${c.nome}*.`,(()=>{const pe2=atual();return pe2?`⏰ Próxima: *${dLong(pe2[1].data)}* às *${pe2[1].hora||c.hora}*`:EV()?'Datas livres: o administrador avisa cada pelada no app':`⏰ ${[0,6].includes(Number(c.dia))?'Todo':'Toda'} ${DIAS[c.dia].toLowerCase()} às ${c.hora}`})(),(()=>{const pe2=atual(),LL=localDe(pe2&&pe2[1]);return LL?'📍 '+LL.nome+(LL.end?' · '+LL.end:'')+(LL.url?'\n🗺️ '+LL.url:''):''})(),linkConvite()?'\nEntre na pelada pelo app: '+linkConvite():'',comoInstalar(GRUPO&&GRUPO.codigo),'\nConfirma por aqui se topa!'].filter(Boolean).join('\n')}
  return'';
}

/* ---------- caixa ---------- */
function mesAtual(){const d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)}
function devedores(m){
  const cx=S.caixa[m]||{},mens=EV()||!(precoM(m)>0)?[]:ativos().filter(id=>J(id).tipo==='mensalista'&&!stPag((cx.mens||{})[id]));
  const dia=[];for(const[pid,p] of Object.entries(S.pel)){if(!p.data.startsWith(m)||(p.status!=='encerrada'&&!PA(p))||!(precoDP(p)>0))continue;
    if(!aberto(p))for(const id of jogaram(p))if(pagaEm(p,id)&&valorDe(p,id)>0&&!stPag((p.diarias||{})[id]))dia.push({id,data:p.data,pid})}
  const ext=extrasDe(m).filter(([,x])=>x.v>0).map(([xid,x])=>({xid,nome:x.nome,v:Number(x.v),ids:(x.quem||[]).filter(id=>S.jog[id]&&!stPag((x.pag||{})[id]))})).filter(x=>x.ids.length);
  return{mens,dia,ext};
}

/* ---------- nível da pelada (estrelas) ---------- */
function nivelPelada(){const ids=ativos();if(ids.length<4)return null;
  const m=sum(ids.map(notaAtual))/ids.length;return Math.max(0,Math.min(5,Math.round(m)/2))}
function starsHTML(v){return`<span class="stars" aria-label="${String(v).replace('.',',')} de 5 estrelas">★★★★★<span style="width:${v/5*100}%">★★★★★</span></span>`}
function nivelVisivel(){return ADM()||!!cfg().nivelPublico}

/* ---------- notificações ---------- */
function prefs(){const p={};for(const k in NOTIF)p[k]=NOTIF[k].def;return Object.assign(p,cfg().notif||{})}
function feedItems(){
  const out=[...((S.feed||{}).items||[])];
  for(const[u,doc] of Object.entries(S.pres||{})){const j=doc.jogador;if(!j||!S.jog[j])continue;
    for(const[pid,r] of Object.entries(doc.pel||{})){const p=S.pel[pid];if(!p||!r.t)continue;const q=' · '+dShort(p.data);
      let tipo,texto;
      if(r.s==='sim'){const l=lista(p,pid);if(l.aguardando.includes(j)){tipo='pedido';texto=ehDiarista(j)?`${nm(j)} (diarista) pediu vaga pelo app e entrou na fila de convocação`:`${nm(j)} (${J(j).tipo}) pediu vaga pelo app. Toque em Liberar na lista`}else if(l.espera.includes(j)){tipo='espera';texto=`${nm(j)} confirmou pelo app e está na espera`}else{tipo='confirmou';texto=`${nm(j)} confirmou pelo app`}}
      else if(r.a==='sim'){tipo='desistiu';texto=`${nm(j)} desistiu pelo app`}
      else{tipo='naoVai';texto=`${nm(j)} respondeu pelo app que não vai`}
      out.push({id:u+pid,tipo,texto:texto+q,t:r.t})}}
  for(const doc of Object.values(S.pres||{})){const x=doc&&doc.posTroca,j=doc&&doc.jogador;if(x&&j&&S.jog[j])out.push({id:'pos'+j+x.t,tipo:'posicao',texto:`${nm(j)} mudou de posição: ${POS[x.de]||x.de} → ${POS[x.para]||x.para}`,t:x.t})}
  return out.sort((a,b)=>b.t-a.t);
}
/* notificações de cada jogador (calculadas a partir dos dados da pelada) */
function meuJogador(){const d=myId&&S.pres[myId];return d&&S.jog[d.jogador]?d.jogador:null}
function itensJogador(){
  const j=meuJogador(),out=[];
  for(const m of ((S.mural||{}).items||[]))out.push({id:'m'+m.id,tipo:'recado',titulo:m.titulo||'Recado do administrador',texto:m.txt,t:m.t,longo:true,...(m.p&&S.pel[m.p]&&S.pel[m.p].status!=='encerrada'?{act:'tab-jogo'}:{})});
  if(!j)return out.sort((a,b)=>b.t-a.t);
  {const t=(S.cob||{}).t,L=t?minhasPendencias().filter(x=>!x.ate):[]; // "Cobrar no app": some do sino quando a pessoa paga
    if(L.length)out.push({id:'cob'+S.cob.id,tipo:'recado',titulo:'Pagamento em aberto',texto:L.map(x=>`${x.desc}: ${BRL(x.v)}`).join(' · ')+'. Este aviso foi só para você.',t})}
  const c=cfg();
  for(const[pid,p] of Object.entries(S.pel)){const q=dShort(p.data)+' das '+horarioTxt(p),LL=localDe(p),onde=LL?' · '+LL.nome:'';
    if(p.avalEm&&Object.keys(p.aval||{}).length&&jogaram(p).includes(j)){const rn=rankingNotas(p,pid).filter(x=>x.n!=null),i=rn.findIndex(x=>x.id===j);
      out.push({id:'notas'+pid,tipo:'resultado',titulo:'Saíram as notas',texto:`Pelada de ${dShort(p.data)}: ${i>=0?`sua nota foi ${fmtN(rn[i].n)} (${i+1}º de ${rn.length}).`:'veja a relação das notas.'}`,t:p.avalEm,act:'notas',arg:pid})}
    if(p.status==='encerrada'){
      const st=(p.stats||{})[j],nj=notaJogo(p,pid,j);if(p.encerradaEm&&jogaram(p).includes(j))out.push({id:'enc'+pid,tipo:'resultado',titulo:'Resultado da pelada',texto:`Pelada de ${dShort(p.data)} encerrada.${typeof nj==='number'?' Sua nota: '+fmtN(nj)+'.':''}${st?.g?' Gols: '+st.g+'.':''}`,t:p.encerradaEm});
      const nomes={mvp:'craque da pelada',art:'artilheiro',gar:'garçom',def:'xerife',gol:'melhor goleiro'};
      for(const k in nomes)if(ganhadores(p,pid,k).includes(j)&&p.encerradaEm)out.push({id:'pr'+pid+k,tipo:'resultado',titulo:'Parabéns! 🏆',texto:`Você foi o ${nomes[k]} da pelada de ${dShort(p.data)}.`,t:Math.max(p.encerradaEm,p.avalEm||0)+1});
      continue}
    const l=lista(p,pid),r=respDe(p,pid)[j];
    const t0=p.criadoEm||0;
    out.push({id:'nova'+pid,tipo:'convoca',titulo:'Pelada marcada',texto:`${q}${onde}. ${l.vagas>l.escalados.length?`Temos ${l.vagas-l.escalados.length} vaga(s) na linha. Confirme sua presença!`:'A lista está cheia, mas você pode entrar na espera.'}`,t:t0,act:'tab-jogo'});
    for(const[aid,a] of Object.entries(S.avisos)){if(a.ativo===false||!['convocacao','cobrar','lista'].includes(a.tipo))continue;
      const{last}=ocorrencias(a);if(last.getTime()<t0||last>new Date())continue;
      if(!r||!r.s||r.t>last.getTime())out.push({id:'lem'+pid+aid+iso(last),tipo:'convoca',titulo:'Lembrete',texto:`Você ainda não confirmou a pelada de ${q}. ${l.vagas>l.escalados.length?'Restam '+(l.vagas-l.escalados.length)+' vaga(s).':'Lista cheia, ainda dá para entrar na espera.'}`,t:last.getTime(),act:'tab-jogo'})}
    const ap=(p.aprov||{})[j];if(ap&&r&&r.s==='sim'&&l.escalados.concat(l.gks).includes(j))out.push({id:'lib'+pid+ap,tipo:'convoca',titulo:'Vaga liberada ✅',texto:`O administrador liberou sua vaga na pelada de ${q}.`,t:ap});
    if(timesPub(p)&&p.sorteadoEm){const ti=p.times.findIndex(tm=>tm.gk===j||tm.ids.includes(j));
      if(ti>=0)out.push({id:'times'+pid+(p.publicadoEm||p.sorteadoEm),tipo:'convoca',titulo:'Times sorteados',texto:`Você está ${/^time /i.test(nomeTime(p.times[ti].cor))?'no':'no time'} ${nomeTime(p.times[ti].cor)} ${CORES[p.times[ti].cor].e} na pelada de ${q}.`,t:p.sorteadoEm})}}
  const pa=avalPendenteJogador();if(pa){const[pid,p]=pa;if(p.encerradaEm)out.push({id:'aval'+pid,tipo:'convoca',titulo:'Avalie o campo',texto:`Como estava o ${S.locais[p.localId].nome} na pelada de ${dShort(p.data)}? Avalie gramado, atendimento, ambiente, banheiros e tamanho.`,t:p.encerradaEm+2})}
  return out.filter(x=>x.t).sort((a,b)=>b.t-a.t);
}
// "Limpar" no sino: some com tudo até agora, só para quem limpou (e neste aparelho); o que tiver mais de 30 dias some sozinho
function limpoEm(){let v=0;try{v=Number(localStorage.getItem('pelada.limpo.'+GID+'.'+(myId||'x')))||0}catch(e){}return Math.max(v,Date.now()-30*864e5)}
function botaoLimpar(){return'<button class="btn block nf-limpar" data-act="nf-limpar">🧹 Limpar notificações</button>'}
function vistoLocal(){try{return Number(localStorage.getItem('pelada.visto.'+(myId||'x')))||0}catch(e){return 0}}
function marcarVisto(){try{localStorage.setItem('pelada.visto.'+(myId||'x'),String(Date.now()))}catch(e){}}
function itensRecado(){return((S.mural||{}).items||[]).map(m=>({id:'m'+m.id,tipo:'recado',titulo:m.titulo||'Recado do administrador',texto:m.txt,t:m.t,longo:true}))}
// recados que o administrador ainda não viu: conta pelo aparelho dele, e só os dos últimos 3 dias
function recadosNovos(){const v=Math.max(vistoLocal(),limpoEm(),Date.now()-3*864e5);return itensRecado().filter(i=>i.t>v)}
function itensVisiveis(){if(ADM()){const pr=prefs();return feedItems().filter(i=>pr[i.tipo]!==false).concat(itensRecado()).sort((a,b)=>b.t-a.t)}return itensJogador()}
const PUSH_VISTOS=new Set();let PUSH_PRONTO=false;
function checarPush(){
  if(!ready)return;const its=itensVisiveis();
  if(!PUSH_PRONTO){its.forEach(i=>PUSH_VISTOS.add(i.id));PUSH_PRONTO=true;return}
  const novos=its.filter(i=>!PUSH_VISTOS.has(i.id));novos.forEach(i=>PUSH_VISTOS.add(i.id));
  const i=novos.find(x=>Date.now()-x.t<10*60e3);if(!i)return;
  const el=document.getElementById('push');el.innerHTML=`<span class="ic">⚽</span><span class="grow"><b>${esc(cfg().nome)} · ${esc(i.titulo||NOTIF[i.tipo]?.n||'Notificação')}</b><span>${esc(String(i.texto).slice(0,140))}</span></span>`;
  el.hidden=false;clearTimeout(checarPush.t);checarPush.t=setTimeout(()=>el.hidden=true,6000);
}
function naoLidas(){
  if(!ADM()){const v=vistoLocal();return itensJogador().filter(i=>i.t>v).length}
  const f=S.feed||{},visto=f.visto||0,pr=prefs();
  return feedItems().filter(i=>i.t>visto&&pr[i.tipo]!==false).length+(pr.aviso?avisosVencidos().length:0)+recadosNovos().length;
}
function notificar(evs){
  const pr=prefs();evs=evs.filter(e=>pr[e.tipo]);if(!evs.length)return;
  const now=Date.now(),f=S.feed||{items:[],visto:0};
  const novos=evs.map((e,i)=>({id:uid('e'),tipo:e.tipo,texto:e.texto,t:now+i}));
  put('eventos/feed',{...f,items:novos.reverse().concat(f.items||[]).slice(0,80)});
}
function eventosPresenca(p,before,after,j,cur,v){
  const quando=' · '+dShort(p.data),evs=[];
  if(v==='sim'&&cur!=='sim'){
    if(after.espera.includes(j))evs.push({tipo:'espera',texto:`${nm(j)} confirmou e foi para a espera (${after.espera.indexOf(j)+1}º)${quando}`});
    else evs.push({tipo:'confirmou',texto:`${nm(j)} confirmou presença (${after.escalados.length}/${after.vagas})${quando}`});
    if(after.escalados.length>=after.vagas&&before.escalados.length<before.vagas)evs.push({tipo:'cheia',texto:`Lista completa: ${after.vagas} na linha${quando}`});
  }
  if(cur==='sim'&&v!=='sim')evs.push({tipo:'desistiu',texto:`${nm(j)} desistiu${quando}`});
  if(cur!=='sim'&&v==='nao')evs.push({tipo:'naoVai',texto:`${nm(j)} não vai${quando}`});
  for(const id of after.escalados)if(!before.escalados.includes(id)&&id!==j)evs.push({tipo:'subiu',texto:`${nm(id)} saiu da espera e entrou na lista${quando}`});
  notificar(evs);
}
function quandoTxt(t){const d=new Date(t),hoje=new Date();const h=pad(d.getHours())+':'+pad(d.getMinutes());
  return iso(d)===iso(hoje)?'hoje '+h:DIAS3[d.getDay()]+' '+pad(d.getDate())+'/'+pad(d.getMonth()+1)+' '+h}
function sheetNotif(){
  document.getElementById('push').hidden=true;
  if(!ADM()){const v=vistoLocal(),lim=limpoEm(),its=itensJogador().filter(i=>i.t>lim).slice(0,40);
    openSheet('Notificações',`<div class="stack">${its.length?botaoLimpar():''}<div class="panel"><div class="list">${its.length?its.map(i=>`<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">${i.t>v?'<span class="dot-new"></span>':''}${esc(i.titulo||'')}</div>${i.longo?`<div class="recado">${esc(i.texto).replace(/\*([^*\n]+)\*/g,'<b>$1</b>')}</div>`:`<div>${esc(i.texto)}</div>`}<div class="sub">${quandoTxt(i.t)}</div></div></div>`).join(''):`<div class="empty">${meuJogador()?'Nada novo por aqui.':'Escolha seu nome na aba Jogo para receber as notificações da pelada.'}</div>`}</div></div>
      </div>`);
    marcarVisto();render();return}
  const f=S.feed||{},visto=f.visto||0,pr=prefs(),A=ADM();
  const due=pr.aviso?avisosVencidos():[];
  const lim=limpoEm(),items=itensVisiveis().filter(i=>i.t>lim).slice(0,40),vr=new Set(recadosNovos().map(i=>i.id));
  let h=`<div class="stack">${items.length?botaoLimpar():''}<div class="panel"><div class="list">`;
  for(const v of due)h+=`<div class="item"><div class="grow"><div class="name"><span class="dot-new"></span>${jaNoApp(v)?'Repassar no WhatsApp':'Hora de mandar'}: ${esc(avN(v.a))}</div><div class="sub">${jaNoApp(v)?subVerde()+' · ':''}${DIAS3[v.when.getDay()]} ${pad(v.when.getHours())}:${pad(v.when.getMinutes())}</div></div><button class="btn sm" data-act="msg" data-v="${v.a.tipo}" data-aviso="${v.id}" data-key="${v.key}">Gerar</button></div>`;
  for(const i of items)if(i.longo)h+=`<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">${vr.has(i.id)?'<span class="dot-new"></span>':''}📣 ${esc(i.titulo)}</div><div class="recado">${recadoTxt(i.texto)}</div><div class="sub">Recado para todos · ${quandoTxt(i.t)}</div></div></div>`;
  else h+=`<div class="item"><div class="grow"><div class="name">${i.t>visto?'<span class="dot-new"></span>':''}${esc(i.texto)}</div><div class="sub">${esc(NOTIF[i.tipo]?.n||'')} · ${quandoTxt(i.t)}</div></div>${i.act==='agenda'?`<button class="btn sm primary" data-act="agenda" data-l="${i.arg}">Responder</button>`:''}</div>`;
  if(!due.length&&!items.length)h+='<div class="empty">Nada novo por aqui.</div>';
  h+='</div></div>';
  // o sino mostra só o que chegou; as escolhas dos avisos ficam na aba Avisos (pedido do dono)
  openSheet('Notificações',h+'</div>');
  marcarVisto();render();
  if(A&&feedItems().some(i=>i.t>visto))put('eventos/feed',{...f,items:f.items||[],visto:Date.now()});
}

/* ---------- artes para redes sociais ---------- */
const ART={bg1:'#0B3F20',bg2:'#17602F',chalk:'rgba(255,255,255,.13)',y:'#F2C12E',w:'#FFFFFF',w2:'rgba(255,255,255,.72)'};
const POSCOR={GOL:'#C99A10',ZAG:'#3F7BC6',LAT:'#1A9393',VOL:'#5E8C1F',MEI:'#8E5FC0',ATA:'#D2533B'};
const PREMIO={mvp:{t:'Craque da pelada',s:'CRAQUE'},art:{t:'Artilheiro',s:'ARTILHEIRO'},gar:{t:'Garçom',s:'GARÇOM'},def:{t:'Xerife',s:'XERIFE'},gol:{t:'Melhor goleiro',s:'GOLEIRO'}};
const PREMIOS_ARTE=['mvp','art','gar','def','gol'];const POS_XERIFE=['ZAG','VOL'];
async function fontsReady(){try{await Promise.all(['800 120px "Saira Condensed"','700 60px "Saira Condensed"','600 36px Figtree','500 30px Figtree'].map(f=>document.fonts.load(f)).concat([carregarImg(ICONE_APP)]))}catch(e){}}
/* marca do Pelota FC, bem discreta, no rodapé de todas as artes */
const ICONE_APP='icon-192.png';
function marcaApp(ctx,W,H){const im=FOTO_CACHE[ICONE_APP],s=56,txt='PELOTA FC';ctx.save();ctx.globalAlpha=.72;ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=6;
  ctx.font='700 34px Figtree, sans-serif';const tw=ctx.measureText(txt).width+txt.length*3.5,tot=(im?s+16:0)+tw,x0=(W-tot)/2,y=H-32-s;
  if(im){ctx.save();ctx.beginPath();ctx.roundRect(x0,y,s,s,13);ctx.clip();ctx.drawImage(im,x0,y,s,s);ctx.restore()}
  ctx.fillStyle='#fff';ctx.textAlign='left';ctx.textBaseline='middle';let x=(im?x0+s+16:x0);for(const ch of txt){ctx.fillText(ch,x,y+s/2+1);x+=ctx.measureText(ch).width+3.5}
  ctx.restore();ctx.textBaseline='alphabetic'}
function fit(ctx,text,maxW,size,weight,fam){let s=size;do{ctx.font=`${weight} ${s}px ${fam}`;s-=4}while(ctx.measureText(text).width>maxW&&s>20);return s+4}
function campo(ctx,W,H){
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,ART.bg1);g.addColorStop(1,ART.bg2);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,255,255,.035)';for(let y=0;y<H;y+=180)ctx.fillRect(0,y,W,90);
  ctx.strokeStyle=ART.chalk;ctx.lineWidth=6;
  ctx.strokeRect(40,40,W-80,H-80);
  ctx.beginPath();ctx.moveTo(40,H/2);ctx.lineTo(W-40,H/2);ctx.stroke();
  ctx.beginPath();ctx.arc(W/2,H/2,150,0,Math.PI*2);ctx.stroke();
  ctx.strokeRect(W/2-260,H-40-200,520,200);ctx.strokeRect(W/2-260,40,520,200);
  // brilho, linhas de velocidade e retícula
  const gl=ctx.createRadialGradient(W*.8,H*.18,10,W*.8,H*.18,W*.7);gl.addColorStop(0,'rgba(242,193,46,.22)');gl.addColorStop(1,'rgba(242,193,46,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.translate(W,0);ctx.rotate(Math.PI/5);
  for(let i=0;i<26;i++){const y=-200+i*70+((i*37)%23),len=200+((i*97)%380),x=-((i*53)%300)-100;
    ctx.fillStyle=i%5===0?'rgba(242,193,46,.35)':'rgba(255,255,255,.08)';ctx.fillRect(x-len,y,len,i%5===0?6:3)}
  ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.10)';for(let y=0;y<9;y++)for(let x=0;x<9;x++){ctx.beginPath();ctx.arc(70+x*26,H-300+y*26,Math.max(.5,5-(x+y)*.45),0,Math.PI*2);ctx.fill()}
  ctx.fillStyle=ART.y;ctx.beginPath();ctx.moveTo(W-40,40);ctx.lineTo(W-40,150);ctx.lineTo(W-150,40);ctx.closePath();ctx.fill();
  ctx.fillStyle='#F0662A';ctx.beginPath();ctx.moveTo(40,H-40);ctx.lineTo(40,H-130);ctx.lineTo(130,H-40);ctx.closePath();ctx.fill();
}
function premioStat(p,k,quem){const id=quem||premiosVis(p)[k],s=(p.stats||{})[id]||{};
  if(k==='art')return(s.g||0)+(s.g===1?' GOL':' GOLS');
  if(k==='gar')return(s.a||0)+(s.a===1?' ASSISTÊNCIA':' ASSISTÊNCIAS');
  const n=notaJogo(p,pidOf(p),id);return typeof n==='number'?'NOTA '+fmtN(n):'';
}
function cabecalho(ctx,W,p){
  const c=cfg();ctx.textBaseline='alphabetic';
  ctx.fillStyle=ART.w2;ctx.font='600 34px Figtree, sans-serif';ctx.textAlign='left';ctx.fillText(c.nome.toUpperCase(),90,130);
  ctx.textAlign='right';ctx.fillText(dShort(p.data),W-90,130);ctx.textAlign='left';
}
function arteGeral(p,story){
  const W=1080,H=story?1920:1350,oy=story?170:0,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  campo(ctx,W,H);ctx.save();ctx.translate(0,oy);cabecalho(ctx,W,p);ctx.restore();
  ctx.fillStyle=ART.y;fit(ctx,'DESTAQUES',W-170,story?170:150,800,'"Saira Condensed", Impact, sans-serif');ctx.fillText('DESTAQUES',86,290+oy);
  ctx.fillStyle=ART.w;ctx.font=`700 ${story?66:58}px "Saira Condensed", Impact, sans-serif`;ctx.fillText('DA PELADA',92,(story?370:355)+oy);
  const PR=premiosVis(p),ks=PREMIOS_ARTE.filter(k=>PR[k]);
  const top=(story?470:430)+oy,rowH=Math.min(story?250:210,(H-top-(story?260:110))/Math.max(1,ks.length));
  ks.forEach((k,i)=>{const y=top+i*rowH,id=PR[k],gs=ganhadores(p,null,k);
    ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.roundRect(80,y,W-160,rowH-24,22);ctx.fill();
    const cy=y+(rowH-24)/2,n=gs.length,R=n>1?50:62,passo=n>1?74:0,c0=80+28+R,cx=c0+passo*(n-1)-(n>1?-R+62-24:0);
    // empate: as fotos dos ganhadores ficam lado a lado, um pouco sobrepostas
    for(let q=n-1;q>=0;q--){const g=gs[q],x=c0+passo*q,im=imgDe(g);ctx.fillStyle=POSCOR[J(g).pos]||'#555';ctx.beginPath();ctx.arc(x,cy,R,0,Math.PI*2);ctx.fill();
      if(im)circFoto(ctx,im,x,cy,R);
      ctx.strokeStyle=ART.w;ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,cy,R,0,Math.PI*2);ctx.stroke();
      if(!im){ctx.fillStyle=ART.w;ctx.textAlign='center';ctx.font=`800 ${n>1?44:54}px "Saira Condensed", Impact, sans-serif`;ctx.fillText(initials(nm(g)),x,cy+(n>1?15:19));ctx.textAlign='left'}}
    const tx=cx+92;ctx.fillStyle=ART.y;ctx.font='700 34px "Saira Condensed", Impact, sans-serif';ctx.fillText((n>1?plPremio(k,n):PREMIO[k].t).toUpperCase(),tx,cy-28);
    const stat=premioStat(p,k),nome=listaE(gs.map(g=>n>1?nm(g).split(' ')[0]:nm(g))).toUpperCase();ctx.font='800 46px "Saira Condensed", Impact, sans-serif';const sw=stat?ctx.measureText(stat).width:0;
    ctx.fillStyle=ART.w;fit(ctx,nome,W-160-28-(tx-80)-(n>1?0:sw+50),78,800,'"Saira Condensed", Impact, sans-serif');ctx.fillText(nome,tx,cy+42);
    if(stat){ctx.fillStyle=ART.y;ctx.font='800 46px "Saira Condensed", Impact, sans-serif';ctx.textAlign='right';if(n>1)ctx.font='700 34px "Saira Condensed", Impact, sans-serif';ctx.fillText(n>1?stat.replace(/ASSIST.*/,'ASSIST.')+' CADA':stat,W-80-28,n>1?cy-28:cy+40);ctx.textAlign='left'}
  });
  marcaApp(ctx,W,H);return cv;
}
function arteIndividual(p,k){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const id=premiosDe(p)[k],j=J(id),FAM='"Saira Condensed", Impact, sans-serif';
  campo(ctx,W,H);cabecalho(ctx,W,p);
  ctx.textAlign='center';ctx.fillStyle=ART.y;fit(ctx,PREMIO[k].t.toUpperCase(),W-180,130,800,FAM);ctx.fillText(PREMIO[k].t.toUpperCase(),W/2,300);
  const cy=600,im=imgDe(id);ctx.fillStyle=POSCOR[j.pos]||'#555';ctx.beginPath();ctx.arc(W/2,cy,200,0,Math.PI*2);ctx.fill();
  if(im)circFoto(ctx,im,W/2,cy,200);
  ctx.strokeStyle=ART.y;ctx.lineWidth=12;ctx.beginPath();ctx.arc(W/2,cy,200,0,Math.PI*2);ctx.stroke();
  if(!im){ctx.fillStyle=ART.w;ctx.font=`800 190px ${FAM}`;ctx.fillText(initials(nm(id)),W/2,cy+66)}
  ctx.fillStyle=ART.w;fit(ctx,nm(id).toUpperCase(),W-160,170,800,FAM);ctx.fillText(nm(id).toUpperCase(),W/2,965);
  ctx.fillStyle=ART.w2;ctx.font='600 36px Figtree, sans-serif';ctx.fillText(POS[j.pos].toUpperCase(),W/2,1025);
  const stat=premioStat(p,k);
  if(stat){ctx.font=`800 84px ${FAM}`;const sw=ctx.measureText(stat).width+90;
    ctx.fillStyle=ART.y;ctx.beginPath();ctx.roundRect(W/2-sw/2,1080,sw,120,18);ctx.fill();
    ctx.fillStyle='#1E1700';ctx.fillText(stat,W/2,1168)}
  ctx.textAlign='left';marcaApp(ctx,W,H);return cv;
}
/* escudo da pelada: imagem enviada pelo admin ou escudo com as iniciais */
const ESC_CORES=['#1B6A36','#C0392B','#2F6FD0','#7E57C2','#E8742A','#0E7C7B','#9A6B00'];
function corEscudo(){const g=GID||'x';let x=0;for(const ch of g)x=(x*31+ch.charCodeAt(0))>>>0;return ESC_CORES[x%ESC_CORES.length]}
function desenharEscudo(ctx,x,y,w,h){const im=cfg().escudo?FOTO_CACHE[cfg().escudo]:null;
  if(im){const k=Math.min(w/im.naturalWidth,h/im.naturalHeight),iw=im.naturalWidth*k,ih=im.naturalHeight*k;ctx.save();ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=16;ctx.drawImage(im,x+(w-iw)/2,y+(h-ih)/2,iw,ih);ctx.restore();return}
  const p=(a,b)=>[x+w*a,y+h*b];ctx.save();ctx.beginPath();[[.5,0],[1,.12],[1,.58],[.5,1],[0,.58],[0,.12]].forEach(([a,b],i)=>{const[px,py]=p(a,b);i?ctx.lineTo(px,py):ctx.moveTo(px,py)});ctx.closePath();
  ctx.shadowColor='rgba(0,0,0,.4)';ctx.shadowBlur=16;ctx.fillStyle=corEscudo();ctx.fill();ctx.shadowColor='transparent';ctx.lineWidth=Math.max(4,w*.04);ctx.strokeStyle='#F2C12E';ctx.stroke();
  const ini=(cfg().nome||'P').split(/\s+/).filter(t=>t.length>2||/^[A-ZÀ-Ú]/.test(t)).slice(0,2).map(t=>t[0]).join('').toUpperCase()||'P';
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font=`800 ${Math.round(h*.38)}px "Saira Condensed", Impact, sans-serif`;ctx.fillText(ini,x+w/2,y+h*.56);ctx.restore()}
/* arte estilo pôster: título gigante empilhado, foto grande em círculo com anéis */
const POSTER_TIT={mvp:['CRA','QUE'],art:['ARTI','LHEIRO'],gar:['GAR','ÇOM'],def:['XERIFE',''],gol:['GOLEI','RO']};
function espacado(ctx,txt,x,y,sp){ctx.save();ctx.textAlign='left';let w=0;for(const ch of txt)w+=ctx.measureText(ch).width+sp;w-=sp;let cx=x-w/2;for(const ch of txt){ctx.fillText(ch,cx,y);cx+=ctx.measureText(ch).width+sp}ctx.restore()}
/* texto espaçado que sempre cabe na largura: diminui a letra; se ainda não couber, tira o CEP; por último, corta com "…" */
function espacadoCabe(ctx,txt,x,y,sp,size,min,weight,fam,maxW=940){const larg=t=>[...t].reduce((w,ch)=>w+ctx.measureText(ch).width+sp,-sp),cabe=t=>{for(let s=size;s>=min;s-=1){ctx.font=`${weight} ${s}px ${fam}`;if(larg(t)<=maxW)return true}return false};
  if(!cabe(txt)){txt=txt.replace(/[\s,·-]*\d{5}-?\d{3}\s*$/,'');if(!cabe(txt)){while(txt.length>8&&larg(txt+'…')>maxW)txt=txt.slice(0,-1).trimEnd();txt+='…'}}
  espacado(ctx,txt,x,y,sp)}
function artePoster(p,k,story,quem){
  const W=1080,H=story?1920:1350,Y=story?{top:230,tit:300,cx:660,cy:1170,R:350,rod:190,tw:560,ts:300}:{top:110,tit:180,cx:770,cy:660,R:300,rod:182,tw:470,ts:250},cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const id=quem||premiosDe(p)[k],j=J(id),FAM='"Saira Condensed", Impact, sans-serif',c=cfg(),L=S.locais[p.localId]||{};
  // fundo: verde profundo com listras finas verticais
  const g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#06291A');g.addColorStop(.55,'#0B3F20');g.addColorStop(1,'#04170E');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='rgba(255,255,255,.035)';for(let x=0;x<W;x+=9)ctx.fillRect(x,0,3,H);
  const gl=ctx.createRadialGradient(Y.cx-50,Y.cy-40,40,Y.cx-50,Y.cy-40,620);gl.addColorStop(0,'rgba(242,193,46,.16)');gl.addColorStop(1,'rgba(242,193,46,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
  // anéis concêntricos atrás da foto
  const cx=Y.cx,cy=Y.cy,R=Y.R;ctx.lineCap='butt';
  [[R+40,4,'#F2C12E',[-.5,1.1]],[R+80,14,'rgba(242,193,46,.55)',[2.3,3.6]],[R+80,14,'rgba(240,102,42,.7)',[4.1,5.0]],[R+125,4,'rgba(255,255,255,.25)',[-1.3,.4]],[R+125,4,'rgba(255,255,255,.25)',[1.6,2.9]],[R+165,22,'rgba(240,102,42,.55)',[-.15,.5]],[R+165,22,'rgba(242,193,46,.35)',[3.3,4.0]]]
    .forEach(([r,lw,col,[a,b]])=>{ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();ctx.arc(cx,cy,r,a,b);ctx.stroke()});
  // foto
  const im=imgDe(id);ctx.fillStyle=POSCOR[j.pos]||'#555';ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
  if(im)circFoto(ctx,im,cx,cy,R);else{ctx.fillStyle='rgba(255,255,255,.95)';ctx.textAlign='center';ctx.font=`800 300px ${FAM}`;ctx.fillText(initials(nm(id)),cx,cy+105)}
  // nome da pelada no topo, espaçado
  ctx.fillStyle='#FFFFFF';ctx.font='700 40px "Saira Condensed", Impact, sans-serif';espacado(ctx,(c.nome||'PELADA').toUpperCase(),W/2,Y.top,14);
  // título gigante empilhado
  const [t1,t2]=POSTER_TIT[k]||[PREMIO[k].s,''];ctx.textAlign='left';
  ctx.save();ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=18;ctx.shadowOffsetX=6;ctx.shadowOffsetY=6;ctx.fillStyle='#FFFFFF';
  const sz=fit(ctx,t1.length>=t2.length?t1:t2,Y.tw,Y.ts,800,FAM);ctx.font=`800 ${sz}px ${FAM}`;
  ctx.fillText(t1,80,Y.tit+sz*.82);ctx.fillText(t2,80,Y.tit+sz*.82+sz*.86);ctx.restore();
  const yb=Y.tit+sz*.82+(t2?sz*.86:0);
  ctx.fillStyle='#F2C12E';ctx.font=`800 92px ${FAM}`;ctx.fillText(k==='gol'?'DA PELADA':'DA PELADA',84,yb+100);
  ctx.fillStyle='rgba(255,255,255,.85)';ctx.font=`700 52px ${FAM}`;const dt=p.data.split('-').reverse().join('/');ctx.fillText(dt,88,yb+165);
  // número do prêmio
  const stat=premioStat(p,k,id);if(stat){ctx.font=`800 60px ${FAM}`;const sw=ctx.measureText(stat).width+56;ctx.fillStyle='#F2C12E';ctx.beginPath();ctx.roundRect(80,yb+200,sw,86,10);ctx.fill();ctx.fillStyle='#1E1700';ctx.fillText(stat,108,yb+264)}
  desenharEscudo(ctx,74,yb+(stat?315:205),210,245);
  // nome do jogador, inclinado, abaixo da foto
  const nome=nm(id).toUpperCase();ctx.save();ctx.translate(cx+10,cy+R+60);ctx.rotate(-.06);ctx.fillStyle='#FFFFFF';ctx.textAlign='center';
  const ns=fit(ctx,nome,620,130,800,FAM);ctx.font=`italic 800 ${ns}px ${FAM}`;ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=14;ctx.fillText(nome,0,0);ctx.restore();
  // local no rodapé
  ctx.textAlign='center';ctx.fillStyle='#FFFFFF';
  if(L.nome)espacadoCabe(ctx,L.nome.toUpperCase(),W/2,H-Y.rod,8,40,28,700,FAM);
  if(L.end){ctx.fillStyle='rgba(255,255,255,.8)';espacadoCabe(ctx,'📍 '+L.end.toUpperCase(),W/2,H-Y.rod+50,4,32,25,600,FAM)}
  ctx.textAlign='left';marcaApp(ctx,W,H);return cv}
/* arte de convocação: estádio à noite, escudo no centro, faixa com a data */
/* cores do escudo: as duas cores mais fortes da imagem (ignora fundo transparente, branco e preto) */
let CORES_ESC=null;
function coresDoEscudo(){const src=cfg().escudo,im=src&&FOTO_CACHE[src];if(!im)return[];if(CORES_ESC&&CORES_ESC.src===src)return CORES_ESC.c;
  const n=64,cv=document.createElement('canvas');cv.width=n;cv.height=n;const x=cv.getContext('2d');let px;
  try{x.drawImage(im,0,0,n,n);px=x.getImageData(0,0,n,n).data}catch(e){return[]}
  const bins={};for(let i=0;i<px.length;i+=4){const[R,G,B,A]=[px[i],px[i+1],px[i+2],px[i+3]];if(A<200)continue;
    const mx=Math.max(R,G,B),mn=Math.min(R,G,B),l=(mx+mn)/510,sat=mx===mn?0:(mx-mn)/(255-Math.abs(mx+mn-255));if(sat<.35||l<.12||l>.9)continue;
    let h;const d=mx-mn;h=mx===R?((G-B)/d)%6:mx===G?(B-R)/d+2:(R-G)/d+4;h=Math.round(((h*60)+360)%360/20);const k=h%18;
    const b=bins[k]||(bins[k]={n:0,r:0,g:0,b:0});b.n++;b.r+=R;b.g+=G;b.b+=B}
  const hx=v=>Math.round(v).toString(16).padStart(2,'0');
  const tot=Object.values(bins).reduce((t,b)=>t+b.n,0),out=Object.entries(bins).filter(([,b])=>b.n>=Math.max(12,tot*.04)).sort((a,b)=>b[1].n-a[1].n);const pick=[];
  for(const[k,b] of out){if(pick.some(q=>Math.min(Math.abs(q.k-k),18-Math.abs(q.k-k))<2))continue;pick.push({k:+k,c:'#'+hx(b.r/b.n)+hx(b.g/b.n)+hx(b.b/b.n)});if(pick.length>=4)break}
  CORES_ESC={src,c:pick.map(q=>q.c)};return CORES_ESC.c}
function coresConvoc(){const s=cfg().artCores;if(s&&s.a&&s.b)return s;const d=coresDoEscudo();return{a:d[0]||corEscudo(),b:d[1]||'#F2C12E'}}
function arteConvocacao(p,story){
  const W=1080,H=story?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const FAM='"Saira Condensed", Impact, sans-serif',c=cfg(),L=localDe(p)||{},d=parseD(p.data),cor=corEscudo();
  const S0=story?1.12:1,oy=story?170:0;
  // céu noturno
  let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#04060B');g.addColorStop(.45,'#0A1626');g.addColorStop(1,'#030604');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // arquibancada: pontinhos da torcida
  const a0=H*.30,a1=H*.60;let sd=7;const rnd=()=>(sd=(sd*9301+49297)%233280)/233280;
  for(let i=0;i<5200;i++){const y=a0+rnd()*(a1-a0),x=rnd()*W,t=(y-a0)/(a1-a0);ctx.fillStyle=`rgba(${rnd()<.15?'255,220,170':'200,210,230'},${.10+.35*rnd()*(1-t*.4)})`;ctx.fillRect(x,y,2+t*3,2+t*3)}
  // gramado em perspectiva
  const gt=H*.60,top=W*.30;ctx.save();ctx.beginPath();ctx.moveTo(W/2-top,gt);ctx.lineTo(W/2+top,gt);ctx.lineTo(W*1.6,H);ctx.lineTo(-W*.6,H);ctx.closePath();ctx.clip();
  g=ctx.createLinearGradient(0,gt,0,H);g.addColorStop(0,'#1E5A2A');g.addColorStop(1,'#0E3518');ctx.fillStyle=g;ctx.fillRect(0,gt,W,H-gt);
  for(let i=0;i<9;i++){const y0=gt+(H-gt)*Math.pow(i/9,1.6),y1=gt+(H-gt)*Math.pow((i+1)/9,1.6);if(i%2){ctx.fillStyle='rgba(255,255,255,.05)';ctx.fillRect(0,y0,W,y1-y0)}}
  ctx.strokeStyle='rgba(255,255,255,.35)';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(W/2,gt);ctx.lineTo(W/2,H);ctx.stroke();
  ctx.beginPath();ctx.ellipse(W/2,gt+(H-gt)*.42,170,48,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  // refletores
  for(const fx of[W*.12,W*.88]){const fy=H*.12;const gl=ctx.createRadialGradient(fx,fy,4,fx,fy,W*.55);gl.addColorStop(0,'rgba(255,248,220,.55)');gl.addColorStop(.12,'rgba(255,240,200,.18)');gl.addColorStop(1,'rgba(255,240,200,0)');ctx.fillStyle=gl;ctx.fillRect(0,0,W,H);
    ctx.save();ctx.globalCompositeOperation='lighter';const bm=ctx.createLinearGradient(fx,fy,W/2,H*.75);bm.addColorStop(0,'rgba(255,245,210,.20)');bm.addColorStop(1,'rgba(255,245,210,0)');ctx.fillStyle=bm;ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(W/2-(fx<W/2?260:-260)*-1,H*.78);ctx.lineTo(W/2+(fx<W/2?-60:60)*-1,H*.78);ctx.closePath();ctx.fill();ctx.restore();
    ctx.fillStyle='rgba(255,252,235,.95)';for(let r=0;r<3;r++)for(let k=0;k<5;k++)ctx.fillRect(fx-50+k*21,fy-22+r*16,15,10)}
  // escurecer para o texto aparecer
  ctx.fillStyle='rgba(0,0,0,.26)';ctx.fillRect(0,0,W,H);
  g=ctx.createRadialGradient(W/2,H/2,W*.35,W/2,H/2,W*.95);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.6)');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // faixas laterais inclinadas
  const fx=(x,y,w,h,col,dir)=>{ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+w,y+dir*h*.55);ctx.lineTo(x+w,y+dir*h*.55+h);ctx.lineTo(x,y+h);ctx.closePath();ctx.fill()};
  const CC=coresConvoc(),sy=H*.42-150;[[CC.a,0],[CC.b,1],[CC.a,2]].forEach(([col,i])=>{fx(30,sy+i*120,62,100,col,-1);fx(W-92,sy+i*120,62,100,col,1)});
  // nome da pelada
  ctx.textAlign='center';ctx.fillStyle='rgba(255,255,255,.9)';ctx.font=`700 ${Math.round(40*S0)}px ${FAM}`;espacado(ctx,(c.nome||'PELADA').toUpperCase(),W/2,oy+92,12);
  // CONVOCAÇÃO em caixa dourada translúcida
  ctx.save();ctx.translate(W/2,oy+290*S0);ctx.rotate(-.05);
  ctx.fillStyle='rgba(242,193,46,.22)';ctx.beginPath();ctx.roundRect(-430,-150,860,250,28);ctx.fill();
  ctx.fillStyle='#F2C12E';ctx.font=`italic 700 52px ${FAM}`;ctx.fillText('BORA PRO JOGO',0,-88);
  ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=16;ctx.shadowOffsetX=5;ctx.shadowOffsetY=6;
  const ts=fit(ctx,'CONVOCAÇÃO',780,170,800,FAM);ctx.font=`italic 800 ${ts}px ${FAM}`;ctx.fillText('CONVOCAÇÃO',0,ts*.42+10);ctx.restore();
  // escudo
  const eh=story?470:372,ew=eh*.86,ey=oy+(story?490:424);desenharEscudo(ctx,W/2-ew/2,ey,ew,eh);
  // faixa vermelha com a data
  const by=ey+eh+(story?70:36);ctx.save();ctx.translate(W/2,by);ctx.rotate(-.045);
  ctx.fillStyle='#B8322A';ctx.fillRect(-W*.7,-58,W*1.4,116);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(-W*.7,40,W*1.4,18);
  ctx.fillStyle='#FFF4C9';ctx.font=`italic 800 92px ${FAM}`;ctx.fillText(`${DIAS[d.getDay()].toUpperCase()} · ${pad(d.getDate())}/${pad(d.getMonth()+1)}`,0,32);ctx.restore();
  // horário sublinhado e local
  let y=by+(story?190:142);ctx.fillStyle='#FFF4C9';ctx.font=`italic 800 70px ${FAM}`;const hr=`${horaIniDe(p)} ÀS ${horaFimDe(p)}`;ctx.fillText(hr,W/2,y);
  const hw=ctx.measureText(hr).width;ctx.fillStyle='#B8322A';ctx.fillRect(W/2-hw/2-30,y+18,hw+60,6);
  ctx.fillStyle='#FFFFFF';y+=story?120:88;
  if(L.nome){espacadoCabe(ctx,L.nome.toUpperCase(),W/2,y,6,48,32,700,FAM);y+=story?64:52}
  ctx.fillStyle='rgba(255,255,255,.85)';
  const lin=[L.end?L.end.toUpperCase():'',`${vagasCfg()} VAGAS NA LINHA`,'CONFIRME SUA PRESENÇA NO APP'].filter(Boolean);
  for(const t of lin){espacadoCabe(ctx,t,W/2,y,4,36,26,600,FAM);y+=story?54:46}
  ctx.textAlign='left';marcaApp(ctx,W,H);return cv}
async function sheetConvocArte(pid){const p=S.pel[pid];if(!p)return;
  openSheet('Arte de convocação','<div class="empty">Desenhando a arte…</div>');
  await fontsReady();if(cfg().escudo)await carregarImg(cfg().escudo);
  ARTS.forEach(a=>URL.revokeObjectURL(a.url));ARTS=[];
  for(const[st,nome,label] of[[false,`convocacao-${p.data}.png`,'Feed'],[true,`convocacao-story-${p.data}.png`,'Story']]){const cv=arteConvocacao(p,st);const blob=await new Promise(r=>cv.toBlob(r,'image/png'));ARTS.push({blob,url:URL.createObjectURL(blob),nome,label})}
  const body=document.getElementById('sheet-body');if(!body)return;
  const btn=i=>dl?`<button class="btn sm ${i===0?'primary':''}" data-act="salvar-arte" data-i="${i}">Salvar imagem</button>`:'';
  const CC=coresConvoc(),det=coresDoEscudo(),PAL=[...new Set([...det,'#B8322A','#2F5FB8','#F2C12E','#1B6A36','#F0662A','#6B3FA0','#111111','#F5F5F5'])];
  const linha=(k,t)=>`<div class="cor-lin"><span class="sub" style="min-width:52px">${t}</span><div class="cores">${PAL.map(c=>`<button class="cor ${CC[k].toLowerCase()===c.toLowerCase()?'on':''}" style="background:${c}" data-act="convoc-cor" data-k="${k}" data-v="${c}" data-p="${pid}" aria-label="Cor ${c}"></button>`).join('')}<label class="cor cor-mais" aria-label="Outra cor">+<input type="color" data-act="convoc-cor-livre" data-k="${k}" data-p="${pid}" value="${CC[k]}"></label></div></div>`;
  body.innerHTML=`<div class="stack">${ADM()?`<div class="panel"><div class="panel-h"><h3>Cores das faixas</h3>${cfg().artCores?`<button class="btn sm" data-act="convoc-cor-auto" data-p="${pid}">Usar do escudo</button>`:''}</div>${linha('a','Cor 1')}${linha('b','Cor 2')}<div class="sub" style="margin-top:6px">${det.length?'As primeiras cores vieram do seu escudo.':'Suba um escudo nos Ajustes para o app sugerir as cores dele.'} A escolha fica salva para as próximas artes.</div></div>`:''}
    <div class="arts">${ARTS.map((a,i)=>`<figure><img src="${a.url}" alt="Arte de convocação, ${a.label}"><figcaption>${a.label}</figcaption>${btn(i)}</figure>`).join('')}</div>
    <p class="sub" style="margin:0">${dl?'"Salvar imagem" abre o compartilhamento: dá para mandar direto para o WhatsApp ou o Instagram.':'Toque e segure a imagem para salvar.'} Usa o escudo, a data, o horário e o local desta pelada.</p></div>`}
/* Destaques da pelada: as artes em destaque e, com um toque, postar no Instagram.
   - O administrador vê todas as artes e pode só esconder um prêmio (quem ganhou sai da votação e dos gols, ninguém troca).
   - Cada jogador vê a arte geral e as artes dos prêmios que ele ganhou, e também pode postar. */
const NOME_ARQ={mvp:'craque',art:'artilheiro',gar:'garcom',def:'xerife',gol:'goleiro'};
let DQ=null;
function sheetArtes(pid){return sheetDestaques(pid)}
async function sheetDestaques(pid){
  const p=S.pel[pid];if(!p)return;const A=ADM(),me=meuJogador(),PR=premiosVis(p,pid),todos=premiosDe(p,pid);
  const ks=PREMIOS_ARTE.filter(k=>PR[k]&&S.jog[PR[k]]),todosG=[...new Set(ks.flatMap(k=>ganhadores(p,pid,k)))];
  const lista=A?painelDestaquesAdm(pid,p):'';
  if(!ks.length){openSheet('Destaques · '+dShort(p.data),`<div class="stack"><div class="empty">${PREMIOS_ARTE.some(k=>todos[k])?'Todos os destaques desta pelada estão escondidos.':!premiosSairam(p)?esperaPremios(p).t+'. '+esperaPremios(p).x.replace('aparecem aqui','aparecem'):'Ainda não tem destaques nesta pelada. Eles saem da votação da galera e dos gols lançados.'}</div>${lista}</div>`);return}
  openSheet('Destaques · '+dShort(p.data),'<div class="empty">Desenhando as artes…</div>');
  await fontsReady();await Promise.all(todosG.map(id=>carregarImg(fotoDe(id))).concat(cfg().escudo?[carregarImg(cfg().escudo)]:[]));
  ARTS.forEach(a=>URL.revokeObjectURL(a.url));ARTS=[];
  const mk=async(cv,nome,label,fmt,k,id)=>{const blob=await new Promise(r=>cv.toBlob(r,'image/png'));ARTS.push({blob,url:URL.createObjectURL(blob),nome,label,fmt,k,id})};
  await mk(arteGeral(p),`destaques-${p.data}.png`,'Destaques','feed','geral');
  await mk(arteGeral(p,true),`story-destaques-${p.data}.png`,'Destaques','story','geral');
  // prêmio dividido: uma arte para cada ganhador
  for(const k of ks){const gs=ganhadores(p,pid,k);for(const id of A?gs:gs.filter(x=>x===me)){const v=gs.length>1?k+'.'+id:k,arq=NOME_ARQ[k]+(gs.length>1?'-'+nm(id).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-'):'');
    await mk(artePoster(p,k,false,id),`${arq}-${p.data}.png`,PREMIO[k].t+(gs.length>1?' · '+nm(id):''),'feed',v,gs.length>1?id:null);await mk(artePoster(p,k,true,id),`story-${arq}-${p.data}.png`,PREMIO[k].t+(gs.length>1?' · '+nm(id):''),'story',v,gs.length>1?id:null)}}
  DQ={pid,fmt:DQ&&DQ.pid===pid?DQ.fmt:'feed',k:DQ&&DQ.pid===pid&&ARTS.some(a=>a.k===DQ.k)?DQ.k:'geral',lista};
  desenharDq()}
function desenharDq(){const body=document.getElementById('sheet-body');if(!body||!DQ)return;const p=S.pel[DQ.pid];
  const i=ARTS.findIndex(a=>a.fmt===DQ.fmt&&a.k===DQ.k),a=ARTS[i];if(!a)return;
  const thumbs=ARTS.filter(x=>x.fmt===DQ.fmt);
  body.innerHTML=`<div class="stack dq">
    <div class="field dq-fmt"><span>Formato da arte</span><div class="seg"><button type="button" data-act="dq-fmt" data-v="feed" aria-pressed="${DQ.fmt==='feed'}">🖼️ Feed<small>1080×1350</small></button><button type="button" data-act="dq-fmt" data-v="story" aria-pressed="${DQ.fmt==='story'}">📱 Story<small>1080×1920</small></button></div></div>
    <div class="dq-arte ${DQ.fmt}"><img src="${a.url}" alt="${esc(a.label)}"></div>
    ${thumbs.length>1?`<div class="dq-thumbs">${thumbs.map(x=>`<button type="button" class="dq-th${x===a?' on':''}" data-act="dq-sel" data-v="${x.k}" aria-label="${esc(x.label)}"><img src="${x.url}" alt=""><span>${esc(x.k==='geral'?'Geral':x.id?nm(x.id).split(' ')[0]:PREMIO[x.k].s.charAt(0)+PREMIO[x.k].s.slice(1).toLowerCase())}</span></button>`).join('')}</div>`:''}
    <button class="btn block btn-grande btn-insta" data-act="insta-arte" data-i="${i}">📸 Postar no Instagram</button>
    <div class="dq-acoes"><button class="btn" data-act="salvar-arte" data-i="${i}">⬇️ Salvar imagem</button><button class="btn" data-act="dq-legenda">📋 Copiar legenda</button></div>
    <p class="sub" style="margin:0">${DQ.fmt==='feed'?'Ao tocar em Postar, a legenda com o resultado já vai copiada: no Instagram, é só colar no campo da legenda.':'O story vai no tamanho certo (1080×1920). No Instagram, escolha Story.'}</p>
    ${DQ.lista}</div>`}
function legendaDq(){const p=S.pel[DQ.pid];return msg('resultado',{pel:p}).replace(/\n{3,}/g,'\n\n').trim()+'\n\n#PelotaFC #pelada #futebol'}
function painelDestaquesAdm(pid,p){const pr=premiosDe(p,pid),oc=p.ocultos||{},ks=[...PREMIOS_ARTE,'per'].filter(k=>pr[k]&&S.jog[pr[k]]);
  const EMO={mvp:'🏆',art:'⚽',gar:'🅰️',def:'🛡️',gol:'🧤',per:'🐢'},TIT={mvp:'Craque',art:'Artilheiro',gar:'Garçom',def:'Xerife',gol:'Goleiro',per:'Pereba'};
  if(!ks.length)return'';
  return`<div class="panel dq-quem"><div class="panel-h"><h3>Quem aparece</h3></div><div class="sub" style="margin-bottom:6px">Os destaques saem da votação da galera e dos gols lançados. Desligue a chave para esconder algum.</div>
    ${ks.map(k=>`<div class="dq-l${oc[k]?' off':''}"><span class="dq-e">${EMO[k]}</span><div class="grow"><b>${ganhadores(p,pid,k).length>1?plPremio(k,2):TIT[k]}</b><div class="sub">${esc(listaE(ganhadores(p,pid,k).map(nm)))}</div></div><label class="sw" aria-label="${oc[k]?'Mostrar':'Esconder'} ${TIT[k]}"><input type="checkbox" data-act="pr-oculto" data-p="${pid}" data-f="${k}" ${oc[k]?'':'checked'}><span></span></label></div>`).join('')}</div>`}

/* ---------- carta do jogador ---------- */
const TIERS=[{min:8,n:'OURO',a:'#7A5A0C',b:'#F3D27A',c:'#FFF4CF',ink:'#2B1E00'},{min:6,n:'PRATA',a:'#5E6873',b:'#C9D1D8',c:'#F2F5F7',ink:'#1C232A'},{min:0,n:'BRONZE',a:'#5C3418',b:'#C98A55',c:'#F1D2B4',ink:'#2A1607'}];
function tierDe(n){return TIERS.find(t=>n>=t.min)}
function arteCarta(id){
  const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const ctx=cv.getContext('2d');
  const j=J(id),n=notaAtual(id),t=podeVerAval(id)?tierDe(n):{...TIERS[1],n:'EM AVALIAÇÃO'},FAM='"Saira Condensed", Impact, sans-serif';
  // fundo
  const bg=ctx.createLinearGradient(0,0,W,H);bg.addColorStop(0,'#0B1A12');bg.addColorStop(1,'#13301F');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  ctx.strokeStyle='rgba(255,255,255,.05)';ctx.lineWidth=4;for(let x=-H;x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+H,H);ctx.stroke()}
  const glw=ctx.createRadialGradient(W/2,H*.4,20,W/2,H*.4,W*.75);glw.addColorStop(0,t.b+'66');glw.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=glw;ctx.fillRect(0,0,W,H);
  for(let i=0;i<14;i++){const y=120+i*85,len=120+((i*71)%220);ctx.fillStyle=i%4===0?t.b+'99':'rgba(255,255,255,.07)';ctx.fillRect(i%2?W-60-len:60,y,len,i%4===0?6:3)}
  // contorno da carta: escudo com cantos chanfrados
  const cx=140,cy=95,cw=800,ch=1160,cut=70;
  const shape=()=>{ctx.beginPath();ctx.moveTo(cx+cut,cy);ctx.lineTo(cx+cw-cut,cy);ctx.lineTo(cx+cw,cy+cut);ctx.lineTo(cx+cw,cy+ch-210);ctx.lineTo(cx+cw/2,cy+ch);ctx.lineTo(cx,cy+ch-210);ctx.lineTo(cx,cy+cut);ctx.closePath()};
  ctx.save();ctx.shadowColor='rgba(0,0,0,.55)';ctx.shadowBlur=60;ctx.shadowOffsetY=20;shape();
  const g=ctx.createLinearGradient(cx,cy,cx+cw,cy+ch);g.addColorStop(0,t.c);g.addColorStop(.45,t.b);g.addColorStop(1,t.a);ctx.fillStyle=g;ctx.fill();ctx.restore();
  ctx.save();shape();ctx.clip();
  ctx.fillStyle='rgba(255,255,255,.18)';ctx.beginPath();ctx.moveTo(cx,cy+380);ctx.lineTo(cx+cw,cy+120);ctx.lineTo(cx+cw,cy+200);ctx.lineTo(cx,cy+460);ctx.fill();
  // listras finas e hexágonos de fundo
  ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=2;for(let x=cx-ch;x<cx+cw;x+=18){ctx.beginPath();ctx.moveTo(x,cy+ch);ctx.lineTo(x+ch*.6,cy);ctx.stroke()}
  ctx.strokeStyle=t.a+'33';ctx.lineWidth=3;const hx=(x,y,r)=>{ctx.beginPath();for(let k=0;k<6;k++){const a=Math.PI/3*k+Math.PI/6;ctx.lineTo(x+r*Math.cos(a),y+r*Math.sin(a))}ctx.closePath();ctx.stroke()};
  for(let row=0;row<5;row++)for(let col=0;col<4;col++)hx(cx+cw-60-col*70-(row%2)*35,cy+60+row*60,32);
  // faixa diagonal com a cor da posição
  ctx.fillStyle=(POSCOR[j.pos]||'#555')+'cc';ctx.beginPath();ctx.moveTo(cx,cy+ch-330);ctx.lineTo(cx+cw,cy+ch-470);ctx.lineTo(cx+cw,cy+ch-450);ctx.lineTo(cx,cy+ch-310);ctx.fill();
  ctx.restore();
  // chevrons nos cantos de cima
  ctx.fillStyle=t.a;[[cx+cut+20,cy+24,1],[cx+cw-cut-20,cy+24,-1]].forEach(([x,y,d])=>{for(let k=0;k<3;k++){ctx.beginPath();ctx.moveTo(x+d*k*22,y);ctx.lineTo(x+d*(k*22+14),y);ctx.lineTo(x+d*(k*22+6),y+14);ctx.lineTo(x+d*(k*22-8),y+14);ctx.fill()}});
  ctx.lineWidth=10;ctx.strokeStyle=t.a;shape();ctx.stroke();
  ctx.lineWidth=3;ctx.strokeStyle='rgba(255,255,255,.6)';ctx.save();ctx.translate(W/2,cy+ch/2);ctx.scale(.965,.97);ctx.translate(-W/2,-(cy+ch/2));shape();ctx.stroke();ctx.restore();
  // nota e posição
  ctx.fillStyle=t.ink;ctx.textAlign='center';
  ctx.font=`800 170px ${FAM}`;ctx.fillText(podeVerAval(id)?String(ovr(n)):'?',cx+175,cy+230);
  ctx.font=`700 70px ${FAM}`;ctx.fillText(j.pos,cx+175,cy+310);
  ctx.fillRect(cx+110,cy+340,130,5);
  ctx.font='600 30px Figtree, sans-serif';ctx.fillText(t.n,cx+175,cy+395);
  // avatar com iniciais
  const ax=cx+cw-280,ay=cy+290,ar=190;
  const imc=imgDe(id);ctx.fillStyle=POSCOR[j.pos]||'#555';ctx.beginPath();ctx.arc(ax,ay,ar,0,Math.PI*2);ctx.fill();
  if(imc)circFoto(ctx,imc,ax,ay,ar);
  ctx.lineWidth=10;ctx.strokeStyle=t.c;ctx.beginPath();ctx.arc(ax,ay,ar,0,Math.PI*2);ctx.stroke();
  if(!imc){ctx.fillStyle='#fff';ctx.font=`800 170px ${FAM}`;ctx.fillText(initials(nm(id)),ax,ay+60)}
  // nome
  // faixa do nome
  ctx.save();ctx.translate(W/2,cy+600);ctx.transform(1,0,-.18,1,0,0);
  ctx.fillStyle=t.ink;ctx.fillRect(-(cw-90)/2,-78,cw-90,112);ctx.fillStyle=t.b;ctx.fillRect(-(cw-90)/2,30,cw-90,8);ctx.restore();
  ctx.fillStyle=t.c;fit(ctx,nm(id).toUpperCase(),cw-170,108,800,FAM);ctx.fillText(nm(id).toUpperCase(),W/2,cy+630);
  // atributos (critérios de 1 a 5 viram 2 a 10)
  const cr=critKey(j.pos).map(([k,lb])=>[lb.slice(0,3).toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace('POS','POS'),podeVerAval(id)?Math.round(Number((j.critGalera||{})[k]??j.crit?.[k]??3)*20):'?']);
  const{st}=temporada(UI.ano);const s=st[id]||{};
  cr.push([j.pos==='GOL'?'JOG':'GOL',j.pos==='GOL'?(s.j||0):(s.g||0)]);
  cr.forEach(([lb,v],i)=>{const col=i<3?0:1,row=i%3,x=col?W/2+60:cx+130,y=cy+770+row*95;
    ctx.fillStyle=t.ink;ctx.textAlign='left';ctx.font=`800 78px ${FAM}`;ctx.fillText(String(v),x,y);
    ctx.font=`700 54px ${FAM}`;ctx.fillText(lb,x+(v>=100?150:v>=10?105:65),y);
    const bw=230,fr=Math.max(0,Math.min(1,v/10));ctx.fillStyle='rgba(0,0,0,.15)';ctx.fillRect(x,y+12,bw,8);ctx.fillStyle=t.a;ctx.fillRect(x,y+12,bw*fr,8)});
  ctx.fillRect(W/2-2,cy+700,4,270);
  // rodapé
  ctx.textAlign='center';ctx.font='600 30px Figtree, sans-serif';ctx.fillText(cfg().nome.toUpperCase(),W/2,cy+ch-120);
  ctx.font='500 24px Figtree, sans-serif';ctx.fillText(tipoTxt(id).toUpperCase(),W/2,cy+ch-82);
  const nv=nivelPelada();
  if(nv!=null&&cfg().nivelPublico){const r0=18,gap=44,x0=W/2-gap*2,y0=cy+ch-168;
    const star=(x,y)=>{ctx.beginPath();for(let k=0;k<10;k++){const rr=k%2?r0*.45:r0,a=-Math.PI/2+k*Math.PI/5;ctx.lineTo(x+rr*Math.cos(a),y+rr*Math.sin(a))}ctx.closePath()};
    for(let i=0;i<5;i++){const x=x0+i*gap;ctx.fillStyle='rgba(0,0,0,.18)';star(x,y0);ctx.fill();
      const f=Math.max(0,Math.min(1,nv-i));if(f>0){ctx.save();ctx.beginPath();ctx.rect(x-r0,y0-r0,2*r0*f,2*r0);ctx.clip();ctx.fillStyle=t.ink;star(x,y0);ctx.fill();ctx.restore()}}}
  ctx.textAlign='left';marcaApp(ctx,W,H);return cv;
}
async function sheetCarta(id){
  openSheet('Carta de '+nm(id),'<div class="empty">Desenhando a carta…</div>');
  await fontsReady();await carregarImg(fotoDe(id));ARTS.forEach(a=>URL.revokeObjectURL(a.url));ARTS=[];
  const blob=await new Promise(r=>arteCarta(id).toBlob(r,'image/png'));
  ARTS.push({blob,url:URL.createObjectURL(blob),nome:`carta-${(nm(id)||'jogador').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-')}.png`});
  const body=document.getElementById('sheet-body');if(!body)return;
  body.innerHTML=`<div class="stack"><div class="art-main"><img src="${ARTS[0].url}" alt="Carta de jogador de ${esc(nm(id))}"></div>
    ${dl?'<button class="btn primary block" data-act="salvar-arte" data-i="0">Salvar imagem</button>':''}
    <p class="sub" style="margin:0">A cor muda com a avaliação: bronze até 59, prata de 60 a 79 e ouro a partir de 80. Os atributos vêm da avaliação completa da galera (ou da inicial, se ainda não teve) e a avaliação se atualiza a cada pelada.${dl?'':' Toque e segure a imagem para salvar.'}</p></div>`;
}

/* ---------- fotos dos jogadores ---------- */
const FOTO_CACHE={};
function fotoDe(id){const j=S.jog[id];if(j&&j.foto)return j.foto;const u=Object.keys(S.pres||{}).find(k=>S.pres[k].jogador===id);const m=u&&S.membros&&S.membros[u];return(m&&m.foto)||null}
function fotoStyle(f){return f?`background-image:url('${f}');background-size:cover;background-position:center;`:''}
function avHTML(id){const j=J(id),f=fotoDe(id);return`<div class="av bg-${j.pos}" style="${fotoStyle(f)}" ${f?`role="img" aria-label="${esc(nm(id))}"`:''}>${f?'':esc(initials(nm(id)))}</div>`}
window.redimEscudo=function(file,lado=360){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),im=new Image();
  im.onload=()=>{URL.revokeObjectURL(url);let L=lado,d;do{const k=Math.min(1,L/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);d=c.toDataURL('image/png');L=Math.round(L*.82)}while(d.length>180000&&L>120);res(d)};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('escudo'))};im.src=url})};
/* tira o fundo liso: parte das bordas e apaga a cor do fundo, com borda suave */
function semFundo(dataUrl){return new Promise(res=>{const im=new Image();im.onload=()=>{
  const W=im.naturalWidth,H=im.naturalHeight,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);
  const D=x.getImageData(0,0,W,H),a=D.data,idx=(i,j)=>(j*W+i)*4;
  // cor do fundo = mais comum nas bordas (agrupada)
  const cnt={};let tot=0,transp=0;const add=(i,j)=>{const k=idx(i,j);tot++;if(a[k+3]<30){transp++;return}const key=(a[k]>>4)+','+(a[k+1]>>4)+','+(a[k+2]>>4);cnt[key]=(cnt[key]||[0,0,0,0]);const e=cnt[key];e[0]++;e[1]+=a[k];e[2]+=a[k+1];e[3]+=a[k+2]};
  for(let i=0;i<W;i++){add(i,0);add(i,H-1)}for(let j=0;j<H;j++){add(0,j);add(W-1,j)}
  if(transp/tot>.6){res({ja:true});return}
  const top=Object.values(cnt).sort((p,q)=>q[0]-p[0])[0];if(!top){res({ja:true});return}
  const br=top[1]/top[0],bg=top[2]/top[0],bb=top[3]/top[0],cobre=top[0]/(tot-transp);
  const dist=k=>Math.sqrt((a[k]-br)**2+(a[k+1]-bg)**2+(a[k+2]-bb)**2),T=52,T2=95;
  const vis=new Uint8Array(W*H),st=[];const push=(i,j)=>{if(i<0||j<0||i>=W||j>=H)return;const p=j*W+i;if(vis[p])return;const k=p*4;if(a[k+3]<30||dist(k)<T){vis[p]=1;st.push(p)}};
  for(let i=0;i<W;i++){push(i,0);push(i,H-1)}for(let j=0;j<H;j++){push(0,j);push(W-1,j)}
  while(st.length){const p=st.pop(),i=p%W,j=(p/W)|0;push(i+1,j);push(i-1,j);push(i,j+1);push(i,j-1)}
  let tirados=0;for(let p=0;p<W*H;p++)if(vis[p]){a[p*4+3]=0;tirados++}
  // borda suave: vizinhos do fundo ficam semitransparentes conforme a semelhança
  for(let j=1;j<H-1;j++)for(let i=1;i<W-1;i++){const p=j*W+i;if(vis[p])continue;if(!(vis[p-1]||vis[p+1]||vis[p-W]||vis[p+W]))continue;const k=p*4,d=dist(k);if(d<T2)a[k+3]=Math.min(a[k+3],Math.round(255*(d-T)/(T2-T)))}
  x.putImageData(D,0,0);res({url:c.toDataURL('image/png'),parte:tirados/(W*H),cobre})};im.onerror=()=>res({erro:true});im.src=dataUrl})}
window.semFundo=semFundo;
const XADREZ='background:conic-gradient(#ddd 25%,#fff 0 50%,#ddd 0 75%,#fff 0) 0 0/16px 16px';
async function sheetEscudoFundo(orig){openSheet('Tirar o fundo?','<div class="empty">Preparando…</div>');const r=await semFundo(orig);
  if(r.ja||r.erro||!r.url||r.parte<.03){salvarEscudo(orig,r.ja?'Escudo salvo. Ele já estava sem fundo.':'Escudo salvo.');return}
  UI.escOrig=orig;UI.escSem=r.url;
  const prev=(src,lbl,act,pri)=>`<button class="esc-op" data-act="${act}"><span class="esc-bx" style="${XADREZ}"><img src="${src}" alt=""></span><span class="esc-bx verde"><img src="${src}" alt=""></span><b>${lbl}</b><span class="btn ${pri?'primary':''} block">${pri?'Usar este':'Manter original'}</span></button>`;
  const body=document.getElementById('sheet-body');if(!body)return;
  body.innerHTML=`<div class="stack"><p class="sub" style="margin:0">O app tirou a cor do fundo. Veja como fica no fundo xadrez (transparente) e no verde das artes, e escolha.</p>
    <div class="esc-cmp">${prev(r.url,'Sem fundo','esc-sem',true)}${prev(orig,'Original','esc-orig',false)}</div>
    <p class="sub" style="margin:0">Se o escudo ficou com buracos ou o fundo não saiu direito, mantenha o original.</p></div>`}
function salvarEscudo(d,msg){put('config/geral',{...(S.config||{}),escudo:d});if(window.sincronizarGrupo)window.sincronizarGrupo({escudo:d});UI.escOrig=UI.escSem=null;toast(msg||'Escudo salvo.');sheetCfg()}
/* foto: abre para enquadrar (arrastar e aproximar dentro do círculo, como no Turma em Dia) e devolve um quadrado.
   Cancelar devolve um erro com code 'cancelado' (sem aviso de erro). */
window.redimFoto=function(file,lado=384){return new Promise((res,rej)=>{const url=URL.createObjectURL(file);let img=new Image();
  // se o navegador não abrir a foto do jeito normal (ex.: formato HEIF de alguns Samsung), tenta abrir de outro jeito antes de desistir
  img.onerror=()=>{URL.revokeObjectURL(url);const ok=img.onload;if(window.createImageBitmap)createImageBitmap(file).then(b=>{img=b;ok()},()=>rej(new Error('foto')));else rej(new Error('foto'))};
  img.onload=()=>{URL.revokeObjectURL(url);const W=img.naturalWidth||img.width,H=img.naturalHeight||img.height;
    const el=document.createElement('div');el.className='enq';el.setAttribute('role','dialog');el.setAttribute('aria-label','Enquadrar a foto');
    el.innerHTML=`<div class="enq-topo"><button type="button" class="enq-bt" data-e="cancela">Cancelar</button><span class="enq-tit">Enquadre o rosto</span><button type="button" class="enq-bt forte" data-e="ok">Pronto</button></div>
      <div class="enq-area"><div class="enq-palco"><canvas></canvas><div class="enq-mascara" aria-hidden="true"></div></div></div>
      <div class="enq-baixo"><span class="enq-dica">Arraste para posicionar · use dois dedos ou a barra para aproximar</span>
        <div class="enq-zoom"><span aria-hidden="true">−</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Aproximar"><span aria-hidden="true">+</span></div></div>`;
    document.body.appendChild(el);
    const palco=el.querySelector('.enq-palco'),cv=el.querySelector('canvas'),zr=el.querySelector('input[type=range]');
    let S=300,z=1,ox=0,oy=0;
    const base=()=>Math.max(S/W,S/H),esc_=()=>base()*z;
    const prender=()=>{const w=W*esc_(),h=H*esc_();ox=Math.min(0,Math.max(S-w,ox));oy=Math.min(0,Math.max(S-h,oy))};
    const desenhar=()=>{const dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.round(S*dpr);cv.height=Math.round(S*dpr);cv.style.width=cv.style.height=S+'px';
      const g=cv.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,cv.width,cv.height);g.drawImage(img,ox*dpr,oy*dpr,W*esc_()*dpr,H*esc_()*dpr)};
    const medir=()=>{const a=el.querySelector('.enq-area');const novo=Math.max(160,Math.floor(Math.min(a.clientWidth-32,a.clientHeight-16)));
      if(novo!==S){const f=novo/S;ox*=f;oy*=f;S=novo}palco.style.width=palco.style.height=S+'px';prender();desenhar()};
    S=Math.max(160,Math.floor(Math.min(window.innerWidth-32,window.innerHeight*.6)));ox=(S-W*esc_())/2;oy=(S-H*esc_())*.3;medir();
    const aoGirar=()=>medir();window.addEventListener('resize',aoGirar);
    const zoom=(nz,px=S/2,py=S/2)=>{nz=Math.max(1,Math.min(4,nz));const k=nz/z;ox=px-(px-ox)*k;oy=py-(py-oy)*k;z=nz;zr.value=String(z);prender();desenhar()};
    zr.addEventListener('input',()=>zoom(Number(zr.value)));
    const dedos=new Map();let ini=null;
    const estado=()=>{const p=[...dedos.values()];if(p.length>=2){const r=palco.getBoundingClientRect();return{d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),mx:(p[0].x+p[1].x)/2-r.left,my:(p[0].y+p[1].y)/2-r.top,z}}return null};
    palco.addEventListener('pointerdown',e=>{palco.setPointerCapture(e.pointerId);dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});ini=estado();e.preventDefault()});
    palco.addEventListener('pointermove',e=>{const a=dedos.get(e.pointerId);if(!a)return;
      if(dedos.size===1){ox+=e.clientX-a.x;oy+=e.clientY-a.y;dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});prender();desenhar();return}
      dedos.set(e.pointerId,{x:e.clientX,y:e.clientY});const agora=estado();if(ini&&agora)zoom(ini.z*agora.d/ini.d,agora.mx,agora.my)});
    const solta=e=>{dedos.delete(e.pointerId);ini=estado()};palco.addEventListener('pointerup',solta);palco.addEventListener('pointercancel',solta);
    palco.addEventListener('wheel',e=>{e.preventDefault();const r=palco.getBoundingClientRect();zoom(z*(e.deltaY<0?1.08:.93),e.clientX-r.left,e.clientY-r.top)},{passive:false});
    const fechar=()=>{window.removeEventListener('resize',aoGirar);el.remove()};
    el.querySelector('[data-e="cancela"]').onclick=()=>{fechar();const x=new Error('cancelado');x.code='cancelado';rej(x)};
    el.querySelector('[data-e="ok"]').onclick=()=>{const o=document.createElement('canvas'),k=lado/S;o.width=o.height=lado;const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,lado,lado);g.imageSmoothingQuality='high';
      g.drawImage(img,ox*k,oy*k,W*esc_()*k,H*esc_()*k);fechar();let q=.82,d=o.toDataURL('image/jpeg',q);while(d.length>60000&&q>.35){q-=.1;d=o.toDataURL('image/jpeg',q)}res(d)};
  };img.src=url})};
function carregarImg(src){return new Promise(r=>{if(!src)return r(null);if(FOTO_CACHE[src])return r(FOTO_CACHE[src]);const im=new Image();im.onload=()=>{FOTO_CACHE[src]=im;r(im)};im.onerror=()=>r(null);im.src=src})}
function imgDe(id){const f=fotoDe(id);return f?FOTO_CACHE[f]||null:null}
function circFoto(ctx,img,cx,cy,r){ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();ctx.drawImage(img,cx-r,cy-r,r*2,r*2);ctx.restore()}

/* ---------- grupo, convite e membros (versão independente) ---------- */
let GRUPO=null,GID=null;
function comoInstalar(cod){return'\n📲 *Ainda não tem o app?* Baixe grátis no iPhone ou no Android:\nhttps://pelotafc.com.br/baixar'+(cod?'\nDepois toque em *Entrar com código* e digite: *'+cod+'*':'')}
function linkConvite(){return GRUPO&&GRUPO.codigo?location.origin+location.pathname+'?c='+GRUPO.codigo:''}
function membrosSemCadastro(){const vinc=new Set(Object.keys(S.pres||{}).filter(u=>S.pres[u].jogador&&S.jog[S.pres[u].jogador]));
  return Object.entries(S.membros||{}).filter(([u])=>!vinc.has(u)).sort((a,b)=>(b[1].t||0)-(a[1].t||0))}
function euPendente(){if(demo||!myId||!(S.membros||{})[myId])return false;const d=S.pres[myId];return!(d&&d.jogador&&S.jog[d.jogador])}
function painelPendentes(){const adms=(GRUPO&&GRUPO.admins)||[];const ms=membrosSemCadastro().filter(([u])=>!adms.includes(u));if(!ms.length)return'';
  return`<div class="panel" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Pendentes</h3><span class="cnt" style="font-size:12px;font-weight:700;background:var(--card);color:var(--card-ink);border-radius:10px;padding:2px 8px">${ms.length}</span></div>
    <div class="sub" style="margin-bottom:6px">Entraram pelo convite e estão esperando a autorização do administrador.</div><div class="list">
    ${ms.map(([u,m])=>`<div class="item"><div class="av bg-${m.pos||'MEI'}" style="${fotoStyle(m.foto)}">${m.foto?'':esc(initials(m.apelido||m.nome))}</div><div class="grow"><div class="name">${esc(m.apelido||m.nome||'Sem nome')}${u===myId?' (você)':''}</div><div class="sub">${esc([POS[m.pos]||'',m.prefere?'quer ser '+m.prefere:''].filter(Boolean).join(' · '))}</div></div><span class="chip" style="background:var(--card);color:var(--card-ink);white-space:nowrap">⏳ Pendente</span></div>`).join('')}</div></div>`}
function painelMembros(){const ms=membrosSemCadastro(),adm=u=>!!GRUPO&&((GRUPO.admins||[]).includes(u)||GRUPO.dono===u);
  // arrastar para a esquerda exclui o pedido (com Desfazer por 5 segundos); administrador não entra nisso
  const ini=u=>adm(u)?'':'<div class="sw-wrap swm"><div class="sw-fundo" aria-hidden="true"><span>Excluir</span><span>Excluir</span></div>',fim=u=>adm(u)?'':'</div>';
  return`<div class="panel" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Pendentes</h3><span class="cnt" style="font-size:12px;font-weight:700;background:var(--card);color:var(--card-ink);border-radius:10px;padding:2px 8px">${ms.filter(([u])=>!RECUSA[u]).length}</span></div>
    <div class="sub" style="margin-bottom:6px">Estão esperando sua autorização. <b>Autorizar</b> coloca no elenco. <b>Já está</b> serve para quem já foi cadastrado. </div><div class="list">
    ${ms.map(([u,m])=>RECUSA[u]?`<div class="item swm-fim" style="min-height:${RECUSA[u].alt||0}px;animation-delay:-${Date.now()-RECUSA[u].em}ms"><div class="grow"><b>${esc(m.apelido||m.nome||'Sem nome')}</b> foi excluído.</div><button class="btn sm" data-act="membro-desfazer" data-u="${u}">↩️ Desfazer</button></div>`:`${ini(u)}<div class="item${adm(u)?'':' swc'}"${adm(u)?'':` data-sw="membro" data-u="${u}"`} style="flex-wrap:wrap"><div class="av bg-${m.pos||'MEI'}" style="${fotoStyle(m.foto)}">${m.foto?'':esc(initials(m.apelido||m.nome))}</div><div class="grow"><div class="name">${esc(m.apelido||m.nome||'Sem nome')}${u===myId?' (você)':''}</div><div class="sub">${esc([POS[m.pos]||'',m.prefere?'quer ser '+m.prefere:'',m.tel||'',m.t?'pediu '+quandoTxt(m.t):''].filter(Boolean).join(' · '))}</div>${sugestaoDe(u)?`<div class="sug-chip">🌐 Nota sugerida pelo Pelota: <b>${Math.round(sugestaoDe(u).ovr)}</b></div>`:''}</div>
      <div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm primary" data-act="membro-cad" data-u="${u}">${(GRUPO&&(GRUPO.admins||[]).includes(u))?'Entrar no elenco':'Autorizar'}</button><button class="btn sm" data-act="membro-vinc" data-u="${u}" aria-label="Já está no elenco">Já está</button></div></div>${fim(u)}`).join('')}</div>${ms.some(([u])=>!adm(u))?'<p class="sw-dica-txt" style="margin:6px 0 0">← Arraste o pedido para a esquerda para excluir</p>':''}</div>`}
function renderAdmins(){const el=document.getElementById('adm-list');if(!el||!GRUPO)return;const adms=GRUPO.admins||[];
  const nome=u=>{const m=(S.membros||{})[u];const j=S.pres[u]&&S.jog[S.pres[u].jogador];return(j&&(j.apelido||j.nome))||(m&&(m.apelido||m.nome))||'Sem nome'};
  const outros=Object.keys(S.membros||{}).filter(u=>!adms.includes(u));
  el.innerHTML=`<div class="list">${adms.map(u=>`<div class="item"><div class="grow name">${esc(nome(u))}${u===myId?' (você)':''}${u===GRUPO.dono?' · criador':''}</div>${u!==GRUPO.dono&&u!==myId?`<button class="btn sm" data-act="adm-rem" data-u="${u}">Remover</button>`:''}</div>`).join('')}</div>
    ${outros.length?`<div class="row" style="margin-top:8px;flex-wrap:nowrap"><select id="adm-novo" class="grow"><option value="">Tornar administrador…</option>${outros.map(u=>`<option value="${u}">${esc(nome(u))}</option>`).join('')}</select><button class="btn sm primary" data-act="adm-add">Adicionar</button></div>`:'<div class="sub" style="margin-top:6px">Quem entrar pelo convite pode virar administrador aqui.</div>'}`}

/* ---------- render ---------- */
/* Carta do atleta na tela inicial: cada pelada guarda (na conta da própria pessoa) o resumo dela naquele grupo.
   A tela inicial junta os resumos de todas as peladas. Nota e atributos só entram se o grupo mostra as avaliações. */
let ATL_T=null,ATL_ULT='';
function resumoAtleta(){const jid=meuJogador();if(!jid||!GRUPO)return null;const j=J(jid),st=((estatPeriodo(null,null)||{}).st||{})[jid]||{};
  const vis=cfg().mostrarAval!==false&&!!j.critGalera,cr=critKey(j.pos),fonte=j.critGalera||j.crit||{};
  return{grupo:GRUPO.nome||cfg().nome||'Pelada',pos:j.pos||'MEI',kind:j.pos==='GOL'?'GOL':'linha',ovr:vis?ovr(notaAtual(jid)):null,
    crit:vis?Object.fromEntries(cr.map(([k])=>[k,Number(fonte[k]??3)])):null,fotoGrupo:typeof j.foto==='string'&&/^(data:image\/|https:\/\/)/.test(j.foto)?j.foto:null,j:st.j||0,g:st.g||0,a:st.a||0,mvp:st.mvp||0,
    premios:(st.art||0)+(st.gar||0)+(st.def||0)+(st.gol||0),anos:(()=>{const out={},anos=[...new Set(Object.values(S.pel).map(p=>String(p.data||'').slice(0,4)).filter(x=>/^\d{4}$/.test(x)))];
      for(const y of anos){const t=((estatPeriodo(y+'-01-01',(Number(y)+1)+'-01-01')||{}).st||{})[jid];if(t&&(t.j||t.g||t.a||t.mvp))out[y]={j:t.j||0,g:t.g||0,a:t.a||0,mvp:t.mvp||0}}return out})()}}
/* Nota geral do app: o administrador guarda (só para administradores e o servidor) a nota de cada jogador do grupo.
   Todo dia o servidor cruza os grupos pelos jogadores que estão em mais de um e coloca todo mundo na mesma régua. */
/* Barrinhas da carta (decisão do Felipe, 20/12/2026, opção B): sobem e descem junto com as notas das peladas.
   Cada barrinha da avaliação ganha a mesma diferença entre a nota de hoje e a nota da avaliação (escala 1 a 5). */
function barrinhas(jid,cr,f){const d=(notaAtual(jid)-notaInicial(J(jid)))/2;
  return Object.fromEntries(cr.map(([k])=>[k,Math.round(Math.max(1,Math.min(5,Number(f[k]??3)+d))*100)/100]))}
let NOTAS_T=null,NOTAS_ULT='';
function agendarNotas(){if(demo||SUP||!ready||!ADM()||!db)return;clearTimeout(NOTAS_T);NOTAS_T=setTimeout(()=>{const jog={};
    for(const jid of ativos()){const j=J(jid);if(j.semNota&&!j.critGalera)continue;const cr=critKey(j.pos),f=j.critGalera||j.crit||{};
      jog[jid]={ovr:Math.round(notaAtual(jid)*100)/10,kind:j.pos==='GOL'?'GOL':'linha',pos:j.pos||'MEI',aval:!!j.critGalera||historicoNotas(jid).length>0,j:historicoNotas(jid).length,jd:datasComNota(jid),crit:barrinhas(jid,cr,f)}}
    if(!db)return;const k=JSON.stringify(jog);if(k===NOTAS_ULT)return;NOTAS_ULT=k;db.doc('notas/atual').set({jog,em:Date.now()}).catch(e=>console.warn(e))},4000)}
// nota sugerida pelo Pelota para quem está entrando (calculada pelo servidor; só administradores leem)
let SUGEST=null;function ouvirSugestoes(){SUGEST=null;if(demo||!db||!ADM())return;db.doc('notas/sugestoes').onSnapshot(sn=>{SUGEST=sn.exists?sn.data():{};renderDados()},e=>console.warn(e))}
function sugestaoDe(u){const x=SUGEST&&SUGEST[u];return x&&x.ovr!=null?x:null}
function aplicarSugestao(x){if(!x||!F)return;const cr=critKey(F.pos),forma=x.crit||{};const base=Object.fromEntries(cr.map(([k])=>[k,Number(forma[k]??3)]));
  const ovrDe=c=>sum(cr.map(([k])=>c[k]*pesoDe(F.pos,k,cr.length)))*20,d=(x.ovr-ovrDe(base))/20;
  F.crit=Object.fromEntries(cr.map(([k])=>[k,Math.max(1,Math.min(5,Math.round((base[k]+d)*10)/10))]))}
/* Vínculo automático (feito pelo administrador, que é quem pode ligar uma conta a um jogador):
   - quem pediu para entrar e tem exatamente o mesmo nome ou apelido de um único jogador livre do elenco é ligado a ele;
   - o próprio administrador, se ainda não está no elenco, entra sozinho (com a nota sugerida pelo Pelota, ou neutra até ser avaliado).
   Assim a carta de cada um se monta sem ninguém precisar tocar em nada. */
let AUTOV='',EU_CTX=null;
function autoVincular(){if(demo||SUP||!ready||!ADM()||!myId||AUTOV===GID)return;AUTOV=GID;const g0=GID;
  setTimeout(()=>{if(!ready||demo||SUP||!ADM()||GID!==g0)return;
    const livres=()=>Object.keys(S.jog).filter(id=>S.jog[id]&&S.jog[id].ativo!==false&&!Object.values(S.pres||{}).some(x=>x&&x.jogador===id));
    const igual=m=>{const ns=[m.nome,m.apelido].map(semAc).filter(Boolean);if(!ns.length)return null;
      const ok=livres().filter(id=>[S.jog[id].nome,S.jog[id].apelido].map(semAc).filter(Boolean).some(n=>ns.includes(n)));return ok.length===1?ok[0]:null};
    for(const[u,m] of membrosSemCadastro()){const jid=igual(m||{});if(jid)put('presencas/'+u,{...(S.pres[u]||{pel:{}}),jogador:jid})}
    if(meuJogador())return;
    const m={...(EU_CTX||{}),...Object.fromEntries(Object.entries(S.membros[myId]||{}).filter(([,v])=>v))};
    const nome=String(m.nome||m.apelido||'').trim();if(!nome)return;
    const pos=POS[m.pos]?m.pos:'MEI';
    const d={nome,apelido:String(m.apelido||'').trim(),tel:m.tel||'',pos,pos2:m.pos2||'',tipo:m.prefere==='diarista'?'diarista':'mensalista',conv:'',foto:m.foto||null,
      crit:Object.fromEntries(critKey(pos).map(([k])=>[k,3])),ativo:true,criadoEm:Date.now(),semNota:true};
    const sg=sugestaoDe(myId);if(sg){const F0=F;F=d;aplicarSugestao(sg);F=F0;d.semNota=false}
    const id=uid('j');put('jogadores/'+id,d);put('presencas/'+myId,{...(S.pres[myId]||{pel:{}}),jogador:id});
    toast('Você entrou no elenco desta pelada. Sua carta já começa a se montar.')},2500)}
function agendarAtleta(){if(demo||SUP||!ready||!window.salvarAtleta)return;clearTimeout(ATL_T);ATL_T=setTimeout(()=>{const r=resumoAtleta();if(!r)return;const k=JSON.stringify(r);if(k===ATL_ULT)return;ATL_ULT=k;window.salvarAtleta(GID,r)},3000)}
/* ---------- não apagar o que a pessoa está escrevendo ----------
   Novidade do banco (presença, pagamento, outro administrador…) redesenha a tela. Com um campo da tela em uso, ela espera
   a pessoa sair do campo (renderDados). E todo redesenho devolve o que foi digitado e ainda não foi salvo (rascunhos). */
let RENDER_PEND=false,RENDER_T=null;
const campoEmUso=()=>{const e=document.activeElement,app=document.getElementById('app');return!!(e&&app&&app.contains(e)&&e.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select'))};
function renderDados(){if(ready&&campoEmUso()){RENDER_PEND=true;return}RENDER_PEND=false;render()}
// espera um instante: o toque que tirou a pessoa do campo pode ser num botão, que não pode sumir antes do clique
document.addEventListener('focusout',()=>{clearTimeout(RENDER_T);RENDER_T=setTimeout(()=>{if(RENDER_PEND&&db)renderDados()},400)});
const CAMPOS_RASC='input[id]:not([type=checkbox]):not([type=radio]):not([data-in]),textarea[id]';
function lerRascunhos(app){const o={};app.querySelectorAll(CAMPOS_RASC).forEach(e=>{if(e.value!==e.defaultValue)o[e.id]=[e.defaultValue,e.value]});return o}
function porRascunhos(app,o){for(const id in o){const e=document.getElementById(id);if(e&&app.contains(e)&&e.defaultValue===o[id][0])e.value=o[id][1]}}
/* ---------- não piscar ----------
   Redesenhar troca só o que mudou: o que ficou igual continua na tela, sem recomeçar animação nem recarregar foto.
   Campos de escrever sempre são refeitos (o valor digitado volta por porRascunhos). */
const temCampo=n=>n.nodeType===1&&(n.matches('input,textarea,select')||!!n.querySelector('input,textarea,select'));
const mesmoNo=(a,b)=>a.isEqualNode(b)&&!temCampo(a);
const mesmaCasca=(a,b)=>a.nodeType===1&&b.nodeType===1&&a.childNodes.length&&b.childNodes.length&&a.cloneNode(false).isEqualNode(b.cloneNode(false));
function trocarSoOMudado(el,novo){const A=[...el.childNodes],B=[...novo.childNodes];let i=0,x=A.length,y=B.length;
  while(i<x&&i<y&&mesmoNo(A[i],B[i]))i++;
  while(x>i&&y>i&&mesmoNo(A[x-1],B[y-1])){x--;y--}
  const casca=x-i===y-i;
  if(casca){for(let k=i;k<x;k++){if(mesmoNo(A[k],B[k]))continue;if(mesmaCasca(A[k],B[k]))trocarSoOMudado(A[k],B[k]);else el.replaceChild(B[k],A[k])}return}
  const ref=A[x]||null;for(let k=i;k<x;k++)A[k].remove();for(let k=i;k<y;k++)el.insertBefore(B[k],ref)}
function desenhar(app,html){if(!app.firstChild){app.innerHTML=html;return}const t=document.createElement('template');t.innerHTML=html;trocarSoOMudado(app,t.content)}
function render(){
  RENDER_PEND=false;
  agendarAtleta();agendarNotas();autoVincular();
  if(!demo&&ADM()&&S.config&&S.config.mpConectadoEm&&!S.config.mpConta&&!UI.mpInfo&&window.mpConta){UI.mpInfo=1;window.mpConta('info').catch(e=>console.warn(e))}
  if(window.__abrirCfgPix&&S.config&&ADM()){window.__abrirCfgPix=false;setTimeout(()=>{if(window.__mpConfirmar&&cfg().mpConectadoEm){window.__mpConfirmar=false;sheetConfirmaMP();return}sheetCfg();const e=document.querySelector('.mp-cfg');if(e)e.scrollIntoView({block:'center'})},80)}
  NOTA_CACHE=null;POS_IDX=null;consolidarAvaliacoes();consolidarRodadas();
  if(UI.pixAberto&&UI.pixDado&&pixPago(UI.pixAberto))setTimeout(pixConfirmado,0);
  const app=document.getElementById('app');
  const ae=document.activeElement,aid=ae&&ae.id,sel=aid&&ae.selectionStart!=null?[ae.selectionStart,ae.selectionEnd]:null;
  renderNav();setTimeout(checarPush,0);
  const antes={};app.querySelectorAll('.lista-pres [data-fl]').forEach(e=>antes[e.dataset.fl]=e.getBoundingClientRect().top);
  const rasc=ready?lerRascunhos(app):{};
  desenhar(app,renderTop()+(ready?renderTab():'<div class="empty">Carregando a pelada…</div>'));porRascunhos(app,rasc);
  if(ready)swDica();
  // quem mudou de lugar na lista desliza até a nova posição (sem pular)
  if(Object.keys(antes).length&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))app.querySelectorAll('.lista-pres [data-fl]').forEach(e=>{const t0=antes[e.dataset.fl];if(t0==null||!e.animate)return;const dy=t0-e.getBoundingClientRect().top;if(Math.abs(dy)>2)e.animate([{transform:`translateY(${dy}px)`,position:'relative',zIndex:2},{transform:'none',position:'relative',zIndex:2}],{duration:520,easing:'cubic-bezier(.22,.8,.28,1)'})});
  if(aid&&!document.getElementById('sheet').contains(ae)){const el=document.getElementById(aid);if(el&&el!==ae){el.focus({preventScroll:true});if(sel)try{el.setSelectionRange(sel[0],sel[1])}catch(e){}}}
  if(ready&&!demo){sincAvisoAval();sincPeladas();setTimeout(popupAval,0);guiaGrupo()}
}
/* a pelada só encerra quando um administrador toca em Encerrar (pedido do dono, 20/12/2026; antes o app encerrava sozinho 12 h depois).
   Aqui o app do administrador completa quem jogou e a divisão das que o servidor antigo encerrou. E guarda no grupo as peladas marcadas: a tela inicial só mostra o 📅 quando o administrador marcou. */
const FECHANDO_ENC=new Set();
function fimRecife(p){const i=horaIniDe(p),f=horaFimDe(p);let t=new Date(`${p.data}T${f}:00-03:00`).getTime();if(f<=i)t+=864e5;return t}
function sincPeladas(){if(demo||!ADM()||!GRUPO||!window.sincronizarGrupo)return;
  for(const[pid,p] of Object.entries(S.pel)){if(FECHANDO_ENC.has(pid))continue;
    if(p.status==='encerrada'&&p.encAuto&&!p.jogaram){FECHANDO_ENC.add(pid);patch('peladas/'+pid,{jogaram:jogaramCru(p),...(aberto(p)?{precoDiaria:baseDivisao(p)}:{})})}}
  const quer=Object.entries(S.pel).filter(([pid,p])=>p&&p.data&&p.status!=='encerrada'&&!FECHANDO_ENC.has(pid)).sort((a,b)=>a[1].data.localeCompare(b[1].data)||horaIniDe(a[1]).localeCompare(horaIniDe(b[1]))).slice(0,4).map(([pid,p])=>({p:pid,d:p.data,h:horaIniDe(p),f:fimRecife(p)}));
  const chv=x=>JSON.stringify((x||[]).map(m=>[m.p,m.d,m.h,m.f]));if(!GRUPO.marcadas||chv(quer)!==chv(GRUPO.marcadas)){GRUPO.marcadas=quer;window.sincronizarGrupo({marcadas:quer})}}
/* avaliação aberta: avisa no grupo (lista "Minhas peladas") e mostra um alerta grande ao entrar */
function sincAvisoAval(){if(!ADM()||!GRUPO||!window.sincronizarGrupo)return;const ra=rodadaAberta();
  const quer=ra?{rid:ra[0],fim:ra[1].fim||0,v:2}:null,tem=GRUPO.avAberta||null;
  const chv=x=>x?[x.rid,x.fim,x.v].join('|'):'';if(chv(quer)!==chv(tem)){GRUPO.avAberta=quer;window.sincronizarGrupo({avAberta:quer})}}
const AV_POP=new Set();
function avPendente(){const ra=rodadaAberta();if(!ra||!meuJogador())return null;const p=progressoAv(ra[0],ra[1]);return p.total&&p.feitos<p.total?{rid:ra[0],r:ra[1],...p}:null}
function popupAval(){const pd=avPendente(),sh=document.getElementById('sheet');
  try{const ra=rodadaAberta();if(ra&&!pd&&meuJogador())localStorage.setItem('pelada.avok.'+ra[0],'1')}catch(e){}
  if(!pd)return;
  if(window.__abrirAval){window.__abrirAval=false;AV_POP.add(pd.rid);abrirAvaliar();return}
  if(AV_POP.has(pd.rid)||!sh||sh.innerHTML)return;AV_POP.add(pd.rid);
  openSheet('',`<div class="avpop"><div class="avpop-ic">⭐</div><h2>Avaliação geral do elenco aberta!</h2>
    <p>${pd.feitos?`Faltam <b>${pd.total-pd.feitos}</b> de ${pd.total} jogadores.`:`Dê sua nota para <b>${pd.total}</b> jogador${pd.total>1?'es':''} nos 5 critérios.`} É secreto: ninguém vê o seu voto.</p>
    <p class="sub">Aberta até ${quandoFim(pd.r.fim)}</p>
    <button class="btn primary block btn-grande" data-act="av-abrir">${pd.feitos?'Continuar avaliando':'Avaliar'}</button>
    <button class="btn block" data-act="fechar-sheet">Depois</button></div>`)}
function abrirAvaliar(){UI.avi=0;const ra=rodadaAberta();if(ra){const mv=meusAv(ra[0]),ids=paraMimAvaliar(ra[1]);const i=ids.findIndex(x=>!feitoAv(x,mv[x]));UI.avi=i<0?0:i}sheetAvaliar()}
function renderTop(){
  const c=cfg();
  const nv=ready?nivelPelada():null;
  const nvTxt=nv!=null&&nivelVisivel()?` · <span class="nivel">${starsHTML(nv)} ${String(nv).replace('.',',')}${ADM()&&!c.nivelPublico?' (só você vê)':''}</span>`:'';
  let h=`<div class="top"><button class="iconbtn" data-act="voltar-grupos" aria-label="Minhas peladas" style="flex:none">‹</button><div class="brand grow${(c.nome||'').length>22?' mlongo':(c.nome||'').length>13?' longo':''}">${esc(c.nome)}<small>${SUP?'Suporte técnico':ADM()?'Administrador':'Jogador'}${nvTxt}</small></div>`;
  {const n=ready?naoLidas():0;
    h+=`<div class="row" style="flex-wrap:nowrap">${!demo&&GRUPO&&GRUPO.codigo?`<button class="iconbtn" data-act="qr-pelada" aria-label="Convidar para a pelada">${ICON.convidar}</button>`:''}<button class="iconbtn bell" data-act="notif" aria-label="Notificações${n?', '+n+' novas':''}">${ICON.bell}${n?`<span class="badge num">${n>9?'9+':n}</span>`:''}</button>${ADM()?`<button class="iconbtn" data-act="cfg" aria-label="Ajustes da pelada">${ICON.cfg}</button>`:!demo&&GRUPO?`<button class="iconbtn" data-act="menu-jog" aria-label="Opções do grupo">${ICON.cfg}</button>`:''}</div>`}
  h+='</div>';
  h+=tagSuporte();
  h+=tarjaPlano();
  if(demo)h+=`<div class="banner demo"><span><b>Demonstração.</b> ${UI.comoJogador?'Você está vendo o app como um jogador vê.':'Dados de exemplo. Nada aqui é salvo.'}</span><div class="row" style="gap:6px"><button class="btn sm" data-act="como-jogador">${UI.comoJogador?'Ver como administrador':'Ver como jogador'}</button></div></div>`;
  return h;
}
/* Assinatura do grupo (R$ 19,90/mês, cobrada pela loja). Mesma regra do servidor (functions/assinatura.js: faseGrupo).
   livre = sem cobrança (desligada, grupo grátis para sempre do Painel do dono, ou grupo formado antes de ela ser ligada: 3 meses grátis contados do dia de ligar; depois assina sem os 30 dias grátis) · teste/ativo = em dia ·
   limitado = sem assinatura: todos veem tudo, mas não dá para marcar pelada nem sortear. */
function faseGrupo(g,cob,agora){agora=agora||Date.now();g=g||{};const c=cob||{};
  if(!c.ligada)return{fase:'livre'};
  if(g.cortesia)return{fase:'livre',cortesia:true};
  const antigo=!g.criadoEm||!c.inicio||g.criadoEm<c.inicio,fimGratis=(c.inicio||0)+GRATIS_ANTIGO;
  if(antigo&&agora<fimGratis)return{fase:'livre',antigo:true,ate:fimGratis};
  const p=g.plano||{};
  if((p.ate||0)>agora&&p.st!=='revogada')return{fase:p.teste?'teste':'ativo',ate:p.ate,renova:p.renova!==false,antigo};
  return{fase:'limitado',ate:p.ate||null,st:p.st||null,antigo}}
const GRATIS_ANTIGO=90*864e5; // grupos formados antes de ligar a cobrança: 3 meses grátis contados do dia de ligar (decisão do dono, 06/12/2026)
const grupoAntigo=(g,cob)=>{g=g||{};const c=cob||{};return!g.criadoEm||!c.inicio||g.criadoEm<c.inicio};
function planoAgora(){return demo?{fase:'livre'}:faseGrupo(GRUPO,window.COBRANCA)}
const PAUSA_ACTS=new Set(['np-abrir','nova-pel','sortear']);
function tarjaPlano(){const f=planoAgora();
  const dono=GRUPO&&GRUPO.dono===myId;
  if(f.fase==='livre'&&f.antigo&&dono&&f.ate&&f.ate-Date.now()<30*864e5&&!((GRUPO.plano||{}).ate>Date.now())){const d=new Date(f.ate);
    return`<div class="banner plano-aviso"><span><b>Grátis até ${String(d.getDate()).padStart(2,'0')}/${String(d.getMonth()+1).padStart(2,'0')}.</b> Depois, para continuar marcando peladas e sorteando os times, o grupo custa R$ 19,90 por mês.${assinRodape()}</span><button class="btn primary" data-act="assinar">Assinar</button></div>`}
  if(f.fase!=='limitado')return'';
  const usado=!!(GRUPO&&GRUPO.gratisUsado);
  return`<div class="banner plano-pausa"><span><b>Grupo pausado.</b> ${dono?`Assine por R$ ${window.PRECO_LOJA?window.PRECO_LOJA():'19,90'} por mês para voltar a marcar peladas e sortear os times.${f.antigo?' Os 3 meses grátis deste grupo terminaram.':usado?' O período grátis deste grupo já foi usado.':''}`:ADM()?'O dono do grupo precisa assinar para voltar a marcar peladas e sortear.':'O grupo volta quando o administrador renovar.'}${dono?assinRodape():''}</span>${dono?'<button class="btn primary" data-act="assinar">Assinar</button>':''}</div>`}
// o que a Apple pede perto do botão de assinar: renovação automática, onde cancelar, Termos, Privacidade e "Restaurar"
function assinRodape(){const loja=window.lojaDaAssinatura?window.lojaDaAssinatura():'loja';
  return`<span class="plano-leg">Assinatura mensal com renovação automática, cobrada pela ${loja}; cancele quando quiser nos ajustes da loja. <a href="/termos.html" target="_blank" rel="noopener">Termos</a> · <a href="/privacidade.html" target="_blank" rel="noopener">Privacidade</a>${window.naApple&&window.naApple()?' · <a href="#" data-act="restaurar">Restaurar assinatura</a>':''}</span>`}
function renderNav(){
  const tabs=[['jogo','Jogo'],['elenco','Elenco'],['avisos','Avisos'],['ranking','Ranking'],['caixa','Caixa']].filter(([k])=>(ADM()||!['avisos','caixa'].includes(k))&&!(k==='caixa'&&!CX()));
  if(!tabs.some(([k])=>k===UI.tab))UI.tab='jogo';
  const pend=ADM()&&!demo?membrosSemCadastro().filter(([u])=>!((GRUPO&&GRUPO.admins)||[]).includes(u)).length:0;
  document.getElementById('nav').innerHTML='<div class="in">'+tabs.map(([k,n])=>`<button data-act="tab" data-v="${k}" ${UI.tab===k?'aria-current="page"':''} style="position:relative">${ICON[k]}${n}${k==='elenco'&&pend?`<span class="badge" style="top:2px;right:calc(50% - 22px)" aria-label="${pend} esperando autorização">${pend}</span>`:''}</button>`).join('')+'</div>';
}
function renderTab(){
  const A=ADM();
  if(!Object.keys(S.jog).length&&!demo&&UI.tab==='jogo'){
    return A?`<div class="stack"><div class="board"><div class="when">Bora montar<br>a pelada</div><div class="where">Três passos e o app já sorteia times equilibrados.</div></div>
      <div class="panel stack comeco"><div class="comeco-l"><div><b>1. Ajustes</b><div class="sub">Dia, horário, local, vagas e valores</div></div><button class="btn primary" data-act="cfg">Configurar</button></div>
      <div class="comeco-l"><div><b>2. Elenco</b><div class="sub">Cadastre cada jogador com posição e nota</div></div><button class="btn" data-act="add-jog">Adicionar</button></div>
      <div class="comeco-l"><div><b>3. Convide a galera</b><div class="sub">Mande o link no grupo do WhatsApp</div></div><button class="btn" data-act="msg" data-v="convite">Convidar</button></div>
      <div class="comeco-l"><div><b>4. Avisos</b><div class="sub">Programe os horários das mensagens</div></div><button class="btn" data-act="tab" data-v="avisos">Programar</button></div></div>
      ${membrosSemCadastro().length?painelMembros():''}</div>`
    :`<div class="board"><div class="when">Bem-vindo!</div><div class="where">Você entrou na ${esc(cfg().nome)}.</div></div>${euPendente()?bannerPendente():''}`;
  }
  const pe=UI.tab==='jogo'&&UI.recemEnc&&S.pel[UI.recemEnc];
  const encNova=pe&&UI.encVista!==UI.recemEnc;if(pe)UI.encVista=UI.recemEnc; // a animação de entrada toca uma vez só
  const ban=pe?`<div class="enc-ok${encNova?' nova':''}"><div class="enc-ic">✓</div><div class="grow"><b>Pelada de ${dShort(pe.data)} encerrada</b><div class="sub">Ela foi para "Últimas peladas", com notas, prêmios e artes. Agora é só marcar a próxima.</div>
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-act="notas-pel" data-p="${UI.recemEnc}">Ver notas</button>${ADM()?`<button class="btn sm" data-act="gol-abrir" data-p="${UI.recemEnc}">⚽ Lançar gol</button>`:''}<button class="btn sm" data-act="fechar-enc">Ok</button></div></div></div>`:'';
  const pendN=A&&!demo&&UI.tab!=='elenco'?membrosSemCadastro().filter(([u])=>!((GRUPO&&GRUPO.admins)||[]).includes(u)):[];
  const banPend=pendN.length?`<button class="pag-alerta" style="display:flex;width:100%;align-items:center;gap:10px;text-align:left;border:0;cursor:pointer" data-act="tab" data-v="elenco"><span class="pag-ic">👋</span><span class="grow"><b style="font-size:15px">${pendN.length===1?esc(pendN[0][1].apelido||pendN[0][1].nome||'Alguém')+' quer entrar':pendN.length+' pessoas querem entrar'}</b><span class="pag-s" style="display:block">Esperando sua autorização no Elenco.</span></span><b>Ver ›</b></button>`:'';
  return ban+banPend+(UI.tab==='jogo'?painelMeusPag()+painelForms():'')+({jogo:tJogo,elenco:tElenco,avisos:tAvisos,ranking:tRanking,caixa:tCaixa}[UI.tab]||tJogo)(A);
}

// guarda data e horários da próxima pelada; o término acompanha o início até ser mudado à mão
/* Pix: quanto cada atleta paga (taxa repassada) ou quanto a pelada recebe (pelada assume a taxa) */
function npLiq(v){v=Number(String(v??'').replace(',','.'))||0;const t=taxaTotal(),rep=cfg().pixRepassa!==false;
  const x=rep?Math.ceil(v/(1-t)*100)/100:Math.floor(v*(1-t)*100)/100;
  return`<span>${rep?'Cada atleta vai pagar':'A pelada recebe por atleta'}</span><b class="num">${v>0?BRL(x):'—'}</b><small>${rep?'valor + taxa do Pix':'valor − taxa do Pix'} (${pct(t)})</small>`}
function guardarNp(t){UI[t.dataset.np]=t.value;if(t.dataset.np==='npValor'){const l=document.getElementById('np-liq');if(l)l.innerHTML=npLiq(t.value)}if((t.dataset.np==='npData'||t.dataset.np==='npHora')&&!UI.npMens){const m=document.getElementById('np-mens');if(m)m.value=mensPadrao(UI.npData||proximaData(),UI.npHora||cfg().hora)}
  if(t.dataset.np==='npFim')UI.npFimManual=true;
  if(t.dataset.np==='npHora'&&!UI.npFimManual&&t.value){const f=document.getElementById('np-fim');UI.npFim=maisHora(t.value,60);if(f)f.value=UI.npFim}}
function bannerPendente(){return`<div class="banner due" style="margin-top:12px"><span><b>⏳ Sua entrada está esperando a autorização do administrador.</b><br>Assim que ele autorizar, seu nome entra no elenco e você já pode confirmar presença.</span></div>`}
function sheetRegra(tipo){if(tipo)UI.rg={tipo,sel:new Set()};const rg=UI.rg;if(!rg)return;const max=Math.max(2,Math.ceil(vagasCfg()/(Number(cfg().times)||2)));
  const pe=atual(),l=pe?lista(pe[1],pe[0]):{escalados:[],gks:[]},vai=[...l.escalados,...l.gks],outros=ativos().filter(x=>!vai.includes(x)).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const card=id=>`<button class="avcard ${rg.sel.has(id)?'on':''}" data-act="rg-tog" data-j="${id}" aria-pressed="${rg.sel.has(id)}">${avG(id,48)}<b>${esc(nm(id))}</b>${rg.sel.has(id)?'<span class="ok">✓</span>':''}</button>`;
  const n=rg.sel.size,juntar=rg.tipo==='juntar';
  openSheet(juntar?'Jogar juntos':'Não jogar juntos',`<div class="stack"><p class="sub" style="margin:0">${juntar?'O sorteio coloca todos os escolhidos no mesmo time.':'O sorteio espalha os escolhidos em times diferentes.'} Escolha de 2 até ${max} jogadores (o tamanho de um time). A regra fica salva para as próximas peladas.</p>
    ${vai.length?`<div class="sub" style="font-weight:700">CONFIRMADOS</div><div class="avgrid">${vai.map(card).join('')}</div>`:''}
    ${outros.length?`<div class="sub" style="font-weight:700">OUTROS DO ELENCO</div><div class="avgrid">${outros.map(card).join('')}</div>`:''}
    ${!juntar&&n>(Number((atual()||[0,{}])[1].nTimes)||Number(cfg().times)||2)?`<div class="sub">Com mais escolhidos do que times, alguns vão cair juntos, mas o sorteio divide o mais igual possível.</div>`:''}
    <button class="btn primary block" data-act="regra-salvar" ${n>=2?'':'disabled'}>${n>=2?`Salvar regra · ${n} jogadores`:'Escolha pelo menos 2'}</button></div>`)}
function trocaPosAberta(){const pe=atual();return!(pe&&pe[1].times)}
function sheetMinhaPos(){const id=meuJogador();if(!id)return;const j=J(id);
  if(!trocaPosAberta()){openSheet('Mudar minha posição',`<div class="stack"><p style="margin:0">🔒 A troca de posição está fechada para esta pelada.</p><p class="sub" style="margin:0">Ela abre de novo depois da pelada. Se precisar mudar agora, fale com o administrador.</p><button class="btn block" data-act="fechar-sheet">Entendi</button></div>`);return}
  openSheet('Mudar minha posição',`<div class="stack"><p class="sub" style="margin:0">A posição vale para este grupo: ela muda o peso de cada critério na sua nota e ajuda o sorteio a montar os times. Só dá para trocar antes do sorteio. Os administradores recebem um aviso.</p>
    <div class="pick">${Object.entries(POS).map(([k,n])=>`<button data-act="minha-pos" data-v="${k}" aria-pressed="${j.pos===k}">${n}</button>`).join('')}</div></div>`)}
/* --- Jogo --- */
function tJogo(A){
  const c=cfg();let h=bannerPedidoSuporte();
  if(!A&&euPendente())h+=bannerPendente().replace('margin-top:12px','margin:0 0 12px');
  if(!A){const pend=avalPendenteJogador();if(pend){const[pid,p]=pend,L=S.locais[p.localId],d=S.pres[myId]||{};
    h+=`<div class="panel" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Como estava o campo?</h3></div>
      <div class="sub" style="margin-bottom:4px">${esc(L.nome)} · pelada de ${dShort(p.data)}</div>${formAvalCampo(pid,(d.avalCampo||{})[pid],'me')}
      <div class="sub" style="margin-top:4px">Sua avaliação ajuda a galera a escolher onde jogar.</div></div>`}}
  h+=cartaoAvCompleta();
  h+=painelPosJogo();
  if(A)h+=painelAprovar();
  if(A&&!demo)h+=cartaoAconteceu();
  if(A&&!demo)for(const v of avisosVencidos()){const app=jaNoApp(v);h+=cartaoSw(app?' wa':'',`data-sw="aviso" data-a="${v.id}" data-key="${v.key}"`,app?cartaoTexto(esc(avN(v.a)),subVerde(),''):cartaoTexto(esc(avN(v.a)),'Hora de mandar',`${DIAS3[v.when.getDay()]} ${pad(v.when.getHours())}:${pad(v.when.getMinutes())}`),`<button class="btn sm" data-act="msg" data-v="${v.a.tipo}" data-aviso="${v.id}" data-key="${v.key}">Gerar mensagem</button>`);}
  if(A&&!demo)for(const r of repasses())h+=cartaoSw(' wa',`data-sw="rep" data-p="${r.pid}" data-k="${r.k}"`,cartaoTexto(r.n,subVerde(),''),`<button class="btn sm" data-act="msg" data-v="${r.k}" data-p="${r.pid}" data-rk="${r.k}">Ver mensagem</button>`);
  if(A&&!demo&&(avisosVencidos().length||repasses().length))h+=swDicaTexto();
  const cur=atual();
  if(!cur){
    h+=A?`<button type="button" class="board board-marcar" data-act="np-abrir" aria-expanded="${!!UI.npAberto}"><div class="when">Sem pelada<br>marcada</div><div class="where">${EV()?'Evento livre':esc(DIAS[c.dia])+' das '+esc(horarioTxt(null))}${c.local?' · '+esc(c.local):''}</div><span class="board-cta">${UI.npAberto?'Marcando a pelada ▾':'＋ Toque para marcar a pelada'}</span></button>`
      :`<div class="board"><div class="when">Sem pelada<br>marcada</div><div class="where">${EV()?'Evento livre · marque a data da próxima':esc(DIAS[c.dia])+' das '+esc(horarioTxt(null))}${c.local?' · '+esc(c.local):''}</div></div>`;
    if(A&&UI.npAberto){
      if(UI.npLoc===undefined)UI.npLoc=(c.localId&&S.locais[c.localId])?c.localId:null;
      const L=UI.npLoc&&S.locais[UI.npLoc];
      h+=`<div class="panel stack" style="margin-top:12px"><h3>Marcar a próxima</h3>
      <div class="field"><span><i class="stepn">1</i>Quando?</span>
      <label class="field"><span>Data</span><input type="date" id="np-data" data-np="npData" value="${UI.npData||proximaData()}"></label>
      <div class="lado"><label class="field"><span>Início</span><input type="time" id="np-hora" data-np="npHora" value="${esc(UI.npHora||c.hora)}"></label>
      <label class="field"><span>Término</span><input type="time" id="np-fim" data-np="npFim" value="${esc(UI.npFim||horaFimDe(null))}"></label></div>
      ${!EV()&&UI.npTipo!=='extra'?`<label class="field"><span>Mensalistas confirmam até</span><input type="datetime-local" id="np-mens" data-np="npMens" value="${esc(UI.npMens||mensPadrao(UI.npData||proximaData(),UI.npHora||c.hora))}"></label><div class="sub">Depois desse horário você convoca os diaristas, por ordem de pedido.</div>`:''}
</div>
      <div class="field"><span><i class="stepn">2</i>Onde vai ser? <small class="opc">(opcional)</small></span>
      ${L?`<div class="loccard"><div class="pin">📍</div><div class="grow"><div class="name">${esc(L.nome)}</div><div class="sub">${esc([L.end,L.tel].filter(Boolean).join(' · ')||'Sem endereço')}</div></div></div><div class="lado" style="margin-top:6px"><button class="btn sm" data-act="lp-abrir" data-v="np">Trocar local</button><button class="btn sm" data-act="edit-local" data-l="${UI.npLoc}">Editar informações</button></div>${L.end?blocoMapa(L.nome,L.end):''}`
        :`<button class="btn block" data-act="lp-abrir" data-v="np">Escolher o local</button><div class="sub" style="margin-top:4px">Pode deixar para depois: o local fica "a definir" e você escolhe quando quiser.</div>`}
      </div>
      <div class="field"><span><i class="stepn">3</i>Como vai ser?</span>
      <div class="stack" style="gap:8px"><label class="field"><span>Times</span><select id="np-times" data-np="npTimes">${[2,3,4,5,6,7,8,9,10].map(n=>`<option value="${n}" ${Number(UI.npTimes||c.times||3)===n?'selected':''}>${n} times</option>`).join('')}</select></label>
      <label class="field"><span>Formato</span><select id="np-formato" data-np="npFormato">${Object.entries(FORMATOS).map(([k,n])=>`<option value="${k}" ${(UI.npFormato||c.formato||'conv')===k?'selected':''}>${n}</option>`).join('')}</select></label></div>
      <div class="sub">Dá para mudar depois, na aba Times.</div></div>
      ${(()=>{const m0=(UI.npData||proximaData()).slice(0,7),ext=!EV()&&UI.npTipo==='extra',pa=EV()||ext,padrao=pa?'':String(precoD(m0)),cobra=UI.npCobra??'sim';
        const tipo=EV()?'':`<div class="seg"><button type="button" data-act="np-tipo" data-v="mes" aria-pressed="${!ext}">Pelada do mês</button><button type="button" data-act="np-tipo" data-v="extra" aria-pressed="${ext}">Evento extra</button></div>
          <div class="sub" style="margin:6px 0 10px">${ext?'<b>Evento extra:</b> fora da mensalidade. Se tiver valor, <b>todo mundo que confirmar paga</b>, mensalista também.':'<b>Pelada do mês:</b> mensalista já pagou na mensalidade e <b>não paga nada</b>. Só diarista paga a diária.'}</div>`;
        const nomeEv=pa?`<label class="field" style="margin-bottom:8px"><span>Nome do evento</span><input type="text" id="np-nome" data-np="npNome" maxlength="50" value="${esc(UI.npNome||'')}" placeholder="Ex.: Churrasco de fim de ano"></label>`:'';
        return`<div class="field"><span><i class="stepn">4</i>${EV()?'Vai ter cobrança?':'Que pelada é essa?'}</span>${tipo}${nomeEv}
        <div class="seg"><button type="button" data-act="np-cobra" data-v="sim" aria-pressed="${cobra==='sim'}">${pa?'Com cobrança':'Cobrar diária'}</button><button type="button" data-act="np-cobra" data-v="nao" aria-pressed="${cobra==='nao'}">Sem cobrança</button></div>
        ${cobra==='sim'?`${pa?`<div class="seg" style="margin-top:8px"><button type="button" data-act="np-modo" data-v="atleta" aria-pressed="${UI.npModo!=='total'}">Valor por atleta</button><button type="button" data-act="np-modo" data-v="total" aria-pressed="${UI.npModo==='total'}">Dividir um total</button></div>`:''}
          ${pa&&UI.npModo==='total'?`<label class="field" style="margin-top:8px"><span>Total do evento (R$)</span><input type="number" id="np-total" data-np="npTotal" inputmode="decimal" min="0" step="0.01" value="${esc(UI.npTotal??'')}" placeholder="Ex.: 600"></label>
          <div class="sub" style="margin-top:4px">O total é dividido igualmente entre quem confirmar. O valor de cada um fecha quando a pelada for encerrada, ou quando você tocar em <b>Fechar divisão</b>.</div>`
          :`<label class="field" style="margin-top:8px"><span>${pa?'Valor por atleta (R$)':'Diária do diarista nesta pelada (R$)'}</span><input type="number" id="np-valor" data-np="npValor" inputmode="decimal" min="0" step="0.01" value="${esc(UI.npValor??padrao)}" placeholder="Ex.: 25"></label>${cfg().mpConectadoEm?`<div class="np-liq" id="np-liq">${npLiq(UI.npValor??padrao)}</div>`:''}`}
          ${cfg().mpConectadoEm?`<div class="sub np-taxa">💳 ${cfg().pixRepassa!==false?'Cada jogador assume a taxa de pagamento':'A pelada assume a taxa de pagamento'} (${pct(taxaTotal())}). Você pode mudar isso em <b>Ajustes</b>.</div>`:''}
          ${(()=>{const n=Object.keys(UI.npDesc||{}).length;return`<div class="row between" style="margin-top:8px;gap:8px;flex-wrap:nowrap"><span class="sub">${pa?(UI.npModo==='total'?'Todos que confirmarem dividem igual.':'Todos que confirmarem pagam o mesmo valor.'):'Todo diarista que confirmar paga a diária.'} Para desconto ou isenção, toque em <b>Descontos</b> ao lado.${n?` <b>${n} ajuste${n>1?'s':''} feito${n>1?'s':''}.</b>`:''}</span><button type="button" class="btn sm" style="white-space:nowrap;flex:none" data-act="np-qp-abrir">${UI.npQpAberta?'Esconder ▴':'Descontos ▾'}</button></div>`})()}
          ${UI.npQpAberta?`<div id="np-qp">${htmlQuemPaga(ativos().filter(id=>pa||J(id).tipo==='diarista').sort((a,b)=>nm(a).localeCompare(nm(b))),UI.npDesc||{},Number(String(UI.npValor??padrao).replace(',','.'))||0,'npd')}</div>`:''}
          ${pa&&UI.npModo==='total'?'':'<div class="sub" style="margin-top:4px">O total é calculado depois que a galera confirmar.</div>'}`
          :`<div class="sub" style="margin-top:6px">${pa?'Ninguém paga nada por esta pelada.':'Nesta pelada o diarista também não paga.'}</div>`}</div>`})()}
      <button class="btn primary marcar block btn-grande" data-act="nova-pel">Marcar pelada e abrir lista</button></div>`}
    return h+(A?painelAvAdmin():'')+renderHist(A);
  }
  const[pid,p]=cur,l=lista(p);
  if(A&&!demo&&!UI.confirmEnd&&Date.now()>=fimRecife(p)+36e5)h+=`<div class="banner due" style="margin:0 0 12px"><span><b>Pelada de ${dShort(p.data)} ainda aberta</b><br>Lance os gols com calma. Encerre para marcar a próxima.</span><button class="btn sm" data-act="ir-encerrar">Encerrar</button></div>`;
  h+=`<div class="board board-pel"><div class="when">${dShort(p.data)} <span class="hr">${esc(horaIniDe(p))}</span><small class="ate">até ${esc(horaFimDe(p))}</small></div><div class="where row" style="gap:8px">${(()=>{const LL=localDe(p);return LL?`<span>📍 ${esc(LL.nome)}${LL.end?' · '+esc(LL.end):''}</span>${LL.end||LL.tel?`<button class="btn sm" style="background:rgba(255,255,255,.16);border-color:transparent;color:inherit" data-act="como-chegar" data-p="${pid}">${LL.end?'🗺️ Como chegar':'📞 Contato'}</button>`:''}`:'Local a definir'})()}${A?`<button class="btn sm" style="background:rgba(255,255,255,.16);border-color:transparent;color:inherit" data-act="trocar-local" data-p="${pid}">${localDe(p)?'Trocar local':'Definir local'}</button>`:''}</div>
    <div class="stats st4"><div class="stat"><b class="num">${l.escalados.length}/${l.vagas}</b><span>Linha</span></div><div class="stat"><b class="num">${l.gks.length}</b><span>Goleiros</span></div><div class="stat"><b class="num">${l.espera.length}</b><span>Espera</span></div><div class="stat"><b class="num">${l.pend.length}</b><span>Sem resp.</span></div></div>
    ${(()=>{const bb='class="btn sm bd-bt"';let din='',bts='';
      if(CX()&&valorTxt(p)&&(PA(p)||A||ehDiarista(meuJogador()||''))){din=`💰 <b class="num">${valorTxt(p)}</b>${p.extra?' · mensalista também paga':PA(p)?'':' · mensalista não paga'}`;
        if(A)bts=`${aberto(p)?`<button ${bb} data-act="fechar-div" data-p="${pid}">Fechar divisão</button>`:''}<button ${bb} data-act="preco-pel" data-p="${pid}">Valor</button><button ${bb} data-act="pel-desc" data-p="${pid}">👥 Quem paga</button>`}
      else if(A&&CX()&&EV()){din='Sem cobrança nesta pelada';bts=`<button ${bb} data-act="preco-pel" data-p="${pid}">Cobrar por atleta</button>`}
      if(A)bts+=`<button class="btn sm warn bd-arte" data-act="convoc-arte" data-p="${pid}">🎨 Arte</button>`;
      return din||bts?`<div class="bd-din">${din?`<span class="bd-txt">${din}</span>`:''}${bts?`<div class="bd-bts">${bts}</div>`:''}</div>`:''})()}</div>`;
  if(A)h+=`<div style="margin-top:12px">${painelAvAdmin()}</div>`;
  {const fs=faseDe(p);h+=`<div class="seg subtabs" style="margin-block:12px" role="group">${[['presenca','Presença'],['times','Times'],['pos','Jogo e pós‑jogo']].map(([k,n])=>`<button data-act="sub" data-v="${k}" aria-pressed="${UI.sub===k}"${k==='pos'?' class="seg-longo"':''}>${n}${fs===k?'<i class="fase-dot" aria-label="(agora)"></i>':''}</button>`).join('')}</div>`}
  if(!A)h+=painelJogador(pid,p,l);
  if(UI.sub==='presenca')h+=subPresenca(pid,p,l,A);
  else if(UI.sub==='times')h+=subTimes(pid,p,l,A);
  else h+=subPos(pid,p,A);
  return h+renderHist(A);
}
function rowPlayer(id,right,extra='',tipo,tag=''){
  const j=J(id);
  return`<div class="item" data-fl="${id}">${avHTML(id)}<div class="grow"><div class="name${tag?' name-tag':''}">${tag?`<span>${esc(nm(id))}</span>${tag}`:esc(nm(id))}</div><div class="sub row" style="gap:5px"><span class="chip p-${j.pos}">${j.pos}</span>${tipo!=null?tipo:`<span>${tipoTxt(id)}</span>`}${extra}</div></div>${right}</div>`;
}
/* diarista convocado e confirmado: 30 minutos para pagar (com Mercado Pago conectado) */
function convOk(p,pid,jid){return!!(p&&(p.conv||{})[jid]&&!(p.expirou||{})[jid]&&respDe(p,pid)[jid]?.s==='sim')}
function prazoPag(p,pid,jid){if(!mpOn()||!convOk(p,pid,jid)||PA(p))return null;const r=respDe(p,pid)[jid];return Math.max(Number(p.conv[jid])||0,Number(r&&r.t)||0)+30*60e3}
function horaPedido(t){if(!t)return'';const d=new Date(t);return`${DIAS3[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`}
function prazoMensTxt(p){return p&&p.mensAte?horaPedido(p.mensAte):''}
function mensPadrao(data,hora){const d=new Date(`${data}T${hora||'08:00'}:00`);d.setTime(d.getTime()-864e5);return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`}
function sheetConvocar(pid){const p=S.pel[pid];if(!p)return;const resp=respDe(p,pid),conv=p.conv||{},sel=UI.cv||(UI.cv=new Set());
  const ds=ativos().filter(id=>J(id).tipo==='diarista');const pediu=ds.filter(id=>resp[id]?.s==='sim'&&!(p.expirou||{})[id]).sort((a,b)=>(resp[a].t||0)-(resp[b].t||0)),resto=ds.filter(id=>!pediu.includes(id)).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const l=lista(p,pid),livres=Math.max(0,l.vagas-l.escalados.length);
  const row=(id,i)=>{const c=!!conv[id];return`<label class="item" style="cursor:${c?'default':'pointer'}"><input type="checkbox" data-act="cv-sel" data-j="${id}" ${c?'checked disabled':sel.has(id)?'checked':''}><div class="grow"><div class="name">${i!=null?`<b class="num">${i+1}º</b> `:''}${esc(nm(id))}</div><div class="sub">${c?'✅ Já convocado':(p.expirou||{})[id]?'⌛ Perdeu a vaga (não pagou em 30 min)':resp[id]?.s==='sim'?'Pediu vaga em '+horaPedido(resp[id].t):resp[id]?.s==='nao'?'Disse que não vai':'Não pediu vaga'}</div></div></label>`};
  openSheet('Convocar diaristas',`<div class="stack"><p class="sub" style="margin:0">${p.mensAte?`Prazo dos mensalistas: <b>${prazoMensTxt(p)}</b>${Date.now()<p.mensAte?' (ainda aberto)':' (encerrado)'}. `:''}Vagas livres agora: <b class="num">${livres}</b>. Marque quem vai jogar: só os marcados recebem a mensagem e podem confirmar.</p>
    ${pediu.length?`<div class="sub" style="font-weight:700">PEDIRAM VAGA · por ordem de pedido</div><div class="list">${pediu.map((id,i)=>row(id,i)).join('')}</div>`:'<div class="empty">Nenhum diarista pediu vaga ainda.</div>'}
    ${resto.length?`<div class="sub" style="font-weight:700">OUTROS DIARISTAS</div><div class="list">${resto.map(id=>row(id,null)).join('')}</div>`:''}
    <button class="btn primary block" data-act="cv-ok" data-p="${pid}" ${sel.size?'':'disabled'}>Convocar ${sel.size||''} e avisar</button></div>`)}
function subPresenca(pid,p,l,A){
  const resp=respDe(p,pid);
  const wait=new Set(l.espera);
  // ordem fixa: mensalistas e depois diaristas, cada grupo em ordem alfabética (não muda ao marcar ✓/✕)
  const abc=(a,b)=>nm(a).localeCompare(nm(b)),gol=id=>J(id).pos==='GOL',golL=ativos().filter(gol).sort(abc),mensL=ativos().filter(id=>!gol(id)&&!ehDiarista(id)).sort(abc),diaS=ativos().filter(id=>!gol(id)&&ehDiarista(id)),pediu=id=>resp[id]?.s==='sim',
    // diaristas: quem pediu vaga sobe para o topo do bloco, por ordem de pedido (continua assim depois de liberado); o resto em ordem alfabética
    diaL=[...diaS.filter(pediu).sort((a,b)=>(resp[a].t||0)-(resp[b].t||0)||abc(a,b)),...diaS.filter(id=>!pediu(id)).sort(abc)],order=[...golL,...mensL,...diaL],grupos=[[golL,'Goleiros',cfg().golSorteio?'1 por time · não ocupam vaga da linha':'não ocupam vaga'],[mensL,'Mensalistas',''],[diaL,'Diaristas','']].filter(g=>g[0].length);
  // prioridade de quem ficou fora da lista (espera, pediu vaga, perdeu o prazo): só o administrador vê
  const ordPed={};l.espera.forEach((id,i)=>ordPed[id]=i+1);
  let h=`<div class="panel"><div class="panel-h"><h3>Quem vai?</h3></div>`;
  if(A)h+=`<button class="btn block" style="margin-bottom:10px" data-act="wa-pres" data-p="${pid}">📲 Mandar no WhatsApp ▾</button>`;
  if(!PA(p)&&p.mensAte)h+=`<div class="sub" style="margin:-4px 0 8px">⏳ Mensalistas confirmam até <b>${prazoMensTxt(p)}</b>${Date.now()<p.mensAte?'':' · prazo encerrado'}.</div>`;
  if(A&&!PA(p)&&ativos().some(id=>J(id).tipo==='diarista')){const np=l.aguardando.filter(id=>ehDiarista(id)).length;h+=`<button class="btn block${p.mensAte&&Date.now()>=p.mensAte&&np?' primary':''}" style="margin-bottom:10px" data-act="cv-abrir" data-p="${pid}">📣 Convocar diaristas${np?` · ${np} pediram vaga`:''}</button>`}
  if(!order.length)h+=`<div class="empty">Ninguém no elenco ainda.${A?' <button class="btn sm" data-act="add-jog">Adicionar jogador</button>':''}</div>`;
  h+='<div class="list lista-pres">';
  for(const id of order){const s=resp[id]?.s;
    {const g=grupos.length>1&&grupos.find(g=>g[0][0]===id);if(g)h+=`<div class="lista-grupo">${g[1]} <span class="num">${g[0].length}</span>${g[2]?` <span class="lg-nota">· ${g[2]}</span>`:''}</div>`}
    const ag=l.aguardando.includes(id),hp=resp[id]?.t?horaPedido(resp[id].t).slice(-5):'';
    // fora da lista: uma linha curta no lugar de "Mensalista/Diarista" (o número da fila só o administrador vê)
    const naFila=ag||wait.has(id),tagFila=naFila?`<span class="chip tag-espera">${A&&ordPed[id]?ordPed[id]+'º na fila':ag?'Pediu vaga':'Espera'}</span>`:'',fila=naFila?`<span>${tipoTxt(id)}</span>${A&&hp?`<span class="pediu-as">pediu vaga às ${hp}</span>`:''}`:null;
    const extra=((p.expirou||{})[id]&&!(p.conv||{})[id]?'<span class="chip tag-espera">⌛ PERDEU A VAGA</span>':(p.conv||{})[id]?(stPag((p.diarias||{})[id])?'<span class="chip solid">✅ PAGO</span>':prazoPag(p,pid,id)?`<span class="chip tag-espera">PAGAR ATÉ ${horaPedido(prazoPag(p,pid,id)).slice(-5)}</span>`:'<span class="chip solid">CONVOCADO</span>'):'');
    const viaTag=resp[id]?.s&&resp[id].via==='link'?'<span class="chip via-tag">🔗 pelo link</span>':resp[id]?.s&&resp[id].via==='push'?'<span class="chip via-tag">🔔 pela notificação</span>':'';
    const libBtn=A&&ag?`<button class="btn sm primary lib-mini" data-act="liberar" data-p="${pid}" data-j="${id}" ${J(id).pos!=='GOL'&&l.escalados.length>=l.vagas?'disabled title="Lista cheia"':''}>Liberar</button>`:'';
    const right=A?`<div class="rsvp">${libBtn||`<button aria-label="Vai" class="${s==='sim'?'on-sim':''}" data-act="rsvp" data-p="${pid}" data-j="${id}" data-v="sim">✓</button>`}<button aria-label="Não vai" class="${s==='nao'?'on-nao':''}" data-act="rsvp" data-p="${pid}" data-j="${id}" data-v="nao">✕</button></div>`
      :`<span class="chip solid">${s==='sim'?'VAI':s==='nao'?'NÃO VAI':'—'}</span>`;
    h+=rowPlayer(id,right,extra+viaTag,fila,tagFila)}
  h+='</div></div>';
  if(A)h+=`<div class="row" style="margin-top:12px"><button class="btn danger sm" data-act="cancel-pel" data-p="${pid}">Cancelar esta pelada</button></div>`;
  return h;
}
/* ---------- formato da pelada: convencional, pontos corridos, mata-mata ---------- */
const FORMATOS={conv:'Convencional',liga:'Pontos corridos',mm:'Mata-mata',ligamm:'Pontos corridos + mata-mata'};
const FASE_N={liga:'Pontos corridos',r16:'Oitavas',qf:'Quartas',sf:'Semifinal',fin:'Final'};
function formatoDe(p){return(p&&p.formato)||cfg().formato||'conv'}
function idaVoltaDe(p){return p&&p.idaVolta!=null?!!p.idaVolta:!!cfg().idaVolta}
function nClassDe(p){const T=(p&&p.times||[]).length||4;return Math.min(T,Number((p&&p.nClass)||cfg().nClass||2))}
function faseMM(n){return n<=2?'fin':n<=4?'sf':n<=8?'qf':'r16'}
function gerarLiga(T,iv){const ids=[...Array(T).keys()];if(T%2)ids.push(null);const n=ids.length;let arr=ids.slice();const ida=[];
  for(let r=0;r<n-1;r++){for(let i=0;i<n/2;i++){const a=arr[i],b=arr[n-1-i];if(a!=null&&b!=null)ida.push([a,b,r+1])}arr=[arr[0],arr[n-1],...arr.slice(1,n-1)]}
  const out=ida.map(([a,b,rd],k)=>({id:'l'+k,fase:'liga',rd,a,b,ga:null,gb:null,fim:false}));
  if(iv)ida.forEach(([a,b,rd],k)=>out.push({id:'v'+k,fase:'liga',rd:rd+n-1,a:b,b:a,ga:null,gb:null,fim:false}));return out}
function chave(seeds,fase){let P=1;while(P<seeds.length)P*=2;const s=seeds.concat(Array(P-seeds.length).fill(null)),out=[];
  for(let i=0;i<P/2;i++){const a=s[i],b=s[P-1-i];out.push({id:fase+i,fase,a,b,ga:null,gb:null,fim:false,bye:b==null})}return out}
/* jogo concluído: o administrador marca "Jogo finalizado" (placar começa 0 a 0). Tabelas antigas: vale ter placar. */
function feito(g){return!!g&&(g.bye||(g.fim!=null?!!g.fim:(g.ga!=null&&g.gb!=null)))}
function vencedor(g){if(g.bye)return g.a;if(!feito(g))return null;const ga=g.ga||0,gb=g.gb||0;if(ga!==gb)return ga>gb?g.a:g.b;
  if(g.fase==='liga')return null;if(g.pa==null||g.pb==null||g.pa===g.pb)return null;return g.pa>g.pb?g.a:g.b}
function jogado(g){return g.bye||(feito(g)&&(g.fase==='liga'||vencedor(g)!=null))}
function classificacao(p,jogos){const T=(p.times||[]).length,tab=[...Array(T).keys()].map(t=>({t,j:0,v:0,e:0,d:0,gp:0,gc:0,pts:0}));
  const L=(jogos||p.jogos||[]).filter(g=>g.fase==='liga'&&feito(g)).map(g=>({...g,ga:g.ga||0,gb:g.gb||0}));
  for(const g of L){const A=tab[g.a],B=tab[g.b];if(!A||!B)continue;A.j++;B.j++;A.gp+=g.ga;A.gc+=g.gb;B.gp+=g.gb;B.gc+=g.ga;
    if(g.ga>g.gb){A.v++;B.d++;A.pts+=3}else if(g.ga<g.gb){B.v++;A.d++;B.pts+=3}else{A.e++;B.e++;A.pts++;B.pts++}}
  const h2h=(x,y)=>{let d=0;for(const g of L){if(g.a===x&&g.b===y)d+=g.ga-g.gb;if(g.a===y&&g.b===x)d+=g.gb-g.ga}return d};
  return tab.sort((x,y)=>(y.pts-x.pts)||((y.gp-y.gc)-(x.gp-x.gc))||(y.gp-x.gp)||h2h(y.t,x.t)||(x.t-y.t))}
function faseAtual(jogos){const mm=(jogos||[]).filter(g=>g.fase!=='liga');return mm.length?mm[mm.length-1].fase:null}
/* campeão: índice do time ou null */
function campeaoDe(p){const f=formatoDe(p),J=p.jogos||[];
  if(f==='conv'||!J.length){const v=p.vit||[],mx=Math.max(0,...v);if(!mx)return null;const c=v.map((x,i)=>x===mx?i:-1).filter(i=>i>=0);return c.length===1?c[0]:null}
  if(f==='liga'){if(!J.every(jogado))return null;return classificacao(p)[0].t}
  const fin=J.find(g=>g.fase==='fin');return fin?vencedor(fin):null}
function vitDe(p){const T=(p.times||[]).length;if(formatoDe(p)==='conv'||!(p.jogos||[]).length)return(p.vit||[]).slice(0,T);
  const v=Array(T).fill(0);for(const g of p.jogos){if(g.bye)continue;const w=vencedor(g);if(w!=null)v[w]++}return v}
function novosJogos(p){const T=(p.times||[]).length,f=formatoDe(p);if(T<2||f==='conv')return null;
  if(f==='mm')return chave([...Array(T).keys()],faseMM(T));return gerarLiga(T,idaVoltaDe(p))}
function proximaFase(p,jogos){const f=formatoDe(p),J=jogos||p.jogos||[];
  const liga=J.filter(g=>g.fase==='liga'),mm=J.filter(g=>g.fase!=='liga');
  if(!mm.length){if(f!=='ligamm'||!liga.length||!liga.every(jogado))return null;const n=nClassDe(p);return chave(classificacao(p,J).slice(0,n).map(x=>x.t),faseMM(n))}
  const fa=faseAtual(J);if(fa==='fin')return null;const cur=mm.filter(g=>g.fase===fa);if(!cur.every(jogado))return null;
  const w=cur.map(vencedor);return chave(w,faseMM(w.length))}
function minutosPelada(p){const[a,b]=horaIniDe(p).split(':').map(Number),[c,d]=horaFimDe(p).split(':').map(Number);let m=(c*60+d)-(a*60+b);if(m<=0)m+=1440;return m}
/* lista de jogos (act: 'jg' grava direto; 'ed-jg' mexe no rascunho do Editar) */
function htmlJogos(pid,p,A,jogos,act){const T=p.times||[];if(!jogos||!jogos.length)return'';
  const nomeT=i=>i==null?'—':`${(CORES[(T[i]||{}).cor]||{}).e||''} ${esc(nomeTime((T[i]||{}).cor))}`;
  const st=(gi,k,v)=>A?`<span class="jg-st"><button data-act="${act}" data-p="${pid}" data-g="${gi}" data-k="${k}" data-d="-1" aria-label="Menos">−</button><b class="num">${v==null?0:v}</b><button data-act="${act}" data-p="${pid}" data-g="${gi}" data-k="${k}" data-d="1" aria-label="Mais">+</button></span>`:`<b class="num jg-n">${v==null?0:v}</b>`;
  let h='',fa=null;const ed=act==='ed-jg'?'1':'';
  const tm=i=>T[i]?[T[i].gk,...T[i].ids].filter(Boolean):[];
  const evs=(g,gi)=>{const L=(g.gols||[]).map((e,ei)=>`<div class="gl-e ${e.s}"><span>⚽ ${esc(nm(e.j))}${e.as?` <span class="sub">(🅰️ ${esc(nm(e.as))})</span>`:''}</span>${A&&!e.as?`<button class="gl-as" data-act="gol-passe" data-p="${pid}" data-g="${gi}" data-i="${ei}" data-ed="${ed}">+ passe</button>`:''}${A?`<button class="gl-x" data-act="gol-del" data-p="${pid}" data-g="${gi}" data-i="${ei}" data-ed="${ed}" aria-label="Apagar gol">✕</button>`:''}</div>`).join('');
    return(L?`<div class="gl-l">${L}</div>`:'')+(A?`<div class="gl-b"><button class="btn sm" data-act="gol-add" data-p="${pid}" data-g="${gi}" data-s="a" data-ed="${ed}">+ Gol ${esc(nomeTime((T[g.a]||{}).cor))}</button><button class="btn sm" data-act="gol-add" data-p="${pid}" data-g="${gi}" data-s="b" data-ed="${ed}">+ Gol ${esc(nomeTime((T[g.b]||{}).cor))}</button></div>`:'')};
  jogos.forEach((g,gi)=>{const cab=g.fase==='liga'?(g.rd?g.rd+'ª rodada':'Pontos corridos'):(FASE_N[g.fase]||g.fase);if(cab!==fa){fa=cab;h+=`<div class="jg-fase">${cab}</div>`}
    if(g.bye){h+=`<div class="jg bye"><span>${nomeT(g.a)}</span><span class="sub">passa direto</span></div>`;return}
    const fz=feito(g),w=vencedor(g),emp=g.fase!=='liga'&&fz&&(g.ga||0)===(g.gb||0);
    const fimBt=A?`<button class="jg-fim${fz?' on':''}" data-act="jg-fim" data-p="${pid}" data-g="${gi}" data-ed="${ed}" aria-pressed="${fz}">${fz?'✓ Jogo finalizado':'Marcar jogo finalizado'}</button>`:(fz?'<span class="jg-fim on">✓ Finalizado</span>':'');
    h+=`<div class="jg${fz?' ok':''}"><div class="jg-l"><span class="jg-t${w===g.a?' win':''}">${nomeT(g.a)}</span>${st(gi,'ga',g.ga)}</div><div class="jg-x">×</div><div class="jg-l"><span class="jg-t${w===g.b?' win':''}">${nomeT(g.b)}</span>${st(gi,'gb',g.gb)}</div>
      ${emp?`<div class="jg-pen"><span class="sub">Pênaltis</span>${st(gi,'pa',g.pa)}<span class="sub">×</span>${st(gi,'pb',g.pb)}</div>`:''}${(g.gols||[]).length||A?`<div class="jg-ev">${evs(g,gi)}</div>`:''}${fimBt?`<div class="jg-fim-l">${fimBt}</div>`:''}</div>`});
  return h}
function htmlClassif(p,jogos){const T=p.times||[],c=classificacao(p,jogos);if(!(jogos||[]).some(g=>g.fase==='liga'))return'';
  return`<div class="clas"><div class="clas-r h"><span></span><span>Time</span><span>P</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span></div>${c.map((x,k)=>`<div class="clas-r"><span class="num">${k+1}º</span><span>${(CORES[(T[x.t]||{}).cor]||{}).e||''} ${esc(nomeTime((T[x.t]||{}).cor))}</span><b class="num">${x.pts}</b><span class="num">${x.j}</span><span class="num">${x.v}</span><span class="num">${x.e}</span><span class="num">${x.d}</span><span class="num">${x.gp-x.gc>0?'+':''}${x.gp-x.gc}</span></div>`).join('')}</div>`}
/* quem fez o gol (e a assistência) num jogo; ed=1 mexe no rascunho do Editar */
function sheetGolJogo(){const G=UI.gl;if(!G)return;const p=S.pel[G.pid],J0=G.ed?UI.ed.jogos:(p.jogos||[]),g=J0[G.gi];if(!g)return;const ti=G.s==='a'?g.a:g.b,t=p.times[ti]||{},ids=[t.gk,...(t.ids||[])].filter(id=>id&&S.jog[id]);
  const bt=(id,act)=>`<button class="gl-p" data-act="${act}" data-j="${id}">${avHTML(id)}<span>${esc(nm(id))}</span></button>`;
  openSheet(G.j?'Quem deu a assistência?':'Quem fez o gol?',`<div class="stack"><div class="sub">${(CORES[t.cor]||{}).e||''} ${esc(nomeTime(t.cor))}${G.j?' · gol de <b>'+esc(nm(G.j))+'</b>':''}</div>
    <div class="gl-g">${G.j?ids.filter(id=>id!==G.j).map(id=>bt(id,'gol-as')).join('')+(G.ei==null?`<button class="gl-p sem" data-act="gol-as" data-j="">Sem assistência</button>`:''):ids.map(id=>bt(id,'gol-quem')).join('')}</div>
    <button class="btn block" data-act="gol-voltar">Cancelar</button></div>`)}
function aplicarGol(G,as){const p=S.pel[G.pid],ed=!!G.ed,J0=ed?UI.ed.jogos:JSON.parse(JSON.stringify(p.jogos||[])),g=J0[G.gi];if(!g)return;
  if(G.ei!=null){const e=(g.gols||[])[G.ei];UI.gl=null;if(!e||e.as||!as||e.j!==G.j){if(ed)sheetEditarPelada(G.pid);else closeSheet();return} // passe de um gol que já estava lançado
    g.gols=g.gols.map((x,i)=>i===G.ei?{...x,as}:x);
    if(ed){const st=UI.ed.st;st[as]={...(st[as]||{}),a:((st[as]||{}).a||0)+1};sheetEditarPelada(G.pid)}
    else{patch('peladas/'+G.pid,{jogos:J0,stats:{[as]:{a:(((p.stats||{})[as]||{}).a||0)+1}}});closeSheet();toast('Assistência de '+nm(as)+' no gol de '+nm(G.j)+'.')}return}
  const k=G.s==='a'?'ga':'gb',o=G.s==='a'?'gb':'ga';g[k]=(g[k]||0)+1;if(g[o]==null)g[o]=0;g.gols=[...(g.gols||[]),{s:G.s,j:G.j,as:as||null}];
  if(ed){const st=UI.ed.st;st[G.j]={...(st[G.j]||{}),g:((st[G.j]||{}).g||0)+1};if(as)st[as]={...(st[as]||{}),a:((st[as]||{}).a||0)+1};UI.gl=null;sheetEditarPelada(G.pid)}
  else{const s0=p.stats||{},up={[G.j]:{g:((s0[G.j]||{}).g||0)+1}};if(as)up[as]={...(up[as]||{}),a:((s0[as]||{}).a||0)+1};patch('peladas/'+G.pid,{jogos:J0,stats:up});UI.gl=null;closeSheet();toast('Gol de '+nm(G.j)+(as?', assistência de '+nm(as):'')+'.')}}
/* ao apagar a tabela de jogos, tira dos números de cada jogador os gols e assistências marcados nesses jogos */
function statsSemJogos(p){const st=p.stats||{},menos={};for(const g of p.jogos||[])for(const x of g.gols||[]){if(x.j){menos[x.j]=menos[x.j]||{g:0,a:0};menos[x.j].g++}if(x.as){menos[x.as]=menos[x.as]||{g:0,a:0};menos[x.as].a++}}
  const up={};for(const id in menos){const s0=st[id]||{};up[id]={g:Math.max(0,(s0.g||0)-menos[id].g),a:Math.max(0,(s0.a||0)-menos[id].a)}}return up}
function painelJogos(pid,p,A){const f=formatoDe(p),T=p.times||[];if(f==='conv'||T.length<2)return'';const J=p.jogos||[],c=campeaoDe(p),nx=A?proximaFase(p):null;
  let h=`<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h3>Jogos</h3><span class="sub">${FORMATOS[f]}${f!=='mm'&&idaVoltaDe(p)?' · ida e volta':''}</span></div>`;
  if(c!=null)h+=`<div class="banner campeao-b"><b>🏆 Campeão: ${(CORES[T[c].cor]||{}).e} ${esc(nomeTime(T[c].cor))}</b></div>`;
  if(!J.length)h+=A?`<button class="btn primary block" data-act="jg-gerar" data-p="${pid}">Montar a tabela de jogos</button>`:'<div class="empty">A tabela de jogos ainda não foi montada.</div>';
  else{h+=htmlJogos(pid,p,A,J,'jg');h+=htmlClassif(p,J);
    if(nx)h+=`<button class="btn primary block" style="margin-top:10px" data-act="jg-prox" data-p="${pid}">${FASE_N[nx[0].fase]==='Final'?'Montar a final':'Montar '+FASE_N[nx[0].fase].toLowerCase()}</button>`;
    h+=`<button class="btn block" style="margin-top:10px" data-act="msg" data-v="campeonato" data-p="${pid}">📋 Relatório do campeonato</button>`;
    if(A)h+=`<button class="btn sm danger" style="margin-top:10px" data-act="jg-zerar" data-p="${pid}">Apagar tabela de jogos</button>`}
  return h+'</div>'}
/* quantos jogos cada fase vai ter, no formato escolhido */
function jogosPorFase(f,T,iv,nc){const out=[];if(f==='liga'||f==='ligamm')out.push(['Pontos corridos',T*(T-1)/2*(iv?2:1)]);
  const mmN=f==='mm'?T:f==='ligamm'?nc:0;if(mmN>=2){let P=1;while(P<mmN)P*=2;let jogos=mmN-P/2;
    for(let n=P;n>=2;n/=2){out.push([FASE_N[faseMM(n)],n===P?jogos:n/2])}}
  return out.filter(x=>x[1]>0)}
function painelFormato(pid,p){const f=formatoDe(p),T=(p.times||[]).length||Number(p.nTimes||cfg().times)||3,iv=idaVoltaDe(p),fases=f==='conv'?[]:jogosPorFase(f,T,iv,nClassDe(p)),nj=sum(fases.map(x=>x[1]));
  return`<div class="panel stack"><div class="panel-h"><h3>🏆 Formato / campeonato</h3></div>
    <select data-act="formato" data-p="${pid}" aria-label="Formato">${Object.entries(FORMATOS).map(([k,n])=>`<option value="${k}" ${k===f?'selected':''}>${n}</option>`).join('')}</select>
    ${f==='liga'||f==='ligamm'?`<label class="row" style="gap:8px"><input type="checkbox" data-act="ida-volta" data-p="${pid}" ${iv?'checked':''}> Ida e volta</label>`:''}
    ${f==='ligamm'?`<label class="field"><span>Classificados para o mata-mata</span><select data-act="n-class" data-p="${pid}">${[2,4,8].filter(n=>n<=T).map(n=>`<option value="${n}" ${n===nClassDe(p)?'selected':''}>${n} (${n===2?'final':n===4?'semifinal':'quartas'})</option>`).join('')}</select></label>`:''}
    <div class="sub">${f==='conv'?'Conta só as vitórias de cada time (quem ganha fica ou rodízio).':fases.map(([n,q])=>`${n}: <b class="num">${q}</b> jogo${q>1?'s':''}`).join(' · ')+(fases.length>1?` · Total: <b class="num">${nj}</b> jogos`:'')}</div></div>`}
/* montar os times na mão */
function sheetMontar(pid){const p=S.pel[pid];if(!p)return;const l=lista(p,pid),gente=[...l.escalados,...l.gks].filter(id=>S.jog[id]);
  if(!UI.mt||UI.mt.pid!==pid){const asg={},ord=[];(p.times||[]).forEach((t,i)=>[t.gk,...t.ids].filter(Boolean).forEach(id=>{asg[id]=i;ord.push(id)}));UI.mt={pid,T:(p.times||[]).length||Number(cfg().times)||3,asg,ord,at:0}}
  const M=UI.mt;for(const k in M.asg)if(M.asg[k]>=M.T)delete M.asg[k];if(!(M.at<M.T))M.at=0;M.ord=(M.ord||[]).filter(id=>M.asg[id]!=null);
  const pos=id=>J(id).pos==='GOL'?'GOL':posLinha(id),chip=id=>`<span class="chip p-${pos(id)}">${pos(id)}</span>`;
  const doTime=i=>M.ord.filter(id=>M.asg[id]===i&&gente.includes(id)),media=ids=>ids.length?ovr(sum(ids.map(notaAtual))/ids.length):'–';
  const livres=gente.filter(id=>M.asg[id]==null).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const tds=[...Array(M.T).keys()].map(doTime),usaF=!livres.length&&new Set(tds.map(a=>a.length)).size>1,fzm=forcas(tds),notaT=i=>usaF?`força <b>${ovr(fzm[i])}</b>`:`média <b>${media(tds[i])}</b>`;
  const at=M.at,cAt=CORES[at],claro=i=>[2,6].includes(i),vc=i=>`--cor:${claro(i)&&i===2?'#9AA09A':CORES[i].c};--fill:${CORES[i].c};--ink:${claro(i)?'#1a1a1a':'#fff'}`;
  openSheet('Montar os times',`<div class="stack"><label class="field"><span>Número de times</span><select data-act="mt-n">${[...Array(MAX_TIMES-1)].map((_,k)=>k+2).map(n=>`<option value="${n}" ${n===M.T?'selected':''}>${n} times</option>`).join('')}</select></label>
    <div class="mt-tabs">${[...Array(M.T).keys()].map(i=>{const ids=doTime(i);return`<button class="mt-tab${i===at?' on':''}" data-act="mt-time" data-i="${i}" style="${vc(i)}"><i class="sw"></i><b>${esc(nomeTime(i))}</b><span class="num">${ids.length} · ${notaT(i).replace(/<\/?b>/g,'')}</span></button>`}).join('')}</div>
    <div class="mt-time" style="${vc(at)}"><div class="mt-th"><span><i class="sw"></i><b>${esc(nomeTime(at))}</b></span><span class="sub num">${doTime(at).length} jogador(es) · ${notaT(at)}</span></div>
      ${doTime(at).map(id=>`<button class="mt-p" data-act="mt-tirar" data-j="${id}">${chip(id)}<span class="grow name">${esc(nm(id))}</span><span class="num sub">${ovr(notaAtual(id))}</span><span class="mt-x" aria-hidden="true">✕</span></button>`).join('')||`<div class="empty">Toque nos jogadores disponíveis para colocar no ${esc(nomeTime(at))}.</div>`}
      ${doTime(at).length?'<div class="sub" style="margin-top:4px">Toque em um jogador do time para tirar.</div>':''}</div>
    <div class="panel"><div class="panel-h"><h3>Disponíveis <span class="muted num">${livres.length}</span></h3><span class="sub">tocando, entra no <b>${esc(nomeTime(at))}</b></span></div>
      ${livres.map(id=>`<button class="mt-p" data-act="mt-por" data-j="${id}">${chip(id)}<span class="grow name">${esc(nm(id))}</span><span class="num sub">${ovr(notaAtual(id))}</span><span class="mt-mais" style="${vc(at)}">+</span></button>`).join('')||'<div class="empty">Todos já estão em um time.</div>'}</div>
    <div class="lado notas-acoes"><button class="btn" data-act="mt-cancelar">Cancelar</button><button class="btn primary" data-act="mt-salvar" data-p="${pid}">Salvar times</button></div>
    <p class="sub" style="margin:0">${livres.length?'Quem ficar sem time não entra na pelada. ':''}Depois de salvar, os times ficam como rascunho até você publicar.</p></div>`)}
function subTimes(pid,p,l,A){
  const c=cfg(),M='margin-top:12px';const sec={};
  if(!A){if(!timesPub(p))return`<div class="empty">🔒 Os times aparecem aqui quando o administrador divulgar.</div>`;return blocoTimes(pid,p,false)}
  // 1. jogadores sem nota
  {const sn=[...l.escalados,...l.gks].filter(semAvaliacao);if(sn.length)sec.semNota=`<div class="banner due" style="display:block"><b>⚠️ ${sn.length} jogador${sn.length>1?'es':''} sem nota confirmado${sn.length>1?'s':''}</b><br><span class="sub" style="color:inherit">${sn.map(x=>esc(nm(x))).join(', ')}. Avalie antes do sorteio para os times saírem equilibrados.</span>
      <div class="avstrip" style="margin-top:6px">${sn.map(x=>`<button class="avthumb on" data-act="edit-jog" data-j="${x}" aria-label="Avaliar ${esc(nm(x))}">${avHTML(x)}</button>`).join('')}</div>
      <div class="lado" style="margin-top:6px"><button class="btn sm" data-act="edit-jog" data-j="${sn[0]}" data-agora="1">Eu avalio agora</button><button class="btn sm warn" data-act="av-semnota" data-v="${sn.join(',')}">Pedir para a galera</button></div></div>`}
  // 2. regras
  {const rs=(c.restr||[]).filter(r=>idsRegra(r).filter(x=>S.jog[x]).length>=2),vai=new Set([...l.escalados,...l.gks]);
    sec.regras=`<div class="panel stack"><div class="panel-h"><h3>Regras do sorteio</h3><span class="sub">${rs.length?rs.length+' regra'+(rs.length>1?'s':''):''}</span></div>
      ${rs.length?`<div class="list">${rs.map(r=>`<div class="item"><span style="font-size:20px">${r.tipo==='separar'?'🚫':'🤝'}</span><div class="grow small">${textoRegra(r)}${(()=>{const ids=idsRegra(r),fora=ids.filter(x=>!vai.has(x));return!fora.length?'':ids.length-fora.length<2?'<div class="sub">Não vale hoje: falta gente confirmar</div>':`<div class="sub">Hoje sem: ${nomesLista(fora)}</div>`})()}</div><button class="btn sm" data-act="regra-del" data-i="${(c.restr||[]).indexOf(r)}" aria-label="Apagar regra">✕</button></div>`).join('')}</div>`:'<div class="sub" style="margin-top:-4px">Ex.: dois amigos que querem jogar juntos, ou dois irmãos que não podem cair no mesmo time.</div>'}
      <div class="lado"><button class="btn sm" data-act="regra-nova" data-v="juntar">🤝 Jogar juntos</button><button class="btn sm" data-act="regra-nova" data-v="separar">🚫 Não jogar juntos</button></div>
      ${rs.length&&p.times?'<div class="sub">Mudou as regras? Toque em <b>Sortear de novo</b>.</div>':''}</div>`}
  // formato do campeonato (aparece já antes de montar os times)
  sec.formato=painelFormato(pid,p);
  // 3. sortear
  sec.sortear=`<div class="panel stack"><div class="row between"><div><b>${l.escalados.length} na linha · ${l.gks.length} goleiro(s)</b><div class="sub">${c.golSorteio?'Goleiros entram no sorteio':'Goleiros ficam fora do sorteio (extra)'} · aleatório, com times equilibrados${(c.restr||[]).length?' · respeita '+c.restr.length+' regra(s)':''}</div></div>
    <div class="row" style="width:100%;flex-wrap:nowrap"><select id="nt" data-p="${pid}" aria-label="Número de times" style="width:auto;flex:none">${Array.from({length:MAX_TIMES-1},(_,i)=>i+2).map(n=>`<option value="${n}" ${(p.nTimes||c.times)==n?'selected':''}>${n} times</option>`).join('')}</select>
    <button class="btn primary" style="flex:1" data-act="sortear" data-p="${pid}" ${l.escalados.length<2?'disabled':''}>${p.times?'Sortear de novo':'Sortear'}</button></div></div>
    <button class="btn block" data-act="montar" data-p="${pid}" ${l.escalados.length<2?'disabled':''}>✋ ${p.times?'Ajustar os times na mão':'Montar os times na mão'}</button>
    ${p.times?`<button class="btn sm danger" style="align-self:flex-start" data-act="apagar-sorteio" data-p="${pid}">Apagar sorteio</button><div class="sub" style="margin-top:-4px">Com o sorteio feito, os jogadores não podem trocar de posição. Apagando, a troca abre de novo.</div>`:'<div class="sub" style="margin-top:-4px">Até o sorteio, cada jogador pode trocar a própria posição.</div>'}</div>`;
  if(p.times){
    // 4. equilíbrio
    const med=forcasTimes(p.times),dz=timesDesiguais(p.times),mx=Math.max(...med),mn=Math.min(...med);
    sec.equil=`<div class="panel"><div class="row between"><b>Equilíbrio</b><span class="num small muted">diferença de ${ovr(mx-mn)} ponto${ovr(mx-mn)===1?'':'s'} ${dz?'na força':'na média'}</span></div><div class="meter" style="margin-top:8px"><i style="width:${Math.max(5,100-(mx-mn)*60)}%"></i></div>${dz?'<div class="sub" style="margin-top:6px"><b>Tem time com mais jogadores.</b> A força é a soma das notas do time, e não a média: quem tem um a mais costuma ter notas menores, para compensar.</div>':''}<div class="sub" style="margin-top:6px"><b>Quer mexer?</b> Toque em um jogador para trocar, mudar de time ou tirar.</div>${(sm=>sm.length?`<div class="mx-sem"><b>Sem time:</b> ${sm.map(x=>`<button class="btn sm" data-act="swap" data-p="${pid}" data-j="${x}">${esc(nm(x))} +</button>`).join(' ')}</div>`:'')(semTime(pid,p))}</div>`;
    // 5. times
    sec.times=blocoTimes(pid,p,true);
    // 6. publicar
    sec.pub=timesPub(p)?`<div class="banner" style="display:block"><b>✓ Times publicados.</b> A galera já vê no app.<div class="lado" style="margin-top:8px"><button class="btn sm" data-act="msg" data-v="times">Mandar no WhatsApp</button><button class="btn sm" data-act="pub-times" data-p="${pid}" data-v="0">Esconder da galera</button></div></div>`
      :`<div class="banner due" style="display:block"><b>🔒 Rascunho: só os administradores veem estes times.</b><br><span class="sub" style="color:inherit">Sorteie e troque jogadores quantas vezes quiser. A galera só vê depois que você publicar.</span>
        <button class="btn primary block" style="margin-top:8px" data-act="pub-times" data-p="${pid}" data-v="1">Publicar times no app</button>
        <button class="btn block" style="margin-top:8px" data-act="msg" data-v="times">Mandar times no WhatsApp</button></div>`}
  return['semNota','regras','formato','sortear','equil','times','pub'].filter(k=>sec[k]).map((k,i)=>i?`<div style="${M}">${sec[k]}</div>`:sec[k]).join('')+(p.times?'':`<div class="empty">Os times aparecem aqui depois do sorteio.</div>`);
}
/* mexer nos times depois do sorteio: um toque no jogador abre tudo (trocar, mudar de time, tirar); quem ficou sem time pode entrar */
function semTime(pid,p){const em=new Set((p.times||[]).flatMap(doTimeIds)),l=lista(p,pid);return[...l.escalados,...(cfg().golSorteio?l.gks:[])].filter(id=>S.jog[id]&&!em.has(id))}
const ORD_POS={ZAG:0,LAT:1,VOL:2,MEI:3,ATA:4};
function tirarDosTimes(times,id){times.forEach(t=>{if(t.gk===id)t.gk=null;t.ids=t.ids.filter(x=>x!==id)});return times}
function porNoTime(times,ti,id){const t=times[ti];if(J(id).pos==='GOL'&&!t.gk&&cfg().golSorteio)t.gk=id;else t.ids=[...t.ids,id].sort((a,b)=>ORD_POS[posLinha(a)]-ORD_POS[posLinha(b)]);return times}
const copiaTimes=p=>JSON.parse(JSON.stringify(p.times));
function sheetMexer(pid,id){const p=S.pel[pid];if(!p||!p.times)return;const ti=p.times.findIndex(t=>doTimeIds(t).includes(id)),fora=ti<0,A=p.times;
  const nt=i=>`<span class="sw" style="background:${CORES[A[i].cor].c}"></span>${esc(nomeTime(A[i].cor))}`,outros=A.map((t,i)=>i).filter(i=>i!==ti);
  const eu=ovr(notaAtual(id));
  openSheet(esc(nm(id)),`<div class="stack mexer"><div class="sub" style="margin:0">${fora?'Está sem time.':`Está no <b>${esc(nomeTime(A[ti].cor))}</b>.`} Nota <b class="num">${eu}</b>.</div>
    <div><b>${fora?'Colocar no':'Mudar para o'}</b><div class="mx-times">${outros.map(i=>`<button class="btn" data-act="mx-mudar" data-p="${pid}" data-j="${id}" data-i="${i}">${nt(i)} <span class="sub num">${doTimeIds(A[i]).length}</span></button>`).join('')}</div></div>
    ${fora?'':`<div><b>Ou trocar com</b>${outros.map(i=>`<div class="mx-t">${nt(i)}</div>${doTimeIds(A[i]).map(x=>`<button class="mt-p" data-act="mx-trocar" data-p="${pid}" data-j="${id}" data-x="${x}"><span class="chip p-${A[i].gk===x?'GOL':posLinha(x)}">${A[i].gk===x?'GOL':posLinha(x)}</span><span class="grow name">${esc(nm(x))}</span><span class="num sub">${ovr(notaAtual(x))}</span><span class="mt-mais" style="--cor:var(--pitch);--fill:var(--pitch-soft);--ink:var(--ink)">⇄</span></button>`).join('')}`).join('')}</div>
    <button class="btn danger block" data-act="mx-tirar" data-p="${pid}" data-j="${id}">Tirar dos times</button>`}</div>`)}
function blocoTimes(pid,p,A){let h='<div class="teams">';const fz=forcasTimes(p.times),dz=timesDesiguais(p.times);
  p.times.forEach((t,ti)=>{const co=CORES[t.cor];
    h+=`<div class="team"><div class="team-h"><div class="row"><span class="sw" style="background:${co.c}"></span>${A?`<button class="tnome" data-act="time-nome" data-c="${t.cor}" aria-label="Mudar o nome do time">${esc(nomeTime(t.cor))} ✎</button>`:`<b>${esc(nomeTime(t.cor))}</b>`}</div><span class="row" style="gap:8px;flex-wrap:nowrap">${dz?`<span class="sub" style="white-space:nowrap">${doTimeIds(t).length} jogadores · força</span>`:''}<span class="nota num" style="font-size:20px">${A||[t.gk,...t.ids].filter(Boolean).every(podeVerAval)?ovr(fz[ti]):'—'}</span></span></div><ul>`;
    const ids=(t.gk?[['GOL',t.gk]]:[]).concat(t.ids.map(id=>[posLinha(id),id]));
    for(const[pos,id] of ids){const isSel=UI.sel&&UI.sel.id===id;
      const inner=`<span class="chip p-${pos}" style="min-width:38px;justify-content:center">${pos}</span><span class="grow name">${esc(nm(id))}</span><span class="num muted small">${ovrTxt(id)}</span>${A?'<span class="mx-ic" aria-hidden="true">⇄</span>':''}`;
      h+=`<li class="${isSel?'sel':''}">${A?`<button data-act="swap" data-p="${pid}" data-t="${ti}" data-j="${id}">${inner}</button>`:inner}</li>`}
    h+='</ul></div>'});
  h+='</div>';
  const gx=(p.goleiros||[]).filter(id=>S.jog[id]);if(gx.length)h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>🧤 Goleiros</h3><span class="sub">extra · fora do sorteio</span></div><div class="list">${gx.map(id=>`<div class="item">${avHTML(id)}<div class="grow name">${esc(nm(id))}</div><span class="num muted small">${ovrTxt(id)}</span></div>`).join('')}</div></div>`;
  return h}
function quandoCurto(t){const d=new Date(t);return`${DIAS3[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`}
function sheetPremios(pid){return sheetDestaques(pid)}
function sheetPremiosAntigo(pid){const p=S.pel[pid];if(!p)return;const ids=jogaram(p).filter(id=>S.jog[id]),pr=premiosDe(p,pid),st=p.stats||{},gks=ids.filter(id=>J(id).pos==='GOL');
  const opts=(list,v)=>'<option value="">—</option>'+list.map(id=>`<option value="${id}" ${v===id?'selected':''}>${esc(nm(id))}</option>`).join('');
  const sel=(k,lbl,list)=>`<div class="award"><label for="hp-${k}">${lbl}</label><select id="hp-${k}" data-act="premio" data-p="${pid}" data-f="${k}">${opts(list,pr[k])}</select></div>`;
  openSheet('Prêmios · '+dShort(p.data),`<div class="stack"><p class="sub" style="margin:0">Craque, pereba e xerife (melhor zagueiro ou volante) saem dos votos; artilheiro e garçom, dos gols e assistências. Você pode trocar qualquer um.</p>
    <div class="awards">${sel('mvp','🏆 Craque',ids)}${sel('per','🐢 Pereba',ids)}${sel('art','⚽ Artilheiro',ids)}${sel('gar','🅰️ Garçom',ids)}${sel('def','🛡️ Xerife',ids.filter(id=>POS_XERIFE.includes(J(id).pos)).length?ids.filter(id=>POS_XERIFE.includes(J(id).pos)):ids)}${sel('gol','🧤 Goleiro',gks.length?gks:ids)}</div>
    <button class="btn warn block" data-act="arte" data-p="${pid}">Gerar artes dos destaques</button></div>`)}
function statusVotacao(p,pid,ids){const f=fimDe(p).getTime(),n=Date.now(),fa=fimAval(p);
  const cont='';
  if(p.aval)return'Avaliação encerrada. As notas abaixo são a média secreta da galera.';
  if(n<f)return`A avaliação abre no término da pelada (${quandoCurto(f)}) e fica aberta por ${janelaTxt()}.`;
  if(n<fa)return`Avaliação aberta até ${quandoCurto(fa)}. Os votos são secretos e as notas só aparecem quando ela fechar.${cont}`;
  return'Avaliação encerrada. As notas aparecem assim que um administrador abrir o app.'+cont}
// relação das notas de uma pelada, da maior para a menor
function tabelaNotas(pid,p,A,draft,semPasso){const st=draft||p.stats||{},pr=premiosDe(p,pid),r=rankingNotas(p,pid);let pos=0;
  return`<div class="list">${r.map(x=>{const s=st[x.id]||{};if(x.n!=null)pos++;
    const sa=draft?'stat-rasc':'stat',step=(f,lbl,v)=>A?`<div class="stepbox"><div class="step"><button data-act="${sa}" data-p="${pid}" data-j="${x.id}" data-f="${f}" data-d="-1" aria-label="Menos ${lbl}">−</button><output class="num">${v}</output><button data-act="${sa}" data-p="${pid}" data-j="${x.id}" data-f="${f}" data-d="1" aria-label="Mais ${lbl}">+</button></div><span class="lbl">${lbl}</span></div>`:'';
    return`<div class="item" style="flex-wrap:wrap"><span class="pos num" style="width:22px;text-align:center;font-weight:800">${x.n!=null?(pos<=3?['🥇','🥈','🥉'][pos-1]:pos+'º'):'–'}</span>${avHTML(x.id)}<div class="grow" style="min-width:110px"><div class="name">${esc(nm(x.id))}${pr.mvp===x.id?' 🏆':''}${pr.per===x.id?' 🐢':''}</div>
      <div class="sub">${[x.n!=null?(x.a?x.a.n+' voto'+(x.a.n>1?'s':''):''):(x.a?`só ${x.a.n} voto, não conta`:'sem votos'),A&&!semPasso?'':(s.g||s.a||!A?`⚽ ${s.g||0} · 🅰️ ${s.a||0}`:'')].filter(Boolean).join(' · ')}</div></div>
      ${A&&!semPasso?`<div class="row" style="gap:6px">${step('g','Gols',s.g||0)}${step('a','Assist.',s.a||0)}</div>`:''}<span class="nota num" style="min-width:44px;text-align:right">${x.n!=null?fmtN(x.n):'—'}</span></div>`}).join('')}</div>`}
/* destaques de uma pelada (prêmio, jogador e o número que deu o prêmio) */
function destaquesDe(p,pid){const pr=premiosVis(p,pid),stt=p.stats||{},EMO={mvp:'🏆',art:'⚽',gar:'🅰️',def:'🛡️',gol:'🧤',per:'🐢'},TIT={mvp:'Craque',art:'Artilheiro',gar:'Garçom',def:'Xerife',gol:'Goleiro',per:'Pereba'};
  const det=(k,id)=>{const x=stt[id]||{};if(k==='art')return(x.g||0)+(x.g===1?' gol':' gols');if(k==='gar')return(x.a||0)+(x.a===1?' assist.':' assist.');const n=notaJogo(p,pid,id);return n!=null?'nota '+fmtN(n):''};
  return[...PREMIOS_ARTE,'per'].filter(k=>pr[k]&&S.jog[pr[k]]).flatMap(k=>ganhadores(p,pid,k).map(id=>({k,id,e:EMO[k],t:TIT[k],d:det(k,id)})))}
function destaquesMini(pid,p){
  if(!premiosSairam(p)){if(!jogaramV(p).length||semSinal(p))return'';const e=esperaPremios(p);
    return`<div class="board dcq dcq-espera" style="margin-top:16px"><div class="dcq-t">⏳ Destaques · ${dShort(p.data)}</div><div class="dcq-n">${e.t}</div><div class="dcq-x">${e.x}</div></div>`}
  const L=destaquesDe(p,pid);if(!L.length)return'';
  const foto=(id,cls,at='')=>{const f=fotoDe(id),j=J(id),tg=at?'button':'span';return`<${tg} class="${cls} bg-${j.pos}" ${at} style="${fotoStyle(f)}">${f?'':esc(initials(nm(id)))}</${tg}>`};
  // craque em destaque e um item por prêmio embaixo: quem empatou fica junto, com as fotos encostadas (pedido do dono, 20/12/2026)
  const G=[];for(const x of L){const g=G.find(y=>y.k===x.k);if(g)g.ids.push(x.id);else G.push({k:x.k,e:x.e,t:x.t,d:x.d,ids:[x.id]})}
  const c=G.find(x=>x.k==='mvp')||(G[0].ids.length===1?G[0]:null),o=G.filter(x=>x!==c),p1=id=>nm(id).split(' ')[0];
  const item=x=>{const n=x.ids.length,tit=n>1?plPremio(x.k,n)||x.t:x.t;
    return n>1?`<div class="dcq-i"><span class="dcq-fs">${x.ids.map(id=>foto(id,'dcq-s',`data-act="ver-jog" data-j="${id}" aria-label="${esc(nm(id))}"`)).join('')}</span><span class="dcq-in var">${esc(listaE(x.ids.map(p1)))}</span><span class="dcq-it">${tit}</span></div>`
      :`<button class="dcq-i" data-act="ver-jog" data-j="${x.ids[0]}">${foto(x.ids[0],'dcq-s')}<span class="dcq-in">${esc(p1(x.ids[0]))}</span><span class="dcq-it">${tit}</span></button>`};
  const id=c&&c.ids[0];
  return`<div class="board dcq" style="margin-top:16px">${c?`<button class="dcq-top" data-act="ver-jog" data-j="${id}">${foto(id,'dcq-f')}<div class="grow"><div class="dcq-t">${c.e} ${c.k==='mvp'?'Craque da pelada':c.t} · ${dShort(p.data)}</div><div class="dcq-n">${esc(nm(id))}</div>${c.d?`<div class="dcq-d num">${c.d}</div>`:''}</div></button>`:`<div class="dcq-t">⭐ Destaques · ${dShort(p.data)}</div>`}
    ${o.length?`<div class="dcq-o${o.some(x=>x.ids.length>1)?o.length===4?' dois':'':' fila'}">${o.map(item).join('')}</div>`:''}</div>`}
function sheetEquipes(pid){const p=S.pel[pid];if(!p)return;
  if(!p.times||!p.times.length){openSheet('Equipes · '+dShort(p.data),'<div class="empty">Não teve sorteio de times nesta pelada.</div>');return}
  const vit=vitDe(p),cp=campeaoDe(p),f=formatoDe(p),mx=Math.max(0,...vit),camp=cp!=null?[cp]:f==='conv'&&mx>0?vit.map((v,i)=>v===mx?i:-1).filter(i=>i>=0):[],pr=premiosDe(p,pid);
  const pos=f!=='conv'&&(p.jogos||[]).some(g=>g.fase==='liga')?Object.fromEntries(classificacao(p).map((x,k)=>[x.t,k])):null;
  const ord=p.times.map((t,i)=>({t,i})).sort((a,b)=>(b.i===cp)-(a.i===cp)||(pos?pos[a.i]-pos[b.i]:0)||(vit[b.i]||0)-(vit[a.i]||0));
  const gA=ganhadores(p,pid,'art'),gG=ganhadores(p,pid,'gar'),tag=id=>(pr.mvp===id?' 🏆':'')+(gA.includes(id)?' ⚽':'')+(gG.includes(id)?' 🅰️':'')+(pr.def===id?' 🛡️':'');
  const linha=(id,gk)=>`<div class="eq-j">${avHTML(id)}<span class="grow">${esc(nm(id))}${tag(id)}</span><span class="chip p-${gk?'GOL':posLinha(id)}">${gk?'GOL':posLinha(id)}</span></div>`;
  const gx=(p.goleiros||[]).filter(id=>S.jog[id]);
  openSheet('Equipes · '+dShort(p.data),`<div class="stack">${camp.length===1?`<div class="sub">Campeão: <b>${CORES[p.times[camp[0]].cor].e} ${esc(nomeTime(p.times[camp[0]].cor))}</b> com ${mx} vitória${mx>1?'s':''}.</div>`:camp.length>1?'<div class="sub">Empate no número de vitórias.</div>':`<div class="sub">${f==='conv'?'As vitórias desta pelada não foram lançadas.':'O campeão sai quando os jogos terminarem.'}</div>`}
    ${f!=='conv'&&(p.jogos||[]).length?`<div class="panel"><div class="panel-h"><h3>Jogos</h3><span class="sub">${FORMATOS[f]}</span></div>${htmlJogos(pid,p,false,p.jogos,'')}${htmlClassif(p,p.jogos)}</div>`:''}
    ${ord.map(({t,i})=>{const c=CORES[t.cor]||{},ch=camp.length===1&&camp[0]===i;return`<div class="panel eq${ch?' campeao':''}" style="border-left:6px solid ${c.c}"><div class="panel-h"><h3>${c.e||''} ${esc(nomeTime(t.cor))}</h3><span class="sub num">${ch?'<b class="eq-camp">🏆 CAMPEÃO</b> · ':''}${vit[i]||0} vitória${(vit[i]||0)===1?'':'s'}</span></div>${t.gk&&S.jog[t.gk]?linha(t.gk,true):''}${t.ids.filter(id=>S.jog[id]).map(id=>linha(id)).join('')}</div>`}).join('')}
    ${gx.length?`<div class="panel"><div class="panel-h"><h3>🧤 Goleiros</h3><span class="sub">fora do sorteio</span></div>${gx.map(id=>linha(id,true)).join('')}</div>`:''}</div>`)}
/* editar uma pelada (mesmo depois de encerrada): gols, assistências, vitórias e prêmios. Nada é gravado até Salvar. */
function sheetEditarPelada(pid){const p=S.pel[pid];if(!p)return;
  if(!UI.ed||UI.ed.pid!==pid)UI.ed={pid,st:JSON.parse(JSON.stringify(p.stats||{})),vit:(p.vit||(p.times||[]).map(()=>0)).slice(),pr:{...(p.premios||{})},jogos:JSON.parse(JSON.stringify(p.jogos||[]))};
  const E=UI.ed,ids=jogaram(p).filter(id=>S.jog[id]).sort((a,b)=>nm(a).localeCompare(nm(b))),auto=premiosDe({...p,premios:{}},pid);
  const step=(act,attrs,v,lbl)=>`<div class="stepbox"><div class="step"><button data-act="${act}" ${attrs} data-d="-1" aria-label="Menos ${lbl}" ${v<=0?'disabled':''}>−</button><output class="num">${v}</output><button data-act="${act}" ${attrs} data-d="1" aria-label="Mais ${lbl}">+</button></div><span class="lbl">${lbl}</span></div>`;
  const opts=(k,list)=>`<option value="">Automático${auto[k]&&S.jog[auto[k]]?' ('+esc(nm(auto[k]))+')':''}</option>`+list.map(id=>`<option value="${id}" ${E.pr[k]===id?'selected':''}>${esc(nm(id))}</option>`).join('');
  const zg=ids.filter(id=>POS_XERIFE.includes(J(id).pos)),gks=ids.filter(id=>J(id).pos==='GOL');
  const PRS=[['mvp','🏆 Craque',ids],['art','⚽ Artilheiro',ids],['gar','🅰️ Garçom',ids],['def','🛡️ Xerife',zg.length?zg:ids],['gol','🧤 Goleiro',gks.length?gks:ids],['per','🐢 Pereba',ids]];
  openSheet('Editar pelada · '+dShort(p.data),`<div class="stack">
    ${p.times&&formatoDe(p)!=='conv'&&E.jogos.length?`<div class="panel"><div class="panel-h"><h3>Jogos</h3><span class="sub">${FORMATOS[formatoDe(p)]}</span></div>${htmlJogos(pid,{...p,jogos:E.jogos},true,E.jogos,'ed-jg')}</div>`:''}
    ${p.times&&p.times.length&&(formatoDe(p)==='conv'||!E.jogos.length)?`<div class="panel"><div class="panel-h"><h3>Vitórias</h3></div><div class="ed-lista">${p.times.map((t,i)=>`<div class="ed-l"><span class="grow"><b>${(CORES[t.cor]||{}).e||''} ${esc(nomeTime(t.cor))}</b></span>${step('ed-vit',`data-i="${i}"`,E.vit[i]||0,'Vitórias')}</div>`).join('')}</div></div>`:''}
    <div class="panel"><div class="panel-h"><h3>Gols e assistências</h3></div><div class="ed-lista">${ids.map(id=>{const x=E.st[id]||{};return`<div class="ed-j"><div class="ed-who">${avHTML(id)}<span class="name">${esc(nm(id))}</span></div><div class="ed-st">${step('ed-st',`data-j="${id}" data-f="g"`,x.g||0,'Gols')}${step('ed-st',`data-j="${id}" data-f="a"`,x.a||0,'Assist.')}</div></div>`}).join('')||'<div class="empty">Ninguém jogou nesta pelada.</div>'}</div></div>
    <div class="sub">Os destaques (craque, artilheiro, garçom…) saem da votação e dos gols lançados. Para esconder algum, use ⭐ Destaques.</div>
    <div class="lado notas-acoes"><button class="btn" data-act="ed-cancelar">Cancelar</button><button class="btn primary" data-act="ed-salvar" data-p="${pid}">Salvar</button></div>
    <p class="sub" style="margin:0">Nada muda até você tocar em Salvar.</p></div>`)}
function sheetNotasPelada(pid,edit){const p=S.pel[pid];if(!p)return;const A0=ADM(),A=A0&&!!edit,ids=jogaram(p);
  if(A&&(!UI.rasc||UI.rasc.pid!==pid))UI.rasc={pid,st:JSON.parse(JSON.stringify(p.stats||{}))};if(!A)UI.rasc=null;
  const stt=p.stats||{};
  const cp=p.times?campeaoDe(p):null;
  const txt=A0?msg('resultado',{pel:p}):'';if(A0)MSG_ORIG=txt;
  openSheet('Notas e resultado · '+dShort(p.data),`<div class="stack">${A0?`<div class="panel res-msg"><div class="panel-h"><h3>Resultado</h3><button class="btn sm" data-act="msg-reset">Restaurar texto</button></div>
      <div class="sub" style="margin-bottom:6px">✎ Toque no texto para editar do seu jeito</div>
      <textarea id="msg-text" rows="${txt.split(String.fromCharCode(10)).length+1}" class="num" style="resize:none;overflow:hidden" aria-label="Texto do resultado, editável">${esc(txt)}</textarea>
      <div class="stack" style="margin-top:10px"><button class="btn primary block" data-act="enviar-app" data-titulo="Resultado e prêmios">Enviar no app para todos</button>
        <a class="btn block" id="wa-link" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Abrir no WhatsApp</a>
        <button class="btn block" data-act="copy">Copiar mensagem</button></div></div>`
    :`${cp!=null&&p.times[cp]?`<div class="res-camp">🏆 Campeão: <b>${CORES[p.times[cp].cor].e} ${esc(nomeTime(p.times[cp].cor))}</b></div>`:''}${destaquesDe(p,pid).length?`<div class="res-dq">${destaquesDe(p,pid).map(x=>`<span>${x.e} ${x.t}: <b>${esc(nm(x.id))}</b>${x.d?` <i>(${x.d})</i>`:''}</span>`).join('')}</div>`:''}`}
    <div class="sub">${statusVotacao(p,pid,ids)}</div>
    ${p.aval||A0||(premiosSairam(p)&&Object.keys(stt).length)?`<div class="panel"><div class="panel-h"><h3>${p.aval?'Notas da pelada':'Gols e assistências'}</h3>${p.aval?'<span class="sub">0 a 10</span>':''}</div>${tabelaNotas(pid,p,A,A?UI.rasc.st:null)}</div>`:''}
    ${A?`<div class="lado notas-acoes"><button class="btn" data-act="notas-pel" data-p="${pid}">Cancelar</button><button class="btn primary" data-act="notas-salvar" data-p="${pid}">Salvar</button></div><p class="sub" style="margin:0">Nada muda até você tocar em Salvar.</p>`:A0?`<button class="btn block" data-act="editar-pel" data-p="${pid}">✏️ Editar pelada</button>`:''}</div>`)}
function subPos(pid,p,A){
  const ids=jogaram(p),st=p.stats||{},pr=premiosDe(p,pid),manual=p.premios||{};
  if(!ids.length)return`<div class="empty">Confirme a presença e sorteie os times antes do pós-jogo.</div>`;
  let h=A?painelVotacaoPos(pid,p):'';
  if(p.times&&formatoDe(p)!=='conv')h+=painelJogos(pid,p,A);
  else if(p.times&&A){h+=`<div class="panel" style="margin-bottom:12px"><h3 style="margin-bottom:8px">Vitórias por time</h3><div class="row" style="gap:16px">`;
    p.times.forEach((t,i)=>{const v=(p.vit||[])[i]||0;h+=`<div class="stepbox"><div class="step"><button data-act="vit" data-p="${pid}" data-i="${i}" data-d="-1" aria-label="Menos">−</button><output class="num">${v}</output><button data-act="vit" data-p="${pid}" data-i="${i}" data-d="1" aria-label="Mais">+</button></div><span class="lbl">${esc(nomeTime(t.cor))}</span></div>`});
    h+='</div></div>'}
  if(A){const gl=ids.filter(id=>(st[id]?.g||0)+(st[id]?.a||0)>0).sort((a,b)=>(st[b].g||0)-(st[a].g||0)||(st[b].a||0)-(st[a].a||0));
    h+=`<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h3>Gols</h3><span class="sub num">${ids.reduce((t,id)=>t+(st[id]?.g||0),0)} no total</span></div>
      <button class="btn primary block" data-act="gol-abrir" data-p="${pid}">⚽ Lançar gol</button>
      ${gl.length?`<div class="gols-l">${gl.map(id=>`<button class="gol-chip" data-act="gol-abrir" data-p="${pid}">${esc(nm(id))} <b class="num">${st[id].g?'⚽'+st[id].g:''}${st[id].a?' 🅰️'+st[id].a:''}</b></button>`).join('')}</div>`:'<div class="sub" style="margin-top:6px">Ninguém marcou ainda. Toque em Lançar gol a cada gol: escolha quem fez e quem deu o passe.</div>'}</div>`}
  h+=`<div class="panel"><div class="panel-h"><h3>${p.aval?'Notas da pelada':'Dar notas da pelada'}</h3>${p.aval?'<span class="sub">0 a 10</span>':''}</div><div class="sub" style="margin-bottom:6px">${statusVotacao(p,pid,ids)}</div>${tabelaNotas(pid,p,A,null,true)}</div>`;
  const opts=(list,v)=>'<option value="">—</option>'+list.map(id=>`<option value="${id}" ${v===id?'selected':''}>${esc(nm(id))}</option>`).join('');
  const sugArt=ids.slice().sort((a,b)=>(st[b]?.g||0)-(st[a]?.g||0))[0],sugGar=ids.slice().sort((a,b)=>(st[b]?.a||0)-(st[a]?.a||0))[0];
  const gks=ids.filter(id=>J(id).pos==='GOL');
  const auto=k=>!manual[k]&&pr[k]?'<div class="sub">Pelos votos da galera</div>':(k==='mvp'||k==='per'||k==='def')&&!p.aval?'<div class="sub">Sai pelos votos quando a avaliação fechar</div>':'';
  {const L=destaquesDe(p,pid);h+=A?`<div style="margin-top:12px">${painelDestaquesAdm(pid,p)||`<div class="panel"><h3>Destaques</h3><div class="sub">${!premiosSairam(p)?esperaPremios(p).t+'. '+esperaPremios(p).x:'Lance os gols e as assistências para sair o artilheiro e o garçom.'}</div></div>`}</div>`
    :L.length?`<div class="panel" style="margin-top:12px"><h3 style="margin-bottom:8px">Destaques</h3><div class="res-dq">${L.map(x=>`<span>${x.e} ${x.t}: <b>${esc(nm(x.id))}</b></span>`).join('')}</div></div>`:''}
  {const LL=p.localId&&S.locais[p.localId];if(LL)h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Avalie o campo</h3><span class="sub">${esc(LL.nome)}</span></div>
    ${A?formAvalCampo(pid,p.avalCampo,'adm'):'<div class="sub">O administrador avalia aqui. Você avalia pelo cartão na aba Jogo depois da pelada.</div>'}
    ${notaCampoHTML(p.localId)?`<div class="sub" style="margin-top:6px">Nota geral do campo: ${notaCampoHTML(p.localId)}</div>`:''}</div>`}
  if(A){
    const temPremio=PREMIOS_ARTE.some(k=>premiosVis(p,pid)[k]);
    h+=`<div class="stack" style="margin-top:12px"><button class="btn warn" data-act="destaques-pel" data-p="${pid}" ${temPremio?'':'disabled'}>⭐ Destaques e artes</button><button class="btn" data-act="msg" data-v="resultado">📲 Mandar resultado no WhatsApp</button>`;
    h+=UI.confirmEnd?`<div class="confirm"><b>Encerrar a pelada de ${dShort(p.data)}?</b><span class="small">A pelada vai para o histórico e libera para marcar a próxima. ${!p.aval&&Date.now()<fimAval(p)?`A votação do pós-jogo continua aberta até ${quandoCurto(fimAval(p))}.`:'A votação do pós-jogo já está fechada.'}</span><div class="row"><button class="btn primary" data-act="encerrar" data-p="${pid}">Encerrar</button><button class="btn" data-act="confirm-end" data-v="0">Voltar</button></div></div>`
      :`<button class="btn primary" data-act="confirm-end" data-v="1">Encerrar pelada</button><div class="sub" style="margin-top:-6px">Arquiva esta pelada em "Últimas peladas" e libera para marcar a próxima. ${!p.aval&&Date.now()<fimAval(p)?`A votação continua aberta até ${quandoCurto(fimAval(p))}.`:''} Prêmios e artes continuam disponíveis depois.</div>`;
    h+='</div>'}
  return h;
}
// janela para lançar um gol (quem fez + quem deu o passe) e corrigir os números já lançados
function sheetGol(pid){const p=S.pel[pid];if(!p)return;const ids=jogaram(p).slice().sort((a,b)=>nm(a).localeCompare(nm(b))),st=p.stats||{};
  const op=vz=>`<option value="">${vz}</option>`+ids.map(id=>`<option value="${id}">${esc(nm(id))}</option>`).join('');
  const gl=ids.filter(id=>(st[id]?.g||0)+(st[id]?.a||0)>0);
  const stp=(id,f,lbl)=>`<div class="stepbox"><div class="step"><button data-act="gol-step" data-p="${pid}" data-j="${id}" data-f="${f}" data-d="-1" aria-label="Menos ${lbl}">−</button><output class="num">${st[id]?.[f]||0}</output><button data-act="gol-step" data-p="${pid}" data-j="${id}" data-f="${f}" data-d="1" aria-label="Mais ${lbl}">+</button></div><span class="lbl">${lbl}</span></div>`;
  const so=UI.golSo===pid; // só a assistência: o gol já foi lançado antes e o passe apareceu depois
  openSheet('Lançar gol',`<div class="stack">
    <div class="seg"><button type="button" data-act="gol-modo" data-p="${pid}" data-v="g" aria-pressed="${!so}">⚽ Gol</button><button type="button" data-act="gol-modo" data-p="${pid}" data-v="a" aria-pressed="${so}">🅰️ Só assistência</button></div>
    ${so?`<div class="sub">O gol já foi lançado e faltou dizer quem deu o passe? Escolha aqui. Nenhum gol muda.</div>`:`<label class="field"><span>⚽ Quem fez o gol?</span><select id="gol-g">${op('Escolha o jogador')}</select></label>`}
    <label class="field"><span>🅰️ Quem deu o passe?${so?'':' <i class="opc">opcional</i>'}</span><select id="gol-a">${op(so?'Escolha o jogador':'Ninguém / não sei')}</select></label>
    <button class="btn primary block btn-grande" data-act="gol-salvar" data-p="${pid}">${so?'Salvar assistência':'Salvar gol'}</button>
    ${gl.length?`<div><h3 style="margin:6px 0 2px">Já lançados</h3><div class="sub" style="margin-bottom:4px">Lançou errado? Corrija aqui com − e +.</div><div class="list">${gl.map(id=>`<div class="item" style="flex-wrap:wrap">${avHTML(id)}<div class="grow name" style="min-width:90px">${esc(nm(id))}</div><div class="row" style="gap:6px">${stp(id,'g','Gols')}${stp(id,'a','Assist.')}</div></div>`).join('')}</div></div>`:''}</div>`)}
/* cartão do jogador depois do término: avaliar a galera e lançar seus gols e assistências */
function posJogoMeu(){const j=meuJogador();if(!j)return null;
  return Object.entries(S.pel).filter(([,p])=>jogaramV(p).includes(j)&&posAberto(p)).sort((a,b)=>fimDe(b[1])-fimDe(a[1]))[0]||null}
function painelPosJogo(){const pp=posJogoMeu();if(!pp)return'';const[pid,p]=pp,j=meuJogador(),doc=S.pres[myId]||{};
  const outros=jogaramV(p).filter(id=>id!==j&&S.jog[id]).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const meus=meusVotos(pid),feitos=outros.filter(id=>meus[id]).length;
  const L=(doc.lanc||{})[pid],stt=lancStatus(p,myId,L),ap=(p.stats||{})[j]||{};
  const rasc=(UI.lanc&&UI.lanc[pid])||{g:L?L.g:(ap.g||0),a:L?L.a:(ap.a||0)};
  const aberto=UI.votoAberto===pid||feitos<outros.length;
  let h=`<div class="panel stack" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Pós-jogo · ${dShort(p.data)}</h3><span class="sub num">${feitos}/${outros.length} avaliados</span></div>`;
  h+=`<div class="sub" style="margin-top:-4px">Dê de 1 a 5 estrelas para cada um que jogou. 🔒 Seu voto é secreto. Aberta até ${quandoCurto(fimAval(p))}; depois saem as notas, o craque 🏆 e o pereba 🐢.</div><div class="sub" style="font-style:italic;opacity:.85">⚖️ Avacalhou na votação? O app foi programado para perceber. Além de atrapalhar a pelada, seu voto passa a valer menos.</div>`;
  if(aberto)h+=`<div class="list">${outros.map(id=>`<div class="item">${avHTML(id)}<div class="grow name">${esc(nm(id))}</div>${estrelasInput(meus[id],`data-act="voto" data-p="${pid}" data-j="${id}"`)}</div>`).join('')}</div>`
    +`<button class="btn primary block btn-grande" data-act="voto-salvar" data-p="${pid}">Salvar votos${feitos<outros.length?` (${feitos} de ${outros.length})`:''}</button>`;
  else h+=`<div class="row between"><span>✓ Você avaliou todo mundo.</span><button class="btn sm" data-act="voto-abrir" data-p="${pid}">Rever votos</button></div>`;
  const stp=(f,lbl)=>`<div class="stepbox"><div class="step"><button data-act="lanc-step" data-p="${pid}" data-f="${f}" data-d="-1" aria-label="Menos ${lbl}">−</button><output class="num">${rasc[f]||0}</output><button data-act="lanc-step" data-p="${pid}" data-f="${f}" data-d="1" aria-label="Mais ${lbl}">+</button></div><span class="lbl">${lbl}</span></div>`;
  const stTxt=stt==='ok'?'✅ Aprovado pelo administrador.':stt==='rec'?'❌ O administrador não aprovou. Confira e envie de novo.':stt==='pend'?'⏳ Enviado. Aguardando a aprovação de um administrador.':'Seus números só contam depois que um administrador aprovar.';
  h+=`<div style="border-top:1px solid var(--line);padding-top:10px"><b>Seus números</b><div class="sub">O total que você fez na pelada inteira${ap.g||ap.a?`. Hoje está: ${ap.g||0} gol${ap.g===1?'':'s'} e ${ap.a||0} assist.`:'.'}</div><div class="row" style="gap:12px;margin:8px 0">${stp('g','Gols')}${stp('a','Assist.')}<button class="btn primary" data-act="lanc-enviar" data-p="${pid}">${L?'Enviar de novo':'Enviar'}</button></div><div class="sub">${stTxt}</div></div>`;
  return h+'</div>'}
/* pelada que o app encerrou sozinho, sem sinal de que aconteceu: o administrador responde (uma por vez, a mais nova primeiro) */
function botoesAconteceu(pid){return`<div class="lado"><button class="btn" data-act="acont" data-p="${pid}" data-v="nao">Não</button><button class="btn primary" data-act="acont" data-p="${pid}" data-v="sim">Sim</button></div>`}
function cartaoAconteceu(){const L=duvidas();if(!L.length)return'';const[pid,p]=L[0];
  return`<div class="panel stack" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Essa pelada aconteceu?</h3>${L.length>1?`<span class="sub">1 de ${L.length}</span>`:''}</div>
    <div class="sub" style="margin-top:-4px"><b>${dLong(p.data)}</b>, ${esc(horarioTxt(p))}. Ninguém encerrou. Até você responder, ela não conta como jogo nem cobra diária.</div>${botoesAconteceu(pid)}</div>`}
function sheetAconteceu(pid){const p=S.pel[pid];if(!p)return;const pagos=Object.values(p.diarias||{}).some(x=>stPag(x));
  openSheet('Essa pelada aconteceu?',`<div class="stack"><p style="margin:0"><b>${dLong(p.data)}</b>, ${esc(horarioTxt(p))}. O app encerrou sozinho.</p><p class="sub" style="margin:0">${semSinal(p)?'Hoje ela <b>não conta</b> como jogo nem cobra diária.':'Hoje ela <b>conta</b> como jogo.'}${pagos?' Quem já pagou continua no caixa.':''}</p>${botoesAconteceu(pid)}</div>`)}
function painelAprovar(){const ps=lancPendentes();if(!ps.length)return'';
  return`<div class="panel" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>Para aprovar</h3><span class="cnt" style="font-size:12px;font-weight:700;background:var(--card);color:var(--card-ink);border-radius:10px;padding:2px 8px">${ps.length}</span></div><div class="list">
    ${ps.map(x=>{return`<div class="item">${avHTML(x.j)}<div class="grow"><div class="name">${esc(nm(x.j))}</div><div class="sub">${dShort(x.p.data)} · ⚽ ${x.L.g||0} gol${x.L.g===1?'':'s'} · 🅰️ ${x.L.a||0} assist.</div></div>
      <div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm primary" data-act="lanc-ok" data-p="${x.pid}" data-u="${x.u}">Aprovar</button><button class="btn sm" data-act="lanc-rec" data-p="${x.pid}" data-u="${x.u}" aria-label="Recusar">✕</button></div></div>`}).join('')}</div></div>`}
function renderHist(A){
  const enc=encerradas();if(!enc.length)return'';
  const show=UI.showHist?enc:enc.slice(0,3);
  let h=destaquesMini(enc[0][0],enc[0][1])+`<div class="panel" style="margin-top:16px"><div class="panel-h"><h3>Últimas peladas</h3></div>`;
  for(const[pid,p] of show){const pr=premiosDe(p,pid);
    const vAb=A&&!p.aval&&Date.now()<fimAval(p);
    h+=`<div class="hist"><div class="grow"><div class="row" style="gap:8px;align-items:center"><b class="num">${dShort(p.data)}</b>${vAb?`<button class="btn sm warn vt-chip" data-act="votacao-pel" data-p="${pid}">Votação aberta</button>`:''}${A?`<button class="btn sm ed-chip" data-act="editar-pel" data-p="${pid}">✏️ Editar</button>`:''}${A&&p.encAuto&&p.aconteceu!==true?`<button class="btn sm ed-chip" style="margin-left:0" data-act="acont-ver" data-p="${pid}">Aconteceu?</button>`:''}</div><div class="sub">${semSinal(p)?(p.aconteceu===false?'Não aconteceu':'Falta confirmar se aconteceu'):jogaram(p).length+' jogadores'}</div></div>${(()=>{const dq=A||PREMIOS_ARTE.some(k=>premiosVis(p,pid)[k]);return`<div class="row hist-bt" style="gap:6px;grid-template-columns:repeat(${dq?3:2},1fr)"><button class="btn sm" data-act="notas-pel" data-p="${pid}">Notas</button><button class="btn sm" data-act="equipes-pel" data-p="${pid}">Times</button>${dq?`<button class="btn sm dq-bt" data-act="destaques-pel" data-p="${pid}">⭐ Destaques</button>`:''}${vAb&&!semSinal(p)?`<button class="btn sm" style="grid-column:1/-1" data-act="gol-abrir" data-p="${pid}">⚽ Lançar gol ou assistência</button>`:''}</div>`})()}</div>`}
  if(enc.length>3)h+=`<button class="btn sm block" style="margin-top:8px" data-act="hist">${UI.showHist?'Mostrar menos':'Ver todas ('+enc.length+')'}</button>`;
  return h+'</div>';
}

/* ---------- responder presença (botões do app, link do WhatsApp e notificação) ---------- */
let RESP_LINK=null;
// Ações importantes pedem um segundo toque: devolve true só no segundo toque
function doisToques(b,texto){if(b.dataset.certeza){delete b.dataset.certeza;clearTimeout(b._t2);return true}b.dataset.certeza='1';b.dataset.orig=b.innerHTML;b.textContent=texto||'Toque de novo para confirmar';b.classList.add('confirmar');clearTimeout(b._t2);b._t2=setTimeout(()=>{if(b.isConnected&&b.dataset.certeza){delete b.dataset.certeza;b.innerHTML=b.dataset.orig;b.classList.remove('confirmar')}},4000);return false}
let SUP=false; // modo suporte: o dono do Pelota FC entrou com a autorização do administrador
function euVou(pid,v,via){const doc=S.pres[myId];if(!doc)return null;const p=S.pel[pid];if(!p)return null;const prev=respDe(p,pid)[doc.jogador]?.s||null;
  if(prev===v)return{igual:true,s:v,texto:v==='sim'?'Você já tinha confirmado presença.':'Você já tinha avisado que não vai.'};
  const l0=lista(p,pid),jj=doc.jogador,cheia=v==='sim'&&J(jj).pos!=='GOL'&&!l0.escalados.includes(jj)&&l0.escalados.length>=l0.vagas;
  const ant=(doc.pel||{})[pid]||null;
  const pel=Object.fromEntries(Object.entries({...(doc.pel||{}),[pid]:{s:v,t:Date.now(),a:prev,esp:cheia,...(via?{via}:{})}}).sort((x,y)=>x[1].t-y[1].t).slice(-10));
  put('presencas/'+myId,{...doc,pel});UI.respAnt={pid,ant};
  return{s:v,ant,pedido:v==='sim'&&(cheia||ehDiarista(jj)),cheia,texto:v!=='sim'?'Resposta enviada: não vai.':(cheia||ehDiarista(jj))?'Pedido enviado. Agora é só aguardar o administrador liberar.':'Presença confirmada!'}}
function inicioPel(p){return new Date(`${p.data}T${horaIniDe(p)}:00-03:00`).getTime()}
// chegou pelo link: confere a pelada, o prazo e o vínculo; depois registra (ou só mostra as opções, vindo da notificação do iPhone)
function aplicarRespLink(){const R=RESP_LINK;if(!R||!ready||demo)return;if(R.sup){RESP_LINK=null;return sheetSuporteAdm()}
  if(R.ver){RESP_LINK=null;return abrirDoAviso(R)}
  if(R.pagar){RESP_LINK=null;UI.tab='jogo';render();const L=minhasPendencias(); // veio da notificação de cobrança
    if(L.length===1)return sheetPix(L[0]);
    if(!L.length)return toast('Você não tem nada para pagar nesta pelada. Tudo em dia!');
    setTimeout(()=>{const e=document.querySelector('.pag-me,[data-act=pix-pagar]');if(e)(e.closest('.panel')||e).scrollIntoView({behavior:'smooth',block:'start'})},80);return}RESP_LINK=null;UI.tab='jogo';UI.sub='presenca';render();
  const p=S.pel[R.p];
  if(!p)return sheetRespAviso('Pelada cancelada','Essa pelada foi cancelada ou não existe mais. Veja a próxima na tela do jogo.');
  const q=`${dShort(p.data)} às ${horaIniDe(p)}`;
  if(p.status==='encerrada'||Date.now()>=inicioPel(p))return sheetRespAviso('Prazo encerrado',`A confirmação da pelada de ${q} já fechou.`);
  const doc=S.pres[myId];
  if(!doc||!S.jog[doc.jogador]||J(doc.jogador).ativo===false)return sheetRespAviso('Ainda não dá para responder','Sua conta ainda não foi liberada pelo administrador desta pelada. Assim que ele liberar, você confirma presença por aqui.');
  if(R.r==='ver')return sheetRespPedir(R.p);
  const r=euVou(R.p,R.r,'link');if(r)sheetRespOk(R.p,r)}
// tocou num aviso do celular: vai direto para o assunto (recado, notas, times, votação, elenco ou a aba Jogo)
function abrirDoAviso({ver,i}){
  UI.tab=ver==='elenco'?'elenco':'jogo';UI.sub=ver==='times'?'times':'presenca';render();window.scrollTo(0,0);
  if(ver==='recado')return recadoDe(i)?sheetRecado(i):sheetNotif();
  if(ver==='notas'&&S.pel[i])return sheetNotasPelada(i);
  if(ver==='votar'&&S.pel[i]){const h=painelVotacaoPos(i,S.pel[i]);if(h)return openSheet('Votação · '+dShort(S.pel[i].data),h)}
  if(ver==='avaliar'&&avPendente())return abrirAvaliar()}
function recadoDe(id){return((S.mural||{}).items||[]).find(m=>m.id===id)||null}
function recadoTxt(t){return esc(t||'').replace(/\*([^*\n]+)\*/g,'<b>$1</b>')}
function sheetRecado(id){const m=recadoDe(id);if(!m)return;document.getElementById('push').hidden=true;
  openSheet(m.titulo||'Recado do administrador',`<div class="stack"><div class="sub">${esc(cfg().nome)} · ${quandoTxt(m.t)}</div><div class="recado" style="margin:0;font-size:15px">${recadoTxt(m.txt)}</div>
    <p class="sub" style="margin:0">Este recado também fica no sino 🔔.</p><button class="btn primary block" data-act="close">Ok</button></div>`)}
function sheetRespAviso(t,txt){openSheet(t,`<div class="stack"><p style="margin:0">${esc(txt)}</p><button class="btn primary block" data-act="close">Ok</button></div>`)}
function sheetRespPedir(pid,topo){const p=S.pel[pid];if(!p)return closeSheet();const doc=S.pres[myId],s=doc&&respDe(p,pid)[doc.jogador]?.s;
  openSheet('Você vai?',`<div class="stack">${topo?`<p class="sub" style="margin:0">${esc(topo)}</p>`:''}<p style="margin:0"><b>${esc(dLong(p.data))}</b> das ${esc(horaIniDe(p))} às ${esc(horaFimDe(p))}${localDe(p)?' · '+esc(localDe(p).nome):''}</p>
    <div class="row" style="flex-wrap:nowrap;gap:10px"><button class="btn grow btn-grande ${s==='sim'?'primary':''}" data-act="resp-escolher" data-p="${pid}" data-v="sim">✓ Vou</button><button class="btn grow btn-grande ${s==='nao'?'danger':''}" data-act="resp-escolher" data-p="${pid}" data-v="nao">✕ Não vou</button></div>
    ${s?`<p class="sub" style="margin:0">Sua resposta agora: <b>${s==='sim'?'vou':'não vou'}</b>.</p>`:''}</div>`)}
// depois de responder: agradece e fecha sozinha (mais devagar quando há algo para ler, como a fila); tocar em Desfazer segura a janela
let RESP_T=null;
function sheetRespOk(pid,r){const p=S.pel[pid];if(!p)return closeSheet();const doc=S.pres[myId],l=lista(p,pid),j=doc&&doc.jogador;
  let det=r.s==='nao'?'Você avisou que não vai.':r.pedido?'Seu pedido foi enviado.':'Sua presença está confirmada.';
  if(r.igual)det=r.s==='sim'?'Você já tinha confirmado presença.':'Você já tinha avisado que não vai.';
  if(r.s==='sim'&&j){const i=l.escalados.indexOf(j);const x=J(j).pos==='GOL'?'Confirmado no gol.':i>=0?`Você está na lista: ${i+1}º de ${l.vagas}.`:l.aguardando.includes(j)?(ehDiarista(j)?'Agora é aguardar a convocação dos diaristas.':'A lista está cheia: aguarde o administrador liberar.'):l.espera.includes(j)?`Você é o ${l.espera.indexOf(j)+1}º da espera.`:'';if(x)det=i>=0||J(j).pos==='GOL'?x:det+' '+x}
  openSheet('Resposta registrada',`<div class="stack resp-ok" style="text-align:center"><div style="font-size:46px;line-height:1">${r.s==='nao'?'👋':r.pedido?'⏳':'✅'}</div>
    <p style="margin:0;font-size:18px"><b>Sua resposta foi registrada. Obrigado!</b></p><p style="margin:0">${esc(det)}</p><p class="sub" style="margin:0">${esc(dLong(p.data))} às ${esc(horaIniDe(p))}</p>
    ${r.igual?'':'<button class="btn block" data-act="resp-desfazer">↩️ Desfazer</button>'}</div>`);
  clearTimeout(RESP_T);RESP_T=setTimeout(()=>{if(document.querySelector('#sheet .resp-ok'))closeSheet()},r.pedido?6000:3500)}
function linkResp(pid,v){const base=location.origin+location.pathname.replace(/index\.html$/,'');return`${base}?c=${encodeURIComponent((GRUPO&&GRUPO.codigo)||'')}&p=${encodeURIComponent(pid)}&r=${v}`}

function painelJogador(pid,p,l){

  const doc=S.pres[myId];
  if(!doc||!S.jog[doc.jogador]){
    if(euPendente())return'';
    return`<div class="panel stack" style="margin-bottom:12px"><h3>Confirmar presença</h3><div class="sub">Sua conta ainda não está ligada a um nome do elenco. Peça ao administrador para te autorizar: assim que ele fizer isso, você confirma presença por aqui.</div></div>`}
  const j=doc.jogador,s=respDe(p,pid)[j]?.s;
  let status='Você ainda não respondeu.';
  if(s==='sim'){const i=l.escalados.indexOf(j);status=l.aguardando.includes(j)?(ehDiarista(j)?`Pedido enviado${resp[j]?.t?' em '+horaPedido(resp[j].t):''}. A convocação dos diaristas sai${p.mensAte?' depois de '+prazoMensTxt(p):''}, por ordem de pedido. Você recebe um aviso se for convocado.`:'Pedido enviado. Aguardando o administrador liberar sua vaga.'):J(j).pos==='GOL'?'Confirmado no gol. ✓':i>=0?`Você está na lista: ${i+1}º de ${l.vagas}.`:`Você é o ${l.espera.indexOf(j)+1}º da espera.`}
  if(s==='nao')status='Você avisou que não vai.';
  return`<div class="panel stack" style="margin-bottom:12px;border-color:var(--pitch)"><div class="row between"><h3>Você vai, ${esc(nm(j))}?</h3></div>
    <div class="row" style="flex-wrap:nowrap"><button class="btn grow ${s==='sim'?'primary':''}" data-act="eu-vou" data-p="${pid}" data-v="sim">✓ Vou</button><button class="btn grow ${s==='nao'?'danger':''}" data-act="eu-vou" data-p="${pid}" data-v="nao">✕ Não vou</button></div>
    <div class="sub">${status}</div></div>`;
}

/* ---------- avaliação completa (5 critérios, de tempos em tempos) ----------
   O administrador abre uma rodada (todos ou só alguns jogadores, ex.: novatos) com prazo.
   Cada um avalia os outros nos 5 critérios (1 a 5 estrelas), pode pular quem não conhece.
   Votos secretos em votos/{uid}.av. Ao fechar, o app do administrador calcula a média de cada critério
   (com o mesmo peso menor para quem avacalha) e grava em jogadores/{id}.critGalera.
   Essa média vira a "estrela" do jogador e substitui a nota inicial do cadastro no cálculo da nota. */
const MIN_AV=2;
function critDe(jid){return critKey(J(jid).pos)}
function rodadaAberta(){return Object.entries(S.avals||{}).filter(([,r])=>r&&r.status==='aberta'&&r.v===2).sort((a,b)=>(b[1].criadoEm||0)-(a[1].criadoEm||0))[0]||null}
function alvosDe(r){return(r.alvos||[]).filter(id=>S.jog[id])}
function meusAv(rid){const d=(S.votos||{})[myId];return((d&&d.av)||{})[rid]||{}}
function feitoAv(jid,v){if(!v)return false;if(v.ns)return true;return critDe(jid).every(([c])=>Number(v[c])>0)}
function paraMimAvaliar(r){const eu=meuJogador();return alvosDe(r).filter(id=>id!==eu)}
function progressoAv(rid,r){const mv=meusAv(rid),ids=paraMimAvaliar(r);return{feitos:ids.filter(id=>feitoAv(id,mv[id])).length,total:ids.length}}
function quandoFim(t){const d=new Date(t);return`${DIAS3[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth()+1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`}
function avG(id,px){const j=J(id),f=fotoDe(id);return`<div class="av bg-${j.pos}" style="width:${px}px;height:${px}px;font-size:${Math.round(px*.38)}px;${fotoStyle(f)}" ${f?`role="img" aria-label="${esc(nm(id))}"`:''}>${f?'':esc(initials(nm(id)))}</div>`}

// apuração: média ponderada por critério; quem foge muito da galera pesa menos
function apurarRodada(rid){
  const bruto={};for(const[u,d] of Object.entries(S.votos||{})){const v=d&&d.av&&d.av[rid];const jog=(d&&d.jogador)||(S.pres[u]||{}).jogador;if(v&&jog)bruto[jog]=v}
  // achata em "alvo|critério" para usar a mesma régua do pós-jogo
  const plano={};for(const[V,m] of Object.entries(bruto)){plano[V]={};for(const[t,cr] of Object.entries(m||{})){if(t===V||!cr||cr.ns||!S.jog[t])continue;
    for(const[c] of critDe(t)){const x=Number(cr[c]);if(x)plano[V][t+'|'+c]=x}}}
  const vs=ajustarRegua(plano),peso={};
  for(const[V,m] of Object.entries(vs)){const difs=[];
    for(const[k,v] of Object.entries(m)){const os=Object.entries(vs).filter(([o])=>o!==V&&o!==k.split('|')[0]).map(([,mm])=>mm[k]).filter(x=>x!=null);if(os.length>=2)difs.push(Math.abs(v-sum(os)/os.length))}
    const vals=Object.values(plano[V]||{}),chapado=vals.length>=8&&vals.every(x=>x===vals[0]);
    peso[V]=pesoBase(difs.length>=3?sum(difs)/difs.length:0,chapado)}
  const res={};
  for(const[V,m] of Object.entries(vs)){const w=peso[V]??1,alvos=new Set();
    for(const[k,v] of Object.entries(m)){const[t,c]=k.split('|');const r=res[t]=res[t]||{s:{},w:{},quem:new Set()};r.s[c]=(r.s[c]||0)+v*w;r.w[c]=(r.w[c]||0)+w;r.quem.add(V)}}
  const out={};for(const[t,r] of Object.entries(res)){const c={};for(const k in r.s)if(r.w[k]>0)c[k]=Math.round(Math.max(1,Math.min(5,r.s[k]/r.w[k]))*100)/100;out[t]={crit:c,n:r.quem.size}}
  return out}
const FECHANDO_AV=new Set();
function fecharRodada(rid){const r=S.avals[rid];if(!r||FECHANDO_AV.has(rid))return;FECHANDO_AV.add(rid);
  const res=apurarRodada(rid),now=Date.now();
  put('avaliacoes/'+rid,{...r,status:'fechada',fechadaEm:now,resultado:res});
  for(const[jid,x] of Object.entries(res)){const j=S.jog[jid];if(!j||x.n<MIN_AV)continue;
    put('jogadores/'+jid,{...j,critGalera:x.crit,critN:x.n,critEm:now})}
}
function consolidarRodadas(){if(demo||!ADM())return;for(const[rid,r] of Object.entries(S.avals||{}))if(r&&r.status==='aberta'&&r.v!==2&&!FECHANDO_AV.has(rid)){FECHANDO_AV.add(rid);put('avaliacoes/'+rid,{...r,status:'cancelada',canceladaEm:Date.now()})}
  if(!S.votosOk)return;const ra=rodadaAberta();if(ra&&Date.now()>=(ra[1].fim||0))fecharRodada(ra[0])}

/* painel do administrador: abrir / acompanhar / encerrar a avaliação da galera */
function statsRodada(rid,r){const ids=alvosDe(r),vs=Object.entries(S.votos||{}).filter(([,d])=>d&&d.av&&d.av[rid]);
  const concluiram=vs.filter(([u,d])=>{const jog=d.jogador||(S.pres[u]||{}).jogador;const alvo=ids.filter(x=>x!==jog);return alvo.length&&alvo.every(x=>feitoAv(x,d.av[rid][x]))}).length;
  return{ids,comecaram:vs.length,concluiram}}
/* quem já votou na avaliação da galera (só o admin vê) */
document.addEventListener('toggle',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('votantes'))UI.vtAberto=t.open},true);
function votantesRodada(rid,r){const ids=alvosDe(r),out=[];
  for(const[u,pr] of Object.entries(S.pres||{})){const jog=pr&&pr.jogador;if(!jog||!S.jog[jog]||S.jog[jog].ativo===false)continue;
    const alvo=ids.filter(x=>x!==jog);if(!alvo.length)continue;const v=(((S.votos||{})[u]||{}).av||{})[rid]||{};
    const feitos=alvo.filter(x=>feitoAv(x,v[x])).length;out.push({jog,feitos,total:alvo.length,st:feitos>=alvo.length?2:feitos?1:0})}
  return out.sort((a,b)=>b.st-a.st||b.feitos-a.feitos||nm(a.jog).localeCompare(nm(b.jog)))}
function listaVotantes(rid,r){const vs=votantesRodada(rid,r);if(!vs.length)return'';const ok=vs.filter(v=>v.st===2).length;
  const tag=v=>v.st===2?'<span class="vt ok">✓ Concluiu</span>':v.st===1?`<span class="vt meio">${v.feitos} de ${v.total}</span>`:'<span class="vt nao">Não começou</span>';
  return`<details class="votantes" ${UI.vtAberto?'open':''}><summary><b>Quem já votou</b><span class="sub">${ok} de ${vs.length} concluíram</span></summary>
    <div class="vt-lista">${vs.map(v=>`<div class="vt-l"><span>${esc(nm(v.jog))}</span>${tag(v)}</div>`).join('')}</div>
    <div class="sub vt-nota">Só os admins veem. As notas continuam secretas.</div></details>`}
function painelAvAdmin(){if(!ativos().length)return'';const ra=rodadaAberta();
  if(!ra){const semAv=ativos().filter(x=>!S.jog[x].critGalera);
    return`<div class="panel stack avadm" style="margin-bottom:12px"><div class="panel-h"><h3>⭐ Avaliação geral</h3><span class="pill-off">FECHADA</span></div>
    <div class="sub" style="margin-top:-4px">Quando você abrir, a galera recebe um <b>alerta amarelo</b> para dar as notas nos 5 critérios. Antes disso, nada aparece para eles.${semAv.length?` <b>${semAv.length}</b> jogador${semAv.length>1?'es ainda não têm':' ainda não tem'} nota da galera.`:''}</div>
    <button class="btn primary block btn-grande" data-act="av-novo">Abrir avaliação geral</button></div>`}
  const[rid,r]=ra,{ids,concluiram}=statsRodada(rid,r),parcial=ids.length<ativos().length;
  return`<div class="panel stack avadm on" style="margin-bottom:12px"><div class="panel-h"><h3>⭐ Avaliação geral</h3><span class="pill-on">ABERTA</span></div>
    <div class="sub" style="margin-top:-4px">Até <b>${quandoFim(r.fim)}</b> · ${parcial?`<b>${ids.length} de ${ativos().length}</b> jogadores em avaliação`:'todo o elenco em avaliação'} · <b>${concluiram}</b> pessoa${concluiram===1?'':'s'} já terminaram.</div>
    ${parcial?`<button class="btn warn block" data-act="av-incluir">Incluir todo o elenco (${ativos().length})</button>`:''}
    <button class="btn primary block" data-act="av-encerrar-p" data-r="${rid}">Encerrar agora e calcular as notas</button>
    ${listaVotantes(rid,r)}
    <div class="lado"><button class="btn sm" data-act="av-admin">Ver detalhes</button><button class="btn sm danger" data-act="av-cancelar" data-r="${rid}">Cancelar avaliação</button></div></div>`}

/* cartão para quem precisa avaliar */
function cartaoAvCompleta(){const ra=rodadaAberta();if(!ra)return'';const[rid,r]=ra,{feitos,total}=meuJogador()?progressoAv(rid,r):{feitos:0,total:0};
  const parcial=alvosDe(r).length<ativos().length,adm='';
  if(!total)return'';
  const ok=feitos>=total;
  return`<div class="panel stack" style="margin-bottom:12px;border-color:var(--card)"><div class="panel-h"><h3>⭐ ${ADM()?'Seu voto':'Avaliação geral do elenco'}</h3><span class="sub num">${feitos}/${total}</span></div>
    <div class="sub" style="margin-top:-4px">${ok?'✓ Você já avaliou todo mundo. Pode rever até o prazo.':`${parcial?`Nesta rodada, o administrador escolheu <b>${alvosDe(r).length} de ${ativos().length}</b> jogadores do elenco. Avalie os ${total} abaixo`:`Avalie <b>todo o elenco</b> (${total} jogador${total>1?'es':''}, menos você)`} nos 5 critérios. 🔒 Secreto. Até ${quandoFim(r.fim)}.`}</div>
    <div class="row" style="gap:4px;flex-wrap:nowrap;overflow:hidden">${paraMimAvaliar(r).slice(0,8).map(id=>avHTML(id)).join('')}${total>8?`<span class="sub">+${total-8}</span>`:''}</div>
    <button class="btn ${ok?'':'primary'} block" data-act="av-abrir">${ok?'Rever minhas avaliações':feitos?'Continuar avaliando':'Avaliar agora'}</button>${adm}</div>`}

/* tela de avaliar: um jogador por vez, com foto grande */
function sheetAvaliar(){const ra=rodadaAberta();if(!ra){closeSheet();toast('A avaliação já fechou.');return}const[rid,r]=ra,ids=paraMimAvaliar(r);if(!ids.length){closeSheet();return}
  UI.avi=Math.max(0,Math.min(ids.length-1,UI.avi||0));const id=ids[UI.avi],mv=meusAv(rid),v=mv[id]||{},{feitos,total}=progressoAv(rid,r),j=J(id);
  openSheet('Avaliação geral do elenco',`<div class="stack">
    <div class="avstrip">${ids.map((x,i)=>`<button class="avthumb ${i===UI.avi?'on':''}" data-act="av-ir" data-v="${i}" aria-label="${esc(nm(x))}">${avHTML(x)}${feitoAv(x,mv[x])?'<span class="ok">✓</span>':''}</button>`).join('')}</div>
    <div class="sub" style="text-align:center">${feitos} de ${total} avaliados · até ${quandoFim(r.fim)}</div>
    <div style="display:flex;flex-direction:column;align-items:center;gap:6px">${avG(id,112)}<div style="font-family:var(--f-display);font-weight:800;font-size:24px;text-transform:uppercase">${esc(nm(id))}</div>
      <div class="sub">${esc(j.nome||'')}${j.nome&&j.apelido?' · ':''}<span class="chip p-${j.pos}">${j.pos}</span> ${esc(POS[j.pos]||'')}</div></div>
    ${v.ns?`<div class="banner"><span>Você marcou que não sabe avaliar ${esc(nm(id))}.</span></div>`
      :`<div class="panel">${critDe(id).map(([c,n,d])=>`<div class="rate"><span>${n}<small class="crit-d">${d}</small></span>${estrelasInput(v[c],`data-act="av-voto" data-j="${id}" data-c="${c}"`)}</div>`).join('')}</div>`}
    <button class="btn sm block" data-act="av-ns" data-j="${id}">${v.ns?'Quero avaliar':'Não sei avaliar este jogador'}</button>
    <div class="lado"><button class="btn" data-act="av-ir" data-v="${UI.avi-1}" ${UI.avi===0?'disabled':''}>‹ Anterior</button><button class="btn primary" data-act="av-salvar" data-j="${id}">${UI.avi>=ids.length-1?'Salvar e concluir':'Salvar e próximo ›'}</button></div>
    <div class="sub" style="text-align:center;font-style:italic;opacity:.85">⚖️ Avacalhou na votação? O app foi programado para perceber. Além de atrapalhar a pelada, seu voto passa a valer menos.</div></div>`)}
function votarAv(jid,patchV){const ra=rodadaAberta();if(!ra){toast('A avaliação já fechou.');return}const rid=ra[0],eu=meuJogador();if(!eu||jid===eu)return;
  const mv=(S.votos||{})[myId]||{},av={...(mv.av||{})},cur={...((av[rid]||{})[jid]||{})};
  const novo=patchV(cur);av[rid]={...(av[rid]||{}),[jid]:novo};
  const ks=Object.keys(av).sort().slice(-3),av3={};ks.forEach(k=>av3[k]=av[k]);
  put('votos/'+myId,{...mv,jogador:eu,av:av3,t:Date.now()})}

/* tela do administrador: abrir rodada escolhendo quem (com fotos) ou ver andamento */
function sheetAvAdmin(){const ra=rodadaAberta();
  if(ra){const[rid,r]=ra,ids=alvosDe(r),vs=Object.entries(S.votos||{}).filter(([,d])=>d&&d.av&&d.av[rid]);
    const comecaram=vs.length,concluiram=vs.filter(([u,d])=>{const jog=d.jogador||(S.pres[u]||{}).jogador;const alvo=ids.filter(x=>x!==jog);return alvo.length&&alvo.every(x=>feitoAv(x,d.av[rid][x]))}).length;
    openSheet('Avaliação geral do elenco',`<div class="stack"><div class="banner due"><span><b>Aberta até ${quandoFim(r.fim)}</b><br>${ids.length} jogador${ids.length>1?'es':''} em avaliação · ${comecaram} pessoa(s) começaram · ${concluiram} concluíram</span></div>
      <div class="avgrid">${ids.map(id=>`<div class="avcard on">${avG(id,56)}<b>${esc(nm(id))}</b><span class="chip p-${J(id).pos}">${J(id).pos}</span></div>`).join('')}</div>
      ${ids.length<ativos().length?`<button class="btn warn block" data-act="av-incluir">Incluir todo o elenco (${ativos().length} jogadores)</button>`:''}
      <button class="btn primary block" data-act="av-encerrar" data-r="${rid}">Encerrar agora e calcular</button>
      <button class="btn danger block" data-act="av-cancelar" data-r="${rid}">Cancelar avaliação</button>
      <p class="sub" style="margin:0">Ao encerrar, cada jogador avaliado por pelo menos ${MIN_AV} pessoas ganha a estrela da galera, que passa a valer no lugar da nota inicial do cadastro. No dia em que sai, ela vale até metade da nota (metade com 6 votos ou mais; menos votos, menos peso) e vai perdendo peso com as peladas seguintes, até sumir na 6ª; uma avaliação nova volta a valer.</p></div>`);return}
  if(!UI.avSel)UI.avSel=new Set();const sel=UI.avSel;if(!UI.avPrazo)UI.avPrazo=24;
  const prazo=`<div class="field"><span>Por quanto tempo a votação fica aberta?</span><div class="pick">${[[12,'12 horas'],[24,'24 horas'],[48,'2 dias'],[72,'3 dias'],[168,'7 dias']].map(([h,n])=>`<button data-act="av-prazo" data-v="${h}" aria-pressed="${UI.avPrazo===h}">${n}</button>`).join('')}</div><div class="sub" style="margin-top:6px">Fecha ${quandoFim(Date.now()+UI.avPrazo*36e5)}. Você pode encerrar antes, se todo mundo já tiver votado.</div></div>`;
  if(UI.avModo==='todos'){const ids=ativos();
    openSheet('Abrir avaliação geral',`<div class="stack"><p style="margin:0">Cada pessoa do grupo vai dar nota para <b>todos os outros ${ids.length>1?ids.length-1:''} jogadores</b> nos 5 critérios. É secreto.</p>
      <p class="sub" style="margin:0">Assim que você abrir, aparece um <b>alerta amarelo</b> para todo mundo quando entrar no app.</p>
      ${prazo}
      <button class="btn primary block btn-grande" data-act="av-criar">Abrir avaliação agora</button><button class="btn block" data-act="fechar-sheet">Cancelar</button></div>`);return}
  const ids=ativos().sort((a,b)=>(!!S.jog[a].critGalera)-(!!S.jog[b].critGalera)||nm(a).localeCompare(nm(b)));
  openSheet('Abrir avaliação geral',`<div class="stack"><p style="margin:0"><b>Quem vai ser avaliado?</b> Cada pessoa do grupo dá nota para os escolhidos, menos para si mesma.</p><p class="sub" style="margin:0">Os marcados com <b>NOVO</b> ainda não têm avaliação da galera.</p>
    <div class="row" style="gap:6px"><button class="btn sm ${sel.size===ativos().length?'primary':''}" data-act="av-sel" data-v="todos">Avaliar todos</button><button class="btn sm" data-act="av-sel" data-v="novos">Só os novos</button><button class="btn sm" data-act="av-sel" data-v="nenhum">Limpar</button></div>
    <div class="avgrid">${ids.map(id=>`<button class="avcard ${sel.has(id)?'on':''}" data-act="av-tog" data-j="${id}" aria-pressed="${sel.has(id)}">${avG(id,56)}<b>${esc(nm(id))}</b><span class="chip p-${J(id).pos}">${J(id).pos}</span>${S.jog[id].critGalera?'':'<span class="novo">NOVO</span>'}${sel.has(id)?'<span class="ok">✓</span>':''}</button>`).join('')}</div>
    ${prazo}
    <button class="btn primary block btn-grande" data-act="av-criar" ${sel.size?'':'disabled'}>Abrir avaliação · ${sel.size} jogador${sel.size===1?'':'es'}</button></div>`)}

/* estrela (radar) dos 5 critérios, com comparação */
function valoresCrit(jid){const j=J(jid),src=j.critGalera||j.crit||{};return critDe(jid).map(([c])=>Number(src[c]??(j.crit||{})[c]??3))}
function radarSVG(labels,series){const W=300,H=260,cx=150,cy=136,R=92,n=labels.length,ang=i=>-Math.PI/2+i*2*Math.PI/n;
  const pt=(i,v)=>[cx+Math.cos(ang(i))*R*v/5,cy+Math.sin(ang(i))*R*v/5];
  let s=`<svg viewBox="0 0 ${W} ${H}" class="radar" role="img" aria-label="Estrela de habilidades">`;
  for(let l=1;l<=5;l++)s+=`<polygon points="${labels.map((_,i)=>pt(i,l).join(',')).join(' ')}" class="rg${l===5?' ext':''}"/>`;
  labels.forEach((_,i)=>{const[x,y]=pt(i,5);s+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" class="rg"/>`});
  series.forEach(se=>{s+=`<polygon points="${se.vals.map((v,i)=>pt(i,v).join(',')).join(' ')}" class="rs" style="fill:${se.cor};stroke:${se.cor}"/>`;
    se.vals.forEach((v,i)=>{const[x,y]=pt(i,v);s+=`<circle cx="${x}" cy="${y}" r="3.5" style="fill:${se.cor}"/>`})});
  labels.forEach((t,i)=>{const[x,y]=pt(i,6.1);const v=series[0].vals[i];s+=`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle" class="rl">${esc(t)}<tspan x="${x}" dy="14" class="rv">${Math.round(v*20)}</tspan></text>`});
  return s+'</svg>'}
function painelEstrela(id){const j=J(id),labels=critDe(id).map(([,n])=>n),cmp=UI.cmp&&S.jog[UI.cmp]&&UI.cmp!==id&&critKey(J(UI.cmp).pos)===critKey(j.pos)?UI.cmp:null;
  const series=[{vals:valoresCrit(id),cor:'#1B6A36'}];if(cmp)series.push({vals:valoresCrit(cmp),cor:'#E8742A'});
  const fonte=j.critGalera?`Avaliação geral do elenco · ${j.critN||''} voto(s) · ${new Date(j.critEm).toLocaleDateString('pt-BR',{month:'short',year:'numeric'})}`:'Avaliação inicial do cadastro';
  const outros=ativos().filter(x=>x!==id&&critKey(J(x).pos)===critKey(j.pos)&&podeVerAval(x)).sort((a,b)=>nm(a).localeCompare(nm(b)));
  return`<div class="panel"><div class="panel-h"><h3>⭐ Estrela</h3><span class="sub">${esc(fonte)}</span></div>${radarSVG(labels,series)}
    <div class="row" style="gap:8px;flex-wrap:nowrap;align-items:center"><span class="legenda" style="--c:#1B6A36">${esc(nm(id))}</span>${cmp?`<span class="legenda" style="--c:#E8742A">${esc(nm(cmp))}</span>`:''}</div>
    <label class="field" style="margin-top:8px"><span>Comparar com</span><select data-act="cmp" data-j="${id}"><option value="">Ninguém</option>${outros.map(x=>`<option value="${x}" ${x===cmp?'selected':''}>${esc(nm(x))}</option>`).join('')}</select></label></div>`}

/* --- Elenco --- */
function tElenco(A){
  const q=UI.busca.trim().toLowerCase();
  const{st}=temporada(UI.ano);
  let ids=Object.keys(S.jog).filter(id=>{const j=S.jog[id];
    if(UI.filtro==='inativos')return j.ativo===false;if(j.ativo===false)return false;
    if(Object.keys(POS).includes(UI.filtro)&&j.pos!==UI.filtro)return false;
    if(UI.filtro==='diarista'&&j.tipo!=='diarista')return false;if(UI.filtro==='mensalista'&&j.tipo==='diarista')return false;
    return!q||(j.nome+' '+(j.apelido||'')).toLowerCase().includes(q)});
  ids.sort((a,b)=>notaAtual(b)-notaAtual(a));
  let h=`<div class="row between" style="margin-bottom:10px"><h2>Elenco <span class="muted num">${ativos().length}</span></h2>${A?'<button class="btn primary" data-act="add-jog">+ Jogador</button>':''}</div>
    <input type="text" id="busca" placeholder="Buscar jogador" value="${esc(UI.busca)}" data-in="busca" style="margin-bottom:10px">
    <div class="pick filtros1" style="margin-bottom:12px">${[['todos','Todos'],...(EV()?[]:[['mensalista','Mensalistas'],['diarista','Diaristas']])].map(([k,n])=>`<button data-act="filtro" data-v="${k}" aria-pressed="${UI.filtro===k}">${n}</button>`).join('')}<select id="filtro-mais" aria-label="Filtrar por posição" class="${Object.keys(POS).includes(UI.filtro)||UI.filtro==='inativos'?'on':''}"><option value="">Posição</option>${Object.entries(POS).map(([k,n])=>`<option value="${k}" ${UI.filtro===k?'selected':''}>${n}</option>`).join('')}<option value="inativos" ${UI.filtro==='inativos'?'selected':''}>Inativos</option></select></div>`;
  if(A){const ra=rodadaAberta();h+=`<button class="btn block ${ra?'':'warn'}" data-act="${ra?'av-admin':'av-novo'}" style="margin-bottom:12px">${ra?`⭐ Avaliação geral aberta · até ${quandoFim(ra[1].fim)}`:'⭐ Abrir avaliação geral do elenco'}</button>`}
  h+=cartaoAvCompleta();
  if(membrosSemCadastro().length&&!demo)h+=A?painelMembros():painelPendentes();
  if(!A&&euPendente())h=bannerPendente().replace('margin-top:12px','margin:0 0 12px')+h;
  if(!Object.keys(S.jog).length){
    h+=`<div class="panel stack" style="text-align:center;padding-block:22px">
      <div style="font-size:40px;line-height:1">👕</div><h3 style="align-self:center">Elenco vazio</h3>
      <p class="sub" style="margin:0">${A?'Monte o elenco de dois jeitos: convide a galera para entrar pelo app, ou cadastre cada jogador você mesmo.':'Ainda não tem ninguém no elenco. Chame a galera para a pelada!'}</p>
      <button class="btn primary block" data-act="qr-pelada">📲 Convidar pelo QR Code ou link</button>
      ${A?'<button class="btn block" data-act="add-jog">✍️ Adicionar jogador manualmente</button>':''}
      ${A?'<p class="sub" style="margin:0;text-align:left">Quem entrar pelo convite aparece aqui em cima, em "Pendentes", para você autorizar e dar a nota inicial.</p>':''}</div>`;
    return h;
  }
  const linha=(id,tag='')=>{const s=st[id]||{};
    return`<button class="item" data-act="ver-jog" data-j="${id}" style="all:unset;display:flex;align-items:center;gap:10px;padding:10px 0;border-top:1px solid var(--line);cursor:pointer">
      ${avHTML(id)}<div class="grow"><div class="name">${esc(nm(id))}</div><div class="sub row" style="gap:5px"><span class="chip p-${J(id).pos}">${J(id).pos}</span>${tag}<span>${tipoTxt(id)}${A&&semAvaliacao(id)?' · <b style="color:var(--red,#c0392b)">SEM NOTA</b>':''} · ${s.j||0} jogos · ${s.g||0} gols</span></div></div>${podeVerAval(id)?`<span class="nota num">${ovr(notaAtual(id))}</span>`:`<span class="sub" style="font-size:11px;text-align:right;line-height:1.2">Em<br>avaliação</span>`}</button>`};
  if(UI.filtro==='inativos'){h+='<div class="panel"><div class="list">'+(ids.length?ids.map(id=>linha(id)).join(''):'<div class="empty">Nenhum jogador aqui.</div>')+'</div></div>';return h}
  const set=new Set(ids),cur=atual();
  const exc=cur?lista(cur[1],cur[0]).espera.filter(id=>set.has(id)):[];
  if(EV()){h+=`<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h3>Participantes <span class="muted num">${ids.length}</span></h3></div><div class="list">${ids.length?ids.map(id=>linha(id)).join(''):'<div class="empty">Ninguém aqui.</div>'}</div></div>`;
    if(exc.length)h+=`<div class="panel"><div class="panel-h"><h3>Lista de espera <span class="muted num">${exc.length}</span></h3></div><div class="sub" style="margin-bottom:4px">Quem confirmou com a lista cheia, por ordem de chegada.</div><div class="list">${exc.map((id,i)=>linha(id,`<span class="chip" style="background:var(--card);color:var(--card-ink)">${i+1}º na espera</span>`)).join('')}</div></div>`;
    return h}
  const mens=ids.filter(id=>S.jog[id].tipo!=='diarista');
  const espIds=exc.concat(ids.filter(id=>S.jog[id].tipo==='diarista'&&!exc.includes(id)));
  if(UI.filtro!=='diarista')h+=`<div class="panel" style="margin-bottom:12px"><div class="panel-h"><h3>Mensalistas <span class="muted num">${mens.length}</span></h3></div><div class="list">${mens.length?mens.map(id=>linha(id)).join(''):'<div class="empty">Nenhum mensalista aqui.</div>'}</div></div>`;
  if(UI.filtro!=='mensalista')h+=`<div class="panel"><div class="panel-h"><h3>Lista de espera <span class="muted num">${espIds.length}</span></h3></div>
    <div class="sub" style="margin-bottom:4px">Diaristas e quem confirmou com a lista cheia. Mensalista tem prioridade na espera.</div>
    <div class="list">${espIds.length?espIds.map(id=>linha(id,'')).join(''):'<div class="empty">Ninguém na espera.</div>'}</div></div>`;
  return h;
}

/* --- Avisos --- */
/* tudo o que o servidor manda sozinho (functions/regras.js e index.js) */
const AVISOS_AUTO=[
  {g:'lista',k:'pelada',e:'⚽',n:'Lista de presença aberta',q:'quando você abre a lista, com os botões Vou / Não vou',p:'todos'},
  {g:'lista',k:'prazo15',e:'⏰',n:'Prazo de confirmação acabando',q:'15 min antes de fechar o prazo dos mensalistas',p:'mensalistas que não responderam',pa:1},
  {g:'lista',k:'convocado',e:'✅',n:'Convocado / vaga liberada',q:'quando o diarista é chamado da fila ou você libera a vaga',p:'o diarista'},
  {g:'lista',k:'prazopix',e:'⌛',n:'Prazo do Pix do diarista',q:'30 min sem pagar: a vaga passa para o próximo da fila',p:'o diarista e o próximo',pa:1},
  {g:'lista',k:'presenca',e:'📋',n:'Movimento da lista',q:'quando alguém confirma, desiste ou pede vaga',p:'administradores'},
  {g:'jogo',k:'times',e:'🎲',n:'Times sorteados',q:'quando você publica os times',p:'cada jogador, com o seu time'},
  {g:'jogo',k:'encerrar',e:'⏰',n:'Lembrete para encerrar a pelada',q:'Se ninguém encerrou: 1 hora, 12 horas e 3 dias depois do fim. O app nunca encerra sozinho',p:'administradores'},
  {g:'jogo',k:'gols',e:'⚽',n:'Gols para aprovar / aprovados',q:'quando um jogador lança gols e quando você aprova',p:'administradores e o jogador'},
  {g:'notas',k:'avaliar',e:'⭐',n:'Dar notas da pelada de hoje',q:'quando a pelada termina',p:'quem jogou'},
  {g:'notas',k:'resultado',e:'🏆',n:'Resultado e prêmios da pelada',q:'quando a votação da pelada fecha',p:'quem jogou'},
  {g:'notas',k:'votacao',e:'🗳️',n:'Avaliação geral do elenco aberta',q:'quando você abre a avaliação geral (não é a de cada pelada)',p:'todos'},
  {g:'dinheiro',k:'cobranca',e:'💰',n:'Cobranças',q:'às 10h, no dia do vencimento que a pelada escolheu e, se ainda não pagou, 3 e 5 dias depois; cobrança extra nova; diária do evento ao confirmar. Tocar abre o Pix',p:'quem deve'},
  {g:'grupo',k:'entrar',e:'👋',n:'Pedido para entrar',q:'quando alguém entra pelo convite',p:'administradores'},
  {g:'grupo',k:'aniversario',e:'🎂',n:'Aniversariante do dia',q:'às 8h, no dia do aniversário de quem informou a data no perfil',p:'todos'},
  {g:'grupo',k:'mural',e:'📣',n:'Recado do mural',q:'quando você publica no mural ou em "Outra mensagem"',p:'todos'}];
const AV_GRUPOS={lista:'📋 Lista e presença',jogo:'⚽ Jogo',notas:'⭐ Notas e prêmios',dinheiro:'💰 Dinheiro',grupo:'👥 Grupo'};
/* ---------- escolhas dos avisos: UMA lista só, usada na aba Avisos e no sino ----------
   pushOff = o que o servidor não manda para o celular; notif = os detalhes do "Movimento da lista" e o que aparece no sino.
   As mudanças ficam num rascunho (UI.avd) até tocar em Salvar; as duas telas mostram o mesmo rascunho. */
const SUB_LISTA=['confirmou','desistiu','naoVai','pedido','espera','subiu','cheia'];
const SO_SINO=[{g:'grupo',k:'nf:posicao',e:'🔁',n:'Troca de posição',q:'quando um jogador muda a própria posição no grupo',p:'administradores, só no sino'},
  {g:'grupo',k:'nf:aviso',e:'📅',n:'Hora de mandar mensagem',q:'os lembretes da Agenda, na hora marcada',p:'administradores, só no sino'}];
function avDraft(){if(!UI.avd)UI.avd={off:{...(cfg().pushOff||{})},nf:prefs()};return UI.avd}
function avSujo(){const d=UI.avd;if(!d)return false;const c=cfg(),pr=prefs(),o=c.pushOff||{};
  return Object.keys({...d.off,...o}).some(k=>!!d.off[k]!==!!o[k])||Object.keys(NOTIF).some(k=>!!d.nf[k]!==!!pr[k])}
function avLigado(k){const d=avDraft();return k.startsWith('nf:')?d.nf[k.slice(3)]!==false:!d.off[k]}
function cfgAvisosHTML(A){const d=avDraft(),LA=AVISOS_AUTO.filter(x=>!x.pa||!EV()).concat(A?SO_SINO:[]);
  const ordem=Object.keys(AV_GRUPOS),L=LA.slice().sort((a,b)=>ordem.indexOf(a.g)-ordem.indexOf(b.g));
  const chave=(k,n,on)=>A?`<label class="sw sm" aria-label="${on?'Desligar':'Ligar'} ${esc(n)}"><input type="checkbox" data-act="avc" data-k="${k}" ${on?'checked':''}><span></span></label>`:'';
  let h='<div class="av-l">';
  L.forEach((x,i)=>{const on=avLigado(x.k);
    if(!i||L[i-1].g!==x.g)h+=`<div class="av-g">${AV_GRUPOS[x.g]}</div>`;
    const ed=A&&window.MODELOS&&Object.values(MODELOS.MOD).some(m=>m.k===x.k),mex=ed&&Object.keys(MODELOS.MOD).some(m=>MODELOS.MOD[m].k===x.k&&MODELOS.proprio(cfg().textos,m));
    h+=`<div class="av-i${on?'':' off'}"><span class="av-e">${x.e}</span><div class="grow${ed?' av-txt':''}"${ed?` data-act="txt-editar" data-k="${x.k}" role="button" tabindex="0"`:''}><b>${x.n}</b>${mex?' <span class="av-rec">texto seu</span>':''}<div class="sub">${x.q} · <i>${x.p}</i></div></div>${chave(x.k,x.n,on)}</div>`;
    if(A&&x.k==='presenca')h+=`<div class="av-subs${on?'':' off'}">${SUB_LISTA.map(k=>{const o=d.nf[k]!==false;return`<div class="av-sub"><div class="grow"><span>${NOTIF[k].n}</span><div class="sub">${esc(NOTIF[k].d)}</div></div>${chave('nf:'+k,NOTIF[k].n,o)}</div>`}).join('')}</div>`});
  h+='</div>';
  if(A){const sj=avSujo();h+=`<div class="av-salvar${sj?' sujo':''}"><span class="sub">${sj?'⚠️ Mudanças ainda não salvas':'✓ Tudo salvo. Vale para a aba Avisos e para o sino.'}</span><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-act="avc-desfazer" ${sj?'':'disabled'}>Desfazer</button><button class="btn primary sm" data-act="avc-salvar" ${sj?'':'disabled'}>Salvar</button></div></div>`}
  return h}
/* Textos das notificações automáticas: o administrador edita título e texto; as [etiquetas] o app troca na hora de mandar */
function sheetTextos(k){const M=window.MODELOS;if(!M)return;const it=AVISOS_AUTO.find(x=>x.k===k)||{n:'Aviso',e:'🔔'},ms=Object.keys(M.MOD).filter(m=>M.MOD[m].k===k),T=cfg().textos||{};
  const etq=m=>[...new Set((M.MOD[m].t+' '+M.MOD[m].x).match(/\[[a-z]+\]/g)||[])].map(e=>e.slice(1,-1));
  openSheet(`${it.e} ${it.n}`,`<p class="sub" style="margin:-4px 0 10px">Toque no texto para mudar do seu jeito. As palavras entre colchetes, como <b>[data]</b>, o app troca sozinho na hora de mandar. Para usar uma, toque nela embaixo do texto.</p>
    ${ms.map(m=>{const P=M.MOD[m],cur=M.proprio(T,m)||P;return`<div class="panel txt-mod" data-m="${m}" style="margin-bottom:10px">
      ${ms.length>1?`<div class="av-g" style="margin-top:0">${esc(P.n)}</div>`:''}
      <label class="field"><span>Título</span><input type="text" class="txt-t" maxlength="${M.LIM_T}" value="${esc(cur.t)}"></label>
      <label class="field" style="margin-top:8px"><span>Texto</span><textarea class="txt-x" rows="3" maxlength="${M.LIM_X}">${esc(cur.x)}</textarea></label>
      <div class="txt-etq">${etq(m).map(e=>`<button class="chip" data-act="txt-etq" data-e="${e}" title="${esc((M.ETQ[e]||[''])[0])}">[${e}]</button>`).join('')}</div>
      <div class="sub txt-prev"><b>Exemplo:</b> ${esc(M.exemplo(cur.t))} — ${esc(M.exemplo(cur.x))}</div>
      <div class="txt-bts"><button class="btn sm" data-act="txt-restaurar">Restaurar texto</button><button class="btn sm" data-act="txt-copiar">Copiar</button></div></div>`}).join('')}
    <button class="btn primary block" data-act="txt-salvar" data-k="${k}">Salvar textos</button>`)}
function txtPrevia(box){const M=window.MODELOS,t=box.querySelector('.txt-t').value,x=box.querySelector('.txt-x').value;box.querySelector('.txt-prev').innerHTML=`<b>Exemplo:</b> ${esc(M.exemplo(t))} — ${esc(M.exemplo(x))}`}
document.addEventListener('input',e=>{const box=e.target.closest&&e.target.closest('.txt-mod');if(box&&window.MODELOS)txtPrevia(box)});
document.addEventListener('focusin',e=>{if(e.target.matches&&e.target.matches('.txt-mod .txt-t,.txt-mod .txt-x'))window.__txtUlt=e.target});
function avRedesenha(){document.querySelectorAll('.av-cfg').forEach(el=>{el.innerHTML=cfgAvisosHTML(el.dataset.a==='1')})}
function tAvisos(A){
  let h=`<h2 style="margin-bottom:12px">Avisos</h2>`;
  // 1) o que o app manda sozinho, por notificação no celular
  const LA=AVISOS_AUTO.filter(x=>!x.pa||!EV()),off=cfg().pushOff||{},nAuto=LA.length,nOff=LA.filter(x=>off[x.k]).length;
  h+=`<details class="panel av-auto"${UI.avAuto?' open':''} data-av-auto><summary><div class="panel-h" style="margin:0"><h3>🔔 Automáticos</h3><span class="av-tag auto">sozinho</span></div>
    <p class="sub" style="margin:6px 0 0">${nAuto} notificações que o app manda sozinho para o celular de cada um. Você não precisa fazer nada.${nOff?` <b style="color:var(--red)">${nOff} desligada${nOff>1?'s':''}.</b>`:''} <b class="av-ver">${UI.avAuto?'Esconder':A?'Ver e escolher':'Ver quais são'}</b></p></summary>
    ${A?'<p class="sub" style="margin:8px 0 2px">Todas vêm ligadas e são recomendadas. Desligue só a que não fizer sentido para sua pelada: ela para de ser enviada para todos do grupo. É a mesma lista do sino 🔔: mudou aqui, muda lá. Depois de mexer, toque em <b>Salvar</b>.</p>':''}
    <div class="av-cfg" data-a="${A?1:0}">${cfgAvisosHTML(A)}</div></details>`;
  // 2) agenda: lembretes para o administrador mandar
  h+=`<div class="panel av-agenda" style="margin-top:12px"><div class="panel-h"><h3>📅 Agenda</h3><span class="av-tag manual">você manda</span></div>
    <p class="sub" style="margin:6px 0 8px">Mensagens prontas para você mandar no WhatsApp (e no app, se quiser). No dia e hora marcados aparece um cartão no topo da aba Jogo: <b style="color:#1FA855">verde</b> quando o app já avisou a galera, <b style="color:#B8860B">amarelo</b> quando ainda não. Repete toda semana enquanto estiver ligado.</p>
    ${A?'<button class="btn primary block" data-act="add-aviso" style="margin-bottom:8px">+ Novo lembrete</button>':''}`;
  const prox=proximosAvisos(true);
  if(!prox.length)h+=`<div class="empty">Nenhum lembrete na agenda.${A?'<br><br><button class="btn sm" data-act="avisos-padrao">Usar sugestão de agenda</button>':''}</div></div>`;
  else{h+='<div class="list">';
    for(const{id,a,when} of prox){const t={n:avN(a),d:avD(a)},on=a.ativo!==false,past=on&&when<new Date();
      h+=`<div class="item ag-item"><div class="grow ag-txt"${A?` data-act="msg" data-v="${a.tipo}" data-oa="${id}" role="button" tabindex="0"`:''}><div class="name">${esc(t.n)}</div><div class="sub ag-d">${esc(t.d)}</div><div class="sub ag-qdo">${a.dia==0||a.dia==6?'Todo':'Toda'} ${DIAS[a.dia].toLowerCase()} às ${esc(a.hora)}</div></div>
        ${A?`<div class="ag-dir"><label class="sw sm" aria-label="${on?'Desligar':'Ligar'} ${esc(t.n)}"><input type="checkbox" data-act="aviso-onoff" data-a="${id}" ${on?'checked':''}><span></span></label><button class="ag-exc" data-act="del-aviso" data-a="${id}">Excluir</button></div>`:''}</div>`}
    h+='</div></div>'}
  if(A){
    h+=`<div class="panel" style="margin-top:12px"><h3 style="margin-bottom:4px">Mandar agora</h3><p class="sub" style="margin:0 0 8px">Mensagem do seu jeito, no app e/ou no WhatsApp. As mensagens prontas ficam onde são usadas: Jogo, Times, Resultado e Caixa.</p><div class="pick"><button data-act="msg" data-v="outro">✏️ Outra mensagem</button><button data-act="msg" data-v="convite">Convite</button></div></div>`}
  return h;
}

/* --- Ranking --- */
function periodo(){const hoje=new Date();if(!UI.ref)UI.ref={y:hoje.getFullYear(),m:hoje.getMonth()+1};const{y,m}=UI.ref,per=UI.per||'mes';
  if(per==='mes'){const ny=m===12?y+1:y,nm2=m===12?1:m+1;return{ini:`${y}-${pad(m)}-01`,fim:`${ny}-${pad(nm2)}-01`,txt:`${MESES[m-1]} ${y}`}}
  if(per==='sem'){const s1=m<=6;return{ini:s1?`${y}-01-01`:`${y}-07-01`,fim:s1?`${y}-07-01`:`${y+1}-01-01`,txt:`${s1?'1º':'2º'} semestre ${y}`}}
  return{ini:`${y}-01-01`,fim:`${y+1}-01-01`,txt:String(y)}}
function navPeriodo(d){const per=UI.per||'mes';let{y,m}=UI.ref;
  if(per==='mes'){m+=d;if(m<1){m=12;y--}if(m>12){m=1;y++}}else if(per==='sem'){m=(m<=6?1:7)+d*6;if(m<1){m=7;y--}if(m>12){m=1;y++}}else y+=d;
  UI.ref={y,m}}
function tRanking(){
  const P=periodo(),{st,total}=estatPeriodo(P.ini,P.fim),rk=UI.rk||'nota';
  const md=id=>st[id].media;
  const filtro={nota:id=>md(id)!=null,g:id=>st[id].g>0,a:id=>st[id].a>0,pr:id=>st[id].mvp+st[id].art+st[id].gar+st[id].def+st[id].gol+st[id].per>0,j:id=>st[id].j>0}[rk];
  const key={nota:id=>md(id),g:id=>st[id].g,a:id=>st[id].a,pr:id=>st[id].mvp*3+st[id].art+st[id].gar+st[id].def+st[id].gol,j:id=>st[id].j}[rk];
  const ids=Object.keys(S.jog).filter(id=>S.jog[id].ativo!==false&&filtro(id)).sort((a,b)=>key(b)-key(a)||st[b].j-st[a].j||nm(a).localeCompare(nm(b)));
  const cols={nota:['Média','J','G','A'],g:['Gols','J','A','Média'],a:['Assist.','J','G','Média'],pr:['🏆','⚽','🅰️','🧤'],j:['Jogos','%','G','A']}[rk];
  const fm=id=>md(id)==null?'—':fmtN(md(id));
  const vals=id=>{const s=st[id];return{nota:[fm(id),s.notas.length,s.g,s.a],g:[s.g,s.j,s.a,fm(id)],a:[s.a,s.j,s.g,fm(id)],pr:[s.mvp,s.art,s.gar,s.gol],j:[s.j,total?Math.round(s.j/total*100):0,s.g,s.a]}[rk]};
  const per=UI.per||'mes';
  let h=`<div class="row between" style="margin-bottom:10px"><h2>Ranking</h2></div>
    <div class="seg" style="margin-bottom:10px" role="group">${[['mes','Mês'],['sem','Semestre'],['ano','Ano']].map(([k,n])=>`<button data-act="per" data-v="${k}" aria-pressed="${per===k}">${n}</button>`).join('')}</div>
    <div class="row between" style="margin-bottom:12px;flex-wrap:nowrap"><button class="btn sm" data-act="per-nav" data-d="-1" aria-label="Período anterior">‹</button><b style="font-family:var(--f-display);font-size:20px;text-transform:uppercase">${P.txt}</b><button class="btn sm" data-act="per-nav" data-d="1" aria-label="Próximo período">›</button></div>
    <div class="pick" style="margin-bottom:12px">${[['nota','Melhor nota'],['g','Artilharia'],['a','Assistências'],['pr','Prêmios'],['j','Presença']].map(([k,n])=>`<button data-act="rk" data-v="${k}" aria-pressed="${rk===k}">${n}</button>`).join('')}</div>
    <div class="panel"><div class="sub" style="margin-bottom:8px">${total} pelada(s) no período · ${rk==='nota'?'média das notas dadas pela galera em cada pelada':rk==='g'||rk==='a'?'inclui ajustes do administrador':''}</div>`;
  if(!ids.length)return h+`<div class="empty">${total?'Ninguém pontuou aqui neste período.':'Nenhuma pelada concluída neste período.'}</div></div>`;
  h+=`<div class="rank"><span></span><span class="h" style="text-align:left">Jogador</span>${cols.map(c=>`<span class="h">${c}</span>`).join('')}`;
  ids.forEach((id,i)=>{const v=vals(id);
    h+=`<div class="line"></div><span class="pos num">${i+1}</span><span style="min-width:0"><span class="name">${esc(nm(id))}</span> <span class="chip p-${J(id).pos}">${S.jog[id].pos}</span></span>${v.map((x,k)=>`<span class="v ${k===0?'hi':''}">${x}</span>`).join('')}`});
  return h+'</div></div>';
}

/* --- Caixa --- */
/* pagamentos: true (antigo) ou {s:'pago'|'isento', d:'AAAA-MM-DD', v, obs} */
function stPag(x){if(!x)return null;if(x===true)return{s:'pago'};return x.s?x:null}
const dBR=d=>d?d.slice(8,10)+'/'+d.slice(5,7):'';
/* valores podem mudar de um mês para o outro (e a diária, de uma pelada para outra) */
function extrasDe(m){return Object.entries((S.caixa[m]||{}).extras||{}).filter(([,x])=>x&&!x.apagado).sort((a,b)=>(a[1].d||'').localeCompare(b[1].d||'')||(a[1].criadoEm||0)-(b[1].criadoEm||0))}
function gravarExtra(m,xid,x){const cx=S.caixa[m]||{mens:{},desp:[]};const ex={...(cx.extras||{})};if(x==null)delete ex[xid];else ex[xid]=x;put('caixa/'+m,{...cx,extras:ex})}
function precoM(m){const v=(S.caixa[m]||{}).precoMensal;return v!=null?Number(v):Number(cfg().mensal)||0}
function precoD(m){const v=(S.caixa[m]||{}).precoDiaria;return v!=null?Number(v):Number(cfg().diaria)||0}
function precoDP(p){if(p&&p.precoDiaria!=null)return Number(p.precoDiaria);if(p&&p.dividir)return baseDivisao(p);return PA(p)?0:precoD(p?p.data.slice(0,7):mesAtual())}
function notaValor(st,cheio){if(!st||st.s!=='pago'||st.v==null||Number(st.v)===cheio)return'';const v=Number(st.v);return BRL(v)+(cheio&&v<cheio?` · ${Math.round(100-v/cheio*100)}% de desconto`:'')}
function dataLanc(m){const hoje=iso(new Date());if(UI.cxData&&UI.cxData.startsWith(m))return UI.cxData;return hoje.startsWith(m)?hoje:m+'-05'}
function caixaMes(m){const c=cfg(),cx=S.caixa[m]||{},mov=[];
  const mensal=EV()?[]:ativos().filter(id=>J(id).tipo==='mensalista');
  for(const id of mensal){const x=stPag((cx.mens||{})[id]);if(x)mov.push({tipo:x.s==='isento'?'isento':'ent',cat:'Mensalidade',grupo:'mens',quem:id,d:x.d||'',v:x.s==='isento'?0:Number(x.v??precoM(m)),obs:x.obs||''})}
  const pels=Object.entries(S.pel).filter(([,p])=>p.data.startsWith(m)&&(p.status==='encerrada'||PA(p))).sort((a,b)=>a[1].data.localeCompare(b[1].data));
  for(const[pid,p] of pels)for(const id of jogaramCru(p))if(pagaEm(p,id)){const x=stPag((p.diarias||{})[id]);if(x)mov.push({tipo:x.s==='isento'?'isento':'ent',cat:PA(p)?(p.extra?'Evento extra ':'Evento ')+dBR(p.data):'Diária '+dBR(p.data),grupo:PA(p)?'p:'+pid:'dia',pd:p.data,quem:id,d:x.d||p.data,v:x.s==='isento'?0:Number(x.v??valorDe(p,id)),obs:x.obs||''})}
  for(const[xid,x] of extrasDe(m))for(const id of x.quem||[]){const st=stPag((x.pag||{})[id]);if(st&&S.jog[id])mov.push({tipo:st.s==='isento'?'isento':'ent',cat:x.nome,grupo:'x:'+xid,quem:id,d:st.d||x.d||'',v:st.s==='isento'?0:Number(st.v??x.v),obs:st.obs||''})}
  for(const e of cx.ent||[])mov.push({tipo:'ent',cat:e.d,d:e.dt||'',v:Number(e.v)||0,id:e.id,av:1,grupo:e.ref||''});
  for(const e of cx.desp||[])mov.push({tipo:'sai',cat:e.d,d:e.dt||'',v:Number(e.v)||0,id:e.id,av:1,grupo:e.ref||''});
  for(const e of cx.ajustes||[])mov.push({tipo:'aj',cat:'Ajuste de saldo',obs:e.motivo||'',d:e.dt||'',v:Number(e.v)||0,id:e.id,por:e.por||''});
  mov.sort((a,b)=>(a.d||'9').localeCompare(b.d||'9'));
  const ent=sum(mov.filter(x=>x.tipo==='ent').map(x=>x.v)),sai=sum(mov.filter(x=>x.tipo==='sai').map(x=>x.v)),aj=Math.round(sum(mov.filter(x=>x.tipo==='aj').map(x=>x.v))*100)/100;
  return{mov,ent,sai,aj,saldo:Math.round((ent-sai+aj)*100)/100,isentos:mov.filter(x=>x.tipo==='isento').length,mensal,pels}}
const sinal=v=>v?(v<0?'− ':'+ ')+BRL(Math.abs(v)):BRL(0);
/* saldo que vem dos meses anteriores (soma do resultado de cada mês desde o primeiro com movimento) */
function mesAnt(m){let[y,mm]=m.split('-').map(Number);mm--;if(!mm){mm=12;y--}return y+'-'+pad(mm)}
function mesProx(m){let[y,mm]=m.split('-').map(Number);mm++;if(mm>12){mm=1;y++}return y+'-'+pad(mm)}
function nomeMes(m){return MESES[Number(m.slice(5))-1].toLowerCase()}
function eventosMes(m){const out=[];for(const[pid,p] of Object.entries(S.pel).filter(([,p])=>(p.data||'').startsWith(m)&&PA(p)).sort((a,b)=>a[1].data.localeCompare(b[1].data)))out.push(['p:'+pid,(p.nome||(p.extra?'Evento extra':'Evento'))+' '+dShort(p.data)]);for(const[xid,x] of extrasDe(m))out.push(['x:'+xid,x.nome]);return out}
function saldoAnterior(m){const ks=[...Object.keys(S.caixa),...Object.values(S.pel).map(p=>(p.data||'').slice(0,7))].filter(k=>/^\d{4}-\d{2}$/.test(k)&&k<m).sort();if(!ks.length)return 0;let t=0;for(let k=ks[0];k<m;k=mesProx(k))t+=caixaMes(k).saldo;return Math.round(t*100)/100}
/* apagar em dois toques: o ✕ vira "Excluir" vermelho por 4 s */
function armarDel(id){UI.delArm=id;render();clearTimeout(armarDel.t);armarDel.t=setTimeout(()=>{if(UI.delArm===id){UI.delArm=null;render()}},4000)}
function ajDif(){const A0=UI.aj,i=document.getElementById('aj-saldo'),o=document.getElementById('aj-dif');if(!A0||!i||!o)return;const v=Math.round(((Number(String(i.value).replace(',','.'))||0)-A0.base)*100)/100;o.innerHTML='Ajuste: <b class="num" style="color:'+(v<0?'var(--red)':'var(--pitch)')+'">'+(v?sinal(v):BRL(0))+'</b>'}
function pagoPorPix(x){const st=stPag(x);return!!(st&&st.s==='pago'&&st.via==='pix')}
// Marcar como pago pede 2 toques: o 1º vira "Confirmar?" por 4 s, o 2º marca (evita marcar o jogador errado sem querer).
function confirmaPag(b){if(b.dataset.conf==='1'){delete b.dataset.conf;clearTimeout(b._tc);return true}
  b.dataset.conf='1';b.dataset.txt0=b.textContent;b.dataset.travado='1';b.style.minWidth=b.offsetWidth+'px';b.textContent='Confirmar?';b.classList.add('conf');
  b._tc=setTimeout(()=>{if(b.dataset.conf==='1'){delete b.dataset.conf;b.textContent=b.dataset.txt0;b.style.minWidth='';delete b.dataset.travado;b.classList.remove('conf')}},4000);return false}
function botaoPag(x,act,attrs,A){const st=stPag(x);if(pagoPorPix(x))return`<span class="paid on" title="Pago por Pix pelo app. Não pode ser alterado.">PAGO${st.d?' '+dBR(st.d):''} 🔒</span>`;const cls=!st?'':st.s==='isento'?'isento':'on',txt=!st?'DEVE':st.s==='isento'?'ISENTO':'PAGO'+(st.d?' '+dBR(st.d):'');
  return A?`<div class="row" style="gap:4px;flex-wrap:nowrap"><button class="paid ${cls}" data-act="${act}" ${attrs}>${txt}</button><button class="btn sm pag-mais" data-act="${act}-mais" ${attrs} aria-label="Mais opções">⋯</button></div>`:`<span class="paid ${cls}">${txt}</span>`}
function tCaixa(A){
  const m=UI.mes||mesAtual(),[y,mm]=m.split('-').map(Number),c=cfg(),cx=S.caixa[m]||{};
  const{mov,ent,sai,aj,saldo,isentos,mensal,pels}=caixaMes(m),dl=dataLanc(m);
  const pagosM=mensal.filter(id=>stPag((cx.mens||{})[id]));
  let h=`<div class="row between" style="margin-bottom:10px"><h2>Caixa</h2><div class="row" style="gap:4px"><button class="iconbtn" data-act="mes" data-d="-1" aria-label="Mês anterior">‹</button><b style="min-width:110px;text-align:center">${MESES[mm-1]} ${y}</b><button class="iconbtn" data-act="mes" data-d="1" aria-label="Próximo mês">›</button></div></div>
    <div class="money"><div><span>Entradas</span><b class="num">${BRL(ent)}</b></div><div><span>Saídas</span><b class="num">${BRL(sai)}</b></div><div><span>Do mês</span><b class="num" style="color:${saldo<0?'var(--red)':'var(--pitch)'}">${BRL(saldo)}</b></div></div>
    ${(()=>{const ant=saldoAnterior(m),fim=Math.round((ant+saldo)*100)/100;return`<div class="panel cx-conta"><div class="cx-l"><span>Saldo anterior <span class="sub">(${nomeMes(mesAnt(m))})</span></span><b class="num">${BRL(ant)}</b></div>
      <div class="cx-l"><span>Resultado de ${MESES[mm-1].toLowerCase()}${aj?` <span class="sub">(inclui ${sinal(aj)} de ajuste)</span>`:''}</span><b class="num" style="color:${saldo<0?'var(--red)':'var(--pitch)'}">${sinal(saldo)}</b></div>
      <div class="cx-l cx-fim"><span><b>Saldo em conta</b> <span class="sub">vai para ${nomeMes(mesProx(m))}</span></span><b class="num" style="color:${fim<0?'var(--red)':'var(--pitch)'}">${BRL(fim)}</b></div>
      ${A?`<button class="btn sm" style="margin-top:8px" data-act="aj-novo" data-m="${m}">⚖️ Ajuste de saldo</button>`:''}</div>`})()}`;
  if(isentos)h+=`<div class="sub" style="margin-top:6px">${isentos} isenç${isentos>1?'ões':'ão'} neste mês (não entram no saldo).</div>`;
  if(A)h+=`<details class="panel cx-data" style="margin-top:12px" data-ui="cxCfg"${UI.cxCfg?' open':''}><summary class="cx-sum"><span><b>✎ Data e valores do mês</b><span class="sub" style="display:block">Lançando em ${dBR(dl)||dl}${EV()?'':` · mensalidade ${BRL(precoM(m))} · diária ${BRL(precoD(m))}`}</span></span></summary><label class="row between" style="gap:10px;flex-wrap:nowrap;margin-top:10px"><span><b>Data dos lançamentos</b><span class="sub" style="display:block">Tudo que você marcar agora entra com esta data.</span></span><input type="date" id="cx-data" value="${dl}" min="${m}-01" max="${m}-31"></label>
      ${EV()?'':`<div class="cx-precos"><label class="field"><span>Mensalidade de ${MESES[mm-1].toLowerCase()}</span><input type="number" id="cx-pm" data-m="${m}" inputmode="decimal" min="0" step="0.01" value="${precoM(m)}"></label><label class="field"><span>Diária de ${MESES[mm-1].toLowerCase()}</span><input type="number" id="cx-pd" data-m="${m}" inputmode="decimal" min="0" step="0.01" value="${precoD(m)}"></label></div>
      <div class="sub" style="margin-top:4px">Mudou o campo ou o preço? Ajuste aqui. Vale só para este mês. Coloque <b>0</b> para não cobrar neste mês.</div>`}</details>
    <div class="lado" style="margin-top:10px"><button class="btn warn" data-act="msg" data-v="pagamento" data-m="${m}">Cobrar pendências</button><button class="btn" data-act="msg" data-v="prestacao" data-m="${m}">Prestação de contas</button></div>
    <button class="btn primary block" style="margin-top:8px" data-act="nahora-lista">📱 Cobrar na hora com QR Code</button>`;
  if(!EV()&&!(precoM(m)>0))h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Mensalidades</h3><span class="sub">sem cobrança</span></div><div class="empty">Sem mensalidade em ${MESES[mm-1].toLowerCase()}. Ninguém aparece devendo.</div></div>`;
  else if(!EV()){h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Mensalidades</h3><span class="sub num">${pagosM.length}/${mensal.length} · ${BRL(precoM(m))}</span></div><div class="list">`;
    if(!mensal.length)h+='<div class="empty">Nenhum mensalista.</div>';
    const linM=id=>{const x=(cx.mens||{})[id],st=stPag(x);
      const sb=[notaValor(st,precoM(m)),st&&st.obs?esc(st.obs):''].filter(Boolean).join(' · ');
      return`<div class="item"><div class="grow"><div class="name">${esc(nm(id))}</div>${sb?`<div class="sub">${sb}</div>`:''}</div>${botaoPag(x,'pagou-m',`data-m="${m}" data-j="${id}"`,A)}</div>`};
    // quem deve primeiro; quem já pagou fica guardado (toque para ver)
    const abcM=mensal.slice().sort((a,b)=>nm(a).localeCompare(nm(b))),rec=UI.recemPag||{},devM=abcM.filter(id=>!stPag((cx.mens||{})[id])||rec[m+':'+id]),okM=abcM.filter(id=>stPag((cx.mens||{})[id])&&!rec[m+':'+id]);
    // quem acabou de ser marcado fica no mesmo lugar (com PAGO) até sair da tela ou trocar de mês
    h+=devM.map(linM).join('')+(mensal.length&&!devM.some(id=>!stPag((cx.mens||{})[id]))?'<div class="sub" style="padding:6px 0">✅ Todo mundo pagou.</div>':'');
    h+='</div>';
    if(okM.length)h+=`<details class="cx-pagos" data-ui="cxPagos"${UI.cxPagos?' open':''}><summary>✅ ${okM.length} pago${okM.length>1?'s':''}</summary><div class="list">${okM.map(linM).join('')}</div></details>`;
    h+='</div>'}
  {const pelsV=pels.filter(([,p])=>!PA(p)||precoDP(p)>0);
  if(!EV()||pelsV.length){h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>${EV()?'Pagamentos dos eventos':'Diárias e eventos'}</h3><span class="sub">${EV()?'por atleta':precoD(m)>0?BRL(precoD(m))+' por jogo':'sem cobrança'}</span></div>`;
  let any=false;
  for(const[pid,p] of pelsV){const ds=jogaram(p).filter(id=>pagaEm(p,id));if(!ds.length)continue;any=true;const falta=aberto(p)?0:ds.filter(id=>valorDe(p,id)>0&&!stPag((p.diarias||{})[id])).length;
    const pd=precoDP(p),dif=p.precoDiaria!=null&&pd!==precoD(m);
    if(!(pd>0)){h+=`<div class="row between" style="margin-top:10px;gap:6px"><span class="sub"><b style="font-weight:700">Pelada de ${dShort(p.data)}</b> · sem cobrança</span>${A?`<button class="btn sm" data-act="preco-pel" data-p="${pid}" aria-label="Valor da diária nesta pelada">R$ ✎</button>`:''}</div>`;continue}
    h+=`<div class="row between" style="margin-top:10px;gap:6px"><span class="sub"><b style="font-weight:700">${p.extra?'Evento extra':EV()?'Evento':'Pelada'} de ${dShort(p.data)}</b>${PA(p)?` · <b class="num" style="color:var(--pitch)">${BRL(pd)}</b>`:''}${dif&&!PA(p)?` · <b class="num" style="color:var(--pitch)">${BRL(pd)}</b>`:''}</span><div class="row" style="gap:4px">${A?`<button class="btn sm" data-act="preco-pel" data-p="${pid}" aria-label="Valor e descontos desta pelada">R$ ✎</button>`:''}${A&&falta?`<button class="btn sm" data-act="diarias-todas" data-p="${pid}">Todos pagos</button>`:''}</div></div><div class="list">`;
    if(aberto(p))h+=`<div class="sub" style="margin:4px 0">Dividindo <b class="num">${BRL(p.dividir)}</b> entre os confirmados. O valor fecha quando a pelada for encerrada${A?` ou quando você tocar em <b>Fechar divisão</b>`:''}.</div>${A?`<button class="btn sm" data-act="fechar-div" data-p="${pid}">Fechar divisão agora · ${BRL(pd)} por atleta</button>`:''}`;
    for(const id of ds){const x=(p.diarias||{})[id],st=stPag(x),vj=valorDe(p,id),dd=descDe(p,id),sb=[st?notaValor(st,vj):'',!st&&dd&&!dd.isento?descTxt(dd)+(vj>0?' · '+BRL(vj):''):'',st&&st.obs?esc(st.obs):''].filter(Boolean).join(' · ');
      h+=`<div class="item"><div class="grow"><div class="name">${esc(nm(id))}</div>${sb?`<div class="sub">${sb}</div>`:''}</div>${!st&&!(vj>0)?(A?`<button class="paid isento" data-act="pel-desc" data-p="${pid}" aria-label="Mudar quanto ${esc(nm(id))} paga">ISENTO ✎</button>`:'<span class="paid isento">ISENTO</span>'):aberto(p)&&!st?`<span class="sub num">~${BRL(vj)}</span>`:botaoPag(x,'pagou-d',`data-p="${pid}" data-j="${id}"`,A)}</div>`}
    h+='</div>'}
  if(!any)h+=EV()?'<div class="empty">Ninguém confirmado ainda.</div>':'<div class="empty">Nenhum diarista jogou neste mês.</div>';
  h+='</div>'}}
  // cobranças extras (churrasco, camisa, evento…)
  {const X=extrasDe(m);h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Cobranças extras</h3>${A?`<button class="btn sm primary" data-act="x-nova" data-m="${m}">+ Nova</button>`:''}</div>`;
    if(!X.length)h+=`<div class="empty">Ex.: churrasco, camisa nova, evento extra. Quem estiver na lista vê a cobrança no app.</div>`;
    for(const[xid,x] of X){const ids=(x.quem||[]).filter(id=>S.jog[id]).sort((a,b)=>nm(a).localeCompare(nm(b))),pg=ids.filter(id=>stPag((x.pag||{})[id])).length,falta=ids.length-pg;
      h+=`<div class="row between" style="margin-top:10px;gap:6px"><span class="sub"><b style="font-weight:700">${esc(x.nome)}</b> · <b class="num">${BRL(x.v)}</b> por pessoa${x.d?' · '+dShort(x.d):''} · <span class="num">${pg}/${ids.length}</span></span>${A?`<div class="row" style="gap:4px">${(x.campos||[]).length?`<button class="btn sm" data-act="xr-ver" data-m="${m}" data-x="${xid}">📋 Respostas</button>`:''}${falta?`<button class="btn sm" data-act="x-todos" data-m="${m}" data-x="${xid}">Todos pagos</button>`:''}<button class="btn sm" data-act="x-editar" data-m="${m}" data-x="${xid}" aria-label="Editar cobrança">✎</button></div>`:''}</div><div class="list">`;
      if(A&&(x.campos||[]).length){const rs=resumoCampos(m+'~'+xid,x,ids);if(rs)h+=`<div class="sub xr-res">${rs}</div>`}
      for(const id of ids){const v0=(x.pag||{})[id],st=stPag(v0),sb=[notaValor(st,Number(x.v)),st&&st.obs?esc(st.obs):'',A?respLinha(m+'~'+xid,id):''].filter(Boolean).join(' · ');h+=`<div class="item"><div class="grow"><div class="name">${esc(nm(id))}</div>${sb?`<div class="sub">${sb}</div>`:''}</div>${botaoPag(v0,'pagou-x',`data-m="${m}" data-x="${xid}" data-j="${id}"`,A)}</div>`}
      if(!ids.length)h+='<div class="empty">Ninguém na lista.</div>';
      h+='</div>'}
    h+='</div>'}
  // ajustes de saldo (com motivo)
  {const L=mov.filter(x=>x.tipo==='aj');if(L.length){h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Ajustes de saldo</h3><span class="sub num">${sinal(aj)}</span></div><div class="list">`;
    L.forEach(x=>{h+=`<div class="item"><span class="cx-dt num">${dBR(x.d)||'—'}</span><div class="grow"><div class="name">${esc(x.obs)}</div>${x.por?`<div class="sub">por ${esc(nm(x.por))}</div>`:''}</div><b class="num" style="color:${x.v<0?'var(--red)':'var(--pitch)'}">${sinal(x.v)}</b>${A?`${UI.delArm===x.id?`<button class="btn sm excluir" data-act="aj-del" data-m="${m}" data-id="${x.id}">Excluir</button>`:`<button class="btn sm" data-act="aj-del" data-m="${m}" data-id="${x.id}" aria-label="Apagar ajuste">✕</button>`}`:''}</div>`});
    h+='</div></div>'}}
  // lançamentos avulsos
  const av=mov.filter(x=>x.av);
  h+=`<div class="panel" style="margin-top:12px"><div class="panel-h"><h3>Outras entradas e saídas</h3></div><div class="list">`;
  const nEv=Object.fromEntries(eventosMes(m));av.forEach(x=>{h+=`<div class="item"><span class="cx-dt num">${dBR(x.d)||'—'}</span><div class="grow"><div class="name">${esc(x.cat)}</div>${x.grupo&&nEv[x.grupo]?`<div class="sub">${esc(nEv[x.grupo])}</div>`:''}</div><b class="num" style="color:${x.tipo==='sai'?'var(--red)':'var(--pitch)'}">${x.tipo==='sai'?'−':'+'} ${BRL(x.v)}</b>${A?`${UI.delArm===x.id?`<button class="btn sm excluir" data-act="del-lanc" data-m="${m}" data-t="${x.tipo}" data-id="${x.id}">Excluir</button>`:`<button class="btn sm" data-act="del-lanc" data-m="${m}" data-t="${x.tipo}" data-id="${x.id}" aria-label="Apagar lançamento">✕</button>`}`:''}</div>`});
  if(!av.length)h+='<div class="empty">Nada lançado. Ex.: aluguel do campo, bola, colete, patrocínio.</div>';
  h+='</div>';
  if(A){const EVs=eventosMes(m);h+=`<div class="stack" style="margin-top:10px;gap:8px"><div class="row" style="flex-wrap:nowrap"><input type="text" id="desp-d" placeholder="Descrição (bola, água, carnes…)" class="grow"><input type="number" id="desp-v" placeholder="R$" inputmode="decimal" style="width:90px"></div>
    ${EVs.length?`<label class="field"><span>Referente a</span><select id="desp-ref"><option value="">Despesa geral do mês</option>${EVs.map(([k,n])=>`<option value="${k}" ${UI.despRef===k?'selected':''}>${esc(n)}</option>`).join('')}</select></label>`:''}
    <div class="lado"><button class="btn" data-act="add-lanc" data-t="ent" data-m="${m}">+ Entrada</button><button class="btn primary" data-act="add-lanc" data-t="sai" data-m="${m}">− Saída</button></div></div>`}
  h+='</div>';
  // extrato
  if(mov.length){h+=`<details class="panel cx-ext" style="margin-top:12px" data-ui="cxExt"${UI.cxExt?' open':''}><summary><div class="panel-h" style="margin:0"><h3>Extrato do mês</h3><span class="sub num">${mov.length} lançamento${mov.length>1?'s':''} ▾</span></div></summary><div class="list">`;
    mov.forEach(x=>{h+=`<div class="item cx-ex"><span class="cx-dt num">${dBR(x.d)||'—'}</span><div class="grow"><div class="name">${x.tipo==='aj'?'⚖️ Ajuste de saldo':x.quem?esc(nm(x.quem)):esc(x.cat)}</div>${x.tipo==='aj'?`<div class="sub">${esc(x.obs)}</div>`:x.quem?`<div class="sub">${esc(x.cat)}${x.obs?' · '+esc(x.obs):''}</div>`:''}</div>${x.tipo==='isento'?'<span class="paid isento">ISENTO</span>':x.tipo==='aj'?`<b class="num" style="color:${x.v<0?'var(--red)':'var(--pitch)'}">${sinal(x.v)}</b>`:`<b class="num" style="color:${x.tipo==='sai'?'var(--red)':'var(--pitch)'}">${x.tipo==='sai'?'−':'+'} ${BRL(x.v)}</b>`}</div>`});
    h+=`</div></details>`}
  return h;
}
/* ---------- Pix automático: o que o jogador logado deve ---------- */
function minhasPendencias(){return pendenciasDe(meuJogador())}
function pendenciasDe(jid){if(!jid||!CX())return[];const out=[],m=mesAtual();
  const lim0=iso(new Date(Date.now()-62*864e5)).slice(0,7);
  for(const mx of Object.keys(S.caixa).filter(k=>k>=lim0&&k<=m).sort())for(const[xid,x] of extrasDe(mx))if(x.v>0&&(x.quem||[]).includes(jid)&&!stPag((x.pag||{})[jid]))out.push({tipo:'x',ref:mx+'~'+xid,jid,v:Number(x.v),desc:x.nome,venc:x.venc||x.d});
  if(EV()){const lim=iso(new Date(Date.now()-62*864e5));for(const[pid,p] of Object.entries(S.pel))if(p.data>=lim&&!aberto(p)&&jogaram(p).includes(jid)&&valorDe(p,jid)>0&&!stPag((p.diarias||{})[jid]))out.push({tipo:'d',ref:pid,jid,v:valorDe(p,jid),desc:'Evento de '+dShort(p.data),venc:p.data});return out}
  if(J(jid).tipo==='mensalista'&&precoM(m)>0&&!stPag(((S.caixa[m]||{}).mens||{})[jid]))out.push({tipo:'m',ref:m,jid,v:precoM(m),desc:'Mensalidade de '+MESES[Number(m.slice(5))-1].toLowerCase(),venc:m+'-'+pad(Number(cfg().vencMens)||10)});
  const lim=iso(new Date(Date.now()-62*864e5));
  for(const[pid,p] of Object.entries(S.pel))if((p.status==='encerrada'||p.extra||(convOk(p,pid,jid)))&&p.data>=lim&&jogaram(p).includes(jid)&&pagaEm(p,jid)&&!aberto(p)&&valorDe(p,jid)>0&&!stPag((p.diarias||{})[jid]))out.push({tipo:'d',ref:pid,jid,v:valorDe(p,jid),desc:(p.extra?'Evento extra de ':'Diária da pelada de ')+dShort(p.data),venc:p.data,ate:p.status!=='encerrada'?prazoPag(p,pid,jid):null});
  return out}
const TAXA_MP=.0099;function taxaApp(c){c=c||cfg();return c.mpTaxaApp!=null?Number(c.mpTaxaApp):.01}function taxaTotal(c){return TAXA_MP+taxaApp(c)}
function pct(x){return(Math.round(x*10000)/100).toLocaleString('pt-BR')+'%'}function taxasTxt(c){return`${pct(taxaTotal(c))} por pagamento`}
function mpOn(){return!!cfg().mpConectadoEm}
const semAc=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
// palpite do dono pelo nome da conta do Mercado Pago (o administrador confirma)
function donoSugerido(){const c=cfg();if(!c.mpConta||!c.mpConta.nome||c.mpDonoJid!=null)return'';const n=semAc(c.mpConta.nome),p=n.split(/\s+/);
  const ok=ativos().filter(id=>{const a=semAc(J(id).nome);return a&&(a===n||(p.length>1&&a.startsWith(p[0]+' ')&&a.includes(p[p.length-1])))});return ok.length===1?ok[0]:''}
/* dono da conta do Mercado Pago que recebe: não pode pagar por Pix para si mesmo */
function donoJid(){const j=cfg().mpDonoJid;return j&&S.jog[j]?j:null}
function ehDono(jid){return!!jid&&jid===donoJid()}
function pagarDono(x){const dt=iso(new Date());gravarPag(x.tipo,x.ref,x.jid,{s:'pago',d:dt,v:x.v,obs:'Dono da conta (sem Pix)'});toast(nm(x.jid)+': marcado como pago.')}
/* ---------- campos das cobranças extras (ex.: tamanho da camisa): cada jogador escolhe o seu ----------
   respostas em respExtras/{uid} ({"mês~id": {j, c:{campo: opção}}}) */
const TIPOS_CAMPO={esc:{n:'Tamanho',e:'👕',d:'Cada um escolhe uma das opções'}};
const TAM_PADRAO=['PP','P','M','G','GG','GGG'];
let unsubResp=null;
function ouvirResp(){if(unsubResp){try{unsubResp()}catch(e){}unsubResp=null}if(!db||demo)return;
  if(isAdmin)unsubResp=db.collection('respExtras').onSnapshot(snap=>{const m={};snap.docs.forEach(x=>m[x.id]=x.data());S.resp=withPending('respExtras',m);renderDados()},e=>console.warn(e));
  else unsubResp=db.doc('respExtras/'+myId).onSnapshot(snap=>{S.resp={...(S.resp||{})};if(snap.exists)S.resp[myId]=snap.data();else delete S.resp[myId];renderDados()},e=>console.warn(e))}
const uidEu=()=>myId||'demo';
function extraDe(ref){const[m,xid]=String(ref).split('~');return((S.caixa[m]||{}).extras||{})[xid]||null}
function respInfo(ref,jid){for(const[uid,d] of Object.entries(S.resp||{})){const r=d&&d[ref];if(r&&r.j===jid)return{uid,c:r.c||{}}}return{uid:null,c:{}}}
const obrig=c=>c.obr!=null?!!c.obr:c.t==='esc';
const vazioCampo=v=>v==null||v===''||(typeof v==='object'&&!v.nome);
function camposFalta(ref,jid){const x=extraDe(ref);if(!x||!(x.campos||[]).length)return[];const r=respInfo(ref,jid).c;return x.campos.filter(c=>obrig(c)&&vazioCampo(r[c.id]))}
const valCampo=(c,v)=>vazioCampo(v)?'':String(v);
function respLinha(ref,jid){const x=extraDe(ref);if(!x||!(x.campos||[]).length)return'';const r=respInfo(ref,jid).c;
  const f=x.campos.filter(c=>obrig(c)&&vazioCampo(r[c.id]));return f.length?`<span class="xr-falta">📝 falta: ${f.map(c=>esc(c.n)).join(', ')}</span>`:x.campos.map(c=>esc(valCampo(c,r[c.id]))).filter(Boolean).join(' · ')}
// linha do jogador no aviso de pagamento: o que falta preencher ou o que ele escolheu
function linhaCampos(x){if(x.tipo!=='x')return'';const e=extraDe(x.ref);if(!e||!(e.campos||[]).length)return'';const f=camposFalta(x.ref,x.jid);
  return`<span class="pag-s xr-l" style="display:block">${f.length?`📝 Falta escolher: <b>${f.map(c=>esc(c.n)).join(', ')}</b>`:`📝 ${respLinha(x.ref,x.jid)||'preenchido'} · <button class="xr-ed" data-act="xr-abrir" data-r="${esc(x.ref)}" data-j="${x.jid}">editar</button>`}</span>`}
// cobranças já pagas (ou sem Pix) em que o jogador ainda não preencheu os campos
function painelForms(){const j=meuJogador();if(!j||!CX())return'';const m=mesAtual(),lim0=iso(new Date(Date.now()-62*864e5)).slice(0,7),out=[];const pend=new Set(minhasPendencias().map(x=>x.ref));
  for(const mx of Object.keys(S.caixa).filter(k=>k>=lim0&&k<=m).sort())for(const[xid,x] of extrasDe(mx)){const ref=mx+'~'+xid;if((x.quem||[]).includes(j)&&!pend.has(ref)&&camposFalta(ref,j).length)out.push({ref,x})}
  if(!out.length)return'';
  return`<div class="pag-alerta"><div class="pag-h"><span class="pag-ic">📝</span><b class="grow">Falta escolher</b></div>${out.map(({ref,x})=>`<div class="pag-it"><span class="grow name">${esc(x.nome)}<span class="pag-s" style="display:block">${camposFalta(ref,j).map(c=>esc(c.n)).join(', ')}</span></span><button class="btn sm pag-bt" data-act="xr-abrir" data-r="${esc(ref)}" data-j="${j}">Escolher</button></div>`).join('')}</div>`}
function sheetResp(ref,jid){const x=extraDe(ref);if(!x)return;UI.xr={ref,jid,v:{...respInfo(ref,jid).c}};desenhaResp()}
function desenhaResp(){const R=UI.xr,x=R&&extraDe(R.ref);if(!x)return;const paga=x.v>0&&!stPag((x.pag||{})[R.jid]);
  openSheet(x.nome,`<div class="stack"><p class="sub" style="margin:0">Escolha para o administrador saber o que é seu.${paga&&mpOn()?' Depois disso o Pix é liberado.':''}</p>
    ${(x.campos||[]).filter(c=>TIPOS_CAMPO[c.t]).map(c=>{const v=R.v[c.id],lab=`<span>${TIPOS_CAMPO[c.t].e} ${esc(c.n)}${obrig(c)?'':' <i class="opc">opcional</i>'}</span>`;
      return`<div class="field">${lab}<div class="pick xr-ops">${(c.op||[]).map(o=>`<button type="button" data-act="xr-op" data-c="${c.id}" data-v="${esc(o)}" aria-pressed="${v===o}">${esc(o)}</button>`).join('')}</div></div>`}).join('')}
    <button class="btn primary block btn-grande" data-act="xr-salvar">Salvar</button></div>`)}
function xrLer(){}
// resumo para o administrador: contagem de cada opção e quantos faltam
function resumoCampos(ref,x,ids){const L=[];for(const c of(x.campos||[])){if(c.t!=='esc')continue;const n={};ids.forEach(id=>{const v=respInfo(ref,id).c[c.id];if(!vazioCampo(v))n[v]=(n[v]||0)+1});
    const t=(c.op||[]).filter(o=>n[o]).map(o=>`${esc(o)} <b class="num">${n[o]}</b>`);if(t.length)L.push(`${esc(c.n)}: ${t.join(' · ')}`)}
  const f=ids.filter(id=>camposFalta(ref,id).length).length;if(f)L.push(`<span class="xr-falta">${f} ainda não escolhe${f>1?'ram':'u'}</span>`);
  return L.join('<br>')}
function textoRespostas(ref,x,ids){const out=[`*${x.nome}*`,''];ids.forEach(id=>{const r=respInfo(ref,id).c;out.push(`• ${nm(id)}: ${(x.campos||[]).map(c=>valCampo(c,r[c.id])||'—').join(' · ')}`)});
  for(const c of(x.campos||[]))if(c.t==='esc'){const n={};ids.forEach(id=>{const v=respInfo(ref,id).c[c.id];if(!vazioCampo(v))n[v]=(n[v]||0)+1});out.push('',`*${c.n}*: `+((c.op||[]).filter(o=>n[o]).map(o=>`${o} ${n[o]}`).join(' · ')||'—'))}
  return out.join('\n')}
// PDF das respostas de uma cobrança extra: resumo por opção (para o fornecedor) e tabela com cada pessoa
function pdfRespostas(m,xid){const x=((S.caixa[m]||{}).extras||{})[xid];if(!x)return null;const ref=m+'~'+xid,c=cfg(),C=x.campos||[];
  const ids=(x.quem||[]).filter(id=>S.jog[id]).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const P=pdfNovo(),W=P.W,M=P.M,LW=W-2*M,VERDE='#1B6B3A',CLARO='#EEF3EF',CINZA='#6B746F';
  const secao=t=>{P.cabe(60);P.y+=22;P.ret(M,P.y-11,3,14,{fill:VERDE});P.txt(t,M+9,P.y,{sz:11.5,b:true,cor:VERDE});P.y+=8};
  P.pagina();
  P.ret(M,P.y,LW,56,{fill:VERDE});P.txt(String(x.nome||'Cobrança').toUpperCase(),M+14,P.y+24,{sz:17,b:true,cor:'#FFFFFF',w:LW-28});
  const pg=ids.filter(id=>stPag((x.pag||{})[id])).length;
  P.txt(`${c.nome} · ${BRL(x.v)} por pessoa${x.venc?' · vence '+dBR(x.venc):''} · ${pg} de ${ids.length} pagos`,M+14,P.y+42,{sz:9.5,cor:'#DDEEE2',w:LW-28});P.y+=60;
  // resumo de cada campo de escolha
  for(const cp of C.filter(k=>k.t==='esc')){const n={};ids.forEach(id=>{const v=respInfo(ref,id).c[cp.id];if(!vazioCampo(v))n[v]=(n[v]||0)+1});
    secao(('TOTAL POR '+cp.n).toUpperCase());const ops=(cp.op||[]),bw=Math.min(70,(LW-(ops.length-1)*6)/Math.max(1,ops.length));let xx=M;
    ops.forEach(o=>{P.ret(xx,P.y,bw,40,{fill:n[o]?'#FFF7DB':CLARO,stroke:n[o]?'#E9C84A':'#D5DBD7'});P.txt(o,xx+bw/2,P.y+14,{sz:9,b:true,al:'c',cor:CINZA});P.txt(String(n[o]||0),xx+bw/2,P.y+32,{sz:15,b:true,al:'c'});xx+=bw+6});P.y+=40;
    const falta=ids.length-sum(Object.values(n));P.y+=14;P.txt(`Total: ${sum(Object.values(n))}${falta?` · ${falta} ainda não escolheram`:''}`,M,P.y,{sz:9,cor:falta?'#B23A2E':CINZA})}
  // tabela de pessoas
  secao('QUEM PEDIU O QUÊ');
  const cols=[['Nome',0],...C.map(k=>[k.n,80]),['Pagamento',80]];
  const fixo=sum(cols.map(k=>k[1])),xs=[];let x0=M;cols.forEach(k=>{const w=k[1]||Math.max(90,LW-fixo);xs.push([x0,w]);x0+=w});
  const RH=18,cab=()=>{P.ret(M,P.y,LW,RH,{fill:VERDE});cols.forEach((k,i)=>P.txt(k[0],xs[i][0]+5,P.y+12.5,{sz:8.5,b:true,cor:'#FFFFFF',w:xs[i][1]-8}));P.y+=RH};
  cab();
  ids.forEach((id,k)=>{if(!P.cabe(RH))cab();const r=respInfo(ref,id).c,pago=stPag((x.pag||{})[id]);P.ret(M,P.y,LW,RH,{fill:k%2?CLARO:'#FFFFFF'});
    P.txt(nm(id),xs[0][0]+5,P.y+12.5,{sz:9,w:xs[0][1]-8});
    C.forEach((cp,i)=>{const v=r[cp.id],t=vazioCampo(v)?'-':String(v);P.txt(t,xs[i+1][0]+5,P.y+12.5,{sz:9,b:cp.t==='esc'&&!vazioCampo(v),w:xs[i+1][1]-8,cor:vazioCampo(v)&&obrig(cp)?'#B23A2E':undefined})});
    const L=xs[xs.length-1];P.txt(pago?'Pago':'Em aberto',L[0]+5,P.y+12.5,{sz:9,b:pago,cor:pago?VERDE:'#B23A2E'});P.y+=RH});
  return P.fim()}
function sheetRespostas(m,xid){const x=((S.caixa[m]||{}).extras||{})[xid];if(!x)return;const ref=m+'~'+xid,ids=(x.quem||[]).filter(id=>S.jog[id]).sort((a,b)=>nm(a).localeCompare(nm(b)));
  const txt=textoRespostas(ref,x,ids);
  openSheet('Respostas · '+x.nome,`<div class="stack"><div class="sub">${resumoCampos(ref,x,ids)||'Ninguém respondeu ainda.'}</div>
    <div class="list">${ids.map(id=>{const{uid,c:r}=respInfo(ref,id);return`<div class="item" style="align-items:flex-start"><div class="grow"><div class="name">${esc(nm(id))}</div><div class="sub">${(x.campos||[]).map(c=>{const v=r[c.id];if(vazioCampo(v))return obrig(c)?`${esc(c.n)}: <span class="xr-falta">—</span>`:`${esc(c.n)}: —`;
      return`${esc(c.n)}: <b>${esc(v)}</b>`}).join(' · ')}</div></div></div>`}).join('')}</div>
    <button class="btn warn block" data-act="xr-pdf" data-m="${m}" data-x="${xid}">📄 Baixar em PDF</button>
    <a class="btn block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Abrir lista no WhatsApp</a>
    <button class="btn block" data-act="xr-copiar" data-m="${m}" data-x="${xid}">Copiar lista</button>
    <p class="sub" style="margin:0">Só os administradores veem as respostas.</p></div>`)}
function painelMeusPag(){const L=minhasPendencias();if(!L.length)return'';const c=cfg(),auto=mpOn(),tot=L.reduce((a,x)=>a+x.v,0);
  const dono=auto&&ehDono(L[0].jid);
  const bt=x=>x.tipo==='x'&&camposFalta(x.ref,x.jid).length?`<button class="btn sm pag-bt" data-act="xr-abrir" data-r="${esc(x.ref)}" data-j="${x.jid}">Escolher</button>`:dono?`<div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn sm pag-bt" data-act="pix-pagar" data-t="${x.tipo}" data-r="${esc(x.ref)}" data-j="${x.jid}">Pix</button>${ADM()?`<button class="btn sm" data-act="dono-pago" data-t="${x.tipo}" data-r="${esc(x.ref)}">Marcar pago</button>`:''}</div>`:auto?`<button class="btn sm pag-bt" data-act="pix-pagar" data-t="${x.tipo}" data-r="${esc(x.ref)}" data-j="${x.jid}">Pagar com Pix</button>`:'';
  return`<div class="pag-alerta"><div class="pag-h"><span class="pag-ic">💰</span><b class="grow">Você tem ${BRL(tot)} para pagar</b></div>
    ${L.map(x=>`<div class="pag-it"><span class="grow name">${esc(x.desc)}${linhaCampos(x)}${x.ate?`<span class="pag-s" style="display:block;font-weight:700">⏳ pague até ${pad(new Date(x.ate).getHours())}:${pad(new Date(x.ate).getMinutes())} ou a vaga vai para o próximo</span>`:x.venc?`<span class="pag-s" style="display:block;font-weight:500">${x.venc<iso(new Date())?'⚠️ venceu '+dBR(x.venc):x.venc===iso(new Date())?'vence hoje':'vence '+dBR(x.venc)}</span>`:''}</span><span class="num">${BRL(x.v)}</span>${bt(x)}</div>`).join('')}
    <div class="pag-s" style="margin-top:6px">${dono?`A conta do Mercado Pago que recebe é <b>sua</b>: o Pix tem que sair de <b>outra conta</b> (outro CPF). ${ADM()?'Ou marque como pago e acerte no caixa.':'Ou peça ao administrador para marcar como pago.'}`:auto?'Confirmado na hora, sem comprovante.':ADM()?'O pagamento pelo app ainda não foi ligado. Para ligar, vá em <b>Ajustes ⚙️ → Conectar Mercado Pago</b>.':'O pagamento pelo app ainda não foi ligado. Avise o administrador.'}</div></div>`}
function sheetNaHora(){const m=mesAtual(),ids=ativos().sort((a,b)=>nm(a).localeCompare(nm(b))),L=ids.map(id=>[id,pendenciasDe(id)]).filter(([,x])=>x.length);
  openSheet('Cobrar na hora',`<div class="stack"><p class="sub" style="margin:0">Escolha quem vai pagar. Abre um QR Code só dele e o Caixa marca PAGO sozinho quando o Pix cair.</p>
    <div class="list">${L.map(([id,x])=>x.map(y=>`<button class="item" style="width:100%;text-align:left;background:none;border:0;border-bottom:1px solid var(--line)" data-act="nahora" data-t="${y.tipo}" data-r="${esc(y.ref)}" data-j="${id}"><div class="grow"><div class="name">${esc(nm(id))}</div><div class="sub">${esc(y.desc)}</div></div><b class="num">${BRL(y.v)}</b></button>`).join('')).join('')||'<div class="empty">Ninguém devendo agora. 🙌</div>'}</div></div>`)}
function pixPago(x){if(!x)return false;if(x.tipo==='x'){const[mx,xid]=x.ref.split('~'),e=((S.caixa[mx]||{}).extras||{})[xid];return!!(e&&stPag((e.pag||{})[x.jid]))}if(x.tipo==='m')return!!stPag(((S.caixa[x.ref]||{}).mens||{})[x.jid]);const p=S.pel[x.ref];return!!(p&&stPag((p.diarias||{})[x.jid]))}
async function sheetPix(x){UI.pixAberto=x;openSheet('Pagar com Pix','<div class="empty">Gerando o Pix…</div>');
  let d;try{d=demo?{valor:cfg().pixRepassa!==false?Math.ceil(x.v/(1-taxaTotal())*100)/100:x.v,base:x.v,qr:'00020126580014br.gov.bcb.pix0136demo-pelada-fc5204000053039865802BR5925PELOTA FC DEMO6009RECIFE62070503***6304ABCD',qr64:'',link:'',demo:true}:await window.pixCriar({tipo:x.tipo,ref:x.ref,jid:x.jid})}
  catch(e){const b=document.getElementById('sheet-body');if(b)b.innerHTML=`<div class="stack"><div class="banner due" style="display:block">${esc(e.message||'Não deu para gerar o Pix agora.')}</div><button class="btn block" data-act="close">Fechar</button></div>`;return}
  UI.pixDado=d;const b=document.getElementById('sheet-body');if(!b||UI.pixAberto!==x)return;
  const outro=x.jid!==meuJogador();
  b.innerHTML=`<div class="stack pix"><div class="pix-v">${outro?`<div class="name" style="font-size:20px">${esc(nm(x.jid))}</div>`:''}<span class="sub">${esc(x.desc)}</span><b class="num">${BRL(d.valor)}</b>${d.valor!==d.base?`<span class="sub">inclui ${BRL(d.valor-d.base)} da taxa do Pix</span>`:''}</div>
    ${d.qr64?`<img class="pix-qr" src="data:image/png;base64,${d.qr64}" alt="QR Code do Pix">`:d.qr&&window.qrSVG?`<div class="pix-qr">${window.qrSVG(d.qr)}</div>`:`<div class="pix-qr pix-qr-demo">QR Code${d.demo?'<br><small>(demonstração)</small>':''}</div>`}
    <button class="btn primary block" data-act="pix-copiar">Copiar código Pix (copia e cola)</button>
    <textarea id="pix-cod" class="num" rows="3" readonly>${esc(d.qr)}</textarea>
    ${d.link?`<a class="btn block" href="${esc(d.link)}" target="_blank" rel="noopener">Abrir no Mercado Pago</a>`:''}
    <div class="pix-st"><span class="pix-dot"></span>Aguardando o pagamento. Esta tela muda sozinha quando o Pix cair.</div>
    ${d.demo?`<button class="btn sm block" data-act="pix-demo-pagar">Simular pagamento (demonstração)</button>`:''}
    <p class="sub" style="margin:0">${outro?`Mostre esta tela para ${esc(nm(x.jid))}: no app do banco, Pix → <b>ler QR Code</b>. Quando o Pix cair, o Caixa marca PAGO sozinho.`:'Abra o app do seu banco, escolha Pix → Pix copia e cola (ou ler QR Code) e confirme.'} O código vale por 24 horas.</p></div>`}
function pixConfirmado(){const b=document.getElementById('sheet-body');if(!b)return;const x=UI.pixAberto;UI.pixAberto=null;UI.pixDado=null;
  b.innerHTML=`<div class="stack pix-ok"><div class="pix-ok-ic">✓</div><h3 style="text-align:center">Pagamento confirmado!</h3><p class="sub" style="text-align:center;margin:0">${x.jid!==meuJogador()?esc(nm(x.jid))+' · ':''}${esc(x.desc)} está paga. Valeu! 💪</p><button class="btn primary block" data-act="close">Fechar</button></div>`}
function sheetAntesMP(){openSheet('Antes de conectar',`<div class="stack small"><p style="margin:0">A conta do Mercado Pago que você vai conectar é a que <b>recebe</b> os pagamentos da pelada. Ela precisa:</p>
  <ol style="margin:0;padding-left:20px;display:grid;gap:6px">
  <li>Ser de alguém <b>maior de 18 anos</b>. Conta de menor não pode receber pagamentos.</li>
  <li>Ter a <b>identidade confirmada</b> no Mercado Pago (documento e selfie).</li>
  <li>Ter uma <b>chave Pix cadastrada</b> no Mercado Pago.</li>
  <li>Estar no modo <b>"Uso pessoal e vendas"</b> (o Mercado Pago pergunta ao abrir a conta ou ao cobrar pela primeira vez).</li></ol>
  <div class="banner" style="display:block;margin:0"><b>Importante:</b> o Mercado Pago entra direto com a conta que já estiver aberta neste aparelho, sem perguntar. Se a conta que vai receber for de outra pessoa, saia do Mercado Pago antes (no site ou no app do Mercado Pago) ou conecte por outro celular. Depois de conectar, o app mostra o nome da conta para você conferir.</div>
  <p style="margin:0"><b>Atenção:</b> o dono da conta não paga por Pix para ela mesma (o Mercado Pago recusa pagamento para o mesmo CPF). A parte dele é marcada como paga no Caixa.</p>
  <button class="btn primary block" data-act="mp-conectar">Entendi, conectar</button><button class="btn block" data-act="cfg">Voltar</button></div>`)}
/* depois de voltar do Mercado Pago: confirmar se a conta conectada é a certa */
function sheetConfirmaMP(){const c=cfg(),m=c.mpConta;openSheet('Confira a conta conectada',`<div class="stack small">
  <p style="margin:0">Os pagamentos por Pix da pelada vão cair nesta conta do Mercado Pago:</p>
  <div class="panel" style="padding:12px 14px">${m?`<div style="font-size:17px"><b>${esc(m.nome||'—')}</b></div>${m.doc?`<div class="sub">${m.tipoDoc||'CPF'} <span class="num">${esc(m.doc)}</span></div>`:''}`:'<div class="sub">Buscando os dados da conta… Se não aparecer, confira depois em Ajustes.</div>'}</div>
  <p style="margin:0" class="sub">O Mercado Pago usa a conta que já estava aberta neste aparelho. Se não for a conta certa, troque agora.</p>
  <button class="btn primary block" data-act="mp-ok">Sim, é essa conta</button>
  <button class="btn block" data-act="mp-trocar">Não, conectar outra conta</button></div>`)}
/* notas fiscais da comissão de 1% (emitidas pela empresa do app no CPF/CNPJ de quem recebe) */
function sheetNotasMP(){const R=UI.notasMP;const rs=v=>'R$ '+Number(v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  openSheet('Notas fiscais da comissão',`<div class="stack small">
  <p style="margin:0">O Pelota FC fica com <b>1% de cada Pix</b> que cai na conta do Mercado Pago da pelada. Todo mês, a empresa do app emite uma nota fiscal desse valor no CPF ou CNPJ do dono da conta. Ela aparece aqui para você baixar.</p>
  ${!R||R.carregando?'<p class="sub" style="margin:0">Buscando as notas…</p>':R.erro?`<div class="banner" style="margin:0">${esc(R.erro)}</div>`:!R.notas.length?'<p class="sub" style="margin:0">Nenhuma nota ainda. A primeira sai no dia 1º do mês seguinte ao primeiro Pix pelo app.</p>':
  `<div class="stack" style="gap:8px">${R.notas.map(n=>{const[a,m]=n.mes.split('-');return`<div class="panel row between" style="padding:10px 12px;flex-wrap:nowrap"><div><b>${MESES[Number(m)-1]} de ${a}</b><div class="sub">${rs(n.valor)}${n.teste?' · teste, sem valor fiscal':''}</div></div><button type="button" class="btn sm primary" data-act="mp-nota-pdf" data-v="${esc(n.mes)}">Baixar PDF</button></div>`}).join('')}</div>`}
  <p class="sub" style="margin:0">Cada nota tem uma chave de acesso e um QR Code no PDF para conferir no site oficial (nfse.gov.br).</p>
  <button class="btn block" data-act="cfg">Voltar</button></div>`)}
function abrirNotasMP(){UI.notasMP={carregando:true};sheetNotasMP();(window.notasComissao?window.notasComissao('listar'):Promise.reject(new Error('Indisponível.'))).then(r=>{UI.notasMP={notas:r.notas||[]}},e=>{UI.notasMP={erro:e.message||'Não deu certo.'}}).then(()=>{if(document.querySelector('[data-act="mp-nota-pdf"]')||document.getElementById('sheet-body'))sheetNotasMP()})}
function sheetTrocarMP(){openSheet('Conectar outra conta',`<div class="stack small">
  <p style="margin:0">A conta foi desconectada. Para conectar outra:</p>
  <ol style="margin:0;padding-left:20px;display:grid;gap:6px">
  <li>Abra o <b>Mercado Pago</b> neste aparelho (site ou app) e toque em <b>Sair</b> da conta que entrou.</li>
  <li>Volte aqui e toque em <b>Conectar outra conta</b>. Agora o Mercado Pago vai pedir e-mail e senha: entre com a conta que vai receber.</li></ol>
  <p style="margin:0" class="sub">Se ele continuar entrando na conta errada, conecte por outro celular ou por uma janela anônima no computador.</p>
  <a class="btn block" href="https://www.mercadopago.com.br/" target="_blank" rel="noopener">Abrir o Mercado Pago</a>
  <button class="btn primary block" data-act="mp-conectar">Conectar outra conta</button>
  <button class="btn block" data-act="cfg">Voltar aos ajustes</button></div>`)}
function sheetTrocaConta(){const m=cfg().mpConta;openSheet('Trocar de conta',`<div class="stack small">
  <p style="margin:0">${m&&m.nome?`A conta de <b>${esc(m.nome)}</b> vai ser desconectada`:'A conta atual vai ser desconectada'} e o Mercado Pago vai abrir para entrar com a nova conta que vai receber os pagamentos da pelada.</p>
  <p style="margin:0" class="sub">Faça isso no celular de quem vai receber. Se o Mercado Pago entrar direto numa conta, na volta o app mostra o nome para você conferir.</p>
  <button class="btn primary block" data-act="mp-trocar-ja">Trocar agora</button>
  <button class="btn block" data-act="cfg">Cancelar</button></div>`)}
function sheetComoMP(){const c=cfg();openSheet('Como funciona o Pix automático',`<div class="stack small">
  <ol style="margin:0;padding-left:20px;display:grid;gap:6px">
  <li>Toque em <b>Conectar Mercado Pago</b>. Vai abrir a página do Mercado Pago.</li>
  <li>Entre com a conta que vai <b>receber</b> o dinheiro da pelada e toque em <b>Permitir</b>. Você volta para o app sozinho.</li>
  <li>Marque <b>Ligar Pix automático</b> e salve os ajustes.</li></ol>
  <p style="margin:0">A partir daí cada jogador vê <b>Pagar com Pix</b> no app. Quando o Pix cai, o Caixa marca <b>PAGO</b> na hora, sem comprovante.</p>
  <p style="margin:0">Taxa do Pix: ${taxasTxt(c)}. Ela sai do valor recebido. Se preferir, marque <b>Quem paga cobre a taxa</b> e a pelada recebe o valor cheio.</p>
  <p style="margin:0"><b>Requisitos da conta:</b> dono maior de 18 anos, identidade confirmada, chave Pix cadastrada e conta em "Uso pessoal e vendas".</p>
  <p style="margin:0"><b>Importante:</b> quem conectar a conta é o <b>dono</b> dela. O dono não paga por Pix (o Mercado Pago não deixa pagar para si mesmo): a parte dele aparece com o botão <b>Marcar como pago</b>.</p>
  <p class="sub" style="margin:0">O app só consegue <b>criar cobranças</b> para a sua conta; ninguém consegue tirar dinheiro dela. Dá para desconectar quando quiser. A conta precisa estar com a identidade confirmada no Mercado Pago.</p>
  <button class="btn block" data-act="cfg">Voltar aos ajustes</button></div>`)}
/* cobrança extra: churrasco, camisa, evento… (fica em caixa/{mês}.extras) */
function xcRedesenha(){const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetExtra();const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc}
function sheetExtra(){const X=UI.xc;if(!X)return;const e=X.xid?(((S.caixa[X.m]||{}).extras||{})[X.xid]||{}):{};
  if(!X.campos)X.campos=(e.campos||[]).map(c=>{const o={id:c.id,t:c.t,n:c.n,obr:obrig(c)};if(c.op)o.op=[...c.op];return o});
  const ids=ativos().sort((a,b)=>nm(a).localeCompare(nm(b))),sel=new Set(X.sel),at=atual(),conf=at?(()=>{const l=lista(at[1],at[0]);return[...l.escalados,...l.gks]})():[];
  openSheet(X.xid?'Editar cobrança':'Nova cobrança',`<div class="stack">
    <label class="field"><span>O que é</span><input type="text" id="xc-nome" maxlength="60" value="${esc(X.nome??e.nome??'')}" placeholder="Ex.: Churrasco de fim de ano, camisa nova"></label>
    <div class="grid2"><label class="field"><span>Valor por pessoa (R$)</span><input type="number" id="xc-v" inputmode="decimal" min="0" step="0.01" value="${X.v??e.v??''}"></label><label class="field"><span>Vence em</span><input type="date" id="xc-venc" value="${X.venc??e.venc??e.d??dataLanc(X.m)}"></label></div>
    <input type="hidden" id="xc-d" value="${X.d??e.d??dataLanc(X.m)}">
    <div class="field"><span>Cada um escolhe <i class="opc">opcional</i></span>
      ${X.campos.map((c,i)=>`<div class="xc-campo"><span class="xc-ce">👕</span><div class="grow stack" style="gap:4px"><input type="text" data-xcc="n" data-i="${i}" maxlength="30" value="${esc(c.n)}" aria-label="Nome do campo"><input type="text" data-xcc="op" data-i="${i}" value="${esc((c.op||[]).join(', '))}" aria-label="Opções separadas por vírgula"><span class="sub">Opções separadas por vírgula</span><label class="row sub" style="gap:6px"><input type="checkbox" data-xcc="obr" data-i="${i}" ${obrig(c)?'checked':''}> Obrigatório (só paga depois de escolher)</label></div><button type="button" class="btn sm" data-act="xc-campo-del" data-i="${i}" aria-label="Tirar este campo">✕</button></div>`).join('')}
      <div class="pick"><button type="button" data-act="xc-campo-add" data-v="esc">+ 👕 Tamanho</button></div>
      <p class="sub" style="margin:4px 0 0">Ex.: tamanho da camisa. Cada um escolhe o seu no app. Se for obrigatório, só dá para pagar pelo Pix depois de escolher.</p></div>
    <div class="field"><span>Quem paga <b class="num">${sel.size}</b></span><div class="pick"><button type="button" data-act="xc-quick" data-v="todos">Todos</button>${conf.length?`<button type="button" data-act="xc-quick" data-v="conf">Confirmados ${dShort(at[1].data)}</button>`:''}${EV()?'':`<button type="button" data-act="xc-quick" data-v="mensal">Mensalistas</button>`}<button type="button" data-act="xc-quick" data-v="ninguem">Ninguém</button></div></div>
    <div class="list xc-list">${ids.map(id=>`<label class="item" style="cursor:pointer"><input type="checkbox" data-act="xc-sel" data-j="${id}" ${sel.has(id)?'checked':''}><div class="grow name">${esc(nm(id))}</div></label>`).join('')}</div>
    <button class="btn primary block" data-act="xc-salvar">${X.xid?'Salvar':'Criar cobrança'}</button>
    ${X.xid?`<button class="btn danger block" data-act="xc-apagar">Apagar cobrança</button>`:''}
    <p class="sub" style="margin:0">Cada pessoa da lista vê a cobrança no app${mpOn()?' e pode pagar com Pix':''}. Entra no saldo do mês quando for paga.</p></div>`);
  UI.xc.conf=conf}
function xcLer(){const X=UI.xc;if(!X)return;const g=id=>document.getElementById(id);
  document.querySelectorAll('[data-xcc]').forEach(i=>{const c=(X.campos||[])[Number(i.dataset.i)];if(!c)return;if(i.dataset.xcc==='n')c.n=i.value;else if(i.dataset.xcc==='obr')c.obr=i.checked;else c.op=i.value.split(',').map(t=>t.trim()).filter(Boolean)});if(g('xc-venc'))X.venc=g('xc-venc').value;if(g('xc-nome'))X.nome=g('xc-nome').value;if(g('xc-v'))X.v=g('xc-v').value;if(g('xc-d'))X.d=g('xc-d').value}
/* lista "quem paga" + total (com e sem a taxa do Pix). act: prefixo das ações (npd = formulário, ds = folha) */
function htmlQuemPaga(ids,map,base,act,conf){conf=conf||new Set();const t=taxaTotal(),vv=id=>{const d=map[id];return d&&d.isento?0:d&&Number(d.v)>0?Number(d.v):Math.round((base||0)*(1-(Number(d&&d.pct)||0))*100)/100};
  const pag=ids.filter(id=>vv(id)>0&&conf.has(id)),tot=pag.reduce((a,id)=>a+vv(id),0),comTaxa=pag.reduce((a,id)=>a+Math.ceil(vv(id)/(1-t)*100)/100,0);
  return`<div class="qp">${ids.map(id=>{const d=map[id]||{},k=d.isento?'isento':d.v!=null?'v':d.pct==.25?'25':d.pct==.5?'50':'cheio',x=vv(id);
    return`<div class="qp-row"><span class="qp-n">${conf.has(id)?'✓ ':''}${esc(nm(id))}</span><select data-act="${act}-sel" data-j="${id}" aria-label="Quanto ${esc(nm(id))} paga">${[['cheio','Paga'],['25','−25%'],['50','−50%'],['isento','Não paga'],['v','Outro valor']].map(([v,tx])=>`<option value="${v}" ${k===v?'selected':''}>${tx}</option>`).join('')}</select>${k==='v'?`<input type="number" inputmode="decimal" min="0" step="0.01" data-act="${act}-v" data-j="${id}" value="${d.v}" aria-label="Valor de ${esc(nm(id))}">`:`<b class="num${x>0?'':' qp-0'}">${x>0?BRL(x):'—'}</b>`}</div>`}).join('')||'<div class="empty">Ninguém no elenco ainda.</div>'}</div>
    ${conf.size?`<div class="qp-tot"><span><b>Total dos confirmados</b> · ${pag.length} pagando</span><b class="num">${BRL(tot)}</b>
      <span class="sub">Pelada paga a taxa (${pct(t)}): você recebe</span><b class="num">${BRL(tot*(1-t))}</b>
      <span class="sub">Atleta paga a taxa: eles pagam ${BRL(comTaxa)}, você recebe</span><b class="num">${BRL(tot)}</b></div>`:''}`}
/* quem paga quanto numa pelada: descontos, isenções e valor combinado */
function sheetDescontos(){const D=UI.dsc;if(!D)return;const p=S.pel[D.pid];if(!p)return;const pa=PA(p),conf=new Set(jogaram(p));
  const ids=ativos().filter(id=>pa||J(id).tipo==='diarista').sort((a,b)=>(conf.has(b)-conf.has(a))||nm(a).localeCompare(nm(b)));
  openSheet('Quem paga',`<div class="stack"><p class="sub" style="margin:0">Valor por atleta: <b class="num">${BRL(precoDP(p))}</b>. Toque em quem tem desconto ou não paga. ✓ = confirmado.</p>
    ${htmlQuemPaga(ids,D.map,precoDP(p),'ds',conf)}<button class="btn primary block" data-act="ds-salvar">Salvar</button></div>`)}
function sheetPag(kind,key,id,m){const c=cfg(),xe=kind==='x'?(((S.caixa[key.split('~')[0]]||{}).extras||{})[key.split('~')[1]]||{}):null,src=kind==='m'?((S.caixa[key]||{}).mens||{}):kind==='x'?(xe.pag||{}):((S.pel[key]||{}).diarias||{}),st=stPag(src[id])||{},padrao=kind==='m'?precoM(key):kind==='x'?Number(xe.v)||0:valorDe(S.pel[key],id);
  const dl=st.d||dataLanc(m||mesAtual());
  openSheet(nm(id),`<div class="stack"><div class="sub" style="margin-top:-6px">${kind==='m'?'Mensalidade de '+MESES[Number(key.slice(5))-1]:kind==='x'?esc(xe.nome||'Cobrança extra'):(EV()?'Pagamento do evento':'Diária da pelada de '+dShort(S.pel[key].data))}</div>
    <div class="grid2"><label class="field"><span>Data</span><input type="date" id="pg-data" value="${dl}"></label><label class="field"><span>Valor (R$)</span><input type="number" id="pg-valor" inputmode="decimal" value="${st.v??padrao}"></label></div>
    <div><div class="sub" style="margin-bottom:6px">Valor cheio: <b class="num">${BRL(padrao)}</b></div><div class="seg pg-pct">${[[1,'Cheio'],[.75,'25% off'],[.5,'50% off']].map(([f,t])=>`<button type="button" data-act="pg-pct" data-v="${Math.round(padrao*f*100)/100}" aria-pressed="${Number(st.v??padrao)===Math.round(padrao*f*100)/100}">${t}</button>`).join('')}</div></div>
    <label class="field"><span>Observação <i class="opc">opcional</i></span><input type="text" id="pg-obs" value="${esc(st.obs||'')}" placeholder="Ex.: desconto pra trazer diarista, ajuda, lesão…"></label>
    ${!st.s&&(Number(st.v??padrao)>0)?`<button class="btn block" data-act="nahora" data-t="${kind}" data-r="${esc(key)}" data-j="${id}">📱 Cobrar agora com QR Code</button>`:''}
    <button class="btn primary block" data-act="pag-set" data-k="${kind}" data-key="${key}" data-j="${id}" data-v="pago">Marcar como pago</button>
    <button class="btn block pag-isento" data-act="pag-set" data-k="${kind}" data-key="${key}" data-j="${id}" data-v="isento">Isentar de pagamento</button>
    ${st.s?`<button class="btn danger block" data-act="pag-set" data-k="${kind}" data-key="${key}" data-j="${id}" data-v="deve">Voltar para "deve"</button>`:''}
    <p class="sub" style="margin:0">Desconto: escolha acima ou digite o valor. Isento (não paga nada) fica anotado no extrato e na prestação de contas, mas não entra no saldo.</p></div>`)}
function gravarPag(kind,key,id,val){const at=kind==='x'?((((S.caixa[key.split('~')[0]]||{}).extras||{})[key.split('~')[1]]||{}).pag||{})[id]:kind==='m'?((S.caixa[key]||{}).mens||{})[id]:((S.pel[key]||{}).diarias||{})[id];if(pagoPorPix(at)){toast('Pago por Pix pelo app: não dá para alterar. Para devolver, lance uma saída.');return}if(kind==='x'){const[mx,xid]=key.split('~'),e=((S.caixa[mx]||{}).extras||{})[xid];if(e)gravarExtra(mx,xid,{...e,pag:{...(e.pag||{}),[id]:val}});return}if(kind==='m'){const cx=S.caixa[key]||{mens:{},desp:[]};put('caixa/'+key,{...cx,mens:{...(cx.mens||{}),[id]:val}})}else patch('peladas/'+key,{diarias:{[id]:val}})}
/* ---------- folhas (sheets) ---------- */
function openSheet(title,body,foot=''){
  // mesma folha já aberta: troca só o conteúdo (sem animar de novo nem pular a rolagem)
  const cur=document.querySelector('#sheet .sheet');if(cur&&cur.getAttribute('aria-label')===title){const sb=cur.querySelector('#sheet-body');if(sb){while(sb.nextSibling)sb.nextSibling.remove();sb.innerHTML=body;if(foot)sb.insertAdjacentHTML('afterend',foot);return}}
  const hAnt=cur?cur.offsetHeight:0;
  document.getElementById('sheet').innerHTML=`<div class="scrim${cur?' troca':''}" data-act="close-bg"><div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-grab" aria-hidden="true"></div><div class="sheet-h"><h2>${esc(title)}</h2><button class="iconbtn" data-act="close" aria-label="Fechar">✕</button></div><div id="sheet-body">${body}</div>${foot}</div></div>`;
  // janela que abre no lugar de outra (ex.: Ajustes → Enviar escudo): não sobe de novo e começa na mesma altura,
  // salvo se o conteúdo for muito menor (como o alinharJanela do Turma em Dia)
  if(hAnt){const nv=document.querySelector('#sheet .sheet');if(nv){const h=nv.offsetHeight;if(h<hAnt&&h>hAnt*.55)nv.style.minHeight=hAnt+'px'}}
}
function closeSheet(){UI.supAberto=false;if(UI.trocaPend){UI.trocaPend=null;UI.sel=null;setTimeout(render,0)}document.getElementById('sheet').innerHTML='';F=null;UI.rasc=null;UI.ed=null;UI.mt=null;UI.xc=null}
let F=null;

// "Cobrar no app": quem deve e tem conta recebe só a própria cobrança; aqui o administrador vê quantos são
function paraCobrar(){const com=comContaSet(),d=ativos().filter(j=>pendenciasDe(j).some(x=>!x.ate));return{no:d.filter(j=>com.has(j)),fora:d.filter(j=>!com.has(j))}}
function botaoCobrarApp(ctx){const{no,fora}=paraCobrar(),av=ctx.aviso&&S.avisos[ctx.aviso],ult=(S.cob||{}).t||0,ja=Date.now()-ult<12*36e5||!!(av&&ctx.key&&(av.app||{})[ctx.key]);
  const nota=(no.length?`No app, cada um recebe <b>só a própria cobrança</b>, em particular e sem o nome dos outros: ${esc(no.map(nm).join(', '))}.`:'Ninguém com conta no app está devendo.')+(fora.length?` Sem conta no app, cobre pelo WhatsApp: ${esc(fora.map(nm).join(', '))}.`:'');
  return{btn:no.length?`<button class="btn primary block env-app" data-act="cobrar-app"${ctx.aviso?` data-a="${ctx.aviso}" data-key="${ctx.key}"`:''}${ja?' data-ja="1"':''}>${ja?`Cobrar no app de novo<span class="ja-app">✓ Já cobrado${ult&&Date.now()-ult<12*36e5?' '+quandoTxt(ult):''}</span>`:`Cobrar no app só quem deve (${no.length})`}</button>`:'',nota}}
function sheetMsg(tipo,ctx={}){
  const cob=tipo==='pagamento'&&ADM()?botaoCobrarApp(ctx):null;
  const text=msg(tipo,ctx);
  const titulo=tipo==='convite'?'Convite':tipo==='cobrarvoto'?'Cobrar votação':tipo==='javotaram'?'Quem já votou':tipo==='prestacao'?'Prestação de contas':tipo==='campeonato'?'Relatório do campeonato':tipo==='outro'?(ctx.titulo||'Outra mensagem'):AVISOS[tipo]?.n||'Mensagem';
  const livre=tipo==='outro'&&!ctx.titulo;
  const tel=ctx.jid&&J(ctx.jid).tel?String(J(ctx.jid).tel).replace(/\D/g,''):'';
  const fone=tel?(tel.length<=11?'55'+tel:tel):'';
  MSG_ORIG=text;
  openSheet(titulo,`${livre?`<label class="field"><span>Título</span><input type="text" id="msg-titulo" maxlength="60" placeholder="Ex.: Camisas novas"></label><label class="field" style="margin-top:8px"><span>Mensagem</span></label>`:`${ctx.oa&&S.avisos[ctx.oa]?(()=>{const av=S.avisos[ctx.oa];return`<div class="msg-qdo"><label class="field"><span>Toca toda</span><select data-act-ch="av-dia" data-a="${ctx.oa}">${DIAS.map((n,i)=>`<option value="${i}"${Number(av.dia)===i?' selected':''}>${n}</option>`).join('')}</select></label><label class="field"><span>Às</span><input type="time" data-act-ch="av-hora" data-a="${ctx.oa}" value="${esc(av.hora||'09:00')}"></label></div>`})():''}
    <div class="row between" style="margin-bottom:6px;gap:6px"><span class="sub">${cob?'Texto para o WhatsApp':'Toque no texto para mudar'}</span><button class="btn sm" data-act="msg-reset">Restaurar texto</button></div>`}
    ${['convocacao','cobrar','lista'].includes(tipo)&&!atual()&&!livre?'<div class="banner" style="margin-bottom:8px"><span>Ainda não tem pelada marcada. Marque a pelada para a mensagem levar os links de ✅ Vou e ❌ Não vou.</span></div>':''}
    <textarea id="msg-text" rows="${livre?8:14}" class="num" aria-label="Texto da mensagem, editável"${livre?' placeholder="Escreva aqui o que quiser mandar para a galera."':''}>${esc(text)}</textarea>
    ${tipo==='prestacao'?`<button class="btn warn block" style="margin-top:10px" data-act="prest-pdf" data-m="${ctx.mes||mesAtual()}">📄 Baixar em PDF</button>`:''}
    ${tipo==='campeonato'&&ctx.pel?`<button class="btn warn block" style="margin-top:10px" data-act="camp-pdf" data-d="${ctx.pel.data}" data-p="${pidOf(ctx.pel)}">📄 Baixar em PDF</button>`:''}
    ${tipo==='convocacao'&&atual()?`<button class="btn warn block" style="margin-top:10px" data-act="convoc-arte" data-p="${atual()[0]}">🎨 Gerar arte de convocação</button>`:''}
    <div class="stack" style="margin-top:12px">
      ${cob?`<p class="sub" style="margin:0">${cob.nota}</p>${cob.btn}`:ADM()?(()=>{const av=ctx.aviso&&S.avisos[ctx.aviso],ja=!!ctx.rep||(av&&jaNoApp({a:av,key:ctx.key,when:new Date(ctx.key+'T'+(av.hora||'09:00'))}));
        return`<button class="btn primary block env-app" data-act="enviar-app" data-titulo="${esc(titulo)}"${ctx.aviso?` data-a="${ctx.aviso}" data-key="${ctx.key}"`:''}${ja?' data-ja="1"':''}>${ja?'Enviar no app de novo<span class="ja-app">✓ Já enviado pelo app</span>':'Enviar no app para todos'}</button>`})():''}
      <a class="btn block" id="wa-link" target="_blank" rel="noopener" href="https://wa.me/${fone}?text=${encodeURIComponent(ctx.titulo&&tipo==='outro'?'*'+ctx.titulo+'*\n\n'+text:text)}">Abrir no WhatsApp${fone?' (direto para '+esc(nm(ctx.jid))+')':''}</a>
      <button class="btn block" data-act="copy">Copiar mensagem</button>
      ${ctx.aviso?`<button class="btn warn block" data-act="aviso-feito" data-a="${ctx.aviso}" data-key="${ctx.key}">Já mandei · excluir o alerta</button>`:''}
      ${ctx.rep?`<button class="btn warn block" data-act="rep-feito" data-p="${ctx.rep.p}" data-k="${ctx.rep.k}">Já mandei · excluir o alerta</button>`:''}
      ${livre&&ADM()?`<button class="btn block" data-act="outro-agenda">📅 Repetir toda semana (Agenda)</button>`:''}
      <p class="sub" style="margin:0">${cob?'O WhatsApp leva o texto daqui, com o nome de todos que devem. Você escolhe para quem mandar.':'"Enviar no app" chega como notificação para cada jogador. O WhatsApp é opcional: abre com o texto daqui, e você escolhe o grupo.'}</p></div>`);
}
/* Suporte do Pelota FC: o administrador libera por 24 horas; tudo o que o suporte fizer fica registrado */
function supLiberado(){const su=(GRUPO&&GRUPO.suporte)||{};return(su.ate||0)>Date.now()?su:null}
function supAtuando(){const su=supLiberado(),n=GRUPO&&GRUPO.suporteNaPelada;return!!(su&&n&&n>(su.em||0))}
// tarja discreta no topo da pelada (só para o administrador): suporte liberado/atuando ou resposta nova do Pelota FC
function tagSuporte(){if(demo||SUP||!isAdmin)return'';const su=supLiberado(),nova=window.duvidaNaoLida&&window.duvidaNaoLida(GID);if(!su&&!nova)return'';
  return`<button type="button" class="sup-tag" data-act="sup-painel">🛟 ${nova?'O Pelota FC respondeu sua dúvida':supAtuando()?'Suporte técnico atuando agora':'Suporte técnico liberado até '+esc(horaPedido(su.ate).slice(-5))}</button>`}
// nos Ajustes: uma linha que abre o suporte
function painelSuporte(){const n=(window.minhasDuvidas?window.minhasDuvidas(GID):[]).filter(d=>d.status==='aberto').length;
  return`<button type="button" class="panel sup-linha" data-act="sup-painel"><span>🛟 <b>Suporte do Pelota FC</b><span class="sub" style="display:block">Tirar uma dúvida ou pedir ajuda${n?` · ${n} em aberto`:''}</span></span><span aria-hidden="true">›</span></button>`}
function sheetSuporteAdm(){UI.supAberto=true;const su=supLiberado(),D=window.minhasDuvidas?window.minhasDuvidas(GID):[];
  D.filter(d=>(d.respostas||[]).some(r=>r.de==='dono'&&r.em>(d.lidoGrupo||0))).forEach(d=>window.suporteDuvida('lido',{id:d.id}).catch(()=>{}));
  const hora=ms=>horaPedido(ms);
  openSheet('Suporte do Pelota FC',`<div class="stack">
    ${su?`<div class="sup-box">${supAtuando()?'<b>O suporte técnico está atuando nesta pelada agora.</b>':'<b>Suporte técnico liberado</b>'} até ${esc(hora(su.ate))}.<button class="btn sm danger" style="margin-top:8px" data-act="sup-encerrar">Encerrar o suporte agora</button></div>`:''}
    <label class="field"><span>Qual é a sua dúvida?</span><textarea id="duv-texto" rows="4" maxlength="1000" placeholder="Ex.: não estou conseguindo cadastrar um jogador novo."></textarea></label>
    <label class="field"><span>Seu WhatsApp <i class="opc">para o Pelota FC falar com você</i></span><input type="tel" id="duv-tel" inputmode="tel" value="${esc(window.meuWhats?window.meuWhats():'')}" placeholder="(81) 99999-9999"></label>
    <button class="btn primary block" data-act="duv-enviar">Enviar para o Pelota FC</button>
    ${D.length?`<h3 style="margin:8px 0 0">Suas dúvidas</h3>${D.map(d=>`<div class="duv-item"><div class="row" style="justify-content:space-between;gap:8px;flex-wrap:nowrap"><span class="small">${esc(hora(d.em))}</span><span class="chip">${d.status==='aberto'?'Em aberto':'Resolvida'}</span></div>
      <div class="duv-msg duv-grupo">${esc(d.texto)}</div>${(d.respostas||[]).map(r=>`<div class="duv-msg ${r.de==='dono'?'duv-dono':'duv-grupo'}">${esc(r.texto)}<span>${r.de==='dono'?'Pelota FC':'Você'} · ${esc(hora(r.em))}</span></div>`).join('')}
      ${d.status==='aberto'&&(d.respostas||[]).some(r=>r.de==='dono')?`<div class="row" style="gap:6px;flex-wrap:nowrap;margin-top:6px"><input type="text" id="duv-r-${d.id}" placeholder="Responder…" style="flex:1;min-width:0"><button class="btn sm" data-act="duv-resp" data-v="${d.id}">Enviar</button></div>`:''}</div>`).join('')}`:''}
    <button class="btn sm" style="align-self:flex-start" data-act="sup-log">Ver as visitas do suporte</button></div>`)}
function bannerPedidoSuporte(){if(demo||SUP||!isAdmin||!GRUPO||!window.pedidoSuporte||!window.pedidoSuporte(GRUPO))return'';
  return`<div class="alerta-sup"><span class="ic">🛟</span><div class="grow"><b>O suporte do Pelota FC pediu acesso</b><span>Acesso por 24 horas, para te ajudar.</span>
    <div class="row" style="gap:8px;margin-top:10px"><button class="btn sm sup-sim" data-act="sup-aceitar">Liberar por 24 horas</button><button class="btn sm sup-nao" data-act="sup-recusar">Agora não</button></div></div></div>`}
async function sheetLogSuporte(){openSheet('Visitas do suporte','<p class="sub">Carregando…</p>');let L=[];try{L=await window.suporteAdmin('log')}catch(e){toast('Não consegui carregar agora.');return}
  const nomeOp={entrou:'🛟 Acessou a pelada',saiu:'↩️ Encerrou visita',marcou:'📅 Marcou pelada'};
  openSheet('Visitas do suporte',(L.length?`<div class="list">${L.map(x=>`<div class="item"><div class="grow"><div class="name">${esc(x.texto||nomeOp[x.acao]||x.acao)}</div><div class="sub">${esc(horaPedido(x.em))}</div></div></div>`).join('')}</div>`:'<div class="empty">Nenhuma visita do suporte nos últimos 7 dias.</div>')+'<p class="sub" style="margin-top:10px">Cada registro some sozinho depois de 7 dias.</p>')}
/* Passar o grupo para outra pessoa (só o dono): ela precisa já ser administradora. O dono anterior continua administrador. */
function nomeMembro(u){const m=(S.membros||{})[u];const j=S.pres[u]&&S.jog[S.pres[u].jogador];return(j&&(j.apelido||j.nome))||(m&&(m.apelido||m.nome))||'Sem nome'}
function painelPassarDono(){const outros=((GRUPO&&GRUPO.admins)||[]).filter(u=>u!==myId);
  return`<details class="panel times-nomes" style="margin-top:14px"><summary><b>Passar o grupo para outra pessoa</b><span class="sub">você é o dono</span></summary>
    <div class="sub" style="margin:6px 0 8px">O novo dono passa a ser o responsável pelo grupo: só ele pode apagar o grupo ou passá-lo adiante. Você continua como administrador.</div>
    ${outros.length?`<label class="field"><span>Novo dono</span><select id="novo-dono"><option value="">Escolha um administrador…</option>${outros.map(u=>`<option value="${u}">${esc(nomeMembro(u))}</option>`).join('')}</select></label>
    <button class="btn block" style="margin-top:8px" data-act="passar-dono">Passar o grupo</button>`:'<div class="sub">Primeiro torne a pessoa <b>administradora</b> (em Administradores, logo acima). Depois ela aparece aqui.</div>'}</details>`}
function sheetCfg(){
  const c=cfg();F={restr:(c.restr||[]).slice(),golSorteio:!!c.golSorteio};
  openSheet('Ajustes da pelada',`<div class="stack">
    <label class="field"><span>Nome da pelada</span><input type="text" id="c-nome" value="${esc(c.nome)}"></label>
    ${campoUFCidade('c',c.cidade||(c.uf?'':'Recife'),c.uf||'PE')}
    <div class="grid2"><label class="field"><span>Dia fixo</span><select id="c-dia">${DIAS.map((d,i)=>`<option value="${i}" ${c.dia==i?'selected':''}>${d}</option>`).join('')}</select></label>
    <label class="field"><span>Início</span><input type="time" id="c-hora" value="${esc(c.hora)}"></label></div>
    <label class="field"><span>Término</span><input type="time" id="c-fim" value="${esc(horaFimDe(null))}"></label>
    <div class="field"><span>Tipo de pelada</span><select id="c-tipo"><option value="fixa" ${c.evento?'':'selected'}>Fixa (toda semana, com mensalistas e diaristas)</option><option value="evento" ${c.evento?'selected':''}>Evento livre (datas livres, sem mensalistas)</option></select></div>
    <label class="row"><input type="checkbox" id="c-caixa" ${CX()?'checked':''}> Usar o Caixa (mensalidades, diárias e cobranças extras). Desligar só esconde: nada é apagado.</label>
    <label class="field"><span>Local padrão</span>${selLocais('c-localid',c.localId,'Sem local padrão')}</label>
    <button class="btn sm" data-act="locais">Gerenciar locais</button>
    <label class="field"><span>Vagas na pelada (jogadores de linha)</span><input type="number" id="c-vagas" min="2" max="60" inputmode="numeric" value="${vagasCfg()}"></label>
    <div class="sub" style="margin-top:-6px">Os primeiros a confirmar ficam com as vagas, mensalista ou não. Quem confirmar depois vai para a lista de espera. Goleiros ficam fora dessa conta.</div>
    <label class="field"><span>Formato padrão das peladas</span><select id="c-formato">${Object.entries(FORMATOS).map(([k,n])=>`<option value="${k}" ${(c.formato||'conv')===k?'selected':''}>${n}</option>`).join('')}</select></label>
    <label class="row" id="cfg-iv" style="gap:8px" ${['liga','ligamm'].includes(c.formato||'conv')?'':'hidden'}><input type="checkbox" id="c-idavolta" ${c.idaVolta?'checked':''}> Pontos corridos com ida e volta</label>
    <label class="field" id="cfg-nc" ${(c.formato||'conv')==='ligamm'?'':'hidden'}><span>Classificados p/ mata-mata</span><select id="c-nclass">${[2,4,8].map(n=>`<option value="${n}" ${Number(c.nClass||2)===n?'selected':''}>${n} (${n===2?'final':n===4?'semifinal':'quartas'})</option>`).join('')}</select></label>
    <label class="field"><span>Times no sorteio (padrão)</span><select id="c-times">${Array.from({length:MAX_TIMES-1},(_,i)=>i+2).map(n=>`<option ${c.times==n?'selected':''}>${n}</option>`).join('')}</select></label>
    <div class="grid2"><label class="field"><span>Mensalidade (R$)</span><input type="number" id="c-mensal" min="0" step="0.01" value="${c.mensal}"></label>
    <label class="field"><span>Diária (R$)</span><input type="number" id="c-diaria" min="0" step="0.01" value="${c.diaria}"></label></div>
    <label class="field"><span>Diarista que não paga em 30 min perde a vaga. E aí?</span><select id="c-convauto"><option value="0" ${c.convAuto?'':'selected'}>Os administradores escolhem o próximo</option><option value="1" ${c.convAuto?'selected':''}>Convocar o próximo da fila automaticamente</option></select></label>
    <label class="field"><span>Mensalidade vence todo dia</span><input type="number" id="c-vencmens" min="1" max="28" inputmode="numeric" value="${Number(c.vencMens)||10}"></label>
    <div class="panel stack mp-cfg"><div class="panel-h"><h3>💳 Pix automático</h3><span class="sub">Mercado Pago</span></div>
      <div class="sub">Cada jogador paga pelo app e o Caixa marca <b>PAGO</b> sozinho. O dinheiro cai na conta do Mercado Pago da pelada. Taxa do Pix: ${taxasTxt(c)}.</div>
      <div class="row between"><span class="small">${c.mpConectadoEm?`✅ Conta conectada em ${new Date(c.mpConectadoEm).toLocaleDateString('pt-BR')}`:'⚪ Nenhuma conta conectada'}</span>${c.mpConectadoEm?`<span class="row" style="gap:6px;flex-wrap:nowrap"><button type="button" class="btn sm" data-act="mp-trocar-conta">Trocar de conta</button><button type="button" class="btn sm" data-act="mp-desconectar">Desconectar</button></span>`:`<button type="button" class="btn sm" data-act="mp-como">Como funciona</button>`}</div>
      ${c.mpConectadoEm?`<div class="mp-conta">${c.mpConta?`<div class="small">Conta: <b>${esc(c.mpConta.nome||'—')}</b>${c.mpConta.doc?` · ${c.mpConta.tipoDoc||'CPF'} <span class="num">${esc(c.mpConta.doc)}</span>`:''}</div>`:'<div class="sub">Buscando os dados da conta…</div>'}
      <label class="field" style="margin-top:6px"><span>Quem é o dono desta conta no elenco?</span><select id="c-mpdono" data-act="mp-dono"><option value="">Ninguém do elenco</option>${ativos().sort((a,b)=>nm(a).localeCompare(nm(b))).map(id=>`<option value="${id}" ${(c.mpDonoJid||donoSugerido())===id?'selected':''}>${esc(nm(id))}${J(id).nome&&J(id).nome!==nm(id)?' ('+esc(J(id).nome)+')':''}</option>`).join('')}</select></label>
      <div class="sub">O dono não paga por Pix para a própria conta (o Mercado Pago recusa): ele recebe a cobrança como todo mundo e paga por outra conta ou marca como pago.</div>
</div>`:`<button type="button" class="btn primary block" data-act="mp-antes">Conectar Mercado Pago</button>`}
      <label class="row"><input type="checkbox" id="c-pixrepassa" ${c.pixRepassa!==false?'checked':''}> Quem paga cobre a taxa (${pct(taxaTotal(c))})</label></div>
    <label class="row"><input type="checkbox" id="c-nivelpub" ${c.nivelPublico?'checked':''}> Mostrar o nível da pelada (estrelas) para os jogadores</label>
    <label class="row"><input type="checkbox" id="c-mostraval" ${c.mostrarAval===false?'':'checked'}> Mostrar as avaliações dos jogadores (0 a 100) para todos. Mesmo ligado, só aparece depois da avaliação da galera.</label>
    <div class="panel"><h3 style="margin-bottom:6px">Escudo da pelada</h3><div class="row" style="gap:12px;flex-wrap:nowrap">
      <div style="width:64px;height:72px;flex:none;display:grid;place-items:center">${c.escudo?`<img src="${c.escudo}" alt="Escudo" style="max-width:64px;max-height:72px">`:`<div style="width:56px;height:64px;background:${corEscudo()};clip-path:polygon(50% 0,100% 12%,100% 58%,50% 100%,0 58%,0 12%);display:grid;place-items:center;color:#fff;font-family:var(--f-display);font-weight:800;font-size:20px">${esc(((c.nome||'P').split(/\s+/).filter(t=>t.length>2).slice(0,2).map(t=>t[0]).join('')||'P').toUpperCase())}</div>`}</div>
      <div class="grow"><div class="sub" style="margin-bottom:6px">Aparece nas artes dos destaques. ${c.escudo?'':'Sem imagem, o app usa um escudo com as iniciais.'} De preferência PNG com fundo transparente.</div>
      <div class="row" style="gap:6px"><button class="btn sm" data-act="escudo-info">${c.escudo?'Trocar escudo':'Enviar escudo'}</button>${c.escudo?'<button class="btn sm" data-act="escudo-rem">Remover</button>':''}</div></div></div></div>
    <div class="panel"><h3 style="margin-bottom:6px">Convite</h3><div class="sub">Link para a galera entrar na pelada</div><div class="num" style="font-weight:700;word-break:break-all;margin:4px 0">${esc(linkConvite())}</div><div class="sub">Código: <b>${esc((GRUPO||{}).codigo||'')}</b></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="msg" data-v="convite">Mensagem de convite</button><button class="btn sm" data-act="copiar-link">Copiar link</button><button class="btn sm" data-act="qr-pelada">QR Code</button></div></div>
    <div class="panel"><h3 style="margin-bottom:6px">Administradores</h3><div id="adm-list"></div></div>
    ${(()=>{const nt=(c.nomesTimes||[]).filter(x=>x&&String(x).trim()).length;return`<details class="panel times-nomes"><summary><b>Nomes dos times</b><span class="sub">${nt?`${nt} personalizado${nt>1?'s':''}`:'Time 1, Time 2…'}</span></summary>
      <div class="sub" style="margin:6px 0 8px">Se ninguém mudar, fica Time 1, Time 2, Time 3… Quer outro nome (ex.: Cobra, Lagartixa)? Escreva no quadrinho do time.</div>
      <div class="tn-grade">${CORES.map((co,i)=>`<label class="tn-item"><span class="tn-num num">${i+1}</span><input type="text" id="c-tn${i}" maxlength="24" placeholder="${nomePadrao(i)}" value="${esc((c.nomesTimes||[])[i]||'')}"></label>`).join('')}</div></details>`})()}
    <div class="panel"><h3 style="margin-bottom:4px">Avaliação pós-jogo</h3><div class="sub" style="margin-bottom:8px">Depois do término, a galera vota em segredo. Quando fecha, saem as notas, o craque e o pereba.</div>
      <div class="field"><span>Fica aberta por</span><div class="relogio">
        <div class="stepbox"><div class="step"><button type="button" data-act="jan" data-f="h" data-d="-1" aria-label="Menos uma hora">−</button><input type="number" id="c-jan-h" min="0" max="168" inputmode="numeric" value="${Math.floor(janelaH())}" aria-label="Horas"><button type="button" data-act="jan" data-f="h" data-d="1" aria-label="Mais uma hora">+</button></div><span class="lbl">horas</span></div>
        <div class="stepbox"><div class="step"><button type="button" data-act="jan" data-f="m" data-d="-15" aria-label="Menos 15 minutos">−</button><input type="number" id="c-jan-m" min="0" max="59" step="15" inputmode="numeric" value="${Math.round((janelaH()%1)*60)}" aria-label="Minutos"><button type="button" data-act="jan" data-f="m" data-d="15" aria-label="Mais 15 minutos">+</button></div><span class="lbl">minutos</span></div></div>
        <div class="sub" style="margin-top:6px">Conta a partir do término da pelada. Até 7 dias (168 horas).</div></div></div>
    <div class="panel"><h3 style="margin-bottom:4px">Goleiros</h3><div class="sub" style="margin-bottom:8px">O time é formado pelos jogadores de linha. Escolha se o goleiro entra no sorteio.</div>
      <div class="pick" id="gol-pick"><button type="button" data-act="gol-sorteio" data-v="0" aria-pressed="${!c.golSorteio}">Goleiro extra</button><button type="button" data-act="gol-sorteio" data-v="1" aria-pressed="${!!c.golSorteio}">Goleiro no sorteio</button></div>
      <div class="sub" id="gol-txt" style="margin-top:6px">${c.golSorteio?'Um goleiro fixo por time. Goleiro não ocupa vaga de linha.':'Os goleiros ficam fora do sorteio e jogam como extras.'}</div></div>
    <div class="panel"><h3 style="margin-bottom:4px">Regras do sorteio</h3><div class="sub" style="margin-bottom:8px">Ex.: dois irmãos que não podem cair juntos.</div><div id="restr"></div>
      <div class="grid2" style="margin-top:8px"><select id="r-a"><option value="">Jogador</option>${Object.keys(S.jog).map(id=>`<option value="${id}">${esc(nm(id))}</option>`).join('')}</select>
      <select id="r-b"><option value="">Jogador</option>${Object.keys(S.jog).map(id=>`<option value="${id}">${esc(nm(id))}</option>`).join('')}</select></div>
      <div class="row" style="margin-top:8px"><button class="btn sm" data-act="add-restr" data-v="separar">Separar</button><button class="btn sm" data-act="add-restr" data-v="juntar">Sempre juntos</button></div></div>
    <button class="btn primary block" data-act="save-cfg">Salvar ajustes</button>
    ${!demo&&!SUP&&GRUPO?painelSuporte():''}
    ${!demo&&!SUP&&GRUPO&&GRUPO.dono===myId?painelPassarDono():''}
    ${!demo&&!SUP&&GRUPO?(GRUPO.dono===myId?`<div class="panel" style="margin-top:14px"><h3 style="margin-bottom:4px">Apagar grupo</h3><div class="sub" style="margin-bottom:8px">Apaga a pelada inteira para todo mundo: elenco, peladas, caixa, avisos e notas. Não dá para desfazer.</div><button class="btn danger block" data-act="apagar-grupo">Apagar este grupo</button></div>`
      :`<div class="panel" style="margin-top:14px"><h3 style="margin-bottom:4px">Sair do grupo</h3><div class="sub" style="margin-bottom:8px">Só quem criou o grupo pode apagá-lo. Você pode sair dele, e ele some da sua lista.</div><button class="btn danger block" data-act="sair-grupo">Sair deste grupo</button></div>`):''}</div>`);
  renderRestr();renderAdmins();
}
function renderRestr(){const el=document.getElementById('restr');if(!el)return;
  el.innerHTML=F.restr.length?F.restr.map((r,i)=>`<div class="item"><div class="grow small">${textoRegra(r)}</div><button class="btn sm" data-act="del-restr" data-i="${i}" aria-label="Remover regra">✕</button></div>`).join(''):'<div class="sub">Nenhuma regra.</div>'}

function sheetJog(id){
  const j=id?(S.jog[id]?J(id):null):null;
  F=j?JSON.parse(JSON.stringify({...j,_id:id})):{nome:'',apelido:'',tel:'',pos:'MEI',pos2:'',tipo:'mensalista',conv:'',crit:{},_id:null};
  F._depois=!!(j&&j.semNota&&!j.critGalera);
  openSheet(id?'Editar jogador':'Novo jogador','<div id="jf"></div>');renderJogForm();
}
function renderJogForm(){
  const el=document.getElementById('jf');if(!el)return;
  const cr=critKey(F.pos);
  const ini=notaInicial(F);
  el.innerHTML=`<div class="stack">
    <div class="row" style="gap:12px;flex-wrap:nowrap"><div class="av bg-${F.pos}" style="width:64px;height:64px;font-size:24px;${fotoStyle(F.foto)}">${F.foto?'':esc(initials(F.apelido||F.nome||'?'))}</div>
      <div class="row" style="gap:6px"><label class="btn sm">${F.foto?'Trocar foto':'Adicionar foto'}<input type="file" accept="image/*" id="f-foto" class="vh"></label>${F.foto?'<button class="btn sm" data-act="f-foto-rem">Remover</button>':''}</div></div>
    <div class="dica-foto"><b>📸 Para a foto ficar boa</b><ul><li>De rosto, olhando para a câmera</li><li>Rosto no centro, do peito para cima</li><li>Lugar claro, sem luz atrás de você</li><li>Sem boné ou óculos escuros cobrindo o rosto</li></ul></div>
    <label class="field"><span>Nome</span><input type="text" id="f-nome" data-f="nome" value="${esc(F.nome)}" placeholder="Nome completo"></label>
    <div class="grid2"><label class="field"><span>Apelido</span><input type="text" id="f-apelido" data-f="apelido" value="${esc(F.apelido)}" placeholder="Como chamam no campo"></label>
    <label class="field"><span>WhatsApp</span><input type="tel" id="f-tel" data-f="tel" value="${esc(F.tel)}" placeholder="(81) 99999-9999"></label></div>
    <div class="field"><span>Posição principal</span><div class="pick">${Object.entries(POS).map(([k,n])=>`<button data-act="f-pos" data-v="${k}" aria-pressed="${F.pos===k}">${n}</button>`).join('')}</div></div>
    <label class="field"><span>Também joga de</span><select id="f-pos2" data-f="pos2"><option value="">Só na principal</option>${Object.entries(POS).filter(([k])=>k!==F.pos).map(([k,n])=>`<option value="${k}" ${F.pos2===k?'selected':''}>${n}</option>`).join('')}</select></label>
    ${EV()?'':`<div class="field"><span>Tipo</span><div class="pick"><button data-act="f-tipo" data-v="mensalista" aria-pressed="${F.tipo!=='diarista'}">Mensalista</button><button data-act="f-tipo" data-v="diarista" aria-pressed="${F.tipo==='diarista'}">Diarista</button></div></div>`}
    <label class="field"><span>Convidado por</span><select id="f-conv" data-f="conv"><option value="">—</option>${Object.keys(S.jog).filter(x=>x!==F._id).map(x=>`<option value="${x}" ${F.conv===x?'selected':''}>${esc(nm(x))}</option>`).join('')}</select></label>
    ${F.critGalera?'':`<div class="field"><span>Avaliação</span><div class="pick"><button data-act="f-depois" data-v="0" aria-pressed="${!F._depois}">Eu avalio agora</button><button data-act="f-depois" data-v="1" aria-pressed="${!!F._depois}">Avaliar depois</button></div></div>`}
    ${F._sug&&!F._id?`<div class="sug-nota">🌐 <b>Nota sugerida pelo Pelota: ${Math.round(F._sug.ovr)}</b><span>Calculada pelas outras ${F._sug.n>1?F._sug.n+' peladas':'pelada'} do jogador no app, já ajustada ao nível desta pelada. Dá para mudar nos itens abaixo.</span></div>`:''}
    ${F._depois&&!F.critGalera?`<div class="panel"><h3 style="margin-bottom:4px">Avaliação depois</h3><div class="sub">O jogador entra com nota neutra e a etiqueta SEM NOTA. Antes do sorteio, aparece um aviso para você avaliar ou pedir para a galera avaliar.</div></div>`:`<div class="panel"><div class="row between"><h3>Avaliação inicial</h3><span class="nota num">${ovr(ini)}</span></div>
      <div class="sub" style="margin:4px 0 6px">${F._id&&encerradas().length?'Base da nota. Depois de cada pelada, a nota se ajusta com as avaliações do jogo.':'Quem convidou dá de 1 a 5 em cada item. O peso de cada item muda conforme a posição. Depois de cada pelada, a nota se ajusta com as avaliações do jogo.'}</div>
      ${cr.map(([k,n,d])=>`<div class="crit"><span>${n}${PESOS[F.pos]?` <small class="crit-p">${Math.round(pesoDe(F.pos,k,cr.length)*100)}%</small>`:''}<small class="crit-d">${d}</small></span><div class="dots">${[1,2,3,4,5].map(v=>`<button data-act="f-crit" data-k="${k}" data-v="${v}" class="${Number(F.crit[k]||3)>=v?'on':''}" aria-label="${n} ${v}">${v}</button>`).join('')}</div></div>`).join('')}</div>`}
    <button class="btn primary block" data-act="save-jog">${F._id?'Salvar':'Adicionar ao elenco'}</button>
    ${F._id?`<div class="row"><button class="btn grow" data-act="msg" data-v="convite" data-j="${F._id}">Mandar convite</button><button class="btn ${S.jog[F._id]?.ativo===false?'':'danger'} grow" data-act="toggle-ativo" data-j="${F._id}">${S.jog[F._id]?.ativo===false?'Reativar':'Inativar'}</button></div>`:''}</div>`;
}
function sheetVerJog(id){
  const j=J(id),{st}=temporada(UI.ano),s=st[id]||{},A=ADM();
  const hist=historicoNotas(id).slice(0,8).map(x=>[x.pid,S.pel[x.pid],x.n]);
  const mesK=mesAtual(),aj=(j.ajustes||{})[mesK]||{};
  openSheet(nm(id),`<div class="stack">
    <div class="board"><div class="row between"><div><div class="when" style="font-size:${podeVerAval(id)?56:30}px">${podeVerAval(id)?ovr(notaAtual(id)):'Em avaliação'}</div><div class="where">${POS[j.pos]}${j.pos2?' · também '+POS[j.pos2].toLowerCase():''} · ${tipoTxt(id)}</div></div></div>
    ${!demo&&id===meuJogador()?`<button class="btn sm" style="margin-top:12px;background:rgba(255,255,255,.15);color:inherit;border-color:rgba(255,255,255,.35)" data-act="minha-pos-abrir">${trocaPosAberta()?'Mudar minha posição':'🔒 Mudar minha posição'}</button>`:''}
    <div class="stats"><div class="stat"><b>${s.j||0}</b><span>Jogos ${UI.ano}</span></div><div class="stat"><b>${s.g||0}</b><span>Gols</span></div><div class="stat"><b>${s.a||0}</b><span>Assist.</span></div><div class="stat"><b>${s.mvp||0}</b><span>Craque</span></div></div></div>
    <div class="panel small">${A?`<div class="row between"><span>${j.critGalera?'Base da avaliação da galera':'Nota inicial'}${semAvaliacao(id)?' <b style="color:var(--red,#c0392b)">· sem nota</b>':''}</span><b class="num">${ovr(notaInicial(j))}</b></div>`:''}${j.conv?`<div class="row between" style="margin-top:4px"><span>Convidado por</span><b>${esc(nm(j.conv))}</b></div>`:''}<div class="row between" style="margin-top:4px"><span>Confirma pelo app</span><b>${vinculo(id)?'Sim':'Ainda não'}</b></div>${j.tel?`<div class="row between" style="margin-top:4px"><span>WhatsApp</span><b class="num">${esc(j.tel)}</b></div>`:''}
      ${hist.length?`<div style="margin-top:8px"><span class="muted">Últimas notas</span><div class="row" style="margin-top:4px">${hist.map(([,p,n])=>`<span class="chip solid num">${dShort(p.data).slice(4)} · ${fmtN(n)}</span>`).join('')}</div></div>`:''}</div>
    ${A&&(s.ajG||s.ajA)?`<div class="panel"><div class="panel-h"><h3>Gols fora das peladas</h3></div><div class="sub" style="margin-bottom:8px">Só para gols e assistências que <b>não estão em nenhuma pelada do app</b> (ex.: jogos de antes de usar o app). Para corrigir uma pelada, abra <b>Notas</b> dela e toque em <b>Editar</b>.</div>
      <div class="row" style="gap:16px">${[['g','Gols',s.ajG||0],['a','Assist.',s.ajA||0]].map(([f,lbl,v])=>`<div class="stepbox"><div class="step"><button data-act="ajuste" data-j="${id}" data-f="${f}" data-d="-1" aria-label="Menos ${lbl}" ${v<=0?'disabled':''}>−</button><output class="num">${v}</output><button data-act="ajuste" data-j="${id}" data-f="${f}" data-d="1" aria-label="Mais ${lbl}">+</button></div><span class="lbl">${lbl}</span></div>`).join('')}</div>
      <div class="sub" style="margin-top:8px">Total de ${UI.ano}: <b>${s.g||0}</b> gol(s) e <b>${s.a||0}</b> assist. = <b>${(s.g||0)-(s.ajG||0)}</b> e <b>${(s.a||0)-(s.ajA||0)}</b> nas peladas${(s.ajG||s.ajA)?` + <b>${s.ajG||0}</b> e <b>${s.ajA||0}</b> de fora`:''}.</div>
      <button class="btn sm block" style="margin-top:8px" data-act="ajuste-zerar" data-j="${id}">Zerar e usar só as peladas</button></div>`:''}
    ${podeVerAval(id)?painelEstrela(id):`<div class="panel"><div class="panel-h"><h3>⭐ Estrela</h3></div><div class="sub">A avaliação aparece depois que ${esc(nm(id))} passar por uma avaliação completa da galera.</div></div>`}
    <button class="btn warn block" data-act="carta" data-j="${id}">Ver carta do jogador</button>
    ${A?`<div class="row"><button class="btn primary grow" data-act="edit-jog" data-j="${id}">Editar</button><button class="btn grow" data-act="msg" data-v="convite" data-j="${id}">Convite</button></div>`:''}</div>`);
}
function sheetAviso(id,pre){
  const a=id?S.avisos[id]:{tipo:'convocacao',dia:((cfg().dia??6)+5)%7,hora:'19:00',ativo:true,...(pre||{})};
  openSheet(id?'Editar aviso':'Novo aviso',`<div class="stack">
    <label class="field"><span>Mensagem</span><select id="a-tipo">${AGENDA_OK.map(k=>`<option value="${k}" ${a.tipo===k?'selected':''}>${AVISOS[k].n}</option>`).join('')}</select></label>
    <div id="a-outro" class="stack"${a.tipo==='outro'?'':' hidden'}><label class="field"><span>Título</span><input type="text" id="a-titulo" maxlength="60" value="${esc(a.titulo||'')}" placeholder="Ex.: Camisas"></label>
    <label class="field"><span>Mensagem</span><textarea id="a-texto" rows="5" placeholder="Ex.: Galera, levem as camisas branca e preta.">${esc(a.texto||'')}</textarea></label></div>
    <div class="grid2"><label class="field"><span>Dia</span><select id="a-dia">${DIAS.map((d,i)=>`<option value="${i}" ${a.dia==i?'selected':''}>${d}</option>`).join('')}</select></label>
    <label class="field"><span>Horário</span><input type="time" id="a-hora" value="${esc(a.hora)}"></label></div>
    <label class="row"><input type="checkbox" id="a-ativo" ${a.ativo!==false?'checked':''}> Ativo</label>
    <button class="btn primary block" data-act="save-aviso" data-a="${id||''}">Salvar aviso</button>
    ${id?`<button class="btn danger block" data-act="del-aviso" data-a="${id}">Apagar aviso</button>`:''}</div>`);
}

/* ---------- ações ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-act]');if(!b)return;
  const act=b.dataset.act,d=b.dataset;
  if(act==='close-bg'&&e.target!==b)return;
  if(b.tagName==='SELECT')return;
  const A=ADM();
  if(PAUSA_ACTS.has(act)&&planoAgora().fase==='limitado'){toast(GRUPO&&GRUPO.dono===myId?'Grupo pausado. Toque em Assinar, no topo.':'Grupo pausado: o dono do grupo precisa assinar.');return}
  if(act==='assinar'){if(window.assinarGrupo)window.assinarGrupo(GID,b);return}
  if(act==='restaurar'){if(e&&e.preventDefault)e.preventDefault();if(window.restaurarAssinatura)window.restaurarAssinatura(GID,b);return}
  switch(act){
    case'tab':UI.tab=d.v;UI.sel=null;UI.recemPag={};try{localStorage.setItem('pelada.tab',d.v)}catch(_){};render();window.scrollTo(0,0);if(demo&&!UI.comoJogador)dicaDemo(d.v);break;
    case'sub':{if(demo&&!UI.comoJogador)dicaDemo(d.v);UI.sub=d.v;UI.sel=null;UI.confirmEnd=false;const s0=document.querySelector('.subtabs'),y0=s0?s0.getBoundingClientRect().top+window.scrollY-12:0,colado=s0&&window.scrollY>y0;render();
      if(colado){const s1=document.querySelector('.subtabs');if(s1)window.scrollTo(0,s1.getBoundingClientRect().top+window.scrollY-12)}break}
    case'filtro':UI.filtro=d.v;render();break;
    case'rk':UI.rk=d.v;render();break;
    case'per':UI.per=d.v;render();break;
    case'per-nav':periodo();navPeriodo(Number(d.d));render();break;
    case'hist':UI.showHist=!UI.showHist;render();break;
    case'mes':{UI.recemPag={};const[y,m]=(UI.mes||mesAtual()).split('-').map(Number);const dt=new Date(y,m-1+Number(d.d),1);UI.mes=dt.getFullYear()+'-'+pad(dt.getMonth()+1);render();break}
    case'close':case'close-bg':closeSheet();break;
    case'cfg':if(A)sheetCfg();break;
    case'demo-on':startDemo();break;
    case'demo-off':stopDemo();break;
    case'add-jog':if(A)sheetJog(null);break;
    case'ver-jog':sheetVerJog(d.j);break;
    case'edit-jog':sheetJog(d.j);if(d.agora&&F){F._depois=false;renderJogForm()}break;
    case'f-pos':F.pos=d.v;if(F.pos2===d.v)F.pos2='';renderJogForm();break;
    case'f-tipo':F.tipo=d.v;renderJogForm();break;
    case'escudo-info':openSheet('Enviar escudo',`<div class="stack"><div class="dica-foto"><b>🛡️ Para o escudo ficar bonito nas artes</b><ul>
      <li><b>PNG com fundo transparente</b> (sem fundo branco ou colorido em volta)</li>
      <li>Só o escudo, sem textos ou bordas sobrando</li>
      <li>Imagem nítida, de pelo menos 500 pixels</li>
      <li>Formato original: o app não corta nem arredonda</li></ul></div>
      <p class="sub" style="margin:0">Se a imagem tiver fundo, o app oferece tirar o fundo antes de salvar.</p>
      <label class="btn primary block">Escolher imagem<input type="file" accept="image/png,image/webp,image/*" id="c-escudo" class="vh"></label>
      <button class="btn block" data-act="cfg">Voltar</button></div>`);break;
    case'esc-sem':if(UI.escSem)salvarEscudo(UI.escSem,'Escudo salvo sem fundo.');break;
    case'esc-orig':if(UI.escOrig)salvarEscudo(UI.escOrig,'Escudo salvo.');break;
    case'escudo-rem':put('config/geral',{...(S.config||{}),escudo:null});if(window.sincronizarGrupo)window.sincronizarGrupo({escudo:null});toast('Escudo removido.');sheetCfg();break;
    case'f-foto-rem':F.foto=null;renderJogForm();break;
    case'f-crit':F.crit[d.k]=Number(d.v);renderJogForm();break;
    case'f-depois':F._depois=d.v==='1';renderJogForm();break;
    case'save-jog':{if(!F.nome.trim()){toast('Coloque o nome do jogador.');document.getElementById('f-nome')?.focus();return}
      const id=F._id||uid('j');const{_id,_depois,...data}=F;data.nome=data.nome.trim();data.apelido=(data.apelido||'').trim();
      const crit={};critKey(data.pos).forEach(([k])=>crit[k]=_depois&&!data.critGalera?3:Number(data.crit[k]||3));data.crit=crit;
      if(!_id){data.ativo=true;data.criadoEm=Date.now()}
      data.semNota=!!_depois&&!data.critGalera; // avaliar depois: nota neutra até alguém avaliar
      const uidM=data._uid;delete data._uid;
      for(const[u,pr] of Object.entries(S.pres||{}))if(pr&&pr.jogador===id&&pr.pos)put('presencas/'+u,{...pr,pos:null});
      put('jogadores/'+id,data);if(uidM)put('presencas/'+uidM,{...(S.pres[uidM]||{pel:{}}),jogador:id});closeSheet();toast(_id?'Jogador atualizado.':'Jogador adicionado.');break}
    case'toggle-ativo':{const j=S.jog[d.j];put('jogadores/'+d.j,{...j,ativo:j.ativo===false});closeSheet();toast(j.ativo===false?'Jogador reativado.':'Jogador inativado.');break}
    case'np-qp-abrir':{const v=document.getElementById('np-valor');if(v)UI.npValor=v.value;UI.npQpAberta=!UI.npQpAberta;render();break}
    case'npd-set':{const m={...(UI.npDesc||{})};if(d.v==='cheio')delete m[d.j];else m[d.j]=d.v==='isento'?{isento:true}:{pct:Number(d.v)/100};UI.npDesc=m;const v=document.getElementById('np-valor');if(v)UI.npValor=v.value;render();break}
    case'pel-desc':{const p=S.pel[d.p];UI.dsc={pid:d.p,map:{...(p.descontos||{})}};sheetDescontos();break}
    case'ds-set':{const D=UI.dsc;if(!D)return;if(d.v==='cheio')delete D.map[d.j];else D.map[d.j]=d.v==='isento'?{isento:true}:{pct:Number(d.v)/100};const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetDescontos();const s2=document.querySelector('.sheet');if(s2)s2.scrollTop=sc;break}
    case'ds-salvar':{const D=UI.dsc;if(!D)return;const m={...D.map};troca('peladas/'+D.pid,{descontos:Object.keys(m).length?m:null});closeSheet();toast('Quem paga: salvo.');break}
    case'fechar-div':{const p=S.pel[d.p];if(!aberto(p))return;patch('peladas/'+d.p,{precoDiaria:baseDivisao(p)});toast('Divisão fechada: '+BRL(baseDivisao(p))+' por atleta.');break}
    case'np-cobra':{const f0=document.querySelector('[data-act=np-cobra]')?.closest('.field'),h0=f0?f0.offsetHeight:0;UI.npCobra=d.v;render();
      // troca suave: o bloco cresce ou encolhe e o conteúdo novo aparece aos poucos
      const f1=document.querySelector('[data-act=np-cobra]')?.closest('.field');if(f1&&h0&&f1.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){const h1=f1.offsetHeight;f1.style.overflow='hidden';
        const a=f1.animate([{height:h0+'px'},{height:h1+'px'}],{duration:340,easing:'cubic-bezier(.22,.8,.24,1)'});a.onfinish=a.oncancel=()=>{f1.style.overflow=''};
        let n=f1.querySelector('[data-act=np-cobra]').parentElement.nextElementSibling;while(n){n.animate([{opacity:0,transform:'translateY(-4px)'},{opacity:1,transform:'none'}],{duration:280,delay:80,easing:'ease-out',fill:'backwards'});n=n.nextElementSibling}}
      break}
    case'np-abrir':UI.npAberto=!UI.npAberto;render();if(UI.npAberto)setTimeout(()=>{const f=document.getElementById('np-data');if(f)f.closest('.panel').scrollIntoView({behavior:'smooth',block:'start'})},60);break;
    case'np-modo':{const v=document.getElementById('np-valor'),t=document.getElementById('np-total');if(v)UI.npValor=v.value;if(t)UI.npTotal=t.value;UI.npModo=d.v;render();break}
    case'np-tipo':UI.npTipo=d.v;UI.npCobra=null;UI.npValor=null;render();break;
    case'nova-pel':{const data=document.getElementById('np-data').value;if(!data){toast('Escolha a data.');return}
      const id='p_'+data+'_'+Math.random().toString(36).slice(2,5);
      const hi=document.getElementById('np-hora').value||cfg().hora;
      const ext0=!EV()&&UI.npTipo==='extra',mv=!EV()&&!ext0&&document.getElementById('np-mens')?.value,mensAte=mv?new Date(mv).getTime():null,nomeEv=(document.getElementById('np-nome')?.value||'').trim();
      put('peladas/'+id,{data,hora:hi,...(mensAte?{mensAte}:{}),...(nomeEv?{nome:nomeEv}:{}),horaFim:document.getElementById('np-fim').value||maisHora(hi,60),localId:UI.npLoc||null,local:(S.locais[UI.npLoc]||{}).nome||'',status:'aberta',resp:{},criadoEm:Date.now(),formato:document.getElementById('np-formato')?.value||cfg().formato||'conv',nTimes:Number(document.getElementById('np-times')?.value)||Number(cfg().times)||3,...(()=>{const ext=!EV()&&UI.npTipo==='extra',pa=EV()||ext,base=ext?{extra:true}:{};const cb=UI.npCobra??'sim';if(cb==='nao')return{...base,precoDiaria:0};if(Object.keys(UI.npDesc||{}).length)base.descontos={...UI.npDesc};if(pa&&UI.npModo==='total'){const tt=Number(String(document.getElementById('np-total')?.value||'').replace(',','.'));if(!(tt>0))return{...base,precoDiaria:0};if(!CX())patch('config/geral',{usarCaixa:true});return{...base,dividir:Math.round(tt*100)/100}}const v=Number(String(document.getElementById('np-valor')?.value||'').replace(',','.'));if(!(v>0))return pa?{...base,precoDiaria:0}:base;if(!CX())patch('config/geral',{usarCaixa:true});return v===precoD(data.slice(0,7))&&!pa?base:{...base,precoDiaria:Math.round(v*100)/100}})()});
      if(SUP&&window.suporteRegistro)window.suporteRegistro('marcou','📅 Marcou a pelada de '+dShort(data));
      if(UI.npLoc&&S.locais[UI.npLoc])put('locais/'+UI.npLoc,{...S.locais[UI.npLoc],usadoEm:Date.now()});
      UI.npLoc=undefined;UI.npData=UI.npHora=UI.npFim=UI.npTimes=UI.npFormato=UI.npCobra=UI.npValor=UI.npTipo=UI.npModo=UI.npTotal=UI.npDesc=UI.npQpAberta=UI.npMens=UI.npNome=null;UI.npFimManual=false;UI.sub='presenca';toast('Pelada marcada. Agora é só convocar.');break}
    case'cancel-pel':if(Object.values((S.pel[d.p]||{}).diarias||{}).some(pagoPorPix)){toast('Esta pelada já recebeu Pix pelo app e não pode ser apagada. Para devolver, lance uma saída no Caixa.');break}if(b.dataset.sure){del('peladas/'+d.p);toast('Pelada cancelada.')}else{b.dataset.sure='1';b.textContent='Toque de novo para cancelar';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Cancelar esta pelada'}},3500)}break;
    case'rsvp':{if(!ADM())return;const p=S.pel[d.p],cur=respDe(p,d.p)[d.j]?.s;const v=cur===d.v?null:d.v;const before=lista(p,d.p);
      const now=Date.now(),cheia=before.escalados.length>=before.vagas&&J(d.j).pos!=='GOL'&&!before.escalados.includes(d.j);
      patch('peladas/'+d.p,{resp:{[d.j]:{s:v,t:now,esp:v==='sim'&&cheia}},aprov:{[d.j]:v==='sim'&&!cheia?now:null}});
      if(v==='sim'&&cheia)toast(`Lista cheia: ${nm(d.j)} foi para a espera.`);
      eventosPresenca(S.pel[d.p],before,lista(S.pel[d.p],d.p),d.j,cur,v);break}
    case'sup-aceitar':if(!doisToques(b,'Toque de novo para liberar'))break;window.suporteAdmin('liberar').then(()=>toast('Suporte liberado por 24 horas. Pode avisar o Pelota FC.'),e=>toast((e&&e.message)||'Não deu certo.'));break;
    case'sup-recusar':if(!doisToques(b,'Toque de novo'))break;window.suporteAdmin('recusar').then(()=>toast('Pedido recusado.'),e=>toast((e&&e.message)||'Não deu certo.'));break;
    case'sup-encerrar':if(!doisToques(b,'Toque de novo para encerrar'))break;window.suporteAdmin('encerrar').then(()=>{toast('Suporte encerrado.');closeSheet()},e=>toast((e&&e.message)||'Não deu certo.'));break;
    case'sup-log':sheetLogSuporte();break;
    case'sup-painel':sheetSuporteAdm();break;
    case'duv-enviar':{const t=(document.getElementById('duv-texto')||{}).value||'',tel=(document.getElementById('duv-tel')||{}).value||'';if(t.trim().length<5){toast('Escreva a sua dúvida.');break}if(!doisToques(b,'Toque de novo para enviar'))break;b.disabled=true;
      window.suporteDuvida('enviar',{texto:t,tel}).then(()=>{toast('Dúvida enviada. O Pelota FC vai responder por aqui ou pelo WhatsApp.');setTimeout(sheetSuporteAdm,300)},e=>{b.disabled=false;toast((e&&e.message)||'Não deu certo.')});break}
    case'duv-resp':{const t=(document.getElementById('duv-r-'+d.v)||{}).value||'';if(!t.trim()){toast('Escreva a mensagem.');break}if(!doisToques(b,'Confirmar'))break;window.suporteDuvida('responder',{id:d.v,texto:t}).then(()=>{toast('Mensagem enviada.');setTimeout(sheetSuporteAdm,300)},e=>toast((e&&e.message)||'Não deu certo.'));break}
    case'eu-vou':{const r=euVou(d.p,d.v);if(r)toast(r.texto);break}
    case'resp-escolher':{const r=euVou(d.p,d.v,'link');if(r)sheetRespOk(d.p,r);else closeSheet();break}
    case'resp-desfazer':{const u=UI.respAnt;if(!u)return;const doc=S.pres[myId];if(!doc)return;const pel={...(doc.pel||{})};if(u.ant)pel[u.pid]=u.ant;else delete pel[u.pid];
      put('presencas/'+myId,{...doc,pel});UI.respAnt=null;sheetRespPedir(u.pid,'Resposta desfeita. Quer responder de novo?');break}
    case'como-jogador':document.getElementById('push').hidden=true;PUSH_PRONTO=false;PUSH_VISTOS.clear();UI.comoJogador=!UI.comoJogador;UI.sub='presenca';closeSheet();render();window.scrollTo(0,0);break
    case'notif':sheetNotif();break;
    case'voltar-grupos':if(window.voltarGrupos)window.voltarGrupos();break;
    case'qr-pelada':{const l=linkConvite(),txt=msg('convite');openSheet('Convidar para a pelada',`<div class="stack" style="text-align:center">
      <p class="sub" style="margin:0">Com este QR Code ou link, a pessoa instala o app e <b>já entra na ${esc(cfg().nome)}</b>.</p>
      <div style="background:#fff;padding:14px;border-radius:12px;width:min(100%,300px);margin:0 auto;border:1px solid var(--line)">${window.qrSVG?window.qrSVG(l):''}</div>
      <p class="sub" style="margin:0">Aponte a câmera do celular para o código.</p>
      <div class="num" style="font-weight:700;word-break:break-all">${esc(l)}</div>
      <div class="sub">Código da pelada: <b>${esc((GRUPO||{}).codigo||'')}</b></div>
      <a class="btn primary block" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(txt)}">Enviar convite no WhatsApp</a>
      <button class="btn block" data-act="copiar-link">Copiar link</button>
      ${ADM()?'<button class="btn block" data-act="msg" data-v="convite">Editar a mensagem antes</button>':''}
      <p class="sub" style="margin:0;text-align:left">Quer mandar só o app, sem entrar na pelada? Toque em ‹, depois em <b>Convidar para o app</b>.</p></div>`);break}
    case'copiar-link':{const l=linkConvite();(navigator.clipboard?navigator.clipboard.writeText(l):Promise.reject()).then(()=>toast('Link copiado.'),()=>toast(l));break}
    case'membro-cad':{const m=S.membros[d.u]||{};
      sheetJog(null);F.nome=m.nome||'';F.apelido=m.apelido||'';F.tel=m.tel||'';F.pos=m.pos||'MEI';F.pos2=m.pos2||'';F.tipo=m.prefere==='diarista'?'diarista':'mensalista';F.foto=m.foto||null;F._uid=d.u;F._sug=sugestaoDe(d.u);if(F._sug)aplicarSugestao(F._sug);renderJogForm();break}
    case'membro-desfazer':{const x=RECUSA[d.u];if(x){clearTimeout(x.t);delete RECUSA[d.u];render()}break}
    case'membro-vinc':{const m=S.membros[d.u]||{};const ops=Object.keys(S.jog).filter(id=>!Object.values(S.pres).some(x=>x.jogador===id)).sort((a,b)=>nm(a).localeCompare(nm(b)));
      openSheet('Vincular '+(m.apelido||m.nome||''),`<div class="stack"><p class="sub" style="margin:0">Escolha quem é essa pessoa no elenco. Depois disso, ela confirma presença pelo próprio celular.</p>
        <select id="vinc-sel"><option value="">Jogador do elenco</option>${ops.map(id=>`<option value="${id}">${esc(nm(id))}</option>`).join('')}</select>
        <button class="btn primary block" data-act="membro-vinc-ok" data-u="${d.u}">Vincular</button></div>`);break}
    case'membro-vinc-ok':{const jid=document.getElementById('vinc-sel').value;if(!jid){toast('Escolha o jogador.');return}
      put('presencas/'+d.u,{...(S.pres[d.u]||{pel:{}}),jogador:jid});closeSheet();toast('Vinculado.');break}
    case'adm-add':{const u=document.getElementById('adm-novo').value;if(!u)return;window.mudarAdmins&&window.mudarAdmins([...(GRUPO.admins||[]),u]);break}
    case'apagar-grupo':openSheet('Apagar grupo?',`<div class="stack"><p style="margin:0">Você vai apagar <b>${esc((GRUPO||{}).nome||cfg().nome)}</b> para todo mundo. Elenco, peladas, caixa, avisos, notas e o link de convite deixam de existir.</p><p class="sub" style="margin:0">Os jogos e gols que já estão na carta de cada jogador continuam lá, e as notas da galera seguem contando na nota geral de cada um.</p><p class="sub" style="margin:0">Não dá para desfazer.</p>
      <button class="btn danger block" data-act="apagar-grupo-ok">Sim, apagar para sempre</button><button class="btn block" data-act="cfg">Cancelar</button></div>`);break;
    case'apagar-grupo-ok':closeSheet();toast('Apagando o grupo…');window.apagarGrupo&&window.apagarGrupo();break;
    case'menu-jog':openSheet(esc((GRUPO||{}).nome||cfg().nome),`<div class="stack"><div class="panel"><h3 style="margin-bottom:4px">Sair do grupo</h3><div class="sub" style="margin-bottom:8px">O grupo some da sua lista. Para voltar, você vai precisar do convite e da autorização de um administrador.</div><button class="btn danger block" data-act="sair-grupo">Sair do grupo</button></div></div>`);break;
    case'sair-grupo':openSheet('Sair do grupo?',`<div class="stack"><p style="margin:0">Você vai sair de <b>${esc((GRUPO||{}).nome||cfg().nome)}</b>. Para voltar, vai precisar do convite e da autorização de um administrador.</p><p class="sub" style="margin:0">Seus jogos e gols continuam na sua carta.</p>
      <button class="btn danger block" data-act="sair-grupo-ok">Sim, sair</button><button class="btn block" data-act="${ADM()?'cfg':'close'}">Cancelar</button></div>`);break;
    case'sair-grupo-ok':closeSheet();window.sairGrupo&&window.sairGrupo();break;
    case'passar-dono':{const u=(document.getElementById('novo-dono')||{}).value;if(!u){toast('Escolha o novo dono.');break}if(!doisToques(b,'Toque de novo para passar'))break;
      window.passarDono&&window.passarDono(u).then(()=>{toast('Pronto! '+nomeMembro(u)+' agora é o dono do grupo.');closeSheet()},e=>toast((e&&e.message)||'Não deu certo.'));break}
    case'adm-rem':window.mudarAdmins&&window.mudarAdmins((GRUPO.admins||[]).filter(x=>x!==d.u));break;
    case'aval-campo':{const v=Number(d.v);
      if(d.q==='adm'){patch('peladas/'+d.p,{avalCampo:{[d.c]:v}});break}
      const doc=S.pres[myId];if(!doc){toast('Escolha seu nome na aba Jogo primeiro.');return}
      const av={...(doc.avalCampo||{})};av[d.p]={...(av[d.p]||{}),[d.c]:v};
      put('presencas/'+myId,{...doc,avalCampo:av});
      if(Object.keys(av[d.p]).length===CRIT_CAMPO.length)toast('Obrigado! Avaliação do campo enviada.');break}
    case'ob-abrir':closeSheet();obAbrir();break;
    case'ob':OB.step=d.v;obRender();break;
    case'ob-sair':obFechar();break;
    case'ob-tipo':OB.tipo=d.v;OB.step=d.v==='campo'?'campo':'perfil';obRender();break;
    case'ob-pos':OB.pos=d.v;obRender();break;
    case'ob-toast':toast(d.v);break;
    case'ob-dono':obFechar();if(!demo)startDemo();sheetDono();break;
    case'ob-entrar':obFechar();if(!demo)startDemo();if((d.v==='jog')!==!!UI.comoJogador){UI.comoJogador=d.v==='jog';PUSH_PRONTO=false;PUSH_VISTOS.clear()}UI.tab='jogo';UI.sub='presenca';render();window.scrollTo(0,0);break;
    case'enviar-app':{const txt=document.getElementById('msg-text').value.trim();if(!txt){toast('A mensagem está vazia.');return}
      if(d.ja&&!doisToques(b,'Já foi pelo app. Toque de novo para mandar outra vez'))break;
      if(d.a&&d.key&&S.avisos[d.a]){const a=S.avisos[d.a];put('avisos/'+d.a,{...a,app:Object.fromEntries(Object.entries({...(a.app||{}),[d.key]:true}).sort().slice(-12))})}
      const tit=((document.getElementById('msg-titulo')||{}).value||'').trim()||d.titulo;
      const cur=['Convocação','Cobrar respostas','Lista de presença'].includes(d.titulo)&&atual();let txt2=txt;
      if(cur)txt2=txt.split('\n').filter(l=>!/[?&]c=[^&\s]+&p=/.test(l)&&!/^Responda com um toque/.test(l)).join('\n').replace(/\n{3,}/g,'\n\n').trim()+'\n\nToque aqui para responder: ✅ Vou ou ❌ Não vou.';
      const m=S.mural||{items:[]},rid=uid('m');PUSH_VISTOS.add('m'+rid);setTimeout(marcarVisto,0);put('mural/geral',{items:[{id:rid,t:Date.now(),titulo:tit,txt:txt2,...(cur?{p:cur[0]}:{})}].concat(m.items||[]).slice(0,30)});
      closeSheet();toast('Enviado no app. Todos os jogadores recebem nas notificações.');break}
    case'cobrar-app':{if(d.ja&&!doisToques(b,'Já foi cobrado. Toque de novo para repetir'))break;
      const n=paraCobrar().no.length;if(!n){toast('Ninguém com conta no app está devendo.');break}
      if(d.a&&d.key&&S.avisos[d.a]){const a=S.avisos[d.a];put('avisos/'+d.a,{...a,app:Object.fromEntries(Object.entries({...(a.app||{}),[d.key]:true}).sort().slice(-12))})}
      put('mural/cobranca',{id:uid('c'),t:Date.now()});closeSheet();toast(`Cobrança enviada para ${n} jogador${n===1?'':'es'}, cada um só a dele.`);break}
    case'tab-jogo':UI.tab='jogo';closeSheet();render();break;
    case'locais':sheetLocais();break;
    case'msg-reset':{const t=document.getElementById('msg-text');t.value=MSG_ORIG;t.dispatchEvent(new Event('input',{bubbles:true}));toast('Texto original restaurado.');break}
    case'trocar-local':abrirSeletor(d.p);break;
    case'lp-abrir':abrirSeletor(d.v);break;
    case'np-rapido':LP={alvo:'np'};usarLocal(d.v);break;
    case'lp-excluir':{if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Excluir?';b.classList.add('danger');setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='✕';b.classList.remove('danger')}},3500);return}
      const id=d.v;if(S.locais[id]&&ADM())patch('locais/'+id,{oculto:true});if(window.esconderMeuLocal)window.esconderMeuLocal(id);toast('Local excluído da lista.');setTimeout(renderSeletor,60);break}
    case'lp-sel':UI.npData=UI.npHora=null;usarLocal(d.v);break;
    case'lp-slot':LP.slot=LP.slot===d.v?null:d.v;renderSeletor();break;
    case'lp-reservar':{const L=S.locais[d.v],k=LP.slot;
      put('locais/'+d.v,{...L,reservas:{...(L.reservas||{}),[k]:{s:'pedido',quem:cfg().nome,t:Date.now()}}});
      UI.npData=k.slice(0,10);UI.npHora=k.slice(11);toast('Pedido de reserva enviado ao dono do campo.');usarLocal(d.v);break}
    case'dono':sheetDono();break;
    case'agenda':sheetAgenda(d.l);break;
    case'add-hor':{const L=S.locais[d.l],i=document.getElementById('h-ini').value,f=document.getElementById('h-fim').value;if(!i||!f||f<=i){toast('O fim precisa ser depois do início.');return}
      put('locais/'+d.l,{...L,horarios:[...(L.horarios||[]),{d:Number(document.getElementById('h-dia').value),i,f}]});sheetAgenda(d.l);toast('Horário adicionado.');break}
    case'del-hor':{const L=S.locais[d.l];put('locais/'+d.l,{...L,horarios:(L.horarios||[]).filter((_,i)=>i!==Number(d.i))});sheetAgenda(d.l);break}
    case'res':{const L=S.locais[d.l],rs={...(L.reservas||{})};if(d.v==='del')delete rs[d.k];else rs[d.k]={...rs[d.k],s:d.v,tr:Date.now()};
      put('locais/'+d.l,{...L,reservas:rs});sheetAgenda(d.l);toast(d.v==='confirmada'?'Reserva confirmada.':d.v==='recusada'?'Reserva recusada.':'Horário liberado.');break}
    case'lp-novo':LP.step='novo';renderSeletor();document.querySelector('.sheet').scrollTop=0;break;
    case'lp-voltar':LP.step='lista';renderSeletor();break;
    case'como-chegar':sheetComoChegar(d.p);break;
    case'lp-salvar':{const f=lerFormLocal();if(!f.nome){toast('Coloque o nome do local.');document.getElementById('l-nome').focus();return}
      const id=uid('l');put('locais/'+id,{...f,usadoEm:Date.now()});guardarNoHistorico(id,f);toast('Local salvo.');setTimeout(()=>usarLocal(id),0);break}
    case'salvar-trocar':{const v=document.getElementById('tl-loc').value;if(!v){toast('Escolha um local salvo ou salve um novo.');return}
      patch('peladas/'+d.p,{localId:v,local:S.locais[v].nome});closeSheet();toast('Local atualizado.');break}
    case'add-local':sheetLocal(null);break;
    case'edit-local':sheetLocal(d.l);break;
    case'save-local':{const f=lerFormLocal();if(!f.nome){toast('Coloque o nome do local.');return}
      const id=d.l||uid('l');if(!d.l)UI.novoLocal=id;put('locais/'+id,{...(d.l?S.locais[d.l]:{}),...f});guardarNoHistorico(id,f);
      closeSheet();toast('Local salvo.');break}
    case'del-local':del('locais/'+d.l);closeSheet();toast('Local apagado.');break;
    case'cv-abrir':UI.cv=new Set();sheetConvocar(d.p);break;
    case'cv-sel':{const s=UI.cv||(UI.cv=new Set());b.checked?s.add(d.j):s.delete(d.j);const bt=document.querySelector('[data-act=cv-ok]');if(bt){bt.disabled=!s.size;bt.textContent=`Convocar ${s.size||''} e avisar`}return}
    case'cv-ok':{const s=UI.cv;if(!s||!s.size)return;const now=Date.now(),cv={},ap={};for(const id of s){cv[id]=now;ap[id]=now}patch('peladas/'+d.p,{conv:cv,aprov:ap});UI.cv=null;closeSheet();toast(`${s.size} diarista(s) convocado(s). A mensagem foi enviada.`);break}
    case'liberar':{const p=S.pel[d.p],l=lista(p,d.p);
      if(J(d.j).pos!=='GOL'&&l.escalados.length>=l.vagas){toast('Lista cheia. Libere quando abrir uma vaga.');return}
      patch('peladas/'+d.p,{aprov:{[d.j]:Date.now()}});toast(`${nm(d.j)} liberado para jogar.`);break}
    case'pref':{const pr=prefs();pr[d.v]=!pr[d.v];put('config/geral',{...cfg(),...(S.config||{}),notif:pr});
      b.setAttribute('aria-checked',String(pr[d.v]));break}
    case'arte':sheetArtes(d.p);break;
    case'convoc-arte':sheetConvocArte(d.p);break;
    case'convoc-cor':{const cur=coresConvoc();patch('config/geral',{artCores:{...cur,[d.k]:d.v}});const sc=document.querySelector('.sheet')?.scrollTop||0;sheetConvocArte(d.p).then(()=>{const sh=document.querySelector('.sheet');if(sh)sh.scrollTop=sc});break}
    case'convoc-cor-auto':{patch('config/geral',{artCores:null});sheetConvocArte(d.p);break}
    case'arte-sem':sheetDestaques(d.p);break;
    case'destaques-pel':sheetDestaques(d.p);break;
    case'dq-fmt':if(DQ){DQ.fmt=d.v;desenharDq()}break;
    case'dq-sel':if(DQ){DQ.k=d.v;desenharDq()}break;
    case'dq-legenda':if(DQ){const t=legendaDq();navigator.clipboard?.writeText(t).then(()=>toast('Legenda copiada. No Instagram, é só colar.'),()=>toast('Não deu para copiar a legenda.'))}break;
    case'insta-arte':{const a=ARTS[Number(d.i)];if(!a)return;
      // 1 toque: copia a legenda (feed) e abre o compartilhar do celular com a imagem; lá é só escolher o Instagram
      if(a.fmt==='feed'&&navigator.clipboard)navigator.clipboard.writeText(legendaDq()).catch(()=>{});
      const f=new File([a.blob],a.nome,{type:'image/png'});
      if(navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).then(()=>{},e=>{if(e&&e.name!=='AbortError')toast('Não deu para abrir. Use "Salvar imagem".')});
        toast(a.fmt==='feed'?'Escolha o Instagram. A legenda já está copiada: é só colar.':'Escolha o Instagram e depois "Story".')}
      else{if(dl)dl.save({filename:a.nome,data:a.blob});toast('Imagem salva. Abra o Instagram e escolha ela na galeria.'+(a.fmt==='feed'?' A legenda já está copiada.':''))}
      break}
    case'pr-oculto':{const p=S.pel[d.p];if(!p)return;const oc={...(p.ocultos||{})};oc[d.f]=!oc[d.f];patch('peladas/'+d.p,{ocultos:oc});
      toast(oc[d.f]?'Esse destaque não vai aparecer.':'Esse destaque voltou a aparecer.');if(DQ&&DQ.pid===d.p&&document.querySelector('.dq, .dq-quem'))setTimeout(()=>sheetDestaques(d.p),80);break}
    case'carta':sheetCarta(d.j);break;
    case'salvar-arte':{const a=ARTS[Number(d.i)];if(!a||!dl)return;
      dl.save({filename:a.nome,data:a.blob}).then(r=>{if(r&&r.status==='saved')toast('Imagem pronta.')},e=>{if(e&&e.name!=='AbortError')toast('Não deu para salvar. Toque e segure a imagem.')});break}
    case'sortear':{const T=Number(document.getElementById('nt').value)||cfg().times;const times=sortear(S.pel[d.p],T);UI.sel=null;
      const goleiros=cfg().golSorteio?lista(S.pel[d.p],d.p).gks.filter(g=>!times.some(t=>t.gk===g)):lista(S.pel[d.p],d.p).gks;
      patch('peladas/'+d.p,{times,goleiros,nTimes:T,vit:times.map(()=>0),sorteadoEm:Date.now(),publicado:false});toast('Times sorteados. Só os administradores estão vendo.');break}
    case'pub-times':{const on=d.v==='1';patch('peladas/'+d.p,{publicado:on,publicadoEm:on?Date.now():null});toast(on?'Times publicados! A galera já pode ver.':'Times escondidos da galera.');break}
    case'swap':sheetMexer(d.p,d.j);break;
    case'mx-mudar':{const p=S.pel[d.p];if(!p||!p.times)return;const de=p.times.findIndex(t=>doTimeIds(t).includes(d.j));
      if(de>=0&&doTimeIds(p.times[de]).length<2){toast('O time não pode ficar vazio.');return}
      const times=porNoTime(tirarDosTimes(copiaTimes(p),d.j),Number(d.i),d.j);closeSheet();patch('peladas/'+d.p,{times,...((p.goleiros||[]).includes(d.j)?{goleiros:p.goleiros.filter(x=>x!==d.j)}:{})});
      toast(`${nm(d.j)} agora está no ${nomeTime(times[Number(d.i)].cor)}.`);break}
    case'mx-tirar':{const p=S.pel[d.p];if(!p||!p.times)return;if(!b.dataset.sure){b.dataset.sure='1';b.textContent='Toque de novo para tirar';break}
      if(p.times.some(t=>doTimeIds(t).includes(d.j)&&doTimeIds(t).length<2)){toast('O time não pode ficar vazio.');return}
      const times=tirarDosTimes(copiaTimes(p),d.j);closeSheet();patch('peladas/'+d.p,{times});toast(`${nm(d.j)} ficou sem time. A presença dele continua.`);break}
    case'mx-trocar':{const p=S.pel[d.p];if(!p||!p.times)return;const acha=id=>p.times.findIndex(t=>doTimeIds(t).includes(id));const A1={t:acha(d.j),id:d.j},B1={t:acha(d.x),id:d.x};if(A1.t<0||B1.t<0)return;
      const times=copiaTimes(p);
      const place=(tm,from,to)=>{if(tm.gk===from)tm.gk=to;else tm.ids=tm.ids.map(x=>x===from?to:x)};
      place(times[A1.t],A1.id,B1.id);place(times[B1.t],B1.id,A1.id);
      const ta=p.times[A1.t],tb=p.times[B1.t],na=nomeTime(ta.cor),nb=nomeTime(tb.cor),ce=t=>(CORES[t.cor]||{}).e||'';
      const fa=forcasTimes(p.times),fd=forcasTimes(times);UI.trocaPend={pid:d.p,times};
      openSheet('Trocar jogadores?',`<div class="stack"><div class="troca-box"><div><b>${esc(nm(A1.id))}</b><span class="sub">${ce(ta)} ${esc(na)} → ${ce(tb)} ${esc(nb)}</span></div><div class="troca-x">⇄</div><div><b>${esc(nm(B1.id))}</b><span class="sub">${ce(tb)} ${esc(nb)} → ${ce(ta)} ${esc(na)}</span></div></div>
        <p class="sub" style="margin:0">${timesDesiguais(times)?'Força':'Média'} depois da troca: ${esc(na)} <b class="num">${ovr(fd[A1.t])}</b> (era ${ovr(fa[A1.t])}) · ${esc(nb)} <b class="num">${ovr(fd[B1.t])}</b> (era ${ovr(fa[B1.t])})</p>
        <div class="lado"><button class="btn" data-act="troca-nao">Cancelar</button><button class="btn primary" data-act="troca-sim">Trocar</button></div></div>`);break}
    case'troca-sim':{const T=UI.trocaPend;UI.trocaPend=null;UI.sel=null;closeSheet();if(T){patch('peladas/'+T.pid,{times:T.times});toast('Jogadores trocados.')}else render();break}
    case'troca-nao':{UI.trocaPend=null;UI.sel=null;closeSheet();render();break}
    case'stat':{const p=S.pel[d.p],s=p.stats?.[d.j]||{},dl=Number(d.d);let v;
      if(d.f==='n')v=s.n==null?6:Math.min(10,Math.max(0,s.n+dl*.5));else v=Math.max(0,(s[d.f]||0)+dl);
      patch('peladas/'+d.p,{stats:{[d.j]:{[d.f]:v}}});break}
    case'wa-pres':{const p=S.pel[d.p];if(!p)return;const l=lista(p);
      openSheet('Mandar no WhatsApp',`<div class="stack"><p class="sub" style="margin:0">Escolha a mensagem. Ela abre pronta para você conferir e mandar.</p>
        <button class="btn block wa-op" data-act="msg" data-v="convocacao"><b>📣 Convocação</b><span>Chama todo mundo, com os links “Vou” e “Não vou”</span></button>
        <button class="btn block wa-op" data-act="msg" data-v="cobrar"><b>⏰ Cobrar respostas</b><span>${l.pend.length?l.pend.length+' ainda não responderam':'Todo mundo já respondeu'}</span></button>
        <button class="btn block wa-op" data-act="msg" data-v="lista"><b>📋 Lista de presença</b><span>Confirmados, goleiros e espera</span></button></div>`);break}
    case'gol-abrir':UI.golSo=null;sheetGol(d.p);break;
    case'gol-modo':UI.golSo=d.v==='a'?d.p:null;sheetGol(d.p);break;
    case'gol-salvar':{const p=S.pel[d.p],a=document.getElementById('gol-a').value;if(!p)return;
      if(UI.golSo===d.p){if(!a){toast('Escolha quem deu o passe.');return}UI.golSo=null;patch('peladas/'+d.p,{stats:{[a]:{a:((p.stats||{})[a]?.a||0)+1}}});toast('Assistência de '+nm(a)+' lançada.');setTimeout(()=>sheetGol(d.p),60);break}
      const g=document.getElementById('gol-g').value;
      if(!g){toast('Escolha quem fez o gol.');return}if(a===g){toast('Quem deu o passe tem que ser outro jogador.');return}
      const st=p.stats||{},up={[g]:{g:(st[g]?.g||0)+1}};if(a)up[a]={a:(st[a]?.a||0)+1};
      patch('peladas/'+d.p,{stats:up});toast('Gol de '+nm(g)+(a?' com passe de '+nm(a):'')+' lançado.');setTimeout(()=>sheetGol(d.p),60);break}
    case'gol-step':{const p=S.pel[d.p],v=Math.max(0,((p.stats||{})[d.j]?.[d.f]||0)+Number(d.d));patch('peladas/'+d.p,{stats:{[d.j]:{[d.f]:v}}});setTimeout(()=>sheetGol(d.p),60);break}
    case'vit':{const p=S.pel[d.p],vit=(p.vit||p.times.map(()=>0)).slice();vit[d.i]=Math.max(0,(vit[d.i]||0)+Number(d.d));patch('peladas/'+d.p,{vit});break}
    case'ir-encerrar':UI.sub='pos';UI.confirmEnd=true;render();setTimeout(()=>{const x=document.querySelector('#app .confirm [data-act="encerrar"]');if(x)x.scrollIntoView({block:'center',behavior:'smooth'})},60);break;
    case'confirm-end':UI.confirmEnd=d.v==='1';render();break;
    case'encerrar':{const p=S.pel[d.p],app=document.getElementById('app'),calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fim=()=>{UI.confirmEnd=false;UI.sub='presenca';UI.recemEnc=d.p;patch('peladas/'+d.p,{status:'encerrada',jogaram:jogaram(p),encerradaEm:Date.now(),...(aberto(p)?{precoDiaria:baseDivisao(p)}:{})});
        app.classList.remove('saindo');window.scrollTo({top:0,behavior:calmo?'auto':'smooth'});
        if(!calmo){app.classList.add('entrando');setTimeout(()=>app.classList.remove('entrando'),600)}};
      if(calmo)fim();else{app.classList.add('saindo');setTimeout(fim,260)}break}
    case'fechar-enc':UI.recemEnc=null;render();break;
    case'xr-pdf':{const x=((S.caixa[d.m]||{}).extras||{})[d.x];const blob=pdfRespostas(d.m,d.x);if(!blob)return;const fn=(semAc(x&&x.nome||'cobranca').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'cobranca')+'-'+d.m+'.pdf';
      const salvar=dl&&dl.save?dl.save({filename:fn,data:blob,type:'application/pdf'}):Promise.resolve((()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();return{status:'saved'}})());
      salvar.then(r=>{if(r&&r.status==='saved')toast('PDF pronto.')},e=>{if(e&&e.name!=='AbortError')toast('Não deu para gerar o PDF.')});break}
    case'camp-pdf':{const blob=pdfCampeonato(d.p),fn='campeonato-'+(d.d||'pelada')+'.pdf';
      const salvar=dl&&dl.save?dl.save({filename:fn,data:blob,type:'application/pdf'}):Promise.resolve((()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();return{status:'saved'}})());
      salvar.then(r=>{if(r&&r.status==='saved')toast('PDF pronto.')},e=>{if(e&&e.name!=='AbortError')toast('Não deu para gerar o PDF.')});break}
    case'prest-pdf':{const t=(document.getElementById('msg-text')||{}).value||msg('prestacao',{mes:d.m}),blob=pdfPrestacao(t),fn='prestacao-'+d.m+'.pdf';
      const salvar=dl&&dl.save?dl.save({filename:fn,data:blob,type:'application/pdf'}):Promise.resolve((()=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();a.remove();return{status:'saved'}})());
      salvar.then(r=>{if(r&&r.status==='saved')toast('PDF pronto.')},e=>{if(e&&e.name!=='AbortError')toast('Não deu para gerar o PDF.')});break}
    case'msg':{const ctx={};if(d.p)ctx.pel=S.pel[d.p];if(d.j)ctx.jid=d.j;if(d.m)ctx.mes=d.m;if(d.aviso){ctx.aviso=d.aviso;ctx.key=d.key}
      if(d.oa){ctx.oa=d.oa;const av=S.avisos[d.oa];if(av){const{last}=ocorrencias(av);if(Date.now()-last<36*3600e3&&!(av.feitos||{})[iso(last)]){ctx.aviso=d.oa;ctx.key=iso(last)}}}
      {const av=S.avisos[d.aviso||d.oa];if(d.v==='outro'&&av){ctx.titulo=av.titulo||'Outra mensagem';ctx.texto=av.texto||''}}
      if(d.rk&&d.p)ctx.rep={p:d.p,k:d.rk};sheetMsg(d.v,ctx);break}
    case'rep-feito':{const p=S.pel[d.p];if(p)patch('peladas/'+d.p,{rep:{...(p.rep||{}),[d.k]:true}});closeSheet();toast('Alerta tirado.');break}
    case'outro-agenda':{const titulo=((document.getElementById('msg-titulo')||{}).value||'').trim(),texto=(document.getElementById('msg-text').value||'').trim();
      if(!texto){toast('Escreva a mensagem primeiro.');return}sheetAviso(null,{tipo:'outro',titulo,texto});break}
    case'copy':{const t=document.getElementById('msg-text');navigator.clipboard?.writeText(t.value).then(()=>toast('Mensagem copiada.'),()=>{t.select();toast('Selecione e copie o texto.')})||(t.select(),toast('Selecione e copie o texto.'));break}
    case'aviso-feito':{const a=S.avisos[d.a];const feitos=Object.fromEntries(Object.entries({...(a.feitos||{}),[d.key]:true}).sort().slice(-12));put('avisos/'+d.a,{...a,feitos});closeSheet();toast('Alerta resolvido.');break}
    case'add-aviso':sheetAviso(null);break;
    case'txt-editar':sheetTextos(d.k);break;
    case'txt-etq':{const box=b.closest('.txt-mod'),u=window.__txtUlt&&box.contains(window.__txtUlt)?window.__txtUlt:box.querySelector('.txt-x'),e='['+d.e+']',i=u.selectionStart??u.value.length,f=u.selectionEnd??i;
      u.value=u.value.slice(0,i)+e+u.value.slice(f);u.focus();try{u.setSelectionRange(i+e.length,i+e.length)}catch(er){}txtPrevia(box);break}
    case'txt-restaurar':{const box=b.closest('.txt-mod'),P=MODELOS.MOD[box.dataset.m];box.querySelector('.txt-t').value=P.t;box.querySelector('.txt-x').value=P.x;txtPrevia(box);toast('Texto original restaurado. Toque em Salvar textos para valer.');break}
    case'txt-copiar':{const box=b.closest('.txt-mod'),txt=MODELOS.exemplo(box.querySelector('.txt-t').value)+'\n'+MODELOS.exemplo(box.querySelector('.txt-x').value);
      (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast('Copiado. Cole no WhatsApp e troque o que for exemplo.'),()=>toast('Não deu para copiar neste aparelho.'));break}
    case'txt-salvar':{if(!doisToques(b,'Toque de novo para salvar'))break;const T={...(cfg().textos||{})};
      document.querySelectorAll('.txt-mod').forEach(box=>{const m=box.dataset.m,t=box.querySelector('.txt-t').value.trim(),x=box.querySelector('.txt-x').value.trim();
        if(MODELOS.proprio({[m]:{t,x}},m))T[m]={t,x};else delete T[m]});
      put('config/geral',{...(S.config||{}),textos:T});closeSheet();toast('Textos salvos. As próximas notificações já saem assim.');break}
    case'edit-aviso':sheetAviso(d.a);break;
    case'save-aviso':{const id=d.a||uid('a'),old=d.a?S.avisos[d.a]:{};
      const tipo=document.getElementById('a-tipo').value,ex={};
      if(tipo==='outro'){ex.titulo=document.getElementById('a-titulo').value.trim();ex.texto=document.getElementById('a-texto').value.trim();if(!ex.texto){toast('Escreva a mensagem.');return}}
      put('avisos/'+id,{...old,...ex,tipo,dia:Number(document.getElementById('a-dia').value),hora:document.getElementById('a-hora').value||'09:00',ativo:document.getElementById('a-ativo').checked});closeSheet();toast('Aviso salvo.');break}
    case'del-aviso':if(!doisToques(b,b.classList.contains('ag-exc')?'Certeza?':'Toque de novo'))break;del('avisos/'+d.a);closeSheet();toast('Lembrete excluído.');break;
    case'aviso-onoff':{const a=S.avisos[d.a];if(!a)break;const on=b.checked;put('avisos/'+d.a,{...a,ativo:on});toast(on?'Ligado: o cartão volta a aparecer na aba Jogo.':'Desligado: não aparece mais na aba Jogo.');break}
    case'aviso-agenda':closeSheet();sheetAviso(d.a);break;
    case'msg-editar':{const t=document.getElementById('msg-text');if(t){t.focus();try{t.setSelectionRange(t.value.length,t.value.length)}catch(e){}}break}
    case'avisos-padrao':{const dia=cfg().dia??6,w=n=>(dia+n+7)%7;
      [['convocacao',w(-4),'09:00'],['cobrar',w(-2),'19:00'],['lista',w(-1),'20:00'],['pagamento',1,'10:00']]
        .forEach(([tipo,d2,hora])=>put('avisos/'+uid('a'),{tipo,dia:d2,hora,ativo:true}));toast('Agenda sugerida criada. Ajuste à vontade.');break}
    case'premio':break;
    case'avc':{const d=avDraft(),k=d&&b.dataset.k,on=b.checked;if(!k)return;
      if(k==='presenca'){d.off.presenca=!on;if(!on)SUB_LISTA.forEach(s=>d.nf[s]=false);else if(SUB_LISTA.every(s=>d.nf[s]===false))SUB_LISTA.forEach(s=>d.nf[s]=NOTIF[s].def)}
      else if(k.startsWith('nf:')){const s=k.slice(3);d.nf[s]=on;if(SUB_LISTA.includes(s)){if(on)d.off.presenca=false;else if(SUB_LISTA.every(x=>d.nf[x]===false))d.off.presenca=true}}
      else d.off[k]=!on;
      avRedesenha();break}
    case'avc-desfazer':UI.avd=null;avRedesenha();break;
    case'avc-salvar':{const d=avDraft();patch('config/geral',{pushOff:{...d.off},notif:{...d.nf}});UI.avd=null;toast('Salvo. Vale para a aba Avisos e para o sino.');setTimeout(avRedesenha,50);break}
    case'nf-limpar':{if(b.dataset.ok!=='1'){b.dataset.ok='1';b.classList.add('warn');b.textContent='Toque de novo para limpar';clearTimeout(b._t);b._t=setTimeout(()=>{b.dataset.ok='';b.classList.remove('warn');b.textContent='🧹 Limpar notificações'},4000);return}
      try{localStorage.setItem('pelada.limpo.'+GID+'.'+(myId||'x'),String(Date.now()))}catch(e){}toast('Notificações limpas.');sheetNotif();break}
    case'push-off':{const o={...(cfg().pushOff||{})};o[d.k]=!b.checked;patch('config/geral',{pushOff:o});toast(o[d.k]?'Desligado: esse aviso não vai mais ser enviado.':'Ligado de novo.');break}
    case'minha-pos-abrir':sheetMinhaPos();break;
    case'minha-pos':{const id=meuJogador();if(!id||!trocaPosAberta()){sheetMinhaPos();return}const de=J(id).pos;if(d.v===de){closeSheet();return}
      const pr=S.pres[myId]||{pel:{}};put('presencas/'+myId,{...pr,pos:d.v===S.jog[id].pos?null:d.v,posTroca:{de,para:d.v,t:Date.now()}});closeSheet();toast(`Pronto! Agora você joga de ${POS[d.v].toLowerCase()} neste grupo.`);break}
    case'apagar-sorteio':if(b.dataset.sure){patch('peladas/'+d.p,{times:null,goleiros:null,vit:null,publicado:false,sorteadoEm:null,publicadoEm:null});UI.sel=null;toast('Sorteio apagado. A troca de posição está aberta de novo.')}else{b.dataset.sure='1';b.textContent='Toque de novo para apagar'}break;
    case'jan':{const el=document.getElementById(d.f==='h'?'c-jan-h':'c-jan-m');let v=(Number(el.value)||0)+Number(d.d);
      if(d.f==='m'){const h=document.getElementById('c-jan-h');if(v>=60){v=0;h.value=Math.min(168,(Number(h.value)||0)+1)}else if(v<0){if((Number(h.value)||0)>0){v=45;h.value=Number(h.value)-1}else v=0}}
      el.value=Math.max(0,Math.min(d.f==='h'?168:59,v));break}
    case'fechar-votos':if(b.dataset.sure){patch('peladas/'+d.p,{avalAte:Date.now()});toast('Votação encerrada. As notas saem em instantes.')}else{b.dataset.sure='1';b.textContent='Toque de novo para encerrar a votação'}break;
    case'regra-nova':sheetRegra(d.v);break;
    case'rg-tog':{const rg=UI.rg;if(!rg)return;const max=Math.max(2,Math.ceil(vagasCfg()/(Number(cfg().times)||2)));if(rg.sel.has(d.j))rg.sel.delete(d.j);else{if(rg.sel.size>=max){toast(`No máximo ${max} jogadores (o tamanho de um time).`);return}rg.sel.add(d.j)}
      const sc=document.querySelector('.sheet').scrollTop;sheetRegra();document.querySelector('.sheet').scrollTop=sc;break}
    case'regra-salvar':{const rg=UI.rg;if(!rg||rg.sel.size<2)return;const ids=[...rg.sel];
      const rs=(cfg().restr||[]).slice();rs.push({tipo:rg.tipo,ids,a:ids[0],b:ids[1]});put('config/geral',{...(S.config||{}),restr:rs});UI.rg=null;closeSheet();toast('Regra salva.');break}
    case'regra-del':{const rs=(cfg().restr||[]).slice();rs.splice(Number(d.i),1);put('config/geral',{...(S.config||{}),restr:rs});toast('Regra apagada.');break}
    case'add-restr':{const a=document.getElementById('r-a').value,bb=document.getElementById('r-b').value;if(!a||!bb||a===bb){toast('Escolha dois jogadores diferentes.');return}F.restr.push({a,b:bb,tipo:d.v});renderRestr();break}
    case'del-restr':F.restr.splice(Number(d.i),1);renderRestr();break;
    case'voto':{const doc=S.pres[myId];if(!doc||!doc.jogador||d.j===doc.jogador)return;const v=Number(d.v);UI.votoAberto=d.p;
      const p=S.pel[d.p];if(!p||!posAberto(p)){toast('A avaliação desta pelada já fechou.');return}
      const mv=(S.votos||{})[myId]||{},vp={...((mv.v||{})[d.p]||{})};vp[d.j]=vp[d.j]===v?0:v;
      put('votos/'+myId,{jogador:doc.jogador,v:trim10({...(mv.v||{}),[d.p]:vp}),t:Date.now()});break}
    case'ajuste-zerar':{const j=S.jog[d.j];if(!j)return;const up={};for(const m of Object.keys(j.ajustes||{}))if(m.startsWith(String(UI.ano)))up[m]={g:0,a:0};
      patch('jogadores/'+d.j,{ajustes:up});sheetVerJog(d.j);toast('Ajustes zerados. Valem só os gols das peladas.');break}
    case'ajuste':{const j=S.jog[d.j];if(!j)return;const k=mesAtual(),cur={...((j.ajustes||{})[k]||{})};
      const{st}=temporada(UI.ano),aj=d.f==='g'?st[d.j].ajG:st[d.j].ajA;if(Number(d.d)<0&&(aj||0)<=0)return;
      cur[d.f]=(cur[d.f]||0)+Number(d.d);const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;patch('jogadores/'+d.j,{ajustes:{[k]:cur}});sheetVerJog(d.j);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'av-prazo':{UI.avPrazo=Number(d.v);const sc=document.querySelector('.sheet').scrollTop;sheetAvAdmin();document.querySelector('.sheet').scrollTop=sc;break}
    case'av-semnota':{UI.avModo=null;UI.avSel=new Set(d.v.split(','));sheetAvAdmin();break}
    case'av-admin':UI.avModo=null;UI.avSel=null;sheetAvAdmin();break;
    case'av-novo':UI.avModo=null;UI.avPrazo=null;UI.avSel=new Set(ativos());sheetAvAdmin();break;
    case'av-todos':UI.avModo='todos';UI.avPrazo=null;UI.avSel=new Set(ativos());sheetAvAdmin();break;
    case'av-tog':{UI.avSel.has(d.j)?UI.avSel.delete(d.j):UI.avSel.add(d.j);const sc=document.querySelector('.sheet').scrollTop;sheetAvAdmin();document.querySelector('.sheet').scrollTop=sc;break}
    case'av-sel':{const ids=ativos();UI.avSel=new Set(d.v==='todos'?ids:d.v==='novos'?ids.filter(x=>!S.jog[x].critGalera):[]);const sc=document.querySelector('.sheet').scrollTop;sheetAvAdmin();document.querySelector('.sheet').scrollTop=sc;break}
    case'av-criar':{if(!UI.avSel||!UI.avSel.size)return;const horas=UI.avPrazo||24,rid=uid('r');
      put('avaliacoes/'+rid,{criadoEm:Date.now(),fim:Date.now()+horas*36e5,alvos:[...UI.avSel],status:'aberta',v:2,por:myId});AV_POP.add(rid);UI.avSel=null;UI.avModo=null;UI.avPrazo=null;closeSheet();toast('Avaliação aberta! A galera já pode avaliar.');break}
    case'av-encerrar-p':if(b.dataset.sure){fecharRodada(d.r);toast('Avaliação encerrada. Notas atualizadas.')}else{b.dataset.sure='1';b.textContent='Toque de novo para encerrar'}break;
    case'av-encerrar':fecharRodada(d.r);closeSheet();toast('Avaliação encerrada. Estrelas e notas atualizadas.');break;
    case'av-cancelar':if(b.dataset.sure){const r=S.avals[d.r];put('avaliacoes/'+d.r,{...r,status:'cancelada'});closeSheet();toast('Avaliação cancelada.')}else{b.dataset.sure='1';b.textContent='Toque de novo para cancelar'}break;
    case'av-abrir':abrirAvaliar();break;
    case'fechar-sheet':closeSheet();break;
    case'av-incluir':{const ra=rodadaAberta();if(!ra)return;put('avaliacoes/'+ra[0],{...ra[1],alvos:[...new Set([...(ra[1].alvos||[]),...ativos()])]});toast('Agora a avaliação vale para todo o elenco.');setTimeout(sheetAvAdmin,50);break}
    case'av-salvar':{const ra=rodadaAberta();if(!ra){closeSheet();toast('A avaliação já fechou.');return}
      const v=meusAv(ra[0])[d.j]||{};if(!feitoAv(d.j,v)){const falta=critDe(d.j).filter(([c])=>!(Number(v[c])>0)).map(([,n])=>n);toast(`Falta marcar ${falta.length>1?falta.slice(0,-1).join(', ')+' e '+falta[falta.length-1]:falta[0]}.`);return}
      const ids=paraMimAvaliar(ra[1]),mv=meusAv(ra[0]),pend=ids.findIndex((x,i)=>i>UI.avi&&!feitoAv(x,mv[x])),pend0=ids.findIndex(x=>!feitoAv(x,mv[x]));
      if(pend0<0){closeSheet();toast('✓ Salvo! Pronto, você avaliou todo mundo. Dá para rever até o prazo.');break}
      UI.avi=pend>=0?pend:(UI.avi<ids.length-1?UI.avi+1:pend0);toast('✓ Salvo');sheetAvaliar();document.querySelector('.sheet').scrollTop=0;break}
    case'av-ir':UI.avi=Number(d.v);sheetAvaliar();document.querySelector('.sheet').scrollTop=0;break;
    case'av-voto':{const v=Number(d.v);votarAv(d.j,cur=>{const n={...cur};delete n.ns;n[d.c]=n[d.c]===v?0:v;return n});sheetAvaliar();break}
    case'av-ns':votarAv(d.j,cur=>cur.ns?{}:{ns:true});sheetAvaliar();break;
    case'time-nome':{const cor=Number(d.c);openSheet('Nome do time',`<div class="stack"><div class="row" style="gap:8px;flex-wrap:nowrap"><span class="sw" style="background:${CORES[cor].c};width:22px;height:22px;border-radius:6px;flex:none;border:1px solid var(--line)"></span><input type="text" id="tn-in" maxlength="24" placeholder="${nomePadrao(cor)}" value="${esc((cfg().nomesTimes||[])[cor]||'')}"></div>
      <p class="sub" style="margin:0">Ex.: Cobra, Lagartixa. Em branco volta a ser "${nomePadrao(cor)}". Vale para as próximas peladas também.</p><button class="btn primary block" data-act="time-nome-ok" data-c="${cor}">Salvar nome</button></div>`);setTimeout(()=>document.getElementById('tn-in')?.focus(),50);break}
    case'time-nome-ok':{const cor=Number(d.c),v=document.getElementById('tn-in').value.trim(),arr=CORES.map((_,i)=>(cfg().nomesTimes||[])[i]||'');arr[cor]=v;
      put('config/geral',{...(S.config||{}),nomesTimes:arr});closeSheet();toast('Nome do time salvo.');break}
    case'notas-pel':sheetNotasPelada(d.p);break;
    case'equipes-pel':sheetEquipes(d.p);break;
    case'jg':case'ed-jg':{const ed=d.act==='ed-jg';if(ed&&!UI.ed)return;const p=S.pel[d.p],J0=ed?UI.ed.jogos:JSON.parse(JSON.stringify(p.jogos||[])),g=J0[Number(d.g)];if(!g)return;
      const k=d.k,o={ga:'gb',gb:'ga',pa:'pb',pb:'pa'}[k];if(g[k]==null){g[k]=0;if(g[o]==null)g[o]=0;if(Number(d.d)>0)g[k]=1}else g[k]=Math.max(0,g[k]+Number(d.d));
      if((k==='ga'||k==='gb')&&g.ga!==g.gb){delete g.pa;delete g.pb}
      // se um resultado do mata-mata mudou, apaga as fases seguintes que dependiam dele
      {const ix=J0.indexOf(g),fs=['liga','r16','qf','sf','fin'],fi=fs.indexOf(g.fase);for(let i=J0.length-1;i>ix;i--)if(fs.indexOf(J0[i].fase)>fi&&J0[i].fase!==g.fase)J0.splice(i,1)}
      if(ed){const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetEditarPelada(UI.ed.pid);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc}else patch('peladas/'+d.p,{jogos:J0});break}
    case'jg-fim':{const ed=d.ed==='1';if(ed&&!UI.ed)return;const p=S.pel[d.p],J0=ed?UI.ed.jogos:JSON.parse(JSON.stringify(p.jogos||[])),g=J0[Number(d.g)];if(!g)return;
      const on=!feito(g);g.fim=on;if(on){if(g.ga==null)g.ga=0;if(g.gb==null)g.gb=0}
      if(!on){const ix=J0.indexOf(g),fs=['liga','r16','qf','sf','fin'],fi=fs.indexOf(g.fase);for(let i=J0.length-1;i>ix;i--)if(fs.indexOf(J0[i].fase)>fi&&J0[i].fase!==g.fase)J0.splice(i,1)}
      if(ed){const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetEditarPelada(UI.ed.pid);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc}else patch('peladas/'+d.p,{jogos:J0});
      if(on&&g.fase!=='liga'&&(g.ga||0)===(g.gb||0)&&(g.pa==null||g.pb==null||g.pa===g.pb))toast('Empate: marque os pênaltis para definir quem passa.');break}
    case'gol-add':UI.gl={pid:d.p,gi:Number(d.g),s:d.s,ed:d.ed==='1',j:null};sheetGolJogo();break;
    case'gol-passe':{const ed=d.ed==='1',g=(ed?UI.ed.jogos:(S.pel[d.p]||{}).jogos||[])[Number(d.g)],e=g&&(g.gols||[])[Number(d.i)];if(!e)return;UI.gl={pid:d.p,gi:Number(d.g),s:e.s,ed,j:e.j,ei:Number(d.i)};sheetGolJogo();break}
    case'gol-quem':if(UI.gl){UI.gl.j=d.j;sheetGolJogo()}break;
    case'gol-as':if(UI.gl&&UI.gl.j){const G=UI.gl;aplicarGol(G,d.j||null)}break;
    case'gol-voltar':{const G=UI.gl;UI.gl=null;if(G&&G.ed)sheetEditarPelada(G.pid);else closeSheet();break}
    case'gol-del':{const ed=d.ed==='1',p=S.pel[d.p],J0=ed?UI.ed.jogos:JSON.parse(JSON.stringify(p.jogos||[])),g=J0[Number(d.g)];if(!g||!g.gols)return;const e=g.gols[Number(d.i)];if(!e)return;
      g.gols=g.gols.filter((_,i)=>i!==Number(d.i));const k=e.s==='a'?'ga':'gb';g[k]=Math.max(0,(g[k]||0)-1);
      if(ed){const st=UI.ed.st;st[e.j]={...(st[e.j]||{}),g:Math.max(0,((st[e.j]||{}).g||0)-1)};if(e.as)st[e.as]={...(st[e.as]||{}),a:Math.max(0,((st[e.as]||{}).a||0)-1)};const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetEditarPelada(d.p);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc}
      else{const s0=p.stats||{},up={[e.j]:{g:Math.max(0,((s0[e.j]||{}).g||0)-1)}};if(e.as)up[e.as]={...(up[e.as]||{}),a:Math.max(0,((s0[e.as]||{}).a||0)-1)};patch('peladas/'+d.p,{jogos:J0,stats:up});toast('Gol apagado.')}break}
    case'pix-pagar':{const L=minhasPendencias(),x=L.find(y=>y.tipo===d.t&&y.ref===d.r&&y.jid===d.j);if(x&&x.tipo==='x'&&camposFalta(x.ref,x.jid).length){toast('Escolha primeiro.');sheetResp(x.ref,x.jid);break}if(x)sheetPix(x);break}
    case'xr-abrir':sheetResp(d.r,d.j);break;
    case'xr-op':{const R=UI.xr;if(!R)return;xrLer();R.v[d.c]=d.v;document.querySelectorAll(`[data-act="xr-op"][data-c="${d.c}"]`).forEach(x=>x.setAttribute('aria-pressed',x.dataset.v===d.v));break}
    case'xr-salvar':{const R=UI.xr,x=R&&extraDe(R.ref);if(!x)return;xrLer();
      const falta=(x.campos||[]).filter(c=>obrig(c)&&vazioCampo(R.v[c.id]));if(falta.length){toast('Escolha: '+falta.map(c=>c.n).join(', '));return}
      const uid=uidEu();
      const cur=(S.resp||{})[uid]||{};put('respExtras/'+uid,{...cur,[R.ref]:{j:R.jid,c:R.v,em:Date.now()}});UI.xr=null;closeSheet();
      toast(x.v>0&&!stPag((x.pag||{})[R.jid])&&mpOn()?'Pronto! Agora é só pagar com Pix.':'Pronto! Respostas salvas.');break}
    case'xr-ver':sheetRespostas(d.m,d.x);break;
    case'xr-copiar':{const x=((S.caixa[d.m]||{}).extras||{})[d.x];if(!x)return;const t=textoRespostas(d.m+'~'+d.x,x,(x.quem||[]).filter(id=>S.jog[id]).sort((a,c)=>nm(a).localeCompare(nm(c))));navigator.clipboard?.writeText(t).then(()=>toast('Lista copiada.'),()=>toast('Não deu para copiar.'));break}
    case'xc-campo-add':{const X=UI.xc;if(!X)return;xcLer();const c={id:'c'+Date.now().toString(36),t:'esc',obr:true,n:'Tamanho',op:[...TAM_PADRAO]};X.campos.push(c);xcRedesenha();break}
    case'xc-campo-del':{const X=UI.xc;if(!X)return;xcLer();X.campos.splice(Number(d.i),1);xcRedesenha();break}
    case'pix-copiar':{const t=document.getElementById('pix-cod');if(!t)return;navigator.clipboard?.writeText(t.value).then(()=>toast('Código copiado. Agora cole no app do banco.'),()=>{t.select();toast('Selecione e copie o código.')})||(t.select(),toast('Selecione e copie o código.'));break}
    case'pix-demo-pagar':{const x=UI.pixAberto;if(!x)return;const val={s:'pago',d:iso(new Date()),v:x.v,obs:'Pix automático',via:'pix'};if(x.tipo==='x'){const[mx,xid]=x.ref.split('~'),e=((S.caixa[mx]||{}).extras||{})[xid];if(e)gravarExtra(mx,xid,{...e,pag:{...(e.pag||{}),[x.jid]:val}})}else if(x.tipo==='m'){const cx=S.caixa[x.ref]||{mens:{},desp:[]};put('caixa/'+x.ref,{...cx,mens:{...(cx.mens||{}),[x.jid]:val}})}else patch('peladas/'+x.ref,{diarias:{[x.jid]:val}});break}
    case'mp-antes':if(demo){toast('Na demonstração não dá para conectar uma conta.');return}sheetAntesMP();break;
    case'mp-como':sheetComoMP();break;
    case'mp-trocar-conta':if(demo){toast('Na demonstração não dá para trocar de conta.');return}sheetTrocaConta();break;
    case'mp-trocar-ja':if(demo)return;b.disabled=true;b.textContent='Abrindo o Mercado Pago…';window.mpConta('desconectar').then(()=>window.mpConta('conectar')).then(r=>{if(r&&!r.url)setTimeout(()=>cfg().mpConectadoEm?sheetConfirmaMP():sheetCfg(),300)}).catch(e=>{b.disabled=false;b.textContent='Trocar agora';toast(e.message||'Não deu certo. Tente de novo.')});break;
    case'mp-notas':if(demo){toast('Na demonstração não há notas.');return}abrirNotasMP();break;
    case'mp-nota-pdf':{b.disabled=true;const t0=b.textContent;b.textContent='Gerando…';window.notasComissao('pdf',d.v).catch(e=>toast(e.message||'Não deu certo.')).finally(()=>{b.disabled=false;b.textContent=t0});break}
    case'mp-ok':closeSheet();toast('Pronto! O Pix da pelada cai nessa conta.');break;
    case'mp-trocar':if(demo)return;b.disabled=true;b.textContent='Desconectando…';window.mpConta('desconectar').then(()=>sheetTrocarMP(),e=>{b.disabled=false;b.textContent='Não, conectar outra conta';toast(e.message||'Não deu certo. Tente de novo.')});break;
    case'mp-conectar':if(demo){toast('Na demonstração não dá para conectar uma conta.');return}b.disabled=true;b.textContent='Abrindo o Mercado Pago…';(window.mpConta?window.mpConta('conectar'):Promise.reject(new Error('Indisponível.'))).then(r=>{if(r&&!r.url)setTimeout(()=>cfg().mpConectadoEm?sheetConfirmaMP():sheetCfg(),300)}).catch(e=>{b.disabled=false;b.textContent='Conectar Mercado Pago';toast(e.message||'Não deu certo. Tente de novo.')});break;
    case'mp-desconectar':if(demo){toast('Na demonstração não dá para desconectar.');return}if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Toque de novo';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Desconectar'}},3500);return}
      b.disabled=true;window.mpConta('desconectar').then(()=>{toast('Conta do Mercado Pago desconectada. O Pix automático foi desligado.');closeSheet()},e=>{b.disabled=false;toast(e.message||'Não deu certo. Tente de novo.')});break;
    case'pagou-x':{const e=((S.caixa[d.m]||{}).extras||{})[d.x];if(!e)return;const st=stPag((e.pag||{})[d.j]);if(st){sheetPag('x',d.m+'~'+d.x,d.j,d.m);break}if(!confirmaPag(b))break;
      const dt=dataLanc(d.m);gravarPag('x',d.m+'~'+d.x,d.j,{s:'pago',d:dt,v:Number(e.v)||0});toast(`${nm(d.j)}: pago em ${dBR(dt)}.`);break}
    case'pagou-x-mais':sheetPag('x',d.m+'~'+d.x,d.j,d.m);break;
    case'x-todos':{const e=((S.caixa[d.m]||{}).extras||{})[d.x];if(!e)return;const dt=dataLanc(d.m),pg={...(e.pag||{})};let n=0;for(const id of e.quem||[])if(S.jog[id]&&!stPag(pg[id])){pg[id]={s:'pago',d:dt,v:Number(e.v)||0};n++}gravarExtra(d.m,d.x,{...e,pag:pg});toast(`${n} pagamento(s) marcados em ${dBR(dt)}.`);break}
    case'x-nova':UI.xc={m:d.m,xid:null,sel:ativos()};sheetExtra();break;
    case'x-editar':{const e=((S.caixa[d.m]||{}).extras||{})[d.x];if(!e)return;UI.xc={m:d.m,xid:d.x,sel:(e.quem||[]).filter(id=>S.jog[id])};sheetExtra();break}
    case'xc-sel':{const X=UI.xc;if(!X)return;const on=b.checked;X.sel=on?[...new Set([...X.sel,d.j])]:X.sel.filter(x=>x!==d.j);const lb=document.querySelector('.sheet .field span b.num');if(lb)lb.textContent=X.sel.length;return}
    case'xc-quick':{const X=UI.xc;if(!X)return;xcLer();X.sel=d.v==='todos'?ativos():d.v==='ninguem'?[]:d.v==='mensal'?ativos().filter(id=>J(id).tipo==='mensalista'):(X.conf||[]).filter(id=>S.jog[id]);const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetExtra();const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'xc-salvar':{const X=UI.xc;if(!X)return;xcLer();const nome=(X.nome||'').trim(),v=Number(String(X.v||'').replace(',','.'));
      if(!nome){toast('Diga o que é a cobrança.');return}if(!(v>=0)||String(X.v||'').trim()===''){toast('Coloque o valor por pessoa.');return}if(!X.sel.length){toast('Escolha quem paga.');return}
      const e=X.xid?(((S.caixa[X.m]||{}).extras||{})[X.xid]||{}):{},xid=X.xid||('x'+Date.now().toString(36)),mx=(X.d||'').slice(0,7)||X.m;
      const fixos=Object.keys(e.pag||{}).filter(k=>pagoPorPix(e.pag[k])&&!X.sel.includes(k));const avisoPix=fixos.length?' '+fixos.map(nm).join(', ')+' já pagou por Pix e continua na lista.':'';if(fixos.length)X.sel=[...X.sel,...fixos];
      const campos=(X.campos||[]).filter(c=>TIPOS_CAMPO[c.t]).map(c=>({...c,n:String(c.n||'').trim()||TIPOS_CAMPO[c.t].n}));if(campos.some(c=>c.t==='esc'&&!(c.op||[]).length)){toast('Coloque as opções do campo '+(campos.find(c=>c.t==='esc'&&!(c.op||[]).length).n)+'.');return}
      const novo={...e,campos,nome,v:Math.round(v*100)/100,d:X.d||dataLanc(X.m),venc:X.venc||X.d||dataLanc(X.m),quem:X.sel,pag:Object.fromEntries(Object.entries(e.pag||{}).filter(([k])=>X.sel.includes(k))),criadoEm:e.criadoEm||Date.now()};
      if(X.xid&&mx!==X.m)gravarExtra(X.m,X.xid,null);gravarExtra(mx,xid,novo);if(mx!==UI.mes&&mx!==X.m)UI.mes=mx;closeSheet();toast((X.xid?'Cobrança atualizada.':`Cobrança criada para ${novo.quem.length} pessoa(s).`)+avisoPix);break}
    case'xc-apagar':{const X=UI.xc;if(!X||!X.xid)return;if(Object.values((((S.caixa[X.m]||{}).extras||{})[X.xid]||{}).pag||{}).some(pagoPorPix)){toast('Esta cobrança já recebeu Pix pelo app e não pode ser apagada. Para devolver, lance uma saída.');return}if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Toque de novo para apagar';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Apagar cobrança'}},3500);return}
      gravarExtra(X.m,X.xid,null);closeSheet();toast('Cobrança apagada.');break}
    case'dono-pago':{const j=d.j||meuJogador(),x=pendenciasDe(j).find(y=>y.tipo===d.t&&y.ref===d.r);if(x){pagarDono(x);closeSheet()}break}
    case'nahora-lista':sheetNaHora();break;
    case'nahora':{const x=pendenciasDe(d.j).find(y=>y.tipo===d.t&&y.ref===d.r)||(()=>{/* item fora da janela de 2 meses: monta na mão */const v=d.t==='m'?precoM(d.r):d.t==='d'?valorDe(S.pel[d.r],d.j):Number((((S.caixa[d.r.split('~')[0]]||{}).extras||{})[d.r.split('~')[1]]||{}).v)||0;
        const desc=d.t==='m'?'Mensalidade de '+MESES[Number(d.r.slice(5))-1].toLowerCase():d.t==='d'?(S.pel[d.r].extra?'Evento extra de ':EV()?'Evento de ':'Diária da pelada de ')+dShort(S.pel[d.r].data):((((S.caixa[d.r.split('~')[0]]||{}).extras||{})[d.r.split('~')[1]]||{}).nome||'Cobrança extra');return{tipo:d.t,ref:d.r,jid:d.j,v,desc}})();
      if(mpOn()&&ehDono(x.jid))toast('Dono da conta: o Pix tem que sair de outra conta (outro CPF).');
      if(mpOn())sheetPix(x);else openSheet('Cobrar na hora',`<div class="stack"><div class="banner due" style="display:block">Para cobrar pelo app, conecte o Mercado Pago da pelada em Ajustes. Todo pagamento por Pix passa por ele e é confirmado sozinho.</div><button class="btn primary block" data-act="cfg">Abrir ajustes</button></div>`);break}
    case'nahora-pago':{const dt=iso(new Date()),val={s:'pago',d:dt,v:Number(d.v)||0,obs:'Pix (QR na hora)'};gravarPag(d.t,d.r,d.j,val);closeSheet();toast(nm(d.j)+': pago.');break}
    case'jg-gerar':{const p=S.pel[d.p],nj=novosJogos(p);if(nj)patch('peladas/'+d.p,{jogos:nj});break}
    case'jg-prox':{const p=S.pel[d.p],nx=proximaFase(p);if(nx)patch('peladas/'+d.p,{jogos:[...(p.jogos||[]),...nx]});break}
    case'jg-zerar':if(b.dataset.sure){const up=statsSemJogos(S.pel[d.p]);patch('peladas/'+d.p,{jogos:null,...(Object.keys(up).length?{stats:up}:{})});toast('Tabela apagada, com os gols e assistências dos jogos.')}else{b.dataset.sure=1;b.textContent='Toque de novo para apagar';setTimeout(()=>{if(b.isConnected){delete b.dataset.sure;b.textContent='Apagar tabela de jogos'}},3500)}break;
    case'montar':UI.mt=null;sheetMontar(d.p);break;
    case'mt-time':case'mt-por':case'mt-tirar':{const M=UI.mt;if(!M)return;if(d.act==='mt-time')M.at=Number(d.i);else if(d.act==='mt-por'){M.asg[d.j]=M.at;M.ord=[...(M.ord||[]).filter(x=>x!==d.j),d.j]}else{delete M.asg[d.j];M.ord=(M.ord||[]).filter(x=>x!==d.j)}
      const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetMontar(M.pid);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'mt-set':{const M=UI.mt;if(!M)return;const i=Number(d.i);M.asg[d.j]=M.asg[d.j]===i?null:i;if(M.asg[d.j]==null)delete M.asg[d.j];const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetMontar(M.pid);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'mt-cancelar':UI.mt=null;closeSheet();break;
    case'mt-salvar':{const M=UI.mt;if(!M)return;const p=S.pel[d.p],l=lista(p,d.p),gol=!!cfg().golSorteio,ord={ZAG:0,LAT:1,VOL:2,MEI:3,ATA:4};
      const times=[...Array(M.T).keys()].map(i=>({cor:i,gk:null,ids:[]}));
      for(const[id,i] of Object.entries(M.asg)){if(i==null||!times[i]||!S.jog[id])continue;if(J(id).pos==='GOL'&&!times[i].gk)times[i].gk=id;else times[i].ids.push(id)}
      times.forEach(t=>t.ids.sort((a,b)=>ord[posLinha(a)]-ord[posLinha(b)]));
      const goleiros=gol?[]:l.gks.filter(id=>M.asg[id]==null);
      patch('peladas/'+d.p,{times,goleiros,nTimes:M.T,vit:times.map(()=>0),jogos:null,sorteadoEm:Date.now(),publicado:false,manual:true});UI.mt=null;UI.sel=null;closeSheet();toast('Times montados. Só os administradores estão vendo.');break}
    case'editar-pel':UI.ed=null;sheetEditarPelada(d.p);break;
    case'ed-cancelar':UI.ed=null;closeSheet();break;
    case'ed-vit':case'ed-st':{const E=UI.ed;if(!E)return;if(d.act==='ed-vit')E.vit[d.i]=Math.max(0,(E.vit[d.i]||0)+Number(d.d));else{const x=E.st[d.j]={...(E.st[d.j]||{})};x[d.f]=Math.max(0,(x[d.f]||0)+Number(d.d))}
      const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetEditarPelada(E.pid);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'ed-salvar':{const E=UI.ed;if(!E||E.pid!==d.p)return;const p=S.pel[d.p],o=p.stats||{},st={};
      for(const[id,x] of Object.entries(E.st)){const a=o[id]||{};if((x.g||0)!==(a.g||0)||(x.a||0)!==(a.a||0))st[id]={g:x.g||0,a:x.a||0}}
      const pr={};for(const k of['mvp','art','gar','def','gol','per'])if((E.pr[k]||null)!==((p.premios||{})[k]||null))pr[k]=E.pr[k]||null;
      const up={};if(Object.keys(st).length)up.stats=st;if(Object.keys(pr).length)up.premios=pr;if(p.times&&JSON.stringify(E.vit)!==JSON.stringify(p.vit||[]))up.vit=E.vit;if(JSON.stringify(E.jogos)!==JSON.stringify(p.jogos||[]))up.jogos=E.jogos;
      if(Object.keys(up).length)patch('peladas/'+d.p,up);UI.ed=null;closeSheet();toast(Object.keys(up).length?'Pelada atualizada.':'Nada foi alterado.');break}
    case'notas-editar':UI.rasc=null;sheetNotasPelada(d.p,true);break;
    case'stat-rasc':{if(!UI.rasc||UI.rasc.pid!==d.p)return;const s=UI.rasc.st[d.j]={...(UI.rasc.st[d.j]||{})};s[d.f]=Math.max(0,(s[d.f]||0)+Number(d.d));
      const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetNotasPelada(d.p,true);const sh2=document.querySelector('.sheet');if(sh2)sh2.scrollTop=sc;break}
    case'notas-salvar':{const R=UI.rasc;if(!R||R.pid!==d.p)return;const p=S.pel[d.p],o=p.stats||{},up={};
      for(const[id,x] of Object.entries(R.st)){const a=o[id]||{};if((x.g||0)!==(a.g||0)||(x.a||0)!==(a.a||0))up[id]={g:x.g||0,a:x.a||0}}
      if(Object.keys(up).length)patch('peladas/'+d.p,{stats:up});UI.rasc=null;sheetNotasPelada(d.p);toast(Object.keys(up).length?'Gols e assistências salvos.':'Nada foi alterado.');break}
    case'premios-pel':sheetPremios(d.p);break;
    case'acont-ver':sheetAconteceu(d.p);break;
    case'acont':{const p=S.pel[d.p],sim=d.v==='sim';if(!p||!doisToques(b,'Confirmar?'))break;
      patch('peladas/'+d.p,{aconteceu:sim,...(sim&&!p.jogaram?{jogaram:jogaramCru(p)}:{})});closeSheet();render();toast(sim?'Pronto! A pelada conta como jogo.':'Pronto! Essa pelada não conta.');break}
    case'votacao-pel':openSheet('Votação · '+dShort(S.pel[d.p].data),painelVotacaoPos(d.p,S.pel[d.p])||'<div class="empty">A votação já fechou.</div>');break;
    case'voto-salvar':{const pp=posJogoMeu();if(!pp)return;const[pid,p]=pp,j=meuJogador(),outros=jogaramV(p).filter(id=>id!==j&&S.jog[id]),meus=meusVotos(pid),falta=outros.filter(id=>!meus[id]);
      if(falta.length){toast(`Falta avaliar ${falta.length===1?nm(falta[0]):falta.length+' jogadores'}.`);return}
      UI.votoAberto=null;render();toast('✓ Votos salvos! Dá para mudar até '+quandoCurto(fimAval(p))+'.');window.scrollTo({top:0,behavior:'smooth'});break}
    case'voto-abrir':UI.votoAberto=UI.votoAberto===d.p?null:d.p;render();break;
    case'lanc-step':{const doc=S.pres[myId]||{},L=(doc.lanc||{})[d.p],ap=(S.pel[d.p].stats||{})[doc.jogador]||{};
      UI.lanc=UI.lanc||{};const r=UI.lanc[d.p]||{g:L?L.g:(ap.g||0),a:L?L.a:(ap.a||0)};r[d.f]=Math.max(0,Math.min(30,(r[d.f]||0)+Number(d.d)));UI.lanc[d.p]=r;render();break}
    case'lanc-enviar':{const doc=S.pres[myId];if(!doc||!doc.jogador)return;const L=(doc.lanc||{})[d.p],ap=(S.pel[d.p].stats||{})[doc.jogador]||{};
      const r=(UI.lanc&&UI.lanc[d.p])||{g:L?L.g:(ap.g||0),a:L?L.a:(ap.a||0)};
      put('presencas/'+myId,{...doc,lanc:trim10({...(doc.lanc||{}),[d.p]:{g:r.g||0,a:r.a||0,t:Date.now()}})});if(UI.lanc)delete UI.lanc[d.p];
      toast('Enviado! Agora um administrador precisa aprovar.');break}
    case'lanc-ok':{const doc=S.pres[d.u],L=doc&&doc.lanc&&doc.lanc[d.p];if(!L||!doc.jogador)return;
      patch('peladas/'+d.p,{stats:{[doc.jogador]:{g:L.g||0,a:L.a||0}},lancOk:{[d.u]:L.t}});toast(`Números de ${nm(doc.jogador)} aprovados.`);break}
    case'lanc-rec':{const doc=S.pres[d.u],L=doc&&doc.lanc&&doc.lanc[d.p];if(!L)return;patch('peladas/'+d.p,{lancRec:{[d.u]:L.t}});toast('Lançamento recusado.');break}
    case'gol-sorteio':{F.golSorteio=d.v==='1';document.querySelectorAll('#gol-pick button').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.v===d.v)));
      document.getElementById('gol-txt').textContent=F.golSorteio?'Um goleiro fixo por time. Goleiro não ocupa vaga de linha.':'Os goleiros ficam fora do sorteio e jogam como extras.';break}
    case'save-cfg':{const g=id=>document.getElementById(id).value;
      const ev=g('c-tipo')==='evento',dataEv=null,diaEv=Number(g('c-dia'));
      {const nt=Number(g('c-times'));if(nt&&nt!==Number(cfg().times))for(const[pid,p] of Object.entries(S.pel))if(!p.times&&p.status!=='encerrada'&&p.nTimes)patch('peladas/'+pid,{nTimes:null})}
      put('config/geral',{...(S.config||{}),evento:ev,dataEvento:dataEv,nome:g('c-nome').trim()||DEF_CFG.nome,cidade:(g('c-cidade')||'').trim(),uf:g('c-uf')||'',dia:diaEv,hora:g('c-hora')||'08:00',horaFim:g('c-fim')||maisHora(g('c-hora')||'08:00',60),localId:g('c-localid')||null,local:(S.locais[g('c-localid')]||{}).nome||'',times:Number(g('c-times')),vagas:Math.max(2,Math.min(60,Number(g('c-vagas'))||vagasCfg())),mensal:Number(g('c-mensal'))||0,diaria:Number(g('c-diaria'))||0,nivelPublico:document.getElementById('c-nivelpub').checked,mostrarAval:document.getElementById('c-mostraval').checked,golSorteio:F.golSorteio,janelaAval:lerJanela(),usarCaixa:!!document.getElementById('c-caixa')?.checked,...(document.getElementById('c-mpdono')?{mpDonoJid:g('c-mpdono')||null}:{}),convAuto:g('c-convauto')==='1',vencMens:Math.min(28,Math.max(1,Number(g('c-vencmens'))||10)),pixRepassa:!!document.getElementById('c-pixrepassa')?.checked,formato:g('c-formato')||'conv',idaVolta:document.getElementById('c-idavolta').checked,nClass:Number(g('c-nclass'))||2,nomesTimes:CORES.map((_,i)=>g('c-tn'+i).trim()),restr:F.restr});
      if(window.sincronizarGrupo)window.sincronizarGrupo({nome:g('c-nome').trim()||DEF_CFG.nome,dia:diaEv,hora:g('c-hora')||'08:00',evento:ev,data:dataEv});
      closeSheet();toast('Ajustes salvos.');break}
    case'pagou-m':case'pagou-d':{const kind=d.act==='pagou-m'?'m':'d',key=kind==='m'?d.m:d.p,src=kind==='m'?((S.caixa[key]||{}).mens||{}):((S.pel[key]||{}).diarias||{}),st=stPag(src[d.j]);
      if(st){sheetPag(kind,key,d.j,kind==='m'?d.m:S.pel[key].data.slice(0,7));break}
      if(!confirmaPag(b))break;
      const m=kind==='m'?d.m:S.pel[key].data.slice(0,7),c=cfg(),dt=dataLanc(m);if(kind==='m'){UI.recemPag=UI.recemPag||{};UI.recemPag[m+':'+d.j]=1}gravarPag(kind,key,d.j,{s:'pago',d:dt,v:kind==='m'?precoM(key):valorDe(S.pel[key],d.j)});toast(`${nm(d.j)}: pago em ${dBR(dt)}.`);break}
    case'pg-pct':{document.getElementById('pg-valor').value=d.v;b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));break}
    case'preco-pel':{const p=S.pel[d.p],m=p.data.slice(0,7);openSheet((PA(p)?'Valor do evento de ':'Diária da pelada de ')+dShort(p.data),`<div class="stack"><p class="sub" style="margin:0">${PA(p)?'Quanto cada atleta paga nesta pelada. Coloque 0 para não cobrar.':'Ex.: precisando de diarista, baixa o valor só nesta pelada. Coloque 0 para não cobrar. Quem já pagou não muda.'}</p>
      <label class="field"><span>${PA(p)?'Valor por atleta (R$)':'Valor da diária (R$)'}</span><input type="number" id="pp-v" inputmode="decimal" min="0" step="0.01" value="${precoDP(p)||''}"></label>
      ${PA(p)?'':`<div class="seg">${[[1,'Normal'],[.5,'50% off'],[0,'Sem cobrança']].map(([f,t])=>`<button type="button" data-act="pp-pct" data-v="${Math.round(precoD(m)*f*100)/100}">${t}${f?' · '+BRL(precoD(m)*f):''}</button>`).join('')}</div>`}
      <button class="btn primary block" data-act="preco-pel-ok" data-p="${d.p}">Salvar</button>
      <button class="btn block" data-act="pel-desc" data-p="${d.p}">👥 Quem paga quanto (descontos e isenções)</button></div>`);break}
    case'pp-pct':document.getElementById('pp-v').value=d.v;break;
    case'preco-pel-ok':{const p=S.pel[d.p],v=Number(String(document.getElementById('pp-v').value).replace(',','.'));const n=PA(p)?(isNaN(v)?0:v):(isNaN(v)||v===precoD(p.data.slice(0,7))?null:v);if(PA(p)&&n>0&&!CX())patch('config/geral',{usarCaixa:true});
      const old=precoDP(p),up={};for(const[k,x] of Object.entries(p.diarias||{}))if(x===true)up[k]={s:'pago',v:old};
      patch('peladas/'+d.p,{precoDiaria:n,...(Object.keys(up).length?{diarias:up}:{})});closeSheet();toast((PA(p)?'Valor por atleta: ':'Diária desta pelada: ')+BRL(n??precoD(p.data.slice(0,7)))+'.');break}
    case'pagou-m-mais':sheetPag('m',d.m,d.j,d.m);break;
    case'pagou-d-mais':sheetPag('d',d.p,d.j,S.pel[d.p].data.slice(0,7));break;
    case'pag-set':{const v=d.v==='deve'?false:{s:d.v,d:document.getElementById('pg-data').value||iso(new Date()),v:d.v==='isento'?0:Number(String(document.getElementById('pg-valor').value).replace(',','.'))||0,obs:document.getElementById('pg-obs').value.trim()};
      gravarPag(d.k,d.key,d.j,v);closeSheet();toast(d.v==='deve'?'Voltou para "deve".':d.v==='isento'?nm(d.j)+' isento.':nm(d.j)+' pago.');break}
    case'diarias-todas':{const p=S.pel[d.p],c=cfg(),dt=dataLanc(p.data.slice(0,7)),up={};if(!aberto(p))for(const id of jogaram(p))if(pagaEm(p,id)&&valorDe(p,id)>0&&!stPag((p.diarias||{})[id]))up[id]={s:'pago',d:dt,v:valorDe(p,id)};patch('peladas/'+d.p,{diarias:up});toast(`${Object.keys(up).length} diária(s) pagas em ${dBR(dt)}.`);break}
    case'add-lanc':{const ds=document.getElementById('desp-d').value.trim(),v=Number(String(document.getElementById('desp-v').value).replace(',','.'));
      if(!ds||!v){toast('Coloque a descrição e o valor.');return}const cx=S.caixa[d.m]||{mens:{},desp:[]},f=d.t==='ent'?'ent':'desp',dt=dataLanc(d.m);
      const rf=(document.getElementById('desp-ref')||{}).value||'';UI.despRef=rf;document.getElementById('desp-d').value=document.getElementById('desp-v').value='';put('caixa/'+d.m,{...cx,[f]:[...(cx[f]||[]),{id:uid('d'),d:ds,v,dt,...(rf?{ref:rf}:{})}]});toast((d.t==='ent'?'Entrada':'Saída')+' lançada em '+dBR(dt)+'.');break}
    case'aj-novo':{const m=d.m,fim=Math.round((saldoAnterior(m)+caixaMes(m).saldo)*100)/100,[y,mm]=m.split('-').map(Number);UI.aj={m,base:fim};
      openSheet('Ajuste de saldo',`<div class="stack"><p class="sub" style="margin:0">Saldo em conta no fim de ${MESES[mm-1].toLowerCase()}/${y}, pelas contas do app: <b class="num">${BRL(fim)}</b>. Confira com o extrato do banco. O ajuste fica lançado em ${MESES[mm-1].toLowerCase()} e passa para os meses seguintes.</p>
        <label class="field"><span>Quanto tem de verdade em conta? (R$)</span><input type="number" id="aj-saldo" inputmode="decimal" step="0.01" value="${fim}"></label>
        <button class="btn block" data-act="aj-zerar">Zerar o saldo em conta</button>
        <div class="sub" id="aj-dif">Ajuste: ${BRL(0)}</div>
        <label class="field"><span>Motivo (obrigatório)</span><input type="text" id="aj-motivo" maxlength="120" placeholder="Ex.: dinheiro devolvido, troco, erro de lançamento"></label>
        <p class="sub" style="margin:0">O ajuste aparece no extrato e na prestação de contas, com o motivo e quem fez.</p>
        <button class="btn primary block" data-act="aj-ok">Salvar ajuste</button></div>`);break}
    case'aj-zerar':{const i=document.getElementById('aj-saldo');if(i){i.value=0;ajDif()}break}
    case'aj-ok':{const A0=UI.aj;if(!A0)return;const alvo=Number(String(document.getElementById('aj-saldo').value).replace(',','.')),mot=document.getElementById('aj-motivo').value.trim();
      if(isNaN(alvo)){toast('Coloque o saldo certo do mês.');return}const v=Math.round((alvo-A0.base)*100)/100;if(!v){toast('O saldo em conta já está nesse valor.');return}if(!mot){toast('Escreva o motivo do ajuste.');return}
      const cx=S.caixa[A0.m]||{mens:{},desp:[]};put('caixa/'+A0.m,{...cx,ajustes:[...(cx.ajustes||[]),{id:uid('a'),v,motivo:mot,dt:dataLanc(A0.m),por:meuJogador()||'',em:Date.now()}]});UI.aj=null;closeSheet();toast('Ajuste de '+sinal(v)+' salvo.');break}
    case'aj-del':{const cx=S.caixa[d.m];if(!cx)return;if(UI.delArm!==d.id){armarDel(d.id);return}UI.delArm=null;put('caixa/'+d.m,{...cx,ajustes:(cx.ajustes||[]).filter(x=>x.id!==d.id)});break}
    case'del-lanc':{const cx=S.caixa[d.m],f=d.t==='ent'?'ent':'desp',it=((cx&&cx[f])||[]).find(x=>x.id===d.id);if(!cx||!it)return;
      if(UI.delArm!==d.id){armarDel(d.id);return}UI.delArm=null;put('caixa/'+d.m,{...cx,[f]:(cx[f]||[]).filter(x=>x.id!==d.id)});toast((d.t==='ent'?'Entrada':'Saída')+' apagada.');break}
  }
});
function npQpAtualiza(){const box=document.getElementById('np-qp'),v=document.getElementById('np-valor');if(!box||!v)return;UI.npValor=v.value;const pa=EV()||UI.npTipo==='extra';
  box.innerHTML=htmlQuemPaga(ativos().filter(id=>pa||J(id).tipo==='diarista').sort((a,b)=>nm(a).localeCompare(nm(b))),UI.npDesc||{},Number(String(v.value).replace(',','.'))||0,'npd')}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='np-valor')npQpAtualiza();if(e.target&&e.target.id==='aj-saldo')ajDif()});
document.addEventListener('change',e=>{
  {const t=e.target;if(t.dataset&&(t.dataset.actCh==='av-dia'||t.dataset.actCh==='av-hora')){const a=S.avisos[t.dataset.a];if(a){put('avisos/'+t.dataset.a,{...a,[t.dataset.actCh==='av-dia'?'dia':'hora']:t.dataset.actCh==='av-dia'?Number(t.value):t.value});toast('Dia e hora salvos.')}return}}
  if(e.target.id==='filtro-mais'){UI.filtro=e.target.value||'todos';render();return}
  if(e.target.id==='a-tipo'){const o=document.getElementById('a-outro');if(o)o.hidden=e.target.value!=='outro'}
  if(e.target.dataset&&e.target.dataset.np)guardarNp(e.target);
  const t=e.target;
  if(t.dataset.act==='npd-sel'||t.dataset.act==='ds-sel'){const form=t.dataset.act==='npd-sel',m=form?{...(UI.npDesc||{})}:(UI.dsc?UI.dsc.map:null);if(!m)return;const j=t.dataset.j,v=t.value;
    if(v==='cheio')delete m[j];else if(v==='isento')m[j]={isento:true};else if(v==='v'){const p=!form&&UI.dsc&&S.pel[UI.dsc.pid];m[j]={v:form?(Number(String(document.getElementById('np-valor')?.value||'').replace(',','.'))||0):precoDP(p)}}else m[j]={pct:Number(v)/100};
    if(form){UI.npDesc=m;npQpAtualiza()}else{const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetDescontos();const s2=document.querySelector('.sheet');if(s2)s2.scrollTop=sc}return}
  if(t.id==='aj-saldo'){ajDif();return}
  // nº de times desta pelada: grava e refaz a conta de jogos do formato
  if(t.id==='nt'&&t.dataset.p){const p=S.pel[t.dataset.p];if(p&&!p.times)patch('peladas/'+t.dataset.p,{nTimes:Number(t.value)});return}
  if(t.dataset.act==='npd-v'){const m={...(UI.npDesc||{})},v=Number(String(t.value).replace(',','.'));if(t.value===''||isNaN(v))delete m[t.dataset.j];else m[t.dataset.j]={v:Math.max(0,Math.round(v*100)/100)};UI.npDesc=m;npQpAtualiza();return}

  if(t.dataset.act==='ds-v'&&UI.dsc){const v=Number(String(t.value).replace(',','.'));if(t.value===''||isNaN(v))delete UI.dsc.map[t.dataset.j];else UI.dsc.map[t.dataset.j]={v:Math.max(0,Math.round(v*100)/100)};const sh=document.querySelector('.sheet'),sc=sh?sh.scrollTop:0;sheetDescontos();const s2=document.querySelector('.sheet');if(s2)s2.scrollTop=sc;return}
  if(t.id==='c-formato'){const iv=document.getElementById('cfg-iv'),nc=document.getElementById('cfg-nc');if(iv)iv.hidden=!['liga','ligamm'].includes(t.value);if(nc)nc.hidden=t.value!=='ligamm'}
  if(t.dataset.act==='cmp'){UI.cmp=t.value||null;const sc=document.querySelector('.sheet').scrollTop;sheetVerJog(t.dataset.j);document.querySelector('.sheet').scrollTop=sc}
  if(t.dataset.act==='mt-n'&&UI.mt){UI.mt.T=Number(t.value);sheetMontar(UI.mt.pid);return}
  if(t.dataset.act==='formato'){const p=S.pel[t.dataset.p];const up=statsSemJogos(p),go=()=>patch('peladas/'+t.dataset.p,{formato:t.value,jogos:null,...(Object.keys(up).length?{stats:up}:{})});if((p.jogos||[]).some(g=>g.ga!=null)&&!confirm('Trocar o formato apaga a tabela de jogos, os placares e os gols e assistências marcados nos jogos. Continuar?')){render();return}go();return}
  if(t.dataset.act==='ida-volta'){patch('peladas/'+t.dataset.p,{idaVolta:t.checked,jogos:null});return}
  if(t.dataset.act==='n-class'){const p=S.pel[t.dataset.p];patch('peladas/'+t.dataset.p,{nClass:Number(t.value),jogos:(p.jogos||[]).filter(g=>g.fase==='liga')});return}
  if(t.dataset.act==='ed-pr'&&UI.ed){UI.ed.pr[t.dataset.f]=t.value||null;return}
  if(t.dataset.act==='convoc-cor-livre'){const cur=coresConvoc();patch('config/geral',{artCores:{...cur,[t.dataset.k]:t.value}});sheetConvocArte(t.dataset.p);return}
  if(t.id==='cx-data'){UI.cxData=t.value||null;render();return}
  if(t.id==='cx-pm'||t.id==='cx-pd'){const m=t.dataset.m,cx=S.caixa[m]||{mens:{},desp:[]},v=t.value===''?null:Number(String(t.value).replace(',','.'));
    // quem já pagou continua com o valor antigo
    let mens=cx.mens||{};if(t.id==='cx-pm'){const old=precoM(m);mens=Object.fromEntries(Object.entries(mens).map(([k,x])=>[k,x===true?{s:'pago',v:old}:x]))}
    else for(const[pid,p] of Object.entries(S.pel))if(p.data.startsWith(m)&&p.precoDiaria==null){const old=precoD(m),up={};for(const[k,x] of Object.entries(p.diarias||{}))if(x===true)up[k]={s:'pago',v:old};if(Object.keys(up).length)patch('peladas/'+pid,{diarias:up})}
    put('caixa/'+m,{...cx,mens,[t.id==='cx-pm'?'precoMensal':'precoDiaria']:v});toast('Valor de '+MESES[Number(m.slice(5))-1].toLowerCase()+' salvo.');return}
  if(t.dataset.act==='premio'){patch('peladas/'+t.dataset.p,{premios:{[t.dataset.f]:t.value||null}})}
  if(t.dataset.act==='ano'){UI.ano=Number(t.value);render()}
  if(t.id==='c-escudo'&&t.files&&t.files[0]){window.redimEscudo(t.files[0]).then(d=>sheetEscudoFundo(d),()=>toast('Não consegui abrir essa imagem. Tente outra.'));return}
  if(t.id==='f-foto'&&t.files&&t.files[0]&&F){window.redimFoto(t.files[0]).then(d=>{F.foto=d;renderJogForm()},e=>{if(!e||e.code!=='cancelado')toast('Não consegui abrir essa foto neste celular. Tire uma na hora pela câmera ou escolha outra da galeria.')});t.value=''}
  if(t.dataset.f&&F){F[t.dataset.f]=t.value}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.dataset.in==='busca'){UI.busca=t.value;render()}
  if(t.dataset.f&&F)F[t.dataset.f]=t.value;
  if(t.dataset.mapa)atualizarPrevia(t);
  if(t.dataset.np)guardarNp(t);
  if(t.id==='msg-text'||t.id==='msg-titulo'){const a=document.getElementById('wa-link'),ti=((document.getElementById('msg-titulo')||{}).value||'').trim(),tx=(document.getElementById('msg-text')||{}).value||'';if(a)a.href=a.href.split('?')[0]+'?text='+encodeURIComponent(ti?'*'+ti+'*\n\n'+tx:tx)}
});
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const sh=document.getElementById('sheet'),ob=document.getElementById('ob');if(sh&&sh.innerHTML)closeSheet();else if(ob&&!ob.hidden)obFechar()});
setInterval(()=>{if(!document.getElementById('sheet').innerHTML&&!campoEmUso())render()},60000);


/* ---------- primeiro acesso (simulação, nada é salvo) ---------- */
let OB={step:'boas',pos:'MEI',tipo:'organizar'};
function obAbrir(){OB={step:'boas',pos:'MEI',tipo:'organizar'};document.getElementById('ob').hidden=false;obRender()}
function obFechar(){const ob=document.getElementById('ob');if(ob)ob.hidden=true}
function obRender(){
  const el=document.getElementById('ob'),st=OB.step;
  const top=(back)=>`<div class="ob-top">${back?`<button class="btn sm" data-act="ob" data-v="${back}">‹ Voltar</button>`:'<span></span>'}<span class="ob-sim">Simulação</span><button class="btn sm" data-act="ob-sair">Sair</button></div>`;
  const prog=(n,t)=>`<div class="ob-prog">${Array.from({length:t},(_,i)=>`<i class="${i<n?'on':''}"></i>`).join('')}</div>`;
  let h='';
  if(st==='boas')h=top()+`<div class="ob-hero"><div class="ob-logo">Pelota<br><span>FC</span></div><p>Organize a pelada, sorteie times equilibrados e acompanhe quem é o craque da galera.</p></div>
    <button class="btn primary block" data-act="ob" data-v="criar">Criar conta</button>
    <button class="btn block" data-act="ob" data-v="login">Já tenho conta</button>
    <div class="ob-div">ou</div>
    <button class="btn block" data-act="ob" data-v="convite">Recebi um convite</button>`;
  if(st==='login')h=top('boas')+`<h2>Entrar</h2><p class="lead">Bem-vindo de volta.</p>
    <button class="btn block ob-google" data-act="ob" data-v="minhas">Continuar com o Google</button>
    <div class="ob-div">ou com e-mail</div>
    <label class="field"><span>E-mail</span><input type="text" id="ob-email" inputmode="email" placeholder="seu@email.com"></label>
    <label class="field"><span>Senha</span><input type="password" id="ob-senha" placeholder="••••••••"></label>
    <button class="ob-link" data-act="ob-toast" data-v="Enviaríamos um link para criar uma nova senha.">Esqueci minha senha</button>
    <button class="btn primary block" data-act="ob" data-v="minhas">Entrar</button>
    <p class="sub" style="text-align:center">Não tem conta? <button class="ob-link" data-act="ob" data-v="criar">Criar conta</button></p>`;
  if(st==='criar')h=top('boas')+prog(1,3)+`<h2>Criar conta</h2><p class="lead">Leva menos de um minuto.</p>
    <button class="btn block ob-google" data-act="ob" data-v="escolha">Continuar com o Google</button>
    <div class="ob-div">ou com e-mail</div>
    <label class="field"><span>Nome</span><input type="text" id="ob-nome" placeholder="Seu nome completo"></label>
    <label class="field"><span>E-mail</span><input type="text" id="ob-email2" inputmode="email" placeholder="seu@email.com"></label>
    <label class="field"><span>Senha</span><input type="password" id="ob-senha2" placeholder="Mínimo de 8 caracteres"></label>
    <button class="btn primary block" data-act="ob" data-v="escolha">Continuar</button>
    <p class="sub" style="text-align:center;margin:0">Ao continuar, você aceita os <a href="/termos.html" target="_blank" rel="noopener">Termos de uso</a> e a <a href="/privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>.</p>`;
  if(st==='escolha')h=top('criar')+prog(2,3)+`<h2>O que você quer fazer?</h2><p class="lead">Dá para fazer as duas coisas depois. Escolha por onde começar.</p>
    <button class="ob-opt" data-act="ob-tipo" data-v="organizar"><span class="ic">📋</span><span class="grow"><b>Organizar uma pelada</b><span class="sub">Crie a pelada, convide a galera e vire o administrador.</span></span></button>
    <button class="ob-opt" data-act="ob-tipo" data-v="jogar"><span class="ic">⚽</span><span class="grow"><b>Jogar numa pelada</b><span class="sub">Recebeu um convite? Entre com o link ou o código.</span></span></button>
`;
  if(st==='perfil'){const pos=OB.pos;h=top('escolha')+prog(3,3)+`<h2>Seu perfil de jogador</h2><p class="lead">É assim que a galera vai te ver.</p>
    <label class="field"><span>Apelido</span><input type="text" id="ob-ap" placeholder="Como te chamam no campo"></label>
    <label class="field"><span>WhatsApp</span><input type="tel" id="ob-tel" placeholder="(81) 99999-9999"></label>
    <div class="field"><span>Posição principal</span><div class="pick">${Object.entries(POS).map(([k,n])=>`<button data-act="ob-pos" data-v="${k}" aria-pressed="${pos===k}">${n}</button>`).join('')}</div></div>
    <p class="sub" style="margin:0">Sua nota inicial é dada por quem te convidou. Se você já joga em outra pelada do app, pode compartilhar sua nota depois.</p>
    <button class="btn primary block" data-act="ob" data-v="${OB.tipo==='organizar'?'nova':'convite'}">Continuar</button>`}
  if(st==='convite')h=top(OB.tipo==='jogar'?'perfil':'boas')+`<h2>Você foi convidado!</h2>
    <div class="ob-inv"><div class="h"><span class="sub" style="color:inherit;opacity:.85">Marcelo te convidou para</span><b>Pelada do Sábado</b></div>
    <div class="b"><div>📅 Todo sábado, 08:00</div><div>📍 Arena Boa Viagem · Recife</div><div>👥 20 jogadores · mensal R$ 80 ou diária R$ 20</div><div class="nivel">${starsHTML(3)} Nível 3 de 5</div></div></div>
    <label class="field"><span>Entrar como</span><div class="pick"><button data-act="ob-toast" data-v="Mensalista: entra direto na lista quando tem vaga." aria-pressed="true">Mensalista</button><button data-act="ob-toast" data-v="Diarista: o administrador libera sua vaga a cada pelada.">Diarista</button></div></label>
    <label class="row"><input type="checkbox" id="ob-share"> Compartilhar minha nota com o administrador</label>
    <button class="btn primary block" data-act="ob" data-v="${OB.tipo==='jogar'?'minhas':'criar'}">${OB.tipo==='jogar'?'Aceitar convite':'Criar conta para aceitar'}</button>
    <p class="sub" style="margin:0">Sem um link? <button class="ob-link" data-act="ob-toast" data-v="O jogador poderia digitar o código de 6 letras da pelada.">Digitar código da pelada</button></p>`;
  if(st==='nova')h=top('perfil')+`<h2>Criar sua pelada</h2><p class="lead">Depois você ajusta tudo nos Ajustes.</p>
    <label class="field"><span>Nome da pelada</span><input type="text" id="ob-pn" value="Pelada do Sábado"></label>
    <div class="grid2"><label class="field"><span>Dia fixo</span><select id="ob-pd">${DIAS.map((d,i)=>`<option ${i===6?'selected':''}>${d}</option>`).join('')}</select></label>
    <label class="field"><span>Horário</span><input type="time" id="ob-ph" value="08:00"></label></div>
    <div class="field"><span>Onde?</span><button class="btn block" data-act="ob-toast" data-v="Aqui você escolhe um local que já usou ou cadastra um novo.">📍 Escolher o local</button></div>
    <div class="grid2"><label class="field"><span>Times</span><select id="ob-pt"><option>2</option><option>3</option><option>4</option></select></label>
    <label class="field"><span>Jogadores de linha por time</span><input type="number" id="ob-pp" value="5" min="3" max="11"></label></div>
    <div class="grid2"><label class="field"><span>Mensalidade (R$)</span><input type="number" id="ob-pm" value="80"></label><label class="field"><span>Diária (R$)</span><input type="number" id="ob-pdi" value="20"></label></div>
    <button class="btn primary block" data-act="ob" data-v="convidar">Criar pelada</button>`;
  if(st==='convidar')h=top('nova')+`<h2>Chame a galera</h2><p class="lead">Mande o link no grupo. Cada um cria a conta e entra direto na sua pelada.</p>
    <div class="ob-inv"><div class="h"><b>Pelada do Sábado</b></div><div class="b"><div class="sub">Link de convite</div><div class="num" style="font-weight:700;word-break:break-all">pelotafc.app/c/SAB8H2</div><div class="sub">Código: <b>SAB8H2</b></div></div></div>
    <button class="btn block" data-act="ob-toast" data-v="Abriria o WhatsApp com o convite pronto.">Enviar convite no WhatsApp</button>
    <button class="btn block" data-act="ob-toast" data-v="Link copiado (simulação).">Copiar link</button>
    <button class="btn primary block" data-act="ob" data-v="minhas">Ir para minhas peladas</button>`;
  if(st==='minhas')h=top()+`<h2>Minhas peladas</h2><p class="lead">Olá! Escolha uma pelada para abrir.</p>
    <div class="sub" style="font-weight:700">ADMINISTRO</div>
    <button class="ob-pel" data-act="ob-entrar" data-v="adm"><div class="av bg-MEI">PS</div><span class="grow"><b>Pelada do Sábado</b><span class="sub">Sábado 08:00 · Arena Boa Viagem</span></span><span class="badge2">ADMIN</span></button>
    <div class="sub" style="font-weight:700">JOGO</div>
    <button class="ob-pel" data-act="ob-entrar" data-v="jog"><div class="av bg-ATA">RA</div><span class="grow"><b>Racha dos Amigos</b><span class="sub">Quarta 20:00 · Quadra do Bairro · você confirmou</span></span><span class="badge2 j">JOGADOR</span></button>
    <button class="btn block" data-act="ob" data-v="nova">+ Criar outra pelada</button>
    <button class="btn block" data-act="ob" data-v="convite">Entrar com convite</button>
    <p class="sub" style="margin:0">Abrir uma pelada leva para a tela que você já conhece, como administrador ou como jogador.</p>`;
  el.innerHTML=`<div class="ob-in">${h}</div>`;el.scrollTop=0;
}

/* ---------- demonstração ---------- */
// desenhos de pessoas (feitos aqui, sem foto de ninguém) para preencher os cartões da demonstração
const AV_PELE=['#F6D2B6','#EDB98A','#D99B6C','#B87A4B','#8D5A3B','#5E3A26'],AV_CAB={pr:'#1E1A18',ce:'#3B2519',ca:'#6B3E22',cc:'#9A6A3C',lo:'#D9AE5F',ru:'#B5522C',gr:'#B9B4AE'};
// [pele, cor do cabelo, cabelo, barba, óculos, fundo, camisa, gola]
const AV_GENTE=[[1,'ce','lado','rala','','#7EC8C9','#F2C230','time'],[3,'pr','black','cav','','#F2727A','#2D9CDB','time'],[2,'ca','topete','','','#F7C948','#1B6A36','redonda'],[0,'ru','cachos','cheia','red','#A9C6F5','#E8742A','polo'],
  [4,'pr','raspado','','','#C9A6E8','#F4F1EA','v'],[0,'lo','lado','bigode','','#9ED9B8','#C0392B','redonda'],[5,'pr','tranca','','ret','#F7A04B','#2F6FD0','polo'],[1,'ca','topete','rala','','#F7C948','#1B6A36','time'],
  [2,'gr','careca','cheia','red','#A9C6F5','#7E57C2','polo'],[4,'ce','raspado','cheia','','#F2727A','#0E7C7B','redonda'],[3,'pr','cachos','','','#C9A6E8','#F2C230','v'],[1,'cc','longo','','','#9ED9B8','#C0392B','time'],
  [2,'pr','coque','cav','','#F7A04B','#2D9CDB','redonda'],[0,'ce','espeto','cheia','ret','#7EC8C9','#34495E','polo']];
function avEscurece(h,f){const n=parseInt(h.slice(1),16),c=k=>Math.round(((n>>k)&255)*(1-f));return'#'+[16,8,0].map(k=>c(k).toString(16).padStart(2,'0')).join('')}
function avatarDesenho(i){
  const [pi,ci,cab,bar,ocu,fundo,cam,gola]=AV_GENTE[i%AV_GENTE.length],pele=AV_PELE[pi],sombra=avEscurece(pele,.14),c=AV_CAB[ci],c2=avEscurece(c,.25),camS=avEscurece(cam,.18);
  const atras={black:`<g fill="${c}"><circle cx="50" cy="36" r="24"/><circle cx="30" cy="44" r="11"/><circle cx="70" cy="44" r="11"/></g>`,
    longo:`<path d="M27 48C26 30 36 20 50 20s24 10 23 28l1 22c-4 4-9 5-12 4l-1-22H39l-1 22c-3 1-8 0-12-4z" fill="${c}"/>`,
    tranca:`<g fill="${c}">${[30,35,40,60,65,70].map(x=>`<rect x="${x-2.6}" y="40" width="5.2" height="${x<40||x>60?26:22}" rx="2.6"/>`).join('')}</g>`,
    coque:`<circle cx="50" cy="18" r="8" fill="${c}"/>`}[cab]||'';
  const frente={lado:`<path d="M30 49C27 31 37 21 51 21c13 0 21 8 19 27-2-7-4-10-7-12-8 3-19 2-27-4-3 4-5 10-6 17z" fill="${c}"/><path d="M37 32c6 4 15 5 24 3" stroke="${c2}" stroke-width="1.2" fill="none" opacity=".6"/>`,
    topete:`<path d="M31 47c-1-14 6-24 16-27 9-4 19 0 21 7 3 6 2 13 1 20-2-7-5-11-9-13-8 2-18 1-24-2-3 4-4 9-5 15z" fill="${c}"/><path d="M45 21c5-1 11 0 14 4" stroke="${c2}" stroke-width="1.3" fill="none" opacity=".7"/>`,
    black:`<g fill="${c}">${[[34,30],[42,25],[50,23],[58,25],[66,30],[31,38],[69,38]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7.5"/>`).join('')}</g>`,
    cachos:`<g fill="${c}">${[[33,37],[38,30],[45,26],[52,25],[59,27],[65,31],[68,38],[41,33],[56,32],[49,31]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="5.2"/>`).join('')}</g>`,
    raspado:`<path d="M31 46c0-14 9-21 19-21s19 7 19 21c-3-7-9-11-19-11s-16 4-19 11z" fill="${c}" opacity=".88"/>`,
    careca:`<path d="M30 52c0-4 1-7 2-9M70 52c0-4-1-7-2-9" stroke="${c}" stroke-width="4" stroke-linecap="round"/><ellipse cx="44" cy="31" rx="6" ry="3" fill="#fff" opacity=".22"/>`,
    longo:`<path d="M30 49c-2-17 8-27 20-27 13 0 22 10 20 27-4-8-9-13-15-14-6 4-15 6-21 5-2 3-3 6-4 9z" fill="${c}"/>`,
    tranca:`<path d="M30 47c0-14 9-22 20-22s20 8 20 22c-3-6-8-10-20-10s-17 4-20 10z" fill="${c}"/><path d="M36 33l3 4M44 29l2 5M52 28v5M60 30l-2 5M66 35l-3 3" stroke="${c2}" stroke-width="1.4" stroke-linecap="round"/>`,
    coque:`<path d="M31 46c0-14 9-21 19-21s19 7 19 21c-4-8-10-12-19-12s-15 4-19 12z" fill="${c}"/>`,
    espeto:`<path d="M30 47c-1-9 1-15 4-19 1-3 4-5 6-5 2-3 6-4 9-3 3-2 7-1 9 1 4 0 7 3 8 6 3 3 5 10 4 20-3-8-9-12-20-12s-17 4-20 12z" fill="${c}"/><path d="M37 30c3 1 5 3 6 5M47 26c2 2 3 4 3 7M57 27c0 3-1 5-3 7M63 31c-1 2-3 4-5 5" stroke="${c2}" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>`}[cab];
  const barba={cheia:`<path d="M30 52c0 15 9 25 20 25s20-10 20-25c-2 7-6 11-11 12-3-3-15-3-18 0-5-1-9-5-11-12z" fill="${c}"/>`,
    rala:`<path d="M31 53c1 13 9 22 19 22s18-9 19-22c-3 6-7 9-11 10-3-2-13-2-16 0-4-1-8-4-11-10z" fill="${c}" opacity=".28"/>`,
    cav:`<path d="M44 69c2 5 10 5 12 0l-1-3c-3 1-7 1-10 0z" fill="${c}"/><path d="M42 61c3-3 13-3 16 0-3 0-5 1-8 1s-5-1-8-1z" fill="${c}"/>`,
    bigode:`<path d="M41 61.5c3-4 15-4 18 0-3-.5-6 .5-9 1.5-3-1-6-2-9-1.5z" fill="${c}"/>`}[bar]||'';
  const ocl=ocu==='red'?'<g fill="#fff" fill-opacity=".15" stroke="#2B2B2B" stroke-width="1.6"><circle cx="42" cy="50" r="5.6"/><circle cx="58" cy="50" r="5.6"/><path d="M47.6 50h4.8" fill="none"/></g>'
    :ocu==='ret'?'<g fill="#fff" fill-opacity=".15" stroke="#2B2B2B" stroke-width="1.8"><rect x="35.5" y="45.5" width="12.5" height="9" rx="3"/><rect x="52" y="45.5" width="12.5" height="9" rx="3"/><path d="M48 49h4" fill="none"/></g>':'';
  const gl={redonda:`<path d="M40 80c3 4 17 4 20 0" stroke="${camS}" stroke-width="3" fill="none"/>`,v:`<path d="M41 79l9 11 9-11z" fill="${sombra}"/><path d="M41 79l9 11 9-11" stroke="${camS}" stroke-width="2.4" fill="none"/>`,
    polo:`<path d="M41 79l9 7 9-7 6 6-7 6-8-8-8 8-7-6z" fill="#fff" opacity=".95"/>`,time:`<path d="M40 80c3 4 17 4 20 0" stroke="#fff" stroke-width="3.2" fill="none"/><path d="M17 100c1-8 4-13 9-16l4 16zM83 100c-1-8-4-13-9-16l-4 16z" fill="#fff" opacity=".35"/>`}[gola]||'';
  const ruiva=ci==='ru'||pi===0;
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${fundo}"/>${atras}
<path d="M14 100c1-14 13-22 36-22s35 8 36 22z" fill="${cam}"/>${gl}
<path d="M43 63h14v17c-4 3-10 3-14 0z" fill="${pele}"/><path d="M43 68c4 3 10 3 14 0v-4H43z" fill="${sombra}"/>
<ellipse cx="30.5" cy="52" rx="3.8" ry="5.4" fill="${pele}"/><ellipse cx="69.5" cy="52" rx="3.8" ry="5.4" fill="${pele}"/><ellipse cx="30.8" cy="52" rx="1.6" ry="2.8" fill="${sombra}"/><ellipse cx="69.2" cy="52" rx="1.6" ry="2.8" fill="${sombra}"/>
<path d="M31 46c0-14 9-21 19-21s19 7 19 21v8c0 12-9 20-19 20s-19-8-19-20z" fill="${pele}"/>
${frente}${barba}
<circle cx="37" cy="58" r="3.6" fill="#F0766B" opacity="${ruiva?.28:.18}"/><circle cx="63" cy="58" r="3.6" fill="#F0766B" opacity="${ruiva?.28:.18}"/>
<path d="M37.5 43.5q4.5-2.8 9 0M53.5 43.5q4.5-2.8 9 0" stroke="${ci==='gr'?'#8E8984':c}" stroke-width="2.6" fill="none" stroke-linecap="round"/>
<ellipse cx="42" cy="50" rx="3.4" ry="3.1" fill="#fff"/><ellipse cx="58" cy="50" rx="3.4" ry="3.1" fill="#fff"/><circle cx="42.4" cy="50.3" r="2.2" fill="#2B1B14"/><circle cx="58.4" cy="50.3" r="2.2" fill="#2B1B14"/><circle cx="43.2" cy="49.4" r=".75" fill="#fff"/><circle cx="59.2" cy="49.4" r=".75" fill="#fff"/>
<path d="M50 51c-1 3-2.4 5.2-2.4 6.2 0 1.2 1.4 1.6 3.4 1.3" stroke="${avEscurece(pele,.24)}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
<path d="M42.5 62.5c2.2 5.5 12.8 5.5 15 0z" fill="#7B2D26"/><path d="M43.6 62.6c2.6 1.6 10.2 1.6 12.8 0l-.6 1.7c-3 1-8.6 1-11.6 0z" fill="#fff"/><path d="M46 66.4c2.4.9 5.6.9 8 0" stroke="#E8857A" stroke-width="1.4" fill="none" stroke-linecap="round"/>
${ocl}</svg>`;
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}
window.avatarDesenho=avatarDesenho;
/* passeio guiado: escurece a tela, destaca um pedaço e mostra um balão com "Próximo"; "Pular" fecha a qualquer momento */
let TOUR_ON=false;
/* Tela parada antes de qualquer balão (06/12/2026, ele viu no iPhone: a dica abriu com a tela ainda correndo, a página subiu,
   o balão ficou fora da tela e não dava para sair): a dica só começa com o dedo fora da tela e a tela parada há ~0,6 s;
   o balão nunca sai da parte visível (respeita a faixa da hora do iPhone) e, se o item destacado sair da tela, ela volta até ele. */
const TELA_MEXE={t:0,toque:false};
(function(){const o={passive:true,capture:true},mexeu=()=>{TELA_MEXE.t=Date.now()};
  addEventListener('scroll',mexeu,o);addEventListener('touchstart',()=>{TELA_MEXE.toque=true;mexeu()},o);
  addEventListener('touchend',()=>{TELA_MEXE.toque=false;mexeu()},o);addEventListener('touchcancel',()=>{TELA_MEXE.toque=false;mexeu()},o)})();
function quandoParada(cb,ms=600,lim=20000){const t0=Date.now();(function v(){if((!TELA_MEXE.toque&&Date.now()-TELA_MEXE.t>=ms)||Date.now()-t0>lim)cb();else setTimeout(v,150)})()}
window.quandoParada=quandoParada;window.TOUR_ATIVO=()=>TOUR_ON;
let FAIXA_TOPO=-1;function faixaTopo(){if(FAIXA_TOPO<0){const d=document.createElement('div');d.style.cssText='position:fixed;top:0;height:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none';document.body.appendChild(d);FAIXA_TOPO=d.offsetHeight||0;d.remove()}return FAIXA_TOPO}
function tourGuia(passos,op={}){TOUR_ON=true;quandoParada(()=>tourGuiaJa(passos,op),400)}
function tourGuiaJa(passos,op={}){let i=0;document.querySelectorAll('.tour').forEach(e=>e.remove());
  const el=document.createElement('div');el.className='tour';el.innerHTML='<div class="tour-spot"></div><div class="tour-bal" role="dialog" aria-live="polite"></div>';document.body.appendChild(el);
  const spot=el.querySelector('.tour-spot'),bal=el.querySelector('.tour-bal');
  const trava=e=>{if(!bal.contains(e.target))e.preventDefault()};el.addEventListener('touchmove',trava,{passive:false});el.addEventListener('wheel',trava,{passive:false});
  const teclas=e=>{if([' ','PageUp','PageDown','Home','End','ArrowUp','ArrowDown'].includes(e.key)&&!bal.contains(e.target))e.preventDefault()};document.addEventListener('keydown',teclas,true);
  let sumiu=0;
  TOUR_ON=true;let volta=0;const tick=setInterval(()=>{if(alvo&&!alvo.isConnected){if(++sumiu>3)cancela()}else{sumiu=0;pos()}},300);
  const fechar=()=>{if(!el.isConnected)return;el.remove();clearInterval(tick);TOUR_ON=false;window.__tourCancela=null;document.removeEventListener('keydown',teclas,true);window.removeEventListener('resize',pos);window.removeEventListener('scroll',pos,true);if(op.aoSair)op.aoSair()};
  // saiu da tela no meio da dica (o item sumiu por ~1 s, ou gesto/botão de voltar): a dica some e aparece de novo na próxima vez
  const cancela=()=>{fechar();if(op.aoCancelar)op.aoCancelar()};window.__tourCancela=cancela;
  let alvo=null;
  function pos(){if(!alvo||!alvo.isConnected)return;let r=alvo.getBoundingClientRect();const m=6,vv=window.visualViewport,vh=vv?vv.height:window.innerHeight,sa=faixaTopo();
    // o item saiu da parte visível (a tela correu): volta até ele, no máximo a cada 0,8 s
    if((r.bottom<sa+8||r.top>vh-8)&&Date.now()-volta>800){volta=Date.now();alvo.scrollIntoView({block:'center',behavior:'instant'});r=alvo.getBoundingClientRect()}
    Object.assign(spot.style,{left:r.left-m+'px',top:r.top-m+'px',width:r.width+2*m+'px',height:r.height+2*m+'px'});
    const bh=bal.offsetHeight,baixo=r.bottom+m+14+bh<vh-8;let bt=baixo?r.bottom+m+12:r.top-m-12-bh;
    bt=Math.max(sa+8,Math.min(bt,vh-bh-8));bal.style.top=bt+'px';bal.classList.toggle('cima',!baixo);
    const cx=Math.min(Math.max(r.left+r.width/2,40),window.innerWidth-40);bal.style.setProperty('--seta',(cx-bal.getBoundingClientRect().left)+'px')}
  function mostra(){const P=passos[i];if(!P){fechar();return}if(P.antes)P.antes();
    setTimeout(()=>{alvo=typeof P.el==='function'?P.el():document.querySelector(P.el);if(!alvo){i++;mostra();return}
      alvo.scrollIntoView({block:P.bloco||'center',behavior:'instant'});const ult=i===passos.length-1;
      bal.innerHTML=`<b>${P.t}</b><p>${P.x}</p><div class="tour-pe"><span class="tour-n">${i+1} de ${passos.length}</span>${ult?'':'<button type="button" class="tour-pular">Pular</button>'}<button type="button" class="btn primary sm tour-prox">${ult?(op.fimTxt||'Começar'):'Próximo'}</button></div>`;
      if(bal.querySelector('.tour-pular'))bal.querySelector('.tour-pular').onclick=fechar;bal.querySelector('.tour-prox').onclick=()=>{if(ult){fechar();if(op.aoFim)op.aoFim()}else{i++;mostra()}};
      requestAnimationFrame(pos);setTimeout(pos,250);setTimeout(pos,600)},P.antes?350:60)}
  window.addEventListener('resize',pos);window.addEventListener('scroll',pos,true);mostra()}
window.tourGuia=tourGuia;
/* ================= Tela parada (as mesmas regras do Turma em Dia, 02/12/2026) =================
   1) abrir/fechar uma lista (details) não muda o lugar do título na tela;
   2) janela aberta = um passo no histórico: o gesto de voltar do iPhone e o botão voltar do Android fecham só a janela;
   3) com o teclado aberto, a janela (e o cartão do "Formar grupo") fica parada logo acima do teclado e o campo tocado continua à vista;
   4) logo depois de mexer num campo de uma janela, se o celular fizer a janela pular, ela rola de volta até o campo. */
(function listaNoLugar(){let ant=null;
  document.addEventListener('click',e=>{const s=e.target.closest&&e.target.closest('details > summary');ant=s?{s,top:s.getBoundingClientRect().top}:null},true);
  document.addEventListener('toggle',e=>{if(!ant||ant.s.parentElement!==e.target)return;const{s,top}=ant;ant=null;
    const fix=()=>{if(!s.isConnected)return;const dif=s.getBoundingClientRect().top-top;if(Math.abs(dif)<1)return;const sh=s.closest('.sheet');if(sh)sh.scrollTop+=dif;else window.scrollBy(0,dif)};
    fix();requestAnimationFrame(fix);setTimeout(fix,60);setTimeout(fix,250)},true)})();
let HIST_JANELA=false,HIST_IGNORA=false;
(function janelaNoHistorico(){const box=document.getElementById('sheet');if(!box||!window.MutationObserver)return;
  new MutationObserver(()=>{const aberta=!!box.querySelector('.sheet');
    if(aberta&&!HIST_JANELA){try{history.pushState({...(history.state||{}),janela:1},'');HIST_JANELA=true}catch(e){}}
    else if(!aberta&&HIST_JANELA){HIST_JANELA=false;try{if(history.state&&history.state.janela){HIST_IGNORA=true;history.back()}}catch(e){}}}).observe(box,{childList:true});
  window.addEventListener('popstate',()=>{if(HIST_IGNORA){HIST_IGNORA=false;return}
    if(window.__tourCancela)window.__tourCancela();
    if(!HIST_JANELA)return;HIST_JANELA=false;
    const sh=box.querySelector('.sheet');if(!sh)return;const b=sh.querySelector('.sheet-h [data-act=close],.sheet-h button');if(b)b.click();else closeSheet();
    if(box.querySelector('.sheet')){try{history.pushState({...(history.state||{}),janela:1},'');HIST_JANELA=true}catch(e){}}})})();
// voltar uma camada (botão voltar do Android): janela → aba Jogo → (quem chamou volta para Minhas peladas)
window.voltarGrupo=function(){if(window.__tourCancela){window.__tourCancela();return true}
  const sh=document.querySelector('#sheet .sheet');if(sh){if(HIST_JANELA)history.back();else{const b=sh.querySelector('.sheet-h [data-act=close],.sheet-h button');if(b)b.click();else closeSheet()}return true}
  if(UI.tab!=='jogo'){UI.tab='jogo';render();window.scrollTo(0,0);return true}return false};
(function janelaAcimaDoTeclado(){const vv=window.visualViewport;if(!vv)return;let raf=0;
  const pos=()=>{raf=0;const teclado=window.innerHeight-vv.height>120;
    document.querySelectorAll('#sheet .scrim,.fg-bg').forEach(bg=>{
      if(!teclado){bg.classList.remove('teclado');bg.style.top=bg.style.height=bg.style.bottom='';return}
      bg.classList.add('teclado');bg.style.top=vv.offsetTop+'px';bg.style.height=vv.height+'px';bg.style.bottom='auto';
      const el=document.activeElement,sh=bg.querySelector('.sheet,.fg-corpo');
      if(sh&&el&&sh.contains(el)&&el!==sh){const r=el.getBoundingClientRect(),rs=sh.getBoundingClientRect();
        if(r.bottom>rs.bottom-12||r.top<rs.top+12)sh.scrollTop+=r.top-rs.top-Math.min(rs.height*.3,140)}})};
  const agendar=()=>{if(!raf)raf=requestAnimationFrame(pos)};
  document.addEventListener('focusin',e=>{if(e.target.closest&&e.target.closest('#sheet .sheet,.fg-bg'))[120,350,700].forEach(t=>setTimeout(agendar,t))});
  vv.addEventListener('resize',agendar);vv.addEventListener('scroll',agendar)})();
(function manterCampoNaJanela(){let ult=null,ate=0;
  const marcar=el=>{const sh=el&&el.closest&&el.closest('#sheet .sheet');if(!sh||el===sh)return;ult={el,sh};ate=Date.now()+1800};
  const conferir=()=>{if(!ult||Date.now()>ate)return;const{el,sh}=ult;if(!el.isConnected||!sh.isConnected){ult=null;return}
    const vv=window.visualViewport;if(vv&&window.innerHeight-vv.height>120&&document.activeElement===el&&el.matches('input:not([type=checkbox]):not([type=radio]),textarea'))return;
    const r=el.getBoundingClientRect(),rs=sh.getBoundingClientRect();if(!r.height)return;
    if(r.bottom<rs.top+12||r.top>rs.bottom-12)sh.scrollTop+=r.top-rs.top-Math.min(rs.height*.35,220)};
  const depois=()=>[80,300,700,1200].forEach(t=>setTimeout(conferir,t));
  document.addEventListener('focusin',e=>marcar(e.target));
  document.addEventListener('change',e=>{marcar(e.target);depois()},true);
  document.addEventListener('focusout',e=>{if(ult&&e.target===ult.el){ate=Date.now()+1800;depois()}})})();

// passeio de dentro da pelada de exemplo (visão do administrador)
const painelDe=t=>[...document.querySelectorAll('#app .panel,#app details.panel')].find(e=>(e.innerText||'').trim().toUpperCase().startsWith(t.toUpperCase()));
window.tourDemoGrupo=function(){if(!demo)return;UI.comoJogador=false;UI.tab='jogo';UI.sub='presenca';render();window.scrollTo(0,0);DICA_VISTA.clear();
  const sub=k=>()=>{UI.tab='jogo';UI.sub=k;render()},depoisSub=()=>{const s=document.querySelector('.subtabs');return s&&s.nextElementSibling};
  tourGuia([
    {el:'.board-pel',t:'A pelada da semana',x:'Dia, hora, local e quantos já confirmaram. O administrador marca a pelada e todo mundo recebe o aviso no celular. O botão <b>🎨 Arte</b> gera a arte da convocação, pronta para o Instagram e o WhatsApp.'},
    {el:()=>{const d=depoisSub();return d&&d.querySelector('.item')},antes:sub('presenca'),t:'Presença',x:'Cada jogador confirma aqui: <b>Vou</b> ou <b>Não vou</b>. Encheu as vagas? O próximo entra sozinho na lista de espera.'},
    {el:'.subtabs',t:'Aqui é a mágica da pelada ✨',x:'Em <b>Times</b>, o app sorteia times equilibrados pelas notas de cada um. Em <b>Jogo e pós-jogo</b>, saem os gols, as notas, o craque e as artes para o Instagram. Toque em cada um para eu explicar mais.'},
    {el:'#nav [data-v=ranking]',t:'Ranking',x:'Artilharia, assistências e craques da temporada, atualizados sozinhos.'},
    {el:'#nav [data-v=caixa]',t:'O dinheiro da pelada 💰',x:'Mensalidades e diárias pagas com Pix, o dinheiro cai na hora na conta do organizador, e o app cobra quem está devendo sozinho. Toque aqui depois para eu explicar mais.'},
    {el:'#nav [data-v=avisos]',t:'Avisos automáticos',x:'O app avisa a galera sozinho: pelada marcada, times sorteados, cobrança, aniversário…'},
    {el:'.banner.demo button',antes:()=>window.scrollTo(0,0),t:'Agora é com você',x:'Mexa à vontade: nada aqui é salvo. Toque em <b>Ver como jogador</b> para ver o app do jeito que o jogador vê.'}
  ],{aoSair:()=>{UI.sub='presenca';render()}})};
// explicações que aparecem só quando a pessoa toca na aba (uma vez por demonstração)
const DICA_VISTA=new Set();
const DICAS={
  times:[
    {el:()=>painelDe('Regras do sorteio'),t:'Regras do sorteio',x:'Combine quem joga junto (ex.: dois amigos) ou quem não pode cair no mesmo time (ex.: dois irmãos). O sorteio respeita.'},
    {el:()=>painelDe('🏆 Formato'),t:'Formato do jogo',x:'Convencional (quem ganha fica), pontos corridos, mata-mata… O app monta a tabela e conta os pontos sozinho.'},
    {el:()=>{const b=document.querySelector('[data-act=sortear]');return b&&b.parentElement},t:'Sortear os times',x:'Escolha quantos times e toque em <b>Sortear</b>. Os times saem equilibrados pelas notas e posições de cada um; os goleiros ficam de fora do sorteio.'},
    {el:()=>[...document.querySelectorAll('#app button')].find(b=>/na mão/.test(b.innerText)),t:'Montar na mão',x:'Prefere escolher você mesmo? Monte os times na mão. Quando publicar, todo mundo recebe os times no celular.'}],
  pos:[
    {el:'[data-act=gol-abrir]',t:'Lançar gol',x:'Durante o jogo, toque aqui e escolha quem fez o gol e quem deu o passe. Vai tudo para o ranking e para a carta de cada um.'},
    {el:()=>{const p=painelDe('Dar notas da pelada');return p&&(p.querySelector('.av-txt,p,.sub')?p.firstElementChild:p)},t:'Notas da pelada',x:'Quando a pelada termina, a galera dá notas de 1 a 5 para cada jogador. É daí que sai a nota da carta de atleta.'},
    {el:()=>painelDe('Destaques'),t:'Destaques',x:'Fechada a votação, saem o craque, o xerife (melhor defensor) e o melhor goleiro da pelada.'},
    {el:'.board.dcq',t:'Craque da pelada',x:'O craque da última pelada fica em destaque aqui, com a foto e a nota dele.'},
    {el:()=>document.querySelector('.dq-bt')||document.querySelector('[data-act=destaques-pel]'),t:'Artes para o Instagram',x:'Em <b>⭐ Destaques</b> ficam as artes prontas, no formato Feed e Story, com o botão <b>Postar no Instagram</b>. Quem foi premiado também vê e posta a arte dele.'}],
  caixa:[
    {el:'.cx-conta',t:'Saldo do caixa',x:'Quanto tinha, quanto entrou e saiu no mês e quanto tem agora.'},
    {el:'.cx-data',t:'Data e valores do mês',x:'O dia do vencimento e os valores da mensalidade e da diária. O app cobra sozinho no vencimento e de novo 3 e 5 dias depois, se ainda estiver devendo.'},
    {el:()=>painelDe('Mensalidades'),t:'Mensalidades',x:'Quem deve aparece primeiro. O jogador paga com Pix pelo app, o dinheiro cai na hora na conta do organizador e o app dá baixa sozinho. Quem pagou em dinheiro, você marca à mão.'},
    {el:()=>painelDe('Diárias e eventos'),t:'Diárias',x:'Quem é diarista paga por pelada. Aqui você vê quem já pagou cada jogo.'},
    {el:()=>painelDe('Cobranças extras'),t:'Cobranças extras',x:'Churrasco, camisa nova, evento… Crie uma cobrança avulsa; dá até para pedir o tamanho da camisa de cada um.'},
    {el:()=>painelDe('Outras entradas e saídas'),t:'Despesas e entradas',x:'Aluguel do campo, bola nova… Lance aqui e o saldo se ajusta.'},
    {el:'[data-act=msg][data-v=prestacao]',t:'Prestação de contas',x:'Com um toque, a prestação de contas do mês sai em PDF ou vai direto para o WhatsApp da galera.'}]};
/* Dicas da primeira vez (pelada de verdade): balões com "Entendi" no fim, uma vez por conta e por celular, em cada aba.
   Chave pelota.guia.v1.{uid}.{nome}; "Ver as dicas do app de novo" (Meu perfil) apaga as chaves. Na demonstração quem explica é o passeio. */
const achaTxt=(sel,t)=>()=>[...document.querySelectorAll(sel)].find(e=>(e.innerText||'').trim().toUpperCase().startsWith(t.toUpperCase()));
const paiDe=sel=>()=>{const e=document.querySelector(sel);return e&&e.parentElement};
const G_TOPO=[
  {el:'[data-act=qr-pelada]',t:'Convidar',x:'O QR Code e o link da pelada. Quem entra por eles já cai direto no grupo.'},
  {el:'[data-act=notif]',t:'Sino',x:'Tudo o que chegou para você: avisos da pelada e lembretes.'}];
const GUIAS={
  'jogo0-adm':[
    {el:'#app .panel.stack',t:'Comece por aqui',x:'Ajuste o dia e os valores, cadastre o elenco, convide a galera e programe os avisos. Depois o app sorteia os times sozinho.'},
    ...G_TOPO,{el:'[data-act=cfg]',t:'Ajustes',x:'Dia, local, valores, chave Pix, escudo e nomes dos times.'}],
  'jogo-adm':[
    {el:'.board-pel',t:'A pelada da semana',x:'Data, hora e local. O botão <b>🎨 Arte</b> faz a convocação pronta para o Instagram e o WhatsApp.'},
    {el:'[data-act=nova-pel]',t:'Marcar a pelada',x:'Marque a próxima pelada e a galera recebe o aviso no celular para confirmar.'},
    {el:'.subtabs',t:'Presença, Times e Jogo',x:'<b>Presença</b>: quem vai. <b>Times</b>: o sorteio equilibrado. <b>Jogo e pós-jogo</b>: gols, notas, craque e artes.'},
    {el:'[data-act=wa-pres]',t:'Mandar no WhatsApp',x:'Convocação, cobrança de resposta e a lista, prontas para colar no grupo.'},
    ...G_TOPO,{el:'[data-act=cfg]',t:'Ajustes',x:'Dia, local, valores, chave Pix, escudo e nomes dos times.'}],
  'jogo-jog':[
    {el:'.board-pel',t:'A próxima pelada',x:'Dia, hora e local. <b>Como chegar</b> abre o mapa.'},
    {el:achaTxt('#app .panel','Você vai'),t:'Vai ou não vai?',x:'Responda com um toque. Se encher, você entra na espera e sobe sozinho quando abrir vaga.'},
    {el:'.subtabs',t:'Times e pós-jogo',x:'Os times sorteados, os gols e a sua nota para a galera depois da pelada.'},
    {el:'.board.dcq',t:'Craque da pelada',x:'O destaque da última pelada, escolhido pela galera.'},
    ...G_TOPO],
  'elenco-adm':[
    {el:'[data-act=add-jog]',t:'+ Jogador',x:'Cadastre cada um com posição e nota inicial. Quem entra pelo convite aparece para você autorizar.'},
    {el:paiDe('[data-act=filtro]'),t:'Filtros',x:'Veja só mensalistas, diaristas ou uma posição.'},
    {el:'#app [data-act=av-novo]',t:'Avaliação geral',x:'Abra de tempos em tempos: a galera dá nota a todos e os times ficam mais equilibrados.'},
    {el:'#app .item[data-act=ver-jog]',t:'Ficha do jogador',x:'Toque para ver os números, as notas e editar.'}],
  'elenco-jog':[
    {el:paiDe('[data-act=filtro]'),t:'Filtros',x:'Veja só mensalistas, diaristas ou uma posição.'},
    {el:'#app .item[data-act=ver-jog]',t:'Ficha do jogador',x:'Toque para ver os números de cada um.'}],
  'avisos-adm':[
    {el:'.av-auto',t:'Automáticos',x:'O que o app manda sozinho no celular da galera. Desligue o que não quiser; toque no texto para mudar.'},
    {el:'.av-agenda',t:'Agenda',x:'Na hora certa, o app lembra você de mandar a convocação, cobrar respostas e a lista no WhatsApp.'},
    {el:achaTxt('#app .panel','Mandar agora'),t:'Mandar agora',x:'Um recado na hora, no app e/ou no WhatsApp.'}],
  'ranking':[
    {el:paiDe('[data-act=per]'),t:'Período',x:'Mês, semestre ou ano. As setas trocam o período.'},
    {el:paiDe('[data-act=rk]'),t:'O que ver',x:'Melhor nota, artilharia, assistências, prêmios e presença, atualizados sozinhos.'}],
  'caixa-adm':[
    {el:'.cx-conta',t:'Saldo do caixa',x:'Quanto tinha, o que entrou e saiu no mês e quanto tem agora.'},
    {el:'.cx-data',t:'Data e valores',x:'Vencimento, mensalidade e diária. O app cobra sozinho no vencimento e 3 e 5 dias depois.'},
    {el:achaTxt('#app .panel','Mensalidades'),t:'Mensalidades',x:'Quem deve aparece primeiro. Pagou com Pix, o app dá baixa sozinho; em dinheiro, você marca.'},
    {el:achaTxt('#app .panel','Cobranças extras'),t:'Cobranças extras',x:'Churrasco, camisa, evento… dá até para pedir o tamanho da camisa.'},
    {el:'[data-act=msg][data-v=prestacao]',t:'Prestação de contas',x:'Em PDF ou direto no WhatsApp da galera.'}],
  times:null,pos:null};
let GUIA_T=0;
function guiaUid(){return myId||''}
function guiaChave(){const A=ADM();
  if(UI.tab==='jogo'){if(!Object.keys(S.jog).length)return A?'jogo0-adm':null;if(UI.sub==='times')return A?'times':null;if(UI.sub==='pos')return A?'pos':null;return A?'jogo-adm':'jogo-jog'}
  if(UI.tab==='elenco')return A?'elenco-adm':'elenco-jog';if(UI.tab==='avisos')return A?'avisos-adm':null;if(UI.tab==='ranking')return'ranking';if(UI.tab==='caixa')return A?'caixa-adm':null;return null}
function guiaGrupo(){clearTimeout(GUIA_T);GUIA_T=setTimeout(()=>{
  if((demo&&!window.__guiaDemo)||SUP||!ready||TOUR_ON||!guiaUid()||document.querySelector('.tour,.vt-bg'))return;
  const sh=document.getElementById('sheet');if(sh&&sh.innerHTML.trim())return;
  const k=guiaChave();if(!k)return;const lista=GUIAS[k]||DICAS[k];if(!lista)return;
  const ck='pelota.guia.v1.'+guiaUid()+'.'+k;try{if(localStorage.getItem(ck))return}catch(e){return}
  const ps=lista.filter(P=>typeof P.el==='function'?P.el():document.querySelector(P.el));if(!ps.length)return;
  TOUR_ON=true;quandoParada(()=>{TOUR_ON=false;if(document.querySelector('.tour,.vt-bg')||(sh&&sh.innerHTML.trim()))return;
    try{localStorage.setItem(ck,'1')}catch(e){}
    window.scrollTo(0,0);tourGuia(ps,{fimTxt:'Entendi',aoCancelar:()=>{try{localStorage.removeItem(ck)}catch(e){}}})})},800)}
window.guiaGrupo=guiaGrupo;
function dicaDemo(k){if(!demo||TOUR_ON||DICA_VISTA.has(k)||!DICAS[k])return;DICA_VISTA.add(k);setTimeout(()=>tourGuia(DICAS[k],{fimTxt:'Entendi'}),350)}
function startDemo(){
  REAL=S;demo=true;REAL_ID=myId;myId='demo-me';
  // pelada simples para entender o passo a passo: 2 goleiros + 12 de linha (2 times de 5, 1 na espera, 1 sem resposta)
  const nomes=[['Tiago Moura','Tiago','GOL',''],['Ronaldo Sá','Rato','GOL',''],['André Lima','Dedé','ZAG','MEI'],['Bruno Paiva','','ZAG',''],['Caio Rocha','Caio','ZAG',''],['Diego Alves','Alemão','ZAG','MEI'],['Edson Cruz','Didi','MEI',''],['Felipe Nunes','Lipe','MEI','ATA'],['Gustavo Reis','Gugu','MEI',''],['Igor Santos','Igão','MEI',''],['João Pedro','JP','ATA',''],['Lucas Brito','Luquinha','ATA',''],['Marcos Vidal','Marquinhos','ATA',''],['Rafael Gil','Rafa','ATA','MEI']];
  const jog={};const r=s=>{let x=Math.sin(s)*1e4;return x-Math.floor(x)};
  nomes.forEach(([n,a,pos,pos2],i)=>{const crit={};critKey(pos).forEach(([k],ki)=>crit[k]=1+Math.floor(r(i*7+ki)*5));
    jog['d'+i]={nome:n,apelido:a,pos,pos2,tipo:i%5===4?'diarista':'mensalista',crit,ativo:true,tel:'',foto:avatarDesenho(i)}});
  const hoje=new Date(),prox=proximaData(),pass=new Date(parseD(prox));pass.setDate(pass.getDate()-7);
  const resp={};Object.keys(jog).forEach((id,i)=>{if(i<13)resp[id]={s:'sim',t:1000+i}});
  const ids=Object.keys(jog),stats={};ids.slice(0,12).forEach((id,i)=>stats[id]={n:5+Math.round(r(i+50)*8)/2,g:jog[id].pos==='ATA'?Math.floor(r(i+9)*3):0,a:jog[id].pos==='MEI'?Math.floor(r(i+3)*3):0});
  const mes=iso(hoje).slice(0,7);
  S={config:{...DEF_CFG,times:2,porTime:5,nome:'Pelada do Sábado',local:'Arena Boa Viagem',localId:'l1',pix:'(81) 99999-0000'},jog,
    locais:{l1:{nome:'Arena Boa Viagem',end:'Boa Viagem',uf:'PE',cidade:'Recife',tipo:'Society',valor:200,mapa:'',obs:'Exemplo',usadoEm:2,tel:'(81) 99999-1111'},l2:{nome:'Quadra do Bairro',end:'Casa Amarela',uf:'PE',cidade:'Recife',tipo:'Quadra',valor:120,mapa:'',obs:'Exemplo',usadoEm:1},l3:{nome:'Society da Praia',end:'Casa Caiada',uf:'PE',cidade:'Olinda',tipo:'Society',valor:150,mapa:'',obs:'Exemplo'}},
    pel:{p_demo1:{data:iso(pass),hora:'08:00',localId:'l1',local:'Arena Boa Viagem',encerradaEm:Date.now()-5*864e5,avalCampo:{gram:4,atend:5,amb:4,banh:3,tam:4},status:'encerrada',jogaram:ids.slice(0,12),stats,premios:{mvp:'d11',art:'d11',gar:'d7',gol:'d0'},diarias:{d4:true}},
         p_demo2:{data:prox,hora:'08:00',local:'Arena Boa Viagem',localId:'l1',status:'aberta',resp,criadoEm:Date.now()-26*36e5}},
    caixa:{[mes]:{mens:{d0:true,d1:true,d2:true,d3:true,d5:true,d6:true,d7:true},desp:[{id:'x1',d:'Aluguel do campo',v:400},{id:'x2',d:'Bola nova',v:120}]}},
    avisos:{a1:{tipo:'convocacao',dia:2,hora:'09:00',ativo:true},a2:{tipo:'cobrar',dia:4,hora:'19:00',ativo:true},a3:{tipo:'lista',dia:5,hora:'20:00',ativo:true},a4:{tipo:'times',dia:6,hora:'07:00',ativo:true}},
    mural:{items:[{id:'m1',t:Date.now()-3*36e5,titulo:'Recado do administrador',txt:'Galera, sábado tem pelada na Arena Boa Viagem às 8h. Chegar 15 min antes para dividir os coletes. Quem ainda não confirmou, confirma no app!'}]},
    feed:{visto:0,items:[{id:'e2',tipo:'confirmou',texto:`Lipe confirmou presença (16/10) · ${dShort(prox)}`,t:Date.now()-36e5}]}};
  S.votos={};S.avals={};S.membros=S.membros||{};
  S.pres={'demo-x':{jogador:'d8',pel:{p_demo2:{s:'sim',t:Date.now()-18e5,a:null}},avalCampo:{p_demo1:{gram:3,atend:4,amb:5,banh:2,tam:4}}},'demo-w':{jogador:'d5',pel:{},avalCampo:{p_demo1:{gram:4,atend:4,amb:4,banh:3,tam:5}}},'demo-y':{jogador:'d12',pel:{p_demo2:{s:'sim',t:Date.now()-6e5,a:null}}},'demo-me':{jogador:'d7',pel:{p_demo2:{s:'sim',t:Date.now()-36e5,a:null}},avalCampo:{p_demo1:{gram:4,atend:4,amb:5,banh:3,tam:4}}}};
  UI.tab='jogo';UI.sub='presenca';render();window.scrollTo(0,0);
}
function stopDemo(){if(!REAL||!db){if(window.voltarGrupos)window.voltarGrupos();return}demo=false;myId=REAL_ID;S=REAL||{config:null,jog:{},pel:{},caixa:{},avisos:{},feed:null,pres:{},locais:{},mural:null};UI.comoJogador=false;REAL=null;render()}

/* ---------- conexão com o banco (Firebase via app.js) ---------- */
window.iniciarPelada=function(ctx){
  window.pararPelada();
  S={config:null,jog:{},pel:{},caixa:{},avisos:{},feed:null,pres:{},locais:{},mural:null,membros:{},votos:{},avals:{}};
  demo=false;REAL=null;ready=false;loaded=0;db=ctx.db;myId=ctx.uid;isAdmin=!!ctx.isAdmin;dl=ctx.dl||null;GRUPO=ctx.grupo;GID=ctx.gid;RESP_LINK=ctx.resp||null;SUP=!!ctx.suporte;EU_CTX=ctx.eu||null;ATL_ULT='';NOTAS_ULT='';SUGEST=null;
  UI.tab='jogo';UI.sub='presenca';UI.npLoc=undefined;UI.comoJogador=false;PUSH_PRONTO=false;PUSH_VISTOS.clear();
  document.getElementById('app').innerHTML='';closeSheet();render();window.scrollTo(0,0);
  const N=12;const done=()=>{if(++loaded===N){ready=true;render();aplicarRespLink()}};
  const onErr=e=>{console.warn(e);toast('Não foi possível carregar os dados. Verifique a internet.')};
  const one=(path,key)=>{let first=true;db.doc(path).onSnapshot(snap=>{const tgt=demo?REAL:S;tgt[key]=snap.exists?snap.data():null;if(first){first=false;done()}else if(!demo)renderDados()},e=>{onErr(e);if(first){first=false;done()}})};
  const live=(name,key)=>{let first=true;db.collection(name).onSnapshot(snap=>{
    const m={};snap.docs.forEach(x=>m[x.id]=x.data());const tgt=demo?REAL:S;tgt[key]=withPending(name,m);
    if(first){first=false;done()}else if(!demo)renderDados()},e=>{onErr(e);if(first){first=false;done()}})};
  one('eventos/feed','feed');one('config/geral','config');one('mural/geral','mural');one('mural/cobranca','cob');
  live('jogadores','jog');live('peladas','pel');live('caixa','caixa');live('avisos','avisos');live('presencas','pres');live('locais','locais');live('membros','membros');live('avaliacoes','avals');
  ouvirVotos();ouvirSugestoes();ouvirResp();
};
// votos: o administrador lê todos (para apurar quando a avaliação fecha); o jogador lê só os dele
let unsubVotos=null;
function ouvirVotos(){if(unsubVotos){try{unsubVotos()}catch(e){}unsubVotos=null}if(!db||demo)return;S.votosOk=false;
  const fim=()=>{S.votosOk=true;renderDados()};
  if(isAdmin)unsubVotos=db.collection('votos').onSnapshot(snap=>{const m={};snap.docs.forEach(x=>m[x.id]=x.data());S.votos=withPending('votos',m);fim()},e=>console.warn(e));
  else unsubVotos=db.doc('votos/'+myId).onSnapshot(snap=>{S.votos={...(S.votos||{}),[myId]:snap.exists?snap.data():undefined};if(!snap.exists)delete S.votos[myId];fim()},e=>console.warn(e))}
/* só para de ouvir o banco (a tela continua): usar ANTES de sair ou apagar, senão o banco nega a leitura e vira erro no Painel */
window.soltarPelada=function(){if(db&&!demo&&db.unsubs)db.unsubs.splice(0).forEach(u=>{try{u()}catch(e){}})};
window.pararPelada=function(){if(db&&!demo)recusaTodas();if(db&&db.unsubs)db.unsubs.splice(0).forEach(u=>{try{u()}catch(e){}});db=null;ready=false;demo=false;REAL=null};
window.atualizarDuvidas=function(){if(!ready)return;renderDados();};
window.atualizarGrupo=function(g){GRUPO=g;const adm=SUP||!!(g&&(g.admins||[]).includes(myId));if(adm!==isAdmin){isAdmin=adm;ouvirVotos();ouvirResp();ouvirSugestoes();if(!adm&&['avisos','caixa'].includes(UI.tab))UI.tab='jogo'}renderDados();renderAdmins()};
window.abrirDemo=function(){window.pararPelada();SUP=false;S={config:null,jog:{},pel:{},caixa:{},avisos:{},feed:null,pres:{},locais:{},mural:null,membros:{},votos:{},avals:{}};myId=null;isAdmin=true;GRUPO={codigo:'DEMO01',admins:[]};ready=true;startDemo()};
/* ---------- PDF da prestação de contas (gerador próprio, sem biblioteca) ---------- */
const PDF_W={r:[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584],
  b:[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584]};
function pdfTxt(s){return String(s).replace(/\*/g,'').replace(/[−–]/g,'-').replace(/[\u{1F000}-\u{1FFFF}☀-➿️‍⬀-⯿]/gu,'').replace(/[^\x20-\xFF•\u2026]/g,'').replace(/^\s+/,'').replace(/ {2,}/g,' ')}
function pdfLarg(s,neg,sz){let w=0;for(const ch of s){const b=ch.normalize('NFD')[0],c=b.charCodeAt(0);w+=ch==='•'?350:ch==='\u2026'?1000:c>=32&&c<=126?PDF_W[neg?'b':'r'][c-32]:556}return w*sz/1000}
function pdfEsc(s){let o='';for(const ch of s){const c=ch==='•'?0x95:ch==='\u2026'?0x85:ch.charCodeAt(0);o+=c===40||c===41||c===92?'\\'+ch:c>126?'\\'+c.toString(8).padStart(3,'0'):ch}return o}
function pdfPrestacao(texto){
  const W=595,H=842,M=42,pages=[];let ops=[],y=0;
  const VERDE='0.09 0.37 0.2',CINZA='0.42 0.45 0.43',PRETO='0.1 0.12 0.11',VERM='0.75 0.2 0.15';
  const txt=(s,x,yy,sz,neg,cor)=>ops.push(`BT /${neg?'F2':'F1'} ${sz} Tf ${cor||PRETO} rg ${x.toFixed(1)} ${yy.toFixed(1)} Td (${pdfEsc(s)}) Tj ET`);
  const ret=(x,yy,w,h,cor)=>ops.push(`${cor} rg ${x} ${yy} ${w} ${h} re f`);
  const nova=()=>{if(ops.length)pages.push(ops.join('\n'));ops=[];y=H-M;ret(0,H-6,W,6,VERDE)};
  const precisa=h=>{if(y-h<M+20)nova()};
  const linhas=String(texto).split('\n');nova();
  // cabeçalho
  const t0=pdfTxt(linhas[0]||'PRESTAÇÃO DE CONTAS'),t1=pdfTxt(linhas[1]||'');
  ret(M,y-58,W-2*M,58,VERDE);txt(t0,M+14,y-26,18,true,'1 1 1');if(t1)txt(t1,M+14,y-46,11,false,'0.85 0.95 0.88');y-=80;
  const valRe=/^(.*?):\s*((?:[+\-−]\s*)?R\$\s*[\d.,]+)(.*)$/;
  for(const raw of linhas.slice(2)){const sub=/^\s{2,}/.test(raw),head=/^\S*\s*\*.*\*\s*$/.test(raw.trim())&&!raw.trim().startsWith('•'),s=pdfTxt(raw);
    if(!s){y-=6;continue}
    if(head){precisa(40);y-=8;const mm=s.match(valRe);ret(M,y-4,3,16,VERDE);txt(mm?mm[1]:s,M+10,y,12,true,VERDE);if(mm)txt(mm[2],W-M-pdfLarg(mm[2],true,12),y,12,true,VERDE);y-=8;ops.push(`${'0.85 0.88 0.86'} RG 0.6 w ${M} ${y} m ${W-M} ${y} l S`);y-=14;continue}
    if(sub){const sz=9,max=W-2*M-24;let lin='';const out=[];for(const w of s.split(' ')){const t=lin?lin+' '+w:w;if(pdfLarg(t,false,sz)>max&&lin){out.push(lin);lin=w}else lin=t}if(lin)out.push(lin);
      for(const l of out){precisa(12);txt(l,M+22,y,sz,false,CINZA);y-=12}y-=2;continue}
    precisa(16);const mm=s.match(valRe),bul=s.startsWith('•'),neg=/^Saldo em conta|^Resultado/.test(s.replace(/^•\s*/,''));
    if(mm){const lab=(mm[1]+mm[3]).replace(/^•\s*/,''),v=mm[2],cor=/^[\-−]/.test(v)?VERM:neg?VERDE:PRETO;
      if(bul)txt('•',M+8,y,10,false,CINZA);txt(lab,M+(bul?20:8),y,10.5,neg,PRETO);txt(v,W-M-pdfLarg(v,true,10.5),y,10.5,true,cor)}
    else{if(bul)txt('•',M+8,y,10,false,CINZA);txt(s.replace(/^•\s*/,''),M+(bul?20:8),y,10.5,false,PRETO)}
    y-=15}
  pages.push(ops.join('\n'));
  // monta o arquivo
  const objs=[],n=pages.length,add=s=>{objs.push(s);return objs.length};
  add('<< /Type /Catalog /Pages 2 0 R >>');add('');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  const kids=[];pages.forEach((c,i)=>{const rodape=`BT /F1 8 Tf ${CINZA} rg ${M} 24 Td (${pdfEsc('Gerado pelo app Pelota FC · página '+(i+1)+' de '+n)}) Tj ET`,st=c+'\n'+rodape;
    const ci=add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${ci} 0 R >>`))});
  objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${n} >>`;
  let out='%PDF-1.4\n',xref=[];objs.forEach((o,i)=>{xref.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const xs=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+xref.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xs}\n%%EOF`;
  const bytes=new Uint8Array(out.length);for(let i=0;i<out.length;i++)bytes[i]=out.charCodeAt(i)&255;
  return new Blob([bytes],{type:'application/pdf'})}
/* ---------- PDF do campeonato: tabelas alinhadas (classificação, rodadas lado a lado, artilharia) ---------- */
function pdfNovo(){const W=595,H=842,M=36,pages=[];let ops=null;const rgb=h=>{h=String(h||'#000').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');return[0,2,4].map(i=>(parseInt(h.substr(i,2),16)/255).toFixed(3)).join(' ')};
  const lim=(s,max,b,sz)=>{s=pdfTxt(s);if(!max||pdfLarg(s,b,sz)<=max)return s;while(s.length>1&&pdfLarg(s+'…',b,sz)>max)s=s.slice(0,-1);return s.trimEnd()+'…'};
  const P={W,H,M,y:0,
    pagina(){if(ops)pages.push(ops.join('\n'));ops=[];P.y=M;P.ret(0,0,W,6,{fill:'#1B6B3A'})},
    ret(x,y,w,h,o={}){if(o.fill)ops.push(`${rgb(o.fill)} rg ${x.toFixed(1)} ${(H-y-h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re f`);if(o.stroke)ops.push(`${rgb(o.stroke)} RG ${o.lw||.6} w ${x.toFixed(1)} ${(H-y-h).toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)} re S`)},
    lin(x1,y1,x2,y2,cor='#D5DBD7',lw=.6){ops.push(`${rgb(cor)} RG ${lw} w ${x1.toFixed(1)} ${(H-y1).toFixed(1)} m ${x2.toFixed(1)} ${(H-y2).toFixed(1)} l S`)},
    txt(s,x,y,o={}){const sz=o.sz||9,b=!!o.b,t=lim(s,o.w,b,sz);if(!t)return;const lw=pdfLarg(t,b,sz),xx=o.al==='r'?x-lw:o.al==='c'?x-lw/2:x;
      ops.push(`BT /${b?'F2':'F1'} ${sz} Tf ${rgb(o.cor||'#1A1F1C')} rg ${xx.toFixed(1)} ${(H-y).toFixed(1)} Td (${pdfEsc(t)}) Tj ET`)},
    cabe(h){if(P.y+h>H-M-14){P.pagina();return false}return true},
    fim(){pages.push(ops.join('\n'));const n=pages.length,objs=[];const add=x=>{objs.push(x);return objs.length};
      add('<< /Type /Catalog /Pages 2 0 R >>');add('');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      const kids=[];pages.forEach((c,i)=>{const st=c+`\nBT /F1 7.5 Tf ${rgb('#7A847E')} rg ${M} 20 Td (${pdfEsc('Gerado pelo app Pelota FC · página '+(i+1)+' de '+n)}) Tj ET`;const ci=add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);kids.push(add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${ci} 0 R >>`))});
      objs[1]=`<< /Type /Pages /Kids [${kids.map(k=>k+' 0 R').join(' ')}] /Count ${n} >>`;let out='%PDF-1.4\n';const xr=[];objs.forEach((o,i)=>{xr.push(out.length);out+=`${i+1} 0 obj\n${o}\nendobj\n`});
      const xs=out.length;out+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+xr.map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root 1 0 R >>\nstartxref\n${xs}\n%%EOF`;
      const by=new Uint8Array(out.length);for(let i=0;i<out.length;i++)by[i]=out.charCodeAt(i)&255;return new Blob([by],{type:'application/pdf'})}};
  return P}
function pdfCampeonato(pid){const p=S.pel[pid];if(!p)return null;const c=cfg(),T=p.times||[],f=formatoDe(p),J=p.jogos||[],st=p.stats||{},pr=premiosDe(p,pid);
  const P=pdfNovo(),W=P.W,M=P.M,LW=W-2*M,VERDE='#1B6B3A',CLARO='#EEF3EF',LINHA='#D5DBD7',CINZA='#6B746F';
  const corT=i=>(CORES[(T[i]||{}).cor]||{}).c||'#999',nT=i=>T[i]?nomeTime(T[i].cor):'—';
  const ponto=(x,y,i,s=7)=>{P.ret(x,y-s+1,s,s,{fill:corT(i),stroke:'#9AA09A',lw:.4})};
  const secao=(t)=>{P.cabe(80);P.y+=24;P.ret(M,P.y-11,3,14,{fill:VERDE});P.txt(t,M+9,P.y,{sz:11.5,b:true,cor:VERDE});P.y+=8};
  P.pagina();
  // cabeçalho
  P.ret(M,P.y,LW,56,{fill:VERDE});P.txt('RELATÓRIO DO CAMPEONATO',M+14,P.y+24,{sz:17,b:true,cor:'#FFFFFF'});
  P.txt(`${c.nome} · ${dLong(p.data)} · ${FORMATOS[f]}${f!=='mm'&&f!=='conv'&&idaVoltaDe(p)?' (ida e volta)':''}`,M+14,P.y+42,{sz:9.5,cor:'#DDEEE2',w:LW-28});P.y+=68;
  // campeão / vice
  const cp=T.length?campeaoDe(p):null,fin=J.find(g=>g.fase==='fin'&&!g.bye),vi=fin&&vencedor(fin)!=null?(vencedor(fin)===fin.a?fin.b:fin.a):null;
  P.ret(M,P.y,LW,34,{fill:'#FFF7DB',stroke:'#E9C84A'});
  if(cp!=null){P.txt('CAMPEÃO',M+12,P.y+14,{sz:7.5,b:true,cor:'#8A6A00'});ponto(M+12,P.y+27,cp,9);P.txt(nT(cp),M+26,P.y+27,{sz:13,b:true});
    if(vi!=null){P.txt('VICE',M+LW/2,P.y+14,{sz:7.5,b:true,cor:'#8A6A00'});ponto(M+LW/2,P.y+27,vi,9);P.txt(nT(vi),M+LW/2+14,P.y+27,{sz:12})}}
  else P.txt('Campeonato em andamento',M+12,P.y+21,{sz:11,b:true,cor:'#8A6A00'});
  P.y+=34;
  // classificação
  const liga=J.some(g=>g.fase==='liga');
  if(liga||f==='conv'){secao(liga?'CLASSIFICAÇÃO':'VITÓRIAS');
    const cols=liga?[['#',22,'c'],['Time',0,'l'],['P',34,'c'],['J',34,'c'],['V',34,'c'],['E',34,'c'],['D',34,'c'],['GP',34,'c'],['GC',34,'c'],['SG',38,'c']]:[['#',22,'c'],['Time',0,'l'],['Vitórias',70,'c']];
    const fixo=sum(cols.map(x=>x[1])),xs=[];let x=M;cols.forEach(cl=>{const w=cl[1]||LW-fixo;xs.push([x,w]);x+=w});
    const RH=18;P.ret(M,P.y,LW,RH,{fill:VERDE});cols.forEach((cl,k)=>{const[x0,w]=xs[k];P.txt(cl[0],cl[2]==='c'?x0+w/2:x0+6,P.y+12.5,{sz:8.5,b:true,cor:'#FFFFFF',al:cl[2]==='c'?'c':'l'})});P.y+=RH;
    const rows=liga?classificacao(p).map((r,k)=>[k+1,r.t,r.pts,r.j,r.v,r.e,r.d,r.gp,r.gc,(r.gp-r.gc>0?'+':'')+(r.gp-r.gc)]):(()=>{const vv=vitDe(p);return T.map((t,i)=>[0,i,vv[i]||0]).sort((a,b)=>b[2]-a[2]).map((r,k)=>[k+1,r[1],r[2]])})();
    rows.forEach((r,k)=>{P.cabe(RH);P.ret(M,P.y,LW,RH,{fill:k===0?'#FFF7DB':k%2?CLARO:'#FFFFFF'});
      r.forEach((v,ci)=>{const[x0,w]=xs[ci];if(ci===1){ponto(x0+6,P.y+12.5,v);P.txt(nT(v),x0+17,P.y+12.5,{sz:9,b:k===0,w:w-20})}else P.txt(String(v)+(ci===0?'º':''),x0+w/2,P.y+12.5,{sz:9,b:ci===2,al:'c'})});P.y+=RH});
    P.lin(M,P.y,M+LW,P.y,LINHA)}
  // jogos por rodada/fase, 3 por linha
  if(J.length){secao('JOGOS');const grupos=[];let atual=null;
    for(const g of J){const cab=g.fase==='liga'&&g.rd?g.rd+'ª rodada':(FASE_N[g.fase]||g.fase);if(!atual||atual.cab!==cab){atual={cab,jogos:[]};grupos.push(atual)}atual.jogos.push(g)}
    const GAP=8,CW=(LW-2*GAP)/3,LH=15;
    const altura=gr=>20+sum(gr.jogos.map(g=>LH+(feito(g)&&g.pa!=null&&(g.ga||0)===(g.gb||0)?8:0)))+4;
    for(let i=0;i<grupos.length;i+=3){const lin=grupos.slice(i,i+3),h=Math.max(...lin.map(altura));P.cabe(h+GAP);
      lin.forEach((gr,k)=>{const x0=M+k*(CW+GAP);let y=P.y;P.ret(x0,y,CW,h,{fill:'#FFFFFF',stroke:LINHA});P.ret(x0,y,CW,17,{fill:CLARO});P.txt(gr.cab.toUpperCase(),x0+7,y+12,{sz:8,b:true,cor:VERDE});y+=20;
        for(const g of gr.jogos){const meio=x0+CW/2,tw=CW/2-24;
          if(g.bye){ponto(x0+7,y+10.5,g.a,6);P.txt(nT(g.a)+' passa direto',x0+16,y+10.5,{sz:8,cor:CINZA,w:CW-22});y+=LH;continue}
          const fz=feito(g),ga=fz?String(g.ga||0):'-',gb=fz?String(g.gb||0):'-',wv=fz?vencedor(g):null;
          ponto(x0+7,y+10.5,g.a,6);P.txt(nT(g.a),x0+16,y+10.5,{sz:8.5,b:wv===g.a,w:tw-12});
          P.txt(`${ga}  ×  ${gb}`,meio,y+10.5,{sz:9,b:true,al:'c',cor:fz?'#1A1F1C':CINZA});
          P.txt(nT(g.b),x0+CW-16,y+10.5,{sz:8.5,b:wv===g.b,al:'r',w:tw-12});ponto(x0+CW-13,y+10.5,g.b,6);
          y+=LH;if(fz&&g.pa!=null&&(g.ga||0)===(g.gb||0)){P.txt(`pênaltis ${g.pa} × ${g.pb}`,meio,y+2,{sz:6.5,al:'c',cor:CINZA});y+=8}
          if(g!==gr.jogos[gr.jogos.length-1])P.lin(x0+6,y-2,x0+CW-6,y-2,'#EEF0EE',.4)}});
      P.y+=h+GAP}}
  // artilharia e assistências lado a lado
  const ids=Object.keys(st).filter(id=>S.jog[id]),art=ids.filter(id=>(st[id].g||0)>0).sort((a,b)=>st[b].g-st[a].g||nm(a).localeCompare(nm(b))),gar=ids.filter(id=>(st[id].a||0)>0).sort((a,b)=>st[b].a-st[a].a||nm(a).localeCompare(nm(b)));
  const timeDe=id=>T.findIndex(t=>t.gk===id||(t.ids||[]).includes(id));
  if(art.length||gar.length){secao('ARTILHARIA E ASSISTÊNCIAS');const GAP=12,TW=(LW-GAP)/2,RH=16;
    const cab=(x0,t2)=>{P.ret(x0,P.y,TW,RH,{fill:VERDE});P.txt('#',x0+11,P.y+11.5,{sz:8,b:true,cor:'#FFFFFF',al:'c'});P.txt('Jogador',x0+24,P.y+11.5,{sz:8,b:true,cor:'#FFFFFF'});P.txt(t2,x0+TW-8,P.y+11.5,{sz:8,b:true,cor:'#FFFFFF',al:'r'})};
    cab(M,'Gols');cab(M+TW+GAP,'Assist.');P.y+=RH;
    const n=Math.max(art.length,gar.length);for(let i=0;i<n;i++){P.cabe(RH);
      [[art,'g',M],[gar,'a',M+TW+GAP]].forEach(([L,k,x0])=>{const id=L[i];if(!id)return;P.ret(x0,P.y,TW,RH,{fill:i%2?CLARO:'#FFFFFF'});P.txt(String(i+1),x0+11,P.y+11.5,{sz:8.5,al:'c',cor:CINZA});
        const ti=timeDe(id);if(ti>=0)ponto(x0+24,P.y+11.5,ti,6);P.txt(nm(id),x0+(ti>=0?34:24),P.y+11.5,{sz:9,w:TW-80});P.txt(String(st[id][k]),x0+TW-8,P.y+11.5,{sz:9,b:true,al:'r'})});P.y+=RH}}
  // times
  if(T.length){secao('TIMES');const GAP=8,COLS=Math.min(4,T.length),CW=(LW-(COLS-1)*GAP)/COLS,LH=12;
    for(let i=0;i<T.length;i+=COLS){const lin=T.slice(i,i+COLS),h=20+Math.max(...lin.map(t=>[t.gk,...t.ids].filter(id=>id&&S.jog[id]).length))*LH+6;P.cabe(h+GAP);
      lin.forEach((t,k)=>{const ti=i+k,x0=M+k*(CW+GAP);let y=P.y;P.ret(x0,y,CW,h,{stroke:LINHA});P.ret(x0,y,CW,17,{fill:CLARO});ponto(x0+7,y+12,ti,7);P.txt(nT(ti),x0+18,y+12,{sz:9,b:true,w:CW-24});y+=20;
        [t.gk,...t.ids].filter(id=>id&&S.jog[id]).forEach(id=>{P.txt(nm(id)+(id===t.gk?' (G)':''),x0+8,y+9,{sz:8.5,w:CW-14});y+=LH})});P.y+=h+GAP}}
  // destaques e resumo
  const dq=[['mvp','Craque'],['art','Artilheiro'],['gar','Garçom'],['def','Xerife'],['gol','Melhor goleiro']].filter(([k])=>pr[k]).map(([k,n])=>{const g=ganhadores(p,pid,k);return[g.length>1?plPremio(k,2):n,listaE(g.map(nm))]});
  const fe=J.filter(g=>!g.bye&&feito(g)),gols=sum(fe.map(g=>(g.ga||0)+(g.gb||0)));
  const res=[['Jogos disputados',`${fe.length} de ${J.filter(g=>!g.bye).length}`],['Gols',String(gols)],['Média por jogo',fe.length?(gols/fe.length).toFixed(1).replace('.',','):'-']];
  secao(dq.length?'DESTAQUES E RESUMO':'RESUMO');{const GAP=12,TW=dq.length?(LW-GAP)/2:LW,RH=16,n=Math.max(dq.length,res.length);
    for(let i=0;i<n;i++){P.cabe(RH);[[dq,M],[res,dq.length?M+TW+GAP:M]].forEach(([L,x0],q)=>{if(!dq.length&&q===0)return;const r=L[i];if(!r)return;P.ret(x0,P.y,TW,RH,{fill:i%2?CLARO:'#FFFFFF'});P.txt(r[0],x0+8,P.y+11.5,{sz:8.5,cor:CINZA});P.txt(r[1],x0+TW-8,P.y+11.5,{sz:9,b:true,al:'r',w:TW/2})});P.y+=RH}}
  return P.fim()}
/* iPhone: depois de abrir/fechar o teclado ou voltar para o app, a barra fixa de baixo às vezes fica "flutuando" no meio da tela.
   Aqui ela é reancorada no fundo da área visível sempre que a tela muda de tamanho. */
(function(){const vv=window.visualViewport;let pend=false;
  const ajustar=()=>{pend=false;const n=document.getElementById('nav');if(!n)return;n.style.transform='';if(!vv)return;
    const base=vv.offsetTop+vv.height-(parseFloat(getComputedStyle(n).bottom)||0),r=n.getBoundingClientRect(),dif=base-r.bottom; // respeita o espaço da bolha embaixo
    // só corrige quando a barra ficou acima do fundo (teclado aberto não conta: aí o fundo visível fica acima da barra)
    if(dif>2&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))n.style.transform=`translateY(${Math.round(dif)}px)`};
  const agenda=()=>{if(pend)return;pend=true;requestAnimationFrame(ajustar)};
  const firmar=()=>{agenda();setTimeout(()=>{window.scrollTo(window.scrollX,window.scrollY);agenda()},120);setTimeout(agenda,400)};
  if(vv){vv.addEventListener('resize',agenda);vv.addEventListener('scroll',agenda)}
  window.addEventListener('resize',agenda);window.addEventListener('scroll',agenda,{passive:true});window.addEventListener('orientationchange',firmar);
  window.addEventListener('pageshow',firmar);document.addEventListener('visibilitychange',()=>{if(!document.hidden)firmar()});document.addEventListener('focusout',firmar)})();

/* ---------- Estado + Cidade: escolhe o estado e depois a cidade numa lista (rola ou digita) ---------- */
let CIDADES_P=null;
function cidadesUF(uf){if(!CIDADES_P)CIDADES_P=fetch('cidades.json?v=1').then(r=>r.ok?r.json():Promise.reject()).catch(()=>{CIDADES_P=null;return null});return CIDADES_P.then(d=>d?(d[uf]||[]):null)}
const cidN=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
/* Estado e Cidade: os dois no seletor "bolha" do celular (a lista nativa, igual em todo o app e no Turma em Dia; pedido do
   dono, 02/12/2026). A Cidade só lista as cidades do estado escolhido (cidades.json). Sem internet para baixar a lista,
   a Cidade vira um campo para digitar. Ler sempre por document.getElementById(pre+'-uf'/'-cidade').value. */
function campoUFCidade(pre,cidade,uf){cidade=cidade||'';uf=uf||'';
  return`<div class="ufcid"><label class="field"><span>Estado</span><select id="${pre}-uf" data-ufcid="${pre}"><option value="">Escolha</option>${UFS.map(u=>`<option ${uf===u?'selected':''}>${u}</option>`).join('')}</select></label>
  <label class="field"><span>Cidade</span><select id="${pre}-cidade" data-cidsel="${pre}" data-atual="${esc(cidade)}">${uf?`<option value="">Escolha a cidade</option>${cidade?`<option selected>${esc(cidade)}</option>`:''}`:'<option value="">Escolha o estado antes</option>'}</select></label></div>`}
function encherCidades(sel){const pre=sel.dataset.cidsel,uf=(document.getElementById(pre+'-uf')||{}).value||'',atual=sel.value||sel.dataset.atual||'';
  sel.dataset.cheio=uf||'-';
  if(!uf){sel.innerHTML='<option value="">Escolha o estado antes</option>';return}
  cidadesUF(uf).then(l=>{if(!sel.isConnected||(document.getElementById(pre+'-uf')||{}).value!==uf)return;
    if(l===null){const i=document.createElement('input');i.type='text';i.id=sel.id;i.placeholder='Digite a cidade';i.value=atual;i.autocomplete='address-level2';sel.replaceWith(i);return}
    const tem=l.find(c=>cidN(c)===cidN(atual));
    sel.innerHTML=`<option value="">Escolha a cidade</option>`+l.map(c=>`<option ${c===tem?'selected':''}>${esc(c)}</option>`).join('');
    sel.dataset.atual=tem||''})}
(()=>{const pegar=r=>r.querySelectorAll&&r.querySelectorAll('select[data-cidsel]:not([data-cheio])').forEach(encherCidades);
  const ir=()=>{pegar(document);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('select[data-cidsel]'))encherCidades(n);else pegar(n)}))).observe(document.body,{childList:true,subtree:true})};
  if(document.body)ir();else document.addEventListener('DOMContentLoaded',ir)})();
document.addEventListener('change',e=>{const s=e.target;if(!s.dataset||!s.dataset.ufcid)return;const c=document.getElementById(s.dataset.ufcid+'-cidade');
  if(!c)return;if(c.tagName!=='SELECT'){const n=document.createElement('select');n.id=c.id;n.dataset.cidsel=s.dataset.ufcid;n.dataset.atual=c.value;c.replaceWith(n);encherCidades(n)}else encherCidades(c)});

/* ---------- Confirmação no mesmo lugar ----------
   Botões que pedem "toque de novo" não podem mudar de tamanho nem de lugar: guardamos o tamanho no toque e,
   quando o texto vira a confirmação, o botão fica do mesmo tamanho (se o texto não couber, vira "Confirmar?"). */
(function(){
  const CONF=/^\s*(toque de novo|confirmar)/i;
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('button');if(!b||b.dataset.travado)return;b._w=b.offsetWidth;b._h=b.offsetHeight;b._txt=(b.textContent||'').trim()},true);
  const ajustar=b=>{if(b._mexendo)return;const t=b.textContent||'';
    if(CONF.test(t)&&b._w&&!b.dataset.travado){b._mexendo=true;b.dataset.travado='1';b.style.width=b._w+'px';b.style.height=b._h+'px';b.classList.add('confirmando');
      if(b.scrollWidth>b.clientWidth+1){b.dataset.longo=t;b.textContent=(b._txt||'Confirmar').replace(/^[^\wÀ-ú]+/,'').replace(/[.!?:]+$/,'')+'?';if(b.scrollWidth>b.clientWidth+1)b.style.fontSize='.85em'}b._mexendo=false}
    else if(b.dataset.travado&&!CONF.test(t)&&t!==((b._txt||'Confirmar').replace(/^[^\wÀ-ú]+/,'').replace(/[.!?:]+$/,'')+'?')){b._mexendo=true;delete b.dataset.travado;delete b.dataset.longo;b.style.width='';b.style.height='';b.style.fontSize='';b.classList.remove('confirmando');b._mexendo=false}};
  new MutationObserver(ms=>{for(const m of ms){const b=(m.target.nodeType===1?m.target:m.target.parentElement);const bt=b&&b.closest&&b.closest('button');if(bt)ajustar(bt)}})
    .observe(document.body,{subtree:true,childList:true,characterData:true});
})();

/* ===== Gestos =====
   1) Folha (aba que sobe de baixo): segurar no risquinho do topo (ou no título) e arrastar para baixo fecha.
      Também dá para puxar pelo conteúdo quando ele já está no topo.
   2) Abas da pelada: deslizar a partir da beirada da tela vira a página, como papel:
      a página atual acompanha o dedo e a aba vizinha entra junto pelo lado.
      Da beirada esquerda para a direita volta uma aba; da beirada direita para a esquerda avança. */
(function gestos(){
  const reduz=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ehCampo=t=>t.closest&&t.closest('input,select,textarea,[contenteditable],.enq,canvas');
  const abas=()=>[...document.querySelectorAll('#nav [data-act=tab]')];
  let G=null;
  document.addEventListener('toggle',e=>{const u=e.target&&e.target.dataset&&e.target.dataset.ui;if(u)UI[u]=e.target.open},true);
  document.addEventListener('toggle',e=>{const d=e.target;if(d&&d.matches&&d.matches('[data-av-auto]')){UI.avAuto=d.open;const v=d.querySelector('.av-ver');if(v)v.textContent=d.open?'Esconder':'Ver quais são'}},true);
  document.addEventListener('touchstart',e=>{
    if(e.touches.length!==1){G=null;return}
    const t=e.target,x=e.touches[0].clientX,y=e.touches[0].clientY,sh=t.closest&&t.closest('.sheet');
    if(sh){if(ehCampo(t))return;const topo=t.closest('.sheet-grab,.sheet-h');if(t.closest('button,a')&&!t.closest('.sheet-grab'))return;
      if(topo||sh.scrollTop<=0)G={tipo:'folha',sh,x,y,dy:0,t0:Date.now(),ok:!!topo};return}
    if(document.querySelector('#sheet .sheet')||PAG)return;
    const app=document.getElementById('app');
    if(!app||app.hidden||!abas().length||ehCampo(t))return;
    const borda=28,W=innerWidth;if(x<=borda||x>=W-borda)G={tipo:'aba',lado:x<=borda?-1:1,x,y,dx:0,app,t0:Date.now(),ini:false};
  },{passive:true});
  document.addEventListener('touchmove',e=>{if(!G)return;const p=e.touches[0],dx=p.clientX-G.x,dy=p.clientY-G.y;
    if(G.tipo==='folha'){
      if(!G.ok){if(Math.abs(dy)<8&&Math.abs(dx)<8)return;if(dy<=0||Math.abs(dx)>Math.abs(dy)||G.sh.scrollTop>0){G=null;return}G.ok=true;G.y=p.clientY;return}
      G.dy=Math.max(0,p.clientY-G.y);e.preventDefault();G.sh.style.transition='none';G.sh.style.transform=`translateY(${G.dy}px)`;
      const sc=G.sh.parentElement;if(sc&&sc.classList.contains('scrim'))sc.style.background=`rgba(5,12,8,${Math.max(0,.45*(1-G.dy/(G.sh.offsetHeight||600)))})`;return}
    if(G.tipo==='aba'){
      if(!G.ini){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;
        if(Math.abs(dy)>Math.abs(dx)||Math.sign(dx)!==-G.lado){G=null;return}
        if(!iniciaPagina(G)){G=null;return}}
      e.preventDefault();G.dx=dx;G.ult=[p.clientX,Date.now()];moverPagina(G.dx)}
  },{passive:false});
  /* A virada de página: a foto da aba atual (cópia) fica por cima e anda com o dedo; a aba nova já desenhada entra pelo lado. */
  let PAG=null;
  function iniciaPagina(g){const bt=abas(),i=bt.findIndex(b=>b.getAttribute('aria-current')==='page'),j=i+(g.lado<0?-1:1);
    if(i<0||j<0||j>=bt.length)return false;
    const app=g.app,r=app.getBoundingClientRect(),W=innerWidth;
    const capa=app.cloneNode(true);capa.removeAttribute('id');capa.querySelectorAll('[id]').forEach(n=>n.removeAttribute('id'));
    Object.assign(capa.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',margin:'0',zIndex:'15',pointerEvents:'none',background:'var(--bg)',willChange:'transform',boxShadow:'0 0 28px rgba(0,0,0,.18)'});
    const sombra=document.createElement('div');Object.assign(sombra.style,{position:'fixed',inset:'0',zIndex:'14',pointerEvents:'none',background:'rgba(5,12,8,.12)',opacity:'1'});
    document.body.appendChild(sombra);document.body.appendChild(capa);
    PAG={capa,sombra,W,i,j,bt,y0:scrollY};g.ini=true;
    bt[j].click(); // desenha a aba nova por baixo (já no topo da página)
    app.style.willChange='transform';return true}
  function moverPagina(dx){if(!PAG)return;const W=PAG.W,f=Math.min(1,Math.abs(dx)/W);
    PAG.capa.style.transform=`translateX(${dx}px)`;
    G.app.style.transform=`translateX(${(dx<0?W:-W)*0.3*(1-f)}px)`; // a aba nova vem por baixo, com leve paralaxe
    PAG.sombra.style.opacity=String(1-f)}
  function terminaPagina(g,vai){const P=PAG;if(!P)return;const W=P.W,app=g.app,ease='cubic-bezier(.22,.8,.24,1)',ms=reduz()?0:260;
    P.capa.style.transition=`transform ${ms}ms ${ease}`;app.style.transition=`transform ${ms}ms ${ease}`;P.sombra.style.transition=`opacity ${ms}ms ease-out`;
    if(vai){P.capa.style.transform=`translateX(${g.dx<0?-W:W}px)`;app.style.transform='translateX(0)';P.sombra.style.opacity='0'}
    else{P.capa.style.transform='translateX(0)';app.style.transform=`translateX(${(g.dx<0?W:-W)*0.3}px)`;P.sombra.style.opacity='1'}
    setTimeout(()=>{if(!vai){P.bt=abas();(P.bt[P.i]||{click(){}}).click();window.scrollTo(0,P.y0)}
      app.style.transition='';app.style.transform='';app.style.willChange='';P.capa.remove();P.sombra.remove();PAG=null},ms+20)}
  document.addEventListener('touchend',()=>{if(!G)return;const g=G;G=null;
    if(g.tipo==='folha'){const sh=g.sh,v=g.dy/Math.max(1,Date.now()-g.t0);
      if(g.dy>110||(g.dy>40&&v>.6)){sh.style.transition='transform .22s ease-in';sh.style.transform='translateY(110%)';
        setTimeout(()=>{const b=sh.querySelector('.sheet-h [data-act=close],.sheet-h button');if(b)b.click();else closeSheet()},200)}
      else{sh.style.transition='transform .25s cubic-bezier(.22,.8,.24,1)';sh.style.transform='';const sc=sh.parentElement;if(sc)sc.style.background='';setTimeout(()=>{sh.style.transition=''},260)}return}
    if(g.tipo==='aba'&&g.ini){const v=Math.abs(g.dx)/Math.max(1,Date.now()-g.t0);terminaPagina(g,Math.abs(g.dx)>PAG.W*.33||(Math.abs(g.dx)>50&&v>.45))}
  },{passive:true});
  document.addEventListener('touchcancel',()=>{if(G&&G.tipo==='aba'&&G.ini)terminaPagina(G,false);if(G&&G.tipo==='folha'){G.sh.style.transform='';G.sh.style.transition=''}G=null},{passive:true});
})();

/* ================= Olhinho nas senhas (pedido do dono, 02/12/2026) =================
   Todo campo de senha do app ganha um olho à direita, em todas as telas (entrar, criar conta, senha do
   certificado e qualquer campo novo, inclusive os que aparecem depois: um vigia pega sozinho).
   O desenho mostra como a senha está: olho FECHADO = escondida · olho ABERTO = aparecendo. Tocar troca. */
(()=>{const S='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const ABERTO=S+'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const FECHADO=S+'<path d="M3 3l18 18"/><path d="M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1M6.6 6.6A17.4 17.4 0 0 0 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  function olhinho(inp){if(inp.dataset.olho)return;inp.dataset.olho='1';
    const w=document.createElement('span');w.className='senha-w';inp.parentNode.insertBefore(w,inp);w.appendChild(inp);
    const b=document.createElement('button');b.type='button';b.className='olho';
    const pinta=()=>{const ve=inp.type!=='password';b.innerHTML=ve?ABERTO:FECHADO;b.setAttribute('aria-label',ve?'Esconder a senha':'Mostrar a senha');b.setAttribute('aria-pressed',String(ve))};
    b.addEventListener('mousedown',e=>e.preventDefault()); // não tira o foco nem fecha o teclado
    b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();inp.type=inp.type==='password'?'text':'password';pinta()});
    pinta();w.appendChild(b)}
  const pegar=r=>r.querySelectorAll&&r.querySelectorAll('input[type=password]:not([data-olho])').forEach(olhinho);
  const ir=()=>{pegar(document);new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;if(n.matches&&n.matches('input[type=password]'))olhinho(n);else pegar(n)}))).observe(document.body,{childList:true,subtree:true})};
  if(document.body)ir();else document.addEventListener('DOMContentLoaded',ir)})();
