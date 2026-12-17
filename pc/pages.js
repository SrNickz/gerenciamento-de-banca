/* Controle de Banca · pages.js
   Páginas: metas, insights, períodos e quadros (calculadoras/gráficos personalizados).
   Os arquivos são carregados em ordem pelo index.html e compartilham o escopo global. */
const dayMap=a=>{const m={};a.forEach(r=>m[r.o.d]=(m[r.o.d]||0)+r.pl);return m};
function gbar(l,v,g,f){const p=g>0?Math.max(0,Math.min(100,v/g*100)):0;return`<div class="card"><span>${l}</span><b class="${cls(v)}">${f(v)}${g?' / '+f(g):''}</b><div class="pg"><i style="width:${p}%"></i></div><small>${g?nf(p,0)+'% da meta'+(v>=g?' ✅':''):'Defina uma meta acima'}</small></div>`}
function rGoals(){const a=ACT(),t=today(),ws=gk(t,'w'),ms=t.slice(0,7),dm=dayMap(a),wk=sum(a.filter(r=>r.o.d>=ws&&r.o.d<=t).map(r=>r.pl)),mo=sum(a.filter(r=>r.o.d.startsWith(ms)).map(r=>r.pl)),pd=Object.keys(dm).filter(d=>d.startsWith(ms)&&dm[d]>0).length,g=S.gl;
$('#gcards').innerHTML=gbar('Lucro da semana',wk,g.wk,money)+gbar('Lucro do mês',mo,g.mo,money)+gbar('Dias positivos no mês',pd,g.dd,n=>n+'');
const okn=a.filter(r=>r.cur>=r.lim).length;let ks=0;for(let i=a.length-1;i>=0&&a[i].cur>=a[i].lim;i--)ks++;let ps=0,mp=0;Object.keys(dm).sort().forEach(d=>{ps=dm[d]>0?ps+1:0;mp=Math.max(mp,ps)});
$('#gdisc').innerHTML=card('Respeitou o limite de perda',pct(a.length?okn/a.length*100:0),'',okn+' de '+a.length+' operações')+card('Sequência respeitando o limite',ks,'','operações seguidas')+card('Passou do limite',a.length-okn,a.length-okn?'neg':'','vezes')+card('Maior sequência de dias no lucro',mp,'pos','dias seguidos');
const gl=+S.goals[S.set.gm]||0,AC=[['🥇','Primeira operação',a.length>=1],['📅','10 operações registradas',a.length>=10],['🔥','3 dias seguidos no lucro',mp>=3],['🛡️','5 operações seguidas respeitando o limite',ks>=5],['📈','Semana no positivo',wk>0],['🗓️','Mês no positivo',mo>0],['⏱️','5 operações com horário ou timer',a.filter(r=>r.o.h1&&r.o.h2).length>=5],['🎯','Meta de banca atingida',gl>0&&bankOf(G())>=gl]];
$('#gach').innerHTML=AC.map(([e,n,on])=>`<div class="card ach${on?' on':''}"><i>${e}</i><b>${n}</b><small>${on?'Conquistada':'Bloqueada'}</small></div>`).join('');renderPeriodGoals()}
function rIns(){const a=ACTR(),T=r=>r.o.h1||r.o.ps||'',H={},W=[0,0,0,0,0,0,0],Wn=[0,0,0,0,0,0,0];a.forEach(r=>{const t=T(r);if(t){const h=t.slice(0,2);(H[h]=H[h]||[0,0])[0]+=r.pl;H[h][1]++}const w=new Date(r.o.d+'T12:00').getDay();W[w]+=r.pl;Wn[w]++});
const hs=Object.entries(H).sort((x,y)=>y[1][0]-x[1][0]),dn=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],wi=W.map((v,i)=>[i,v,Wn[i]]).filter(x=>x[2]).sort((x,y)=>y[1]-x[1]);
const ws=a.filter(r=>r.pl>0&&dur(r.o)),ls=a.filter(r=>r.pl<0&&dur(r.o)),av=x=>x.length?sum(x.map(r=>dur(r.o)))/x.length:0,td=a.filter(r=>dur(r.o)),tot=sum(td.map(r=>dur(r.o))),dm=dayMap(a),ks=Object.keys(dm),nd=ks.length,L=[];
if(hs.length>1)L.push(`Melhor horário: <b>${hs[0][0]}h</b> (${money(hs[0][1][0])}). Pior: <b>${hs[hs.length-1][0]}h</b> (${money(hs[hs.length-1][1][0])}).`);else L.push('Preencha o horário ou use o timer nas operações para descobrir seus melhores horários.');
if(wi.length>1)L.push(`Melhor dia da semana: <b>${dn[wi[0][0]]}</b> (${money(wi[0][1])}). Pior: <b>${dn[wi[wi.length-1][0]]}</b> (${money(wi[wi.length-1][1])}).`);
if(ws.length&&ls.length)L.push(`Operações com lucro duram em média <b>${fdur(Math.round(av(ws)))}</b>; as com prejuízo, <b>${fdur(Math.round(av(ls)))}</b>.`);
const many=ks.filter(d=>a.filter(r=>r.o.d===d).length>=3),few=ks.filter(d=>!many.includes(d));if(many.length&&few.length)L.push(`Dias com 3 ou mais operações rendem em média <b>${money(sum(many.map(d=>dm[d]))/many.length)}</b>; os demais, <b>${money(sum(few.map(d=>dm[d]))/few.length)}</b>.`);
$('#insl').innerHTML=L.map(x=>`<li>${x}</li>`).join('');
$('#insc').innerHTML=card('Operações',a.length)+card('Dias operados',nd)+card('Operações por dia',nd?nf(a.length/nd,1):'—')+card('Tempo total medido',tot?fdur(tot):'—')+card('Duração média',td.length?fdur(Math.round(tot/td.length)):'—');
const s=ST(a),q=S.rng,per=q.from||q.to?`${q.from?fd(q.from):'início'} a ${q.to?fd(q.to):'hoje'}`:'todo o período',inr=x=>(!q.from||x.d>=q.from)&&(!q.to||x.d<=q.to),D=sum(S.dep.filter(inr).map(x=>+x.v||0)),Wd=sum(S.wd.filter(inr).map(x=>+x.v||0));
$('#rep').value=`RELATÓRIO DE BANCA (${per})\nOperações: ${s.n} em ${nd} dia(s)\nLucro/prejuízo: ${money(s.tot)}\nTaxa de acerto: ${pct(s.hit)} (${s.nw} com lucro, ${s.nl} com prejuízo)\nMelhor dia: ${money(s.bestD)} | Pior dia: ${money(s.worstD)}\nStop Win: ${s.sw} | Stop Loss: ${s.sl}\nDrawdown máximo: ${money(s.dd)}\nBanca atual: ${money(bankOf(G()))}\nDepósitos: ${money(D)} | Saques: ${money(Wd)}`}
function prange(p,c){const d=new Date(today()+'T12:00'),iso=x=>x.toISOString().slice(0,10),U=(y,m,dd)=>iso(new Date(Date.UTC(y,m,dd)));if(p==='7'||p==='30')return{from:iso(new Date(d-(p-1)*864e5)),to:''};if(p==='mes')return{from:U(d.getFullYear(),d.getMonth(),1),to:U(d.getFullYear(),d.getMonth()+1,0)};if(p==='ant')return{from:U(d.getFullYear(),d.getMonth()-1,1),to:U(d.getFullYear(),d.getMonth(),0)};if(p==='c')return{from:c.from||'',to:c.to||''};return{from:'',to:''}}
/* ===== quadros (calculadoras e gráficos) ===== */
const WCH={},B=()=>bankOf(S.games),allW=()=>Object.values(S.wg).flat();
const PER=[['all','Tudo'],['7','7 dias'],['30','30 dias'],['mes','Este mês'],['ant','Mês passado'],['c','Personalizado']];
const MET=[['bank','Evolução da banca'],['pl','Lucro/prejuízo'],['cum','Lucro acumulado'],['status','Resultado dos dias'],['games','Lucro por jogo'],['dow','Por dia da semana'],['fm','Depósitos x saques por mês'],['fb','Saldo de caixa acumulado'],['fs','Depositado x sacado'],['fz','Faixas dos depósitos'],['hour','Resultado por horário'],['dur','Resultado por duração']];
const SC=[['sps','Perfeito (exponencial hipotético)','ps','#ffd54f'],['spo','Otimista','po','#2ecc71'],['spm','Moderado','pm','#00acc1'],['spp','Pessimista','pp','#ef5350'],['sfx','Lucro fixo por dia (R$)','fx','#b39ddb']];
const WK={chart:{n:'📊 Gráfico',d:{metric:'bank',type:'line',per:'all',from:'',to:'',gm:'all',grp:'d',col:'#2ecc71',col2:'#ef5350',sz:'1',ht:'n'}},risk:{n:'🎲 Risco por aposta',d:{b:'',r:2,sl:20,sw:10}},scen:{n:'🔮 Cenários de projeção',d:{b:'',n:30,al:'',ps:5,po:3,pm:1.5,pp:-0.5,fx:20,sps:true,spo:true,spm:true,spp:true,sfx:true}},goal:{n:'🎯 Meta de banca',d:{b:'',m:'',tp:'pct',v:2}},recov:{n:'↩️ Recuperação de perda',d:{b:'',l:20}},ruin:{n:'📉 Sequência de perdas',d:{b:'',r:2,k:10}}};
// Todo valor importado usado dentro de HTML/atributos precisa ser escapado.
// Nomes de jogos e opções dos gráficos também são entradas não confiáveis.
const li=(w,k,l,t='number')=>`<label>${l} <input data-p="${k}" type="${t}"${t==='number'?' step="any"':''} value="${esc(w.c[k]??'')}"></label>`,ls=(w,k,l,o)=>`<label>${l} <select data-p="${k}">${o.map(([v,n])=>`<option value="${esc(v)}"${w.c[k]==v?' selected':''}>${esc(n)}</option>`).join('')}</select></label>`,lc=(w,k,l)=>`<label><input data-p="${k}" type="checkbox"${w.c[k]?' checked':''}> ${l}</label>`;
function wcChart(w){const c=w.c,f=mcfg(c),cl=f.cl||['Positivo','Negativo'],two=f.c===2&&!(f.c2b&&c.type!=='bar');
 return ls(w,'metric','Dados',MET)+(f.t.length>1?ls(w,'type','Tipo',f.t.map(t=>[t,TYN[t]])):'')+ls(w,'per','Período',PER)+(c.per==='c'?li(w,'from','De','date')+li(w,'to','até','date'):'')
  +(f.g&&S.games.length>1?ls(w,'gm','Jogo',[['all','Todos'],...S.games.map(g=>[g.id,g.name])]):'')+(f.grp?ls(w,'grp','Agrupar',[['d','Dia'],['w','Semana'],['m','Mês']]):'')
  +(f.c?li(w,'col',two?cl[0]:'Cor','color'):'')+(two?li(w,'col2',cl[1],'color'):'')
  +ls(w,'sz','Largura',[['1','1 coluna'],['2','2 colunas'],['3','3 colunas'],['f','Linha inteira']])+ls(w,'ht','Altura',[['n','Normal'],['t','Alta'],['x','Bem alta']])}
