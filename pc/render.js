/* Controle de Banca · render.js
   Renderização: árvore de operações, indicadores, resumos, fluxo de caixa, jogos e gráficos.
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
const sec=(key,lv,label,inner,date)=>{const accent=lv===1?'var(--bank)':lv===2?'var(--month-'+key.slice(6,8)+')':lv===3?'var(--win)':'var(--ok)';return `<section class="mg lv${lv}${COL.has(key)?' col':''}" style="--head-accent:${accent};--op-accent:${accent}"><div class="mh lv${lv}" data-mo="${key}">${label}<span class="dots"></span><span class="mst"></span>${lv===3?`<button class="mini" data-ad="${date}">+ operação</button><button type="button" class="mini bn53b" data-bn53="dia" data-bnd="${date}" title="Lançar o rakeback deste dia">+ rakeback</button>`:lv===2?`<button type="button" class="mini bn53b" data-bn53="mes" data-bnd="${key.slice(1)}" title="Lançar o bônus deste mês">+ bônus</button>`:''}<i class="chev">▾</i><button type="button" class="mini trash" data-trash="grp" data-arm-label="✓" title="${lv===1?'Excluir todas as operações deste ano':lv===2?'Excluir todas as operações deste mês':'Excluir todas as operações deste dia'}" aria-label="Excluir operações do grupo">🗑</button></div><div class="mc2"><div class="mcw"${COL.has(key)?' data-lazy="1"':''}>${COL.has(key)?'':typeof inner==='function'?inner():inner}</div></div></section>`};
/* v28 — Grupos recolhidos (ano/mês/dia) não têm conteúdo no DOM: o cabeçalho (com resumo e quadradinhos)
   é desenhado, mas os filhos só são criados quando o grupo é aberto (ensureGroupContent) e são descartados
   quando ele termina de recolher. Com 2 anos de histórico isso reduz a aba Operações de ~29 mil para
   poucas centenas de elementos — antes TODOS eram estilizados, medidos e reconciliados a cada alteração. */
