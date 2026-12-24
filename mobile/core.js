/* Controle de Banca · core.js
   Núcleo: utilidades, estado, padrões, validação de backup, armazenamento e cálculos.
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
/* Os gráficos são locais (charts-lite.js): não dependem de internet. */
const siteViewOk=v=>{const o=document.querySelectorAll('#sSiteView option');return o.length?[...o].some(x=>x.value===v):SITE_VIEWS.includes(v)};
const IS_MOBILE=document.documentElement.dataset.mobileApp==='1';
const SITE_VIEWS=['classic','ops-compact','focus','dashboard','dash-compact','soft','float','bento','outline','wide','sheet','pro','slate','grid','chanfro','extrato','mosaico','cockpit','mesa','placar'];
/* v25: os 5 layouts novos reaproveitam a ESTRUTURA de um layout existente (grade, menu, colunas) e aplicam
   o próprio acabamento (data-skin). Os 4 removidos (Editorial, Cristal, Terminal, Contraste forte) migram. */
const SITE_SKIN={soft:'dashboard',float:'classic',bento:'dashboard',outline:'classic',wide:'classic',sheet:'ops-compact',pro:'dash-compact',slate:'dashboard',grid:'classic',
 /* v27: seis layouts de cantos retos */ chanfro:'classic',extrato:'focus',mosaico:'dashboard',cockpit:'dash-compact',mesa:'dashboard',placar:'classic'};