/* v53cs: largura (colunas da grade) e altura do quadro Gráfico. A largura nunca passa do número de colunas que cabem:
   tira os spans por um instante, conta as colunas da grade (a grade muda conforme o visual do site) e devolve; só refaz quando a largura da grade ou as escolhas mudam. */
function wGridSize(g,force){const els=[...g.querySelectorAll(':scope>[data-w]')],ws=els.map(el=>allW().find(x=>x.id===el.dataset.w)).map(w=>w&&w.k==='chart'?w:null);
 ws.forEach((w,k)=>{if(!w)return;const ht=w.c.ht||'n';if(els[k].dataset.ht!==ht)els[k].dataset.ht=ht});
 const key=g.clientWidth+'|'+ws.map(w=>w?w.c.sz||'1':'-').join(',');if(!force&&g._sz53===key)return;g._sz53=key;
 const need=ws.some(w=>w&&(w.c.sz||'1')!=='1');let cols=1;
 if(need){const old=els.map(el=>el.style.gridColumn);els.forEach(el=>el.style.gridColumn='');cols=getComputedStyle(g).gridTemplateColumns.split(' ').filter(Boolean).length||1;els.forEach((el,k)=>el.style.gridColumn=old[k])}
 els.forEach((el,k)=>{const w=ws[k];if(!w)return;const sz=w.c.sz||'1',v=sz==='1'?'':sz==='f'?'1 / -1':'span '+Math.min(cols,+sz);if((el.dataset.gc||'')!==v){if(v){el.dataset.gc=v;el.style.gridColumn=v}else{delete el.dataset.gc;el.style.removeProperty('grid-column')}}})}
