/* Controle de Banca · features.js
   v24 — recursos novos, todos opcionais e sem mexer nos registros existentes:
   1) Menu com categorias recolhíveis (Registro, Análise, Planejamento, Sistema)
   2) Gráficos em 3D (liga/desliga, profundidade, inclinação, giro por arraste)
   3) Layout avançado (escala, largura, fonte, bordas, sombra, vidro, grades, altura dos gráficos)
   4) Novas páginas: Simulador de cenários, Relatórios e Rotina e limites */

/* ===================================================================================== */
/* 0) Cabeçalhos e ajuda das páginas novas                                               */
/* ===================================================================================== */
Object.assign(PH,{sim:['🎲','Simulador de cenários','Milhares de futuros possíveis a partir dos seus próprios resultados'],reports:['🗂️','Relatórios','Ano, mês a mês, mapa de calor, comparação de períodos e exportação'],routine:['✅','Rotina e limites','Checklist antes de operar, limites do dia e painel ao vivo']});
for(const k of ['sim','reports','routine']){const [i,t,d]=PH[k];$('#t-'+k)?.insertAdjacentHTML('afterbegin',`<div class="ph"><span class="ic">${i}</span><div><h2>${t}</h2><p>${d}</p></div></div>`)}
Object.assign(PAGE_HELP,{
 sim:'Reamostra os resultados das suas operações (ou parâmetros que você informar) e simula milhares de caminhos possíveis. O leque mostra onde a banca costuma terminar. É estatística, não previsão.',
 reports:'Resumo do ano, tabela mês a mês, mapa de calor diário e comparação entre dois meses. Exporte em CSV (abre no Excel) ou imprima/salve em PDF.',
 routine:'Checklist diário antes de operar e limites do dia (operações, tempo, lucro e perda). O painel “Hoje” acompanha ao vivo e avisa quando você chegar perto de um limite.'
});
Object.assign(SECTION_HELP,{
 'Parâmetros':'“Meus resultados” sorteia operações reais do seu histórico; “Parâmetros manuais” usa a taxa de acerto e os ganhos/perdas que você informar.',
 'Resultado':'Cenários: as simulações são ordenadas da pior para a melhor. Pessimista (10%) = só 1 em cada 10 terminou abaixo desse valor; Ruim (25%) = 1 em cada 4 terminou abaixo; Mediana (50%) = metade abaixo, metade acima; Bom (75%) = 1 em cada 4 terminou acima; Otimista (90%) = só 1 em cada 10 terminou acima. Anéis: Terminar no lucro = % das simulações que acabaram acima da banca de hoje; Cair abaixo do limite = % que ficou abaixo do limite em algum dia; Queda máxima típica = a maior queda desde o topo da banca, no caminho típico (100% = perdeu tudo).',
 'Mapa de calor do ano':'Cada quadrado é um dia. Com o modo 3D ligado vira um “horizonte” em barras.',
 'Mês a mês':'Totais por mês do ano escolhido, incluindo depósitos e saques.',
 'Comparar períodos':'Escolha dois meses para ver as diferenças lado a lado.',
 'Hoje':'Operações, tempo e resultado de hoje comparados aos seus limites.',
 'Últimos 21 dias':'Verde = checklist completo e limites respeitados. Borda vermelha = algum limite foi ultrapassado.'
});