const SITE_REMOVED={editorial:'soft',glass:'float',terminal:'outline',brutal:'bento'};
function applySiteView(r=document.documentElement){const v=S.set.siteView||'classic',base=SITE_SKIN[v]||v;r.dataset.siteView=base;r.setAttribute('data-siteview',base);if(SITE_SKIN[v])r.dataset.skin=v;else delete r.dataset.skin}
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],KEY='banca3',PAL=['#00bcd4','#ff9800','#ab47bc','#66bb6a','#ef5350','#42a5f5'];
const uid=()=>Math.random().toString(36).slice(2,9),sum=a=>a.reduce((x,y)=>x+y,0);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4).toISOString().slice(0,10);
const fd=d=>d.slice(8)+'/'+d.slice(5,7);
const numberFmt=new Map(), currencyFmt=new Map();
const nf=(n,d=2)=>{let fmt=numberFmt.get(d);if(!fmt){fmt=new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:d});numberFmt.set(d,fmt)}return fmt.format(Number(n)||0)};
const money=n=>{const cy=S.set.cy;let fmt=currencyFmt.get(cy);if(!fmt){fmt=new Intl.NumberFormat('pt-BR',{style:'currency',currency:cy});currencyFmt.set(cy,fmt)}return fmt.format(Number(n)||0)},pct=n=>nf(n)+'%',cls=n=>n>0?'pos':n<0?'neg':'';
const card=(l,v,c='',s='')=>`<div class="card"><span>${l}</span><b class="${c}">${v}</b>${s?`<small>${s}</small>`:''}</div>`;
const op=(d,f,w=10,l=20,b='')=>({id:uid(),d,g:'bacbo',b,w:{m:'%',v:w},l:{m:'%',v:l},f});
const WG0=()=>({ins:[{id:uid(),k:'chart',c:{metric:'hour',type:'bar'}},{id:uid(),k:'chart',c:{metric:'dur',type:'bar'}},{id:uid(),k:'chart',c:{metric:'dow',type:'bar'}}],calc:[{id:uid(),k:'risk',c:{}},{id:uid(),k:'scen',c:{}}],geral:[],flow:[{id:uid(),k:'chart',c:{metric:'fm',type:'bar',col:'#ff7043',col2:'#2ecc71'}},{id:uid(),k:'chart',c:{metric:'fb',type:'line',col:'#7e57c2'}},{id:uid(),k:'chart',c:{metric:'fz',type:'pie'}}]});
const MONTH_COLOR_DEFAULTS=['#ff6b6b','#ff8f3d','#ffb020','#ffd54a','#9ccc65','#2ecc71','#00c2a8','#00acc1','#42a5f5','#7e57c2','#ab47bc','#ec407a'];
function normalizeMonthColors(list){return MONTH_COLOR_DEFAULTS.map((d,i)=>/^#[0-9a-f]{6}$/i.test((list||[])[i]||'')?(list||[])[i]:d)}
function ensureMonthColors(){S.set.monthColors=normalizeMonthColors(S.set.monthColors);return S.set.monthColors}
function monthColor(input){const arr=ensureMonthColors();let idx=0;if(typeof input==='string'){if(/^\d{4}-\d{2}$/.test(input))idx=+input.slice(5,7)-1;else if(/^\d{4}-\d{2}-\d{2}$/.test(input))idx=+input.slice(5,7)-1;else idx=Math.max(0,(+input||1)-1)}else idx=+input||0;idx=Math.max(0,Math.min(11,idx));return arr[idx]||MONTH_COLOR_DEFAULTS[idx]}

// v3.5.23 — Perfil padrão do site. Só configurações: nenhum histórico pessoal embutido.
const DEFAULT_PROFILE_THEME = {"id":"2bcpawh","name":"Tema 1","base":{"bg":"#0c1118","pn":"#1a222e","ln":"#334254","tx":"#eff5fb","mut":"#99aabb"},"scheme":"dark","colors":{"date":"#ffaf62","bank":"#617ad4","win":"#4cb2d1","loss":"#d95c66","ok":"#51c6a2"},"fc":{"dep":"#e64a19","wd":"#2e7d32"},"monthColors":["#ff6b6b","#ff8f3d","#ffb020","#ffd54a","#9ccc65","#2ecc71","#00c2a8","#00acc1","#42a5f5","#7e57c2","#ab47bc","#ec407a"],"glow":"#ccc62e","cols":["#2ecc71","#00acc1","#7e57c2"]};
const DEFAULT_PROFILE_SETTINGS = {"theme":"user:2bcpawh","cy":"BRL","dens":"normal","gm":"all","ord":"desc","anim":"on","fs":"m","maxL":3,"dx":0,"old":1,"lay":"side","sideSkin":"soft","navBar":"transparent","navButtons":"pill","navLabels":"full","navSize":105,"navAutoHide":0,"navPrefsV":1,"siteView":"dashboard","tr":"fade","heat":"cum","infoOn":1,"perf":"smooth","fps":0,"fc":{"dep":"#e64a19","wd":"#2e7d32"},"fx":{"on":1,"type":"const","pw":10,"sp":7,"sz":8,"fxRev":3,"cols":["#2ecc71","#00acc1","#7e57c2"],"glow":"#ccc62e","e":{"ent":1,"float":1,"sweep":1,"shim":1,"pulse":1,"flash":1,"cnt":1,"rip":1,"hov":1,"spot":0,"conf":1,"shake":1,"tilt":0},"cards":1},"c":{"date":"#ffaf62","bank":"#617ad4","win":"#4cb2d1","loss":"#d95c66","ok":"#51c6a2"},"monthColors":["#ff6b6b","#ff8f3d","#ffb020","#ffd54a","#9ccc65","#2ecc71","#00c2a8","#00acc1","#42a5f5","#7e57c2","#ab47bc","#ec407a"],"w":{"m":"%","v":5},"l":{"m":"%","v":15},"sb":0,"navWidthSide":200,"navWidthIcons":76,"navWidthHorizontal":880};
const DEFAULT_PROFILE_ON = new Set(["spot","tilt","ent","exit","calpop","tiles","pulse","bar","shim","conf","shake","hov","float","bpulse","neon","cnt","flash","press","cursorDust","cursorBeam","btnGrow","btnFloat","btnWiggle","btnZoom","btnShadow","cardZoom","boxFloat","boxHoverGlow","tabGlow","tabUnderline","tabNudge","numberGlow","flowHover","sumScale","sumHalo","sidei","h1","phic","drift","chart"]);
const DEFAULT_PROFILE_FX_CHANGES = {"spot":{"pw":1,"sz":3},"tilt":{"pw":2,"ty":"out"},"ent":{"pw":1,"sz":2,"sp":1,"ty":"fold","dir":"bottom"},"exit":{"pw":1,"sz":1,"sp":4,"ty":"fold","dir":"bottom","particles":"spark","pSpeed":5,"pSize":5,"pRange":5},"float":{"pw":6},"neon":{"pw":3},"cursorDust":{"pw":10,"sz":2,"sp":10},"btnWiggle":{"pw":1,"sz":1,"sp":8},"cardEdge":{"pw":10,"sz":10},"sumHalo":{"pw":3,"sz":2},"sumTilt":{"ty":"in"}};
const DEFAULT_PROFILE_WIDGETS = {"ins":[{"k":"chart","c":{"metric":"hour","type":"bar","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#2ecc71","col2":"#ef5350"}},{"k":"chart","c":{"metric":"dur","type":"bar","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#2ecc71","col2":"#ef5350"}},{"k":"chart","c":{"metric":"dow","type":"bar","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#2ecc71","col2":"#ef5350"}}],"calc":[{"k":"risk","c":{"b":"","r":2,"sl":20,"sw":10}},{"k":"scen","c":{"b":"","n":30,"al":"","ps":5,"po":3,"pm":1.5,"pp":-0.5,"fx":20,"sps":true,"spo":true,"spm":true,"spp":true,"sfx":true}},{"k":"chart","c":{"metric":"bank","type":"line","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#2ecc71","col2":"#ef5350"}}],"geral":[],"flow":[{"k":"chart","c":{"metric":"fm","type":"bar","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#ff7043","col2":"#2ecc71"}},{"k":"chart","c":{"metric":"fb","type":"line","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#7e57c2","col2":"#ef5350"}},{"k":"chart","c":{"metric":"fz","type":"pie","per":"all","from":"","to":"","gm":"all","grp":"d","col":"#2ecc71","col2":"#ef5350"}}]};
function defaultProfileEffects(){
 const fx=EF0();
 for(const name of Object.keys(fx)){
  fx[name].on=DEFAULT_PROFILE_ON.has(name)?1:0;
  if(DEFAULT_PROFILE_FX_CHANGES[name])Object.assign(fx[name],DEFAULT_PROFILE_FX_CHANGES[name]);
 }
 return fx;
}
function defaultProfileWidgets(){
 const widgets=structuredClone(DEFAULT_PROFILE_WIDGETS);
 for(const category of Object.keys(widgets))for(const item of widgets[category])item.id=uid();
 return widgets;
}
function applyDefaultProfileToState(state,{keepRecords=true}={}){
 const baseSettings=structuredClone(DEFAULT_PROFILE_SETTINGS);
 baseSettings.fx.ef=defaultProfileEffects();
 state.set={...state.set,...baseSettings};
 // Evita duplicatas no seletor de temas e restaura o Tema 1 sempre que preciso.
 state.themes=[...(state.themes||[]).filter(t=>t.id!==DEFAULT_PROFILE_THEME.id),structuredClone(DEFAULT_PROFILE_THEME)];
 state.wg=defaultProfileWidgets();
 state.fl={sort:'date-desc',from:'',to:'',type:'all',intensity:6};
 state.rng={p:'all',from:'',to:''};
 state.risk={pct:3,n:5};
 if(!keepRecords){
  state.games=[MODO_PK?{id:'poker',name:'Poker',init:0}:{id:'bacbo',name:'Meu jogo',init:0}];
  state.ops=[];state.dep=[];state.wd=[];state.diary=[];
  state.goals={};state.periodGoals=[];state.layouts=[];state.layoutActive='';
  state.gl={wk:0,mo:0,dd:0};
 }
 return state;
}

/* Rotina: checklist diário e limites do dia (sincronizado junto com os registros). */
const PLAN0=()=>({items:[
 {id:'r1',t:'Defini o Stop Win e o Stop Loss de hoje'},
 {id:'r2',t:'Estou descansado(a) e concentrado(a)'},
 {id:'r3',t:'O valor da sessão está separado do dinheiro do dia a dia'},
 {id:'r4',t:'Não vou tentar recuperar perdas de dias anteriores'},
 {id:'r5',t:'Vou registrar todas as operações'}],log:{},maxOps:0,maxMin:0,winDay:0,lossDay:0,pause:0});
const baseSeed=()=>({set:{theme:'dark',cy:'BRL',dens:'normal',gm:'all',ord:'desc',anim:'on',fs:'m',maxL:3,dx:0,old:1,lay:'side',sideSkin:'soft',navBar:'solid',navButtons:'soft',navLabels:'full',navSize:100,navAutoHide:0,navPrefsV:0,confirmFinal:0,siteView:'classic',tr:'none',heat:'val',infoOn:1,perf:'smooth',ready:document.documentElement.dataset.mobileApp?'off':'on',fps:0,navCats:1,navAccordion:0,navClosed:[],chart3d:{on:0,depth:5,tilt:5,angle:40,spin:0,shine:1},chartAnim:1,ui:{},fc:{dep:'#d94d59',wd:'#2ecc71'},
fx:{on:matchMedia('(prefers-reduced-motion:reduce)').matches?0:1,type:'part',pw:5,sp:5,sz:5,fxRev:4,cols:['#2ecc71','#00acc1','#7e57c2'],glow:'#2ecc71',ef:EF0()},
c:{date:'#ff9800',bank:'#7e57c2',win:'#00acc1',loss:'#c62828',ok:'#2ecc71'},monthColors:[...MONTH_COLOR_DEFAULTS],w:{m:'%',v:10},l:{m:'%',v:20}},games:[{id:'bacbo',name:'Meu jogo',init:0}],goals:{},rng:{p:'all',from:'',to:''},fl:{sort:'date-desc',from:'',to:'',type:'all',intensity:6},periodGoals:[],layouts:[],layoutActive:'',diary:[],risk:{pct:3,n:5},plan:PLAN0(),sim:{mode:'hist',game:'all',bank:'',days:60,runs:1000,goal:'',ruin:50,stop:0,win:50,gain:8,loss:10,opd:2,seed:1},rep:{year:'',a:'',b:''},themes:[],gl:{wk:0,mo:0,dd:0},wg:WG0(),
ops:[op('2026-10-31',750),op('2026-11-02',955),op('2026-11-03',1107),op('2026-11-04',1242),op('2026-11-05',0),op('2026-11-06','',5,20,5000)],
dep:[{id:uid(),d:'2026-11-01',t:'',v:340},{id:uid(),d:'2026-11-05',t:'',v:5000}],wd:[]});
const seed=()=>applyDefaultProfileToState(baseSeed(),{keepRecords:false});
/* v53di: MODO POKER = o mesmo site inteiro com registros próprios.
   Registros (jogos, operações, depósitos, saques, metas, diário, rotina, stops) ficam em banca3-poker;
   aparência e preferências continuam em banca3, divididas entre os dois modos. */
const MODO_PK=document.documentElement.dataset.modo==='poker',KEY_PK='banca3-poker',RECS=['games','ops','dep','wd','goals','periodGoals','diary','gl','plan','bonus'];
function pkRecSeed(){return{games:[{id:'poker',name:'Poker',init:0}],ops:[],dep:[],wd:[],goals:{},periodGoals:[],diary:[],gl:{wk:0,mo:0,dd:0},plan:PLAN0(),lim:{w:{m:'%',v:10},l:{m:'%',v:20}},gm:'all'}}
/* Converte uma vez as sessões da tela antiga de poker (banca-poker-v1) em operações. */
function pkMigra(r){try{const p=JSON.parse(localStorage.getItem('banca-poker-v1'));const ss=p&&Array.isArray(p.s)?p.s.filter(x=>x&&x.id&&/^\d{4}-\d\d-\d\d$/.test(x.d||'')):[];if(!ss.length)return false;
 const n=v=>{const x=+String(v??'').replace(',','.');return Number.isFinite(x)?x:0},F={cash:'Cash game',mtt:'Torneio',sng:'Sit & Go'},ini=n(p.c&&p.c.ini);
 r.games[0].init=ini;let bk=ini;
 ss.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:n(a.t)-n(b.t)).forEach(x=>{const res=n(x.co)-n(x.bi)-n(x.rb),b0=Math.round(bk*100)/100;bk+=res;
  r.ops.push({id:'pk'+x.id,d:x.d,g:'poker',b:b0,w:{m:'%',v:10},l:{m:'%',v:20},f:Math.round(bk*100)/100,n:[F[x.f]||'',x.loc,x.gm,x.st,x.h?x.h+' h':'',x.n].filter(Boolean).join(' · ')})});
 return true}catch(_){return false}}
function pkRecs(){try{const p=JSON.parse(localStorage.getItem(KEY_PK));if(p&&Array.isArray(p.ops))return p}catch(_){}const r=pkRecSeed();pkMigra(r);return r}
/* Junta: preferências de banca3 + registros do poker. */
function pkJunta(b){const r=pkRecs(),p={...b,set:{...(b.set||{})}};RECS.forEach(k=>{if(r[k]!==undefined)p[k]=r[k];else if(k==='bonus')delete p[k]});const l=r.lim||{};if(l.w)p.set.w=l.w;if(l.l)p.set.l=l.l;p.set.gm=r.gm||'all';return p}
/* Separa para gravar: registros do poker em banca3-poker, preferências em banca3 sem tocar nos registros do Bac Bo. */
function pkSepara(st){const r={v:1};RECS.forEach(k=>r[k]=st[k]);r.lim={w:st.set.w,l:st.set.l};r.gm=st.set.gm;let b=null;try{b=JSON.parse(localStorage.getItem(KEY))}catch(_){}
 if(!b||!b.ops){b=applyDefaultProfileToState(baseSeed(),{keepRecords:false});b.games=[{id:'bacbo',name:'Meu jogo',init:0}]}
 const bs=b.set||{},o={...st,set:{...st.set,w:bs.w||{m:'%',v:10},l:bs.l||{m:'%',v:20},gm:bs.gm||'all'}};RECS.forEach(k=>{if(b[k]!==undefined)o[k]=b[k];else delete o[k]});return{pk:r,bac:o}}
// Recuperação de temas: versões anteriores podiam carregar um backup sem o
// perfil Tema 1 na lista, embora ele ainda estivesse selecionado. Não
// substituímos nenhum tema realmente salvo pelo usuário.
function restoreSavedThemes(saved){
 const found=new Map([[DEFAULT_PROFILE_THEME.id,structuredClone(DEFAULT_PROFILE_THEME)]]);
 if(Array.isArray(saved))for(const theme of saved){
  if(theme&&typeof theme==='object'&&!Array.isArray(theme)&&typeof theme.id==='string'&&theme.id&&typeof theme.name==='string')found.set(theme.id,theme);
 }
 return [...found.values()];
}

const addD=n=>new Date(Date.now()-new Date().getTimezoneOffset()*6e4+n*864e5).toISOString().slice(0,10);
const exData=()=>({games:[{id:'bacbo',name:'Meu jogo',init:1000}],ops:[{...op(addD(-3),1100),h1:'14:00',h2:'14:40'},{...op(addD(-2),1150),h1:'15:00',h2:'15:30'},{...op(addD(-1),920),h1:'16:00',h2:'17:10'},{...op(addD(0),''),h1:hm()}],dep:[{id:uid(),d:addD(-3),t:'13:30',v:1000}]});
let S,R=[],CH={};
/* Páginas extras registram aqui sua renderização (features.js). '*' roda em toda atualização. */
const PAGE_HOOKS=Object.create(null);
/* Chamado logo depois que uma aba aparece (ex.: redesenhar um canvas que estava congelado). */
const PAGE_SHOW=Object.create(null);
/* v4 — efeitos que faziam o mesmo foram fundidos; quem os usava continua com o efeito equivalente ligado. */
const EF_LEGACY={cursorHalo:'ring',cursorComet:'trail',cursorSpark:'trail',clickStars:'cclick',btnGlow:'btnShadow',cardSpot:'cursorBeam',cardHoverPulse:'boxHoverGlow',sumLift:'hov'};
function mergeEffects(defaults,saved){
 saved=saved&&typeof saved==='object'?saved:{};
 const out=Object.fromEntries(Object.keys(defaults).map(k=>[k,{...defaults[k],...(saved[k]||{})}]));
 for(const [old,now] of Object.entries(EF_LEGACY))if(saved[old]&&saved[old].on&&out[now])out[now].on=1;
 return out;
}
function norm(p){const d=seed(),ps=p.set||{},pf=ps.fx||{},hv=ps.heat;return{...d,...p,set:{...d.set,...ps,heat:hv===undefined||hv===1||hv==='1'?'val':hv===0||hv==='0'?'0':hv,c:{...d.set.c,...ps.c},fc:{...d.set.fc,...ps.fc},monthColors:normalizeMonthColors(ps.monthColors||d.set.monthColors),fx:{...d.set.fx,...pf,cols:pf.cols||d.set.fx.cols,ef:mergeEffects(d.set.fx.ef,pf.ef)}},fl:{...d.fl,...p.fl},gl:{...d.gl,...p.gl},wg:{...d.wg,...p.wg},diary:Array.isArray(p.diary)?p.diary:[],risk:{...d.risk,...p.risk},themes:restoreSavedThemes(p.themes),periodGoals:Array.isArray(p.periodGoals)?p.periodGoals:[],layouts:Array.isArray(p.layouts)?p.layouts:[],layoutActive:p.layoutActive||''}}
/* Backups são dados não confiáveis: não aceitar estrutura inesperada.
   A validação mantém compatibilidade com backups antigos e evita entradas
   enormes que travariam a aba durante a montagem de gráficos e cartões. */
function validBackupShape(p){
 if(!p||typeof p!=='object'||Array.isArray(p))return false;
 if(!Array.isArray(p.ops)||!Array.isArray(p.games)||p.ops.length>25000||p.games.length>500)return false;
 if(p.dep!==undefined&&(!Array.isArray(p.dep)||p.dep.length>25000))return false;
 if(p.wd!==undefined&&(!Array.isArray(p.wd)||p.wd.length>25000))return false;
 if(p.diary!==undefined&&(!Array.isArray(p.diary)||p.diary.length>25000))return false;
 if(p.set!==undefined&&(typeof p.set!=='object'||!p.set||Array.isArray(p.set)))return false;
 const isRecord=x=>x&&typeof x==='object'&&!Array.isArray(x);
 const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(id);
 const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&!Number.isNaN(Date.parse(d+'T12:00:00Z'));
 const validNumberOrEmpty=n=>n===''||((typeof n==='number'||typeof n==='string')&&String(n).trim()!==''&&Number.isFinite(Number(n)));
 const validTime=t=>t===undefined||t===''||typeof t==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(t);
 for(const g of p.games){if(!isRecord(g)||!validId(g.id)||typeof g.name!=='string'||g.name.length>180||!validNumberOrEmpty(g.init||0))return false}
 for(const op of p.ops){if(!isRecord(op)||!validId(op.id)||!validDate(op.d)||!validId(op.g)||!isRecord(op.w)||!isRecord(op.l)||!validNumberOrEmpty(op.b??'')||!validNumberOrEmpty(op.f??'')||!validNumberOrEmpty(op.w.v)||!validNumberOrEmpty(op.l.v)||!validTime(op.h1)||!validTime(op.h2))return false}
 for(const k of ['dep','wd'])for(const row of p[k]||[]){if(!isRecord(row)||!validId(row.id)||!validDate(row.d)||!validTime(row.t)||!validNumberOrEmpty(row.v))return false}
 if(p.bonus!==undefined&&(!Array.isArray(p.bonus)||p.bonus.length>25000))return false;
 for(const row of p.bonus||[]){if(!isRecord(row)||!validId(row.id)||!validDate(row.d)||!['dia','sem','mes'].includes(row.t)||!validId(row.g)||!validNumberOrEmpty(row.v)||(row.cd!==undefined&&!validDate(row.cd))||(row.af!==undefined&&row.af!==''&&!validId(row.af)))return false}
 for(const row of p.diary||[]){if(!isRecord(row)||!validId(row.id)||!validDate(row.d)||
    typeof (row.n||'')!=='string'||(row.n||'').length>200000)return false}
 for(const row of p.periodGoals||[]){
  if(!isRecord(row)||!validId(row.id)||!['week','month'].includes(row.type)||
     typeof row.period!=='string'||!(row.type==='month'?/^\d{4}-\d{2}$/.test(row.period):validDate(row.period))||
     !['profit','days'].includes(row.kind)||!validNumberOrEmpty(row.target)||!validId(row.game))return false;
 }
 // Os modelos de layout chegam de um JSON: antes de aplicá-los, validar
 // cada página e cada quadradinho. Impede estruturas inválidas de quebrar o render.
 for(const collection of ['themes','layouts','periodGoals']){
  if(p[collection]!==undefined&&(!Array.isArray(p[collection])||p[collection].length>2000))return false;
 }
 for(const row of p.themes||[]){if(!isRecord(row)||!validId(row.id)||typeof row.name!=='string'||row.name.length>80)return false}
 for(const row of p.layouts||[]){
  if(!isRecord(row)||!validId(row.id)||typeof row.name!=='string'||row.name.length>80)return false;
  if(row.pages===undefined)continue; // Backups legados sem páginas.
  if(!isRecord(row.pages)||Object.keys(row.pages).length>15)return false;
  for(const items of Object.values(row.pages)){
   if(!Array.isArray(items)||items.length>1200)return false;
   for(const item of items){
    if(!isRecord(item)||typeof item.key!=='string'||item.key.length>240||
       typeof item.width!=='string'||item.width.length>80||
       typeof item.height!=='string'||item.height.length>80||
       (item.group!==undefined&&(typeof item.group!=='string'||item.group.length>200)))return false;
   }
  }
 }
 if(p.plan!==undefined){
  if(!isRecord(p.plan))return false;
  if(p.plan.items!==undefined&&(!Array.isArray(p.plan.items)||p.plan.items.length>200||p.plan.items.some(x=>!isRecord(x)||!validId(x.id)||typeof x.t!=='string'||x.t.length>300)))return false;
  if(p.plan.log!==undefined&&(!isRecord(p.plan.log)||Object.keys(p.plan.log).length>5000))return false;
 }
 if(p.layoutActive!==undefined&&(typeof p.layoutActive!=='string'||p.layoutActive.length>80))return false;
 if(p.wg!==undefined){
  if(!isRecord(p.wg))return false;
  for(const zone of ['ins','calc','geral','flow']){
   const widgets=p.wg[zone];if(widgets===undefined)continue;
   if(!Array.isArray(widgets)||widgets.length>200)return false;
   for(const w of widgets){if(!isRecord(w)||!validId(w.id)||!['chart','risk','scen','goal','recov','ruin'].includes(w.k)||!isRecord(w.c))return false}
  }
 }
 if(p.rng!==undefined&&!isRecord(p.rng))return false;
 if(p.fl!==undefined&&!isRecord(p.fl))return false;
 if(p.goals!==undefined&&!isRecord(p.goals))return false;
 if(p.gl!==undefined&&!isRecord(p.gl))return false;
 if(p.set?.fx!==undefined&&!isRecord(p.set.fx))return false;
 if(p.set?.fx?.ef!==undefined&&!isRecord(p.set.fx.ef))return false;
 return true;
}
/* Migração antiga: o jogo padrão "Bac Bo" virava "Meu jogo". Agora acontece UMA vez só;
   depois disso o nome que o usuário escolher (inclusive "Bac Bo") é respeitado. */
function renameDefaultGame(state){if(!state||!Array.isArray(state.games))return;state.set=state.set||{};if(state.set.migGameName)return;state.set.migGameName=1;for(const g of state.games)if(g.id==='bacbo'&&/^bac\s*bo$/i.test((g.name||'').trim()))g.name='Meu jogo';}
function load(){try{let p=JSON.parse(localStorage.getItem(KEY));if(MODO_PK)p=pkJunta(p&&p.ops?p:seed());S=p&&p.ops?norm(p):seed();if(MODO_PK&&S.set.gm!=='all'&&!S.games.some(g=>g.id===S.set.gm))S.set.gm='all';if(MODO_PK&&!localStorage.getItem(KEY_PK))setTimeout(()=>{try{save()}catch(_){}},0);renameDefaultGame(S);if(SITE_REMOVED[S.set.siteView])S.set.siteView=SITE_REMOVED[S.set.siteView];S.set.siteView=siteViewOk(S.set.siteView)?S.set.siteView:'classic';if(p&&p.ops&&(+S.set.fx.fxRev||0)<4&&S.set.fc.dep==='#21a66a'&&S.set.fc.wd==='#da5353'){S.set.fc={dep:'#d94d59',wd:'#2ecc71'};S.set.fx.fxRev=4}if(p&&p.ops&&(+S.set.fx.fxRev||0)<3){S.set.fx.ef.spot.pw=1;S.set.fx.ef.spot.sz=3;S.set.fx.fxRev=3;if(S.set.tr==='slide')S.set.tr='none'}}catch(e){S=seed()}}
let SAVE_TIMER=0,SAVE_QUEUED=false;
function flushSave(){if(SAVE_TIMER){clearTimeout(SAVE_TIMER);SAVE_TIMER=0}if(!SAVE_QUEUED)return;SAVE_QUEUED=false;try{if(MODO_PK){const x=pkSepara(S);localStorage.setItem(KEY_PK,JSON.stringify(x.pk));localStorage.setItem(KEY,JSON.stringify(x.bac))}else localStorage.setItem(KEY,JSON.stringify(S));window.dispatchEvent(new CustomEvent('banca:save'))}catch(e){if(!flushSave.warned){flushSave.warned=true;try{toast('⚠ Não foi possível salvar: o armazenamento do navegador está cheio ou bloqueado. Baixe um backup em Personalizar → Dados.')}catch(_){}}}}
function save(){SAVE_QUEUED=true;if(!SAVE_TIMER)SAVE_TIMER=setTimeout(flushSave,200)}
addEventListener('pagehide',flushSave);
if(MODO_PK)addEventListener('storage',e=>{if(e.key===KEY_PK&&typeof all==='function'){load();all()}});
addEventListener('visibilitychange',()=>{if(document.hidden)flushSave()});
const V=()=>S.set.gm==='all'?R:R.filter(r=>r.g.id===S.set.gm),G=()=>S.set.gm==='all'?S.games:S.games.filter(g=>g.id===S.set.gm),ACT=rows=>(rows||V()).filter(r=>r.closed||r.pl!==0),inR=rows=>rows.filter(r=>(!S.rng.from||r.o.d>=S.rng.from)&&(!S.rng.to||r.o.d<=S.rng.to)),ACTR=rows=>ACT(inR(rows||V()));
// Ordenação cronológica estável: data, início (ou fim se não houver início),
// e ordem de criação para operações feitas no mesmo minuto.
function operationClock(o){return o.h1||o.ps||o.h2||''}
function operationCompare(a,b,index){return a.d.localeCompare(b.d)||operationClock(a).localeCompare(operationClock(b))||((index.get(a.id)??0)-(index.get(b.id)??0))}
/* v53dm: BÔNUS (S.bonus) = rakeback do dia, bônus da semana e bônus do mês. Não é operação: não entra em acerto, sequência nem metas.
   {id, d: dia dentro do período, t:'dia'|'sem'|'mes', g: jogo, v: valor, bk:1 soma na banca, af: operação depois da qual o dinheiro entrou, cd: dia do lançamento} */
const BN=()=>(S.bonus||[]).filter(b=>S.set.gm==='all'?S.games.some(g=>g.id===b.g):b.g===S.set.gm);
const bnSum=f=>sum((f?BN().filter(f):BN()).map(b=>+b.v||0));
const bnRng=()=>bnSum(b=>(!S.rng.from||b.d>=S.rng.from)&&(!S.rng.to||b.d<=S.rng.to));
const wkKey=d=>{const t=new Date(d+'T12:00');t.setDate(t.getDate()-(t.getDay()+6)%7);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
let BN0=new Map(); // bônus que entrou antes de qualquer operação do jogo (soma na banca inicial)
function calc(){const out=[],idx=new Map(S.ops.map((o,i)=>[o.id,i]));BN0=new Map();S.games.forEach(g=>{let prev=null;const L=S.ops.filter(o=>o.g===g.id).sort((a,b)=>operationCompare(a,b,idx)),bnAt=new Map();
for(const b of S.bonus||[]){if(!b.bk||b.g!==g.id)continue;let a=L.find(o=>o.id===b.af);if(!a&&b.af)a=L.filter(o=>o.f!==''&&o.d<=(b.cd||b.d)).at(-1);if(a)bnAt.set(a.id,(bnAt.get(a.id)||0)+(+b.v||0));else BN0.set(g.id,(BN0.get(g.id)||0)+(+b.v||0))}
L.forEach(o=>{
const auto=prev?prev.next:+g.init+(BN0.get(g.id)||0),bank=o.manualBank!==undefined&&o.manualBank!==null?+o.manualBank:(o.b===''||o.b==null||!Number.isFinite(+o.b)?auto:+o.b),ml=o.w.m==='%'?bank*o.w.v/100:+o.w.v,mp=o.l.m==='%'?bank*o.l.v/100:+o.l.v,closed=o.f!=='',cur=closed?+o.f:bank,pl=closed?cur-(o.pnlBasis!==undefined?+o.pnlBasis:bank):0;
const r={o,g,auto,bank,ml,mp,alvo:bank+ml,lim:bank-mp,closed,cur,pl,next:o.summaryCarry!==undefined&&o.summaryCarry!==null?+o.summaryCarry:(closed&&o.balanceAfterFinal?bank:cur)};r.bn=bnAt.get(o.id)||0;r.next+=r.bn;
r.st=o.statusLock&&closed?o.statusLock:!closed&&!pl?'open':ml>0&&pl>=ml?'win':mp>0&&pl<=-mp?'loss':pl>0?'plus':pl<0?'minus':'even';
r.dist=bank>0?(r.st==='win'?(cur-r.alvo)/bank*100:r.st==='loss'?(cur-r.lim)/bank*100:null):null;prev=r;out.push(r)})});
R=out.sort((a,b)=>operationCompare(a.o,b.o,idx))}
function ST(a){const p=a.map(r=>r.pl),n=p.length,w=p.filter(x=>x>0),l=p.filter(x=>x<0),gw=sum(w),gl=-sum(l);let cw=0,cl=0,mw=0,ml=0,cum=0,pk=0,dd=0;
p.forEach(x=>{if(x>0){cw++;cl=0}else if(x<0){cl++;cw=0}else cw=cl=0;mw=Math.max(mw,cw);ml=Math.max(ml,cl);cum+=x;pk=Math.max(pk,cum);dd=Math.max(dd,pk-cum)});
// Métricas POR DIA: um dia pode ter várias operações (antes "Dias operados" contava operações).
const byDay=new Map(),dayFirst=new Map();for(const r of a){const d=r.o.d;byDay.set(d,(byDay.get(d)||0)+r.pl);if(!dayFirst.has(d))dayFirst.set(d,r.bank||0)}
const dv=[...byDay.entries()].sort((x,y)=>x[0].localeCompare(y[0])),dp=dv.map(x=>x[1]),days=dp.length;
let dcw=0,dcl=0,dmw=0,dml=0;dp.forEach(x=>{if(x>0){dcw++;dcl=0}else if(x<0){dcl++;dcw=0}else dcw=dcl=0;dmw=Math.max(dmw,dcw);dml=Math.max(dml,dcl)});
// Retorno diário aproximado: resultado do dia ÷ banca de abertura das operações do dia (média por operação).
const dret=dv.map(([d,v])=>{const b0=dayFirst.get(d)||0;return b0>0?v/b0:0});
const D={days,posD:dp.filter(x=>x>0).length,negD:dp.filter(x=>x<0).length,bestD:days?Math.max(0,...dp):0,worstD:days?Math.min(0,...dp):0,avgD:days?sum(dp)/days:0,retD:days?sum(dret)/days*100:0,curD:dcw||-dcl,mwD:dmw,mlD:dml,hitD:days?dp.filter(x=>x>0).length/days*100:0};
return{...D,n,tot:sum(p),avg:n?sum(p)/n:0,nw:w.length,nl:l.length,hit:n?w.length/n*100:0,best:Math.max(0,...p),worst:Math.min(0,...p),mw,ml,cur:cw||-cl,dd,gw,gl,pf:gl?gw/gl:gw?Infinity:0,payoff:w.length&&l.length?(gw/w.length)/(gl/l.length):0,sw:a.filter(r=>r.st==='win').length,sl:a.filter(r=>r.st==='loss').length,ret:n?sum(a.map(r=>r.bank?r.pl/r.bank:0))/n*100:0}}
// Cache por identidade da lista: evita filtrar todas as operações para cada jogo
// em cada atualização dos indicadores. O cálculo continua idêntico ao anterior.
let BANK_CACHE_ROWS=null,BANK_CACHE_LAST=null;
function bankOf(gs,rs=R){
 let last;
 if(rs===R&&BANK_CACHE_ROWS===rs)last=BANK_CACHE_LAST;
 else{
  last=new Map();
  for(const row of rs)last.set(row.g.id,row.next);
  if(rs===R){BANK_CACHE_ROWS=rs;BANK_CACHE_LAST=last}
 }
 return sum(gs.map(g=>last.has(g.id)?last.get(g.id):+g.init+(BN0.get(g.id)||0)));
}
const endB=gs=>bankOf(gs,S.rng.to?R.filter(r=>r.o.d<=S.rng.to):R),startB=gs=>sum(gs.map(g=>{const f=R.find(r=>r.g.id===g.id&&(!S.rng.from||r.o.d>=S.rng.from));return f?f.bank:bankOf([g])}));
const LBL={win:'🚀 PASSOU DO WIN',loss:'☠️ PASSOU DO LOSS',plus:'📈 Lucro abaixo da meta',minus:'📉 Prejuízo dentro do limite',even:'➖ Zerado',open:'⏳ Em andamento'};
let RI=new Set(),OPEN=new Set(),COL=new Set(),SEEN=new Set(),CM=today().slice(0,7),PREV={},progressDepth=0;
const DOW=['dom','seg','ter','qua','qui','sex','sáb'],SM={sOrd:'ord',sDx:'dx',sAnim:'anim',sFs:'fs',sMaxL:'maxL',sOld:'old',sHeat:'heat',sLay:'lay',sTr:'tr',sNavBar:'navBar',sNavButtons:'navButtons',sNavLabels:'navLabels',sNavSize:'navSize',sNavAutoHide:'navAutoHide',sSiteView:'siteView',sTrash:'trash'};
const hm=(t=new Date())=>String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0'),mins=s=>{const [h,m]=s.split(':').map(Number);return h*60+m};
const dur=o=>o.run?Math.floor((Date.now()-o.run)/1000)+(o.el||0):o.h1&&o.h2?((mins(o.h2)-mins(o.h1)+1440)%1440)*60:o.el||0;
const clk=s=>{const h=Math.floor(s/3600);return(h?h+':':'')+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')},fdur=s=>s>=3600?Math.floor(s/3600)+'h'+String(Math.floor(s%3600/60)).padStart(2,'0'):s>=60?Math.floor(s/60)+'min':s+'s';
const tile=(c,l,x,k='')=>`<div class="t"${k?` data-kpi="${k}"`:''} style="--tc:var(--${c})"><span>${l}</span>${x}</div>`;
const mc=(k,o)=>`<div class="mc"><input type="number" step="any" data-f="${k}" value="${o[k].v}"><button class="mb mb-${k}" data-m="${k}" title="Alternar % / R$">${o[k].m==='%'?'%':'R$'}</button></div>`;
const out=(k,a='')=>`<b data-k="${k}"${a?` data-v="${a}"`:""}></b>`;
const row=(r,i,n)=>{const o=r.o;return`<article class="op${RI.has(o.id)?'':' new'}${OPEN.has(o.id)?' open':''}" data-id="${o.id}" style="--i:${Math.min(i,10)}"><div class="sm" data-tg><span class="dt"><span class="time-start">${esc(o.h1||'--:--')}</span> <span class="time-arrow">→</span> <span class="time-end">${esc(o.h2||(o.run?hm():'--:--'))}</span><small>op ${i+1}/${n}</small></span><span class="gn">${esc(r.g.name)}<em data-k="du"></em></span><span class="fw" data-k="fw"></span><b data-k="spl"></b><span class="badge" data-k="st"></span><i class="chev">▾</i><button type="button" class="mini trash" data-trash="op" data-arm-label="✓" title="Excluir esta operação" aria-label="Excluir esta operação">🗑</button></div><div class="pg lw"><i data-k="bar"></i></div><div class="body"${OPEN.has(o.id)?'':' data-lazy="1"'}>${OPEN.has(o.id)?opBodyHTML(r):''}</div></article>`};
const opBodyHTML=r=>{const o=r.o;return`<div class="bw"><div class="bi"><div class="oh"><input type="date" data-f="d" value="${o.d}"><select data-f="g">${S.games.map(g=>`<option value="${g.id}"${g.id===o.g?' selected':''}>${esc(g.name)}</option>`).join('')}</select><input class="note" data-f="n" readonly title="Clique para abrir a anotação completa" placeholder="Anotação (clique para expandir)" value="${esc(o.n||'')}">${!o.splitOf?`<button class="x action-split" data-sp title="${o.splitSource?'Esta operação já foi dividida':'Dividir esta operação em sessões independentes'}" ${o.splitSource?'disabled':''}>✂️ ${o.splitSource?'Já dividida':'Dividir operação'}</button>`:''}<button class="x action-timer" data-tmt title="Cronômetro e horários de início e término">⏱</button><button type="button" class="x action-timer bn53a" data-bn53 aria-expanded="false" title="Bônus e rakeback" aria-label="Bônus e rakeback"><svg class="i53" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="9.5" rx="2.2"/><rect x="3" y="7.5" width="18" height="3.8" rx="1.6"/><path d="M12 7.5v13"/><path d="M12 7.3C9.8 7.3 7.6 6.6 7.6 4.9c0-1.1.8-1.7 1.7-1.7 1.7 0 2.7 2.1 2.7 4.1Zm0 0c2.2 0 4.4-.7 4.4-2.4 0-1.1-.8-1.7-1.7-1.7-1.7 0-2.7 2.1-2.7 4.1Z"/></svg></button><button class="x del" data-x title="Excluir operação">🗑 Excluir</button></div><div class="tm"${o.run||TMO.has(o.id)?'':' hidden'}><button data-tm title="Iniciar cronômetro" aria-label="Iniciar cronômetro">▶</button><b data-k="tmv">00:00</b><label>Início <input type="time" data-f="h1" value="${o.h1||''}"></label><label>Fim <input type="time" data-f="h2" value="${o.h2||''}"></label><span class="mut">Use o timer ou só preencha os horários.</span></div><div class="bnp53" hidden></div><div class="split" hidden><label>Dividir em <input type="number" class="spn" value="3" min="2" max="12"> operações</label><button data-spa>Aplicar divisão</button><span class="mut">As sessões adicionais começam sem horários. Preencha início e fim de cada uma quando quiser. As metas serão copiadas.</span></div><div class="tiles">${tile('bank','Banca Atual',`<div class="bank-edit-wrap"><input type="text" data-f="b" value="${esc(money(r.bank))}" readonly title="Use o lápis para ajustar a banca sem contar como lucro ou perda"><button class="bank-pencil" data-bank-edit type="button" title="Habilitar ajuste manual da banca sem mexer no resultado">✎</button></div><small class="bank-hint">${o.manualBank!==undefined?'Saldo ajustado manualmente':'Saldo calculado automaticamente'}</small>`, 'bank')}${tile('win','Stop Win',mc('w',o))}${tile('win','Meta de Lucro',out('ml'))}${tile('win','Meta Alvo',out('alvo'))}${tile('bank','Banca Final',`<div class="final-confirm-wrap"><input type="number" step="any" inputmode="decimal" enterkeyhint="done" data-f="f" value="${o.f}" placeholder="a preencher"><button type="button" class="final-confirm-btn" data-confirm-final title="Confirmar banca final" aria-label="Confirmar valor da banca final">✓</button></div>`, 'final')}${tile('ok','Lucro/Prejuízo',out('pl','pl'),'pl')}${tile('loss','Stop Loss',mc('l',o))}${tile('loss','Meta de Loss',out('mp'))}${tile('loss','Limite de Perda',out('lim'))}${tile('ok','Distância Meta/Loss',out('dist','dist'),'dist')}</div></div></div>`};
function paintOperationTime(el,o){
 const start=el.querySelector('.dt .time-start'),end=el.querySelector('.dt .time-end');
 if(start)start.textContent=o.h1||'--:--';
 // Enquanto o cronômetro está ativo, a seta mostra a hora corrente,
 // sem reconstituir o card inteiro a cada segundo.
 if(end)end.textContent=o.h2||(o.run?hm():'--:--');
}
// Reordena os elementos existentes sem redesenhar os formulários.
function previewOperationOrder(){
 // During time-picker interaction use CSS grid order, so the input retains focus.
 const rank=new Map(R.map((r,i)=>[r.o.id,i]));
 const factor=S.set.ord==='asc'?1:-1;
 $$('#ops .mg.lv3 > .mc2 > .mcw > .op').forEach(el=>{
  el.style.order=String(factor*(rank.get(el.dataset.id)??0));
 });
}
function resortVisibleOperations(){return flipRun(resortVisibleOperationsCore)}
function resortVisibleOperationsCore(){
 const rank=new Map(R.map((r,i)=>[r.o.id,i]));
 const factor=S.set.ord==='asc'?1:-1;
 $$('#ops .mg.lv3 > .mc2 > .mcw').forEach(wrapper=>{
  const items=[...wrapper.children].filter(el=>el.classList?.contains('op'));
  if(items.length<2)return;
  const ordered=[...items].sort((a,b)=>factor*((rank.get(a.dataset.id)??0)-(rank.get(b.dataset.id)??0)));
  if(!ordered.every((el,i)=>el===items[i])){
   const focused=document.activeElement,refocus=focused&&items.some(el=>el.contains(focused));
   ordered.forEach((el,i)=>{if(wrapper.children[i]!==el)wrapper.insertBefore(el,wrapper.children[i]||null)});
   if(refocus&&focused.isConnected)focused.focus({preventScroll:true});
  }
  ordered.forEach((el,i)=>{el.style.removeProperty('order');const label=el.querySelector('.dt small');if(label)label.textContent=`op ${i+1}/${ordered.length}`});
 });
}