function wSize(el){const g=el?.parentElement;if(g&&g.classList.contains('wgrid'))wGridSize(g,1)}
function wSizeAll(f){document.querySelectorAll('.wgrid').forEach(g=>wGridSize(g,f))}
/* v53ct: só refaz quando a LARGURA da página muda. Antes rodava a cada mudança de altura (abrir/fechar grupo, operação
   aparecendo/sumindo) e lia clientWidth no meio da animação, obrigando o navegador a refazer o layout a cada quadro. */
if(window.ResizeObserver){let q=0,lw=-1;new ResizeObserver(es=>{const w=Math.round(es[es.length-1].contentRect.width);if(w===lw)return;lw=w;if(q)return;q=requestAnimationFrame(()=>{q=0;wSizeAll()})}).observe(document.documentElement)}
/* v53cn: cada dado só oferece os tipos e opções que fazem sentido.
   t = tipos possíveis (o 1º é o padrão) · g = filtra por jogo · grp = agrupa por dia/semana/mês
   c = quantas cores usa (2 = positivo/negativo, pintando abaixo do zero, ou depósitos/saques) · cl = nomes das cores · c2b = a 2ª cor só existe em barras (banca: barra do dia que subiu x caiu) */
const MCFG={bank:{t:['line','bar'],g:1,grp:1,c:2,cl:['Subiu','Caiu'],c2b:1},pl:{t:['bar','line'],g:1,grp:1,c:2},cum:{t:['line','bar'],g:1,grp:1,c:2},status:{t:['pie','bar'],g:1},games:{t:['bar']},dow:{t:['bar','line'],g:1,c:2},hour:{t:['bar','line'],g:1,c:2},dur:{t:['bar','line'],g:1,c:2},fm:{t:['bar','line'],c:2,cl:['Depósitos','Saques']},fb:{t:['line','bar'],c:2},fs:{t:['pie','bar'],c:2,cl:['Depositado','Sacado']},fz:{t:['bar','pie']}};
const TYN={line:'Linha',bar:'Barras',pie:'Pizza'};
const mcfg=c=>MCFG[c.metric]||MCFG.bank;
function wNorm(w){if(w.k!=='chart')return;const c=w.c,f=mcfg(c);if(!f.t.includes(c.type))c.type=f.t[0]}
const WUI={chart:w=>{wNorm(w);return`<div class="wc">${wcChart(w)}</div><div class="ch"><canvas></canvas></div>`},
risk:w=>`<div class="wc">${li(w,'b','Banca (vazio = atual)')}${li(w,'r','Risco por aposta (%)')}${li(w,'sl','Stop loss (%)')}${li(w,'sw','Stop win (%)')}</div><div class="wo"></div>`,
scen:w=>`<div class="wc">${li(w,'b','Banca inicial (vazio = atual)')}${li(w,'n','Dias')}${li(w,'al','Meta de banca')}</div><div class="wc">${li(w,'ps','Perfeito %/dia')}${li(w,'po','Otimista %/dia')}${li(w,'pm','Moderado %/dia')}${li(w,'pp','Pessimista %/dia')}${li(w,'fx','Lucro fixo R$/dia')}</div><div class="wc">${SC.map(s=>lc(w,s[0],s[1])).join('')}</div><div class="wo"></div><div class="ch"><canvas></canvas></div><p class="mut">Cenários hipotéticos: não preveem nem garantem resultados.</p>`,
goal:w=>`<div class="wc">${li(w,'b','Banca atual (vazio = atual)')}${li(w,'m','Meta')}${ls(w,'tp','Método',[['pct','% por dia'],['fix','Lucro fixo (R$/dia)']])}${li(w,'v','Valor por dia')}</div><div class="wo"></div>`,
recov:w=>`<div class="wc">${li(w,'b','Banca (vazio = atual)')}${li(w,'l','Perda (%)')}</div><div class="wo"></div>`,
ruin:w=>`<div class="wc">${li(w,'b','Banca (vazio = atual)')}${li(w,'r','Risco por aposta (%)')}${li(w,'k','Perdas seguidas')}</div><div class="wo"></div>`};
const wHTML=w=>`<div class="box wd hc" data-w="${w.id}"><div class="wh"><b>${WK[w.k].n}</b><span><button class="x" data-wcfg aria-expanded="false" title="Mostrar/ocultar opções">⚙</button><button class="x del" data-wx title="Remover quadro">✕</button></span></div>${WUI[w.k](w)}</div>`;
/* Abre/fecha as opções do quadro com fade + altura (antes aparecia/sumia de uma vez). */
function toggleWidgetOptions(box){
 if(!box)return;
 const opening=box.classList.contains('hc'),panels=[...box.querySelectorAll(':scope > .wc')];
 box.querySelector('[data-wcfg]')?.setAttribute('aria-expanded',String(opening));
 if(!panels.length||!motionAllowed()||!panels[0].animate){box.classList.toggle('hc',!opening);return}
 if(opening)box.classList.remove('hc');
 const dur=MOT.time(5,5)-20;
 let pending=panels.length;
 const end=()=>{if(--pending>0)return;if(!opening)box.classList.add('hc');panels.forEach(p=>{p.style.removeProperty('overflow')});if(box.querySelector('canvas'))box.querySelectorAll('canvas').forEach(c=>Chart.getChart(c)?._queueResize())};
 panels.forEach(p=>{
  const h=p.scrollHeight,mb=getComputedStyle(p).marginBottom;
  p.style.overflow='hidden';
  const shown={height:h+'px',marginBottom:mb,opacity:1,filter:'blur(0px)'},hidden={height:'0px',marginBottom:'0px',opacity:0,filter:'blur(3px)'};
  try{const a=p.animate(opening?[hidden,shown]:[shown,hidden],{duration:dur,easing:opening?MOT.out:MOT.in,fill:'forwards'});a.finished.then(()=>{a.cancel();end()},()=>{a.cancel();end()})}catch(_){end()}
 });
}
function renderWG(){Object.values(WCH).forEach(c=>c.destroy());for(const k in WCH)delete WCH[k];['calc','geral','flow','ins'].forEach(ct=>{const e=$('#wg-'+ct);if(e)e.innerHTML=(S.wg[ct]||[]).map(w=>{w.c={...WK[w.k].d,...w.c};return wHTML(w)}).join('')||'<p class="mut">Nenhum quadro ainda. Use o botão acima para adicionar.</p>'});wSizeAll(1);wAll()}
function wAll(){wVisible(activeTab())}
function wIn(t){const el=t.closest('[data-w]'),w=allW().find(x=>x.id===el.dataset.w),p=t.dataset.p;if(!w)return;w.c[p]=t.type==='checkbox'?t.checked:t.type==='number'?(t.value===''?'':+t.value):t.value;
 if(w.k==='chart'&&(p==='sz'||p==='ht'))wSize(el);
 if(w.k==='chart'&&(p==='metric'||p==='type'||p==='per')){wNorm(w);const wc=el.querySelector(':scope>.wc');if(wc){wc.innerHTML=wcChart(w);wc.querySelector(`[data-p="${p}"]`)?.focus({preventScroll:true})}}
 wUpd(w);save()}