/* ===================================================================================== */
/* 1) Menu com categorias                                                                */
/* ===================================================================================== */
const NAVC={
 closed(){return new Set(Array.isArray(S.set.navClosed)?S.set.navClosed:[])},
 horizontal(){const n=$('#tabs');return !!n&&getComputedStyle(n).flexDirection.startsWith('row')},
 /* v29 — Abrir/recolher categoria em FLIP: o menu muda de uma vez para o estado final e só transform/opacity
    são animados (o compositor faz o trabalho, sem recalcular o layout do menu a cada quadro).
      · itens que somem: saem do fluxo no lugar onde estavam e desaparecem com um leve deslize;
      · itens que surgem: entram com fade e deslize curto;
      · itens e categorias abaixo: deslizam juntos da posição antiga para a nova.
    Antes cada item tinha a altura animada separadamente, com atraso em cascata, mola que "passava do ponto"
    e desfoque individual — o menu engasgava e quicava ao abrir. */
 settle(el){
  (el._navAnim||[]).forEach(a=>{try{a.cancel()}catch(_){}});el._navAnim=null;el.classList.remove('nav-flip');
  if(el.classList.contains('nav-leaving')){el.classList.remove('nav-leaving');['position','top','left','width','height','margin','z-index','pointer-events'].forEach(p=>el.style.removeProperty(p))}
  if(el._navTarget!==undefined){el.classList.toggle('nav-gone',el._navTarget);el._navTarget=undefined}
 },
 flip(changes){
  const nav=$('#tabs');if(!nav)return;
  const kids=[...nav.children];kids.forEach(el=>this.settle(el));
  if(!motionAllowed()||!nav.animate){changes.forEach(({b,hide})=>b.classList.toggle('nav-gone',hide));return}
  const hz=this.horizontal(),navR=nav.getBoundingClientRect(),before=new Map();
  kids.forEach(el=>{if(el.getClientRects().length)before.set(el,el.getBoundingClientRect())});
  if(getComputedStyle(nav).position==='static')nav.style.position='relative';
  const leaving=new Set(),entering=new Set();
  for(const {b,hide} of changes){
   if(hide){
    const r=before.get(b);if(!r){b.classList.add('nav-gone');continue}
    leaving.add(b);b._navTarget=true;b.classList.add('nav-leaving');
    Object.assign(b.style,{position:'absolute',top:(r.top-navR.top+nav.scrollTop)+'px',left:(r.left-navR.left+nav.scrollLeft)+'px',width:r.width+'px',height:r.height+'px',margin:'0',zIndex:'0',pointerEvents:'none'});
   }else{b.classList.remove('nav-gone');entering.add(b)}
  }
  /* v33 — o deslocamento usa as variáveis --nfx/--nfy (registradas no kit.css) em vez de transform: os botões
     do menu têm transform/translate travados com !important, e o navegador ignorava a animação neles. Só as
     categorias deslizavam; os botões pulavam direto para o lugar novo e tudo se sobrepunha no meio do caminho. */
  const dur=300,ease='cubic-bezier(.4,0,.2,1)',ax=hz?'--nfx':'--nfy',off=hz?'-10px':'-8px';
  const done=(el,a)=>{if(el._navAnim?.[0]===a){el._navAnim=null;el.classList.remove('nav-flip')}};
  for(const el of kids){
   if(leaving.has(el)){
    el.classList.add('nav-flip');
    const a=el.animate([{opacity:1,[ax]:'0px'},{opacity:0,[ax]:off}],{duration:110,easing:'linear',fill:'forwards'});
    el._navAnim=[a];a.finished.then(()=>{if(el._navAnim?.[0]===a)this.settle(el)},()=>{});continue;
   }
   if(entering.has(el)){
    el.classList.add('nav-flip');
    const a=el.animate([{opacity:0,[ax]:off},{opacity:1,[ax]:'0px'}],{duration:220,delay:110,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
    el._navAnim=[a];a.finished.then(()=>done(el,a),()=>{});continue;
   }
   const r0=before.get(el);if(!r0||!el.getClientRects().length)continue;
   const r=el.getBoundingClientRect(),dx=r0.left-r.left,dy=r0.top-r.top;
   if(Math.abs(dx)<.5&&Math.abs(dy)<.5)continue;
   el.classList.add('nav-flip');
   const a=el.animate([{'--nfx':dx+'px','--nfy':dy+'px'},{'--nfx':'0px','--nfy':'0px'}],{duration:dur,easing:ease});
   el._navAnim=[a];a.finished.then(()=>done(el,a),()=>{});
  }
 },
 apply(animate=false,only=null){
  const on=S.set.navCats!==0,closed=this.closed(),root=document.documentElement;
  root.dataset.navCats=on?'1':'0';
  document.querySelectorAll('#tabs .nav-cat').forEach(h=>{const open=!closed.has(h.dataset.cat);h.setAttribute('aria-expanded',String(open));h.classList.toggle('closed',!open)});
  const changes=[];
  document.querySelectorAll('#tabs button[data-cat]').forEach(b=>{
   const hide=on&&closed.has(b.dataset.cat)&&!b.classList.contains('on');
   const now=b._navTarget!==undefined?b._navTarget:b.classList.contains('nav-gone');
   b.tabIndex=hide?-1:0;if(hide)b.setAttribute('aria-hidden','true');else b.removeAttribute('aria-hidden');
   if(hide===now)return;
   if(animate&&(!only||only.has(b.dataset.cat)))changes.push({b,hide});
   else{this.settle(b);b.classList.toggle('nav-gone',hide)}
  });
  if(changes.length)this.flip(changes);
  if(typeof navScheduleButtonState==='function')setTimeout(navScheduleButtonState,animate?300:0);
 },
 toggle(cat){
  const closed=this.closed(),opening=closed.has(cat),touched=new Set([cat]);
  if(opening){closed.delete(cat);if(S.set.navAccordion)document.querySelectorAll('#tabs .nav-cat').forEach(h=>{if(h.dataset.cat!==cat&&h.dataset.cat!=='sys'&&!closed.has(h.dataset.cat)){closed.add(h.dataset.cat);touched.add(h.dataset.cat)}})}
  else closed.add(cat);
  S.set.navClosed=[...closed];this.apply(true,touched);save();if(typeof bootSave==='function')bootSave();
 },
 init(){
  const nav=$('#tabs');if(!nav)return;
  nav.querySelectorAll('button[data-cat].nav-hide').forEach(b=>{b.classList.remove('nav-hide');b.classList.add('nav-gone')});
  // Quantidade de páginas de cada categoria: aparece ao lado do nome quando ela está recolhida.
  nav.querySelectorAll('.nav-cat').forEach(h=>{h.dataset.n=String(nav.querySelectorAll(`button[data-cat="${h.dataset.cat}"]`).length)});
  nav.addEventListener('click',e=>{const h=e.target.closest('.nav-cat');if(h){e.preventDefault();h.blur();this.toggle(h.dataset.cat)}});
  nav.addEventListener('keydown',e=>{const h=e.target.closest('.nav-cat');if(h&&(e.key==='Enter'||e.key===' ')){e.preventDefault();this.toggle(h.dataset.cat)}});
  // A aba ativa nunca fica escondida: ao trocar de aba dentro de uma categoria fechada, ela aparece animada.
  new MutationObserver(m=>{if(m.some(x=>x.attributeName==='class'&&x.target.matches?.('button[data-t]')&&x.oldValue!==null&&(/\bon\b/.test(x.oldValue)!==x.target.classList.contains('on'))))this.apply(true)}).observe(nav,{subtree:true,attributes:true,attributeFilter:['class'],attributeOldValue:true});
  this.apply(false);
 }
};

/* ===================================================================================== */
/* 2) Gráficos em 3D                                                                     */
/* ===================================================================================== */
function c3d(){const d={on:0,depth:5,tilt:5,angle:40,spin:0,shine:1};S.set.chart3d={...d,...(S.set.chart3d||{})};return S.set.chart3d}
Chart.view3d=()=>{const v=c3d();return {on:!!+v.on,depth:+v.depth,tilt:+v.tilt,angle:+v.angle,spin:!!+v.spin,shine:!!+v.shine}};
function allChartsRepaint(){
 // v41: só os gráficos da aba visível redesenham agora; os das abas escondidas ficam marcados e redesenham
 // quando a aba abre (Chart.refreshIn). Antes todos (8 a 12) animavam juntos no mesmo instante.
 document.querySelectorAll('canvas').forEach(cv=>{const ch=Chart.getChart?.(cv);if(!ch)return;ch._rot=ch._ang=ch._elev=null;ch._tiltOverride=null;
  if(cv.closest('main>section[hidden]'))ch._stale=true;else ch.update()});
 REP._hsig='';if(activeTab()==='reports')REP.render();
 // v41: os mapas do ano da Rotina e do Diário também respondem ao 3D, na hora (antes a Rotina esperava a
 // atualização do segundo seguinte e o Diário não mudava).
 try{if(typeof RTMAP!=='undefined')YM.refresh(RTMAP);if(typeof DIMAP!=='undefined')YM.refresh(DIMAP)}catch(err){console.warn(err)}
}
function c3dSync(){
 const v=c3d(),b=$('#chart3dToggle');
 if(b){b.setAttribute('aria-pressed',String(!!+v.on));b.classList.toggle('on',!!+v.on)}
 document.documentElement.dataset.chart3d=+v.on?'1':'0';
 const set=(id,val)=>{const el=$('#'+id);if(el&&document.activeElement!==el)el.value=String(val)};
 set('c3dOn',+v.on);set('c3dDepth',v.depth);set('c3dTilt',v.tilt);set('c3dAngle',v.angle);set('c3dSpin',+v.spin);set('c3dShine',+v.shine);
 const lab=(id,t)=>{const el=$('#'+id);if(el)el.textContent=t};
 lab('c3dDepthV',v.depth);lab('c3dTiltV',v.tilt);lab('c3dAngleV',v.angle+'°');
}

/* ===================================================================================== */
/* 3) Layout avançado                                                                    */
/* ===================================================================================== */
const UX_DEF={zoom:100,maxw:0,align:'',head:'',font:'',nums:'',radius:-1,border:-1,gap:-1,shadow:-1,glass:0,accent:'',cards:'',cols:'',tiles:'',chartH:0,btn:'',shape:'',bshape:'',bradius:-1};
/* v29: formatos de canto (kit.css). '' = Auto (o layout decide); em "bshape", '' = igual aos painéis. */
const UX_SHAPES=['','round','bevel','chamfer','scoop','notch','squircle','leaf','ticket','square'];
const UX_PILL=21; // último ponto do controle "Arredondamento dos botões" = pílula
const UX_AUTO=(k,v)=>v===''||v===undefined||(k==='maxw'&&+v<640)||(k==='chartH'&&+v<160)||+v===UX_DEF[k]&&typeof UX_DEF[k]==='number';
// Valores aceitos (um backup é dado não confiável: nada fora destas listas chega ao CSS).
const UX_OK={align:['','left','center'],head:['','compact','hidden'],font:['','rounded','geo','humanist','serif','mono','condensed'],nums:['','tabular','bold'],accent:['','on','off'],cards:['','2','3','4','5','6','8'],cols:['','1','2','3','4'],tiles:['','2','3','4','5','10'],btn:['','sm','lg'],shape:UX_SHAPES,bshape:UX_SHAPES};
const UX_RANGE={zoom:[80,130],maxw:[0,2400],radius:[-1,28],border:[-1,4],gap:[-1,30],shadow:[-1,10],glass:[0,10],chartH:[0,520],bradius:[-1,UX_PILL]};
function uxState(){
 const u={...UX_DEF,...(S.set.ui&&typeof S.set.ui==='object'?S.set.ui:{})};
 for(const [k,list] of Object.entries(UX_OK))if(!list.includes(String(u[k])))u[k]=UX_DEF[k];else u[k]=String(u[k]);
 for(const [k,[a,b]] of Object.entries(UX_RANGE)){const n=Number(u[k]);u[k]=Number.isFinite(n)?Math.max(a,Math.min(b,Math.round(n))):UX_DEF[k]}
 for(const k of Object.keys(u))if(!(k in UX_DEF))delete u[k];
 S.set.ui=u;return u;
}
function uxLabel(k,v){
 if(UX_AUTO(k,v))return k==='zoom'?'100%':k==='glass'?'Desligado':'Auto';
 if(k==='bradius'&&+v>=UX_PILL)return 'Pílula';
 return k==='zoom'?v+'%':k==='shadow'||k==='glass'?String(v):v+' px';
}
function uxApply(){
 const u=uxState(),r=document.documentElement;
 for(const k of Object.keys(UX_DEF)){
  const v=u[k],name='ux'+k[0].toUpperCase()+k.slice(1);
  if(UX_AUTO(k,v)){delete r.dataset[name];r.style.removeProperty('--ux-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()));continue}
  r.dataset[name]=String(v);
  const px=['maxw','radius','border','gap','chartH','bradius'].includes(k);
  r.style.setProperty('--ux-'+k.replace(/[A-Z]/g,m=>'-'+m.toLowerCase()),k==='zoom'?String(+v/100):k==='bradius'&&+v>=UX_PILL?'999px':px?(+v)+'px':String(v));
 }
 window.UI_ZOOM=UX_AUTO('zoom',u.zoom)?1:+u.zoom/100;
 if(typeof bootSave==='function')bootSave();
}
function uxSync(){
 const u=uxState();
 document.querySelectorAll('[data-ux]').forEach(el=>{const k=el.dataset.ux;if(document.activeElement!==el)el.value=String(u[k]??'')});
 document.querySelectorAll('[data-ux-v]').forEach(b=>{b.textContent=uxLabel(b.dataset.uxV,u[b.dataset.uxV])});
}
let UX_CHART_T=0;
function uxInput(el){
 const k=el.dataset.ux,num=typeof UX_DEF[k]==='number';
 uxState()[k]=num?+el.value:el.value;
 uxApply();uxSync();save();
 // Altura/colunas mudam o tamanho dos quadros: os gráficos se ajustam sozinhos (ResizeObserver).
 clearTimeout(UX_CHART_T);UX_CHART_T=setTimeout(()=>{if(typeof navMeasureHeader==='function')navMeasureHeader()},120);
}

/* ===================================================================================== */
/* 4) Utilidades compartilhadas das páginas novas                                        */
/* ===================================================================================== */
const ymdOf=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const addDays=(iso,n)=>{const d=new Date(iso+'T12:00');d.setDate(d.getDate()+n);return ymdOf(d)};
const monthName=(ym,short=false)=>{const t=new Date(ym+'-01T12:00').toLocaleDateString('pt-BR',{month:short?'short':'long',year:short?undefined:'numeric'}).replace('.','');return t.charAt(0).toUpperCase()+t.slice(1)};
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function chartOn(id,type,extra={}){const cv=$('#'+id);if(!cv)return null;const ch=Chart.getChart(cv);if(ch){if(ch.type!==type)ch.type=type;Object.assign(ch.options,extra);return ch}return new Chart(cv,{type,data:{labels:[],datasets:[]},options:{responsive:true,maintainAspectRatio:false,...extra}})}
function downloadText(name,text,type='text/csv;charset=utf-8'){
 const blob=new Blob([text],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
const csvNum=n=>(Number(n)||0).toFixed(2).replace('.',',');
const csvCell=v=>{const s=String(v??'');return /[;"\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
function tipShow(text,x,y){let t=$('#featTip');if(!t){t=document.createElement('div');t.id='featTip';t.className='chart-tip';t.setAttribute('role','tooltip');document.body.append(t);requestAnimationFrame(()=>t.classList.add('on'))}
 t.textContent=text;const w=t.offsetWidth||200,h=t.offsetHeight||30;t.style.left=Math.max(8,Math.min(innerWidth-w-8,x+14))+'px';t.style.top=Math.max(8,Math.min(innerHeight-h-8,y-h-12))+'px'}
function tipHide(){const t=$('#featTip');if(t){t.classList.remove('on');setTimeout(()=>{if(!t.classList.contains('on'))t.remove()},140)}}

/* ===================================================================================== */
/* 5) Simulador de cenários (Monte Carlo)                                                */
/* ===================================================================================== */
const SIM={
 last:null,timer:0,
 st(){const d={mode:'hist',game:'all',bank:'',days:60,runs:1000,goal:'',ruin:50,stop:0,win:50,gain:8,loss:10,opd:2,seed:1,calc:'fixed',capOn:0,cap:'',mix:0,warn:1};S.sim={...d,...(S.sim||{})};return S.sim},
 history(game){
  const rows=ACT(R.filter(r=>(game==='all'||r.g.id===game)&&r.closed&&r.bank>0));
  const ok=rows.filter(r=>Number.isFinite(r.pl/r.bank)),rets=ok.map(r=>r.pl/r.bank),pls=ok.map(r=>r.pl);
  const per=new Map();rows.forEach(r=>per.set(r.o.d,(per.get(r.o.d)||0)+1));
  return {rets,pls,opd:[...per.values()],n:rows.length,losses:pls.filter(v=>v<0).length};
 },
 controls(){
  const c=this.st(),g=$('#simGame');
  if(g){const val=c.game;g.innerHTML='<option value="all">Todos os jogos</option>'+S.games.map(x=>`<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');g.value=S.games.some(x=>x.id===val)?val:'all'}
  const set=(id,v)=>{const el=$('#'+id);if(el&&document.activeElement!==el)el.value=String(v??'')};
  set('simMode',c.mode);set('simBank',c.bank);set('simDays',c.days);set('simRuns',c.runs);set('simGoal',c.goal);set('simRuin',c.ruin);set('simStop',c.stop);
  set('simWin',c.win);set('simGain',c.gain);set('simLoss',c.loss);set('simOpd',c.opd);
  set('simCalc',c.calc);set('simCapOn',c.capOn);set('simCap',c.cap);set('simMix',c.mix);set('simWarnOn',c.warn);
  if($('#simCap'))$('#simCap').disabled=!+c.capOn;
  if($('#simRuinV'))$('#simRuinV').textContent='−'+c.ruin+'%';
  $('#simManual')?.classList.toggle('off',c.mode!=='manual');
  if($('#simBank'))$('#simBank').placeholder='vazio = atual ('+money(bankOf(c.game==='all'?S.games:S.games.filter(g=>g.id===c.game)))+')';
 },
 run(){
  const c=this.st(),games=c.game==='all'?S.games:S.games.filter(g=>g.id===c.game);
  const start=Math.max(0,+c.bank||bankOf(games)),days=Math.max(5,Math.min(365,Math.round(+c.days||60))),runs=[300,1000,3000].includes(+c.runs)?+c.runs:1000;
  const ruinAt=start*(1-Math.max(10,Math.min(95,+c.ruin||50))/100),goal=+c.goal>start?+c.goal:0;
  const h=this.history(c.game);
  let mode=c.mode,info='';
  if(mode==='hist'&&h.n<8){mode='manual';info='Poucas operações encerradas para reamostrar (mínimo 8): usando os parâmetros manuais.'}
  const win=Math.max(.01,Math.min(.99,(+c.win||50)/100)),gain=Math.max(0,+c.gain||0)/100,loss=Math.max(0,+c.loss||0)/100,opdM=Math.max(1,Math.min(50,Math.round(+c.opd||1)));
  if(mode==='hist')info=`Reamostrando ${h.n} operações reais em ${h.opd.length} dias (${nf(h.n/Math.max(1,h.opd.length),1)} op./dia em média).`;
  else if(!info)info=`Manual: ${nf(win*100,0)}% de acerto, +${nf(gain*100,1)}% / −${nf(loss*100,1)}% por operação, ${opdM} op./dia.`;
  if(!(start>0)){this.last=null;this.warn(null);$('#simInfo').textContent='Informe uma banca inicial maior que zero.';this.paint();return}
  const fixed=c.calc!=='pct',cap=+c.capOn&&+c.cap>0?+c.cap:0,mix=mode==='hist'?Math.max(0,Math.min(.9,(+c.mix||0)/100)):0;
  this.warn(c,mode,h,fixed,cap,mix);
  const rnd=mulberry32(((+c.seed||1)*2654435761)>>>0),W=days+1,paths=new Float64Array(runs*W);
  let ruined=0,reached=0,profit=0;const reachDays=[],dds=new Float64Array(runs);
  for(let k=0;k<runs;k++){
   let b=start,peak=start,dd=0,hitRuin=false,hitGoal=false,stopped=false;const o=k*W;paths[o]=b;
   for(let d=1;d<W;d++){
    if(!stopped&&b>0){
     const n=mode==='hist'?h.opd[Math.floor(rnd()*h.opd.length)]:opdM;
     for(let i=0;i<n&&b>0;i++){
      /* v53bx: cada operação vira um ganho/perda em R$ (delta).
         · % da banca: delta = banca atual × % (juros compostos, a aposta cresce com a banca);
         · valor fixo: delta = o valor em R$ da operação real (ou o % manual sobre a banca INICIAL), sem compor;
         · mistura: parte das operações vem dos parâmetros manuais em vez do seu histórico;
         · teto: nenhuma operação ganha ou perde mais que o teto em R$. */
      const manualOp=mode!=='hist'||(mix>0&&rnd()<mix);let delta;
      if(manualOp){const r=rnd()<win?gain:-loss;delta=(fixed?start:b)*r}
      else{const j=Math.floor(rnd()*h.rets.length);delta=fixed?h.pls[j]:b*h.rets[j]}
      if(cap>0)delta=Math.max(-cap,Math.min(cap,delta));
      b=Math.max(0,b+delta);
     }
     peak=Math.max(peak,b);dd=Math.max(dd,peak>0?(peak-b)/peak:0);
     if(!hitRuin&&b<=ruinAt)hitRuin=true;
     if(goal&&!hitGoal&&b>=goal){hitGoal=true;reachDays.push(d);if(+c.stop)stopped=true}
    }
    paths[o+d]=b;
   }
   if(hitRuin)ruined++;if(hitGoal)reached++;if(paths[o+days]>start)profit++;dds[k]=dd;
  }
  const P=[.1,.25,.5,.75,.9],bands=P.map(()=>new Float64Array(W)),col=new Float64Array(runs);
  for(let d=0;d<W;d++){for(let k=0;k<runs;k++)col[k]=paths[k*W+d];col.sort();P.forEach((p,i)=>bands[i][d]=col[Math.min(runs-1,Math.floor(p*(runs-1)))])}
  const finals=Float64Array.from({length:runs},(_,k)=>paths[k*W+days]).sort();
  dds.sort();reachDays.sort((a,b)=>a-b);
  this.last={start,days,runs,goal,ruinAt,bands,finals,paths,W,ruined,reached,profit,ddMed:dds[Math.floor(runs/2)],reachMed:reachDays.length?reachDays[Math.floor(reachDays.length/2)]:0,mode};
  $('#simInfo').textContent=info;
  this.paint();
 },
 /* v53bx: avisos de realismo (pode desligar em "Avisos de amostra") */
 warn(c,mode,h,fixed,cap,mix){
  let box=$('#simWarn');if(!box){const bar=$('#simInfo')?.closest('.bar');if(!bar)return;bar.insertAdjacentHTML('afterend','<div id="simWarn" class="sim-warn"></div>');box=$('#simWarn')}
  if(!c||!+c.warn){box.innerHTML='';box.hidden=true;return}
  const w=[];
  if(mode==='hist'){
   if(h.n<30)w.push(`Só ${h.n} operações na amostra: o resultado muda muito com poucas operações. Use com cautela.`);
   const lossPct=h.n?h.losses/h.n*100:0;
   if(h.n&&lossPct<15)w.push(`Quase nenhuma perda na amostra (${h.losses} de ${h.n}): a simulação tende a ser otimista demais.${mix?'':' Experimente “Misturar com parâmetros manuais”.'}`);
  }
  if(!fixed&&!cap)w.push('Juros compostos sem teto: supõe que a aposta cresce junto com a banca, o que infla muito os valores. Experimente “Valor fixo” ou um teto por operação.');
  box.hidden=!w.length;box.innerHTML=w.map(t=>`<p>⚠️ ${esc(t)}</p>`).join('');
 },
 schedule(){clearTimeout(this.timer);this.timer=setTimeout(()=>{if(activeTab()==='sim')this.run()},260)},
 paint(){
  const L=this.last,cards=$('#simCards');if(!cards)return;
  if(!L){cards.innerHTML='';for(const id of ['cSimFan','cSimHist','cSimPaths']){const ch=chartOn(id,id==='cSimHist'?'bar':'line',{emptyText:'Informe uma banca inicial maior que zero para simular',...(id==='cSimFan'?{no3d:true}:{})});if(ch){ch.options.emptyText='Informe uma banca inicial maior que zero para simular';ch.data.labels=[];ch.data.datasets=[];ch.update()}}return}
  const {start,days,runs,bands,finals}=L,pctOf=n=>pct(n/runs*100),ch=v=>`${v>=start?'+':''}${pct((v/start-1)*100)} sobre a banca inicial`;
  // v53dk: 5 cenários em ordem (10/25/50/75/90%); a % é a posição entre as simulações (ver ajuda de "Resultado")
  const sc=(t,i)=>card(t,money(bands[i][days]),cls(bands[i][days]-start),ch(bands[i][days]));
  cards.innerHTML=sc('Cenário pessimista (10%)',0)+sc('Cenário ruim (25%)',1)+sc('Mediana em '+days+' dias',2)+sc('Cenário bom (75%)',3)+sc('Cenário otimista (90%)',4)
   +card('Chance de terminar no lucro',pctOf(L.profit),L.profit/runs>=.5?'pos':'neg',`${L.profit} de ${runs} simulações`)
   +(L.goal?card('Chance de atingir a meta',pctOf(L.reached),'',L.reachMed?`em ~${L.reachMed} dias (mediana)`:'nenhuma simulação chegou'):'')
   +card('Chance de cair abaixo do limite',pctOf(L.ruined),L.ruined?'neg':'pos','limite: '+money(L.ruinAt))
   +card('Queda máxima típica',pct(L.ddMed*100),'neg','drawdown mediano em cada caminho');
  const labels=Array.from({length:days+1},(_,i)=>i?('dia '+i):'hoje'),c=S.set.c;
  const fan=chartOn('cSimFan','line',{no3d:true,plugins:{legend:{display:false}},elements:{point:{radius:0}}});
  if(fan){const goalLine=L.goal?[{label:'Meta',data:labels.map(()=>L.goal),borderColor:c.date,borderDash:[6,5],pointRadius:0,borderWidth:1.5}]:[];
   fan.data.labels=labels;
   fan.data.datasets=[
    {label:'90%',data:[...bands[4]],borderColor:c.ok,hideLine:true,fillBetween:1,backgroundColor:c.ok+'22',pointRadius:0},
    {label:'10%',data:[...bands[0]],borderColor:c.loss,hideLine:true,pointRadius:0},
    {label:'75%',data:[...bands[3]],borderColor:c.ok,hideLine:true,fillBetween:3,backgroundColor:c.bank+'44',pointRadius:0},
    {label:'25%',data:[...bands[1]],borderColor:c.loss,hideLine:true,pointRadius:0},
    {label:'Mediana',data:[...bands[2]],borderColor:c.bank,borderWidth:2.6,tension:.2,pointRadius:0},
    {label:'Banca inicial',data:labels.map(()=>start),borderColor:c.loss,borderDash:[3,4],pointRadius:0,borderWidth:1.2},...goalLine];
   fan.update()}
  // Histograma da banca final
  const lo=finals[0],hi=finals[finals.length-1],nb=18,step=(hi-lo)/nb||1,bins=new Array(nb).fill(0);
  finals.forEach(v=>bins[Math.min(nb-1,Math.floor((v-lo)/step))]++);
  const hist=chartOn('cSimHist','bar',{plugins:{legend:{display:false}}});
  if(hist){hist.data.labels=bins.map((_,i)=>money(lo+step*(i+.5)).replace(/,\d+$/,''));hist.data.datasets=[{label:'Simulações',data:bins,backgroundColor:bins.map((_,i)=>lo+step*(i+.5)>=start?c.ok:c.loss),borderRadius:4}];hist.update()}
  // Trajetórias de exemplo (cada uma vira uma "fita" no modo 3D)
  const pathsCh=chartOn('cSimPaths','line',{plugins:{legend:{display:false}},elements:{point:{radius:0}}});
  if(pathsCh){const n=Math.min(8,runs),pal=[c.ok,c.bank,c.win,c.date,c.loss,'#42a5f5','#ab47bc','#ffd54f'];
   pathsCh.data.labels=labels;pathsCh.data.datasets=Array.from({length:n},(_,k)=>{const idx=Math.floor(k*runs/n);return {label:'Caminho '+(k+1),data:Array.from({length:L.W},(_,d)=>L.paths[idx*L.W+d]),borderColor:pal[k%pal.length],borderWidth:1.6,tension:.15,pointRadius:0}});pathsCh.update()}
 },
 input(el){
  const c=this.st(),map={simMode:'mode',simGame:'game',simBank:'bank',simDays:'days',simRuns:'runs',simGoal:'goal',simRuin:'ruin',simStop:'stop',simWin:'win',simGain:'gain',simLoss:'loss',simOpd:'opd',simCalc:'calc',simCapOn:'capOn',simCap:'cap',simMix:'mix',simWarnOn:'warn'},k=map[el.id];
  if(!k)return false;
  c[k]=['mode','game','calc'].includes(k)?el.value:el.value===''?'':+el.value;
  if(k==='capOn'&&$('#simCap')){$('#simCap').disabled=!+el.value;if(+el.value)$('#simCap').focus()}
  if(k==='ruin'&&$('#simRuinV'))$('#simRuinV').textContent='−'+el.value+'%';
  if(k==='mode')$('#simManual')?.classList.toggle('off',el.value!=='manual');
  save();this.schedule();return true;
 },
 render(){this.controls();this.run()}
};

/* ===================================================================================== */
/* 6) Relatórios                                                                         */
/* ===================================================================================== */
const REP={
 year(){const ys=[...new Set(V().map(r=>r.o.d.slice(0,4)))].sort(),cur=today().slice(0,4);if(!ys.includes(cur))ys.push(cur);const want=S.rep?.year;return {ys:ys.sort().reverse(),y:ys.includes(want)?want:cur}},
 dayTotals(rows){const m=new Map();rows.forEach(r=>m.set(r.o.d,(m.get(r.o.d)||0)+r.pl));return m},
 monthRows(y){
  const out=[],rows=ACT(V());
  for(let m=1;m<=12;m++){
   const ym=y+'-'+String(m).padStart(2,'0'),rs=rows.filter(r=>r.o.d.startsWith(ym));
   const dep=sum(S.dep.filter(x=>x.d.startsWith(ym)).map(x=>+x.v||0)),wd=sum(S.wd.filter(x=>x.d.startsWith(ym)).map(x=>+x.v||0));
   const s=ST(rs),end=rs.length?bankOf(G(),R.filter(r=>r.o.d<=ym+'-31')):null;
   out.push({ym,s,dep,wd,end,start:rs[0]?.bank??null});
  }
  return out;
 },
 render(){
  const {ys,y}=this.year(),sel=$('#repYear');if(!sel)return;
  sel.innerHTML=ys.map(v=>`<option value="${v}">${v}</option>`).join('');sel.value=y;
  const rows=ACT(V()).filter(r=>r.o.d.startsWith(y)),s=ST(rows),months=this.monthRows(y),act=months.filter(m=>m.s.n);
  const best=act.reduce((a,b)=>!a||b.s.tot>a.s.tot?b:a,null),worst=act.reduce((a,b)=>!a||b.s.tot<a.s.tot?b:a,null);
  const dep=sum(months.map(m=>m.dep)),wd=sum(months.map(m=>m.wd));
  $('#repCards').innerHTML=card('Lucro/Prejuízo em '+y,money(s.tot),cls(s.tot))+card('Dias operados',s.days,'',`${s.posD} positivos · ${s.negD} negativos`)+card('Operações',s.n,'',pct(s.hit)+' com lucro')+card('Dias positivos',pct(s.hitD))
   +card('Melhor mês',best?monthName(best.ym,true):'—',best&&best.s.tot>=0?'pos':'neg',best?money(best.s.tot):'')+card('Pior mês',worst?monthName(worst.ym,true):'—',worst&&worst.s.tot<0?'neg':'pos',worst?money(worst.s.tot):'')
   +card('Depósitos',money(dep),'cash-dep')+card('Saques',money(wd),'cash-wd')+card('Melhor dia',money(s.bestD),'pos')+card('Pior dia',money(s.worstD),'neg');
  // Tabela mês a mês
  const tot={n:0,days:0,pos:0,tot:0,dep:0,wd:0};
  const firstYm=(months.find(m=>m.s.n||m.dep||m.wd)||{ym:y+'-13'}).ym;
  $('#repMonths').innerHTML='<thead><tr><th>Mês</th><th>Dias</th><th>Operações</th><th>Dias +/−</th><th>Acerto</th><th>Resultado</th><th>Melhor dia</th><th>Pior dia</th><th>Depósitos</th><th>Saques</th><th>Banca no fim</th></tr></thead><tbody>'+months.map(m=>{
   if(m.ym>today().slice(0,7)||m.ym<firstYm)return '';
   if(!m.s.n&&!m.dep&&!m.wd)return `<tr class="rep-empty"><td>${monthName(m.ym,true)}</td><td colspan="10" class="mut">sem movimento</td></tr>`;
   tot.n+=m.s.n;tot.days+=m.s.days;tot.pos+=m.s.posD;tot.tot+=m.s.tot;tot.dep+=m.dep;tot.wd+=m.wd;
   return `<tr><td>${monthName(m.ym,true)}</td><td>${m.s.days}</td><td>${m.s.n}</td><td><span class="pos">${m.s.posD}</span> / <span class="neg">${m.s.negD}</span></td><td>${m.s.n?pct(m.s.hit):'—'}</td><td class="${cls(m.s.tot)}"><b>${money(m.s.tot)}</b></td><td class="pos">${m.s.n?money(m.s.bestD):'—'}</td><td class="neg">${m.s.n?money(m.s.worstD):'—'}</td><td class="cash-dep">${m.dep?money(m.dep):'—'}</td><td class="cash-wd">${m.wd?money(m.wd):'—'}</td><td>${m.end!==null?money(m.end):'—'}</td></tr>`}).join('')
   +`</tbody><tfoot><tr><th>Total</th><th>${tot.days}</th><th>${tot.n}</th><th>${tot.pos} / ${tot.days-tot.pos}</th><th>${pct(s.hit)}</th><th class="${cls(tot.tot)}">${money(tot.tot)}</th><th></th><th></th><th>${money(tot.dep)}</th><th>${money(tot.wd)}</th><th>${money(bankOf(G()))}</th></tr></tfoot>`;
  // Ranking de dias
  const dm=[...this.dayTotals(rows).entries()];
  const rank=(list,klass)=>list.map(([d,v],i)=>`<button type="button" class="rep-day" data-goday="${d}"><i>${i+1}</i><span>${fd(d)}/${d.slice(2,4)} · ${DOW[new Date(d+'T12:00').getDay()]}</span><b class="${klass}">${money(v)}</b></button>`).join('')||'<p class="mut">Sem dias neste ano.</p>';
  $('#repTop').innerHTML=rank(dm.filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,5),'pos');
  $('#repBottom').innerHTML=rank(dm.filter(x=>x[1]<0).sort((a,b)=>a[1]-b[1]).slice(0,5),'neg');
  this.compare();
  const sig=JSON.stringify([y,rows.length,sum(rows.map(r=>r.pl)).toFixed(2),!!Chart.view3d?.()?.on,S.set.gm]);
  if(sig!==this._hsig){this._hsig=sig;this.heatAnim()}else this.heat();
 },
 compare(){
  const cur=today().slice(0,7),prev=(()=>{const d=new Date(cur+'-01T12:00');d.setMonth(d.getMonth()-1);return ymdOf(d).slice(0,7)})();
  S.rep=S.rep||{};const A=S.rep.a||cur,B=S.rep.b||prev;
  if($('#repA')&&document.activeElement!==$('#repA'))$('#repA').value=A;if($('#repB')&&document.activeElement!==$('#repB'))$('#repB').value=B;
  const stat=ym=>{const rs=ACT(V()).filter(r=>r.o.d.startsWith(ym));return {s:ST(rs),dep:sum(S.dep.filter(x=>x.d.startsWith(ym)).map(x=>+x.v||0)),wd:sum(S.wd.filter(x=>x.d.startsWith(ym)).map(x=>+x.v||0))}};
  const a=stat(A),b=stat(B);
  const rows=[['Resultado',a.s.tot,b.s.tot,money,1],['Dias operados',a.s.days,b.s.days,String,0],['Operações',a.s.n,b.s.n,String,0],['Taxa de acerto (operações)',a.s.hit,b.s.hit,pct,1],['Dias positivos',a.s.hitD,b.s.hitD,pct,1],['Lucro médio por dia',a.s.avgD,b.s.avgD,money,1],['Melhor dia',a.s.bestD,b.s.bestD,money,1],['Pior dia',a.s.worstD,b.s.worstD,money,1],['Drawdown máximo',a.s.dd,b.s.dd,money,-1],['Depósitos',a.dep,b.dep,money,0],['Saques',a.wd,b.wd,money,0]];
  $('#repCmp').innerHTML=`<div class="rep-cmp-row rep-cmp-head"><span></span><b>${monthName(A)}</b><b>${monthName(B)}</b><b>Diferença</b></div>`+rows.map(([l,x,y,f,good])=>{
   const d=x-y,tone=!good||Math.abs(d)<1e-9?'':(d*good>0?'pos':'neg'),arrow=Math.abs(d)<1e-9?'＝':d>0?'▲':'▼';
   return `<div class="rep-cmp-row"><span>${l}</span><b>${f(x)}</b><b>${f(y)}</b><b class="${tone}">${arrow} ${f===String?Math.abs(d):f(Math.abs(d))}</b></div>`}).join('');
 },
 /* Mapa de calor anual: 2D (grade) ou 3D (horizonte de barras), no mesmo canvas. */
 /* Anima ao trocar de ano / ligar o 3D / mudar os dados: os prismas sobem da base em onda (semana a semana)
    com um leve "quique"; no 2D os quadradinhos surgem crescendo do centro. */
 heatAnim(){
  const cv=$('#repHeat');if(!cv)return;
  if(cv.closest('[hidden]')){this._heatStale=true;return}
  cancelAnimationFrame(this._hraf);
  if(!motionAllowed()){this.heat(1);return}
  const t0=performance.now(),T=1100;
  const step=now=>{const k=Math.min(1,(now-t0)/T);this.heat(k);if(k<1)this._hraf=requestAnimationFrame(step)};
  this._hraf=requestAnimationFrame(step);
 },
 heat(prog=1){
  const cv=$('#repHeat');if(!cv)return;
  if(cv.closest('[hidden]')){this._heatStale=true;return}
  this._heatStale=false;
  const {y}=this.year(),rows=ACT(V()).filter(r=>r.o.d.startsWith(y)),dm=this.dayTotals(rows);
  const wrap=cv.parentElement,W=Math.max(320,wrap.clientWidth),v3=Chart.view3d?.()?.on;
  const jan1=new Date(y+'-01-01T12:00'),lead=(jan1.getDay()+6)%7,daysIn=(new Date(+y,1,29).getMonth()===1?366:365),weeks=Math.ceil((lead+daysIn)/7);
  const padL=30,padT=20,extra=v3?3.9:0,cell=Math.max(7,Math.min(20,Math.floor((W-padL-12)/(weeks+extra)))),gap=Math.max(1.5,cell*.16);
  const dx=v3?cell*.55:0,dy=v3?cell*.42:0,maxH=v3?Math.min(110,cell*5.5):0;
  const H=Math.round(v3?padT+maxH+7*dy+cell+22:padT+7*cell+8);
  const d=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+'px';cv.style.height=H+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  const cs=getComputedStyle(document.documentElement),ok=cs.getPropertyValue('--ok').trim()||'#2ecc71',loss=cs.getPropertyValue('--loss').trim()||'#e53935',ln=cs.getPropertyValue('--ln').trim()||'#333',mut=cs.getPropertyValue('--mut').trim()||'#999',pn=cs.getPropertyValue('--pn').trim()||'#1b1b1b',dt=cs.getPropertyValue('--date').trim()||'#ff9800';
  const mx=Math.max(1,...[...dm.values()].map(Math.abs));
  const mix=(col,t)=>`color-mix(in srgb, ${col} ${Math.round(t*100)}%, ${pn})`;
  const sh=(col,k)=>`color-mix(in srgb, ${col} ${Math.round(100-Math.abs(k)*100)}%, ${k<0?'#000':'#fff'})`;
  const cells=[];
  for(let i=0;i<daysIn;i++){const dd=new Date(+y,0,1+i,12),iso=ymdOf(dd),idx=lead+i;cells.push({iso,wk:Math.floor(idx/7),dw:idx%7,v:dm.get(iso)})}
  c.font='10px system-ui,sans-serif';c.fillStyle=mut;c.textBaseline='middle';
  const monthWk=m=>Math.floor((lead+Math.round((new Date(+y,m,1,12)-new Date(+y,0,1,12))/864e5))/7);
  const geo=[];
  const back=t=>{t=Math.max(0,Math.min(1,t));const c1=1.4,c3=c1+1,u=t-1;return 1+c3*u*u*u+c1*u*u};
  const growOf=o=>prog>=1?1:back((prog*1.55-(o.wk/Math.max(1,weeks))*.45-o.dw*.012)/0.65);
  if(!v3){
   ['seg','','qua','','sex','','dom'].forEach((t,i)=>{if(t)c.fillText(t,2,padT+i*cell+cell/2)});
   for(let m=0;m<12;m++)c.fillText(monthName(y+'-'+String(m+1).padStart(2,'0'),true).slice(0,3),padL+monthWk(m)*cell,10);
   cells.forEach(o=>{const gr=growOf(o);if(gr<=0.01)return;const x0=padL+o.wk*cell,y0=padT+o.dw*cell,cs1=(cell-gap)*Math.min(1.08,gr),x=x0+(cell-gap-cs1)/2,yy=y0+(cell-gap-cs1)/2,t=o.v===undefined?0:.22+.78*Math.abs(o.v)/mx;c.globalAlpha=Math.min(1,gr);
    c.fillStyle=o.v===undefined?mix(ln,.55):o.v>0?mix(ok,t):o.v<0?mix(loss,t):mix(mut,.35);
    c.beginPath();if(c.roundRect)c.roundRect(x,yy,cs1,cs1,Math.min(4,cell*.22));else c.rect(x,yy,cs1,cs1);c.fill();c.globalAlpha=1;
    if(o.iso===today()){c.strokeStyle=dt;c.lineWidth=1.5;c.stroke()}
    geo.push({o,x:x0,y:y0,w:cell-gap,h:cell-gap})});
  }else{
   // Horizonte 3D: segunda-feira fica no fundo (acima e à direita) e domingo na frente; altura = tamanho do resultado.
   const floorY=padT+maxH,w=cell-gap,bx=dx*.8,by=dy*.8;
   const P=(wk,dw)=>[padL+wk*cell+(6-dw)*dx,floorY+dw*dy+cell*.3];
   c.fillStyle=mix(ln,.25);c.beginPath();c.moveTo(...P(0,6));c.lineTo(P(weeks,6)[0],P(weeks,6)[1]);c.lineTo(P(weeks,0)[0]+bx,P(weeks,0)[1]-by);c.lineTo(P(0,0)[0]+bx,P(0,0)[1]-by);c.closePath();c.fill();
   for(let dw=0;dw<7;dw++)for(const o of cells){if(o.dw!==dw)continue;
    const gr=growOf(o),[x,yb]=P(o.wk,o.dw),hgt=o.v===undefined?0:Math.max(2,Math.abs(o.v)/mx*maxH)*Math.max(0,gr),col=o.v===undefined?ln:o.v>0?ok:o.v<0?loss:mut,yt=yb-hgt;
    if(hgt>0){
     c.fillStyle=sh(col,-.4);c.beginPath();c.moveTo(x+w,yt);c.lineTo(x+w+bx,yt-by);c.lineTo(x+w+bx,yb-by);c.lineTo(x+w,yb);c.closePath();c.fill();
     const g=c.createLinearGradient(0,yt,0,yb);g.addColorStop(0,sh(col,.12));g.addColorStop(1,sh(col,-.15));c.fillStyle=g;c.fillRect(x,yt,w,hgt);
     c.fillStyle=sh(col,.32);c.beginPath();c.moveTo(x,yt);c.lineTo(x+w,yt);c.lineTo(x+w+bx,yt-by);c.lineTo(x+bx,yt-by);c.closePath();c.fill();
     if(o.iso===today()){c.strokeStyle=dt;c.lineWidth=1.4;c.strokeRect(x,yt,w,hgt)}
    }else{c.fillStyle=o.iso===today()?dt:mix(ln,.7);c.beginPath();c.moveTo(x,yb);c.lineTo(x+w,yb);c.lineTo(x+w+bx,yb-by);c.lineTo(x+bx,yb-by);c.closePath();c.fill()}
    geo.push({o,x,y:yt-by,w:w+bx,h:Math.max(by+2,hgt+by)});
   }
   c.fillStyle=mut;for(let m=0;m<12;m++)c.fillText(monthName(y+'-'+String(m+1).padStart(2,'0'),true).slice(0,3),padL+monthWk(m)*cell,H-8);
  }
  cv._geo=geo;
 },
 heatHit(e){const cv=e.currentTarget,r=cv.getBoundingClientRect(),zx=r.width/(parseFloat(cv.style.width)||r.width),x=(e.clientX-r.left)/zx,y=(e.clientY-r.top)/zx;
  const g=(cv._geo||[]).slice().reverse().find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);return g?.o||null},
 csvOps(){
  const rows=[...V()].map(r=>[r.o.d,r.o.h1||'',r.o.h2||'',r.g.name,csvNum(r.bank),r.closed?csvNum(r.cur):'',r.closed?csvNum(r.pl):'',LBL[r.st].replace(/^[^\wÀ-ú]+/u,''),(r.o.w.m==='%'?r.o.w.v+'%':csvNum(r.o.w.v)),(r.o.l.m==='%'?r.o.l.v+'%':csvNum(r.o.l.v)),(r.o.n||'').replace(/\s+/g,' ')]);
  const head=['Data','Início','Fim','Jogo','Banca inicial','Banca final','Resultado','Situação','Stop Win','Stop Loss','Anotação'];
  downloadText(`operacoes_${today()}.csv`,'﻿'+[head,...rows].map(r=>r.map(csvCell).join(';')).join('\r\n'));toast('Planilha de operações gerada.');
 },
 csvMonths(){
  const {y}=this.year(),head=['Mês','Dias','Operações','Dias positivos','Dias negativos','Acerto (%)','Resultado','Melhor dia','Pior dia','Depósitos','Saques','Banca no fim'];
  const rows=this.monthRows(y).map(m=>[monthName(m.ym),m.s.days,m.s.n,m.s.posD,m.s.negD,m.s.n?nf(m.s.hit,2):'',csvNum(m.s.tot),m.s.n?csvNum(m.s.bestD):'',m.s.n?csvNum(m.s.worstD):'',csvNum(m.dep),csvNum(m.wd),m.end!==null?csvNum(m.end):'']);
  downloadText(`resumo_mensal_${y}.csv`,'﻿'+[head,...rows].map(r=>r.map(csvCell).join(';')).join('\r\n'));toast('Resumo mensal gerado.');
 }
};

/* ===================================================================================== */
/* 7) Rotina e limites                                                                   */
/* ===================================================================================== */
const RT={
 lastPause:new Map(),warned:new Set(),
 plan(){const d=PLAN0();S.plan={...d,...(S.plan||{})};if(!Array.isArray(S.plan.items))S.plan.items=d.items;if(!S.plan.log||typeof S.plan.log!=='object')S.plan.log={};return S.plan},
 dayInfo(iso){
  const rows=V().filter(r=>r.o.d===iso),pl=sum(rows.filter(r=>r.closed||r.pl).map(r=>r.pl)),secs=sum(rows.map(r=>dur(r.o)));
  const p=this.plan(),done=(p.log[iso]||[]).filter(id=>p.items.some(i=>i.id===id)).length;
  const broke=(p.maxOps&&rows.length>p.maxOps)||(p.maxMin&&secs/60>p.maxMin)||(p.lossDay&&pl<=-p.lossDay);
  return {rows,n:rows.length,pl,secs,done,total:p.items.length,broke};
 },
 status(){
  const p=this.plan(),t=this.dayInfo(today()),a=[];
  const near=(v,max)=>max&&v>=max*.8;
  if(p.maxOps&&t.n>=p.maxOps)a.push(['l',`🛑 Limite de ${p.maxOps} operação(ões) por dia atingido. Encerre por hoje.`]);else if(near(t.n,p.maxOps))a.push(['w',`⚠️ Faltam ${p.maxOps-t.n} operação(ões) para o seu limite do dia.`]);
  if(p.maxMin&&t.secs/60>=p.maxMin)a.push(['l',`🛑 Você já jogou ${fdur(t.secs)} hoje (limite: ${p.maxMin} min).`]);else if(near(t.secs/60,p.maxMin))a.push(['w',`⏳ Perto do limite de tempo: ${fdur(t.secs)} de ${p.maxMin} min.`]);
  if(p.lossDay&&t.pl<=-p.lossDay)a.push(['l',`🛑 Perda do dia chegou a ${money(t.pl)} (limite ${money(-p.lossDay)}). Pare por hoje.`]);
  if(p.winDay&&t.pl>=p.winDay)a.push(['w',`🎯 Meta do dia alcançada: ${money(t.pl)}. Considere encerrar e garantir o lucro.`]);
  if(t.n&&t.total&&t.done<t.total)a.push(['i',`📋 Checklist incompleto hoje (${t.done}/${t.total}).`]);
  return {t,a,p};
 },
 navDot(){const {a}=this.status(),b=$('#tabs button[data-t="routine"]');if(b)b.dataset.alert=a.some(x=>x[0]==='l')?'1':a.length?'2':'0'},
 render(){
  const {t,a,p}=this.status();
  const prog=(v,max)=>max?`<div class="pg"><i style="width:${Math.min(100,v/max*100)}%;background:${v>=max?'var(--loss)':v>=max*.8?'var(--date)':'var(--ok)'}"></i></div>`:'';
  const running=t.rows.find(r=>r.o.run);
  let pause='';
  if(p.pause&&running){const s=dur(running.o),left=p.pause*60-s%(p.pause*60);pause=card('Próxima pausa',clk(left),'',`a cada ${p.pause} min de sessão`)}
  const plBar=(p.winDay||p.lossDay)?`<div class="rt-plbar"><i class="rt-pl-loss"></i><i class="rt-pl-win"></i><b style="left:${Math.max(0,Math.min(100,(t.pl+(p.lossDay||Math.abs(t.pl)||1))/((p.lossDay||Math.abs(t.pl)||1)+(p.winDay||Math.abs(t.pl)||1))*100))}%"></b></div>`:'';
  const todayHtml=`<div class="card"><span>Operações hoje</span><b>${t.n}${p.maxOps?' / '+p.maxOps:''}</b>${prog(t.n,p.maxOps)}<small>${p.maxOps?'limite do dia':'sem limite definido'}</small></div>`
   +`<div class="card"><span>Tempo jogando hoje</span><b>${t.secs?fdur(t.secs):'0min'}${p.maxMin?' / '+p.maxMin+'min':''}</b>${prog(t.secs/60,p.maxMin)}<small>${running?'⏱ cronômetro ativo':'soma das operações de hoje'}</small></div>`
   +`<div class="card"><span>Resultado do dia</span><b class="${cls(t.pl)}">${money(t.pl)}</b>${plBar}<small>${p.lossDay?'perda máx. '+money(p.lossDay):''}${p.lossDay&&p.winDay?' · ':''}${p.winDay?'meta '+money(p.winDay):''}${!p.lossDay&&!p.winDay?'defina os stops do dia abaixo':''}</small></div>`
   +`<div class="card"><span>Checklist</span><b class="${t.total&&t.done===t.total?'pos':''}">${t.done} / ${t.total}</b>${prog(t.done,t.total||1)}<small>${t.total&&t.done===t.total?'pronto para operar ✅':'marque os itens abaixo'}</small></div>`+pause;
  const tc=$('#rtToday');if(tc&&tc._html!==todayHtml){tc._html=todayHtml;tc.innerHTML=todayHtml}
  const alHtml=a.map(([k,m])=>`<div class="alert ${k}">${esc(m)}</div>`).join(''),al=$('#rtAlerts');if(al&&al._html!==alHtml){al._html=alHtml;al.innerHTML=alHtml}
  // checklist
  const list=$('#rtList'),done=new Set(p.log[today()]||[]);
  const listSig=JSON.stringify([p.items,[...done]]);
  if(list&&!list.contains(document.activeElement)&&list._sig!==listSig){list._sig=listSig;
   list.innerHTML=p.items.map((it,i)=>`<li data-rt-id="${esc(it.id)}" class="${done.has(it.id)?'done':''}"><label class="rt-chk"><input type="checkbox" data-rt-check${done.has(it.id)?' checked':''}><span class="rt-box" aria-hidden="true"></span></label><input class="rt-text" value="${esc(it.t)}" maxlength="140" aria-label="Item ${i+1} do checklist"><span class="rt-move"><button type="button" class="x" data-rt-up title="Subir"${i?'':' disabled'}>▲</button><button type="button" class="x" data-rt-down title="Descer"${i<p.items.length-1?'':' disabled'}>▼</button></span><button type="button" class="x del" data-rt-del title="Remover item">✕</button></li>`).join('')||'<li class="mut">Sem itens. Adicione o primeiro abaixo.</li>';
  }
  const tot=p.items.length,dn=p.items.filter(i=>done.has(i.id)).length,fg=$('#rtRingFg');
  if(fg){const C=2*Math.PI*15.5;fg.style.strokeDasharray=C;fg.style.strokeDashoffset=String(C*(1-(tot?dn/tot:0)))}
  if($('#rtRingV'))$('#rtRingV').textContent=dn+'/'+tot;
  document.querySelectorAll('[data-rt]').forEach(el=>{if(document.activeElement!==el)el.value=p[el.dataset.rt]||''});
  // histórico
  const days=[...Array(21).keys()].map(i=>addDays(today(),i-20));let full=0,within=0,operated=0;
  const histHtml=days.map(d=>{const x=this.dayInfo(d),k=x.total?x.done/x.total:0;if(x.n){operated++;if(!x.broke)within++}if(x.total&&x.done===x.total)full++;
   return `<div class="rt-day${x.broke?' broke':''}${x.n?' played':''}" title="${fd(d)} · ${x.n} op. · ${money(x.pl)} · checklist ${x.done}/${x.total}${x.broke?' · limite ultrapassado':''}"><i style="--k:${k}"></i><small>${d.slice(8)}</small></div>`}).join('');
  const hist=$('#rtHistory');if(hist&&hist._html!==histHtml){hist._html=histHtml;hist.innerHTML=histHtml}
  const hcHtml=card('Checklist completo',full+' de 21 dias',full>=14?'pos':'')+card('Dias dentro dos limites',operated?pct(within/operated*100):'—',within===operated?'pos':'neg',`${within} de ${operated} dias operados`)+card('Dias sem operar',21-operated,'','descanso também é disciplina');
  const hc=$('#rtHistCards');if(hc&&hc._html!==hcHtml){hc._html=hcHtml;hc.innerHTML=hcHtml}
  this.navDot();
 },
 tick(){
  // Lembrete de pausa: uma vez por intervalo, por operação com cronômetro ativo.
  const p=this.plan();
  if(p.pause>0){R.forEach(r=>{if(!r.o.run)return;const s=dur(r.o),n=Math.floor(s/(p.pause*60));if(n>0&&this.lastPause.get(r.o.id)!==n){this.lastPause.set(r.o.id,n);toast(`⏸ ${p.pause*n} min de sessão: hora de uma pausa curta.`)}})}
  if(activeTab()==='routine')this.render();else this.navDot();
 }
};

/* ===================================================================================== */
/* 8) Integração: renderização das páginas, controles e eventos                          */
/* ===================================================================================== */
PAGE_HOOKS.sim=()=>SIM.render();
PAGE_SHOW.reports=()=>{if(REP._heatStale)REP.heatAnim()};
PAGE_SHOW.sim=()=>{if(!SIM.last)SIM.render()};
PAGE_HOOKS.reports=()=>REP.render();
PAGE_HOOKS.routine=()=>RT.render();
PAGE_HOOKS['*']=()=>RT.navDot();

/* Opções dos seletores de partículas no painel de Exclusão (Animações). */
function featuresCtl(){
 c3dSync();uxApply();uxSync();
 const ns=$('#sNavCats'),na=$('#sNavAccordion');if(ns)ns.value=String(S.set.navCats??1);if(na)na.value=String(S.set.navAccordion??0);
 const ex=PFX.cfg('exit');
 document.querySelectorAll('select.pfx-shape').forEach(sel=>{if(!sel.options.length)sel.innerHTML=pfxOptions(PFX.SHAPES,ex.shape);sel.value=ex.shape});
 document.querySelectorAll('select.pfx-cmode').forEach(sel=>{if(!sel.options.length)sel.innerHTML=pfxOptions(PFX.CMODES,ex.cmode);sel.value=ex.cmode});
 for(const q of ['col','bloom','grav','blend']){document.querySelectorAll(`[data-ep="exit:${q}"]`).forEach(el=>{if(document.activeElement!==el&&ex[q]!==undefined)el.value=String(ex[q])});document.querySelectorAll(`[data-epv="exit:${q}"]`).forEach(b=>b.textContent=String(ex[q]??0))}
 NAVC.apply();
}
const _ctlBase=ctl;ctl=function(){_ctlBase();featuresCtl()};

document.addEventListener('input',e=>{
 const t=e.target;
 if(t.dataset.ux!==undefined){uxInput(t);return}
 if(SIM.input(t))return;
 if(t.dataset.rt!==undefined){RT.plan()[t.dataset.rt]=Math.max(0,+t.value||0);save();RT.render();return}
 if(t.matches?.('.rt-text')){const id=t.closest('[data-rt-id]')?.dataset.rtId,it=RT.plan().items.find(x=>x.id===id);if(it){it.t=t.value.slice(0,140);save()}return}
 if(t.dataset.rtCheck!==undefined){const id=t.closest('[data-rt-id]').dataset.rtId,p=RT.plan(),d=today(),set=new Set(p.log[d]||[]);t.checked?set.add(id):set.delete(id);p.log[d]=[...set];t.closest('li').classList.toggle('done',t.checked);
  // Mantém o registro enxuto: só os últimos 400 dias.
  const keys=Object.keys(p.log).sort();if(keys.length>400)keys.slice(0,keys.length-400).forEach(k=>delete p.log[k]);
  save();RT.render();return}
 const id=t.id;
 if(['c3dOn','c3dDepth','c3dTilt','c3dAngle','c3dSpin','c3dShine'].includes(id)){const v=c3d(),k={c3dOn:'on',c3dDepth:'depth',c3dTilt:'tilt',c3dAngle:'angle',c3dSpin:'spin',c3dShine:'shine'}[id];v[k]=+t.value;c3dSync();save();allChartsRepaint();return}
 if(id==='sNavCats'){S.set.navCats=+t.value;NAVC.apply();save();bootSave();return}
 if(id==='sNavAccordion'){S.set.navAccordion=+t.value;save();return}
 if(id==='repYear'){S.rep={...(S.rep||{}),year:t.value};save();REP.render();return}
 if(id==='repA'||id==='repB'){S.rep={...(S.rep||{}),[id==='repA'?'a':'b']:t.value};save();REP.compare();return}
},true);
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 const D=b.dataset;
 if(b.id==='chart3dToggle'){const v=c3d();v.on=+v.on?0:1;c3dSync();save();allChartsRepaint();toast(v.on?'Gráficos em 3D. Arraste um gráfico para girar.':'Gráficos em 2D.');return}
 if(b.id==='uxReset'){S.set.ui={...UX_DEF};uxApply();uxSync();save();toast('Layout avançado voltou para Auto.');return}
 if(b.id==='navCatsOpen'){S.set.navClosed=[];NAVC.apply();save();bootSave();return}
 if(b.id==='simRun'){SIM.run();return}
 if(b.id==='simReseed'){SIM.st().seed=(+SIM.st().seed||1)+1;save();SIM.run();return}
 if(b.id==='repCsvOps'){REP.csvOps();return}
 if(b.id==='repCsvMonths'){REP.csvMonths();return}
 if(b.id==='repPrint'){document.documentElement.dataset.print='reports';setTimeout(()=>{window.print();setTimeout(()=>delete document.documentElement.dataset.print,400)},60);return}
 if(D.goday){goOps(D.goday);return}
 if(D.ledgerMore!==undefined){FLOW_LIMIT+=200;rFlow();return}
 if(D.diMore!==undefined){DIARY_LIMIT+=80;rDiary();return}
 if(b.id==='rtAdd'){const inp=$('#rtNew'),t=inp.value.trim();if(!t){inp.focus();return}const p=RT.plan(),id=uid();p.items.push({id,t:t.slice(0,140)});inp.value='';save();RT.render();animateJustCreated([...document.querySelectorAll('#rtList [data-rt-id]')].find(x=>x.dataset.rtId===id),0,true);return}
 if(D.rtDel!==undefined){const li=b.closest('[data-rt-id]'),id=li?.dataset.rtId;animateRemoval(li,()=>{const p=RT.plan();p.items=p.items.filter(x=>x.id!==id);save();$('#rtList')._sig='';RT.render()});return}
 if(D.rtUp!==undefined||D.rtDown!==undefined){const id=b.closest('[data-rt-id]')?.dataset.rtId,p=RT.plan(),i=p.items.findIndex(x=>x.id===id),j=i+(D.rtUp!==undefined?-1:1);if(i<0||j<0||j>=p.items.length)return;[p.items[i],p.items[j]]=[p.items[j],p.items[i]];save();flipRun(()=>{const list=$('#rtList');list._sig='';RT.render()});return}
 if(D.pfxTest){PFX.preview(D.pfxTest,b);return}
 if(D.efTest==='clickRings'){const r=b.getBoundingClientRect();for(let i=0;i<3;i++)setTimeout(()=>spawnClickFX(r.left+r.width/2,r.top+r.height/2,'ring',EP('clickRings','pw'),EP('clickRings','sz'),EP('clickRings','sp')),i*180);return}
 if(D.gotoMotion!==undefined){document.querySelector('#cfgNav [data-cfg="motion"]')?.click();return}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='rtNew'){e.preventDefault();$('#rtAdd')?.click()}
 if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.cd[data-d]')){e.preventDefault();goOps(e.target.dataset.d)}
});
/* Mapa de calor: dica e clique. */
(()=>{const cv=$('#repHeat');if(!cv)return;
 cv.addEventListener('pointermove',e=>{const o=REP.heatHit(e);if(!o){tipHide();cv.style.cursor='';return}cv.style.cursor=o.v!==undefined?'pointer':'';tipShow(`${fd(o.iso)}/${o.iso.slice(0,4)} · ${DOW[new Date(o.iso+'T12:00').getDay()]}: ${o.v===undefined?'sem operações':money(o.v)}`,e.clientX,e.clientY)});
 cv.addEventListener('pointerleave',tipHide);
 cv.addEventListener('click',e=>{const o=REP.heatHit(e);if(o&&o.v!==undefined){tipHide();goOps(o.iso)}});
 if(typeof ResizeObserver==='function'){let t=0;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>REP.heat(),80)}).observe(cv.parentElement)}
})();
setInterval(()=>{if(!document.hidden&&typeof S!=='undefined'&&S)RT.tick()},1000);

/* Inicialização dos recursos novos (chamada pelo app.js depois de all()). */
function initFeatures(){
 c3d();uxState();RT.plan();SIM.st();
 if(!Array.isArray(S.set.navClosed))S.set.navClosed=[];
 NAVC.init();featuresCtl();RT.navDot();examplesRender();
}

/* ===================================================================================== */
/* 9) Bancas de exemplo (cenários completos de lucro e de perda)                         */
/* ===================================================================================== */
const EXAMPLES={
 growth:{ic:'📈',name:'Crescimento consistente',info:'1 jogo · 75 dias · lucro com disciplina',seed:11,want:[1.5,2.1],days:75,rest:.25,
  games:[{id:'ex1',name:'Bac Bo',init:1000,p:.55,gain:[.02,.05],loss:[.02,.045],opd:[1,3],w:1}],
  dep:[[0,1000]],wd:[[30,200],[55,300]],mood:['calmo','atento','atento','calmo','cansado'],rule:['sim','sim','sim','parcial'],
  goal:2500,gl:{wk:120,mo:400,dd:14},plan:{maxOps:3,maxMin:120,winDay:150,lossDay:100,pause:45},check:.85},
 drawdown:{ic:'📉',name:'Fase de perdas',info:'2 jogos · 60 dias · drawdown e reposição',seed:23,want:[.55,.75],days:60,rest:.2,
  games:[{id:'ex1',name:'Bac Bo',init:2000,p:.46,gain:[.03,.06],loss:[.03,.06],opd:[1,4],w:2},{id:'ex2',name:'Roleta',init:800,p:.44,gain:[.04,.09],loss:[.04,.09],opd:[1,2],w:1}],
  phases:[[25,{p:-.03,loss:1.05}]],dep:[[0,2000],[0,800],[35,500]],wd:[],mood:['ansioso','impulsivo','cansado','atento','ansioso'],rule:['nao','parcial','nao','sim'],
  goal:3500,gl:{wk:150,mo:500,dd:12},plan:{maxOps:3,maxMin:90,winDay:200,lossDay:150,pause:30},check:.35},
 recovery:{ic:'🔁',name:'Queda e recuperação',info:'1 jogo · 110 dias · cai 35% e volta',seed:37,want:[1.08,1.4],dip:.72,days:110,rest:.22,
  games:[{id:'ex1',name:'Bac Bo',init:1500,p:.4,gain:[.03,.06],loss:[.03,.05],opd:[1,3],w:1}],
  phases:[[40,{p:.1,loss:.9}]],dep:[[0,1500],[45,300]],wd:[[95,250]],mood:['ansioso','cansado','atento','calmo','atento'],rule:['parcial','sim','sim','nao'],
  goal:2200,gl:{wk:100,mo:350,dd:12},plan:{maxOps:3,maxMin:100,winDay:120,lossDay:120,pause:40},check:.6},
 multi:{ic:'🎲',name:'Vários jogos',info:'4 jogos · 90 dias · um bom, um ruim, um volátil',seed:51,want:[1.05,1.35],days:90,rest:.18,
  games:[{id:'ex1',name:'Bac Bo',init:1200,p:.56,gain:[.03,.08],loss:[.03,.06],opd:[1,2],w:3},{id:'ex2',name:'Roleta',init:600,p:.41,gain:[.04,.1],loss:[.05,.11],opd:[1,2],w:2},{id:'ex3',name:'Crash',init:400,p:.45,gain:[.08,.22],loss:[.07,.18],opd:[1,2],w:2},{id:'ex4',name:'Aviator',init:500,p:.53,gain:[.02,.05],loss:[.02,.045],opd:[1,3],w:2}],
  dep:[[0,1200],[0,600],[0,400],[0,500],[50,300]],wd:[[40,250],[80,400]],mood:['calmo','atento','ansioso','impulsivo','calmo'],rule:['sim','parcial','sim','nao'],
  goal:4000,gl:{wk:150,mo:600,dd:15},plan:{maxOps:4,maxMin:150,winDay:200,lossDay:180,pause:45},check:.7},
 starter:{ic:'🌱',name:'Iniciante',info:'1 jogo · 14 dias · poucos dados',seed:67,want:[.88,1.12],days:14,rest:.35,
  games:[{id:'ex1',name:'Meu jogo',init:300,p:.53,gain:[.04,.1],loss:[.04,.1],opd:[1,2],w:1}],
  dep:[[0,300]],wd:[],mood:['atento','ansioso','calmo'],rule:['sim','parcial'],goal:500,gl:{wk:50,mo:150,dd:6},plan:{maxOps:2,maxMin:60,winDay:40,lossDay:40,pause:30},check:.5}
};
function exampleBuild(key,seed){
 const E=EXAMPLES[key],rnd=mulberry32((seed||E.seed)*7919),pick=a=>a[Math.floor(rnd()*a.length)],rng=([a,b])=>a+rnd()*(b-a),r2=n=>Math.round(n*100)/100;
 const start=addDays(today(),-(E.days-1)),games=E.games.map(g=>({id:g.id,name:g.name,init:g.init})),cur=Object.fromEntries(E.games.map(g=>[g.id,g.init]));
 const ops=[],dep=[],wd=[],diary=[],plan=PLAN0(),notes=['Segui o plano.','Parei no stop.','Entrei cansado, revisar.','Boa leitura de mesa.','Sessão curta.','Saí no lucro e encerrei.'];
 let id=0;const nid=p=>p+(++id).toString(36)+E.seed;
 const totalW=sum(E.games.map(g=>g.w));
 for(let d=0;d<E.days;d++){
  const date=addDays(start,d),last=d===E.days-1;
  if(!last&&rnd()<E.rest)continue;
  const ph=(E.phases||[]).filter(([at])=>d>=at).map(x=>x[1]).reduce((a,b)=>({...a,...b}),{});
  const g0=(()=>{let t=rnd()*totalW;for(const g of E.games){t-=g.w;if(t<=0)return g}return E.games[0]})();
  const n=Math.round(rng([g0.opd[0],g0.opd[1]+.49]));let hour=9+Math.floor(rnd()*9),min=Math.floor(rnd()*50),dayPl=0;
  for(let k=0;k<n;k++){
   const g=k&&rnd()<.3?pick(E.games):g0,bank=cur[g.id];if(bank<=5)continue;
   const p=Math.max(.05,Math.min(.95,g.p+(ph.p||0))),win=rnd()<p;
   let r=win?rng(g.gain)*(ph.gain||1):-rng(g.loss)*(ph.loss||1);
   if(rnd()<.03)r=win?.1+rnd()*.03:-.2-rnd()*.02; // às vezes bate o stop
   const f=r2(bank*(1+r)),durMin=8+Math.floor(rnd()*70),h1=String(hour).padStart(2,'0')+':'+String(min).padStart(2,'0'),t2=hour*60+min+durMin;
   const h2=String(Math.floor(t2/60)%24).padStart(2,'0')+':'+String(t2%60).padStart(2,'0');
   const open=last&&k===n-1;
   ops.push({id:nid('o'),d:date,g:g.id,b:'',w:{m:'%',v:10},l:{m:'%',v:20},f:open?'':f,h1,h2:open?'':h2,n:rnd()<.18?pick(notes):''});
   if(!open){cur[g.id]=f;dayPl+=f-bank}
   const gapMin=durMin+15+Math.floor(rnd()*60);hour+=Math.floor((min+gapMin)/60);min=(min+gapMin)%60;if(hour>23)break;
  }
  if(rnd()<.45)diary.push({id:nid('d'),d:date,g:g0.id,mood:dayPl<0&&rnd()<.6?pick(['ansioso','impulsivo','cansado']):pick(E.mood),rule:dayPl<-(E.plan.lossDay||1e9)?pick(['nao','parcial']):pick(E.rule),n:dayPl>=0?'Dia positivo: '+pick(notes):'Dia negativo: '+pick(notes)});
  if(rnd()<E.check)plan.log[date]=plan.items.map(i=>i.id).filter(()=>rnd()<.92);
 }
 for(const [off,v] of E.dep)dep.push({id:nid('p'),d:addDays(start,off),t:'09:30',v});
 for(const [off,v] of E.wd)wd.push({id:nid('w'),d:addDays(start,off),t:'20:00',v});
 Object.assign(plan,E.plan);
 const ym=today().slice(0,7),wk=gk(today(),'w'),prevYm=(()=>{const x=new Date(ym+'-01T12:00');x.setMonth(x.getMonth()-1);return ymdOf(x).slice(0,7)})();
 const periodGoals=[{id:nid('g'),type:'month',period:ym,target:E.gl.mo,kind:'profit',game:'all'},{id:nid('g'),type:'week',period:wk,target:E.gl.wk,kind:'profit',game:'all'},{id:nid('g'),type:'month',period:prevYm,target:E.gl.dd,kind:'days',game:'all'}];
 return {games,ops,dep,wd,diary,plan,periodGoals,goals:{all:E.goal},gl:{...E.gl}};
}
/* Sorteio controlado: procura uma semente cujo resultado final caia na faixa do cenário (lucro, perda,
   queda e volta...). Determinístico: o mesmo exemplo sempre gera a mesma banca. */
const EX_CACHE={};
function exampleFind(key){
 if(EX_CACHE[key])return exampleBuild(key,EX_CACHE[key]);
 const E=EXAMPLES[key],ini=sum(E.games.map(g=>g.init));let best=null;
 for(let sd=E.seed;sd<E.seed+400;sd++){
  const e=exampleBuild(key,sd),bank=Object.fromEntries(e.games.map(g=>[g.id,g.init]));let min=1e18;
  const byDay=new Map();e.ops.forEach(o=>{if(o.f!==''){bank[o.g]=o.f;byDay.set(o.d,sum(Object.values(bank)))}});
  for(const v of byDay.values())min=Math.min(min,v);
  const fin=sum(Object.values(bank))/ini,ok=fin>=E.want[0]&&fin<=E.want[1]&&(!E.dip||min/ini<=E.dip);
  if(ok){EX_CACHE[key]=sd;return e}
  const d=Math.abs(fin-(E.want[0]+E.want[1])/2);if(!best||d<best.d)best={d,sd};
 }
 EX_CACHE[key]=best.sd;return exampleBuild(key,best.sd);
}
function exampleLoad(key){
 if(!EXAMPLES[key]&&key!=='simple')return;
 // cópia de recuperação dos dados atuais (as 3 mais recentes ficam guardadas)
 try{localStorage.setItem('banca-backup-antes-exemplo-'+Date.now(),JSON.stringify(S));const ks=Object.keys(localStorage).filter(k=>k.startsWith('banca-backup-antes-exemplo-')).sort();ks.slice(0,Math.max(0,ks.length-3)).forEach(k=>localStorage.removeItem(k))}catch(_){toast('⚠ Sem espaço para a cópia de recuperação: baixe um backup antes.');return}
 const e=key==='simple'?{...exData(),wd:[],diary:[],periodGoals:[],goals:{},gl:{wk:0,mo:0,dd:0},plan:PLAN0()}:exampleFind(key);
 Object.assign(S,e);if(S.bonus)S.bonus=[];S.set.gm='all';SEEN.clear();COL.clear();OPEN.clear();
 all();save();flushSave();toast(`Exemplo “${EXAMPLES[key]?.name||'simples'}” carregado. Seus dados anteriores ficaram numa cópia de recuperação.`);
}
function examplesRender(){
 const host=$('#exampleList');if(!host||host.childElementCount)return;
 host.innerHTML=Object.entries(EXAMPLES).map(([k,e])=>`<button type="button" class="ex-card" data-example="${k}" data-arm-label="Clique de novo para carregar"><i>${e.ic}</i><b>${e.name}</b><small>${e.info}</small></button>`).join('');
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-example]');if(!b)return;
 if(b.dataset.a){delete b.dataset.a;b.classList.remove('armed');exampleLoad(b.dataset.example);examplesRender();return}
 document.querySelectorAll('[data-example].armed').forEach(x=>{x.classList.remove('armed');delete x.dataset.a});
 b.dataset.a='1';b.classList.add('armed');setTimeout(()=>{if(b.isConnected){delete b.dataset.a;b.classList.remove('armed')}},3500)});

/* ===================================================================================== */
/* 10) Gráficos do Diário de sessões                                                     */
/* ===================================================================================== */
const DIARY={
 MOODS:[['calmo','😌 Calmo','#2ecc71'],['atento','🎯 Atento','#00acc1'],['ansioso','😟 Ansioso','#ff9800'],['impulsivo','⚡ Impulsivo','#e53935'],['cansado','😴 Cansado','#7e57c2']],
 charts(){
  const flt=$('#diFilter')?.value||'all',di=(S.diary||[]).filter(x=>flt==='all'||x.g===flt);
  const M=this.MOODS,counts=M.map(([k])=>di.filter(x=>x.mood===k).length);
  const a=chartOn('cDiMood','doughnut',{emptyText:'Sem registros no diário ainda'});
  if(a){a.data.labels=M.map(m=>m[1]);a.data.datasets=[{data:counts,backgroundColor:M.map(m=>m[2])}];a.update()}
  // resultado do dia (mesmo jogo) para cada registro, agrupado por humor
  const plOf=x=>{const rs=ACT(R.filter(r=>r.o.d===x.d&&(!x.g||r.g.id===x.g)));return rs.length?sum(rs.map(r=>r.pl)):null};
  const avg=M.map(([k])=>{const v=di.filter(x=>x.mood===k).map(plOf).filter(v=>v!==null);return v.length?r2(sum(v)/v.length):null});
  const b=chartOn('cDiMoodPl','bar',{plugins:{legend:{display:false}},emptyText:'Registre o diário em dias com operações'});
  if(b){b.data.labels=M.map(m=>m[1]);b.data.datasets=[{label:'Resultado médio do dia',data:avg,backgroundColor:avg.map(v=>v>=0?S.set.c.ok:S.set.c.loss),borderRadius:6}];b.update()}
  const months=[...new Set(di.map(x=>x.d.slice(0,7)))].sort().slice(-8),R3=[['sim','Sim',S.set.c.ok],['parcial','Parcialmente',S.set.c.date],['nao','Não',S.set.c.loss]];
  const c=chartOn('cDiRule','bar',{emptyText:'Sem registros no diário ainda'});
  if(c){c.data.labels=months.map(m=>monthName(m,true));c.data.datasets=R3.map(([k,l,col])=>({label:l,data:months.map(m=>di.filter(x=>x.d.startsWith(m)&&x.rule===k).length),backgroundColor:col,borderRadius:5}));c.update()}
 }
};
const r2=n=>Math.round(n*100)/100;
PAGE_HOOKS.diary=()=>DIARY.charts();
{const _rd=rDiary;rDiary=function(...a){const out=_rd(...a);try{DIARY.charts()}catch(_){}return out}}

/* ===================================================================================== */
/* 11) v40 — Mapas do ano da Rotina e do Diário (mesmo estilo do mapa de calor dos       */
/*     Relatórios: barras 3D quando o modo 3D está ligado, grade 2D quando não).          */
/* ===================================================================================== */
const YM={
 css(){const s=getComputedStyle(document.documentElement),g=(k,d)=>s.getPropertyValue(k).trim()||d;
  return {ok:g('--ok','#2ecc71'),loss:g('--loss','#e53935'),ln:g('--ln','#333'),mut:g('--mut','#999'),pn:g('--pn','#1b1b1b'),dt:g('--date','#ff9800'),win:g('--win','#00acc1'),tx:g('--tx','#eee')}},
 years(list){const cur=today().slice(0,4),ys=[...new Set(list.filter(Boolean).map(d=>d.slice(0,4)))];if(!ys.includes(cur))ys.push(cur);return ys.sort().reverse()},
 /* cell(iso) → null (sem nada) ou {h:0..1, body:cor, cap:cor|null, ring:cor|null, dash:bool, glow:bool, rest:bool} */
 draw(cv,y,cell,prog=1){
  if(!cv||cv.closest('[hidden]'))return false;
  const wrap=cv.parentElement,W=Math.max(320,wrap.clientWidth),v3=!!Chart.view3d?.()?.on,C=this.css();
  const jan1=new Date(y+'-01-01T12:00'),lead=(jan1.getDay()+6)%7,daysIn=(new Date(+y,1,29).getMonth()===1?366:365),weeks=Math.ceil((lead+daysIn)/7);
  const padL=30,padT=22,extra=v3?3.9:0,cs=Math.max(7,Math.min(20,Math.floor((W-padL-12)/(weeks+extra)))),gap=Math.max(1.5,cs*.16);
  const dx=v3?cs*.55:0,dy=v3?cs*.42:0,maxH=v3?Math.min(120,cs*6):0;
  const H=Math.round(v3?padT+maxH+7*dy+cs+22:padT+7*cs+8);
  const d=Math.min(2,devicePixelRatio||1);cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+'px';cv.style.height=H+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,W,H);
  const mix=(col,t)=>`color-mix(in srgb, ${col} ${Math.round(t*100)}%, ${C.pn})`;
  const sh=(col,k)=>`color-mix(in srgb, ${col} ${Math.round(100-Math.abs(k)*100)}%, ${k<0?'#000':'#fff'})`;
  const td=today(),cells=[];
  for(let i=0;i<daysIn;i++){const dd=new Date(+y,0,1+i,12),iso=ymdOf(dd),idx=lead+i;cells.push({iso,wk:Math.floor(idx/7),dw:idx%7,v:iso<=td?cell(iso):null,future:iso>td})}
  const monthWk=m=>Math.floor((lead+Math.round((new Date(+y,m,1,12)-new Date(+y,0,1,12))/864e5))/7);
  const back=t=>{t=Math.max(0,Math.min(1,t));const c1=1.4,c3=c1+1,u=t-1;return 1+c3*u*u*u+c1*u*u};
  const growOf=o=>prog>=1?1:back((prog*1.55-(o.wk/Math.max(1,weeks))*.45-o.dw*.012)/0.65);
  c.font='10px system-ui,sans-serif';c.textBaseline='middle';const geo=[];
  if(!v3){
   c.fillStyle=C.mut;['seg','','qua','','sex','','dom'].forEach((t,i)=>{if(t)c.fillText(t,2,padT+i*cs+cs/2)});
   for(let m=0;m<12;m++)c.fillText(monthName(y+'-'+String(m+1).padStart(2,'0'),true).slice(0,3),padL+monthWk(m)*cs,10);
   cells.forEach(o=>{const gr=growOf(o);if(gr<=.01)return;const x0=padL+o.wk*cs,y0=padT+o.dw*cs,s1=(cs-gap)*Math.min(1.08,gr),x=x0+(cs-gap-s1)/2,yy=y0+(cs-gap-s1)/2,v=o.v;
    c.globalAlpha=Math.min(1,gr)*(o.future?.45:1);
    c.fillStyle=!v?mix(C.ln,.55):v.rest?mix(v.body,.32):mix(v.body,.35+.65*Math.max(.15,v.h));
    c.beginPath();c.roundRect?c.roundRect(x,yy,s1,s1,Math.min(4,cs*.22)):c.rect(x,yy,s1,s1);c.fill();
    if(v?.cap){c.fillStyle=v.cap;c.beginPath();c.arc(x+s1/2,yy+s1/2,Math.max(1.5,s1*.18),0,Math.PI*2);c.fill()}
    if(v?.ring){c.strokeStyle=v.ring;c.lineWidth=1.4;c.setLineDash(v.dash?[2,2]:[]);c.beginPath();c.roundRect?c.roundRect(x+.7,yy+.7,s1-1.4,s1-1.4,Math.min(4,cs*.22)):c.rect(x+.7,yy+.7,s1-1.4,s1-1.4);c.stroke();c.setLineDash([])}
    if(v?.glow){c.strokeStyle=C.dt;c.lineWidth=1;c.globalAlpha*=.8;c.strokeRect(x-1.5,yy-1.5,s1+3,s1+3)}
    if(o.iso===td){c.globalAlpha=1;c.strokeStyle=C.tx;c.lineWidth=1.5;c.strokeRect(x-.5,yy-.5,s1+1,s1+1)}
    c.globalAlpha=1;geo.push({o,x:x0,y:y0,w:cs-gap,h:cs-gap})});
  }else{
   const floorY=padT+maxH,w=cs-gap,bx=dx*.8,by=dy*.8,P=(wk,dw)=>[padL+wk*cs+(6-dw)*dx,floorY+dw*dy+cs*.3];
   c.fillStyle=mix(C.ln,.25);c.beginPath();c.moveTo(...P(0,6));c.lineTo(...P(weeks,6));c.lineTo(P(weeks,0)[0]+bx,P(weeks,0)[1]-by);c.lineTo(P(0,0)[0]+bx,P(0,0)[1]-by);c.closePath();c.fill();
   // linhas dos meses no chão
   c.strokeStyle=mix(C.ln,.6);c.lineWidth=1;for(let m=1;m<12;m++){const wk=monthWk(m),a=P(wk,6),b=P(wk,0);c.beginPath();c.moveTo(a[0]-gap/2,a[1]+w*.15);c.lineTo(b[0]+bx-gap/2,b[1]-by);c.stroke()}
   const top=(x,yt)=>{c.beginPath();c.moveTo(x,yt);c.lineTo(x+w,yt);c.lineTo(x+w+bx,yt-by);c.lineTo(x+bx,yt-by);c.closePath()};
   for(let dw=0;dw<7;dw++)for(const o of cells){if(o.dw!==dw)continue;
    const gr=growOf(o),[x,yb]=P(o.wk,o.dw),v=o.v,hgt=!v||v.rest?0:Math.max(3,v.h*maxH)*Math.max(0,gr),yt=yb-hgt;
    if(hgt>0){const col=v.body;
     if(v.glow){c.save();c.shadowColor=C.dt;c.shadowBlur=8;c.fillStyle=sh(col,-.15);c.fillRect(x,yt,w,hgt);c.restore()}
     c.fillStyle=sh(col,-.42);c.beginPath();c.moveTo(x+w,yt);c.lineTo(x+w+bx,yt-by);c.lineTo(x+w+bx,yb-by);c.lineTo(x+w,yb);c.closePath();c.fill();
     const g=c.createLinearGradient(0,yt,0,yb);g.addColorStop(0,sh(col,.14));g.addColorStop(1,sh(col,-.2));c.fillStyle=g;c.fillRect(x,yt,w,hgt);
     c.fillStyle=v.cap?v.cap:sh(col,.32);top(x,yt);c.fill();
     if(v.cap){c.strokeStyle=sh(v.cap,.35);c.lineWidth=.8;top(x,yt);c.stroke()}
     if(v.ring){c.strokeStyle=v.ring;c.lineWidth=1.5;c.setLineDash(v.dash?[2.5,2]:[]);c.strokeRect(x+.75,yt+.75,w-1.5,hgt-1.5);c.setLineDash([])}
     if(o.iso===td){c.strokeStyle=C.tx;c.lineWidth=1.4;c.strokeRect(x,yt,w,hgt)}
    }else{c.globalAlpha=o.future?.4:1;c.fillStyle=o.iso===td?C.dt:v?.rest?mix(v.body,.45):mix(C.ln,.7);top(x,yb);c.fill();c.globalAlpha=1}
    geo.push({o,x,y:yt-by,w:w+bx,h:Math.max(by+2,hgt+by)});
   }
   c.fillStyle=C.mut;for(let m=0;m<12;m++)c.fillText(monthName(y+'-'+String(m+1).padStart(2,'0'),true).slice(0,3),padL+monthWk(m)*cs,H-8);
  }
  cv._geo=geo;return true;
 },
 hit(e){const cv=e.currentTarget,r=cv.getBoundingClientRect(),z=r.width/(parseFloat(cv.style.width)||r.width),x=(e.clientX-r.left)/z,y=(e.clientY-r.top)/z;
  const g=(cv._geo||[]).slice().reverse().find(q=>x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h);return g?.o||null},
 /* liga tooltip, clique, redimensionamento e animação de entrada de um mapa */
 bind(map){const cv=$(map.cv);if(!cv||cv._ymBound)return;cv._ymBound=1;
  cv.addEventListener('pointermove',e=>{const o=this.hit(e);if(!o){tipHide();cv.style.cursor='';return}const t=map.tip(o.iso,o.v);cv.style.cursor=map.canGo(o.iso,o.v)?'pointer':'';tipShow(t,e.clientX,e.clientY)});
  cv.addEventListener('pointerleave',tipHide);
  cv.addEventListener('click',e=>{const o=this.hit(e);if(o&&map.canGo(o.iso,o.v)){tipHide();map.go(o.iso,o.v)}});
  if(typeof ResizeObserver==='function'){let t=0;new ResizeObserver(()=>{clearTimeout(t);t=setTimeout(()=>map.paint(1),80)}).observe(cv.parentElement)}
 },
 animate(map){const cv=$(map.cv);if(!cv)return;cancelAnimationFrame(map._raf);
  if(cv.closest('[hidden]')){map._stale=true;return}map._stale=false;
  if(!motionAllowed()){map.paint(1);return}
  const t0=performance.now(),T=1100,step=now=>{const k=Math.min(1,(now-t0)/T);map.paint(k);if(k<1)map._raf=requestAnimationFrame(step)};map._raf=requestAnimationFrame(step)},
 /* redesenha só quando os dados, o ano, o tema ou o 3D mudam (a Rotina re-renderiza a cada segundo) */
 refresh(map){const sig=JSON.stringify([map.sig(),!!Chart.view3d?.()?.on,document.documentElement.dataset.theme,S.set.c]);
  if(sig!==map._sig){map._sig=sig;this.animate(map)}else if(map._stale)this.animate(map)},
 chips(el,list){if(!el)return;const h=list.map(([k,v,cl,sub])=>`<div class="ym-chip"><span>${k}</span><b class="${cl||''}">${v}</b>${sub?`<small>${sub}</small>`:''}</div>`).join('');if(el._h!==h){el._h=h;el.innerHTML=h}},
 legend(el,list){if(!el)return;const h=list.map(([lab,css])=>`<span class="ym-key"><i style="${css}"></i>${lab}</span>`).join('');if(el._h!==h){el._h=h;el.innerHTML=h}},
 yearSel(sel,ys,cur){if(!sel)return cur;const h=ys.map(v=>`<option value="${v}">${v}</option>`).join('');if(sel._h!==h){sel._h=h;sel.innerHTML=h}const y=ys.includes(cur)?cur:ys[0];if(sel.value!==y)sel.value=y;return y}
};

/* ---------- Rotina: disciplina no ano ---------- */
const RTMAP={cv:'#rtHeat',
 year(){const p=RT.plan(),ys=YM.years([...Object.keys(p.log||{}),...R.map(r=>r.o.d)]);RTMAP._y=RTMAP._y||today().slice(0,4);return YM.yearSel($("#rtYear"),ys,RTMAP._y)},
 info(iso){const x=RT.dayInfo(iso),k=x.total?x.done/x.total:0;
  const state=!x.n?(k>=1?'prep':'rest'):x.broke?'broke':(x.total&&x.done===x.total)?'full':'partial';return {...x,k,state}},
 /* v40: dias antes do primeiro uso (primeiro checklist ou primeira operação) não contam como "descanso". */
 start(){const p=RT.plan(),ds=[...Object.keys(p.log||{}).filter(d=>(p.log[d]||[]).length),...R.map(r=>r.o.d)].sort();return ds[0]||today()},
 days(y){const out=[],td=today(),st=this.start();for(let d=new Date(+y,0,1,12);d.getFullYear()===+y;d.setDate(d.getDate()+1)){const iso=ymdOf(d);if(iso>td)break;if(iso<st)continue;out.push([iso,this.info(iso)])}return out},
 streaks(list){let best=0,run=0,cur=0;for(const [,x] of list){if(x.state==='full'){run++;best=Math.max(best,run)}else if(x.state==='broke'||x.state==='partial')run=0}
  for(let i=list.length-1;i>=0;i--){const s=list[i][1].state;if(s==='full')cur++;else if(s==='broke'||s==='partial')break}return {best,cur}},
 sig(){const y=this.year(),p=RT.plan();return [y,p.items.length,p.maxOps,p.maxMin,p.lossDay,p.winDay,Object.entries(p.log).filter(([d])=>d.startsWith(y)).map(([d,v])=>d+':'+v.length).join(','),R.filter(r=>r.o.d.startsWith(y)).map(r=>r.o.d+(r.closed?'c':'')+Math.round(r.pl)).join(',')]},
 paint(prog=1){const y=this.year(),list=this.days(y),C=YM.css(),m=new Map(list),{cur}=this.streaks(list);
  // dias da sequência atual (do mais recente para trás)
  const streak=new Set();for(let i=list.length-1;i>=0;i--){const s=list[i][1].state;if(s==='full')streak.add(list[i][0]);else if(s==='broke'||s==='partial')break}
  YM.draw($(this.cv),y,iso=>{const x=m.get(iso);if(!x)return null;
   if(x.state==='rest'||x.state==='prep')return {rest:true,body:x.state==='prep'?C.ok:C.win,h:0};
   const body=x.state==='broke'?C.loss:x.state==='full'?C.ok:C.dt;
   return {h:.22+.78*x.k,body,cap:x.state==='broke'?null:null,ring:x.state==='broke'?sh2(C.loss):null,glow:cur>=2&&streak.has(iso)}},prog);
  function sh2(c){return `color-mix(in srgb, ${c} 55%, #fff)`}
 },
 tip(iso,v){const x=this.info(iso),dw=DOW[new Date(iso+'T12:00').getDay()];
  const lab={full:'✅ Dia disciplinado',partial:'📋 Checklist incompleto',broke:'🛑 Limite ultrapassado',rest:'😴 Descanso (sem operar)',prep:'📋 Checklist feito, sem operar'}[x.state];
  return `${fd(iso)}/${iso.slice(0,4)} · ${dw}\n${lab}\nChecklist ${x.done}/${x.total}${x.n?` · ${x.n} op. · ${x.secs?fdur(x.secs):'0min'} · ${money(x.pl)}`:''}`},
 canGo(iso){return this.info(iso).n>0},
 go(iso){goOps(iso)},
 render(){YM.bind(this);const y=this.year(),list=this.days(y),{best,cur}=this.streaks(list);
  const op=list.filter(([,x])=>x.n),full=op.filter(([,x])=>x.state==='full').length,broke=op.filter(([,x])=>x.state==='broke').length,avgK=op.length?sum(op.map(([,x])=>x.k))/op.length*100:0;
  YM.chips($('#rtYmChips'),[['Dias disciplinados',full,full?'pos':'',`de ${op.length} dias operados`],['Sequência atual',cur+(cur===1?' dia':' dias'),cur>=3?'pos':'','checklist completo e limites ok'],['Melhor sequência',best+(best===1?' dia':' dias'),'',y],
   ['Limites respeitados',op.length?pct((op.length-broke)/op.length*100):'—',broke?'neg':'pos',`${broke} dia(s) acima do limite`],['Checklist médio',op.length?pct(avgK):'—','','nos dias operados'],['Dias de descanso',list.length-op.length,'',list.length?'desde '+fd(list[0][0]):'sem operar em '+y]]);
  const C=YM.css();YM.legend($('#rtYmLegend'),[['Disciplinado',`background:${C.ok}`],['Checklist incompleto',`background:${C.dt}`],['Limite ultrapassado',`background:${C.loss}`],['Descanso',`background:color-mix(in srgb,${C.win} 45%,${C.pn})`],['Sequência atual',`background:transparent;box-shadow:0 0 0 1.5px ${C.dt},0 0 6px ${C.dt}`]]);
  YM.refresh(this)}
};

/* ---------- Diário: mapa emocional do ano ---------- */
const DIMAP={cv:'#diHeat',
 flt(){return $('#diFilter')?.value||'all'},
 entries(){const f=this.flt();return (S.diary||[]).filter(x=>f==='all'||x.g===f)},
 year(){const ys=YM.years(this.entries().map(x=>x.d));DIMAP._y=DIMAP._y||today().slice(0,4);return YM.yearSel($("#diYear"),ys,DIMAP._y)},
 day(iso){const es=this.entries().filter(x=>x.d===iso);if(!es.length)return null;
  const cnt={};es.forEach(x=>cnt[x.mood]=(cnt[x.mood]||0)+1);const mood=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(es.findIndex(x=>x.mood===b)-es.findIndex(x=>x.mood===a)))[0];
  const rule=es.some(x=>x.rule==='nao')?'nao':es.some(x=>x.rule==='parcial')?'parcial':'sim';
  const gs=new Set(es.map(x=>x.g)),f=this.flt(),rs=ACT(R.filter(r=>r.o.d===iso&&(f!=='all'?r.g.id===f:gs.has(r.g.id))));
  return {es,mood,rule,pl:rs.length?sum(rs.map(r=>r.pl)):null,n:rs.length}},
 sig(){const y=this.year();return [y,this.flt(),this.entries().filter(x=>x.d.startsWith(y)).map(x=>x.d+x.mood+x.rule+x.g).join(','),R.filter(r=>r.o.d.startsWith(y)).map(r=>r.o.d+Math.round(r.pl)).join(',')]},
 paint(prog=1){const y=this.year(),C=YM.css(),M=Object.fromEntries(DIARY.MOODS.map(m=>[m[0],m[2]]));
  const days=new Map();for(const x of this.entries())if(x.d.startsWith(y)&&!days.has(x.d))days.set(x.d,this.day(x.d));
  const mx=Math.max(1,...[...days.values()].map(v=>Math.abs(v.pl||0)));
  YM.draw($(this.cv),y,iso=>{const v=days.get(iso);if(!v)return null;
   return {h:v.pl===null?.14:.18+.82*Math.abs(v.pl)/mx,body:M[v.mood]||C.mut,cap:v.pl===null?null:v.pl>0?C.ok:v.pl<0?C.loss:C.mut,ring:v.rule==='nao'?C.loss:v.rule==='parcial'?C.dt:null,dash:v.rule==='parcial'}},prog);
 },
 tip(iso){const v=this.day(iso),dw=DOW[new Date(iso+'T12:00').getDay()];if(!v)return `${fd(iso)}/${iso.slice(0,4)} · ${dw}\nsem registro no diário`;
  const ml=Object.fromEntries(DIARY.MOODS.map(m=>[m[0],m[1]])),rl={sim:'✅ seguiu os limites',parcial:'➖ seguiu em parte',nao:'⛔ não seguiu os limites'};
  const note=(v.es.find(x=>x.n)?.n||'').replace(/\s+/g,' ');
  return `${fd(iso)}/${iso.slice(0,4)} · ${dw}\n${[...new Set(v.es.map(x=>ml[x.mood]||x.mood))].join(' · ')}\n${rl[v.rule]}${v.pl!==null?` · resultado ${money(v.pl)}`:' · sem operações'}${note?`\n“${note.length>70?note.slice(0,70)+'…':note}”`:''}`},
 canGo(iso){return !!this.day(iso)},
 go(iso){const v=this.day(iso);if(v?.n){goOps(iso);return}const el=document.querySelector(`#diaryHistory [data-di-id="${v?.es[0]?.id}"]`);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('ym-flash');void el.offsetWidth;el.classList.add('ym-flash')}},
 render(){YM.bind(this);const y=this.year(),es=this.entries().filter(x=>x.d.startsWith(y)),M=DIARY.MOODS;
  const dset=[...new Set(es.map(x=>x.d))],dd=dset.map(d=>this.day(d));
  const top=M.map(([k,l])=>[l,es.filter(x=>x.mood===k).length]).sort((a,b)=>b[1]-a[1])[0];
  const avgOf=ks=>{const v=dd.filter(x=>ks.includes(x.mood)&&x.pl!==null).map(x=>x.pl);return v.length?sum(v)/v.length:null};
  const good=avgOf(['calmo','atento']),bad=avgOf(['ansioso','impulsivo','cansado']);
  const ok=es.filter(x=>x.rule==='sim').length;
  YM.chips($('#diYmChips'),[['Registros em '+y,es.length,'',`${dset.length} dia(s) com anotação`],['Humor mais frequente',top&&top[1]?top[0]:'—','',top&&top[1]?`${top[1]} registro(s)`:''],
   ['Limites seguidos',es.length?pct(ok/es.length*100):'—',es.length&&ok===es.length?'pos':'',`${ok} de ${es.length}`],
   ['Dia médio calmo/atento',good===null?'—':money(good),good===null?'':cls(good),'resultado médio do dia'],['Dia médio ansioso/impulsivo/cansado',bad===null?'—':money(bad),bad===null?'':cls(bad),'resultado médio do dia']]);
  const C=YM.css();YM.legend($('#diYmLegend'),[...M.map(([,l,c])=>[l,`background:${c}`]),['Tampa: lucro',`background:${C.ok};border-radius:2px;height:5px`],['Tampa: prejuízo',`background:${C.loss};border-radius:2px;height:5px`],['Não seguiu o limite',`background:transparent;box-shadow:inset 0 0 0 2px ${C.loss}`]]);
  YM.refresh(this)}
};
{const _rr=RT.render.bind(RT);RT.render=function(...a){const out=_rr(...a);try{RTMAP.render()}catch(err){console.warn(err)}return out}}
{const _dc=DIARY.charts.bind(DIARY);DIARY.charts=function(...a){const out=_dc(...a);try{DIMAP.render()}catch(err){console.warn(err)}return out}}
{const _rs=PAGE_SHOW.routine,_ds=PAGE_SHOW.diary;
 PAGE_SHOW.routine=(...a)=>{_rs?.(...a);if(RTMAP._stale)YM.animate(RTMAP)};
 PAGE_SHOW.diary=(...a)=>{_ds?.(...a);if(DIMAP._stale)YM.animate(DIMAP)}}
document.addEventListener('change',e=>{
 if(e.target.id==='rtYear'){RTMAP._y=e.target.value;RTMAP.render()}
 if(e.target.id==='diYear'){DIMAP._y=e.target.value;DIMAP.render()}
 if(e.target.id==='diFilter')setTimeout(()=>DIMAP.render(),0);
});

/* ===================================================================================== */
/* 12) v40 — Histórico do Diário agrupado por ano › mês, como nas Operações              */
/*     · cada grupo abre/recolhe (o estado fica salvo); o mês só é montado quando abre;   */
/*     · registros em cartões de leitura; ✎ abre a edição no próprio cartão;              */
/*     · filtros por jogo e humor + busca nas anotações; abrir/recolher tudo.             */
/* ===================================================================================== */
const DIV={
 edit:new Set(),
 norm(t){return String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase()},
 open(){S.set.diOpen=S.set.diOpen&&typeof S.set.diOpen==='object'?S.set.diOpen:{};return S.set.diOpen},
 isOpen(k,def){const o=this.open();return k in o?!!o[k]:def},
 setOpen(k,v){this.open()[k]=v?1:0;save()},
 moods(){return Object.fromEntries(DIARY.MOODS.map(([k,l,c])=>[k,{l,c}]))},
 rules:{sim:['✅','Seguiu os limites','pos'],parcial:['➖','Seguiu em parte','warn'],nao:['⛔','Não seguiu os limites','neg']},
 list(){
  const g=$('#diFilter')?.value||'all',m=$('#diMoodF')?.value||'all',q=this.norm($('#diSearch')?.value.trim());
  return (S.diary||[]).filter(x=>(g==='all'||x.g===g)&&(m==='all'||x.mood===m)&&(!q||this.norm(x.n).includes(q)||this.norm(fd(x.d)).includes(q)))
   .sort((a,b)=>b.d.localeCompare(a.d)||String(b.id).localeCompare(String(a.id)));
 },
 dayRes(x){const rs=ACT(R.filter(r=>r.o.d===x.d&&(!x.g||r.g.id===x.g)));return rs.length?{pl:sum(rs.map(r=>r.pl)),n:rs.length}:null},
 // resumo de um conjunto de registros (para o cabeçalho do ano/mês)
 sum(es){const M=this.moods(),cnt={};es.forEach(x=>cnt[x.mood]=(cnt[x.mood]||0)+1);
  const seen=new Set();let pl=0,has=false;es.forEach(x=>{const k=x.d+'|'+x.g;if(seen.has(k))return;seen.add(k);const r=this.dayRes(x);if(r){pl+=r.pl;has=true}});
  const ok=es.filter(x=>x.rule==='sim').length;
  const bar=DIARY.MOODS.filter(([k])=>cnt[k]).map(([k,l,c])=>`<i style="flex:${cnt[k]};background:${c}" title="${esc(l)}: ${cnt[k]}"></i>`).join('');
  return `<span class="dg-n">${es.length} registro${es.length===1?'':'s'}</span><span class="dg-bar" aria-hidden="true">${bar}</span><span class="dg-k">limites <b class="${ok===es.length?'pos':ok/es.length<.5?'neg':''}">${pct(ok/es.length*100)}</b></span><span class="dg-k">resultado <b class="${has?cls(pl):''}">${has?money(pl):'—'}</b></span>`},
 entry(x){const M=this.moods(),m=M[x.mood]||{l:x.mood,c:'var(--mut)'},r=this.rules[x.rule]||this.rules.sim,res=this.dayRes(x),names=Object.fromEntries(S.games.map(g=>[g.id,g.name]));
  const dt=new Date(x.d+'T12:00'),edit=this.edit.has(x.id);
  const moodOpts=DIARY.MOODS.map(([v,t])=>`<option value="${v}"${x.mood===v?' selected':''}>${t}</option>`).join('');
  const ruleOpts=[['sim','✅ Sim'],['parcial','➖ Parcialmente'],['nao','⛔ Não']].map(([v,t])=>`<option value="${v}"${x.rule===v?' selected':''}>${t}</option>`).join('');
  return `<article class="di-e diary-entry${edit?' editing':''}" data-di-id="${x.id}" style="--mc:${m.c}">
<div class="di-d"><b>${x.d.slice(8)}</b><small>${DOW[dt.getDay()]}</small></div>
<div class="di-c"><div class="di-top"><span class="di-chip di-mood">${esc(m.l)}</span><span class="di-chip di-rule ${r[2]}" title="${r[1]}">${r[0]} ${r[1]}</span><span class="di-game">${esc(names[x.g]||'Jogo removido')}</span>${res?`<button type="button" class="di-res ${cls(res.pl)}" data-di-go="${x.d}" title="Abrir as operações do dia">${money(res.pl)} · ${res.n} op.</button>`:'<span class="di-res mut">sem operações</span>'}</div>
${x.n?`<p class="di-note">${esc(x.n)}</p>`:'<p class="di-note mut">Sem anotação.</p>'}
${edit?`<div class="diary-form di-edit"><label>Data <input type="date" data-di="d" value="${x.d}"></label><label>Estado emocional <select data-di="mood">${moodOpts}</select></label><label>Seguiu os limites? <select data-di="rule">${ruleOpts}</select></label></div><textarea data-di="n" rows="3" placeholder="Revisão da sessão">${esc(x.n||'')}</textarea>`:''}
</div>
<div class="di-act"><button type="button" class="x kit-ic" data-di-edit title="${edit?'Fechar edição':'Editar registro'}">${edit?'✓':'✎'}</button><button type="button" class="x del" data-di-del title="Remover registro">✕</button></div></article>`},
 group(kind,key,label,es,open,inner){
  return `<details class="dg dg-${kind}" data-dg="${key}"${open?' open':''}><summary class="dg-h"><span class="dg-t">${label}</span>${this.sum(es)}<span class="dg-chev" aria-hidden="true"></span></summary><div class="dg-b">${open?inner():''}</div></details>`},
 monthsOf(es){const by=new Map();es.forEach(x=>{const k=x.d.slice(0,7);if(!by.has(k))by.set(k,[]);by.get(k).push(x)});return by},
 render(force){
  const host=$('#diaryHistory');if(!host)return;
  // salvando a partir de um campo que está perdendo o foco: redesenha logo depois, nunca no meio do 'blur'
  if(!force&&host.contains(document.activeElement)){clearTimeout(this._rt);this._rt=setTimeout(()=>this.render(true),0);return}
  if(host.contains(document.activeElement))document.activeElement.blur();
  const es=this.list(),q=!!$('#diSearch')?.value.trim(),cur=today().slice(0,7);
  if(!es.length){host.innerHTML=`<div class="box"><p class="mut">${(S.diary||[]).length?'Nenhum registro com esses filtros.':'Nenhum registro ainda. O diário é opcional: adicione uma sessão quando quiser revisar suas decisões.'}</p></div>`;return}
  const years=new Map();es.forEach(x=>{const y=x.d.slice(0,4);if(!years.has(y))years.set(y,[]);years.get(y).push(x)});
  const firstYm=es[0].d.slice(0,7),defM=k=>q||k===cur||k===firstYm,defY=y=>q||y===cur.slice(0,4)||y===firstYm.slice(0,4);
  host.innerHTML=[...years].map(([y,ye])=>this.group('y',y,y,ye,q||this.isOpen(y,defY(y)),()=>this.yearBody(ye,q,defM))).join('');
 },
 yearBody(ye,q,defM){return [...this.monthsOf(ye)].map(([k,me])=>{const lab=monthName(k);return this.group('m',k,lab.charAt(0).toUpperCase()+lab.slice(1),me,q||this.isOpen(k,defM(k)),()=>me.map(x=>this.entry(x)).join(''))}).join('')},
 // monta o conteúdo ANTES de abrir (assim a animação de abrir já tem a altura certa)
 fill(det){const b=det.querySelector(':scope>.dg-b');if(!b||b.childElementCount)return;const es=this.list(),k=det.dataset.dg,q=!!$('#diSearch')?.value.trim(),cur=today().slice(0,7),firstYm=es[0]?.d.slice(0,7);
  const defM=m=>q||m===cur||m===firstYm;
  if(det.classList.contains('dg-y'))b.innerHTML=this.yearBody(es.filter(x=>x.d.startsWith(k)),q,defM);
  else b.innerHTML=es.filter(x=>x.d.startsWith(k)).map(x=>this.entry(x)).join('')},
 all(v){const ks=new Set((S.diary||[]).flatMap(x=>[x.d.slice(0,4),x.d.slice(0,7)]));ks.forEach(k=>this.open()[k]=v?1:0);save();this.render()},
 reveal(id){const x=(S.diary||[]).find(e=>e.id===id);if(!x)return null;this.open()[x.d.slice(0,4)]=1;this.open()[x.d.slice(0,7)]=1;
  if(!this.list().some(e=>e.id===id)){if($('#diFilter'))$('#diFilter').value='all';if($('#diMoodF'))$('#diMoodF').value='all';if($('#diSearch'))$('#diSearch').value=''}
  this.render();return document.querySelector(`#diaryHistory [data-di-id="${id}"]`)}
};
// troca o histórico antigo (lista única com "mostrar mais") pelo agrupado; cartões do topo e seletores continuam
// (o _rDiary do extras.js chama DIV.render no lugar da lista antiga)
document.addEventListener('click',e=>{
 const sm=e.target.closest('#diaryHistory .dg>summary');
 if(sm){const det=sm.parentElement;if(!det.open)DIV.fill(det);setTimeout(()=>DIV.setOpen(det.dataset.dg,det.open),0);return}
 const ed=e.target.closest('#diaryHistory [data-di-edit]');
 if(ed){const id=ed.closest('[data-di-id]').dataset.diId;DIV.edit.has(id)?DIV.edit.delete(id):DIV.edit.add(id);setTimeout(()=>{const art=document.querySelector(`#diaryHistory [data-di-id="${id}"]`),x=S.diary.find(v=>v.id===id);if(art&&x){const tmp=document.createElement('div');tmp.innerHTML=DIV.entry(x);art.replaceWith(tmp.firstElementChild)}if(DIV.edit.has(id))document.querySelector(`#diaryHistory [data-di-id="${id}"] textarea`)?.focus()},0);return}
 const gd=e.target.closest('#diaryHistory [data-di-go]');if(gd){goOps(gd.dataset.diGo);return}
 if(e.target.closest('#diAdd')){const d=$('#diDate')?.value||today();DIV.open()[d.slice(0,4)]=1;DIV.open()[d.slice(0,7)]=1}
 if(e.target.closest('#diOpenAll')){DIV.all(1);return}
 if(e.target.closest('#diCloseAll')){DIV.all(0);return}
 if(e.target.closest('#diClear')){if($('#diMoodF'))$('#diMoodF').value='all';if($('#diSearch'))$('#diSearch').value=''}
},true);
let DIV_T=0;
document.addEventListener('input',e=>{if(e.target.id==='diSearch'){clearTimeout(DIV_T);DIV_T=setTimeout(()=>DIV.render(),160)}});
document.addEventListener('change',e=>{if(e.target.id==='diMoodF')DIV.render();if(e.target.dataset?.di==='d'&&e.target.value){DIV.open()[e.target.value.slice(0,4)]=1;DIV.open()[e.target.value.slice(0,7)]=1}},true);
// o mapa emocional abre o mês do registro antes de rolar até ele
DIMAP.go=function(iso){const v=this.day(iso);if(v?.n){goOps(iso);return}const el=DIV.reveal(v?.es[0]?.id);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('ym-flash');void el.offsetWidth;el.classList.add('ym-flash')}};

/* ===================================================================================== */
/* 13) v41 — mapas do ano mais leves: o ano é calculado UMA vez (por mudança de dado) e a */
/*     animação só desenha. Antes cada quadro recalculava os 365 dias varrendo todas as   */
/*     operações (~12 ms por quadro com 2 anos de dados) e a Rotina repetia isso a cada s. */
/* ===================================================================================== */
{
 const byDay=()=>{const m=new Map();for(const r of V()){const k=r.o.d;let a=m.get(k);if(!a)m.set(k,a=[]);a.push(r)}return m};
 const _sigRT=RTMAP.sig.bind(RTMAP);
 RTMAP.sig=function(){const t=RT.dayInfo(today());return [..._sigRT(),Math.floor(t.secs/60)]};
 RTMAP.calc=function(){
  const key=JSON.stringify([this.sig(),S.set.c]);if(this._ck===key&&this._cv)return this._cv;
  const y=this.year(),p=RT.plan(),ids=new Set(p.items.map(i=>i.id)),by=byDay(),td=today(),st=this.start(),list=[];
  for(let d=new Date(+y,0,1,12);d.getFullYear()===+y;d.setDate(d.getDate()+1)){const iso=ymdOf(d);if(iso>td)break;if(iso<st)continue;
   const rows=by.get(iso)||[],pl=sum(rows.filter(r=>r.closed||r.pl).map(r=>r.pl)),secs=sum(rows.map(r=>dur(r.o))),done=(p.log[iso]||[]).filter(id=>ids.has(id)).length,total=p.items.length;
   const broke=!!((p.maxOps&&rows.length>p.maxOps)||(p.maxMin&&secs/60>p.maxMin)||(p.lossDay&&pl<=-p.lossDay)),k=total?done/total:0,n=rows.length;
   list.push([iso,{rows,n,pl,secs,done,total,broke,k,state:!n?(k>=1?'prep':'rest'):broke?'broke':(total&&done===total)?'full':'partial'}])}
  this._ck=key;return this._cv={y,list,map:new Map(list)};
 };
 RTMAP.days=function(y){const c=this.calc();return c.y===y?c.list:[]};
 RTMAP.info=function(iso){const c=this.calc(),x=c.map.get(iso);if(x)return x;const v=RT.dayInfo(iso),k=v.total?v.done/v.total:0;return {...v,k,state:!v.n?(k>=1?'prep':'rest'):v.broke?'broke':(v.total&&v.done===v.total)?'full':'partial'}};
 const _paintRT=RTMAP.paint.bind(RTMAP);
 RTMAP.paint=function(prog=1){const c=this.calc();
  if(!this._pc||this._pc.key!==this._ck){const C=YM.css(),{cur}=this.streaks(c.list),streak=new Set();
   for(let i=c.list.length-1;i>=0;i--){const s=c.list[i][1].state;if(s==='full')streak.add(c.list[i][0]);else if(s==='broke'||s==='partial')break}
   const cells=new Map();for(const [iso,x] of c.list){
    if(x.state==='rest'||x.state==='prep')cells.set(iso,{rest:true,body:x.state==='prep'?C.ok:C.win,h:0});
    else cells.set(iso,{h:.22+.78*x.k,body:x.state==='broke'?C.loss:x.state==='full'?C.ok:C.dt,ring:x.state==='broke'?`color-mix(in srgb, ${C.loss} 55%, #fff)`:null,glow:cur>=2&&streak.has(iso)})}
   this._pc={key:this._ck,cells}}
  YM.draw($(this.cv),c.y,iso=>this._pc.cells.get(iso)||null,prog)};

 DIMAP.calc=function(){
  const key=JSON.stringify([this.sig(),S.set.c]);if(this._ck===key&&this._cv)return this._cv;
  const y=this.year(),f=this.flt(),by=byDay(),es=this.entries(),days=new Map();
  for(const x of es){if(!x.d.startsWith(y))continue;let v=days.get(x.d);if(!v)days.set(x.d,v={es:[]});v.es.push(x)}
  for(const [iso,v] of days){const cnt={};v.es.forEach(x=>cnt[x.mood]=(cnt[x.mood]||0)+1);
   v.mood=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a]||(v.es.findIndex(x=>x.mood===b)-v.es.findIndex(x=>x.mood===a)))[0];
   v.rule=v.es.some(x=>x.rule==='nao')?'nao':v.es.some(x=>x.rule==='parcial')?'parcial':'sim';
   const gs=new Set(v.es.map(x=>x.g)),rs=ACT((by.get(iso)||[]).filter(r=>f!=='all'?r.g.id===f:gs.has(r.g.id)));
   v.pl=rs.length?sum(rs.map(r=>r.pl)):null;v.n=rs.length}
  this._ck=key;return this._cv={y,days};
 };
 const _dayDI=DIMAP.day.bind(DIMAP);
 DIMAP.day=function(iso){const c=this.calc();if(c.y===iso.slice(0,4))return c.days.get(iso)||null;return _dayDI(iso)};
 DIMAP.paint=function(prog=1){const c=this.calc();
  if(!this._pc||this._pc.key!==this._ck){const C=YM.css(),M=Object.fromEntries(DIARY.MOODS.map(m=>[m[0],m[2]])),mx=Math.max(1,...[...c.days.values()].map(v=>Math.abs(v.pl||0))),cells=new Map();
   for(const [iso,v] of c.days)cells.set(iso,{h:v.pl===null?.14:.18+.82*Math.abs(v.pl)/mx,body:M[v.mood]||C.mut,cap:v.pl===null?null:v.pl>0?C.ok:v.pl<0?C.loss:C.mut,ring:v.rule==='nao'?C.loss:v.rule==='parcial'?C.dt:null,dash:v.rule==='parcial'});
   this._pc={key:this._ck,cells}}
  YM.draw($(this.cv),c.y,iso=>this._pc.cells.get(iso)||null,prog)};
 // tema trocado: as cores ficam guardadas no cache de desenho → descarta junto com o tema
 const _ref=YM.refresh.bind(YM);YM.refresh=function(map){const th=document.documentElement.dataset.theme;if(map._th!==th){map._th=th;map._pc=null;map._cv=null;map._ck=null}return _ref(map)};
}
