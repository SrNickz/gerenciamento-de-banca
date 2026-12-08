/* Controle de Banca · pickers.js
   v53bt — seletores de horário, data e mês no visual do site, no lugar das janelinhas cinzas do navegador.
   Valem para todos os campos type=time, type=date e type=month. Continua dando para digitar direto no campo;
   a janela só ajuda a escolher, e o campo recebe os mesmos eventos de quando se digita.
   A janela abre logo abaixo do ponto onde o mouse clicou. */
(()=>{
 'use strict';
 const pad=n=>String(n).padStart(2,'0');
 const MESES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
 const MES3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
 const SEL='input:is([type=time],[type=date],[type=month])';
 let pop=null,inp=null,kind='',view=null,pt=null,top0=0,closing=0,pend=null;

 const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());

 function ensure(){
  if(pop)return;
  pop=document.createElement('div');
  pop.className='tp53';pop.setAttribute('popover','manual');pop.setAttribute('role','dialog');
  // Clicar na janela não tira o foco do campo (assim dá para continuar digitando).
  pop.addEventListener('mousedown',e=>e.preventDefault());
  pop.addEventListener('click',onPick);
  document.body.append(pop);
 }

 const foot=now=>`<div class="tp53-foot"><button type="button" tabindex="-1" data-tp="now">${now}</button><button type="button" tabindex="-1" data-tp="clear">Limpar</button><button type="button" tabindex="-1" data-tp="ok" class="primary">OK</button></div>`;

 /* ---------- horário ---------- */
 function renderTime(){
  const col=(k,n)=>`<div class="tp53-col" data-col="${k}">${Array.from({length:n},(_,i)=>`<button type="button" tabindex="-1" data-${k}="${i}">${pad(i)}</button>`).join('')}</div>`;
  pop.setAttribute('aria-label','Escolher horário');
  pop.innerHTML=`<div class="tp53-head"><span>Hora</span><span>Min</span></div><div class="tp53-cols">${col('h',24)}${col('m',60)}</div>`+foot('Agora');
 }
 /* v53bu: a hora escolhida fica só na janela (pend) até escolher o minuto/OK. Mudar o campo a cada clique fazia a
    operação se reordenar na hora, o campo perdia o foco e a janela fechava antes de dar para escolher o minuto. */
 const timeParts=()=>{if(pend)return pend;const m=/^(\d{2}):(\d{2})/.exec(inp?.value||'');return m?{h:+m[1],m:+m[2]}:null};
 function markTime(scroll){
  const p=timeParts();
  pop.querySelectorAll('.tp53-col button.on').forEach(b=>b.classList.remove('on'));
  ['h','m'].forEach(k=>{
   const v=p?p[k]:(k==='h'?new Date().getHours():0),b=pop.querySelector(`[data-${k}="${v}"]`);
   if(p&&b)b.classList.add('on');
   if(scroll&&b){const c=b.parentElement;c.scrollTop=b.offsetTop-c.clientHeight/2+b.offsetHeight/2}
  });
 }

 /* ---------- data ---------- */
 function renderDate(){
  const y=view.y,m=view.m,start=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();
  const cur=inp.value,today=ymd(new Date());
  let cells='';
  for(let i=0;i<start;i++)cells+='<i></i>';
  for(let d=1;d<=days;d++){const v=y+'-'+pad(m+1)+'-'+pad(d);
   cells+=`<button type="button" tabindex="-1" data-d="${v}" class="${v===cur?'on':''}${v===today?' today':''}">${d}</button>`}
  pop.setAttribute('aria-label','Escolher data');
  pop.innerHTML=`<div class="tp53-nav"><button type="button" tabindex="-1" data-nav="-1" aria-label="Mês anterior">‹</button><b>${MESES[m]} ${y}</b><button type="button" tabindex="-1" data-nav="1" aria-label="Próximo mês">›</button></div>`+
   `<div class="tp53-week">${['S','T','Q','Q','S','S','D'].map(x=>`<span>${x}</span>`).join('')}</div><div class="tp53-days">${cells}</div>`+foot('Hoje');
 }

 /* ---------- mês ---------- */
 function renderMonth(){
  const y=view.y,cur=inp.value,now=new Date(),nowV=now.getFullYear()+'-'+pad(now.getMonth()+1);
  pop.setAttribute('aria-label','Escolher mês');
  pop.innerHTML=`<div class="tp53-nav"><button type="button" tabindex="-1" data-nav="-12" aria-label="Ano anterior">‹</button><b>${y}</b><button type="button" tabindex="-1" data-nav="12" aria-label="Próximo ano">›</button></div>`+
   `<div class="tp53-months">${MES3.map((n,i)=>{const v=y+'-'+pad(i+1);return `<button type="button" tabindex="-1" data-mo="${v}" class="${v===cur?'on':''}${v===nowV?' today':''}">${n}</button>`}).join('')}</div>`+foot('Este mês');
 }

 function render(){
  pop.dataset.kind=kind;
  if(kind==='time'){renderTime();markTime(true)}else if(kind==='date')renderDate();else renderMonth();
 }

 /* ---------- escolher ---------- */
 function set(v){
  if(!inp)return;
  inp.value=v;
  inp.dispatchEvent(new Event('input',{bubbles:true}));
  inp.dispatchEvent(new Event('change',{bubbles:true}));
 }
 function onPick(e){
  const b=e.target.closest('button');if(!b||!inp)return;
  const D=b.dataset;
  if(D.nav){view.m+=+D.nav;view.y+=Math.floor(view.m/12);view.m=((view.m%12)+12)%12;render();place();return}
  if(D.h!==undefined||D.m!==undefined){
   const p=timeParts()||{h:new Date().getHours(),m:0};
   if(D.h!==undefined){pend={h:+D.h,m:p.m};markTime(false);return}
   pend=null;set(pad(p.h)+':'+pad(+D.m));close();return;
  }
  if(D.d){set(D.d);close();return}
  if(D.mo){set(D.mo);close();return}
  if(D.tp==='now'){const d=new Date();pend=null;
   set(kind==='time'?pad(d.getHours())+':'+pad(d.getMinutes()):kind==='date'?ymd(d):d.getFullYear()+'-'+pad(d.getMonth()+1));close()}
  else if(D.tp==='clear'){pend=null;set('');close()}
  else if(D.tp==='ok'){if(pend){const q=pend;pend=null;set(pad(q.h)+':'+pad(q.m))}close()}
 }

 /* ---------- posição: logo abaixo do clique ---------- */
 function place(){
  if(!pop||!inp)return;
  if(!inp.isConnected){close();return}
  const w=pop.offsetWidth,h=pop.offsetHeight,gap=10;
  let ax,ay,above;
  if(pt){ax=pt.x-18;ay=pt.y+gap;above=pt.y-gap}
  else{const r=(inp.closest('label')||inp).getBoundingClientRect();ax=r.left;ay=r.bottom+6;above=r.top-6}
  const x=Math.min(Math.max(8,ax),innerWidth-w-8);
  let y=ay;if(y+h>innerHeight-8)y=Math.max(8,above-h);   // só sobe se não couber embaixo
  pop.style.left=x+'px';pop.style.top=y+'px';
 }
 function onScroll(){
  // Se a página rolar, a janela acompanha o campo.
  if(pt&&inp){const t=inp.getBoundingClientRect().top;pt.y+=t-top0;top0=t}
  place();
 }

 function open(el,x,y){
  if(el.disabled||el.readOnly)return;
  ensure();
  pt=(x!=null&&y!=null)?{x,y}:null;
  const same=inp===el&&pop.matches(':popover-open');
  inp=el;kind=el.type;
  if(!same){
   pend=null;
   const v=el.value,now=new Date();
   if(kind==='date'){const m=/^(\d{4})-(\d{2})/.exec(v);view={y:m?+m[1]:now.getFullYear(),m:m?+m[2]-1:now.getMonth()}}
   else if(kind==='month'){const m=/^(\d{4})/.exec(v);view={y:m?+m[1]:now.getFullYear(),m:0}}
   clearTimeout(closing);pop.classList.remove('out');
   if(!pop.matches(':popover-open')){try{pop.showPopover()}catch(_){pop.classList.add('tp53-fb')}}
   render();
  }
  top0=el.getBoundingClientRect().top;
  place();
  addEventListener('scroll',onScroll,{passive:true,capture:true});addEventListener('resize',place,{passive:true});
 }

 function close(){
  if(!pop||!inp)return;
  inp=null;pt=null;pend=null;
  removeEventListener('scroll',onScroll,{capture:true});removeEventListener('resize',place);
  pop.classList.add('out');clearTimeout(closing);
  closing=setTimeout(()=>{if(inp)return;pop.classList.remove('out','tp53-fb');try{pop.hidePopover()}catch(_){}},120);
 }

 const isField=t=>t?.matches?.(SEL)&&!t.closest('.tp53');
 // O clique no campo (inclusive no ícone) abre a janela do site; o preventDefault impede a janela cinza do navegador.
 document.addEventListener('click',e=>{
  if(isField(e.target)){e.preventDefault();open(e.target,e.detail?e.clientX:null,e.detail?e.clientY:null);return}
  if(pop&&inp&&!pop.contains(e.target))close();
 },true);
 document.addEventListener('keydown',e=>{
  if(isField(e.target)&&((e.altKey&&e.key==='ArrowDown')||e.key==='F4'||(e.key===' '&&e.target.type!=='time'))){e.preventDefault();open(e.target);return}
  if(!inp)return;
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(e.key==='Enter'||e.key==='Tab')close();
 },true);
 // Digitar no campo atualiza a janela aberta.
 document.addEventListener('input',e=>{if(e.target!==inp||!pop)return;
  if(kind==='time'){if(e.isTrusted)pend=null;markTime(true);return}
  const m=/^(\d{4})-(\d{2})/.exec(inp.value);if(m){view.y=+m[1];if(kind==='date')view.m=+m[2]-1;render()}});
 document.addEventListener('focusout',e=>{if(e.target===inp&&e.relatedTarget&&!pop?.contains(e.relatedTarget))setTimeout(()=>{if(inp&&document.activeElement!==inp)close()},0)});
})();