const ymd=t=>t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');
const gk=(d,g)=>{if(g==='m')return d.slice(0,7);if(g==='w'){const t=new Date(d+'T12:00');t.setDate(t.getDate()-(t.getDay()+6)%7);return ymd(t)}return d};
function wRows(c){const q=prange(c.per,c);return ACT(R.filter(r=>(c.gm==='all'||r.g.id===c.gm)&&(!q.from||r.o.d>=q.from)&&(!q.to||r.o.d<=q.to)))}
function wData(c){const m=c.metric;
if(m[0]==='f'){const q=prange(c.per,c),inr=x=>(!q.from||x.d>=q.from)&&(!q.to||x.d<=q.to),dp=S.dep.filter(inr),wd=S.wd.filter(inr);
if(m==='fm'){const ks=[...new Set([...dp,...wd].map(x=>x.d.slice(0,7)))].sort(),g=a=>ks.map(k=>sum(a.filter(x=>x.d.startsWith(k)).map(x=>+x.v||0)));return{labels:ks.map(k=>k.slice(5)+'/'+k.slice(2,4)),ds:[{l:'Depósitos',data:g(dp),c:c.col},{l:'Saques',data:g(wd),c:c.col2}]}}
if(m==='fb'){const ev=[...dp.map(x=>({x,s:1})),...wd.map(x=>({x,s:-1}))].sort((a,b)=>FD(a.x).localeCompare(FD(b.x)));let cu=0;const v=ev.map(e=>cu+=e.s*(+e.x.v||0));return{labels:ev.map(e=>fd(e.x.d)),ds:[{l:'Saldo (depósitos − saques)',data:v,cs:v.map(x=>x>=0?c.col:c.col2),tone:1,c:c.col}]}}
if(m==='fs')return{cat:1,labels:['Depositado','Sacado'],ds:[{l:'Total',data:[sum(dp.map(x=>+x.v||0)),sum(wd.map(x=>+x.v||0))],cs:[c.col,c.col2],c:c.col}]};
const Bn=[[0,100],[100,500],[500,1000],[1000,2500],[2500,1e12]];return{cat:1,labels:['até 100','100–500','500–1.000','1.000–2.500','acima de 2.500'],ds:[{l:'Depósitos',data:Bn.map(([a,b])=>dp.filter(x=>x.v>=a&&x.v<b).length),cs:PAL,c:c.col}]}}
const rs=wRows(c),nm=MET.find(x=>x[0]===m)[1];
if(m==='status'){const K=['win','plus','even','minus','loss'],L=['Stop Win','Lucro abaixo da meta','Zerado','Prejuízo no limite','Stop Loss'],C=[S.set.c.ok,'#8bc34a','#9e9e9e','#ff9800',S.set.c.loss];return{cat:1,labels:L,ds:[{l:nm,data:K.map(k=>rs.filter(r=>r.st===k).length),cs:C,c:c.col}]}}
if(m==='games')return{cat:1,labels:S.games.map(g=>g.name),ds:[{l:nm,data:S.games.map(g=>sum(rs.filter(r=>r.g.id===g.id).map(r=>r.pl))),cs:PAL,c:c.col}]};
if(m==='dow'){const dw=[0,0,0,0,0,0,0];rs.forEach(r=>dw[new Date(r.o.d+'T12:00').getDay()]+=r.pl);return{cat:1,labels:['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'],ds:[{l:nm,data:dw,cs:dw.map(v=>v>=0?c.col:c.col2),tone:1,c:c.col}]}}
if(m==='hour'){const hs=[...new Set(rs.map(r=>r.o.h1||r.o.ps).filter(Boolean).map(t=>t.slice(0,2)))].sort(),v=hs.map(h=>sum(rs.filter(r=>(r.o.h1||r.o.ps||'').slice(0,2)===h).map(r=>r.pl)));return{cat:1,labels:hs.map(h=>h+'h'),ds:[{l:nm,data:v,cs:v.map(x=>x>=0?c.col:c.col2),tone:1,c:c.col}]}}
if(m==='dur'){const Bk=[[0,15],[15,30],[30,60],[60,1e9]],v=Bk.map(([a,b])=>sum(rs.filter(r=>{const d=dur(r.o)/60;return d>0&&d>=a&&d<b}).map(r=>r.pl)));return{cat:1,labels:['até 15 min','15–30 min','30–60 min','acima de 60 min'],ds:[{l:nm,data:v,cs:v.map(x=>x>=0?c.col:c.col2),tone:1,c:c.col}]}}
const mp=new Map();rs.forEach(r=>{const k=gk(r.o.d,c.grp),o=mp.get(k)||{pl:0,cur:0};o.pl+=r.pl;o.cur=r.cur;mp.set(k,o)});const ks=[...mp.keys()].sort();let cu=0;const vals=ks.map(k=>{const o=mp.get(k);return m==='bank'?o.cur:m==='cum'?(cu+=o.pl):o.pl});
const d={labels:ks.map(k=>c.grp==='m'?k.slice(5)+'/'+k.slice(2,4):(c.grp==='w'?'sem ':'')+fd(k)),ds:[{l:nm,data:vals,c:c.col}]};if(m==='pl'||m==='cum'){d.ds[0].cs=vals.map(v=>v>=0?c.col:c.col2);d.ds[0].tone=1}if(m==='bank'){const pv=ks.map(k=>mp.get(k).pl);d.ds[0].cs=pv.map(v=>v>=0?c.col:c.col2);d.ds[0].tone=1;d.ds[0].tv=pv}return d}
function wChart(w,el){const c=w.c,d=wData(c);wNorm(w);let ty=c.type;if(!d.cat&&ty==='pie')ty='bar';const T=ty==='pie'?'doughnut':ty;let ch=WCH[w.id];if(ch&&ch._t!==T){ch.destroy();ch=null}
if(!ch){ch=WCH[w.id]=new Chart(el.querySelector('canvas'),{type:T,data:{labels:[],datasets:[]},options:{responsive:true,maintainAspectRatio:false,animation:CHA(),plugins:{legend:{position:'bottom',display:T==='doughnut'||d.ds.length>1}}}});ch._t=T}
ch.data.labels=d.labels;ch.data.datasets=d.ds.map(s=>T==='doughnut'?{label:s.l,data:s.data.map(Math.abs),backgroundColor:s.cs||PAL}:T==='bar'?{label:s.l,data:s.data,backgroundColor:s.cs||s.c,borderRadius:6,tone:s.tone,toneVals:s.tv}:{label:s.l,data:s.data,borderColor:s.c,backgroundColor:s.c+'33',fill:true,tension:.25,negColor:(mcfg(c).c===2&&!mcfg(c).cl)?c.col2:undefined});ch.update()}
function wUpd(w){const el=document.querySelector(`[data-w="${w.id}"]`);if(!el)return;const c=w.c,o=el.querySelector('.wo'),k=w.k,ph=el.querySelector('[data-p=b]');if(ph)ph.placeholder=money(B());
if(k==='chart')return wChart(w,el);const CD=x=>'<div class="cards">'+x+'</div>';
if(k==='risk'){const b=+c.b||B(),u=b*c.r/100;o.innerHTML=CD(card('Banca base',money(b))+card('Valor por aposta',money(u),'pos',pct(+c.r||0)+' da banca')+card('Limite de perda',money(b*c.sl/100),'neg','stop loss de '+pct(+c.sl||0))+card('Meta de lucro',money(b*c.sw/100),'pos','stop win de '+pct(+c.sw||0))+card('Apostas perdidas até o stop',u?Math.floor(b*c.sl/100/u):'—','','seguidas, valor fixo')+card('Perda máx. : meta',c.sw?'1 : '+nf(c.sw/c.sl):'—'))}
else if(k==='goal'){const b=+c.b||B(),m=+c.m||0,v=+c.v||0,f=m-b,d=m>b&&v>0?(c.tp==='pct'?Math.ceil(Math.log(m/b)/Math.log(1+v/100)):Math.ceil(f/v)):0;o.innerHTML=CD(card('Banca atual',money(b))+card('Meta',m?money(m):'—')+card('Falta',m?money(Math.max(0,f)):'—','pos')+card('Dias estimados',m>b?(d||'—'):'—','',d?'por volta de '+new Date(Date.now()+d*864e5).toLocaleDateString('pt-BR'):''))}
else if(k==='recov'){const b=+c.b||B(),l=Math.min(99,+c.l||0);o.innerHTML=CD(card('Banca após a perda',money(b*(1-l/100)),'neg')+card('Ganho necessário',pct(l/(100-l)*100),'pos','para voltar ao valor inicial')+card('Valor a recuperar',money(b*l/100)))+'<table class="rt"><tr><th>Perda</th>'+[10,20,30,40,50,70].map(x=>`<td>${x}%</td>`).join('')+'</tr><tr><th>Ganho</th>'+[10,20,30,40,50,70].map(x=>`<td>${nf(x/(100-x)*100,1)}%</td>`).join('')+'</tr></table>'}
else if(k==='ruin'){const b=+c.b||B(),nb=b*Math.pow(1-(+c.r||0)/100,+c.k||0);o.innerHTML=CD(card('Banca restante',money(nb),'neg',(+c.k||0)+' perdas seguidas')+card('Perda total',money(b-nb))+card('% da banca perdida',pct((1-nb/b)*100))+card('Ganho para recuperar',pct((b/nb-1)*100),'pos'))}
else if(k==='scen'){const b=+c.b||B(),n=Math.max(1,Math.min(365,Math.floor(+c.n)||30)),al=+c.al||0,lb=[...Array(n+1).keys()],ser=SC.filter(s=>c[s[0]]).map(s=>{const r=+c[s[2]]||0;return{s,r,a:lb.map(i=>s[2]==='fx'?b+r*i:b*Math.pow(1+r/100,i))}});
o.innerHTML=CD(ser.map(({s,r,a})=>{const e=a[n],d=al>b&&r>0?(s[2]==='fx'?Math.ceil((al-b)/r):Math.ceil(Math.log(al/b)/Math.log(1+r/100))):0;return card(s[1],money(e),cls(e-b),al>b?(d?d+' dias até a meta':'não atinge a meta'):'lucro '+money(e-b))}).join(''));
let ch=WCH[w.id];if(!ch){ch=WCH[w.id]=new Chart(el.querySelector('canvas'),{type:'line',data:{labels:[],datasets:[]},options:{responsive:true,maintainAspectRatio:false,animation:CHA(),elements:{point:{radius:0}},plugins:{legend:{position:'bottom'}}}})}
ch.data.labels=lb;ch.data.datasets=ser.map(({s,a})=>({label:s[1],data:a,borderColor:s[3],backgroundColor:s[3],tension:.2}));ch.update()}}
const PH={ops:['📝','Operações','Ano › mês › dia › horário. Clique para expandir cada nível.'],geral:['🏠','Geral','Resumo da sua banca, gráficos e quadros seus'],stats:['📈','Estatísticas','Metas, desempenho e comparações'],goals:['🏆','Metas e disciplina','Metas da semana e do mês, disciplina e conquistas'],ins:['🔎','Insights e relatório','Descubra padrões nos seus dados e gere um relatório'],cal:['📅','Calendário','O resultado de cada dia do mês'],calc:['🧮','Calculadoras e cenários','Monte seus próprios quadros e gráficos'],flow:['💰','Fluxo de Caixa','Extrato, saldo acumulado, depósitos, saques e gráficos'],risk:['🛡️','Auditoria de risco','Histórico de perdas, concentração e cenários de resistência'],diary:['📓','Diário de sessões','Registre decisões, emoções e disciplina'],cfg:['⚙️','Personalizar','Layout, cores, animações e dados']};
Object.entries(PH).forEach(([k,[i,t,d]])=>$('#t-'+k).insertAdjacentHTML('afterbegin',`<div class="ph"><span class="ic">${i}</span><div><h2>${t}</h2><p>${d}</p></div></div>`));
/* v53di MODO POKER: botão "Bac Bo / Poker" no topo. O modo Poker é o MESMO site inteiro (todas as páginas e recursos),
   mas com registros próprios: core.js lê/grava jogos, operações, depósitos, saques, metas, diário, rotina e stops do poker
   em banca3-poker; aparência e preferências continuam divididas. A troca grava, marca o modo e recarrega a página. */