function opsTreeRows(){const f=$('#fs').value;let rows=V().filter(r=>!f||(f==='open'?!r.closed:r.st===f));if(S.set.ord!=='asc')rows=[...rows].reverse();return rows}
function opsTree(rows){
 const T=[],ys=new Map(),ms=new Map(),ds=new Map();
 for(const r of rows){const d=r.o.d,y=d.slice(0,4),m=d.slice(0,7);
  let Y=ys.get(y);if(!Y){ys.set(y,Y={k:y,ms:[]});T.push(Y)}
  let M=ms.get(m);if(!M){ms.set(m,M={k:m,ds:[]});Y.ms.push(M)}
  let D=ds.get(d);if(!D){ds.set(d,D={k:d,rs:[]});M.ds.push(D)}
  D.rs.push(r)}
 return T;
}
function opsTreeDefaults(T){
 const tt=today(),dflt=(key,past,live)=>{if(!SEEN.has(key)){SEEN.add(key);if(S.set.old&&past&&!live)COL.add(key)}};
 for(const Y of T){let yLive=false;
  for(const M of Y.ms){let mLive=false;
   for(const D of M.ds){const live=D.rs.some(r=>!r.closed);mLive=mLive||live;dflt('d'+D.k,D.k<tt,live)}
   yLive=yLive||mLive;dflt('m'+M.k,M.k<tt.slice(0,7),mLive)}
  dflt('y'+Y.k,Y.k<tt.slice(0,4),yLive)}
}
const MONTH_LABEL=new Map();
function monthLabel(k){let s=MONTH_LABEL.get(k);if(!s){s=new Date(k+'-01T12:00').toLocaleDateString('pt-BR',{month:'long'});MONTH_LABEL.set(k,s)}return s}
const opsDayInner=D=>D.rs.map((r,i)=>row(r,i,D.rs.length)).join('');
const opsDaySec=D=>sec('d'+D.k,3,`<b>${D.k.slice(8)}</b><small>${DOW[new Date(D.k+'T12:00').getDay()]} · ${D.k.slice(5,7)}/${D.k.slice(0,4)}</small>`,()=>opsDayInner(D),D.k);
/* v53dm: faixa da semana (segunda a domingo) entre os dias, com o resultado da semana e o bônus semanal */
const wkEnd=w=>{const t=new Date(w+'T12:00');t.setDate(t.getDate()+6);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0')};
const opsWeekRow=(w,m)=>`<div class="wk53" data-wk="${w}" data-wm="${m}"><small>Semana</small><b class="wk53d">${fd(w)} – ${fd(wkEnd(w))}</b><span class="wk53s"></span><button type="button" class="mini bn53b" data-bn53="sem" data-bnd="${w}" data-bnm="${m}" title="Lançar o bônus desta semana">+ bônus</button></div>`;
const opsMonthInner=M=>M.ds.map((D,i)=>{const w=wkKey(D.k);return(!i||wkKey(M.ds[i-1].k)!==w?opsWeekRow(w,M.k):'')+opsDaySec(D)}).join('');
const opsMonthSec=M=>sec('m'+M.k,2,`<b>${monthLabel(M.k)}</b>`,()=>opsMonthInner(M));
const opsYearInner=Y=>Y.ms.map(opsMonthSec).join('');
const opsYearSec=Y=>sec('y'+Y.k,1,`<b>${Y.k}</b>`,()=>opsYearInner(Y));
/* Conjunto de grupos que EXISTEM nos dados (independe de estarem desenhados). */
function opsDataGroupKeys(exceptId){const keys=new Set();for(const r of opsTreeRows()){if(r.o.id===exceptId)continue;const d=r.o.d;keys.add('y'+d.slice(0,4));keys.add('m'+d.slice(0,7));keys.add('d'+d)}return keys}
/* Cria o conteúdo de um grupo que estava recolhido (chamado antes de medir a altura para abrir). */
function ensureGroupContent(group){
 const mh=group?.querySelector(':scope > .mh'),wrap=group?.querySelector(':scope > .mc2 > .mcw');
 if(!mh||!wrap||wrap.dataset.lazy!=='1')return;
 const key=mh.dataset.mo,lv=key[0],pre=key.slice(1);
 const T=opsTree(opsTreeRows().filter(r=>r.o.d.startsWith(pre)));
 let html='';
 if(lv==='y'){const Y=T[0];if(Y)html=opsYearInner(Y)}
 else if(lv==='m'){const M=T[0]?.ms[0];if(M)html=opsMonthInner(M)}
 else{const D=T[0]?.ms[0]?.ds[0];if(D)html=opsDayInner(D)}
 wrap.innerHTML=html;delete wrap.dataset.lazy;
 // v42: cabeçalhos criados por expandir um grupo já "existiam": seus indicadores aparecem sem a entrada com mola
 // (antes centenas de bolinhas faziam a animação de entrada juntas e a expansão travava).
 wrap.querySelectorAll('.mh').forEach(h=>h.dataset.fresh='1');
 const M=new Map(R.map(r=>[r.o.id,r]));
 wrap.querySelectorAll('.op').forEach(el=>{el.classList.remove('new');updOne(el,M.get(el.dataset.id))});
 updMonths();
}
/* Depois de recolher, o conteúdo sai do DOM (o estado de abertos/recolhidos continua em OPEN/COL). */
function dropGroupContent(group){
 if(typeof alwaysReady==='function'&&alwaysReady())return; // v50: no modo "sempre prontas" nada é descartado ao recolher
 const mh=group?.querySelector(':scope > .mh'),wrap=group?.querySelector(':scope > .mc2 > .mcw');
 if(!mh||!wrap||wrap.dataset.lazy==='1'||!COL.has(mh.dataset.mo)||GROUP_COLLAPSE.has(group))return;
 if(wrap.contains(document.activeElement))return;
 wrap.replaceChildren();wrap.dataset.lazy='1';
}
/* Reconciliação por chaves: antes, build() apagava toda a árvore e a
   reconstruía em cada alteração. Isso cancelava as animações, fazia indicadores
   piscarem e recriava cabeçalhos de meses que não haviam mudado. Agora mantemos
   os nós DOM existentes e inserimos/removemos apenas os nós necessários. */
const REBUILD_OPERATION_IDS=new Set();
const OP_RENDER_SIGNATURES=new Map();
let NEXT_OP_SIGNATURES=new Map();
function operationRenderSignature(r){
 const o=r.o;
 return JSON.stringify([o.d,o.g,r.g.name,o.n,o.h1,o.h2,o.run,o.ps,o.pd,
  o.w,o.l,o.f,o.b,o.manualBank,o.splitOf,o.splitSource,S.set.cy]);
}
function operationTreeKey(node){
 if(node.matches?.('.mg'))return 'group:'+node.querySelector(':scope > .mh')?.dataset.mo;
 if(node.matches?.('.op'))return 'op:'+node.dataset.id;
 if(node.matches?.('.wk53'))return 'wk:'+node.dataset.wm+node.dataset.wk;
 return null;
}
function reconcileOperationChildren(parent,nextParent){
 const previous=[...parent.children],byKey=new Map(previous.map(n=>[operationTreeKey(n),n]));
 const incoming=[...nextParent.children];
 const wanted=new Set();
 let cursor=parent.firstElementChild;
 for(const next of incoming){
  const key=operationTreeKey(next);
  if(!key){parent.append(next);continue;}
  wanted.add(key);
  let node=byKey.get(key);
  if(node&&node.matches('.op')&&(REBUILD_OPERATION_IDS.has(node.dataset.id)||OP_RENDER_SIGNATURES.get(node.dataset.id)!==NEXT_OP_SIGNATURES.get(node.dataset.id))){
   // Somente a operação editada precisa ter seus controles recriados.
   const replaced=node;node.replaceWith(next);node=next;if(cursor===replaced)cursor=next;
  }else if(node?.matches('.mg')){
   node.style.cssText=next.style.cssText;
   // Uma animação de altura em curso não pode ser interrompida pelo renderer.
   if(!GROUP_COLLAPSE.has(node))node.classList.toggle('col',next.classList.contains('col'));
   const currentContent=node.querySelector(':scope > .mc2 > .mcw');
   const newContent=next.querySelector(':scope > .mc2 > .mcw');
   if(currentContent&&newContent){
    if(newContent.dataset.lazy==='1'){
     // Recolhido: descarta os filhos, exceto durante a animação de recolher (o finish faz isso).
     if(!GROUP_COLLAPSE.has(node)&&currentContent.dataset.lazy!=='1'){currentContent.replaceChildren();currentContent.dataset.lazy='1'}
    }else{
     if(currentContent.dataset.lazy==='1')delete currentContent.dataset.lazy;
     reconcileOperationChildren(currentContent,newContent);
    }
   }
  }else if(node?.matches('.op')){
   // Preservar a edição do usuário e a animação em andamento.
   if(OPEN.has(node.dataset.id))ensureOpBody(node);
   node.classList.toggle('open',OPEN.has(node.dataset.id));
   const counter=next.querySelector('.dt small'),oldCounter=node.querySelector('.dt small');
   if(counter&&oldCounter&&oldCounter.textContent!==counter.textContent)oldCounter.textContent=counter.textContent;
  }else if(node?.matches('.wk53')){/* a faixa da semana é atualizada em updMonths */
  }else node=next;
  // insertBefore só move quando a ordem mudou; nós inalterados não saem do DOM.
  if(node!==cursor)parent.insertBefore(node,cursor?.parentElement===parent?cursor:null);
  cursor=node.nextElementSibling;
 }
 for(const node of previous){
  const key=operationTreeKey(node);
  if(key&&!wanted.has(key)&&node.parentElement===parent)node.remove();
 }
}
function reconcileOperationTree(html){
 const root=document.getElementById('ops');
 const draft=document.createElement('div');draft.innerHTML=html;
 if(!draft.querySelector(':scope > .mg')){root.replaceChildren(...draft.childNodes);return;}
 if(root.querySelector(':scope > .mg'))reconcileOperationChildren(root,draft);
 else root.replaceChildren(...draft.childNodes);
 REBUILD_OPERATION_IDS.clear();
 OP_RENDER_SIGNATURES.clear();for(const [id,signature] of NEXT_OP_SIGNATURES)OP_RENDER_SIGNATURES.set(id,signature);
}
function build(){return flipRun(buildCore)}
function buildCore(){const previousGroups=opsGroupKeys();R.forEach(r=>{if(!SEEN.has(r.o.id)){SEEN.add(r.o.id);(!r.closed||S.set.dx)&&OPEN.add(r.o.id)}});
const rows=opsTreeRows();
NEXT_OP_SIGNATURES=new Map(rows.map(r=>[r.o.id,operationRenderSignature(r)]));
const T=opsTree(rows);opsTreeDefaults(T);
const h=T.map(opsYearSec).join('');
reconcileOperationTree(h||'<p class="mut">Nenhuma operação encontrada. Clique em “+ Nova operação”.</p>');$('#od').textContent=S.set.ord==='asc'?'↑ Mais antigas primeiro':'↓ Mais recentes primeiro';RI=new Set(rows.map(r=>r.o.id));updRows();animateNewGroupHeaders(previousGroups);$$('.op.new').forEach(e=>e.classList.remove('new'));if(typeof extrasUpdate==='function'&&!layoutEditing)requestAnimationFrame(()=>extrasUpdate())}
const DOT_STATES=new Map();
const DOT_LOCATIONS=new Map();
let DOT_REPLAY=new Set();
function updMonths(){
 const nextDotStates=new Map(),nextLocations=new Map();
 // Agrega os resultados por ano/mês/dia em um só percurso.
 // Antes cada cabeçalho percorria TODAS as operações de novo.
 const groups=new Map(),wkOf=new Map(),bns=BN();
 /* v53dm: total = operações + bônus; o dia só recebe o rakeback dele, a semana recebe rakeback + bônus semanal, mês e ano recebem tudo */
 const bnOf=key=>{const k=key.slice(1),l=key[0]==='d'?bns.filter(b=>b.t==='dia'&&b.d===k):key[0]==='w'?bns.filter(b=>b.t!=='mes'&&b.d>=k&&b.d<=wkEnd(k)):bns.filter(b=>b.d.startsWith(k));return sum(l.map(b=>+b.v||0))};
 const bnTag=v=>v?`<span class="bn53t" title="Bônus já somado no total">+${money(v)}</span>`:'';
 for(const r of V()){
  const date=r.o.d,keys=['y'+date.slice(0,4),'m'+date.slice(0,7),'d'+date,'w'+(wkOf.get(date)||(wkOf.set(date,wkKey(date)),wkOf.get(date)))];
  for(const key of keys){let a=groups.get(key);if(!a){a=[];groups.set(key,a)}a.push(r)}
 }
 $$('.mh').forEach(h=>{
  const key=h.dataset.mo,rows=groups.get(key)||[],s=ST(ACT(rows)),bn=bnOf(key),tt=s.tot+bn;
  const info=`<span>${rows.length} op.</span>${bnTag(bn)}<span class="${cls(tt)}">${money(tt)}</span>`+(key[0]==='d'?'':`<span>${pct(s.hit)} de acerto</span>`);
  const status=h.querySelector('.mst');if(status&&status.innerHTML!==info)status.innerHTML=info;
  const dotBox=h.querySelector('.dots');
  const fresh=h.dataset.fresh==='1';if(fresh)queueMicrotask(()=>delete h.dataset.fresh);
  if(dotBox){
   const expected=key[0]==='y'?[]:rows;
   // Reconciliação por ID: nunca desanexar/reinserir os indicadores intactos.
   // replaceChildren(frag) fazia TODOS reiniciarem as animações ao salvar um valor.
   const existing=new Map([...dotBox.children].map(n=>[n.dataset.opId,n]));
   const desired=[];
   const keep=new Set();
   expected.forEach((r,i)=>{
    const id=r.o.id,visualKey=key+'|'+id;
    nextDotStates.set(visualKey,r.st);nextLocations.set(id,key);
    let dot=existing.get(id);
    if(dot){
     cancelDotExit(dot);
     if(DOT_REPLAY.has(id)){dot.classList.remove('dot-enter');void dot.offsetWidth;dot.classList.add('dot-enter')}
    }
    if(!dot){
     dot=document.createElement('i');dot.dataset.opId=id;
     dot.className='dot';
     dot.addEventListener('animationend',event=>{
      if(event.target===dot)dot.classList.remove('dot-enter');
     });
     if(DOT_REPLAY.has(id)||(!existing.has(id)&&h.dataset.fresh!=='1'))dot.classList.add('dot-enter');
     if(existing.size)dot._room=true;
    }
    // A cor é determinada exclusivamente pelo status, sem brilho ou transição.
    if(dot.dataset.status!==r.st){
     dot.classList.remove('win','plus','loss','minus','even','open','dot-change');
     dot.classList.add(r.st);
     dot.dataset.status=r.st;
    }
    {const tt=`${fd(r.o.d)} ${r.o.h1||''}: ${money(r.pl)}`;if(dot.title!==tt)dot.title=tt}
    desired.push(dot);keep.add(id);
   });
   // Inserção/mudança de ordem somente quando necessária, sem mexer nos irmãos.
   desired.forEach((dot,i)=>{
    if(dotBox.children[i]!==dot)dotBox.insertBefore(dot,dotBox.children[i]||null);
   });
   [...dotBox.children].forEach(dot=>{if(!keep.has(dot.dataset.opId))dot.remove()});
   desired.forEach(dot=>{if(dot._room){dot._room=false;growDotRoom(dot)}});
  }
 });
 $$('#ops .wk53').forEach(el=>{const key='w'+el.dataset.wk,rows=groups.get(key)||[],bn=bnOf(key),tt=sum(ACT(rows).map(r=>r.pl))+bn,h=`<span>${rows.length} op.</span>${bnTag(bn)}<b class="${cls(tt)}">${money(tt)}</b>`,box=el.querySelector('.wk53s');if(box&&box._h!==h){box._h=h;box.innerHTML=h}});
 DOT_STATES.clear();for(const [k,v] of nextDotStates)DOT_STATES.set(k,v);
 DOT_LOCATIONS.clear();for(const [k,v] of nextLocations)DOT_LOCATIONS.set(k,v);DOT_REPLAY.clear();
}
/* Saida do indicador: fade + jelly invertido. O estado final (invisivel e sem largura) e MANTIDO ate o no
   ser removido pela reconciliacao; antes o a.cancel() no fim do fade fazia o quadradinho voltar a 100%
   por alguns quadros ("piscada") antes de sumir. Se o no for reaproveitado (mesmo mes), a saida e cancelada. */
const DOT_EXIT_RUNNING=new WeakMap();
const DOT_EXIT_ANIMS=new WeakMap();
function cancelDotExit(dot){
 const list=DOT_EXIT_ANIMS.get(dot);
 if(list){list.forEach(a=>{try{a.cancel()}catch(_){}});DOT_EXIT_ANIMS.delete(dot)}
 DOT_EXIT_RUNNING.delete(dot);
}
function dotGap(box){const g=parseFloat(getComputedStyle(box).columnGap);return Number.isFinite(g)?g:3}
function fadeOutOperationDots(id,ms){
 if(!motionAllowed())return Promise.resolve();
 const dots=[...document.querySelectorAll('#ops .dots .dot[data-op-id]')]
  .filter(dot=>dot.dataset.opId===id);
 if(!dots.length)return Promise.resolve();
 const duration=Math.max(120,Math.min(ms||175,210));
 return Promise.all(dots.map(dot=>{
  const previous=DOT_EXIT_RUNNING.get(dot);
  if(previous)return previous;
  if(!dot.isConnected||typeof dot.animate!=='function')return Promise.resolve();
  // Captura antes de cancelar o jelly de entrada: o quadro inicial nao salta.
  const cs=getComputedStyle(dot);
  const opacity=Number.parseFloat(cs.opacity);
  const o0=Number.isFinite(opacity)?Math.max(0,Math.min(1,opacity)):1;
  const t0=cs.transform==='none'?'scale(1,1)':cs.transform;
  const w0=dot.offsetWidth,gap=dotGap(dot.parentElement||dot);
  // Remover apenas as classes de animacao, nunca as classes de estado/cor.
  dot.classList.remove('dot-enter','dot-change');
  dot.getAnimations().forEach(a=>{try{a.cancel()}catch(_){}});
  let fade,glide;
  try{
   // Fade + jelly invertido (o oposto da entrada): infla de lado, aperta, e some encolhendo.
   fade=dot.animate([
    {offset:0,opacity:o0,transform:t0,easing:'cubic-bezier(.3,0,.5,1)'},
    {offset:.26,opacity:o0*.96,transform:'scale(1.16,.84)',easing:'cubic-bezier(.4,0,.6,1)'},
    {offset:.54,opacity:o0*.6,transform:'scale(.84,1.16)',easing:'cubic-bezier(.5,0,.8,.6)'},
    {offset:1,opacity:0,transform:'scale(.18,.22)'}
   ],{duration,fill:'forwards'});
   // Os vizinhos deslizam para ocupar o vazio em vez de pular quando o no for removido.
   glide=dot.animate([
    {offset:0,width:w0+'px',marginRight:'0px'},
    {offset:.45,width:w0+'px',marginRight:'0px',easing:'cubic-bezier(.4,0,.2,1)'},
    {offset:1,width:'0px',marginRight:(-gap)+'px'}
   ],{duration:Math.round(duration*1.25),fill:'forwards'});
  }catch(_){return Promise.resolve();}
  DOT_EXIT_ANIMS.set(dot,[fade,glide]);
  const done=Promise.allSettled([fade.finished,glide.finished]).then(()=>{
   // NAO cancelar: o no continua invisivel ate ser removido junto com a operacao.
   DOT_EXIT_RUNNING.delete(dot);
   // Salvaguarda: se a exclusao for abortada e o no sobreviver, devolve o indicador.
   setTimeout(()=>{if(dot.isConnected&&DOT_EXIT_ANIMS.has(dot))cancelDotExit(dot)},1400);
  });
  DOT_EXIT_RUNNING.set(dot,done);
  return done;
 })).then(()=>{});
}
/* Entrada num grupo que ja tem indicadores: abre espaco suavemente (o jelly continua intacto). */
function growDotRoom(dot){
 if(!motionAllowed()||!dot.animate||!dot.isConnected)return;
 const w=dot.offsetWidth,gap=dotGap(dot.parentElement||dot);if(!w)return;
 try{dot.animate([{width:'0px',marginRight:(-gap)+'px'},{width:w+'px',marginRight:'0px'}],
  {duration:200,easing:'cubic-bezier(.2,.8,.25,1)'})}catch(_){}
}
function mixHex(a,b,t){const pa=(a||'#2ecc71').replace('#',''),pb=(b||'#e53935').replace('#','');const A=[0,2,4].map(i=>parseInt(pa.slice(i,i+2),16)),B=[0,2,4].map(i=>parseInt(pb.slice(i,i+2),16));return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join('')}
function stateTone(v,base=1){const p=Math.max(0,Math.min(1,Math.abs(v)/(base||1)));const pos='#2ecc71',neg='#e53935';return {solid:v>=0?mixHex('#244a31',pos,p):mixHex('#402326',neg,p),line:v>=0?mixHex('#60c58e',pos,p):mixHex('#f08f89',neg,p),bg:v===0?'':`linear-gradient(180deg, ${v>=0?`rgba(46,204,113,${(.12+.26*p).toFixed(3)})`:`rgba(229,57,53,${(.12+.26*p).toFixed(3)})`} 0%, transparent 82%)`}}
function paintTileState(tile,val,base){if(!tile)return;const t=stateTone(val,base);tile.style.setProperty('--tc',t.line);tile.style.background='';tile.style.backgroundImage=t.bg||'';tile.style.borderColor='';tile.style.boxShadow=''} /* v53by: destaque só na faixa de cima + fundo; borda igual às outras peças */ 
function paintOpState(el,r){const key=[r.pl,r.bank,r.dist,r.st,!!el.querySelector('.t[data-kpi="pl"]')].join('|');if(el.dataset.paintKey===key)return;el.dataset.paintKey=key;const base=Math.max(1,Math.abs(r.bank||0)*.28);const plTile=el.querySelector('.t[data-kpi="pl"]'),distTile=el.querySelector('.t[data-kpi="dist"]');paintTileState(plTile,r.pl,base);const distVal=r.st==='loss'?-Math.max(1,Math.abs(r.dist||0)):r.st==='win'?Math.max(1,Math.abs(r.dist||0)):r.pl;paintTileState(distTile,distVal,Math.max(1,Math.abs(r.bank||0)*.18));const head=el.querySelector('[data-k="spl"]');if(head){const t=stateTone(r.pl,base);head.style.color=r.pl>0?t.line:r.pl<0?t.line:'';head.style.textShadow=r.pl?`0 0 10px ${t.line}33`:''}const band=el.querySelector('.pg i');if(band){const t=stateTone(r.pl,base);band.style.background=r.pl>0?`linear-gradient(90deg, ${t.line}, #2ecc71)`:(r.pl<0?`linear-gradient(90deg, ${t.line}, #ff6b6b)`:'');}}

function updRows(){const M=new Map(R.map(r=>[r.o.id,r]));$$('#ops .op').forEach(el=>updOne(el,M.get(el.dataset.id)));updMonths()}
/* Atualiza UMA operação (cabeçalho sempre; corpo só se já foi criado — ver ensureOpBody). */
function updOne(el,r){if(!el||!r)return;const o=r.o,id=o.id,s=(k,t,c='')=>{const e=el.querySelector(`[data-k=${k}]`);if(!e)return;if(e.textContent!==t)e.textContent=t;if(e.className!==c)e.className=c};
s('ml',money(r.ml),'pos');s('alvo',money(r.alvo));s('mp',money(-r.mp),'neg');s('lim',money(r.lim));
s('pl',money(r.pl),r.st==='win'?'s-win':r.st==='loss'?'s-loss':cls(r.pl));s('spl',money(r.pl),cls(r.pl));s('fw',money(r.bank)+' → '+money(r.cur),'fw');
s('st',LBL[r.st]+(!r.closed&&r.st!=='open'?' (ao vivo)':''),'badge s-'+r.st);
s('dist',r.st==='win'?'+'+pct(r.dist)+' extra':r.st==='loss'?pct(r.dist)+' além do loss':r.st==='open'?'—':r.pl>=0?'faltam '+money(r.alvo-r.cur)+' p/ win':money(r.cur-r.lim)+' até o loss',r.st==='win'?'pos':r.st==='loss'?'neg':'');
paintOpState(el,r);
const d=dur(o);paintOperationTime(el,o);
s('du',(d?' · '+(o.run?clk(d):fdur(d)):'')+(o.pd?' · plano '+o.pd+'min':''));s('tmv',d?clk(d):'00:00');{const tb=el.querySelector('[data-tm]');if(tb){const tt=o.run?'Parar cronômetro':'Iniciar cronômetro';if(tb.title!==tt){tb.textContent=o.run?'⏸':'▶';tb.title=tt;tb.setAttribute('aria-label',tt)}}}
if(el.dataset.st!==r.st)el.dataset.st=r.st;const live=!r.closed&&r.st!=='open'?'1':'0';if(el.dataset.live!==live)el.dataset.live=live;
const bar=el.querySelector('[data-k=bar]'),barWidth=(r.alvo>r.lim?Math.max(0,Math.min(100,(r.cur-r.lim)/(r.alvo-r.lim)*100)):0)+'%';if(bar.style.width!==barWidth)bar.style.width=barWidth;
const bankField=el.querySelector('[data-f=b]');if(bankField?.readOnly){const value=money(r.bank);if(bankField.value!==value)bankField.value=value;if(bankField.type!=='text')bankField.type='text';bankField.removeAttribute('placeholder');}
}
/* v26: o corpo da operação (campos e quadradinhos) só é criado quando ela é aberta. Com muitas operações
   isso corta a página de ~23 mil para poucos milhares de elementos. */
let R_MAP_SRC=null,R_MAP=null;
function rById(id){if(R_MAP_SRC!==R){R_MAP_SRC=R;R_MAP=new Map(R.map(r=>[r.o.id,r]))}return R_MAP.get(id)}
let OPBODY_LAYOUT=0;
function ensureOpBody(el){
 const body=el?.querySelector(':scope > .body');if(!body||body.dataset.lazy!=='1')return;
 const r=rById(el.dataset.id);if(!r)return;
 body.innerHTML=opBodyHTML(r);delete body.dataset.lazy;updOne(el,r);
 // A disposição salva dos quadradinhos é aplicada UMA vez por quadro, mesmo abrindo muitas operações juntas.
 if(!OPBODY_LAYOUT)OPBODY_LAYOUT=requestAnimationFrame(()=>{OPBODY_LAYOUT=0;if(typeof layoutEditing!=='undefined'&&!layoutEditing&&typeof applyLayoutForTab==='function'){const sec=$('#t-ops');if(sec&&activeTab()==='ops'){sec._layoutDirty=true;applyLayoutForTab()}}});
}
function addOp(d){const oldGroups=opsDataGroupKeys();if(!oldGroups.has('m'+d.slice(0,7)))COL.delete('y'+d.slice(0,4));if(!oldGroups.has('d'+d))COL.delete('m'+d.slice(0,7));const g=S.set.gm,last=[...R].reverse().find(r=>r.o.d===d&&(g==='all'||r.g.id===g))||[...R].reverse().find(r=>g==='all'||r.g.id===g);const id=uid();S.ops.push({id,d,g:g==='all'?(last?last.g.id:S.games[0].id):g,b:'',w:{...(last?last.o.w:S.set.w)},l:{...(last?last.o.l:S.set.l)},f:'',h1:hm()});toast('Operação adicionada');upd();build();animateNewOpBatch([id],oldGroups)}
function rGeral(){const a=ACTR(),s=ST(a),gs=G(),ini=startB(gs),bank=endB(gs),lb=S.rng.to?'Banca no fim':'Banca atual';
const sa=ST(ACT()),b0=bankOf(G()),i0=sum(G().map(g=>+g.init));
const current=V().at(-1),adjusted=!!(current&&(current.o.summaryCarry!==undefined||current.o.manualBank!==undefined));
const summaryBank=`<div class="card summary-bank-card"><div class="summary-bank-head"><span>Banca atual</span><button type="button" class="summary-bank-pencil" data-summary-bank-edit title="Editar o saldo atual sem contabilizar ganho ou perda" aria-label="Editar banca atual">✎</button></div><b id="summaryBankAmount" class="${cls(b0-i0)}">${money(b0)}</b><div class="summary-bank-editor" id="summaryBankEditor" hidden><input id="summaryBankInput" type="number" step="any" min="0" inputmode="decimal" aria-label="Novo saldo da banca atual"><button data-summary-bank-save type="button" title="Salvar ajuste do saldo" aria-label="Salvar novo saldo">✓</button><button data-summary-bank-cancel type="button" title="Cancelar edição" aria-label="Cancelar edição">×</button></div>${adjusted?'<small class="summary-bank-note">Saldo ajustado manualmente</small>':''}</div>`;
const opSum=$('#opSum'),bnA=bnSum(),bnP=bnRng(),sumSig=JSON.stringify([S.set.gm,S.set.cy,b0,i0,sa.tot,sa.n,sa.days,sa.hit,adjusted,bnA]);
if(opSum._renderSig!==sumSig){opSum._renderSig=sumSig;opSum.innerHTML=summaryBank+card('Lucro/Prejuízo',money(sa.tot+bnA),cls(sa.tot+bnA),bnA?'inclui '+money(bnA)+' de bônus':'')+card('Dias operados',sa.days,'',`${sa.n} operação(ões)`)+card('Taxa de acerto',pct(sa.hit),'','das operações')}
const kpi=$('#kpi'),kpiSig=JSON.stringify([S.set.cy,S.set.gm,S.rng.from,S.rng.to,ini,bank,s.tot,s.n,s.days,s.posD,s.nw,s.nl,s.hit,s.bestD,s.worstD,s.sw,s.sl,bnP]);
if(kpi._renderSig!==kpiSig){kpi._renderSig=kpiSig;kpi.innerHTML=card(lb,money(bank),cls(bank-ini),'início '+money(ini))+card('Lucro/Prejuízo',money(s.tot+bnP),cls(s.tot+bnP),bnP?'inclui '+money(bnP)+' de bônus':'')+card('Retorno s/ banca inicial',pct(ini?(bank-ini)/ini*100:0),cls(bank-ini))+card('Dias operados',s.days,'',`${s.posD} positivos · ${s.negD} negativos`)+card('Operações',s.n,'',`${s.nw} com lucro · ${s.nl} com prejuízo`)+card('Taxa de acerto',pct(s.hit),'','das operações')+card('Melhor dia',money(s.bestD),'pos')+card('Pior dia',money(s.worstD),'neg')+card('Stop Win / Stop Loss',`${s.sw} / ${s.sl}`)}}
function rStats(){const v=V(),a=ACTR(),s=ST(a),gs=G(),ini=sum(gs.map(g=>+g.init)),bank=bankOf(gs),x=[...v].reverse().find(r=>!r.closed)||v[v.length-1];
let h='<p class="mut">Sem operações neste filtro.</p>';
if(x){const p=x.alvo>x.lim?Math.max(0,Math.min(100,(x.cur-x.lim)/(x.alvo-x.lim)*100)):0;
h=`<p><b>${esc(x.g.name)}</b>, ${fd(x.o.d)}: ${x.closed?'encerrada':'em andamento'}. Preencha a Banca Final na aba Operações para acompanhar ao vivo.</p><div class="cards">${card('Banca na operação',money(x.cur),cls(x.pl),'início '+money(x.bank))}${card('Meta alvo',money(x.alvo),'pos','lucro de '+money(x.ml))}${card('Falta p/ Stop Win',money(Math.max(0,x.alvo-x.cur)))}${card('Margem até Stop Loss',money(x.cur-x.lim),x.cur<=x.lim?'neg':'','limite '+money(x.lim))}</div><div class="pg lw"><i style="width:${p}%"></i></div>`}
$('#opAct').innerHTML=h;
const gl=+S.goals[S.set.gm]||0,fal=gl-bank,pr=gl>ini?Math.max(0,Math.min(100,(bank-ini)/(gl-ini)*100)):0;let g='<p class="mut">Defina uma meta para ver o progresso.</p>';
if(gl){const r=s.retD/100,dS=s.avgD>0&&fal>0?Math.ceil(fal/s.avgD):0,dC=r>0&&fal>0&&bank>0?Math.ceil(Math.log(gl/bank)/Math.log(1+r)):0;
g=`<div class="pg"><i style="width:${pr}%"></i></div><p>${nf(pr,1)}% do caminho: ${fal>0?`faltam <b>${money(fal)}</b>`:'<b class="pos">meta atingida 🎉</b>'}</p>`+(fal>0?`<p class="mut">Ritmo atual: ${dS?`cerca de ${dS} dias pela média simples (${money(s.avgD)}/dia)`:'ainda sem lucro médio positivo'}${dC?`; cerca de ${dC} dias com juros compostos (${pct(s.retD)}/dia)`:''}.</p>`:'')}
$('#goalOut').innerHTML=g;
$('#perf').innerHTML=card('Lucro médio por dia',money(s.avgD),cls(s.avgD),s.days+' dia(s)')+card('Lucro médio por operação',money(s.avg),cls(s.avg),s.n+' operação(ões)')+card('Retorno médio por dia',pct(s.retD),cls(s.retD))+card('Melhor dia',money(s.bestD),'pos')+card('Pior dia',money(s.worstD),'neg')+card('Melhor operação',money(s.best),'pos')+card('Pior operação',money(s.worst),'neg')+card('Dias positivos',pct(s.hitD),'',`${s.posD} de ${s.days}`)+card('Fator de lucro',s.pf===Infinity?'∞':nf(s.pf),'','ganhos ÷ perdas')+card('Payoff médio',nf(s.payoff),'','ganho médio ÷ perda média')+card('Maior sequência de wins',s.mw,'','operações seguidas')+card('Maior sequência de losses',s.ml,'','operações seguidas')+card('Sequência atual',s.cur>0?s.cur+' win(s)':s.cur<0?-s.cur+' loss(es)':'—')+card('Dias seguidos no lucro (recorde)',s.mwD,'pos')+card('Dias seguidos no prejuízo (recorde)',s.mlD,'neg')+card('Drawdown máximo',money(s.dd),'neg')+card('Stop Wins atingidos',s.sw)+card('Stop Loss atingidos',s.sl);
$('#byGame').innerHTML='<tr><th>Jogo</th><th>Dias</th><th>Acerto</th><th>Lucro</th><th>Banca atual</th><th>Retorno</th></tr>'+S.games.map(g=>{const t=ST(ACTR(R.filter(r=>r.g.id===g.id))),b=endB([g]),b0=startB([g]);return`<tr><td>${esc(g.name)}</td><td>${t.n}</td><td>${pct(t.hit)}</td><td class="${cls(t.tot)}">${money(t.tot)}</td><td>${money(b)}</td><td class="${cls(b-b0)}">${pct(b0?(b-b0)/b0*100:0)}</td></tr>`}).join('')}
const FD=x=>x.d+'T'+(x.t||'00:00'),inF=x=>(!S.fl.from||x.d>=S.fl.from)&&(!S.fl.to||x.d<=S.fl.to),flowSet=k=>S[k].filter(inF);
const flowSort=a=>{const [f,d]=S.fl.sort.split('-');return [...a].sort((x,y)=>(d==='desc'?-1:1)*(f==='val'?(+x.v||0)-(+y.v||0):FD(x).localeCompare(FD(y))))};
function ledgerData(){
 const ev=[...S.dep.map(x=>({id:x.id,d:x.d,t:x.t||'00:00',v:+x.v||0,k:'dep',desc:'Depósito'})),
 ...S.wd.map(x=>({id:x.id,d:x.d,t:x.t||'00:00',v:-(+x.v||0),k:'wd',desc:'Saque'})),
 ...ACT(R).map(r=>({id:r.o.id,d:r.o.d,t:r.o.h2||r.o.h1||'12:00',v:r.pl,k:'pl',desc:'Resultado · '+r.g.name})),
 ...(S.bonus||[]).filter(b=>S.games.some(g=>g.id===b.g)).map(b=>({id:b.id,d:b.d,t:'23:59',v:+b.v||0,k:'bn',desc:b.t==='dia'?'Rakeback':b.t==='sem'?'Bônus semanal':'Bônus mensal'}))];
 // Ordem estável mesmo em horários iguais.
 ev.sort((a,b)=>FD(a).localeCompare(FD(b))||({dep:0,pl:1,bn:1,wd:2}[a.k]-{dep:0,pl:1,bn:1,wd:2}[b.k]));
 let total=0;return ev.map(e=>({...e,total:total+=e.v}));
}
function ledgerVisible(){const mode=S.fl.type||'all';return ledgerData().filter(e=>inF(e)&&(mode==='all'||mode===e.k))}
function heatSty(v,score,kind){
 if(S.set.heat==='0')return '';
 const intensity=Math.max(1,Math.min(10,+S.fl.intensity||6));
 const clr=kind==='dep'?S.set.fc.dep:kind==='wd'?S.set.fc.wd:(v>=0?S.set.c.ok:S.set.c.loss);
 const a=Math.round((7+Math.max(0,Math.min(1,score))*77)*(intensity/10));
 return `background:color-mix(in srgb,${clr} ${a}%,var(--pn));border-color:color-mix(in srgb,${clr} ${Math.max(18,a)}%,var(--ln));`;
}
// A escala cumulativa é independente por tipo: depósitos e saques nunca se misturam.
function heatMetrics(items){
 const chrono=[...items].sort((a,b)=>FD(a).localeCompare(FD(b))||String(a.id).localeCompare(String(b.id)));
 const maxKind={dep:0,wd:0,pl:0,bn:0},totals={dep:0,wd:0,pl:0,bn:0},cumulative=new Map();
 chrono.forEach(e=>{totals[e.k]+=Math.abs(e.v);cumulative.set(e.id,totals[e.k]);maxKind[e.k]=Math.max(maxKind[e.k],Math.abs(e.v))});
 return {totals,maxKind,cumulative};
}
function heatScore(e,metrics){
 const m=S.set.heat;
 let x=m==='cum'?((metrics.cumulative.get(e.id)||0)/Math.max(1,metrics.totals[e.k])):Math.abs(e.v)/Math.max(1,metrics.maxKind[e.k]);
 return m==='band'?(x<.25?.25:x<.5?.52:x<.75?.75:1):x;
}
let FLOW_LIMIT=120;
function rFlow(){
 const rows=ledgerVisible(),all=ledgerData(),dp=flowSet('dep'),wd=flowSet('wd');
 const D=sum(dp.map(x=>+x.v||0)),W=sum(wd.map(x=>+x.v||0)),pls=ACT(R.filter(r=>inF({d:r.o.d}))).map(r=>r.pl),L=sum(pls);
 const BL=sum((S.bonus||[]).filter(b=>S.games.some(g=>g.id===b.g)&&inF(b)).map(b=>+b.v||0)),net=D-W+L+BL,draw=rows.reduce((acc,e)=>acc+(e.v<0?e.v:0),0),peak=Math.max(0,...rows.map(e=>e.v)),floor=Math.min(0,...rows.map(e=>e.v));
 $('#fcards').innerHTML=card('Saldo movimentado no período',money(net),cls(net),'depósitos − saques + resultados')+card('Entradas',money(D),'cash-dep',dp.length+' depósito(s)')+card('Retiradas',money(W),'cash-wd',wd.length+' saque(s)')+card('Resultado das operações',money(L),cls(L),pls.length+' operação(ões)')+(BL?card('Bônus',money(BL),'pos','rakeback, semanal e mensal'):'')+card('Movimentos no extrato',rows.length)+card('Maior entrada',money(peak),'pos')+card('Maior saída',money(floor),'neg')+card('Saques / depósitos',pct(D?W/D*100:0));
 // (o antigo resumo #fquick repetia os mesmos 4 valores dos cards acima: removido)
 $('#tdep').textContent='· '+dp.length+' · '+money(D);$('#twd').textContent='· '+wd.length+' · '+money(W);
 const metrics=heatMetrics(all);
 const sorted=flowSort(rows);
 // Extrato longo: mostra os 120 primeiros e carrega mais sob demanda (tabelas enormes travavam a aba).
 const shown=sorted.slice(0,FLOW_LIMIT),more=sorted.length-shown.length;
 $('#fledger').innerHTML='<thead><tr><th>Data e hora</th><th>Movimento</th><th>Valor</th><th>Saldo acumulado</th></tr></thead><tbody>'+(
 shown.map(e=>{const val=e.v;return`<tr class="ledger-row" style="${heatSty(val,heatScore(e,metrics),e.k)}"><td>${fd(e.d)} · ${esc(e.t)}</td><td><span class="ledger-tag ${e.k}">${e.k==='dep'?'↗':e.k==='wd'?'↘':e.k==='bn'?'✦':'◈'}</span> ${esc(e.desc)}</td><td class="${e.k==='dep'?'cash-dep':e.k==='wd'?'cash-wd':cls(e.v)}">${e.v>=0?'+ ':''}${money(e.v)}</td><td class="${cls(e.total)}">${money(e.total)}</td></tr>`}).join('')||'<tr><td colspan="4" class="mut">Nenhum lançamento no filtro escolhido.</td></tr>')+(more>0?`<tr class="ledger-more"><td colspan="4"><button type="button" data-ledger-more>Mostrar mais ${Math.min(200,more)} de ${more} lançamentos</button></td></tr>`:'')+'</tbody>';
 $('#ftl').innerHTML=[...rows].reverse().slice(0,70).map(e=>`<div class="tl ${e.k==='wd'?'wd':'dp'}" style="${heatSty(e.v,heatScore(e,metrics),e.k)}"><span>${fd(e.d)} · ${esc(e.desc)}</span><b class="${e.k==='dep'?'cash-dep':e.k==='wd'?'cash-wd':cls(e.v)}">${e.v>=0?'+':''}${money(e.v)}</b><em>Σ ${money(e.total)}</em></div>`).join('')||'<p class="mut">Sem movimentações.</p>';
 const chart=CH.cFlowNet;if(chart){chart.data.labels=rows.map(e=>fd(e.d));chart.data.datasets=[{label:'Saldo de movimentações',data:rows.map(e=>e.total),borderColor:S.set.c.bank,backgroundColor:S.set.c.bank+'22',fill:true,tension:.24,pointBackgroundColor:rows.map(e=>e.total<0?S.set.c.loss:S.set.c.ok),pointRadius:rows.length>60?0:3}];chart.update('none')}
 flowHeat();
}
function flowHeat(){
 document.documentElement.style.setProperty('--cash-dep',S.set.fc.dep);
 document.documentElement.style.setProperty('--cash-wd',S.set.fc.wd);
 const all=ledgerData(),metrics=heatMetrics(all);
 ['dep','wd'].forEach(k=>{
  const map=new Map(all.filter(x=>x.k===k).map(e=>[e.id,e]));
  $$(`#l-${k} .fr`).forEach(el=>{
   const e=map.get(el.dataset.id);if(!e)return;
   const input=el.querySelector('[data-f=v]');
   input.style.cssText=heatSty(e.v,heatScore(e,metrics),k)+'color:var(--tx);';
   el.querySelector('.cum').textContent=S.set.heat==='cum'?'Σ '+money(metrics.cumulative.get(e.id)||0):'';
  });
 });
}
function flowLists(...a){return flipRun(()=>_flowLists(...a))}
function _flowLists({scrollToKind='',scrollToId=''}={}){
 // Não perder a posição ao reordenar, editar a data ou alterar os filtros.
 const sc={};['dep','wd'].forEach(k=>{const el=$('#l-'+k);sc[k]=el?el.scrollTop:0});
 ['dep','wd'].forEach(k=>{const el=$('#l-'+k);if(!el)return;
  el.innerHTML=flowSort(flowSet(k)).map(x=>`<div class="fr" data-id="${x.id}"><input type="date" data-l="${k}" data-f="d" value="${x.d}"><input type="time" data-l="${k}" data-f="t" value="${x.t||''}"><input type="number" step="any" data-l="${k}" data-f="v" value="${x.v}"><span class="cum"></span><button class="x" data-lx="${k}" title="Remover lançamento">✕</button></div>`).join('')||'<p class="mut">Nada registrado neste período.</p>';
  if(scrollToKind===k&&scrollToId){
   const row=Array.from(el.querySelectorAll('.fr')).find(x=>x.dataset.id===scrollToId);
   el.scrollTop=row?row.getBoundingClientRect().top-el.getBoundingClientRect().top+el.scrollTop-6:sc[k];
  } else el.scrollTop=sc[k];
 });flowHeat();
 if(scrollToKind&&scrollToId){const item=[...document.querySelectorAll('#l-'+scrollToKind+' .fr[data-id]')].find(e=>e.dataset.id===scrollToId);animateJustCreated(item,0,true)}
}
/* Atualizar somente o que mudou: recriar botões via innerHTML reiniciava
   animações de flutuação, hover e clique a cada seleção/novo jogo. */
function chips(){
 const host=$('#games'),items=[{id:'all',name:'Todos os jogos'},...S.games],keep=new Set();
 for(let i=0;i<items.length;i++){
  const g=items[i],key=String(g.id);
  let btn=[...host.querySelectorAll(':scope > button[data-gm]')].find(b=>b.dataset.gm===key);
  if(!btn){btn=document.createElement('button');btn.dataset.gm=key;}
  if(btn.textContent!==g.name)btn.textContent=g.name;
  btn.classList.toggle('on',S.set.gm===g.id);
  if(host.children[i]!==btn)host.insertBefore(btn,host.children[i]||null);
  keep.add(btn);
 }
 let add=host.querySelector('#gnew');
 if(!add){add=document.createElement('button');add.id='gnew';add.textContent='+ Jogo';}
 if(host.children[items.length]!==add)host.insertBefore(add,host.children[items.length]||null);
 keep.add(add);
 if(S.set.gm!=='all'){
  let del=host.querySelector('#gdel');
  if(!del){del=document.createElement('button');del.id='gdel';del.textContent='🗑 Excluir jogo';del.title='Apaga o jogo e as operações dele';}
  if(host.children[items.length+1]!==del)host.insertBefore(del,host.children[items.length+1]||null);
  keep.add(del);
 }
 for(const b of [...host.children])if(!keep.has(b))b.remove();
}
function gameList(...a){return flipRun(()=>_gameList(...a))}
function _gameList(){
 const host=$('#gl'),keep=new Set();
 for(let i=0;i<S.games.length;i++){
  const g=S.games[i];let row=[...host.children].find(e=>e.dataset.id===g.id);
  if(!row){row=document.createElement('div');row.className='grow';row.dataset.id=g.id;
   row.innerHTML='<input data-gn><input data-gi type="number" step="any" style="width:110px"><button class="x" data-gx>✕</button>';}
  const name=row.querySelector('[data-gn]'),bank=row.querySelector('[data-gi]');
  if(document.activeElement!==name&&name.value!==g.name)name.value=g.name;
  if(document.activeElement!==bank&&bank.value!==String(g.init))bank.value=g.init;
  if(host.children[i]!==row)host.insertBefore(row,host.children[i]||null);
  keep.add(row);
 }
 for(const el of [...host.children])if(!keep.has(el))el.remove();
}
function mkCharts(){Object.values(CH).forEach(c=>c.destroy());const cs=getComputedStyle(document.documentElement);Chart.defaults.color=cs.getPropertyValue('--mut').trim();Chart.defaults.borderColor=cs.getPropertyValue('--ln').trim();
const mk=(id,type,x={})=>CH[id]=new Chart($('#'+id),{type,data:{labels:[],datasets:[]},options:{responsive:true,maintainAspectRatio:false,animation:CHA(),plugins:{legend:{position:'bottom'}},...x}});
mk('cBank','line',{spanGaps:true});mk('cPL','line');mk('cP1','pie');mk('cP2','doughnut');mk('cFlowNet','line',{elements:{point:{radius:3}}});mk('cCum','line');mk('cGL','doughnut');mk('cDow','bar',{plugins:{legend:{display:false}}})}
function charts(){const a=ACTR(),lb=a.map(r=>fd(r.o.d)),c=S.set.c,s=ST(a);let ch=CH.cBank;
ch.data.labels=lb;ch.data.datasets=G().map((g,i)=>({label:g.name,borderColor:PAL[i%6],backgroundColor:PAL[i%6],tension:.25,data:a.map(r=>r.g.id===g.id?r.cur:null)}));ch.update();
ch=CH.cPL;ch.data.labels=lb;ch.data.datasets=[{label:'Lucro/Prejuízo',data:a.map(r=>r.pl),borderColor:c.bank,backgroundColor:c.bank,tension:.2},{label:'Meta de lucro',data:a.map(r=>r.ml),borderColor:c.win,borderDash:[5,4],pointRadius:0},{label:'Limite de perda',data:a.map(r=>-r.mp),borderColor:c.loss,borderDash:[5,4],pointRadius:0}];ch.update();
const K=['win','plus','even','minus','loss'],KL=['Stop Win','Lucro abaixo da meta','Zerado','Prejuízo no limite','Stop Loss'],KC=[c.ok,'#8bc34a','#9e9e9e','#ff9800',c.loss],cn=K.map(k=>a.filter(r=>r.st===k).length);
ch=CH.cP1;ch.data.labels=KL.filter((_,i)=>cn[i]);ch.data.datasets=[{data:cn.filter(n=>n),backgroundColor:KC.filter((_,i)=>cn[i])}];ch.update();
ch=CH.cP2;ch.data.labels=S.games.map(g=>g.name);ch.data.datasets=[{data:S.games.map(g=>a.filter(r=>r.g.id===g.id).length),backgroundColor:PAL}];ch.update();
let cu=0;ch=CH.cCum;ch.data.labels=lb;ch.data.datasets=[{label:'Lucro acumulado',data:a.map(r=>cu+=r.pl),borderColor:c.ok,backgroundColor:c.ok+'33',fill:true,tension:.25}];ch.update();
ch=CH.cGL;ch.data.labels=['Ganhos','Perdas'];ch.data.datasets=[{data:[s.gw,s.gl],backgroundColor:[c.ok,c.loss]}];ch.update();const dw=[0,0,0,0,0,0,0];a.forEach(r=>dw[new Date(r.o.d+'T12:00').getDay()]+=r.pl);ch=CH.cDow;ch.data.labels=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];ch.data.datasets=[{data:dw,backgroundColor:dw.map(x=>x>=0?c.ok:c.loss),borderRadius:6}];ch.update()}