(()=>{const H=document.documentElement,top=document.querySelector('header.top .page-tools');if(!top)return;
const K='banca-modo-v1',KA='banca-modo-aba-',PK=H.dataset.modo==='poker',ic=n=>window.__P53?.[n]?`<svg viewBox="0 0 24 24" aria-hidden="true">${window.__P53[n]}</svg>`:'';
const sw=document.createElement('div');sw.className='modo53';sw.setAttribute('role','group');sw.setAttribute('aria-label','Trocar entre Bac Bo e Poker');
sw.innerHTML=`<i aria-hidden="true"></i><button type="button" data-modo53="bacbo" title="Controle do Bac Bo">${ic('dice')}<span>Bac Bo</span></button><button type="button" data-modo53="poker" title="Controle do Poker">${ic('spade')}<span>Poker</span></button>`;
top.prepend(sw);
let atual=PK?'poker':'bacbo';
const pinta=()=>{sw.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modo53===atual)));
 const b=sw.querySelector(`[data-modo53="${atual}"]`);if(b&&b.offsetWidth){sw.style.setProperty('--x',b.offsetLeft+'px');sw.style.setProperty('--w',b.offsetWidth+'px')}};
const aba=()=>document.querySelector('#tabs button.on[data-t]')?.dataset.t||'ops';
let indo=false;
function modo(m){m=m==='poker'?'poker':'bacbo';if(indo||m===(PK?'poker':'bacbo'))return;indo=true;
 try{if(typeof flushSave==='function'){SAVE_QUEUED=true;flushSave()}}catch(_){}
 try{localStorage.setItem(KA+(PK?'poker':'bacbo'),aba());localStorage.setItem(K,m);sessionStorage.setItem('banca-modo-troca','1')}catch(_){}
 atual=m;pinta();setTimeout(()=>{H.classList.add('modo53-troca');setTimeout(()=>location.reload(),170)},380);
}
sw.addEventListener('click',e=>{const b=e.target.closest('button[data-modo53]');if(!b)return;e.stopPropagation();modo(b.dataset.modo53)});
window.MODO53=modo;
// título do site no modo Poker
const titulo=()=>{if(!PK)return;document.title='Controle de Poker';for(const el of [document.querySelector('header.top h1'),document.querySelector('.mobile-brand-name')]){const n=el&&[...(el.querySelector(':scope>.h1t53')||el).childNodes].reverse().find(x=>x.nodeType===3&&x.data.trim());if(n&&n.data!=='Controle de Poker')n.data='Controle de Poker'}};titulo();
const inicio=()=>{titulo();const mb=document.querySelector('.mobile-brandbar');if(mb&&!mb.contains(sw)){const g=mb.querySelector('#mobileSettings');mb.insertBefore(sw,g||null)}
 pinta();let t=null;try{if(sessionStorage.getItem('banca-modo-troca')){sessionStorage.removeItem('banca-modo-troca');t=localStorage.getItem(KA+(PK?'poker':'bacbo'))}}catch(_){}
 if(t&&t!=='ops'){const b=document.querySelector(`#tabs [data-t="${t}"]`);if(b&&!b.classList.contains('on'))b.click()}};
if(document.readyState==='complete')inicio();else window.addEventListener('load',inicio,{once:true});
window.addEventListener('resize',pinta,{passive:true});requestAnimationFrame(pinta);
})();
